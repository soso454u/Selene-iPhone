const { test } = require('node:test');
const assert = require('node:assert/strict');
const { phoneSettings } = require('../src/context.cjs');
const { homeBoard } = require('../src/home-board.cjs');
const { lineage, before, handoffs } = require('../src/domain.cjs');
const { appEnabled, enabledExtra, extraItems, extraNoteText, saveExtraList } = require('../src/extra-data.cjs');
const { queueLifeNote } = require('../src/life-data.cjs');
const { portableSettings } = require('../src/portable.cjs');
const { styleValues } = require('../src/card-style.cjs');
const { moonPhase, moonArt } = require('../src/skins.cjs');
const { Sync } = require('../src/sync.cjs');
const real = require('../src/real-link.cjs');

const trail = lineage([{ mes: '今天是2030年1月2日。', name: '角色', is_user: false }]);
const options = { trail, anchor: before(trail), rpTime: '2030年1月2日 20:00', now: 100 };
const focus = (extra = {}) => ({ id: 'f1', type: 'focus', title: '写论文', withId: 'a', withName: '角色', minutes: 25, startedAt: 1000, endedAt: 0, ...extra });
const jsonHost = (respond, extra = {}) => ({ AbortController, TypeError, setTimeout, clearTimeout, fetch: respond, ...extra });

test('现实联动 is off by default, leaves the desktop alone and restores it when turned off', () => {
    const old = phoneSettings({ homeNames: { album: '照片' } });
    assert.equal(old.realLink, false);
    assert.equal(phoneSettings({ realLink: 'yes' }).realLink, false);
    assert.ok(!homeBoard(old).pages.flat().includes('inSync'));
    assert.equal(appEnabled(old, 'inSync'), false);
    const on = phoneSettings({ ...old, realLink: true });
    assert.equal(homeBoard(on).pages.flat().filter(key => key === 'inSync').length, 1);
    assert.equal(on.extraApps, false);
    assert.deepEqual(homeBoard(phoneSettings({ ...on, realLink: false })), homeBoard(old));
});

test('the real-world switch never travels in backups or character cards', () => {
    assert.ok(!('realLink' in portableSettings({ realLink: true })));
    assert.ok(!('realLink' in styleValues({ realLink: true })));
});

test('a running session is not a story fact, a finished one is marked as out-of-story', () => {
    const running = saveExtraList(null, 'real', [focus()], options);
    assert.equal(extraItems(running, 'real', trail).length, 1);
    assert.equal(extraNoteText(running, 'real', 'f1', trail), '');
    const done = saveExtraList(running, 'real', [focus({ endedAt: 2000 })], options);
    assert.equal(extraNoteText(done, 'real', 'f1', trail), '玩家现实生活（场外参考）：专注了25分钟 · 写论文 · 角色陪着');
    assert.throws(() => saveExtraList(null, 'real', [focus({ minutes: 0 })], options));
    assert.throws(() => saveExtraList(null, 'real', [{ id: 'x', type: 'other', note: '?' }], options));
});

test('weather records drop any place that is attached to them', () => {
    const saved = saveExtraList(null, 'real', [{ id: 'w1', type: 'weather', note: '小雨，12°C', city: '杭州', lat: 30.3 }], options);
    assert.ok(!JSON.stringify(saved).includes('杭州') && !JSON.stringify(saved).includes('30.3'));
    assert.equal(extraNoteText(saved, 'real', 'w1', trail), '玩家现实天气（场外参考）：小雨，12°C');
});

test('queued real records reach the story only while the switch is on', async () => {
    const extra = saveExtraList(null, 'real', [focus({ endedAt: 2000 })], options);
    const life = queueLifeNote(null, { operation: 'add', kind: 'real', id: 'f1', summary: extraNoteText(extra, 'real', 'f1', trail) }, { ...options, id: 'life-summary:real', audience: ['玩家'], now: 1, extra });
    const chat = [{ mes: '今天是2030年1月2日。', name: '角色', is_user: false }];
    const state = { scope: 's', chat, context: { saveChat: async () => {} }, settings: { sync: 'manual', lifeSync: true, extraApps: true, realLink: false, syncChars: 5200 } };
    const sync = new Sync({ ledger: { readMeta: async () => ({ life, extra }), query: async () => ({ rows: [] }) }, getState: () => state, onError: assert.fail, onChange() {} });
    const send = async () => { sync.begin('normal'); chat.push({ mes: '继续', name: '玩家', is_user: true }); await sync.sent(chat.length - 1); return handoffs(chat.at(-1).mes); };
    assert.equal((await send()).length, 0);
    state.settings.realLink = true; state.settings.extraApps = false;
    assert.equal((await send())[0].events[0].id, 'life-summary:real');
    assert.equal((await send()).length, 0);
    assert.deepEqual(Object.keys(enabledExtra(extra, { extraApps: true })).includes('real'), false);
});

test('the city is stored on the device at city precision and can be forgotten', () => {
    const data = new Map(), host = { localStorage: { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) } };
    assert.equal(real.readPlace(host), null);
    real.savePlace(host, { name: '杭州', lat: 30.29365, lon: 120.16142, region: '浙江' });
    assert.deepEqual(real.readPlace(host), { name: '杭州', lat: 30.3, lon: 120.2 });
    real.savePlace(host, null);
    assert.equal(data.size, 0);
    data.set(real.PLACE_KEY, '{broken');
    assert.equal(real.readPlace(host), null);
    for (const bad of [{ name: '', lat: 1, lon: 1 }, { name: 'x', lat: 91, lon: 1 }, { name: 'x', lat: null, lon: 1 }, { name: 'x', lat: 'a', lon: 1 }]) assert.equal(real.cleanPlace(bad), null);
});

