const { test } = require('node:test');
const assert = require('node:assert/strict');
const { lineage, before } = require('../src/domain.cjs');
const { phoneSettings } = require('../src/context.cjs');
const { EXTRA_APPS, saveExtraList } = require('../src/extra-data.cjs');
const { cleanLife, lifeNoteText, mutateLife } = require('../src/life-data.cjs');
const { calendarItems, itemsOn, upcoming, monthCells } = require('../src/story-calendar.cjs');
const { SIGNS, GOOD, drawFortune } = require('../src/fortune.cjs');
const { portableSettings } = require('../src/portable.cjs');
const { styleValues } = require('../src/card-style.cjs');
const { systemNotify } = require('../src/real-link.cjs');
const { armFocus, clearFocus } = require('../src/real-app.cjs');

const trail = lineage([{ mes: '今天是2030年1月2日。', name: '角色', is_user: false }]);
const save = (life, kind, id, item, rpTime = '2030年1月2日 20:00', operation = 'add') => mutateLife(life, { kind, operation, id, item }, { id, stamp: 1, rpTime, anchor: before(trail), trail });
const order = (extra = {}) => ({ category: 'ticket', title: '电影票', detail: '', status: '待使用', amount: '', ...extra });
const day = offset => new Date(Date.UTC(2030, 0, 1 + offset)).toISOString().slice(0, 10);

test('a sign is fixed for the day and nothing repeats until its pool runs out', () => {
    assert.deepEqual(drawFortune('2030-01-02', '林砚', 's'), drawFortune('2030-01-02', '林砚', 's'));
    assert.notDeepEqual(drawFortune('2030-01-02', '林砚', 's'), drawFortune('2030-01-02', '沈舟', 's'));
    const draws = Array.from({ length: SIGNS.length }, (_, index) => drawFortune(day(index), '林砚', 's'));
    assert.equal(new Set(draws.map(sign => sign.omen)).size, SIGNS.length);
    assert.equal(new Set(draws.slice(0, GOOD.length / 2).flatMap(sign => sign.good)).size, GOOD.length);
    for (const date of ['0001-01-01', '1969-12-31', '9999-12-31']) assert.ok(drawFortune(date, '林砚', 's').good.every(Boolean) && drawFortune(date, '林砚', 's').omen);
});

test('orders keep working without a date and only gain one when it is chosen', () => {
    let life = save(null, 'orders', 'o1', order());
    assert.ok(!('targetDate' in life.orders.o1));
    const plain = lifeNoteText(life, 'orders', 'o1', trail);
    assert.equal(plain, '生活订单：电影票 · 票根 · 待使用');
    assert.throws(() => save(null, 'orders', 'o2', order({ targetDate: '2030-02-30' })), /有效的日期/);
    life = save(life, 'orders', 'o1', order({ targetDate: '2030-01-05' }), '', 'edit');
    assert.equal(cleanLife(life).orders.o1.targetDate, '2030-01-05');
    life = save(life, 'orders', 'o1', order({ title: '话剧票' }), '', 'edit');
    assert.equal(life.orders.o1.targetDate, '2030-01-05', 'callers that do not know the field leave it alone');
    life = save(life, 'orders', 'o1', order({ targetDate: '' }), '', 'edit');
    assert.ok(!('targetDate' in life.orders.o1));
});

test('the calendar gathers promises, orders and anniversaries without doubling linked widgets', () => {
    let life = save(null, 'wishlist', 'w1', { title: '看海', note: '', targetDate: '2030-01-05' });
    life = save(life, 'wishlist', 'w2', { title: '学做饭', note: '', targetDate: '' });
    life = save(life, 'orders', 'o1', order({ targetDate: '2030-01-05' }));
    life = save(life, 'orders', 'o2', order({ title: '热拿铁' }));
    life = save(life, 'orders', 'o3', order({ title: '无日期' }), '清晨');
    const widgets = [
        { id: 'a', type: 'countdown', title: '初遇', targetDate: '2028-02-29', dateMode: 'story' },
        { id: 'b', type: 'countdown', title: '生日', targetDate: '2026-07-01', dateMode: 'device' },
        { id: 'c', type: 'countdown', wishRef: { scopeKey: 'x:y', id: 'w1' }, targetDate: '', dateMode: 'story' },
        { id: 'd', type: 'note', text: '便签' },
    ];
    const { dated, undated } = calendarItems(life, trail, widgets), on = date => itemsOn(dated, date).map(item => item.title).sort();
    assert.deepEqual(on('2030-01-05'), ['电影票', '看海'].sort());
    assert.deepEqual(on('2030-01-02'), ['热拿铁']);
    assert.deepEqual(undated.map(item => item.title).sort(), ['学做饭', '无日期'].sort());
    assert.deepEqual(on('2027-02-28'), []);
    assert.equal(itemsOn(dated, '2030-02-28')[0].years, 2, 'Feb 29 falls back to Feb 28');
    assert.deepEqual(on('2032-02-28'), []);
    assert.equal(itemsOn(dated, '2032-02-29')[0].years, 4);
    const next = upcoming(dated, { story: '2030-01-03', device: '2026-06-30' });
    assert.deepEqual(next.map(item => [item.title, item.on, item.days]), [['生日', '2026-07-01', 1], ['电影票', '2030-01-05', 2], ['看海', '2030-01-05', 2], ['初遇', '2030-02-28', 56]]);
    assert.equal(upcoming(dated, { story: '2030-03-01', device: '2026-07-02' }).find(item => item.title === '初遇').on, '2031-02-28');
});

