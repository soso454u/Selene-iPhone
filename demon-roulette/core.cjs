'use strict';

const ITEMS = Object.freeze(['knife', 'handcuffs', 'cigarettes', 'glass', 'drink']);
const SEAT_KINDS = Object.freeze(['human', 'npc', 'char', 'smart-npc']);
const MAX_EVENTS = 300;

class RuleError extends Error {
    constructor(code, message, status = 400) {
        super(message);
        this.name = 'RuleError';
        this.code = code;
        this.status = status;
    }
}

function requireRule(condition, code, message, status = 400) {
    if (!condition) throw new RuleError(code, message, status);
}

function cleanName(value) {
    const name = String(value ?? '').trim().replace(/\s+/g, ' ');
    requireRule(name && name.length <= 32 && !/[\u0000-\u001f\u007f]/.test(name), 'INVALID_NAME', '座位名称需为 1–32 个可见字符。');
    return name;
}

function randomIndex(rng, length) {
    const value = rng();
    requireRule(Number.isFinite(value) && value >= 0 && value < 1, 'INVALID_RANDOM_SOURCE', '随机源必须返回 [0, 1) 之间的数值。', 500);
    return Math.floor(value * length);
}

function randomInt(rng, min, max) {
    return min + randomIndex(rng, max - min + 1);
}

function shuffled(values, rng) {
    const result = [...values];
    for (let index = result.length - 1; index > 0; index--) {
        const other = randomIndex(rng, index + 1);
        [result[index], result[other]] = [result[other], result[index]];
    }
    return result;
}

function emptyItems() {
    return Object.fromEntries(ITEMS.map(item => [item, 0]));
}

function publicPlayer(player) {
    return {
        id: player.id,
        name: player.name,
        kind: player.kind,
        health: player.health,
        maxHealth: player.maxHealth,
        alive: player.alive,
        skipTurns: player.skipTurns,
        items: { ...player.items },
    };
}

/**
 * Authoritative, UI-agnostic game state. The chamber and private inspection
 * results never leave this module through projectState().
 */
class DemonRouletteGame {
    constructor({ id, seats, maxSeats = 6, health = 3, rng }) {
        requireRule(typeof id === 'string' && id.length > 0 && id.length <= 80, 'INVALID_GAME_ID', '对局 ID 无效。');
        requireRule(Number.isInteger(maxSeats) && maxSeats >= 2 && maxSeats <= 6, 'INVALID_MAX_SEATS', '座位数需为 2–6。');
        requireRule(Number.isInteger(health) && health >= 1 && health <= 6, 'INVALID_HEALTH', '生命值需为 1–6。');
        requireRule(typeof rng === 'function', 'INVALID_RANDOM_SOURCE', '必须提供随机源。', 500);
        this.rng = rng;
        this.initialHealth = health;
        this.state = {
            schema: 1,
            id,
            phase: 'lobby',
            revision: 0,
            maxSeats,
            round: 0,
            currentSeatId: null,
            winnerSeatId: null,
            players: [],
            shotgun: { chamber: [], sawedOff: false },
            private: { inspected: {} },
            events: [],
            nextEventId: 1,
        };
        for (const seat of seats || []) this.addSeat(seat);
    }

    addSeat(seat) {
        requireRule(this.state.phase === 'lobby', 'GAME_ALREADY_STARTED', '对局开始后不能加入座位。', 409);
        requireRule(this.state.players.length < this.state.maxSeats, 'ROOM_FULL', '房间座位已满。', 409);
        const id = String(seat?.id ?? '');
        requireRule(/^[a-zA-Z0-9_-]{1,64}$/.test(id), 'INVALID_SEAT_ID', '座位 ID 无效。');
        requireRule(!this.player(id), 'SEAT_ALREADY_EXISTS', '座位已存在。', 409);
        const kind = seat.kind || 'human';
        requireRule(SEAT_KINDS.includes(kind), 'INVALID_SEAT_KIND', '座位类型无效。');
        const player = {
            id,
            name: cleanName(seat.name),
            kind,
            health: this.state.players[0]?.maxHealth || 3,
            maxHealth: this.state.players[0]?.maxHealth || 3,
            alive: true,
            skipTurns: 0,
            items: emptyItems(),
        };
        // The first player establishes the room's configured health.
        if (!this.state.players.length) player.health = player.maxHealth = this.initialHealth;
        this.state.players.push(player);
        this.emit('seat-joined', id, { player: publicPlayer(player) });
        this.state.revision++;
        return player;
    }

