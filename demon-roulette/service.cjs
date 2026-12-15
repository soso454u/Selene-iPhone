'use strict';

const { createHash, randomBytes, randomUUID, timingSafeEqual } = require('node:crypto');
const { DemonRouletteGame, createGame, RuleError } = require('./core.cjs');

const cryptoRandom = () => randomBytes(6).readUIntBE(0, 6) / 2 ** 48;
const makeToken = () => randomBytes(24).toString('base64url');
const makeInvite = () => randomBytes(5).toString('base64url').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6).padEnd(6, 'X');
const hashToken = token => createHash('sha256').update(String(token)).digest('hex');

function sameSecret(actual, expectedHash) {
    if (typeof actual !== 'string' || !actual || typeof expectedHash !== 'string') return false;
    const left = Buffer.from(hashToken(actual));
    const right = Buffer.from(expectedHash);
    return left.length === right.length && timingSafeEqual(left, right);
}

class RoomService {
    constructor({ rng = cryptoRandom, idFactory = randomUUID, tokenFactory = makeToken, inviteFactory = makeInvite,
        store = null, maxRooms = 512, now = () => Date.now(), roomTtlMs = 7 * 24 * 60 * 60 * 1000 } = {}) {
        this.rng = rng;
        this.idFactory = idFactory;
        this.tokenFactory = tokenFactory;
        this.inviteFactory = inviteFactory;
        if (!Number.isSafeInteger(maxRooms) || maxRooms < 1) throw new Error('DEMON_ROULETTE_MAX_ROOMS 必须是正整数。');
        this.maxRooms = maxRooms;
        this.store = store;
        this.snapshot = () => this.exportRooms();
        this.now = now;
        this.roomTtlMs = roomTtlMs;
        this.rooms = new Map();
    }

    async init() {
        if (!this.store) return;
        const records = await this.store.load();
        for (const record of records) {
            if (this.guestMode !== undefined && record.credentials?.some(([,c])=>!!c.guestId !== this.guestMode))
                throw Error('房档与认证模式不匹配，请使用独立数据文件。');
            this.restoreRoom(record);
        }
        this.prune();
    }

    restoreRoom(record) {
        if (!record || typeof record.inviteCode !== 'string' || !record.game?.state || !Array.isArray(record.credentials)) {
            throw new Error('房间快照格式无效，已停止启动以避免覆盖原文件。');
        }
        const game = new DemonRouletteGame({
            id: record.game.state.id,
            seats: [],
            maxSeats: record.game.state.maxSeats,
            health: record.game.initialHealth,
            rng: this.rng,
        });
        game.state = record.game.state;
        game.initialHealth = record.game.initialHealth;
        const room = {
            id: record.id,
            inviteCode: record.inviteCode, public: record.public === true,
            game,
            hostSeatId: record.hostSeatId, requireReady: !!record.requireReady,
            credentials: new Map(record.credentials.map(([id, value]) => [id, { ...value, connected: false }])),
            speech: Array.isArray(record.speech) ? record.speech : [],
            nextSpeechId: record.nextSpeechId || 1,
            createdAt: record.createdAt || this.now(),
            updatedAt: record.updatedAt || this.now(),
            listeners: new Set(),
        };
        if (this.rooms.has(room.inviteCode)) throw new Error(`房间快照邀请码重复：${room.inviteCode}`);
        this.rooms.set(room.inviteCode, room);
    }

    exportRooms() {
        return Array.from(this.rooms.values(), room => ({
            id: room.id,
            inviteCode: room.inviteCode, public: room.public,
            hostSeatId: room.hostSeatId, requireReady: room.requireReady,
            game: { state: room.game.state, initialHealth: gameHealth(room.game) },
            credentials: Array.from(room.credentials, ([id, value]) => [id, {
                tokenHash: value.tokenHash, guestId: value.guestId,
                ownerSeatId: value.ownerSeatId, ready: value.ready, rematch: !!value.rematch,
                lastSeenAt: value.lastSeenAt,
            }]),
            speech: room.speech,
            nextSpeechId: room.nextSpeechId,
            createdAt: room.createdAt,
            updatedAt: room.updatedAt,
        }));
    }

