'use strict';

const { randomBytes, randomUUID, timingSafeEqual } = require('node:crypto');
const { createGame, RuleError } = require('./core.cjs');

const cryptoRandom = () => randomBytes(6).readUIntBE(0, 6) / 2 ** 48;
const makeToken = () => randomBytes(24).toString('base64url');
const makeInvite = () => randomBytes(5).toString('base64url').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6).padEnd(6, 'X');

function sameSecret(actual, expected) {
    if (typeof actual !== 'string' || typeof expected !== 'string') return false;
    const left = Buffer.from(actual);
    const right = Buffer.from(expected);
    return left.length === right.length && timingSafeEqual(left, right);
}

class RoomService {
    constructor({ rng = cryptoRandom, idFactory = randomUUID, tokenFactory = makeToken, inviteFactory = makeInvite } = {}) {
        this.rng = rng;
        this.idFactory = idFactory;
        this.tokenFactory = tokenFactory;
        this.inviteFactory = inviteFactory;
        this.rooms = new Map();
    }

    create(options = {}) {
        const inviteCode = this.uniqueInvite();
        const roomId = this.idFactory();
        const seatId = `s-${this.idFactory()}`;
        const game = createGame({
            id: roomId,
            seats: [{ id: seatId, name: options.name || '玩家 1', kind: options.kind || 'human' }],
            maxSeats: options.maxSeats ?? 6,
            health: options.health ?? 3,
            rng: this.rng,
        });
        const room = { id: roomId, inviteCode, game, hostSeatId: seatId, credentials: new Map(), createdAt: Date.now() };
        room.credentials.set(seatId, { token: this.tokenFactory(), connected: true, lastSeenAt: Date.now() });
        this.rooms.set(inviteCode, room);
        return this.credentialsResult(room, seatId);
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
        if (!room) throw new RuleError('ROOM_NOT_FOUND', '房间不存在。', 404);
        return room;
    }

    authenticate(room, seatId, token) {
        const credential = room.credentials.get(seatId);
        if (!credential || !sameSecret(token, credential.token)) throw new RuleError('INVALID_SEAT_CREDENTIAL', '座位凭证无效。', 401);
        credential.connected = true;
        credential.lastSeenAt = Date.now();
        return room.game.player(seatId);
    }

    bearerToken(headers, body = {}) {
        const authorization = String(headers.authorization || '');
        const match = /^Bearer\s+(.+)$/i.exec(authorization);
        return match?.[1] || body.seatToken || '';
    }

    join(inviteCode, options = {}) {
        const room = this.room(inviteCode);
        const seatId = `s-${this.idFactory()}`;
        room.game.addSeat({ id: seatId, name: options.name || `玩家 ${room.game.state.players.length + 1}`, kind: options.kind || 'human' });
        room.credentials.set(seatId, { token: this.tokenFactory(), connected: true, lastSeenAt: Date.now() });
        return this.credentialsResult(room, seatId);
    }

    reconnect(inviteCode, options = {}) {
        const room = this.room(inviteCode);
        this.authenticate(room, options.seatId, options.seatToken);
        return this.credentialsResult(room, options.seatId);
    }

    start(inviteCode, options = {}) {
        const room = this.room(inviteCode);
        this.authenticate(room, options.seatId, this.bearerToken(options.headers, options.body));
        if (room.hostSeatId !== options.seatId) throw new RuleError('HOST_REQUIRED', '只有房主可以开始对局。', 403);
        room.game.start();
        return this.view(room, options.seatId);
    }

    act(inviteCode, options = {}) {
        const room = this.room(inviteCode);
        this.authenticate(room, options.seatId, this.bearerToken(options.headers, options.body));
        const expectedRevision = options.body?.expectedRevision;
        if (!Number.isInteger(expectedRevision)) throw new RuleError('REVISION_REQUIRED', '行动必须携带 expectedRevision。');
        if (expectedRevision !== room.game.state.revision) {
            const error = new RuleError('REVISION_CONFLICT', '对局已经更新，请重新获取状态后再行动。', 409);
            error.currentRevision = room.game.state.revision;
            throw error;
        }
        room.game.applyAction(options.seatId, options.body?.action);
        return this.view(room, options.seatId);
    }

    state(inviteCode, options = {}) {
        const room = this.room(inviteCode);
        this.authenticate(room, options.seatId, this.bearerToken(options.headers, options.body));
        return this.view(room, options.seatId);
    }

    events(inviteCode, options = {}) {
        const view = this.state(inviteCode, options);
        const after = Number(options.after || 0);
        if (!Number.isSafeInteger(after) || after < 0) throw new RuleError('INVALID_EVENT_CURSOR', '事件游标无效。');
        return { revision: view.revision, events: view.events.filter(event => event.id > after) };
    }

    view(room, seatId) {
        const view = room.game.projectState(seatId);
        view.players = view.players.map(player => ({ ...player, connected: room.credentials.get(player.id)?.connected !== false }));
        return view;
    }

    credentialsResult(room, seatId) {
        return {
            roomId: room.id,
            inviteCode: room.inviteCode,
            seatId,
            seatToken: room.credentials.get(seatId).token,
            state: this.view(room, seatId),
        };
    }
}

module.exports = { RoomService, cryptoRandom };
