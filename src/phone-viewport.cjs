const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

// Capture one gesture. A cancelled gesture must never commit its last sample.
function dragHandle(handle, begin) {
    let drag;
    handle.addEventListener('pointerdown', event => {
        if (drag || event.button !== 0 || event.isPrimary === false) return;
        const handlers = begin(event);
        if (!handlers) return;
        const capture = handlers.capture || handle;
        try { capture.setPointerCapture(event.pointerId); } catch { return; }
        drag = { ...handlers, capture, id: event.pointerId, x: event.clientX, y: event.clientY };
    });
    function move(event) {
        if (drag?.id !== event.pointerId) return;
        const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
        if (!drag.moved && Math.hypot(dx, dy) < 5) return;
        drag.moved = true;
        if (event.type === 'pointermove') event.preventDefault();
        drag.move(dx, dy);
    }
    function end(event) {
        if (drag?.id !== event.pointerId) return;
        if (event.type === 'lostpointercapture' && event.target !== drag.capture) return;
        const commit = event.type === 'pointerup';
        if (commit) move(event);
        const finished = drag;
        drag = null;
        if (finished.capture.hasPointerCapture(event.pointerId)) finished.capture.releasePointerCapture(event.pointerId);
        if (finished.moved) finished.end(commit);
    }
    handle.addEventListener('pointermove', move);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) handle.addEventListener(type, end);
}

// 手机半藏到屏幕外时，仍留在屏幕内的宽度或高度。
const TUCK = 84;

