const { VERSION, PLAYER, KINDS, active, clip, digest, threadKey, newId } = require('./domain.cjs');
const { collapseEventConflicts } = require('./event-merge.cjs');
const { cleanBackgroundMap, imageSource } = require('./backgrounds.cjs');
const { photoSource, dataImageBlob, validImageBlob } = require('./photos.cjs');
const { pick, portablePrefs, portablePhone, sameData } = require('./portable.cjs');
const { mergeLife } = require('./life-data.cjs');
const { appearanceImages } = require('./wallpapers.cjs');
const { xSideStory } = require('./media.cjs');

function resultOf(request) {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

function transactionDone(transaction) {
    return new Promise((resolve, reject) => {
        transaction.oncomplete = resolve;
        transaction.onabort = () => reject(transaction.error || new Error('本地存储事务已取消'));
    });
}

class Ledger {
    constructor(host) {
        this.host = host;
    }

    async open() {
        if (this.closed) throw new Error('账本已关闭');
        this.ready ??= this.connect().catch(error => { this.ready = null; throw error; });
        return this.ready;
    }

    async connect() {
        const request = this.host.indexedDB.open('tavern-pocket-ledger', VERSION);
        request.onupgradeneeded = () => {
            const database = request.result;
            const events = database.createObjectStore('events', { keyPath: ['scope', 'id'] });
            events.createIndex('time', ['scope', 'stamp', 'id']);
            events.createIndex('thread', ['scope', 'thread', 'stamp', 'id']);
            events.createIndex('origin', ['scope', 'origin', 'stamp', 'id']);
            database.createObjectStore('meta', { keyPath: 'key' });
        };
        const database = await resultOf(request);
        if (this.closed) { database.close(); throw new Error('账本已关闭'); }
        database.onversionchange = () => { database.close(); this.ready = null; };
        // Retire the removed web app's isolated bookmarks/history, preserving
        // phone events, chat preferences, photos and all other meta namespaces.
        const cleanup = database.transaction('meta', 'readwrite');
        const cleaned = transactionDone(cleanup);
        const obsolete = cleanup.objectStore('meta').openCursor(this.host.IDBKeyRange.bound('browser:v1:', 'browser:v1:\uffff'));
        obsolete.onsuccess = () => { const cursor = obsolete.result; if (cursor) { cursor.delete(); cursor.continue(); } };
        await cleaned;
        if (this.closed) { database.close(); throw new Error('账本已关闭'); }
        this.database = database;
        return database;
    }

    async readMeta(key) {
        const database = await this.open();
        return (await resultOf(database.transaction('meta').objectStore('meta').get(key)))?.value;
    }

    async readMetaMany(keys) {
        if (!keys.length) return [];
        const database = await this.open();
        const store = database.transaction('meta').objectStore('meta');
        return Promise.all(keys.map(key => resultOf(store.get(key)).then(row => row?.value)));
    }

    // Keep a per-scope revision in the same transaction as event changes.
    // It covers edits, tombstones, imports and other tabs running this build.
    eventRevision(scope) { return this.readMeta(`${scope}:event-revision`); }

    async saveMeta(key, value) {
        return this.write([], [{ key, value }]);
    }

    // Atomic read-modify-write of a metadata value, including concurrent
    // updates from another tab. undefined means no change.
    async updateMeta(key, update) {
        const database = await this.open();
        const transaction = database.transaction('meta', 'readwrite');
        const done = transactionDone(transaction);
        const store = transaction.objectStore('meta');
        let changed, failure;
        const request = store.get(key);
        request.onsuccess = () => {
            try {
                const value = update(request.result?.value);
                if (value !== undefined) { changed = { key, value }; store.put(changed); }
            } catch (error) { failure = error; transaction.abort(); }
        };
        try { await done; } catch (error) { throw failure || error; }
        if (changed) this.onWrite?.([], [changed], []);
        return !!changed;
    }

    async write(events, meta = [], insertOnly = false) {
        if (!events.length && !meta.length) return;
        const database = await this.open();
        const transaction = database.transaction(['events', 'meta'], 'readwrite');
        const done = transactionDone(transaction);
        const eventStore = transaction.objectStore('events');
        const committed = [];
        for (const row of events) {
            if (insertOnly) {
                const request = eventStore.getKey([row.scope, row.id]);
                request.onsuccess = () => { if (request.result === undefined) { eventStore.add(row); committed.push(row); } };
            } else { eventStore.put(row); committed.push(row); }
        }
        const metaStore = transaction.objectStore('meta');
        const photoChanges = meta.filter(row => row.key.startsWith('photo:'));
        const photoRevision = photoChanges.length ? newId() : null;
        for (const row of meta) metaStore.put(row.key.startsWith('photo:') && row.value
            ? { ...row, value: { ...row.value, cacheToken: photoRevision } } : row);
        if (photoRevision) {
            const previous = metaStore.get('photo-cache-revision');
            previous.onsuccess = () => {
                metaStore.put({ key: 'photo-cache-changes', value: { previous: previous.result?.value, revision: photoRevision, assets: photoChanges.map(row => row.key.slice(6)) } });
                metaStore.put({ key: 'photo-cache-revision', value: photoRevision });
            };
        }
        const changes = [];
        for (const scope of new Set(events.map(row => row.scope))) {
            const key = `${scope}:event-revision`;
            const revision = newId();
            const previous = metaStore.get(key);
            previous.onsuccess = () => {
                changes.push({ scope, previous: previous.result?.value, revision });
                metaStore.put({ key, value: revision });
            };
        }
        await done;
        for (const row of photoChanges) this.encodedPhotos?.delete(row.key.slice(6));
        this.onWrite?.(committed, meta, changes);
    }

    // Batch-only atomic CAS: keep current prefs, never overwrite concurrent
    // edits. Existing storage paths and schema are untouched.
    async writePhoneBatch(scope,events,expectedRevision,valid,updatePrefs) {
        const database=await this.open();
        if(!valid())throw new Error('批量候选已失效。');
        const transaction=database.transaction(['events','meta'],'readwrite');
        const done=transactionDone(transaction),meta=transaction.objectStore('meta'),store=transaction.objectStore('events');
        const key=`${scope}:event-revision`,prefsKey=`${scope}:prefs`,changes=[],writtenMeta=[];
        let failure;
        const revision=meta.get(key);
        revision.onsuccess=()=>{
            try{
                if(revision.result?.value!==expectedRevision||!valid())throw new Error('记录或剧情已变化，未保存。');
                const prefs=meta.get(prefsKey);
                prefs.onsuccess=()=>{
                    try{
                        if(!valid())throw new Error('批量候选已取消。');
                        const value=updatePrefs(prefs.result?.value);
                        if(value!==undefined){const row={key:prefsKey,value};meta.put(row);writtenMeta.push(row);}
                        if(events.length){
                            for(const row of events){if(row.scope!==scope)throw new Error('会话不匹配。');store.add(row);}
                            const next=newId();meta.put({key,value:next});changes.push({scope,previous:expectedRevision,revision:next});
                        }
                    }catch(error){failure=error;transaction.abort();}
                };
            }catch(error){failure=error;transaction.abort();}
        };
        try{await done;}catch(error){throw failure||error;}
        if(events.length||writtenMeta.length)this.onWrite?.(events,writtenMeta,changes);
    }

    async get(scope, id) {
        const database = await this.open();
        return resultOf(database.transaction('events').objectStore('events').get([scope, id]));
    }

    async getMany(scope, ids) {
        if (!ids.length) return [];
        const database = await this.open();
        const store = database.transaction('events').objectStore('events');
        return (await Promise.all(ids.map(id => resultOf(store.get([scope, id]))))).filter(Boolean);
    }

    async clearScope(scope, trail) {
        const database = await this.open();
        const transaction = database.transaction(['events', 'meta'], 'readwrite');
        const done = transactionDone(transaction);
        transaction.objectStore('events').delete(this.host.IDBKeyRange.bound([scope, ''], [scope, '\uffff']));
        const meta = transaction.objectStore('meta');
        meta.put({ key: 'photo-cache-revision', value: newId() });
        const photos = meta.get(`photos:${scope}`);
        photos.onsuccess = () => {
            for (const row of photos.result?.value || []) if (row.asset) meta.delete(`photo:${row.asset}`);
            meta.delete(`photos:${scope}`);
        };
        const request = meta.openCursor(this.host.IDBKeyRange.bound(`${scope}:`, `${scope}:\uffff`));
        request.onsuccess = () => {
            const cursor = request.result;
            if (cursor) { cursor.delete(); cursor.continue(); }
            else {
                meta.put({ key: `${scope}:clearedStory`, value: trail.hashes });
                meta.put({ key: `${scope}:event-revision`, value: newId() });
            }
        };
        await done;
        this.encodedPhotos?.clear();
    }

    async query(scope, { thread, origin, limit = 40, cursor, newest = true, accept = () => true, project = row => row, withRevision = false } = {}) {
        const database = await this.open();
        const indexName = thread ? 'thread' : origin ? 'origin' : 'time';
        const prefix = thread ? [scope, thread] : origin ? [scope, origin] : [scope];
        const lower = [...prefix, -Number.MAX_VALUE, ''];
        const upper = [...prefix, Number.MAX_VALUE, '\uffff'];
        const range = this.host.IDBKeyRange.bound(!newest && cursor ? cursor : lower, newest && cursor ? cursor : upper, !!(!newest && cursor), !!(newest && cursor));
        const transaction = database.transaction(withRevision ? ['events', 'meta'] : 'events');
        const marker = withRevision ? resultOf(transaction.objectStore('meta').get(`${scope}:event-revision`)) : null;
        const index = transaction.objectStore('events').index(indexName);
        // Full reads (including pending handoffs and backups) share a single
        // snapshot. Discard each batch after retaining only the requested fields.
        if (limit === Infinity && !cursor && index.getAll) {
            const page = new Promise((resolve, reject) => {
                const rows = [];
                const read = bounds => {
                    const request = index.getAll(bounds, 128);
                    request.onerror = () => reject(request.error);
                    request.onsuccess = () => {
                        try {
                            const batch = request.result;
                            for (const row of batch) if (accept(row)) rows.push(project(row));
                            if (batch.length < 128) return resolve({ rows: newest ? rows.reverse() : rows, next: null });
                            const last = batch.at(-1);
                            read(this.host.IDBKeyRange.bound([...prefix, last.stamp, last.id], upper, true));
                        } catch (error) { reject(error); }
                    };
                };
                read(range);
            });
            if (!withRevision) return page;
            const [result, record] = await Promise.all([page, marker]);
            return { ...result, revision: record?.value };
        }
        // Read one page per round trip where reverse batch reads are supported.
        // The cursor exposed to callers always points at the last accepted row,
        // even if filtering means we had to scan several batches to find it.
        if (typeof index.getAllRecords === 'function' && Number.isInteger(limit) && limit >= 10 && limit <= 200) {
            const count = Math.min(96, limit + 1);
            const page = new Promise((resolve, reject) => {
                const rows = [];
                let next;
                const read = query => {
                    const request = index.getAllRecords({ query, count, direction: newest ? 'prev' : 'next' });
                    request.onerror = () => reject(request.error);
                    request.onsuccess = () => {
                        try {
                            const batch = request.result;
                            for (const { key, value } of batch) {
                                if (!accept(value)) continue;
                                if (rows.length === limit) return resolve({ rows, next });
                                rows.push(project(value));
                                next = key;
                            }
                            if (batch.length < count) return resolve({ rows, next: null });
                            const last = batch.at(-1).key;
                            read(newest ? this.host.IDBKeyRange.bound(lower, last, false, true)
                                : this.host.IDBKeyRange.bound(last, upper, true, false));
                        } catch (error) { reject(error); }
                    };
                };
                read(range);
            });
            return withRevision ? Promise.all([page, marker]).then(([result, record]) => ({ ...result, revision: record?.value })) : page;
        }
        const request = index.openCursor(range, newest ? 'prev' : 'next');
        const page = new Promise((resolve, reject) => {
            const rows = [];
            let next;
            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                const item = request.result;
                if (!item) { resolve({ rows, next: null }); return; }
                const value = item.value;
                if (accept(value)) {
                    if (rows.length === limit) { resolve({ rows, next }); return; }
                    rows.push(project(value));
                    next = item.key;
                }
                item.continue();
            };
        });
        return withRevision ? Promise.all([page, marker]).then(([result, record]) => ({ ...result, revision: record?.value })) : page;
    }

    cleanEvents(rows, scope) {
        return collapseEventConflicts(rows.map(row => {
            if (!row || typeof row.id !== 'string' || row.id.length > 120 || !Number.isFinite(row.stamp) || !['phone', 'tavern'].includes(row.origin) || !KINDS.includes(row.kind)
                || !Number.isInteger(row.anchor?.length) || typeof row.anchor?.key !== 'string' || typeof row.thread !== 'string'
                || typeof row.speakerId !== 'string' || typeof row.text !== 'string' || !Array.isArray(row.audience) || !Array.isArray(row.participants) || !Array.isArray(row.names) || !Array.isArray(row.audienceNames)
                || ![...row.audience, ...row.participants, ...row.names, ...row.audienceNames].every(value => typeof value === 'string')) throw new Error('备份中存在无效事件');
            if (row.payload && JSON.stringify(row.payload).length > 256 * 1024) throw new Error('单条消息附件超过备份上限，未截断数据。');
            const { id, stamp, origin, kind, anchor, thread, speakerId, speaker, audience, participants, names, audienceNames, floor, revision, rpTime, quote, target, sync, deleted, parser, memory, reference, bubbleGroup, suggestedMemory, echoOf, participation, conflictOf } = row;
            const editHistory = Array.isArray(row.editHistory) ? row.editHistory.filter(item => Number.isInteger(item?.revision) && typeof item.text === 'string').map(item => ({ revision: item.revision, text: clip(item.text) })) : [];
            return { scope, version: VERSION, id, stamp, origin, kind, anchor, thread, speakerId, speaker: clip(speaker, 100), audience, participants, names, audienceNames, floor, revision: Number.isInteger(revision) ? revision : 1, text: clip(row.text), rpTime: clip(rpTime, 80), quote: clip(quote, 300), target: clip(target, 120), sync: sync !== false, deleted: deleted === true, parser: clip(parser, 100), ...(echoOf ? { echoOf: clip(echoOf, 120) } : {}), ...(conflictOf ? { conflictOf: clip(conflictOf, 120) } : {}), ...(participation && JSON.stringify(participation).length < 4000 ? { participation } : {}), memory: clip(memory, 300), reference: clip(reference, 120), bubbleGroup: clip(bubbleGroup, 120), suggestedMemory: clip(suggestedMemory, 300), ...(row.payload && typeof row.payload === 'object' && JSON.stringify(row.payload).length <= 256 * 1024 ? { payload: row.payload } : {}), editHistory };
        }));
    }

    // Only new-format photo values carry a write token; old builds may
    // overwrite an asset without one. Never reuse an encoding without it.
    async photoData(id) {
        const asset = await this.readMeta(`photo:${id}`);
        this.encodedPhotos ??= new Map();
        const cached = this.encodedPhotos.get(id);
        if (asset?.cacheToken && cached?.token === asset.cacheToken) {
            this.encodedPhotos.delete(id); this.encodedPhotos.set(id, cached);
            return cached.data;
        }
        this.encodedPhotos.delete(id);
        let data;
        if (asset?.data && validImageBlob(dataImageBlob(asset.data))) data = asset.data;
        else if (validImageBlob(asset?.blob)) {
            const bytes = new Uint8Array(await asset.blob.arrayBuffer()); const chunks = [];
            // Whole three-byte groups keep padding confined to the final chunk.
            const size = 3 * 8192;
            for (let start = 0; start < bytes.length; start += size) chunks.push(btoa(String.fromCharCode(...bytes.subarray(start, start + size))));
            data = `data:${asset.blob.type};base64,${chunks.join('')}`;
        } else throw new Error('相册中有图片内容无法读取，未生成不完整备份。');
        // Bound extra encoding storage to 8 MiB (conservatively 2 bytes/char).
        const limit = 8 * 1024 * 1024;
        if (asset.cacheToken && data.length * 2 <= limit) {
            this.encodedPhotos.set(id, { token: asset.cacheToken, data });
            let bytes = [...this.encodedPhotos.values()].reduce((sum, row) => sum + row.data.length * 2, 0);
            for (const [key, row] of this.encodedPhotos) {
                if (bytes <= limit) break;
                this.encodedPhotos.delete(key); bytes -= row.data.length * 2;
            }
        }
        return data;
    }

    async backup(scope, trail, people, threads, phone = {}) {
        const { rows } = await this.query(scope, { limit: Infinity });
        const prefs = portablePrefs(await this.readMeta(`${scope}:prefs`));
        const chatBackgrounds = cleanBackgroundMap(prefs.chatBackgrounds);
        phone = portablePhone(phone);
        const assets = {};
        for (const config of [...Object.values(chatBackgrounds), ...appearanceImages(phone.settings), ...appearanceImages(phone.style)]) {
            if (!config.image.startsWith('asset:')) continue;
            const id = config.image.slice(6); const asset = await this.readMeta(`background:${id}`);
            if (!asset?.data) throw new Error('壁纸或背景图片内容不存在，请重新上传后再备份。');
            assets[id] = asset;
        }
        const photos = await this.readMeta(`photos:${scope}`) || [];
        const photoAssets = {};
        for (const row of photos) {
            if (!row.asset || photoAssets[row.asset]) continue;
            photoAssets[row.asset] = { data: await this.photoData(row.asset) };
        }
        return { format: 'tavern-pocket', version: VERSION, chat: JSON.parse(scope).slice(1), tail: trail.tail, people, threads, events: this.cleanEvents(rows, scope),
            phone, prefs, photoPrompts: await this.readMeta(`${scope}:photo-prompts`) || {}, clearedStory: await this.readMeta(`${scope}:clearedStory`),
            photos, photoAssets, deletedPhotos: await this.readMeta(`${scope}:deletedPhotos`) || [], chatBackgrounds, backgroundAssets: assets };
    }

    async restore(backup, scope, people, threads, preferBackup = false) {
        if (backup?.format !== 'tavern-pocket' || backup.version !== VERSION || JSON.stringify(backup.chat) !== JSON.stringify(JSON.parse(scope).slice(1)) || !Array.isArray(backup.events)) {
            throw new Error('备份类型、版本或聊天文件不匹配');
        }
        const importedPeople = Array.isArray(backup.people) ? backup.people.filter(person => typeof person?.id === 'string' && person.id.startsWith('local:') && typeof person.name === 'string').map(person => ({ id: clip(person.id, 100), name: clip(person.name, 60), notes: clip(person.notes) })).slice(0, 500) : [];
        const importedThreads = Array.isArray(backup.threads) ? backup.threads.filter(item => typeof item?.id === 'string' && typeof item.name === 'string' && Array.isArray(item.members) && item.members.every(id => typeof id === 'string') && (item.id.startsWith('group:') || item.members.length >= 3 && item.id === threadKey(item.members))).map(item => ({ id: clip(item.id, 120), name: clip(item.name, 60), members: item.members.slice(0, 25), ...(item.createdNotice ? { createdNotice: clip(item.createdNotice, 500) } : {}), ...(Number.isInteger(item.anchor?.length) && typeof item.anchor?.key === 'string' ? { anchor: { length: item.anchor.length, key: item.anchor.key }, source: '正文群聊' } : {}) })).slice(0, 500) : [];
        const records = this.cleanEvents(backup.events, scope);
        const merge = (local, imported) => [...new Map((preferBackup ? [...local, ...imported] : [...imported, ...local]).map(item => [item.id, item])).values()];
        const prefs = await this.readMeta(`${scope}:prefs`) || {};
        const importedPrefs = portablePrefs(backup.prefs);
        const importedBackgrounds = cleanBackgroundMap(importedPrefs.chatBackgrounds || backup.chatBackgrounds);
        const phone = portablePhone(backup.phone);
        const assets = [];
        for (const config of [...Object.values(importedBackgrounds), ...appearanceImages(phone.settings), ...appearanceImages(phone.style)]) {
            const id = config.image.startsWith('asset:') ? config.image.slice(6) : '';
            const asset = backup.backgroundAssets?.[id];
            if (id && asset?.data?.length < 3 * 1024 * 1024 && /^data:image\//.test(imageSource(asset.data))) assets.push({ key: `background:${id}`, value: { data: asset.data } });
        }
        const localPhotos = await this.readMeta(`photos:${scope}`) || [];
        const localById = new Map(localPhotos.map(row => [row.id, row]));
        const importedPhotos = Array.isArray(backup.photos) ? backup.photos.filter(row => typeof row?.id === 'string' && typeof row.ownerId === 'string' && Number.isFinite(row.stamp)).map(row => ({ ...pick(row, ['id', 'ownerId', 'stamp', 'generated', 'inAlbum', 'asset', 'sourceId', 'index', 'warning']), title: clip(row.title, 100), description: clip(row.description), prompt: clip(row.prompt, 6000), ...(photoSource(row.url) && !row.url.startsWith('blob:') ? { url: photoSource(row.url) } : {}) })) : [];
        for (const row of importedPhotos) {
            if (!row.asset) continue;
            const data = backup.photoAssets?.[row.asset]?.data;
            const local = localById.get(row.id);
            if (data && local?.asset) {
                let localData;
                try { localData = await this.photoData(local.asset); } catch {}
                if (localData === data) { row.asset = local.asset; continue; }
            }
            const existing = data ? null : await this.readMeta(`photo:${row.asset}`);
            const blob = data ? dataImageBlob(data) : existing?.blob || (existing?.data ? dataImageBlob(existing.data) : null);
            if (!validImageBlob(blob)) throw new Error('备份缺少相册图片内容，未恢复不完整数据。');
            // Stable, receiving-scope IDs keep another account's album independent.
            const target = `sync:${digest(scope)}:${row.id}`;
            // Older local attachments may share the receiving asset. A
            // changed image must not overwrite bytes retained by another row.
            row.asset = localPhotos.some(other => other.id !== row.id && other.asset === target)
                ? `${target}:${newId()}` : target;
            assets.push({ key: `photo:${row.asset}`, value: { blob } });
        }
        const deletedPhotos = [...new Set([...(await this.readMeta(`${scope}:deletedPhotos`) || []), ...(Array.isArray(backup.deletedPhotos) ? backup.deletedPhotos.filter(id => typeof id === 'string') : [])])];
        const prompts = await this.readMeta(`${scope}:photo-prompts`) || {};
        const importedPrompts = Object.fromEntries(Object.entries(backup.photoPrompts || {}).filter(([key, value]) => key.length < 300 && value && typeof value.prompt === 'string').map(([key, value]) => [key, { description: clip(value.description), sourcePrompt: clip(value.sourcePrompt, 6000), prompt: clip(value.prompt, 6000), replacePrompt: value.replacePrompt === true }]));
        const combinedPrefs = preferBackup ? { ...prefs, ...importedPrefs } : { ...importedPrefs, ...prefs };
        if (Object.hasOwn(prefs, 'life') || Object.hasOwn(importedPrefs, 'life')) combinedPrefs.life = mergeLife(prefs.life, importedPrefs.life, preferBackup);
        const meta = [{ key: `${scope}:contacts`, value: merge(people, importedPeople) }, { key: `${scope}:groups`, value: merge(threads, importedThreads) },
            { key: `${scope}:prefs`, value: { ...combinedPrefs, chatBackgrounds: preferBackup ? { ...prefs.chatBackgrounds, ...importedBackgrounds } : { ...importedBackgrounds, ...prefs.chatBackgrounds } } },
            { key: `photos:${scope}`, value: merge(localPhotos, importedPhotos).filter(row => !deletedPhotos.includes(row.id)) },
            { key: `${scope}:deletedPhotos`, value: deletedPhotos },
            { key: `${scope}:photo-prompts`, value: preferBackup ? { ...prompts, ...importedPrompts } : { ...importedPrompts, ...prompts } },
            ...(Array.isArray(backup.clearedStory) ? [{ key: `${scope}:clearedStory`, value: backup.clearedStory }] : []), ...assets];
        // Compare exact non-binary metadata before writing. Photo data was
        // checked above, so unchanged assets retain their original references.
        const changedMeta = [];
        for (const row of meta) {
            if (row.key.startsWith('photo:') || !sameData(await this.readMeta(row.key), row.value)) changedMeta.push(row);
        }
        const localRows = new Map((await this.query(scope, { limit: Infinity })).rows.map(row => [row.id, row]));
        const changedRecords = records.filter(row => preferBackup ? !sameData(localRows.get(row.id), row) : !localRows.has(row.id));
        await this.write(changedRecords, changedMeta, !preferBackup);
        return records.length;
    }

    async storageStats(maxDraftAgeMs = 7 * 86400000) {
        return this.scanStorage(maxDraftAgeMs, false, false);
    }

    async cleanupStorage({ maxDraftAgeMs = 7 * 86400000, removeOrphanAssets = false } = {}) {
        return this.scanStorage(maxDraftAgeMs, true, removeOrphanAssets);
    }

    async scanStorage(maxDraftAgeMs, cleanup, removeOrphanAssets) {
        const database = await this.open();
        // Only keep IDs during the scan. Recheck references in the same transaction as deletion.
        const tx = database.transaction(cleanup ? ['meta'] : ['meta', 'events'], cleanup ? 'readwrite' : 'readonly');
        const meta = tx.objectStore('meta');
        const stats = {
            events: { count: 0, bytes: 0 }, photos: { count: 0, bytes: 0, orphanCount: 0 },
            backgrounds: { count: 0, bytes: 0 }, drafts: { count: 0, bytes: 0, expiredCount: 0 },
            otherMetaBytes: 0,
        };
        const photoIds = new Set(), referenced = new Set();
        const cutoff = Date.now() - maxDraftAgeMs;
        let removedDrafts = 0, removedOrphans = 0, validAlbums = true;
        const bytes = value => {
            if (value?.blob) return value.blob.size || 0;
            try { return (JSON.stringify(value)?.length || 0) * 2; } catch { return 0; }
        };
        const count = (bucket, value) => { bucket.count++; bucket.bytes += bytes(value); };
        const done = transactionDone(tx);
        const scan = (store, visit, finish) => new Promise((resolve, reject) => {
            const req = store.openCursor();
            req.onerror = () => reject(req.error);
            req.onsuccess = () => {
                try {
                    const cursor = req.result;
                    if (!cursor) { finish?.(); resolve(); return; }
                    visit(cursor.value);
                    cursor.continue();
                } catch (error) { tx.abort(); reject(error); }
            };
        });
        const records = scan(meta, ({ key, value }) => {
            if (typeof key !== 'string' || value == null) return;
            if (key.startsWith('photos:')) {
                if (!Array.isArray(value)) validAlbums = false;
                else for (const photo of value) if (photo?.asset) referenced.add(photo.asset);
            }
            if (key.startsWith('photo:')) {
                photoIds.add(key.slice(6));
                if (!cleanup) count(stats.photos, value);
            } else if (key.startsWith('background:')) {
                // Account settings and other character cards may still reference these assets.
                if (!cleanup) count(stats.backgrounds, value);
            } else if (key.endsWith(':batch-drafts') && typeof value === 'object') {
                const entries = Object.entries(value);
                const kept = entries.filter(([, draft]) => {
                    const saved = Array.isArray(draft?.items) && draft.items.length > 0 &&
                        draft.items.every(item => item?.id && draft.savedIds?.includes(item.id));
                    return !saved || draft.error || draft.failedSections?.length ||
                        !(draft.created > 0 && draft.created < cutoff);
                });
                const expired = entries.length - kept.length;
                stats.drafts.count += entries.length;
                stats.drafts.expiredCount += expired;
                if (!cleanup) stats.drafts.bytes += bytes(value);
                if (cleanup && expired) {
                    meta.put({ key, value: Array.isArray(value) ? kept.map(([,draft]) => draft) : Object.fromEntries(kept) });
                    removedDrafts += expired;
                }
            } else if (!cleanup) stats.otherMetaBytes += bytes(value);
        }, () => {
            if (!validAlbums) return;
            for (const id of photoIds) {
                if (referenced.has(id)) continue;
                stats.photos.orphanCount++;
                if (cleanup && removeOrphanAssets) { meta.delete('photo:' + id); removedOrphans++; }
            }
            if (removedOrphans) meta.put({ key: 'photo-cache-revision', value: newId() });
        });
        await Promise.all([done, records, cleanup ? null : scan(tx.objectStore('events'), row => count(stats.events, row))]);
        if (cleanup) return { removedDrafts, removedOrphans };
        stats.totalBytes = stats.events.bytes + stats.photos.bytes + stats.backgrounds.bytes + stats.drafts.bytes + stats.otherMetaBytes;
        return stats;
    }

    close() {
        this.closed = true;
        this.encodedPhotos?.clear();
        this.database?.close();
    }
}

async function conversationMemory(ledger, scope, trail, thread, speaker, audience, accepts, recall = false, viewer = PLAYER) {
    const acceptsVisible = row => (thread === 'x' || !xSideStory(row)) && active(row, trail) && accepts(row) && row.audience.includes(speaker) && row.audience.includes(viewer) && audience.every(id => row.audience.includes(id));
    const recent = await ledger.query(scope, { thread, limit: 24, accept: acceptsVisible });
    const IDs = new Set(recent.rows.map(row => row.id));
    const states = await ledger.query(scope, { limit: 12, accept: row => !IDs.has(row.id) && row.thread !== thread && acceptsVisible(row) && !!row.memory });
    let older = [];
    if (recent.next) {
        older = (await ledger.query(scope, { thread, cursor: recent.next, limit: recall ? 30 : 12, accept: row => acceptsVisible(row) && (recall || !!row.memory) })).rows;
        if (!recall) {
            const saved = await ledger.readMeta(`${scope}:checkpoint:${thread}`) || [];
            const included = new Set([...IDs, ...older.map(row => row.id)]);
            for (const item of saved.slice(-12)) {
                if (included.has(item.id)) continue;
                const row = await ledger.get(scope, item.id);
                if (row?.revision === item.revision && acceptsVisible(row)) older.push({ ...row, text: item.extract });
            }
        }
    }
    return { recent: recent.rows.reverse(), older: older.sort((left, right) => left.stamp - right.stamp), states: states.rows.reverse() };
}

async function checkpoint(ledger, session, thread, accepts) {
    const { scope, trail } = session;
    const key = `${scope}:checkpoint:${thread}`;
    const live = row => active(row, trail) && accepts(row);
    const page = await ledger.query(scope, { thread, limit: 44, accept: live });
    if (page.rows.length < 44 || !session.valid()) return;
    const existing = await ledger.readMeta(key) || [];
    const mark = new Map(existing.map(item => [item.id, item]));
    const candidates = page.rows.slice(24).reverse().filter(row => mark.get(row.id)?.revision !== row.revision);
    if (candidates.length < 10 || !session.valid()) return;
    for (const row of candidates) {
        if (!row.memory && (row.kind === 'like' || /^(?:嗯+|哈+|哦+|好[的吧]?|收到)[。！!\s]*$/.test(row.text))) continue;
        const extract = row.memory || (row.text.length > 140 ? `${row.text.slice(0, 140)}…` : row.text);
        mark.set(row.id, { id: row.id, revision: row.revision, extract });
    }
    await ledger.saveMeta(key, [...mark.values()].slice(-120));
}

module.exports = { Ledger, conversationMemory, checkpoint };
