const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { runInNewContext } = require('node:vm');

const { PRIMARY_APPS } = require('../src/home-layout.cjs');
const { homeBoard } = require('../src/home-board.cjs');
const { phoneSettings } = require('../src/context.cjs');
const { portablePrefs } = require('../src/portable.cjs');
const { parseReply } = require('../src/api.cjs');
const { parseBrowserResult, cleanBrowserQuery } = require('../src/browser-app.cjs');
const { resolveCharacterTheme } = require('../src/character-phone.cjs');
const { CAMERA_LENSES, FILM_FILTERS } = require('../src/camera-app.cjs');

const bundle = readFileSync(join(__dirname, '../dist/index.js'), 'utf8');
const context = { URL, structuredClone, crypto: require('node:crypto').webcrypto };
runInNewContext(bundle.replace("load('./main.cjs').start(window);", "globalThis.Phone = load('./ui.cjs').Phone;"), context);
const { Phone } = context;

test('browser app registers cleanly on PRIMARY_APPS without breaking 3-page layout', () => {
    assert.ok(PRIMARY_APPS.includes('browser'));
    const board = homeBoard(phoneSettings({ skin: 'default' }));
    assert.equal(board.pages.length, 3);
    assert.ok(board.pages[0].includes('browser'));
});

test('camera exposes 3 lenses and 6 film filters', () => {
    assert.deepEqual(CAMERA_LENSES.map(item => item.id), ['portrait', 'selfie', 'scenery']);
    assert.equal(FILM_FILTERS.length, 6);
    assert.equal(FILM_FILTERS[0].id, 'none');
});

test('portablePrefs cleans browserPages (capped at 25) and charThemes', () => {
    const pages = Array.from({ length: 30 }, (_, i) => ({
        id: `p${i}`,
        query: `查询${i}`,
        createdAt: i,
        encyclopedia: { title: `词条${i}`, summary: '公开简介', facts: [{ label: '标签', value: '值' }] },
        forum: { board: '闲聊', title: `贴${i}`, author: '匿名', body: '正文', replies: [{ floor: '1L', user: '路人', text: '哈哈哈', likes: -3 }] },
        results: [{ title: `资讯${i}`, site: '站', snippet: '摘要', content: '全文' }],
        related: ['词A', '词B'],
    }));
    const cleaned = portablePrefs({
        browserPages: [{ query: '   ' }, ...pages],
        charThemes: { a: 'cyber', b: 'invalid', c: 'auto', __proto__: 'noir' },
    });
    assert.equal(cleaned.browserPages.length, 25);
    assert.equal(cleaned.browserPages[0].query, '查询0');
    assert.equal(cleaned.browserPages[0].forum.replies[0].likes, 0);
    assert.deepEqual(cleaned.charThemes, { a: 'cyber', c: 'auto' });
});

test('parseReply preserves optional hesitant and recalled micro-actions in chat mode only', () => {
    const chat = parseReply(JSON.stringify({ messages: ['嗯…没事'], hesitant: true, recalled: '其实我一直在等你' }), 'reply');
    assert.equal(chat.hesitant, true);
    assert.equal(chat.recalled, '其实我一直在等你');

    const plain = parseReply(JSON.stringify({ messages: ['好呀'] }), 'reply');
    assert.equal(plain.hesitant, undefined);
    assert.equal(plain.recalled, undefined);

    const post = parseReply(JSON.stringify({ messages: ['今天下雨'], hesitant: true, recalled: '忽略' }), 'post');
    assert.equal(post.hesitant, undefined);
    assert.equal(post.recalled, undefined);
});

