const { moneyCents } = require('./wallet.cjs');
const { normalizeDate, countdownSummary } = require('./countdown.cjs');
const { digest } = require('./domain.cjs');
const LIFE_APPS = ['wallet', 'wishlist', 'orders', 'weather'];
const ORDER_CATEGORIES = Object.freeze({ takeout: '外卖', express: '快递', ticket: '票根' });
const ORDER_STATES = Object.freeze({
    takeout: ['待支付', '制作中', '配送中', '已送达', '已取消', '状态未知'],
    express: ['待发货', '运输中', '待取件', '已签收', '已取消', '状态未知'],
    ticket: ['待使用', '已使用', '已取消', '状态未知'],
});
const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const record = value => value && typeof value === 'object' && !Array.isArray(value);
const safeId = value => typeof value === 'string' && /^[A-Za-z0-9_:-]{1,100}$/.test(value) && !['__proto__','prototype','constructor'].includes(value);
const validAnchor = value => record(value) && Number.isSafeInteger(value.length) && value.length >= 0 && typeof value.key === 'string' && /^(?:root|[a-z0-9]+:[a-z0-9]+)$/.test(value.key);
const anchorId = anchor => 'a' + anchor.length + ':' + anchor.key;
const stamp = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
function cleanLink(value) {
    if (!record(value) || !validAnchor(value.anchor) || !value.anchor.length || typeof value.quote !== 'string' || !value.quote.trim() || value.quote.length > 360) return null;
    const title = text(value.title,120);
    if (!title) return null;
    return { anchor: { length:value.anchor.length, key:value.anchor.key }, quote:value.quote, title };
}
const linkActive = (link,trail) => !link || !trail || trail.hashes[link.anchor.length] === link.anchor.key;
function cleanWishRef(value) {
    return record(value) && safeId(value.id) && typeof value.scopeKey==='string' && /^[a-z0-9]+:[a-z0-9]+$/.test(value.scopeKey)
        ? {id:value.id,scopeKey:value.scopeKey} : null;
}
function wishRef(scope,id) { return cleanWishRef({scopeKey:digest(scope),id}); }
function wishCountdown(widget,state) {
    const ref=cleanWishRef(widget.wishRef);
    if (!ref) return {title:widget.title||'纪念日',...countdownSummary(widget.targetDate,widget.dateMode,state?.rpTime)};
    const row=state?.scope && state.trail && digest(state.scope)===ref.scopeKey && state.life?.wishlist?.[ref.id];
    if (!row || row.deleted || !linkActive(row.link,state.trail)) return {title:'共同清单',main:'暂不可用',sub:'仅在关联聊天与分支显示'};
    const info=countdownSummary(row.targetDate,'story',state.rpTime);
    return {title:row.title,...info,...(row.done ? {main:'已完成',sub:row.targetDate||'共同约定'} : {})};
}
function cleanEntry(kind, value) {
    if (!record(value)) return null;
    const link = cleanLink(value.link);
    if (value.deleted === true) return { deleted: true, ...(link ? {link} : {}) };
    const common = { stamp: stamp(value.stamp), rpTime: text(value.rpTime, 100), ...(link ? {link} : {}) };
    if (kind === 'wishlist') {
        const title = text(value.title, 120);
        const targetDate = normalizeDate(value.targetDate);
        return title ? { ...common, title, note: text(value.note, 200), done: value.done === true, ...(targetDate ? {targetDate} : {}) } : null;
    }
    const title = text(value.title, 80);
    if (!title || !Object.hasOwn(ORDER_CATEGORIES, value.category)) return null;
    const amount = Number.isSafeInteger(value.amount) && value.amount >= 0 && value.amount <= 99999999999 ? value.amount : null;
    return { ...common, category: value.category, title, detail: text(value.detail, 240), status: ORDER_STATES[value.category].includes(value.status) ? value.status : '状态未知', amount };
}
function cleanWeather(value) {
    if (!record(value) || !validAnchor(value.anchor)) return null;
    const anchor = { length: value.anchor.length, key: value.anchor.key };
    if (value.mode === 'auto') return { anchor, mode: 'auto' };
    if (value.mode !== 'manual') return null;
    const weather = { location: text(value.location,60), condition: text(value.condition,40), temp: text(value.temp,20), tip: text(value.tip,140) };
    return Object.values(weather).some(Boolean) ? { anchor, mode: 'manual', ...weather } : null;
}
function cleanLife(value) {
    const result = { wishlist: {}, orders: {}, weather: {} };
    for (const kind of ['wishlist','orders','weather']) {
        if (!record(value?.[kind])) continue;
        for (const [id, raw] of Object.entries(value[kind])) {
            if (!safeId(id)) continue;
            const entry = kind === 'weather' ? cleanWeather(raw) : cleanEntry(kind, raw);
            if (entry && (kind !== 'weather' || id === anchorId(entry.anchor))) result[kind][id] = entry;
        }
    }
    return result;
}
function lifeItems(value, kind, trail) {
    return Object.entries(value?.[kind] || {}).filter(([, item]) => !item.deleted && linkActive(item.link,trail)).map(([id,item]) => ({ ...item,id })).sort((a,b) => b.stamp - a.stamp || b.id.localeCompare(a.id));
}
// Tombstones survive local import and cross-device merging. Do not truncate
// historical/deleted IDs or silently replace whole lists with stale arrays.
function mergeLife(local, remote, preferRemote = false) {
    const a = cleanLife(local), b = cleanLife(remote);
    const merged = {};
    for (const kind of ['wishlist','orders','weather']) {
        merged[kind] = preferRemote ? { ...a[kind], ...b[kind] } : { ...b[kind], ...a[kind] };
        if (kind !== 'weather') for (const [id,row] of Object.entries({ ...a[kind], ...b[kind] })) if (a[kind][id]?.deleted || b[kind][id]?.deleted) merged[kind][id] = { deleted: true, ...((a[kind][id]?.link || b[kind][id]?.link) ? {link:a[kind][id]?.link || b[kind][id]?.link} : {}) };
    }
    return merged;
}
function mutateLife(value, data, { id, stamp: now, rpTime, anchor, link, trail }) {
    const life = cleanLife(value);
    if (data.kind === 'weather') {
        if (!validAnchor(anchor)) throw new Error('剧情已变化，请重新设置天气。');
        const next = cleanWeather({ ...data.item, anchor, mode: data.operation === 'reset' ? 'auto' : 'manual' });
        if (!['save','reset'].includes(data.operation) || !next) throw new Error('请填写至少一项剧情天气信息。');
        life.weather[anchorId(anchor)] = next; return life;
    }
    const kind = data.kind;
    if (!['wishlist','orders'].includes(kind)) throw new Error('未知生活应用。');
    const rows = life[kind];
    if (data.operation === 'add') {
        if (lifeItems(life, kind, trail).length >= 60) throw new Error('当前清单最多保留 60 条有效记录，请先移除不需要的记录。');
        if (!safeId(id) || Object.hasOwn(rows,id)) throw new Error('无法创建新记录。');
    } else {
        id = data.id;
        if (!safeId(id) || !rows[id] || rows[id].deleted || !linkActive(rows[id].link,trail)) throw new Error('这条记录已移除或不属于当前聊天。');
    }
    if (data.operation === 'delete') { rows[id] = { deleted: true, ...(rows[id].link ? {link:rows[id].link} : {}) }; return life; }
    if (data.operation === 'toggle' && kind === 'wishlist' && typeof data.done === 'boolean') {
        rows[id] = { ...rows[id], done: data.done }; return life;
    }
    if (!['add','edit'].includes(data.operation) || !record(data.item)) throw new Error('无效的编辑操作。');
    const common = data.operation === 'add' ? { stamp: now, rpTime, done: false, ...(link ? {link} : {}) } : rows[id];
    let input;
    if (kind === 'wishlist') {
        if (data.item.targetDate && !normalizeDate(data.item.targetDate)) throw new Error('请选择有效的目标日期或留空。');
        input = { ...common, title: data.item.title, note: data.item.note, targetDate: data.item.targetDate || '' };
    }
    else {
        const amount = text(data.item.amount,20);
        const cents = amount ? moneyCents(amount) : null;
        if (amount && cents == null) throw new Error('请填写有效的人民币金额（最多两位小数），或留空。');
        if (!Object.hasOwn(ORDER_CATEGORIES,data.item.category) || !ORDER_STATES[data.item.category].includes(data.item.status)) throw new Error('请选择有效的订单类型和状态。');
        input = { ...common, category: data.item.category, title: data.item.title, detail: data.item.detail, status: data.item.status, amount: cents };
    }
    const next = cleanEntry(kind,input);
    if (!next) throw new Error('请填写标题。');
    rows[id] = next; return life;
}
function manualWeather(life, trail) {
    const records = Object.values(life?.weather || {}).filter(row => trail?.hashes[row.anchor.length] === row.anchor.key);
    const latest = records.sort((a,b) => b.anchor.length - a.anchor.length)[0];
    return latest?.mode === 'manual' ? latest : null;
}
module.exports = { LIFE_APPS, ORDER_CATEGORIES, ORDER_STATES, cleanLife, lifeItems, mergeLife, mutateLife, manualWeather, linkActive, cleanLink, cleanWishRef, wishRef, wishCountdown };
