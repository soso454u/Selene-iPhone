const { lifeItems, ORDER_CATEGORIES } = require('./life-data.cjs');
const { normalizeDate, civilDate, dayNumber, storyDate } = require('./countdown.cjs');
const { stageButton, queueEntry, wishlistEditor, orderEditor } = require('./life-apps.cjs');

const CLOSED_ORDERS = ['已送达', '已签收', '已使用', '已取消'];
const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];
const deviceDate = (now = new Date()) => civilDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
const weekday = date => (((dayNumber(date) + 3) % 7) + 7) % 7;
const parts = date => date.split('-').map(Number);

function calendarItems(life, trail, widgets = []) {
    const wishes = lifeItems(life, 'wishlist', trail).map(item => ({ id: 'wish:' + item.id, kind: 'wish', title: item.title, note: item.note, date: normalizeDate(item.targetDate), done: item.done, source: item }));
    const orders = lifeItems(life, 'orders', trail).map(item => {
        const chosen = normalizeDate(item.targetDate);
        return { id: 'order:' + item.id, kind: 'order', title: item.title, note: `${ORDER_CATEGORIES[item.category]} · ${item.status}`, date: chosen || storyDate(item.rpTime), recorded: !chosen, done: CLOSED_ORDERS.includes(item.status), source: item };
    });
    // A widget linked to a promise shows the promise itself, so listing both would double it.
    const days = widgets.filter(item => item.type === 'countdown' && !item.wishRef && normalizeDate(item.targetDate))
        .map(item => ({ id: 'day:' + item.id, kind: 'day', title: item.title || '纪念日', note: '', date: item.targetDate, yearly: true, real: item.dateMode === 'device', source: item }));
    const all = [...days, ...wishes, ...orders];
    return { dated: all.filter(item => item.date), undated: all.filter(item => !item.date && !item.done) };
}
function anniversary(date, year) {
    const [, month, day] = parts(date);
    return civilDate(year, month, day) || civilDate(year, month, 28);
}
function yearsOn(item, date) {
    if (item.date === date) return 0;
    const year = parts(date)[0];
    return item.yearly && date > item.date && anniversary(item.date, year) === date ? year - parts(item.date)[0] : -1;
}
const itemsOn = (items, date) => items.flatMap(item => { const years = yearsOn(item, date); return years < 0 ? [] : [{ ...item, years }]; });
function upcoming(items, today, limit = 5) {
    return items.flatMap(item => {
        const from = item.real ? today.device : today.story;
        let date = item.date;
        if (date < from && item.yearly) {
            const year = parts(from)[0];
            date = anniversary(item.date, year);
            if (date < from) date = anniversary(item.date, year + 1);
        }
        return item.done || item.recorded || !date || date < from ? [] : [{ ...item, on: date, years: yearsOn(item, date), days: dayNumber(date) - dayNumber(from) }];
    }).sort((a, b) => a.days - b.days || a.id.localeCompare(b.id)).slice(0, limit);
}
// Monday-first weeks. Cells outside the month stay empty.
function monthCells(year, month) {
    const first = civilDate(year, month, 1);
    if (!first) return [];
    const cells = Array(weekday(first)).fill('');
    for (let day = 1; day <= 31; day++) { const date = civilDate(year, month, day); if (date) cells.push(date); }
    while (cells.length % 7) cells.push('');
    return cells;
}
const distance = days => days > 0 ? `还剩 ${days} 天` : days < 0 ? `已过 ${-days} 天` : '就是今天';

