'use strict';

const { WebSocketServer, WebSocket } = require('ws');
const { RuleError } = require('./core.cjs');

function createRealtimeServer({ server, service, guests, maintenance, quota, acceptsOrigin, authorizeAccess, allowRequest, clientIp = request => request.socket.remoteAddress || 'unknown', heartbeatMs = 30000, authTimeoutMs = 10000, maxConnections = 1024 }) {
    if (!Number.isSafeInteger(maxConnections) || maxConnections < 1) throw new Error('DEMON_ROULETTE_MAX_CONNECTIONS 必须是正整数。');
    const players = new Map();
    const pending = new Map();
    let pendingCount = 0;
    const owners = new WeakMap();
    const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });

    function upgrade(request, socket, head) {
        if (!acceptsOrigin(request.headers.origin) || request.url.includes('?')) {
            socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return;
        }
        let path = '';
        try { path = new URL(request.url, 'http://localhost').pathname; } catch {}
        if (path !== '/v1/ws') { socket.destroy(); return; }
        if (maintenance || wss.clients.size >= maxConnections || (guests && pendingCount >= 32)) {
            socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');
            return;
        }
        if (!allowRequest(`ws:${clientIp(request)}`, 'ws')) {
            socket.write('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n');
            socket.destroy();
            return;
        }
        if (guests && (pending.get(clientIp(request)) || 0) >= 4) {
            socket.end('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n');
            return;
        }
        wss.handleUpgrade(request, socket, head, ws => wss.emit('connection', ws, request));
    }
    server.on('upgrade', upgrade);

    function writable(ws) {
        if (ws.readyState !== WebSocket.OPEN) return false;
        if (ws.bufferedAmount <= 512 * 1024) return true;
        ws.terminate();
        return false;
    }
    function send(ws, message) {
        if (writable(ws)) ws.send(JSON.stringify(message), error => { if (error) ws.terminate(); });
    }
    function errorMessage(error) {
        const status = Number(error.status) || 500;
        return { code: error.code || 'INTERNAL_ERROR', message: status >= 500 ? '服务暂时无法处理请求。' : error.message,
            ...(error.currentRevision === undefined ? {} : { currentRevision: error.currentRevision }) };
    }
    function sync(ws) {
        if (!ws.room || !ws.sessions.size || !writable(ws)) return;
        if (ws.guest && ws.guest.expiresAt <= guests.now()) return ws.close(4408,'访客凭证到期');
        if (!service.rooms.has(ws.room.inviteCode) && ws.room.credentials.size) return ws.close(4404, '房间已结束');
        for (const id of ws.sessions) {
            if (ws.room.credentials.has(id)) continue;
            ws.sessions.delete(id);
            owners.get(ws.room).delete(id);
        }
        if (!ws.sessions.has(ws.primarySeatId)) return;
        const states = {};
        for (const seatId of ws.sessions) states[seatId] = service.view(ws.room, seatId);
        send(ws, { type: 'sync', primarySeatId: ws.primarySeatId, states, serverTime: Date.now() });
    }

    wss.on('connection', (ws, request) => {
        ws.isAlive = true;
        ws.sessions = new Set();
        ws.room = null;
        ws.authenticated = false;
        ws.unsubscribe = null;
        const ip = clientIp(request);
        let waiting = !!guests;
        if (waiting) { pendingCount++; pending.set(ip,(pending.get(ip)||0)+1); }
        function finishHandshake() {
            clearTimeout(authTimer);
            if (!waiting) return;
            waiting = false;
            pendingCount--;
            const left = pending.get(ip)-1;
            if (left) pending.set(ip,left); else pending.delete(ip);
        }
        const authTimer = setTimeout(() => ws.close(4401, '认证超时'), authTimeoutMs);
        authTimer.unref?.();
        ws.on('pong', () => { ws.isAlive = true; });

        function attach(room, seatId) {
            let seats = owners.get(room);
            if (!seats) owners.set(room, seats = new Map());
            const previous = seats.get(seatId);
            if (previous && previous !== ws) previous.close(4001, '座位已在另一连接恢复');
            seats.set(seatId, ws);
            ws.sessions.add(seatId);
        }

        ws.on('message', raw => {
            if (ws.readyState !== WebSocket.OPEN) return;
            if (!allowRequest('frame:' + ip, 'frame')) return ws.close(4429, '消息过于频繁');
            let message;
            try {
                message = JSON.parse(raw.toString());
                if (!message || typeof message !== 'object' || Array.isArray(message)) throw new Error();
            } catch { send(ws, { type: 'error', error: { code: 'INVALID_JSON', message: '消息必须是 JSON 对象。' } }); return; }
            try {
                if (!ws.room) {
                    if (message.type !== 'hello') throw new RuleError('AUTH_REQUIRED', '请先发送座位认证。', 401);
                    const guest = guests?.verify(message.accessToken);
                    if (guest) quota(guest.id,'connect');
                    if (!guest && !authorizeAccess(message.accessToken)) { ws.close(4401, '服务器访问认证失败'); return; }
                    const room = service.room(message.inviteCode);
                    const entries = [{ seatId: message.seatId, seatToken: message.seatToken }, ...(Array.isArray(message.seats) ? message.seats : [])];
                    if (entries.length > 6) throw new RuleError('TOO_MANY_SEATS', '每个连接最多管理六个座位。', 403);
                    for (const entry of entries) {
                        service.authenticate(room, entry?.seatId, entry?.seatToken, guest?.id);
                        if (room.credentials.get(entry.seatId).ownerSeatId !== message.seatId)
                            throw new RuleError('NOT_OWNER', '托管席认证失败。', 403);
                    }
                    if (guest) {
                        const connections = players.get(guest.id) || new Set();
                        for (const old of connections) {
                            if (old.readyState !== WebSocket.OPEN) connections.delete(old);
                        }
                        if (connections.size >= 2 && ![...connections].some(c=>c.room===room))
                            throw new RuleError('CONNECTION_LIMIT','此访客连接过多。',429);
                        ws.guest = guest;
                        connections.add(ws);
                        players.set(guest.id,connections);
                    }
                    ws.room = room;
                    ws.primarySeatId = message.seatId;
                    for (const entry of entries) {
                        if (ws.sessions.has(entry.seatId)) continue;
                        attach(room, entry.seatId);
                    }
                    finishHandshake();
                    ws.authenticated = true;
                    service.setConnected(room, ws.sessions, true);
                    ws.unsubscribe = service.subscribe(room, () => sync(ws));
                    sync(ws);
                    send(ws, { type: 'ready', primarySeatId: ws.primarySeatId, serverTime: Date.now() });
                    return;
                }
                if (ws.guest && ws.guest.expiresAt <= guests.now()) return ws.close(4408,'访客凭证到期');
                if (message.type === 'ping') { send(ws, { type: 'pong', nonce: message.nonce, serverTime: Date.now() }); return; }
                if (ws.guest) quota(ws.guest.id,'play');
                if (message.type === 'attach-seat') {
                    if (ws.sessions.size >= 6) throw new RuleError('TOO_MANY_SEATS', '每个连接最多管理六个座位。', 403);
                    service.authenticate(ws.room, message.seatId, message.seatToken, ws.guest?.id);
                    if (ws.room.credentials.get(message.seatId).ownerSeatId !== ws.primarySeatId)
                        throw new RuleError('NOT_OWNER', '托管席认证失败。', 403);
                    attach(ws.room, message.seatId);
                    if (!service.setConnected(ws.room, message.seatId, true)) sync(ws);
                    send(ws, { type: 'seat-ready', requestId: message.requestId, seatId: message.seatId });
                    return;
                }
                if (message.type === 'rematch' && ws.guest) {
                    service.vote(ws.room, ws.primarySeatId, message.matchId);
                    send(ws, { type: 'action-result', requestId: message.requestId, revision: ws.room.game.state.revision });
                    return;
                }
                if (message.type === 'prepare' || message.type === 'leave') {
                    service.lobby(ws.room, ws.primarySeatId, message);
                    send(ws, { type: 'action-result', requestId: message.requestId, revision: ws.room.game.state.revision });
                    if (!ws.sessions.has(ws.primarySeatId)) ws.close(1000);
                    return;
                }
                if (message.type === 'start') {
                    if (!allowRequest(`action:${ip}:${ws.primarySeatId}`, 'action')) throw new RuleError('RATE_LIMITED', '操作过于频繁，请稍后重试。', 429);
                    service.startForSeat(ws.room, ws.primarySeatId);
                    send(ws, { type: 'action-result', requestId: message.requestId, revision: ws.room.game.state.revision });
                    return;
                }
                if (message.type === 'action') {
                    if (!ws.sessions.has(message.seatId)) throw new RuleError('SEAT_NOT_ATTACHED', '该座位未在此连接认证。', 403);
                    if (!allowRequest(`action:${ip}:${message.seatId}`, 'action')) throw new RuleError('RATE_LIMITED', '行动过于频繁，请稍后重试。', 429);
                    service.actForSeat(ws.room, message.seatId, message);
                    send(ws, { type: 'action-result', requestId: message.requestId, revision: ws.room.game.state.revision });
                    return;
                }
                throw new RuleError('INVALID_MESSAGE', '不支持的实时消息类型。');
            } catch (error) {
                send(ws, { type: 'error', requestId: message.requestId, error: errorMessage(error) });
                if (!ws.authenticated) {
                    if (error.code === 'GUEST_EXPIRED') ws.close(4408,'访客凭证到期');
                    else if (error.status === 429) ws.close(4429,'连接过于频繁');
                    else if ([401,403,404].includes(error.status)) ws.close(4403,'座位认证失败');
                }
            }
        });

        ws.on('close', () => {
            finishHandshake();
            if (ws.guest) {
                const connections = players.get(ws.guest.id);
                connections?.delete(ws);
                if (!connections?.size) players.delete(ws.guest.id);
            }
            ws.unsubscribe?.();
            const room = ws.room;
            ws.room = null;
            ws.unsubscribe = null;
            ws.authenticated = false;
            if (!room) return;
            const seats = owners.get(room);
            const offline = [];
            for (const id of ws.sessions) {
                if (seats.get(id) !== ws) continue; // Superseded connections must not clear a restored seat.
                seats.delete(id);
                offline.push(id);
            }
            ws.sessions.clear();
            service.setConnected(room, offline, false);
        });
        ws.on('error', () => ws.terminate());
    });

    const heartbeat = setInterval(() => {
        for (const ws of wss.clients) {
            if (!ws.isAlive || ws.readyState !== WebSocket.OPEN) { ws.terminate(); continue; }
            if (ws.guest && ws.guest.expiresAt <= guests.now()) { ws.close(4408,'访客凭证到期'); continue; }
            ws.isAlive = false;
            ws.ping();
        }
    }, heartbeatMs);
    heartbeat.unref?.();

    function close() {
        clearInterval(heartbeat);
        server.off('upgrade', upgrade);
        server.off('close', close);
        for (const ws of wss.clients) ws.terminate();
        wss.close();
    }
    server.once('close', close);
    function diagnostics() {
        let onlineConnections = 0;
        const rooms = new Set(), online = new Set();
        for (const ws of wss.clients) {
            if (!ws.authenticated || ws.readyState !== WebSocket.OPEN) continue;
            onlineConnections++;
            rooms.add(ws.room);
            if (ws.guest) online.add(ws.guest.id);
        }
        return { onlinePlayers: guests ? online.size : onlineConnections, connections: wss.clients.size, maxConnections, onlineConnections, activeRooms: rooms.size };
    }
    return { wss, sync, close, diagnostics };
}

module.exports = { createRealtimeServer };
