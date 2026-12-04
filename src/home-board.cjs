const SYSTEM_CLOCK = 'clock:system';
const isWidget = key => key === SYSTEM_CLOCK || key.startsWith('widget:');

// The legacy settings store the Dock at index 2. Additional desktop pages follow it.
function homeBoard(settings) {
    const widgets = new Map(settings.homeWidgets.map(item => ['widget:' + item.id, item]));
    const rank = new Map(settings.homeTileOrder.map((key, index) => [key, index]));
    const groups = settings.homeLayout.filter((_, index) => index !== 2);
    const count = Math.max(groups.length, settings.homeClockPage + 1, ...settings.homeWidgets.map(item => item.page + 1));
    const pages = [];
    for (let index = 0; index < count; index++) {
        const tiles = [...(settings.homeClockPage === index ? [SYSTEM_CLOCK] : []), ...[...widgets.keys()].filter(key => widgets.get(key).page === index), ...(groups[index] || [])];
        tiles.sort((a, b) => (rank.get(a) ?? Infinity) - (rank.get(b) ?? Infinity));
        let page = [], cursor = 0;
        for (const key of tiles) {
            const widget = widgets.get(key);
            const width = key === SYSTEM_CLOCK || widget?.size === 'wide' ? 4 : widget ? 2 : 1;
            if (cursor % 4 + width > 4) cursor += 4 - cursor % 4;
            if (cursor + width > 16) { pages.push(page); page = []; cursor = 0; }
            page.push(key);
            cursor += width;
        }
        pages.push(page);
    }
    return { pages, dock: [...settings.homeLayout[2]] };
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

function boardPatch(board, widgets) {
    const apps = board.pages.map(page => page.filter(key => !isWidget(key)));
    const locations = new Map(board.pages.flatMap((page, index) => page.map(key => [key, index])));
    return {
        homeLayout: [...apps.slice(0, 2), board.dock, ...apps.slice(2)],
        homeWidgets: widgets.map(item => ({ ...item, page: locations.get('widget:' + item.id) ?? item.page })),
        homeTileOrder: board.pages.flat(),
        homeClockPage: locations.get(SYSTEM_CLOCK) ?? 0,
    };
}

module.exports = { SYSTEM_CLOCK, isWidget, homeBoard, moveTile, boardPatch };