    persist() {
        if (!this.store) return;
        if (this.store.schedule) return this.store.schedule(this.snapshot);
        Promise.resolve(this.store.save(this.exportRooms())).catch(() => console.error('[Selene 恶魔轮盘] 房间持久化失败'));
    }

    changed(room, notify = true) {
        room.updatedAt = this.now();
        this.persist();
        if (notify) for (const listener of room.listeners) listener(room);
    }

    prune() {
        const now = this.now();
        let changed = false;
        for (const [invite, room] of this.rooms) {
            const ttl = this.guestMode ? { lobby:1800000, playing:86400000, finished:3600000 }[room.game.state.phase] : this.roomTtlMs;
            if (now - room.updatedAt <= ttl) continue;
            if (this.guestMode || room.game.state.phase === 'finished' || !Array.from(room.credentials.values()).some(c => c.connected)) {
                this.rooms.delete(invite);
                for (const listener of room.listeners) listener(room);
                changed = true;
            }
        }
        if (changed) this.persist();
    }

    checkGuest(guestId, joining) {
        if (!guestId) return;
        let count = 0;
        for (const room of this.rooms.values()) {
            if (room.game.state.phase === 'finished') continue;
            for (const c of room.credentials.values()) {
                if (c.guestId !== guestId) continue;
                if (room === joining) throw new RuleError('ALREADY_JOINED','已在此房间，请恢复原座位。',409);
                count++;
                break;
            }
        }
        if (count >= 2) throw new RuleError('GUEST_ROOM_LIMIT','每位访客最多参与两个未结束的房间。',429);
    }

    create(options = {}, guestId) {
        this.checkGuest(guestId);
        if (this.rooms.size >= this.maxRooms) this.prune();
        if (this.rooms.size >= this.maxRooms) throw new RuleError('SERVER_FULL', '房间已满，请稍后重试。', 429);
        const inviteCode = this.uniqueInvite();
        const roomId = this.idFactory();
        const seatId = `s-${this.idFactory()}`;
        const game = createGame({
            id: guestId ? this.idFactory() : roomId,
            seats: [{ id: seatId, name: options.name || '玩家 1', kind: 'human' }],
            maxSeats: options.maxSeats ?? 6,
            health: options.health ?? 3,
            rng: this.rng,
        });
        const room = {
            id: roomId, inviteCode, game, public: !!guestId && options.public === true, hostSeatId: seatId, requireReady: !!guestId || options.requireReady === true, credentials: new Map(),
            speech: [], nextSpeechId: 1, createdAt: this.now(), updatedAt: this.now(), listeners: new Set(),
        };
        const seatToken = this.issueCredential(room, seatId, seatId, guestId);
        this.rooms.set(inviteCode, room);
        this.changed(room, false);
        return this.credentialsResult(room, seatId, seatToken);
    }

    waitingRooms(guestId) {
        if (!guestId) throw new RuleError('GUEST_REQUIRED', '请先获取访客身份。', 401);
        return [...this.rooms.values()].filter(room => room.public && room.game.state.phase === 'lobby'
            && room.credentials.get(room.hostSeatId)?.connected
            && room.game.state.players.length < room.game.state.maxSeats
            && ![...room.credentials.values()].some(c => c.guestId === guestId))
            .sort((a, b) => a.createdAt - b.createdAt);
    }

    listRooms(guestId, page) {
        if (!Number.isSafeInteger(page) || page < 1) throw new RuleError('INVALID_PAGE', '页码无效。');
        const waiting = this.waitingRooms(guestId);
        page = Math.min(page, Math.ceil(waiting.length / 10) || 1);
        const rooms = waiting.slice((page - 1) * 10, page * 10).map(room => ({
            inviteCode: room.inviteCode, hostName: room.game.player(room.hostSeatId).name,
            count: room.game.state.players.length, maxSeats: room.game.state.maxSeats, phase: 'lobby',
        }));
        return { rooms, page, hasMore: page * 10 < waiting.length };
    }