    start() {
        requireRule(this.state.phase === 'lobby', 'GAME_ALREADY_STARTED', '对局已经开始。', 409);
        requireRule(this.state.players.length >= 2, 'NOT_ENOUGH_PLAYERS', '至少需要两个座位才能开始。', 409);
        this.state.phase = 'playing';
        this.state.round = 1;
        this.state.currentSeatId = this.state.players[0].id;
        this.emit('game-started', null, { currentSeatId: this.state.currentSeatId });
        this.loadShells(true);
        this.state.revision++;
    }

    player(id) {
        return this.state.players.find(player => player.id === id);
    }

    livingPlayers() {
        return this.state.players.filter(player => player.alive);
    }

    emit(type, actorSeatId, data = {}, audience = 'public') {
        this.state.events.push({ id: this.state.nextEventId++, type, actorSeatId, audience, data });
        if (this.state.events.length > MAX_EVENTS) this.state.events.splice(0, this.state.events.length - MAX_EVENTS);
    }

    loadShells(initial = false) {
        const total = randomInt(this.rng, 2, 8);
        const chamber = ['live', 'blank'];
        while (chamber.length < total) chamber.push(randomIndex(this.rng, 2) === 0 ? 'live' : 'blank');
        this.state.shotgun.chamber = shuffled(chamber, this.rng);
        this.state.shotgun.sawedOff = false;
        this.state.private.inspected = {};
        this.emit('shells-loaded', null, { remaining: total });
        for (const player of this.livingPlayers()) {
            const capacity = 8 - ITEMS.reduce((sum, item) => sum + player.items[item], 0);
            const count = Math.min(capacity, randomInt(this.rng, initial ? 1 : 0, 4));
            const drawn = [];
            for (let index = 0; index < count; index++) {
                const item = ITEMS[randomIndex(this.rng, ITEMS.length)];
                player.items[item]++;
                drawn.push(item);
            }
            this.emit('items-drawn', player.id, { seatId: player.id, items: drawn });
        }
    }

    requireTurn(seatId) {
        requireRule(this.state.phase === 'playing', 'GAME_NOT_PLAYING', '当前对局不在进行中。', 409);
        const actor = this.player(seatId);
        requireRule(actor?.alive, 'SEAT_NOT_ALIVE', '行动座位不存在或已经淘汰。', 403);
        requireRule(this.state.currentSeatId === seatId, 'NOT_YOUR_TURN', '还没有轮到该座位行动。', 409);
        return actor;
    }

    applyAction(seatId, action) {
        const actor = this.requireTurn(seatId);
        requireRule(action && typeof action === 'object', 'INVALID_ACTION', '行动格式无效。');
        if (action.type === 'shoot') this.shoot(actor, action.targetSeatId);
        else if (action.type === 'use-item') this.useItem(actor, action.item, action.targetSeatId);
        else throw new RuleError('INVALID_ACTION', '行动类型必须是 shoot 或 use-item。');
        this.state.revision++;
        return this.state.revision;
    }

    shoot(actor, targetSeatId) {
        const target = this.player(targetSeatId);
        requireRule(target?.alive, 'INVALID_TARGET', '开枪目标不存在或已经淘汰。');
        requireRule(this.state.shotgun.chamber.length > 0, 'EMPTY_CHAMBER', '弹仓为空，无法开枪。', 409);
        const shell = this.state.shotgun.chamber.shift();
        const damage = shell === 'live' ? (this.state.shotgun.sawedOff ? 2 : 1) : 0;
        this.state.shotgun.sawedOff = false;
        this.state.private.inspected = {};
        target.health = Math.max(0, target.health - damage);
        if (!target.health) target.alive = false;
        this.emit('shot', actor.id, {
            targetSeatId: target.id,
            shell,
            damage,
            targetHealth: target.health,
            targetAlive: target.alive,
        });
        if (this.livingPlayers().length === 1) {
            this.finish();
            return;
        }
        // A blank shot at yourself keeps the turn; every other shot passes it.
        if (!(shell === 'blank' && target.id === actor.id)) this.advanceTurn(actor.id);
        if (!this.state.shotgun.chamber.length) this.loadShells();
    }

