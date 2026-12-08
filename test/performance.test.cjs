const test = require('node:test');
const assert = require('node:assert/strict');
const { Photos } = require('../src/photos.cjs');

test('photo resolution batches unique missing assets and reuses URLs until a committed revision changes', async () => {
    const blob = new Blob(['image'], { type: 'image/png' });
    const records = new Map([['photo:a', { blob }], ['photo:b', { blob }], ['photo-cache-revision', 'first']]);
    const reads = [], revoked = [];
    let counter = 0;
    const photos = new Photos({
        readMeta: async key => records.get(key),
        readMetaMany: async keys => { reads.push(...keys); return keys.map(key => records.get(key)); },
    }, { URL: { createObjectURL: () => 'blob:test/' + ++counter, revokeObjectURL: url => revoked.push(url) } });
    const rows = [{ id: 'a1', asset: 'a' }, { id: 'a2', asset: 'a' }, { id: 'b', asset: 'b' }, { id: 'url', url: 'https://example.test/photo.png' }];
    const first = await photos.resolve(rows);
    assert.deepEqual(reads, ['photo:a', 'photo:b']);
    assert.equal(first[0].url, first[1].url);
    assert.deepEqual(await photos.resolve(rows), first);
    assert.equal(reads.length, 2);
    records.set('photo:a', { blob: new Blob(['replacement'], { type: 'image/png' }) });
    records.set('photo-cache-revision', 'second');
    photos.invalidateAssets([{ key: 'photo:a' }]);
    const next = await photos.resolve(rows);
    assert.notEqual(next[0].url, first[0].url);
    assert.equal(next[0].url, next[1].url);
    assert.deepEqual(revoked, [], 'old dialog URLs remain valid until cleanup');
    photos.close();
    assert.deepEqual(new Set(revoked), new Set([first[0].url, first[2].url, next[0].url, next[2].url]));
    assert.equal(photos.objects.size, 0);
});

test('a photo resolution in flight cannot repopulate the cache after minimizing', async () => {
    let finish, started;
    const pending = new Promise(resolve => { started = resolve; });
    const photos = new Photos({
        readMeta: async () => 'first',
        readMetaMany: () => { started(); return new Promise(resolve => { finish = resolve; }); },
    }, { URL: { createObjectURL: () => assert.fail('closed cache must not create URLs'), revokeObjectURL: () => {} } });
    const resolving = photos.resolve([{ id: 'a', asset: 'a' }]);
    await pending;
    photos.close();
    finish([{ blob: new Blob(['image'], { type: 'image/png' }) }]);
    assert.equal((await resolving)[0].url, '');
    assert.equal(photos.objects.size, 0);
});

test('ledger writes revision markers atomically with event and photo updates, not seen-only prefs', async () => {
    const { Ledger } = require('../src/storage.cjs');
    const values = new Map();
    const events = [];
    let transactions = 0;
    const database = {
        transaction(stores, mode) {
            transactions++;
            const tx = {
                objectStore(name) {
                    return name === 'events'
                        ? { put: row => events.push(row) }
                        : { put: row => values.set(row.key, row.value), get: key => {
                            const request = {};
                            queueMicrotask(() => { request.result = { value: values.get(key) }; request.onsuccess?.(); });
                            return request;
                        } };
                },
            };
            if (mode === 'readwrite') queueMicrotask(() => tx.oncomplete());
            return tx;
        },
    };
    const ledger = new Ledger({});
    ledger.open = async () => database;
    await ledger.write([{ id: 'one', scope: 'a', revision: 1 }], [{ key: 'photo:p', value: { blob: 'data' } }]);
    const [first, photoFirst] = await ledger.readMetaMany(['a:event-revision', 'photo-cache-revision']);
    assert.ok(first && photoFirst);
    await ledger.saveMeta('a:prefs', { seen: { chat: 5 } });
    assert.equal(await ledger.eventRevision('a'), first);
    await ledger.write([{ id: 'one', scope: 'a', revision: 2 }]);
    assert.notEqual(await ledger.eventRevision('a'), first, 'same-ID edits invalidate');
    assert.equal(await ledger.readMeta('photo-cache-revision'), photoFirst);
    assert.equal(await ledger.eventRevision('b'), undefined);
    const before = transactions;
    assert.deepEqual(await ledger.readMetaMany(['a:prefs', 'photo:p']), [{ seen: { chat: 5 } }, { blob: 'data', cacheToken: photoFirst }]);
    assert.equal(transactions, before + 1);
    assert.equal(events.length, 2);
});

test('single committed photo change preserves the URL of unrelated images; idle prune protects active URLs', async () => {
    const blob = new Blob(['image'], { type: 'image/png' });
    const values = new Map([['photo:a', { blob }], ['photo:b', { blob }], ['photo-cache-revision', 'first']]);
    const reads = [], revoked = [];
    let counter = 0;
    const photos = new Photos({
        readMeta: async key => values.get(key),
        readMetaMany: async keys => { reads.push(...keys); return keys.map(key => values.get(key)); },
    }, { URL: { createObjectURL: () => 'blob:test/' + ++counter, revokeObjectURL: url => revoked.push(url) } });
    const rows = [{ asset: 'a' }, { asset: 'b' }];
    const first = await photos.resolve(rows);
    values.set('photo:a', { blob: new Blob(['changed'], { type: 'image/png' }) });
    values.set('photo-cache-revision', 'second');
    values.set('photo-cache-changes', { previous: 'first', revision: 'second', assets: ['a'] });
    const second = await photos.resolve(rows);
    assert.notEqual(first[0].url, second[0].url);
    assert.equal(first[1].url, second[1].url);
    assert.deepEqual(reads, ['photo:a', 'photo:b', 'photo:a']);
    photos.prune(new Set([second[1].url]), 0);
    assert.deepEqual(new Set(revoked), new Set([first[0].url, second[0].url]));
    assert.equal(photos.objects.size, 1);
    // Older builds update the global revision with no corresponding journal.
    values.set('photo-cache-revision', 'legacy');
    const third = await photos.resolve([rows[1]]);
    assert.notEqual(third[0].url, second[1].url);
    photos.close();
});