    match(guestId, name) {
        // No await between selection and join: the single process reserves the seat atomically.
        const room = this.waitingRooms(guestId)[0];
        if (!room) throw new RuleError('NO_MATCH', '暂时没有可加入的房间', 409);
        return this.join(room.inviteCode, { name }, guestId);
    }

    issueCredential(room, seatId, ownerSeatId, guestId) {
        const token = this.tokenFactory();
        room.credentials.set(seatId, { tokenHash: hashToken(token), guestId, ownerSeatId, ready: seatId === room.hostSeatId || ownerSeatId !== seatId, connected: false, lastSeenAt: this.now() });
        return token;
    }

    uniqueInvite() {
        for (let attempt = 0; attempt < 20; attempt++) {
            const invite = this.inviteFactory();
            if (/^[A-Z0-9]{6}$/.test(invite) && !this.rooms.has(invite)) return invite;
        }
        throw new RuleError('INVITE_UNAVAILABLE', '暂时无法分配邀请码，请重试。', 503);
    }

    room(inviteCode) {
        const room = this.rooms.get(String(inviteCode || '').toUpperCase());
        if (!room) throw new RuleError('ROOM_NOT_FOUND', '房间不存在或已过期。', 404);
        return room;
    }

    authenticate(room, seatId, token, guestId) {
        const credential = room.credentials.get(seatId);
        if (!credential || credential.guestId !== guestId || !sameSecret(token, credential.tokenHash)) throw new RuleError('INVALID_SEAT_CREDENTIAL', '座位凭证无效。', 401);
        credential.lastSeenAt = this.now();
        return room.game.player(seatId);
    }

    bearerToken(headers, body = {}) {
        const authorization = String(headers.authorization || '');
        const match = /^Bearer\s+(.+)$/i.exec(authorization);
        return match?.[1] || body.seatToken || '';
    }

    join(inviteCode, options = {}, guestId) {
        const room = this.room(inviteCode);
        const seatId = `s-${this.idFactory()}`;
        if (!options.ownerSeatId) this.checkGuest(guestId, room);
        if (options.ownerSeatId || (room.requireReady && options.kind && options.kind !== 'human')) {
            const owner = this.authenticate(room, options.ownerSeatId, options.ownerToken, guestId);
            if (owner.kind !== 'human' || !options.kind || options.kind === 'human') throw new RuleError('INVALID_OWNER', '仅真人可添加托管席。', 403);
        }
        room.game.addSeat({ id: seatId, name: options.name || `玩家 ${room.game.state.players.length + 1}`, kind: options.kind || 'human' });
        const seatToken = this.issueCredential(room, seatId, options.ownerSeatId || seatId, guestId);
        this.changed(room);
        return this.credentialsResult(room, seatId, seatToken);
    }

    reconnect(inviteCode, options = {}, guestId) {
        const room = this.room(inviteCode);
        this.authenticate(room, options.seatId, options.seatToken, guestId);

        return this.credentialsResult(room, options.seatId, options.seatToken);
    }

    start(inviteCode, options = {}) {
        const room = this.room(inviteCode);
        this.authenticate(room, options.seatId, this.bearerToken(options.headers, options.body), options.guestId);
        return this.startForSeat(room, options.seatId);
    }

    startForSeat(room, seatId) {
        if (room.hostSeatId !== seatId) throw new RuleError('HOST_REQUIRED', '只有房主可以开始对局。', 403);
        if (room.requireReady && [...room.credentials.values()].some(c => !c.connected || !c.ready))
            throw new RuleError('NOT_READY', '请等待所有座位在线并准备。', 409);
        room.game.start();
        this.changed(room);
        return this.view(room, seatId);
    }

    act(inviteCode, options = {}) {
        const room = this.room(inviteCode);
        this.authenticate(room, options.seatId, this.bearerToken(options.headers, options.body), options.guestId);
        return this.actForSeat(room, options.seatId, options.body);
    }

