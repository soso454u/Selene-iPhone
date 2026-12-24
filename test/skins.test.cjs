const test = require('node:test');
const assert = require('node:assert/strict');
const { phoneSettings } = require('../src/context.cjs');
const { SKINS, skinGeometry, normalizeSkin } = require('../src/skins.cjs');
const { homeBoard, boardPatch, moveTile, SYSTEM_CLOCK } = require('../src/home-board.cjs');
const { portableSettings } = require('../src/portable.cjs');
const { styleValues } = require('../src/card-style.cjs');

test('lunar is the initial skin, explicit skins are normalized, and travel with existing portable and card style settings', () => {
    assert.equal(phoneSettings().skin, 'lunar');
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
    const base = phoneSettings({ skin: 'handheld', homeLayoutVersion:2, homeLayout: [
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
        panel: { dataset: {}, style: { setProperty: (key, value) => vars.set(key,value), getPropertyValue: key => vars.get(key) }, append: n => children.push(n) },
        launch: { dataset: {}, replaceChildren(...kids) { this.art = kids; } }, icon: name => ({ name, attrs: {}, setAttribute(key, value) { this.attrs[key] = value; } }), zoomButton: {}, el: node, button: (name, run, cls, label) => ({name,run,cls,label}), scheduleBound() {}, wallpaperStatus() {},
        wallpaperSourceKey: 'https://example.test/wall.png', wallpaperResolved: 'https://example.test/wall.png'
    });
    const settings = phoneSettings({ wallpaperImage: 'https://example.test/wall.png' });
    phone.appearance({ ...settings, skin:'handheld' });
    assert.equal(vars.get('--home-columns'), '1');
    assert.equal(phone.panel.dataset.skinWallpaper, 'custom');
    assert.equal(phone.wallpaperResolved, 'https://example.test/wall.png');
    assert.equal(children.length, 1);
    assert.deepEqual(children[0].kids.map(kid => kid.label), ['返回', '主屏幕']);
    const controls = children[0];
    phone.appearance({ ...settings, skin:'handheld' });
    assert.equal(children[0], controls); assert.equal(children.length, 1);
    phone.appearance({ ...settings, skin:'obsidian', showWindowZoom:false });
    assert.equal(phone.zoomButton.hidden,true);
    assert.equal(vars.get('--home-columns'), '2'); assert.equal(children.length, 0);
    phone.appearance(settings);
    assert.equal(phone.zoomButton.hidden,false);
    assert.equal(vars.get('--home-columns'), '4'); assert.equal(children.length, 0);

    const moon = phone.launch.art[0];
    assert.equal(phone.launch.dataset.style, 'moon'); assert.equal(moon.innerHTML, undefined);
    phone.appearance({ ...settings, launcherStyle:'phone', skin:'lunar' });
    const mini = phone.launch.art[0];
    assert.deepEqual({ ...phone.launch.dataset }, { skin:'lunar', style:'phone' });
    assert.equal(mini.attrs.viewBox, '0 0 56 56'); assert.match(mini.innerHTML, /mini-body/);
    phone.appearance({ ...settings, launcherStyle:'phone', skin:'journal' });
    assert.equal(phone.launch.art[0], mini); assert.equal(phone.launch.dataset.skin, 'journal');
    phone.appearance(settings);
    assert.equal(phone.launch.dataset.style, 'moon'); assert.equal(phone.launch.art[0].innerHTML, undefined);
});

test('launcher style keeps the moon for old or invalid settings', () => {
    assert.equal(phoneSettings({}).launcherStyle, 'moon');
    assert.equal(phoneSettings({ launcherStyle:'<svg>' }).launcherStyle, 'moon');
    assert.equal(phoneSettings({ launcherStyle:'phone' }).launcherStyle, 'phone');
});

test('built-in launcher art is themed without changing original app artwork', () => {
    const fs = require('node:fs'), path = require('node:path');
    const bundle = fs.readFileSync(path.join(__dirname, '../dist/index.js'), 'utf8');
    const context = { URL, structuredClone, crypto: require('node:crypto').webcrypto };
    require('node:vm').runInNewContext(bundle.replace("load('./main.cjs').start(window);", "globalThis.Phone = load('./ui.cjs').Phone;"), context);
    const phone = Object.create(context.Phone.prototype);
    phone.icon = name => ({ artwork: 'line:' + name });
    phone.appIcon = name => ({ artwork: 'original:' + name });
    for (const skin of Object.keys(SKINS)) {
        phone.settings = { skin };
        assert.equal(phone.homeAppIcon('messages').artwork, (skin === 'default' ? 'original:' : 'line:') + 'messages');
        assert.equal(phone.appIcon('messages').artwork, 'original:messages');
    }
});

test('optional themes use readable fallback during custom wallpaper loading and preserve the selected image', () => {
    const fs = require('node:fs'), path = require('node:path');
    const bundle = fs.readFileSync(path.join(__dirname, '../dist/index.js'), 'utf8');
    const context = { URL, structuredClone, crypto: require('node:crypto').webcrypto };
    require('node:vm').runInNewContext(bundle.replace("load('./main.cjs').start(window);", "globalThis.Phone = load('./ui.cjs').Phone;"), context);
    const phone = Object.create(context.Phone.prototype), vars = new Map();
    phone.panel = { dataset: {}, style: { setProperty: (key, value) => vars.set(key, value), getPropertyValue: key => vars.get(key) } };
    phone.settings = phoneSettings({ skin: 'journal', wallpaperImage: 'https://example.test/wall.png' });
    phone.paintWallpaper();
    assert.equal(phone.panel.dataset.skinWallpaper, 'skin');
    assert.equal(vars.get('--custom-wall'), 'var(--wall)');
    phone.wallpaperResolved = 'https://example.test/wall.png';
    phone.paintWallpaper();
    assert.equal(phone.panel.dataset.skinWallpaper, 'custom');
    assert.ok(vars.get('--custom-wall').includes('https://example.test/wall.png'));
    phone.wallpaperResolved = '';
    phone.settings = phoneSettings({ skin: 'journal', wallpaper: 'ocean' });
    phone.paintWallpaper();
    assert.equal(phone.panel.dataset.skinWallpaper, 'custom');
});

test('all built-in theme palettes meet 4.5:1 normal text contrast in day and night modes', () => {
    const fs = require('node:fs'), path = require('node:path');
    const css = fs.readFileSync(path.join(__dirname, '../src/skins.css'), 'utf8');
    function lum(hex) {
        const rgb = [0, 2, 4].map(i => parseInt(hex.slice(i + 1, i + 3), 16) / 255);
        return rgb.reduce((sum, v, i) => sum + (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][i], 0);
    }
    function ratio(x, y) {
        const a = lum(x.length === 4 ? '#' + [...x.slice(1)].map(v => v + v).join('') : x);
        const b = lum(y.length === 4 ? '#' + [...y.slice(1)].map(v => v + v).join('') : y);
        return (Math.max(a,b) + .05) / (Math.min(a,b) + .05);
    }
    for (const skin of Object.keys(SKINS).filter(key => key !== 'default')) {
        const marker = '.phone[data-skin="' + skin + '"] {';
        const palette = css.slice(css.indexOf(marker) + marker.length).split('}')[0];
        for (const mode of ['light', 'dark']) {
            const value = key => {
                const match = palette.match(new RegExp('--skin-' + key + '-' + mode + ': (#[0-9a-f]+);'));
                assert.ok(match, skin + '/' + mode + '/' + key);
                return match[1];
            };
            for (const [foreground, background] of [['ink','paper'],['ink','card'],['ink','surface'],['muted','card'],['muted','paper'],['accent','surface'],['accent','card'],['own-ink','own']]) {
                assert.ok(ratio(value(foreground),value(background)) >= 4.5, skin + '/' + mode + '/' + foreground + ' on ' + background);
            }
            assert.ok(ratio('#fff', value('button')) >= 4.5, skin + '/' + mode + '/button');
        }
    }
});