test('backup encoding cache reuses only exact asset write tokens, never legacy or modified blobs', async () => {
    const { Ledger } = require('../src/storage.cjs');
    let reads = 0;
    const asset = (text, cacheToken) => {
        const bytes = new TextEncoder().encode(text);
        return { cacheToken, blob: { size: bytes.length, type: 'image/png', arrayBuffer: async () => { reads++; return bytes.buffer; } } };
    };
    let stored = asset('first', 'v1');
    const ledger = new Ledger({});
    ledger.readMeta = async () => stored;
    const first = await ledger.photoData('a');
    assert.equal(await ledger.photoData('a'), first);
    assert.equal(reads, 1);
    stored = asset('second', 'v2');
    assert.notEqual(await ledger.photoData('a'), first);
    assert.equal(reads, 2);
    stored = asset('legacy', undefined);
    await ledger.photoData('a'); await ledger.photoData('a');
    assert.equal(reads, 4);
});

test('restore preserves identical local picture asset references and skips unchanged events and meta', async () => {
    const { Ledger } = require('../src/storage.cjs');
    const { lineage, makeEvent, PLAYER } = require('../src/domain.cjs');
    const scope = JSON.stringify(['account', 'card:a.png', 'chat']);
    const trail = lineage([]);
    const people = [{ id: PLAYER, name: '玩家' }, { id: 'card:a.png', name: '角色' }];
    const row = makeEvent(scope, trail, { speakerId: PLAYER, participants: people.map(p => p.id), text: 'test' }, people);
    const ledger = new Ledger({});
    let events = ledger.cleanEvents([row], scope);
    const values = new Map([[scope + ':contacts', []], [scope + ':groups', []], [scope + ':prefs', { chatBackgrounds: {} }], [scope + ':deletedPhotos', []], [scope + ':photo-prompts', {}],
      ['photos:' + scope, [{ id: 'p', ownerId: PLAYER, stamp: 1, asset: 'local', title: '', description: '', prompt: '' }]],
      ['photo:local', { blob: new Blob(['abc'], { type: 'image/png' }), cacheToken: 'local-v1' }]]);
    const writes = [];
    ledger.readMeta = async key => values.get(key);
    ledger.query = async () => ({ rows: events });
    ledger.write = async (rows, meta) => { writes.push({ rows, meta }); };
    const saved = await ledger.backup(scope, trail, [], []);
    const imported = structuredClone(saved);
    imported.photos[0].asset = 'remote';
    imported.photoAssets = { remote: imported.photoAssets.local };
    await ledger.restore(imported, scope, [], [], true);
    assert.deepEqual(writes[0], { rows: [], meta: [] });
    imported.events[0].text = 'changed'; imported.events[0].revision++;
    await ledger.restore(imported, scope, [], [], true);
    assert.equal(writes[1].rows.length, 1);
    assert.equal(writes[1].meta.length, 0);
    imported.photoAssets.remote.data = 'data:image/png;base64,YWJk';
    await ledger.restore(imported, scope, [], [], true);
    assert.ok(writes[2].meta.some(row => row.key.startsWith('photo:')));
    assert.ok(writes[2].meta.some(row => row.key === 'photos:' + scope));
});

test('restoring a replacement image never overwrites an asset shared by another attachment', async () => {
    const { Ledger } = require('../src/storage.cjs');
    const { lineage, digest, PLAYER } = require('../src/domain.cjs');
    const scope = JSON.stringify(['account', 'card:a.png', 'chat']);
    const asset = `sync:${digest(scope)}:p`;
    const values = new Map([
        ['photos:' + scope, [{ id: 'p', ownerId: PLAYER, stamp: 1, asset }, { id: 'copy', ownerId: PLAYER, stamp: 2, asset }]],
        ['photo:' + asset, { blob: new Blob(['old'], { type: 'image/png' }) }],
    ]);
    const ledger = new Ledger({});
    ledger.readMeta = async key => values.get(key);
    ledger.query = async () => ({ rows: [] });
    ledger.write = async (_, meta) => meta.forEach(({ key, value }) => values.set(key, value));
    const backup = await ledger.backup(scope, lineage([]), [], []);
    backup.photos[0].asset = 'remote-new';
    backup.photoAssets['remote-new'] = { data: 'data:image/png;base64,bmV3' };
    await ledger.restore(backup, scope, [], [], true);
    const rows = values.get('photos:' + scope);
    assert.equal(rows.find(row => row.id === 'copy').asset, asset);
    const newAsset = rows.find(row => row.id === 'p').asset;
    assert.notEqual(newAsset, asset);
    assert.equal(await values.get('photo:' + asset).blob.text(), 'old');
    assert.equal(await values.get('photo:' + newAsset).blob.text(), 'new');
});
