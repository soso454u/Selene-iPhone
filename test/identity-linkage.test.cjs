const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseStory, screenPeople, PLAYER, canonicalPhoneEvent, threadKey, mainStoryText, digest } = require('../src/domain.cjs');
const { phoneSettings: normalizeSettings, proseContext } = require('../src/context.cjs');
const phoneSettings = input => normalizeSettings({ storyTags: '', ...input });
const { phoneRegexes, phoneAvatarCss } = require('../src/resources.cjs');
const { stickerUrl } = require('../src/media.cjs');
const base = [{ id: PLAYER, name: '明玉' }, { id: 'card:story', name: '一人之下·人间江湖', current: true }];
const source = '<chat owner="char" peer="user" name="明玉"><sys time="15:17">你已收款6000.00元</sys><im sender="char" name="桃子汽水" time="15:17">收了收了，别哭，眼药水省着点滴</im><im sender="char" name="桃子汽水" time="15:18"><sticker>你是好小狗</sticker></im></chat><chat owner="user" peer="char" name="老婆"><im sender="user" name="明玉" time="15:14">这是零花钱</im><im sender="user" name="明玉" time="15:15"><sticker>滴眼药水(装可怜)</sticker></im></chat><im sender="char" name="夏禾" time="15:19">馒头留好了</im><im sender="npc" name="宝闻" time="15:20">收到</im><im sender="npc" name="宝闻师兄" time="15:21">明天见</im>';
const row = { name: base[1].name, is_user: false, mes: source };
const settings = phoneSettings({ socialAliases: '桃子汽水=夏禾\n老婆=夏禾\n宝闻师兄=宝闻' });

test('new profiles have no seeded aliases and upgraded profiles retain personal entries', () => {
    const defaults = normalizeSettings();
    assert.equal(defaults.socialAliases, '');
    assert.deepEqual(defaults.contactRemarks, {});
    const old = normalizeSettings({identityAliasesVersion: 1,
        socialAliases: 'Louis=明玉\n桃子汽水=夏禾\n老婆=夏禾\n宝闻师兄=宝闻\n阿月=沈月\nLouis=路易',
        contactRemarks: {夏禾:'老婆',宝闻:'宝闻师兄',沈月:'阿月'}});
    assert.equal(old.socialAliases, '阿月=沈月\nLouis=路易');
    assert.deepEqual(old.contactRemarks, {沈月:'阿月'});
    assert.equal(normalizeSettings({...old, socialAliases:'老婆=夏禾'}).socialAliases, '老婆=夏禾');
});
const renderRules = (text, rules = phoneRegexes()) => rules.reduce((value, rule) => {
    const end = rule.findRegex.lastIndexOf('/');
    return value.replace(new RegExp(rule.findRegex.slice(1, end), rule.findRegex.slice(end + 1)), rule.replaceString);
}, text);
test('remarks and screen names share canonical characters while receipts and stickers import in order', () => {
    const people = screenPeople([row], base, settings);
    assert.ok(!people.some(person => ['老婆', '桃子汽水', '宝闻师兄'].includes(person.name)));
    const summer = people.find(person => person.name === '夏禾');
    const items = parseStory(row, people, settings);
    assert.equal(items.length, 8);
    assert.ok(items.slice(0, 6).every(item => item.participants.includes(summer.id)));
    assert.equal(items[0].payload.components[0].type, 'sys');
    assert.equal(items[0].text, '你已收款6000.00元');
    assert.equal(items[2].payload.components[0].text, '你是好小狗');
    assert.equal(items[6].speakerId, items[7].speakerId);
    const old = { origin: 'phone', kind: 'message', thread: 'old', speakerId: 'screen:' + digest('老婆'), participants: [PLAYER, 'screen:' + digest('老婆')], audience: [PLAYER, 'screen:' + digest('老婆')], revision: 0, text: '保留原话' };
    const migrated = canonicalPhoneEvent(old, people, settings);
    assert.equal(migrated.speakerId, summer.id);
    assert.equal(migrated.thread, threadKey([PLAYER, summer.id]));
    assert.equal(migrated.text, old.text);
    assert.equal(canonicalPhoneEvent(migrated, people, settings), migrated);
});
test('marked side stories are excluded from discovery, parsing and response prose', () => {
    const extra = '<details><summary>小剧场</summary><details><summary>手机</summary>' + source + '</details></details>';
    const text = '主线正文。\n' + extra + '\n主线继续。\n## 番外\n' + source + '\n## 正文\n继续。';
    assert.equal(screenPeople([{ ...row, mes: text }], base, settings).length, 2);
    assert.equal(parseStory({ ...row, mes: text }, base, settings).length, 0);
    assert.ok(!proseContext(text, settings).includes('眼药水'));
    assert.ok(mainStoryText(text).includes('主线继续'));
    assert.ok(mainStoryText(text).includes('继续。'));
});
test('generated regexes render receipts and uploaded stickers, preserve explicit URLs and supply avatar overrides', () => {
    const image = 'data:image/png;base64,aW1hZ2U=';
    const people = screenPeople([row], base, settings);
    const summer = people.find(person => person.name === '夏禾');
    const custom = { ...settings, customStickers: [{ name: '你是好小狗', url: image }], characterAvatars: { [summer.id]: image } };
    const rules = phoneRegexes(custom, people);
    const render = text => renderRules(text, rules);
    const html = render(source);
    assert.ok(html.includes('im-receipt'));
    assert.ok(html.includes('im-sticker-upload'));
    assert.ok(!/<\/?(?:im|chat|sys|sticker)\b/.test(html));
    assert.ok(html.includes('.im-message[data-name="桃子汽水"]'));
    assert.equal(stickerUrl('你是好小狗', '', custom.customStickers), image);
    assert.ok(render('<sticker src="https://example.com/explicit.png">你是好小狗</sticker>').includes('src="https://example.com/explicit.png"'));
});

