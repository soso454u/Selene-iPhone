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

test('event projection incrementally handles edits, moved threads, tombstones, and remote revision gaps', async () => {
    const { EventIndex, projectEvent, compareRows } = require('../src/event-index.cjs');
    const { summarizeThread, indexedConversationThreads, conversationThreads } = require('../src/conversations.cjs');
    const { PLAYER, threadKey, active } = require('../src/domain.cjs');
    const a = threadKey([PLAYER, 'a']), b = threadKey([PLAYER, 'b']);
    const base = { scope: 's', origin: 'phone', kind: 'message', anchor: { length: 0, key: 'root' }, participants: [PLAYER, 'a'], audience: [PLAYER, 'a'], names: ['Player', 'A'], speakerId: 'a', speaker: 'A', thread: a, stamp: 10, text: 'hello', payload: { components: [{ text: 'large attachment' }] }, editHistory: [{ text: 'very long old text' }] };
    const one = { ...base, id: 'one' }, two = { ...base, id: 'two', stamp: 20 };
    const records = new Map([[one.id, one], [two.id, two]]);
    let revision = 'r1', scans = 0;
    const manager = new EventIndex({
        eventRevision: async () => revision,
        query: async (scope, options) => { scans++; assert.ok(options.withRevision); return { rows: [...records.values()].sort(compareRows).map(options.project), revision }; },
    });
    const prefs = { seen: { [a]: 10 } };
    const session = { context: { name1: 'Player' }, people: [{ id: PLAYER, name: 'Player' }, { id: 'a', name: 'A' }, { id: 'b', name: 'B' }], groups: [], prefs };
    const accept = row => active(row, { hashes: ['root'] });
    const overviewRow = ({ id, stamp, kind, thread, speakerId, speaker, participants, audience, names, text }) => ({ id, stamp, kind, thread, speakerId, speaker, participants, audience, names, text });
    const check = index => {
        const summaries = index.overview('same-filter', accept, rows => summarizeThread(session, rows));
        const expected = conversationThreads(session, [...records.values()].sort(compareRows).filter(accept).map(overviewRow), {});
        assert.deepEqual(indexedConversationThreads(session, summaries, {}), expected);
    };
    let index = await manager.load('s');
    assert.equal(scans, 1); check(index);
    assert.equal(index.rows.get('one').editHistory, undefined);
    assert.equal(index.rows.get('one').payload, undefined);
    prefs.seen[a] = 20; check(index);
    const edit = { ...two, text: 'edited', thread: b, participants: [PLAYER, 'b'], names: ['Player', 'B'], audience: [PLAYER, 'b'], speakerId: 'b' };
    records.set('two', edit); revision = 'r2';
    manager.apply([edit], [{ scope: 's', previous: 'r1', revision }]);
    assert.equal(await manager.load('s'), index); check(index);
    const deleted = { ...one, deleted: true };
    records.set('one', deleted); revision = 'r3';
    manager.apply([deleted], [{ scope: 's', previous: 'r2', revision }]); check(index);
    assert.equal(scans, 1);
    const relation = { ...base, id: 'comment', kind: 'comment', target: 'post' };
    const echo = { ...base, id: 'echo', origin: 'tavern', echoOf: 'two' };
    records.set(relation.id, relation); records.set(echo.id, echo); revision = 'r4';
    index = await manager.load('s');
    assert.equal(scans, 2);
    assert.deepEqual(index.related('target', ['post'], () => true), ['comment']);
    assert.deepEqual(index.related('echo', ['two'], () => true), ['echo']);
    assert.equal(projectEvent({ ...base, participants: [PLAYER, 'a', 'b'], payload: { group: { name: 'Group' }, components: ['large'] } }).payload.group.name, 'Group');
    revision = 'r6'; manager.apply([], [{ scope: 's', previous: 'r5', revision }]);
    assert.notEqual(await manager.load('s'), index); assert.equal(scans, 3);
});

