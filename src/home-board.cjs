const { OPTIONAL_APPS, MERGED_SUB_APPS, SUB_GAME_APPS, LIFE_HUB_APPS, appEnabled } = require('./extra-data.cjs');
const { skinGeometry } = require('./skins.cjs');
const SYSTEM_CLOCK = 'clock:system';
const MAX_HOME_PAGES = 25;
const isWidget = key => key === SYSTEM_CLOCK || key.startsWith('widget:');
const isFolder = key => typeof key === 'string' && key.startsWith('folder:');

function hiddenDesktopApps(settings) {
    return new Set([
        ...(settings?.mergedApps ? MERGED_SUB_APPS : []),
        ...(settings?.compactGames ? SUB_GAME_APPS : []),
        ...(settings?.lifeHub ? LIFE_HUB_APPS : []),
    ]);
}

// The legacy settings store the Dock at index 2. Additional desktop pages follow it.
function homeBoard(settings) {
    const { columns, rows, small } = skinGeometry(settings.skin);
    const widgets = new Map(settings.homeWidgets.map(item => ['widget:' + item.id, item]));
    const rank = new Map(settings.homeTileOrder.map((key, index) => [key, index]));
    const hiddenOnDesktop = hiddenDesktopApps(settings);
    const visible = key => appEnabled(settings, key) && !hiddenOnDesktop.has(key);
    const dock = settings.homeLayout[2].filter(visible);
    const dockSet = new Set(dock);
    const rawFolders = Array.isArray(settings.homeFolders) ? settings.homeFolders : [];
    const activeFolders = rawFolders
        .map(folder => ({ ...folder, visibleApps: (folder.apps || []).filter(key => visible(key) && !dockSet.has(key)) }))
        .filter(folder => folder.visibleApps.length > 0);
    const folders = new Map(activeFolders.map(folder => ['folder:' + folder.id, folder]));
    const foldedApps = new Set(activeFolders.flatMap(folder => folder.visibleApps));
    const groups = settings.homeLayout.filter((_, index) => index !== 2).map(page => page.filter(key => visible(key) && !foldedApps.has(key)));
    if (settings.homeLayout.some(page => page.some(key => OPTIONAL_APPS.includes(key) && !visible(key)))) {
        while (groups.length > 2 && !groups.at(-1).length) groups.pop();
    }
    const count = Math.max(groups.length, settings.homeClockPage + 1, ...settings.homeWidgets.map(item => item.page + 1), ...activeFolders.map(folder => folder.page + 1));
    const pages = [];
    for (let index = 0; index < count; index++) {
        const tiles = [
            ...(settings.homeClockPage === index ? [SYSTEM_CLOCK] : []),
            ...[...widgets.keys()].filter(key => widgets.get(key).page === index),
            ...[...folders.keys()].filter(key => folders.get(key).page === index),
            ...(groups[index] || []),
        ];
        tiles.sort((a, b) => (rank.get(a) ?? Infinity) - (rank.get(b) ?? Infinity));
        let page = [], cursor = 0;
        for (const key of tiles) {
            const widget = widgets.get(key);
            const width = key === SYSTEM_CLOCK || widget?.size === 'wide' ? columns : widget ? small : 1;
            if (cursor % columns + width > columns) cursor += columns - cursor % columns;
            if (cursor + width > columns * rows) { pages.push(page); page = []; cursor = 0; }
            page.push(key);
            cursor += width;
        }
        pages.push(page);
    }
    // Switching to a narrower skin can split a stored page. Only remove
    // empty gaps if the projected board would exceed the persisted page limit.
    while (pages.length > MAX_HOME_PAGES) {
        const empty = pages.findLastIndex(page => !page.length);
        if (empty < 0) break;
        pages.splice(empty, 1);
    }
    return { pages, dock };
}