test('iMessage preserves explicit phone views and identifies legacy char–NPC runs', () => {
    const char = '<im sender="char" name="夏禾" time="20:11">打好了</im>';
    const npc = '<im sender="npc" name="宝闻师兄" time="20:12"><photo>一碗面</photo></im>';
    const player = '<im sender="user" name="明玉" time="20:13">收到</im>';
    const view = html => [...html.matchAll(/class="im-chat" data-owner="([^"]*)" data-contact="([^"]*)"/g)].map(([, owner, peer]) => [owner, peer]);
    const explicit = renderRules('<chat peer="npc" peer-name="宝闻" owner="char" owner-name="夏禾">' + char + npc + '</chat>');
    assert.deepEqual(view(explicit), [['char', 'npc']]);
    assert.match(explicit, /data-person="宝闻师兄" data-peer-name="宝闻"/);
    assert.match(explicit, /class="im-message-avatar"[^>]*aria-hidden="true">夏<\/span>/);
    assert.ok(explicit.startsWith('<style>'));
    assert.deepEqual(view(renderRules('<sys time="20:11">电话接通</sys>' + npc + '\n' + char)), [['char', 'npc']]);
    assert.deepEqual(view(renderRules(player + char + npc)), [['user', 'char']]);
    assert.deepEqual(view(renderRules(npc)), [['user', 'npc']]);
    assert.deepEqual(view(renderRules('<chat owner="user" peer="char" name="夏禾">' + char + npc + '</chat>')), [['user', 'char']]);
});

