const { PLAYER, threadKey } = require('./domain.cjs');
const { contactDeleted } = require('./conversations.cjs');

const CAMERA_LENSES = [
    { id: 'portrait', label: '拍 TA', hint: '以当前视角抓拍角色此刻的动作与神态' },
    { id: 'selfie', label: '前置自拍', hint: '举起手机自拍，保留真实光线与生活感' },
    { id: 'scenery', label: '眼前风景', hint: '拍下此刻身处的环境、桌面或窗外景色' },
];

const FILM_FILTERS = [
    { id: 'none', label: '原片', swatch: '#d8dbe2', css: 'none', prompt: '' },
    { id: 'fuji', label: '富士胶片', swatch: '#6ba38f', css: 'contrast(1.06) saturate(1.12) sepia(0.08)', prompt: 'subtle film grain, balanced cool shadows, soft green-cyan tones, nostalgic film color grading' },
    { id: 'cream', label: '奶油柔光', swatch: '#f3d7c1', css: 'brightness(1.06) contrast(0.94) saturate(0.92) sepia(0.12)', prompt: 'soft warm diffused light, gentle pastel cream highlights, airy delicate atmosphere' },
    { id: 'neon', label: '暗夜霓虹', swatch: '#5f6cf5', css: 'contrast(1.14) saturate(1.22) hue-rotate(-8deg)', prompt: 'moody night lighting, subtle magenta and cyan reflections, shallow depth of field' },
    { id: 'clear', label: '日系清透', swatch: '#8fd0eb', css: 'brightness(1.08) contrast(0.96) saturate(0.96) hue-rotate(6deg)', prompt: 'clean bright daylight, crisp airy blue-white palette, natural candid composition' },
    { id: 'polaroid', label: '拍立得', swatch: '#e6c88a', css: 'contrast(1.04) saturate(0.88) sepia(0.18)', prompt: 'instant film look, slightly faded shadows, warm vintage cast, candid snapshot feel' },
];

const CAMERA_ASPECTS = [
    { id: 'portrait', label: '3:4' },
    { id: 'square', label: '1:1' },
    { id: 'landscape', label: '16:9' },
];

function cameraFilterOf(id) {
    return FILM_FILTERS.find(item => item.id === id) || FILM_FILTERS[0];
}

function cameraLensOf(id) {
    return CAMERA_LENSES.find(item => item.id === id) || CAMERA_LENSES[0];
}

function activeContacts(state) {
    return (state?.people || []).filter(person => person.id !== PLAYER && !contactDeleted(person, state?.prefs));
}

