#!/usr/bin/env node
'use strict';

const http = require('node:http');
const { RoomService } = require('./service.cjs');
const { RuleError } = require('./core.cjs');
const { version } = require('../package.json');

const JSON_LIMIT = 16 * 1024;

function send(response, status, body) {
    const data = JSON.stringify(body);
    response.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': Buffer.byteLength(data),
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'Access-Control-Allow-Origin': '*',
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

function createHttpServer(service = new RoomService()) {
    return http.createServer(async (request, response) => {
        response.setHeader('Access-Control-Allow-Origin', '*');
        response.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
        response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        if (request.method === 'OPTIONS') { response.writeHead(204); response.end(); return; }
        try {
            const url = new URL(request.url, 'http://localhost');
            const parts = routeParts(url.pathname);
            if (request.method === 'GET' && url.pathname === '/health') {
                send(response, 200, { ok: true, service: 'selene-demon-roulette', version, rooms: service.rooms.size });
                return;
            }
            if (request.method === 'POST' && url.pathname === '/v1/rooms') {
                send(response, 201, service.create(await readJson(request)));
                return;
            }
            if (parts[0] === 'v1' && parts[1] === 'rooms' && parts[2]) {
                const invite = parts[2];
                const operation = parts[3];
                if (parts.length !== 4) throw new RuleError('NOT_FOUND', '接口不存在。', 404);
                if (request.method === 'POST' && operation === 'join') {
                    send(response, 201, service.join(invite, await readJson(request)));
                    return;
                }
                if (request.method === 'POST' && operation === 'reconnect') {
                    send(response, 200, service.reconnect(invite, await readJson(request)));
                    return;
                }
                const body = request.method === 'POST' ? await readJson(request) : {};
                const options = {
                    seatId: url.searchParams.get('seatId') || body.seatId,
                    headers: request.headers,
                    body,
                    after: url.searchParams.get('after'),
                };
                if (request.method === 'POST' && operation === 'start') {
                    send(response, 200, service.start(invite, options));
                    return;
                }
                if (request.method === 'POST' && operation === 'actions') {
                    send(response, 200, service.act(invite, options));
                    return;
                }
                if (request.method === 'GET' && operation === 'state') {
                    send(response, 200, service.state(invite, options));
                    return;
                }
                if (request.method === 'GET' && operation === 'events') {
                    send(response, 200, service.events(invite, options));
                    return;
                }
            }
            throw new RuleError('NOT_FOUND', '接口不存在。', 404);
        } catch (error) {
            const status = Number(error.status) || 500;
            const body = { error: { code: error.code || 'INTERNAL_ERROR', message: status >= 500 ? '服务暂时无法处理请求。' : error.message } };
            if (error.currentRevision !== undefined) body.error.currentRevision = error.currentRevision;
            if (status >= 500) console.error('[Selene 恶魔轮盘]', error);
            send(response, status, body);
        }
    });
}

function startFromEnvironment() {
    const host = process.env.DEMON_ROULETTE_HOST || '127.0.0.1';
    const port = Number(process.env.DEMON_ROULETTE_PORT || 8787);
    if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('DEMON_ROULETTE_PORT 无效。');
    const server = createHttpServer();
    server.listen(port, host, () => {
        const address = server.address();
        console.log(`Selene 恶魔轮盘规则服务：http://${host}:${address.port}（不接收模型密钥）`);
    });
    return server;
}

if (require.main === module) startFromEnvironment();

module.exports = { createHttpServer, readJson, startFromEnvironment };
