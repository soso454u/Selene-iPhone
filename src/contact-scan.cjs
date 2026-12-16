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

// A verb alone is weak evidence. Only infer a name from prose when the
// subject looks like a name. Explicit rosters and name fields need no surname.
const surname = /^[赵钱孙李周吴郑王冯陈褚卫蒋沈韩杨朱秦尤许何吕施张孔曹严华金魏陶姜戚谢邹喻柏水窦章云苏潘葛奚范彭郎鲁韦昌马苗凤花方俞任袁柳鲍史唐费廉岑薛雷贺倪汤滕殷罗毕郝邬安常乐于傅皮齐康伍余元顾孟黄穆萧尹姚邵汪祁毛禹狄米贝明臧戴宋茅庞熊纪舒屈项祝董梁杜阮蓝闵席季贾路娄江童颜郭梅盛林钟徐邱骆高夏蔡田樊胡凌霍虞万支柯管卢莫经房裘缪解应宗丁宣邓郁单杭洪包左石崔吉龚程邢裴陆荣翁荀惠甄曲封储靳段巫焦牧宁仇栾甘厉武刘景詹龙叶黎白蒲邝温庄晏柴阎连艾向易廖耿文聂卓蔺乔池蒙闻谭申冉桑桂牛边燕冀浦瞿阙辛简饶曾沙肖关隋楚荆游岳帅涂闫冷薄时迟洛尉容墨言慕岚戰葉陳黃張劉吳趙馮鄭錢孫楊謝許蔣蘇韓羅馬蕭陸顧鍾盧賴龍溫簡齊週顏麥蘭歐萬闕賈喬於鄧鳳]/;
const compound = /^(?:欧阳|歐陽|司马|司馬|上官|诸葛|夏侯|司徒|司空|皇甫|慕容|南宫|东方|公孙|宇文|长孙|令狐|独孤|拓跋|尉迟|百里|端木|闻人|西门|轩辕|北堂|澹台)/;
const sectionLabel = /^(?:时间|地点|天气|日期|场景|系统|提示|备注|状态|背景|作者|旁白|镜头|画面|规则|注意|正文|信息|任务|设置|关系|性格|外貌|对话|消息|声音|心理|内心|剧情|当前|总结|摘要|表情|动作|标题|标签|叙述|叙事|示例|示范|格式|编号|角色|人物|章节|第[一二三四五六七八九十百千])/;
const sentenceStart = /^(?:[我你他她它这那谁某每几一二三四五六七八九十两]|有人|所有|大家|对方|众人|旁人|男人|女人|原来|突然|于是|然后|所以|只是|终于|其实|决定|开始|刚才|此时|现在|后来|接着|最后|没[有等]|并不)/;
const ordinaryWords = /^(?:方才|随即|片刻|过了|当时|时而|时不时|还是|可能|好像|原本|明天|明白|周围|周末|周[一二三四五六日天]|温柔|温和|冷冷|冷笑|安静|常常|正好|低声|小声|轻声|笑着|小心|向前|向后|许久|许多|沉默|半晌|白天|再也|从来|看着|转头|不再|迟疑|迟迟)$/;
const fragmentEnd = /(?:之后|之前|时候|开始|决定|想了想|顿了顿|轻轻|缓缓|突然|没有|并未|已经|回答|开口|回应|转身|走进|点头|分钟后|小时后|[着又也才还却都地了的不没在就想正和把被将给对向让从很只便再刚要能会说问喊])$/;
function plausibleSpeaker(value, narrative) {
    const name = cleanName(value);
    if (!name || sectionLabel.test(name) || sentenceStart.test(name)) return false;
    if (!/^\p{Script=Han}+$/u.test(name)) return !narrative && !/^(?:time|date|location|scene|note|status|title|description|example|dialogue|summary|narrator)$/i.test(name);
    if (name.length < 2 || name.length > 4 || ordinaryWords.test(name)) return false;
    if (!narrative) return name.length === 2 || !fragmentEnd.test(name);
    if (fragmentEnd.test(name)) return false;
    if (compound.test(name)) return true;
    return name.length <= 3 && (surname.test(name) || /^[小阿老]/.test(name) || (name.length === 2 && name[0] === name[1]));
}

