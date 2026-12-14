'use strict';

const { WebSocketServer, WebSocket } = require('ws');
const { RuleError } = require('./core.cjs');

function createRealtimeServer({ server, service, acceptsOrigin, authorizeAccess, allowRequest, clientIp = request => request.socket.remoteAddress || 'unknown', heartbeatMs = 30000, authTimeoutMs = 10000 }) {
    const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });

    server.on('upgrade', (request, socket, head) => {
        if (!acceptsOrigin(request.headers.origin) || request.url.includes('?')) {
            socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); return;
        }
        let path = '';
        try { path = new URL(request.url, 'http://localhost').pathname; } catch {}
        if (path !== '/v1/ws') { socket.destroy(); return; }
        if (!allowRequest(`ws:${clientIp(request)}`, 'ws')) {
            socket.write('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n');
            socket.destroy();
            return;
        }
        wss.handleUpgrade(request, socket, head, ws => wss.emit('connection', ws, request));
    });

    function send(ws, message) {
        if (ws.bufferedAmount > 512 * 1024) return ws.terminate();
        if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(message));
    }
    function errorMessage(error) {
        const status = Number(error.status) || 500;
        return { code: error.code || 'INTERNAL_ERROR', message: status >= 500 ? '服务暂时无法处理请求。' : error.message,
            ...(error.currentRevision === undefined ? {} : { currentRevision: error.currentRevision }) };
    }
    function sync(ws) {
        if (!ws.room || !ws.sessions?.size) return;
        if (!service.rooms.has(ws.room.inviteCode) && ws.room.credentials.size) return ws.close(4404, '房间已结束');
        for (const id of ws.sessions) if (!ws.room.credentials.has(id)) ws.sessions.delete(id);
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
        const authTimer = setTimeout(() => ws.close(4401, '认证超时'), authTimeoutMs);
        authTimer.unref?.();
        ws.on('pong', () => { ws.isAlive = true; });

        function attach(room, seatId, token) {
            service.authenticate(room, seatId, token);
            if (room.credentials.get(seatId).ownerSeatId !== ws.primarySeatId) throw new RuleError('NOT_OWNER', '托管席认证失败。', 403);
            for (const other of roomConnections(room)) {
                if (other !== ws && other.sessions.has(seatId)) {
                    other.close(4001, '座位已在另一连接恢复');
                    other.sessions.delete(seatId);
                }
            }
            ws.sessions.add(seatId);
        }

        function roomConnections(room) {
            return Array.from(wss.clients).filter(client => client.room === room);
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
                    if (!authorizeAccess(message.accessToken)) { ws.close(4401, '服务器访问认证失败'); return; }
                    const room = service.room(message.inviteCode);
                    const entries = [{ seatId: message.seatId, seatToken: message.seatToken }, ...(Array.isArray(message.seats) ? message.seats : [])];
                    if (entries.length > 6) throw new RuleError('TOO_MANY_SEATS', '每个连接最多管理六个座位。', 403);
                    for (const entry of entries) {
                        service.authenticate(room, entry?.seatId, entry?.seatToken);
                        if (room.credentials.get(entry.seatId).ownerSeatId !== message.seatId)
                            throw new RuleError('NOT_OWNER', '托管席认证失败。', 403);
                    }
                    ws.room = room;
                    ws.primarySeatId = message.seatId;
                    for (const entry of entries) {
                        if (ws.sessions.has(entry.seatId)) continue;
                        attach(room, entry.seatId, entry.seatToken);
                    }
                    clearTimeout(authTimer);
                    ws.unsubscribe = service.subscribe(room, () => sync(ws));
                    ws.authenticated = true;
                    for (const seatId of ws.sessions) service.setConnected(room, seatId, true);
                    send(ws, { type: 'ready', primarySeatId: ws.primarySeatId, serverTime: Date.now() });
                    sync(ws);
                    return;
                }
                if (message.type === 'ping') { send(ws, { type: 'pong', nonce: message.nonce, serverTime: Date.now() }); return; }
                if (message.type === 'attach-seat') {
                    if (ws.sessions.size >= 6) throw new RuleError('TOO_MANY_SEATS', '每个连接最多管理六个座位。', 403);
                    attach(ws.room, message.seatId, message.seatToken);
                    service.setConnected(ws.room, message.seatId, true);
                    send(ws, { type: 'seat-ready', requestId: message.requestId, seatId: message.seatId });
                    sync(ws);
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
                if (!ws.authenticated && [401, 403, 404].includes(error.status)) ws.close(4403, '座位认证失败');
            }
        });

        ws.on('close', () => {
            clearTimeout(authTimer);
            ws.unsubscribe?.();
            const room = ws.room;
            ws.room = null;
            for (const seatId of ws.sessions) {
                if (!roomConnections(room).some(other => other.sessions.has(seatId))) service.setConnected(room, seatId, false);
            }
            ws.sessions.clear();
        });
        ws.on('error', () => {});
    });

    const heartbeat = setInterval(() => {
        for (const ws of wss.clients) {
            if (!ws.isAlive) { ws.terminate(); continue; }
            ws.isAlive = false;
            ws.ping();
        }
    }, heartbeatMs);
    heartbeat.unref?.();

    return {
        wss,
        sync,
        close() { clearInterval(heartbeat); for (const ws of wss.clients) ws.terminate(); wss.close(); },
    };
}

module.exports = { createRealtimeServer };
