const { PHONE_VIEWPORT } = require('./phone-viewport.cjs');
const { imageSize, imageSizeKey } = require('./image-adapter.cjs');
const { IMAGE_SETTINGS } = require('./image-settings.cjs');
const { ICONS } = require('./icons.cjs');
const { APPS } = require('./app-catalog.cjs');
const { HOME_VIEW } = require('./home-view.cjs');
const { HOME_EDITING } = require('./home-editing.cjs');
const { HOME_WIDGETS } = require('./home-widgets.cjs');
const games = require('../mini-games-pack/phone.cjs');
const { LAUNCHER_ART, LAUNCHER_PHONE } = require('./launcher-icons.cjs');
const { EXTRA_APPS, appEnabled, extraItems } = require('./extra-data.cjs');
const { EXTRA_VIEWS, extraAction } = require('./extra-apps.cjs');
const { realView, armFocus, clearFocus } = require('./real-app.cjs');
const { SOCIAL_VIEWS } = require('./social-views.cjs');
const { isEnglishPrompt } = require('./image-rules.cjs');
const css = require('./style.cjs');
const { uploadImage } = require('./image-upload.cjs');
const { PLAYER, label, threadKey, digest, socialNickname, contactName } = require('./domain.cjs');
const { photoSource, visualUrl, isVisual, isVideo, visualPrompt } = require('./photos.cjs');
const { PLATFORM_RULES, postCounts, SOCIAL_COMMON_PROMPT } = require('./phone-preset.cjs');
const { STICKERS, PLATFORMS, safeUrl, stickerSource, stickerUrl, uniqueStickerName, callPresentation, notificationRows } = require('./media.cjs');
const { PAGES, WALLPAPERS, BACKGROUNDS, backgroundStyle } = require('./backgrounds.cjs');
const { MusicIsland } = require('./music-island.cjs');
const { MusicApp } = require('./music-app.cjs');
const { CAMERA_VIEW } = require('./camera-app.cjs');
const { BROWSER_VIEW } = require('./browser-app.cjs');
const { CharacterPhone } = require('./character-phone.cjs');
const { wallpaperSource } = require('./wallpapers.cjs');
const { chatTimeline } = require('./chat-time.cjs');
const { patchChildren } = require('./dom-patch.cjs');
const { contactDeleted } = require('./conversations.cjs');
const { version, online } = require('./bundled.cjs');
const { SKINS, normalizeSkin, skinGeometry, moonArt, nightArt } = require('./skins.cjs');
const { loadOptionalChunk } = require('./chunk-loader.cjs');
const { CallIsland } = require('./call-island.cjs');
const { LIFE_VIEWS } = require('./life-apps.cjs');
const { wishCountdown, pendingLifeNotes, cleanLife, lifeItems, ORDER_CATEGORIES, ORDER_STATES } = require('./life-data.cjs');
const { countdownSummary } = require('./countdown.cjs');
const { walletStatus } = require('./wallet.cjs');
const MOMENTS_COVER_PRESETS = {
    '': ['跟随手机壁纸', ''],
    'preset:twilight': ['暮色星河', 'linear-gradient(135deg, #2b3358 0%, #5c4d7d 52%, #c88b7a 100%)'],
    'preset:sakura': ['绯樱薄雾', 'linear-gradient(135deg, #dca6b4 0%, #f1d4d4 55%, #c9b6e4 100%)'],
    'preset:forest': ['松烟青墨', 'linear-gradient(135deg, #243b35 0%, #44685e 55%, #9ab3a6 100%)'],
    'preset:noir': ['极夜留白', 'linear-gradient(135deg, #1c1f26 0%, #343b48 60%, #545e70 100%)'],
};
const MOMENTS_RANGE_LABELS = {
    all: '全部可见',
    '3d': '朋友仅展示最近三天的朋友圈',
    '1m': '朋友仅展示最近一个月的朋友圈',
    '6m': '朋友仅展示最近半年的朋友圈',
};
const REACTION_EMOJIS = ['❤️', '😂', '🥰', '👍', '❓', '😭'];
const { SOCIAL: BATCH_SOCIAL, LABELS: BATCH_LABELS, isLightBatchPlan, batchStorySources } = require('./batch-phone.cjs');
const { PLAYSTYLE_PRESETS, presetPatch } = require('./onboarding.cjs');
const { LIGHT_TASK_LABELS } = require('./api-profiles.cjs');
const { newId: batchId } = require('./domain.cjs');

class Phone {
    constructor(host, settings, action, status, frame = host, resolveWallpaper = null) {
        Object.assign(this, { host, doc: host.document, action, status, resolveWallpaper, visible: false, view: 'home', search: '', draft: '', quote: '', actors: new Map(), rememberScroll: false });
        this.settingsSection = ''; this.settingsSearch = ''; this.settingsDirectoryTop = 0;
        this.feedTabs = new Map();
        this.expandedVoices = new Set();
        this.newVoices = new Set();
        this.voiceSeenThrough = 0;
        this.root = this.el('div');
        this.root.id = 'tavern-pocket-host';
        Object.assign(this.root.style, { position: 'fixed', inset: '0', zIndex: '2147483000', pointerEvents: 'none' });
        this.shadow = this.root.attachShadow({ mode: 'closed' });
        this.shadow.append(this.el('style', '', css));
        this.launch = this.button('', event => { if (Date.now() < (this.launchClickAfter || 0)) { event.preventDefault(); return; } this.open(); }, 'launcher', '打开Selene手机');
        this.launch.title = 'Selene手机 · 点击打开，拖动调整位置';
        this.panel = this.el('section', 'phone');
        this.panel.setAttribute('aria-label', 'Selene手机');
        this.panel.hidden = true;
        this.statusBar = this.el('div', 'status');
        this.clock = this.button('', () => this.toggleNotificationCenter(), 'clock nc-trigger', '下拉或轻触打开通知中心');
        this.clock.setAttribute('aria-expanded', 'false');
        this.camera = this.el('div', 'camera');
        this.recentApps = [];
        this.appOrigins = new Map();
        this.zoomButton = this.iconButton('expandWindow', '放大窗口', () => this.setWindowZoom(!this.windowZoom), 'window-zoom');
        this.zoomButton.setAttribute('aria-pressed', 'false');
        this.ccButton = this.button('', () => this.toggleControlCenter(), 'cc-trigger status-cluster', '控制中心');
        this.ccButton.setAttribute('aria-expanded', 'false');
        this.ccButton.append(this.icon('cellular'), this.icon('wifi'), this.icon('battery'));
        this.signals = this.el('span', 'signals', this.zoomButton, this.ccButton);
        this.statusBar.append(this.clock, this.camera, this.signals);
        this.panel.addEventListener('keydown', event => {
            if (event.key === 'Escape' && this.appSwitcherOpen && !event.defaultPrevented) {
                event.preventDefault(); event.stopPropagation(); this.toggleAppSwitcher(false); return;
            }
            if (event.key === 'Escape' && this.notificationCenterOpen && !event.defaultPrevented) {
                event.preventDefault(); event.stopPropagation(); this.toggleNotificationCenter(false); return;
            }
            if (event.key === 'Escape' && this.controlCenterOpen && !event.defaultPrevented) {
                event.preventDefault(); event.stopPropagation(); this.toggleControlCenter(false); return;
            }
            if (event.key !== 'Escape' || !this.windowZoom || this.pop || event.defaultPrevented) return;
            event.preventDefault(); event.stopPropagation(); this.setWindowZoom(false);
        });
        this.statusBar.title = '拖动手机到你喜欢的位置';
        this.nav = this.el('header', 'nav');
        this.banner = this.el('div', 'banner');
        this.banner.setAttribute('role', 'status'); this.banner.hidden = true;
        this.busyMessage = this.el('span', 'notice-message');
        this.busySpinner = this.el('span', 'activity-spinner');
        this.busyCancel = this.button('取消', () => this.action('cancel'), 'activity-cancel', '取消当前任务');
        this.busyClear = this.button('取消排队', () => this.action('clearRequestQueue'), 'activity-cancel', '取消还没开始的请求');
        this.busyCancel.hidden = this.busyClear.hidden = true;
        this.busy = this.el('div', 'busy', this.busyMessage, this.busySpinner, this.busyCancel, this.busyClear); this.busy.hidden = true;
        this.busy.setAttribute('role', 'status');
        const notices = this.el('div', 'phone-notices', this.el('div', 'notice-stack', this.banner, this.busy));
        this.content = this.el('main', 'content');
        this.content.addEventListener('scroll', () => this.syncNavScroll?.(), { passive: true });
        this.home = this.button('', () => this.view === 'characterPhone' && this.characterPhone.app !== 'home' ? this.characterPhone.home() : this.navigate('home'), 'home-indicator', '返回主屏幕');
        this.panel.append(this.statusBar, this.nav, notices, this.content, this.home);
        this.toastBanner=this.el('div','ios-toast-banner');this.toastBanner.hidden=true;
        this.shadow.append(this.launch,this.toastBanner,this.panel);
        this.doc.body.append(this.root);
        // Keyboard dismissal can finish after focusout, without a final resize in WKWebView.
        this.onInputBlur = event => {
            if (!this.textInput(event.target)) return;
            if (event.currentTarget === this.doc) this.hostBlurUntil = Date.now() + 1000;
            if (!this.visible) return;
            this.scheduleBound();
            this.host.clearTimeout(this.keyboardTimer);
            this.keyboardTimer = this.host.setTimeout(() => this.scheduleBound(), 400);
        };
        this.shadow.addEventListener('focusout', this.onInputBlur, true);
        this.doc.addEventListener('focusout', this.onInputBlur, true);
        this.resize = () => this.scheduleBound();
        this.doc.addEventListener('focusin', this.resize, true);
        host.addEventListener('resize', this.resize);
        host.visualViewport?.addEventListener('resize', this.resize);
        host.visualViewport?.addEventListener('scroll', this.resize);
        this.installDrag();
        this.installLauncherDrag();
        this.installWandMenu();
        this.musicIsland = new MusicIsland(this, frame, settings.musicIsland !== false);
        this.musicApp = new MusicApp(this, this.musicIsland);
        this.callIsland = new CallIsland(this);
        this.characterPhone = new CharacterPhone(this);
        this.initLiveIsland();
        this.appearance(settings);
    }

    el(tag, classes = '', ...children) {
        const node = this.doc.createElement(tag);
        if (classes) node.className = classes;
        node.append(...children.filter(child => child !== null && child !== undefined));
        return node;
    }

    icon(name) {
        const node = this.doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
        node.setAttribute('viewBox', '0 0 24 24');
        node.setAttribute('fill', 'none');
        node.setAttribute('stroke', 'currentColor');
        node.setAttribute('stroke-width', '1.8');
        node.setAttribute('stroke-linecap', 'round');
        node.setAttribute('stroke-linejoin', 'round');
        node.setAttribute('aria-hidden', 'true');
        node.innerHTML = ICONS[name] || ICONS.moments;
        return node;
    }

    button(text, callback, classes = '', title = '') {
        const result = this.el('button', classes, text || null);
        result.type = 'button';
        if (title) { result.title = title; result.setAttribute('aria-label', title); }
        result.addEventListener('click', callback);
        return result;
    }

    iconButton(icon, title, callback, classes = '') {
        const button = this.button('', callback, `icon-button ${classes}`, title);
        button.append(this.icon(icon));
        return button;
    }

    appIcon(name) { const node = this.icon(name); if (LAUNCHER_ART[name]) node.innerHTML = LAUNCHER_ART[name]; return node; }
    // The launcher and its icon editor share line artwork in optional themes.
    // Platform-specific branding elsewhere still uses appIcon().
    homeAppIcon(name) { return normalizeSkin(this.settings.skin) === 'default' ? this.appIcon(name) : this.icon(name); }

    avatar(person, size = '') {
        person = { ...person, avatar: this.settings.characterAvatars?.[person?.id] || this.settings.characterAvatars?.[person?.name] || person?.aliases?.map(alias => this.settings.characterAvatars?.[alias]).find(Boolean) || person?.avatar };
        const node = this.el('span', `avatar ${size}`, (person?.name || '?').trim().slice(0, 1));
        node.style.borderRadius = '9px';
        if (person?.avatar) {
            const image = this.el('img'); image.alt = ''; image.loading = 'lazy';
            try {
                const url = new URL(person.avatar, this.doc.baseURI);
                if (safeUrl(url.href) || (/^data:image\/(png|jpeg|webp|gif);base64,[a-zA-Z0-9+/=]+$/.test(person.avatar))) { image.src = url.href; node.append(image); }
            } catch { return node; }
            image.addEventListener('error', () => image.remove(), { once: true });
        }
        return node;
    }

    open() {
        this.hideIncomingBanner();
        if (this.view === 'settings') { this.settingsSection = ''; this.settingsSearch = ''; this.settingsDirectoryTop = 0; }
        this.visible = true; this.tucked = false; this.panel.hidden = false; this.launch.hidden = true;
        this.musicIsland.visibility();
        this.bound(); this.render(this.state);
        this.action('open');
    }

    initLiveIsland() {
        this.liveBadge = this.el('span', 'live-island-badge');
        this.liveBadge.hidden = true;
        this.camera.append(this.liveBadge);
        this.liveCard = this.el('section', 'music-card live-island-card');
        this.liveCard.hidden = true;
        this.panel.append(this.liveCard);
        this.liveClick = event => {
            if (!this.liveActivity || this.callIsland?.session || this.musicIsland?.interactive?.()) return;
            event.stopPropagation();
            this.liveCard.hidden = !this.liveCard.hidden;
        };
        this.camera.addEventListener('click', this.liveClick);
    }

    detectLiveActivity(state) {
        if (!state || this.settings?.liveIsland === false) return null;
        if (this.settings.realLink) {
            const running = extraItems(state.prefs?.extra, 'real', state.trail).find(item => item.type === 'focus' && !item.endedAt);
            if (running) {
                const leftMin = Math.max(1, Math.ceil(Math.max(0, running.startedAt + running.minutes * 60000 - Date.now()) / 60000));
                return { kind: 'focus', badge: `⏳ ${leftMin}m`, title: running.title || '专注计时中', sub: `${running.withName ? `${running.withName}陪着 · ` : ''}剩余约 ${leftMin} 分钟`, item: running };
            }
        }
        const activeOrderStates = new Set(['待支付', '制作中', '配送中', '待发货', '运输中', '待取件', '待使用']);
        const order = lifeItems(state.life, 'orders', state.trail).find(item => activeOrderStates.has(item.status));
        if (order) {
            const icon = order.category === 'takeout' ? '🛵' : order.category === 'express' ? '📦' : '🎟️';
            const states = (ORDER_STATES[order.category] || []).filter(s => !['已取消', '状态未知'].includes(s));
            const idx = states.indexOf(order.status);
            const nextStatus = idx >= 0 && idx < states.length - 1 ? states[idx + 1] : '';
            return { kind: 'order', badge: `${icon} ${order.status}`, title: order.title, sub: `${ORDER_CATEGORIES[order.category] || '订单'} · ${order.status}${order.detail ? ` · ${order.detail}` : ''}`, item: order, states, idx, nextStatus };
        }
        const wish = lifeItems(state.life, 'wishlist', state.trail).find(item => {
            if (item.done || !item.targetDate) return false;
            const info = countdownSummary(item.targetDate, 'story', state.rpTime || this.rpTime);
            return info.main === '就是今天' || /^还有\s*[1-3]\s*天$/.test(info.main || '');
        });
        if (wish) {
            const info = countdownSummary(wish.targetDate, 'story', state.rpTime || this.rpTime);
            return { kind: 'wish', badge: `📅 ${info.main === '就是今天' ? '今日约定' : info.main}`, title: wish.title, sub: `${wish.targetDate}${wish.note ? ` · ${wish.note}` : ''}`, item: wish };
        }
        return null;
    }

    syncLiveIsland(state) {
        if (!this.liveBadge || !this.liveCard) return;
        const blocked = !this.visible || !!this.callIsland?.session || !!this.musicIsland?.interactive?.();
        const activity = blocked ? null : this.detectLiveActivity(state);
        this.liveActivity = activity;
        if (!activity) {
            this.liveBadge.hidden = true;
            this.liveCard.hidden = true;
            this.camera?.classList?.remove?.('live-active');
            return;
        }
        this.camera?.classList?.add?.('live-active');
        this.liveBadge.textContent = activity.badge;
        this.liveBadge.hidden = false;
        const closeCard = () => { this.liveCard.hidden = true; };
        const actions = this.el('div', 'live-island-actions');
        if (activity.kind === 'focus') {
            actions.append(this.button('打开同频', () => { closeCard(); this.navigate('inSync'); }, 'outline'));
        } else if (activity.kind === 'order') {
            if (activity.item?.category === 'takeout' && ['制作中', '配送中'].includes(activity.item.status)) {
                actions.append(this.button('⚡ 立即送达', () => {
                    closeCard();
                    this.action('deliverTakeoutNow', { scope: state.scope, tail: state.trail.tail, id: activity.item.id });
                }, 'primary'));
            } else if (activity.nextStatus) {
                actions.append(this.button(`标为「${activity.nextStatus}」`, () => {
                    closeCard();
                    const o = activity.item;
                    this.action('lifeSave', { scope: state.scope, tail: state.trail.tail, kind: 'orders', operation: 'edit', id: o.id, item: { category: o.category, title: o.title, detail: o.detail, status: activity.nextStatus, amount: o.amount == null ? '' : (o.amount / 100).toFixed(2), targetDate: o.targetDate || '' } });
                }, 'primary'));
            }
            actions.append(this.button('查看订单', () => { closeCard(); this.navigate('orders'); }, 'outline'));
        } else if (activity.kind === 'wish') {
            actions.append(this.button('标记完成', () => {
                closeCard();
                this.action('lifeSave', { scope: state.scope, tail: state.trail.tail, kind: 'wishlist', operation: 'toggle', id: activity.item.id, done: true });
            }, 'primary'));
            actions.append(this.button('查看清单', () => { closeCard(); this.navigate('wishlist'); }, 'outline'));
        }
        const steps = activity.kind === 'order' && activity.states?.length
            ? this.el('div', 'live-step-bar', ...activity.states.map((label, i) => this.el('span', i <= activity.idx ? 'done' : '', label)))
            : null;
        this.liveCard.replaceChildren(
            this.el('div', 'live-island-head', this.el('strong', '', activity.title), this.button('×', closeCard, 'dismiss', '收起')),
            this.el('small', 'live-island-sub', activity.sub),
            steps,
            actions
        );
    }

    recordAppOrigin(key, node) {
        if (!key || !node?.getBoundingClientRect || !this.panel?.getBoundingClientRect) return;
        const p = this.panel.getBoundingClientRect();
        const r = node.getBoundingClientRect();
        if (!p.width || !p.height) return;
        const x = Math.max(8, Math.min(92, ((r.left + r.width / 2 - p.left) / p.width) * 100));
        const y = Math.max(12, Math.min(94, ((r.top + r.height / 2 - p.top) / p.height) * 100));
        this.appOrigins ||= new Map();
        this.appOrigins.set(key, `${x.toFixed(1)}% ${y.toFixed(1)}%`);
    }

    recordRecentApp(view, thread = null) {
        if (!view || ['home', 'lock'].includes(view)) return;
        const entry = { view, thread: view === 'chat' || games.isGame(view) ? thread : null, app: view === 'chat' ? 'messages' : view };
        this.recentApps ||= [];
        const idx = this.recentApps.findIndex(item => item.view === entry.view && item.thread === entry.thread);
        if (idx >= 0) this.recentApps.splice(idx, 1);
        this.recentApps.unshift(entry);
        if (this.recentApps.length > 8) this.recentApps.length = 8;
    }

    switchRecentApp(step) {
        const list = (this.recentApps || []).filter(item => APPS[item.app] && appEnabled(this.settings, item.app));
        if (!list.length) return;
        if (this.view === 'home' || this.view === 'lock') {
            const first = list[0];
            this.navigate(first.view, first.thread);
            return;
        }
        const curIdx = list.findIndex(item => item.view === this.view && (item.thread || null) === (this.thread || null));
        if (list.length < 2) return;
        const nextIdx = curIdx < 0 ? 0 : (curIdx + step + list.length) % list.length;
        const next = list[nextIdx];
        this.navigate(next.view, next.thread);
    }

    toggleAppSwitcher(force) {
        const next = typeof force === 'boolean' ? force : !this.appSwitcherOpen;
        if (next === !!this.appSwitcherOpen && (!next || this.appSwitcher?.isConnected)) return;
        this.appSwitcherOpen = next;
        if (!next) {
            this.appSwitcher?.remove();
            this.appSwitcher = null;
            return;
        }
        this.toggleControlCenter?.(false);
        this.toggleNotificationCenter?.(false);
        this.closeFolder?.();
        const close = () => this.toggleAppSwitcher(false);
        const list = (this.recentApps || []).filter(item => APPS[item.app] && appEnabled(this.settings, item.app));
        const backdrop = this.el('div', 'app-switcher-backdrop');
        backdrop.addEventListener('click', event => { if (event.target === backdrop) close(); });
        const strip = this.el('div', 'app-switcher-strip');
        for (const item of list) {
            const [defaultName, color, desc] = APPS[item.app];
            const name = item.view === 'chat' ? (this.state?.threads?.find(t => t.id === item.thread)?.name || '会话') : (this.settings.homeNames?.[item.app] || (item.app === 'messages' && this.settings.mergedApps ? '微信' : defaultName));
            const openBtn = this.button('', () => { close(); this.navigate(item.view, item.thread); }, 'app-switcher-card', `切换到${name}`);
            openBtn.append(
                this.el('div', 'app-switcher-card-head',
                    this.el('span', `app-icon ${color} app-${item.app}`, this.homeAppIcon(item.app)),
                    this.el('strong', '', name)),
                this.el('div', 'app-switcher-card-body',
                    this.el('small', '', item.view === 'chat' ? '继续刚才的对话' : (desc || '轻点返回')))
            );
            const removeBtn = this.button('×', event => {
                event.stopPropagation();
                this.recentApps = (this.recentApps || []).filter(entry => !(entry.view === item.view && entry.thread === item.thread));
                if (!this.recentApps.length) close();
                else { this.appSwitcherOpen = false; this.toggleAppSwitcher(true); }
            }, 'app-switcher-close', `移除${name}`);
            const wrap = this.el('div', 'app-switcher-item', openBtn, removeBtn);
            strip.append(wrap);
        }
        if (!list.length) strip.append(this.el('p', 'app-switcher-empty', '最近没有打开过应用'));
        const footer = this.el('div', 'app-switcher-footer',
            this.button('回到桌面', () => { close(); this.navigate('home'); }, 'outline'),
            list.length ? this.button('全部清除', () => { this.recentApps = []; close(); }, 'outline') : null);
        backdrop.append(this.el('div', 'app-switcher-header', this.el('strong', '', '最近使用'), this.button('完成', close, 'app-switcher-done')), strip, footer);
        this.appSwitcher = backdrop;
        this.panel?.append(backdrop);
    }

    syncNavScroll() {
        if (!this.nav?.classList) return;
        const inner = this.content?.firstElementChild?.classList?.contains?.('wechat-tab-shell')
            ? this.content.firstElementChild.firstElementChild
            : this.content;
        const scrolled = (inner?.scrollTop || this.content?.scrollTop || 0) > 24;
        this.nav.classList.toggle('is-scrolled', scrolled);
    }

    playAppTransition(prevView, nextView) {
        if (!this.content?.classList || this.host?.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
        this.host.clearTimeout(this.appAnimTimer);
        // Only restarting the same CSS animation needs a synchronous layout.
        const restarting = this.content.classList.contains(nextView === 'home' ? 'is-home-returning' : 'is-app-opening');
        this.content.classList.remove('is-app-opening', 'is-home-returning');
        if (prevView === 'home' && !['home', 'lock'].includes(nextView)) {
            const origin = this.appOrigins?.get(nextView === 'chat' ? 'messages' : nextView) || '50% 50%';
            this.content.style.setProperty('--app-origin', origin);
            if (restarting) void this.content.offsetWidth;
            this.content.classList.add('is-app-opening');
            this.appAnimTimer = this.host.setTimeout(() => this.content?.classList?.remove('is-app-opening'), 250);
        } else if (!['home', 'lock'].includes(prevView) && nextView === 'home') {
            if (restarting) void this.content.offsetWidth;
            this.content.classList.add('is-home-returning');
            this.appAnimTimer = this.host.setTimeout(() => this.content?.classList?.remove('is-home-returning'), 210);
        }
    }

    minimize() {
        if (this.windowZoom) this.setWindowZoom(false);
        this.toggleAppSwitcher?.(false);
        this.toggleControlCenter?.(false);
        this.toggleNotificationCenter?.(false);
        this.closeFolder?.();
        this.clearStagedBubbles?.();
        this.chatTyping = null;
        this.callIsland.cancel();
        this.syncLiveIsland?.(null);
        this.homeEditing = false;
        this.musicApp.setActive(false);
        this.closeDialog();
        this.visible = false; this.panel.hidden = true; this.launch.hidden = this.settings.showLauncher === false;
        this.musicIsland.visibility();
        this.boundLauncher();
        this.gamePage?.visibility();
        this.desktopBuddy?.destroy(); this.desktopBuddy = null;
        this.restoreHomePage = null; this.homeConfig = null;
        this.content.replaceChildren(); this.nav.replaceChildren(); this.state = null; this.navChatKey = null; this.chatMenu = null; this.onMinimize?.();
        if (!this.launch.hidden) this.launch.focus();
    }

    releaseGames() {
        this.gamePage?.destroy(); this.gamePage = null;
        this.desktopBuddy?.destroy(); this.desktopBuddy = null;
    }

    navigate(view, thread = null, notify = true) {
        const prevView = this.view;
        this.releaseGames();
        this.toggleAppSwitcher?.(false);
        this.toggleControlCenter?.(false);
        this.toggleNotificationCenter?.(false);
        this.closeFolder?.();
        this.gameDetail = games.isGame(view) ? thread : null;
        if (games.isGame(view)) thread = null;
        if (!appEnabled(this.settings,view)) view='home';
        this.homeEditing = false;
        this.flushAutosaves();
        if (view !== 'music') this.musicApp.setActive(false);
        this.musicIsland.closeCard();
        this.closeDialog();
        if (view === 'settings') { this.settingsSection = ''; this.settingsSearch = ''; this.settingsDirectoryTop = 0; }
        if (view !== this.view || thread !== this.thread) {
            this.clearStagedBubbles?.();
            this.draft = ''; this.quote = ''; this.search = ''; this.rememberScroll = false; this.chatExtras = false; this.chatStickers = false; this.voiceMode = false; this.voiceDraft = '';
            this.expandedVoices.clear();
            this.newVoices.clear(); this.voiceSeenThrough = 0;
        }
        this.chatMenu = null;
        this.view = view; this.thread = thread;
        this.recordRecentApp?.(view, this.gameDetail || thread);
        this.playAppTransition?.(prevView, view);
        if (view === 'music' || games.isGame(view)) { this.render(this.state); return; }
        if (view === 'lock') { this.content.replaceChildren(this.el('p', 'empty', '')); this.render(this.state); return; }
        if (view === 'home' || view === 'settings' || this.state) {
            this.render(this.state);
            if (notify) this.action('refresh');
            return;
        }
        this.content.replaceChildren(this.skeletonLoader());
        if (notify) this.action('refresh');
    }

    reset() {
        this.releaseGames();
        this.toggleAppSwitcher?.(false);
        this.toggleControlCenter?.(false);
        this.toggleNotificationCenter?.(false);
        this.closeFolder?.();
        this.clearStagedBubbles?.();
        this.chatTyping = null;
        this.hideIncomingBanner();
        this.callIsland.cancel();
        this.closeDialog();
        this.characterPhone.reset();
        for (const platform of Object.keys(PLATFORMS)) this.resetSocialFilter(platform);
        this.studioDraft=null;this.imageSettingsBack=null;
        this.state = null; this.thread = null; this.draft = ''; this.quote = ''; this.search = ''; this.view = 'home'; this.actors.clear(); this.chatExtras = false; this.chatStickers = false; this.voiceMode = false; this.voiceDraft = '';
        this.expandedVoices.clear();
        this.newVoices.clear(); this.voiceSeenThrough = 0;
        if (this.visible) this.render(null);
    }

    clearDraft() { this.draft = ''; this.quote = ''; this.voiceDraft = ''; }

    notice(text, error) {
        this.host.clearTimeout(this.noticeTimer);
        this.banner.hidden = !text;
        this.banner.classList.toggle('error', !!error);
        this.banner.replaceChildren(this.el('span', 'notice-message', text), this.el('span', 'notice-icon', error ? '!' : this.icon('check')), this.button('×', () => { this.banner.hidden = true; }, 'dismiss', '关闭提示'));
        if (text && !error) this.noticeTimer = this.host.setTimeout(() => { this.banner.hidden = true; }, 3500);
    }

    hideIncomingBanner() {
        if(!this.toastBanner)return;
        this.host.clearTimeout(this.toastTimer);this.host.clearTimeout(this.toastHideTimer);
        if(this.toastBanner){this.toastBanner.hidden=true;this.toastBanner.classList.remove('show');}
    }

    quickReplyForm(scope, thread, placeholder, banner, onSent) {
        const input = this.input('text', '', placeholder);
        input.className = banner ? 'ios-toast-input' : 'nc-reply-input';
        const send = this.el('button', banner ? 'ios-toast-send' : 'nc-reply-send', '发送');
        send.type = 'submit';
        send.title = banner ? '发送快捷回复' : '发送回复';
        send.setAttribute('aria-label', send.title);
        const form = this.el('form', banner ? 'ios-toast-reply' : 'nc-reply-form', input, send);
        form.hidden = true;
        form.addEventListener('submit', async event => {
            event.preventDefault();
            const text = input.value.trim();
            if (!text || send.disabled) return;
            input.disabled = send.disabled = true;
            try {
                const sent = await this.action('quickReply', { scope, thread, text });
                if (sent && form.isConnected) onSent();
            } finally {
                input.disabled = send.disabled = false;
            }
        });
        return form;
    }

    showIncomingBanner({ title = '新消息', text = '', view = 'messages', thread = null, scope = this.state?.scope, avatar = null, icon = 'messages', label = '打开新消息' } = {}) {
        if (!this.toastBanner) return;
        this.hideIncomingBanner();
        const canReply = view === 'chat' && !!thread;
        const scheduleHide = (delay = 6200) => {
            this.host.clearTimeout(this.toastTimer);
            this.toastTimer = this.host.setTimeout(() => {
                this.toastBanner.classList.remove('show');
                this.toastHideTimer = this.host.setTimeout(() => { if (!this.toastBanner.classList.contains('show')) this.toastBanner.hidden = true; }, 260);
            }, delay);
        };
        const openTarget = () => {
            this.hideIncomingBanner();
            if (!this.visible) this.open();
            this.navigate(view, thread);
        };
        const body = this.button('', openTarget, 'ios-toast-body', label);
        body.append(
            avatar ? this.avatar(avatar) : this.el('span', 'ios-toast-badge', this.icon(icon)),
            this.el('span', 'ios-toast-copy',
                this.el('span', 'ios-toast-head', this.el('strong', '', title), this.el('small', '', canReply ? '现在 · 下拉回复' : '现在')),
                this.el('p', '', String(text || '').slice(0, 90)))
        );
        const closeBtn = this.button('×', event => { event.stopPropagation(); this.hideIncomingBanner(); }, 'ios-toast-close', '关闭通知横幅');
        let replyBox = null;
        const openReply = event => {
            if (event) event.stopPropagation();
            if (!canReply || !replyBox) return;
            this.host.clearTimeout(this.toastTimer);
            replyBox.hidden = false;
            this.toastBanner.classList.add('is-replying');
            replyBox.querySelector('input')?.focus();
        };
        const replyToggle = canReply ? this.button('回复', openReply, 'ios-toast-reply-toggle', '快捷回复') : null;
        const topRow = this.el('div', 'ios-toast-row', body, replyToggle, closeBtn);
        if (canReply) {
            replyBox = this.quickReplyForm(scope, thread, `回复 ${title}…`, true, () => this.hideIncomingBanner());
            this.bindVerticalPull(body, 1, openReply);
        }
        this.toastBanner.classList.remove('is-replying');
        this.toastBanner.replaceChildren(topRow);
        if (replyBox) this.toastBanner.append(replyBox);
        this.toastBanner.hidden = false;
        this.toastBanner.classList.remove('show');
        void this.toastBanner.offsetWidth;
        this.toastBanner.classList.add('show');
        scheduleHide(6200);
    }

    activeChatTypingActor(state = this.state) {
        if (this.view !== 'chat' || !state?.thread) return null;
        if (this.chatTyping?.scope === state.scope && this.chatTyping?.thread === state.thread.id) return this.chatTyping.actor;
        if (this.stagedReveal?.scope === state.scope && this.stagedReveal?.thread === state.thread.id && !this.stagedReveal.paused && (this.stagedReveal.hiddenIds?.size || this.stagedReveal.hesitantPending || this.stagedReveal.transientId)) return this.stagedReveal.actor;
        return null;
    }

    computeAmbientStatus(state = this.state) {
        const rp = String(state?.rpTime ?? this.rpTime ?? '');
        const match = rp.match(/(\d{1,2}):\d{2}/);
        const hour = match ? Number(match[1]) : (this.settings?.clockMode === 'device' ? new Date().getHours() : -1);
        let battery = 'normal';
        let level = 82;
        if (hour >= 0 && hour < 5) { battery = 'critical'; level = 9; }
        else if (hour === 23) { battery = 'low'; level = 18; }
        else if (hour >= 21) { battery = 'normal'; level = 36; }
        const envText = [
            state?.weather?.location,
            state?.weather?.condition,
            state?.weather?.tip,
            ...(state?.rows || []).slice(0, 3).map(row => row?.text || ''),
        ].filter(Boolean).join(' ');
        let signal = 4;
        if (/地下室|电梯|隧道|深山|荒岛|断网|地铁|无服务|信号差/.test(envText)) signal = 1;
        else if (/暴雨|台风|雷阵|暴雪|雷暴/.test(envText)) signal = 2;
        return { battery, level, signal };
    }

    clearStagedBubbles() {
        if (this.stagedReveal?.timer != null) this.host?.clearTimeout?.(this.stagedReveal.timer);
        if (this.stagedReveal?.timers?.length) {
            for (const id of this.stagedReveal.timers) this.host?.clearTimeout?.(id);
        }
        this.stagedReveal = null;
    }

    setChatTyping(info) {
        this.chatTyping = info?.active ? info : null;
        this.activity(this.lastActivityMessage || '', this.queuedRequests || 0);
        if (this.visible && this.view === 'chat' && this.state?.scope === info?.scope && this.thread === info?.thread) {
            this.render(this.state);
        }
    }

    stageIncomingBubbles(scope, threadId, actor, rows, options = null) {
        this.clearStagedBubbles();
        const ordered = [...(rows || [])].filter(row => row?.kind === 'message' && row.id).sort((a, b) => (a.stamp || 0) - (b.stamp || 0));
        const hasHesitant = Boolean(options?.hesitant);
        const transientRecallId = options?.transientRecallId || '';
        const transientRecallText = options?.transientRecallText || '';
        if (ordered.length < 2 && !hasHesitant && !transientRecallId) return;

        if (!hasHesitant && !transientRecallId) {
            const first = ordered[0];
            const rest = ordered.slice(1);
            const reveal = {
                scope,
                thread: threadId,
                actor: { id: actor?.id, name: actor?.name || '对方', avatar: actor?.avatar },
                hiddenIds: new Set(rest.map(row => row.id)),
                queue: rest,
                justArrived: new Set([first.id]),
                timer: null,
                timers: [],
            };
            this.stagedReveal = reveal;
            const scheduleNext = () => {
                if (this.stagedReveal !== reveal || !reveal.queue.length) {
                    if (this.stagedReveal === reveal) {
                        this.stagedReveal = null;
                        if (this.visible && this.view === 'chat' && this.state?.scope === scope && this.thread === threadId) this.render(this.state);
                    }
                    return;
                }
                const next = reveal.queue[0];
                const len = [...String(next.text || '')].length;
                const delay = Math.min(1150, Math.max(420, 380 + len * 28));
                reveal.timer = this.host?.setTimeout?.(() => {
                    if (this.stagedReveal !== reveal) return;
                    const item = reveal.queue.shift();
                    reveal.hiddenIds.delete(item.id);
                    reveal.justArrived.add(item.id);
                    if (!reveal.queue.length) {
                        this.stagedReveal = null;
                    }
                    if (this.visible && this.view === 'chat' && this.state?.scope === scope && this.thread === threadId) {
                        this.render(this.state);
                        const bubbles = this.content?.querySelector?.('.bubbles');
                        if (bubbles) bubbles.scrollTop = bubbles.scrollHeight;
                    }
                    if (this.stagedReveal === reveal) scheduleNext();
                }, delay);
            };
            scheduleNext();
            return;
        }

        // Hesitant micro-action & optional transient instant-recall mode
        const queue = hasHesitant ? [...ordered] : ordered.slice(1);
        const reveal = {
            scope,
            thread: threadId,
            actor: { id: actor?.id, name: actor?.name || '对方', avatar: actor?.avatar },
            hiddenIds: new Set(queue.map(row => row.id)),
            queue,
            justArrived: new Set(hasHesitant || !ordered.length ? [] : [ordered[0].id]),
            hesitantPending: hasHesitant,
            paused: false,
            transientId: transientRecallId,
            transientText: transientRecallText,
            transientPhase: transientRecallId ? 'showing' : '',
            timer: null,
            timers: [],
        };
        this.stagedReveal = reveal;
        const rerenderIfHere = () => {
            if (this.visible && this.view === 'chat' && this.state?.scope === scope && this.thread === threadId) {
                this.render(this.state);
                const bubbles = this.content?.querySelector?.('.bubbles');
                if (bubbles) bubbles.scrollTop = bubbles.scrollHeight;
            }
        };
        const after = (fn, ms) => {
            const id = this.host?.setTimeout?.(() => {
                if (this.stagedReveal !== reveal) return;
                fn();
            }, ms);
            if (id != null) reveal.timers.push(id);
            reveal.timer = id;
        };
        const finishIfDone = () => {
            if (this.stagedReveal === reveal && !reveal.queue.length && !reveal.hesitantPending && !reveal.transientId) {
                this.stagedReveal = null;
                rerenderIfHere();
            }
        };
        const runQueue = () => {
            if (this.stagedReveal !== reveal) return;
            if (!reveal.queue.length) {
                reveal.hesitantPending = false;
                if (reveal.transientId) {
                    after(() => {
                        reveal.transientId = '';
                        reveal.transientText = '';
                        reveal.transientPhase = '';
                        finishIfDone();
                    }, 1550);
                    return;
                }
                finishIfDone();
                return;
            }
            const next = reveal.queue[0];
            const len = [...String(next.text || '')].length;
            const delay = Math.min(1150, Math.max(420, 380 + len * 28));
            after(() => {
                const item = reveal.queue.shift();
                reveal.hiddenIds.delete(item.id);
                reveal.justArrived.add(item.id);
                rerenderIfHere();
                runQueue();
            }, delay);
        };
        if (hasHesitant) {
            rerenderIfHere();
            after(() => {
                reveal.paused = true;
                rerenderIfHere();
                after(() => {
                    reveal.paused = false;
                    reveal.hesitantPending = false;
                    rerenderIfHere();
                    runQueue();
                }, 1250);
            }, 950);
        } else {
            runQueue();
        }
    }

    activity(message, queued = this.queuedRequests || 0) {
        this.lastActivityMessage = message;
        this.queuedRequests = queued;
        const typingHere = !!this.activeChatTypingActor?.(this.state);
        const suppress = typingHere && !queued;
        const hidden = suppress || (!message && !queued);
        if (this.busy.hidden !== hidden) this.busy.hidden = hidden;
        const label = hidden ? '' : message ? `${message}${queued ? ` · 排队 ${queued}` : ''}` : `等待执行 · ${queued}`;
        if (this.busyMessage.textContent !== label) this.busyMessage.textContent = label;
        if (this.busyCancel.hidden !== !message) this.busyCancel.hidden = !message;
        if (this.busyClear.hidden !== !queued) this.busyClear.hidden = !queued;
    }

    helpButton(title, ...paragraphs) {
        return this.iconButton('info', `${title}说明`, () => {
            this.dialog(title, this.el('div', 'form app-help-sheet', ...paragraphs.filter(Boolean).map(text => this.small(text))));
        }, 'app-help-btn');
    }

    skeletonLoader() {
        return this.el('div', 'skeleton-screen',
            this.el('div', 'skeleton-hero skeleton-shimmer'),
            this.el('div', 'skeleton-row', this.el('span', 'skeleton-avatar skeleton-shimmer'), this.el('div', 'skeleton-lines', this.el('span', 'skeleton-line w-60 skeleton-shimmer'), this.el('span', 'skeleton-line w-90 skeleton-shimmer'))),
            this.el('div', 'skeleton-row', this.el('span', 'skeleton-avatar skeleton-shimmer'), this.el('div', 'skeleton-lines', this.el('span', 'skeleton-line w-45 skeleton-shimmer'), this.el('span', 'skeleton-line w-80 skeleton-shimmer'))),
            this.el('div', 'skeleton-row', this.el('span', 'skeleton-avatar skeleton-shimmer'), this.el('div', 'skeleton-lines', this.el('span', 'skeleton-line w-55 skeleton-shimmer'), this.el('span', 'skeleton-line w-75 skeleton-shimmer')))
        );
    }

    bindVerticalPull(handle, direction, run) {
        let start, pulled = false;
        handle.addEventListener('pointerdown', event => {
            pulled = false;
            if (event.button !== 0 || event.isPrimary === false) return;
            const control = event.target.closest('button,input,form,.nc-list');
            if (control && control !== handle) return;
            start = { id: event.pointerId, x: event.clientX, y: event.clientY };
            handle.setPointerCapture(start.id);
        });
        const end = event => {
            if (start?.id !== event.pointerId || (event.type === 'lostpointercapture' && event.target !== handle)) return;
            const dy = (event.clientY - start.y) * direction;
            const dx = Math.abs(event.clientX - start.x);
            start = null;
            if (event.type !== 'pointerup' || dy < 24 || dy < dx * 1.2) return;
            pulled = true;
            run();
        };
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) handle.addEventListener(type, end);
        handle.addEventListener('click', event => {
            if (!pulled || !event.detail) return;
            event.preventDefault();
            event.stopImmediatePropagation();
        }, true);
    }

