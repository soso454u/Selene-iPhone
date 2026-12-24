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
    insertBefore(node, ref) { if (node instanceof Node) { node.remove(); node.parent = this; } const idx = ref ? this.children.indexOf(ref) : -1; if (idx >= 0) this.children.splice(idx, 0, node); else this.children.push(node); return node; }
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

test('Direction E & F data sanitization, muted/manual unread threads, live wallet states, and chat recall/read status rendering', () => {
    const { portablePrefs } = require('../src/portable.cjs');
    const { conversationThreads, indexedConversationThreads } = require('../src/conversations.cjs');
    const { walletSummary, walletParts } = require('../src/wallet.cjs');
    const { PLAYER, threadKey } = require('../src/domain.cjs');

    // portablePrefs sanitizes unreadMarks and walletStates
    const cleaned = portablePrefs({
        unreadMarks: { t1: true, t2: false, t3: 'yes' },
        walletStates: { 'm1:0': '已领取', 'm2:0': '已退还', 'm3:0': 'invalid' },
    });
    assert.deepEqual(cleaned.unreadMarks, { t1: true });
    assert.deepEqual(cleaned.walletStates, { 'm1:0': '已领取', 'm2:0': '已退还' });

    // phoneSettings sanitizes momentsCover, wechatBio, momentsRange
    const s = phoneSettings({ momentsCover: 'preset:sakura', wechatBio: '今夜月色不错\n晚安', momentsRange: '3d' });
    assert.equal(s.momentsCover, 'preset:sakura');
    assert.equal(s.wechatBio, '今夜月色不错 晚安');
    assert.equal(s.momentsRange, '3d');
    const fallback = phoneSettings({ momentsCover: 'javascript:alert(1)', momentsRange: 'bad' });
    assert.equal(fallback.momentsCover, '');
    assert.equal(fallback.momentsRange, 'all');

    // conversationThreads & indexedConversationThreads handle pinned, manual unread, and mutedUnread
    const peer = { id: 'card:gu.png', name: '顾远' };
    const tid = threadKey([PLAYER, peer.id]);
    const msg = { id: 'r1', kind: 'message', thread: tid, speakerId: peer.id, speaker: '顾远', participants: [PLAYER, peer.id], audience: [PLAYER, peer.id], names: ['我', '顾远'], text: '晚上好', stamp: 100 };
    const session = { context: { name1: '我' }, people: [{ id: PLAYER, name: '我' }, peer], groups: [], prefs: { pins: [tid], muted: [tid], seen: { [tid]: 50 }, unreadMarks: {} } };
    const threads = conversationThreads(session, [msg], phoneSettings({}));
    assert.equal(threads[0].pinned, true);
    assert.equal(threads[0].muted, true);
    assert.equal(threads[0].unread, 0);
    assert.equal(threads[0].mutedUnread, true);
    const idxThreads = indexedConversationThreads(
        { ...session, prefs: { pins: [], muted: [], seen: { [tid]: 100 }, unreadMarks: { [tid]: true } } },
        [{ first: msg, latest: msg, incoming: [100] }],
        phoneSettings({})
    );
    assert.equal(idxThreads[0].unread, 1);
    assert.equal(idxThreads[0].mutedUnread, false);

    // walletSummary applies walletStates override without mutating original event rows
    const moneyRow = { id: 'w1', kind: 'message', speakerId: peer.id, speaker: '顾远', participants: [PLAYER, peer.id], audience: [PLAYER, peer.id], thread: tid, payload: { components: [{ type: 'red', text: '恭喜发财', fields: { amount: '52.00', state: '待领取', to: '我' } }] } };
    const projected = { ...moneyRow, wallet: walletParts(moneyRow) };
    const before = walletSummary([projected], [{ id: PLAYER, name: '我' }, peer]);
    assert.equal(before.income, 0);
    assert.equal(before.pendingCount, 1);
    const after = walletSummary([projected], [{ id: PLAYER, name: '我' }, peer], { 'w1:0': '已领取' });
    assert.equal(after.income, 5200);
    assert.equal(after.pendingCount, 0);
    assert.equal(after.entries[0].state, '已领取');

    // chatView renders recall 重新编辑 / 追问, read receipt 已送达/已读, and claimed money card
    const phone = ui();
    phone.content = node('main');
    phone.actors = new Map();
    phone.expandedVoices = new Set();
    phone.newVoices = new Set();
    phone.voiceSeenThrough = 0;
    phone.bindMessagePress = () => {};
    phone.bindVoiceTranscript = () => null;
    phone.bindAvatarPat = () => {};
    phone.splitTranslation = () => null;
    phone.chatComposer = () => {};
    const chatState = {
        scope: 's1',
        rpTime: '',
        chat: [],
        people: [{ id: PLAYER, name: '我' }, peer],
        groups: [],
        prefs: { seen: {}, reactions: {}, walletStates: { 'w1:0': '已领取' } },
        trail: { byEvent: new Map() },
        thread: { id: tid, name: '顾远', members: [PLAYER, peer.id] },
        rows: [
            { id: 'own1', kind: 'message', origin: 'phone', speakerId: PLAYER, speaker: '我', text: '在干嘛呢', stamp: 40, participants: [PLAYER, peer.id], audience: [PLAYER, peer.id] },
            { id: 'w1', kind: 'message', origin: 'phone', speakerId: peer.id, speaker: '顾远', text: '红包', stamp: 30, participants: [PLAYER, peer.id], audience: [PLAYER, peer.id], payload: moneyRow.payload },
            { id: 'rec2', kind: 'message', origin: 'phone', speakerId: peer.id, speaker: '顾远', text: '“顾远”撤回了一条消息', stamp: 20, participants: [PLAYER, peer.id], audience: [PLAYER, peer.id], payload: { components: [{ type: 'sys', text: '“顾远”撤回了一条消息', fields: { kind: 'recall', by: 'actor', original: '其实我想你了' } }] } },
            { id: 'rec1', kind: 'message', origin: 'phone', speakerId: PLAYER, speaker: '我', text: '你撤回了一条消息', stamp: 10, participants: [PLAYER, peer.id], audience: [PLAYER, peer.id], payload: { components: [{ type: 'sys', text: '你撤回了一条消息', fields: { kind: 'recall', by: 'player', original: '晚点见' } }] } },
        ],
    };
    const screen = phone.chatView(chatState);
    assert.ok(screen.textContent.includes('重新编辑'));
    assert.ok(screen.textContent.includes('偷看残影'));
    assert.ok(screen.textContent.includes('追问'));
    assert.ok(screen.textContent.includes('已送达'));
    assert.ok(screen.querySelectorAll('.wechat-money-card').some(el => el.classList.contains('is-claimed')));
});

