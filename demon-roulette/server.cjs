#!/usr/bin/env node
'use strict';

const http = require('node:http');
const https = require('node:https');
const { createHash, timingSafeEqual } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { RoomService } = require('./service.cjs');
const { RuleError } = require('./core.cjs');
const { createRealtimeServer } = require('./realtime.cjs');
const { JsonRoomStore } = require('./store.cjs');
const { guestAuth } = require('./guests.cjs');
const { version } = require('../package.json');

const JSON_LIMIT = 16 * 1024;
const DEFAULT_LIMITS = {
    list: [20,60000], createIp: [8,600000], guest: [12,60000], refresh: [30,60000], create: [4,60000], join: [12,60000],
    connect: [10,60000], play: [30,10000], http: [240, 60000], room: [30, 60000], ws: [30, 60000], frame: [300, 10000], action: [60, 10000] };

function secretEqual(actual, expected) {
    if (!expected) return true;
    if (typeof actual !== 'string') return false;
    const left = createHash('sha256').update(actual).digest();
    const right = createHash('sha256').update(expected).digest();
    return timingSafeEqual(left, right);
}

function createRateLimiter(limits = DEFAULT_LIMITS) {
    const buckets = new Map();
    let nextSweep = 0;
    return (key, type) => {
        const [maximum, windowMs] = limits[type] || DEFAULT_LIMITS[type];
        const now = Date.now();
        if (now >= nextSweep) {
            for (const [id, value] of buckets) if (now >= value.expires) buckets.delete(id);
            nextSweep = now + 10000;
        }
        const id = key + ':' + type;
        let bucket = buckets.get(id);
        if (!bucket || now >= bucket.expires) {
            if (!bucket && buckets.size >= 10000) return false;
            bucket = { expires: now + windowMs, count: 0 };
            buckets.set(id, bucket);
        }
        return ++bucket.count <= maximum;
    };
}

function send(response, status, body, allowedOrigin) {
    const data = JSON.stringify(body);
    response.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(data),
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        ...(allowedOrigin ? { 'Access-Control-Allow-Origin': allowedOrigin } : {}),
    });
    response.end(data);
}