    actForSeat(room, seatId, body = {}) {
        const expectedRevision = body.expectedRevision;
        if (!Number.isInteger(expectedRevision)) throw new RuleError('REVISION_REQUIRED', '行动必须携带 expectedRevision。');
        if (expectedRevision !== room.game.state.revision) {
            const error = new RuleError('REVISION_CONFLICT', '对局已经更新，请重新获取状态后再行动。', 409);
            error.currentRevision = room.game.state.revision;
            throw error;
        }
        const privateTurn = room.game.state.private.inspected[seatId] || null;
        const speech = this.cleanSpeech(room, seatId, body.speech, privateTurn);
        room.game.applyAction(seatId, body.action);
        if (speech) room.speech.push({ id: room.nextSpeechId++, revision: room.game.state.revision, ...speech });
        if (room.speech.length > 80) room.speech.splice(0, room.speech.length - 80);
        this.changed(room);
        return this.view(room, seatId);
    }

    cleanSpeech(room, seatId, value, privateTurn) {
        if (!value || privateTurn) return null;
        const line = String(value.line || '').replace(/\s+/g, ' ').trim().slice(0, 60);
        if (!line) return null;
        const to = value.to ? String(value.to) : null;
        if (to && (!room.game.player(to)?.alive || to === seatId)) throw new RuleError('INVALID_SPEECH_TARGET', '发言对象无效。');
        return { from: seatId, to, line, intent: ['offer', 'challenge'].includes(value.intent) ? value.intent : 'talk' };
    }

    state(inviteCode, options = {}) {
        const room = this.room(inviteCode);
        this.authenticate(room, options.seatId, this.bearerToken(options.headers, options.body), options.guestId);
        return this.view(room, options.seatId);
    }

    events(inviteCode, options = {}) {
        const view = this.state(inviteCode, options);
        const after = Number(options.after || 0);
        if (!Number.isSafeInteger(after) || after < 0) throw new RuleError('INVALID_EVENT_CURSOR', '事件游标无效。');
        return { revision: view.revision, events: view.events.filter(event => event.id > after) };
    }

    vote(room, seatId, matchId) {
        const state = room.game.state;
        const voter = room.credentials.get(seatId);
        if (state.phase !== 'finished' || state.id !== matchId)
            throw new RuleError('MATCH_CHANGED', '本局已变化，请重新同步。', 409);
        if (!voter?.guestId || !voter.connected || room.game.player(seatId)?.kind !== 'human')
            throw new RuleError('INVALID_VOTER', '仅在线真人可投票。', 403);
        const humans = state.players.filter(p => p.kind === 'human' && room.credentials.has(p.id));
        if (humans.length < 2) throw new RuleError('NOT_ENOUGH_PLAYERS', '至少需要两位真人同意。', 409);
        if (voter.rematch) return;
        this.checkGuest(voter.guestId);
        voter.rematch = true;
        try { this.restartIfReady(room); }
        catch (error) { voter.rematch = false; throw error; }
        this.changed(room);
    }

    restartIfReady(room) {
        const old = room.game, state = old.state;
        if (state.phase !== 'finished') return false;
        const seats = state.players.filter(p => room.credentials.has(p.id));
        const humans = seats.filter(p => p.kind === 'human');
        if (humans.length < 2 || !humans.every(p => room.credentials.get(p.id).rematch)
            || seats.some(p => !room.credentials.get(p.id).connected)) return false;
        // A guest may have entered other rooms while waiting for the last vote.
        for (const seat of humans) this.checkGuest(room.credentials.get(seat.id).guestId);
        const game = createGame({ id: this.idFactory(), seats: [], rng: this.rng,
            maxSeats: state.maxSeats, health: gameHealth(old) });
        game.state.revision = state.revision;
        game.state.nextEventId = state.nextEventId;
        for (const { id, kind, name } of seats) game.addSeat({ id, kind, name });
        game.start();
        room.game = game;
        room.speech = [];
        for (const c of room.credentials.values()) c.rematch = false;
        return true;
    }