test('lineage reuses unchanged prefixes, invalidates edits, truncation and dialogue eligibility', () => {
    const { lineage } = require('../src/domain.cjs');
    const chat = [{ is_user: true, mes: 'hello', name: 'User' }, { mes: 'world', name: 'NPC' }];
    const first = lineage(chat);
    assert.equal(lineage(chat), first);
    chat.push({ mes: 'third' });
    const extended = lineage(chat);
    assert.deepEqual(extended.hashes.slice(0, 3), first.hashes);
    chat[1].mes = 'edited';
    const edited = lineage(chat);
    assert.equal(edited.hashes[1], first.hashes[1]);
    assert.notEqual(edited.tail, extended.tail);
    assert.deepEqual(edited.hashes, lineage(chat.map(row => ({ ...row }))).hashes);
    chat.pop();
    assert.deepEqual(lineage(chat).hashes, edited.hashes.slice(0, 3));
    chat[0].extra = { isSmallSys: true };
    assert.notEqual(lineage(chat), edited);
});

test('package, in-app changelog, and built version are synchronized', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const root = path.join(__dirname, '..');
    const { version, fixedVersion = version, fixedCommit } = require('../package.json');
    assert.equal(require('../src/about.cjs').RELEASES[0].version, version);
    assert.ok(fs.readFileSync(path.join(root, 'dist/index.js'), 'utf8').includes('"version":"' + version + '"'));
    const fixed = fs.readFileSync(path.join(root, 'dist/import.js'), 'utf8');
    if (fixedCommit?.version === fixedVersion) assert.match(fixedCommit.sha, /^[0-9a-f]{40}$/);
    const expectedRef = fixedCommit?.version === fixedVersion ? fixedCommit.sha : 'v' + fixedVersion;
    assert.ok(fixed.includes('@' + expectedRef + '/dist/index.js'));
    assert.ok(fs.readFileSync(path.join(root, 'README.md'), 'utf8').includes(fixed.split('\n').find(line => line.startsWith('import '))));
});

test('in-place DOM patch only inserts or removes changed nodes, including prepended history', () => {
    const { patchChildren } = require('../src/dom-patch.cjs');
    const { node, calls } = fakeDom();
    const parent = node('div'), a = node('a'), b = node('b'), c = node('c'), old = node('old');
    parent.append(a, b, c); calls.length = 0;
    patchChildren(parent, [a, b, c]); assert.equal(calls.length, 0);
    patchChildren(parent, [old, a, b, c]); assert.deepEqual(calls, [['insert', old]]);
    calls.length = 0;
    patchChildren(parent, [old, a, c]); assert.deepEqual(calls, [['remove', b]]);
    assert.deepEqual(parent.children, [old, a, c]);
});

function fakeDom() {
    const calls = [];
    const node = (tag, className = '', ...children) => {
        const n = {
            tag, className, children: [], parent: null, dataset: {}, attrs: {}, events: {}, value: '', hidden: false,
            get firstElementChild() { return this.children[0] || null; },
            get nextElementSibling() { return this.parent?.children[this.parent.children.indexOf(this) + 1] || null; },
            get childElementCount() { return this.children.length; },
            append(...items) { for (const item of items) if (item && typeof item === 'object') this.insertBefore(item, null); else if (item != null) this.textContent = (this.textContent || '') + item; },
            insertBefore(item, before) { if (item === before) return; if (item.parent) item.parent.children.splice(item.parent.children.indexOf(item), 1); const pos = before ? this.children.indexOf(before) : this.children.length; this.children.splice(pos, 0, item); item.parent = this; calls.push(['insert', item]); },
            remove() { if (this.parent) { this.parent.children.splice(this.parent.children.indexOf(this), 1); this.parent = null; calls.push(['remove', this]); } },
            replaceWith(item) { const p = this.parent; p.insertBefore(item, this); this.remove(); },
            querySelector(selector) { for (const child of this.children) { if (selector.startsWith('.') && child.className.split(' ').includes(selector.slice(1))) return child; const nested = child.querySelector(selector); if (nested) return nested; } return null; },
            setAttribute(key, value) { this.attrs[key] = value; },
            addEventListener(key, fn) { this.events[key] = fn; },
            classList: { add() {} },
        };
        n.append(...children); return n;
    };
    return { node, calls };
}