// Only return names and source labels. Never copy story excerpts or book text into profiles.
function extract(text, add, profiles) {
    const speaker = (name, narrative = false) => {
        if (plausibleSpeaker(name, narrative)) add(name);
    };
    const body = text.replace(/\r\n?/g, '\n').replace(/(?:\*\*|__)/g, '').replace(/<(?:think|thinking|analysis|reasoning|CACHE_MEMORY)\b[^>]*>[^]*?(?:<\/(?:think|thinking|analysis|reasoning|CACHE_MEMORY)>|$)/gi, '');
    if (profiles) {
        for (const hit of body.matchAll(/^(?:#{1,5}\s*|【|\[)([\p{L}·'’ -]{2,32})(?:】|\])?[ \t]*$/gmu)) speaker(hit[1]);
        for (const hit of body.matchAll(/(?:^|[\n{,，;；|<])[ \t#*-]*["']?(?:姓名|角色名|人物名|全名|名字|name|角色|人物|npc|character)(?:[一二三四五六七八九十\d]{1,3})?["']?[ \t]*[:：=][ \t]*["'「【]?([^\n,，、;；。|"'」】（(<>}\[\]:：]{1,40})/gim)) add(hit[1].split(/\s+(?:年龄|身份|职业|性别|性格)$/)[0]);
        for (const hit of body.matchAll(/<(?:name|姓名)>\s*([^<\n]{1,40})<|<(?:character|npc|角色)\b[^>\n]{0,100}?\bname=["']([^"']{1,40})/gi)) add(hit[1] || hit[2]);
        for (const hit of body.matchAll(/(?:角色列表|人物列表|出场人物|主要角色|成员|登场人物|角色名单|人物名单|角色|人物|NPCs?|characters)[ \t]*[:：][ \t]*([^\n。；;]{1,400})/gi)) {
            for (const item of hit[1].split(/[、,，|]/)) add(item.split(/[（(:：]/)[0].replace(/["'\[\]]/g, ''));
        }
        for (const hit of body.matchAll(/^(?:#{1,5}\s*|【|\[|[-*]\s+|\d+[.、]\s*)([^】\]\n:：|（(]{1,40})[】\]]?[ \t]*(?=[（(]|[:：|]|\n[ \t*-]*(?:性别|年龄|身份|职业|性格|外貌)[:：])/gm)) speaker(hit[1]);
    }
    for (const hit of body.matchAll(/(叫住|喊住|遇见|见到了|碰见|认出了|名叫|名为)([\p{Script=Han}]{2,4})(?=[。！？!?，,；;”」\n]|$)/gu)) speaker(hit[2], hit[1] !== '名叫');
    // Dialogue labels, bracketed speakers and common narrative speech cues.
    for (const hit of body.matchAll(/^[ \t]*(?:【|\[)?([\p{L}·'’ -]{2,32})(?:[】\]][ \t]*[:：]?|[:：])[ \t]*(?=\S)/gmu)) {
        if (/(?:说|问|喊|道|回答|开口|回应|叫|笑)$/.test(hit[1]) && hit[1].length > 2) continue;
        if (!profiles || /[“「『"‘]/.test(body[hit.index + hit[0].length])) speaker(hit[1]);
    }
    // Keep adverbs and negation outside the captured name, even before action verbs.
    for (const hit of body.matchAll(/(?:^|[。！？!?，,；;”」“「\n])[ \t]*([\p{Script=Han}]{2,4}?)(?:(?:也|又|还|却|才|便|就|只是?|正在?|不|没有?|并未|并不|已经|终于|随后|接着|随即|忽然|突然|低声|轻声|笑着|小声|轻轻|缓缓|淡淡|平静|冷冷|微微|慢慢|悄悄)地?){0,3}(?:说道|开口|问道|答道|说|问|喊|回应|回答|笑道|叫道|推开|走进|走到|点了点头|摇了摇头|抬头|转身|看向|皱眉|愣了|笑了)/gu)) speaker(hit[1], true);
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
