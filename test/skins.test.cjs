const test = require('node:test');
const assert = require('node:assert/strict');
const { phoneSettings } = require('../src/context.cjs');
const { SKINS, skinGeometry, normalizeSkin } = require('../src/skins.cjs');
const { homeBoard, boardPatch, moveTile, SYSTEM_CLOCK } = require('../src/home-board.cjs');
const { portableSettings } = require('../src/portable.cjs');
const { styleValues } = require('../src/card-style.cjs');

test('skins are opt-in, normalized, and travel with existing portable and card style settings', () => {
    assert.equal(phoneSettings().skin, 'default');
    assert.equal(normalizeSkin('__proto__'), 'default');
    assert.equal(normalizeSkin('constructor'), 'default');
    for (const skin of Object.keys(SKINS)) {
        assert.equal(phoneSettings({ skin }).skin, skin);
        assert.equal(portableSettings({ skin }).skin, skin);
        assert.equal(styleValues({ skin }).skin, skin);
    }
});

test('all skin geometries paginate every app and widget without implicit overflow or changing saved placement', () => {
    const base = phoneSettings({ homeWidgets: Array.from({ length: 8 }, (_, index) => ({ id: 'w' + index, type: 'note', size: index % 2 ? 'wide' : 'small', page: 0 })), homeClockPage: 0 });
    const saved = structuredClone(base);
    const expected = homeBoard(base).pages.flat().sort();
    for (const skin of Object.keys(SKINS)) {
        const settings = { ...base, skin };
        const board = homeBoard(settings), { columns, rows, small } = skinGeometry(skin);
        assert.deepEqual(board.pages.flat().sort(), expected);
        assert.deepEqual(board.dock, base.homeLayout[2]);
        for (const page of board.pages) {
            let cursor = 0;
            for (const key of page) {
                const widget = base.homeWidgets.find(item => 'widget:' + item.id === key);
                const width = key === SYSTEM_CLOCK || widget?.size === 'wide' ? columns : widget ? small : 1;
                if (cursor % columns + width > columns) cursor += columns - cursor % columns;
                cursor += width;
            }
            assert.ok(cursor <= columns * rows, `${skin} overflow`);
        }
        const moved = moveTile(board, 'album', -1, board.dock[0]);
        const roundTrip = phoneSettings({ ...settings, ...boardPatch(moved, settings.homeWidgets) });
        const rebuilt = homeBoard(roundTrip);
        assert.deepEqual([...rebuilt.pages.flat(), ...rebuilt.dock].sort(), [...expected, ...board.dock].sort());
        assert.equal(rebuilt.dock[0], 'album');
    }
    assert.deepEqual(base, saved);
});

test('the shipped style contains the isolated skin sheet', () => {
    const fs = require('node:fs'), path = require('node:path');
    const css = fs.readFileSync(path.join(__dirname, '../src/skins.css'), 'utf8');
    const bundle = fs.readFileSync(path.join(__dirname, '../dist/index.js'), 'utf8');
    assert.ok(bundle.includes(JSON.stringify(fs.readFileSync(path.join(__dirname, '../src/phone.css'), 'utf8') + '\n' + css)));
    assert.match(css, /grid-template-columns: repeat\(var\(--home-columns,4\)/);
});

test('narrow skin projection preserves all late-page widgets even when old layout has empty gaps', () => {
    const base = phoneSettings({ skin: 'handheld', homeLayout: [
        ['album', 'music', 'redbook', 'douyin', 'weibo', 'x', 'forum', 'notifications', 'imagegen'], [], ['messages', 'contacts', 'moments', 'settings'],
        ...Array.from({length: 22}, () => [])
    ], homeClockPage: 24, homeWidgets: [{id:'late', type:'note', size:'wide', page:24}] });
    const board = homeBoard(base);
    assert.ok(board.pages.length <= 25);
    const rebuilt = homeBoard(phoneSettings({ ...base, ...boardPatch(board, base.homeWidgets) }));
    assert.deepEqual(rebuilt.pages.flat().sort(), board.pages.flat().sort());
    assert.ok(rebuilt.pages.flat().includes('widget:late'));
});

test('skin appearance changes the shared geometry and mounts handheld controls only once without touching wallpaper', () => {
    const fs = require('node:fs'), path = require('node:path');
    const bundle = fs.readFileSync(path.join(__dirname, '../dist/index.js'), 'utf8');
    const context = { URL, structuredClone, crypto: require('node:crypto').webcrypto };
    require('node:vm').runInNewContext(bundle.replace("load('./main.cjs').start(window);", "globalThis.Phone = load('./ui.cjs').Phone;"), context);
    const phone = Object.create(context.Phone.prototype), children = [], vars = new Map();
    const node = (tag, cls, ...kids) => ({ tag, cls, kids, remove() { children.splice(children.indexOf(this), 1); } });
    Object.assign(phone, {
        panel: { dataset: {}, style: { setProperty: (key, value) => vars.set(key,value) }, append: n => children.push(n) },
        launch: {}, el: node, button: (name, run, cls, label) => ({name,run,cls,label}), paintWallpaper() {}, scheduleBound() {}, wallpaperStatus() {},
        wallpaperSourceKey: 'https://example.test/wall.png', wallpaperResolved: 'https://example.test/wall.png'
    });
    const settings = phoneSettings({ wallpaperImage: 'https://example.test/wall.png' });
    phone.appearance({ ...settings, skin:'handheld' });
    assert.equal(vars.get('--home-columns'), '1');
    assert.equal(phone.panel.dataset.skinWallpaper, 'custom');
    assert.equal(phone.wallpaperResolved, 'https://example.test/wall.png');
    assert.equal(children.length, 1);
    const controls = children[0];
    phone.appearance({ ...settings, skin:'handheld' });
    assert.equal(children[0], controls); assert.equal(children.length, 1);
    phone.appearance({ ...settings, skin:'obsidian' });
    assert.equal(vars.get('--home-columns'), '2'); assert.equal(children.length, 0);
    phone.appearance(settings);
    assert.equal(vars.get('--home-columns'), '4'); assert.equal(children.length, 0);
});
