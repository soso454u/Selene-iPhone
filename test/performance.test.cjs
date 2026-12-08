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
    assert.deepEqual(await ledger.readMetaMany(['a:prefs', 'photo:p']), [{ seen: { chat: 5 } }, { blob: 'data' }]);
    assert.equal(transactions, before + 1);
    assert.equal(events.length, 2);
});