function calendarView(p, state) {
    const known = storyDate(state.rpTime), device = deviceDate(), today = { story: known || device, device };
    const key = `${state.scope}:${today.story}`;
    if (p.calendarKey !== key) { p.calendarKey = key; p.calendarDate = today.story; p.calendarMonth = today.story.slice(0, 7); }
    const picked = p.calendarDate, [year, month] = p.calendarMonth.split('-').map(Number);
    const { dated, undated } = calendarItems(state.life, state.trail, p.settings.homeWidgets);
    const show = (date, focus = false) => { p.calendarDate = date; p.calendarMonth = date.slice(0, 7); p.render(p.state); if (focus) p.content.scrollTop = 0; };
    const edit = item => item.kind === 'wish' ? wishlistEditor(p, state, item.source) : item.kind === 'order' ? orderEditor(p, state, item.source) : p.widgetEditor(item.source);
    const add = date => {
        p.dialog('加到哪一类', p.el('div', 'form',
            p.button('约定', () => wishlistEditor(p, state, null, date), 'outline'),
            p.button('外卖、快递或票', () => orderEditor(p, state, null, 'ticket', date), 'outline'),
            p.button('纪念日', () => p.widgetEditor(null, { type: 'countdown', targetDate: date }), 'outline'),
            p.small('约定和订单只在当前聊天里。纪念日会作为小组件放到桌面，每年都会在日历上出现。')));
        p.pop.dataset.lifeScope = state.scope; p.pop.dataset.lifeTail = state.trail.tail;
    };
    const mark = kind => p.el('b', 'cal-mark-' + kind);
    const step = offset => {
        const index = year * 12 + month - 1 + offset, first = civilDate(Math.floor(index / 12), index % 12 + 1, 1);
        const button = p.iconButton(offset < 0 ? 'back' : 'right', offset < 0 ? '上个月' : '下个月', () => { p.calendarMonth = first.slice(0, 7); p.render(p.state); });
        button.disabled = !first; button.dataset.keep = 'calendar-step' + offset; return button;
    };
    const cell = date => {
        if (!date) return p.el('span', '');
        const items = itemsOn(dated, date), [, , day] = parts(date);
        const button = p.button('', () => show(date), `cal-day${date === today.story ? ' is-today' : ''}`, `${month}月${day}日${date === today.story ? '，今天' : ''}${items.length ? `，${items.map(item => item.title).join('、')}` : ''}`);
        button.append(p.el('span', '', String(day)), p.el('i', 'cal-marks', ...[...new Set(items.map(item => item.kind))].map(mark)));
        button.dataset.keep = 'calendar-' + date;
        button.setAttribute('aria-pressed', String(date === picked)); return button;
    };
    const meta = item => [item.years > 0 ? `满 ${item.years} 年` : '', item.note, item.recorded ? '记录于这天' : '', item.real ? '现实日期' : '', item.kind === 'wish' && item.done ? '已完成' : ''].filter(Boolean).join(' · ');
    const row = item => {
        const open = p.button('', () => edit(item), 'cal-item', `打开 ${item.title}`);
        open.append(mark(item.kind), p.el('span', '', p.el('strong', '', item.title), meta(item) ? p.el('small', '', meta(item)) : null));
        return p.el('div', `cal-row${item.done ? ' is-done' : ''}`, open, item.kind === 'day' ? null : stageButton(p, state, item.kind === 'wish' ? 'wishlist' : 'orders', item.source.id));
    };
    const chosen = itemsOn(dated, picked), next = upcoming(dated, today), [, pickedMonth, pickedDay] = parts(picked);
    const legend = p.el('span', 'cal-legend', ...[['wish', '约定'], ['order', '订单'], ['day', '纪念日']].map(([kind, label]) => p.el('span', '', mark(kind), label)));
    const away = p.calendarMonth !== today.story.slice(0, 7) || picked !== today.story;
    return p.el('div', 'screen cal-screen', p.heading('剧情日历', '', p.iconButton('add', '加到选中的这天', () => add(picked))),
        known ? null : p.small('正文里还没写明年月日，先按你这边的日期显示。'),
        p.el('section', '', p.el('div', 'cal-bar', p.el('h2', '', `${year}年${month}月`), away ? p.button('回到今天', () => show(today.story), 'link') : null, step(-1), step(1)),
            p.el('div', 'cal-grid', ...WEEKDAYS.map(label => p.el('small', '', label)), ...monthCells(year, month).map(cell)),
            p.el('div', 'cal-foot', legend, queueEntry(p, state))),
        p.el('section', '', p.el('div', 'cal-head', p.el('h2', '', `${pickedMonth}月${pickedDay}日 周${WEEKDAYS[weekday(picked)]}`), p.el('small', '', distance(dayNumber(picked) - dayNumber(today.story)))),
            ...(chosen.length ? chosen.map(row) : [p.button('这天还没有安排，加一条', () => add(picked), 'link cal-empty')])),
        next.length ? p.el('section', '', p.el('div', 'cal-head', p.el('h2', '', '接下来')), ...next.map(item => {
            const button = p.button('', () => show(item.on, true), 'cal-next', `${item.title}，${item.on}，${distance(item.days)}`);
            button.append(mark(item.kind), p.el('span', '', p.el('strong', '', item.title), p.el('small', '', [item.on, item.years > 0 ? `满 ${item.years} 年` : '', item.real ? '现实日期' : ''].filter(Boolean).join(' · '))), p.el('em', '', distance(item.days)));
            return button;
        })) : null,
        undated.length ? p.el('details', 'cal-undated', p.el('summary', '', `还没定日期 · ${undated.length} 条`), ...undated.map(row)) : null);
}
module.exports = { deviceDate, calendarItems, itemsOn, upcoming, monthCells, calendarView };
