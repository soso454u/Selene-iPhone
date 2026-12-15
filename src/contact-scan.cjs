const { dialogue, socialAliases, newId } = require('./domain.cjs');
const { basePeople, proseContext, DEFAULTS } = require('./context.cjs');
const { loreType } = require('./story-sources.cjs');

const nameKey = value => String(value || '').normalize('NFKC').replace(/[\s\u200b-\u200d\ufeff]/g, '').toLowerCase();
const reserved = /^(?:旁人|众|众人|那人|两个人|所有人|声音|对话|正文|内容|提示|注释|任务|性别|称呼|别名|昵称|关系网|人物关系|人物列表|角色列表|人物设定|角色设定|人物档案|角色档案|角色介绍|世界观|基本信息|人物介绍|背景故事|角色关系|开场白|性格特点|注意事项|喜好|特征|能力|阵营|位置|日期|动作|内心|环境|好感度|我|你|他|她|它|大家|两人|对方|有人|男人|女人|少年|少女|玩家|用户|主角|旁白|系统|作者|角色|人物|姓名|名字|名称|身份|职业|年龄|性格|外貌|背景|经历|设定|关系|介绍|时间|地点|场景|剧情|状态|备注|描述|示例|未知|无|user|char|npc|player|assistant|system|unknown|none|null|undefined|name|constructor|prototype)$/i;
function cleanName(value) {
    const name = String(value || '').normalize('NFKC').trim().replace(/\s+/g, ' ');
    if (reserved.test(name) || !/^[\p{L}][\p{L}\p{M}\d·•.'’ -]{0,39}$/u.test(name)) return '';
    if (/^\p{Script=Han}+$/u.test(name) && name.length > 8) return '';
    return name;
}

function excluded({ people, prefs, settings }, manual = []) {
    const names = new Set(Object.values(prefs?.deletedContacts || {}).map(nameKey));
    for (const person of [...people, ...manual]) {
        names.add(nameKey(person.name));
        for (const alias of person.aliases || []) names.add(nameKey(alias));
        names.add(nameKey(person.id));
    }
    for (const [alias, target] of socialAliases(settings)) if (names.has(nameKey(target))) names.add(nameKey(alias));
    return names;
}

// Only return names and source labels. Never copy story excerpts or book text into profiles.
function extract(text, add, profiles) {
    const body = text.replace(/\r\n?/g, '\n').replace(/(?:\*\*|__)/g, '').replace(/<(?:think|thinking|analysis|reasoning|CACHE_MEMORY)\b[^>]*>[^]*?(?:<\/(?:think|thinking|analysis|reasoning|CACHE_MEMORY)>|$)/gi, '');
    if (profiles) {
        for (const hit of body.matchAll(/^(?:#{1,5}\s*|【|\[)([\p{L}·'’ -]{2,32})(?:】|\])?\s*$/gmu)) add(hit[1]);
        for (const hit of body.matchAll(/(?:^|[\n{,，;；|<])[ \t#*-]*["']?(?:姓名|角色名|人物名|全名|名字|name|角色|人物|npc|character)(?:[一二三四五六七八九十\d]{1,3})?["']?[ \t]*[:：=][ \t]*["'「【]?([^\n,，、;；。|"'」】（(<>}\[\]:：]{1,40})/gim)) add(hit[1].split(/\s+(?:年龄|身份|职业|性别|性格)$/)[0]);
        for (const hit of body.matchAll(/<(?:name|姓名)>\s*([^<\n]{1,40})<|<(?:character|npc|角色)\b[^>\n]{0,100}?\bname=["']([^"']{1,40})/gi)) add(hit[1] || hit[2]);
        for (const hit of body.matchAll(/(?:角色列表|人物列表|出场人物|主要角色|成员|登场人物|角色名单|人物名单|角色|人物|NPCs?|characters)[ \t]*[:：][ \t]*([^\n。；;]{1,400})/gi)) {
            for (const item of hit[1].split(/[、,，|]/)) add(item.split(/[（(:：]/)[0].replace(/["'\[\]]/g, ''));
        }
        for (const hit of body.matchAll(/^(?:#{1,5}\s*|【|\[|[-*]\s+|\d+[.、]\s*)([^】\]\n:：|（(]{1,40})[】\]]?[ \t]*(?=[（(]|[:：|]|\n[ \t*-]*(?:性别|年龄|身份|职业|性格|外貌)[:：])/gm)) add(hit[1]);
    }
    for (const hit of body.matchAll(/(?:叫住|喊住|遇见|见到了|碰见|认出了|名叫|名为)([\p{Script=Han}]{2,4})(?=[。！？!?，,；;”」\n]|$)/gu)) add(hit[1]);
    // Dialogue labels, bracketed speakers and common narrative speech cues.
    for (const hit of body.matchAll(/^[ \t]*(?:【|\[)?([\p{L}·'’ -]{2,32})(?:[】\]]\s*[:：]?|[:：])[ \t]*(?=\S)/gmu)) {
        if (/(?:说|问|喊|道|回答|开口|回应|叫|笑)$/.test(hit[1]) && hit[1].length > 2) continue;
        if (!profiles || /[“「『"‘]/.test(body[hit.index + hit[0].length])) add(hit[1]);
    }
    for (const hit of body.matchAll(/(?:^|[。！？!?，,；;”」\n])\s*([\p{Script=Han}]{2,4}?)(?:(?:低声|轻声|笑着|小声|突然|缓缓|淡淡地|平静地)?(?:说道|开口|问道|答道|说|问|喊|回应|回答|笑道|叫道)|推开|走进|走到|点了点头|摇了摇头|抬头|转身|看向|皱眉|愣了|笑了)/gu)) add(hit[1]);
}

async function scanContacts(session, loadEntries) {
    const { context, chat, settings } = session;
    const skip = excluded(session), found = new Map();
    let limited = false, loreFailed = false;
    function collect(source, value) {
        const name = cleanName(value), key = nameKey(name);
        if (!name || skip.has(key)) return;
        if (!found.has(key)) {
            if (found.size >= 200) { limited = true; return; }
            found.set(key, { name, sources: [] });
        }
        const { sources } = found.get(key);
        if (!sources.includes(source)) sources.push(source);
    }
    const read = (text, source) => {
        if (typeof text !== 'string') return;
        if (text.length > 100000) limited = true;
        extract(text.slice(0, 100000), name => collect(source, name), source !== '近期正文');
    };
    const embedded = [];
    for (const { index } of basePeople(context)) {
        if (!Number.isInteger(index)) continue;
        const card = context.characters[index];
        if (Array.isArray(card.data?.character_book?.entries)) embedded.push(card.data.character_book.entries);
        for (const field of ['description', 'personality', 'scenario', 'first_mes', 'mes_example']) read(card.data?.[field] || card[field], '角色卡');
    }
    let entries = [];
    try { entries = await loadEntries(); if (!Array.isArray(entries)) throw Error(); }
    catch { entries = embedded.flat(); loreFailed = true; }
    let budget = 2000000;
    for (const entry of entries) {
        if (typeof entry?.content !== 'string' || !entry.content || entry.disable || entry.enabled === false || entry.decorators?.includes('@@dont_activate')) continue;
        if (budget <= 0) { limited = true; break; }
        budget -= entry.content.length;
        if (budget < 0) limited = true;
        if (loreType(entry) !== 'lore') continue;
        read(entry.content, '世界书');
        const title = String(entry.comment || '').match(/^(?:【|\[)?(?:人物|角色|NPC)(?:设定|档案|资料|卡)?[】\]·:：|\s-]+(.{1,40})$/i);
        if (title) collect('世界书', title[1]);
        else if (/^(?:性别|年龄|职业|身份|性格|外貌)[:：]/m.test(entry.content)) collect('世界书', entry.comment);
    }
    for (let i = chat.length - 1, count = 0; i >= 0 && count < 30; i--) {
        const row = chat[i];
        if (!dialogue(row) || typeof row.mes !== 'string') continue;
        count++;
        if (!row.is_user) collect('近期正文', row.name);
        const plain = settings.storyTags === DEFAULTS.storyTags && !/<(?:content|context)\b/i.test(row.mes);
        read(proseContext(row.mes, plain ? { ...settings, storyTags: '' } : settings), '近期正文');
    }
    return { candidates: [...found.values()], limited, loreFailed };
}

function newContacts(session, manual, selected) {
    const skip = excluded(session, manual), added = [];
    for (const value of selected.slice(0, 200)) {
        const name = cleanName(value), key = nameKey(name);
        if (!name || skip.has(key)) continue;
        skip.add(key);
        added.push({ id: 'local:' + newId(), name, notes: '', source: '扫描添加' });
    }
    return added;
}
module.exports = { scanContacts, newContacts, nameKey };