test('month grids start on Monday and cope with leap years and the first year', () => {
    assert.deepEqual(monthCells(2030, 1).slice(0, 3), ['', '2030-01-01', '2030-01-02']);
    assert.equal(monthCells(2028, 2).filter(Boolean).length, 29);
    assert.equal(monthCells(2030, 2).filter(Boolean).length, 28);
    assert.equal(monthCells(1, 1).find(Boolean), '0001-01-01');
    assert.deepEqual(monthCells(0, 12), []);
    for (const cells of [monthCells(2030, 9), monthCells(2026, 2)]) assert.equal(cells.length % 7, 0);
});

test('the calendar joins an arranged page at the end instead of shifting it', () => {
    const before = phoneSettings({ extraApps: true }), old = EXTRA_APPS.filter(key => key !== 'calendar');
    const page = ['wallet', ...old, 'orders'];
    const upgraded = phoneSettings({ ...before, homeLayout: [before.homeLayout[0], page, before.homeLayout[2]] });
    assert.deepEqual(upgraded.homeLayout[1].slice(0, page.length), page);
    assert.equal(upgraded.homeLayout[1].at(-1), 'calendar');
});

function alarmPhone(host, settings = { realLink: true, focusNotify: true }) {
    const timers = new Map(); let count = 0;
    const p = { settings, visible: true, banners: [], opened: [], timers, showIncomingBanner(value) { this.banners.push(value); }, navigate(view) { this.opened.push(view); }, open() { this.visible = true; },
        host: { navigator: { vibrate() {} }, setTimeout: (run, delay) => { timers.set(++count, { run, delay }); return count; }, clearTimeout: id => timers.delete(id), ...host } };
    return p;
}
const focusState = (scope, extra = {}) => ({ scope, trail, prefs: { extra: saveExtraList(null, 'real', [{ id: 'f1', type: 'focus', title: '写论文', withId: '', withName: '林砚', minutes: 25, startedAt: Date.now() - 60000, endedAt: 0, ...extra }], { trail, anchor: before(trail), rpTime: '', now: 1 }) } });

test('the focus reminder is off by default and stays on this device', () => {
    assert.equal(phoneSettings({}).focusNotify, false);
    assert.equal(phoneSettings({ focusNotify: 1 }).focusNotify, false);
    assert.ok(!('focusNotify' in portableSettings({ focusNotify: true })) && !('focusNotify' in styleValues({ focusNotify: true })));
    const p = alarmPhone({}, { realLink: true, focusNotify: false });
    armFocus(p, focusState('a'));
    assert.equal(p.timers.size, 0);
});

test('one timeout per running session, cleared when it ends, is turned off or the phone closes', () => {
    const p = alarmPhone({}), state = focusState('a');
    armFocus(p, state); armFocus(p, state);
    assert.equal(p.timers.size, 1);
    assert.ok(Math.abs([...p.timers.values()][0].delay - 24 * 60000) < 2000);
    armFocus(p, focusState('b')); armFocus(p, null);
    assert.equal(p.timers.size, 2, 'switching chats keeps the first one');
    armFocus(p, focusState('a', { endedAt: Date.now() }));
    assert.equal(p.timers.size, 1);
    p.settings = { realLink: true, focusNotify: false }; armFocus(p, state);
    assert.equal(p.timers.size, 0);
    p.settings = { realLink: true, focusNotify: true }; armFocus(p, state); clearFocus(p);
    assert.equal(p.timers.size, 0);
    armFocus(p, focusState('a', { startedAt: Date.now() - 26 * 60000 }));
    assert.equal(p.timers.size, 0, 'an overdue session does not ring on opening');
});

test('it rings once through the system, or falls back to the phone banner', async () => {
    const sent = [];
    class Notification { static permission = 'granted'; constructor(title, options) { sent.push([title, options.body]); this.close = () => {}; Notification.last = this; } }
    const p = alarmPhone({ Notification }), state = focusState('a');
    armFocus(p, state); await [...p.timers.values()][0].run(); armFocus(p, state);
    assert.deepEqual(sent, [['专注时间到', '25 分钟 · 写论文 · 林砚陪着']]);
    assert.equal(p.timers.size, 1, 'no second timer for the same session');
    assert.equal(p.banners.length, 0);
    p.visible = false; Notification.last.onclick();
    assert.ok(p.visible); assert.deepEqual(p.opened, ['inSync']);
    for (const host of [{}, { Notification: class { static permission = 'denied'; } }, { Notification: class { static permission = 'granted'; constructor() { throw new TypeError('Illegal constructor'); } } }]) {
        const other = alarmPhone(host); armFocus(other, state); await [...other.timers.values()][0].run();
        assert.equal(other.banners[0].view, 'inSync');
    }
    const shown = [];
    class Blocked { static permission = 'granted'; constructor() { throw new TypeError('Illegal constructor'); } }
    const worker = { getRegistration: async () => ({ showNotification: async title => { shown.push(title); } }) };
    assert.equal(await systemNotify({ Notification: Blocked, navigator: { serviceWorker: worker } }, { title: 't', body: '', tag: 'x', open() {} }), true);
    assert.deepEqual(shown, ['t']);
});