test('chat refresh keeps the real input and rows, skips composition rewrites, updates edited rows and isolates scopes', () => {
    const { readFileSync } = require('node:fs');
    const { runInNewContext } = require('node:vm');
    const bundle = readFileSync(require('node:path').join(__dirname, '../dist/index.js'), 'utf8');
    const context = { URL, AbortController, structuredClone, crypto: require('node:crypto').webcrypto };
    runInNewContext(bundle.replace("load('./main.cjs').start(window);", "globalThis.Phone = load('./ui.cjs').Phone;"), context);
    const { node } = fakeDom();
    const phone = Object.create(context.Phone.prototype);
    Object.assign(phone, { content: node('main'), settings: {}, actors: new Map(), expandedVoices: new Set(), newVoices: new Set(), voiceSeenThrough: 0, draft: '', quote: '', el: node,
        icon: name => node('svg', name), avatar: () => node('span', 'avatar'),
        button: (txt, run, cls = '') => { const n = node('button', cls, txt); n.run = run; return n; },
        select: (options, val) => Object.assign(node('select'), { value: val }),
        action: (type, data) => { phone.lastAction = { type, data }; },
    });
    const { PLAYER } = require('../src/domain.cjs');
    const first = { id: 'a', text: 'hello', speaker: 'NPC', speakerId: 'npc', kind: 'message', origin: 'phone', stamp: 1 };
    const next = { ...first, id: 'b', text: 'new', speaker: 'Player', speakerId: PLAYER, stamp: 2 };
    const state = { scope: 'one', thread: { id: 'chat', members: [PLAYER, 'npc'] }, people: [{ id: PLAYER, name: 'Player' }, { id: 'npc', name: 'NPC' }], prefs: {}, rows: [first], rpTime: '', chat: [] };
    const render = s => { phone.state = s; const root = phone.chatView(s); if (phone.content.firstElementChild !== root) { phone.content.firstElementChild?.remove(); phone.content.append(root); } return root; };
    const root = render(state), input = root.chatComposer.input, scroller = root.firstElementChild, bubble = scroller.querySelector('.bubble');
    input.value = '草稿'; input.oninput();
    const refreshed = render({ ...state, rows: [next, { ...first }] });
    assert.equal(refreshed, root); assert.equal(root.firstElementChild, scroller);
    assert.equal(root.chatComposer.input, input); assert.equal(scroller.querySelector('.bubble'), bubble);
    assert.equal(input.value, '草稿');
    input.events.compositionstart(); input.value = '输入中'; phone.draft = '旧草稿';
    render({ ...state, rows: [next, first] }); assert.equal(input.value, '输入中');
    input.onkeydown({ key: 'Enter', isComposing: false, preventDefault: () => assert.fail('IME Enter must not send') });
    input.events.compositionend(); assert.equal(phone.draft, '输入中');
    phone.clearDraft(); render({ ...state, rows: [next, first] }); assert.equal(input.value, ''); assert.ok(root.chatComposer.sendButton.hidden);
    const edited = { ...first, text: 'edited', revision: 2 };
    render({ ...state, rows: [next, edited] }); assert.notEqual(scroller.querySelector('.bubble'), bubble);
    assert.equal(scroller.querySelector('.bubble').messageRow, edited);
    const other = render({ ...state, scope: 'different' }); assert.notEqual(other, root); assert.notEqual(other.chatComposer.input, input);
});