function moveTile(board, key, destination, anchor) {
    if (key === anchor || (destination === -1 && (isWidget(key) || isFolder(key)))) return null;
    const pages = board.pages.map(page => [...page]);
    const dock = [...board.dock];
    const source = [dock, ...pages].find(group => group.includes(key));
    const target = destination === -1 ? dock : pages[destination];
    if (!source || !target) return null;
    const from = source.indexOf(key);
    const anchorIndex = target.indexOf(anchor);
    source.splice(from, 1);
    if (target === dock && dock.length === 4) {
        // The replaced Dock icon takes the original desktop position.
        const [replaced] = dock.splice(anchorIndex < 0 ? 3 : anchorIndex, 1, key);
        source.splice(from, 0, replaced);
    } else {
        const position = source === target ? anchorIndex : target.indexOf(anchor);
        target.splice(position < 0 ? target.length : position, 0, key);
    }
    while (pages.length > 2 && !pages.at(-1).length) pages.pop();
    return { pages, dock };
}

function boardPatch(board, widgets, settings, folders = settings?.homeFolders || []) {
    const locations = new Map(board.pages.flatMap((page, index) => page.map(key => [key, index])));
    const savedDock = [...board.dock];
    const preservedHidden = hiddenDesktopApps(settings);
    if (preservedHidden.size) {
        const legacyDock = settings.homeLayout?.[2] || [];
        for (let i = 0; i < legacyDock.length && savedDock.length < 4; i++) {
            const key = legacyDock[i];
            if (preservedHidden.has(key) && appEnabled(settings, key) && !savedDock.includes(key)) {
                savedDock.splice(Math.min(i, savedDock.length), 0, key);
            }
        }
    }
    const savedDockSet = new Set(savedDock);
    const nextFolders = (Array.isArray(folders) ? folders : [])
        .map(folder => ({
            id: folder.id,
            name: folder.name,
            apps: (Array.isArray(folder.apps) ? folder.apps : []).filter(app => !savedDockSet.has(app)),
            page: Math.max(0, locations.get('folder:' + folder.id) ?? folder.page ?? 0),
        }))
        .filter(folder => folder.apps.length > 0);
    const apps = board.pages.map(page => page.filter(key => !isWidget(key) && !isFolder(key)));
    // Keep folded apps in their folder's page slot so dissolving a folder restores them in place.
    for (const folder of nextFolders) {
        while (apps.length <= folder.page && apps.length < MAX_HOME_PAGES) apps.push([]);
        const slot = apps[Math.min(folder.page, apps.length - 1)];
        for (const app of folder.apps) {
            if (!savedDockSet.has(app) && !apps.some(group => group.includes(app))) slot.push(app);
        }
    }
    if (preservedHidden.size) {
        const legacyPages = (settings.homeLayout || []).filter((_, index) => index !== 2);
        for (const key of preservedHidden) {
            if (!appEnabled(settings, key) || savedDockSet.has(key) || apps.some(group => group.includes(key))) continue;
            const origPage = legacyPages.findIndex(page => page.includes(key));
            const targetPage = Math.min(origPage >= 0 ? origPage : 0, MAX_HOME_PAGES - 1);
            while (apps.length <= targetPage) apps.push([]);
            apps[targetPage].push(key);
        }
    }
    if (settings) {
        const hidden=settings.homeLayout.flat().filter(key=>!appEnabled(settings,key));
        if(hidden.length)apps.push(hidden);
    }
    const patch = {
        homeLayout: [...apps.slice(0, 2), savedDock, ...apps.slice(2)],
        homeWidgets: widgets.map(item => ({ ...item, page: locations.get('widget:' + item.id) ?? item.page })),
        homeTileOrder: board.pages.flat(),
        homeClockPage: locations.get(SYSTEM_CLOCK) ?? 0,
    };
    if (settings || nextFolders.length || (Array.isArray(folders) && folders.length === 0 && arguments.length >= 4)) {
        patch.homeFolders = nextFolders;
    }
    return patch;
}

module.exports = { SYSTEM_CLOCK, MAX_HOME_PAGES, isWidget, isFolder, hiddenDesktopApps, homeBoard, moveTile, boardPatch };