async function readJson(request) {
    const length = Number(request.headers['content-length'] || 0);
    if (length > JSON_LIMIT) throw new RuleError('BODY_TOO_LARGE', '请求内容过大。', 413);
    let size = 0;
    const chunks = [];
    for await (const chunk of request) {
        size += chunk.length;
        if (size > JSON_LIMIT) throw new RuleError('BODY_TOO_LARGE', '请求内容过大。', 413);
        chunks.push(chunk);
    }
    if (!size) return {};
    let value;
    try { value = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
    catch { throw new RuleError('INVALID_JSON', '请求正文不是有效 JSON。'); }
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new RuleError('INVALID_JSON_BODY', '请求正文必须是 JSON 对象。');
    return value;
}

function routeParts(pathname) {
    try { return pathname.split('/').filter(Boolean).map(decodeURIComponent); }
    catch { throw new RuleError('INVALID_PATH', '请求路径无效。'); }
}

function createHttpServer(service = new RoomService(), options = {}) {
    const accessToken = options.accessToken || '';
    const guests = options.guestKey ? guestAuth(options.guestKey,options.now,options.accessMs) : null;
    service.guestMode = !!guests;
    const maintenance = !!options.maintenance;
    if (guests && (!accessToken || accessToken === options.guestKey)) throw Error('公共模式需要独立的运维口令。');
    const origins = (options.allowedOrigin || '*').split(',').map(s => s.trim());
    // HTTP and WS share this policy. Native clients can omit Origin; the
    // literal "null" sent by opaque browser origins is never an omission.
    const acceptsOrigin = origin => {
        if (origin === undefined) return true;
        if (!origin || origin === 'null' || /[,\s*]/.test(origin)) return false;
        if (!guests) return origins.includes('*') || origins.includes(origin);
        // The Tauri WebView sends this exact string; URL.origin would serialize it as "null".
        if (origin === 'tauri://localhost') return true;
        try {
            const u = new URL(origin);
            if (u.origin !== origin || u.port === '0') return false;
            return u.protocol === 'https:' || (u.protocol === 'http:'
                && ['localhost','127.0.0.1','[::1]'].includes(u.hostname));
        } catch { return false; }
    };
    const allowRequest = options.allowRequest || createRateLimiter(options.rateLimits);
    const authorizeAccess = token => secretEqual(token, accessToken);
    function quota(id, type) {
        if (id && !allowRequest('guest:'+id, type)) throw new RuleError('RATE_LIMITED','操作过于频繁，请稍后重试。',429);
    }
    const clientIp = request => {
        if (options.trustProxy) {
            const forwarded = String(request.headers['x-forwarded-for'] || '').split(',')[0].trim();
            if (forwarded) return forwarded.slice(0, 100);
        }
        return request.socket.remoteAddress || 'unknown';
    };
    const handler = async (request, response) => {
        const origin = request.headers.origin;
        response.setHeader('Vary', 'Origin');
        if (!acceptsOrigin(origin)) { response.writeHead(403); response.end(); return; }
        const allowedOrigin = !guests && origins.includes('*') ? '*' : origin;
        if (allowedOrigin) response.setHeader('Access-Control-Allow-Origin', allowedOrigin);
        response.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Selene-Access');
        response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');

        try {
            const ip = clientIp(request);
            if (!allowRequest(`http:${ip}`, 'http')) throw new RuleError('RATE_LIMITED', '请求过于频繁，请稍后重试。', 429);
            if (request.method === 'OPTIONS') { response.writeHead(204); response.end(); return; }
            const url = new URL(request.url, 'http://localhost');
            const parts = routeParts(url.pathname);
            if (request.method === 'GET' && url.pathname === '/health') {
                send(response, 200, { ok: true, service: 'selene-demon-roulette', version, rooms: service.rooms.size,
                    onlinePlayers: realtime.diagnostics().onlinePlayers, guestMode: !!guests, publicLobby: !!guests, maintenance,
                    websocket: true, persistence: Boolean(service.store), accessRequired: Boolean(accessToken) }, allowedOrigin);
                return;
            }
            const token = request.headers['x-selene-access'];
            const details = request.method === 'GET' && url.pathname === '/health/details';
            if ((!guests || details) && !authorizeAccess(token)) throw new RuleError('SERVER_ACCESS_REQUIRED', '服务器访问口令无效。', 401);
            if (details) {
                const { rss, heapUsed } = process.memoryUsage();
                const store = service.store;
                send(response, 200, {
                    ...realtime.diagnostics(), rooms: service.rooms.size, maxRooms: service.maxRooms,
                    rss, heapUsed, snapshotBytes: store?.sizeBytes ?? null,
                    writePending: Boolean(store?.pending || store?.writing), writeFailed: Boolean(store?.writeFailed),
                }, allowedOrigin);
                return;
            }
            if (maintenance) throw new RuleError('MAINTENANCE','服务器维护中，请稍后再试',503);
            if (guests && request.method === 'POST' && url.pathname === '/v1/guests') {
                const body = await readJson(request);
                quota(ip, body.refreshToken === undefined ? 'guest' : 'refresh');
                send(response,201,guests.session(body.refreshToken),allowedOrigin);
                return;
            }
            const guestId = guests?.verify(token).id;
            if (guestId && request.method === 'GET' && url.pathname === '/v1/rooms/public') {
                quota(guestId, 'list');
                send(response, 200, service.listRooms(guestId, Number(url.searchParams.get('page') ?? 1)), allowedOrigin);
                return;
            }
            if (guestId && request.method === 'POST' && url.pathname === '/v1/rooms/match') {
                quota(guestId, 'join');
                if (!allowRequest('room:' + ip, 'room')) throw new RuleError('RATE_LIMITED', '加入房间过于频繁，请稍后重试。', 429);
                const { name } = await readJson(request);
                send(response, 201, service.match(guestId, name), allowedOrigin);
                return;
            }
            if (request.method === 'POST' && url.pathname === '/v1/rooms') {
                if (guestId) quota(ip,'createIp');
                quota(guestId,'create');
                if (!allowRequest(`room:${ip}`, 'room')) throw new RuleError('RATE_LIMITED', '创建房间过于频繁，请稍后重试。', 429);
                send(response, 201, service.create(await readJson(request),guestId), allowedOrigin);
                return;
            }
            if (parts[0] === 'v1' && parts[1] === 'rooms' && parts[2]) {
                const invite = parts[2];
                const operation = parts[3];
                if (parts.length !== 4) throw new RuleError('NOT_FOUND', '接口不存在。', 404);
                if (request.method === 'POST' && operation === 'join') {
                    quota(guestId,'join');
                    if (!allowRequest(`room:${ip}`, 'room')) throw new RuleError('RATE_LIMITED', '加入房间过于频繁，请稍后重试。', 429);
                    send(response, 201, service.join(invite, { ...await readJson(request), ownerToken: service.bearerToken(request.headers) },guestId), allowedOrigin);
                    return;
                }
                if (request.method === 'POST' && operation === 'reconnect') {
                    send(response, 200, service.reconnect(invite, await readJson(request),guestId), allowedOrigin);
                    return;
                }
                const body = request.method === 'POST' ? await readJson(request) : {};
                const route = {
                    guestId,
                    seatId: url.searchParams.get('seatId') || body.seatId,
                    headers: request.headers,
                    body,
                    after: url.searchParams.get('after'),
                };
                if (typeof route.seatId !== 'string' || route.seatId.length > 64) route.seatId = '';
                if (request.method === 'POST' && operation === 'start') {
                    quota(guestId,'play');
                    if (!allowRequest(`action:${ip}:${route.seatId}`, 'action')) throw new RuleError('RATE_LIMITED', '操作过于频繁，请稍后重试。', 429);
                    send(response, 200, service.start(invite, route), allowedOrigin);
                    return;
                }
                if (request.method === 'POST' && operation === 'actions') {
                    quota(guestId,'play');
                    if (!allowRequest(`action:${ip}:${route.seatId}`, 'action')) throw new RuleError('RATE_LIMITED', '行动过于频繁，请稍后重试。', 429);
                    send(response, 200, service.act(invite, route), allowedOrigin);
                    return;
                }
                if (request.method === 'GET' && operation === 'state') {
                    send(response, 200, service.state(invite, route), allowedOrigin);
                    return;
                }
                if (request.method === 'GET' && operation === 'events') {
                    send(response, 200, service.events(invite, route), allowedOrigin);
                    return;
                }
            }
            throw new RuleError('NOT_FOUND', '接口不存在。', 404);
        } catch (error) {
            const known = error instanceof RuleError;
            const status = known ? error.status : 500;
            const body = { error: known ? { code: error.code, message: error.message }
                : { code: 'INTERNAL_ERROR', message: '服务暂时无法处理请求。' } };
            if (known && error.currentRevision !== undefined) body.error.currentRevision = error.currentRevision;
            if (!known) console.error('[Selene 恶魔轮盘] 请求处理失败');
            send(response, status, body, allowedOrigin);
        }
    };
    const server = options.tls ? https.createServer(options.tls, handler) : http.createServer(handler);
    const realtime = createRealtimeServer({ server, service, authorizeAccess, allowRequest,
        guests, maintenance, quota, acceptsOrigin, clientIp, maxConnections: options.maxConnections ?? (guests ? 128 : 1024), heartbeatMs: options.heartbeatMs, authTimeoutMs: options.authTimeoutMs });
    server.roomService = service;
    server.realtime = realtime;
    return server;
}

async function startFromEnvironment() {
    const host = process.env.DEMON_ROULETTE_HOST || '127.0.0.1';
    const port = Number(process.env.DEMON_ROULETTE_PORT || 8787);
    if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('DEMON_ROULETTE_PORT 无效。');
    const publicListen = !['127.0.0.1', '::1', 'localhost'].includes(host);
    const guestMode = process.env.DEMON_ROULETTE_GUESTS === '1';
    const guestKey = guestMode ? process.env.DEMON_ROULETTE_GUEST_KEY : undefined;
    if (guestMode && !guestKey) throw Error('必须设置 DEMON_ROULETTE_GUEST_KEY。');
    const accessToken = process.env.DEMON_ROULETTE_ACCESS_TOKEN || '';
    if ((publicListen || process.env.DEMON_ROULETTE_PUBLIC === '1') && !accessToken) {
        throw new Error('公网部署必须设置 DEMON_ROULETTE_ACCESS_TOKEN。');
    }
    const keyPath = process.env.DEMON_ROULETTE_TLS_KEY;
    const certPath = process.env.DEMON_ROULETTE_TLS_CERT;
    if (Boolean(keyPath) !== Boolean(certPath)) throw new Error('TLS 私钥和证书必须同时配置。');
    const tls = keyPath ? { key: readFileSync(keyPath), cert: readFileSync(certPath) } : null;
    const trustProxy = process.env.DEMON_ROULETTE_TRUST_PROXY === '1';
    if (publicListen && !tls && !trustProxy && process.env.DEMON_ROULETTE_ALLOW_INSECURE !== '1') {
        throw new Error('公网监听必须配置 HTTPS/WSS，或在受信反向代理后设置 DEMON_ROULETTE_TRUST_PROXY=1。');
    }
    if (guestMode && !tls && (!trustProxy || publicListen)) throw Error('公共模式需要 TLS 或回环地址上的可信 HTTPS 反代。');
    const allowedOrigin = process.env.DEMON_ROULETTE_ALLOWED_ORIGIN || '*';
    if (!guestMode && (publicListen || process.env.DEMON_ROULETTE_PUBLIC === '1') && /[*]|^\s*$/.test(allowedOrigin))
        throw new Error('公网部署必须配置 DEMON_ROULETTE_ALLOWED_ORIGIN。');
    if (guestMode && !process.env.DEMON_ROULETTE_DATA_FILE) throw Error('公共模式需要单独设置 DEMON_ROULETTE_DATA_FILE。');
    const store = new JsonRoomStore(process.env.DEMON_ROULETTE_DATA_FILE || join(process.cwd(), 'demon-roulette-data', 'rooms.json'));
    const maxRooms = Number(process.env.DEMON_ROULETTE_MAX_ROOMS ?? (guestMode ? 96 : 512));
    const maxConnections = Number(process.env.DEMON_ROULETTE_MAX_CONNECTIONS ?? (guestMode ? 128 : 1024));
    const service = new RoomService({ store, maxRooms });
    service.guestMode = guestMode;
    await service.init();
    const server = createHttpServer(service, {
        accessToken, guestKey, maintenance: process.env.DEMON_ROULETTE_MAINTENANCE === '1',
        tls,
        trustProxy,
        maxConnections,
        allowedOrigin,
    });
    const cleanup = setInterval(() => service.prune(), guestMode ? 60000 : 3600000);
    cleanup.unref();
    server.once('close', () => clearInterval(cleanup));
    server.store = store;
    server.listen(port, host, () => {
        const address = server.address();
        console.log(`Selene 恶魔轮盘规则服务：${tls ? 'https' : 'http'}://${host}:${address.port} · ${tls ? 'wss' : 'ws'} /v1/ws（不接收模型密钥）`);
    });
    return server;
}

if (require.main === module) {
    startFromEnvironment().then(server => {
        let closing = false;
        const shutdown = async () => {
            if (closing) return;
            closing = true;
            server.realtime.close();
            server.close(async () => {
                try { await server.store.flush(); process.exit(0); }
                catch { console.error('[Selene 恶魔轮盘] 停机时房档写入失败'); process.exit(1); }
            });
        };
        process.on('SIGTERM', shutdown);
        process.on('SIGINT', shutdown);
    }).catch(error => { console.error('[Selene 恶魔轮盘] 启动失败：', error.message); process.exitCode = 1; });
}

module.exports = { createHttpServer, readJson, startFromEnvironment, createRateLimiter, secretEqual, DEFAULT_LIMITS };
