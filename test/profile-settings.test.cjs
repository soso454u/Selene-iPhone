const { test } = require('node:test');
const assert = require('node:assert/strict');
const { CardStyles, STYLE_FIELD, styleValues, roleDefaults, boundStyle } = require('../src/card-style.cjs');
const { prepareImage } = require('../src/image-upload.cjs');
const { imagePreferences } = require('../src/image-preferences.cjs');
const { phoneRegexes } = require('../src/resources.cjs');
const { DEFAULT_IMAGE_RULES, IMAGE_DRAFT_PROTOCOL } = require('../src/image-rules.cjs');

function fixture() {
    const metadata = new Map();
    const ledger = { readMeta: async key => metadata.get(key), saveMeta: async (key, value) => metadata.set(key, structuredClone(value)) };
    const card = { avatar: 'role.png', name: '夏禾', data: { extensions: {} } };
    let saved = structuredClone(card);
    const apply = (target, patch) => {
        for (const [key, value] of Object.entries(patch)) {
            if (value === '__@@UNSET@@__') delete target[key];
            else if (value && typeof value === 'object' && !Array.isArray(value)) { target[key] ||= {}; apply(target[key], value); }
            else target[key] = structuredClone(value);
        }
    };
    const resources = { host: { document: {} }, context: { characters: [card], characterId: 0 },
        request: async (path, body) => {
            if (path === 'characters/get') return structuredClone(saved);
            apply(saved.data, body.data);
        } };
    return { ledger, card, resources };
}
test('character binding shares ordinary settings and both avatar classes while retaining a separate role baseline', async () => {
    const { ledger, card, resources } = fixture();
    const styles = new CardStyles(ledger, 'account');
    const values = { theme: 'dark', storyTags: '正文', excludeTags: 'think', sync: 'manual', budget: 19000,
        characterAvatars: { 夏禾: 'https://example.com/char.png', 宝闻: 'https://example.com/npc.png', $player: 'https://example.com/private.png' },
        conversationBackgrounds: { $character: { preset: 'dusk' } }, avatarShape: 'circle', userAvatar: 'private-avatar', base: 'https://secret.test', model: 'private-model',
        imagePreferences: { profiles: { direct: { niniSize: '1024x1024', negativePrompt: 'private-negative', token: 'private-token' } } } };
    await styles.bind(resources, card, values);
    const payload = card.data.extensions[STYLE_FIELD];
    assert.equal(payload.version, 2);
    assert.equal(payload.settings.budget, 19000);
    assert.equal(payload.settings.storyTags, '正文');
    assert.equal(payload.settings.characterAvatars.宝闻, values.characterAvatars.宝闻);
    assert.equal(payload.settings.avatarShape, 'circle');
    assert.equal(payload.settings.imagePreferences.profiles.direct.niniSize, '1024x1024');
    assert.doesNotMatch(JSON.stringify(payload), /private-|secret\.test|\$player/);
    assert.equal(roleDefaults(card).theme, 'dark');
    await styles.bind(resources, card, { ...values, theme: 'light' });
    assert.equal(boundStyle(card).theme, 'light');
    assert.equal(roleDefaults(card).theme, 'dark');
    await styles.saveLocal(card, roleDefaults(card));
    assert.equal(styles.values(card).theme, 'dark');
    await styles.bind(resources, card, { ...values, theme: 'light' }, undefined, { setDefault: true });
    assert.equal(roleDefaults(card).theme, 'light');
    const reload = new CardStyles(ledger, 'account'); await reload.load(card);
    assert.equal(reload.values(card).theme, 'light');
    assert.equal(reload.values({ avatar: 'other.png' }), null);
});
test('legacy bound cards retain only their original keys until an explicit new snapshot is saved', () => {
    const card = { data: { extensions: { [STYLE_FIELD]: { format: 'tavern-pocket-style', version: 1, settings: { theme: 'dark' } } } } };
    assert.deepEqual(boundStyle(card), { theme: 'dark' });
    assert.equal(styleValues().avatarShape, 'square');
    assert.deepEqual(imagePreferences({ profiles: { direct: { negativePrompt: 'secret', extraPrompt: 'secret', token: 'secret', niniSteps: '30' } } }), { profiles: { direct: { niniSteps: '30' } } });
});
test('upload preparation rejects oversized pixel headers before decoding and preserves small animation files', async () => {
    const header = new Uint8Array(24); const view = new DataView(header.buffer);
    view.setUint32(0, 0x89504e47); view.setUint32(16, 10000); view.setUint32(20, 10000);
    let decoded = false;
    await assert.rejects(prepareImage({ createImageBitmap() { decoded = true; } }, new Blob([header], { type: 'image/png' })), /3200/);
    assert.equal(decoded, false);
    const gif = new Blob(['GIF89a'], { type: 'image/gif' });
    assert.equal((await prepareImage({}, gif)).blob, gif);
    await assert.rejects(prepareImage({}, new Blob([new Uint8Array(2 * 1024 * 1024 + 1)], { type: 'image/gif' })), /动图/);
});
test('linked avatars use circles, native char fallback and final-message alignment, and prompts define frame count', () => {
    const html = phoneRegexes({ avatarShape: 'circle' }).filter(rule => rule.scriptName.startsWith('00')).map(rule => rule.replaceString).join('\n');
    assert.match(html, /border-radius:50%/);
    assert.match(html, /align-self:flex-end/);
    assert.match(html, /\{\{charAvatarPath\}\}/);
    assert.match(DEFAULT_IMAGE_RULES, /one continuous image, one physical scene, one viewpoint/);
    assert.match(IMAGE_DRAFT_PROTOCOL, /exact panel count/);
});

