const { PLAYER } = require('./domain.cjs');
const { contactDeleted } = require('./conversations.cjs');
const { extraItems } = require('./extra-data.cjs');
const { extraAction } = require('./extra-apps.cjs');
const { stageButton, queueEntry } = require('./life-apps.cjs');
const { lifeItems } = require('./life-data.cjs');
const { WEATHER_TTL, readPlace, savePlace, findPlaces, fetchWeather, weatherText, remaining, clockText, systemNotify, calendarFile, deliverFile } = require('./real-link.cjs');

const DURATIONS = [15, 25, 45, 60];
const deviceTime = () => new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

function realView(p, state) {
    const items = extraItems(state.prefs.extra, 'real', state.trail);
    const people = (state.people || []).filter(person => person.id !== PLAYER && !contactDeleted(person, state.prefs));
    const partner = people.find(person => person.current) || people[0];
    const save = next => extraAction(p, state, 'extraSave', { kind: 'real', items: next });
    const sheet = (title, body) => { p.dialog(title, body); if (p.pop?.dataset) { p.pop.dataset.lifeScope = state.scope; p.pop.dataset.lifeTail = state.trail.tail; } };
    const repaint = () => { if (p.visible && p.view === 'inSync') p.render(p.state); };
    const field = (label, control) => p.el('label', 'field', label, control);

    // Always previewed and editable: nothing real reaches a character without a confirming tap.
    const tell = text => {
        if (!people.length) { p.notice('先在通讯录添加一个联系人。', true); return; }
        const actor = p.select(people.map(person => [person.id, person.name]), partner.id);
        const message = p.el('textarea'); message.rows = 3; message.maxLength = 300; message.value = text;
        sheet('发给谁', p.el('div', 'form', field('联系人', actor), field('消息', message),
            p.small('会作为你的手机消息发出。想要回复，到聊天里点星星。'),
            p.button('发送', () => { if (message.value.trim()) extraAction(p, state, 'realTell', { actorId: actor.value, text: message.value.trim() }); }, 'primary')));
    };

    return p.el('div', 'screen sync-screen', p.heading('同频', '', p.helpButton?.('同频', '连接你的真实天气与专注时间。只有搜索城市或点「更新天气」时才请求 Open-Meteo，城市只保存在本机。', '到点提醒依赖酒馆页面保持打开；不支持系统通知的浏览器会自动改为页面横幅。')),
        nowSection(p, state, { items, save, sheet, repaint, field, tell }),
        focusSection(p, state, { items, people, partner, save, tell, repaint }),
        calendarSection(p, state, { sheet, field }),
        logSection(p, state, { items, save }));
}

function nowSection(p, state, { items, save, sheet, repaint, field, tell }) {
    const place = readPlace(p.host), cached = p.realWeather;
    const weather = place && cached?.key === `${place.lat},${place.lon}` && Date.now() - cached.value.at < WEATHER_TTL ? cached.value : null;
    const load = async target => {
        if (p.realBusy) return;
        p.realBusy = true; repaint();
        try { p.realWeather = { key: `${target.lat},${target.lon}`, value: await fetchWeather(p.host, target) }; if (p.visible) p.notice(''); }
        catch (error) { if (p.visible) p.notice(error.message, true); }
        finally { p.realBusy = false; repaint(); }
    };
    const choosePlace = () => {
        const input = p.input('text', '', '例如：杭州'), results = p.el('div', 'sync-places');
        input.maxLength = 40;
        const search = p.button('搜索', async () => {
            search.disabled = true; results.replaceChildren(p.small('正在搜索…'));
            try {
                const rows = await findPlaces(p.host, input.value);
                results.replaceChildren(...(rows.length ? rows.map(row => {
                    const option = p.button('', () => { const saved = savePlace(p.host, row); p.closeDialog(); load(saved); }, 'sync-place');
                    option.append(p.el('strong', '', row.name), p.el('small', '', row.region)); return option;
                }) : [p.small('没有找到，换个写法试试。')]));
            } catch (error) { results.replaceChildren(p.small(error.message)); }
            finally { search.disabled = false; }
        }, 'primary');
        input.addEventListener('keydown', event => { if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); search.click(); } });
        sheet('你在哪座城市', p.el('div', 'form', field('城市', input), search, results,
            p.small('只向 Open-Meteo 查询城市名和城市级坐标。城市存在这台设备上，不进备份、角色卡或正文。'),
            place ? p.button('忘记这座城市', () => { savePlace(p.host, null); p.realWeather = null; p.closeDialog(); repaint(); }, 'link danger') : null));
    };
    const story = state.weather || {}, storyTime = state.rpTime?.match(/\d{1,2}:\d{2}/)?.[0];
    const side = (name, time, main, sub) => p.el('div', 'sync-side', p.el('span', 'sync-side-name', name), p.el('strong', 'sync-side-time', time), p.el('span', 'sync-side-weather', main), sub ? p.el('small', '', sub) : null);
    const real = side('你这边', deviceTime(), p.realBusy ? '正在看天气…' : weather ? `${weather.label} ${weather.temp}°C` : place ? '天气还没更新' : '还没选城市',
        place ? [place.name, weather?.low != null && weather?.high != null ? `${weather.low}–${weather.high}°C` : '', weather?.rain >= 30 ? `降水 ${weather.rain}%` : ''].filter(Boolean).join(' · ') : '');
    const fiction = side('故事里', storyTime || '未知', [story.condition, story.temp].filter(Boolean).join(' ') || '天气没有写明', [story.location, storyTime ? '' : state.rpTime].filter(Boolean).join(' · '));
    const actions = weather ? [
        p.button('告诉对方', () => tell(`我这边现在${weatherText(weather)}。`), 'outline'),
        p.button('记一笔', () => save([{ id: p.host.crypto.randomUUID(), type: 'weather', note: weatherText(weather) }, ...items]), 'outline'),
    ] : [];
    const update = p.button(p.realBusy ? '更新中' : '更新天气', () => load(place), weather ? 'link' : 'primary'); update.disabled = !!p.realBusy;
    return p.el('section', 'sync-now', p.el('div', 'sync-sides', real, fiction),
        p.el('div', 'sync-actions', ...actions, place ? update : p.button('选择城市', choosePlace, 'primary'), place ? p.button('换城市', choosePlace, 'link') : null));
}

