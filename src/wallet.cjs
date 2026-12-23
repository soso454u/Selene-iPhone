const { PLAYER, clip } = require('./domain.cjs');

// Parse explicit RMB amounts as integer cents. No guessed currencies, floating
// sums, negatives, non-decimal forms or implicit amounts from narrative text.
function moneyCents(value) {
    if (!['string', 'number'].includes(typeof value)) return null;
    const match = String(value).trim().match(/^(?:[¥￥]\s*)?(\d{1,9})(?:\.(\d{1,2}))?$/);
    if (!match) return null;
    return Number(match[1]) * 100 + Number((match[2] || '').padEnd(2, '0'));
}
const moneyText = cents => cents == null ? '金额未明确' : `¥${(cents / 100).toFixed(2)}`;

function walletParts(row) {
    if (row.kind !== 'message' || !Array.isArray(row.participants) || !row.participants.includes(PLAYER) || !Array.isArray(row.audience) || !row.audience.includes(PLAYER)) return [];
    return (Array.isArray(row.payload?.components) ? row.payload.components : []).flatMap((part, index) => {
        if (!['red', 'pay'].includes(part?.type)) return [];
        return [{ index, type: part.type, amount: moneyCents(part.fields?.amount), state: typeof part.fields?.state === 'string' ? clip(part.fields.state, 60) : '', to: typeof part.fields?.to === 'string' ? clip(part.fields.to, 100) : '', note: typeof part.text === 'string' ? clip(part.text, 160) : '' }];
    });
}
const settled = new Set(['已领取', '已收款', '已接收', '已到账', '领取成功', '收款成功', '转账已收款', '已被领取']);
const pending = new Set(['待领取', '待收款', '待接收', '未领取', '未收款', '待确认']);
const returned = new Set(['已退回', '已退还', '已退款', '已过期', '已撤回', '已取消', '已拒收']);
function walletStatus(value) {
    return settled.has(value) ? 'settled' : pending.has(value) ? 'pending' : returned.has(value) ? 'returned' : 'unknown';
}
function walletSummary(rows, people = [], walletStates = null) {
    // Identity matching is restricted to participants, and ambiguous aliases
    // must not turn another person's transaction into the player's income.
    const peopleById = new Map(people.map(person => [person.id, person]));
    let income = 0, expense = 0, pendingCount = 0, unknownCount = 0;
    const entries = [];
    for (const row of rows) {
        if (!row.participants.includes(PLAYER) || !row.audience.includes(PLAYER) || !row.participants.includes(row.speakerId)) continue;
        const own = row.speakerId === PLAYER;
        const peers = [...new Set(row.participants.filter(id => id !== row.speakerId))];
        for (const part of row.wallet || []) {
            // If a named recipient is present, require a unique exact match.
            // A private chat with no explicit "to" has one unambiguous peer.
            const named = part.to ? peers.filter(id => id === part.to || peopleById.get(id)?.name === part.to || peopleById.get(id)?.aliases?.includes(part.to)) : [];
            const recipient = part.to ? named.length === 1 ? named[0] : null : peers.length === 1 ? peers[0] : null;
            if (!own && recipient !== PLAYER) continue;
            const effectiveState = walletStates?.[`${row.id}:${part.index}`] || part.state;
            const observed = walletStatus(effectiveState);
            const status = !recipient || observed === 'settled' && (part.amount == null || part.amount <= 0) ? 'unknown' : observed;
            if (status === 'settled') { if (own) expense += part.amount; else income += part.amount; }
            else if (status === 'pending') pendingCount++;
            else if (status === 'unknown') unknownCount++;
            entries.push({ id: row.id + ':' + part.index, thread: row.thread, rpTime: row.rpTime || '', own, type: part.type, amount: part.amount, status,
                state: effectiveState, note: part.note, peer: own ? (recipient ? peopleById.get(recipient)?.name || part.to || '对方' : part.to || '群聊 / 收款人未明确') : row.speaker || peopleById.get(row.speakerId)?.name || '对方' });
        }
    }
    return { entries, income, expense, net: income - expense, pendingCount, unknownCount };
}
module.exports = { moneyCents, moneyText, walletParts, walletStatus, walletSummary };
