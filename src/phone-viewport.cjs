const PHONE_VIEWPORT = {
    boundLauncher(viewport = this.viewport()) {
        const left = viewport.left + (this.launchPosition ? 8 + this.launchPosition.x * Math.max(0, viewport.width - 72) : Math.max(8, viewport.width - 74));
        const top = viewport.top + (this.launchPosition ? 8 + this.launchPosition.y * Math.max(0, viewport.height - 72) : Math.max(8, viewport.height - 79));
        Object.assign(this.launch.style, { left: `${left}px`, top: `${top}px`, right: 'auto', bottom: 'auto' });
    },

    installLauncherDrag() {
        let drag;
        this.launch.addEventListener('pointerdown', event => {
            if (event.button !== 0 || event.isPrimary === false) return;
            this.launchClickAfter = 0; // A new gesture can open immediately after a drag.
            const rect = this.launch.getBoundingClientRect();
            drag = { id: event.pointerId, x: event.clientX, y: event.clientY, dx: event.clientX - rect.left, dy: event.clientY - rect.top, initial: this.launchPosition ? { ...this.launchPosition } : null, moved: false };
            this.launch.setPointerCapture(event.pointerId);
        });
        this.launch.addEventListener('pointermove', event => {
            if (drag?.id !== event.pointerId) return;
            if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 5) return;
            drag.moved = true; event.preventDefault(); this.launch.classList.add('dragging');
            const viewport = this.viewport();
            this.launchPosition = { x: Math.max(0, Math.min(1, (event.clientX - drag.dx - viewport.left - 8) / Math.max(1, viewport.width - 72))), y: Math.max(0, Math.min(1, (event.clientY - drag.dy - viewport.top - 8) / Math.max(1, viewport.height - 72))) };
            this.boundLauncher(viewport);
        });
        const end = event => {
            if (drag?.id !== event.pointerId) return;
            const finished = drag; drag = null;
            this.launch.classList.remove('dragging');
            if (this.launch.hasPointerCapture(event.pointerId)) this.launch.releasePointerCapture(event.pointerId);
            if (!finished.moved) return;
            this.launchClickAfter = Date.now() + 500;
            if (event.type !== 'pointerup') { this.launchPosition = finished.initial; this.boundLauncher(); return; }
            this.action('launcherPosition', { position: { ...this.launchPosition } });
        };
        for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) this.launch.addEventListener(event, end);
    },

    installDrag() {
        let drag;
        this.statusBar.addEventListener('pointerdown', event => {
            if (event.button !== 0) return;
            if (event.composedPath().includes(this.camera) && (this.musicIsland?.interactive()||this.callIsland?.session)) return;
            const rectangle = this.panel.getBoundingClientRect();
            drag = { id: event.pointerId, dx: event.clientX - rectangle.left, dy: event.clientY - rectangle.top };
            this.statusBar.setPointerCapture(event.pointerId);
        });
        this.statusBar.addEventListener('pointermove', event => {
            if (drag?.id === event.pointerId) {
                this.position = [event.clientX - drag.dx, event.clientY - drag.dy]; this.scheduleBound();
            }
        });
        const end = event => {
            if (drag?.id !== event.pointerId) return;
            drag = null;
            if (this.position) {
                const viewport = this.viewport();
                const edge = viewport.left + viewport.width - this.panel.getBoundingClientRect().width - 8;
                if (this.position[0] < viewport.left + 38) this.position[0] = viewport.left + 8;
                else if (edge - this.position[0] < 38) this.position[0] = edge;
                this.bound();
            }
        };
        this.statusBar.addEventListener('pointerup', end);
        this.statusBar.addEventListener('pointercancel', end);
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
        if (!this.visible) return;
        const messages = this.view === 'chat' && this.content.querySelector('.bubbles');
        const atEnd = messages && messages.scrollHeight - messages.scrollTop - messages.clientHeight < 2;
        const layout = this.keyboardLayout;
        const sameWidth = layout && Math.abs(viewport.width - layout.viewport.width) < Math.max(24, layout.viewport.width * .1);
        // Mobile WebViews may resize both viewports. Their reported height already excludes the IME.
        const keyboard = sameWidth && layout.viewport.height - viewport.height > 100
            && (this.textInput(this.shadow.activeElement) || this.doc.documentElement.clientHeight >= layout.layoutHeight - 64);
        if (!keyboard && this.panel.classList.contains('keyboard-open') && layout?.position) this.position = layout.position.slice();
        this.panel.classList.toggle('keyboard-open', !!keyboard);
        if (keyboard) {
            // The keyboard reduces content space, never the typing scale or font size.
            this.displayScale = Math.max(.01, Math.min(layout.scale, (viewport.width - 16) / this.panel.offsetWidth));
            this.panel.style.height = `${Math.min(layout.height, Math.max(1, viewport.height - 16) / this.displayScale)}px`;
        } else {
            this.panel.style.removeProperty('height');
            this.displayScale = Math.max(.01, Math.min(this.windowScale || 1, (viewport.width - 16) / this.panel.offsetWidth, (viewport.height - 16) / this.panel.offsetHeight));
            if (!sameWidth || !this.textInput(this.shadow.activeElement)) this.keyboardLayout = null;
            this.restingViewport = viewport;
        }
        this.panel.style.setProperty('--scale', this.displayScale);
        const { width, height } = this.panel.getBoundingClientRect();
        const initial = [viewport.left + viewport.width - width - 20, viewport.top + viewport.height - height - 20];
        const position = this.position?.every(Number.isFinite) ? this.position : initial;
        const left = Math.max(viewport.left + 8, Math.min(position[0], viewport.left + viewport.width - width - 8));
        const top = Math.max(viewport.top + 8, Math.min(position[1], viewport.top + viewport.height - height - 8));
        this.position = [left, top];
        this.panel.style.left = `${left}px`;
        this.panel.style.top = `${top}px`;
        this.panel.style.right = 'auto'; this.panel.style.bottom = 'auto';
        if (atEnd) messages.scrollTop = messages.scrollHeight;
    },
};
module.exports = { PHONE_VIEWPORT };