test('weather requests parse real responses and explain failures', async () => {
    const payload = { current: { temperature_2m: 11.6, apparent_temperature: 8.2, weather_code: 61 }, daily: { temperature_2m_max: [15.4], temperature_2m_min: [7.5], precipitation_probability_max: [80] } };
    const urls = [];
    const weather = await real.fetchWeather(jsonHost(async (url, init) => { urls.push(url); assert.equal(init.credentials, 'omit'); return { ok: true, json: async () => payload }; }), { lat: 30.3, lon: 120.2 });
    assert.equal(real.weatherText(weather), '小雨，12°C，体感 8°C');
    assert.deepEqual([weather.low, weather.high, weather.rain], [8, 15, 80]);
    assert.match(urls[0], /latitude=30\.3&longitude=120\.2/);
    const place = { lat: 1, lon: 1 };
    await assert.rejects(real.fetchWeather(jsonHost(async () => ({ ok: false, status: 503 })), place), /暂时不可用（503）/);
    await assert.rejects(real.fetchWeather(jsonHost(async () => { throw new TypeError('Failed to fetch'); }), place), /检查网络/);
    await assert.rejects(real.fetchWeather(jsonHost(async () => ({ ok: true, json: async () => ({}) })), place), /无法识别/);
    const hang = (_, { signal }) => new Promise((_, reject) => signal.addEventListener('abort', () => reject(new Error('aborted'))));
    await assert.rejects(real.fetchWeather(jsonHost(hang, { setTimeout: run => setTimeout(run, 5) }), place), /超时/);
    assert.deepEqual(await real.findPlaces(jsonHost(async () => ({ ok: true, json: async () => ({}) })), '不存在'), []);
});

test('calendar files are valid for all-day and timed promises', () => {
    const now = new Date(Date.UTC(2026, 0, 1));
    const allDay = real.calendarFile({ id: 'w1', title: '看灯塔, 岛上; 一起', note: '第一行\n第二行', date: '2026-02-28' }, now);
    assert.match(allDay, /DTSTART;VALUE=DATE:20260228\r\nDTEND;VALUE=DATE:20260301\r\n/);
    assert.match(allDay, /SUMMARY:看灯塔\\, 岛上\\; 一起\r\n/);
    assert.match(allDay, /DESCRIPTION:第一行\\n第二行\r\n/);
    assert.match(allDay, /TRIGGER:PT9H\r\n/);
    assert.doesNotMatch(allDay, /[^\r]\n/);
    const timed = real.calendarFile({ id: 'w2', title: '煮汤', date: '2026-12-31', time: '23:30', remind: '15' }, now);
    assert.match(timed, /DTSTART:20261231T233000\r\nDTEND:20270101T003000\r\n/);
    assert.match(timed, /TRIGGER:-PT15M\r\n/);
    const long = real.calendarFile({ id: 'w3', title: '很长的约定'.repeat(20), date: '2026-03-01' }, now);
    assert.ok(long.split('\r\n').every(line => Buffer.byteLength(line) <= 75));
    assert.ok(long.replace(/\r\n /g, '').includes('SUMMARY:' + '很长的约定'.repeat(20)));
    assert.throws(() => real.calendarFile({ id: 'x', title: '', date: '2026-01-01' }), /标题/);
    assert.throws(() => real.calendarFile({ id: 'x', title: 'a', date: '2026-02-30' }), /日期/);
    assert.throws(() => real.calendarFile({ id: 'x', title: 'a', date: '2026-02-01', time: '25:00' }), /时间/);
});

test('quote text wraps by width, keeps words and never starts a line with closing punctuation', () => {
    const lines = real.wrapText(value => value.length, '今天的月亮很圆，记得抬头看。', 7);
    assert.equal(lines.join(''), '今天的月亮很圆，记得抬头看。');
    assert.ok(lines.length > 1 && lines.every(line => !/^[，。]/.test(line)));
    assert.deepEqual(real.wrapText(value => value.length, 'good night moon', 10), ['good night', 'moon']);
    assert.deepEqual(real.wrapText(value => value.length, '一\n\n二', 10), ['一', '', '二']);
});

test('focus time comes from the clock and the moon follows its real phase', () => {
    const item = { startedAt: 0, minutes: 25 };
    assert.equal(real.clockText(real.remaining(item, 0)), '25:00');
    assert.equal(real.clockText(real.remaining(item, 24 * 60000 + 1)), '01:00');
    assert.equal(real.remaining(item, 1e9), 0);
    // Published times: full moon 2025-10-07 03:48 UTC, new moon 2025-10-21 12:25 UTC, first quarter 2025-10-29 16:21 UTC.
    assert.ok(Math.abs(moonPhase(Date.UTC(2025, 9, 7, 3, 48)) - .5) < .03);
    const fresh = moonPhase(Date.UTC(2025, 9, 21, 12, 25));
    assert.ok(Math.min(fresh, 1 - fresh) < .03);
    assert.ok(Math.abs(moonPhase(Date.UTC(2025, 9, 29, 16, 21)) - .25) < .03);
    const svg = now => decodeURIComponent(moonArt(now));
    assert.doesNotMatch(svg(Date.UTC(2025, 9, 29)), /transform/);
    assert.match(svg(Date.UTC(2025, 9, 14)), /transform/);
});