const CAMERA_VIEW = {
    cameraView(state) {
        this.cameraLens ||= 'portrait';
        this.cameraFilter ||= 'none';
        this.cameraAspect ||= 'portrait';
        const modeBar = this.el('div', 'cam-mode-bar',
            this.button('取景', () => { this.cameraStudioMode = false; this.render(this.state); }, `cam-mode-btn${!this.cameraStudioMode ? ' is-active' : ''}`),
            this.button('工坊', () => { this.cameraStudioMode = true; this.render(this.state); }, `cam-mode-btn${this.cameraStudioMode ? ' is-active' : ''}`),
            this.iconButton('settings', '生图设置', () => this.imageSettingsPanel(), 'cam-settings-btn')
        );

        if (this.cameraStudioMode) {
            const recent = (state.albumRows || []).filter(photo => photo.generated).slice(0, 6);
            return this.el('div', 'screen image-studio cam-studio-wrap',
                modeBar,
                this.imageEditor({}, true),
                this.el('div', 'studio-recent-head', this.el('strong', '', '最近生成'), this.button('全部相册', () => this.navigate('album'), 'link')),
                recent.length
                    ? this.el('div', 'studio-recent', ...recent.map(photo => {
                        const button = this.bindPhotoGesture(this.button('', () => {}, 'album-tile', '查看最近生成图片'), photo);
                        const image = this.el('img');
                        image.src = photo.url;
                        image.alt = photo.description || '最近生成图片';
                        image.loading = 'lazy';
                        button.append(image);
                        return button;
                    }))
                    : this.small('生成后的图片会保留在这里。')
            );
        }

        const contacts = activeContacts(state);
        if (!this.cameraSubjectId || !contacts.some(person => person.id === this.cameraSubjectId)) {
            this.cameraSubjectId = contacts.find(person => person.current)?.id || contacts[0]?.id || '';
        }
        const subject = contacts.find(person => person.id === this.cameraSubjectId) || null;
        const lens = cameraLensOf(this.cameraLens);
        const filter = cameraFilterOf(this.cameraFilter);
        const aspect = CAMERA_ASPECTS.find(item => item.id === this.cameraAspect) || CAMERA_ASPECTS[0];
        const weather = state.weather;
        const envText = [weather?.location, weather?.condition, state.rpTime ? state.rpTime.match(/\d{1,2}:\d{2}/)?.[0] : ''].filter(Boolean).join(' · ') || '跟随当前剧情画面';
        const recentPhotos = (state.albumRows || []).filter(photo => photo.url);
        const latestShot = this.cameraLastShot?.scope === state.scope ? this.cameraLastShot.photo : null;
        const thumbPhoto = latestShot || recentPhotos[0] || null;

        const focusBox = this.el('span', 'cam-focus-box');
        if (this.cameraFocusPos) {
            focusBox.style.left = `${this.cameraFocusPos.x}%`;
            focusBox.style.top = `${this.cameraFocusPos.y}%`;
        }
        const flashEl = this.el('div', `cam-flash${this.cameraFlash ? ' is-flashing' : ''}`);
        const previewImg = latestShot?.url ? this.el('img', 'cam-preview-shot') : null;
        if (previewImg) {
            previewImg.src = latestShot.url;
            previewImg.alt = latestShot.description || '刚拍的照片';
        }

        const sceneCopy = latestShot
            ? this.el('div', 'cam-shot-caption', this.el('strong', '', '已存入相册'), this.el('small', '', latestShot.description || '刚刚拍下的瞬间'))
            : this.el('div', 'cam-scene-hint',
                this.el('span', 'cam-scene-badge', lens.label),
                this.el('p', '', this.cameraNote?.trim() || (lens.id === 'portrait' && subject ? `取景对准 ${subject.name} · ${lens.hint}` : lens.hint))
            );

        const stage = this.el('div', `cam-viewfinder cam-aspect-${aspect.id}${this.cameraShooting ? ' is-shooting' : ''}`,
            this.el('div', 'cam-backdrop'),
            previewImg,
            this.el('div', 'cam-grid', this.el('i'), this.el('i'), this.el('i'), this.el('i')),
            focusBox,
            this.el('div', 'cam-hud-top',
                this.button(aspect.label, () => {
                    const nextIdx = (CAMERA_ASPECTS.findIndex(item => item.id === aspect.id) + 1) % CAMERA_ASPECTS.length;
                    this.cameraAspect = CAMERA_ASPECTS[nextIdx].id;
                    this.render(this.state);
                }, 'cam-hud-pill', '切换画幅比例'),
                this.el('span', 'cam-hud-env', envText),
                this.el('span', 'cam-hud-pill is-static', filter.label)
            ),
            sceneCopy,
            flashEl
        );
        if (filter.css && filter.css !== 'none') stage.style.setProperty('--cam-filter', filter.css);
        stage.addEventListener('click', event => {
            if (event.target.closest('button') || latestShot) return;
            const rect = stage.getBoundingClientRect?.();
            if (!rect?.width || !rect?.height) return;
            const x = Math.max(16, Math.min(84, ((event.clientX - rect.left) / rect.width) * 100));
            const y = Math.max(20, Math.min(80, ((event.clientY - rect.top) / rect.height) * 100));
            this.cameraFocusPos = { x, y };
            focusBox.style.left = `${x}%`;
            focusBox.style.top = `${y}%`;
            focusBox.classList.remove('is-focusing');
            void focusBox.offsetWidth;
            focusBox.classList.add('is-focusing');
        });

        const shotActions = latestShot
            ? this.el('div', 'cam-post-actions',
                this.button('发给 TA', () => this.shareShotToChat(state, latestShot, subject), 'cam-pill-btn is-primary'),
                this.button('发朋友圈', () => this.shareShotToMoments(state, latestShot), 'cam-pill-btn'),
                this.button('继续拍', () => { this.cameraLastShot = null; this.render(this.state); }, 'cam-pill-btn is-ghost')
            )
            : null;

        const targetRow = !latestShot && lens.id === 'portrait' && contacts.length > 1
            ? this.el('div', 'cam-target-row', ...contacts.slice(0, 6).map(person =>
                this.button(person.name, () => { this.cameraSubjectId = person.id; this.render(this.state); }, `cam-target-chip${person.id === this.cameraSubjectId ? ' is-active' : ''}`)
            ))
            : null;

        const noteInput = this.input('text', this.cameraNote || '', lens.id === 'selfie' ? '可选：加一句自拍状态（如刚睡醒）' : lens.id === 'scenery' ? '可选：想拍眼前什么（如窗外暴雨）' : '可选：抓拍细节（如低头看手机）');
        noteInput.className = 'cam-note-input';
        noteInput.maxLength = 120;
        noteInput.setAttribute('aria-label', '拍摄备注');
        noteInput.dataset.keep = 'camera-note';
        noteInput.oninput = () => { this.cameraNote = noteInput.value; };

        const filterStrip = this.el('div', 'cam-filter-strip', ...FILM_FILTERS.map(item => {
            const btn = this.button('', () => { this.cameraFilter = item.id; this.render(this.state); }, `cam-filter-chip${item.id === filter.id ? ' is-active' : ''}`, `${item.label}滤镜`);
            const dot = this.el('span', 'cam-filter-dot');
            dot.style.background = item.swatch;
            btn.append(dot, this.el('span', '', item.label));
            return btn;
        }));

        const lensRow = this.el('div', 'cam-lens-row', ...CAMERA_LENSES.map(item =>
            this.button(item.label, () => { this.cameraLens = item.id; this.cameraLastShot = null; this.render(this.state); }, `cam-lens-btn${item.id === lens.id ? ' is-active' : ''}`)
        ));

        const thumbBtn = this.button('', () => {
            if (thumbPhoto && this.photoViewer) this.photoViewer(thumbPhoto, recentPhotos.length ? recentPhotos : [thumbPhoto]);
            else this.navigate('album');
        }, `cam-thumb-btn${this.cameraFlyThumb ? ' is-flying' : ''}`, '打开相册');
        if (thumbPhoto?.url) {
            const img = this.el('img');
            img.src = thumbPhoto.url;
            img.alt = thumbPhoto.description || '最近拍摄';
            thumbBtn.append(img);
        } else {
            thumbBtn.append(this.icon('album'));
        }

        const shutter = this.button('', () => this.shootCamera(state, subject), `cam-shutter-btn${this.cameraShooting ? ' is-busy' : ''}`, this.cameraShooting ? '正在冲洗照片' : '按下快门拍照');
        shutter.disabled = !!this.cameraShooting;
        shutter.append(this.el('span', 'cam-shutter-ring', this.el('span', 'cam-shutter-core')));

        const flipBtn = this.iconButton('flipCamera', '切换镜头', () => {
            const idx = CAMERA_LENSES.findIndex(item => item.id === this.cameraLens);
            this.cameraLens = CAMERA_LENSES[(idx + 1) % CAMERA_LENSES.length].id;
            this.cameraLastShot = null;
            this.render(this.state);
        }, 'cam-flip-btn');

        const controls = this.el('div', 'cam-controls',
            shotActions,
            targetRow,
            !latestShot ? noteInput : null,
            filterStrip,
            lensRow,
            this.el('div', 'cam-shutter-bar', thumbBtn, shutter, flipBtn)
        );

        return this.el('div', 'screen cam-screen', modeBar, stage, controls);
    },

    async shootCamera(state, subject) {
        if (this.cameraShooting) return;
        const filter = cameraFilterOf(this.cameraFilter);
        const lens = cameraLensOf(this.cameraLens);
        this.cameraShooting = true;
        this.cameraFlash = true;
        this.render(this.state);
        this.host?.setTimeout?.(() => {
            this.cameraFlash = false;
            this.content?.querySelector?.('.cam-flash')?.classList?.remove?.('is-flashing');
        }, 260);
        try {
            const photo = await this.action('cameraShoot', {
                lens: lens.id,
                filter: filter.id,
                filterPrompt: filter.prompt,
                filterLabel: filter.label,
                aspect: this.cameraAspect || 'portrait',
                note: (this.cameraNote || '').trim(),
                actor: lens.id === 'portrait' ? (subject?.id || '') : PLAYER,
                actorName: lens.id === 'portrait' ? (subject?.name || '') : '',
            });
            if (photo && photo.url) {
                this.cameraLastShot = { scope: state.scope, photo };
                this.cameraFlyThumb = true;
                this.host?.setTimeout?.(() => { this.cameraFlyThumb = false; }, 650);
            }
        } finally {
            this.cameraShooting = false;
            if (this.visible && this.view === 'imagegen') this.render(this.state);
        }
    },

    shareShotToChat(state, photo, defaultSubject) {
        const contacts = activeContacts(state);
        const threads = (state.threads || []).filter(thread => thread.members.includes(PLAYER));
        const choices = threads.map(thread => ({
            threadId: thread.id,
            actorId: thread.members.length === 2 ? thread.members.find(id => id !== PLAYER) || '' : '',
            label: thread.name,
        }));
        const existingIds = new Set(choices.map(item => item.threadId));
        for (const person of contacts) {
            const id = threadKey([PLAYER, person.id]);
            if (!existingIds.has(id)) {
                choices.push({ threadId: id, actorId: person.id, label: person.name });
                existingIds.add(id);
            }
        }
        if (!choices.length) {
            this.notice('先添加一位联系人，再把照片发给 TA。', true);
            return;
        }
        const defaultChoice = (defaultSubject && choices.find(c => c.actorId === defaultSubject.id)?.threadId) || choices[0].threadId;
        const target = this.select(choices.map(c => [c.threadId, c.label]), defaultChoice);
        const caption = this.input('text', '', '附一句话（可选）');
        caption.maxLength = 200;
        const send = this.button('发送照片', async () => {
            send.disabled = true;
            const chosen = choices.find(c => c.threadId === target.value) || choices[0];
            try {
                const ok = await this.action('send', {
                    thread: chosen.threadId,
                    actor: chosen.actorId,
                    text: caption.value.trim() || photo.description || '[照片]',
                    payload: {
                        components: [{
                            type: 'photo',
                            text: photo.description || '随手拍',
                            fields: { src: photo.url, photoId: photo.id, aspect: photo.aspect || 'portrait', prompt: photo.prompt || '' },
                        }],
                    },
                });
                if (ok) {
                    this.closeDialog();
                    this.navigate('chat', chosen.threadId);
                }
            } finally { send.disabled = false; }
        }, 'primary');
        this.dialog('发送照片给 TA', this.el('div', 'form',
            this.el('label', 'field', '发送给', target),
            this.el('label', 'field', '配文', caption),
            send
        ));
    },

    async shareShotToMoments(state, photo) {
        const caption = this.input('text', '', '写点此刻的想法…');
        caption.maxLength = 500;
        const send = this.button('发朋友圈', async () => {
            send.disabled = true;
            try {
                const ok = await this.action('cameraShareMoments', {
                    photoId: photo.id,
                    url: photo.url,
                    description: photo.description || '随手拍',
                    aspect: photo.aspect || 'portrait',
                    prompt: photo.prompt || '',
                    text: caption.value.trim() || '随手拍了一张。',
                });
                if (ok) {
                    this.closeDialog();
                    this.navigate('moments');
                }
            } finally { send.disabled = false; }
        }, 'primary');
        this.dialog('发朋友圈', this.el('div', 'form',
            this.el('label', 'field', '动态文案', caption),
            this.small('照片会作为配图一起发布到朋友圈。'),
            send
        ));
    },
};

module.exports = { CAMERA_VIEW, CAMERA_LENSES, FILM_FILTERS, CAMERA_ASPECTS };
