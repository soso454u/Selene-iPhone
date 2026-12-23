const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { mediaData, callPresentation } = require('../src/media.cjs');
const { phoneSettings } = require('../src/context.cjs');

const bundle = readFileSync(require('node:path').join(__dirname, '../dist/index.js'), 'utf8');
const context = { URL, structuredClone, crypto: require('node:crypto').webcrypto };
runInNewContext(bundle.replace("load('./main.cjs').start(window);", "globalThis.Phone = load('./ui.cjs').Phone;"), context);

class Node {
    constructor(tag, classes = '', ...children) {
        this.tag = tag; this.className = classes; this.children = []; this.dataset = {}; this.hidden = false;
        this.classList = { contains: value => this.className.split(' ').includes(value), add: value => { if (!this.classList.contains(value)) this.className += ' ' + value; } };
        this.append(...children);
    }
    append(...children) { for (const child of children) { if (child == null) continue; if (child instanceof Node) { child.remove(); child.parent = this; } this.children.push(child); } }
    remove() { if (this.parent) this.parent.children = this.parent.children.filter(child => child !== this); this.parent = null; }
    replaceChildren(...children) { for (const child of [...this.children]) if (child instanceof Node) child.remove(); this.children = []; this.append(...children); }
    after(node) { const parent = this.parent; if (parent) { node.remove(); node.parent = parent; parent.children.splice(parent.children.indexOf(this)+1,0,node); } }
    setAttribute() {}
    removeAttribute() {}
    addEventListener() {}
    focus() {}
    get firstElementChild() { return this.children.find(child => child instanceof Node); }
    get lastElementChild() { return [...this.children].reverse().find(child => child instanceof Node); }
    get textContent() { return this.children.map(child => child instanceof Node ? child.textContent : String(child)).join(''); }
    set textContent(value) { this.replaceChildren(value); }
    contains(node) { return this === node || this.children.some(child => child instanceof Node && child.contains(node)); }
    querySelectorAll(selector) {
        const [head, ...tail] = selector.split(' ');
        const matched = [];
        for (const child of this.children) if (child instanceof Node) {
            if (head.startsWith('.') ? child.classList.contains(head.slice(1)) : child.tag === head) matched.push(...(tail.length ? child.querySelectorAll(tail.join(' ')) : [child]));
            matched.push(...child.querySelectorAll(selector));
        }
        return matched;
    }
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
}
const node = (tag, classes, ...children) => new Node(tag, classes, ...children);
function ui() {
    const phone = Object.create(context.Phone.prototype);
    Object.assign(phone, {
        el: node, icon: name => node('svg', name), avatar: () => node('span','avatar'),
        button: (text, run, classes = '') => Object.assign(node('button',classes,text), { run }),
        input: (type, value) => Object.assign(node('input'), { type, value, checked: Boolean(value) }),
        select: (choices, value) => Object.assign(node('select','',...choices.map(([key,label])=>node('option','',label))), { value }),
        backgroundPages: () => node('div','','页面背景'),
        wallpaperLibraryView: () => node('div','','壁纸库'),
        settings: phoneSettings({}), settingsSection:'', settingsSearch:'', view:'settings', content: node('main'),
        autoSettings: (root, entries, action) => { phone.entries = entries; return { status:node('small','','更改自动保存') }; },
        flushAutosaves: async () => [],
        render: state => { phone.content.replaceChildren(phone.settingsView(state)); }
    });
    return phone;
}

