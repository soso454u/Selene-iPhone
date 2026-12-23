const { APPS } = require('./app-catalog.cjs');
const { SYSTEM_CLOCK, MAX_HOME_PAGES, isWidget, isFolder, homeBoard, boardPatch, moveTile } = require('./home-board.cjs');

const HOME_EDITING = {
    homeTilePlacement(key) {
        if (isFolder(key)) {
            const folder = (this.settings.homeFolders || []).find(item => 'folder:' + item.id === key);
            if (folder) { this.folderEditor(folder); return; }
        }
        const board=homeBoard(this.settings),widget=this.settings.homeWidgets.find(item=>'widget:'+item.id===key);
        const title=APPS[key]?.[0]||widget?.title||(key===SYSTEM_CLOCK?'时钟':'小组件');
        const choices=board.pages.map((_,index)=>[index,`移到第 ${index+1} 页`]);
        if(board.pages.length<MAX_HOME_PAGES)choices.push([board.pages.length,'移到新一页']);
        if(!isWidget(key)&&!isFolder(key)&&board.dock.length<4)choices.push([-1,'移到底部常用栏']);
        this.dialog(`移动${this.settings.homeNames[key]||title}`,this.el('div','form',this.small('也可按住拖到左右边缘停留，翻页后松手放置。'),...choices.map(([page,label])=>this.button(label,async()=>{
            if(page===board.pages.length)board.pages.push([]);
            const moved=moveTile(board,key,page);
            if(moved&&await this.action('homeArrange',boardPatch(moved,this.settings.homeWidgets,this.settings)))this.closeDialog();
        },'outline'))));
    },

    bindHomeEditing(root, pages, dock, board, setPage, enterEditing) {
        let press, edgeTimer, drop, ghost, saving = false;
        const findDrop = (x, y) => {
            const hit = this.shadow.elementFromPoint(x, y);
            const tile = hit?.closest('[data-tile]');
            const rect=pages.getBoundingClientRect();
            const inPages=x>=rect.left-24&&x<=rect.right+24&&y>=rect.top&&y<=rect.bottom;
            const area = hit?.closest('[data-board-page], .dock') || (inPages?pages.children[this.homePage||0]:null);
            if (!area || (area === dock && (isWidget(press.key) || isFolder(press.key)))) return null;
            return { area, page: area === dock ? -1 : Number(area.dataset.boardPage), key: tile?.dataset.tile };
        };
        const clearDrop = () => {
            drop?.area.classList.remove('home-drop-area');
            drop?.area.querySelector('.home-drop-tile')?.classList.remove('home-drop-tile');
            drop?.area.querySelector('.home-drop-folder')?.classList.remove('home-drop-folder');
            drop = null;
        };
        const preview = (x, y) => {
            const bounds = root.getBoundingClientRect();
            ghost.style.left = `${(x - bounds.left) / (this.displayScale || 1)}px`;
            ghost.style.top = `${(y - bounds.top) / (this.displayScale || 1)}px`;
            clearDrop();
            drop = findDrop(x, y);
            drop?.area.classList.add('home-drop-area');
            if (drop?.key) {
                const targetNode = [...drop.area.querySelectorAll('[data-tile]')].find(node => node.dataset.tile === drop.key);
                if (targetNode) {
                    const dropIntoFolder = press && !isWidget(press.key) && !isFolder(press.key) && isFolder(drop.key);
                    targetNode.classList.add(dropIntoFolder ? 'home-drop-folder' : 'home-drop-tile');
                }
            }
        };
        root.addEventListener('pointerdown', event => {
            if (saving || press || event.button !== 0 || event.target.closest('.widget-edit, .home-results')) return;
            this.homeSwipeClickAfter = 0;
            const tile = event.target.closest('[data-tile]');
            if (!tile && event.target.closest('button, input')) return;
            const current = press = { id: event.pointerId, tile, key: tile?.dataset.tile, x: event.clientX, y: event.clientY };
            if (this.homeEditing && tile) root.setPointerCapture(event.pointerId);
            else if (!this.homeEditing) current.timer = this.host.setTimeout(() => {
                if (!root.isConnected || press!==current) return;
                this.homeSwipeClickAfter = Date.now() + 650;
                this.homeSearch = '';
                this.homeEditing = true;
                enterEditing();
                if(current.tile)root.setPointerCapture(current.id);
            }, 480);
        }, true);
        root.addEventListener('pointermove', event => {
            if (press?.id !== event.pointerId) return;
            if (!ghost && Math.hypot(event.clientX - press.x, event.clientY - press.y) < 8) return;
            this.host.clearTimeout(press.timer);
            if (!this.homeEditing || !press.tile) { press = null; return; }
            if (!ghost) {
                ghost = press.tile.cloneNode(true);
                ghost.classList.add('home-drag-ghost');
                ghost.setAttribute('inert', '');
                ghost.style.width = `${press.tile.offsetWidth}px`;
                ghost.style.height = `${press.tile.offsetHeight}px`;
                press.tile.classList.add('home-drag-source');
                root.append(ghost);
            }
            event.preventDefault();
            const { clientX: x, clientY: y } = event;
            preview(x, y);
            const rect = pages.getBoundingClientRect();
            const margin=Math.min(44,rect.width*.16);
            const direction = y>=rect.top&&y<=rect.bottom&&x>=rect.left-24&&x<=rect.right+24
                ? (x<rect.left+margin?-1:x>rect.right-margin?1:0) : 0;
            press.lastX=x;press.lastY=y;
            if(direction===press.edge)return;
            this.host.clearTimeout(edgeTimer);press.edge=direction;
            const flip=()=>{
                if(!press||!root.isConnected||!ghost)return;
                const previous=this.homePage||0;
                setPage(previous+direction,'auto');
                preview(press.lastX,press.lastY);
                if(this.homePage!==previous)edgeTimer=this.host.setTimeout(flip,650);
            };
            if(direction)edgeTimer=this.host.setTimeout(flip,520);
        }, true);
        const end = async event => {
            if (press?.id !== event.pointerId) return;
            // A tile loses its implicit capture when the board takes over.
            if (event.type === 'lostpointercapture' && event.target !== root) return;
            this.host.clearTimeout(press.timer);
            this.host.clearTimeout(edgeTimer);
            const target = ghost && event.type === 'pointerup' && findDrop(event.clientX, event.clientY);
            const key = press.key;
            press.tile?.classList.remove('home-drag-source');
            press = null;
            if (!ghost) return;
            ghost.remove(); ghost = null; clearDrop();
            this.homeSwipeClickAfter = Date.now() + 400;
            if (target) {
                if (!isWidget(key) && !isFolder(key) && isFolder(target.key)) {
                    const folderId = target.key.slice('folder:'.length);
                    const folders = (this.settings.homeFolders || []).map(folder => ({
                        ...folder,
                        apps: folder.id === folderId
                            ? [...new Set([...folder.apps, key])]
                            : folder.apps.filter(app => app !== key),
                    }));
                    const nextBoard = {
                        pages: board.pages.map(page => page.filter(item => item !== key)),
                        dock: board.dock.filter(item => item !== key),
                    };
                    saving = true;
                    try { await this.action('homeArrange', boardPatch(nextBoard, this.settings.homeWidgets, this.settings, folders)); }
                    finally { saving = false; }
                    return;
                }
                const moved = moveTile(board, key, target.page, target.key);
                if (moved) {
                    saving = true;
                    try { await this.action('homeArrange', boardPatch(moved, this.settings.homeWidgets, this.settings)); }
                    finally { saving = false; }
                }
            }
        };
        for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(type, end);
        root.addEventListener('click', event => {
            if (this.homeEditing && event.target.closest('[data-tile]') && !event.target.closest('.widget-edit')) {
                event.preventDefault(); event.stopPropagation();
                if(Date.now()>=(this.homeSwipeClickAfter||0)){
                    const key=event.target.closest('[data-tile]').dataset.tile;
                    this.homeTilePlacement(key);
                }
            }
        }, true);
        root.addEventListener('contextmenu', event => {
            if (event.pointerType === 'touch' || this.homeEditing || !event.target.closest('button, input')) {
                event.preventDefault(); event.stopPropagation();
            }
        }, true);
        root.addEventListener('dragstart', event => event.preventDefault());
    },
};

module.exports = { HOME_EDITING };