const PHONE_VIEWPORT = {
    boundLauncher(viewport = this.viewport()) {
        const left = viewport.left + (this.launchPosition ? 8 + this.launchPosition.x * Math.max(0, viewport.width - 72) : Math.max(8, viewport.width - 74));
        const top = viewport.top + (this.launchPosition ? 8 + this.launchPosition.y * Math.max(0, viewport.height - 72) : Math.max(8, viewport.height - 79));
        Object.assign(this.launch.style, { left: `${left}px`, top: `${top}px`, right: 'auto', bottom: 'auto' });
    },

    installLauncherDrag() {
        dragHandle(this.launch, () => {
            this.launchClickAfter = 0;
            const { left, top } = this.launch.getBoundingClientRect();
            const viewport = this.viewport();
            const x0 = viewport.left + 8, y0 = viewport.top + 8;
            const width = Math.max(0, viewport.width - 72), height = Math.max(0, viewport.height - 72);
            let x, y;
            return {
                move: (dx, dy) => {
                    if (x == null) this.launch.classList.add('dragging');
                    x = clamp(left + dx - x0, 0, width);
                    y = clamp(top + dy - y0, 0, height);
                    this.launch.style.transform = `translate3d(${x0 + x - left}px,${y0 + y - top}px,0)`;
                },
                end: commit => {
                    this.launch.classList.remove('dragging');
                    this.launchClickAfter = Date.now() + 500;
                    this.launch.style.removeProperty('transform');
                    if (commit) {
                        this.launchPosition = { x: x / (width || 1), y: y / (height || 1) };
                        this.action('launcherPosition', { position: { ...this.launchPosition } });
                    }
                    this.boundLauncher();
                },
            };
        });
    },

    // tucked 时允许大半个手机移出屏幕，但顶栏和一条边始终留在屏幕内。
    windowLimits(viewport, width, height, tucked = false) {
        return {
            left: tucked ? viewport.left - width + TUCK : viewport.left + 8,
            right: Math.max(viewport.left + 8, viewport.left + viewport.width - (tucked ? TUCK : width + 8)),
            top: viewport.top + 8,
            bottom: Math.max(viewport.top + 8, viewport.top + viewport.height - (tucked ? TUCK : height + 8)),
        };
    },

    // Only the bottom indicator captures swipe gestures; lock screen drags the face, other views return home.
    bindUnlockSwipe(handle) {
        let moved = false;
        handle.addEventListener('click', event => {
            if (moved && event.detail) {
                event.stopImmediatePropagation();
                event.preventDefault();
            }
        }, true);
        dragHandle(handle, () => {
            moved = false;
            const scale = this.displayScale || 1;
            const animate = !this.host.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
            if (this.view === 'lock') {
                const screen = this.content.querySelector('.lock-screen');
                if (!screen) return;
                let rise = 0;
                return {
                    move: (dx, dy) => {
                        moved = true;
                        rise = -dy > Math.abs(dx) * 1.25 ? -dy / scale : 0;
                        if (animate) screen.style.transform = `translateY(-${Math.min(rise, 140)}px)`;
                    },
                    end: commit => {
                        screen.style.removeProperty('transform');
                        if (!this.visible || this.view !== 'lock' || !screen.isConnected) return;
                        if (commit && rise >= 52) {
                            this.navigate('home');
                        } else if (animate && rise) {
                            screen.animate?.([{transform:`translateY(-${Math.min(rise, 140)}px)`}, {transform:'none'}],
                                {duration:160, easing:'ease-out'});
                        }
                    },
                };
            }
            const target = this.pop || this.content?.firstElementChild;
            let axis = '', rise = 0, shiftX = 0, holdTimer = null, openedSwitcher = false;
            const clearHold = () => {
                if (holdTimer != null) { this.host.clearTimeout(holdTimer); holdTimer = null; }
            };
            const canSwitchRecent = () => !this.pop && !this.controlCenterOpen && !this.notificationCenterOpen && !this.appSwitcherOpen && !this.openFolderId && (this.recentApps?.length || 0) >= 2;
            const canOpenSwitcher = () => !this.pop && !this.controlCenterOpen && !this.notificationCenterOpen && !this.appSwitcherOpen && !this.openFolderId && (this.recentApps?.length || 0) >= 1;
            return {
                move: (dx, dy) => {
                    if (!axis) {
                        if (Math.hypot(dx, dy) < 10) return;
                        if (Math.abs(dx) > Math.abs(dy) * 1.25 && canSwitchRecent()) axis = 'x';
                        else if (-dy > Math.abs(dx) * 1.15) axis = 'y';
                        else return;
                    }
                    moved = true;
                    if (axis === 'x') {
                        shiftX = dx / scale;
                        if (animate && target && this.view !== 'home') {
                            target.style.transform = `translateX(${clamp(shiftX * 0.28, -48, 48)}px)`;
                        }
                        return;
                    }
                    rise = -dy > Math.abs(dx) * 1.15 ? -dy / scale : 0;
                    if (animate && target && !this.controlCenterOpen && !this.notificationCenterOpen && !this.appSwitcherOpen && this.view !== 'home') {
                        const lift = Math.min(rise, 80);
                        target.style.transform = `translateY(-${lift * 0.48}px) scale(${1 - lift * 0.001})`;
                    }
                    if (rise >= 54 && canOpenSwitcher() && !openedSwitcher) {
                        clearHold();
                        holdTimer = this.host.setTimeout(() => {
                            holdTimer = null;
                            if (!this.visible || openedSwitcher) return;
                            openedSwitcher = true;
                            if (target) target.style.removeProperty('transform');
                            this.toggleAppSwitcher?.(true);
                        }, 320);
                    } else if (rise < 42) {
                        clearHold();
                    }
                },
                end: commit => {
                    clearHold();
                    if (target) target.style.removeProperty('transform');
                    if (!this.visible || openedSwitcher) return;
                    if (axis === 'x') {
                        if (commit && Math.abs(shiftX) >= 36) {
                            this.switchRecentApp?.(shiftX < 0 ? 1 : -1);
                        } else if (animate && shiftX && target) {
                            target.animate?.([{ transform: `translateX(${clamp(shiftX * 0.28, -48, 48)}px)` }, { transform: 'none' }],
                                { duration: 160, easing: 'ease-out' });
                        }
                        return;
                    }
                    if (commit && rise >= 42) {
                        if (this.appSwitcherOpen) this.toggleAppSwitcher?.(false);
                        else if (this.notificationCenterOpen) this.toggleNotificationCenter(false);
                        else if (this.controlCenterOpen) this.toggleControlCenter?.(false);
                        else if (this.openFolderId) this.closeFolder?.();
                        else if (this.pop) this.closeDialog();
                        else if (this.view === 'characterPhone' && this.characterPhone.app !== 'home') this.characterPhone.home();
                        else if (this.view !== 'home') this.navigate('home');
                    } else if (animate && rise && target && this.view !== 'home') {
                        target.animate?.([{ transform: `translateY(-${Math.min(rise, 72) * 0.45}px)` }, { transform: 'none' }],
                            { duration: 150, easing: 'ease-out' });
                    }
                },
            };
        });
    },

    installEdgeBack() {
        const indicator = this.el('div', 'edge-back-indicator', this.icon('back'));
        indicator.hidden = true;
        this.panel.append(indicator);
        let swipe = null;
        const canBack = () => {
            if (this.notificationCenterOpen) return () => this.toggleNotificationCenter(false);
            if (this.controlCenterOpen) return () => this.toggleControlCenter(false);
            if (this.openFolderId) return () => this.closeFolder?.();
            if (this.pop) {
                const layer = this.pop.querySelector('.note-inline-layer');
                if (layer) return () => layer.remove();
                const backBtn = this.pop.classList.contains('wechat-full-dialog') ? this.pop.querySelector('.wechat-page-head .icon-button') : null;
                return () => backBtn ? backBtn.click() : this.closeDialog();
            }
            if (!['home', 'lock'].includes(this.view) && !this.gamePage) {
                return () => this.view === 'characterPhone'
                    ? this.characterPhone.back()
                    : this.view === 'settings' && this.settingsSection
                        ? this.backSettings()
                        : this.navigate(this.view === 'chat' ? 'messages' : 'home');
            }
            return null;
        };
        const reset = () => {
            swipe = null;
            indicator.hidden = true;
            indicator.classList.remove('ready');
            indicator.style.removeProperty('transform');
        };
        this.panel.addEventListener('pointerdown', event => {
            if (swipe || event.button !== 0 || event.isPrimary === false || this.homeEditing || this.gamePage) return;
            if (event.target.closest('input,textarea,select,.status,.nav,.phone-tuck,.couple-space-tabs,.inbox-swipe-item.is-open,.douyin-visual-track')) return;
            const rect = this.panel.getBoundingClientRect();
            const scale = this.displayScale || 1;
            const localX = (event.clientX - rect.left) / scale;
            const localY = (event.clientY - rect.top) / scale;
            if (localX > 22 || localY < 46 || localY > (rect.height / scale) - 24) return;
            const action = canBack();
            if (!action) return;
            swipe = { id: event.pointerId, x: event.clientX, y: event.clientY, scale, action, active: false };
        }, true);
        this.panel.addEventListener('pointermove', event => {
            if (swipe?.id !== event.pointerId) return;
            const dx = (event.clientX - swipe.x) / swipe.scale;
            const dy = (event.clientY - swipe.y) / swipe.scale;
            if (!swipe.active) {
                if (dx < -8 || (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx))) { reset(); return; }
                if (dx < 12 || dx < Math.abs(dy) * 1.25) return;
                swipe.active = true;
                this.panel.setPointerCapture(event.pointerId);
                indicator.hidden = false;
                indicator.style.top = `${Math.max(80, Math.min((this.panel.offsetHeight || 700) - 80, (event.clientY - this.panel.getBoundingClientRect().top) / swipe.scale))}px`;
            }
            event.preventDefault();
            const reach = Math.max(0, Math.min(84, dx));
            indicator.style.transform = `translate3d(${reach * 0.45 - 12}px,-50%,0)`;
            indicator.classList.toggle('ready', dx >= 58);
        }, true);
        const finish = event => {
            if (swipe?.id !== event.pointerId) return;
            const dx = (event.clientX - swipe.x) / swipe.scale;
            const current = swipe;
            reset();
            if (event.type === 'pointerup' && current.active && dx >= 58) current.action();
        };
        for (const type of ['pointerup', 'pointercancel']) this.panel.addEventListener(type, finish, true);
        this.panel.addEventListener('pointerleave', finish);
        this.panel.addEventListener('lostpointercapture', event => { if (event.target === this.panel) finish(event); });
    },

    installDrag() {
        this.bindUnlockSwipe(this.home);
        this.installEdgeBack();
        const begin = event => {
            if (this.windowZoom) return;
            const path = event.composedPath();
            const controls = path.slice(0, path.indexOf(this.panel));
            if (controls.some(node => node !== this.tuckCover && node !== this.clock && node.matches?.('button,a,input,select,textarea'))) return;
            if (path.includes(this.camera) && (this.liveActivity || this.musicIsland?.interactive() || this.callIsland?.session)) return;
            const { left, top, width, height } = this.panel.getBoundingClientRect();
            this.windowGlide?.cancel();
            this.tuckDragged = false;
            const frame = this.viewport();
            const base = [parseFloat(this.panel.style.left), parseFloat(this.panel.style.top)];
            const reach = this.windowLimits(frame, width, height, true);
            const settled = this.position?.slice(), wasTucked = this.tucked;
            let x = left, y = top, moving = false;
            const paint = () => {
                this.dragFrame = null;
                this.panel.style.transform = `translate3d(${x - base[0]}px,${y - base[1]}px,0) scale(var(--scale,1))`;
            };
            return {
                move: (dx, dy) => {
                    // Coalesce pointer samples without layout reads or moving the fixed panel's box.
                    x = clamp(left + dx, reach.left, reach.right);
                    y = clamp(top + dy, reach.top, reach.bottom);
                    if (!moving) {
                        moving = true;
                        this.panel.classList.add('dragging');
                        this.tuckDragged = path.includes(this.tuckCover);
                    }
                    if (this.dragFrame == null) this.dragFrame = this.host.requestAnimationFrame(paint);
                },
                end: commit => {
                    if (this.dragFrame != null) this.host.cancelAnimationFrame(this.dragFrame);
                    this.dragFrame = null;
                    this.panel.classList.remove('dragging');
                    this.panel.style.removeProperty('transform');
                    if (commit) { this.dropWindow(x, y, width, height); this.glideFrom(x, y); }
                    else { this.position = settled; this.tucked = wasTucked; this.bound(); }
                },
            };
        };
        this.tuckCover = this.button('', () => { const dragged = this.tuckDragged; this.tuckDragged = false; if (!dragged) this.untuckWindow(); }, 'phone-tuck', '把手机拉回屏幕内');
        this.tuckCover.append(this.el('span', 'phone-tuck-grip', this.icon('back')));
        this.tuckCover.hidden = true;
        this.panel.append(this.tuckCover);
        // Keep taps on the actual control. Lock a pull or a window drag to one direction.
        let suppressTap = false;
        this.statusBar.addEventListener('click', event => {
            if (!suppressTap || !event.detail) return;
            event.preventDefault();
            event.stopImmediatePropagation();
        }, true);
        dragHandle(this.statusBar, event => {
            suppressTap = false;
            const target = event.target.closest('.clock,.cc-trigger,.window-zoom,.signals');
            if (!target || target === this.zoomButton) return begin(event);
            const windowDrag = begin(event);
            const threshold = 22 * (this.displayScale || 1);
            let pull, ready = false;
            return {
                capture: target,
                move: (dx, dy) => {
                    suppressTap = true;
                    pull ??= dy > Math.abs(dx) * 1.2;
                    if (!pull) windowDrag?.move(dx, dy);
                    else ready = dy >= threshold;
                },
                end: commit => {
                    if (!pull) return windowDrag?.end(commit);
                    if (!commit || !ready) return;
                    if (target === this.clock) this.toggleNotificationCenter(true);
                    else this.toggleControlCenter(true);
                },
            };
        });
        for (const handle of [this.nav, this.tuckCover]) dragHandle(handle, begin);
        // On the lock face, horizontal drags move the panel; vertical swipes scroll notices.
        dragHandle(this.content, event => {
            if (this.view === 'lock' && event.target.closest('.lunar-lock-body .lock-clock')) return begin(event);
        });
    },

    dropWindow(x, y, width, height) {
        const v = this.viewport(), inside = this.windowLimits(v, width, height);
        const past = Math.max(inside.left - x, x - inside.right) / width, below = (y - inside.bottom) / height;
        this.tucked = Math.max(past, below) > .22;
        if (!this.tucked) {
            const free = inside.right - inside.left;
            x = clamp(x, inside.left, inside.right);
            if (free > 60) x = x - inside.left < 30 ? inside.left : inside.right - x < 30 ? inside.right : x;
            y = clamp(y, inside.top, inside.bottom);
            this.windowAnchor = { x: free > 0 ? (x - inside.left) / free : 1, y: inside.bottom > inside.top ? (y - inside.top) / (inside.bottom - inside.top) : 1 };
            this.action('windowPosition', { position: { ...this.windowAnchor } });
        }
        this.position = [x, y];
        if (this.keyboardLayout) this.keyboardLayout.position = this.position.slice();
        this.tuckCover.dataset.edge = below > past ? 'bottom' : x > inside.left ? 'right' : 'left';
        this.bound(v);
    },

    untuckWindow() {
        const { left, top } = this.panel.getBoundingClientRect();
        this.tucked = false;
        this.bound();
        this.glideFrom(left, top);
    },

    // 松手后从手指停下的位置平滑滑到最终位置。translate 与缩放用的 transform 互不影响。
    glideFrom(x, y) {
        const dx = x - this.position[0], dy = y - this.position[1];
        if (Math.hypot(dx, dy) < 1 || this.host.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
        this.windowGlide = this.panel.animate?.([{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }],
            { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' });
    },

    setWindowZoom(expanded) {
        this.windowZoom = expanded;
        this.tucked = false;
        this.panel.classList.toggle('window-expanded', expanded);
        if (!expanded) this.panel.classList.remove('window-playing');
        this.statusBar.title = expanded ? '' : '拖动手机到你喜欢的位置';
        this.zoomButton.title = expanded ? '还原窗口' : '放大窗口';
        this.zoomButton.setAttribute('aria-label', this.zoomButton.title);
        this.zoomButton.setAttribute('aria-pressed', String(expanded));
        this.zoomButton.replaceChildren(this.icon(expanded ? 'shrinkWindow' : 'expandWindow'));
        this.bound();
        // Keep keyboard controls in the same game instance after tapping the status bar.
        this.content.querySelector('.selene-games')?.focus({preventScroll:true});
    },

    viewport() {
        const layout = this.host.__TAURITAVERN__?.api?.layout;
        if (typeof layout?.snapshot === 'function') {
            try {
                const { version, safeFrame } = layout.snapshot();
                if (version === 2 && safeFrame?.width > 0 && safeFrame.height > 0 && [safeFrame.left, safeFrame.top, safeFrame.width, safeFrame.height].every(Number.isFinite)) return safeFrame;
            } catch { /* Host startup: fall through to the standard visual viewport. */ }
        }
        const viewport = this.host.visualViewport;
        return { left: viewport?.offsetLeft || 0, top: viewport?.offsetTop || 0, width: viewport?.width || this.host.innerWidth, height: viewport?.height || this.host.innerHeight };
    },

    textInput(node) {
        return node?.isContentEditable || node?.matches?.('textarea,input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=color]):not([type=button]):not([type=submit])');
    },

    scheduleBound() {
        if (this.boundFrame != null) return;
        this.boundFrame = this.host.requestAnimationFrame(() => {
            this.boundFrame = null;
            const viewport = this.viewport();
            this.bound(viewport); this.boundLauncher(viewport);
        });
    },

    bound(viewport = this.viewport()) {
        if (this.panel.classList.contains('dragging')) return;
        // The tavern composer can blur before the keyboard has even finished opening.
        // Keep the full frame across incremental resizes, including while minimized.
        const previous = this.restingViewport;
        const sameWidth = previous && Math.abs(viewport.width - previous.width) < 24;
        const mobile = this.host.navigator?.maxTouchPoints > 0 || !!this.host.__TAURITAVERN__;
        const shorter = sameWidth && previous.height > viewport.height;
        const inside = this.textInput(this.shadow.activeElement);
        if (inside) this.hostBlurUntil = 0;
        // Sending a message can blur the composer while the keyboard is still moving.
        // Hold the resting frame until recovery, rotation or focus inside the phone.
        // A generation can also resize just the visual frame without a focused composer.
        const overlay = mobile && !this.keyboardLayout && this.host.innerHeight >= previous?.height;
        this.hostKeyboard = !!(shorter && !inside &&
            (overlay || this.hostKeyboard || this.textInput(this.doc.activeElement) || Date.now() < this.hostBlurUntil));
        if (this.hostKeyboard) viewport = previous;
        const reduced = shorter && !this.hostKeyboard && (mobile || inside);
        if (!reduced) {
            if (sameWidth && this.keyboardLayout?.position) this.position = this.keyboardLayout.position;
            this.keyboardLayout = null;
            this.restingViewport = { ...viewport };
        }
        if (!this.visible) return;
        const messages = this.view === 'chat' && this.content.querySelector('.bubbles');
        const atEnd = messages && messages.scrollHeight - messages.scrollTop - messages.clientHeight < 2;
        this.panel.classList.toggle('host-keyboard', this.hostKeyboard);
        this.panel.classList.toggle('keyboard-open', !!reduced && previous.height - viewport.height > 100);
        if (this.windowZoom) {
            this.tuckCover.hidden = true;
            // Keep the resting position, user scale and keyboard restore point untouched.
            const playing = this.view === 'arcade' && !!this.gameDetail;
            this.panel.classList.toggle('window-playing', playing);
            const scale = Math.min(2, viewport.width / 392, this.restingViewport.height / 706);
            this.displayScale = Math.max(.01, playing ? Math.max(.75, scale) : scale);
            const width = playing ? viewport.width : 392 * this.displayScale;
            this.panel.style.removeProperty('height');
            this.panel.style.setProperty('--scale', this.displayScale);
            this.panel.style.setProperty('--zoom-width', width / this.displayScale + 'px');
            this.panel.style.setProperty('--zoom-height', viewport.height / this.displayScale + 'px');
            Object.assign(this.panel.style, { left: viewport.left + (viewport.width - width) / 2 + 'px',
                top: viewport.top + 'px', right: 'auto', bottom: 'auto' });
            if (atEnd) messages.scrollTop = messages.scrollHeight;
            return;
        }
        if (!this.keyboardLayout) this.panel.style.removeProperty('height');
        const fullHeight = this.keyboardLayout?.height ?? this.panel.offsetHeight;
        this.displayScale = Math.max(.01, Math.min(this.windowScale || 1, (viewport.width - 16) / this.panel.offsetWidth,
            (this.restingViewport.height - 16) / fullHeight));
        if (reduced) {
            this.keyboardLayout ??= { height: fullHeight, position: this.position?.slice() };
            this.panel.style.height = `${Math.min(fullHeight, Math.max(1, viewport.height - 16) / this.displayScale)}px`;
        }
        this.panel.style.setProperty('--scale', this.displayScale);
        const { width, height } = this.panel.getBoundingClientRect();
        const initial = [viewport.left + viewport.width - width - 20, viewport.top + viewport.height - height - 20];
        const preferred = this.keyboardLayout?.position ?? this.position;
        const limit = this.windowLimits(viewport, width, height, this.tucked);
        const anchored = this.windowAnchor && !this.tucked && !this.keyboardLayout && [
            limit.left + this.windowAnchor.x * (limit.right - limit.left), limit.top + this.windowAnchor.y * (limit.bottom - limit.top)];
        const position = anchored || (preferred?.every(Number.isFinite) ? preferred : initial);
        const left = clamp(position[0], limit.left, limit.right);
        const top = clamp(position[1], limit.top, limit.bottom);
        this.tuckCover.hidden = !this.tucked;
        this.position = [left, top];
        this.panel.style.left = `${left}px`;
        this.panel.style.top = `${top}px`;
        this.panel.style.right = 'auto'; this.panel.style.bottom = 'auto';
        if (atEnd) messages.scrollTop = messages.scrollHeight;
    },
};
module.exports = { PHONE_VIEWPORT };