test('disabling upload compression preserves bytes and rejects files over the raw upload limit', async () => {
    const file = new Blob(['original image'], { type: 'image/png' });
    const result = await prepareImage({}, file, { compress: false });
    assert.equal(result.blob, file);
    assert.equal(result.optimized, false);
    await assert.rejects(prepareImage({}, new Blob([new Uint8Array(2 * 1024 * 1024 + 1)], { type: 'image/png' }), { compress: false }), /自动压缩已关闭/);
});
test('binding refreshes owned avatar wrappers without exporting a previously embedded player avatar', async () => {
    const { ledger, card, resources } = fixture();
    const people = [{ id: '$player', name: '玩家' }, { id: 'card:role.png', name: '夏禾', current: true }];
    const wrappers = phoneRegexes().filter(rule => rule.scriptName.startsWith('00'));
    const legacy = wrappers.find(rule => rule.replaceString.startsWith('<style>'));
    legacy.replaceString = '<style data-selene-avatars>.old{background:url("private-user-avatar")}</style>' + legacy.replaceString;
    let server = { ...structuredClone(card), data: { extensions: { regex_scripts: wrappers } } };
    resources.request = async (path, body) => {
        if (path === 'characters/get') return structuredClone(server);
        Object.assign(server.data.extensions, body.data.extensions);
    };
    await new CardStyles(ledger, 'account').bind(resources, card, { userAvatar: 'https://private.test/me.png', characterAvatars: { 夏禾: 'https://example.com/role.png' } }, undefined, { people });
    assert.doesNotMatch(JSON.stringify(server.data.extensions), /private-user-avatar|private\.test/);
    assert.match(JSON.stringify(server.data.extensions.regex_scripts), /charAvatarPath/);
    const css = server.data.extensions.regex_scripts.map(rule => rule.replaceString).join('\n').replace(/\\([a-f0-9]{6})/g, (_, code) => String.fromCodePoint(parseInt(code, 16)));
    assert.match(css, /example\.com/);
});
test('small static uploads preserve the original file and close decoded image resources', async () => {
    const header = new Uint8Array(24); const view = new DataView(header.buffer);
    view.setUint32(0, 0x89504e47); view.setUint32(16, 100); view.setUint32(20, 100);
    const file = new Blob([header], { type: 'image/png' });
    let closed = false;
    const result = await prepareImage({ createImageBitmap: async () => ({ width: 100, height: 100, close() { closed = true; } }) }, file, { maxDimension: 512, targetBytes: 512 * 1024 });
    assert.equal(result.blob, file);
    assert.equal(closed, true);
    assert.equal(result.optimized, false);
});
