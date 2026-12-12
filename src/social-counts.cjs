// A snapshot includes its named likes. Only add reactions that aren't already named.
function parseLikes(input) {
    const match = String(input ?? '').replace(/[,，\s]/g,'').match(/^(\d+(?:\.\d+)?)(万|亿|k|m|w)?\+?$/i);
    if (!match) return null;
    const factor = {万:1e4, 亿:1e8, k:1e3, m:1e6, w:1e4}[match[2]?.toLowerCase()] || 1;
    const count = Math.round(Number(match[1]) * factor);
    return Number.isSafeInteger(count) ? count : null;
}
function postLikes(payload = {}, reactions = []) {
    const raw = payload?.likes;
    const names = typeof raw === 'string' && parseLikes(raw) === null ? raw.split(/[、,，;；\n]/).map(name=>name.trim()).filter(Boolean) : [];
    const known = new Set(names);
    const snapshot = Array.isArray(payload?.counts) ? payload.counts.find(row=>row?.kind === '点赞')?.text : null;
    const base = parseLikes(snapshot) ?? parseLikes(payload?.likeCount) ?? parseLikes(raw) ?? 0;
    const additions = reactions.filter(row => !known.has(row.speaker));
    return { count: Math.max(base, known.size) + additions.length, names: [...new Set([...known, ...additions.map(row=>row.speaker).filter(Boolean)])] };
}
module.exports = { parseLikes, postLikes };
