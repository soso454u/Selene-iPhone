const { digest } = require('./domain.cjs');
const { storyDate } = require('./countdown.cjs');
const EXTRA_APPS = Object.freeze(['notes', 'fortune', 'sleep', 'hotsearch', 'radar', 'highlights', 'calendar']);
const REAL_APPS = Object.freeze(['inSync']);
const LIFE_HUB_APPS = Object.freeze(['wishlist', 'orders', 'calendar', 'sleep', 'radar', 'notes', 'treehole', 'fortune', 'weather']);
const LIFE_HUB_ENTRY = Object.freeze(['coupleSpace']);
const OPTIONAL_APPS = Object.freeze([...EXTRA_APPS, ...REAL_APPS, ...LIFE_HUB_ENTRY]);
const MERGED_SUB_APPS = Object.freeze(['contacts', 'moments', 'wallet', 'hotsearch', 'debug']);
const SUB_GAME_APPS = Object.freeze(['farm', 'kitchen', 'atelier', 'blindbox', 'nameplates', 'buddy']);
const appEnabled = (settings, key) => EXTRA_APPS.includes(key) ? !!settings.extraApps : REAL_APPS.includes(key) ? !!settings.realLink : LIFE_HUB_ENTRY.includes(key) ? !!settings.lifeHub : true;
const EXTRA_KINDS = ['notes', 'sleep', 'hotsearch', 'radar', 'highlights', 'real'];
const kindEnabled = (settings, kind) => kind === 'real' ? !!settings.realLink : !!settings.extraApps;
const LIMITS = { notes: 40, sleep: 90, hotsearch: 30, radar: 24, highlights: 120, real: 60 };
const record = value => value && typeof value === 'object' && !Array.isArray(value);
const text = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const safeId = id => typeof id === 'string' && /^[\w:-]{1,120}$/.test(id) && !['__proto__', 'prototype', 'constructor'].includes(id);
const validAnchor = a => record(a) && Number.isSafeInteger(a.length) && a.length >= 0 && typeof a.key === 'string' && /^(root|[a-z0-9]+:[a-z0-9]+)$/.test(a.key);
function cleanExtraItem(kind, row) {
    if (!record(row)) return null;
    if (kind === 'sleep') return ['morning','night','warning'].includes(row.type) ? { type: row.type, target: text(row.target,40), time: text(row.time,40), note: text(row.note,160), late: row.late === true } : null;
    if (kind === 'notes') return text(row.text,360) ? { author: text(row.author,40) || '我', text: text(row.text,360), color: ['butter','peach','mint','sky','lavender'].includes(row.color) ? row.color : 'butter', pinned: row.pinned === true } : null;
    if (kind === 'hotsearch') return text(row.title,80) ? { title: text(row.title,80), badge: ['爆','热','新','沸',''].includes(row.badge) ? row.badge : '热', heat: text(row.heat,24), summary: text(row.summary,320), comments: (Array.isArray(row.comments) ? row.comments : []).slice(0,6).map(c => ({ nickname: text(c?.nickname,32) || '路人', text: text(c?.text,240) })).filter(c => c.text) } : null;
    if (kind === 'radar') return text(row.name,40) ? { name: text(row.name,40), location: text(row.location,80), status: text(row.status,120), battery: Math.max(0,Math.min(100,Math.round(Number(row.battery) || 0))), updated: text(row.updated,40) } : null;
    if (kind === 'highlights') return text(row.text,600) ? { sourceId: text(row.sourceId,120), speaker: text(row.speaker,40) || '未知', text: text(row.text,600), kind: ['chat','post','transfer','manual'].includes(row.kind) ? row.kind : 'manual', tag: text(row.tag,24), note: text(row.note,160) } : null;
    if (kind === 'real' && row.type === 'weather') return text(row.note,80) ? { type:'weather', note:text(row.note,80) } : null;
    if (kind === 'real' && row.type === 'focus') {
        const startedAt = Number(row.startedAt), endedAt = Number(row.endedAt) || 0, minutes = Math.round(Number(row.minutes));
        return Number.isSafeInteger(startedAt) && startedAt > 0 && Number.isSafeInteger(endedAt) && endedAt >= 0 && minutes >= 1 && minutes <= 180
            ? { type:'focus', title:text(row.title,40), withId:text(row.withId,120), withName:text(row.withName,40), minutes, startedAt, endedAt } : null;
    }
    return null;
}
function cleanExtraKind(value, kind) {
    const items = value?.[kind];
    return Object.fromEntries(Object.entries(record(items) ? items : {}).filter(([id]) => safeId(id)).flatMap(([id,row]) => {
        if (!record(row) || !validAnchor(row.anchor)) return [];
        const anchor = { length: row.anchor.length, key: row.anchor.key };
        if (row.deleted === true) return [[id,{ deleted:true, anchor }]];
        const item = cleanExtraItem(kind,row);
        return item ? [[id,{ ...item, anchor, stamp: Number.isSafeInteger(row.stamp) && row.stamp>=0 ? row.stamp : 0, rpTime: text(row.rpTime,80) }]] : [];
    }));
}
function cleanExtra(value) {
    return Object.fromEntries(EXTRA_KINDS.map(kind => [kind, cleanExtraKind(value, kind)]));
}
function extraItems(value, kind, trail) {
    if (!EXTRA_KINDS.includes(kind)) return [];
    return Object.entries(cleanExtraKind(value, kind))
        .filter(([,row]) => !row.deleted && trail?.hashes[row.anchor.length] === row.anchor.key)
        .map(([id,row]) => ({id,...row}))
        .sort((a,b) => b.stamp-a.stamp || a.id.localeCompare(b.id));
}
const enabledExtra = (value, settings) => Object.fromEntries(Object.entries(cleanExtra(value)).filter(([kind]) => kindEnabled(settings, kind)));
const extraVersion = value => digest(JSON.stringify(cleanExtra(value)));
function saveExtraList(value, kind, items, { trail, anchor, rpTime, now=Date.now() }) {
    if (!EXTRA_KINDS.includes(kind) || !Array.isArray(items) || items.length>LIMITS[kind]) throw new Error('扩展记录已达上限，请先删除一条记录。');
    const result = cleanExtra(value), visible = extraItems(result,kind,trail), ids = new Set();
    for (const row of items) {
        if (!safeId(row?.id) || ids.has(row.id)) throw new Error('记录编号无效或重复。');
        const item = cleanExtraItem(kind,row);
        if (!item) throw new Error('请填写有效内容。');
        const old = result[kind][row.id];
        if (old && !visible.some(r => r.id===row.id)) throw new Error('记录已删除，或属于其他剧情分支，请重新打开应用。');
        ids.add(row.id);
        result[kind][row.id] = { ...item, anchor:old?.anchor || anchor, stamp:old?.stamp ?? now, rpTime:old?.rpTime ?? rpTime };
    }
    for (const row of visible) if (!ids.has(row.id)) result[kind][row.id] = {deleted:true,anchor:row.anchor};
    return result;
}
function mergeExtra(local, remote, restore=false) {
    const a=cleanExtra(local), b=cleanExtra(remote);
    return Object.fromEntries(EXTRA_KINDS.map(kind => [kind, Object.fromEntries([...new Set([...Object.keys(a[kind]),...Object.keys(b[kind])])].map(id => [id, a[kind][id]?.deleted ? a[kind][id] : b[kind][id]?.deleted ? b[kind][id] : restore ? b[kind][id] || a[kind][id] : a[kind][id] || b[kind][id]]))]));
}
const fortuneDate = (rpTime, now=new Date()) => storyDate(rpTime) || `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
// Short references only: never serialize a whole app, comments, or gallery.
function extraNoteText(value,kind,id,trail) {
    const row=extraItems(value,kind,trail).find(item=>item.id===id);
    if(!row)return '';
    const short=(value,max)=>text(value,max*2).replace(/[<>&\\\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,max);
    let summary='';
    if(kind==='notes')summary='冰箱贴：'+short(row.author,20)+' · '+short(row.text,66);
    if(kind==='sleep')summary='作息记录：'+short(row.target,20)+' · '+({morning:'早安打卡',night:'晚安打卡',warning:'记下一笔熬夜警告'}[row.type]||'打卡')+' · '+short(row.time,24)+(row.note?' · '+short(row.note,28):'');
    if(kind==='hotsearch')summary='热搜（剧情模拟）：'+short(row.title,42)+(row.summary?' · '+short(row.summary,38):'');
    if(kind==='radar')summary='行程卡片（参考）：'+short(row.name,18)+' · '+short(row.location,22)+' · '+short(row.status,22)+' · 电量'+row.battery+'%';
    if(kind==='highlights')summary='胶卷（收藏参考）：'+short(row.speaker,20)+' · '+short(row.text,60);
    // A running session is not a fact yet. The city is never part of the summary.
    if(kind==='real'&&row.type==='focus'&&row.endedAt)summary='玩家现实生活（场外参考）：专注了'+row.minutes+'分钟'+(row.title?' · '+short(row.title,30):'')+(row.withName?' · '+short(row.withName,20)+'陪着':'');
    if(kind==='real'&&row.type==='weather')summary='玩家现实天气（场外参考）：'+short(row.note,60);
    return short(summary,100);
}
module.exports={EXTRA_APPS,REAL_APPS,LIFE_HUB_APPS,LIFE_HUB_ENTRY,OPTIONAL_APPS,MERGED_SUB_APPS,SUB_GAME_APPS,appEnabled,kindEnabled,enabledExtra,EXTRA_KINDS,LIMITS,cleanExtraItem,cleanExtra,extraItems,extraVersion,saveExtraList,mergeExtra,fortuneDate,extraNoteText};