test('character phone projects plain messages, reads rich records and includes peer snapshots only for messages', () => {
    const { ScopeIndex, projectEvent } = require('../src/event-index.cjs');
    const base = { scope:'s', kind:'message', speakerId:'peer', participants:['owner','peer'], audience:['owner','peer'], thread:'chat', stamp:1 };
    const rows = [
        { ...base, id:'text', text:'hello', quote:'quoted', rpTime:'11:00', floor:2 },
        { ...base, id:'media', payload:{ components:[{ type:'photo' }] } },
        { ...base, id:'hidden', audience:['peer'] },
        { ...base, id:'elsewhere', participants:['peer','other'] },
        { ...base, id:'removed', deleted:true },
        { ...base, id:'peer-chat', kind:'phoneSnapshot', payload:{ section:'messages' } },
        { ...base, id:'peer-private', kind:'phoneSnapshot', payload:{ section:'notes' } },
        { ...base, id:'notes', kind:'phoneSnapshot', speakerId:'owner', payload:{ section:'notes' } },
        { ...base, id:'sync', kind:'phoneReveal', speakerId:'owner' },
    ];
    const index = new ScopeIndex('s', 'r1', rows.map(projectEvent));
    const { plain, ids } = index.characterRows('owner', row => !row.deleted);
    assert.deepEqual(plain.map(row => [row.id, row.text, row.quote, row.rpTime, row.floor]), [['text','hello','quoted','11:00',2]]);
    assert.deepEqual(ids, ['media','peer-chat','notes','sync']);
    index.upsert(projectEvent({ ...rows[0], payload:{ components:[{type:'link'}] } }));
    assert.equal(index.characterRows('owner', row => !row.deleted).plain.length, 0);
});

test('batched pages keep the last accepted index key through filters in both directions', async () => {
    const { Ledger } = require('../src/storage.cjs');
    const records = Array.from({ length: 107 }, (_, i) => ({
        key: ['s', 'chat:a', Math.floor(i / 2), String(i).padStart(3, '0')],
        value: { i },
    }));
    const bound = (lo, hi, openLo, openHi) => ({ lo, hi, openLo, openHi });
    const ledger = new Ledger({ IDBKeyRange: { bound } });
    const index = {
        getAllRecords({ query: { lo, hi, openLo, openHi }, count, direction }) {
            assert.equal(count, 11);
            const from = openLo ? records.findIndex(row => row.key === lo) + 1 : 0;
            const to = openHi ? records.findIndex(row => row.key === hi) : records.length;
            const range = records.slice(from, to);
            const result = (direction === 'prev' ? range.reverse() : range).slice(0, count);
            const request = { result };
            queueMicrotask(() => request.onsuccess());
            return request;
        },
    };
    ledger.open = async () => ({ transaction: () => ({ objectStore: () => ({ index: () => index }) }) });
    for (const newest of [true, false]) {
        const actual = [];
        const accept = row => row.i % 3 === 1;
        let cursor;
        do {
            const page = await ledger.query('s', { thread:'chat:a', limit:10, newest, cursor, accept, project: row => row.i });
            actual.push(...page.rows);
            cursor = page.next;
            if (cursor) assert.equal(cursor, records[page.rows.at(-1)].key);
            assert.ok(actual.length <= records.length);
        } while (cursor);
        const expected = records.map(row => row.value).filter(accept).map(row => row.i);
        assert.deepEqual(actual, newest ? expected.reverse() : expected);
    }
});

test('text and sticker messages skip photo metadata and keep row identity in mixed pages', async () => {
    const reads = [];
    const photos = new Photos({ readMeta: async key => { reads.push(key); return {}; } });
    const text = [{ id: 't', text: '文字' }, { id: 's', payload: { components: [{ type: 'sticker' }] } }];
    assert.equal(await photos.withPrompts('chat', text), text);
    assert.deepEqual(reads, []);
    const mixed = await photos.withPrompts('chat', [...text, { id: 'p', payload: { media: [{ type: 's-image' }] } }]);
    assert.equal(mixed[1], text[1]);
    assert.deepEqual(reads, ['chat:photo-prompts']);
});

