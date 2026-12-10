const { EXTRA_APPS } = require('./extra-data.cjs');
const { skinGeometry } = require('./skins.cjs');
const SYSTEM_CLOCK = 'clock:system';
const MAX_HOME_PAGES = 25;
const isWidget = key => key === SYSTEM_CLOCK || key.startsWith('widget:');

// The legacy settings store the Dock at index 2. Additional desktop pages follow it.
function homeBoard(settings) {
    const { columns, rows, small } = skinGeometry(settings.skin);
    const widgets = new Map(settings.homeWidgets.map(item => ['widget:' + item.id, item]));
    const rank = new Map(settings.homeTileOrder.map((key, index) => [key, index]));
    const visible = key => settings.extraApps || !EXTRA_APPS.includes(key);
    const groups = settings.homeLayout.filter((_, index) => index !== 2).map(page=>page.filter(visible));
    if (!settings.extraApps && settings.homeLayout.flat().some(key=>EXTRA_APPS.includes(key))) while(groups.length>2 && !groups.at(-1).length) groups.pop();
    const count = Math.max(groups.length, settings.homeClockPage + 1, ...settings.homeWidgets.map(item => item.page + 1));
    const pages = [];
    for (let index = 0; index < count; index++) {
        const tiles = [...(settings.homeClockPage === index ? [SYSTEM_CLOCK] : []), ...[...widgets.keys()].filter(key => widgets.get(key).page === index), ...(groups[index] || [])];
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
    return { pages, dock: settings.homeLayout[2].filter(visible) };
}


function moveTile(board, key, destination, anchor) {
    if (key === anchor || (destination === -1 && isWidget(key))) return null;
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

function boardPatch(board, widgets, settings) {
    const apps = board.pages.map(page => page.filter(key => !isWidget(key)));
    const locations = new Map(board.pages.flatMap((page, index) => page.map(key => [key, index])));
    if (settings && !settings.extraApps) {
        const hidden=settings.homeLayout.flat().filter(key=>EXTRA_APPS.includes(key));
        if(hidden.length)apps.push(hidden);
    }
    return {
        homeLayout: [...apps.slice(0, 2), board.dock, ...apps.slice(2)],
        homeWidgets: widgets.map(item => ({ ...item, page: locations.get('widget:' + item.id) ?? item.page })),
        homeTileOrder: board.pages.flat(),
        homeClockPage: locations.get(SYSTEM_CLOCK) ?? 0,
    };
}

module.exports = { SYSTEM_CLOCK, MAX_HOME_PAGES, isWidget, homeBoard, moveTile, boardPatch };