const runningFocus = items => items.find(item => item.type === 'focus' && !item.endedAt);
function clearFocus(p) {
    for (const { timer } of p.focusAlarms?.values() || []) p.host.clearTimeout(timer);
    p.focusAlarms?.clear();
}
// One timeout per chat, so switching chats does not silence a session still running in another.
function armFocus(p, state) {
    if (!p.settings.realLink || !p.settings.focusNotify) { if (p.focusAlarms?.size) clearFocus(p); return; }
    if (!state?.scope) return;
    const alarms = p.focusAlarms ||= new Map(), current = alarms.get(state.scope);
    const item = runningFocus(extraItems(state.prefs?.extra, 'real', state.trail)), left = item ? remaining(item) : 0;
    if (current && current.id === item?.id) return;
    if (current) { p.host.clearTimeout(current.timer); alarms.delete(state.scope); }
    if (left <= 0) return;
    alarms.set(state.scope, { id: item.id, timer: p.host.setTimeout(async () => {
        const title = '专注时间到', body = [`${item.minutes} 分钟`, item.title, item.withName ? `${item.withName}陪着` : ''].filter(Boolean).join(' · ');
        const open = () => { if (!p.visible) p.open(); p.navigate('inSync'); };
        if (await systemNotify(p.host, { title, body, tag: 'selene-focus-' + item.id, open })) return;
        if (!p.focusAlarms.has(state.scope)) return;
        p.showIncomingBanner({ title, text: body, view: 'inSync', icon: 'inSync', label: '打开同频' });
        p.host.navigator.vibrate?.([200, 100, 200]);
    }, left) });
}
function focusAlert(p) {
    const api = p.host.isSecureContext === false ? null : p.host.Notification;
    const on = p.settings.focusNotify === true;
    const toggle = p.input('checkbox', on); toggle.checked = on; toggle.dataset.keep = 'sync-alert';
    const hint = !on ? '关闭中'
        : !api ? '到点弹出页面横幅'
        : api.permission === 'granted' ? '已开启系统通知'
        : '未授权限，改为页面横幅';
    toggle.onchange = async () => {
        toggle.disabled = true;
        const next = toggle.checked;
        // The prompt must come straight from the tap, before anything else is awaited.
        if (next && api?.permission === 'default') { try { await api.requestPermission(); } catch { /* Treated as not granted. */ } }
        if (await p.action('settings', { focusNotify: next })) p.notice(next ? '到点会提醒你。' : '已关闭到点提醒。');
        else { toggle.checked = !next; toggle.disabled = false; }
    };
    return p.el('div', 'sync-alert', p.el('label', 'field switch', '到点提醒我', toggle), p.small(hint));
}