test('generation reuses only sync metadata and rechecks branch, permissions, scope and committed changes', async () => {
    const { Sync, pendingSyncEvents } = require('../src/sync.cjs');
    const { PLAYER, lineage, makeEvent } = require('../src/domain.cjs');
    const trail = lineage([{ mes: '前情' }]);
    let revision = '1', scans = 0, prefs = {};
    const record = (id, extra) => makeEvent('s', trail, { speakerId: PLAYER, participants: [PLAYER, 'a'], text: '消息正文' }, [], { id, ...extra });
    const rows = [record('hidden', { sync:false }), record('note'), record('later'), record('reveal', { kind:'phoneReveal' })];
    const ledger = {
        eventRevision: async () => revision,
        readMeta: async () => prefs,
        query: async (scope, { accept, project }) => {
            scans++;
            return { revision, rows: rows.filter(row => row.scope === scope && accept(row)).map(project) };
        },
        getMany: async (scope, ids) => ids.map(id => rows.find(row => row.scope === scope && row.id === id)).filter(Boolean),
    };
    const sync = new Sync({ ledger });
    const ids = async (branch = trail, only = false, scope = 's') =>
        (await pendingSyncEvents(ledger, scope, branch, 1, only, sync.pendingCache)).map(row => row.id);
    assert.deepEqual(await ids(), ['reveal', 'note']);
    assert.doesNotMatch(JSON.stringify(sync.pendingCache), /消息正文|hidden/);
    assert.deepEqual(await ids(trail, true), ['reveal']);
    assert.deepEqual(await ids(lineage([{ mes: '另一条分支' }])), []);
    assert.deepEqual(await ids({ ...trail, byEvent: new Map([['note', {}]]) }), ['reveal', 'later']);
    prefs = { deletedThreads: { [rows[1].thread]: true } };
    assert.deepEqual(await ids(), ['reveal']);
    prefs = {};
    revision = '2';
    sync.committed([{ scope:'s', origin:'tavern' }], [{ scope:'s', previous:'1', revision }]);
    assert.deepEqual(await ids(), ['reveal', 'note']);
    assert.equal(scans, 1);
    revision = '3';
    rows[1].deleted = true;
    sync.committed([rows[1]], [{ scope:'s', previous:'2', revision }]);
    assert.deepEqual(await ids(), ['reveal', 'later']);
    revision = '4';
    rows[0].sync = true;
    assert.deepEqual(await ids(), ['reveal', 'hidden']);
    assert.deepEqual(await ids(trail, false, 'other'), []);
    assert.equal(scans, 4);
    sync.close();
    assert.deepEqual(sync.pendingCache, {});
});

test('large albums bound concurrent asset reads and retain only pinned URLs on background trim', async () => {
    const sizes = [], revoked = [];
    const photos = new Photos({
        readMeta: async () => undefined,
        readMetaMany: async keys => {
            sizes.push(keys.length);
            return keys.map(key => ({ blob: new Blob([key], { type:'image/png' }) }));
        },
    }, { URL: { createObjectURL: () => 'blob:' + photos.objects.size, revokeObjectURL: url => revoked.push(url) } });
    const rows = Array.from({ length: 31 }, (_, i) => ({ asset: 'id' + i }));
    const result = await photos.resolve([...rows, rows[0]]);
    assert.deepEqual(sizes, [12, 12, 7]);
    assert.equal(result.at(-1).url, result[0].url);
    photos.prune(new Set([result[5].url]), 0);
    assert.deepEqual([...photos.objects.keys()], ['id5']);
    assert.equal(revoked.length, 30);
    photos.close();
    assert.equal(new Set(revoked).size, 31);
});

test('large backup photo chunks preserve exact bytes across Base64 padding boundaries', async () => {
    const { Ledger } = require('../src/storage.cjs');
    const ledger = new Ledger({});
    for (const size of [49151, 49152, 49153]) {
        const bytes = Buffer.alloc(size, 201);
        ledger.readMeta = async () => ({ blob: new Blob([bytes], { type: 'image/png' }) });
        assert.equal(await ledger.photoData('photo'), 'data:image/png;base64,' + bytes.toString('base64'));
    }
});

test('leaving the album stops later batches and avoids creating URLs for an obsolete page', async () => {
    let active = true, reads = 0;
    const photos = new Photos({
        readMeta: async () => undefined,
        readMetaMany: async keys => {
            reads++;
            active = false;
            return keys.map(() => ({ blob: new Blob(['test'], { type: 'image/png' }) }));
        },
    }, { URL: { createObjectURL: () => assert.fail('obsolete page') } });
    const rows = Array.from({ length: 40 }, (_, i) => ({ asset: 'asset' + i }));
    assert.deepEqual(await photos.resolve(rows, () => active), []);
    assert.equal(reads, 1);
    assert.equal(photos.objects.size, 0);
});
