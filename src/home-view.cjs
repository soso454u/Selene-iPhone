const { APPS } = require('./app-catalog.cjs');
const { appEnabled, extraItems } = require('./extra-data.cjs');
const { wishCountdown } = require('./life-data.cjs');
const { SYSTEM_CLOCK, MAX_HOME_PAGES, isFolder, hiddenDesktopApps, homeBoard } = require('./home-board.cjs');
const { PLAYER, threadKey, contactName } = require('./domain.cjs');
const { contactDeleted } = require('./conversations.cjs');
const { PLATFORMS } = require('./media.cjs');
const games = require('../mini-games-pack/phone.cjs');

const HOME_VIEW = {
    closeFolder() {
        this.openFolderId = null;
        this.content?.querySelector?.('.home-folder-overlay')?.remove();
    },

    updateHomeView(root, state) {
        if (this.homeSearch?.trim()) root.querySelector('.home-search input')?.oninput?.();
        const card = state?.context.characters?.[state.context.characterId];
        const group = state?.context.groups?.find(item => String(item.id) === String(state.context.groupId));
        const scope = state ? group?.name || card?.name || JSON.parse(state.scope).at(-1) : '尚未选择聊天';
        const unread = state?.threads.reduce((total, thread) => total + (thread.unread || 0), 0) || 0;
        const deviceClock = this.settings.clockMode === 'device';
        const date = deviceClock ? new Date().toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }) : this.rpTime.replace(/\d{1,2}:\d{2}/, '').trim() || '还没读到剧情时间';
        const weatherLine = [state?.weather?.location,state?.weather?.condition,state?.weather?.temp].filter(Boolean).join(' · ');
        for (const [selector, value] of [['.home-widget-context > span', weatherLine || '当前聊天'], ['.home-widget-date', date], ['.home-widget-clock > strong', this.clock.textContent === 'RP' ? 'Selene' : this.clock.textContent], ['.home-widget-context > strong', scope]]) {
            const node = root.querySelector(selector); if (node && node.textContent !== value) node.textContent = value;
        }
        for (const icon of root.querySelectorAll('[data-app="messages"] .app-icon')) {
            let badge = icon.querySelector('.badge');
            if (!unread) { badge?.remove(); continue; }
            if (!badge) { badge = this.el('span', 'badge'); icon.append(badge); }
            const label = unread > 99 ? '99+' : String(unread);
            if (badge.textContent !== label) badge.textContent = label;
        }
        const folders = Array.isArray(this.settings?.homeFolders) ? this.settings.homeFolders : [];
        for (const node of root.querySelectorAll('[data-folder] .folder-icon')) {
            const id = node.parentElement?.dataset?.folder;
            const folder = folders.find(item => item.id === id);
            const hasMessages = !!folder?.apps?.includes('messages');
            let badge = node.querySelector('.badge');
            if (!hasMessages || !unread) { badge?.remove(); continue; }
            if (!badge) { badge = this.el('span', 'badge'); node.append(badge); }
            const label = unread > 99 ? '99+' : String(unread);
            if (badge.textContent !== label) badge.textContent = label;
        }
        for (const clock of root.querySelectorAll('.custom-widget-clock')) clock.textContent = this.clock.textContent;
        const countdowns = new Map(this.settings.homeWidgets.filter(item => item.type === 'countdown').map(item => ['widget:' + item.id,item]));
        for (const tile of root.querySelectorAll('.custom-home-widget[data-tile]')) {
            const item = countdowns.get(tile.dataset.tile); if (!item) continue;
            const info = wishCountdown(item,{...state,rpTime:this.rpTime});
            for (const [selector,value] of [['.custom-countdown-title',info.title],['.custom-widget-countdown',info.main],['.custom-widget-countdown-sub',info.sub]]) {
                const node = tile.querySelector(selector); if (node && node.textContent !== value) node.textContent = value;
            }
        }
        return root;
    },

    homeView(state) {
        const appButton = (key, inDock = false) => {
            const unread = key === 'messages' && this.state?.threads.reduce((total, thread) => total + (thread.unread || 0), 0);
            const [defaultName, color] = APPS[key];
            const name = this.settings.homeNames[key] || (key === 'messages' && this.settings.mergedApps ? '微信' : defaultName);
            const badge = unread ? this.el('span', 'badge', unread > 99 ? '99+' : String(unread)) : null;
            const app = this.button('', event => {
                if (Date.now() < (this.homeSwipeClickAfter || 0)) { event.preventDefault(); return; }
                this.recordAppOrigin?.(key, app);
                this.closeFolder?.();
                this.navigate(key);
            }, `app${inDock ? ' dock-app' : ''}`, `打开${name}`);
            app.dataset.app = app.dataset.tile = key;
            app.addEventListener('contextmenu', event => { event.preventDefault(); this.homeSettings(key); });
            app.title = `${name} · 长按排列 · 右键更换图标`;
            if (this.settings.homeIconSize !== 56) app.style.setProperty('--home-icon-size', `${this.settings.homeIconSize}px`);
            const customIcon = this.settings.homeIcons[key];
            let artwork = this.homeAppIcon(key);
            if (customIcon) { artwork = this.el('img', 'custom-app-icon'); artwork.src = customIcon; artwork.alt = ''; }
            app.append(this.el('span', `app-icon ${color} app-${key}`, artwork, badge));
            if (!inDock) app.append(this.el('span', 'app-label', name));
            return app;
        };
        const dockKeys = new Set(this.settings.homeLayout?.[2] || []);
        const hiddenSub = hiddenDesktopApps(this.settings);
        const folderMap = new Map(
            (Array.isArray(this.settings.homeFolders) ? this.settings.homeFolders : [])
                .map(folder => ({ ...folder, visibleApps: (folder.apps || []).filter(key => APPS[key] && appEnabled(this.settings, key) && !hiddenSub.has(key) && !dockKeys.has(key)) }))
                .filter(folder => folder.visibleApps.length > 0)
                .map(folder => ['folder:' + folder.id, folder])
        );
        const openFolderSheet = (root, folder) => {
            root.querySelector('.home-folder-overlay')?.remove();
            this.openFolderId = folder.id;
            const overlay = this.el('div', 'home-folder-overlay');
            const close = () => this.closeFolder();
            overlay.addEventListener('click', event => { if (event.target === overlay) close(); });
            const title = this.el('strong', 'home-folder-title', folder.name);
            const edit = this.iconButton('edit', `编辑${folder.name}文件夹`, () => { close(); this.folderEditor(folder); }, 'home-folder-edit');
            const grid = this.el('div', 'home-folder-grid', ...folder.visibleApps.map(key => appButton(key)));
            const card = this.el('div', 'home-folder-card', this.el('div', 'home-folder-head', title, edit), grid);
            card.setAttribute('role', 'dialog');
            card.setAttribute('aria-label', folder.name);
            overlay.append(card);
            overlay.tabIndex = -1;
            overlay.addEventListener('keydown', event => { if (event.key === 'Escape') { event.stopPropagation(); close(); } });
            root.append(overlay);
            overlay.focus({ preventScroll: true });
        };
        const folderButton = folder => {
            const unreadTotal = folder.visibleApps.includes('messages') && this.state?.threads.reduce((total, thread) => total + (thread.unread || 0), 0);
            const hasUnread = unreadTotal > 0;
            const badge = hasUnread ? this.el('span', 'badge', unreadTotal > 99 ? '99+' : String(unreadTotal)) : null;
            const mini = this.el('span', 'folder-mini-grid', ...folder.visibleApps.slice(0, 4).map(key => {
                const [, color] = APPS[key];
                const customIcon = this.settings.homeIcons[key];
                let artwork = this.homeAppIcon(key);
                if (customIcon) { artwork = this.el('img', 'custom-app-icon'); artwork.src = customIcon; artwork.alt = ''; }
                return this.el('span', `folder-mini-item ${color} app-${key}`, artwork);
            }));
            const btn = this.button('', event => {
                if (Date.now() < (this.homeSwipeClickAfter || 0)) { event.preventDefault(); return; }
                openFolderSheet(root, folder);
            }, 'app home-folder', `打开${folder.name}文件夹`);
            btn.dataset.tile = 'folder:' + folder.id;
            btn.dataset.folder = folder.id;
            btn.title = `${folder.name} · 长按排列 · 右键编辑文件夹`;
            btn.addEventListener('contextmenu', event => { event.preventDefault(); this.folderEditor(folder); });
            if (this.settings.homeIconSize !== 56) btn.style.setProperty('--home-icon-size', `${this.settings.homeIconSize}px`);
            btn.append(this.el('span', 'app-icon folder-icon', mini, badge), this.el('span', 'app-label', folder.name));
            return btn;
        };
        const pages = this.el('div', 'home-pages');
        pages.tabIndex = 0; pages.setAttribute('aria-label', '主屏幕，左右滑动切换页面');
        const clock = this.button('', () => this.navigate('lock'), 'home-widget', '查看时钟与通知');
        clock.dataset.tile = SYSTEM_CLOCK;
        clock.append(this.el('span', 'home-widget-clock', this.el('span', 'home-widget-date'), this.el('strong')),
            this.el('span', 'home-widget-context', this.el('span', '', '当前聊天'), this.el('strong')));
        const board = homeBoard(this.settings);
        const widgets = new Map(this.settings.homeWidgets.map(item => ['widget:' + item.id, item]));
        if (this.homeEditing && board.pages.length < MAX_HOME_PAGES && board.pages.at(-1).length) board.pages.push([]);
        for (const [index, keys] of board.pages.entries()) {
            const page = this.el('section', 'home-page', ...keys.map(key => key === SYSTEM_CLOCK ? clock : widgets.has(key) ? this.homeWidget(widgets.get(key)) : isFolder(key) && folderMap.has(key) ? folderButton(folderMap.get(key)) : appButton(key)));
            page.dataset.boardPage = String(index);
            page.setAttribute('aria-label', `第 ${index + 1} 页，共 ${board.pages.length} 页`);
            pages.append(page);
        }
        const dots = board.pages.map((_, index) => this.button('', () => setPage(index), 'home-page-dot', `转到第 ${index + 1} 页`));
        const pager = this.el('div', 'home-pager', ...dots); pager.setAttribute('aria-label', '主屏幕分页');
        const updateDots = index => dots.forEach((dot, position) => {
            if (position === index) dot.setAttribute('aria-current', 'page'); else dot.removeAttribute('aria-current');
        });
        let destination;
        const setPage = (index, behavior = 'smooth') => {
            this.homePage = Math.max(0, Math.min(board.pages.length - 1, index)); updateDots(this.homePage);
            if (this.host.matchMedia?.('(prefers-reduced-motion: reduce)').matches) behavior = 'auto';
            const left = this.homePage * pages.clientWidth;
            destination = behavior === 'smooth' && Math.abs(pages.scrollLeft - left) > 1 ? left : null;
            pages.scrollTo({ left, behavior });
        };
        pages.addEventListener('scroll', () => {
            if (!pages.clientWidth) return;
            // Intermediate frames must not undo the target of a rapid second swipe.
            if (destination != null && Math.abs(pages.scrollLeft - destination) > 1) return;
            destination = null;
            const index = Math.max(0, Math.min(board.pages.length - 1, Math.round(pages.scrollLeft / pages.clientWidth)));
            if (index !== this.homePage) { this.homePage = index; updateDots(index); }
        }, { passive: true });
        pages.addEventListener('wheel', () => { destination = null; }, { passive: true });
        pages.addEventListener('keydown', event => {
            if (event.target !== pages || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
            event.preventDefault(); setPage((this.homePage || 0) + (event.key === 'ArrowRight' ? 1 : -1));
        });
        // Touch, pen and mouse use the same page target, even during a second swipe.
        // Pulling straight down on the desktop opens global Spotlight search.
        let drag;
        const pullHint = this.el('div', 'home-pull-search-hint', this.icon('search'), this.el('span', '', '松手搜索'));
        pullHint.hidden = true;
        pages.addEventListener('pointerdown', event => {
            if (event.button !== 0 || event.isPrimary === false) return;
            const tile = event.target.closest('[data-tile]');
            if (this.homeEditing && tile) return;
            drag = { id: event.pointerId, tile, x: event.clientX, y: event.clientY, page: this.homePage || 0, moved: false, pulling: false };
        });
        pages.addEventListener('pointermove', event => {
            if(this.homeEditing && drag?.tile){drag=null;pages.classList.remove('is-swiping');return;}
            if (drag?.id !== event.pointerId) return;
            if (!event.buttons) { drag = null; pages.classList.remove('is-swiping'); pullHint.hidden = true; return; }
            const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
            const scale = this.displayScale || 1;
            if (!drag.moved) {
                if (!this.homeEditing && !search.value.trim() && dy > 14 && dy > Math.abs(dx) * 1.25) {
                    drag.pulling = true;
                    drag.moved = true;
                    pages.setPointerCapture(event.pointerId);
                } else {
                    if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
                    if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy)) return;
                    destination = null;
                    drag.left = pages.scrollLeft;
                    drag.moved = true; pages.classList.add('is-swiping'); pages.setPointerCapture(event.pointerId);
                }
            }
            event.preventDefault();
            if (drag.pulling) {
                const offset = Math.max(0, Math.min(72, dy / scale));
                pages.style.transform = `translateY(${offset * 0.4}px)`;
                pullHint.hidden = offset < 12;
                pullHint.classList.toggle('ready', offset >= 42);
                this.homeSwipeClickAfter = Date.now() + 300;
                return;
            }
            this.homeSwipeClickAfter = Date.now() + 400; pages.scrollLeft = drag.left - dx / scale;
        });
        const end = event => {
            if (drag?.id !== event.pointerId) return;
            // Transferring implicit touch capture from an icon to the pager
            // fires a bubbling loss on the icon while the finger is still down.
            if (event.type === 'lostpointercapture' && event.target !== pages) return;
            const finished = drag; drag = null;
            if (!finished.moved) return;
            if (finished.pulling) {
                pages.style.removeProperty('transform');
                pullHint.hidden = true;
                pullHint.classList.remove('ready');
                if (pages.hasPointerCapture(event.pointerId)) pages.releasePointerCapture(event.pointerId);
                const dy = (event.clientY - finished.y) / (this.displayScale || 1);
                if (event.type === 'pointerup' && dy >= 42) {
                    search.focus({ preventScroll: true });
                }
                return;
            }
            this.homeSwipeClickAfter = Date.now() + 400;
            const dx = event.clientX - finished.x;
            // Start settling before restoring CSS snap, or it can jump back
            // to the nearest page before the smooth scroll even starts.
            setPage(event.type === 'pointerup' && Math.abs(dx) / (this.displayScale || 1) > Math.min(55, pages.clientWidth * .18) ? finished.page + (dx < 0 ? 1 : -1) : finished.page);
            pages.classList.remove('is-swiping');
            if (pages.hasPointerCapture(event.pointerId)) pages.releasePointerCapture(event.pointerId);
        };
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pages.addEventListener(type, end);
        pages.addEventListener('dragstart', event => event.preventDefault());
        const results = this.el('div', 'home-results spotlight-results'); results.hidden = true;
        const empty = this.el('p', 'home-search-empty', '未找到相关应用、联系人或记录'); empty.hidden = true;
        const search = this.input('search', this.homeSearch || '', '搜索');
        search.setAttribute('aria-label', '全局搜索'); search.dataset.keep = 'home-search';
        const cancelSearch = this.button('取消', () => {
            search.value = '';
            filter();
            search.blur();
        }, 'home-search-cancel', '取消搜索');
        cancelSearch.hidden = !(this.homeSearch || '').trim();
        search.onfocus = () => {
            search.placeholder = '搜索应用、联系人、消息、动态';
            cancelSearch.hidden = false;
        };
        search.onblur = () => {
            search.placeholder = '搜索';
            if (!search.value.trim()) cancelSearch.hidden = true;
        };
        let notes = [], notesSource, notesTrail;
        const filter = () => {
            this.homeSearch = search.value;
            const query = search.value.trim().toLocaleLowerCase();
            cancelSearch.hidden = !query && this.shadow?.activeElement !== search;
            pages.hidden = pager.hidden = !!query; results.hidden = !query;
            if (!query) {
                results.replaceChildren(); empty.hidden = true;
                if (pages.isConnected) setPage(this.homePage || 0, 'auto');
                return;
            }
            // The desktop DOM survives refreshes. Always search the current session.
            const current = this.state;
            const sections = [];
            const addSection = (title, content) => sections.push(this.el('section', 'spotlight-section', this.el('h4', 'spotlight-heading', title), content));
            const appMatches = Object.keys(APPS).filter(key => appEnabled(this.settings, key)).filter(key => `${this.settings.homeNames[key] || ''} ${APPS[key][0]} ${APPS[key][2] || ''} ${key}`.toLocaleLowerCase().includes(query));
            if (appMatches.length) addSection(`应用 · ${appMatches.length}`, this.el('div', 'spotlight-app-grid app-grid', ...appMatches.slice(0, 8).map(key => appButton(key))));
            const peopleMatches = [];
            for (const person of current?.people || []) {
                if (person.id === PLAYER || !`${person.name || ''} ${contactName(person, this.settings)}`.toLocaleLowerCase().includes(query)) continue;
                if (contactDeleted(person, current.prefs)) continue;
                peopleMatches.push(person);
                if (peopleMatches.length === 5) break;
            }
            if (peopleMatches.length) {
                addSection(`联系人 · ${peopleMatches.length}`, this.el('div', 'spotlight-list', ...peopleMatches.map(person => {
                    const display = contactName(person, this.settings) || person.name;
                    const row = this.button('', () => this.navigate('chat', threadKey([PLAYER, person.id])), 'spotlight-row', `与 ${display} 聊天`);
                    row.append(this.avatar(person), this.el('span', 'spotlight-copy', this.el('strong', '', display), this.el('small', '', display !== person.name ? `原名：${person.name}` : '点击进入私聊')), this.icon('right'));
                    return row;
                })));
            }
            const chatMatches = [], postMatches = [];
            for (const row of current?.rows || []) {
                if (row.kind === 'message' && row.thread && chatMatches.length < 6) {
                    if (`${row.speaker || ''} ${row.text || ''}`.toLocaleLowerCase().includes(query)) chatMatches.push(row);
                } else if (row.kind === 'post' && PLATFORMS[row.thread] && postMatches.length < 5) {
                    if (`${row.speaker || ''} ${row.payload?.title || ''} ${row.text || ''} ${row.payload?.tags || ''}`.toLocaleLowerCase().includes(query)) postMatches.push(row);
                }
                if (chatMatches.length === 6 && postMatches.length === 5) break;
            }
            if (chatMatches.length) {
                addSection(`聊天记录 · ${chatMatches.length}`, this.el('div', 'spotlight-list', ...chatMatches.map(item => {
                    const row = this.button('', () => this.navigate('chat', item.thread), 'spotlight-row', `查看 ${item.speaker} 的消息`);
                    row.append(this.el('span', 'spotlight-badge', this.icon('messages')), this.el('span', 'spotlight-copy', this.el('strong', '', item.speaker || '消息'), this.el('small', '', String(item.text || '').slice(0, 60))), this.icon('right'));
                    return row;
                })));
            }
            const extra = this.settings.extraApps && current?.prefs?.extra;
            if (extra !== notesSource || current?.trail !== notesTrail) {
                notesSource = extra;
                notesTrail = current?.trail;
                notes = extra ? extraItems(extra, 'notes', notesTrail) : [];
            }
            const noteMatches = notes.filter(note => `${note.author} ${note.text}`.toLocaleLowerCase().includes(query)).slice(0, 4);
            if (noteMatches.length) {
                addSection(`冰箱贴 · ${noteMatches.length}`, this.el('div', 'spotlight-list', ...noteMatches.map(note => {
                    const row = this.button('', () => this.openLifeApp('notes'), 'spotlight-row', '打开冰箱贴');
                    row.append(this.el('span', 'spotlight-badge', this.icon('notes')), this.el('span', 'spotlight-copy', this.el('strong', '', note.author || '便利贴'), this.el('small', '', String(note.text || '').slice(0, 60))), this.icon('right'));
                    return row;
                })));
            }
            if (postMatches.length) {
                addSection(`社交动态 · ${postMatches.length}`, this.el('div', 'spotlight-list', ...postMatches.map(post => {
                    const row = this.button('', () => this.navigate(post.thread), 'spotlight-row', `打开 ${PLATFORMS[post.thread]}`);
                    row.append(this.el('span', 'spotlight-badge', this.icon(post.thread)), this.el('span', 'spotlight-copy', this.el('strong', '', `${post.speaker} · ${PLATFORMS[post.thread]}`), this.el('small', '', String(post.payload?.title || post.text || '').slice(0, 60))), this.icon('right'));
                    return row;
                })));
            }
            results.replaceChildren(...sections);
            results.hidden = !sections.length;
            empty.hidden = sections.length > 0;
        };
        search.oninput = filter;
        this.restoreHomePage = () => { if (!search.value.trim()) setPage(this.homePage || 0, 'auto'); };
        const searchRow = this.el('div', 'home-search-row', this.el('label', 'home-search', this.icon('search'), search), cancelSearch);
        const dock = this.el('div', 'dock', ...board.dock.map(key => appButton(key, true)));
        dock.setAttribute('aria-label', '常用应用');
        const root = this.el('div', 'springboard', pullHint, pages, results, empty, this.el('div', 'home-bottom', pager, searchRow, dock));
        const enterEditing=()=>{
            if(root.classList.contains('home-editing'))return;
            this.closeFolder?.();
            this.homeEditing=true;games.syncDesktop(this);root.classList.add('home-editing');
            if(board.pages.length<MAX_HOME_PAGES&&board.pages.at(-1).length){
                const index=board.pages.length;board.pages.push([]);
                const page=this.el('section','home-page');page.dataset.boardPage=String(index);pages.append(page);
                const dot=this.button('',()=>setPage(index),'home-page-dot',`转到第 ${index+1} 页`);dots.push(dot);pager.append(dot);
                updateDots(this.homePage||0);
            }
            const done=this.button('完成',()=>{
                this.homeEditing = false;
                this.homeSwipeClickAfter = 0;
                this.render(this.state);
            },'home-edit-control');
            const addFolder=this.button('＋ 文件夹',()=>this.folderEditor(),'home-edit-control');
            const add=this.button('＋ 小组件',()=>this.widgetEditor(),'home-edit-control');
            searchRow.hidden=true;
            searchRow.after(this.el('div','home-edit-actions',addFolder,add,done));
        };
        if(this.homeEditing)enterEditing();
        this.bindHomeEditing(root,pages,dock,board,setPage,enterEditing);
        if (this.openFolderId && folderMap.has('folder:' + this.openFolderId)) openFolderSheet(root, folderMap.get('folder:' + this.openFolderId));
        return this.updateHomeView(root, state);
    },
};

module.exports = { HOME_VIEW };
