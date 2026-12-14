'use strict';
const { createHmac, randomBytes, timingSafeEqual } = require('node:crypto');
const { RuleError } = require('./core.cjs');

// Stateless tokens survive restarts. A refresh credential never authorizes gameplay.
function guestAuth(secret, now = Date.now, accessMs = 30 * 60000) {
    if (typeof secret !== 'string' || Buffer.byteLength(secret) < 32)
        throw Error('DEMON_ROULETTE_GUEST_KEY 需单独生成至少 32 字节的随机密钥。');
    const sign = data => createHmac('sha256', secret).update(data).digest('base64url');
    function issue(kind, id, expires) {
        const data = [kind,id,expires,randomBytes(12).toString('base64url')].join('.');
        return data + '.' + sign(data);
    }
    function verify(token, kind = 'g1') {
        const fail = () => { throw new RuleError('GUEST_INVALID','访客凭证无效，请重新认证。',401); };
        if (typeof token !== 'string' || token.length > 180) fail();
        const parts = token.split('.');
        const mac = parts.pop();
        if (parts.length !== 4 || parts[0] !== kind || !/^[A-Za-z0-9_-]{43}$/.test(mac)
            || !timingSafeEqual(Buffer.from(mac),Buffer.from(sign(parts.join('.'))))) fail();
        const expiresAt = Number(parts[2]);
        if (expiresAt <= now()) throw new RuleError('GUEST_EXPIRED','访客凭证已过期。',401);
        return { id:parts[1], expiresAt };
    }
    function session(refresh) {
        const id = refresh === undefined ? randomBytes(18).toString('base64url') : verify(refresh,'r1').id;
        const expiresAt = now() + accessMs;
        return { guestToken:issue('g1',id,expiresAt), expiresAt, refreshToken:issue('r1',id,now()+7*86400000) };
    }
    return { verify, session, now };
}
module.exports = { guestAuth };