    leaveMatch(room, seatId, target) {
        if (seatId !== target || !room.credentials.has(seatId))
            throw new RuleError('NOT_OWNER', '只能退出自己的座位。', 403);
        const removed = [...room.credentials].filter(([, c]) => c.ownerSeatId === seatId).map(([id]) => id);
        if (room.game.state.phase === 'playing') room.game.forfeit(removed);
        else room.game.state.revision++; // Keep the final scoreboard even if the winner leaves first.
        for (const id of removed) room.credentials.delete(id);
        for (const c of room.credentials.values()) c.rematch = false;
        if (room.hostSeatId === seatId)
            room.hostSeatId = room.game.state.players.find(p => p.kind === 'human' && room.credentials.has(p.id))?.id;
        if (!room.hostSeatId) this.rooms.delete(room.inviteCode);
        this.changed(room);
    }

    lobby(room, seatId, message) {
        const state = room.game.state;
        if (state.phase !== 'lobby' && message.type === 'leave') return this.leaveMatch(room, seatId, message.targetSeatId || seatId);
        if (state.phase !== 'lobby') throw new RuleError('NOT_LOBBY', '对局已开始。', 409);
        const target = message.targetSeatId || seatId;
        const credential = room.credentials.get(target);
        if (!credential || credential.ownerSeatId !== seatId) throw new RuleError('NOT_OWNER', '只能管理自己的座位。', 403);
        if (message.type === 'prepare') {
            if (target !== seatId || seatId === room.hostSeatId || typeof message.ready !== 'boolean')
                throw new RuleError('INVALID_READY', '准备状态无效。');
            if (credential.ready === message.ready) return;
            credential.ready = message.ready;
        } else {
            const removed = new Set([target]);
            if (target === seatId) for (const [id, c] of room.credentials) if (c.ownerSeatId === target) removed.add(id);
            state.players = state.players.filter(p => !removed.has(p.id));
            for (const id of removed) {
                room.credentials.delete(id);
                room.game.emit('seat-left', id);
            }
            if (target === room.hostSeatId) {
                room.hostSeatId = state.players.find(p => p.kind === 'human')?.id;
                if (room.hostSeatId) room.credentials.get(room.hostSeatId).ready = true;
                else this.rooms.delete(room.inviteCode);
            }
        }
        state.revision++;
        this.changed(room);
    }

    setConnected(room, seats, connected) {
        let changed = false;
        for (const id of typeof seats === 'string' ? [seats] : seats) {
            const credential = room.credentials.get(id);
            if (!credential || credential.connected === connected) continue;
            credential.connected = connected;
            credential.lastSeenAt = this.now();
            changed = true;
        }
        if (changed && connected && room.game.state.phase === 'finished') {
            try { if (this.restartIfReady(room)) this.changed(room, false); }
            catch (error) {
                if (error.code !== 'GUEST_ROOM_LIMIT') throw error;
                for (const c of room.credentials.values()) c.rematch = false;
                this.changed(room, false);
            }
        }
        if (changed) for (const listener of room.listeners) listener(room);
        return changed;
    }

    subscribe(room, listener) {
        room.listeners.add(listener);
        return () => room.listeners.delete(listener);
    }

    view(room, seatId) {
        const view = room.game.projectState(seatId);
        view.hostSeatId = room.hostSeatId;
        view.public = room.public;
        if (view.phase === 'finished' && room.credentials.get(seatId)?.guestId) {
            const humans = view.players.filter(p => p.kind === 'human' && room.credentials.has(p.id));
            view.rematch = { total: humans.length, votes: humans.filter(p => room.credentials.get(p.id).rematch).length,
                voted: !!room.credentials.get(seatId)?.rematch };
        }
        view.players = view.players.map(player => ({ ...player, left: !room.credentials.has(player.id), ready: !!room.credentials.get(player.id)?.ready, connected: room.credentials.get(player.id)?.connected === true }));
        view.roomSpeech = room.speech;
        return view;
    }

    credentialsResult(room, seatId, seatToken) {
        return { roomId: room.id, inviteCode: room.inviteCode, seatId, seatToken, state: this.view(room, seatId) };
    }
}

function gameHealth(game) {
    return game.initialHealth || game.state.players[0]?.maxHealth || 3;
}

module.exports = { RoomService, cryptoRandom, hashToken };
