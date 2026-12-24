const { PLAYER, active, before, clip, digest, makeEvent, socialAliases, socialNickname, threadKey, unique, storyDisclosure } = require('./domain.cjs');
const { contactDeleted, characterConversation } = require('./conversations.cjs');
const { chatTimeline, historicalTime } = require('./chat-time.cjs');

const PHONE_SECTIONS = {
    messages: ['聊天记录', 'messages'],
    notes: ['备忘录', 'edit'],
    drafts: ['草稿箱', 'notes'],
    album: ['私密相册', 'photo'],
    listening: ['听歌记录', 'music'],
    history: ['浏览记录', 'search'],
    cart: ['购物车', 'cart'],
};
const OPTIONAL_SECTIONS = new Set(['drafts', 'album', 'listening']);
const PHONE_CONTENT_PROTOCOL = `本轮只准备指定角色手机里的私人生活记录，供玩家以作者视角查看，不实际发送消息，不推进正文或 RP 时间。
一次请求返回所有选中栏目，不要求追加请求。按人物设定与有效剧情写简体中文内容，不捏造重大既往事实，不让其他角色自动知情。
仅输出 JSON 对象，按本轮指定栏目返回：
{"messages":[{"peer":"其他NPC的姓名","messages":[{"from":"owner","text":"手机主人发出的原话","time":"已知剧情时间或留空"},{"from":"peer","text":"对方的原话","time":""}]}],"notes":[{"title":"标题","content":"备忘内容","time":""}],"drafts":[{"target":"收件人或平台，如：给玩家未发出 / 朋友圈草稿","kind":"聊天草稿","content":"写了一半删掉或没勇气发出的内容","reason":"未发出的心理或缘由","time":""}],"album":[{"title":"照片或截屏简称","scene":"具体画面描写","note":"拍下或没舍得清空的心理备注","deleted":false,"daysLeft":27,"time":""}],"listening":[{"song":"歌名","artist":"歌手或曲风","plays":17,"mood":"单曲循环时的心境或深夜场景","time":""}],"history":[{"title":"浏览标题或搜索词","site":"网站或应用名","summary":"浏览内容摘要","time":""}],"cart":[{"name":"商品名","price":"模拟价格或留空","quantity":1,"reason":"规格或加入购物车的缘由","time":""}]}
messages 是手机主人与其他 NPC 的已存聊天记录，from 仅用 owner / peer；不得生成 user 的发言，也不得把玩家作为新聊天的对方。drafts 是未真正发出的草稿或删改残稿（可以写给玩家但未发出，因为并没有真的发送）。album 中约 1/3 条目可设为 "deleted":true，表示留在「最近删除」里还没清空的截屏或偷拍记录（daysLeft 为 1–30 整数）。listening 是最近循环播放的听歌记录。同一联系人的不同会话及会话内消息按时间先后排列。已有正文与聊天原话保留，不重复改写；模拟记录不代表此刻新发消息，不应覆盖已发生事实。
按本轮生成计划的数量准备：默认聊天 6 段会话，每段 4–10 句，备忘录、浏览记录和购物车各 10 条。会话可以是同一联系人在不同时期的聊天。上限为 12 段会话、每段 20 句、聊天共 120 句，其余每栏 30 条；没有合理记录时可少于目标或用空数组，未选栏目省略。
历史范围不限于当前剧情：结合人物年龄、经历、关系和已知时间线，呈现最近几天、几个月前乃至几年前的普通生活痕迹，不把所有记录都写成当前事件的延伸。不得把刚认识的人写成多年好友，也不编造重大过往。已知年月日用明确日期，只有相对时间依据时可写“三天前”“半个月前”“几年前”；时间锚点是本轮 RP 日期，无法确定就留空，不借用现实日期。
购物车不代表已购买或付款；浏览记录不提供虚构 URL，不访问真实网站。时间未知留空，不借用设备日期。只返回数据，不输出 HTML、脚本、分析或 Markdown。`;

function phoneSections(input = 'all') {
    const keys = input === 'all' ? Object.keys(PHONE_SECTIONS) : Array.isArray(input) ? unique(input) : [input];
    if (!keys.length || keys.some(key => !Object.hasOwn(PHONE_SECTIONS, key))) throw new Error('请至少选择一个有效的手机栏目。');
    return keys;
}

function phoneGenerationPlan(input = {}) {
    const count = (value, fallback, max) => {
        if (value == null) return fallback;
        if (!Number.isInteger(value) || value < 1 || value > max) throw new Error('生成数量无效，请在允许范围内选择。');
        return value;
    };
    return { 聊天会话数: count(input.conversations, 6, 12), 每段聊天句数: '4–10，最多20句，全部聊天最多120句', 每个生活栏目条数: count(input.items, 10, 30), 历史范围: '按人物经历跨时期，包括几天前、几个月前或几年前；时间以RP日期为准，不捏造重大经历。' };
}