test('legacy call XML is displayed as a dedicated voice card without exposing protocol fields', () => {
    const raw = '<call type="语音" state="已结束">语音通话</call>';
    const part = mediaData(raw, text => Object.fromEntries([...text.matchAll(/(\w+)="([^"]*)"/g)].map(m=>[m[1],m[2]])), x=>x).components[0];
    const snapshot = structuredClone(part);
    assert.deepEqual(callPresentation(part), {title:'语音通话',icon:'phoneCalls',state:'已结束',duration:'',note:'',attention:false});
    const card = ui().messageComponent(part);
    assert.ok(card.classList.contains('call-message-card'));
    assert.equal(card.textContent,'语音通话已结束');
    assert.deepEqual(part,snapshot);
});

test('call presentation respects explicit video and simulated duration, and does not invent one', () => {
    const video = callPresentation({type:'call',fields:{type:'视频',state:'未接通'},text:'视频通话'});
    assert.equal(video.icon,'video'); assert.equal(video.title,'视频通话'); assert.equal(video.duration,''); assert.equal(video.attention,true);
    const incoming = callPresentation({type:'call',fields:{type:'incoming',state:'已结束',sec:'65'},text:'约好明天见'});
    assert.equal(incoming.title,'剧情来电'); assert.equal(incoming.duration,'01:05'); assert.equal(incoming.note,'约好明天见');
    assert.equal(callPresentation({type:'call',fields:{type:'语音'},text:'时长：02:15'}).duration,'02:15');
    assert.equal(callPresentation({type:'call',fields:{type:'语音',sec:'invalid'},text:'语音通话'}).duration,'');
});

test('settings directory searches advanced fields, opens only one detail, and returns to the retained search', async () => {
    const phone=ui();
    phone.render();
    const form=phone.content.firstElementChild;
    const groups=form.querySelectorAll('.settings-group');
    assert.equal(groups.length,14);
    assert.ok(groups.some(group=>group.dataset.title==='扩展应用'));
    assert.ok(groups.some(group=>group.dataset.title==='现实联动'));
    assert.ok(groups.every(group=>group.lastElementChild.hidden));
    const search=form.querySelectorAll('.search').find(n=>n.dataset.keep==='settings-search');
    search.value='温度'; search.oninput();
    const api=groups.find(group=>group.dataset.title==='连接与模型');
    assert.equal(api.hidden,false);
    assert.ok(groups.filter(group=>group!==api).every(group=>group.hidden));
    phone.content.scrollTop=45;
    api.firstElementChild.run();
    const detail=phone.content.firstElementChild;
    assert.ok(detail.classList.contains('settings-detail'));
    assert.equal(detail.querySelectorAll('.settings-group').length,1);
    assert.equal(detail.querySelector('.settings-group').lastElementChild.hidden,false);
    assert.ok(detail.textContent.includes('高级模型参数'));
    assert.ok(phone.entries.some(([field])=>field.type==='number'));
    assert.ok(phone.entries.every(([field])=>detail.contains(field)));
    await phone.backSettings();
    assert.equal(phone.content.firstElementChild.querySelectorAll('.search').find(n=>n.dataset.keep==='settings-search').value,'温度');
    assert.equal(phone.content.scrollTop,45);
    assert.ok(phone.content.firstElementChild.classList.contains('settings-directory'));
});

test('naturalChat and classicTopBar defaults keep backward compatibility and portable prefs sanitize reactions', () => {
    const defaults = phoneSettings({});
    assert.equal(defaults.naturalChat, true);
    assert.equal(defaults.classicTopBar, false);
    assert.equal(phoneSettings({ naturalChat: false, classicTopBar: true }).naturalChat, false);
    assert.equal(phoneSettings({ naturalChat: false, classicTopBar: true }).classicTopBar, true);
    const { portablePrefs } = require('../src/portable.cjs');
    const cleaned = portablePrefs({ reactions: { m1: '❤️', m2: 'invalid', m3: '😂' } });
    assert.deepEqual(cleaned.reactions, { m1: '❤️', m3: '😂' });
});

test('staged incoming bubbles reveal sequentially and clear cleanly on cancel', () => {
    const jobs = new Map(); let next = 0; let renders = 0;
    const phone = Object.create(context.Phone.prototype);
    Object.assign(phone, {
        visible: true, view: 'chat', thread: 't1', state: { scope: 's1', thread: { id: 't1' } },
        host: {
            setTimeout(fn, ms) { const id = ++next; jobs.set(id, { fn, ms }); return id; },
            clearTimeout(id) { jobs.delete(id); },
        },
        render() { renders++; },
    });
    phone.stageIncomingBubbles('s1', 't1', { id: 'a1', name: '夏禾' }, [
        { id: 'r1', kind: 'message', stamp: 1, text: '第一句' },
        { id: 'r2', kind: 'message', stamp: 2, text: '第二句稍长一点' },
        { id: 'r3', kind: 'message', stamp: 3, text: '第三句' },
    ]);
    assert.ok(phone.stagedReveal);
    assert.equal(phone.stagedReveal.hiddenIds.size, 2);
    assert.equal(phone.activeChatTypingActor(phone.state).name, '夏禾');
    const firstJob = [...jobs.values()][0];
    assert.ok(firstJob.ms >= 420 && firstJob.ms <= 1150);
    jobs.clear();
    firstJob.fn();
    assert.equal(phone.stagedReveal.hiddenIds.size, 1);
    assert.equal(renders, 1);
    phone.clearStagedBubbles();
    assert.equal(phone.stagedReveal, null);
    assert.equal(phone.activeChatTypingActor(phone.state), null);
    assert.equal(jobs.size, 0);
});

test('patSuffixes defaults to empty (no suffix), mergedApps hides only desktop sub-icons, and liveIsland defaults on', () => {
    const base = phoneSettings({});
    assert.deepEqual(base.patSuffixes, {});
    assert.equal(base.mergedApps, false);
    assert.equal(base.liveIsland, true);
    const cleaned = phoneSettings({ patSuffixes: { $player: '的肩膀', bad: 'x\ny', empty: '   ', 'card:gu.png': '的脑袋' }, mergedApps: true });
    assert.deepEqual(cleaned.patSuffixes, { $player: '的肩膀', 'card:gu.png': '的脑袋' });
    const { homeBoard } = require('../src/home-board.cjs');
    const flatBoard = homeBoard(base);
    const mergedBoard = homeBoard(cleaned);
    assert.ok(flatBoard.dock.includes('contacts'));
    assert.ok(flatBoard.dock.includes('moments'));
    for (const sub of ['contacts', 'moments', 'wallet', 'hotsearch', 'debug']) {
        assert.ok(!mergedBoard.pages.flat().includes(sub) && !mergedBoard.dock.includes(sub), `should hide ${sub}`);
    }
    const restoredBoard = homeBoard(phoneSettings({ ...cleaned, mergedApps: false }));
    assert.deepEqual(restoredBoard.dock, flatBoard.dock);
    assert.ok(restoredBoard.pages.flat().includes('debug'));
    const mainSource = readFileSync(require('node:path').join(__dirname, '../src/main.cjs'), 'utf8');
    assert.match(mainSource, /import|require\('\.\/domain\.cjs'\)/);
    assert.match(mainSource, /socialNickname,\s*contactName,\s*screenPeople/);
});

test('homeSettings layout prevents clipped controls and unified tonal CSS removes jarring white blocks', () => {
    const css = readFileSync(require('node:path').join(__dirname, '../src/phone.css'), 'utf8');
    assert.match(css, /\.wechat-page-body\.form\s*\{[^}]*display:\s*flex/);
    assert.match(css, /\.wechat-page-body\.form\s*>\s*\*\s*\{[^}]*flex-shrink:\s*0/);
    assert.match(css, /select:where\(:not\(\.model-dropdown\)\)\s*\{[^}]*appearance:\s*none/);
    assert.match(css, /min-height:\s*38px/);
    assert.match(css, /\.settings-detail\s*>\s*\.settings-group\s*\{[^}]*background:\s*transparent/);
    assert.ok(!css.includes('--app-chrome:var(--card)'));
    assert.match(css, /\.phone\.custom-surface\s+\.wechat-tabbar/);

    const phone = ui();
    let pageBody = null;
    phone.homeAppIcon = name => node('svg', name);
    phone.fullPage = (title, body) => { pageBody = body; };
    phone.homeSettings('messages');
    assert.ok(pageBody.classList.contains('home-settings-editor'));
    assert.equal(pageBody.querySelectorAll('.home-icon-picker-row').length, 1);
    assert.equal(pageBody.querySelectorAll('.home-icon-preview').length, 1);
    assert.equal(pageBody.querySelectorAll('.widget-option-row').length, 4);
});

test('Control Center mergedApps toggle enters and exits immediately with synchronous saveSettings, boardPatch preserves Dock sub-apps, and homeSettings guards hidden apps', async () => {
    const { homeBoard, boardPatch } = require('../src/home-board.cjs');
    const phone = ui();
    const notices = [];
    let renderCount = 0;
    const savedPatches = [];
    Object.assign(phone, {
        view: 'home',
        state: null,
        panel: node('section', 'phone'),
        ccButton: node('button', 'cc-trigger'),
        controlCenterOpen: true,
        homeAppIcon: name => node('svg', name),
        iconButton: (icon, title, run, classes = '') => Object.assign(node('button', classes, title), { run }),
        notice: text => notices.push(text),
        closeFolder() {},
        closeDialog() { phone.pop = null; },
        action(name, patch) {
            if (name === 'settingsAuto') {
                savedPatches.push(patch);
                // Simulate main.cjs saveSettings() calling phone.appearance(next) synchronously.
                phone.settings = phoneSettings({ ...phone.settings, ...patch });
            }
            return Promise.resolve(true);
        },
        render() { renderCount++; },
    });

    // Entering simplified desktop from false -> true
    const ccEnter = phone.renderControlCenter();
    const enterBtn = ccEnter.querySelectorAll('button').find(btn => btn.textContent.includes('精简桌面'));
    assert.ok(enterBtn);
    assert.equal(enterBtn.classList.contains('is-accent'), false);
    enterBtn.run();
    await Promise.resolve();
    assert.equal(phone.settings.mergedApps, true);
    assert.equal(phone.controlCenterOpen, false);
    assert.equal(renderCount, 1);
    assert.equal(savedPatches.at(-1).mergedApps, true);
    assert.equal(notices.at(-1), '已进入精简桌面');

    // Exiting simplified desktop from true -> false (previously trapped in infinite loop)
    phone.controlCenterOpen = true;
    const ccExit = phone.renderControlCenter();
    const exitBtn = ccExit.querySelectorAll('button').find(btn => btn.textContent.includes('精简桌面 ✓'));
    assert.ok(exitBtn);
    assert.equal(exitBtn.classList.contains('is-accent'), true);
    exitBtn.run();
    await Promise.resolve();
    assert.equal(phone.settings.mergedApps, false);
    assert.equal(phone.controlCenterOpen, false);
    assert.equal(renderCount, 2);
    assert.equal(savedPatches.at(-1).mergedApps, false);
    assert.equal(notices.at(-1), '已退出精简桌面');

    // Rearranging icons while mergedApps is true must preserve contacts/moments in Dock & other sub-apps on pages
    const initial = phoneSettings({ extraApps: true });
    const merged = phoneSettings({ ...initial, mergedApps: true });
    const mergedBoard = homeBoard(merged);
    assert.ok(!mergedBoard.dock.includes('contacts'));
    assert.ok(!mergedBoard.dock.includes('moments'));
    const patch = boardPatch(mergedBoard, merged.homeWidgets, merged);
    const restored = phoneSettings({ ...merged, ...patch, mergedApps: false });
    const restoredBoard = homeBoard(restored);
    assert.deepEqual(restoredBoard.dock, homeBoard(initial).dock);
    for (const sub of ['wallet', 'hotsearch', 'debug']) {
        assert.ok(restoredBoard.pages.flat().includes(sub), `should restore ${sub}`);
    }

    // homeSettings must not throw when selected app is hidden by mergedApps or placed inside a folder
    let body = null;
    phone.fullPage = (title, content) => { body = content; };
    phone.settings = phoneSettings({ mergedApps: true });
    assert.doesNotThrow(() => phone.homeSettings('contacts'));
    assert.ok(body.classList.contains('home-settings-editor'));
    phone.settings = phoneSettings({ mergedApps: false, homeFolders: [{ id: 'f1', name: '社交', apps: ['weibo'], page: 0 }] });
    assert.doesNotThrow(() => phone.homeSettings('weibo'));
    assert.ok(body.classList.contains('home-settings-editor'));
});
