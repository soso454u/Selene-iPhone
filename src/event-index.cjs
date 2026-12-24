const { walletParts } = require('./wallet.cjs');
// A compact, single-scope in-memory projection. Raw attachments and edit
// history stay in IndexedDB; the revision marker and snapshot share a transaction.
const isMessage = row => ['message', 'call'].includes(row.kind);
const isPrivate = row => isMessage(row) && row.origin === 'phone' && row.participants?.length === 2;
const compareRows = (a, b) => b.stamp - a.stamp || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0);
function projectEvent(row) {
    const { id, scope, stamp, thread, kind, origin, parser, deleted, anchor, echoOf, participants, audience, names, speakerId, speaker, text, reference, target, revision } = row;
    const wallet = walletParts(row);
    const calls=(Array.isArray(row.payload?.components)?row.payload.components:[]).filter(part=>part.type==='call').map(part=>({state:String(part.fields?.state||part.fields?.status||'').slice(0,30),type:String(part.fields?.type||'').slice(0,20),sec:String(part.fields?.sec||'').slice(0,10)}));
    return { id, scope, stamp, thread, kind, origin, parser, deleted, anchor, echoOf, participants, audience, names, speakerId, speaker, text: isMessage(row) || row.thread==='treehole'&&kind==='comment' ? text : undefined, reference, target, revision,
        ...(isMessage(row) ? { floor:row.floor, rpTime:row.rpTime, quote:row.quote, hasPayload:!!row.payload } : {}),
        ...(kind==='phoneSnapshot' ? { section:row.payload?.section } : {}),
        ...(kind==='post' && origin==='tavern' ? {floor:row.floor,text} : {}),
        ...(row.payload?.reactionActive===false ? {payload:{reactionActive:false}} : {}),
        ...((kind==='call'||calls.length) ? {calls,rpTime:row.rpTime}:{}),
        ...(wallet.length ? { wallet, rpTime: row.rpTime } : {}),
        ...(isMessage(row) && participants?.length >= 3 && row.payload?.group ? { payload: { group: { name: row.payload.group.name } } } : {}) };
}
function add(map, key, row) {
    if (!key) return;
    if (!map.has(key)) map.set(key, new Map());
    map.get(key).set(row.id, row);
}
function remove(map, key, id) {
    const bucket = map.get(key);
    if (bucket?.delete(id) && !bucket.size) map.delete(key);
}
class ScopeIndex {
    constructor(scope, revision, rows) {
        Object.assign(this, { scope, revision, rows: new Map(), storyPosts: new Map(), threads: new Map(), targets: new Map(), follows: new Map(), echoes: new Map(), groups: new Map(), privateRows: new Map(), moneyRows: new Map(), calls: new Map(), dirtyPrivate: new Set(), dirtyThreads: new Set(), summaries: new Map() });
        for (const row of rows) this.upsert(row);
    }
    upsert(row) {
        const old = this.rows.get(row.id);
        if (old) {
            remove(this.threads, old.thread, old.id);
            remove(this.targets, old.target, old.id);
            if (old.kind === 'follow') for (const author of old.participants || []) {
                if (author !== old.speakerId) remove(this.follows, author, old.id);
            }
            remove(this.echoes, old.echoOf, old.id);
            this.storyPosts.delete(old.id);
            this.groups.delete(old.id);
            this.privateRows.delete(old.id);
            this.moneyRows.delete(old.id);
            this.calls.delete(old.id);
            this.dirtyPrivate.delete(old.id);
            if (isMessage(old)) this.dirtyThreads.add(old.thread);
        }
        this.rows.set(row.id, row);
        if (row.kind==='post' && row.origin==='tavern' && !row.deleted) this.storyPosts.set(row.id,row);
        if(row.calls && !row.deleted && !row.echoOf) this.calls.set(row.id,row);
        if (row.wallet?.length && !row.deleted && !row.echoOf) this.moneyRows.set(row.id, row);
        if (isMessage(row)) {
            add(this.threads, row.thread, row);
            this.dirtyThreads.add(row.thread);
            if (row.participants?.length >= 3) this.groups.set(row.id, row);
            if (isPrivate(row)) { this.privateRows.set(row.id, row); this.dirtyPrivate.add(row.id); }
        }
        add(this.targets, row.target, row);
        if (row.kind === 'follow') for (const author of row.participants || []) {
            if (author !== row.speakerId) add(this.follows, author, row);
        }
        add(this.echoes, row.echoOf, row);
    }
    characterRows(owner, accept) {
        const plain = [], ids = [];
        for (const row of this.rows.values()) {
            if (isMessage(row)) {
                if (!row.participants?.includes(owner) || !row.audience?.includes(owner)) continue;
            } else if (row.kind === 'phoneSnapshot') {
                // A peer's generated conversation can also appear on this phone.
                if (row.speakerId !== owner && row.section !== 'messages') continue;
            } else if (row.kind !== 'phoneReveal' || row.speakerId !== owner) continue;
            if (!accept(row)) continue;
            if (isMessage(row) && !row.hasPayload) plain.push(row);
            else ids.push(row.id);
        }
        return { plain, ids };
    }
    callRows(accept) { return [...this.calls.values()].filter(accept).sort(compareRows); }
    walletRows(accept) { return [...this.moneyRows.values()].filter(accept).sort(compareRows); }
    groupRows() { return [...this.groups.values()].sort(compareRows); }
    related(field, keys, accept) {
        const map = field === 'target' ? this.targets : field === 'follow' ? this.follows : this.echoes;
        const rows = new Map();
        for (const key of keys) for (const row of map.get(key)?.values() || []) if (accept(row)) rows.set(row.id, row);
        return [...rows.values()].sort(compareRows).map(row => row.id);
    }
    remapCandidates(key, mapper) {
        if (this.identityKey !== key) {
            this.identityKey = key;
            this.dirtyPrivate = new Set(this.privateRows.keys());
        }
        const result = [];
        for (const id of this.dirtyPrivate) {
            const row = this.privateRows.get(id);
            if (row && mapper(row) !== row) result.push(id);
            else this.dirtyPrivate.delete(id);
        }
        return result;
    }
    overview(key, accept, summarize) {
        if (this.overviewKey !== key) {
            this.overviewKey = key;
            this.summaries.clear();
            this.dirtyThreads = new Set(this.threads.keys());
        }
        for (const thread of this.dirtyThreads) {
            const rows = [...(this.threads.get(thread)?.values() || [])].filter(accept).sort(compareRows);
            const summary = summarize(rows);
            if (summary) this.summaries.set(thread, summary);
            else this.summaries.delete(thread);
        }
        this.dirtyThreads.clear();
        return [...this.summaries.values()].sort((a, b) => compareRows(a.first, b.first));
    }
}
class EventIndex {
    constructor(ledger) { this.ledger = ledger; this.epoch = 0; }
    clear() { this.current = null; this.epoch++; }
    apply(rows, changes) {
        const current = this.current;
        for (const change of changes) {
            this.epoch++;
            if (!current || change.scope !== current.scope || this.current !== current) continue;
            if (current.revision !== change.previous) { this.current = null; continue; }
            for (const row of rows) if (row.scope === current.scope) current.upsert(projectEvent(row));
            current.revision = change.revision;
        }
    }
    async load(scope) {
        const epoch = this.epoch;
        const revision = await this.ledger.eventRevision(scope);
        if (this.current?.scope === scope && this.current.revision === revision) return this.current;
        const snapshot = await this.ledger.query(scope, { limit: Infinity, project: projectEvent, withRevision: true });
        const index = new ScopeIndex(scope, snapshot.revision, snapshot.rows);
        // Invalidated snapshots may complete, but cannot replace a newer cache.
        if (epoch === this.epoch) this.current = index;
        return index;
    }
}
module.exports = { EventIndex, ScopeIndex, projectEvent, compareRows };