test('parseBrowserResult parses fenced JSON and rejects empty payloads', () => {
    const raw = '```json\n{"encyclopedia":{"title":"城南大学","subtitle":"百年高校","summary":"位于城南。","facts":[{"label":"创办","value":"1920"}]},"forum":{"board":"校园贴吧","title":"图书馆空调好冷","author":"匿名","body":"大家带外套","replies":[{"floor":"1L","user":"路人甲","text":"确实冷","likes":8}]},"results":[{"title":"秋季迎新","site":"校报","snippet":"迎新开始","content":"详细报道"}],"related":["城南食堂"]}\n```';
    const parsed = parseBrowserResult(raw, cleanBrowserQuery('  城南大学 \n '), '20:00');
    assert.equal(parsed.query, '城南大学');
    assert.equal(parsed.encyclopedia.title, '城南大学');
    assert.equal(parsed.forum.replies[0].floor, '1L');
    assert.equal(parsed.results.length, 1);
    assert.deepEqual(parsed.related, ['城南食堂']);
    assert.throws(() => parseBrowserResult('{}', '空词'));
});

test('resolveCharacterTheme honors manual override and infers persona vibe deterministically', () => {
    const noir = { id: 'c1', name: '沈先生', notes: '高冷克制的总裁，寡言少语' };
    const warm = { id: 'c2', name: '小桃', notes: '温柔治愈的咖啡师' };
    const cyber = { id: 'c3', name: 'K', notes: '电竞主播，赛博风格' };
    assert.equal(resolveCharacterTheme(noir, {}), 'noir');
    assert.equal(resolveCharacterTheme(warm, {}), 'warm');
    assert.equal(resolveCharacterTheme(cyber, {}), 'cyber');
    assert.equal(resolveCharacterTheme(noir, { prefs: { charThemes: { c1: 'sunset' } } }), 'sunset');
    assert.equal(resolveCharacterTheme({ id: 'c4', name: '甲' }, {}), resolveCharacterTheme({ id: 'c4', name: '甲' }, {}));
});

test('computeAmbientStatus reacts to late-night time and poor signal environments', () => {
    const phone = { settings: { clockMode: 'story' }, rpTime: '' };
    const normal = Phone.prototype.computeAmbientStatus.call(phone, { rpTime: '14:20', weather: { location: '咖啡馆', condition: '晴' }, rows: [] });
    assert.equal(normal.battery, 'normal');
    assert.equal(normal.signal, 4);

    const lateNight = Phone.prototype.computeAmbientStatus.call(phone, { rpTime: '02:15', weather: { location: '家里', condition: '暴雨' }, rows: [] });
    assert.equal(lateNight.battery, 'critical');
    assert.equal(lateNight.signal, 2);

    const basement = Phone.prototype.computeAmbientStatus.call(phone, { rpTime: '23:30', weather: { location: '地下室', condition: '晴' }, rows: [] });
    assert.equal(basement.battery, 'low');
    assert.equal(basement.signal, 1);
});

test('stageIncomingBubbles supports hesitant pause and clears all timers cleanly', () => {
    const scheduled = [];
    const cleared = [];
    let nextId = 1;
    const host = {
        setTimeout(fn, ms) { const id = nextId++; scheduled.push({ id, fn, ms }); return id; },
        clearTimeout(id) { cleared.push(id); },
    };
    const fakePhone = {
        host,
        visible: false,
        view: 'chat',
        thread: 't1',
        stagedReveal: null,
        clearStagedBubbles: Phone.prototype.clearStagedBubbles,
        render() {},
    };
    Phone.prototype.stageIncomingBubbles.call(fakePhone, 's1', 't1', { id: 'a1', name: '小夏' }, [
        { id: 'm1', kind: 'message', text: '其实…', stamp: 1 },
    ], { hesitant: true, transientRecallId: 'r1', transientRecallText: '算了不说了' });

    assert.equal(fakePhone.stagedReveal.hesitantPending, true);
    assert.equal(scheduled.length, 1);
    assert.equal(scheduled[0].ms, 950);

    // Pause step
    scheduled[0].fn();
    assert.equal(fakePhone.stagedReveal.paused, true);
    assert.equal(scheduled[1].ms, 1250);

    // Clean up all timers
    fakePhone.clearStagedBubbles();
    assert.equal(fakePhone.stagedReveal, null);
    assert.ok(cleared.length >= 2);
});
