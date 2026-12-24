const { APPS } = require('./app-catalog.cjs');
const { GAME_APPS } = require('../mini-games-pack/apps.cjs');
const { MERGED_SUB_APPS, SUB_GAME_APPS, appEnabled } = require('./extra-data.cjs');
const { wishCountdown } = require('./life-data.cjs');
const { MAX_HOME_PAGES, homeBoard, boardPatch, moveTile } = require('./home-board.cjs');
const { normalizeDate } = require('./countdown.cjs');
const { safeUrl } = require('./media.cjs');
const { uploadImage } = require('./image-upload.cjs');

const AUTO_FOLDER_GROUPS = [
    ['social', '社交广场', ['moments', 'redbook', 'douyin', 'weibo', 'forum', 'x', 'notifications']],
    ['life', '生活日常', ['wishlist', 'orders', 'wallet', 'weather', 'treehole', 'phoneCalls', 'characterPhone', 'inSync', 'calendar', 'notes', 'fortune', 'sleep', 'hotsearch', 'radar', 'highlights']],
    ['studio', '创作与影音', ['album', 'imagegen', 'music', 'browser', 'debug']],
    ['games', '摸鱼游戏', Object.keys(GAME_APPS)],
];

const HOME_WIDGETS = {
    homeSettings(selected = 'messages') {
        const visibleApp = key => appEnabled(this.settings, key) && !(this.settings.mergedApps && MERGED_SUB_APPS.includes(key)) && !(this.settings.compactGames && SUB_GAME_APPS.includes(key));
        const initialApp = APPS[selected] && visibleApp(selected) ? selected : 'messages';
        const app = this.select(Object.entries(APPS).filter(([key]) => visibleApp(key)).map(([key, [name]]) => [key, key === 'messages' && this.settings.mergedApps ? '微信' : name]), initialApp);
        const name = this.input('text', '', '应用名称'); name.maxLength = 16; name.setAttribute('aria-label', '应用名称');
        const layoutGroups = () => { const board = homeBoard(this.settings); return [...board.pages, board.dock]; };
        let groups = layoutGroups();
        const locations = () => groups.map((_, index) => [String(index), index === groups.length - 1 ? '底部常用栏（最多四个）' : `桌面第 ${index + 1} 页`]);
        const location = this.select(locations(), '0');
        const position = this.select([], '0');
        const size = this.select([['46', '小图标'], ['56', '默认大小'], ['62', '大图标']], String(this.settings.homeIconSize));
        const updatePositions = (index = 0) => {
            const group = groups[Number(location.value)] || groups[0] || [];
            const keys = group.filter(key => key !== app.value);
            position.replaceChildren(...Array.from({ length: keys.length + 1 }, (_, order) => { const option = this.el('option', '', `第 ${order + 1} 位`); option.value = String(order); return option; }));
            position.value = String(Math.max(0, Math.min(index, keys.length)));
        };
        location.onchange = () => updatePositions();
        const image = this.input('file', ''); image.accept = 'image/png,image/jpeg,image/webp,image/gif';
        image.setAttribute('aria-label', '上传应用图标');
        const url = this.input('url', '', '粘贴图标图片链接'); url.setAttribute('aria-label', '图标图片链接');
        const preview = this.el('div', 'home-icon-preview');
        const update = () => {
            const saved = this.settings.homeIcons[app.value];
            name.value = this.settings.homeNames[app.value] || APPS[app.value][0];
            groups = layoutGroups();
            location.replaceChildren(...locations().map(([value, label]) => { const option = this.el('option', '', label); option.value = value; return option; }));
            const foundGroup = groups.findIndex(keys => keys.includes(app.value));
            const groupIndex = foundGroup >= 0 ? foundGroup : 0;
            location.value = String(groupIndex);
            const currentIdx = groups[groupIndex]?.indexOf(app.value) ?? -1;
            updatePositions(currentIdx >= 0 ? currentIdx : (groups[groupIndex]?.length || 0));
            preview.replaceChildren(this.homeAppIcon(app.value));
            if (saved) { const img = this.el('img'); img.src = saved; img.alt = '当前图标'; preview.replaceChildren(img); }
        };
        app.onchange = () => { image.value = ''; url.value = ''; update(); };
        url.oninput = () => { image.value = ''; };
        image.onchange = () => { url.value = ''; };
        update();
        const error = this.el('p', 'editor-error');
        const save = this.button('保存图标', async () => {
            if (!image.files[0] && !safeUrl(url.value.trim())) { error.textContent = '请选择图片或填写有效图片链接'; return; }
            const key = app.value;
            const file = image.files[0];
            save.disabled = true;
            try {
                const source = file ? (await uploadImage(this.host, file, { maxDimension: 256, targetBytes: 128 * 1024 })).data : safeUrl(url.value.trim());
                await this.action('settings', { homeIcons: { ...this.settings.homeIcons, [key]: source } });
                update();
            } catch (failure) { error.textContent = failure.message; }
            finally { save.disabled = false; }
        }, 'primary');
        const minimalActive = Boolean(this.settings.mergedApps && this.settings.compactGames && this.settings.lifeHub);
        const minimalCard = this.el('section', 'card home-minimal-hero',
            this.el('div', 'home-minimal-copy',
                this.el('strong', '', minimalActive ? '已开启真机极简桌面' : '一键切换真机极简桌面'),
                this.small('把微信子页、6 个小游戏和零散生活入口合并收起，所有功能与存档完整保留，随时可恢复。')),
            this.button(minimalActive ? '还原全部独立图标' : '立即收为一屏清爽桌面', () => this.setMinimalPhoneMode?.(!minimalActive), minimalActive ? 'outline' : 'primary'));
        this.fullPage('主屏幕', this.el('div', 'wechat-page-body form home-settings-editor',
            minimalCard,
            this.el('h3', '', '应用图标与排列'),
            this.el('div', 'home-icon-picker-row', preview, this.el('label', 'field', '选择应用', app)),
            this.el('label', 'widget-option-row', '名称', name),
            this.el('label', 'widget-option-row', '位置', location),
            this.el('label', 'widget-option-row', '顺序', position),
            this.el('label', 'widget-option-row', '全局大小', size),
            this.button('保存名称与排列', async () => {
                const board = homeBoard(this.settings);
                const current = [...board.pages, board.dock];
                const layout = current.map(keys => keys.filter(key => key !== app.value));
                const target = layout[Number(location.value)];
                if (!target || JSON.stringify(current) !== JSON.stringify(groups)) { error.textContent = '桌面布局已变化，请重新选择位置。'; update(); return; }
                if (Number(location.value) === layout.length - 1 && target.length >= 4) { error.textContent = '底栏已有四个应用，请先将其中一个移到桌面。'; return; }
                target.splice(Number(position.value), 0, app.value);
                const names = { ...this.settings.homeNames }; delete names[app.value];
                if (name.value.trim() && name.value.trim() !== APPS[app.value][0]) names[app.value] = name.value.trim();
                const changed = layout.some((group, index) => group.length !== current[index].length || group.some((key, order) => key !== current[index][order]));
                const patch = { homeNames: names, homeIconSize: Number(size.value), ...(changed ? boardPatch({ pages: layout.slice(0, -1), dock: layout.at(-1) }, this.settings.homeWidgets, this.settings) : {}) };
                if (await this.action('settings', patch)) { error.textContent = ''; update(); }
            }, 'primary'),
            this.button('恢复默认名称、排列与大小', async () => {
                await this.action('settings', { homeNames: {}, homeLayout: null, homeTileOrder: [], homeClockPage: 0, homeIconSize: 56 }); size.value = '56'; update();
            }, 'outline'),
            this.el('h3', '', '更换图标图片'), this.el('label', 'widget-upload', this.icon('photo'), '选择图标图片', image), url, error, save,
            this.button('恢复所选图标', async () => {
                const icons = { ...this.settings.homeIcons }; delete icons[app.value];
                await this.action('settings', { homeIcons: icons }); update();
            }, 'outline'),
            this.el('h3', '', '桌面文件夹与收纳'),
            this.button('新建文件夹', () => this.folderEditor(), 'outline'),
            this.button('一键分类收纳桌面', () => this.autoOrganizeFolders(), 'outline'),
            this.button(this.settings.mergedApps ? '恢复独立图标（关闭精简聚合桌面）' : '精简聚合桌面（合并微信/微博/调试图标）', () => this.setMergedDesktop(!this.settings.mergedApps), 'outline'),
            this.button(this.settings.compactGames ? '展开全部游戏图标（当前已收进游戏厅）' : '游戏厅子图标收纳（只保留「摸鱼游戏厅」）', () => this.setCompactGames?.(!this.settings.compactGames), 'outline'),
            (this.settings.homeFolders || []).length
                ? this.button('解散全部文件夹（恢复平铺）', () => this.dissolveAllFolders(), 'outline danger')
                : null,
            this.el('h3', '', '小组件'),
            this.small('长按主屏幕进入编辑，可把应用拖进文件夹或跨页排列；点组件的“···”编辑或移除。'),
            this.button('添加小组件', () => this.widgetEditor(), 'outline')));
    },

    async autoOrganizeFolders() {
        const dockSet = new Set(this.settings.homeLayout?.[2] || []);
        const assigned = new Set();
        const folders = [];
        for (const [id, name, list] of AUTO_FOLDER_GROUPS) {
            const apps = list.filter(key => APPS[key] && appEnabled(this.settings, key) && !dockSet.has(key) && !assigned.has(key));
            if (!apps.length) continue;
            for (const app of apps) assigned.add(app);
            folders.push({ id, name, apps, page: 0 });
        }
        if (!folders.length) { this.notice('没有可收纳的应用。'); return; }
        const nextTileOrder = (this.settings.homeTileOrder || []).filter(key => !key.startsWith('folder:'));
        if (await this.action('settings', { homeFolders: folders, homeTileOrder: nextTileOrder })) {
            this.closeFolder?.();
            this.notice('已按类别收纳桌面图标，可随时解散恢复平铺。');
            if (this.pop?.querySelector('.home-settings-editor')) this.homeSettings();
        }
    },

    async dissolveAllFolders() {
        const nextTileOrder = (this.settings.homeTileOrder || []).filter(key => !key.startsWith('folder:'));
        if (await this.action('settings', { homeFolders: [], homeTileOrder: nextTileOrder })) {
            this.closeFolder?.();
            this.notice('已解散全部文件夹，图标已恢复平铺。');
            if (this.pop?.querySelector('.home-settings-editor')) this.homeSettings();
        }
    },

    folderEditor(folder = null) {
        const board = homeBoard(this.settings);
        const dockSet = new Set(board.dock);
        const existingFolders = Array.isArray(this.settings.homeFolders) ? this.settings.homeFolders : [];
        const name = this.input('text', folder?.name || '', '文件夹名称');
        name.maxLength = 16;
        name.setAttribute('aria-label', '文件夹名称');
        const currentPage = folder ? Math.max(0, board.pages.findIndex(keys => keys.includes('folder:' + folder.id))) : (this.homePage || 0);
        const pageChoices = board.pages.map((_, index) => [String(index), `第 ${index + 1} 页`]);
        if (board.pages.length < MAX_HOME_PAGES) pageChoices.push([String(board.pages.length), '新一页']);
        const page = this.select(pageChoices, String(Math.min(currentPage, pageChoices.length - 1)));
        const chosen = new Set(folder?.apps || []);
        const list = this.el('div', 'checks folder-app-checks');
        const enabledApps = Object.keys(APPS).filter(key => appEnabled(this.settings, key) && !dockSet.has(key));
        for (const key of enabledApps) {
            const owner = existingFolders.find(item => item.id !== folder?.id && item.apps.includes(key));
            const check = this.input('checkbox', chosen.has(key));
            check.onchange = () => { if (check.checked) chosen.add(key); else chosen.delete(key); };
            const caption = (this.settings.homeNames[key] || APPS[key][0]) + (owner ? `（在「${owner.name}」中）` : '');
            list.append(this.el('label', '', check, caption));
        }
        const error = this.el('p', 'editor-error');
        const save = this.button('保存文件夹', async () => {
            const apps = [...chosen];
            if (!folder && !apps.length) { error.textContent = '请至少勾选一个应用。'; return; }
            const targetId = folder?.id || `f_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
            const targetName = name.value.trim() || '文件夹';
            const targetPage = Math.max(0, Number(page.value) || 0);
            const nextFolders = existingFolders
                .filter(item => item.id !== targetId)
                .map(item => ({ ...item, apps: item.apps.filter(app => !chosen.has(app)) }))
                .filter(item => item.apps.length > 0);
            if (apps.length) nextFolders.push({ id: targetId, name: targetName, apps, page: targetPage });
            const ok = await this.action('settings', {
                homeFolders: nextFolders,
                homeTileOrder: (this.settings.homeTileOrder || []).filter(key => key !== 'folder:' + targetId),
            });
            if (ok) { this.closeFolder?.(); this.closeDialog(); }
        }, 'primary');
        this.fullPage(folder ? '编辑文件夹' : '新建文件夹', this.el('div', 'wechat-page-body form folder-editor',
            this.el('label', 'field', '文件夹名称', name),
            this.el('label', 'field', '所在页面', page),
            this.el('strong', '', '包含应用（底栏应用保留在常用栏）'),
            list,
            error,
            save,
            folder ? this.button('解散此文件夹（图标放回桌面）', async () => {
                const nextFolders = existingFolders.filter(item => item.id !== folder.id);
                const ok = await this.action('settings', {
                    homeFolders: nextFolders,
                    homeTileOrder: (this.settings.homeTileOrder || []).filter(key => key !== 'folder:' + folder.id),
                });
                if (ok) { this.closeFolder?.(); this.closeDialog(); }
            }, 'outline danger') : null));
    },

    widgetEditor(widget = null, preset = null) {
        const linked=widget?.type==='countdown' && widget.wishRef;
        const type = this.select([['clock', '时钟'], ['note', '便签'], ['photo', '照片'], ['shortcut', '快捷入口'], ['countdown','纪念日']], widget?.type || preset?.type || 'clock');
        const targetDate = this.input('date',widget?.targetDate || preset?.targetDate || '');
        targetDate.min = '0001-01-01'; targetDate.max = '9999-12-31';
        const dateMode = this.select([['story','剧情日期'],['device','设备日期']],widget?.dateMode || 'story');
        const title = this.input('text', widget?.title || '', '标题'); title.maxLength = 40;
        const text = this.el('textarea'); text.value = widget?.text || ''; text.placeholder = '便签内容'; text.maxLength = 500;
        const app = this.select(Object.entries(APPS).filter(([key])=>appEnabled(this.settings,key)).map(([key, [name]]) => [key, name]), widget?.app || 'messages');
        const board = homeBoard(this.settings);
        if (this.homeEditing && board.pages.length < MAX_HOME_PAGES && board.pages.at(-1).length) board.pages.push([]);
        const widgetKey = widget ? 'widget:' + widget.id : '';
        const currentPage = widget ? board.pages.findIndex(keys => keys.includes(widgetKey)) : (this.homePage || 0);
        const pageOptions = board.pages.map((_, index) => [String(index), `第 ${index + 1} 页`]);
        const page = this.select(pageOptions, String(Math.max(0, Math.min(currentPage, board.pages.length - 1))));
        const size = this.select([['small', '小尺寸'], ['wide', '宽尺寸']], widget?.size || 'wide');
        const file = this.input('file', ''); file.accept = 'image/png,image/jpeg,image/webp,image/gif';
        file.setAttribute('aria-label', '上传组件照片');
        const url = this.input('url', widget?.image && safeUrl(widget.image) ? widget.image : '', '粘贴图片直链');
        url.setAttribute('aria-label', '组件图片链接');
        const error = this.el('p', 'editor-error');
        const preview = this.el('div', 'widget-live-preview');
        let localPreview = '';
        const update = () => {
            text.hidden = type.value !== 'note';
            countdownGroup.hidden = type.value !== 'countdown' || !!linked;
            photoGroup.hidden = type.value !== 'photo';
            shortcutGroup.hidden = type.value !== 'shortcut';
            const item = { type: type.value, title: title.value, text: text.value, app: app.value, size: size.value, targetDate:targetDate.value,dateMode:dateMode.value,...(linked?{wishRef:linked}:{}),
                image: localPreview || safeUrl(url.value.trim()) || widget?.image || '' };
            const card = this.homeWidget(item);
            card.querySelector('.widget-edit').remove();
            card.querySelector('button').tabIndex = -1;
            if (item.type === 'photo' && !item.image) card.querySelector('.custom-widget-body').replaceChildren(this.icon('photo'), this.el('small', '', '选择照片或粘贴链接'));
            preview.replaceChildren(card);
        };
        const choices = (control, options, classes = '') => {
            const group = this.el('div', 'widget-segments ' + classes);
            const refresh = () => {
                for (const button of group.children) button.setAttribute('aria-pressed', String(button.dataset.value === control.value));
            };
            for (const [value, label, icon] of options) {
                const button = this.button('', () => { control.value = value; refresh(); update(); }, '', label);
                button.dataset.value = value;
                if (icon) button.append(this.icon(icon));
                button.append(this.el('span', '', label)); group.append(button);
            }
            group.setAttribute('role', 'group'); refresh(); return group;
        };
        const types = choices(type, [['clock', '时钟', 'clock'], ['note', '便签', 'edit'], ['photo', '照片', 'photo'], ['shortcut', '快捷', 'add'], ['countdown','纪念日','calendar']], 'widget-type-choices');
        const pages = choices(page, pageOptions, 'home-widget-page-choices');
        const sizes = choices(size, [['small', '小尺寸'], ['wide', '宽尺寸']]);
        const countdownGroup = this.el('div','widget-form-group',
            this.el('label','field','目标 / 纪念日期',targetDate),this.el('label','field','日期来源',dateMode),
            this.small('剧情日期须明确年份、月份、日期；设备模式按本地日历。打开或刷新手机时更新。'));
        targetDate.onchange = dateMode.onchange = update;
        const photoGroup = this.el('div', 'widget-form-group', this.el('label', 'widget-upload', this.icon('photo'), '从相册选择照片', file), url);
        const shortcutGroup = this.el('div', 'widget-form-group', this.el('strong', '', '打开应用'), choices(app, Object.entries(APPS).filter(([key])=>appEnabled(this.settings,key)).map(([key, [name]]) => [key, name]), 'widget-app-choices'));
        title.oninput = text.oninput = update;
        url.oninput = () => { file.value = ''; if (localPreview) this.host.URL.revokeObjectURL(localPreview); localPreview = ''; update(); };
        file.onchange = () => {
            if (localPreview) this.host.URL.revokeObjectURL(localPreview);
            localPreview = file.files[0] ? this.host.URL.createObjectURL(file.files[0]) : '';
            if (localPreview) url.value = '';
            update();
        };
        app.onchange = update;
        update();
        const save = this.button('保存小组件', async () => {
            save.disabled = true;
            try {
                let image = safeUrl(url.value.trim()) || (url.value.trim() ? '' : widget?.image || '');
                if (type.value === 'photo' && url.value.trim() && !safeUrl(url.value.trim())) throw new Error('请填写有效的图片链接');
                if (type.value === 'photo' && file.files[0]) image = (await uploadImage(this.host, file.files[0], { maxDimension: 1024, targetBytes: 512 * 1024 })).data;
                if (type.value === 'countdown' && !linked && !normalizeDate(targetDate.value)) throw new Error('请选择有效的目标日期');
                if (type.value === 'photo' && !image) throw new Error('请选择一张照片');
                const widgets = this.settings.homeWidgets;
                if (!widget && widgets.length >= 8) throw new Error('最多添加 8 个小组件');
                const value = { id: widget?.id || this.host.crypto.randomUUID(), type: type.value, title: title.value, text: text.value, app: app.value, page: Number(page.value), size: size.value, image: type.value === 'photo' ? image : '', ...(type.value==='countdown'?(linked?{wishRef:linked,targetDate:'',dateMode:'story'}:{targetDate:targetDate.value,dateMode:dateMode.value}):{}) };
                const nextWidgets = widget ? widgets.map(item => item.id === widget.id ? value : item) : [...widgets, value];
                const nextBoard = homeBoard(this.settings);
                if (!nextBoard.pages[value.page]) nextBoard.pages.push([]);
                if (!widget) nextBoard.pages[value.page].unshift('widget:' + value.id);
                const arranged = widget && value.page !== currentPage ? moveTile(nextBoard, widgetKey, value.page) : nextBoard;
                const result = await this.action('settings', boardPatch(arranged || nextBoard, nextWidgets, this.settings));
                if (result) this.closeDialog();
            } catch (failure) { error.textContent = failure.message; }
            finally { save.disabled = false; }
        }, 'primary');
        const move = async offset => {
            const nextBoard = homeBoard(this.settings);
            const keys = nextBoard.pages.find(group => group.includes(widgetKey));
            const anchor = keys?.[keys.indexOf(widgetKey) + offset];
            if (!anchor) return;
            const arranged = moveTile(nextBoard, widgetKey, nextBoard.pages.indexOf(keys), anchor);
            if (arranged && await this.action('settings', boardPatch(arranged, this.settings.homeWidgets, this.settings))) this.closeDialog();
        };
        this.fullPage(widget ? '编辑小组件' : '添加小组件', this.el('div', 'wechat-page-body widget-editor',
            linked ? this.small('已关联共同清单，标题、日期和完成状态直接跟随约定；可调整位置、尺寸，或移除组件。') : types, preview,
            linked ? null : this.el('div', 'widget-form-group', this.el('label', 'field', '组件标题', title), text),
            countdownGroup, photoGroup, shortcutGroup,
            this.el('div', 'widget-form-group', this.el('div', 'widget-option-row', this.el('strong', '', '位置'), pages), this.el('div', 'widget-option-row', this.el('strong', '', '尺寸'), sizes)),
            error, save,
            widget ? this.el('div', 'actions', this.button('前移', () => move(-1), 'outline'), this.button('后移', () => move(1), 'outline'),
                this.button('移除', async () => {
                    if (await this.action('settings', { homeWidgets: this.settings.homeWidgets.filter(item => item.id !== widget.id) })) this.closeDialog();
                }, 'outline danger')) : null));
        save.classList.add('widget-save');
        this.pop.classList.add('widget-editor-page');
        this.dialogCleanup = () => { if (localPreview) this.host.URL.revokeObjectURL(localPreview); };

    },

    homeWidget(item) {
        const node = this.el('div', 'custom-home-widget');
        node.classList.toggle('wide', item.size === 'wide');
        node.dataset.tile = 'widget:' + item.id;
        if (item.type==='countdown') node.classList.add('countdown-widget');
        const open = () => item.type === 'shortcut' ? this.navigate(item.app) : item.wishRef ? this.navigate('wishlist') : this.widgetEditor(item);
        const body = this.button('', open, 'custom-widget-body', item.wishRef ? '打开关联的共同清单' : item.title || '打开小组件');
        if (item.type === 'photo') { const image = this.el('img'); image.src = item.image; image.alt = item.title || '照片'; body.append(image); }
        else if (item.type === 'clock') body.append(this.el('small', '', item.title || '时钟'), this.el('strong', 'custom-widget-clock', this.clock.textContent));
        else if (item.type === 'countdown') {
            const info = wishCountdown(item,{...this.state,rpTime:this.rpTime});
            body.append(this.el('small','custom-countdown-title',info.title),this.el('strong','custom-widget-countdown',info.main),this.el('small','custom-widget-countdown-sub',info.sub));
        }
        else if (item.type === 'note') body.append(this.el('strong', '', item.title || '便签'), this.el('p', '', item.text || '点此编辑便签'));
        else body.append(this.homeAppIcon(item.app), this.el('strong', '', item.title || APPS[item.app]?.[0] || '快捷入口'));
        node.append(body, this.button('···', () => this.widgetEditor(item), 'widget-edit', '编辑小组件'));
        return node;
    },
};

module.exports = { HOME_WIDGETS };