function focusSection(p, state, { items, people, partner, save, tell, repaint }) {
    const running = runningFocus(items);
    if (running) {
        const left = remaining(running), done = left <= 0;
        const time = p.el('strong', 'sync-timer', done ? '时间到' : clockText(left));
        time.setAttribute('role', 'timer');
        const company = running.withName ? `${running.withName}陪着你` : '一个人';
        const finish = (minutes = running.minutes) => save(items.map(item => item.id === running.id ? { ...item, minutes, endedAt: Date.now() } : item));
        if (!done) {
            // Elapsed time comes from the clock, so this only repaints and stops once its node is gone.
            const tick = p.host.setInterval(() => {
                if (!time.isConnected || !p.visible) { p.host.clearInterval(tick); return; }
                const now = remaining(running);
                if (now > 0) { time.textContent = clockText(now); return; }
                p.host.clearInterval(tick);
                // Repainting would drop an open sheet, so only the clock changes until it is closed.
                if (p.pop) time.textContent = '时间到'; else repaint();
            }, 1000);
        }
        const spent = () => Math.floor((Date.now() - running.startedAt) / 60000);
        return p.el('section', `sync-focus is-running${done ? ' is-done' : ''}`, p.el('h2', '', running.title || '专注中'), time, p.el('p', '', `${running.minutes} 分钟 · ${company}`),
            p.el('div', 'sync-actions', ...(done ? [
                p.button('收好', () => finish(), 'primary'),
                p.button('告诉对方', async () => { if (await finish() !== false) tell(`我刚刚专注了 ${running.minutes} 分钟${running.title ? `，在忙「${running.title}」` : ''}。`); }, 'outline'),
            ] : [p.button('提前结束', () => { const minutes = spent(); return minutes >= 1 ? finish(Math.min(minutes, running.minutes)) : save(items.filter(item => item.id !== running.id)); }, 'outline')])), done ? null : focusAlert(p));
    }
    const draft = p.realDraft ||= { title: '', minutes: 25, withId: null };
    const title = p.input('text', draft.title, '要做什么（选填）'); title.maxLength = 40; title.dataset.keep = 'sync-focus'; title.setAttribute('aria-label', '要做什么');
    title.oninput = () => { draft.title = title.value; };
    const lengths = p.el('div', 'sync-lengths', ...DURATIONS.map(minutes => {
        const option = p.button(String(minutes), () => { draft.minutes = minutes; for (const node of lengths.children) node.setAttribute('aria-pressed', String(node === option)); }, '', `${minutes} 分钟`);
        option.setAttribute('aria-pressed', String(draft.minutes === minutes)); return option;
    }), p.el('span', '', '分钟'));
    const chosen = draft.withId === '' || people.some(person => person.id === draft.withId) ? draft.withId : partner?.id || '';
    const company = p.select([...people.map(person => [person.id, `${person.name}陪着`]), ['', '一个人']], chosen); company.setAttribute('aria-label', '谁陪着');
    company.onchange = () => { draft.withId = company.value; };
    return p.el('section', 'sync-focus', p.el('h2', '', '一起专注'), title, p.el('div', 'sync-focus-row', lengths, company),
        p.button('开始', () => {
            const person = people.find(row => row.id === company.value);
            save([{ id: p.host.crypto.randomUUID(), type: 'focus', title: draft.title.trim(), withId: person?.id || '', withName: person?.name || '', minutes: draft.minutes, startedAt: Date.now(), endedAt: 0 }, ...items]);
            draft.title = '';
        }, 'primary'), focusAlert(p));
}

function calendarSection(p, state, { sheet, field }) {
    const open = item => {
        const title = p.input('text', item?.title || ''), date = p.input('date', item?.targetDate || ''), time = p.input('time', '');
        title.maxLength = 120;
        const remind = p.select([['0', '准时'], ['15', '提前 15 分钟'], ['60', '提前 1 小时'], ['1440', '提前 1 天']], '60');
        sheet('放进系统日历', p.el('div', 'form', field('标题', title), field('现实日期', date), field('时间（不填就是全天）', time), field('提醒（全天事项固定在当天 9:00）', remind),
            p.small('会生成一个日历文件，由你的手机或电脑打开后确认添加。故事里的年份不一定是今年，记得核对日期。'),
            p.button('生成日历文件', async () => {
                try {
                    const text = calendarFile({ id: `${item?.id || p.host.crypto.randomUUID()}-${date.value}`, title: title.value, note: item?.note || '', date: date.value, time: time.value, remind: remind.value });
                    const result = await deliverFile(p.host, new p.host.Blob([text], { type: 'text/calendar;charset=utf-8' }), '约定.ics');
                    if (result === 'cancelled') return;
                    p.closeDialog(); p.notice(result === 'shared' ? '已交给系统。' : '日历文件已下载，打开它就能添加。');
                } catch (error) { p.notice(error.message, true); }
            }, 'primary')));
    };
    const wishes = lifeItems(state.life, 'wishlist', state.trail).filter(item => !item.done).slice(0, 5);
    return p.el('section', 'sync-calendar', p.el('h2', '', '把约定放进系统日历'),
        ...wishes.map(item => { const row = p.button('', () => open(item), 'sync-row', `把「${item.title}」放进系统日历`); row.append(p.el('span', '', item.title), p.el('small', '', item.targetDate || '还没定日期')); return row; }),
        p.button(wishes.length ? '写一个别的' : '写一个约定', () => open(null), 'link'));
}

function logSection(p, state, { items, save }) {
    const rows = items.filter(item => item.type === 'weather' || item.endedAt);
    if (!rows.length) return null;
    return p.el('section', 'sync-log', p.el('div', 'sync-log-head', p.el('h2', '', '记下的'), queueEntry(p, state)), ...rows.map(item => {
        const when = new Date(item.stamp).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });
        const text = item.type === 'weather' ? item.note : `专注 ${item.minutes} 分钟${item.title ? ` · ${item.title}` : ''}${item.withName ? ` · ${item.withName}陪着` : ''}`;
        return p.el('div', 'sync-log-row', p.el('small', '', when), p.el('span', '', text), stageButton(p, state, 'real', item.id), p.button('删', () => save(items.filter(row => row.id !== item.id)), 'link danger', `删除：${text}`));
    }));
}

module.exports = { realView, armFocus, clearFocus };
