const { GAME_APPS } = require('../mini-games-pack/apps.cjs');
const isGame = key => Object.hasOwn(GAME_APPS, key);
const BUDDY = 'selene_phone_floating_buddy_v1';

// One lifetime per visible page. Never patch the host window, its timers or storage.
function environment(phone, shadow, node) {
    const { host, doc } = phone;
    const events = new host.EventTarget();
    const controller = new host.AbortController();
    const jobs = new Map();
    let sequence = 0, paused = false, covered = false, disposed = false;
    function arm(job) {
        if (job.type === 'frame') job.handle = host.requestAnimationFrame(job.run);
        else if (job.type === 'interval') job.handle = host.setInterval(job.run, job.ms);
        else {
            job.until = Date.now() + job.ms;
            job.handle = host.setTimeout(job.run, job.ms);
        }
    }
    function stop(job) {
        if (job.type === 'frame') host.cancelAnimationFrame(job.handle);
        else host.clearTimeout(job.handle); // Timeout and interval IDs share the same pool.
    }
    function schedule(type, fn, ms = 0) {
        if (disposed) return 0;
        const id = ++sequence;
        const job = { type, ms, run(time) {
            if (paused || disposed) return;
            if (type !== 'interval') jobs.delete(id);
            fn(time);
        } };
        jobs.set(id, job);
        if (!paused) arm(job);
        return id;
    }
    function cancel(id) {
        const job = jobs.get(id);
        if (job && !paused) stop(job);
        jobs.delete(id);
    }
    // Keep game keys inside the phone, with the cabinet in control while open.
    node.addEventListener('keydown', event => {
        if (paused) event.stopImmediatePropagation();
    }, {capture:true, signal:controller.signal});
    const target = type => type === 'resize' || type === 'blur' ? host : type.startsWith('key') ? node : events;
    const listeners = {
        addEventListener: (type, fn) => target(type).addEventListener(type, fn, { signal: controller.signal }),
        removeEventListener: (type, fn) => target(type).removeEventListener(type, fn),
        dispatchEvent: event => events.dispatchEvent(event),
    };
    const timers = {
        requestAnimationFrame: fn => schedule('frame', fn), cancelAnimationFrame: cancel,
        setTimeout: (fn, ms) => schedule('timeout', fn, ms), clearTimeout: cancel,
        setInterval: (fn, ms) => schedule('interval', fn, ms), clearInterval: cancel,
    };
    const window = { ...listeners, ...timers, MG_GAMES: {}, devicePixelRatio: host.devicePixelRatio,
        matchMedia: host.matchMedia.bind(host), AudioContext: host.AudioContext || host.webkitAudioContext,
        fetch: host.fetch.bind(host), WebSocket: host.WebSocket, localStorage: host.localStorage, navigator: host.navigator };
    const document = { ...listeners, head: shadow, get hidden() { return paused; },
        createElement: doc.createElement.bind(doc), getElementById: id => shadow.getElementById(id) };
    const overrides = shadow.firstChild;
    const addStyle = css => shadow.insertBefore(phone.el('style', '', css), overrides);
    const env = { ...timers, window, document, addStyle, performance: host.performance, localStorage: host.localStorage, Image: host.Image,
        CustomEvent: host.CustomEvent, ResizeObserver: host.ResizeObserver, FileReader: host.FileReader };
    function visibility() {
        const background = doc.hidden || !phone.visible;
        node.toggleAttribute('data-background', background);
        const hidden = background || covered;
        if (disposed || paused === hidden) return;
        paused = hidden;
        node.toggleAttribute('data-paused', hidden);
        if (!hidden && node.tabIndex === -1 && node.classList.contains('selene-games')) node.focus({preventScroll:true});
        for (const job of jobs.values()) {
            if (hidden) {
                stop(job);
                if (job.type === 'timeout') job.ms = Math.max(0, job.until - Date.now());
            } else arm(job);
        }
        events.dispatchEvent(new host.Event('visibilitychange'));
    }
    doc.addEventListener('visibilitychange', visibility, { signal: controller.signal });
    visibility();
    return { env, visibility, cover(value) { covered = value; visibility(); }, dispose() {
        disposed = true;
        controller.abort();
        if (!paused) for (const job of jobs.values()) stop(job);
        jobs.clear();
    } };
}

function packages(view, game) {
    if (view === 'home') return ['pets'];
    const names = ['pets', 'base'];
    if (['atelier','farm'].includes(view) || ['subway-runner','sokoban','dungeon-tactics','bullet-survivor','rhythm-dungeon','trap-tower','dorm-defense'].includes(game)) names.push('doll');
    if (view === 'arcade' || view === 'nameplates') names.push('arcade');
    if (game) names.push('controls', game);
    if (view === 'kitchen') names.push('farm');
    if (['farm','kitchen','atelier','blindbox'].includes(view)) names.push(view);
    return names;
}

