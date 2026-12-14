'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { createHttpServer } = require('../demon-roulette/server.cjs');
const { RoomService } = require('../demon-roulette/service.cjs');

async function fixture(t) {
    let id = 0;
    const service = new RoomService({
        rng: () => 0.42,
        idFactory: () => `id-${++id}`,
        tokenFactory: () => `token-${++id}`,
        inviteFactory: () => 'ABC123',
    });
    const server = createHttpServer(service);
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise(resolve => server.close(resolve)));
    const base = `http://127.0.0.1:${server.address().port}`;
    async function request(path, { method = 'GET', token, body, raw } = {}) {
        const response = await fetch(base + path, {
            method,
            headers: { ...(body !== undefined || raw !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            body: raw !== undefined ? raw : body !== undefined ? JSON.stringify(body) : undefined,
        });
        return { status: response.status, body: await response.json(), headers: response.headers };
    }
    async function createRoom() {
        const host = (await request('/v1/rooms', { method: 'POST', body: { name: '房主', maxSeats: 6 } })).body;
        const guest = (await request(`/v1/rooms/${host.inviteCode}/join`, { method: 'POST', body: { name: '客人' } })).body;
        return { host, guest };
    }
    return { service, request, createRoom, base };
}

test('HTTP room flow uses host authorization, seat credentials, revisions, and reconnect', async t => {
    const { request, createRoom } = await fixture(t);
    const health = await request('/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.ok, true);
    const { host, guest } = await createRoom();
    assert.equal(host.inviteCode, 'ABC123');
    assert.equal(host.state.players.length, 1);
    assert.equal(guest.state.players.length, 2);

    const forbidden = await request(`/v1/rooms/${host.inviteCode}/start`, { method: 'POST', token: guest.seatToken, body: { seatId: guest.seatId } });
    assert.equal(forbidden.status, 403);
    assert.equal(forbidden.body.error.code, 'HOST_REQUIRED');
    const started = await request(`/v1/rooms/${host.inviteCode}/start`, { method: 'POST', token: host.seatToken, body: { seatId: host.seatId } });
    assert.equal(started.status, 200);
    assert.equal(started.body.phase, 'playing');

    const unauthorized = await request(`/v1/rooms/${host.inviteCode}/state?seatId=${host.seatId}`, { token: 'wrong' });
    assert.equal(unauthorized.status, 401);
    const state = await request(`/v1/rooms/${host.inviteCode}/state?seatId=${host.seatId}`, { token: host.seatToken });
    assert.equal(state.status, 200);
    assert.deepEqual(Object.keys(state.body.shotgun).sort(),['remaining','sawedOff']);
    const events = await request(`/v1/rooms/${host.inviteCode}/events?seatId=${guest.seatId}`, {token:guest.seatToken});
    assert.deepEqual(events.body.events.find(e=>e.type==='shells-loaded').data,{remaining:state.body.shotgun.remaining});
    assert.equal(Object.hasOwn(state.body, 'private'), false);
    assert.equal(JSON.stringify(state.body).includes('seatToken'), false);

    const action = { type: 'shoot', targetSeatId: guest.seatId };
    const acted = await request(`/v1/rooms/${host.inviteCode}/actions`, { method: 'POST', token: host.seatToken, body: { seatId: host.seatId, expectedRevision: started.body.revision, action } });
    assert.equal(acted.status, 200);
    assert.equal(acted.body.revision, started.body.revision + 1);
    const stale = await request(`/v1/rooms/${host.inviteCode}/actions`, { method: 'POST', token: host.seatToken, body: { seatId: host.seatId, expectedRevision: started.body.revision, action } });
    assert.equal(stale.status, 409);
    assert.equal(stale.body.error.code, 'REVISION_CONFLICT');
    assert.equal(stale.body.error.currentRevision, acted.body.revision);

    const reconnected = await request(`/v1/rooms/${host.inviteCode}/reconnect`, { method: 'POST', body: { seatId: host.seatId, seatToken: host.seatToken } });
    assert.equal(reconnected.status, 200);
    assert.equal(reconnected.body.seatId, host.seatId);
    assert.equal(reconnected.body.seatToken, host.seatToken);
    assert.equal(reconnected.body.state.revision, acted.body.revision);
});

test('HTTP projections keep magnifying glass events visible only to their seat', async t => {
    const { service, request, createRoom } = await fixture(t);
    const { host, guest } = await createRoom();
    await request(`/v1/rooms/${host.inviteCode}/start`, { method: 'POST', token: host.seatToken, body: { seatId: host.seatId } });
    const room = service.room(host.inviteCode);
    room.game.state.shotgun.chamber = ['blank', 'live'];
    room.game.player(host.seatId).items.glass = 1;
    const current = room.game.state.revision;
    const used = await request(`/v1/rooms/${host.inviteCode}/actions`, {
        method: 'POST', token: host.seatToken,
        body: { seatId: host.seatId, expectedRevision: current, action: { type: 'use-item', item: 'glass' } },
    });
    assert.equal(used.body.you.currentShell, 'blank');
    const other = await request(`/v1/rooms/${host.inviteCode}/state?seatId=${guest.seatId}`, { token: guest.seatToken });
    assert.equal(other.body.you.currentShell, null);
    assert.ok(other.body.events.every(event => event.type !== 'shell-inspected'));
    const events = await request(`/v1/rooms/${host.inviteCode}/events?seatId=${host.seatId}&after=0`, { token: host.seatToken });
    assert.ok(events.body.events.some(event => event.type === 'shell-inspected' && event.data.shell === 'blank'));
});

test('service supports six mixed seat kinds and enforces room capacity', async t => {
    const { request } = await fixture(t);
    const host = (await request('/v1/rooms', { method: 'POST', body: { name: '真人', kind: 'human', maxSeats: 6 } })).body;
    const kinds = ['char', 'npc', 'smart-npc', 'npc', 'human'];
    for (const [index, kind] of kinds.entries()) {
        const joined = await request(`/v1/rooms/${host.inviteCode}/join`, { method: 'POST', body: { name: `座位 ${index + 2}`, kind } });
        assert.equal(joined.status, 201);
    }
    const full = await request(`/v1/rooms/${host.inviteCode}/join`, { method: 'POST', body: { name: '第七人' } });
    assert.equal(full.status, 409);
    assert.equal(full.body.error.code, 'ROOM_FULL');
    const state = await request(`/v1/rooms/${host.inviteCode}/state?seatId=${host.seatId}`, { token: host.seatToken });
    assert.deepEqual(state.body.players.map(player => player.kind), ['human', ...kinds]);
});

test('HTTP rejects malformed requests, supports CORS preflight, and never stores supplied model keys', async t => {
    const { service, request, base } = await fixture(t);
    const malformed = await request('/v1/rooms', { method: 'POST', raw: '{nope' });
    assert.equal(malformed.status, 400);
    assert.equal(malformed.body.error.code, 'INVALID_JSON');
    const nullBody = await request('/v1/rooms', { method: 'POST', raw: 'null' });
    assert.equal(nullBody.status, 400);
    assert.equal(nullBody.body.error.code, 'INVALID_JSON_BODY');
    const created = await request('/v1/rooms', { method: 'POST', body: { name: '安全检查', apiKey: 'must-not-be-stored', messages: [{ apiKey: 'also-secret' }] } });
    assert.equal(created.status, 201);
    assert.equal(JSON.stringify(service).includes('must-not-be-stored'), false);
    assert.equal(JSON.stringify(service).includes('also-secret'), false);
    const room = service.room(created.body.inviteCode);
    assert.equal(Object.hasOwn(room.game.state, 'apiKey'), false);
    assert.equal(Object.hasOwn(room.game.state, 'messages'), false);
    const missing = await request('/v1/rooms/NOPE99/state?seatId=s-none', { token: 'none' });
    assert.equal(missing.status, 404);
    const options = await fetch(`${base}/v1/rooms`, { method: 'OPTIONS' });
    assert.equal(options.status, 204);
    assert.equal(options.headers.get('access-control-allow-origin'), '*');
    assert.match(options.headers.get('access-control-allow-headers'), /Authorization/);
});