    useItem(actor, item, targetSeatId) {
        requireRule(ITEMS.includes(item), 'INVALID_ITEM', '道具类型无效。');
        requireRule(actor.items[item] > 0, 'ITEM_NOT_OWNED', '该座位没有这个道具。');
        requireRule(this.state.shotgun.chamber.length > 0 || item === 'cigarettes', 'EMPTY_CHAMBER', '弹仓为空，无法使用这个道具。', 409);
        const target = targetSeatId ? this.player(targetSeatId) : null;
        if (item === 'knife') requireRule(!this.state.shotgun.sawedOff, 'ITEM_NOT_USABLE', '枪管已经锯短，不能重复使用。', 409);
        if (item === 'cigarettes') requireRule(actor.health < actor.maxHealth, 'ITEM_NOT_USABLE', '生命值已满，不能使用香烟。', 409);
        if (item === 'handcuffs') {
            requireRule(target?.alive && target.id !== actor.id, 'INVALID_TARGET', '手铐需要选择另一名存活玩家。');
            requireRule(target.skipTurns === 0, 'ITEM_NOT_USABLE', '目标已经被手铐限制。', 409);
        }

        actor.items[item]--;
        let privateResult;
        if (item === 'knife') this.state.shotgun.sawedOff = true;
        if (item === 'handcuffs') target.skipTurns = 1;
        if (item === 'cigarettes') actor.health++;
        if (item === 'glass') {
            privateResult = this.state.shotgun.chamber[0];
            this.state.private.inspected[actor.id] = privateResult;
        }
        if (item === 'drink') {
            // Intentionally do not disclose the ejected shell. Only the changed
            // remaining total is visible, matching the reference rules.
            this.state.shotgun.chamber.shift();
            this.state.private.inspected = {};
        }
        this.emit('item-used', actor.id, { item, targetSeatId: target?.id || null });
        if (privateResult) this.emit('shell-inspected', actor.id, { shell: privateResult }, actor.id);
        if (item === 'drink' && !this.state.shotgun.chamber.length) this.loadShells();
    }

    // The room supplies only seats whose controller explicitly left.
    forfeit(seatIds) {
        const state = this.state;
        requireRule(state.phase === 'playing', 'NOT_PLAYING', '当前没有进行中的对局。', 409);
        for (const id of seatIds) {
            const player = this.player(id);
            player.alive = false;
            player.health = 0;
            delete state.private.inspected[id];
            this.emit('seat-left', id);
        }
        if (this.livingPlayers().length <= 1) this.finish();
        else if (seatIds.includes(state.currentSeatId)) {
            state.shotgun.sawedOff = false;
            this.advanceTurn(state.currentSeatId);
        }
        state.revision++;
    }

    advanceTurn(fromSeatId) {
        const players = this.state.players;
        const start = players.findIndex(player => player.id === fromSeatId);
        for (let step = 1; step <= players.length * 2; step++) {
            const candidate = players[(start + step) % players.length];
            if (!candidate.alive) continue;
            if (candidate.skipTurns > 0) {
                candidate.skipTurns--;
                this.emit('turn-skipped', candidate.id, { seatId: candidate.id, reason: 'handcuffs' });
                continue;
            }
            this.state.currentSeatId = candidate.id;
            this.emit('turn-changed', null, { currentSeatId: candidate.id });
            return;
        }
        throw new RuleError('NO_AVAILABLE_TURN', '没有可行动的玩家。', 500);
    }

    finish() {
        this.state.phase = 'finished';
        this.state.currentSeatId = null;
        this.state.winnerSeatId = this.livingPlayers()[0]?.id || null;
        this.state.shotgun.sawedOff = false;
        this.state.private.inspected = {};
        this.emit('game-finished', null, { winnerSeatId: this.state.winnerSeatId });
    }

    projectState(seatId) {
        const viewer = this.player(seatId);
        requireRule(viewer, 'SEAT_NOT_FOUND', '座位不存在。', 404);
        const chamber = this.state.shotgun.chamber;
        return {
            schema: this.state.schema,
            id: this.state.id,
            phase: this.state.phase,
            revision: this.state.revision,
            maxSeats: this.state.maxSeats,
            round: this.state.round,
            currentSeatId: this.state.currentSeatId,
            winnerSeatId: this.state.winnerSeatId,
            players: this.state.players.map(publicPlayer),
            shotgun: { remaining: chamber.length, sawedOff: this.state.shotgun.sawedOff },
            you: { seatId, currentShell: this.state.private.inspected[seatId] || null },
            events: this.state.events
                .filter(event => event.audience === 'public' || event.audience === seatId)
                .map(event => ({ id: event.id, type: event.type, actorSeatId: event.actorSeatId, data: event.data })),
        };
    }
}

function createGame(options) {
    return new DemonRouletteGame(options);
}

module.exports = { DemonRouletteGame, RuleError, ITEMS, SEAT_KINDS, createGame, projectState: (game, seatId) => game.projectState(seatId) };