// The preview treats unreadable saves as fresh games. Never let the first
// automatic farm save, record update or reward replace an unrecognized save.
function unreadableSave(storage, view) {
    const checks = [];
    const record = value => value && typeof value === 'object' && !Array.isArray(value);
    if (view === 'farm' || view === 'kitchen') {
        checks.push(['homestead_v2', '农场', value => Array.isArray(value?.plots) && value.plots.length >= 9 && value.plots.length <= 24]);
    }
    if (['arcade','farm','atelier','nameplates'].includes(view)) checks.push(['minigames_records_v1', '游戏', record]);
    if (view === 'atelier') checks.push(['saved_avatars_v1', '衣橱', Array.isArray]);
    if (view === 'blindbox' || view === 'arcade') checks.push(['drops_state_v1', '盲盒', record]);
    for (const [key, name, valid] of checks) {
        const raw = storage.getItem('selene_phone_' + key);
        if (raw === null) continue;
        try { if (valid(JSON.parse(raw))) continue; } catch {}
        return name;
    }
}

function mount(phone, view, detail) {
    const desktop = view === 'home';
    const game = view === 'arcade' ? detail : null;
    const node = phone.el('div', desktop ? 'selene-buddy' : 'selene-games');
    if (game === 'demon-roulette') node.classList.add('selene-roulette');
    node.style.cssText = desktop ? 'position:absolute;inset:0 0 80px;pointer-events:none;z-index:8' : 'height:100%;overflow:hidden;outline:none';
    // Keep a stable page in the phone during tavern renders. Only Moon Keys
    // can lift its existing shadow host out of the scaled phone panel.
    const page = game === 'moon-keys' ? phone.el('div','moon-page',node) : node;
    if (page !== node) page.style.height = '100%';
    function expandMoon(expand) {
        const parent = expand ? phone.shadow : page;
        if (node.parentNode === parent) return;
        node.toggleAttribute('data-moon-stage',expand);
        parent.appendChild(node);
    }
    const shadow = node.attachShadow({ mode: 'closed' });
    const container = phone.el('div', 'mount', desktop ? '' : '正在加载…');
    shadow.append(phone.el('style', '', `:host{color-scheme:light;font:14px/normal -apple-system,BlinkMacSystemFont,system-ui,sans-serif}
        .mount{height:100%;position:relative;overflow:hidden}.fb-root{pointer-events:auto}
        .mount .mg-topbar,.mount .ki>header{display:none!important}
        :host([data-background]) *,:host([data-background]) *::before,:host([data-background]) *::after,
        :host([data-paused]) #mgBody *,:host([data-paused]) #mgBody *::before,:host([data-paused]) #mgBody *::after{animation-play-state:paused!important}
        .plates .mg-overlay{padding:0;background:none;backdrop-filter:none}.plates .mg-badge-modal{max-width:none;border-radius:0;height:100%;display:flex;flex-direction:column}
        .plates .mg-badge-grid{min-height:0;max-height:none}.plates #mgCloseBadges{display:none}
        .buddy-settings{padding:24px 16px;background:linear-gradient(#eee9ff,#fff8ef);text-align:center;gap:16px;overflow:auto}
        .buddy-settings .mg-buddy-bar{flex-wrap:wrap;justify-content:center}.buddy-settings p{margin:0;color:#625976;line-height:1.7}
        .buddy-settings .scene{position:relative;min-height:180px;flex:1;border-radius:20px;background:linear-gradient(#dcecff,#fff5dc 69%,#d2edcb 70%)}
    `), container);
    let instance, runtime, music, dead = false, title = GAME_APPS[view]?.[0];
    const go = (key, next = null) => { if (!dead) phone.navigate(key, next); };
    function back() {
        const close = shadow.querySelector('#mgCloseDrops, #faCloseDrops, .mg-lobby2 ~ #mgBadgeOverlay #mgCloseBadges');
        if (close) close.click();
        else go(game ? 'arcade' : 'home');
    }
    let currentBack;
    function nav() {
        if (phone.nav.firstChild === currentBack && currentBack) return;
        const links = { arcade: [game ? 'blindbox' : 'nameplates'], farm: ['arcade','blindbox'], kitchen: ['farm'],
            atelier: ['farm','arcade'], blindbox: ['farm','atelier','arcade'], nameplates: ['arcade'], buddy: ['atelier','blindbox'] };
        const actions = links[view].map(key => phone.iconButton(key, GAME_APPS[key][0], () => {
            if (game && key === 'blindbox' && instance) instance.openDropCabinet('box');
            else go(key);
        }));
        const right = phone.el('div','nav-actions', actions.pop(), phone.iconButton('close','最小化手机',()=>phone.minimize()));
        const left = phone.el('div','nav-actions', phone.iconButton('back', game ? '返回大厅' : '返回', back));
        left.style.justifyContent = 'start';
        left.append(...actions);
        currentBack = left;
        phone.nav.replaceChildren(left, phone.el('span','nav-title', title), right);
    }
    let deferred = false;
    async function start() {
        const load = require('./game-loader.cjs');
        const chunks = await Promise.all(packages(view, game).map(load));
        if (dead) return;
        if (!phone.visible) { deferred = true; return; }
        const invalid = unreadableSave(phone.host.localStorage, view);
        if (invalid) {
            container.replaceChildren(phone.el('p', '', `${invalid}存档格式无法识别，已保留原数据。请先备份并检查存档。`));
            return;
        }
        runtime = environment(phone, shadow, node);
        const root = runtime.env.window;
        if (view === 'farm' || game === 'demon-roulette') root.loadVisual = load.visual;
        for (const install of chunks) install(runtime.env);
        container.replaceChildren();
        if (game === 'demon-roulette') root.rouletteChar = phone.rouletteChar;
        if (game === 'moon-keys') {
            music = phone.musicIsland.gamePlayer();
            root.moonStage = {expand:expandMoon, viewport:()=>phone.viewport()};
        }
        const options = { music, initialGame: game, initialTab: detail, badgesOnly: view === 'nameplates',
            onExit: () => go('home'), onFarm: () => go('farm'), onOpenFarm: () => go('farm'),
            onOpenAvatarApp: () => go('atelier'), onOpenKitchen: () => go('kitchen'),
            onOpenBlindBoxApp: tab => go('blindbox', tab), onOpenGameCenter: id => go('arcade', id),
            onCover: runtime.cover, onLaunchGame: id => go('arcade', id) };
        if (desktop || view === 'buddy') {
            const buddy = root.SeleneFloatingBuddy;
            let scene = container;
            if (!desktop) {
                const controls = phone.el('div','mg-buddy-bar');
                scene = phone.el('div','scene');
                container.append(phone.el('section','mg-root buddy-settings', phone.el('strong','','我的桌宠'), controls,
                    phone.el('p','','开启后，桌宠会出现在手机桌面。拖动调整位置，轻点和它互动。'), scene));
                buddy.renderToggleBar(controls);
                root.addEventListener('selene:floating-buddy-changed', () => buddy.renderToggleBar(controls));
            }
            buddy.mount(scene);
            instance = buddy;
            return;
        }
        const app = { arcade: root.SeleneGameCenter, nameplates: root.SeleneGameCenter, atelier: root.SeleneAvatarApp,
            blindbox: root.SeleneBlindBoxApp, farm: root.SeleneFarmApp, kitchen: root.SeleneKitchenApp }[view];
        if (game) { title = root.MG_GAMES[game].name; phone.nav.querySelector('.nav-title').textContent = title; }
        if (options.badgesOnly) container.classList.add('plates');
        instance = app.mount(container, options);
        node.tabIndex = -1;
        if (phone.visible) node.focus({ preventScroll: true });
    }
    function failed(error) {
        if (dead) return;
        music?.release(); music = null;
        runtime?.dispose();
        phone.host.console.error('Selene 游戏加载失败', error);
        if (!desktop) container.replaceChildren(phone.button('加载失败，点此重试', () => go(view, detail)));
    }
    start().catch(failed);
    return { node:page, nav, visibility() {
        if (deferred && phone.visible) { deferred = false; start().catch(failed); }
        runtime?.visibility();
    }, destroy() {
        dead = true;
        try { instance?.destroy?.(); } finally { music?.release(); runtime?.dispose(); node.remove(); if (page !== node) page.remove(); }
    } };
}

function syncDesktop(phone) {
    if (phone.view !== 'home' || phone.homeEditing) {
        phone.desktopBuddy?.destroy(); phone.desktopBuddy = null;
    } else if (!phone.desktopBuddy) {
        try { if (!JSON.parse(phone.host.localStorage.getItem(BUDDY))?.enabled) return; } catch { return; }
        phone.desktopBuddy = mount(phone, 'home');
        phone.panel.append(phone.desktopBuddy.node);
    }
}
module.exports = { isGame, mount, syncDesktop };