test('live avatar rules match sanitized Tavern classes and keep the player image local', () => {
    const avatar = 'data:image/png;base64,aW1hZ2U=';
    const css = phoneAvatarCss({ userAvatar: avatar }, base, true);
    assert.match(css, /\.custom-im-message\[data-sender="user"\]>\.custom-im-message-avatar\{--selene-avatar:url/);
    assert.match(css, /\.custom-im-chat\[data-contact="user"\]>\.custom-im-contact>\.custom-im-contact-avatar\{--selene-avatar:url/);
    assert.ok(phoneRegexes({ userAvatar: avatar }, base).every(rule => !rule.replaceString.includes(avatar)));
});

test('private chat remarks and added-contact notices identify aliases with an existing canonical person', () => {
    const content = '<chat owner="user" peer="char" name="老婆"><sys time="17:06">你已添加“偷糕的”为联系人</sys><im sender="char" name="偷糕的" time="17:06">珠子押我这儿</im></chat>';
    const people = screenPeople([{ ...row, mes: content }], [...base, { id: 'summer', name: '夏禾', source: '世界书' }], settings);
    assert.ok(!people.some(person => person.name === '偷糕的'));
    assert.ok(people.find(person => person.id === 'summer').aliases.includes('偷糕的'));
    const events = parseStory({ ...row, mes: content }, people, settings);
    assert.equal(events.length, 2);
    assert.equal(events[1].speakerId, 'summer');
    assert.ok(phoneAvatarCss({ characterAvatars: { summer: 'https://example.com/summer.png' } }, people).includes('[data-person="偷糕的"]'));
    const unknown = screenPeople([{ ...row, mes: content.replace('name="老婆"', 'name="未知备注"') }], base, settings);
    assert.ok(unknown.some(person => person.name === '偷糕的'));
});

test('contact remarks and social names display independently while resolving one identity', () => {
    const { contactName, socialNickname, socialAliases } = require('../src/domain.cjs');
    const person = { id: 'summer', name: '夏禾' };
    const config = phoneSettings({ socialNames: { summer: '桃子汽水' }, contactRemarks: { summer: '老婆' } });
    assert.equal(contactName(person, config), '老婆');
    assert.equal(socialNickname(person, config), '桃子汽水');
    assert.equal(socialAliases(config).get('老婆'), 'summer');
    assert.equal(socialAliases(config).get('桃子汽水'), 'summer');
    assert.equal(socialNickname(person, { ...config, contactRemarks: { summer: '亲爱的' } }), '桃子汽水');
    const other = { id: 'other', name: '其他人物' };
    const sameLabel = { ...config, socialNames: { other: '老婆' } };
    const people = [...base, person, other];
    const im = '<chat owner="user" peer="char" name="老婆"><im sender="char" name="老婆" time="17:06">私聊</im></chat>';
    const social = '<social platform="朋友圈" name="老婆"><s-text>动态</s-text></social>';
    const items = parseStory({ ...row, mes: im + social }, people, sameLabel);
    assert.equal(items[0].speakerId, 'summer');
    assert.equal(items[1].speakerId, 'other');
});

test('default body tags isolate prose and messages and can be customized', () => {
    const tagged = normalizeSettings();
    const outside = '<im sender="npc" name="外部人物">不应读取</im>';
    const text = outside + '<content>' + source + '</content><context>补充主线</context>';
    const people = screenPeople([{ ...row, mes: text }], base, tagged);
    assert.ok(!people.some(person => person.name === '外部人物'));
    assert.equal(parseStory({ ...row, mes: text }, people, tagged).length, 8);
    assert.equal(parseStory(row, people, tagged).length, 0);
    assert.ok(proseContext(text, tagged).includes('补充主线'));
    assert.ok(!proseContext(text, tagged).includes('不应读取'));
    assert.equal(proseContext('<正文>自定义正文</正文>旁白', { storyTags: '<正文>' }), '自定义正文');
});

test('custom exclusions remove nested and unfinished reasoning before selecting the body', () => {
    const config = normalizeSettings({ excludeTags: 'think,private_notes' });
    const text = '<think><content>外部思维链</content><think>内层</think></think><content>正文<private_notes>私密草稿</private_notes></content>';
    const result = proseContext(text, config);
    assert.ok(result.includes('正文'));
    assert.ok(!result.includes('思维链') && !result.includes('草稿'));
    assert.equal(proseContext('<think><content>未关闭思维链</content>', config).trim(), '');
});

test('new sticker names avoid built-in and user duplicates with normalized spelling', () => {
    const { uniqueStickerName } = require('../src/media.cjs');
    assert.equal(uniqueStickerName('你是好小狗'), '你是好小狗 · 2');
    assert.equal(uniqueStickerName('你是好小狗', [{ name: '你是好小狗 · 2' }]), '你是好小狗 · 3');
    assert.equal(uniqueStickerName('A', [{ name: 'Ａ' }]), 'A · 2');
    assert.equal(uniqueStickerName('  新表情  '), '新表情');
    assert.ok(uniqueStickerName('长'.repeat(40), [{ name: '长'.repeat(40) }]).length <= 40);
});
test('worldbook linkage recognizes alternate pipe typography without duplicating inventory', () => {
    const { planResources } = require('../src/resources.cjs');
    const original = { uid: 0, comment: 'IM丨表情包', content: '新库存' };
    const result = planResources([{ uid: 806, comment: 'IM | 表情包', content: '旧库存' }], [original], {}, 'update');
    assert.equal(result.next.length, 1);
    assert.equal(result.next[0].uid, 806);
    assert.equal(result.next[0].content, '新库存');
});