test('compactGames hides sub-game icons losslessly, recentApps switches cyclically, and advanced settings drawer auto-expands on search', () => {
    const { homeBoard, boardPatch } = require('../src/home-board.cjs');
    const { SUB_GAME_APPS } = require('../src/extra-data.cjs');
    const base = phoneSettings({});
    assert.equal(base.compactGames, false);
    const compact = phoneSettings({ ...base, compactGames: true });
    const flatBoard = homeBoard(base);
    const compactBoard = homeBoard(compact);
    assert.ok(compactBoard.pages.flat().includes('arcade'));
    for (const sub of SUB_GAME_APPS) assert.ok(!compactBoard.pages.flat().includes(sub), `compactGames should hide ${sub}`);
    const patch = boardPatch(compactBoard, compact.homeWidgets, compact);
    const restored = homeBoard(phoneSettings({ ...compact, ...patch, compactGames: false }));
    for (const sub of SUB_GAME_APPS) assert.ok(restored.pages.flat().includes(sub), `turning off compactGames should restore ${sub}`);
    assert.equal(flatBoard.pages.flat().includes('imagegen'), true);

    const phone = ui();
    phone.render();
    const form = phone.content.firstElementChild;
    const drawer = form.querySelector('.settings-advanced-drawer');
    assert.ok(drawer);
    assert.equal(Boolean(drawer.open), false);
    const search = form.querySelectorAll('.search').find(n => n.dataset.keep === 'settings-search');
    search.value = '世界书';
    search.oninput();
    assert.equal(drawer.hidden, false);
    assert.equal(drawer.open, true);
    search.value = '';
    search.oninput();
    assert.equal(drawer.open, false);

    const visited = [];
    const navPhone = Object.create(context.Phone.prototype);
    Object.assign(navPhone, {
        settings: phoneSettings({}),
        recentApps: [],
        view: 'home',
        thread: null,
        navigate(view, thread) { this.view = view; this.thread = thread; visited.push([view, thread]); },
    });
    navPhone.recordRecentApp('messages', null);
    navPhone.recordRecentApp('album', null);
    navPhone.recordRecentApp('chat', 't1');
    navPhone.view = 'chat'; navPhone.thread = 't1';
    navPhone.switchRecentApp(1);
    assert.deepEqual(visited.at(-1), ['album', null]);
    navPhone.switchRecentApp(1);
    assert.deepEqual(visited.at(-1), ['messages', null]);
});