    toggleNotificationCenter(force) {
        const next = typeof force === 'boolean' ? force : !this.notificationCenterOpen;
        if (next === !!this.notificationCenterOpen && (!next || this.notificationCenter?.isConnected)) return;
        this.notificationCenterOpen = next;
        this.clock?.setAttribute('aria-expanded', String(next));
        if (!next) {
            this.notificationCenter?.remove();
            this.notificationCenter = null;
            return;
        }
        this.toggleControlCenter?.(false);
        this.musicIsland?.closeCard?.();
        if (this.liveCard) this.liveCard.hidden = true;
        this.notificationCenter?.remove();
        this.notificationCenter = this.renderNotificationCenter();
        this.panel?.append(this.notificationCenter);
        this.notificationCenter.querySelector('.nc-sheet')?.focus({ preventScroll: true });
    }

    renderNotificationCenter() {
        const backdrop = this.el('div', 'notification-center-backdrop');
        backdrop.addEventListener('click', event => { if (event.target === backdrop) this.toggleNotificationCenter(false); });
        const close = () => this.toggleNotificationCenter(false);
        const notifications = notificationRows(this.state?.rows || [], this.state?.prefs, PLAYER);
        const device = this.settings?.clockMode === 'device';
        const now = new Date();
        const timeStr = device ? now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : this.rpTime.match(/\d{1,2}:\d{2}/)?.[0] || '—:—';
        const dateStr = device ? now.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }) : this.rpTime.replace(/\d{1,2}:\d{2}/, '').trim() || '剧情时间';
        const list = this.el('div', 'nc-list');
        for (const row of notifications.slice(0, 12)) {
            const isChat = row.kind === 'message' && row.thread;
            const targetView = ['message', 'call'].includes(row.kind) ? 'chat' : row.thread;
            const targetThread = ['message', 'call'].includes(row.kind) ? row.thread : null;
            const card = this.el('article', 'nc-item');
            const main = this.button('', () => { close(); this.navigate(targetView, targetThread); }, 'nc-item-main', `打开 ${row.speaker} 的通知`);
            main.append(
                this.el('span', 'notification-icon', this.icon(row.kind === 'message' ? 'messages' : row.kind === 'call' ? 'phoneCalls' : 'notifications')),
                this.el('span', 'nc-item-copy', this.el('strong', '', row.speaker), this.el('small', '', row.text))
            );
            let replyForm = null;
            let replyBtn = null;
            if (isChat) {
                replyForm = this.quickReplyForm(this.state.scope, row.thread, `快捷回复 ${row.speaker}…`, false, close);
                replyBtn = this.button('回复', event => {
                    event.stopPropagation();
                    replyForm.hidden = !replyForm.hidden;
                    if (!replyForm.hidden) replyForm.querySelector('input')?.focus();
                }, 'nc-reply-toggle', '展开快捷回复');
            }
            card.append(this.el('div', 'nc-item-head', main, replyBtn));
            if (replyForm) card.append(replyForm);
            list.append(card);
        }
        if (!notifications.length) list.append(this.el('div', 'nc-empty', this.icon('notifications'), this.el('strong', '', '暂无新通知'), this.el('small', '', '新消息、来电和社交动态会汇总在这里')));
        const head = this.el('div', 'nc-header',
            this.el('div', 'nc-clock', this.el('strong', '', timeStr), this.el('small', '', dateStr)),
            this.el('div', 'nc-header-actions', this.clearNotificationsButton(notifications), this.button('收起', close, 'nc-close-btn', '关闭通知中心'))
        );
        const sheet = this.el('section', 'nc-sheet', head, this.el('div', 'nc-title-row', this.el('span', '', `通知中心 · ${notifications.length}`), this.button('查看全部', () => { close(); this.navigate('notifications'); }, 'link')), list, this.el('span', 'cc-grabber'));
        sheet.tabIndex = -1;
        sheet.setAttribute('role', 'dialog');
        sheet.setAttribute('aria-label', '通知中心');
        this.bindVerticalPull(sheet, -1, close);
        backdrop.append(sheet);
        return backdrop;
    }

    toggleControlCenter(force) {
        const next = typeof force === 'boolean' ? force : !this.controlCenterOpen;
        if (next === !!this.controlCenterOpen && (!next || this.controlCenter?.isConnected)) return;
        this.controlCenterOpen = next;
        this.ccButton?.setAttribute('aria-expanded', String(next));
        if (!next) {
            this.controlCenter?.remove();
            this.controlCenter = null;
            return;
        }
        this.toggleNotificationCenter?.(false);
        this.musicIsland?.closeCard?.();
        if (this.liveCard) this.liveCard.hidden = true;
        this.controlCenter?.remove();
        this.controlCenter = this.renderControlCenter();
        this.panel?.append(this.controlCenter);
        this.controlCenter.querySelector('.cc-sheet')?.focus({ preventScroll: true });
    }

    setMergedDesktop(next = !this.settings?.mergedApps) {
        const nextMerged = Boolean(next);
        this.toggleControlCenter?.(false);
        this.closeFolder?.();
        this.homeEditing = false;
        if (this.pop) this.closeDialog();
        this.settings = { ...this.settings, mergedApps: nextMerged };
        if (this.view !== 'home') this.navigate('home', null, false);
        else this.render(this.state);
        Promise.resolve(this.action?.('settingsAuto', { mergedApps: nextMerged })).then(() => {
            if (this.settings?.mergedApps !== nextMerged) {
                this.settings = { ...this.settings, mergedApps: nextMerged };
                if (this.view === 'home') this.render(this.state);
            }
        });
        this.notice?.(nextMerged ? '已进入精简桌面' : '已退出精简桌面');
    }

    async setLifeHubDesktop(next = !this.settings?.lifeHub) {
        const nextHub = Boolean(next);
        this.toggleControlCenter?.(false);
        this.closeFolder?.();
        this.homeEditing = false;
        if (this.pop) this.closeDialog();
        // The first activation adds the hub to the normalized home layout.
        const saved = await this.action('settingsAuto', { lifeHub: nextHub });
        if (!saved || !this.visible || this.settings.lifeHub !== nextHub) return;
        if (this.view !== 'home') this.navigate('home', null, false);
        else this.render(this.state);
        this.notice?.(nextHub ? '已开启手帐空间聚合' : '已还原独立生活应用');
    }

    setCompactGames(next = !this.settings?.compactGames) {
        const nextCompact = Boolean(next);
        this.toggleControlCenter?.(false);
        this.closeFolder?.();
        this.homeEditing = false;
        this.settings = { ...this.settings, compactGames: nextCompact };
        if (this.pop?.querySelector?.('.home-settings-editor')) this.homeSettings();
        if (this.view !== 'home') this.navigate('home', null, false);
        else this.render(this.state);
        Promise.resolve(this.action?.('settingsAuto', { compactGames: nextCompact })).then(() => {
            if (this.settings?.compactGames !== nextCompact) {
                this.settings = { ...this.settings, compactGames: nextCompact };
                if (this.view === 'home') this.render(this.state);
            }
        });
        this.notice?.(nextCompact ? '已将子游戏收进「摸鱼游戏厅」' : '已展开全部游戏图标');
    }

    async setMinimalPhoneMode(enable = true) {
        const next = Boolean(enable);
        this.toggleControlCenter?.(false);
        this.closeFolder?.();
        this.homeEditing = false;
        const patch = { mergedApps: next, compactGames: next, lifeHub: next };
        const saved = await this.action?.('settingsAuto', patch);
        if (!saved && this.settings) return;
        if (this.settings?.mergedApps !== next || this.settings?.compactGames !== next || this.settings?.lifeHub !== next) {
            this.settings = { ...this.settings, ...patch };
        }
        if (this.pop?.querySelector?.('.home-settings-editor')) this.homeSettings();
        if (this.view !== 'home') this.navigate('home', null, false);
        else this.render(this.state);
        this.notice?.(next ? '已切换为真机极简桌面' : '已还原全部独立图标');
    }

    renderControlCenter() {
        const backdrop = this.el('div', 'control-center-backdrop');
        backdrop.addEventListener('click', event => { if (event.target === backdrop) this.toggleControlCenter(false); });
        const close = () => this.toggleControlCenter(false);
        const run = fn => () => { close(); fn(); };
        const themeLabels = { auto: '跟随系统', light: '浅色模式', dark: '深色模式' };
        const themeOrder = ['auto', 'light', 'dark'];
        const currentTheme = this.settings?.theme || 'auto';
        const nextTheme = themeOrder[(themeOrder.indexOf(currentTheme) + 1) % themeOrder.length];
        const quickBtn = (iconName, label, callback, active = false, aria = label) => {
            const btn = this.button('', callback, `cc-tile-btn${active ? ' is-active' : ''}`, aria);
            btn.append(this.icon(iconName), this.el('span', '', label));
            return btn;
        };
        const sysGrid = this.el('div', 'cc-card cc-sys-grid',
            quickBtn('lock', this.view === 'lock' ? '解锁' : '锁屏', run(() => this.navigate(this.view === 'lock' ? 'home' : 'lock')), this.view === 'lock', '锁屏'),
            quickBtn('close', '收起', run(() => this.minimize()), false, '最小化手机'),
            quickBtn('sun', themeLabels[currentTheme] || '外观', () => {
                this.action('settingsAuto', { theme: nextTheme });
                this.settings = { ...this.settings, theme: nextTheme };
                if (this.panel) this.panel.dataset.theme = nextTheme;
                this.controlCenterOpen = false;
                this.toggleControlCenter(true);
            }, currentTheme === 'dark', '切换深浅色模式'),
            quickBtn(this.windowZoom ? 'shrinkWindow' : 'expandWindow', this.windowZoom ? '还原' : '放大', run(() => this.setWindowZoom(!this.windowZoom)), !!this.windowZoom, this.windowZoom ? '还原窗口' : '放大窗口')
        );
        const music = this.musicIsland?.readCurrent?.();
        const musicTitle = music?.loaded && music.title ? music.title : 'Selene 音乐';
        const musicSub = music?.loaded ? (music.artist || (music.playing ? '正在播放' : '已暂停')) : '点此打开播放器';
        const musicOpen = this.button('', run(() => this.navigate('music')), 'cc-music-info', '打开音乐');
        musicOpen.append(this.el('strong', '', musicTitle), this.el('small', '', musicSub));
        const runMusic = method => {
            if (!music?.loaded || !this.musicIsland?.request) { close(); this.navigate('music'); return; }
            Promise.resolve(this.musicIsland.request(method))
                .then(() => { if (this.controlCenterOpen) { this.controlCenterOpen = false; this.toggleControlCenter(true); } })
                .catch(() => { close(); this.navigate('music'); });
        };
        const musicCard = this.el('div', 'cc-card cc-music-card',
            this.el('div', 'cc-music-head', this.icon('music'), musicOpen),
            this.el('div', 'cc-music-controls',
                this.iconButton('previous', '上一首', () => runMusic('previousTrack')),
                this.iconButton(music?.playing ? 'pause' : 'play', music?.playing ? '暂停' : '播放', () => runMusic('togglePlayback')),
                this.iconButton('next', '下一首', () => runMusic('nextTrack'))
            )
        );
        const bgTarget = this.view === 'chat' && this.state?.thread
            ? { type: 'chat', thread: this.state.thread.id, scope: this.state.scope }
            : { type: 'page', page: PAGES[this.view] ? this.view : 'home' };
        const pills = this.el('div', 'cc-pills',
            this.button('', run(() => this.batchPhoneEditor(this.state)), 'cc-pill', '一键更新手机'),
            this.button('', run(() => this.backgroundEditor(this.state, bgTarget)), 'cc-pill', '更换本页背景')
        );
        pills.children[0].append(this.icon('spark'), this.el('span', '', 'AI 更新手机'));
        pills.children[1].append(this.icon('palette'), this.el('span', '', '本页背景'));
        const pendingNotes = this.state ? pendingLifeNotes(this.state.life || cleanLife(this.state.prefs?.life), this.state.trail, this.state.prefs?.extra) : [];
        const syncPill = this.button('', run(() => this.openOutbox()), `cc-pill cc-pill-wide${pendingNotes.length ? ' is-accent' : ''}`, '待带入正文');
        syncPill.append(this.icon('sync'), this.el('span', '', pendingNotes.length ? `待入正文 · ${pendingNotes.length} 条摘要` : `待入正文待发篮 · ${this.settings?.sync === 'off' ? '已关闭' : this.settings?.sync === 'pause' ? '已暂停' : this.settings?.sync === 'manual' ? '手动' : '自动'}`));
        const folderCount = (this.settings?.homeFolders || []).length;
        const declutterRow = this.el('div', 'cc-pills cc-pills-3',
            this.button('', () => this.setMergedDesktop(!this.settings?.mergedApps), `cc-pill${this.settings?.mergedApps ? ' is-accent' : ''}`, '精简聚合桌面'),
            this.button('', () => this.setLifeHubDesktop(!this.settings?.lifeHub), `cc-pill${this.settings?.lifeHub ? ' is-accent' : ''}`, '手帐空间生活聚合'),
            this.button('', () => this.setCompactGames(!this.settings?.compactGames), `cc-pill${this.settings?.compactGames ? ' is-accent' : ''}`, '游戏厅子图标收纳')
        );
        declutterRow.children[0].append(this.icon('home'), this.el('span', '', this.settings?.mergedApps ? '精简桌面 ✓' : '精简桌面'));
        declutterRow.children[1].append(this.icon('coupleSpace'), this.el('span', '', this.settings?.lifeHub ? '手帐空间 ✓' : '手帐空间'));
        declutterRow.children[2].append(this.icon('arcade'), this.el('span', '', this.settings?.compactGames ? '游戏收纳 ✓' : '游戏收纳'));
        const bottomRow = this.el('div', 'cc-pills',
            this.button('', run(() => this.homeSettings()), 'cc-pill', '桌面文件夹整理'),
            this.button('', run(() => this.navigate('settings')), 'cc-pill', '打开设置')
        );
        bottomRow.children[0].append(this.icon('folder'), this.el('span', '', folderCount ? `桌面整理 · ${folderCount}` : '桌面整理'));
        bottomRow.children[1].append(this.icon('settings'), this.el('span', '', '设置与调试'));
        const sheet = this.el('section', 'cc-sheet',
            this.el('div', 'cc-grid', sysGrid, musicCard),
            pills,
            syncPill,
            declutterRow,
            bottomRow,
            this.el('span', 'cc-grabber')
        );
        sheet.tabIndex = -1;
        sheet.setAttribute('role', 'dialog');
        sheet.setAttribute('aria-label', '控制中心');
        this.bindVerticalPull(sheet, -1, close);
        backdrop.append(sheet);
        return backdrop;
    }

    paintLauncher(node, style, skin) {
        const next = style === 'phone' ? 'phone' : 'moon';
        node.dataset.skin = normalizeSkin(skin);
        if (node.dataset.style === next) return;
        node.dataset.style = next;
        const art = this.icon('launcher');
        if (next === 'phone') { art.setAttribute('viewBox', '0 0 56 56'); art.innerHTML = LAUNCHER_PHONE; }
        node.replaceChildren(art);
    }

    appearance(settings) {
        this.settings = settings;
        this.zoomButton.hidden = settings.showWindowZoom === false;
        if (this.zoomButton.hidden && this.windowZoom) this.setWindowZoom(false);
        this.musicIsland?.setEnabled(settings.musicIsland !== false);
        this.launch.hidden = this.visible || !settings.showLauncher;
        this.paintLauncher(this.launch, settings.launcherStyle, settings.skin);
        this.launchPosition = settings.launcherPosition ? { ...settings.launcherPosition } : null;
        this.windowAnchor = settings.windowPosition ? { ...settings.windowPosition } : null;
        if(!settings.notifyBanner)this.hideIncomingBanner();
        this.panel.dataset.lockWallpaper=String(Boolean(settings.lockWallpaper));
        this.panel.dataset.classicTop=String(Boolean(settings.classicTopBar));
        this.panel.dataset.theme = settings.theme;
        const skin = normalizeSkin(settings.skin);
        const lunar = skin.startsWith('lunar');
        // The phase changes slowly. Keep the same decoded image across ordinary refreshes.
        const hour = lunar ? Math.floor(Date.now() / 3600000) : null;
        if (hour !== this.moonHour) {
            if (lunar !== (this.moonHour != null)) this.panel.style.setProperty('--night', lunar ? nightArt : '');
            this.panel.style.setProperty('--moon', lunar ? moonArt() : '');
            this.moonHour = hour;
        }
        if (this.panel.dataset.skin !== skin) {
            this.panel.dataset.skin = skin;
            const geometry = skinGeometry(skin);
            this.panel.style.setProperty('--home-columns', String(geometry.columns));
            this.panel.style.setProperty('--home-rows', String(geometry.rows));
            this.panel.style.setProperty('--home-small-span', String(geometry.small));
            if (skin === 'handheld') {
                this.handheldControls = this.el('div', 'handheld-controls',
                    this.button('返回', () => this.view === 'characterPhone' ? this.characterPhone.back() : this.view === 'settings' && this.settingsSection ? this.backSettings() : this.navigate(this.view === 'chat' ? 'messages' : 'home'), 'handheld-btn', '返回'),
                    this.button('主屏幕', () => this.view === 'characterPhone' && this.characterPhone.app !== 'home' ? this.characterPhone.home() : this.navigate('home'), 'handheld-btn', '主屏幕'));
                this.panel.append(this.handheldControls);
            } else {
                this.handheldControls?.remove();
                this.handheldControls = null;
            }
        }
        this.panel.dataset.wallpaper = settings.wallpaper;
        const source = wallpaperSource(settings);
        if (this.wallpaperSourceKey !== source) {
            this.wallpaperSourceKey = source; this.wallpaperResolved = '';
            this.wallpaperStatus(source ? '正在检查壁纸图片…' : '使用内置壁纸');
            if (source && this.resolveWallpaper) this.resolveWallpaper(source).then(image => {
                if (!this.root.isConnected || this.wallpaperSourceKey !== source) return;
                this.wallpaperResolved = image; this.paintWallpaper(); this.wallpaperStatus('壁纸图片已加载');
            }).catch(error => {
                if (!this.root.isConnected || this.wallpaperSourceKey !== source) return;
                this.wallpaperStatus(error.message, true);
                if (this.visible) this.notice(error.message, true);
            });
            else if (source && !source.startsWith('asset:')) this.wallpaperResolved = source;
        }
        const lockSource=settings.lockWallpaper || '';
        if(this.lockWallpaperSourceKey!==lockSource){
            this.lockWallpaperSourceKey=lockSource;this.lockWallpaperResolved='';
            if(lockSource && this.resolveWallpaper)this.resolveWallpaper(lockSource).then(image=>{
                if(!this.root.isConnected || this.lockWallpaperSourceKey!==lockSource)return;
                this.lockWallpaperResolved=image;this.paintWallpaper();
            }).catch(error=>this.notice(error.message,true));
            else if(lockSource&&!lockSource.startsWith('asset:'))this.lockWallpaperResolved=lockSource;
        }
        this.paintWallpaper();
        this.syncLiveIsland?.(this.state);
        this.windowScale = Number(settings.scale) / 100 || 1;
        this.scheduleBound();
    }

    paintWallpaper() {
        const image = this.wallpaperResolved || '';
        // Keep the theme's readable fallback while a custom image is loading or unavailable.
        this.panel.dataset.skinWallpaper = image || ['ocean', 'peach'].includes(this.settings.wallpaper) ? 'custom' : 'skin';
        const shade = Math.min(85, Math.max(0, Number(this.settings.wallpaperShade) || 0)) / 100;
        const lock = this.lockWallpaperResolved || '';
        if (this.paintedWall?.image === image && this.paintedWall.lock === lock && this.paintedWall.shade === shade) return;
        this.paintedWall = { image, lock, shade };
        const css = image ? `linear-gradient(rgb(0 0 0 / ${shade}),rgb(0 0 0 / ${shade})),url(${JSON.stringify(image)}),var(--wall)` : 'var(--wall)';
        if (this.panel.style.getPropertyValue('--custom-wall') !== css) this.panel.style.setProperty('--custom-wall', css);
        this.panel.style.setProperty('--lock-wall',lock?`linear-gradient(rgb(0 0 0 / ${shade}),rgb(0 0 0 / ${shade})),url(${JSON.stringify(lock)})`:'var(--custom-wall)');
    }

    wallpaperStatus(text, error = false) {
        this.wallpaperFeedback = { text, error };
        for (const node of this.content.querySelectorAll('[data-wallpaper-status]')) { node.textContent = text; node.classList.toggle('error', error); }
    }

    wallpaperPreview(source, classes = 'wallpaper-thumb') {
        const image = this.el('img', classes); image.alt = '壁纸预览'; image.loading = 'lazy';
        image.onerror = () => { image.classList.add('wallpaper-preview-failed'); image.alt = '图片加载失败'; };
        if (source && this.resolveWallpaper) this.resolveWallpaper(source).then(url => { if (image.isConnected) image.src = url; }).catch(() => { if (image.isConnected) { image.classList.add('wallpaper-preview-failed'); image.alt = '图片加载失败'; } });
        return image;
    }

    installWandMenu() {
        this.wandEntry = this.el('div', 'list-group-item flex-container flexGap5 interactable');
        this.wandEntry.id = 'tavern-pocket-menu';
        this.wandEntry.tabIndex = 0; this.wandEntry.setAttribute('role', 'button');
        const icon = this.el('div', 'fa-fw fa-solid fa-mobile-screen-button extensionsMenuExtensionButton');
        icon.setAttribute('aria-hidden', 'true');
        this.wandEntry.append(icon, this.el('span', '', 'Selene手机'));
        const reveal = event => {
            event.preventDefault();
            const input = this.doc.activeElement;
            if (input?.matches?.('input,textarea,[contenteditable=true]')) input.blur();
            this.open();
        };
        this.wandEntry.onclick = reveal;
        this.wandEntry.onkeydown = event => {
            if (event.repeat || !['Enter', ' '].includes(event.key)) return;
            event.stopPropagation(); reveal(event);
        };
        const mount = () => {
            const menu = this.doc.getElementById('extensionsMenu');
            const list = this.doc.getElementById('extensionsMenuList') || menu?.querySelector(':scope > .list-group') || menu;
            if (list && this.wandEntry.parentNode !== list) list.append(this.wandEntry);
        };
        this.wandObserver = new this.host.MutationObserver(() => {
            if (this.wandFrame != null) return;
            this.wandFrame = this.host.requestAnimationFrame(() => { this.wandFrame = null; mount(); });
        });
        this.wandObserver.observe(this.doc.body, { childList: true, subtree: true });
        mount();
    }

    render(state) {
        this.flushAutosaves();
        if (!this.visible) return;
        this.state = state;
        armFocus(this, state);
        this.callIsland.check(state);
        this.syncLiveIsland?.(state);
        if (this.view !== 'chat' || !state?.thread) this.chatMenu = null;
        const section = this.view === 'settings' ? this.settingsSection : this.view === 'characterPhone' ? this.characterPhone.app : '';
        const viewKey = `${this.view}:${this.thread || ''}${section ? ':' + section : ''}`;
        const sameView = this.content.dataset.view === viewKey;
        const activeNode = this.shadow.activeElement;
        const oldInput = sameView && activeNode?.matches?.('[data-keep]') ? { key: activeNode.dataset.keep, start: activeNode.selectionStart, end: activeNode.selectionEnd } : null;
        const keepChatScroll = sameView && this.view === 'chat' && this.rememberScroll;
        const chatScroll = keepChatScroll && this.content.querySelector('.bubbles');
        const lockScroll = sameView && this.view === 'lock' && this.content.querySelector('.lock-body');
        const wechatScroll = sameView && this.content.firstElementChild?.classList.contains('wechat-tab-shell') && this.content.firstElementChild.firstElementChild;
        const hub = this.view === 'coupleSpace';
        const hubScroll = sameView && hub && this.content.querySelector('.couple-space-body');
        const prevTop = sameView && (this.view !== 'chat' || keepChatScroll)
            ? (chatScroll || lockScroll || wechatScroll || hubScroll || this.content).scrollTop : 0;
        const prevXTop = sameView && ['x', 'douyin'].includes(this.view) ? this.content.querySelector('.x-timeline, .douyin-reels')?.scrollTop || 0 : 0;
        const albumScroll = sameView && this.view === 'album' && this.content.querySelector('.album-scroll');
        const albumPosition=albumScroll?{key:albumScroll.dataset.albumKey,top:albumScroll.scrollTop}:null;
        const prevHeight = keepChatScroll ? (chatScroll || this.content).scrollHeight : 0;
        const sameHubTab = hubScroll && hubScroll.dataset.tab === this.coupleSpaceTab;
        const homeConfig = this.view === 'home' ? JSON.stringify([this.settings.skin, this.settings.homeIcons, this.settings.homeWidgets, this.settings.homeFolders || [], this.settings.classicTopBar === true, this.settings.mergedApps === true, this.settings.lifeHub === true, this.settings.extraApps === true, this.settings.realLink === true, this.settings.homeNames, this.settings.homeLayout, this.settings.homeIconSize, this.settings.homeTileOrder, this.settings.homeClockPage]) : null;
        // Long press enters edit mode in place, without going through render().
        const board = this.content.firstElementChild;
        const reuseHome = this.homeConfig === homeConfig && this.view === 'home' && sameView && board?.classList.contains('springboard')
            && board.classList.contains('home-editing') === !!this.homeEditing;
        this.homeConfig = homeConfig;
        this.content.dataset.view = viewKey;
        this.panel.classList.toggle('wall', ['home', 'lock'].includes(this.view));
        this.panel.dataset.page = this.view;
        const background = state?.background;
        this.panel.classList.toggle('custom-surface', !!background);
        this.panel.dataset.backgroundTone = background?.tone || '';
        if (background?.css) this.panel.style.setProperty('--page-background', background.css);
        else this.panel.style.removeProperty('--page-background');
        this.clock.textContent = this.settings.clockMode === 'device' ? new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : this.rpTime.match(/\d{1,2}:\d{2}/)?.[0] || 'RP';
        if (this.statusBar?.dataset) {
            const ambient = this.computeAmbientStatus(state);
            this.statusBar.dataset.battery = ambient.battery;
            this.statusBar.dataset.signal = String(ambient.signal);
            this.ccButton?.setAttribute?.('title', `控制中心 · 信号 ${ambient.signal}/4 · 电量 ${ambient.level}%`);
        }
        const inApp = !['home', 'lock'].includes(this.view);
        const classicTop = this.settings?.classicTopBar === true;
        const typingActor = this.activeChatTypingActor?.(state);
        const typingLabel = typingActor
            ? (state?.thread?.members?.length > 2 ? `${typingActor.name} 正在输入…` : '对方正在输入…')
            : '';
        const header = typingLabel || (this.view === 'settings' && this.settingsSection ? this.settingsSection : this.view === 'characterPhone' ? this.characterPhone.title : this.view === 'chat' ? (state?.thread ? `${state.thread.name}${state.thread.id.startsWith('group:') ? `（${state.thread.members.length}）` : ''}` : '会话') : APPS[this.view]?.[0] || '');
        const navChatKey = this.view === 'chat' && state?.thread ? JSON.stringify([state.scope, state.thread.id, !!typingActor, !!this.chatTyping]) : null;
        const reuseNav = navChatKey && navChatKey === this.navChatKey && this.nav.childElementCount === 3;
        this.navChatKey = navChatKey;
        if (reuseNav) {
            const title = this.nav.querySelector('.nav-title');
            if (title.textContent !== header) title.textContent = header;
            title.classList.toggle('is-typing', !!typingActor);
        }
        if (games.isGame(this.view)) {
            this.nav.hidden = false;
            this.gamePage ||= games.mount(this, this.view, this.gameDetail);
            this.gamePage.nav();
        } else if (!inApp && !classicTop) {
            this.nav.hidden = true;
            this.nav.replaceChildren();
        } else if (!reuseHome && !reuseNav) {
            this.nav.hidden = false;
            const back = inApp ? this.iconButton('back', '返回', () => this.view === 'characterPhone' ? this.characterPhone.back() : this.view === 'settings' && this.settingsSection ? this.backSettings() : this.navigate(this.view === 'chat' ? 'messages' : 'home')) : this.iconButton('lock', this.view === 'lock' ? '解锁' : '锁屏', () => this.navigate(this.view === 'lock' ? 'home' : 'lock'));
            const titleNode = this.el('span', `nav-title${typingActor ? ' is-typing' : ''}`, inApp ? header : '');
            const chatActions = this.view === 'chat'
                ? this.el('div', 'nav-actions',
                    this.chatTyping && this.chatTyping.scope === state?.scope && this.chatTyping.thread === state?.thread?.id
                        ? this.iconButton('close', '取消当前任务', () => this.action('cancel'), 'nav-cancel-typing')
                        : this.iconButton('spark', '请求角色回复', () => this.action('reply', { actor: this.actors.get(this.thread) || '' })),
                    this.iconButton('more', '更多会话操作', () => this.chatMenu?.()))
                : this.el('div', 'nav-actions',
                    this.view === 'messages' && state ? this.iconButton('add', '添加联系人或发起聊天', () => this.inboxMenu(state)) : null,
                    this.view === 'contacts' && state ? this.iconButton('add', '新增联系人', () => this.contactEditor()) : null,
                    this.view === 'moments' && state ? this.iconButton('camera', '发布动态', () => this.postEditor(state)) : null,
                    !inApp && this.view === 'home' ? this.iconButton('spark', '一键更新手机', () => this.batchPhoneEditor(this.state)) : null,
                    classicTop && inApp ? this.iconButton('palette', '更换本页背景', () => this.backgroundEditor(state, { type: 'page', page: this.view })) : null,
                    classicTop ? this.iconButton('close', '最小化手机', () => this.minimize()) : null);
            this.nav.replaceChildren(back, titleNode, chatActions);
        }
        let node;
        if (this.gamePage) node = this.gamePage.node;
        else if (this.view === 'home') node = reuseHome ? this.updateHomeView(this.content.firstElementChild, state) : this.homeView(state);
        else if (this.view === 'music') { node = this.musicApp.root; this.musicApp.setActive(true); }
        else if (this.view === 'lock') node = this.lockView();
        else if (this.view === 'settings') node = this.settingsView(state);
        else if (!state) node = this.el('div', 'empty', '先在酒馆选择角色和聊天。');
        else if (this.view === 'wallet') node = this.wechatMeView(state);
        else if (this.view === 'coupleSpace') node = this.coupleSpaceView(state);
        else if (Object.hasOwn(LIFE_VIEWS, this.view)) node = LIFE_VIEWS[this.view](this,state);
        else if (this.view === 'characterPhone') node = this.characterPhone.render(state);
        else if (EXTRA_VIEWS[this.view] && this.settings.extraApps) node = EXTRA_VIEWS[this.view](this,state);
        else if (this.view === 'inSync' && this.settings.realLink) node = realView(this,state);
        else if (this.view === 'messages') node = this.inbox(state);
        else if (this.view === 'chat') node = this.chatView(state);
        else if (this.view === 'contacts') node = this.contacts(state);
        else if (this.view === 'album') node = this.albumView(state);
        else if (this.view === 'imagegen') node = this.cameraView(state);
        else if (this.view === 'browser') node = this.browserView(state);
        else if (PLATFORMS[this.view]) node = this.moments(state);
        else if (this.view === 'notifications') node = this.notifications(state);
        else node = this.debug(state);
        if (this.content.firstElementChild !== node || this.content.childElementCount !== 1) this.content.replaceChildren(node);
        if (this.view !== 'music') this.musicApp.setActive(false);
        // A host reply can arrive after keyboard dismissal without a final viewport event.
        if (this.windowZoom || this.keyboardLayout || this.hostKeyboard) this.bound();
        this.gamePage?.visibility();
        games.syncDesktop(this);
        if (this.view === 'home') { if (!reuseHome) this.restoreHomePage?.(); }
        else this.restoreHomePage = null;
        if (this.view === 'chat') {
            const scroll = this.content.querySelector('.bubbles') || this.content;
            const target = keepChatScroll ? prevTop + scroll.scrollHeight - prevHeight : scroll.scrollHeight;
            if (scroll.scrollTop !== Math.max(0, Math.min(target, scroll.scrollHeight - scroll.clientHeight))) scroll.scrollTop = target;
            this.rememberScroll = false;
        } else if (this.view === 'characterPhone' && this.characterPhone.thread) {
            const scroll = this.content.querySelector('.character-phone-bubbles');
            if (scroll) scroll.scrollTop = scroll.scrollHeight;
            this.content.scrollTop = 0;
        }
        else if (hub && state) {
            const bar = node.querySelector('.couple-space-tabs');
            const active = bar.querySelector('.is-active');
            bar.scrollLeft = active.offsetLeft - (bar.clientWidth - active.offsetWidth) / 2;
            if (sameView && sameHubTab) node.querySelector('.couple-space-body').scrollTop = prevTop;
        }
        else if (sameView && wechatScroll && node.classList.contains('wechat-tab-shell')) node.firstElementChild.scrollTop = prevTop;
        else if (sameView && lockScroll && prevTop) (node.querySelector('.lock-body') || this.content).scrollTop = prevTop;
        else this.content.scrollTop = sameView ? prevTop : 0;
        if(this.view==='album'&&sameView&&albumPosition){const scroll=this.content.querySelector('.album-scroll');if(scroll?.dataset.albumKey===albumPosition.key)scroll.scrollTop=albumPosition.top;}
        if (['x', 'douyin'].includes(this.view) && sameView) { const timeline = this.content.querySelector('.x-timeline, .douyin-reels'); if (timeline) timeline.scrollTop = prevXTop; }
        if (sameView && oldInput) {
            const input = [...this.content.querySelectorAll('[data-keep]')].find(item => item.dataset.keep === oldInput.key);
            if (input && input !== activeNode) {
                input.focus({ preventScroll: true });
                if (oldInput.start != null) input.setSelectionRange?.(oldInput.start, oldInput.end);
            }
        }
        if (this.content.firstElementChild?.classList?.contains('wechat-tab-shell') && !this.content.firstElementChild.firstElementChild?.navScrollBound) {
            const scroller = this.content.firstElementChild.firstElementChild;
            if (scroller?.addEventListener) {
                scroller.navScrollBound = true;
                scroller.addEventListener('scroll', () => this.syncNavScroll?.(), { passive: true });
            }
        }
        if (sameView) this.syncNavScroll?.();
        else this.nav?.classList?.remove('is-scrolled');
    }

    get rpTime() { return this.state?.rpTime ?? this.settings.rpTime ?? ''; }

    updateRpTime(value) {
        if (this.state) this.state.rpTime = value;
        if (this.settings.clockMode !== 'device') this.clock.textContent = value.match(/\d{1,2}:\d{2}/)?.[0] || 'RP';
        const status = this.content.querySelector('.rp-time-status');
        if (status) status.textContent = `当前剧情时间：${value || '尚未识别'}。读取正文的明确时间，不按设备时间推算；关闭自动读取可手动指定。`;
    }

    openLifeApp(key) {
        if (this.settings.lifeHub) this.coupleSpaceTab = key;
        this.navigate(this.settings.lifeHub ? 'coupleSpace' : key);
    }

    coupleSpaceView(state) {
        const tabs = [
            ['wishlist', '清单'],
            ['orders', '订单'],
            ['treehole', '树洞'],
            ['weather', '天气'],
            ['calendar', '日历'],
            ['notes', '冰箱贴'],
            ['sleep', '作息'],
            ['radar', '查岗'],
            ['fortune', '抽签'],
        ];
        if (!this.coupleSpaceTab || !tabs.some(([key]) => key === this.coupleSpaceTab)) this.coupleSpaceTab = 'wishlist';
        const active = this.coupleSpaceTab;
        const bar = this.el('nav', 'couple-space-tabs', ...tabs.map(([key, label]) => {
            const btn = this.button('', () => { this.coupleSpaceTab = key; this.render(this.state); }, `couple-space-tab${active === key ? ' is-active' : ''}`, label);
            btn.append(this.icon(key), this.el('span', '', label));
            return btn;
        }));
        let body;
        if (Object.hasOwn(LIFE_VIEWS, active)) body = LIFE_VIEWS[active](this, state);
        else if (EXTRA_VIEWS[active] && this.settings.extraApps) body = EXTRA_VIEWS[active](this, state);
        else if (EXTRA_APPS.includes(active)) {
            body = this.el('div', 'couple-space-unlock card',
                this.el('span', 'couple-space-unlock-icon', this.icon(active)),
                this.el('h3', '', `${APPS[active]?.[0] || active} 未开启`),
                this.small('开启“扩展生活应用”后即可在手帐空间内直接使用此模块。'),
                this.button('一键开启扩展生活应用', async () => {
                    const saved = await this.action('settingsAuto', { extraApps: true });
                    if (saved && this.view === 'coupleSpace') this.render(this.state);
                }, 'primary')
            );
        } else {
            body = this.el('p', 'empty', '暂不可用');
        }
        const content = this.el('div', 'couple-space-body', body);
        content.dataset.tab = active;
        return this.el('div', 'couple-space-view', bar, content);
    }

    lockView() {
        const device = this.settings.clockMode === 'device';
        const now = new Date();
        const time = device ? now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : this.rpTime.match(/\d{1,2}:\d{2}/)?.[0] || '—:—';
        const date = device ? now.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }) : this.rpTime.replace(/\d{1,2}:\d{2}/, '').trim() || 'RP 时间尚未设定';
        const notifications = notificationRows(this.state?.rows || [], this.state?.prefs, PLAYER);
        const rows = notifications.slice(0, 3);
        const widgets = this.el('div', 'lock-widgets');
        const weather = this.state?.weather;
        if (weather) widgets.append(this.button([weather.location, weather.condition, weather.temp].filter(Boolean).join(' · '), () => this.openLifeApp('weather'), 'lock-weather-pill'));
        if (this.settings.extraApps) {
            const note = extraItems(this.state?.prefs?.extra, 'notes', this.state?.trail).find(n => n.pinned);
            if (note) widgets.append(this.button(`${note.author}：${note.text.slice(0, 44)}`, () => this.openLifeApp('notes'), 'lock-widget-card'));
            widgets.append(this.el('div', 'lock-quick-row', ...['fortune', 'radar', 'hotsearch'].map(key => this.button(APPS[key][0], () => this.navigate(key), 'lock-shortcut-pill'))));
        }
        // Frosted-glass Music Player Card when a track is loaded
        const music = this.musicIsland?.readCurrent?.();
        let musicCard = null;
        if (music && (music.loaded || music.title)) {
            const elapsed = this.musicIsland?.estimatedTime?.() ?? music.currentTime ?? 0;
            const duration = music.duration || 0;
            const pct = duration > 0 ? Math.max(0, Math.min(100, (elapsed / duration) * 100)) : 0;
            const coverUrl = safeUrl(music.cover || music.artwork || '');
            const art = coverUrl ? this.el('img', 'lock-music-cover') : this.el('span', 'lock-music-cover is-fallback', this.icon('music'));
            if (coverUrl) { art.src = coverUrl; art.alt = music.title || '封面'; }
            const runMusic = async cmd => {
                await this.musicIsland.call(cmd);
                if (musicCard.isConnected && this.visible && this.view === 'lock') this.render(this.state);
            };
            const openMusic = this.button('', () => this.navigate('music'), 'lock-music-meta', '打开音乐播放器');
            openMusic.append(art, this.el('span', 'lock-music-copy', this.el('strong', '', music.title || 'Selene 音乐'), this.el('small', '', music.artist || (music.playing ? '正在播放' : '已暂停'))));
            const bar = this.el('div', 'lock-music-progress', this.el('span', 'lock-music-progress-fill'));
            bar.firstElementChild.style.width = `${pct.toFixed(1)}%`;
            const controls = this.el('div', 'lock-music-controls',
                this.iconButton('previous', '上一首', () => runMusic('previousTrack')),
                this.iconButton(music.playing ? 'pause' : 'play', music.playing ? '暂停' : '播放', () => runMusic('togglePlayback'), 'is-main'),
                this.iconButton('next', '下一首', () => runMusic('nextTrack'))
            );
            musicCard = this.el('section', 'lock-music-card', openMusic, bar, controls);
        }
        // Lock-screen Live Activities: ongoing orders, active focus timer, countdowns
        const liveStack = this.el('div', 'lock-live-stack');
        if (this.state) {
            const life = this.state.life || cleanLife(this.state.prefs?.life);
            const activeOrders = lifeItems(life, 'orders', this.state.trail).filter(item => !['已送达', '已签收', '已使用', '已完成', '已取消'].includes(item.status)).slice(0, 2);
            for (const order of activeOrders) {
                const steps = (ORDER_STATES[order.category] || []).filter(s => !['已取消', '状态未知'].includes(s));
                const idx = Math.max(0, steps.indexOf(order.status));
                const pct = steps.length > 1 ? Math.round((idx / (steps.length - 1)) * 100) : 50;
                const card = this.button('', () => this.openLifeApp('orders'), 'lock-live-card', `查看${order.title}`);
                const meter = this.el('span', 'lock-live-bar', this.el('i', ''));
                meter.firstElementChild.style.width = `${Math.max(12, pct)}%`;
                card.append(
                    this.el('span', 'lock-live-top', this.el('span', 'lock-live-badge', ORDER_CATEGORIES[order.category] || '订单'), this.el('small', '', order.status)),
                    this.el('strong', 'lock-live-title', order.title),
                    meter
                );
                liveStack.append(card);
            }
            const focus = this.settings.realLink && extraItems(this.state.prefs?.extra, 'real', this.state.trail).find(item => item.type === 'focus' && !item.endedAt);
            if (focus) {
                const elapsedMin = Math.max(0, Math.floor((Date.now() - focus.startedAt) / 60000));
                const rem = Math.max(0, focus.minutes - elapsedMin);
                const pct = focus.minutes > 0 ? Math.min(100, Math.round((elapsedMin / focus.minutes) * 100)) : 0;
                const card = this.button('', () => this.navigate('inSync'), 'lock-live-card is-focus', '查看专注倒计时');
                const meter = this.el('span', 'lock-live-bar', this.el('i', ''));
                meter.firstElementChild.style.width = `${Math.max(8, pct)}%`;
                card.append(
                    this.el('span', 'lock-live-top', this.el('span', 'lock-live-badge', '一起专注'), this.el('small', '', rem ? `剩余 ${rem} 分钟` : '即将完成')),
                    this.el('strong', 'lock-live-title', `${focus.title || '专注时光'}${focus.withName ? ` · ${focus.withName}` : ''}`),
                    meter
                );
                liveStack.append(card);
            }
            const countdown = this.settings.homeWidgets.find(w => w.type === 'countdown');
            if (countdown) {
                const info = wishCountdown(countdown, this.state);
                const card = this.button('', () => this.openLifeApp('wishlist'), 'lock-live-card is-countdown', info.title);
                card.append(
                    this.el('span', 'lock-live-top', this.el('span', 'lock-live-badge', '倒数日'), this.el('small', '', info.main)),
                    this.el('strong', 'lock-live-title', info.title)
                );
                liveStack.append(card);
            }
        }
        const lunar = this.panel.dataset.skin.startsWith('lunar');
        const clock = this.el('div', 'lock-clock', this.el('p', '', date), this.el('h1', '', time), this.el('small', '', device ? '设备时钟' : '剧情时间'));
        const list = lunar && !rows.length ? null : this.el('div', 'lock-notifications', this.el('div', 'lock-notifications-heading', this.el('h2', '', '通知中心'), this.clearNotificationsButton(notifications)), ...rows.map(row => {
                const button = this.button('', () => this.navigate(['message', 'call'].includes(row.kind) ? 'chat' : row.thread, ['message', 'call'].includes(row.kind) ? row.thread : null), 'lock-notification');
                button.append(this.el('span', 'notification-icon', this.icon(row.kind === 'message' ? 'messages' : row.kind === 'call' ? 'phoneCalls' : 'notifications')), this.el('span', 'list-info', this.el('strong', '', row.speaker), this.el('small', '', row.text)));
                return button;
            }), rows.length ? null : this.el('p', 'lock-empty', '暂无新通知'));
        const unlock = this.button('上滑解锁', () => this.navigate('home'), 'unlock', '上滑或轻触解锁');
        this.bindUnlockSwipe(unlock);
        const parts = [clock, widgets.childElementCount ? widgets : null, musicCard, liveStack.childElementCount ? liveStack : null, list];
        const body = this.el('div', 'lock-body' + (lunar ? ' lunar-lock-body' : '') + (list ? ' has-notices' : ''), ...parts);
        return this.el('div', 'lock-screen', body, unlock);
    }

    heading(title, caption, controls = null) {
        return this.el('div', 'page-heading', this.el('div', 'page-heading-copy', caption ? this.el('span', 'eyebrow', caption) : null, this.el('h1', '', title)), controls);
    }

    section(title, ...children) { return this.el('section', 'card', title ? this.el('h3', '', title) : null, ...children); }
    small(text) { return this.el('p', 'small', text); }

    backgroundPages(state) {
        const pages = this.el('div', 'background-page-list');
        const colors = { home: 'blush', lock: 'dusk', messages: 'sage', chat: 'sage', contacts: 'mist', moments: 'sage', redbook: 'blush', douyin: 'dusk', weibo: 'blush', forum: 'mist', x: 'dusk', wallet:'sage', wishlist:'blush', orders:'pearl', weather:'mist', treehole:'dusk', phoneCalls:'sage', album: 'pearl', imagegen: 'mist', notifications: 'blush', settings: 'pearl', debug: 'mist' };
        const icons = { home: 'launcher', lock: 'lock', chat: 'messages' };
        let customized = 0;
        for (const [page, name] of Object.entries(PAGES)) {
            const config = this.settings.pageBackgrounds?.[page] || { preset: 'default' };
            const custom = config.preset !== 'default'; if (custom) customized++;
            const preview = this.el('span', 'background-page-preview', this.icon(config.preset === 'image' ? 'photo' : icons[page] || page));
            const style = backgroundStyle(config.preset === 'default' || config.preset === 'image' ? { preset: colors[page] } : config);
            preview.style.background = style?.css || 'var(--surface)';
            if (style?.tone === 'dark') preview.classList.add('dark');
            const row = this.button('', () => this.backgroundEditor(state, { type: 'page', page }), `background-page-row ${custom ? 'is-custom' : ''}`, `更换${name}背景`);
            row.dataset.search = name;
            row.append(preview, this.el('span', 'background-page-info', this.el('strong', '', name), this.el('small', '', BACKGROUNDS[config.preset] || '应用默认')));
            pages.append(row);
        }
        const search = this.input('search', '', '查找页面'); search.setAttribute('aria-label', '查找背景页面');
        search.oninput = () => { for (const row of pages.children) row.hidden = !row.dataset.search.includes(search.value.trim()); };
        const details = this.el('details', 'background-pages', this.el('summary', '', this.el('span', 'background-pages-title', this.icon('palette'), '页面背景'),
            this.el('small', '', customized ? `${customized} 个已自定义` : '分别设置'), this.icon('right')),
            this.el('div', 'background-pages-body', this.el('label', 'background-pages-search', this.icon('search'), search), pages));
        return details;
    }

    backgroundEditor(state, target) {
        const current = target.type === 'chat' ? state?.prefs?.chatBackgrounds?.[target.thread] : this.settings.pageBackgrounds?.[target.page];
        const config = current || { preset: 'default', image: '', shade: 60, tone: 'light' };
        const preset = this.select(Object.entries(BACKGROUNDS), config.preset);
        const image = this.input('url', config.image?.startsWith('asset:') ? '' : config.image || '', config.image?.startsWith('asset:') ? '已保存本地图片，可上传替换' : 'https://… 图片地址');
        const file = this.input('file', ''); file.accept = 'image/png,image/jpeg,image/webp,image/gif';
        const shade = this.input('range', config.shade ?? 60); shade.min = '0'; shade.max = '90';
        const tone = this.select([['light', '浅色文字区'], ['dark', '深色文字区']], config.tone || 'light');
        const preview = this.el('div', 'background-preview', this.el('span', '', '背景预览'), this.el('strong', '', target.type === 'chat' ? state.thread.name : PAGES[target.page]));
        let temporary;
        const values = () => ({ preset: preset.value, image: image.value || config.image || '', shade: Number(shade.value), tone: tone.value });
        const update = () => {
            try { preview.style.background = temporary && preset.value === 'image' ? `linear-gradient(rgb(255 255 255 / ${Number(shade.value) / 100}),rgb(255 255 255 / ${Number(shade.value) / 100})),url(${JSON.stringify(temporary)}) center/cover` : backgroundStyle(values())?.css || (config.image?.startsWith('asset:') ? state?.background?.css : '') || 'var(--surface)'; } catch { preview.style.background = 'var(--surface)'; }
            preview.style.backgroundSize = 'cover'; preview.style.color = tone.value === 'dark' ? '#fff' : '#182139';
        };
        preset.onchange = update; shade.oninput = update; tone.onchange = update;
        image.oninput = () => { preset.value = 'image'; update(); };
        file.onchange = () => { if (temporary) this.host.URL.revokeObjectURL(temporary); temporary = file.files[0] ? this.host.URL.createObjectURL(file.files[0]) : ''; preset.value = 'image'; update(); };
        const goBack = () => { if (target.type === 'chat') this.chatMenu?.(); else this.closeDialog(); };
        const save = this.button('保存背景', async () => {
            save.disabled = true;
            const ok = await this.action('background', { target, config: values(), file: preset.value === 'image' ? file.files[0] : undefined });
            if (ok) goBack(); else save.disabled = false;
        }, 'wechat-primary');
        this.fullPage(target.type === 'chat' ? '聊天背景' : PAGES[target.page] + '背景', this.el('div', 'wechat-page-body form profile-editor', preview,
            this.el('label', 'field', '背景样式', preset), this.el('label', 'field', '图片地址', image), this.el('label', 'field', '上传本地图片', file),
            this.small('静态原图最大 20 MiB，上传时自动适量压缩。'), this.el('label', 'field', '文字区配色', tone), this.el('label', 'field', '遮罩浓度', shade), save,
            this.button('恢复默认', async () => { if (await this.action('background', { target, config: { preset: 'default' } })) goBack(); }, 'outline')), null, goBack);
        this.dialogCleanup = () => { if (temporary) this.host.URL.revokeObjectURL(temporary); };
        update();
    }

    recordCall() {
        const text = this.el('textarea'); text.rows = 3; text.placeholder = '记录已经发生的通话内容';
        this.dialog('记录实际通话', this.el('div', 'form', this.small('仅记录剧情中实际发生的通话，不拨打真实电话。'), text), () => this.action('call', { text: text.value, payload: { components: [{ type: 'call', fields: {}, text: text.value }] } }));
    }

    socialCover(post, platform, index = 0) {
        const media = post.payload?.media?.[0];
        const generated = this.state?.albumRows?.find(row => row.sourceId === post.id && row.generated && row.index === index);
        const source = photoSource(media?.displayUrl || generated?.url || visualUrl(media));
        const cover = this.el('div', `social-cover cover-${platform}`);
        if (source && isVisual(media)) { const image = this.el('img'); image.src = source; image.alt = media.text || post.payload?.title || '图片'; image.loading = 'lazy'; cover.append(image); }
        else cover.append(this.appIcon(platform), this.el('span', '', media?.text || post.payload?.title || post.text), this.el('small', '', media?.type === 's-video' ? '视频画面描述' : '图文记录'));
        return cover;
    }

    resourcePanel(target, manager) {
        const book = this.select([['', '请选择已有世界书'], ...target.allBooks.map(name => [name, name])], target.book);
        const report = this.el('div', 'form', this.small('选择目标后检查状态。世界书可能被其他角色共享；修改也会影响使用同一本书的角色。'));
        const run = async (kind, mode, confirmed = false) => {
            try {
                const selected = { ...target, book: book.value };
                const result = await manager.run(selected, kind, mode, confirmed);
            report.replaceChildren(...result.statuses.map(item => this.small(`${item.name}：${item.status}`)));
                if (result.confirm) {
                    report.append(this.small(`以下资源原先由用户安装或已修改：${result.protectedNames.join('、')}。`),
                        this.button(`确认${mode === 'delete' ? '删除' : '更新'}上述资源`, () => run(kind, mode, true), 'outline danger'));
                    return false;
                }
                if (result.saved) report.append(this.small('已保存并通过服务器回读验证。'));
                return true;
            } catch (error) { report.replaceChildren(this.small(error.message)); return false; }
        };
        const controls = (kind, caption) => this.section(caption, this.el('div', 'actions', ...[['install', '一键导入'], ['delete', '一键删除']].map(([mode, title]) => this.button(title, () => run(kind, mode), mode === 'delete' ? 'outline danger' : 'outline'))),
            this.el('div', 'actions', this.button('检查安装状态', () => run(kind, 'check'), 'link'), this.button('更新资源', () => run(kind, 'update'), 'link')));
        return this.el('div', 'form linkage', this.small(`当前角色：${target.cardName}`),
            this.el('label', 'field', '目标世界书（优先角色主世界书）', book), target.books.length ? null : this.small('当前角色没有绑定世界书；可选择已有书导入，再手动绑定。不会新建或全局启用。'),
            this.el('div', 'resource-inventory', ...[['线上丨社交美化', 327], ['IM丨线上规则', 326], ['IM丨表情包', 325]].map(([name, order]) => this.el('div', '', this.el('span', 'green-dot'), this.el('span', '', name), this.el('small', '', String(order))))),
            controls('world', '当前角色世界书'), controls('regex', '角色局部正则 · iMessage'), controls('social', '角色局部正则 · 社交动态'), controls('hide', '交接隐藏正则 · 仅显示'),
            this.el('div', 'actions', this.button('一键安装全部联动资源', async () => { for (const kind of ['world', 'regex', 'social']) if (!await run(kind, 'update', true)) break; }, 'primary'),
                this.button('一键删除全部联动资源', async () => {
                    try {
                        const selected = { ...target, book: book.value };
                        const plans = [];
                        for (const kind of ['world', 'regex', 'social']) plans.push(await manager.run(selected, kind, 'delete', false, true));
                        report.replaceChildren(this.small('将删除以下联动资源，其他条目保留：'), ...plans.flatMap(plan => plan.statuses).filter(item => item.status !== '未安装').map(item => this.small(`${item.name} · ${item.status}`)),
                            ...plans.flatMap(plan => plan.protectedNames).map(name => this.small(`需确认的手动安装或修改：${name}`)),
                            this.button('确认删除以上全部资源', async () => { for (const kind of ['world', 'regex', 'social']) if (!await run(kind, 'delete', true)) break; }, 'outline danger'));
                    } catch (error) { report.replaceChildren(this.small(error.message)); }
                }, 'outline')), report);
    }

    settingsGroup(title, caption, icon, ...children) {
        const row = this.button('', () => {
            if(title==='生图设置'){this.imageSettingsPanel();return;}
            this.settingsDirectoryTop = this.content.scrollTop;
            this.settingsSection = title;
            this.render(this.state);
        }, 'settings-row', title);
        row.append(this.el('span', 'settings-icon', this.icon(icon)),
            this.el('span', 'settings-label', this.el('strong', '', title), this.el('small', '', caption)), this.icon('right'));
        const body = this.el('div', 'settings-body', ...children);
        body.hidden = true;
        const group = this.el('section', 'card settings-group', row, body);
        group.dataset.icon = icon; group.dataset.title = title;
        return group;
    }

    async backSettings() {
        await this.flushAutosaves();
        if (this.view !== 'settings') return;
        this.settingsSection = '';
        this.render(this.state);
        this.content.scrollTop = this.settingsDirectoryTop;
    }

    updateCloudStatus(status) {
        if (this.state) this.state.cloudStatus = status;
        const group = [...this.content.querySelectorAll('.settings-group')].find(node => node.dataset.title === '数据同步');
        const caption = this.content.querySelector('.settings-detail-description[data-cloud-status]') || group?.querySelector('.settings-label small');
        if (caption) caption.textContent = status;
    }

    flushAutosaves() {
        return Promise.all([...(this.autosaves || [])].map(save => save()));
    }

    autoSettings(root, entries, action) {
        const status = this.el('small', 'settings-save-status', '更改自动保存');
        status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
        const pending = new Map(); let timer; let revision = 0;
        const flush = () => {
            this.host.clearTimeout(timer);
            if (!pending.size) return this.settingsWrites || Promise.resolve(true);
            const patch = Object.assign({}, ...pending.values()); pending.clear();
            const savedRevision = revision;
            status.textContent = '正在保存…';
            this.settingsWrites = (this.settingsWrites || Promise.resolve()).then(() => action(patch)).then(ok => {
                if (revision === savedRevision) status.textContent = ok ? '已自动保存' : '保存失败，请修改后重试';
                return ok;
            }).catch(() => { status.textContent = '保存失败，请修改后重试'; return false; });
            return this.settingsWrites;
        };
        this.autosaves ??= new Set();
        // Flush before a control or page is removed; discard stale form closures.
        for (const save of this.autosaves) if (!save.root.isConnected) { save(); this.autosaves.delete(save); }
        flush.root = root; this.autosaves.add(flush);
        for (const [node, values] of entries) {
            const changed = immediate => {
                pending.set(node, values()); revision++; status.textContent = '等待保存…';
                this.host.clearTimeout(timer);
                if (immediate) flush(); else timer = this.host.setTimeout(flush, 500);
            };
            node.addEventListener('input', event => { if (!event.isComposing) changed(node.matches('select, [type=checkbox]')); });
            node.addEventListener('change', () => changed(true));
        }
        return { status, flush };
    }

    wechatTabBar(state, activeTab) {
        const unread = state?.threads?.reduce((total, thread) => total + (thread.unread || 0), 0) || 0;
        const tabs = [
            ['messages', 'messages', '消息'],
            ['contacts', 'contacts', '通讯录'],
            ['moments', 'moments', '朋友圈'],
            ['wallet', 'user', '我'],
        ];
        const bar = this.el('nav', 'wechat-tabbar');
        bar.setAttribute('aria-label', '微信导航');
        for (const [key, iconName, labelText] of tabs) {
            const btn = this.button('', () => { if (this.view !== key) this.navigate(key); }, `wechat-tab-item${activeTab === key ? ' active' : ''}`, labelText);
            btn.setAttribute('aria-current', activeTab === key ? 'page' : 'false');
            const badge = key === 'messages' && unread ? this.el('span', 'badge', unread > 99 ? '99+' : String(unread)) : null;
            btn.append(this.el('span', 'wechat-tab-icon', this.icon(iconName), badge), this.el('span', '', labelText));
            bar.append(btn);
        }
        return bar;
    }

    wechatMeView(state) {
        const persona = state?.people?.find(person => person.id === PLAYER) || { id: PLAYER, name: state?.context?.name1 || '我', avatar: this.settings.userAvatar };
        const bioLine = this.settings.wechatBio || (this.settings.patSuffixes?.[PLAYER] ? `拍一拍：${this.settings.patSuffixes[PLAYER]}` : '轻点设置头像、封面与个性签名');
        const meCard = this.el('section', 'wechat-me-card',
            this.button('', () => this.avatarEditor(persona), 'wechat-me-profile', '编辑头像与拍一拍', ),
            this.el('div', 'wechat-me-shortcuts',
                this.button('封面与签名', () => this.momentsProfileEditor(), 'outline'),
                this.button('拍一拍', () => this.patSuffixEditor(state, PLAYER), 'outline'),
                this.button('待入正文', () => this.openOutbox(), 'outline')
            ));
        meCard.firstElementChild.append(this.avatar(persona, 'large'), this.el('div', 'wechat-me-info', this.el('strong', '', persona.name), this.el('small', '', bioLine)), this.icon('right'));
        const walletNode = LIFE_VIEWS.wallet(this, state);
        walletNode.prepend(meCard);
        return this.el('div', 'wechat-tab-shell', walletNode, this.wechatTabBar(state, 'wallet'));
    }

    momentsProfileEditor() {
        const currentCover = this.settings.momentsCover || '';
        const isPreset = Object.hasOwn(MOMENTS_COVER_PRESETS, currentCover);
        const bio = this.input('text', this.settings.wechatBio || '', '写一句个性签名，展示在“我”和朋友圈顶部');
        bio.maxLength = 80; bio.setAttribute('aria-label', '个性签名');
        const preset = this.select([
            ...Object.entries(MOMENTS_COVER_PRESETS).map(([key, [labelText]]) => [key, labelText]),
            ['custom', '自定义图片链接 / 上传'],
        ], isPreset ? currentCover : 'custom');
        preset.setAttribute('aria-label', '朋友圈封面样式');
        const image = this.input('url', isPreset ? '' : safeUrl(currentCover), '粘贴封面图片链接');
        image.setAttribute('aria-label', '朋友圈封面图片链接');
        const file = this.input('file', '');
        file.accept = 'image/png,image/jpeg,image/webp,image/gif';
        file.setAttribute('aria-label', '上传朋友圈封面图片');
        const range = this.select(Object.entries(MOMENTS_RANGE_LABELS), this.settings.momentsRange || 'all');
        range.setAttribute('aria-label', '朋友圈可见范围展示');
        const customBox = this.el('div', 'form', this.el('label', 'field', '图片链接', image), this.el('label', 'widget-upload', this.icon('photo'), '选择封面图片', file));
        const syncCustom = () => { customBox.hidden = preset.value !== 'custom'; };
        preset.onchange = syncCustom;
        file.onchange = () => { if (file.files[0]) { image.value = ''; preset.value = 'custom'; syncCustom(); } };
        syncCustom();
        const error = this.el('p', 'editor-error');
        const save = this.button('保存', async () => {
            save.disabled = true;
            try {
                let momentsCover = preset.value === 'custom' ? currentCover : preset.value;
                if (preset.value === 'custom') {
                    if (file.files[0]) {
                        momentsCover = (await uploadImage(this.host, file.files[0], { maxDimension: 960, targetBytes: 240 * 1024 })).data;
                    } else if (image.value.trim()) {
                        const validUrl = safeUrl(image.value.trim());
                        if (!validUrl) { error.textContent = '请填写有效的 HTTP(S) 图片链接或上传本地图片。'; save.disabled = false; return; }
                        momentsCover = validUrl;
                    } else if (isPreset) {
                        momentsCover = '';
                    }
                }
                if (await this.action('settings', { wechatBio: bio.value.trim(), momentsCover, momentsRange: range.value })) {
                    this.closeDialog();
                }
            } catch (failure) {
                error.textContent = failure.message;
            } finally {
                save.disabled = false;
            }
        }, 'primary');
        this.dialog('朋友圈封面与签名', this.el('div', 'form',
            this.el('label', 'field', '个性签名', bio),
            this.el('label', 'field', '封面样式', preset),
            customBox,
            this.el('label', 'field', '可见范围氛围', range),
            error,
            save));
    }

    patSuffixEditor(state, personId = PLAYER) {
        const person = state?.people?.find(item => item.id === personId) || { id: personId, name: personId === PLAYER ? '我' : '对方' };
        const current = this.settings.patSuffixes?.[person.id] || (person.id !== PLAYER ? this.settings.patSuffixes?.[person.name] : '') || '';
        const input = this.input('text', current, '留空为默认无后缀，或填如：的脑袋');
        input.maxLength = 30;
        input.setAttribute('aria-label', '拍一拍后缀');
        const preview = this.small('');
        const update = () => {
            const val = input.value.trim();
            preview.textContent = person.id === PLAYER
                ? `预览：你拍了拍自己${val}`
                : `预览：你拍了拍“${contactName(person, this.settings) || person.name}”${val}`;
        };
        input.oninput = update;
        update();
        this.dialog(`${person.id === PLAYER ? '我的' : person.name + '的'}拍一拍`, this.el('div', 'form',
            this.el('label', 'field', '自定义后缀（留空＝无后缀）', input),
            preview,
            this.button('保存', async () => {
                if (await this.action('setPatSuffix', { person: person.id, suffix: input.value })) this.closeDialog();
            }, 'primary'),
            this.button('恢复默认（无后缀）', async () => {
                if (await this.action('setPatSuffix', { person: person.id, suffix: '' })) this.closeDialog();
            }, 'outline')));
    }

    async openOutbox() {
        const state = this.state;
        if (!state) { this.notice('请先在酒馆选择角色和聊天。', true); return; }
        const body = this.el('div', 'wechat-page-body form outbox-page', this.small('正在汇总待入正文内容…'));
        this.fullPage('待入正文待发篮', body);
        const opened = this.pop;
        const data = await this.action('inspectOutbox');
        if (this.pop !== opened || !data) { if (this.pop === opened) body.replaceChildren(this.small('未能读取待发篮，请重试。')); return; }
        const total = data.chats.length + data.social.length + data.reveals.length + data.lifeNotes.length;
        const totalChars = Number(data.totalChars || 0);
        const syncCap = Number(data.syncChars || 5200);
        const estTokens = Math.ceil(totalChars * 0.65);
        const lifeChars = Number(data.lifeChars || 0);
        const lifeIncluded = Number(data.lifeIncludedCount || 0);
        const mode = this.select([['auto', '自动带进正文'], ['manual', '每次手动安排'], ['pause', '暂停，先存着'], ['off', '关闭']], data.syncMode || 'auto');
        mode.onchange = async () => { await this.action('settingsAuto', { sync: mode.value }); this.openOutbox(); };
        const budgetNote = this.small(`预计注入约 ${totalChars} 字（≈ ${estTokens} Token，常规消息上限 ${syncCap} 字）${data.lifeNotes.length ? ` · 选入正文 ${lifeIncluded}/3 条（${lifeChars}/600 字）` : ''}`);
        const previewBox = data.previewText ? this.el('details', 'sheet-advanced', this.el('summary', '', '预览下次带入的内容（发送时重新核对剧情和批次）'), (() => { const ta = this.el('textarea'); ta.readOnly = true; ta.rows = 6; ta.value = data.previewText; return ta; })()) : null;
        const headerCard = this.el('section', 'card outbox-summary-card',
            this.el('div', 'outbox-summary-top', this.el('strong', '', total ? `共 ${total} 项待带入` : '待发篮是空的'), this.el('small', '', data.armed ? '已安排下轮发送' : '')),
            budgetNote,
            previewBox,
            this.el('label', 'field', '同步方式', mode),
            data.syncMode === 'manual' ? this.button(data.armed ? '已安排下一条正文带上' : '安排下一条正文带上', async () => { await this.action('arm'); this.openOutbox(); }, 'primary') : null
        );
        const makeGroup = (title, items, renderItem, clearAction = null) => {
            if (!items.length) return null;
            return this.el('section', 'card outbox-group',
                this.el('div', 'outbox-group-head', this.el('strong', '', `${title}（${items.length}）`), clearAction ? this.button('全部清空', clearAction, 'link danger') : null),
                ...items.map(renderItem));
        };
        const groups = [
            makeGroup('聊天与通话', data.chats, row => this.el('div', 'outbox-row',
                this.el('div', 'list-info', this.el('strong', '', row.speaker || '消息'), this.el('small', '', row.text)),
                this.button('仅留手机', async () => { if (await this.action('toggleSync', { id: row.id })) this.openOutbox(); }, 'link'))),
            makeGroup('社交动态与评论', data.social, row => this.el('div', 'outbox-row',
                this.el('div', 'list-info', this.el('strong', '', `${PLATFORMS[row.thread] || row.thread} · ${row.speaker}`), this.el('small', '', row.text)),
                this.button('不带入', async () => { if (await this.action('toggleSync', { id: row.id })) this.openOutbox(); }, 'link'))),
            makeGroup('生活与扩展摘要', data.lifeNotes, item => this.el('div', 'outbox-row',
                this.el('div', 'list-info', this.el('strong', '', item.summary), this.el('small', '', `谁会知道：${item.audience.join('、')}`)),
                this.button('移除', async () => { if (await this.action('lifeQueue', { scope: state.scope, tail: state.trail.tail, operation: 'cancel', id: item.id })) this.openOutbox(); }, 'link danger')),
                async () => { if (await this.action('lifeQueue', { scope: state.scope, tail: state.trail.tail, operation: 'clear' })) this.openOutbox(); }),
            makeGroup('角色手机查阅', data.reveals, row => this.el('div', 'outbox-row',
                this.el('div', 'list-info', this.el('strong', '', row.text), this.el('small', '', '单次查阅资料')),
                this.button('取消', async () => { if (await this.action('cancelCharacterPhoneSync', { scope: state.scope, actor: row.speakerId })) this.openOutbox(); }, 'link danger'))),
        ].filter(Boolean);
        body.replaceChildren(headerCard, ...(groups.length ? groups : [this.el('p', 'empty', '目前没有待带入正文的新记录。')]));
    }

    inbox(state) {
        const search = this.el('input', 'search'); search.placeholder = '搜索会话或消息'; search.value = this.search; search.dataset.keep = 'search'; search.setAttribute('aria-label', '搜索会话或消息');
        search.oninput = () => { this.search = search.value; this.action('refresh'); };
        const matchedRows = new Set(state.rows.map(row => row.thread));
        const threads = state.threads.filter(thread => !this.search || matchedRows.has(thread.id) || thread.name.toLowerCase().includes(this.search.toLowerCase()));
        const list = this.el('div', 'list inbox-list');
        let activeSwipe = null;
        const shortTime = value => {
            const text = String(value || '').trim();
            const clock = text.match(/\d{1,2}:\d{2}/)?.[0];
            if (clock) return clock;
            const md = text.match(/(\d{1,2})月(\d{1,2})日/);
            return md ? `${md[1]}/${md[2]}` : '';
        };
        for (const thread of threads) {
            const pinned = !!thread.pinned || state.prefs.pins?.includes(thread.id);
            const hasUnread = (thread.unread || 0) > 0 || !!thread.mutedUnread;
            const group = state.groups?.find(item => item.id === thread.id);
            const peer = thread.members?.length === 2 && thread.members.includes(PLAYER) ? state.people.find(person => person.id !== PLAYER && thread.members.includes(person.id)) : null;
            const avatarWrap = this.el('span', 'inbox-avatar-wrap', this.avatar(peer || thread));
            if (thread.mutedUnread) avatarWrap.append(this.el('span', 'inbox-mute-dot'));
            const titleLine = this.el('strong', '', thread.name, pinned ? this.el('span', 'inbox-pin-tag', '置顶') : null);
            const previewText = `${thread.muted && thread.mutedUnread ? '[新消息] ' : ''}${thread.latest?.text || thread.source || '群聊'}`;
            const timeLabel = shortTime(thread.latest?.rpTime);
            const statusNode = !thread.muted && thread.unread
                ? this.el('span', 'unread', thread.unread > 99 ? '99+' : String(thread.unread))
                : thread.muted ? this.el('span', 'inbox-mute-mark', '🔕') : null;
            const meta = this.el('span', 'inbox-row-meta', timeLabel ? this.el('small', 'inbox-time', timeLabel) : null, statusNode);
            let suppressClick = false;
            const item = this.el('div', `inbox-swipe-item${pinned ? ' is-pinned' : ''}`);
            const setOpen = (open, width) => {
                item.classList.toggle('is-open', open);
                actions.inert = !open;
                item.style.setProperty('--reveal', open ? `${width}px` : '0px');
                if (open) {
                    item.style.setProperty('--actions-width', `${width}px`);
                    activeSwipe = closeSwipe;
                } else if (activeSwipe === closeSwipe) activeSwipe = null;
            };
            const closeSwipe = () => setOpen(false);
            item.addEventListener('click', event => {
                if (!suppressClick || !event.detail) return;
                event.preventDefault();
                event.stopPropagation();
            }, true);
            const button = this.button('', () => {
                if (activeSwipe) { activeSwipe(); return; }
                this.navigate('chat', thread.id);
            }, `list-row inbox-swipe-row${pinned ? ' is-pinned' : ''}`);
            button.append(avatarWrap, this.el('span', 'list-info', titleLine, this.el('small', '', previewText)), meta);
            const openQuickMenu = () => this.dialog(thread.name, this.el('div', 'form',
                this.button(pinned ? '取消置顶' : '置顶会话', () => { this.closeDialog(); this.action('pin', { threadId: thread.id }); }, 'outline'),
                this.button(hasUnread ? '标为已读' : '标为未读', () => { this.closeDialog(); this.action('markThreadRead', { threadId: thread.id, unread: !hasUnread }); }, 'outline'),
                this.button(thread.muted ? '关闭消息免打扰' : '开启消息免打扰', () => { this.closeDialog(); this.action('muteChat', { threadId: thread.id, enabled: !thread.muted }); }, 'outline'),
                (group || peer) ? this.button(group ? '删除群聊' : '删除联系人', () => this.removeConversation(state, group || peer, !!group), 'outline danger') : null));
            button.addEventListener('contextmenu', event => { event.preventDefault(); activeSwipe?.(); openQuickMenu(); });
            const actionButton = (kind, label, run) => this.button(label, () => {
                closeSwipe();
                run();
            }, 'swipe-btn ' + kind, label);
            const actions = this.el('div', 'inbox-swipe-actions',
                actionButton('pin', pinned ? '取消置顶' : '置顶', () => this.action('pin', { threadId: thread.id })),
                actionButton('unread-toggle', hasUnread ? '标为已读' : '标为未读', () => this.action('markThreadRead', { threadId: thread.id, unread: !hasUnread })),
                actionButton('mute', thread.muted ? '取消静音' : '免打扰', () => this.action('muteChat', { threadId: thread.id, enabled: !thread.muted })),
                (group || peer) ? actionButton('delete', '删除', () => this.removeConversation(state, group || peer, !!group)) : null);
            actions.inert = true;
            let drag = null;
            item.addEventListener('pointerdown', event => {
                if (event.button !== 0 || event.isPrimary === false) return;
                suppressClick = false;
                drag = { capture: event.target.closest('button') || item, id: event.pointerId, x: event.clientX, y: event.clientY, scale: this.displayScale || 1, open: activeSwipe === closeSwipe };
                drag.capture.setPointerCapture(event.pointerId);
            });
            item.addEventListener('pointermove', event => {
                if (drag?.id !== event.pointerId) return;
                const dx = (event.clientX - drag.x) / drag.scale;
                const dy = (event.clientY - drag.y) / drag.scale;
                if (!drag.width) {
                    if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
                    suppressClick = true;
                    if (Math.abs(dx) < Math.abs(dy) * 1.2 || (!drag.open && dx > 0)) { drag = null; return; }
                    if (activeSwipe && !drag.open) activeSwipe();
                    drag.width = actions.offsetWidth;
                    item.classList.add('is-dragging');
                }
                const reveal = Math.max(0, Math.min(drag.width, (drag.open ? drag.width : 0) - dx));
                item.style.setProperty('--reveal', `${reveal}px`);
            });
            const finishDrag = event => {
                if (drag?.id !== event.pointerId) return;
                if (event.type === 'lostpointercapture' && event.target !== drag.capture) return;
                const finished = drag;
                drag = null;
                if (!finished.width) return;
                item.classList.remove('is-dragging');
                const dx = (event.clientX - finished.x) / finished.scale;
                const threshold = Math.min(48, finished.width * .25);
                const open = event.type !== 'pointerup' ? finished.open : finished.open ? dx < threshold : dx < -threshold;
                setOpen(open, finished.width);
            };
            for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) item.addEventListener(type, finishDrag);
            item.append(button, actions);
            list.append(item);
        }
        if (!threads.length) list.append(this.el('p', 'empty', this.search ? '没有匹配的会话。' : '暂无联系人。'));
        const screen = this.el('div', 'screen inbox-screen', this.heading('消息', 'INBOX', this.iconButton('add', '添加联系人或发起聊天', () => this.inboxMenu(state))), this.el('label', 'search-box', this.icon('search'), search), list);
        screen.addEventListener('scroll', () => activeSwipe?.(), { passive: true });
        screen.addEventListener('click', event => {
            if (!event.target.closest('.inbox-swipe-item')) activeSwipe?.();
        });
        return this.el('div', 'wechat-tab-shell', screen, this.wechatTabBar(state, 'messages'));
    }

    inboxMenu(state) {
        const row = (iconName, title, desc, run) => {
            const btn = this.button('', () => { this.closeDialog(); run(); }, 'wechat-plus-item', title);
            btn.append(this.icon(iconName), this.el('span', 'wechat-plus-copy', this.el('strong', '', title), this.el('small', '', desc)));
            return btn;
        };
        this.dialog('快捷操作', this.el('div', 'wechat-plus-menu',
            row('messages', '发起群聊', '拉多位角色进同一个群', () => this.groupEditor(state)),
            row('add', '添加朋友', '手动新建一位联系人', () => this.contactEditor()),
            row('search', '扫描新角色', '从角色卡和故事里识别人物', () => this.contactScanner(state)),
            row('characterPhone', '角色与 NPC 会话', '查看角色和其他人的聊天', () => this.characterPhone.chatPicker(state))));
        this.pop?.classList?.add('wechat-plus-popover');
    }

    async contactScanner(state) {
        const anchor = { scope: state.scope, tail: state.trail.tail };
        const status = this.small('正在本地查找角色卡、世界书和近期正文中的人物…');
        status.setAttribute('role', 'status');
        const body = this.el('div', 'wechat-page-body group-picker contact-scanner', status);
        this.fullPage('扫描联系人', body, null, () => this.closeDialog());
        const opened = this.pop;
        const result = await this.action('scanContacts', anchor);
        if (this.pop !== opened) return;
        if (!result) { status.textContent = '扫描未完成，请返回当前聊天重试。'; return; }
        const { candidates, limited, loreFailed } = result;
        status.textContent = [loreFailed ? '酒馆世界书未能读取，已扫描角色卡、内嵌条目和近期正文。' : '已扫描角色卡、世界书和最近 30 条正文。',
            limited ? '内容较多，仅展示部分结果。' : '', candidates.length ? '只添加勾选的姓名。' : '没有发现新联系人。'].join('');
        if (!candidates.length) {
            body.append(this.button('手动添加联系人', () => this.contactEditor(), 'outline'));
            return;
        }
        const search = this.input('search', '', '搜索姓名或来源');
        search.setAttribute('aria-label', '搜索姓名或来源');
        const list = this.el('div', 'group-contact-list');
        const rows = candidates.map(person => {
            const check = this.input('checkbox', false);
            check.setAttribute('aria-label', person.name);
            const label = this.el('span', 'scan-name', this.el('strong', '', person.name), this.el('small', '', person.sources.join(' · ')));
            const row = this.el('label', 'group-contact-row', check, this.avatar(person), label);
            list.append(row);
            check.onchange = () => update();
            return { row, check, name: person.name, text: label.textContent.toLowerCase() };
        });
        const select = this.button('全选', () => {
            const visible = rows.filter(item => !item.row.hidden);
            const checked = !visible.every(item => item.check.checked);
            for (const item of visible) item.check.checked = checked;
            update();
        }, 'link');
        let saving = false;
        const done = this.button('添加', async () => {
            if (done.disabled || saving) return;
            saving = true; update();
            const names = rows.filter(item => item.check.checked).map(item => item.name);
            const ok = await this.action('importContacts', { ...anchor, names });
            if (this.pop !== opened) return;
            if (ok) this.closeDialog();
            else { saving = false; status.textContent = '未能保存，请确认当前聊天后重新扫描。'; update(); }
        }, 'wechat-primary group-picker-done');
        const count = this.el('small');
        function update() {
            const query = search.value.trim().toLowerCase();
            for (const item of rows) { item.row.hidden = !item.text.includes(query); item.check.disabled = saving; }
            const visible = rows.filter(item => !item.row.hidden);
            const total = rows.filter(item => item.check.checked).length;
            count.textContent = visible.length ? '找到 ' + visible.length + ' 人' : '无匹配';
            select.textContent = visible.length && visible.every(item => item.check.checked) ? '取消全选' : '全选';
            select.disabled = saving || !visible.length;
            done.disabled = saving || !total;
            done.textContent = saving ? '保存中…' : '添加（' + total + '）';
        }
        search.oninput = update;
        body.append(this.el('label', 'group-contact-search', this.icon('search'), search), list,
            this.el('div', 'scan-footer', count, select, done));
        update();
    }

    contactEditor(owner = '', initial = {}) {
        const scope = this.state?.scope;
        const name = this.input('text', initial.name || '', '姓名'); name.maxLength = 60; name.setAttribute('aria-label', '联系人姓名');
        const notes = this.el('textarea'); notes.placeholder = '设定或备注（可选）'; notes.rows = 4; notes.maxLength = 2000; notes.setAttribute('aria-label', '联系人设定或备注');
        const submit = this.button('添加联系人', async () => {
            if (submit.disabled || this.state?.scope !== scope) return;
            submit.disabled = true;
            const contact = name.value.trim();
            if (await this.action('addContact', { name: contact, notes: notes.value })) {
                this.closeDialog();
                if (owner && this.state?.scope === scope) {
                    const peer = this.state.people.find(person => person.name === contact);
                    if (peer) this.characterPhone.openChat(owner, peer.id);
                }
            } else submit.disabled = !name.value.trim();
        }, 'primary');
        submit.disabled = !name.value.trim(); name.oninput = () => { submit.disabled = !name.value.trim(); };
        this.dialog('新增联系人', this.el('div', 'form', name, notes, submit));
        name.focus();
    }

    groupEditor(state, selected = [], group = null) {
        const fixed = new Set(selected);
        const chosen = new Set(selected);
        const search = this.input('search', '', '搜索联系人'); search.setAttribute('aria-label', '搜索联系人');
        const list = this.el('div', 'group-contact-list');
        const error = this.el('p', 'editor-error'); error.setAttribute('role', 'alert');
        const done = this.button('完成', async () => {
            if (done.disabled) return;
            done.disabled = true;
            const ok = await this.action(group ? 'addGroupMembers' : 'addGroup', { id: group?.id, members: [...chosen] });
            if (ok) this.closeDialog();
            else { error.textContent = '未能保存，请重试'; update(); }
        }, 'wechat-primary group-picker-done');
        const update = () => {
            const added = [...chosen].filter(id => !fixed.has(id));
            done.textContent = `完成${chosen.size ? `（${chosen.size}）` : ''}`;
            done.disabled = group ? !added.length : chosen.size < 2;
            for (const row of list.children) { row.hidden = !row.dataset.name.includes(search.value.trim().toLocaleLowerCase()); }
        };
        const contacts = state.people.filter(person => person.id !== PLAYER && (!contactDeleted(person, state.prefs) || fixed.has(person.id))).sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
        for (const person of contacts) {
            const control = this.input('checkbox', chosen.has(person.id)); control.disabled = fixed.has(person.id);
            control.setAttribute('aria-label', person.name);
            control.onchange = () => { if (control.checked) chosen.add(person.id); else chosen.delete(person.id); update(); };
            const row = this.el('label', 'group-contact-row', control, this.avatar(person), this.el('span', '', person.name));
            row.dataset.name = person.name.toLocaleLowerCase(); list.append(row);
        }
        search.oninput = update;
        const body = this.el('div', 'wechat-page-body group-picker', this.el('label', 'group-contact-search', this.icon('search'), search),
            list, !contacts.length ? this.el('p', 'empty', '暂无可选联系人') : null,
            this.el('div', 'group-picker-footer', error, done));
        this.fullPage('选择联系人', body);
        const back = this.pop.querySelector('.wechat-page-head .icon-button');
        back.replaceChildren(this.el('span', 'group-picker-close', '×')); back.setAttribute('aria-label', '取消选择');
        update();
    }

    socialNicknameEditor(state, personId = PLAYER, nickname = '', remark = false) {
        const title = remark ? '联系人备注' : '网名与外号';
        const caption = remark ? '备注' : '网名';
        const person = state.people.find(item => item.id === personId) || state.people.find(item => item.id === PLAYER);
        const target = this.select(state.people.map(item => [item.id, item.name]), person.id);
        target.setAttribute('aria-label', '外号对应人物');
        const name = this.input('text', nickname || (remark ? contactName(person, this.settings) : socialNickname(person, this.settings)), caption); name.maxLength = 80;
        name.setAttribute('aria-label', title);
        const error = this.el('p', 'editor-error'); error.setAttribute('role', 'alert');
        const save = this.button('保存', async () => {
            if (!name.value.trim()) { error.textContent = '请填写' + caption; return; }
            save.disabled = true;
            if (await this.action(remark ? 'setContactRemark' : 'setSocialNickname', { person: target.value, nickname: name.value })) {
                if (layer) layer.remove();
                else if (this.pop === dialog) this.closeDialog();
            }
            else { save.disabled = false; error.textContent = caption + '未保存，请检查填写内容'; }
        }, 'wechat-primary');
        // Keep the entered alias when changing the person it belongs to.
        const body = this.el('div', 'form', this.el('label', 'field', '对应人物', target), this.el('label', 'field', caption, name),
            this.small(remark ? '这是你在手机里给对方保存的备注。选择对应人物后，备注会用于联系人显示、消息识别和头像对应。' : '填写正文里的外号、备注或网名，再选择真实人物。已有消息与头像会按这个对应关系重新识别。'), error, save);
        const details = this.pop?.querySelector('.chat-detail-body')?.parentElement;
        const layer = details ? this.noteSheet(title, body, details) : null;
        if (!layer) this.dialog(title, body);
        const dialog = this.pop;
    }

    groupNameEditor(state, controls, speaker) {
        const name = this.input('text', state.thread.name === '群聊' ? '' : state.thread.name, '群聊名称'); name.maxLength = 60;
        name.setAttribute('aria-label', '群聊名称');
        const save = this.button('完成', async () => {
            save.disabled = true;
            if (await this.action('renameGroup', { id: state.thread.id, name: name.value })) this.chatDetails(this.state, controls, speaker);
            else save.disabled = !name.value.trim();
        }, 'wechat-primary group-name-save');
        save.disabled = !name.value.trim(); name.oninput = () => { save.disabled = !name.value.trim(); };
        this.fullPage('群聊名称', this.el('div', 'wechat-page-body group-name-editor', name), save);
        this.pop.querySelector('.wechat-page-head .icon-button').onclick = () => this.chatDetails(this.state, controls, speaker);
        name.focus();
    }

    peopleChecks(state, selected = []) {
        const items = state.people.filter(person => person.id !== PLAYER && !contactDeleted(person, state.prefs)).map(person => [person, this.input('checkbox', selected.includes(person.id))]);
        return { node: this.el('div', 'checks', ...items.map(([person, control]) => this.el('label', '', control, person.name))), selected: () => items.filter(([, input]) => input.checked).map(([person]) => person.id) };
    }

    chatView(state) {
        const thread = state.thread;
        if (!thread) { this.chatMenu = null; return this.el('div', 'empty', this.el('p', '', '当前剧情里没有这个会话。'), this.button('返回消息', () => this.navigate('messages'), 'outline'), this.button('添加联系人', () => this.contactEditor(), 'outline')); }
        const existing = this.content.firstElementChild;
        const reuse = existing?.chatScope === state.scope && existing?.chatThread === thread.id;
        const messages = reuse ? existing.firstElementChild : this.el('div', 'bubbles');
        const oldLines = new Map([...messages.children].filter(node => node.messageKey).map(node => [node.messageKey, node]));
        const desired = [];
        const keyed = (key, make) => {
            const node = oldLines.get(key) || make();
            node.messageKey = key;
            desired.push(node);
            return node;
        };
        if (state.next) keyed('load-earlier', () => this.button('载入更早的消息', () => { this.rememberScroll = true; this.action('more'); }, 'link load'));
        const hiddenStaged = this.stagedReveal?.scope === state.scope && this.stagedReveal?.thread === thread.id ? this.stagedReveal.hiddenIds : null;
        const justArrived = this.stagedReveal?.scope === state.scope && this.stagedReveal?.thread === thread.id ? this.stagedReveal.justArrived : null;
        const ordered = [...state.rows].reverse().filter(row => !hiddenStaged?.has(row.id));
        const timeline = chatTimeline(ordered, state.rpTime, state.chat);
        const seenThrough = Math.max(this.voiceSeenThrough, state.prefs.seen?.[thread.id] || 0);
        this.voiceSeenThrough = Math.max(seenThrough, ordered.at(-1)?.stamp || 0);
        const priorQuotes = new Map();
        const peopleById = new Map([...state.people].reverse().map(person => [person.id, person]));
        const typingActor = this.activeChatTypingActor?.(state);
        const lastOwnIndex = ordered.findLastIndex(row => row.speakerId === PLAYER && !(row.payload?.components?.length === 1 && row.payload.components[0].type === 'sys'));
        const lastOwnRow = lastOwnIndex >= 0 ? ordered[lastOwnIndex] : null;
        const lastOwnId = lastOwnRow?.id || '';
        const lastOwnRead = !!(lastOwnRow && (ordered.slice(lastOwnIndex + 1).some(row => row.speakerId !== PLAYER) || typingActor || state.trail?.byEvent?.has?.(lastOwnId) || lastOwnRow.origin === 'tavern'));
        for (const [index, row] of ordered.entries()) {
            const payload = row.payload;
            const reply = payload?.components?.find(part => part.type === 'reply');
            const quoteText = row.quote || reply?.fields?.quote;
            const quotedRow = quoteText ? priorQuotes.get(quoteText) : null;
            priorQuotes.set(row.text, row);
            for (const part of payload?.components || []) priorQuotes.set(part.text, row);
            if (timeline[index].text) {
                keyed(JSON.stringify(['timestamp', row.id, timeline[index].text, timeline[index].raw]), () => {
                    const time = this.el('small', 'im-timestamp', timeline[index].text);
                    time.title = timeline[index].raw;
                    return time;
                });
            }
            if (payload?.components?.length === 1 && payload.components[0].type === 'sys') {
                const sysPart = payload.components[0];
                const isRecall = sysPart.fields?.kind === 'recall' || /撤回了一条消息/.test(row.text || '');
                const showingTransient = this.stagedReveal?.scope === state.scope && this.stagedReveal?.thread === thread.id && this.stagedReveal.transientId === row.id && this.stagedReveal.transientText;
                if (showingTransient) {
                    const actorPerson = peopleById.get(row.speakerId) || { name: row.speaker };
                    keyed(JSON.stringify(['transient', row.id, this.stagedReveal.transientText]), () => {
                        const bubble = this.el('div', 'bubble transient-recall-bubble', this.el('span', '', this.stagedReveal.transientText));
                        const content = this.el('div', 'bubble-content', bubble);
                        return this.el('div', 'bubble-row bubble-entering', this.avatar(actorPerson), content);
                    });
                    continue;
                }
                keyed(JSON.stringify(['system', row.id, row.text, sysPart.fields?.kind || '', sysPart.fields?.original || '']), () => {
                    if (!isRecall) return this.el('div', 'chat-system-message', row.text);
                    const line = this.el('div', 'chat-system-message chat-recall-line', this.el('span', '', row.text));
                    if (sysPart.fields?.by === 'player' && sysPart.fields?.original) {
                        line.append(this.button('重新编辑', () => {
                            this.voiceMode = false;
                            this.draft = sysPart.fields.original;
                            this.render(this.state);
                            this.content.querySelector('.composer-input')?.focus({ preventScroll: true });
                        }, 'recall-action-link'));
                    } else if (sysPart.fields?.by === 'actor' || (!String(row.text || '').startsWith('你') && /撤回了一条消息/.test(row.text || ''))) {
                        if (sysPart.fields?.original) {
                            line.append(this.button('偷看残影', () => {
                                const hash = [...String(row.id)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
                                if (hash % 10 < 7) {
                                    const orig = sysPart.fields.original;
                                    const glimpse = orig.length <= 6 ? orig : orig.slice(0, Math.ceil(orig.length * 0.65)) + '…';
                                    this.dialog('撤回前的残影', this.el('div', 'form',
                                        this.el('p', 'recall-glimpse-box', `「${glimpse}」`),
                                        this.small('趁撤回动画还没消失瞥见了一截。'),
                                        this.button('追问TA', () => {
                                            this.closeDialog();
                                            this.quote = row.text;
                                            this.draft = '我看到你撤回了，刚才发的什么？';
                                            this.render(this.state);
                                        }, 'primary')));
                                } else {
                                    this.notice('对方手速太快没看清，直接追问试试？');
                                }
                            }, 'recall-action-link'));
                        }
                        line.append(this.button('追问', () => {
                            this.quote = row.text;
                            this.draft = '我看到你刚才撤回消息了，发的什么？';
                            this.render(this.state);
                            this.content.querySelector('.composer-input')?.focus({ preventScroll: true });
                        }, 'recall-action-link'));
                    }
                    return line;
                });
                continue;
            }
            const own = row.speakerId === PLAYER;
            const from = reply?.fields?.from;
            const quoteAuthor = quotedRow?.speaker || state.people.find(person => person.id === from || person.name === from)?.name
                || (from === 'user' ? peopleById.get(PLAYER)?.name : from === 'char' ? state.people.find(person => person.id !== PLAYER && thread.members.includes(person.id))?.name : from && from !== 'npc' ? from : '');
            const person = peopleById.get(row.speakerId) || { name: row.speaker };
            const avatar = this.settings.characterAvatars?.[person.id] || this.settings.characterAvatars?.[person.name] || person.aliases?.map(alias => this.settings.characterAvatars?.[alias]).find(Boolean) || person.avatar;
            // Stateful voice controls and image/sticker cards follow the
            // existing render path. Reuse unchanged ordinary message rows.
            const canReuse = !payload?.components?.some(part => ['voice', 'photo', 's-image', 'video', 's-video', 'sticker'].includes(part.type));
            const reaction = state.prefs?.reactions?.[row.id] || '';
            const walletOverride = state.prefs?.walletStates?.[`${row.id}:0`] || '';
            const readTag = own && thread.members.length === 2 && this.settings.naturalChat !== false && row.id === lastOwnId ? (lastOwnRead ? '已读' : '已送达') : '';
            const { editHistory, ...visibleRow } = row;
            const messageKey = canReuse ? JSON.stringify([visibleRow, quoteAuthor, avatar, person.name, thread.members.length > 2, ordered[index + 1]?.speakerId === row.speakerId, reaction, walletOverride, readTag]) : '';
            const oldLine = messageKey && oldLines.get(messageKey);
            if (oldLine) { oldLine.querySelector('.bubble').messageRow = row; desired.push(oldLine); continue; }
            const bubble = this.button('', null, `bubble ${own ? 'own' : ''} ${ordered[index + 1]?.speakerId === row.speakerId ? 'continues' : ''}`);
            bubble.dataset.messageId = row.id; bubble.messageRow = row;
            this.bindMessagePress(bubble);
            const transcript = this.bindVoiceTranscript(row, bubble, this.expandedVoices);
            if (!transcript) bubble.onclick = () => this.openMessage(this.state, bubble.messageRow);
            const quote = quoteText ? this.el('span', 'bubble-quote', quoteAuthor ? `${quoteAuthor}：${quoteText}` : quoteText) : null;
            const hasComponent = payload?.components?.length;
            if (hasComponent === 1 && ['voice', 'red', 'pay', 'loc', 'sticker', 'call', 'file', 'link'].includes(payload.components[0].type)) bubble.classList.add(`wechat-${payload.components[0].type}-bubble`);
            if (hasComponent && payload.caption) bubble.append(this.el('span', '', payload.caption));
            if (!hasComponent && row.kind === 'call') { bubble.classList.add('wechat-call-bubble'); bubble.append(this.messageComponent({type:'call',text:row.text})); }
            else if (!hasComponent) bubble.append(this.el('span', '', row.text));
            else for (const [partIdx, part] of payload.components.entries()) bubble.append(this.messageComponent(part, { sourceId: row.id, index: partIdx, ownerId: row.speakerId, walletState: state.prefs?.walletStates?.[`${row.id}:${partIdx}`] }));
            if (hasComponent === 1 && isVisual(payload.components[0]) && !payload.caption) bubble.classList.add(bubble.querySelector('.im-photo') ? 'wechat-photo-bubble' : 'wechat-photo-description-bubble');
            bubble.setAttribute('aria-label', `${row.speaker}：${transcript ? '语音消息' : row.text}`);
            let message = bubble;
            if (!own && hasComponent === 1 && payload.components[0].type === 'voice') {
                if (row.stamp > seenThrough && !thread.muted) this.newVoices.add(row.id);
                if (this.newVoices.has(row.id)) {
                    const dot = this.el('span', 'chat-voice-dot');
                    dot.setAttribute('role', 'img'); dot.setAttribute('aria-label', '新语音');
                    const convert = this.button('转文字', () => { bubble.focus({ preventScroll: true }); bubble.click(); }, 'chat-voice-convert');
                    const tools = this.el('span', 'chat-voice-tools', dot, convert);
                    message = this.el('div', 'chat-voice-line', bubble, tools);
                    bubble.addEventListener('click', () => {
                        if (transcript.hidden) return;
                        this.newVoices.delete(row.id);
                        tools.remove();
                    });
                }
            }
            const translation = this.splitTranslation(bubble, payload);
            const reactionChip = reaction ? this.button(reaction, event => {
                event.stopPropagation();
                this.showReactionPicker(bubble, row, reaction);
            }, 'bubble-reaction-chip', `已贴回应 ${reaction}`) : null;
            const avatarNode = this.avatar(person);
            this.bindAvatarPat(avatarNode, row.speakerId, person.name);
            const readStatusNode = readTag ? this.el('small', `bubble-read-status${lastOwnRead ? ' is-read' : ''}`, readTag) : null;
            const content = this.el('div', 'bubble-content', !own && thread.members.length > 2 ? this.el('small', '', row.speaker) : null, message, reactionChip, translation, transcript, quote, readStatusNode);
            const line = this.el('div', `bubble-row ${own ? 'own' : ''}${justArrived?.has(row.id) ? ' bubble-entering' : ''}`, avatarNode, content);
            if (justArrived?.has(row.id)) justArrived.delete(row.id);
            if (messageKey) line.messageKey = messageKey;
            desired.push(line);
        }
        if (typingActor) {
            keyed('typing-indicator:' + typingActor.id, () => this.el('div', 'bubble-row typing-bubble-row',
                this.avatar(typingActor),
                this.el('div', 'bubble-content',
                    thread.members.length > 2 ? this.el('small', '', typingActor.name) : null,
                    this.el('div', 'bubble typing-bubble', this.el('i'), this.el('i'), this.el('i')))));
        }
        if (thread.createdNotice && !state.next && !state.prefs.hiddenBefore?.[thread.id]) {
            const key = JSON.stringify(['created', thread.createdNotice]);
            const notice = oldLines.get(key) || this.el('p', 'group-system-notice', thread.createdNotice);
            notice.messageKey = key;
            desired.unshift(notice);
        }
        if (!ordered.length && state.archivedCount) keyed('archive-' + state.archivedCount, () =>
            this.el('div', 'chat-empty', this.icon('messages'), this.el('strong', '', '当前剧情没有可显示的消息'),
                this.button(`查看已保存的历史消息（${state.archivedCount}）`, () => this.action('savedChat'), 'link')));
        else if (!ordered.length && !thread.createdNotice) keyed('empty-chat', () => this.el('div', 'chat-empty', this.icon('messages'), this.el('strong', '', '还没有消息'), this.el('p', '', '发一句话，开始这段对话')));
        patchChildren(messages, desired);
        const screen = reuse ? existing : this.el('div', 'chat-screen wechat-chat', messages);
        screen.chatScope = state.scope; screen.chatThread = thread.id;
        this.chatComposer(state, screen);
        const lastReal = [...ordered].reverse().find(row => !(row.payload?.components?.length === 1 && row.payload.components[0].type === 'sys'));
        const showReplyNudge = lastReal?.speakerId === PLAYER && !typingActor && !this.chatTyping;
        const nudgeKey = showReplyNudge ? `${thread.id}:${lastReal.id}:${thread.name}` : '';
        if (showReplyNudge && screen.replyNudgeKey !== nudgeKey) {
            const peerName = thread.members.length > 2 ? '群友' : thread.name;
            const nudge = this.el('div', 'chat-reply-nudge', this.button('', () => this.action('reply', { actor: this.actors.get(this.thread) || '' }), 'chat-reply-nudge-btn', `让${peerName}回复`));
            nudge.firstElementChild.append(this.icon('spark'), this.el('span', '', `让 ${peerName} 回复`));
            screen.replyNudge?.remove?.();
            if (screen.chatComposer?.node && screen.insertBefore) screen.insertBefore(nudge, screen.chatComposer.node);
            screen.replyNudge = nudge;
            screen.replyNudgeKey = nudgeKey;
        } else if (!showReplyNudge && screen.replyNudge) {
            screen.replyNudge.remove?.();
            screen.replyNudge = null;
            screen.replyNudgeKey = '';
        }
        return screen;
    }

    chatComposer(state, screen) {
        const thread = state.thread;
        const actors = state.people.filter(person => thread.members.includes(person.id) && person.id !== PLAYER);
        const key = JSON.stringify([thread.members, actors.map(person => [person.id, person.name]), !!this.voiceMode, this.quote || '', !!this.chatExtras, !!this.chatStickers,
            this.chatStickers ? this.settings.customStickers : null, this.chatStickers ? this.actors.get(thread.id) : null]);
        const previous = screen.chatComposer;
        if (previous?.key === key) {
            const draft = this[this.voiceMode ? 'voiceDraft' : 'draft'] || '';
            if (!previous.input.composing && previous.input.value !== draft) previous.input.value = draft;
            const hidden = !previous.input.value.trim();
            if (previous.sendButton.hidden !== hidden) previous.sendButton.hidden = hidden;
            return;
        }
        const speaker = this.select([['', '依次选人 / @点名'], ...actors.map(person => [person.id, person.name])], this.actors.get(thread.id) || '');
        speaker.setAttribute('aria-label', '选择回复人物'); speaker.onchange = () => this.actors.set(thread.id, speaker.value);
        const input = this.el('textarea', 'composer-input');
        const voiceMode = !!this.voiceMode;
        const draftKey = voiceMode ? 'voiceDraft' : 'draft';
        input.placeholder = voiceMode ? '输入语音内容' : '发消息';
        input.setAttribute('aria-label', voiceMode ? '语音消息文字' : '手机消息');
        input.rows = 1; input.maxLength = voiceMode ? 1800 : 2000; input.value = this[draftKey] || ''; input.dataset.keep = 'composer';
        const send = (name, options = {}) => this.action(name, { actor: speaker.value, text: this.draft, quote: this.quote, ...options });
        const sendMessage = () => {
            const content = input.value.trim();
            if (!content) return;
            if (!voiceMode) return send('send', { text: input.value });
            const sec = Math.min(60, Math.max(1, Math.ceil([...content].length / 4)));
            return send('send', { text: `语音：${content}`, payload: { components: [{ type: 'voice', text: content, fields: { sec: String(sec), estimated: 'true' } }] } });
        };
        input.onkeydown = event => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && !input.composing && event.keyCode !== 229) { event.preventDefault(); sendMessage(); } };
        const controls = this.el('div', 'chat-tools', thread.members.length > 2 ? speaker : null,
            this.button('表情', () => { this.closeDialog(); this.chatStickers = true; this.chatExtras = false; this.render(this.state); }, 'link'),
            this.button('待回复', () => send('reply'), 'link'), this.button('角色主动', () => send('initiative'), 'link'), this.button('···', () => this.dialog('会话操作', this.el('div', 'form',
                this.button('记录实际通话', () => { this.closeDialog(); send('call'); }, 'outline'),
                this.button('看看会发给模型什么（不请求）', () => { this.closeDialog(); send('preview').then(ok => { if (ok) this.navigate('debug'); }); }, 'outline'),
                this.button('检索旧原文并回复', () => { this.closeDialog(); send('reply', { recall: true }); }, 'outline'),
                this.button('更换此会话背景', () => this.backgroundEditor(this.state, { type: 'chat', thread: this.state.thread.id, scope: this.state.scope }), 'outline'),
                this.button('最小化手机', () => this.minimize(), 'outline'),
                this.button(this.state.prefs.pins?.includes(thread.id) ? '取消置顶' : '置顶会话', () => { this.closeDialog(); this.action('pin'); }, 'outline')
            )), 'link', '更多会话操作'));
        const quote = this.quote ? this.el('div', 'quote-draft', this.el('span', '', this.quote), this.button('×', () => { this.quote = ''; this.render(this.state); }, 'link')) : null;
        this.chatMenu = () => this.chatDetails(this.state, controls, speaker);
        const sticker = () => { this.chatStickers = !this.chatStickers; this.chatExtras = false; this.render(this.state); };
        const setVoiceMode = enabled => {
            this.voiceMode = enabled; this.chatStickers = false; this.chatExtras = false; this.render(this.state);
            this.content.querySelector('.composer-input')?.focus({ preventScroll: true });
        };
        const extras = this.el('div', 'wechat-extras'); extras.hidden = !this.chatExtras;
        const features = [
            ['music', '分享音乐', () => this.shareCurrentMusic(speaker.value)],
            ['photo', '照片', () => this.photoAlbumPicker(speaker.value)],
            ['camera', '拍摄', () => this.attachmentEditor('photo', speaker.value, '拍摄画面')],
            ['video', '视频通话', () => this.recordCall()],
            ['location', '位置', () => this.locationEditor(speaker.value)],
            ['envelope', '红包', () => this.moneyEditor('red', speaker.value)],
            ['gift', '礼物', () => this.attachmentEditor('file', speaker.value, '礼物')],
            ['transfer', '转账', () => this.moneyEditor('pay', speaker.value)],
            ['star', '收藏', () => {
                const saved = this.state.rows.filter(row => row.memory);
                this.dialog('会话收藏', this.el('div', 'form', saved.length ? null : this.small('在消息详情中选择“保留为长期记忆”，即可在这里查看。'), ...saved.map(row => this.small(`${row.speaker}：${row.memory}`))));
            }],
            ['voice', '语音', () => setVoiceMode(true)],
            ['link', '链接', () => this.attachmentEditor('link', speaker.value)],
            ['more', '更多', () => this.chatMenu()],
        ];
        extras.append(...features.map(([icon, caption, run]) => this.button('', run, 'wechat-feature', caption)));
        [...extras.children].forEach((button, index) => button.append(this.el('span', 'feature-icon', this.icon(features[index][0])), this.el('span', '', features[index][1])));
        const toggle = this.iconButton('add', '展开消息功能区', () => { this.chatExtras = !this.chatExtras; this.chatStickers = false; this.render(this.state); }, 'compose-add');
        toggle.setAttribute('aria-expanded', String(!!this.chatExtras));
        const sendButton = this.button(voiceMode ? '发语音' : '发送', sendMessage, 'send'); sendButton.hidden = !input.value.trim();
        const voiceToggle = this.iconButton(voiceMode ? 'keyboard' : 'voice', voiceMode ? '切换文字输入' : '切换语音输入', () => setVoiceMode(!voiceMode), 'compose-voice');
        voiceToggle.setAttribute('aria-pressed', String(voiceMode));
        const composer = this.el('div', 'compose', quote, this.el('div', 'input-row', voiceToggle, input,
            this.iconButton(this.chatStickers ? 'keyboard' : 'smile', '表情', sticker, 'compose-emoji'), toggle, sendButton), extras,
            this.chatStickers ? this.stickerTray(speaker.value) : null);
        input.oninput = () => { this[draftKey] = input.value; sendButton.hidden = !input.value.trim(); };
        input.addEventListener('compositionstart', () => { input.composing = true; });
        input.addEventListener('compositionend', () => { input.composing = false; input.oninput(); });
        if (previous) previous.node.replaceWith(composer);
        else screen.append(composer);
        screen.chatComposer = { key, node: composer, input, sendButton, controls, speaker };
    }

    chatDetails(state, controls, speaker) {
        if (!state?.thread) return;
        const thread = state.thread;
        const members = state.people.filter(person => thread.members.includes(person.id) && (thread.members.length > 2 || person.id !== PLAYER));
        const tiles = this.el('div', 'chat-detail-members', ...members.map(person => {
            const button = this.button('', () => this.contactProfile(person), 'chat-member');
            button.append(this.avatar(person, 'large'), this.el('span', '', person.name)); return button;
        }));
        const group = state.groups?.find(item => item.id === thread.id);
        const add = this.button('', () => this.groupEditor(state, thread.members.filter(id => id !== PLAYER), group), 'chat-member add-member', group ? '添加群成员' : '发起群聊');
        add.append(this.el('span', 'member-add-tile', this.icon('add')), this.el('span', 'member-add-caption', '添加')); tiles.append(add);
        const row = (title, callback, extra = null) => {
            const button = this.button('', callback, 'chat-detail-row'); button.append(this.el('span', '', title), extra || this.icon('right')); return button;
        };
        const pin = this.input('checkbox', state.prefs.pins?.includes(thread.id)); pin.setAttribute('aria-label', '置顶聊天');
        const mute = this.input('checkbox', state.prefs.muted?.includes(thread.id)); mute.setAttribute('aria-label', '消息免打扰');
        const update = async (name, data) => { const opened = this.pop; if (await this.action(name, data) && this.pop === opened) this.chatDetails(this.state, controls, speaker); };
        pin.onchange = () => update('pin'); mute.onchange = () => update('muteChat', { enabled: mute.checked });
        const clear = () => this.dialog('清空聊天记录？', this.el('div', 'form', this.small('清空此会话在小手机中的显示。原始记录和酒馆正文保留，可在聊天详情中恢复显示。')),
            async () => { await this.action('clearChatDisplay'); this.chatDetails(this.state, controls, speaker); });
        const peerId = !group ? thread.members.find(id => id !== PLAYER) : null;
        const peerPerson = peerId ? state.people.find(person => person.id === peerId) : null;
        const patValue = peerPerson ? (this.settings.patSuffixes?.[peerPerson.id] || this.settings.patSuffixes?.[peerPerson.name] || '') : '';
        const body = this.el('div', 'wechat-page-body chat-detail-body', tiles,
            !group ? this.el('div', 'chat-detail-section',
                row('联系人备注', () => this.socialNicknameEditor(this.state, peerId, '', true)),
                row('拍一拍', () => this.patSuffixEditor(this.state, peerId), this.el('span', 'chat-detail-value', patValue || '默认（无后缀）', this.icon('right')))) : null,
            group ? this.el('div', 'chat-detail-section', row('群聊名称', () => this.groupNameEditor(this.state, controls, speaker), this.el('span', 'chat-detail-value', group.name === '群聊' ? '未命名' : group.name, this.icon('right')))) : null,
            this.el('div', 'chat-detail-section', row('查找聊天内容', () => this.chatSearch()),
                row('查看已保存的历史消息', () => this.action('savedChat'))),
            this.el('div', 'chat-detail-section', this.el('label', 'chat-detail-row', this.el('span', '', '消息免打扰'), mute), this.el('label', 'chat-detail-row', this.el('span', '', '置顶聊天'), pin)),
            this.el('div', 'chat-detail-section', row('设置当前聊天背景', () => this.backgroundEditor(state, { type: 'chat', thread: thread.id, scope: state.scope }))),
            this.el('div', 'chat-detail-section', row('清空聊天记录', clear), state.prefs.hiddenBefore?.[thread.id] ? row('恢复聊天显示', () => update('restoreChatDisplay')) : null),
            this.el('div', 'chat-detail-section', group
                ? row('删除群聊', () => this.removeConversation(state, group, true))
                : row('删除联系人', () => this.removeConversation(state, state.people.find(person => person.id === thread.members.find(id => id !== PLAYER)), false))),
            this.el('div', 'chat-detail-section', row('角色与回复设置', () => this.replyOptions(controls, speaker))));
        this.fullPage(group ? `聊天信息（${thread.members.length}）` : '聊天信息', body);
    }

    actionOption(icon, title, description, run) {
        const button = this.button('', run, 'dialog-option');
        button.append(this.el('span', 'dialog-option-icon', this.icon(icon)),
            this.el('span', 'dialog-option-copy', this.el('strong', '', title), this.el('small', '', description)), this.icon('right'));
        return button;
    }

    replyOptions(controls, speaker) {
        const send = mode => { this.closeDialog(); this.action(mode, { actor: speaker.value }); };
        this.dialog('角色与回复', this.el('div', 'reply-options',
            this.state.thread.members.length > 2 ? this.el('label', 'field', '本轮发言人', speaker) : null,
            this.actionOption('messages', '请求回复', '回应当前会话中的消息', () => send('reply')),
            this.actionOption('spark', '角色主动发消息', '根据当前剧情判断联系动机', () => send('initiative')),
            this.actionOption('search', '看看会发给模型什么', '查看这一轮用到的剧情与聊天资料', () => {
                this.closeDialog();
                this.action('preview', { actor: speaker.value }).then(ok => { if (ok) this.navigate('debug'); });
            }),
            this.actionOption('more', '更多操作', '会话管理与旧消息检索', () => this.dialog('会话操作', controls))));
    }

    savedChat(rows) {
        const results = this.el('div', 'chat-search-results');
        let offset = 0;
        const more = this.button('载入更早的消息', () => append(), 'link load');
        const append = () => {
            for (const row of rows.slice(offset, offset + 35)) {
                const source = row.origin === 'phone' ? '手机聊天' : '正文收录';
                results.append(this.el('div', 'chat-search-result',
                    this.small([source, row.rpTime].filter(Boolean).join(' · ')),
                    this.el('div', '', `${row.speaker}：${row.text || '〔附件〕'}`)));
            }
            offset += 35;
            more.hidden = offset >= rows.length;
        };
        append();
        this.fullPage('已保存的历史消息', this.el('div', 'wechat-page-body chat-search',
            this.small(rows.length ? `本会话另有 ${rows.length} 条消息未在当前剧情显示，可能来自其他分支或旧识别规则。仅供查看，不会发送给模型或写回正文。` : '本会话没有其他可查看的历史消息。'), results, more));
    }

    chatSearch() {
        const input = this.input('search', '', '搜索聊天内容'); input.setAttribute('aria-label', '查找聊天内容');
        const results = this.el('div', 'chat-search-results');
        let timer;
        input.oninput = () => { this.host.clearTimeout(timer); timer = this.host.setTimeout(() => this.action('searchChat', { text: input.value }), 150); };
        this.fullPage('查找聊天内容', this.el('div', 'wechat-page-body chat-search', input, results));
        this.pop.dataset.chatSearch = 'true';
        this.dialogCleanup = () => this.host.clearTimeout(timer);
        this.action('searchChat', { text: '' }); input.focus();
    }

    chatSearchResults(query, rows) {
        if (this.pop?.dataset.chatSearch !== 'true' || this.pop.querySelector('input')?.value !== query) return;
        const results = this.pop.querySelector('.chat-search-results');
        results.replaceChildren(this.small(`找到 ${rows.length}${rows.length === 100 ? '+' : ''} 条消息`), ...rows.map(row => {
            const result = this.button('', null, 'chat-search-result');
            const transcript = this.bindVoiceTranscript(row, result);
            result.textContent = `${row.speaker}：${transcript ? '语音消息' : row.text}`;
            if (!transcript) result.onclick = () => this.openMessage(this.state, row);
            return transcript ? this.el('div', 'chat-search-voice', result, transcript) : result;
        }));
    }

    fullPage(title, body, right = null, onBack = null) {
        const header = this.el('div', 'wechat-page-head', this.iconButton('back', onBack ? '返回上一页' : '返回聊天', onBack || (() => this.closeDialog())), this.el('strong', '', title), right || this.el('span'));
        this.dialog(title, this.el('div', 'wechat-page', header, body));
        this.pop.classList.add('wechat-full-dialog');
    }

    bindVoiceTranscript(row, button, expanded) {
        const voices = row.payload?.components?.filter(part => part.type === 'voice');
        if (!voices?.length) return null;
        const transcript = this.el('div', 'chat-voice-transcript', ...voices.map(part => this.el('p', '', part.text || '这条语音没有文字内容。')));
        const show = visible => { transcript.hidden = !visible; button.setAttribute('aria-expanded', String(visible)); };
        show(expanded?.has(row.id) || false);
        button.addEventListener('click', () => {
            const visible = transcript.hidden;
            if (visible) expanded?.add(row.id); else expanded?.delete(row.id);
            show(visible);
            if (!visible) return;
            this.revealChatNote(transcript);
        });
        return transcript;
    }

    moneyEditor(type, actor) {
        const red = type === 'red';
        const state = this.state;
        const peers = state.people.filter(person => person.id !== PLAYER && state.thread.members.includes(person.id));
        const target = this.select(peers.map(person => [person.id, person.name]), peers.find(person => person.id === actor)?.id || peers[0]?.id);
        target.setAttribute('aria-label', '收款人');
        const recipient = this.el('div', 'money-recipient', this.avatar(peers.find(person => person.id === target.value), 'large'), this.el('span', '', red ? '发红包给' : '转账给', target));
        const amount = this.input('text', '', '0.00'); amount.inputMode = 'decimal'; amount.maxLength = 11; amount.setAttribute('aria-label', red ? '红包金额' : '转账金额');
        const note = this.input('text', red ? '恭喜发财，大吉大利' : '', red ? '恭喜发财，大吉大利' : '添加转账说明'); note.maxLength = 80;
        note.setAttribute('aria-label', red ? '红包祝福语' : '转账说明');
        const total = this.el('strong', 'money-total', '¥0.00');
        amount.oninput = () => { total.textContent = /^\d+(?:\.\d{0,2})?$/.test(amount.value) ? `¥${Number(amount.value).toFixed(2)}` : '¥0.00'; };
        target.onchange = () => recipient.firstElementChild.replaceWith(this.avatar(peers.find(person => person.id === target.value), 'large'));
        const error = this.el('p', 'editor-error'); error.setAttribute('role', 'alert');
        const submit = this.button(red ? '塞钱进红包' : '转账', () => {
            const raw = amount.value.trim();
            if (!/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/.test(raw) || Number(raw) <= 0) { error.textContent = '请输入大于 0 的金额，最多两位小数'; amount.focus(); return; }
            const value = Number(raw).toFixed(2);
            const person = peers.find(person => person.id === target.value);
            if (!person) { error.textContent = '请选择收款人'; return; }
            const content = note.value.trim() || (red ? '恭喜发财，大吉大利' : '转账');
            this.closeDialog();
            this.action('send', { actor: target.value, text: `${red ? '红包' : '转账'}：给${person.name} ¥${value}，${content}`, payload: { components: [{ type, text: content, fields: { amount: value, state: red ? '待领取' : '待收款', to: person.name } }] } });
        }, 'wechat-primary money-submit');
        const body = this.el('div', `wechat-page-body money-editor ${red ? 'red-editor' : 'transfer-editor'}`, recipient,
            this.el('div', 'money-form', this.el('label', 'money-amount-field', this.el('span', '', red ? '单个金额' : '转账金额'), this.el('div', '', this.el('span', 'currency', '¥'), amount)),
                this.el('label', 'money-note-field', note)), total, error, submit, this.el('small', 'money-context', '小手机聊天内的剧情记录'));
        this.fullPage(red ? '发红包' : '转账', body);
        this.pop.classList.add(red ? 'red-editor-page' : 'transfer-editor-page');
    }

    locationMap() {
        return this.el('span', 'wechat-map', this.el('span', 'map-water'), this.el('span', 'map-park'), this.el('span', 'map-road one'), this.el('span', 'map-road two'), this.el('span', 'map-pin', this.icon('location')), this.el('small', 'map-caption', '位置示意'));
    }

    locationEditor(actor) {
        const place = this.input('text', '', '搜索地点或输入位置名称'); place.maxLength = 80; place.setAttribute('aria-label', '位置名称');
        const address = this.input('text', '', '详细地址或位置说明'); address.maxLength = 300; address.setAttribute('aria-label', '详细地址');
        const title = this.el('strong', '', '选择要发送的位置');
        const detail = this.el('small', '', '填写地点名称和地址');
        const error = this.el('p', 'editor-error'); error.setAttribute('role', 'alert');
        place.oninput = () => { title.textContent = place.value || '选择要发送的位置'; };
        address.oninput = () => { detail.textContent = address.value || '填写地点名称和地址'; };
        const submit = this.button('发送', () => {
            if (!place.value.trim()) { error.textContent = '请填写位置名称'; place.focus(); return; }
            this.closeDialog();
            this.action('send', { actor, text: `位置：${place.value.trim()}${address.value.trim() ? `，${address.value.trim()}` : ''}`, payload: { components: [{ type: 'loc', text: address.value.trim(), fields: { place: place.value.trim() } }] } });
        }, 'wechat-primary location-send');
        this.fullPage('发送位置', this.el('div', 'wechat-page-body location-editor', this.el('label', 'location-search', this.icon('search'), place), this.locationMap(),
            this.el('div', 'location-selection', this.icon('location'), this.el('span', '', title, detail), this.icon('check')), this.el('label', 'location-address', address), error,
            this.small('按填写的地点分享位置')), submit);
    }

    openMessage(state, row) {
        const parts = row.payload?.components;
        if (parts?.length === 1 && isVisual(parts[0])) { const part = parts[0]; const generated = state.albumRows?.find(item => item.sourceId === row.id && item.index === 0 && item.generated); return this.photoViewer({ sourceId: row.id, index: 0, ownerId: row.speakerId, description: part.displayText || part.text, prompt: part.fields?.prompt, url: generated?.url || state.albumRows?.find(item => item.id === part.fields?.photoId)?.url || visualUrl(part), title: isVideo(part) ? '视频封面' : '聊天图片' }); }
        if (parts?.length === 1 && parts[0].type === 'link' && parts[0].fields?.postId) return this.action('openSharedPost', { id: parts[0].fields.postId });
        if (parts?.length === 1 && parts[0].fields?.kind === 'selene-music') return this.dialog('分享的歌曲', this.el('div', 'form', this.messageComponent(parts[0]), this.button('打开音乐', () => this.navigate('music'), 'outline')));
        if (parts?.length !== 1 || !['red', 'pay', 'loc'].includes(parts[0].type)) return this.messageMenu(state, row);
        const part = parts[0]; const fields = part.fields || {};
        const more = this.button('消息操作', () => this.messageMenu(state, row), 'link');
        if (part.type === 'loc') {
            this.fullPage('位置信息', this.el('div', 'wechat-page-body location-editor', this.locationMap(), this.el('div', 'location-info', this.el('h2', '', fields.place || '位置'), this.el('p', '', part.text)), more));
        } else {
            const curState = state.prefs?.walletStates?.[`${row.id}:0`] || fields.state || '';
            const statusKind = walletStatus(curState);
            const incoming = row.speakerId !== PLAYER;
            const sender = state.people.find(person => person.id === row.speakerId) || { name: row.speaker };
            if (part.type === 'red') this.openRedpacketModal(state, row, part, curState, statusKind, sender, incoming, more);
            else this.openTransferModal(state, row, part, curState, statusKind, sender, incoming, more);
        }
    }

    openRedpacketModal(state, row, part, curState, statusKind, sender, incoming, more) {
        const fields = part.fields || {};
        const settled = statusKind === 'settled' || statusKind === 'returned';
        const amountText = fields.amount ? `¥${fields.amount}` : '心意满满';
        if (settled) {
            const card = this.el('div', 'redpacket-envelope is-opened',
                this.el('div', 'redpacket-head', this.avatar(sender, 'large'), this.el('strong', '', `${sender.name}的红包`)),
                this.el('p', 'redpacket-wish', part.text || '恭喜发财，大吉大利'),
                this.el('div', 'redpacket-amount', amountText),
                this.el('small', 'redpacket-status-note', curState || '已领取'),
                this.el('div', 'redpacket-foot',
                    this.button('查看零钱账单', () => { this.closeDialog(); this.navigate('wallet'); }, 'link'),
                    more));
            this.dialog('微信红包', card);
            return;
        }
        const coin = this.button(incoming ? '開' : '拆', () => {
            if (coin.disabled) return;
            coin.disabled = true;
            coin.classList.add('is-spinning');
            this.host.setTimeout(async () => {
                if (await this.action('settleMoney', { id: row.id, index: 0, nextState: '已领取' })) {
                    this.openRedpacketModal(this.state || state, row, part, '已领取', 'settled', sender, incoming, more);
                } else {
                    coin.classList.remove('is-spinning');
                    coin.disabled = false;
                }
            }, 360);
        }, 'redpacket-open-coin', incoming ? '拆开红包' : '模拟对方拆开');
        const card = this.el('div', 'redpacket-envelope',
            this.el('div', 'redpacket-head', this.avatar(sender, 'large'), this.el('strong', '', `${sender.name}发出的红包`)),
            this.el('p', 'redpacket-wish', part.text || '恭喜发财，大吉大利'),
            coin,
            this.el('small', 'redpacket-hint', incoming ? '点击「開」拆开并计入钱包' : '点击模拟对方拆开红包'),
            more);
        this.dialog('微信红包', card);
    }

    openTransferModal(state, row, part, curState, statusKind, sender, incoming, more) {
        const fields = part.fields || {};
        const settled = statusKind === 'settled' || statusKind === 'returned';
        const headingText = statusKind === 'settled' ? '已收款' : statusKind === 'returned' ? '已退还' : incoming ? '待你确认收款' : '待对方确认收款';
        const toName = fields.to || (incoming ? (state.context?.name1 || '我') : '对方');
        const actionBox = !settled
            ? (incoming
                ? this.el('div', 'transfer-actions',
                    this.button('确认收款', async () => {
                        if (await this.action('settleMoney', { id: row.id, index: 0, nextState: '已收款' })) {
                            this.closeDialog();
                            this.notice('已确认收款并计入钱包。');
                        }
                    }, 'primary'),
                    this.button('退还转账', async () => {
                        if (await this.action('settleMoney', { id: row.id, index: 0, nextState: '已退还' })) {
                            this.closeDialog();
                            this.notice('已退还转账。');
                        }
                    }, 'outline'))
                : this.el('div', 'transfer-actions',
                    this.button('模拟对方已收款', async () => {
                        if (await this.action('settleMoney', { id: row.id, index: 0, nextState: '已收款' })) {
                            this.closeDialog();
                            this.notice('已标记对方收款并同步账单。');
                        }
                    }, 'outline')))
            : this.el('small', 'transfer-settled-tip', curState || headingText);
        const card = this.el('div', `transfer-sheet${settled ? ' is-settled' : ''}`,
            this.el('span', `transfer-status-icon${statusKind === 'settled' ? ' ok' : statusKind === 'returned' ? ' ret' : ''}`, this.icon(statusKind === 'settled' ? 'check' : 'transfer')),
            this.el('h2', '', headingText),
            this.el('strong', 'money-total', fields.amount ? `¥${fields.amount}` : '金额未注明'),
            this.el('p', 'transfer-direction', `${row.speaker} → ${toName}`),
            part.text ? this.el('small', 'transfer-note', part.text) : null,
            actionBox,
            this.el('div', 'transfer-foot',
                this.button('查看钱包账单', () => { this.closeDialog(); this.navigate('wallet'); }, 'link'),
                more));
        this.dialog('微信转账', card);
    }

    stickerTray(actor) {
        const search = this.input('search', this.stickerSearch || '', '搜索表情'); search.setAttribute('aria-label', '搜索表情'); search.dataset.keep = 'sticker-search';
        const scope = this.state?.scope;
        const grid = this.el('div', 'wechat-sticker-grid');
        const caption = this.el('small', 'sticker-category-name');
        const tabs = this.el('div', 'wechat-sticker-tabs');
        const draw = () => {
            const tab = this.stickerCategory || 'stickers';
            caption.textContent = tab === 'custom' ? '添加的单个表情' : tab === 'emoji' ? '常用表情' : '表情包';
            const query = search.value.trim().toLowerCase();
            const add = this.button('', () => this.addSticker(), 'sticker-add', '添加表情'); add.append(this.icon('add'));
            const custom = this.settings.customStickers || [];
            const customNames = new Set(custom.map(item => item.name));
            const rows = tab === 'stickers'
                ? [...Object.entries(STICKERS).filter(([name]) => !customNames.has(name)).map(([name, url]) => ({ name, url })), ...custom]
                : custom;
            const entries = tab === 'emoji' ? ['😀', '😁', '😂', '🥹', '🥰', '😍', '😘', '😋', '😎', '🥳', '😭', '😤', '😴', '🤔', '🙈', '👀', '👍', '👏', '🙏', '🤝', '❤️', '💔', '🌹', '🎉'].map(emoji => this.button(emoji, () => {
                const key = this.voiceMode ? 'voiceDraft' : 'draft';
                this[key] = (this[key] || '') + emoji; this.render(this.state);
            }, 'emoji-item', emoji)) : rows.filter(item => !query || item.name.toLowerCase().includes(query)).map(({ name, url }) => {
                const button = this.button('', () => this.action('send', { actor, text: name, payload: { components: [{ type: 'sticker', text: name, fields: { name, src: url } }] } }), 'sticker-item', name);
                const image = this.el('img'); image.src = url; image.alt = ''; image.loading = 'lazy';
                button.append(image, this.el('span', 'sticker-name', name));
                if (!customNames.has(name)) return button;
                const remove = this.button('×', () => {
                    this.dialog('删除表情', this.small(`确定从我的表情中删除「${name}」吗？不会删除聊天记录。`),
                        () => this.action('deleteSticker', { scope, name, url }));
                }, 'sticker-remove', '删除表情「' + name + '」');
                return this.el('div', 'sticker-custom-item', button, remove);
            });
            grid.replaceChildren(...(tab === 'emoji' ? [] : [add]), ...entries);
            for (const button of tabs.children) button.classList.toggle('active', button.dataset.tab === tab);
        };
        tabs.append(...[['emoji', 'smile', '表情'], ['custom', 'heart', '我添加的'], ['stickers', 'gift', '表情包']].map(([key, icon, title]) => {
            const button = this.iconButton(icon, title, () => { this.stickerCategory = key; draw(); }); button.dataset.tab = key; return button;
        }));
        search.oninput = () => { this.stickerSearch = search.value; draw(); };
        draw();
        return this.el('div', 'wechat-sticker-tray', tabs, this.el('label', 'sticker-search', this.icon('search'), search), caption, grid);
    }

    addSticker() {
        const name = this.input('text', '', '表情名称'); name.maxLength = 40;
        const url = this.input('url', '', 'https://… 表情图片地址');
        const file = this.input('file', ''); file.accept = 'image/png,image/jpeg,image/webp,image/gif';
        file.setAttribute('aria-label', '上传表情图片');
        const resolvedName = this.small('填写名称后保存');
        resolvedName.setAttribute('role', 'status');
        const preview = () => {
            const title = uniqueStickerName(name.value, this.settings.customStickers);
            resolvedName.textContent = title ? '保存名称：' + title + (title !== name.value.trim() ? '（已自动避开同名）' : '') : '填写名称后保存';
        };
        name.oninput = preview;
        file.onchange = () => { if (!name.value.trim() && file.files[0]) name.value = file.files[0].name.replace(/\.[^.]+$/, '').slice(0, 40); preview(); };
        const error = this.el('p', 'editor-error');
        const add = this.button('添加', async () => {
            if (!name.value.trim() || !file.files[0] && !stickerSource(url.value)) { error.textContent = '请填写名称，并上传图片或填写有效图片地址'; return; }
            if (this.settings.customStickers.length >= 100) { error.textContent = '最多添加 100 个表情'; return; }
            add.disabled = true;
            this.stickerCategory = 'custom'; this.stickerSearch = '';
            const ok = await this.action(file.files[0] ? 'stickerFile' : 'addSticker', { name: name.value.trim(), file: file.files[0], url: url.value });
            if (ok) this.closeDialog();
            else { add.disabled = false; error.textContent = '表情未保存，请检查图片后重试'; }
        }, 'wechat-primary');
        this.dialog('添加表情', this.el('div', 'form', name, file, url, resolvedName, this.small('上传的静态表情会自动压缩，最长边缩小至 256 像素；小图不放大。动图保留动画，最大 2 MiB。'),
            this.small('保存后，在设置 → 酒馆联动点击「一键安装全部联动资源」，新名称会加入世界书库存，图片会写入正文正则。'), error, add));
    }

    shareCurrentMusic(actor) {
        const state = this.musicIsland.readCurrent();
        if (!state?.loaded || !(state.title || state.trackId)) { this.dialog('分享音乐', this.small('Selene 还没有加载歌曲，播放一首后再来分享。')); return; }
        const title = state.title || '未知曲目', artist = state.artist || '未知歌手';
        const text = `分享音乐：《${title}》— ${artist}`;
        // Deliberate user message only. No runtime refs, audio URLs, keys or library data.
        const part = { type: 'link', text, fields: { kind: 'selene-music', title, artist, src: safeUrl(state.artwork) } };
        const scope = this.state?.scope, thread = this.state?.thread?.id;
        const send = this.button('发送音乐卡片', async () => {
            if (this.view !== 'chat' || scope !== this.state?.scope || thread !== this.state?.thread?.id) return;
            send.disabled = true;
            if (await this.action('send', { actor, text, payload: { components: [part] } })) this.closeDialog();
            else send.disabled = false;
        }, 'wechat-primary');
        this.dialog('分享音乐', this.el('div', 'form', this.messageComponent(part), this.small('只分享这首歌的名称、歌手和封面，不重新搜索。'), send));
    }

    async photoAlbumPicker(actor) {
        const state = this.state;
        if (!state) return;
        const oldPop = this.pop;
        let rows;
        try {
            rows = (this.resolveAlbum ? await this.resolveAlbum(state.scope, state.rows.map(row => row.id)) : state.albumRows || []).filter(photo => photo.inAlbum !== false && photo.url);
        } catch (error) {
            if (this.visible && this.state?.scope === state.scope) this.notice(error.message, true);
            return;
        }
        if (!this.visible || this.view !== 'chat' || this.state?.scope !== state.scope || this.thread !== state.thread?.id || this.state?.thread?.id !== state.thread?.id || this.pop !== oldPop) return;
        const selected = new Map();
        const error = this.el('p', 'editor-error'); error.setAttribute('role', 'alert'); error.hidden = true;
        const send = this.button('发送', async () => {
            send.disabled = true;
            for (const button of grid.children) button.disabled = true;
            const components = [...selected.values()].map(photo => ({
                type: 'photo', text: photo.description || '', fields: { photoId: photo.id, ...(photo.prompt ? { prompt: photo.prompt } : {}) },
            }));
            const text = components.map(part => '照片：' + (part.text || '图片')).join('\n');
            if (await this.action('send', { actor, text, payload: { components } })) {
                if (this.pop === dialog) this.closeDialog();
            } else {
                error.textContent = '照片未发送，请重试。'; error.hidden = false;
                send.disabled = false;
                for (const button of grid.children) button.disabled = false;
            }
        }, 'wechat-primary');
        send.disabled = true;
        const grid = this.el('div', 'attachment-album-grid', ...rows.map(photo => {
            const label = photo.description || photo.title || '相册照片';
            const button = this.button('', () => {
                if (selected.has(photo.id)) selected.delete(photo.id);
                else if (selected.size < 9) selected.set(photo.id, photo);
                else { error.textContent = '最多选择 9 张照片。'; error.hidden = false; return; }
                button.setAttribute('aria-pressed', String(selected.has(photo.id)));
                send.disabled = !selected.size;
                send.textContent = selected.size ? '发送（' + selected.size + '）' : '发送';
                error.hidden = true;
            }, 'attachment-album-photo', label);
            button.setAttribute('aria-pressed', 'false');
            const image = this.el('img'); image.src = photo.url; image.alt = ''; image.loading = 'lazy';
            button.append(image, this.el('span', 'attachment-album-check', this.icon('check')));
            return button;
        }));
        this.dialog('照片', this.el('div', 'form', rows.length ? grid : this.small('相册里还没有图片，可先在「相册」里添加。'), error, rows.length ? send : null));
        const dialog = this.pop;
    }

    attachmentEditor(type, actor, caption) {
        const names = { photo: '照片', loc: '位置', red: '红包', pay: '转账', voice: '语音', link: '链接', file: '文件' };
        const name = caption || names[type];
        const items = this.el('div', 'attachment-items');
        const entries = [];
        const add = () => {
            const text = this.el('textarea'); text.rows = 2; text.maxLength = 1800; text.placeholder = type === 'photo' ? '写下画面，或让 AI 拟定' : '名称与说明';
            const url = ['photo', 'link'].includes(type) ? this.input('url', '', '已有图片或网页地址（可选）') : null;
            const prompt = type === 'photo' ? this.el('textarea', 'attachment-photo-prompt') : null;
            if (prompt) { prompt.rows = 3; prompt.maxLength = 6000; prompt.placeholder = '英文生图提示词（可选，可只发送画面说明）'; prompt.setAttribute('aria-label', '照片英文提示词'); }
            const preview = this.el('div', 'attachment-photo-preview'); preview.hidden = true;
            const entry = { text, url, prompt, photo: null, busy: false };
            const node = this.el('div', 'attachment-item', text, type === 'photo' ? null : url);
            const choose = photo => {
                entry.photo = photo; entry.aspect = photo.aspect; text.value = photo.description || text.value; prompt.value = photo.prompt || ''; url.value = '';
                const image = this.el('img'); image.src = photo.url; image.alt = photo.description || photo.title || '所选图片';
                preview.replaceChildren(image, this.el('small', '', photo.title || '已选择相册图片'), this.button('取消图片，仅发描述', () => { entry.photo = null; preview.hidden = true; }, 'link'));
                preview.hidden = false;
            };
            if (type === 'photo') {
                const busy = value => { entry.busy = value; for (const control of node.querySelectorAll('button,input,textarea,select')) control.disabled = value; update(); };
                const ai = this.button('AI 拟定画面', async () => {
                    busy(true);
                    try {
                        const result = await this.action('draftImagePrompt', { actor, description: text.value, prompt: prompt.value });
                        if (result && node.isConnected) { text.value = result.description; prompt.value = result.prompt; entry.aspect=result.aspect; error.textContent = ''; }
                    } finally { busy(false); }
                }, 'outline');
                const generate = this.button('生成图片', async () => {
                    if (!text.value.trim() && !prompt.value.trim()) { error.textContent = '请先填写画面说明，或让 AI 生成文字草稿。'; return; }
                    busy(true);
                    try {
                        const result = await this.action('generateAttachmentImage', { aspect:entry.aspect, description: text.value, prompt: prompt.value,actor:this.actors.get(this.thread)||this.state?.thread?.members?.find(id=>id!==PLAYER) });
                        if (result && node.isConnected) { choose(result); error.textContent = ''; }
                    } finally { busy(false); }
                }, 'outline');
                entry.heading = this.el('strong', '', '照片');
                entry.remove = this.button('移除', () => { entries.splice(entries.indexOf(entry), 1); node.remove(); update(); }, 'link');
                node.prepend(this.el('div', 'attachment-item-head', entry.heading, entry.remove));
                entry.advanced = this.el('details','sheet-advanced',this.el('summary','','图片地址与英文提示词'),url,prompt);
                node.append(preview, this.el('div', 'attachment-photo-tools', ai, generate),entry.advanced);
                url.addEventListener('input', () => { entry.photo = null; preview.hidden = true; });
            }
            entries.push(entry); items.append(node); update();
        };
        const more = this.button('＋ 添加照片', add, 'link'); more.hidden = type !== 'photo';
        const error = this.el('p', 'editor-error'); error.setAttribute('role', 'alert');
        const send = this.button('发送', async () => {
            const parts = entries.map(({ text, url, prompt, photo, aspect }) => ({ type, text: text.value.trim() || (photo ? photo.description : '') || prompt?.value.trim() || '', fields: { ...(photo ? { photoId: photo.id } : safeUrl(url?.value) ? { src: safeUrl(url.value) } : {}), ...(prompt?.value.trim() ? { prompt: prompt.value.trim() } : {}), ...(aspect ? {aspect} : {}) } }));
            if (!parts.length || entries.some(({ text, url, prompt, photo }) => !text.value.trim() && !url?.value.trim() && !photo && !prompt?.value.trim() || !photo && url?.value.trim() && !safeUrl(url.value))) {
                error.textContent = '请填写画面说明或有效的图片信息。'; entries.forEach(entry=>{if(entry.advanced&&entry.url.value.trim()&&!safeUrl(entry.url.value))entry.advanced.open=true;}); return;
            }
            send.disabled = true;
            if (await this.action('send', { actor, text: parts.map(part => `${name}：${part.text || '图片'}`).join('\n'), payload: { components: parts } })) this.closeDialog();
            else send.disabled = false;
        }, 'wechat-primary');
        const update = () => { more.disabled = entries.length >= 9; send.disabled = !entries.length || entries.some(entry => entry.busy); send.textContent = type === 'photo' ? `发送 ${entries.length} 张照片` : '发送'; entries.forEach((entry,i)=>{if(entry.heading){entry.heading.textContent=entries.length===1?'画面说明':`照片 ${i+1}`;entry.remove.hidden=entries.length===1;}}); };
        add();
        this.dialog(name, this.el('div', 'form attachment-editor', items, more, type === 'photo' ? this.small('可以只发送画面说明。') : null, error, send));
    }

    revealChatNote(note) {
        const scroller = note.closest('.bubbles, .chat-search');
        if (!scroller) return;
        const scale = this.displayScale || 1;
        const bounds = note.getBoundingClientRect();
        const preview = Math.min(bounds.height, 72 * scale);
        const below = bounds.top + preview + 8 * scale - scroller.getBoundingClientRect().bottom;
        if (below > 0) scroller.scrollTop += below / scale;
    }

    // Keep mixed messages in order and let each original toggle only its own translation.
    splitTranslation(bubble, payload) {
        if (!payload?.components?.some(part => part.type === 'trans')) return null;
        const single = payload.components.length === 1;
        for (const note of bubble.querySelectorAll('.wechat-translation')) {
            const trigger = single ? bubble : note.parentElement;
            note.hidden = true;
            trigger.setAttribute('aria-expanded', 'false');
            trigger.title = '查看译文';
            trigger.onclick = event => {
                event.stopPropagation();
                note.hidden = !note.hidden;
                trigger.setAttribute('aria-expanded', String(!note.hidden));
                trigger.title = note.hidden ? '查看译文' : '收起译文';
                if (!note.hidden) this.revealChatNote(note);
            };
            if (trigger.tagName !== 'BUTTON') {
                trigger.tabIndex = 0;
                trigger.setAttribute('role', 'button');
                trigger.onkeydown = event => {
                    if (event.key !== 'Enter' && event.key !== ' ') return;
                    event.preventDefault();
                    event.stopPropagation();
                    trigger.click();
                };
            }
            if (single) {
                note.classList.add('separate');
                return note;
            }
        }
        return null;
    }

    messageComponent(part, photoContext = {}) {
        const fields = part.fields || {};
        if (part.type === 'link' && fields.kind === 'selene-music') return this.el('span', 'shared-music-card', this.musicApp.art(fields.src, 'shared-music-art'), this.el('span', 'shared-music-info', this.el('strong', '', fields.title || '分享的歌曲'), this.el('span', '', fields.artist || '未知歌手'), this.el('small', '', '♫ Selene 音乐')));
        if (part.type === 'link' && fields.postId) return this.el('span', 'shared-social-card', this.el('strong', '', fields.title || '分享的动态'), this.el('span', '', part.text), this.el('small', '', `${PLATFORMS[fields.platform] || '动态'} · ${fields.author || ''}`));
        if (part.type === 'trans') {
            const original = String(part.text || '').trim();
            const zh = String(fields.zh || '').trim();
            const note = original && zh && original !== zh ? this.el('span', 'wechat-translation',
                this.el('span', '', zh), this.el('span', 'translation-status', this.icon('check'), '已翻译')) : null;
            const source = this.el('span', 'wechat-original', original || zh || '暂无原文', note);
            source.dir = 'auto';
            return source;
        }
        if (part.type === 'file' || part.type === 'link') {
            const file = part.type === 'file';
            const title = fields.name || fields.title || part.text || (file ? '文件' : '链接');
            const detail = part.text && title !== part.text ? part.text : '';
            const meta = file ? fields.size : fields.source || safeUrl(fields.url) && new URL(fields.url).hostname;
            return this.el('span', 'wechat-share-card',
                this.el('span', 'wechat-share-copy', this.el('strong', '', title),
                    detail ? this.el('span', '', detail) : null, meta ? this.el('span', '', meta) : null),
                this.el('span', file ? 'share-symbol file-symbol' : 'share-symbol', this.icon(file ? 'notes' : 'link')));
        }
        if (part.type === 'reply') return this.el('span', 'reply-text', part.text || '');
        if (part.type === 'sys') return this.el('span', 'chat-system-message', part.text);
        if (part.type === 'voice') {
            const seconds = Number(fields.sec);
            const known = Number.isInteger(seconds) && seconds >= 1 && seconds <= 60;
            const node = this.el('span', 'wechat-voice', this.icon('voiceSignal'), this.el('span', '', known ? `${seconds}″` : '语音'));
            const width = known ? 64 + Math.min(10, seconds) * 8 + Math.max(0, seconds - 10) : 88;
            node.style.width = `${width}px`;
            return node;
        }
        if (['red', 'pay'].includes(part.type)) {
            const red = part.type === 'red';
            const curState = photoContext.walletState || fields.state || '';
            const statusKind = walletStatus(curState);
            const claimed = statusKind === 'settled' || statusKind === 'returned';
            return this.el('span', `wechat-money-card ${red ? 'red' : 'pay'}${claimed ? ' is-claimed' : ''}`, this.el('span', 'money-card-main', this.icon(red ? 'envelope' : 'transfer'),
                this.el('span', 'money-card-copy', this.el('strong', '', red ? part.text || '恭喜发财，大吉大利' : fields.amount ? `¥${fields.amount}` : '转账'),
                    this.el('small', '', curState || (red ? '查看红包' : part.text || '微信转账')))),
                this.el('span', 'money-card-footer', red ? '微信红包' : '微信转账'));
        }
        if (part.type === 'call') {
            const call = callPresentation(part);
            return this.el('span', `call-message-card${call.attention?' call-message-attention':''}`,
                this.el('span','call-message-head',this.el('span','call-message-icon',this.icon(call.icon)),
                    this.el('span','call-message-copy',this.el('strong','call-message-title',call.title),
                        call.state || call.duration ? this.el('span','call-message-meta', [call.state,call.duration].filter(Boolean).join(' · ')) : null)),
                call.note ? this.el('span','call-message-note',call.note) : null);
        }
        if (part.type === 'loc') return this.el('span', 'wechat-location-card', this.el('strong', '', fields.place || '位置分享'), this.el('small', '', part.text || ''), this.locationMap());
        if (part.type === 'sticker') {
            const name = fields.name || part.text;
            const url = stickerUrl(name, fields.src || safeUrl(part.text), this.settings.customStickers);
            if (url) {
                const image = this.el('img', 'im-sticker'); image.src = url; image.loading = 'lazy';
                const label = name && !stickerSource(name) ? name : '';
                image.alt = label ? '' : '表情';
                return label ? this.el('span', 'sticker-message', image, this.el('span', 'sticker-name', label)) : image;
            }
            return this.el('span', 'wechat-sticker-label', this.icon('smile'), name || '表情');
        }
        if (isVisual(part)) {
            const description = part.displayText || part.text || part.description;
            const video = isVideo(part);
            const metadata = { ...photoContext, video, description, prompt:visualPrompt(part), aspect:fields.aspect || part.aspect };
            const generated = this.state?.albumRows?.find(row => row.sourceId === photoContext.sourceId && row.index === (photoContext.index || 0) && row.generated);
            const url = photoSource(generated?.url || this.state?.albumRows?.find(row => row.id === fields.photoId)?.url || (video ? fields.poster : fields.src || fields.url));
            if (url) {
                const image = this.el('img', 'im-photo'); image.src = url; image.alt = description || '图片'; image.loading = 'lazy';
                image.onclick = event => { event.stopPropagation(); this.photoViewer({ ...metadata, url, title: video ? '视频封面' : '聊天图片' }); };
                return image;
            }
            const copy = this.el('span', 'im-photo-description', (video ? '视频 · ' : '') + (description || '暂无画面说明'));
            copy.onclick = event => { event.stopPropagation(); this.photoViewer({ ...metadata, title: video ? '视频封面' : '图片说明' }); };
            return copy;
        }
        return this.el('span', 'im-component', part.text || fields.name || fields.title || '暂不支持的消息');
    }

    bindAvatarPat(avatarNode, targetId, targetName) {
        if (!avatarNode?.addEventListener) return;
        let lastTap = 0;
        let lastPat = 0;
        const trigger = () => {
            const now = Date.now();
            if (now - lastPat < 600) return;
            lastPat = now;
            avatarNode.classList.remove('avatar-patted');
            void avatarNode.offsetWidth;
            avatarNode.classList.add('avatar-patted');
            avatarNode.addEventListener('animationend', () => avatarNode.classList.remove('avatar-patted'), { once: true });
            this.action?.('patChat', { targetId, targetName });
        };
        avatarNode.title = `双击拍一拍 ${targetName || '对方'}`;
        avatarNode.addEventListener('dblclick', event => { event.stopPropagation(); trigger(); });
        avatarNode.addEventListener('pointerup', event => {
            if (event.pointerType !== 'touch') return;
            const now = Date.now();
            if (lastTap && now - lastTap < 280) { lastTap = 0; trigger(); }
            else lastTap = now;
        });
    }

    showReactionPicker(anchor, row, current = '') {
        const bar = this.el('div', 'message-reaction-bar', ...REACTION_EMOJIS.map(emoji => {
            const btn = this.button(emoji, () => {
                this.closeDialog();
                this.action?.('reactMessage', { id: row.id, emoji, toggle: true });
            }, `reaction-pick${current === emoji ? ' active' : ''}`, `回应 ${emoji}`);
            return btn;
        }));
        this.dialog('贴表情回应', bar);
    }

    bindMessagePress(bubble) {
        let timer; let origin; let lastTap = 0; let lastTapPos = null;
        const cancel = () => { this.host.clearTimeout(timer); timer = null; };
        const open = () => {
            cancel();
            if (!bubble.isConnected || this.pop?.classList.contains('message-context')) return;
            this.messageMenu(this.state, bubble.messageRow, bubble);
        };
        const isSpecialCard = () => {
            const comps = bubble.messageRow?.payload?.components;
            return comps?.length === 1 && ['photo', 's-image', 'video', 's-video', 'red', 'pay', 'loc', 'link'].includes(comps[0].type);
        };
        const reactHeart = () => {
            if (!bubble.messageRow?.id || isSpecialCard() || this.pop?.classList.contains('message-context')) return;
            bubble.classList.remove('reaction-pop');
            void bubble.offsetWidth;
            bubble.classList.add('reaction-pop');
            bubble.addEventListener('animationend', () => bubble.classList.remove('reaction-pop'), { once: true });
            this.action?.('reactMessage', { id: bubble.messageRow.id, emoji: '❤️', toggle: true });
        };
        // The release click can also land on a child (including a photo or translation).
        bubble.addEventListener('click', event => {
            if (!this.pop?.classList.contains('message-context')) return;
            event.preventDefault();
            event.stopImmediatePropagation();
        }, true);
        bubble.addEventListener('pointerdown', event => {
            if (event.button !== 0) return;
            origin = [event.clientX, event.clientY]; cancel();
            timer = this.host.setTimeout(open, 450);
        });
        bubble.addEventListener('pointermove', event => { if (origin && Math.hypot(event.clientX - origin[0], event.clientY - origin[1]) > 9) cancel(); });
        bubble.addEventListener('pointerup', event => {
            cancel();
            if (event.pointerType === 'touch' && !isSpecialCard()) {
                const now = Date.now();
                const near = lastTapPos && Math.hypot(event.clientX - lastTapPos[0], event.clientY - lastTapPos[1]) < 16;
                if (lastTap && now - lastTap < 280 && near) { lastTap = 0; lastTapPos = null; reactHeart(); return; }
                lastTap = now; lastTapPos = [event.clientX, event.clientY];
            }
        });
        for (const event of ['pointercancel', 'pointerleave']) bubble.addEventListener(event, cancel);
        bubble.addEventListener('dblclick', event => {
            if (isSpecialCard()) return;
            event.stopPropagation();
            reactHeart();
        });
        bubble.addEventListener('contextmenu', event => { event.preventDefault(); open(); });
    }

    messageMenu(state, row, anchor) {
        anchor ||= [...this.content.querySelectorAll('.bubble')].find(bubble => bubble.dataset.messageId === row.id);
        const editable = row.origin === 'phone' && !state.trail.byEvent.has(row.id);
        const retry = editable && row.speakerId !== PLAYER && row.kind === 'message' && row.id === state.rows[0]?.id;
        const run = callback => () => { this.closeDialog(); callback(); };
        const currentReaction = state.prefs?.reactions?.[row.id] || '';
        const reactionBar = this.el('div', 'message-reaction-bar', ...REACTION_EMOJIS.map(emoji =>
            this.button(emoji, () => {
                this.closeDialog();
                this.action?.('reactMessage', { id: row.id, emoji, toggle: true });
            }, `reaction-pick${currentReaction === emoji ? ' active' : ''}`, `回应 ${emoji}`)
        ));
        const buttons = [
            ['copy', '复制', async () => {
                try { await this.host.navigator.clipboard.writeText(row.text); this.notice('已复制', false); }
                catch { const text = this.el('textarea'); text.value = row.text; text.readOnly = true; this.dialog('复制消息', text); text.select(); }
            }],
            ['share', '转发', () => this.forwardEditor(state, row)],
            ['star', '收藏', () => this.action('remember', { id: row.id, text: row.memory || row.text.slice(0, 300) })],
            ['highlights','存高光',()=>{
                const items=extraItems(state.prefs.extra,'highlights',state.trail);
                if(items.some(item=>item.sourceId===row.id)){this.notice('已在高光胶卷中');return;}
                const transfer=row.payload?.components?.some(c=>['red','pay'].includes(c.type));
                extraAction(this,state,'saveHighlights',{items:[{id:this.host.crypto.randomUUID(),sourceId:row.id,speaker:row.speaker,text:row.text,kind:transfer?'transfer':'chat',tag:'心动瞬间'},...items]});
            },!this.settings.extraApps],
            ['edit', '编辑', () => this.editDialog(row, 'edit'), !editable || !!row.payload?.components?.length],
            ['sync', '撤回', () => this.action('recallMessage', { id: row.id }), !editable || row.kind !== 'message'],
            ['trash', '删除', () => this.dialog('移除这条手机消息？', this.small('只移除还没进正文的手机消息。'), () => this.action('delete', { id: row.id })), !editable],
            ['quote', '引用', () => { this.quote = row.text; this.render(this.state); }],
            ['sync', row.sync === false ? '同步正文' : '仅留手机', () => this.action('toggleSync', { id: row.id }), !editable],
            ['spark', '重新生成', () => this.action('retry', { id: row.id }), !retry],
            ['messages', '详情', () => this.dialog('消息详情', this.el('div', 'form', this.el('p', 'voice-transcript', row.text), this.small(`${this.status(row, state.trail)} · 来源 #${row.floor} · 仅 ${row.audienceNames.join('、')} 可见`), this.button('长期记忆 / 当前状态', () => this.editDialog(row, 'remember'), 'outline')))],
            ['close', '关闭', () => {}],
        ];
        const grid = this.el('div', 'message-context-grid', ...buttons.map(([icon, caption, callback, disabled]) => {
            const button = this.button('', run(callback), '', caption); button.disabled = !!disabled; button.append(this.icon(icon), this.el('span', '', caption)); return button;
        }));
        this.dialog('消息操作', this.el('div', 'message-context-wrap', reactionBar, grid));
        const pop = this.pop; pop.classList.add('message-context');
        const overlay = this.el('div', 'message-context-dismiss'); overlay.onclick = () => this.closeDialog(); pop.before(overlay);
        // WebViews may hit-test again at touchend. A genuine tap starts on the new
        // surface; keyboard and assistive activation have zero click detail.
        for (const surface of [overlay, pop]) {
            let pressed = false;
            surface.addEventListener('pointerdown', () => { pressed = true; }, true);
            surface.addEventListener('pointercancel', () => { pressed = false; }, true);
            surface.addEventListener('click', event => {
                if (!pressed && event.detail > 0) {
                    event.preventDefault();
                    event.stopImmediatePropagation();
                }
                pressed = false;
            }, true);
        }
        const panel = this.panel.getBoundingClientRect();
        const rect = anchor?.getBoundingClientRect();
        const scale = this.displayScale || 1;
        const panelWidth = panel.width / scale, panelHeight = panel.height / scale;
        const width = Math.min(300, panelWidth - 24);
        pop.style.width = `${width}px`;
        const height = pop.offsetHeight;
        const center = rect ? ((rect.left + rect.right) / 2 - panel.left) / scale : panelWidth / 2;
        const left = Math.min(panelWidth - width - 12, Math.max(12, center - width / 2));
        const minTop = (this.nav.getBoundingClientRect().bottom - panel.top) / scale + 8;
        const above = rect && (rect.top - panel.top) / scale - height - 10 >= minTop;
        const top = rect ? (above ? (rect.top - panel.top) / scale - height - 10 : (rect.bottom - panel.top) / scale + 10) : minTop;
        Object.assign(pop.style, { left: `${left}px`, top: `${Math.max(minTop, Math.min(panelHeight - height - 30, top))}px` });
        pop.classList.toggle('below', !!rect && !above);
        pop.style.setProperty('--context-tip', `${Math.max(20, Math.min(width - 20, center - left))}px`);
        anchor?.classList.add('message-selected');
        this.dialogCleanup = () => { overlay.remove(); anchor?.classList.remove('message-selected'); };
    }

    forwardEditor(state, row) {
        const targets = state.threads.filter(thread => thread.members.includes(PLAYER));
        let target = state.thread?.id || targets[0]?.id;
        const choices = this.el('div', 'forward-targets');
        choices.setAttribute('role', 'group'); choices.setAttribute('aria-label', '转发给角色或群聊，可左右滑动');
        const send = this.button('发送给所选角色 / 群聊', async () => {
            send.disabled = true;
            if (await this.action('forward', { id: row.id, thread: target })) {
                if (layer) layer.remove(); else this.closeDialog();
            } else send.disabled = false;
        }, 'wechat-primary');
        for (const thread of targets) {
            const person = thread.members.length === 2 ? state.people.find(person => person.id === thread.members.find(id => id !== PLAYER)) : null;
            const choice = this.button('', () => {
                target = thread.id;
                for (const button of choices.children) button.setAttribute('aria-pressed', String(button === choice));
                send.textContent = `发送给${thread.name}`;
            }, 'forward-target', thread.name);
            choice.setAttribute('aria-pressed', String(thread.id === target));
            if (thread.members.length > 2) {
                choice.append(this.el('span', 'forward-group-avatar', ...thread.members.slice(0, 4).map(id => this.avatar(state.people.find(person => person.id === id)))));
            } else choice.append(this.avatar(person || thread));
            choice.append(this.el('span', 'forward-target-name', thread.name)); choices.append(choice);
        }
        send.disabled = !targets.length;
        const body = this.el('div', 'form forward-editor', targets.length ? choices : this.small('暂无可转发的角色或群聊'), this.el('p', 'forward-preview', `${row.payload?.title || ''} ${row.text}`.trim()), send);
        let layer;
        if (this.pop?.querySelector('.note-detail, .social-detail')) layer = this.noteSheet('分享至', body);
        else this.dialog('分享至', body);
    }

    noteSheet(title, body, page = this.pop?.querySelector('.note-detail, .social-detail')) {
        this.dismissComment?.();
        if (!page) return null;
        page.querySelector('.note-inline-layer')?.remove();
        const layer = this.el('div', 'note-inline-layer');
        const panel = this.el('div', 'note-inline-sheet', this.el('div', 'dialog-head', this.el('h3', '', title), this.button('×', () => layer.remove(), 'dismiss', '关闭输入面板')), body);
        layer.append(panel); layer.onclick = event => { if (event.target === layer) layer.remove(); };
        layer.addEventListener('keydown', event => { if (event.key === 'Escape') { event.stopPropagation(); layer.remove(); } });
        page.append(layer); panel.querySelector('textarea,input,select,button')?.focus({ preventScroll: true }); return layer;
    }

    bindCommentDismiss(panel, close) {
        this.commentCleanup?.();
        const cleanup = () => {
            this.shadow.removeEventListener('pointerdown', outside, true);
            this.doc.removeEventListener('pointerdown', outsidePhone, true);
            this.shadow.removeEventListener('keydown', escape, true);
            if (this.commentCleanup === cleanup) { this.commentCleanup = null; this.dismissComment = null; }
        };
        const dismiss = () => { cleanup(); close(); };
        const outside = event => { if (!event.composedPath().includes(panel)) dismiss(); };
        const outsidePhone = event => { if (!event.composedPath().includes(this.root)) dismiss(); };
        const escape = event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); dismiss(); } };
        this.commentCleanup = cleanup; this.dismissComment = dismiss;
        this.shadow.addEventListener('pointerdown', outside, true);
        this.doc.addEventListener('pointerdown', outsidePhone, true);
        this.shadow.addEventListener('keydown', escape, true);
    }

    commentEditor(post, quote = '') {
        this.dismissComment?.();
        const opened = this.pop;
        const input = this.el('textarea', 'social-comment-input'); input.rows = 2; input.maxLength = 2000;
        input.placeholder = quote ? '回复这条评论…' : '留下你的想法吧'; input.setAttribute('aria-label', '评论内容');
        const error = this.el('p', 'editor-error');
        const extras = this.el('div', 'comment-extras'); extras.hidden = true;
        const insert = text => {
            input.setRangeText(text, input.selectionStart, input.selectionEnd, 'end');
            input.dispatchEvent(new Event('input')); input.focus({ preventScroll: true });
        };
        const send = this.button('发送', async () => {
            if (!input.value.trim()) return;
            send.disabled = true;
            const ok = await this.action('comment', { id: post.id, text: input.value, quote });
            if (ok && this.pop === opened && opened?.querySelector('.note-detail, .social-detail')) {
                this.socialDetail(this.state, this.state.rows.find(row => row.id === post.id) || post, true);
            }
            else if (ok && this.pop === dialog) this.closeDialog();
            else { error.textContent = this.banner.firstElementChild?.textContent || '评论未保存，请重试。'; send.disabled = false; }
        }, 'comment-send'); send.disabled = true;
        input.oninput = () => { send.disabled = !input.value.trim(); error.textContent = ''; };
        const tools = this.el('div', 'comment-compose-tools',
            this.iconButton('mention', '提及联系人', () => {
                extras.hidden = false; extras.replaceChildren(...this.state.people.filter(person => person.id !== PLAYER).map(person => this.button(`@${person.name}`, () => insert(`@${person.name} `), 'comment-extra')));
            }),
            this.iconButton('smile', '选择表情', () => {
                extras.hidden = false; extras.replaceChildren(...['😊', '🥰', '😂', '👍', '❤️', '🙏', '😭', '✨'].map(emoji => this.button(emoji, () => insert(emoji), 'comment-extra')));
            }), this.el('span', 'comment-compose-spacer'), this.button('取消', () => this.dismissComment?.(), 'comment-cancel'), send);
        const body = this.el('div', 'social-comment-compose', quote ? this.el('div', 'comment-quote', quote) : null, input, extras, tools, error);
        body.dataset.platform = post.thread;
        let dialog;
        if (opened?.querySelector('.note-detail, .social-detail')) {
            const layer = this.noteSheet('', body); const panel = layer.querySelector('.note-inline-sheet'); panel.classList.add('comment-compose-sheet');
            this.bindCommentDismiss(panel, () => layer.remove());
        } else {
            this.dialog('', body); dialog = this.pop; dialog.classList.add('comment-compose-dialog');
            this.bindCommentDismiss(dialog, () => { if (this.pop === dialog) this.closeDialog(); });
        }
        input.focus({ preventScroll: true });
    }

    deleteSocial(row, post) {
        const opened = this.pop;
        const body = this.el('div', 'form', this.small('从小手机移除这条内容。已经在正文里的内容只在手机上隐藏，酒馆正文保留。'), this.button('确认删除', async () => {
            if (!(await this.action('deleteSocial', { id: row.id }))) return;
            if (row.kind === 'post') this.closeDialog();
            else if (post && this.pop === opened) this.socialDetail(this.state, this.state.rows.find(item => item.id === post.id) || post, true);
            else this.closeDialog();
        }, 'outline danger'));
        if (opened?.querySelector('.note-detail, .social-detail')) this.noteSheet(row.kind === 'post' ? '删除动态？' : '删除评论？', body);
        else this.dialog(row.kind === 'post' ? '删除动态？' : '删除评论？', body);
    }

    socialPreview(post) {
        if (post.thread === 'redbook') return this.noteDetail(this.state, post);
        if (['forum', 'weibo', 'douyin'].includes(post.thread)) return this.socialDetail(this.state, post);
        const header = this.el('div', 'social-detail-head', this.iconButton('back', `返回${PLATFORMS[post.thread] || '动态'}`, () => this.closeDialog()), this.el('strong', '', post.speaker), this.el('span'));
        const body = this.el('div', 'social-detail-scroll', post.payload?.title ? this.el('h2', '', post.payload.title) : null,
            this.el('p', 'post-text', post.text), this.socialMedia(this.state, post), this.socialReplies(this.state, post));
        this.dialog(post.payload?.title || `${post.speaker}的动态`, this.el('div', 'social-detail social-preview', header, body));
        this.pop.classList.add('social-detail-dialog'); this.pop.dataset.postId = post.id;
    }

    editDialog(row, action) {
        const input = this.el('textarea'); input.rows = 5; input.maxLength = action === 'edit' ? 2000 : 300; input.value = action === 'edit' ? row.text : (row.memory || row.suggestedMemory || row.text.slice(0, 300));
        this.dialog(action === 'edit' ? '编辑消息' : '确认长期记忆', this.el('div', 'form', input, action === 'remember' ? this.small('只在当前剧情里有效，也只有看得到这条消息的角色知道。清空即可移除。') : null), () => this.action(action, { id: row.id, text: input.value }));
    }

    contacts(state) {
        const list = this.el('div', 'list');
        const people = state.people.filter(person => person.id !== PLAYER && !contactDeleted(person, state.prefs));
        for (const person of people) {
            const row = this.button('', () => this.contactProfile(person), 'list-row');
            row.append(this.avatar(person), this.el('span', 'list-info', this.el('strong', '', person.name), this.el('small', '', person.source || '手动联系人')), this.icon('right'));
            list.append(row);
        }
        const scan = () => this.contactScanner(state);
        const manage = () => this.dialog('联系人管理', this.el('div', 'form',
            this.button('扫描联系人', scan, 'outline'),
            this.button('刷新已有档案', () => { this.closeDialog(); this.action('scan'); }, 'outline'),
            this.button('已删除', () => this.deletedConversations(this.state), 'outline')));
        const bar = this.el('div', 'contact-directory-bar',
            this.el('span', 'contact-directory-count', this.icon('contacts'), this.el('strong', '', people.length + ' 位联系人')),
            this.button('扫描联系人', scan, 'link scan-trigger'), this.iconButton('more', '联系人管理', manage));
        const screen = this.el('div', 'screen contacts-screen', this.heading('通讯录', 'PEOPLE', this.iconButton('add', '新增联系人', () => this.contactEditor())),
            bar, state.scanFailed ? this.small('世界书暂不可用，仍可扫描角色卡和近期正文。') : null, list);
        return this.el('div', 'wechat-tab-shell', screen, this.wechatTabBar(state, 'contacts'));
    }

    contactProfile(person) {
        const current = this.state.people.find(item => item.id === person.id) || person;
        const back = () => this.contactProfile(current);
        const nickname = socialNickname(current, this.settings);
        const remark = this.settings.contactRemarks?.[current.id] || this.settings.contactRemarks?.[current.name] || '';
        const openChat = () => { this.closeDialog(); this.navigate('chat', threadKey([PLAYER, current.id])); };
        const aliases = [...new Set([...(current.aliases || []), ...String(this.settings.socialAliases || '').split('\n').map(line => line.split(/[=＝]/)).filter(([, target]) => [current.id, current.name].includes(target?.trim())).map(([name]) => name.trim())])];
        const avatar = this.button('', () => this.avatarEditor(current, back), 'contact-profile-avatar', '修改人物头像');
        avatar.append(this.avatar(current, 'large'), this.el('span', 'contact-avatar-edit', this.icon('camera')));
        const hero = this.el('div', 'contact-profile-hero', avatar, this.el('h2', '', current.name),
            nickname !== current.name ? this.el('p', 'contact-nickname', nickname) : null);
        const actions = this.el('div', 'contact-profile-actions',
            this.actionOption('messages', '发消息', '打开与此人物的会话', openChat),
            this.actionOption('photo', '头像', '上传图片或使用角色卡头像', () => this.avatarEditor(current, back)));
        const details = this.el('div', 'contact-profile-info', this.el('div', '', this.el('span', '', '原名'), this.el('strong', '', current.name)),
            this.el('div', '', this.el('span', '', '网名'), this.el('strong', '', nickname)),
            this.el('div', '', this.el('span', '', '联系人备注'), this.el('strong', '', remark || '未设置')),
            aliases.filter(alias => alias !== nickname && alias !== remark).length ? this.el('div', '', this.el('span', '', '已识别外号'), this.el('strong', '', aliases.filter(alias => alias !== nickname && alias !== remark).join('、'))) : null,
            current.notes ? this.el('div', '', this.el('span', '', '人物资料'), this.el('p', '', current.notes)) : null);
        this.fullPage('人物资料', this.el('div', 'wechat-page-body contact-profile', hero, actions, details,
            this.button('更多设置', () => this.dialog('联系人设置', this.el('div','form',
                this.button('设置联系人备注', () => this.socialNicknameEditor(this.state,current.id,'',true),'outline'),
                this.button('设置拍一拍', () => this.patSuffixEditor(this.state,current.id),'outline'),
                this.button('设置社交网名', () => this.socialNicknameEditor(this.state,current.id),'outline'),
                this.button('聊天背景', () => { this.closeDialog(); this.navigate('chat', threadKey([PLAYER, current.id])); this.action('refresh').then(() => this.backgroundEditor(this.state, { type: 'chat', thread: threadKey([PLAYER,current.id]), scope: this.state.scope })); },'outline'),
                this.button('删除联系人',()=>this.removeConversation(this.state,current,false),'outline danger'))),'outline')));
    }

    removeConversation(state, target, group) {
        if (!target) return;
        this.dialog(group ? '删除群聊？' : '删除联系人？', this.el('div', 'form',
            this.el('strong', '', target.name), this.small(group
                ? '从当前聊天的小手机移除这个群聊，其中还没进正文的消息不再同步。历史记录保留，可在通讯录 → 已删除恢复。'
                : '从当前聊天的小手机通讯录和私聊列表移除，还没进正文的私聊不再同步。群内身份和历史记录保留；不会删除酒馆角色卡或世界书。可在通讯录 → 已删除恢复。'),
            this.button('确认删除', async () => { await this.action(group ? 'deleteGroup' : 'deleteContact', { id: target.id }); }, 'outline danger')));
    }

    deletedConversations(state) {
        const contacts = Object.entries(state.prefs.deletedContacts || {}).filter(([, name]) => name).map(([id, name]) => ({ id, name, kind: 'Contact' }));
        const groups = state.groups.filter(group => state.prefs.deletedThreads?.[group.id]).map(group => ({ ...group, kind: 'Group' }));
        this.dialog('已删除的联系人与群聊', this.el('div', 'form', this.small('恢复后显示原有记录；已经进过正文的消息不会再发一次。'),
            ...[...contacts, ...groups].map(item => this.el('div', 'deleted-conversation-row', this.el('span', '', item.name), this.button('恢复', async () => { await this.action(`restore${item.kind}`, { id: item.id, ...(item.kind === 'Group' && !item.members.includes(PLAYER) ? { owner: item.members.find(id => state.people.some(person => person.id === id)) } : {}) }); }, 'outline'))),
            !contacts.length && !groups.length ? this.small('暂无已删除的联系人或群聊。') : null));
    }

    postEditor(state, generate = false, initialTags = '') {
        const platform = this.view;
        let mode = generate ? 'ai' : 'manual';
        const authors = state.people.filter(person => person.id !== PLAYER);
        const actor = this.select(authors.map(person => [person.id, person.name]), authors[0]?.id || '');
        actor.setAttribute('aria-label', '动态发布角色');
        actor.className = 'visually-hidden-select';
        const actorStrip = this.el('div', 'avatar-choice-strip');
        const actorButtons = authors.map(person => {
            const btn = this.button('', () => {
                actor.value = person.id;
                syncActors();
                update();
            }, `avatar-choice${person.id === actor.value ? ' is-selected' : ''}`, `选择${person.name}`);
            btn.append(this.avatar(person), this.el('span', '', person.name));
            return btn;
        });
        const syncActors = () => actorButtons.forEach((btn, i) => btn.classList?.toggle?.('is-selected', authors[i].id === actor.value));
        actorStrip.append(...actorButtons);
        actor.onchange = () => { syncActors(); update(); };
        const choices = postCounts(PLATFORMS[platform]);
        const count = this.select(choices.map(value => [String(value), `最多 ${value} 条`]), platform === 'x' ? '7' : '1');
        count.setAttribute('aria-label', '生成动态条数');
        count.className = 'post-pill-select';
        const heat = this.select([['auto', '随剧情'], ['hot', '热门']], 'auto');
        heat.setAttribute('aria-label', '动态热度');
        heat.className = 'post-pill-select';
        const countWrap = this.el('div', 'post-pill-row', count, heat);
        const title = this.input('text', '', '加个标题（选填）');
        const tags = this.input('text', initialTags || '', '#话题（选填）');
        const media = this.el('textarea'); media.placeholder = '图片链接或画面描述，每行一张（最多 9 张）'; media.rows = 2;
        const text = this.el('textarea', 'post-composer-input'); text.rows = 4; text.maxLength = 2000;
        const scope = this.select([['public', '公开可见'], ['all', '联系人可见'], ['selected', '部分可见']], 'public');
        scope.setAttribute('aria-label', '动态可见范围');
        scope.className = 'post-pill-select';
        const checks = this.peopleChecks(state); checks.node.hidden = true;
        scope.onchange = () => {
            heat.hidden = scope.value !== 'public';
            checks.node.hidden = scope.value !== 'selected';
        };
        const extras = this.el('div', 'post-extras-panel', title, media, tags);
        extras.hidden = !initialTags;
        const mediaChip = this.button('＋ 标题与配图', () => { extras.hidden = !extras.hidden; }, 'post-tool-chip');
        const profile = this.settings.apiProfiles?.find(row => row.id === this.settings.platformApis?.[platform]);
        const apiNote = this.el('small', 'post-api-hint', `${PLATFORMS[platform]} · ${profile?.name || '默认连接'}`);
        const inject = this.input('checkbox', platform !== 'x' && this.settings.socialSync?.[platform] === true);
        const syncField = this.el('label', 'field switch post-sync-mini', this.el('span', '', platform === 'x' ? '同步进故事（关闭仅留作番外）' : '带入后续故事'), inject);
        const tabManual = this.button('我自己发', () => { mode = 'manual'; update(); }, 'seg-btn');
        const tabAi = this.button('让角色发', () => { mode = 'ai'; update(); }, 'seg-btn');
        const seg = this.el('div', 'segmented-control', tabManual, tabAi);
        const submit = this.button('', () => {
            this.closeDialog();
            this.action(mode === 'ai' ? 'postActor' : 'post', { actor: actor.value, count: Number(count.value), hot: scope.value === 'public' && heat.value === 'hot', text: text.value, platform, inject: inject.checked,
                payload: { title: title.value, tags: tags.value, media: media.value.split('\n').map(text => text.trim()).filter(Boolean).slice(0, 9).map(text => ({ type: platform === 'douyin' && !safeUrl(text) ? 's-video' : 's-image', text: safeUrl(text) ? '图片' : text, ...(safeUrl(text) ? { fields: { src: safeUrl(text) } } : {}) })) }, visibility: scope.value, public: scope.value !== 'selected', members: checks.selected() });
        }, 'primary');
        const emptyActors = !authors.length ? this.small('还没有可选择的角色，请先添加联系人。') : null;
        const aiHeader = this.el('div', 'post-ai-header', emptyActors || actorStrip, countWrap);
        const update = () => {
            const ai = mode === 'ai';
            tabManual.classList?.toggle?.('is-active', !ai);
            tabAi.classList?.toggle?.('is-active', ai);
            scope.onchange();
            aiHeader.hidden = !ai;
            apiNote.hidden = !ai;
            mediaChip.hidden = ai;
            if (ai) extras.hidden = true;
            text.placeholder = ai ? '想看 TA 发点什么？留空就按近期日常自由发挥…' : '这一刻的想法…';
            submit.textContent = ai ? (Number(count.value) > 1 ? `生成 ${count.value} 条动态` : '让 TA 发一条') : '发布';
            submit.disabled = ai && !actor.value;
        };
        count.onchange = update;
        update();
        this.dialog(`发布到${PLATFORMS[platform]}`, this.el('div', 'form post-editor', seg, aiHeader, text, mediaChip, extras, this.el('div', 'post-bottom-row', scope, apiNote), checks.node, syncField, submit));
    }

    regeneratePostImages(post) {
        const media = post.payload?.media || [];
        const choices = media.map((part, index) => ({ part, index })).filter(({ part }) => isVisual(part));
        if (!choices.length) return null;
        const open = ({ part, index },button) => this.quickGenerate({ sourceId: post.id, index, ownerId: post.speakerId, title: post.payload?.title, description: part.text, prompt: part.fields?.prompt, url: photoSource(this.state?.albumRows?.find(row => row.sourceId === post.id && row.index === index && row.generated)?.url || visualUrl(part)) },button);
        return this.button('重新生成图片', event => {
            if (choices.length === 1) return open(choices[0],event.currentTarget);
            const body = this.el('div', 'form', ...choices.map(item => this.button(`第 ${item.index + 1} 张 · ${String(item.part.text || '').slice(0, 35) || '图片'}`, event => { this.closeDialog(); open(item,event.currentTarget); }, 'outline')));
            this.dialog('选择要重新生成的图片', body);
        }, 'outline');
    }

    bindPhotoGesture(node, photo) {
        node.classList.add('photo-gesture');
        let timer = null;
        const edit = () => { if (timer) this.host.clearTimeout(timer); timer = null; this.imageEditor(photo); };
        node.addEventListener('click', event => {
            event.stopPropagation();
            if (timer) { edit(); return; }
            timer = this.host.setTimeout(() => { timer = null; if (node.isConnected) this.photoViewer(photo); }, 380);
        });
        node.addEventListener('keydown', event => { if (event.key === 'Enter' && event.altKey) { event.preventDefault(); edit(); } });
        return node;
    }

    photoActions(photo) {
        const actions = this.el('div', 'photo-actions');
        const generated = this.state?.albumRows?.find(row => row.sourceId === photo.sourceId && row.index === (photo.index || 0) && row.generated);
        const url = generated?.url || photo.url;
        if (url) actions.append(this.button('保存相册', () => this.action('savePhoto', { ...photo, url }), 'link'));
        if (photo.description) { const generate = this.button('重新生成', event => this.quickGenerate({ ...photo, url },event.currentTarget), 'link'); actions.append(generate); }
        return actions;
    }

    photoDraft(photo) {
        if (!photo.sourceId || photo.editorDraft) return photo;
        const cached = this.state?.photoSources?.find(item => item.sourceId === photo.sourceId && item.index === (photo.index || 0));
        return cached ? { ...photo, video:cached.video, localPrompt:cached.localPrompt, description: cached.description || photo.description, prompt: cached.prompt, aspect:cached.aspect } : photo;
    }

    async quickGenerate(photo, button, gallery) {
        const draft = this.photoDraft(photo);
        if (!draft.description && !draft.prompt) return this.imageEditor(draft);
        const scope = this.state.scope;
        button.disabled = true;
        try {
            const result = await this.action('generateImage', { ...draft, quick:true, count:1, inAlbum:!draft.sourceId, keepNote:!!draft.sourceId });
            if (result && gallery && button.isConnected && this.state.scope === scope) {
                button.closest('.note-inline-sheet')?.remove();
                this.photoViewer(result, gallery.map(item => item.sourceId === photo.sourceId && item.index === photo.index ? result : item));
            }
        } finally { button.disabled = false; }
    }

    imagePresetPicker(photo) {
        const config = this.state?.imageConfig;
        const presets = config?.promptPresets || [];
        const current = presets.find(p => p.id === config.activePromptPreset);
        const picker = this.select([['',current ? '跟随设置 · '+current.name : '跟随生图设置'], ...presets.map(p=>[p.id,p.name])], photo.imagePresetId || '');
        if (picker.selectedIndex < 0) picker.value = '';
        picker.setAttribute('aria-label','本次画师串');
        return this.el('label','image-preset-picker',this.el('span','','本次画师串'),picker);
    }

    photoViewer(photo, gallery = []) {
        const source = this.state?.rows.find(row => row.id === photo.sourceId && row.kind === 'post');
        photo = this.photoDraft(photo);
        if (source && !gallery.length) gallery = (this.state.photoSources || []).filter(item => item.sourceId === source.id);
        let layer;
        const stored = this.state?.albumRows?.find(row => row.id === photo.id) || this.state?.albumRows?.find(row => photo.sourceId && row.sourceId === photo.sourceId && row.index === (photo.index || 0) && row.url === photo.url) || (photo.generated&&photo.id?photo:null);
        const url = photoSource(photo.url);
        const content = url ? this.el('img', 'album-full-image') : this.el('div', 'photo-description-preview', this.el('p', 'photo-description', photo.description || '暂无画面说明'));
        if (url) {
            content.src = url; content.alt = photo.description || photo.title || '图片';
            // Preserve native image context menus and the mobile long-press save action.
            content.draggable = true;
            content.addEventListener('dblclick', () => { if (!photo.readOnly && content.isConnected) this.imageEditor(photo); });
        }
        if (!url) content.addEventListener('dblclick', () => { if (!photo.readOnly && content.isConnected) this.imageEditor(photo); });
        let lastTouch = 0;
        content.addEventListener('pointerup', event => {
            if (event.pointerType !== 'touch' || photo.readOnly) return;
            const now = Date.now();
            if (lastTouch && now - lastTouch < 380 && content.isConnected) { lastTouch = 0; this.imageEditor(photo); } else lastTouch = now;
        });
        const artist = !photo.readOnly && (photo.description || photo.prompt) ? this.imagePresetPicker(photo) : null;
        if (artist) artist.onchange = event => { photo = { ...photo, imagePresetId:event.target.value }; };
        const body = this.el('div', 'form photo-viewer',
            gallery.length > 1 ? this.el('div', 'generated-gallery-nav', ...gallery.map((item, index) => this.button(`第 ${index + 1} 张`, () => this.photoViewer(item, gallery), (item.id === photo.id || item.sourceId === photo.sourceId && item.index === photo.index) ? 'outline active' : 'link'))) : null,
            artist,
            artist ? this.el('div','photo-quick',
                this.button(url ? '重新生成图片' : '生成图片', event => this.quickGenerate(photo,event.currentTarget,gallery), 'primary'),
                this.button('编辑', () => this.imageEditor(photo), 'outline')) : null,
            content, url && photo.description ? this.el('p', 'photo-description', photo.description) : null,
            photo.generated ? this.small('AI 生成图片') : null,
            (stored?.requestPrompt||photo.requestPrompt)?this.el('details','photo-prompt-preview',this.el('summary','','本次小手机发送的提示词'),this.el('p','photo-description',stored?.requestPrompt||photo.requestPrompt),this.small('负向：'+(stored?.requestNegative||photo.requestNegative||'未填写'))):null, photo.warning ? this.small(photo.warning) : null,
            url ? this.small(photo.readOnly ? '手机可长按图片保存。' : '手机可长按图片保存；双击图片打开生图面板。') : null,
            url && !photo.readOnly ? this.button('保存到我的相册', () => this.action('savePhoto', { ...photo, ownerId: PLAYER, inAlbum: true }), 'outline') : null,
            photo.readOnly ? null : isEnglishPrompt(photo.prompt) ? this.el('details', 'photo-prompt-preview', this.el('summary', '', (photo.video ? '封面英文提示词' : '英文生图提示词') + (photo.localPrompt ? ' · 本地补词' : '')), this.el('p', 'photo-description', photo.prompt)) : this.button('AI 生成提示词', async event => {
                const button = event.currentTarget; button.disabled = true;
                const result = await this.action('draftImagePrompt', photo);
                if (result && button.isConnected) this.photoViewer({ ...photo, ...result }, gallery);
                else button.disabled = false;
            }, 'outline'),
            stored && !photo.readOnly ? this.button('删除图片', async () => {
                if (await this.action('deletePhoto', { id: stored.id })) { if (layer) layer.remove(); else this.closeDialog(); }
            }, 'outline danger') : null);
        if(source?.thread==='douyin'){
            body.classList.add('wechat-page-body');
            this.fullPage(photo.title||'图片',body,null,()=>this.closeDialog());this.pop.classList.add('photo-viewer-page');
        }
        else if (this.pop?.querySelector('.note-detail, .social-detail')) layer = this.noteSheet(photo.title || '图片', body);
        else this.dialog(url ? photo.title || '图片' : '图片说明', body);
    }

    albumView(state) {
        const owner = this.select(state.people.map(person => [person.id, person.id === PLAYER ? '我的相册' : `${person.name}的相册`]), this.albumOwner || PLAYER);
        owner.setAttribute('aria-label', '选择相册');
        owner.onchange = () => { this.albumOwner = owner.value; this.action('refresh'); };
        const sources = (state.photoSources || []).filter(row => row.ownerId === owner.value);
        const stored = (state.albumRows || []).filter(row => row.ownerId === owner.value && row.inAlbum !== false);
        const rows = [...stored, ...sources.filter(row => !stored.some(saved => saved.sourceId === row.sourceId && saved.index === row.index))];
        const collectionMode = this.albumMode === 'collections';
        const grid = collectionMode ? null : this.el('div', 'album-grid', ...rows.map(photo => {
            const button = this.bindPhotoGesture(this.button('', () => {}, 'album-tile', '单击查看，双击生图'), photo);
            if (photo.url) { const image = this.el('img'); image.loading = 'lazy'; image.decoding = 'async'; image.src = photo.url; image.alt = photo.description || '图片'; button.append(image); }
            else button.append(this.icon('photo'), this.el('span', '', photo.description || '图片描述'));
            if (photo.generated) button.append(this.el('small', 'generated-badge', 'AI'));
            return button;
        }));
        const tabs=this.el('div','photos-tabs',...['图库','相簿'].map((name,index)=>this.button(name,()=>{this.albumMode=index?'collections':'library';this.render(this.state);},collectionMode===!!index?'active':'')));
        const collections=this.el('div','photos-collections',...state.people.map(person=>this.button(person.id===PLAYER?'我的相册':person.name,()=>{this.albumOwner=person.id;this.albumMode='library';this.action('refresh');},'photos-collection')));
        const screen=this.el('div', 'screen album-screen',this.el('div','album-scroll', this.heading(collectionMode?'相簿':'图库', 'PHOTOS', this.iconButton('add', '添加到相册', () => this.photoImport())), this.el('div','album-toolbar',owner,this.button('生图',()=>this.imageEditor({ownerId:owner.value}),'outline','生成新图片')),
            this.el('span','album-count',`${rows.length} 张可见图片 · ${owner.value===PLAYER?'我的相册':'角色相册'}`), collectionMode ? collections : rows.length ? grid : this.el('div', 'photos-empty',this.icon('photo'),this.el('strong','','这里会留下你的照片'),this.small('添加照片，或双击正文中的图片描写开始生图。')),
            state.next ? this.button('载入更早的图片来源', () => this.action('more'), 'link') : null),tabs);
        screen.querySelector('.album-scroll').dataset.albumKey=owner.value+':'+collectionMode;
        return screen;
    }

    photoImport() {
        const url = this.input('url', '', '图片地址（或上传本地图片）');
        const file = this.input('file', ''); file.accept = 'image/png,image/jpeg,image/webp,image/gif';
        const description = this.input('text', '', '图片说明（可选）');
        this.dialog('添加相册图片', this.el('div', 'form', file, url, description, this.small('静态原图最大 20 MiB，上传时自动适量压缩。')), () => this.action('savePhoto', { file: file.files[0], url: url.value, description: description.value }));
    }

    imageView(state) {
        const recent=(state.albumRows||[]).filter(photo=>photo.generated).slice(0,6);
        return this.el('div','screen image-studio',this.heading('画面工坊','IMAGE STUDIO',this.iconButton('settings','生图设置',()=>this.imageSettingsPanel())),
            this.imageEditor({},true),
            this.el('div','studio-recent-head',this.el('strong','','最近生成'),this.button('全部相册',()=>this.navigate('album'),'link')),
            recent.length?this.el('div','studio-recent',...recent.map(photo=>(()=>{const button=this.bindPhotoGesture(this.button('',()=>{},'album-tile','查看最近生成图片'),photo);const image=this.el('img');image.src=photo.url;image.alt=photo.description||'最近生成图片';image.loading='lazy';button.append(image);return button;})())):this.small('生成后的图片会保留在这里。'));
    }

    imageEditor(photo = {},inline=false) {
        if(inline){if(this.studioDraft?.scope===this.state?.scope)photo=this.studioDraft.photo;else if(this.state?.imageDraft)photo={...this.state.imageDraft,editorDraft:true};}
        photo = this.photoDraft(photo);
        const state = this.state;
        const taskId = `manual-image:${Date.now()}:${Math.random().toString(36).slice(2)}`;
        const owner = this.select(state.people.map(person => [person.id, person.id === PLAYER ? '我' : person.name]), photo.ownerId || PLAYER); owner.setAttribute('aria-label', '图片人物');
        if (!owner.value) owner.value = PLAYER;
        const count = this.select([['1', '1 张'], ['2', '2 张'], ['3', '3 张'], ['4', '4 张']], String(photo.count||1)); count.setAttribute('aria-label', '生图数量');
        const description = this.el('textarea'); description.rows = 4; description.maxLength = 2000; description.value = photo.description || ''; description.placeholder = '描述画面、人物、服装、场景和光线'; description.setAttribute('aria-label', '生图画面描述');
        const english = this.el('textarea'); english.rows = 4; english.maxLength = 6000; english.value = photo.prompt || ''; english.placeholder = 'English prompt, single standalone image…'; english.setAttribute('aria-label', '英文生图提示词');
        const reference = this.el('textarea'); reference.rows = 4; reference.maxLength = 4000; reference.value=photo.characterProfile||''; reference.placeholder = '人物外观参考（可选）';
        const error = this.el('p', 'editor-error');
        let layer;
        const stored=(state.albumRows||[]).find(row=>row.id===photo.id)||(state.albumRows||[]).find(row=>photo.sourceId&&row.sourceId===photo.sourceId&&row.index===(photo.index||0)&&row.generated)||(photo.generated&&photo.id?photo:null);
        const artist = this.imagePresetPicker(photo);
        const preset = artist.querySelector('select');
        const personField = this.el('label', 'field', photo.sourceId ? '图片人物' : '图片人物 / 相册', owner);
        const promptField = this.el('details','image-prompt-fields',this.el('summary','','英文提示词 · 可选编辑'),this.el('label', 'field', '英文生图提示词（留空使用画面说明）', english));
        const fields = this.el('div', 'form image-options',
            this.button('AI 生成画面说明与提示词', async event => {
                const button = event.currentTarget; const title = button.textContent;
                button.disabled = true; button.textContent = '正在重新生成提示词…';
                try {
                    const result = await this.action('draftImagePrompt', { ...photo,imagePresetId:preset.value,actor:owner.value,ownerId:owner.value, description: description.value, prompt: english.value, characterProfile: reference.value });
                    if (result && this.state?.scope===state.scope) {
                        if(inline){this.studioDraft={scope:state.scope,photo:{...captureDraft(),...result,englishOpen:true}};if(this.view==='imagegen'&&!this.pop)this.render(this.state);}
                        else if(button.isConnected){photo = {...photo,localPrompt:false,aspect:result.aspect};description.value=result.description;english.value=result.prompt;english.closest('details').open=true;captureDraft();error.textContent=result.saved?'英文提示词已保存；点击下方重新生成，才会应用到图片。':'英文提示词已填入；点击下方生成图片应用。';updateSummary();}
                    }
                } finally { button.disabled = false; button.textContent = title; }
            }, 'outline'), this.el('details','image-prompt-fields',this.el('summary','','人物外观参考 · 可选'),reference), this.small('生成图片直接使用填写内容；需要 AI 整理时，请手动点击上方按钮（使用默认文本 API）。'),
            this.button('保存画面与提示词',async event=>{
                const button=event.currentTarget;button.disabled=true;
                try{const draft=captureDraft();if(await this.action('saveImagePrompt',draft)){error.textContent='画面与提示词已保存；重新生成后才更新图片。';}}
                finally{button.disabled=false;}
            },'outline'),
            this.el('label', 'field', '生成数量', count),
            this.small(`连接：${({ tavern: '跟随酒馆', direct: '独立直连', proxy: '自定义代理' })[state.imageConfig?.mode || 'tavern']} · 模型：${state.imageConfig?.model || '未指定模型'}`),
            this.small(`多张图片逐张请求；中途取消或失败会停止。${photo.sourceId ? '已完成图片保留为当前配图，可另存相册。' : '已完成图片保留在相册。'}`));
        const submit = this.button(photo.sourceId || photo.url ? '重新生成' : '生成图片', () => {
                if (!description.value.trim() && !english.value.trim()) { error.textContent = '请填写生图提示词或画面描述'; return; }
                captureDraft();
                if (layer) layer.remove(); else if(!inline)this.closeDialog();
                this.action('generateImage', { ...photo, imagePresetId:preset.value, inAlbum: !photo.sourceId, taskId, count: Number(count.value), keepNote: !!photo.sourceId, rememberPrompt: !!photo.sourceId, description: description.value, prompt: english.value, characterProfile: reference.value, ownerId: owner.value });
            }, 'primary');
        const tools = this.el('div','form image-tools', photo.url ? this.button('保存当前图片到相册', () => this.action('savePhoto', photo), 'outline') : null,
            stored ? this.button('删除当前生成图',async()=>{
                if(await this.action('deletePhoto',{id:stored.id})){
                    if(layer)layer.remove();else this.closeDialog();
                    const post=this.state?.rows.find(row=>row.id===photo.sourceId);
                    if(post&&this.pop?.querySelector('.note-detail'))this.noteDetail(this.state,post);
                    else if(post&&this.pop?.querySelector('.social-detail'))this.socialDetail(this.state,post);
                }
            },'outline danger') : null,
            this.button('生图设置', () => {
                const draft=captureDraft();const scope=state.scope;
                this.imageSettingsPanel(false,()=>{
                    if(this.state?.scope!==scope)return;
                    if(inline){this.render(this.state);return;}
                    const post=this.state.rows?.find(row=>row.id===photo.sourceId);
                    if(layer&&post&&post.thread==='redbook')this.noteDetail(this.state,post);
                    else if(layer&&post&&PLATFORMS[post.thread])this.socialDetail(this.state,post);
                    this.imageEditor(draft);
                });
            }, 'link'));
        const summary = this.el('summary', '', '更多设置');
        const detail = this.el('small', '');
        summary.append(detail);
        const imageConfig = state.imageConfig || {};
        const sizeKey = imageSizeKey(imageConfig);
        const updateSummary = () => {
            promptField.querySelector('summary').textContent = (photo.video ? '封面英文提示词' : '英文提示词') + (photo.localPrompt && english.value === photo.prompt ? ' · 本地补词' : english.value.trim() ? ' · 生图优先使用' : ' · 当前使用画面说明');
            detail.textContent = [owner.selectedOptions[0]?.textContent, count.value+' 张'].filter(Boolean).join(' · ');
            const size = imageConfig[sizeKey]==='auto' ? imageSize(imageConfig,{aspect:photo.aspect,description:description.value,prompt:english.value},sizeKey) : '';
            submit.textContent = [photo.sourceId || photo.url ? '重新生成' : '生成图片', size.replace('x','×'), Number(count.value)>1?count.value+' 张':''].filter(Boolean).join(' · ');
        };
        const more = this.el('details','image-more',summary);
        const body = this.el('div','form image-editor');
        if(inline) body.append(personField,description,artist,promptField,fields,error,submit,tools);
        else {
            more.append(personField,fields,tools);
            more.open=!!photo.moreOpen;
            body.classList.add('quick-image');
            body.append(description,artist,promptField,more,this.el('div','image-submit',error,submit));
        }
        body.addEventListener('input',updateSummary);
        body.addEventListener('change',updateSummary);
        updateSummary();
        const captureDraft=()=>{
            const draft={...photo,imagePresetId:preset.value,moreOpen:more.open,editorDraft:true,ownerId:owner.value,count:Number(count.value),description:description.value,prompt:english.value,characterProfile:reference.value,englishOpen:english.closest('details')?.open};
            if(inline)this.studioDraft={scope:state.scope,photo:draft};return draft;
        };
        if(photo.englishOpen)english.closest('details').open=true;
        if(inline){body.addEventListener('input',captureDraft);body.addEventListener('change',captureDraft);return body;}
        if (this.pop?.querySelector('.note-detail, .social-detail')) layer = this.noteSheet('图片与生图', body);
        else this.dialog(photo.sourceId || photo.url ? '重新生成图片' : '生成图片', body);
    }

    clearNotificationsButton(rows) {
        const button = this.button('×', () => this.action('clearNotifications'), 'notifications-clear', '清除全部通知');
        button.disabled = !rows.length; return button;
    }

    notifications(state) {
        const notifications = notificationRows(state.rows, state.prefs, PLAYER);
        const rows = notifications.slice(0, 35);
        return this.el('div', 'screen notifications-screen', this.heading('通知中心', 'UPDATES', this.clearNotificationsButton(notifications)), ...rows.map(row => {
            const entry = this.button('', () => this.navigate(['message', 'call'].includes(row.kind) ? 'chat' : row.thread, ['message', 'call'].includes(row.kind) ? row.thread : null), 'notification');
            entry.append(this.el('span', 'notification-icon', this.icon(row.kind === 'message' ? 'messages' : row.kind === 'call' ? 'phoneCalls' : 'notifications')), this.el('span', 'list-info', this.el('strong', '', `${row.speaker} · ${label[row.kind]}`), this.el('small', '', row.text)));
            return entry;
        }), rows.length ? null : this.el('p', 'empty', '暂无通知。'));
    }

    input(type, value, placeholder = '') {
        const node = this.el('input'); node.type = type;
        if (type === 'checkbox') node.checked = value;
        else node.value = value ?? '';
        node.placeholder = placeholder;
        return node;
    }

    select(choices, value) {
        const node = this.el('select');
        for (const [id, caption] of choices) { const option = this.el('option', '', caption); option.value = id; node.append(option); }
        node.value = value; return node;
    }

    wallpaperLibraryView() {
        const library = this.settings.wallpaperLibrary || [];
        const status = this.el('p', `small wallpaper-status${this.wallpaperFeedback?.error ? ' error' : ''}`, this.wallpaperFeedback?.text || '');
        status.dataset.wallpaperStatus = 'true'; status.setAttribute('role', 'status');
        const grid = this.el('div', 'wallpaper-library-grid', ...library.map(item => {
            const active = this.settings.wallpaper === `saved:${item.id}` && !this.settings.wallpaperImage;
            const apply = this.button('', async () => { await this.flushAutosaves(); this.action('applyWallpaper', { id: item.id }); }, 'wallpaper-library-apply', `使用壁纸：${item.name}`);
            apply.append(this.wallpaperPreview(item.image), this.el('span', '', this.el('strong', '', item.name), this.el('small', '', active ? '正在使用' : '点击使用')));
            return this.el('article', `wallpaper-library-item${active ? ' selected' : ''}`, apply,
                this.el('div', 'wallpaper-library-actions', this.button('编辑名称 / 图片', () => this.wallpaperEditor(item), 'link', `编辑壁纸：${item.name}`),
                    this.button('移除', async () => { await this.flushAutosaves(); this.action('deleteWallpaper', { id: item.id }); }, 'link danger', `移除壁纸：${item.name}`)));
        }));
        return this.el('section', 'wallpaper-library', this.el('div', 'wallpaper-library-heading', this.el('strong', '', '我的壁纸'), this.el('small', '', `${library.length} / 30`)),
            grid, library.length ? null : this.small('把喜欢的图片取名保存，以后从上方壁纸列表直接切换。'), status,
            this.el('div', 'actions', this.button('添加壁纸', () => this.wallpaperEditor(), 'outline'), this.button('保存当前壁纸', () => {
                const input = this.content.querySelector('[data-keep="wallpaper-url"]');
                const source = input?.value.trim() || wallpaperSource(this.settings);
                if (!source) { this.notice('请先填写图片链接或上传图片。', true); return; }
                this.wallpaperEditor({ source });
            }, 'outline')));
    }

    wallpaperEditor(item = {}) {
        const name = this.input('text', item.name || '', '给这张壁纸取个名字'); name.maxLength = 60; name.setAttribute('aria-label', '壁纸名称');
        const initial = item.image || item.source || '';
        const url = this.input('url', safeUrl(initial), '图片直链或 freeimage.host 分享链接'); url.setAttribute('aria-label', '壁纸图片链接');
        const file = this.input('file', ''); file.accept = 'image/png,image/jpeg,image/webp,image/gif'; file.setAttribute('aria-label', '选择本地壁纸');
        const preview = this.el('div', 'wallpaper-editor-preview', initial ? this.wallpaperPreview(initial) : this.el('span', '', '图片预览'));
        const status = this.el('p', 'small'); status.setAttribute('role', 'status');
        let temporary = ''; let revision = 0;
        const revoke = () => { if (temporary) this.host.URL.revokeObjectURL(temporary); temporary = ''; };
        const validFile = () => !file.files[0] || file.files[0].size <= 20 * 1024 * 1024 && /^image\/(png|jpeg|webp|gif)$/.test(file.files[0].type);
        const showPreview = async () => {
            const sequence = ++revision;
            if (!validFile()) { status.textContent = '请选择 20 MiB 以内的 PNG/JPEG/WebP/GIF 图片。'; return; }
            status.textContent = '正在检查图片…';
            try {
                let source;
                if (file.files[0]) { revoke(); temporary = this.host.URL.createObjectURL(file.files[0]); source = temporary; }
                else source = await this.resolveWallpaper(url.value.trim() || initial);
                if (sequence !== revision || !preview.isConnected) return;
                const image = this.el('img'); image.src = source; image.alt = '壁纸预览'; image.onerror = () => { status.textContent = '图片无法显示，请更换链接或图片。'; };
                preview.replaceChildren(image); status.textContent = '可保存并加入我的壁纸';
            } catch (error) { if (sequence === revision) status.textContent = error.message; }
        };
        file.onchange = () => { if (file.files[0]) { url.value = ''; if (!name.value.trim()) name.value = file.files[0].name.replace(/\.[^.]+$/, '').slice(0, 60); showPreview(); } };
        url.oninput = () => { revision++; file.value = ''; revoke(); status.textContent = ''; };
        const save = this.button('保存并使用', async () => {
            if (save.disabled) return;
            if (!name.value.trim()) { status.textContent = '请先给壁纸取一个名字。'; name.focus(); return; }
            if (!validFile()) { status.textContent = '请选择 20 MiB 以内的 PNG/JPEG/WebP/GIF 图片。'; return; }
            save.disabled = true; status.textContent = '正在检查并保存壁纸…';
            await this.flushAutosaves();
            const ok = await this.action('saveWallpaper', { id: item.id, name: name.value, url: url.value.trim(), source: initial, file: file.files[0] });
            if (ok) this.closeDialog(); else { save.disabled = false; status.textContent = '未保存，请检查名称、链接或图片后重试。'; }
        }, 'primary');
        this.dialog(item.id ? '编辑我的壁纸' : '添加到我的壁纸', this.el('div', 'form wallpaper-editor', preview,
            this.el('label', 'field', '壁纸名称', name), this.el('label', 'field', '图片链接', url), this.el('label', 'field', '或上传本地图片', file),
            this.small('静态原图最大 20 MiB，上传时自动适量压缩。支持图片直链和 freeimage.host 分享链接；保存后可在壁纸列表切换。'), this.button('预览图片', showPreview, 'outline'), status, save));
        this.dialogCleanup = () => { revision++; revoke(); };
    }

    async authorInfo() {
        const opened = this.pop;
        let guide;
        try {
            guide = online ? await loadOptionalChunk('user-guide', { version }) : require('./about.cjs');
        } catch {
            if (this.visible && this.pop === opened) this.notice('使用指南加载失败，请稍后重试。', true);
            return;
        }
        if (!this.visible || this.view !== 'settings' || this.pop !== opened || !this.root.isConnected) return;
        const { RELEASES, QUICK_START, HELP_TOPICS, PLAY_ROUTES, APP_GUIDE, LINKAGE_GUIDE } = guide;
        const musicUrl = 'https://github.com/soso454u/-';
        const address = this.input('text', musicUrl);
        address.readOnly = true; address.spellcheck = false;
        address.setAttribute('aria-label', '音乐插件安装地址（只读）');
        address.onclick = () => address.select();
        const copyStatus = this.el('p', 'author-copy-status');
        copyStatus.setAttribute('role', 'status'); copyStatus.setAttribute('aria-live', 'polite');
        const copy = this.button('复制安装链接', async () => {
            copy.disabled = true;
            try {
                await this.host.navigator.clipboard.writeText(musicUrl);
                copyStatus.textContent = '安装链接已复制，可粘贴到「安装扩展程序」。';
            } catch {
                address.focus(); address.select();
                let copied = false;
                try { copied = this.doc.execCommand('copy'); } catch {}
                copyStatus.textContent = copied ? '安装链接已复制，可粘贴到「安装扩展程序」。' : '链接已选中，请长按或手动复制。';
            } finally { copy.disabled = false; }
        }, 'primary');
        const download = this.el('a', 'author-download-link', '打开插件下载页');
        download.href = musicUrl; download.target = '_blank'; download.rel = 'noopener noreferrer';
        const paragraph = text => this.el('p', '', text);
        const topic = (title, ...content) => this.el('details', 'card author-topic', this.el('summary', '', title), ...content);
        const release = entry => this.el('div', 'author-release', this.el('h4', '', `v${entry.version} · ${entry.date}`),
            this.el('ul', 'author-change-list', ...entry.changes.map(text => this.el('li', '', text))));
        // Bundled read-only help, separate from settings and model prompts.
        const updateResultBox = this.el('div', 'form', this.small('固定版本用户可在此检测是否有新版本，并一键复制新版入口代码。'));
        const copySnippet = async (text, label) => {
            try { await this.host.navigator.clipboard.writeText(text); this.notice(`已复制${label}`); }
            catch { const ta = this.el('textarea'); ta.readOnly = true; ta.rows = 3; ta.value = text; this.dialog(`复制${label}`, this.el('div', 'form', ta)); ta.select(); }
        };
        const checkUpdateBtn = this.button('检查新版本', async () => {
            checkUpdateBtn.disabled = true;
            updateResultBox.replaceChildren(this.small('正在检查最新版本…'));
            try {
                const res = await this.action('checkUpdate');
                if (!res || res.status === 'error') {
                    updateResultBox.replaceChildren(this.small(res?.error || '检查更新失败，请稍后重试。'));
                } else if (res.status === 'up-to-date') {
                    updateResultBox.replaceChildren(
                        this.small(`已是最新版本（v${res.latestVersion}${res.releaseDate ? ' · ' + res.releaseDate : ''}）。`),
                        this.el('div', 'actions', this.button('复制自动更新引导壳', () => copySnippet(res.bootstrapSnippet, '自动更新引导壳代码'), 'outline'))
                    );
                } else {
                    const list = res.changelog?.length ? this.el('ul', 'author-change-list', ...res.changelog.map(line => this.el('li', '', line))) : null;
                    updateResultBox.replaceChildren(
                        this.el('strong', '', `发现新版本 v${res.latestVersion}${res.releaseDate ? ' · ' + res.releaseDate : ''}`),
                        list,
                        this.el('div', 'actions',
                            this.button('一键复制新版本入口代码', () => copySnippet(res.snippet, '新版本入口代码'), 'primary'),
                            this.button('复制自动更新引导壳', () => copySnippet(res.bootstrapSnippet, '自动更新引导壳代码'), 'outline'))
                    );
                }
            } finally { checkUpdateBtn.disabled = false; }
        }, 'outline');
        const updateSection = this.section('版本检测与更新', checkUpdateBtn, updateResultBox);
        const body = this.el('div', 'wechat-page-body author-info',
            this.el('div', 'author-info-hero', this.el('span', 'author-monogram', 'S'), this.el('h1', '', 'Selene手机'),
                this.el('p', 'author-version', `当前版本 v${version}`),
                this.el('p', 'author-credit', '作者：Selene海莉 | Discord: @beauty_co')),
            updateSection,
            this.section('更新日志', release(RELEASES[0]), topic('查看前几个版本的更新', ...RELEASES.slice(1, 4).map(release))),
            paragraph('不用一次玩懂所有应用。先选下面一种玩法，再按应用名字查看操作。正文联动的步骤和限制也在这里。'),
            this.section('先选一种玩法', ...PLAY_ROUTES.map(([title,text]) => topic(title,paragraph(text)))),
            topic('全部应用怎么玩', ...APP_GUIDE.map(group => this.section(group.title, ...group.topics.map(([title,...texts]) => topic(title,...texts.map(paragraph)))))),
            topic('能不能和正文联动', ...LINKAGE_GUIDE.map(([title,...texts]) => topic(title,...texts.map(paragraph)))),
            this.section('第一次使用，照这四步做', ...QUICK_START.map(([title, text]) => this.el('div', 'author-step', this.el('h4', '', title), paragraph(text)))),
            ...HELP_TOPICS.map(([title, ...texts]) => topic(title, ...texts.map(paragraph))),
            topic('音乐在哪里安装？',
                paragraph('音乐需要另外安装 Selene 音乐插件。已经装好并能播放时，小手机会自动连接同一个播放器。'),
                this.el('ol', 'author-install-steps', this.el('li', '', '在酒馆中打开“扩展”，选择“安装扩展程序”。'),
                    this.el('li', '', '点下方“复制安装链接”，把链接粘贴到安装框，完成安装并启用插件。'),
                    this.el('li', '', '刷新整个酒馆页面，再打开小手机的“音乐”。如果还提示未连接，先确认音乐插件已启用。')),
                this.el('label', 'field', this.el('span', '', '音乐插件安装地址'), address), copy, copyStatus, download));
        this.fullPage('作者说明', body);
        const back = this.pop.querySelector('.wechat-page-head .icon-button');
        back.title = '返回设置'; back.setAttribute('aria-label', '返回设置');
    }

    settingsView(state) {
        const settings = this.settings;
        const form = this.el('form', 'screen settings');
        const fields = {};
        const subsection = (title, ...children) => this.el('details','settings-subsection',this.el('summary','',title),this.el('div','form',...children));
        const field = (name, caption, kind = 'text', options = []) => {
            const node = kind === 'choice' ? this.select(options, settings[name]) : kind === 'area' ? this.el('textarea') : this.input(kind, name === 'secret' ? '' : settings[name]);
            if (kind === 'area') { node.value = settings[name]; node.rows = name === 'preset' ? 7 : 3; }
            if (['storyTags', 'excludeTags', 'socialAliases'].includes(name)) {
                node.className = 'sync-multiline';
                node.rows = name === 'socialAliases' ? 5 : 3;
                node.maxLength = name === 'socialAliases' ? 12000 : 500;
                node.spellcheck = false;
            }
            if (name === 'secret') { node.placeholder = this.hasApiKey ? '已保存；留空保留' : '未设置；请输入独立 API 密钥'; node.autocomplete = 'off'; }
            if (kind === 'number') node.step = 'any';
            if (name === 'output') { node.min = '0'; node.step = '1'; node.placeholder = '0：跟随模型服务'; }
            fields[name] = node;
            return this.el('label', `field ${kind === 'checkbox' ? 'switch' : ''}`, this.el('span', '', caption), node);
        };
        const autoToggle = field('storyAuto', '自动生成', 'checkbox');
        const autoMode = field('storyAutoMode', '生成方式', 'choice', [['story','跟随正文 · 同一次请求'],['phone','小手机 API · 单独请求']]);
        const autoProfile = field('storyAutoProfile', '自动生成 API 方案', 'choice', [['','小手机默认连接'], ...settings.apiProfiles.map(p=>[p.id,p.name])]);
        const autoHelp = this.small('');
        const showAutoSettings = () => {
            autoMode.hidden = !fields.storyAuto.checked;
            autoProfile.hidden = autoMode.hidden || fields.storyAutoMode.value !== 'phone';
            autoHelp.textContent = autoMode.hidden ? '需开启正文 → 手机。选择小手机 API 会增加请求次数。' :
                autoProfile.hidden ? '玩家输入有手机事件时附简短提示，和正文一起生成，不另发请求。' :
                '会发送相关剧情片段到所选文字服务。收起手机也生效，每轮最多额外请求一次，可能计费。不自动生图。';
        };
        fields.storyAuto.onchange = fields.storyAutoMode.onchange = showAutoSettings;
        showAutoSettings();
        const values = () => Object.fromEntries(Object.entries(fields).filter(([key, node]) => key !== 'secret' || node.value).map(([key, node]) => [key, node.type === 'checkbox' ? node.checked : node.value]));
        const scale = this.input('range', '');
        scale.min = '50'; scale.max = '150'; scale.step = '1'; scale.value = settings.scale;
        scale.setAttribute('aria-label', '窗口缩放'); fields.scale = scale;
        const scaleValue = this.el('output', '', `${settings.scale}%`);
        const previewScale = () => {
            scaleValue.textContent = `${scale.value}%`;
            scale.setAttribute('aria-valuetext', `${scale.value}%`);
            if (this.windowZoom) this.setWindowZoom(false);
            this.windowScale = Number(scale.value) / 100; this.bound();
        };
        scale.oninput = previewScale;
        const scaleControl = this.el('div', 'window-scale', this.el('div', 'window-scale-heading', this.el('span', '', '窗口缩放'), scaleValue,
            this.button('恢复 100%', () => { scale.value = '100'; previewScale(); scale.dispatchEvent(new this.host.Event('change', { bubbles: true })); }, 'link')), scale,
            this.small('50%–150%，文字、图标和按钮一起缩放；屏幕较小时自动适配。滑动预览，松开后自动保存。'));
        const launcherChoice = () => {
            const preview = this.el('span', 'launcher launcher-preview'); preview.setAttribute('aria-hidden', 'true');
            const choice = this.el('div', 'launcher-choice', field('launcherStyle', '图标样式', 'choice', [['moon', '月牙'], ['phone', '小手机（颜色跟随手机主题）']]), preview);
            const paint = () => this.paintLauncher(preview, fields.launcherStyle.value, fields.skin.value);
            fields.launcherStyle.onchange = fields.skin.onchange = paint;
            paint(); return choice;
        };
        const platformFields = {};
        const platformApiGroup = this.settingsGroup('各平台 API', '朋友圈、小红书、抖音、微博、论坛与 X 分别配置', 'wifi', this.small('先在“连接与模型”保存带密钥的 API 方案，再分配给各平台。每个方案可使用不同地址、模型和密钥。'),
            ...Object.entries(PLATFORMS).map(([key, name]) => {
                const select = this.select([['', '跟随默认连接'], ...(settings.apiProfiles || []).map(profile => [profile.id, profile.name])], settings.platformApis?.[key] || '');
                platformFields[key] = select; return this.el('label', 'field', `${name} API 方案`, select);
            }));
        const promptFields = {};
        const commonField = field('socialCommonPrompt', '全平台通用提示词', 'area');
        fields.socialCommonPrompt.maxLength = 16000; fields.socialCommonPrompt.rows = 9; fields.socialCommonPrompt.setAttribute('aria-label', '全平台通用提示词');
        const promptValues = () => ({ socialCommonPrompt: fields.socialCommonPrompt.value, platformPrompts: Object.fromEntries(Object.entries(promptFields).map(([id, node]) => [id, node.value])) });
        const platformPromptGroup = this.settingsGroup('各平台提示词', '所有平台 · 通用真人感与独立发帖风格', 'edit',
            this.small('生成动态时读取通用规则和当前平台规则；各平台文本替换对应内置风格。可直接粘贴纯文本要求，页面仍按应用样式展示。编辑后自动保存。'), commonField,
            this.button('恢复通用默认文本', () => { fields.socialCommonPrompt.value = SOCIAL_COMMON_PROMPT; fields.socialCommonPrompt.dispatchEvent(new this.host.Event('change', { bubbles: true })); }, 'link'),
            ...Object.entries(PLATFORMS).map(([id, name]) => {
                const input = this.el('textarea'); input.rows = 7; input.maxLength = 16000; input.value = settings.platformPrompts?.[id] || PLATFORM_RULES[name].text;
                input.setAttribute('aria-label', `${name}提示词`); promptFields[id] = input;
                return this.el('details', 'platform-prompt', this.el('summary', '', `${name}${settings.platformPrompts?.[id] ? ' · 自定义' : ''}`),
                    this.el('div', 'form', input, this.button(`恢复${name}默认文本`, () => { input.value = PLATFORM_RULES[name].text; input.dispatchEvent(new this.host.Event('change', { bubbles: true })); }, 'link')));
            }));
        form.onsubmit = event => event.preventDefault();
        const modelField = field('model', '自定义模型');
        const profiles = this.select([['', '选择已保存的 API 方案'], ...(settings.apiProfiles || []).map(profile => [profile.id, profile.name])], settings.activeApiProfile || '');
        profiles.setAttribute('aria-label', '已保存的 API 方案');
        const profileName = this.input('text', settings.apiProfiles?.find(profile => profile.id === settings.activeApiProfile)?.name || '', '方案名称，例如 DeepSeek 日常');
        profileName.setAttribute('aria-label', 'API 方案名称'); profileName.maxLength = 50;
        const profileControls = this.el('details', 'settings-subsection', this.el('summary', '', '我的 API 方案 · 选择即切换'), this.el('div', 'form', profiles, this.el('label', 'field', '方案名称', profileName), this.el('div', 'actions',
            this.button('保存当前方案', async () => { await this.flushAutosaves(); this.action('saveApiProfile', { name: profileName.value, values: values() }); }, 'outline'),
            this.button('删除方案', () => this.dialog('删除 API 方案？', this.small('只删除所选保存方案，当前连接参数和聊天记录保留。'), () => this.action('deleteApiProfile', { id: profiles.value })), 'outline danger')),
            this.small('选择即切换连接与密钥；同名保存会更新原方案。')));
        profiles.onchange = async () => { const id = profiles.value; if (id) { await this.flushAutosaves(); this.action('applyApiProfile', { id }); } };
        const modelPicker = state?.models?.length ? this.select([['', '从服务端列表选择模型'], ...state.models.map(id => [id, id])], state.models.includes(settings.model) ? settings.model : '') : null;
        if (modelPicker) { modelPicker.setAttribute('aria-label', '服务端模型列表'); modelPicker.onchange = () => { if (modelPicker.value) { fields.model.value = modelPicker.value; fields.model.dispatchEvent(new this.host.Event('change', { bubbles: true })); } }; }
        const lightProfileSelect = this.select([['', '关闭（全部使用主模型）'], ...(settings.apiProfiles || []).map(p => [p.id, `${p.name} · ${p.values?.model || '未填模型'}`])], settings.lightApiProfile || '');
        lightProfileSelect.setAttribute('aria-label', '轻量模型方案');
        const lightTaskState = { ...(settings.lightApiTasks || {}) };
        const saveLightRouting = () => this.action('settingsAuto', { lightApiProfile: lightProfileSelect.value, lightApiTasks: { ...lightTaskState } });
        lightProfileSelect.onchange = saveLightRouting;
        const lightTaskChecks = Object.entries(LIGHT_TASK_LABELS).map(([key, labelText]) => {
            const box = this.input('checkbox', lightTaskState[key] !== false);
            box.onchange = () => { lightTaskState[key] = box.checked; saveLightRouting(); };
            return this.el('label', 'field switch', this.el('span', '', labelText), box);
        });
        const dualModelBox = subsection('双模型分层路由（省钱提速）',
            this.small('主模型负责私聊回复、高光台词与深度人设；为低负载任务指定轻量/廉价 API 方案可明显降本提速。'),
            this.el('label', 'field', '轻量模型方案', lightProfileSelect),
            ...lightTaskChecks);
        form.append(this.heading('设置', 'PREFERENCES'), this.settingsGroup('连接与模型', '生成通路、API 和模型参数', 'wifi', field('apiMode', '生成通路', 'choice', [['tavern', '酒馆当前连接'], ['custom', '独立 OpenAI 兼容 API']]),
            field('base', '独立 Base URL'), field('secret', '独立 API 密钥（持久保存）', 'password'), modelPicker, this.el('div', 'settings-model-row', modelField, this.button('拉取模型', async () => { if ((await this.flushAutosaves()).every(Boolean)) await this.action('models'); }, 'outline')), profileControls,
            this.el('div', 'actions', this.button('测试连接', async () => { if ((await this.flushAutosaves()).every(Boolean)) await this.action('test'); }, 'outline'), this.button('清除当前密钥', () => this.action('settings', { secret: '' }), 'link')),
            dualModelBox,
            subsection('高级模型参数',field('streaming', '独立 API 流式接收', 'checkbox'), this.small('逐步接收以减轻网关等待；完整结构化回复成功后才显示和写入账本。'),
                field('temperature', '独立温度', 'number'), field('output', '手机最大输出 Token（0＝不额外限制）', 'number'), this.small('默认不发送输出上限，由服务商决定；要求明确上限的原生服务沿用当前连接设置。')),
            this.small('连接测试会发一个不含剧情的短请求。模型列表不请求生成。密钥保存在当前酒馆账号的浏览器存储中，刷新或更新脚本后保留；不进入剧情、聊天备份或提示词。')),
            platformApiGroup, platformPromptGroup,
            this.settingsGroup('生图设置', '跟随酒馆、独立 API 与自定义代理', 'imagegen', this.button('打开生图设置', () => this.imageSettingsPanel(), 'outline'), this.small('连接、画风、画面规则与角色参考在此管理；密钥独立保存在本机。')),
            this.settingsGroup('手机专用预设', settings.presetEnabled ? '已启用 · 按任务装配模块' : '已禁用 · 保留应用输出协议', 'spark', this.small('关闭行为预设后仍读取剧情资料，并保留应用输出协议。不会继承酒馆正文预设。'),
                field('presetEnabled', '启用手机行为预设', 'checkbox'), field('preset', '手机专用预设文本', 'area'), this.el('div', 'actions',
                    this.button('导入文本', () => {
                        const file = this.input('file', ''); file.accept = '.txt,.md,text/plain,text/markdown';
                        this.dialog('导入手机预设', this.el('div', 'form', file, this.small('导入会替换当前预设文本并保存，不改变启用状态。')), () => this.action('importPreset', { file: file.files[0] }));
                    }, 'outline'), this.button('导出文本', () => this.action('exportPreset', { text: fields.preset.value }), 'outline'),
                    this.button('恢复默认', () => this.dialog('恢复内置手机预设？', this.small('将替换当前预设文本，不改变启用状态。'), () => this.action('resetPreset')), 'outline'))),
            this.settingsGroup('上下文与记忆', '世界书、正文范围和用量上限', 'contacts',
                field('compactContext', '自动精简 Token', 'checkbox'),
                this.small('聊天、动态优先用短版内置规则，长记录只取部分。自定义规则和手动生图提示词保留原文。不会额外请求。'),
                field('budget', '每次发给模型的资料上限（Token，估算）', 'number'), field('storyLimit', '正文最近消息数', 'number'), field('lore', '读取适用世界书', 'checkbox'), field('dynamic', '读取剧情摘要与记忆', 'checkbox')),
            this.settingsGroup('正文同步', '手机和正文之间怎么互通', 'messages',
                field('sync', '手机 → 正文', 'choice', [['auto', '自动带进正文'], ['manual', '每次手动安排'], ['pause', '暂停，先存着'], ['off', '关闭，新内容只留在手机里']]),
                field('reverse', '正文 → 手机', 'checkbox'), field('lifeSync','把选入正文的记录带给模型','checkbox'),
                this.small('就是你在约定、订单、冰箱贴等记录上点过「选入正文」的内容。一次最多带 3 条、合计约 600 字；暂停或关闭时先存着，不会丢。'),
                (() => {
                    const report = this.el('div', 'form', this.small('点击「运行自检」检查正文同步、iMessage 规则、世界书绑定与局部正则状态。'));
                    const runHealth = this.button('运行自检', async () => {
                        runHealth.disabled = true;
                        report.replaceChildren(this.small('正在检查联动资源状态…'));
                        try {
                            const res = await this.action('checkLinkageHealth');
                            const checks = res?.checks || res?.items;
                            if (!checks) { report.replaceChildren(this.small('自检未返回结果。')); return; }
                            const badge = s => s === 'ok' ? '✅' : s === 'warn' ? '⚠️' : '❌';
                            report.replaceChildren(
                                this.el('strong', '', res.summary || '自检完成'),
                                ...checks.map(item => this.small(`${badge(item.status)} ${item.label}：${item.detail}`)),
                                !res.ok ? this.el('div', 'actions',
                                    this.button('一键开启推荐同步开关', async () => { await this.action('settingsAuto', { sync: 'auto', reverse: true, imessage: true }); runHealth.click(); }, 'outline'),
                                    this.button('前往酒馆联动安装资源', () => { this.settingsSection = '酒馆联动'; this.render(this.state); }, 'link')) : null
                            );
                        } finally { runHealth.disabled = false; }
                    }, 'outline');
                    return subsection('联动资源健康检查', runHealth, report);
                })(),
                subsection('正文识别与每次带多少',field('syncChars', '每次最多带多少字', 'number'), field('storyTags', '正文识别标签（逗号或换行分隔）', 'area'), field('excludeTags', '排除标签（逗号或换行分隔）', 'area'),
                    this.small('默认 content,context。只读取这些标签内的正文，用于消息识别和近期正文上下文。可填 <content>；留空读取整条消息。排除标签优先，整块内容会先移除。'),
                    field('imessage', '识别 iMessage 线上规则', 'checkbox'), field('multiCharacterCard', '多人角色卡：按发言人姓名识别', 'checkbox'), field('prose', '识别明确的正文原话', 'checkbox'),
                    field('eventTag', 'XML 事件标签'), field('jsonTag', 'JSON 容器标签'), field('socialAliases', '外号、备注与人物对应（每行：外号=人物名）', 'area')),
                subsection('自动触发',
                    autoToggle, autoMode, autoProfile, autoHelp,
                    field('auto', '仅手机打开时的事件触发', 'choice', [['off', '关闭'], ['initiative', '主动消息'], ['post', '角色动态']]), field('every', '自动行为至少间隔几层', 'number'),
                    this.small('自动行为只在正文明确写出新手机事件时评估；另有五分钟冷却。此项与自动生成分开计费，开启后也可能额外请求一次。'))),
            this.settingsGroup('酒馆联动', '世界书与角色局部正则', 'contacts', state?.resourceTarget && this.resourceManager ? this.resourcePanel(state.resourceTarget, this.resourceManager) : this.small(state?.resourceError || '选择角色后，可在此一键导入世界书和局部正则。')),
            this.settingsGroup('数据同步', state?.cloudStatus || '聊天、各平台、相册和提示词', 'wifi', field('autoCloud', '自动云端保存', 'checkbox'), this.small('同步当前酒馆聊天下的全部私聊、群聊、六个平台的帖子与互动、生活清单/订单/手动天气、相册图片、手机设置及生图规则/画风方案/角色参考。API 地址、密钥、模型和连接方案保持各设备本机设置；数据存入酒馆聊天文件，不作为模型提示词。'),
                this.button('立即同步', () => this.action('cloudSave'), 'outline'), this.button('从云端恢复', () => this.action('cloudRestore'), 'outline'),
                this.button('清空数据', () => this.dialog('清空当前聊天的手机数据？', this.el('div', 'form',
                    this.small('删除当前酒馆聊天下的全部手机聊天、动态、互动、记忆、手动联系人、群聊、本机相册、生活记录及聊天背景设置；同时清空此聊天的手机云端备份（酒馆群聊仅清空本机）。'),
                    this.small('保留其他聊天、API 与密钥、手机预设、外观和角色绑定，以及酒馆正文、世界书和正则。已有正文中的旧手机消息不会重新导入。此操作不可撤销，建议先在“本地账本”导出备份。')),
                    () => this.action('clearData', { scope: state.scope })), 'outline danger')),
            this.settingsGroup('扩展应用','冰箱贴、抽签、作息、热搜、查岗、胶卷和剧情日历','add',field('extraApps','启用扩展应用与锁屏快捷组件','checkbox'),this.small('默认关闭；开启后追加桌面入口。关闭后保留记录，不改变已有应用与桌面排列。')),
            this.settingsGroup('现实联动','真实天气、一起专注和系统日历','inSync',field('realLink','启用「同频」应用','checkbox'),this.small('默认关闭；开启后桌面多一个「同频」。只有点“更新天气”或搜索城市时才联网，向 Open-Meteo 发送城市名或城市级坐标。城市只存在这台设备，不进备份、角色卡或正文。关闭后保留记录。')),
            this.settingsGroup('外观', '主题、壁纸和窗口缩放', 'moments',
                field('skin', '手机主题', 'choice', Object.entries(SKINS).map(([key, skin]) => [key, skin.label])),
                field('theme', '颜色模式', 'choice', [['auto', '跟随系统'], ['light', '浅色'], ['dark', '深色']]),
                field('wallpaper', '壁纸', 'choice', [...Object.entries(WALLPAPERS).map(([id, item]) => [id, item.name]), ...settings.wallpaperLibrary.map(item => [`saved:${item.id}`, `我的壁纸 · ${item.name}`])]),
                scaleControl,
                field('showWindowZoom', '显示一键放大按钮', 'checkbox'),
                field('naturalChat', '真实聊天输入态与逐条弹出', 'checkbox'),
                field('classicTopBar', '经典常驻顶栏按钮', 'checkbox'),
                field('mergedApps', '精简聚合桌面（合并微信/微博/调试图标）', 'checkbox'),
                field('lifeHub', '手帐空间聚合（将清单/订单/日历/树洞/天气等折叠为一个超级 App）', 'checkbox'),
                field('liveIsland', '灵动岛生活与日程实时活动', 'checkbox'),
                this.small('关闭“真实聊天输入态”后会一次展示全部回复气泡；开启“精简聚合桌面”或“手帐空间聚合”会折叠对应桌面图标并保留原位，随时关闭即可无损恢复。'),
                subsection('壁纸与应用背景',this.backgroundPages(state),this.small('本地图片上传按用途适量压缩；小图保留原文件，动图保留动画。'),
                    field('wallpaperImage', '自定义壁纸图片链接（留空使用所选壁纸）'), field('wallpaperShade', '壁纸遮罩 0–85', 'number'), field('lockWallpaper','锁屏专属壁纸链接（留空跟随桌面）'), field('notifyBanner','非当前聊天时显示来消息横幅（支持快捷回复）','checkbox'),this.button('预览来消息横幅',()=>this.showIncomingBanner({title:'Selene 小手机',text:'这是一条通知预览，下拉或点回复可体验快捷回复',view:'messages'}),'outline'),
                    this.wallpaperLibraryView(), this.button('上传本地壁纸', () => this.wallpaperEditor(), 'outline'),
                    this.button('恢复内置壁纸', () => this.action('settings', { wallpaper: 'dusk', wallpaperImage: '', wallpaperShade: 30 }), 'outline')),
                subsection('时钟与灵动岛',field('clockMode', '锁屏与状态栏时钟', 'choice', [['device', '设备时钟（不推进剧情）'], ['rp', '剧情时间（未知时留空）']]),
                    field('rpTimeAuto', '从正文自动读取 RP 时间', 'checkbox'), this.el('p', 'muted rp-time-status', `当前剧情时间：${state?.rpTime || '尚未识别'}。读取正文的明确时间，不按设备时间推算；关闭自动读取可手动指定。`), field('rpTime', '手动 RP 时间（未识别时使用，可留空）'),
                    field('musicIsland', 'Selene 音乐灵动岛', 'checkbox'), this.small('检测到兼容播放器时自动联动；播放信息不进入剧情。')),
                subsection('悬浮入口',field('showLauncher', '显示悬浮手机图标', 'checkbox'), launcherChoice(), this.small('隐藏后可从酒馆魔法棒工具栏打开。悬浮图标支持拖动，位置自动保存。'),
                    this.button('重置悬浮图标位置', () => this.action('launcherPosition', { position: null }), 'outline'),
                    this.button('重置手机窗口位置', async () => { this.position = null; await this.action('windowPosition', { position: null }); this.bound(); }, 'outline'),
                    this.small('按住手机顶部可以拖动窗口，位置会记住。往屏幕边缘多推一点，手机会半藏起来，点一下露出的部分就回来。'))),
            this.settingsGroup('角色绑定与分享', state?.cardBound ? `已绑定 ${state.cardName}` : '让背景、表情包和手机预设随角色卡分享', 'contacts',
                this.small('普通设置、人物头像、表情和背景随角色卡分享。API、聊天记录、玩家头像及生图正负面提示词保留在本机。更新绑定后写入卡片。'),
                this.button(state?.cardBound ? '更新当前角色绑定' : '绑定当前角色', async () => { if ((await this.flushAutosaves()).every(Boolean)) await this.action('bindCharacter', { avatar: state?.cardAvatar }); }, 'outline'),
                this.button('设置为当前角色默认脚本', async () => { if ((await this.flushAutosaves()).every(Boolean)) await this.action('setCharacterDefaults', { avatar: state?.cardAvatar }); }, 'outline'),
                this.button('恢复角色默认脚本', () => this.action('restoreCharacterDefaults', { avatar: state?.cardAvatar }), 'outline'),
                this.button('恢复默认脚本', () => this.action('resetPhoneDefaults'), 'outline')),
            this.settingsGroup('本地账本', '导出聊天、脱敏配置与存储清理', 'debug',
                this.small('导出当前酒馆聊天下的全部手机聊天、各平台、相册、设置和提示词；不包含 API 连接与密钥。云端同步使用相同范围。'),
                this.el('div', 'actions', this.button('导出当前聊天', () => this.action('backup'), 'outline'), this.button('恢复备份', () => {
                    const file = this.input('file', ''); file.accept = '.json,application/json';
                    this.dialog('恢复到当前聊天', this.el('div', 'form', file, this.small('只匹配同一角色/群和聊天文件；不会覆盖同 ID 的本地记录。')), () => this.action('restore', { file: file.files[0] }));
                }, 'outline')),
                subsection('全量配置导入导出（脱敏）',
                    this.small('跨设备迁移桌面布局、自定义图标、主题偏好与扩展开关；不含 API 密钥、服务地址与连接方案。包含头像、壁纸和提示词，仅供本人迁移。'),
                    this.el('div', 'actions',
                        this.button('导出脱敏配置 (.json)', () => this.action('exportConfig'), 'outline'),
                        this.button('导入配置', () => {
                            const file = this.input('file', ''); file.accept = '.json,application/json';
                            this.dialog('导入全量配置（脱敏）', this.el('div', 'form', file, this.small('将覆盖桌面布局、主题与开关偏好，不会改动本机 API 连接与密钥。')), () => this.action('importConfig', { file: file.files[0] }));
                        }, 'outline'))),
                (() => {
                    const statsBox = this.el('div', 'form', this.small('按需统计本机所有聊天的账本，清理时会保留壁纸、背景和未保存的草稿。'));
                    const formatMB = bytes => `${(Number(bytes || 0) / (1024 * 1024)).toFixed(2)} MiB`;
                    const refreshStats = async () => {
                        const st = await this.action('storageStats');
                        if (!st) return;
                        const mediaCount = (st.photos?.count || 0) + (st.backgrounds?.count || 0);
                        const mediaBytes = (st.photos?.bytes || 0) + (st.backgrounds?.bytes || 0);
                        const orphanCount = st.photos?.orphanCount || 0;
                        statsBox.replaceChildren(
                            this.small(`媒体资产：${mediaCount} 个（约 ${formatMB(mediaBytes)}），其中孤立相册图片 ${orphanCount} 个`),
                            this.small(`事件记录：${st.events?.count || 0} 条 · 总占用约 ${formatMB(st.totalBytes || 0)} · 生成草稿：${st.drafts?.count || 0} 条（可清理 ${st.drafts?.expiredCount || 0} 条）`)
                        );
                    };
                    return subsection('本机存储统计与清理', statsBox, this.el('div', 'actions',
                        this.button('查看存储占用', refreshStats, 'outline'),
                        this.button('清理旧草稿与孤立相册图片', () => {
                            this.dialog('确认清理本机账本', this.small('将删除所有聊天中已全部保存且超过 7 天的生成草稿，以及没有相册引用的图片。此操作无法撤销。'), async () => {
                                if (!await this.action('cleanupStorage')) return false;
                                await refreshStats();
                            });
                        }, 'outline danger')));
                })()));
        // An explicit preset selection takes precedence over an earlier custom image.
        // Only the unsaved form changes here; the existing Save settings action persists it.
        fields.wallpaper.onchange = () => { fields.wallpaperImage.value = ''; };
        fields.wallpaperImage.dataset.keep = 'wallpaper-url';
        const persona = state?.people?.find(person => person.id === PLAYER) || { id: PLAYER, name: state?.context?.name1 || '玩家', avatar: settings.userAvatar };
        const profile = this.button('', () => this.avatarEditor(persona), 'settings-profile', '修改我的头像');
        profile.append(this.avatar(persona, 'large'), this.el('span', '', this.el('strong', '', persona.name), this.el('small', '', '个人头像 · 点击更换')), this.icon('right'));
        const connMode = settings.apiMode === 'custom' ? (settings.model || '独立 API') : '酒馆当前连接';
        const cloudHint = state?.cloudStatus || (settings.autoCloud ? '自动云端备份' : '仅本地保存');
        const statusCard = this.el('div', 'settings-status-strip',
            this.el('span', 'settings-status-dot'),
            this.el('span', 'settings-status-text', `${connMode} · ${cloudHint}`));
        const groups = [...form.children].filter(node => node.classList.contains('settings-group'));
        const selected = groups.find(group => group.dataset.title === this.settingsSection);
        if (selected) {
            const description = this.el('p','settings-detail-description',selected.querySelector('.settings-label small').textContent);
            if (this.settingsSection === '数据同步') description.dataset.cloudStatus = '';
            selected.firstElementChild.hidden = true;
            selected.lastElementChild.hidden = false;
            form.classList.add('settings-detail');
            form.replaceChildren(description, selected);
            const entries = Object.entries(fields).map(([key, node]) => [node, () => key === 'secret' && !node.value ? {} : { [key]: node.type === 'checkbox' ? node.checked : node.value, ...(key === 'wallpaper' ? { wallpaperImage: '' } : {}) }]);
            entries.push(...Object.values(promptFields).map(node => [node, () => ({ platformPrompts: promptValues().platformPrompts })]));
            entries.push(...Object.values(platformFields).map(node => [node, () => ({ platformApis: Object.fromEntries(Object.entries(platformFields).map(([key, select]) => [key, select.value])) })]));
            const autosave = this.autoSettings(form, entries.filter(([node]) => selected.contains(node)), patch => this.action('settingsAuto', patch));
            description.after(autosave.status);
        } else {
            this.settingsSection = '';
            form.classList.add('settings-directory');
            const makeEntry = (title, caption, iconName, tone, onClick) => {
                const row = this.button('', onClick, 'settings-about-row', title);
                const iconWrap = this.el('span', 'settings-icon', this.icon(iconName));
                iconWrap.dataset.tone = tone;
                row.append(iconWrap, this.el('span', 'settings-label', this.el('strong', '', title), this.el('small', '', caption)), this.icon('right'));
                return row;
            };
            const homeSettings = makeEntry('主屏幕与收纳', '文件夹、游戏收纳、极简桌面与小组件', 'home', 'blue', () => this.homeSettings());
            const outboxRow = makeEntry('故事同步篮', '管理即将带进故事的聊天、动态与日常', 'sync', 'teal', () => this.openOutbox());
            const debugRow = makeEntry('调试与上下文面板', '查看发给模型的资料与 Token 估算', 'debug', 'slate', () => this.navigate('debug'));
            const about = makeEntry('关于与使用指南', '版本记录、玩法说明与音乐插件', 'user', 'indigo', () => this.authorInfo());
            const humanize = {
                '外观': ['壁纸、主题、深浅色与聊天手感', 'pink'],
                '扩展应用': ['冰箱贴、抽签、查岗、作息与胶卷', 'orange'],
                '现实联动': ['同频专注计时与真实天气', 'cyan'],
                '连接与模型': ['选通路、挑模型、一键测连通', 'green'],
                '生图设置': ['相机画风、画面规则与生图服务', 'purple'],
                '正文同步': ['控制手机和故事之间怎么互通', 'teal'],
                '数据同步': [state?.cloudStatus || '自动备份到当前聊天', 'blue'],
                '本地账本': ['聊天备份、配置迁移与存储清理', 'slate'],
                '上下文与记忆': ['世界书、近期正文范围与长度上限', 'indigo'],
                '各平台 API': ['给朋友圈、小红书等单独换连接', 'green'],
                '各平台提示词': ['自定义每个社交平台的说话风格', 'orange'],
                '手机专用预设': ['编辑角色使用手机时的行为准则', 'purple'],
                '酒馆联动': ['一键安装世界书与角色局部正则', 'blue'],
                '角色绑定与分享': ['把外观与头像随角色卡一起打包', 'pink'],
            };
            const byTitle = title => {
                const group = groups.find(node => node.dataset.title === title);
                const info = humanize[title];
                if (group && info) {
                    const sub = group.querySelector('.settings-label small');
                    if (sub && !(title === '数据同步' && state?.cloudStatus)) sub.textContent = info[0];
                    const iconWrap = group.querySelector('.settings-icon');
                    if (iconWrap) iconWrap.dataset.tone = info[1];
                }
                return group;
            };
            const mainDirectory = [
                ['屏幕与桌面', [byTitle('外观'), homeSettings, byTitle('扩展应用'), byTitle('现实联动')]],
                ['AI 连接与相机', [byTitle('连接与模型'), byTitle('生图设置')]],
                ['故事互通与备份', [byTitle('正文同步'), outboxRow, byTitle('数据同步'), byTitle('本地账本')]],
            ];
            const advancedItems = [
                byTitle('上下文与记忆'),
                byTitle('各平台 API'),
                byTitle('各平台提示词'),
                byTitle('手机专用预设'),
                byTitle('酒馆联动'),
                byTitle('角色绑定与分享'),
                debugRow,
            ];
            const sections = mainDirectory.map(([caption, items]) => {
                const list = this.el('div', 'ios-settings-list', ...items);
                list.setAttribute('role', 'group'); list.setAttribute('aria-label', caption);
                return this.el('section', 'settings-category', this.el('h2', 'settings-category-title', caption), list);
            });
            const advList = this.el('div', 'ios-settings-list', ...advancedItems);
            advList.setAttribute('role', 'group'); advList.setAttribute('aria-label', '进阶定制与开发者选项');
            const advSummary = this.el('summary', 'settings-advanced-summary',
                this.el('span', 'settings-label',
                    this.el('strong', '', '进阶定制与开发者选项'),
                    this.el('small', '', '提示词、分平台连接、世界书正则与调试')));
            const advDrawer = this.el('details', 'settings-advanced-drawer', advSummary, advList);
            const wizardRow = makeEntry('新手引导', '3 步快速配置连接与玩法预设', 'spark', 'orange', () => this.openOnboardingWizard(state));
            const aboutList = this.el('div', 'ios-settings-list', wizardRow, about);
            const aboutSection = this.el('section', 'settings-category', aboutList);
            const allGroups = [...sections.map(s => [s.lastElementChild, s]), [advList, advDrawer], [aboutList, aboutSection]];
            const search = this.input('search', this.settingsSearch || '', '搜索设置');
            search.className = 'search'; search.setAttribute('aria-label', '搜索设置'); search.dataset.keep = 'settings-search';
            const empty = this.el('p', 'empty', '没有找到匹配的设置');
            const filter = () => {
                const term = search.value.trim().toLowerCase();
                this.settingsSearch = search.value;
                let anyVisible = false;
                for (const [list, container] of allGroups) {
                    let count = 0;
                    for (const item of list.children) {
                        const hit = !term || item.textContent.toLowerCase().includes(term);
                        item.hidden = !hit;
                        if (hit) count++;
                    }
                    container.hidden = count === 0;
                    if (container === advDrawer) {
                        if (term && count > 0) advDrawer.open = true;
                        else if (!term) advDrawer.open = false;
                    }
                    if (count > 0) anyVisible = true;
                }
                empty.hidden = anyVisible;
            };
            search.oninput = filter;
            form.replaceChildren(this.heading('设置', ''), profile, statusCard, this.el('label', 'search-box settings-search', this.icon('search'), search), ...sections, advDrawer, aboutSection, empty);
            filter();
        }
        return form;
    }

    avatarEditor(persona, onBack = null) {
        const goBack = onBack || (() => this.closeDialog());
        const preview = this.el('div', 'avatar-editor-preview', this.avatar(persona, 'large'), this.el('strong', '', persona.name));
        const customAvatar = this.settings.characterAvatars?.[persona.id] || this.settings.characterAvatars?.[persona.name] || persona.aliases?.map(alias => this.settings.characterAvatars?.[alias]).find(Boolean);
        const url = this.input('url', safeUrl(persona.id === PLAYER ? this.settings.userAvatar : customAvatar), 'https://… 图片地址');
        url.setAttribute('aria-label', '头像图片地址');
        const shape = this.select([['square', '方形'], ['circle', '圆形']], this.settings.avatarShape);
        shape.setAttribute('aria-label', '头像形状');
        shape.onchange = () => this.action('settings', { avatarShape: shape.value }).then(() => updatePreview(temporary || safeUrl(url.value) || customAvatar || persona.avatar));
        const file = this.input('file', ''); file.accept = 'image/png,image/jpeg,image/webp,image/gif';
        file.setAttribute('aria-label', '上传头像图片');
        let temporary = '';
        const clearTemporary = () => { if (temporary) this.host.URL.revokeObjectURL(temporary); temporary = ''; };
        const updatePreview = source => {
            const avatar = this.avatar({ name: persona.name }, 'large');
            if (source) {
                const image = this.el('img'); image.src = source; image.alt = '头像预览';
                image.onerror = () => image.remove(); avatar.append(image);
            }
            preview.firstElementChild.replaceWith(avatar);
        };
        url.oninput = () => { file.value = ''; clearTemporary(); updatePreview(safeUrl(url.value)); };
        file.onchange = () => {
            clearTemporary();
            const selected = file.files[0];
            if (!selected) { updatePreview(safeUrl(url.value) || persona.avatar); return; }
            if (selected.size > 20 * 1024 * 1024 || !/^image\/(png|jpeg|webp|gif)$/.test(selected.type)) { file.value = ''; this.notice('请选择 20 MiB 以内的 PNG/JPEG/WebP/GIF 图片。', true); return; }
            url.value = ''; temporary = this.host.URL.createObjectURL(selected); updatePreview(temporary);
        };
        const save = this.button('保存头像', async () => {
            const selected = file.files[0];
            const source = safeUrl(url.value);
            if (!selected && !source) { this.notice('请先选择图片或填写有效的图片地址。', true); return; }
            save.disabled = true;
            const ok = await (selected ? this.action('avatarFile', { file: selected, person: persona.id }) : this.action('settings', persona.id === PLAYER ? { userAvatar: source } : { characterAvatars: { ...this.settings.characterAvatars, [persona.id]: source, [persona.name]: source } }));
            save.disabled = false;
            if (ok) goBack();
        }, 'primary');
        this.fullPage(persona.id === PLAYER ? '我的头像' : persona.name + '的头像', this.el('div', 'wechat-page-body form profile-editor', preview, this.el('label', 'field', '头像形状', shape), this.el('label', 'field', '上传图片', file), this.el('label', 'field', '图片地址', url),
            this.small('开启自动压缩时静态原图最大 20 MiB，按尺寸和画质压缩；关闭时原图最大 2 MiB。GIF 与动态 WebP 保留动画，最大 2 MiB。'), save,
            this.button('恢复原头像', async () => { const keys = new Set([persona.id, persona.name, ...(persona.aliases || []).flatMap(alias => [alias, 'screen:' + digest(alias)])]); if (await this.action('settings', persona.id === PLAYER ? { userAvatar: '' } : { characterAvatars: Object.fromEntries(Object.entries(this.settings.characterAvatars).filter(([id]) => !keys.has(id))) })) goBack(); }, 'outline'),
            persona.id === PLAYER ? this.button('我的拍一拍（默认无后缀）', () => this.patSuffixEditor(this.state, PLAYER), 'outline') : null,
            this.button('人设与联系人', () => { this.closeDialog(); this.navigate('contacts'); }, 'link')), null, goBack);
        this.dialogCleanup = clearTemporary;
    }

    debug(state) {
        const pack = state.prepared || state.lastRequest;
        const sourceNames = { preset: '手机预设', persona: 'Persona', profiles: 'Char/NPC', lore: '世界书', storyMemory: '剧情记忆', story: '近期正文', phoneMemory: '手机记忆', phone: '近期手机聊天', task: '本轮任务' };
        const tokens = new Map();
        for (const item of pack?.sources ?? []) tokens.set(item.group, (tokens.get(item.group) ?? 0) + item.tokens);
        const reports = pack ? this.el('div', 'report', ...pack.sources.map(item => this.el('details', '',
            this.el('summary', '', this.el('span', '', item.name), this.el('small', '', `≈${item.tokens} T · ${item.role}`)), this.el('pre', '', item.content))))
            : this.small('前往会话 → ··· → 看看会发给模型什么，或先发起一轮手机回复。');
        const statusRows = [...new Map([...(state.pending || []), ...state.rows].map(row => [row.id, row])).values()].slice(0, 65);
        return this.el('div', 'screen', this.heading('调试面板', 'CONTEXT & SYNC'),
            state.lastRequest?.failure ? this.section('上次回复解析失败', this.small(state.lastRequest.failure.message),
                this.small(`仅在本页临时保留，不加入剧情或后续模型请求。${state.lastRequest.failure.truncated ? '原文超过 40000 字，仅展示前 40000 字。' : ''}`),
                this.el('details', '', this.el('summary', '', '查看模型原始回复'), this.el('pre', '', state.lastRequest.failure.response))) : null,
            this.section('实际来源', this.small(`聊天：${JSON.parse(state.scope).at(-1)} · 当前分支 ${state.trail.tail}`),
                pack ? this.el('div', 'token-total', this.el('strong', '', `≈${pack.used.toLocaleString('zh-CN')}`), this.el('span', '', '估算 Token')) : this.small('暂无预览。'),
                tokens.size ? this.el('div', 'token-breakdown', ...[...tokens].map(([group, total]) => this.el('div', '', this.el('span', '', sourceNames[group]), this.el('strong', '', `≈${total} T`)))) : null,
                ...(pack?.books ?? []).map(text => this.small(text)), ...(pack?.warnings ?? []).map(text => this.small(text)), reports),
            this.section('已进正文的内容', this.small(`当前有效正文中有 ${state.trail.byEvent.size} 个手机事件。这里只统计手机写入正文的事件，不含从正文收录的聊天消息。`),
                state.settings.sync === 'manual' ? this.button(state.armed ? '已安排下一轮' : '安排下一条正文发送', () => this.action('arm'), 'outline') : null,
                ...statusRows.map(row => this.el('div', 'event-report', this.el('strong', '', `${this.status(row, state.trail)} · ${label[row.kind]} · #${state.trail.byEvent.get(row.id)?.floor ?? row.floor}`), this.small(`${row.speaker}：${row.text}`), row.memory ? this.el('small', '', `已保留本地长期记忆：${row.memory}`) : null))),
            this.section('归档与错误', this.small('聊天太长时会在本机留一份节选，原文不删。'), this.small(state.notice || '还没有新的提示。')));
    }

    batchSelection(fields, onChange, compact = false) {
        const count=this.el('small','batch-selection-count');
        const change=value=>{for(const field of fields)field.checked=value;refresh();onChange();};
        const all=this.button('全选',()=>change(!compact || !fields.every(field=>field.checked)),'link');
        const clear=compact?null:this.button('清空',()=>change(false),'link');
        const refresh=()=>{
            const selected=fields.filter(field=>field.checked).length;
            count.textContent=`已选 ${selected}/${fields.length}`;
            if(compact)all.textContent=selected===fields.length?'清空':'全选';
            else {all.disabled=selected===fields.length;clear.disabled=selected===0;}
        };
        refresh();return {node:this.el('div','batch-selection',count,all,clear),refresh};
    }

    batchPhoneEditor(state,initialSections=[]) {
        if (!state) return;
        const token = batchId();
        const people = state.people.filter(p=>p.id!==PLAYER&&!contactDeleted(p,state.prefs));
        const initialActor = people.find(p=>p.current)?.id||people[0]?.id||'';
        const actor = this.select(people.map(p=>[p.id,p.name]),initialActor);
        actor.className = 'visually-hidden-select';
        const actorButtons = people.map(person => {
            const btn = this.button('', () => {
                actor.value = person.id;
                actorButtons.forEach((b, i) => b.classList?.toggle?.('is-selected', people[i].id === actor.value));
            }, `avatar-choice${person.id === actor.value ? ' is-selected' : ''}`, `选择${person.name}`);
            btn.append(this.avatar(person), this.el('span', '', person.name));
            return btn;
        });
        const actorBar = people.length ? this.el('div', 'avatar-choice-strip', ...actorButtons) : this.small('请先添加联系人。');
        const api = this.select([['','默认小手机连接'],...this.settings.apiProfiles.map(p=>[p.id,p.name])],'');
        const hint = this.el('textarea'); hint.rows=2; hint.maxLength=800; hint.placeholder='额外偏好（选填）';
        const facts = this.el('textarea'); facts.rows=2; facts.maxLength=1200; facts.placeholder='补充剧情背景（留空自动读取近期故事）';
        const groups=[...(this.settings.extraApps?[['扩展应用',['notes','hotsearch','radar']]]:[]),['生活',['wishlist','orders']],['树洞日记',['diary:private','diary:anonymous']],['社交动态',BATCH_SOCIAL],['TA 的私人手机',Object.keys(BATCH_LABELS).filter(k=>k.startsWith('private:'))]];
        const checked=new Map(),groupTools=[];
        const groupNodes=groups.map(([title,keys])=>{
            const fields=keys.map(key=>{const field=this.input('checkbox',initialSections.includes(key));checked.set(key,field);return field;});
            const tools=this.batchSelection(fields,()=>updateFacts(),true);groupTools.push(tools);
            return this.el('div','batch-section',this.el('div','batch-section-head',this.el('strong','',title),tools.node),this.el('div','batch-chip-grid',...keys.map((key,index)=>this.el('label','batch-check',fields[index],this.el('span','',BATCH_LABELS[key])))));
        });
        const presets = [
            ['✨ 日常全套', ['moments', 'redbook', 'wishlist', 'orders', ...(this.settings.extraApps ? ['notes', 'radar'] : [])]],
            ['📱 社交刷屏', [...BATCH_SOCIAL]],
            ['🔒 私密手机', Object.keys(BATCH_LABELS).filter(k => k.startsWith('private:'))],
            ['🏠 生活小事', ['wishlist', 'orders', 'diary:private', ...(this.settings.extraApps ? ['notes', 'hotsearch'] : [])]],
        ];
        const presetBar = this.el('div', 'batch-preset-row', ...presets.map(([label, keys]) => this.button(label, () => {
            for (const field of checked.values()) field.checked = false;
            for (const key of keys) if (checked.has(key)) checked.get(key).checked = true;
            updateFacts();
        }, 'batch-preset-chip')));
        const selection=this.batchSelection([...checked.values()],()=>updateFacts());
        const budgetHint = this.small('');
        const storyChars = state.chat && state.trail ? batchStorySources(state.chat, state.trail, this.settings)
            .reduce((sum, source) => sum + source.text.length, 0) : 0;
        const updateFacts=(event)=>{
            const selectedKeys = [...checked].filter(([, field]) => field.checked).map(([key]) => key);
            facts.hidden=![...BATCH_SOCIAL,'notes','hotsearch','radar'].some(k=>checked.get(k)?.checked);
            if (event?.type !== 'input') {
                selection.refresh();for(const tools of groupTools)tools.refresh();
                for (const field of checked.values()) field.parentElement?.classList?.toggle?.('is-checked', field.checked);
            }
            const publicFacts = facts.hidden ? '' : (facts.value || '').trim();
            const usesStory = !publicFacts || selectedKeys.some(k => k === 'wishlist' || k === 'orders');
            const estChars = (usesStory ? storyChars : 0) + (hint.value || '').trim().length + publicFacts.length;
            const estTokens = Math.ceil(estChars * 0.65);
            const lightProfile = this.settings.lightApiProfile && this.settings.lightApiTasks?.batchLight !== false && !api.value && isLightBatchPlan(selectedKeys)
                ? (this.settings.apiProfiles || []).find(p => p.id === this.settings.lightApiProfile)
                : null;
            const chosenProfile = api.value ? (this.settings.apiProfiles || []).find(p => p.id === api.value) : null;
            const routeLabel = chosenProfile ? `手动连接：${chosenProfile.name}` : lightProfile ? `轻量路由：${lightProfile.name}` : '主模型连接';
            budgetHint.textContent = selectedKeys.length
                ? `已选 ${selectedKeys.length} 项 · 正文与补充 ${estChars} 字（约 ${estTokens} Token，另计提示词和记忆）· ${routeLabel}`
                : '选择要刷新的栏目后，将实时估算上下文用量与模型路由。';
        };
        for(const field of checked.values())field.onchange=updateFacts;
        api.onchange = updateFacts; hint.oninput = updateFacts; facts.oninput = updateFacts;
        updateFacts();
        const status=this.el('p','editor-error'); status.setAttribute('role','status');
        const run=this.button('立即刷新',async()=>{
            const opened=this.pop;const sections=[...checked].filter(([,field])=>field.checked).map(([key])=>key);
            if(!sections.length){status.textContent='请至少选一项内容。';return;}
            run.disabled=true; cancel.hidden=false; status.textContent='正在刷新手机内容…';
            try {
                const result=await this.action('batchPhoneSuggest',{scope:state.scope,tail:state.trail.tail,token,actor:actor.value,sections,profile:api.value,hint:hint.value,publicFacts:facts.hidden?'':facts.value});
                if(this.pop!==opened)return;
                if(!result){status.textContent='本次未生成，请查看提示。';return;}
                if(result.autoSaved){this.closeDialog();this.notice('已自动保存到对应应用，可在历史记录查看。'+(result.warnings||[]).join('')); return;}
                this.batchPhonePreview(state,result,token);
            }finally{run.disabled=false;cancel.hidden=true;}
        },'primary');
        const cancel=this.button('取消',()=>this.action('cancel'),'link');cancel.hidden=true;
        const advanced=this.el('details','sheet-advanced',this.el('summary','','更多偏好与连接（选填）'),facts,hint,this.el('label','field',this.el('span','','临时切换连接'),api));
        const headBar = this.el('div', 'batch-top-bar', selection.node, this.button('历史记录',()=>this.batchDraftHistory(this.state),'link'));
        this.dialog('刷新手机动态',this.el('div','form batch-editor',actorBar,presetBar,headBar,budgetHint,...groupNodes,advanced,status,run,cancel));
        this.pop.dataset.lifeScope=state.scope; this.pop.dataset.lifeTail=state.trail.tail; this.pop.dataset.batchToken=token; this.pop.dataset.batchPersistent='true';
    }

    async batchDraftHistory(state) {
        if(!state)return;
        const rows=await this.action('batchPhoneDrafts',{scope:state.scope});
        if(!Array.isArray(rows)||this.state?.scope!==state.scope)return;
        this.dialog('已保留的生成结果',this.el('div','form',this.small('按发起生成的聊天保存。本机保留完整回复，刷新后仍可查看；不会自动带进正文。'),...rows.map(row=>this.button(`${row.actor} · ${new Date(row.created).toLocaleString()} · ${row.count} 项待保存`,async()=>{
            const result=await this.action('batchPhoneResume',{scope:state.scope,id:row.id});
            if(result&&this.state?.scope===state.scope)this.batchPhonePreview(this.state,result,batchId());
        },'outline')),!rows.length?this.small('还没有已完成的生成结果。'):null));
        this.pop.dataset.lifeScope=state.scope;this.pop.dataset.batchPersistent='true';
    }

    batchPhonePreview(state,result,token) {
        const checks=result.items.map(item=>({item,check:this.input('checkbox',false)}));
        const submit=this.button('保存所选',async()=>{
            const opened=this.pop;submit.disabled=true;
            try{if(await this.action('batchPhoneSave',{scope:state.scope,tail:state.trail.tail,token,preview:result.id,ids:checks.filter(x=>x.check.checked).map(x=>x.item.id)})&&this.pop===opened)this.closeDialog();}
            finally{submit.disabled=false;}
        },'primary');
        submit.disabled=true;
        const updateSelection=()=>{submit.disabled=!checks.some(x=>x.check.checked);selection.refresh();};
        const selection=this.batchSelection(checks.map(x=>x.check),()=>updateSelection());
        const rows=checks.map(({item,check})=>{check.onchange=updateSelection;return this.el('label','batch-candidate',check,this.el('span','',this.el('small','',BATCH_LABELS[item.section]),this.el('strong','',item.title),this.el('p','',item.description)));});
        const failedSections = Array.isArray(result.failedSections) ? result.failedSections : [];
        const failedKeys = failedSections.map(item => typeof item === 'string' ? item : item?.section).filter(Boolean);
        const rescueNote = (result.repaired || result.salvaged)
            ? this.small(result.salvaged ? '模型输出被截断。请核对保留下来的候选内容。' : '已自动修复模型返回的非标准 JSON 格式。')
            : null;
        const failedNote = failedKeys.length
            ? this.el('div', 'form',
                this.small(`以下栏目解析失败：${failedSections.map(item => typeof item === 'string' ? (BATCH_LABELS[item] || item) : (item?.label || BATCH_LABELS[item?.section] || item?.section)).join('、')}`),
                this.button('单独重试失败栏目', async event => {
                    const btn = event.currentTarget;
                    btn.disabled = true;
                    try {
                        const opened = this.pop;
                        const retryRes = await this.action('batchPhoneSuggest', { ...result.retry, scope: state.scope, tail: state.trail.tail, token, sections: failedKeys });
                        if (!retryRes || this.pop !== opened) return;
                        if (retryRes.autoSaved) {
                            btn.hidden = true;
                            this.notice('重试结果已保存，原有候选仍可勾选。');
                        } else this.batchPhonePreview(this.state || state, retryRes, token);
                    } finally { btn.disabled = false; }
                }, 'outline'))
            : null;
        this.dialog('核对更新内容',this.el('div','form batch-editor',this.small(result.changed?'剧情已变化，生成内容仍保留。保存时应用到当前剧情；之前剧情里的生活记录会转成手动记录，不覆盖现有内容。':'生成结果已保留。只保存勾选的内容，不会自动带进正文。'),rescueNote,result.saveError?this.small('自动保存未完成：'+result.saveError):null,result.error?this.small('回复格式未通过解析，但完整原文已保留：'+result.error):null,failedNote,selection.node,...rows,submit,this.button('查看完整生成原文',()=>{const text=this.el('textarea');text.value=result.raw||'';text.readOnly=true;text.rows=12;this.dialog('完整生成原文',this.el('div','form',text));},'outline')));
        this.pop.dataset.lifeScope=state.scope; this.pop.dataset.lifeTail=state.trail.tail; this.pop.dataset.batchToken=token; this.pop.dataset.batchPersistent='true';
    }

    openOnboardingWizard(state = this.state) {
        let step = 1;
        let apiMode = this.settings.apiMode || 'tavern';
        let chosenPreset = 'social';
        const body = this.el('div', 'form onboarding-wizard');
        const renderStep = () => {
            if (step === 1) {
                const modeSelect = this.select([['tavern', '酒馆当前连接（推荐新手，零额外配置）'], ['custom', '独立 OpenAI 兼容 API（可在设置填写 Base URL 与密钥）']], apiMode);
                modeSelect.onchange = () => { apiMode = modeSelect.value; };
                body.replaceChildren(
                    this.el('strong', '', '第 1 / 3 步 · 选择 AI 连接方式'),
                    this.small('首次使用可直接沿用酒馆当前连接；如果想省成本或独立切模型，可随时在「设置 → 连接与模型」添加独立 API 或双模型路由。'),
                    this.el('label', 'field', '生成通路', modeSelect),
                    this.el('div', 'actions',
                        this.button('跳过向导', async () => { if (await this.action('settingsAuto', { onboardingDone: true })) this.closeDialog(); }, 'link'),
                        this.button('下一步：选玩法预设', () => { step = 2; renderStep(); }, 'primary'))
                );
            } else if (step === 2) {
                const cards = PLAYSTYLE_PRESETS.map(preset => {
                    const btn = this.button('', () => { chosenPreset = preset.id; renderStep(); }, `card onboarding-preset${chosenPreset === preset.id ? ' is-selected' : ''}`, preset.title);
                    btn.setAttribute('aria-pressed', String(chosenPreset === preset.id));
                    btn.append(
                        this.el('strong', '', `${chosenPreset === preset.id ? '✓ ' : ''}${preset.title} · ${preset.badge}`),
                        this.el('small', '', preset.summary),
                        this.el('small', '', preset.highlights.join(' / '))
                    );
                    return btn;
                });
                body.replaceChildren(
                    this.el('strong', '', '第 2 / 3 步 · 选择一种玩法预设'),
                    this.small('一键开启对应应用组合，之后随时可以单独开关任意应用。'),
                    ...cards,
                    this.el('div', 'actions',
                        this.button('上一步', () => { step = 1; renderStep(); }, 'outline'),
                        this.button('下一步：确认并启用', () => { step = 3; renderStep(); }, 'primary'))
                );
            } else {
                const preset = PLAYSTYLE_PRESETS.find(item => item.id === chosenPreset) || PLAYSTYLE_PRESETS[1];
                body.replaceChildren(
                    this.el('strong', '', '第 3 / 3 步 · 确认配置'),
                    this.small(`连接通路：${apiMode === 'custom' ? '独立 OpenAI 兼容 API' : '酒馆当前连接'}`),
                    this.small(`玩法预设：${preset.title}（${preset.badge}）`),
                    this.small('提示：如需正文与气泡互通，可在「设置 → 正文同步 → 联动资源健康检查」一键自检世界书与正则。'),
                    this.el('div', 'actions',
                        this.button('上一步', () => { step = 2; renderStep(); }, 'outline'),
                        this.button('完成并应用', async () => {
                            const patch = presetPatch(preset.id, { apiMode });
                            if (!await this.action('settingsAuto', patch)) return;
                            this.closeDialog();
                            this.action('refresh');
                            this.notice(`已应用「${preset.title}」预设！`);
                            if (apiMode === 'custom' && !this.settings.base) {
                                this.navigate('settings');
                                this.settingsSection = '连接与模型';
                            }
                        }, 'primary'))
                );
            }
        };
        renderStep();
        this.dialog('欢迎使用 Selene 手机', body);
    }

    dialog(title, body, done) {
        this.toggleControlCenter?.(false);
        this.musicIsland?.closeCard();
        this.closeDialog();
        const backdrop = this.el('div', 'dialog-backdrop');
        backdrop.addEventListener('click', () => this.closeDialog());
        const pop = this.el('dialog', 'dialog');
        const grabber = this.el('span', 'sheet-grabber');
        const heading = this.el('div', 'dialog-head', grabber, this.el('h2', '', title), this.button('×', () => this.closeDialog(), 'dismiss', '关闭对话框'));
        if (title) pop.setAttribute('aria-label', title);
        heading.children[1].tabIndex = -1;
        // Swipe down on sheet header to dismiss bottom sheets
        let sheetDrag = null;
        heading.addEventListener('pointerdown', event => {
            if (event.button !== 0 || event.target.closest('button')) return;
            if (pop.classList.contains('wechat-full-dialog') || pop.classList.contains('social-detail-dialog') || pop.classList.contains('note-detail-dialog') || pop.classList.contains('message-context')) return;
            sheetDrag = { id: event.pointerId, y: event.clientY, dy: 0 };
        });
        heading.addEventListener('pointermove', event => {
            if (sheetDrag?.id !== event.pointerId) return;
            const dy = Math.max(0, (event.clientY - sheetDrag.y) / (this.displayScale || 1));
            sheetDrag.dy = dy;
            if (dy > 4) pop.style.transform = `translateY(${dy}px)`;
        });
        for (const type of ['pointerup', 'pointercancel']) heading.addEventListener(type, event => {
            if (sheetDrag?.id !== event.pointerId) return;
            const dragged = sheetDrag.dy;
            sheetDrag = null;
            pop.style.removeProperty('transform');
            if (event.type === 'pointerup' && dragged > 56) this.closeDialog();
        });
        pop.append(heading, body);
        if (done) pop.append(this.button('确认', () => { this.closeDialog(); done(); }, 'primary'));
        this.dialogBackdrop = backdrop;
        this.panel.append(backdrop, pop); this.pop = pop;
        if (typeof pop.show === 'function') pop.show(); else pop.setAttribute('open', '');
        pop.addEventListener('keydown', event => { if (event.key === 'Escape') { event.stopPropagation(); this.closeDialog(); } });
        heading.children[1].focus({ preventScroll: true });
    }

    closeDialog() { this.flushAutosaves(); this.commentCleanup?.(); this.dialogCleanup?.(); this.dialogCleanup = null; this.dialogBackdrop?.remove(); this.dialogBackdrop = null; this.pop?.remove(); this.pop = null; this.onDialogClosed?.(); }

    close() {
        clearFocus(this);
        this.toggleAppSwitcher?.(false);
        this.toggleControlCenter?.(false);
        this.closeFolder?.();
        this.clearStagedBubbles?.();
        this.releaseGames();
        this.hideIncomingBanner();
        this.callIsland.dispose();
        this.shadow.removeEventListener('focusout', this.onInputBlur, true);
        this.doc.removeEventListener('focusout', this.onInputBlur, true);
        this.host.clearTimeout(this.keyboardTimer);
        this.host.clearTimeout(this.appAnimTimer);
        if (this.dragFrame != null) this.host.cancelAnimationFrame(this.dragFrame);
        if (this.boundFrame != null) this.host.cancelAnimationFrame(this.boundFrame);
        if (this.wandFrame != null) this.host.cancelAnimationFrame(this.wandFrame);
        this.musicApp?.dispose();
        this.restoreHomePage = null;
        this.musicIsland?.dispose();
        if (this.liveClick) this.camera?.removeEventListener?.('click', this.liveClick);
        this.liveBadge?.remove?.(); this.liveCard?.remove?.();
        this.host.clearTimeout(this.noticeTimer);
        this.wandObserver?.disconnect(); this.wandEntry?.remove();
        this.visible = false;
        this.doc.removeEventListener('focusin', this.resize, true);
        this.host.removeEventListener('resize', this.resize);
        this.host.visualViewport?.removeEventListener('resize', this.resize);
        this.host.visualViewport?.removeEventListener('scroll', this.resize);
        this.closeDialog(); this.root.remove();
    }
}

Object.assign(Phone.prototype, PHONE_VIEWPORT, SOCIAL_VIEWS, IMAGE_SETTINGS, HOME_VIEW, HOME_EDITING, HOME_WIDGETS, CAMERA_VIEW, BROWSER_VIEW);
module.exports = { Phone };