function parsePhoneContents(raw, sections = 'all', { owner, playerNames = [] } = {}) {
    const keys = phoneSections(sections);
    let input;
    try { input = JSON.parse(String(raw).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')); }
    catch { throw new Error('角色手机内容不是有效 JSON，未保存，也不会自动重试。'); }
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('角色手机内容格式无效，未保存。');
    const text = (item, key, max, required = false) => {
        const value = item?.[key];
        if ((value != null && typeof value !== 'string') || (value?.length || 0) > max || (required && !value?.trim())) throw new Error('角色手机条目缺少内容或超出长度，未保存。');
        return clip(value, max);
    };
    const activeKeys = sections === 'all'
        ? keys.filter(key => !(OPTIONAL_SECTIONS.has(key) && input[key] === undefined))
        : keys;
    let messageCount = 0;
    return Object.fromEntries(activeKeys.map(key => {
        const rows = input[key];
        if (!Array.isArray(rows) || rows.length > (key === 'messages' ? 12 : 30)) throw new Error('角色手机栏目缺失或超过条数上限，未保存。');
        return [key, rows.map(item => {
            if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('角色手机条目无效，未保存。');
            if (key === 'messages') {
                const peer = text(item, 'peer', 60, true);
                if (/[<>\[\]{}\r\n]/.test(peer) || /^(?:owner|peer|user|player|char|npc|\$player|玩家|用户|我|你)$/i.test(peer) || [owner?.name, ...playerNames].filter(Boolean).includes(peer)) throw new Error('聊天对方必须是其他 NPC，不能替玩家生成发言。');
                if (!Array.isArray(item.messages) || !item.messages.length || item.messages.length > 20) throw new Error('生成的聊天记录格式无效，未保存。');
                messageCount += item.messages.length;
                if (messageCount > 120) throw new Error('生成聊天超过 120 句，未保存。');
                return { peer, messages: item.messages.map(message => {
                    if (!['owner', 'peer'].includes(message?.from)) throw new Error('聊天记录发送者必须是 owner 或 peer，未保存。');
                    return { from: message.from, text: text(message, 'text', 2000, true), time: text(message, 'time', 80) };
                }) };
            }
            if (key === 'notes') return { title: text(item, 'title', 100, true), content: text(item, 'content', 2000, true), time: text(item, 'time', 80) };
            if (key === 'drafts') return { target: text(item, 'target', 60), kind: text(item, 'kind', 24) || '未发草稿', content: text(item, 'content', 2000, true), reason: text(item, 'reason', 200), time: text(item, 'time', 80) };
            if (key === 'album') {
                const deleted = item.deleted === true;
                const rawScene = item.scene ?? item.description ?? item.content;
                if ((rawScene != null && typeof rawScene !== 'string') || (rawScene?.length || 0) > 1200 || !rawScene?.trim()) throw new Error('角色手机条目缺少内容或超出长度，未保存。');
                const days = Number.isInteger(item.daysLeft) && item.daysLeft >= 1 && item.daysLeft <= 30 ? item.daysLeft : 27;
                return { title: text(item, 'title', 80) || (deleted ? '最近删除照片' : '私人照片'), scene: clip(rawScene, 1200), note: text(item, 'note', 300), deleted, ...(deleted ? { daysLeft: days } : {}), time: text(item, 'time', 80) };
            }
            if (key === 'listening') {
                const plays = item.plays == null ? 1 : item.plays;
                if (!Number.isInteger(plays) || plays < 1 || plays > 9999) throw new Error('听歌播放次数无效，未保存。');
                return { song: text(item, 'song', 120, true), artist: text(item, 'artist', 80), plays, mood: text(item, 'mood', 300), time: text(item, 'time', 80) };
            }
            if (key === 'history') return { title: text(item, 'title', 200, true), site: text(item, 'site', 100), summary: text(item, 'summary', 1000), time: text(item, 'time', 80) };
            const quantity = item.quantity ?? 1;
            if (!Number.isInteger(quantity) || quantity < 1 || quantity > 999) throw new Error('购物车商品数量无效，未保存。');
            return { name: text(item, 'name', 150, true), price: text(item, 'price', 100), quantity, reason: text(item, 'reason', 500), time: text(item, 'time', 80) };
        })];
    }));
}

function phoneContents(rows, owner, trail, sections = Object.keys(PHONE_SECTIONS)) {
    const result = {}, stopped=new Set();
    for (const row of rows.filter(row => row.kind === 'phoneSnapshot' && row.speakerId === owner && sections.includes(row.payload?.section) && active(row, trail)).sort((a,b)=>b.stamp-a.stamp||b.id.localeCompare(a.id))) {
        const section=row.payload.section;if(stopped.has(section))continue;
        try {
            const items=parsePhoneContents(JSON.stringify({[section]:row.payload.items}),section)[section];
            const saved=result[section] ||= {items:[],itemSources:[],rpTime:row.rpTime,sourceId:row.id};
            const seen=new Set(saved.items.map(i=>JSON.stringify(i)));
            for(const [index,item] of items.entries()){const key=JSON.stringify(item);if(seen.has(key))continue;seen.add(key);saved.items.push(item);saved.itemSources.push({id:row.id,index});}
            if(!row.payload.append)stopped.add(section);
        } catch {}
    }
    return result;
}

function characterMessages(rows, owner, trail, people, settings = {}) {
    const existing = rows.filter(row => active(row, trail) && ['message', 'call'].includes(row.kind) && row.participants.includes(owner) && row.audience.includes(owner));
    const generated = [];
    const aliases = socialAliases(settings);
    const snapshots = new Map(), sources = new Map();
    for (const row of rows) {
        if (row.kind !== 'phoneSnapshot' || row.payload?.section !== 'messages') continue;
        if (!sources.has(row.id)) sources.set(row.id, row);
        if (!snapshots.has(row.speakerId)) snapshots.set(row.speakerId, []);
        snapshots.get(row.speakerId).push(row);
    }
    for (const [id, bucket] of snapshots) {
        const saved = phoneContents(bucket, id, trail, ['messages']).messages;
        if (!saved) continue;
        for (const [mergedIndex, conversation] of saved.items.entries()) {
            const ref=saved.itemSources?.[mergedIndex]||{id:saved.sourceId,index:mergedIndex};
            const source=sources.get(ref.id),index=ref.index;
            const target = aliases.get(conversation.peer) || conversation.peer;
            const peer = people.find(person => person.id === target || person.name === target) || people.find(person => person.name === conversation.peer) || { id: `screen:${digest(conversation.peer)}`, name: conversation.peer };
            if (peer.id === PLAYER || peer.id === id || ![id, peer.id].includes(owner)) continue;
            const author = people.find(person => person.id === id) || { id, name: source.speaker };
            for (const [offset, message] of conversation.messages.entries()) {
                const from = message.from === 'owner' ? author : peer;
                generated.push({ ...source, id: `${source.id}:${index}:${offset}`, sourceId: source.id, generatedPhone: true, kind: 'message', stamp: source.stamp + (index * 20 + offset) / 1000,
                    speakerId: from.id, speaker: from.name, participants: [id, peer.id], audience: [id, peer.id], names: [author.name, peer.name], audienceNames: [author.name, peer.name],
                    thread: threadKey([id, peer.id]), text: message.text, rpTime: historicalTime(message.time, source.rpTime), timeBase: source.rpTime, payload: undefined, quote: '' });
            }
        }
    }
    if (generated.length) {
        const signature = row => JSON.stringify([row.thread, row.speakerId, row.text, row.rpTime || '']);
        const originals = new Set(existing.map(signature));
        // Repeated real sends are real messages. Only avoid a generated copy of one.
        for (const row of generated) if (!originals.has(signature(row))) existing.push(row);
    }
    return existing.sort((a, b) => b.stamp - a.stamp || b.id.localeCompare(a.id));
}

function phoneDisclosure(rows, owner, trail, people, settings, sections, thread = '') {
    const selected = phoneSections(sections);
    const contentSections = selected.filter(section => section !== 'messages');
    const contents = contentSections.length ? phoneContents(rows, owner.id, trail, contentSections) : {};
    const chats = selected.includes('messages') ? characterMessages(rows, owner.id, trail, people, settings) : [];
    return selected.map(section => {
        const items = section === 'messages' ? [...chats].reverse().filter(row => !thread || row.thread === thread).map(row => ({ from: row.speaker, participants: row.names, text: row.text, time: row.rpTime || '', ...(row.quote ? { quote: row.quote } : {}),
            ...(row.participants.length >= 3 ? { group: { id: row.thread, name: row.payload?.group?.name || '群聊', members: row.names } } : {}),
            ...(row.payload?.components?.length ? { attachments: row.payload.components.map(part => ({ type: part.type, text: part.text, fields: Object.fromEntries(Object.entries(part.fields || {}).filter(([key]) => !['src', 'url'].includes(key))) })) } : {}) })) : (contents[section]?.items || []).map(item => ({ ...item, time: historicalTime(item.time, contents[section].rpTime) }));
        return storyDisclosure({ section, items });
    });
}

// A compact preview is a bounded selection, not AI-generated or invented facts.
function compactPhoneDisclosure(entries) {
    const short=(value,max=60)=>String(value??'').replace(/\s+/g,' ').trim().slice(0,max);
    return entries.map(({section,items})=>({section,items:(section==='messages'?items.slice(-2):items.slice(0,2)).map(item=>{
        if(section==='messages') return {from:short(item.from,32),participants:(item.participants||[]).map(name=>short(name,32)),text:short(item.text,100),time:short(item.time,24),...(item.group?{group:{id:item.group.id,name:short(item.group.name,24),members:item.group.members}}:{}),...(item.attachments?.length?{attachments:item.attachments.slice(0,2).map(part=>({type:part.type,text:short(part.text,32),fields:{}}))}:{})};
        if(section==='notes')return {title:short(item.title,40),content:short(item.content,100),time:short(item.time,24)};
        if(section==='drafts')return {target:short(item.target,32),kind:short(item.kind,20),content:short(item.content,100),reason:short(item.reason,48),time:short(item.time,24)};
        if(section==='album')return {title:short(item.title,40),scene:short(item.scene,100),note:short(item.note,48),deleted:item.deleted===true,...(item.deleted?{daysLeft:item.daysLeft||27}:{}),time:short(item.time,24)};
        if(section==='listening')return {song:short(item.song,40),artist:short(item.artist,32),plays:item.plays||1,mood:short(item.mood,64),time:short(item.time,24)};
        if(section==='history')return {title:short(item.title,40),site:short(item.site,24),summary:short(item.summary,64),time:short(item.time,24)};
        return {name:short(item.name,40),quantity:item.quantity,price:short(item.price,20),reason:short(item.reason,64),time:short(item.time,24)};
    })}));
}
function disclosureEvents(session, owner, entries, stamp = Date.now()) {
    const selected = entries.filter(entry => entry.items.length);
    if (!selected.length) throw new Error('所选栏目还没有记录，请先生成或读取聊天。');
    if (JSON.stringify(selected).length > 24000) throw new Error('所选记录超过 24000 字，请分次选择栏目，或在聊天详情中只同步当前会话。');
    return selected.map(({ section, items }, index) => makeEvent(session.scope, session.trail, { kind: 'phoneReveal', speakerId: owner.id, participants: [owner.id], audience: [owner.id],
        thread: `character-phone:${owner.id}`, text: `${owner.name}的${PHONE_SECTIONS[section][0]}（供本轮剧情查阅）`,
        payload: { phoneDisclosure: { ownerId: owner.id, ownerName: owner.name, section, items } } }, session.people,
        { id: `reveal:${digest(JSON.stringify([owner.id, section, items, before(session.trail)]))}`, stamp: stamp + index, sync: true }));
}

const CHARACTER_VIBES = {
    noir: { label: '冷黑极简', match: /冷漠|克制|高冷|总裁|律师|医生|禁欲|冷静|黑客|侦探|杀手|暗黑|寡言|极简/i },
    warm: { label: '暖米治愈', match: /温柔|软萌|治愈|甜|学妹|厨师|咖啡|猫|暖|阳光|可爱|邻家|害羞|笨拙/i },
    vivid: { label: '明快活力', match: /元气|活泼|偶像|明星|辣妹|开朗|运动|爱豆|博主|外向|戏精|张扬/i },
    cyber: { label: '赛博霓虹', match: /赛博|电竞|游戏|主播|科技|黑客|霓虹|夜店|朋克|未来|机械|酒吧/i },
    ink: { label: '素墨清雅', match: /古风|师尊|仙|剑|道|国风|书生|茶|画|琴|诗|民国|清冷|淡雅/i },
    sunset: { label: '落日复古', match: /文艺|摄影|画家|乐队|胶片|复古|诗|自由|流浪|海边|浪漫|爵士/i },
};
const CHARACTER_VIBE_KEYS = Object.keys(CHARACTER_VIBES);

function resolveCharacterTheme(owner, state = {}) {
    if (!owner) return 'noir';
    const manual = state?.prefs?.charThemes?.[owner.id];
    if (manual && manual !== 'auto' && Object.hasOwn(CHARACTER_VIBES, manual)) return manual;
    const raw = [owner.notes, owner.description, owner.personality, owner.source].filter(Boolean).join(' ');
    for (const [key, meta] of Object.entries(CHARACTER_VIBES)) {
        if (meta.match.test(raw)) return key;
    }
    const seed = digest(owner.name || owner.id || 'char');
    const index = parseInt(String(seed).slice(0, 6), 16) % CHARACTER_VIBE_KEYS.length;
    return CHARACTER_VIBE_KEYS[Number.isFinite(index) ? index : 0];
}

function characterBatteryPercent(owner, state) {
    try {
        const list = state?.prefs?.extra?.radar?.items;
        if (Array.isArray(list)) {
            const hit = list.find(item => item && (item.personId === owner?.id || item.name === owner?.name) && Number.isFinite(Number(item.battery)));
            if (hit) return Math.max(5, Math.min(100, Math.round(Number(hit.battery))));
        }
    } catch {}
    const time = state?.rpTime || '';
    const hour = time.match(/(\d{1,2}):\d{2}/);
    if (hour) {
        const h = Number(hour[1]);
        if (h >= 0 && h < 5) return 14;
        if (h >= 22) return 28;
    }
    const seed = parseInt(String(digest((owner?.id || '') + ':bat')).slice(0, 4), 16);
    return Number.isFinite(seed) ? 45 + (seed % 50) : 78;
}

class CharacterPhone {
    constructor(phone) { this.phone = phone; this.pending = new Set(); this.unlocked = new Set(); this.pinInput = ''; this.pinAttempts = 0; this.peekMode = 'stealth'; this.peekSteps = 0; this.albumFilter = 'all'; this.reset(); }
    reset() { this.owner = ''; this.app = 'home'; this.thread = ''; this.scope = ''; this.draft = ''; this.sender = ''; this.pinInput = ''; this.pinAttempts = 0; this.peekSteps = 0; this.albumFilter = 'all'; }
    back() {
        if (this.thread) { this.thread = ''; this.draft = ''; this.sender = ''; }
        else if (this.app !== 'home') this.app = 'home';
        else { this.phone.navigate('home'); return; }
        this.phone.render(this.phone.state);
    }
    get title() { return this.thread ? this.chatName || '聊天记录' : this.app === 'home' ? '角色手机' : PHONE_SECTIONS[this.app]?.[0] || '角色手机'; }
    home() { this.app = 'home'; this.thread = ''; this.draft = ''; this.sender = ''; this.phone.render(this.phone.state); }
    ownerFor(state, people = state.people.filter(person => person.id !== PLAYER)) {
        return (this.scope === state.scope && people.find(person => person.id === this.owner)) ||
            people.find(person => person.current) || people[0];
    }
    render(state) {
        const p = this.phone, el = p.el.bind(p);
        if (this.scope !== state.scope) { this.reset(); this.scope = state.scope; }
        const people = state.people.filter(person => person.id !== PLAYER);
        const owner = this.ownerFor(state, people);
        if (!owner) return el('p', 'empty', '当前聊天还没有可查看的角色。');
        this.owner = owner.id;
        if (state.characterPhoneOwner && state.characterPhoneOwner !== owner.id) return el('p', 'empty', '正在读取角色手机…');
        const records = state.characterPhoneRows || [];
        // Retain derived data only while this particular page snapshot is alive.
        this.views ??= new WeakMap();
        let view = this.views.get(state);
        if (!view || view.owner !== owner.id) {
            view = { owner:owner.id };
            this.views.set(state, view);
        }
        const rows = this.app === 'home' || this.app === 'messages'
            ? view.messages ??= characterMessages(records, owner.id, state.trail, state.people, state.settings) : [];
        const contents = this.app === 'messages' ? {} :
            view.contents ??= phoneContents(records, owner.id, state.trail, Object.keys(PHONE_SECTIONS).filter(key => key !== 'messages'));
        const staged = this.app === 'home' ? records.filter(row => row.kind === 'phoneReveal' && row.speakerId === owner.id && active(row, state.trail) && row.sync !== false && !state.trail.byEvent.has(row.id)) : [];
        const choose = p.select(people.map(person => [person.id, person.name]), owner.id);
        choose.setAttribute('aria-label', '选择要查看的角色手机'); choose.title = owner.name;
        choose.onchange = () => { this.owner = choose.value; this.app = 'home'; this.thread = ''; this.draft = ''; this.sender = ''; this.peekSteps = 0; this.albumFilter = 'all'; p.render(p.state); p.action('refresh'); };
        const generate = p.button('', () => this.editor(owner, this.app === 'home' ? 'all' : this.app), 'character-phone-generate', '生成手机内容');
        const generating = this.pending.has(`${state.scope}:${owner.id}`);
        generate.append(p.icon('spark'), el('span', '', generating ? '生成中…' : '生成资料')); generate.disabled = generating;
        const sync = p.button('', () => this.syncEditor(state, owner), `character-phone-sync${staged.length ? ' has-pending' : ''}`, '同步剧情');
        sync.append(p.icon('sync'), el('span', '', staged.length ? `待同步 · ${staged.length}` : '同步剧情'));
        const lock = state.prefs?.charLocks?.[owner.id];
        const lockKey = `${state.scope}:${owner.id}`;
        const locked = !!(lock?.enabled && /^\d{4}$/.test(lock.pin) && !this.unlocked.has(lockKey));
        const lockBtn = p.iconButton('lock', `${owner.name} 手机密码锁`, () => this.lockEditor(state, owner, lock, lockKey), `character-phone-lock${lock?.enabled ? ' is-armed' : ''}`);
        const vibe = resolveCharacterTheme(owner, state);
        const manualVibe = state?.prefs?.charThemes?.[owner.id] || 'auto';
        const vibeBtn = p.iconButton('palette', `切换 ${owner.name} 手机主题`, () => this.themePicker(state, owner, vibe, manualVibe), 'character-phone-vibe-btn');
        const battery = characterBatteryPercent(owner, state);
        const identity = el('div', 'character-phone-owner',
            el('span', `cp-avatar-ring${this.peekMode === 'real' ? ' is-live' : ''}`, p.avatar(owner)),
            el('div', 'list-info', choose, el('small', battery <= 20 ? 'is-low' : '', `${CHARACTER_VIBES[vibe]?.label || '默认'} · 电量 ${battery}%`)));
        const topHead = el('div', 'character-phone-top-row',
            identity,
            el('div', 'character-phone-util', p.helpButton?.('角色手机', '这是作者视角查看的角色私人记录，不会自动加入正文；需要剧情查阅时点「同步剧情」。', '草稿箱保留角色写了一半未发出的内容；点调色盘可切换 TA 的手机桌面风格；点锁头可设置或让 AI 生成 4 位密码谜题。'), vibeBtn, lockBtn)
        );
        const top = el('div', 'character-phone-top', topHead, el('div', 'character-phone-actions', generate, sync));
        if (locked) {
            const lockedView = this.renderLockScreen(state, owner, lock, lockKey, top);
            const wrapped = el('div', 'cp-handset-frame', lockedView);
            wrapped.dataset.vibe = vibe;
            return wrapped;
        }
        const changeApp = app => {
            this.app = app; this.thread = ''; this.draft = ''; this.sender = '';
            if (this.peekMode === 'real' && app !== 'home') {
                const sectionItems = app === 'messages' ? rows : (contents[app]?.items || []);
                const snippet = app === 'messages' ? sectionItems[0]?.text : sectionItems[0]?.title || sectionItems[0]?.content || sectionItems[0]?.scene || sectionItems[0]?.song || sectionItems[0]?.name || '';
                const highRisk = app === 'drafts' || app === 'album';
                p.render(p.state);
                this.recordPeek(state, owner, PHONE_SECTIONS[app]?.[0] || app, snippet, highRisk);
                return;
            }
            p.render(p.state);
        };
        const peekBar = el('div', 'character-peek-bar',
            p.button('无痕偷看', () => { this.peekMode = 'stealth'; this.peekSteps = 0; p.render(p.state); }, `peek-mode-btn${this.peekMode === 'stealth' ? ' active' : ''}`, '上帝视角无痕浏览，不影响剧情'),
            p.button('真实拿手机', () => { this.peekMode = 'real'; this.peekSteps = 0; p.render(p.state); }, `peek-mode-btn${this.peekMode === 'real' ? ' active is-real' : ''}`, '沉浸式拿起角色手机翻看，有概率误触被抓包')
        );
        const peekStatus = this.peekMode === 'real'
            ? el('div', 'character-peek-status',
                el('span', 'cp-pulse-dot'),
                el('span', 'cp-peek-text', this.peekSteps ? `已翻看 ${this.peekSteps} 处私密角落 · 小心被抓包` : '屏息翻看中 · 别误触亮屏'),
                p.button('摊牌问TA', () => this.openPeekIncident(state, owner, { sectionTitle: this.title, snippet: '', manual: true }), 'link'))
            : null;
        if (this.app === 'home') {
            const deletedAlbumCount = (contents.album?.items || []).filter(item => item.deleted).length;
            const totalRecords = rows.length + Object.values(contents).reduce((sum, section) => sum + (section?.items?.length || 0), 0);
            const filledApps = Object.keys(PHONE_SECTIONS).filter(key => (key === 'messages' ? rows.length : contents[key]?.items?.length || 0) > 0).length;
            const dockKeys = ['messages', 'album', 'drafts', 'listening'];
            const gridKeys = Object.keys(PHONE_SECTIONS).filter(key => !dockKeys.includes(key));
            const makeTile = (key, compact = false) => {
                const [title, icon] = PHONE_SECTIONS[key];
                const count = key === 'messages' ? rows.length : contents[key]?.items.length || 0;
                const badgeText = key === 'album' && deletedAlbumCount ? `删${deletedAlbumCount}` : count > 0 ? String(count > 99 ? '99+' : count) : '';
                const button = p.button('', () => changeApp(key), `cp-app-tile${compact ? ' is-dock' : ''}${count ? ' has-items' : ''}`, `查看角色${title}`);
                button.dataset.characterApp = key;
                const iconBox = el('span', `app-icon cp-icon-box ${key === 'messages' ? 'app-messages' : `character-icon-${key}`}`,
                    p.homeAppIcon(icon),
                    badgeText ? el('i', `cp-badge${key === 'album' && deletedAlbumCount ? ' is-alert' : ''}`, badgeText) : null
                );
                button.append(iconBox, el('span', 'cp-app-label', title));
                return button;
            };
            const grid = el('div', 'cp-app-grid', ...gridKeys.map(key => makeTile(key, false)));
            const dock = el('div', 'cp-dock', ...dockKeys.map(key => makeTile(key, true)));
            const song = contents.listening?.items?.[0];
            const draftCount = contents.drafts?.items?.length || 0;
            const latestTrace = rows[0]?.text
                ? `微信 · ${rows[0].text.slice(0, 36)}`
                : contents.drafts?.items?.[0]?.content
                    ? `草稿 · ${contents.drafts.items[0].content.slice(0, 36)}`
                    : contents.notes?.items?.[0]?.title
                        ? `备忘 · ${contents.notes.items[0].title.slice(0, 36)}`
                        : '点「生成资料」查看 TA 的日常';
            const wallpaperWidget = el('section', `cp-wallpaper-widget${this.peekMode === 'real' ? ' is-real-peek' : ''}`,
                el('div', 'cp-wall-main',
                    el('strong', 'cp-wall-title', song ? `♫ ${song.song}` : draftCount ? `${draftCount} 条未发草稿` : `${totalRecords} 条私密记录`),
                    el('small', 'cp-wall-sub', song ? `${song.artist || '单曲循环'}${song.plays ? ` · 循环 ${song.plays} 次` : ''}` : `已收录 ${filledApps} / ${Object.keys(PHONE_SECTIONS).length} 个应用`)
                )
            );
            const traceStrip = el('div', 'cp-trace-strip', el('span', 'cp-trace-dot'), el('span', '', latestTrace));
            const inner = el('div', 'character-phone character-phone-home', top, peekBar, peekStatus, wallpaperWidget, grid, traceStrip, dock);
            const wrapped = el('div', 'cp-handset-frame', inner);
            wrapped.dataset.vibe = vibe;
            return wrapped;
        }
        let body;
        if (this.app === 'messages') body = this.messages(state, owner, rows);
        else if (this.app === 'album') {
            const allEntries = (contents.album?.items || []).map(item => ({ ...item, time: historicalTime(item.time, contents.album.rpTime) }));
            const deletedItems = allEntries.filter(item => item.deleted);
            const normalItems = allEntries.filter(item => !item.deleted);
            const visible = this.albumFilter === 'deleted' ? deletedItems : this.albumFilter === 'normal' ? normalItems : allEntries;
            const filters = el('div', 'character-album-filters',
                p.button(`全部 ${allEntries.length}`, () => { this.albumFilter = 'all'; p.render(p.state); }, this.albumFilter === 'all' ? 'active' : ''),
                p.button(`相册 ${normalItems.length}`, () => { this.albumFilter = 'normal'; p.render(p.state); }, this.albumFilter === 'normal' ? 'active' : ''),
                p.button(`最近删除 ${deletedItems.length}`, () => {
                    this.albumFilter = 'deleted';
                    p.render(p.state);
                    this.recordPeek(state, owner, '最近删除相册', deletedItems[0]?.scene || '', true);
                }, this.albumFilter === 'deleted' ? 'active is-danger' : ''));
            body = el('div', 'character-phone-records character-records-album', filters,
                ...visible.map(item => el('article', `character-photo-card${item.deleted ? ' is-deleted' : ''}`,
                    el('div', 'photo-card-head',
                        el('span', `photo-card-badge${item.deleted ? ' is-deleted' : ''}`, item.deleted ? `最近删除 · 剩 ${item.daysLeft || 27} 天` : '私密相册'),
                        item.time ? el('small', '', item.time) : null),
                    el('h3', '', item.title),
                    el('p', 'photo-card-scene', item.scene),
                    item.note ? el('small', 'photo-card-note', `备注：${item.note}`) : null,
                    p.button('去工坊生图', () => p.imageEditor({ ownerId: owner.id, title: item.title, description: item.scene }), 'character-record-action link'))));
            if (!visible.length) body.append(el('div', 'character-phone-empty', p.icon('photo'), el('h3', '', this.albumFilter === 'deleted' ? '最近删除是空的' : '暂无私密相册'), el('p', '', '点右上角生成，看看TA拍下或删掉又没清空的照片。')));
        } else if (this.app === 'listening') {
            const entries = (contents.listening?.items || []).map(item => ({ ...item, time: historicalTime(item.time, contents.listening.rpTime) }));
            body = el('div', 'character-phone-records character-records-listening', ...entries.map(item =>
                el('article', 'character-track-card',
                    el('span', 'character-track-disc', p.icon('music')),
                    el('div', 'character-track-info',
                        el('div', 'character-track-head', el('strong', '', item.song), el('span', 'track-plays-badge', `循环 ${item.plays || 1} 次`)),
                        el('small', 'character-track-artist', [item.artist || '未知歌手', item.time].filter(Boolean).join(' · ')),
                        item.mood ? el('p', 'character-track-mood', item.mood) : null,
                        p.button('收藏', () => this.collectWish(state, `一起听《${item.song}》`), 'character-record-action link')))));
            if (!entries.length) body.append(el('div', 'character-phone-empty', p.icon('music'), el('h3', '', '暂无听歌记录'), el('p', '', '点右上角生成，看看TA深夜单曲循环的歌单。')));
        } else {
            const entries = (contents[this.app]?.items || []).map(item => ({ ...item, time: historicalTime(item.time, contents[this.app].rpTime) }));
            body = el('div', `character-phone-records character-records-${this.app}`, ...entries.map((item, index) => {
                if (this.app === 'notes') return el('article', 'character-note', el('small', 'character-note-number', item.time || `备忘 ${String(index + 1).padStart(2, '0')}`), el('h3', '', item.title), el('p', '', item.content),p.button('收藏到共同清单',()=>this.collectWish(state,item.title),'character-record-action link'));
                if (this.app === 'drafts') return el('article', 'character-draft-card', el('div', 'draft-head', el('span', 'draft-stamp', item.kind || '未发草稿'), el('small', '', [item.target ? `致：${item.target}` : '', item.time].filter(Boolean).join(' · '))), el('p', 'draft-content', item.content), item.reason ? el('small', 'draft-reason', `未发送原因：${item.reason}`) : null);
                if (this.app === 'history') return el('article', 'character-history', el('span', 'character-record-icon', p.icon('search')), el('div', '', el('h3', '', item.title), el('p', '', item.summary), el('small', '', [item.site, item.time].filter(Boolean).join(' · '))));
                return el('article', 'character-cart-item', el('span', 'character-cart-art', p.icon('gift')), el('div', '', el('h3', '', item.name), el('p', '', item.reason), item.time ? el('small', '', item.time) : null, el('div', 'character-cart-price', el('strong', '', item.price || '价格未知'), el('small', '', `× ${item.quantity}`),p.button('收藏',()=>this.collectWish(state,item.name),'character-record-action link'))));
            }));
            if (!entries.length) body.append(el('div', 'character-phone-empty', p.icon(PHONE_SECTIONS[this.app][1]), el('h3', '', `暂无${PHONE_SECTIONS[this.app][0]}`), el('p', '', '点右上角生成，或一次准备多个栏目。')));
        }
        const inner = el('div', `character-phone character-phone-app character-app-${this.app}${this.app === 'messages' && this.thread ? ' character-phone-chat-app' : ''}`, top, peekBar, peekStatus, body);
        const wrapped = el('div', 'cp-handset-frame is-in-app', inner);
        wrapped.dataset.vibe = vibe;
        return wrapped;
    }
    themePicker(state, owner, activeVibe, manualVibe) {
        const p = this.phone;
        const choose = async value => {
            if (await p.action('setCharTheme', { actor: owner.id, theme: value })) p.closeDialog();
        };
        const options = [
            p.button(`自动匹配（当前：${CHARACTER_VIBES[activeVibe]?.label || '默认'}）`, () => choose('auto'), `cp-theme-option${manualVibe === 'auto' ? ' is-active' : ''}`),
            ...Object.entries(CHARACTER_VIBES).map(([key, meta]) =>
                p.button(meta.label, () => choose(key), `cp-theme-option is-${key}${manualVibe === key ? ' is-active' : ''}`)
            ),
        ];
        p.dialog(`${owner.name} · 桌面风格`, p.el('div', 'form cp-theme-grid',
            p.small('根据角色人设自动匹配桌面配色，也可手动指定。'),
            ...options
        ));
    }
    recordPeek(state, owner, sectionTitle, snippet = '', highRisk = false) {
        if (this.peekMode !== 'real') return;
        this.peekSteps++;
        const triggered = (highRisk && this.peekSteps >= 1 && Math.random() < 0.45)
            || (this.peekSteps >= 2 && Math.random() < 0.35)
            || this.peekSteps >= 4;
        if (triggered) {
            this.peekSteps = 0;
            this.openPeekIncident(state, owner, { sectionTitle, snippet });
        }
    }
    openPeekIncident(state, owner, { sectionTitle = '手机资料', snippet = '', manual = false } = {}) {
        const p = this.phone, el = p.el.bind(p);
        const slips = {
            album: '你点开「最近删除」里的照片时指尖抖了一下，屏幕亮度和刚才不一样了。',
            messages: '翻看聊天列表时差点清掉了未读红点，手机忽然震了一下。',
            drafts: '点进草稿箱时键盘自动弹了起来，光停在未发送的那句话上。',
            listening: '不小心碰到了播放键，安静的房间里飘出一秒音乐前奏。',
        };
        const desc = manual
            ? `你打算拿着 ${owner.name} 的手机，直接去问TA关于「${sectionTitle}」的事。`
            : (slips[this.app] || '你刚翻完这一页，门外突然传来脚步声，屏幕还亮着没来得及熄灭。');
        const records = state.characterPhoneRows || [];
        const targetSection = this.app === 'home' ? 'notes' : this.app;
        const lockKey = `${state.scope}:${owner.id}`;
        p.dialog(`${owner.name}的手机 · ${manual ? '拿着手机去问TA' : '不小心留下痕迹！'}`, el('div', 'form',
            el('p', 'peek-incident-desc', desc),
            snippet ? el('p', 'recall-glimpse-box', `「${String(snippet).slice(0, 120)}」`) : null,
            p.button(`⚡ 触发抓包：让${owner.name}发微信质问我`, () => {
                p.closeDialog();
                const traceText = manual
                    ? `你拿着“${owner.name}”的手机直接去问TA「${sectionTitle}」里的内容`
                    : `你偷看“${owner.name}”手机里的「${sectionTitle}」时不小心留下了痕迹`;
                p.action('peekCaught', { actor: owner.id, sectionTitle, snippet, traceText });
            }, 'primary'),
            p.button('📝 记入待发篮（下轮正文体现）', async () => {
                const entries = phoneDisclosure(records, owner, state.trail, state.people, state.settings, [targetSection]);
                if (!entries[0]?.items?.length) { p.notice('当前栏目暂无可记入待发篮的记录。'); p.closeDialog(); return; }
                await p.action('syncCharacterPhone', { actor: owner.id, sections: [targetSection], compact: true, scope: state.scope, tail: state.trail.tail });
                p.closeDialog();
            }, 'outline'),
            p.button('🤫 赶紧锁屏放回原位', () => {
                p.closeDialog();
                this.peekSteps = 0;
                if (state.prefs?.charLocks?.[owner.id]?.enabled) this.unlocked.delete(lockKey);
                this.app = 'home';
                p.render(p.state);
            }, 'outline')));
    }
    renderLockScreen(state, owner, lock, lockKey, top) {
        const p = this.phone, el = p.el.bind(p);
        const dots = el('div', 'char-pin-dots', ...[0, 1, 2, 3].map(i => el('i', i < this.pinInput.length ? 'filled' : '')));
        const hint = el('p', 'char-pin-hint', lock.clue1 || '输入 4 位数字密码解锁');
        const extraClue = this.pinAttempts >= 1 && lock.clue2 ? el('p', 'char-pin-hint extra', `线索 2：${lock.clue2}`) : null;
        const press = digit => {
            if (this.pinInput.length >= 4) return;
            this.pinInput += digit;
            if (this.pinInput.length === 4) {
                if (this.pinInput === lock.pin) {
                    this.pinInput = ''; this.pinAttempts = 0;
                    this.unlocked.add(lockKey);
                    p.notice(`已解锁 ${owner.name} 的手机！`);
                    p.render(p.state);
                    return;
                }
                this.pinAttempts++;
                this.pinInput = '';
                dots.classList.add('pin-shake');
                p.host?.setTimeout?.(() => p.render(p.state), 340);
                return;
            }
            p.render(p.state);
        };
        const pad = el('div', 'char-pin-pad',
            ...['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(d => p.button(d, () => press(d), 'char-pin-key')),
            el('span'),
            p.button('0', () => press('0'), 'char-pin-key'),
            p.button('⌫', () => { this.pinInput = this.pinInput.slice(0, -1); p.render(p.state); }, 'char-pin-key del', '删除一位')
        );
        const screen = el('div', 'char-lock-screen',
            p.avatar(owner, 'large'),
            el('h3', '', `${owner.name} 的手机已锁定`),
            hint, extraClue, dots, pad,
            el('div', 'char-lock-actions',
                p.button('作者直接解锁', () => { this.unlocked.add(lockKey); this.pinInput = ''; this.pinAttempts = 0; p.render(p.state); }, 'link'),
                p.button('锁屏设置', () => this.lockEditor(state, owner, lock, lockKey), 'link')
            ));
        return el('div', 'character-phone character-phone-locked', top, screen);
    }
    lockEditor(state, owner, lock, lockKey) {
        const p = this.phone;
        const pin = p.input('text', lock?.pin || '', '4 位数字密码，如 0520');
        pin.maxLength = 4; pin.inputMode = 'numeric';
        const clue1 = p.input('text', lock?.clue1 || '', '线索 1（初始显示）'); clue1.maxLength = 120;
        const clue2 = p.input('text', lock?.clue2 || '', '线索 2（输错一次后显示）'); clue2.maxLength = 120;
        p.dialog(`${owner.name} · 手机密码锁`, p.el('div', 'form',
            p.button('AI 生成密码谜题并上锁', async () => {
                p.closeDialog();
                await p.action('generateCharLock', { actor: owner.id });
            }, 'primary'),
            p.small('或手动设置 4 位密码与线索：'),
            p.el('label', 'field', '4 位密码', pin),
            p.el('label', 'field', '提示 1', clue1),
            p.el('label', 'field', '提示 2', clue2),
            p.button('保存并上锁', async () => {
                if (await p.action('setCharLock', { actor: owner.id, enabled: true, pin: pin.value, clue1: clue1.value, clue2: clue2.value })) {
                    this.unlocked.delete(lockKey); this.pinInput = ''; this.pinAttempts = 0; p.closeDialog();
                }
            }, 'outline'),
            lock?.enabled ? p.button('立即重新上锁', () => { this.unlocked.delete(lockKey); this.pinInput = ''; this.pinAttempts = 0; p.closeDialog(); p.render(p.state); }, 'outline') : null,
            lock?.enabled ? p.button('关闭密码锁', async () => { if (await p.action('setCharLock', { actor: owner.id, enabled: false })) p.closeDialog(); }, 'outline danger') : null));
    }
    messages(state, owner, rows) {
        const p = this.phone, el = p.el.bind(p), groups = new Map();
        for (const row of rows) { if (!groups.has(row.thread)) groups.set(row.thread, []); groups.get(row.thread).push(row); }
        for (const group of state.groups) if (group.members.includes(owner.id) && !state.prefs.deletedThreads?.[group.id] && !groups.has(group.id)) groups.set(group.id, []);
        const info = (messages, thread) => {
            const row = messages[0], group = state.groups.find(group => group.id === thread);
            const emptyPeer = !row && state.people.find(person => person.id !== owner.id && threadKey([owner.id, person.id]) === thread);
            const ids = (group?.members || row?.participants || [emptyPeer?.id]).filter(id => id && id !== owner.id);
            const names = ids.map(id => socialNickname(state.people.find(person => person.id === id), state.settings) || row?.names[row.participants.indexOf(id)] || id);
            return { name: group?.name || names.join('、') || '聊天记录', person: ids.length === 1 ? state.people.find(person => person.id === ids[0]) || { name: names[0] } : { name: group?.name || '群' } };
        };
        const peer = this.thread && state.people.find(person => person.id !== owner.id && person.id !== PLAYER && !contactDeleted(person, state.prefs) && threadKey([owner.id, person.id]) === this.thread);
        const group = this.thread && state.groups.find(group => group.id === this.thread && group.members.includes(owner.id) && !state.prefs.deletedThreads?.[group.id]);
        if (this.thread && !groups.has(this.thread) && peer) groups.set(this.thread, []);
        if (this.thread && !groups.has(this.thread)) { this.thread = ''; this.draft = ''; this.sender = ''; }
        if (this.thread) {
            const messages = groups.get(this.thread); this.chatName = info(messages, this.thread).name;
            const people = new Map(state.people.map(person=>[person.id,person]));
            const bubbles = el('div', 'character-phone-bubbles bubbles');
            const renderMessage = ({ row, text, raw }) => {
                const components = row.payload?.components?.length ? row.payload.components : row.kind==='call' ? [{type:'call',text:row.text}] : [];
                const parts = components.map((part, index) => p.messageComponent(part, { sourceId: row.id, index, ownerId: row.speakerId, viewer: owner.id, readOnly: true }));
                const caption = parts.length ? row.payload?.caption : row.text;
                const media = parts.length === 1 && !caption && ['photo', 'sticker'].includes(components[0].type);
                const timestamp = text ? el('small', 'character-chat-time', text) : null;
                if (timestamp) timestamp.title = raw;
                const own=row.speakerId===owner.id;
                const person=people.get(row.speakerId)||{name:row.speaker};
                const bubble=el('div',`bubble character-chat-bubble${own?' own':''}${media?' character-media-bubble '+(components[0].type==='sticker'?'wechat-sticker-bubble':'wechat-photo-bubble'):''}`,caption?el('p','',caption):null,...parts);
                const quote=row.quote?el('span','bubble-quote',row.quote):null;
                const content=el('div','bubble-content',group&&!own?el('small','character-message-meta',row.speaker):null,bubble,p.splitTranslation(bubble, row.payload),quote);
                return [timestamp,el('div',`bubble-row${own?' own':''}`,p.avatar(person),content)];
            };
            let shown = 0;
            const more = p.button('查看更早消息', () => {
                const bottom = bubbles.scrollHeight - bubbles.scrollTop;
                prepend();
                bubbles.scrollTop = bubbles.scrollHeight - bottom;
            }, 'link');
            function prepend() {
                const batch = messages.slice(shown, shown + 40).reverse();
                shown += batch.length;
                more.remove();
                const nodes = chatTimeline(batch, state.rpTime, state.chat).flatMap(renderMessage).filter(Boolean);
                if (shown < messages.length) nodes.unshift(more);
                bubbles.prepend(...nodes);
            }
            prepend();
            if (!messages.length) bubbles.append(el('p', 'empty', group ? `群聊已创建，${group.members.length} 位成员。` : `开始${owner.name}与${peer.name}的聊天。`));
            return el('div', 'character-phone-conversation wechat-chat character-wechat', el('div', 'character-chat-heading', el('strong', '', this.chatName), el('small', '', `${owner.name}的聊天记录`)), bubbles,
                (peer || group) && !contactDeleted(owner, state.prefs) ? this.composer(state, owner, peer, group)
                    : messages[0]?.participants.length === 2 && !messages[0].participants.includes(PLAYER) && !state.people.some(person => person.id === messages[0].participants.find(id => id !== owner.id))
                        ? p.button(`添加${this.chatName}为联系人并发消息`, () => p.contactEditor(owner.id, { name: this.chatName }), 'outline')
                        : el('p', 'character-phone-footnote', '可在「同步剧情」中选择当前会话'));
        }
        const list = el('div', 'list character-phone-inbox', ...[...groups].map(([id, messages]) => {
            const { name, person } = info(messages, id), latest = messages[0];
            const button = p.button('', () => { this.thread = id; this.chatName = name; this.draft = ''; this.sender = ''; p.render(p.state); }, 'list-row');
            button.append(p.avatar(person), el('span', 'list-info', el('strong', '', name), el('small', '', latest ? `${latest.speaker}：${latest.text}` : '群聊已创建')), p.icon('right')); return button;
        }));
        if (!groups.size) list.append(el('div', 'character-phone-empty', p.icon('messages'), el('h3', '', '还没有聊天记录'), el('p', '', '点「发消息」选择联系人，或先添加一位联系人。')));
        return el('div', 'character-phone-inbox-wrap', el('div', 'character-chat-actions', p.button('发消息', () => this.chatPicker(state, owner), 'outline'), p.button('新建群聊', () => this.groupEditor(state, owner), 'outline'), p.button('添加联系人', () => p.contactEditor(owner.id), 'outline')), list);
    }
    openChat(owner, peer) {
        const p = this.phone, state = p.state;
        if (!state) return;
        let target;
        try { target = characterConversation(state.people, state.prefs, owner, peer); }
        catch (error) { p.notice(error.message, true); return; }
        this.scope = state.scope; this.owner = owner; this.app = 'messages'; this.thread = target.thread.id; this.chatName = target.peer.name; this.draft = ''; this.sender = '';
        p.navigate('characterPhone');
    }
    openGroup(owner, group, notify = true) {
        const p = this.phone;
        this.scope = p.state.scope; this.owner = owner; this.app = 'messages'; this.thread = group.id; this.chatName = group.name; this.draft = ''; this.sender = '';
        p.navigate('characterPhone', null, notify);
    }
    groupEditor(state, owner) {
        const p = this.phone, name = p.input('text', '', '群聊名称（可选）'); name.maxLength = 60; name.setAttribute('aria-label', '角色群聊名称');
        const members = state.people.filter(person => person.id !== PLAYER && person.id !== owner.id && !contactDeleted(person, state.prefs)).map(person => ({ person, input: p.input('checkbox', false) }));
        const submit = p.button('创建群聊', async () => {
            if (submit.disabled || p.state?.scope !== state.scope) return;
            submit.disabled = true;
            if (!await p.action('createCharacterGroup', { owner: owner.id, members: members.filter(item => item.input.checked).map(item => item.person.id), name: name.value, scope: state.scope })) update();
        }, 'primary');
        const update = () => { const count = members.filter(item => item.input.checked).length; submit.disabled = count < 2 || count > 24; submit.textContent = `创建群聊（${count + 1} 人）`; };
        const list = p.el('div', 'group-contact-list', ...members.map(({ person, input }) => { input.setAttribute('aria-label', `群成员${person.name}`); input.onchange = update; return p.el('label', 'group-contact-row', input, p.avatar(person), p.el('span', '', person.name)); }));
        update();
        p.dialog('新建角色群聊', p.el('div', 'form', name, p.small(`${owner.name}已加入，再选择至少两位 NPC。`), list, submit));
    }
    chatPicker(state, fixedOwner) {
        const p = this.phone, people = state.people.filter(person => person.id !== PLAYER && !contactDeleted(person, state.prefs));
        const owner = p.select(people.map(person => [person.id, person.name]), fixedOwner?.id || this.owner || people.find(person => person.current)?.id || people[0]?.id);
        owner.setAttribute('aria-label', '发送消息的角色'); owner.disabled = !!fixedOwner;
        const peer = p.select([], ''); peer.setAttribute('aria-label', '角色聊天联系人');
        const start = p.button('开始聊天', () => { if (p.state?.scope === state.scope) this.openChat(owner.value, peer.value); }, 'primary');
        const update = () => {
            const previous = peer.value;
            peer.replaceChildren(...people.filter(person => person.id !== owner.value).map(person => { const option = p.el('option', '', person.name); option.value = person.id; return option; }));
            if ([...peer.options].some(option => option.value === previous)) peer.value = previous;
            start.disabled = !owner.value || !peer.value;
        };
        owner.onchange = update; update();
        p.dialog('角色与 NPC 聊天', p.el('div', 'form', p.el('label', 'field', '手机主人', owner), p.el('label', 'field', '聊天对方', peer),
            p.small('以所选角色的身份发消息。私聊只有两人知道，你不在会话里。'), start,
            p.button('添加联系人', () => p.contactEditor(owner.value), 'outline')));
    }
    composer(state, owner, peer, group) {
        const p = this.phone, actors = group ? state.people.filter(person => person.id !== PLAYER && group.members.includes(person.id)) : [owner];
        const writer = actors.find(person => person.id === this.sender) || owner;
        const data = { owner: owner.id, ...(group ? { group: group.id, actor: writer.id } : { peer: peer.id }), scope: state.scope };
        const identity = group ? p.select(actors.map(person => [person.id, `以${person.name}发送`]), writer.id) : p.el('span', '', `以${owner.name}发送`);
        if (group) { identity.setAttribute('aria-label', '群聊发送身份'); identity.onchange = () => { this.sender = identity.value; p.render(p.state); }; }
        const input = p.el('textarea', 'character-chat-input'); input.rows = 1; input.maxLength = 2000; input.value = this.draft; input.placeholder = '发消息';
        input.setAttribute('aria-label', `以${writer.name}发送到${group?.name || peer.name}`); input.dataset.keep = 'character-composer';
        const resize = () => { input.style.height = 'auto'; input.style.height = `${Math.max(36, Math.min(96, input.scrollHeight))}px`; };
        input.oninput = () => { this.draft = input.value; send.disabled = !input.value.trim(); resize(); };
        const send = p.button('发送', async () => {
            if (!input.value.trim() || send.disabled) return;
            send.disabled = true;
            if (!await p.action('sendCharacterMessage', { ...data, text: input.value })) send.disabled = !input.value.trim();
        }, 'primary');
        send.disabled = !input.value.trim();
        input.onkeydown = event => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); send.click(); } };
        return p.el('div', 'character-chat-compose', group?p.el('div', 'character-chat-identity', identity, p.small('只有群成员知道')):null,
            p.el('div', 'character-chat-input-row', p.iconButton('spark', '角色发言操作', () => this.replyMenu(state, owner, peer, group, data)), input, send));
    }
    replyMenu(state, owner, peer, group, data) {
        const p = this.phone;
        const run = (name, values) => { p.closeDialog(); p.action(name, values); };
        if (!group) {
            p.dialog('角色发言', p.el('div', 'form', p.button(`让${owner.name}主动发消息`, () => run('initiateCharacterMessage', data), 'outline'), p.button(`请求${peer.name}回复`, () => run('replyCharacterMessage', data), 'outline')));
            return;
        }
        const actor = p.select(state.people.filter(person => person.id !== PLAYER && group.members.includes(person.id)).map(person => [person.id, person.name]), data.actor);
        actor.setAttribute('aria-label', '群聊发言成员');
        p.dialog(group.name, p.el('div', 'form', p.el('label', 'field', '选择发言成员', actor),
            p.button('请求所选成员发言', () => run('replyCharacterMessage', { ...data, actor: actor.value }), 'primary'),
            p.button('群聊设置', () => this.groupSettings(state, owner, group), 'outline')));
    }
    groupSettings(state, owner, group) {
        const p = this.phone, name = p.input('text', group.name, '群聊名称'); name.maxLength = 60; name.setAttribute('aria-label', '修改角色群聊名称');
        p.dialog('群聊设置', p.el('div', 'form', name, p.small(group.members.map(id => state.people.find(person => person.id === id)?.name || id).join('、')),
            p.button('保存名称', async () => { if (await p.action('renameGroup', { id: group.id, owner: owner.id, name: name.value })) p.closeDialog(); }, 'primary'),
            p.button('删除群聊', () => p.dialog('删除群聊？', p.el('div', 'form', p.small('移除角色手机中的群聊，还没进正文的消息不再同步；可在通讯录 → 已删除恢复。'),
                p.button('确认删除', () => p.action('deleteGroup', { id: group.id, owner: owner.id }), 'outline danger'))), 'outline danger')));
    }
    choices(selected, counts = null) {
        const p = this.phone;
        const inputs = Object.entries(PHONE_SECTIONS).map(([key, [title, icon]]) => {
            const input = p.input('checkbox', selected.includes(key)); input.setAttribute('aria-label', title);
            const label = p.el('label', 'character-choice', input, p.el('span', 'character-choice-icon', p.icon(icon)), p.el('span', '', title), counts ? p.el('small', '', `${counts[key]} 条`) : null);
            if (counts && !counts[key]) { input.disabled = true; input.checked = false; }
            return { key, input, label };
        });
        return { inputs, node: p.el('div', 'character-choices', ...inputs.map(item => item.label)), values: () => inputs.filter(item => item.input.checked && !item.input.disabled).map(item => item.key) };
    }
    editor(owner, section) {
        const p = this.phone, scope = p.state.scope, key = `${scope}:${owner.id}`;
        if (this.pending.has(key)) return;
        const choices = this.choices(phoneSections(section));
        const conversations = p.input('number', 6), items = p.input('number', 10);
        conversations.min = items.min = '1'; conversations.max = '12'; items.max = '30'; conversations.step = items.step = '1';
        conversations.setAttribute('aria-label', '聊天会话数量'); items.setAttribute('aria-label', '每个生活栏目条数');
        const counts = p.el('div', 'character-generation-counts', p.el('label', 'field', '聊天会话（1–12）', conversations), p.el('label', 'field', '每个生活栏目（1–30）', items));
        const hint = p.el('textarea'); hint.rows = 3; hint.maxLength = 1500; hint.placeholder = '例如：几年前和老朋友的聊天、上周的备忘、几天前的搜索……'; hint.setAttribute('aria-label', '角色手机内容要求');
        const submit = p.button('一次生成并保存', async () => {
            if (submit.disabled || this.pending.has(key)) return;
            const sections = choices.values(); if (!sections.length) return;
            submit.disabled = true; this.pending.add(key);
            const data = { actor: owner.id, sections, hint: hint.value, conversations: conversations.disabled ? 6 : Number(conversations.value), items: items.disabled ? 10 : Number(items.value) };
            p.closeDialog(); p.render(p.state);
            try { await p.action('generateCharacterPhone', data); }
            finally { this.pending.delete(key); if (p.state?.scope === scope && p.view === 'characterPhone') p.render(p.state); }
        }, 'primary');
        const update = () => { const keys = choices.values(); conversations.disabled = !keys.includes('messages'); items.disabled = !keys.some(key => key !== 'messages'); submit.disabled = !keys.length || !conversations.checkValidity() || !items.checkValidity(); };
        conversations.oninput = items.oninput = update;
        choices.inputs.forEach(({ input }) => { input.onchange = update; }); update();
        p.dialog(`${owner.name} · 生成手机内容`, p.el('div', 'form character-phone-editor', p.el('span', 'character-request-badge', p.icon('spark'), '所选内容只发送 1 次请求'), choices.node, p.small('新生成内容会追加保存，已有资料与正文原始聊天保留。'),hint,
            p.el('details','character-advanced',p.el('summary','','生成数量 · 默认 6 个会话、10 条生活资料'),counts,p.small('根据人物经历与 RP 时间生成；选中栏目共使用一次请求，失败不自动重试。')),submit));
    }
    collectWish(state,title){
        const p=this.phone;
        const input=p.input('text','留意：'+String(title).slice(0,100));
        input.maxLength=120;
        p.dialog('收藏到共同清单',p.el('div','form',p.small('仅作者手动收藏，不代表角色公开资料、已经购买或双方达成约定。不会自动带进正文。'),input),()=>p.action('lifeSave',{scope:state.scope,tail:state.trail.tail,kind:'wishlist',operation:'add',item:{title:input.value,note:'作者从角色手机收藏，未确认共同约定。',referenceOnly:true}}));
    }
    syncEditor(state, owner) {
        const p = this.phone, records = state.characterPhoneRows || [], thread = this.app === 'messages' ? this.thread : '';
        const entries = phoneDisclosure(records, owner, state.trail, state.people, state.settings, 'all', thread);
        const counts = Object.fromEntries(entries.map(entry => [entry.section, entry.items.length]));
        const staged = records.filter(row => row.kind === 'phoneReveal' && row.speakerId === owner.id && active(row, state.trail) && row.sync !== false && !state.trail.byEvent.has(row.id));
        const defaults = staged.length ? staged.map(row => row.payload.phoneDisclosure.section) : this.app === 'home' ? [] : [this.app];
        const mode = p.select([['compact','精简（每栏最多2条）'],['full','完整栏目']], 'compact');
        const choices = this.choices(defaults, counts), preview = p.el('pre', 'character-sync-preview'), size = p.el('p', 'small');
        const submit = p.button('确定，下次带上', async () => {
            if (submit.disabled) return;
            submit.disabled = true;
            if (await p.action('syncCharacterPhone', { actor: owner.id, sections: choices.values(), compact:mode.value==='compact', thread, scope: state.scope, tail: state.trail.tail })) p.closeDialog();
            else submit.disabled = false;
        }, 'primary');
        const update = () => {
            const selected = (mode.value==='compact'?compactPhoneDisclosure(entries):entries).filter(entry => choices.values().includes(entry.section) && entry.items.length);
            preview.textContent = selected.map(({ section, items }) => `${PHONE_SECTIONS[section][0]}\n\n${items.map(item => {
                if (section === 'messages') return `${item.time ? `${item.time} · ` : ''}${item.from} → ${item.participants.filter(name => name !== item.from).join('、')}\n${item.text}${item.quote ? `\n引用：${item.quote}` : ''}${item.attachments?.length ? `\n${item.attachments.map(part => part.text || part.type).join('\n')}` : ''}`;
                if (section === 'notes') return `${item.title}${item.time ? ` · ${item.time}` : ''}\n${item.content}`;
                if (section === 'drafts') return `[${item.kind || '未发草稿'}]${item.target ? ` 致：${item.target}` : ''}${item.time ? ` · ${item.time}` : ''}\n${item.content}${item.reason ? `\n未发送原因：${item.reason}` : ''}`;
                if (section === 'album') return `${item.deleted ? `[最近删除·剩${item.daysLeft || 27}天] ` : ''}${item.title}${item.time ? ` · ${item.time}` : ''}\n${item.scene}${item.note ? `\n备注：${item.note}` : ''}`;
                if (section === 'listening') return `《${item.song}》${item.artist ? ` — ${item.artist}` : ''} · 循环 ${item.plays || 1} 次${item.time ? ` · ${item.time}` : ''}${item.mood ? `\n${item.mood}` : ''}`;
                if (section === 'history') return `${[item.title, item.site, item.time].filter(Boolean).join(' · ')}${item.summary ? `\n${item.summary}` : ''}`;
                return `${item.name} × ${item.quantity}${item.price ? ` · ${item.price}` : ''}${item.reason ? `\n${item.reason}` : ''}`;
            }).join('\n\n')}`).join('\n\n────────\n\n');
            const length = JSON.stringify(selected).length;
            size.textContent = selected.length ? `${selected.length} 个栏目 · 约 ${length} 字符 · 不额外调用模型` : '勾选要让本轮正文读取的内容';
            submit.disabled = !selected.length || length > 24000;
            if (length > 24000) size.textContent = '所选记录过多，请分次选择栏目或只同步当前聊天会话。';
        };
        choices.inputs.forEach(({ input }) => { input.onchange = update; }); mode.onchange=update; update();
        const details = p.el('details', 'character-sync-details', p.el('summary', '', '看看会带上什么'), preview);
        p.dialog(`${owner.name} · 同步剧情`, p.el('div', 'form character-phone-editor', p.small(thread ? '聊天记录仅包含当前会话；其他栏目可一起勾选。' : '勾选要给模型看的栏目，下次在酒馆发消息时一起带上，只带这一次。'), p.el('label','field',p.el('span','','带入方式'),mode), choices.node, size, details,
            p.el('div', 'character-sync-tip', '接下来在酒馆输入你的行动，例如：“我查看了她的手机，翻到她和朋友的聊天。” 同步只提供资料，不自动替 user 写行动或认定谁已经看见。'), submit,
            staged.length ? p.button('取消，不带了', async () => { if (await p.action('cancelCharacterPhoneSync', { actor: owner.id, scope: state.scope })) p.closeDialog(); }, 'outline') : null));
    }
}

module.exports = { CharacterPhone, PHONE_SECTIONS, PHONE_CONTENT_PROTOCOL, CHARACTER_VIBES, resolveCharacterTheme, phoneSections, phoneGenerationPlan, parsePhoneContents, phoneContents, characterMessages, phoneDisclosure, compactPhoneDisclosure, disclosureEvents };
