const { PLAYER, active, availableInPhone, visibleInPhone, matchesHistory, dialogue, digest, parseStory, threadKey, contactName, unique } = require('./domain.cjs');

const contactDeleted = (person, prefs = {}) => !!prefs.deletedContacts?.[person.id] || Object.values(prefs.deletedContacts || {}).includes(person.name);
function conversationDeleted(row, prefs = {}) {
    if (!['message', 'call'].includes(row.kind)) return false;
    return !!prefs.deletedThreads?.[row.thread] || row.participants?.length === 2 && row.participants.includes(PLAYER)
        && (row.participants.some(id => !!prefs.deletedContacts?.[id]) || row.names?.some(name => Object.values(prefs.deletedContacts || {}).includes(name)));
}

// Chat display only. Never feed these fallback IDs to generation, sync or the wallet.
function chatHistory(session, index, storyPlan) {
    const { scope, trail, parser, prefs, settings, chat } = session;
    const selected = new Map();
    const allowed = row => row.kind === 'message' && row.participants.includes(PLAYER) && availableInPhone(row, session) &&
        !conversationDeleted(row, prefs) && row.stamp > (prefs.hiddenBefore?.[row.thread] || 0);
    const signature = row => row.id.startsWith('st:') ? row.id.split(':').slice(-2).join(':') : '';
    const identity = row => row.origin === 'phone' ? row.id :
        JSON.stringify([row.floor, signature(row) || [row.speakerId, row.text, row.rpTime]]);
    const current = row => row.origin === 'phone' ? visibleInPhone(row, session, true) :
        settings.reverse && parser && row.parser === parser && active(row, trail);

    function select(thread) {
        if (selected.has(thread)) return selected.get(thread);
        const rows = index.scope === scope ? index.threads.get(thread) : null;
        const imports = new Map(), verified = new Map();
        let byFloor;
        for (const row of rows?.values() || []) {
            if (row.origin !== 'tavern' || row.kind !== 'message') continue;
            const key = identity(row);
            const old = imports.get(key);
            // A fresh import or an intentional removal wins over any historical copy.
            if (!allowed(row) || current(row)) { imports.set(key, null); continue; }
            if (old === null || !settings.reverse || !parser || !matchesHistory(row, trail)) continue;
            const source = chat[row.floor];
            if (!source || !dialogue({ ...source, is_system: false })) continue;
            if (row.id.startsWith('st:')) {
                // Visible floors are already re-imported by reconcileStories. Hidden
                // ones are skipped, so verify an existing receipt, never import new text.
                if (!source.is_system) continue;
                if (row.parser !== parser) {
                    if (!verified.has(row.floor)) verified.set(row.floor, new Set(parseStory(source, session.people, settings, row.floor)
                        .map(item => digest(JSON.stringify(item)))));
                    if (!verified.get(row.floor).has(signature(row))) continue;
                }
            } else if (row.parser !== parser) {
                // Automatic private messages are collected only once. A new
                // contact changes the parser ID, but may leave the same DM.
                if (!storyPlan || !active(row, trail)) continue;
                if (!byFloor) {
                    byFloor = new Map();
                    for (const item of rows.values()) {
                        if (item.origin !== 'tavern' || !current(item)) continue;
                        if (!byFloor.has(item.floor)) byFloor.set(item.floor, []);
                        byFloor.get(item.floor).push(item);
                    }
                }
                const first = chat[row.floor - 1]?.is_user ? row.floor - 1 : row.floor;
                const existing = byFloor.get(row.floor) || [];
                const plan = storyPlan(session, row.floor, first === row.floor ? existing : existing.concat(byFloor.get(first) || []));
                if (!plan.local.some(item => item.kind === 'message' && item.speakerId === row.speakerId && item.text === row.text)) continue;
            }
            if (!old || row.stamp > old.stamp || row.stamp === old.stamp && row.id > old.id) imports.set(key, row);
        }
        const ids = new Set();
        for (const row of imports.values()) if (row) ids.add(row.id);
        selected.set(thread, ids);
        return ids;
    }
    function recovered(row) {
        return row.origin === 'tavern' && row.kind === 'message' && settings.reverse && !!parser &&
            (chat[row.floor]?.is_system || row.id.startsWith('auto:')) && allowed(row) && select(row.thread).has(row.id);
    }
    // Unverifiable records are opt-in and read-only, scoped to this exact conversation.
    function archive(thread) {
        if (index.scope !== scope) return [];
        const saved = new Map();
        for (const row of index.threads.get(thread)?.values() || []) {
            if (row.kind !== 'message' || row.thread !== thread || !/^(chat|group):/.test(thread)) continue;
            const key = identity(row);
            if (!allowed(row) || current(row) || recovered(row)) saved.set(key, null);
            else if (!saved.has(key) || saved.get(key)?.stamp < row.stamp) saved.set(key, row);
        }
        return [...saved.values()].filter(Boolean).sort((a, b) => b.stamp - a.stamp);
    }
    return { recovered, archive };
}

function conversationGroups(manual, rows, trail) {
    const groups = new Map(manual.filter(group => !group.anchor || active(group, trail)).map(group => [group.id, group]));
    for (const row of rows) {
        if (!active(row, trail) || row.echoOf || !['message', 'call'].includes(row.kind) || row.participants.length < 3) continue;
        const known = groups.get(row.thread);
        if (known) continue;
        const info = row.payload?.group;
        groups.set(row.thread, { id: row.thread, name: info?.name || '群聊', members: row.participants, source: '正文群聊', anchor: row.anchor });
    }
    return [...groups.values()];
}

function privateThreadDeleted(members, people, prefs) {
    return members.length === 2 && members.includes(PLAYER) && members.some(id => {
        const person = people.find(person => person.id === id);
        return person && contactDeleted(person, prefs);
    });
}

function conversationThreads(session, rows, settings) {
    const { people, groups, prefs } = session;
    // An explicitly known contact is usable before their first message exists.
    const contacts = people.filter(person => person.id !== PLAYER && !contactDeleted(person, prefs)).map(person => ({ id: threadKey([PLAYER, person.id]), members: [PLAYER, person.id], name: contactName(person, settings), avatar: person.avatar, source: person.source || '手动联系人' }));
    const threads = new Map([...contacts, ...groups].filter(thread => !prefs.deletedThreads?.[thread.id] && !privateThreadDeleted(thread.members, people, prefs) && thread.members.includes(PLAYER)).map(thread => [thread.id, { ...thread, muted: prefs.muted?.includes(thread.id) === true, pinned: prefs.pins?.includes(thread.id) === true, rawUnread: 0 }]));
    for (const row of rows) {
        if (!['message', 'call'].includes(row.kind) || !row.participants.includes(PLAYER) || !row.audience.includes(PLAYER) || conversationDeleted(row, prefs) || privateThreadDeleted(row.participants, people, prefs)) continue;
        if (!threads.has(row.thread)) threads.set(row.thread, { id: row.thread, name: row.names.filter(name => name !== session.context.name1).join('、') || row.speaker, members: row.participants, source: '正文同步', muted: prefs.muted?.includes(row.thread) === true, pinned: prefs.pins?.includes(row.thread) === true, rawUnread: 0 });
        const thread = threads.get(row.thread);
        thread.muted = prefs.muted?.includes(thread.id) === true;
        if (!thread.latest || row.stamp > thread.latest.stamp) thread.latest = row;
        thread.rawUnread = (thread.rawUnread || 0) + Number(row.speakerId !== PLAYER && !(prefs.seen?.[thread.id] >= row.stamp));
    }
    for (const thread of threads.values()) {
        const manualUnread = prefs.unreadMarks?.[thread.id] === true;
        const raw = thread.rawUnread || 0;
        delete thread.rawUnread;
        thread.pinned = prefs.pins?.includes(thread.id) === true;
        thread.muted = prefs.muted?.includes(thread.id) === true;
        thread.unread = thread.muted ? 0 : Math.max(raw, manualUnread ? 1 : 0);
        thread.mutedUnread = thread.muted && (raw > 0 || manualUnread);
    }
    return [...threads.values()].sort((left, right) => Number(!!prefs.pins?.includes(right.id)) - Number(!!prefs.pins?.includes(left.id)) || (right.latest?.stamp || 0) - (left.latest?.stamp || 0));
}

// Rows have the same descending time/id order as the ledger cursor.
// Seen/mute/pin changes are applied at render time, without rescanning rows.
function summarizeThread(session, rows) {
    const { people, prefs } = session;
    const visible = rows.filter(row => row.participants.includes(PLAYER) && row.audience.includes(PLAYER)
        && !conversationDeleted(row, prefs) && !privateThreadDeleted(row.participants, people, prefs));
    if (!visible.length) return null;
    const first = visible[0];
    const { id, stamp, kind, thread, speakerId, speaker, participants, audience, names, text } = first;
    return { first, latest: { id, stamp, kind, thread, speakerId, speaker, participants, audience, names, text },
        incoming: visible.filter(row => row.speakerId !== PLAYER).map(row => row.stamp) };
}

function indexedConversationThreads(session, summaries, settings) {
    const { prefs } = session;
    const threads = new Map(conversationThreads(session, [], settings).map(thread => [thread.id, thread]));
    for (const { first, latest, incoming } of summaries) {
        if (!threads.has(first.thread)) threads.set(first.thread, { id: first.thread, name: first.names.filter(name => name !== session.context.name1).join('、') || first.speaker, members: first.participants, source: '正文同步' });
        const thread = threads.get(first.thread);
        thread.pinned = prefs.pins?.includes(thread.id) === true;
        thread.muted = prefs.muted?.includes(thread.id) === true;
        thread.latest = latest;
        let lo = 0, hi = incoming.length;
        const seen = prefs.seen?.[thread.id];
        while (lo < hi) {
            const mid = (lo + hi) >>> 1;
            if (seen >= incoming[mid]) hi = mid;
            else lo = mid + 1;
        }
        const manualUnread = prefs.unreadMarks?.[thread.id] === true;
        thread.unread = thread.muted ? 0 : Math.max(lo, manualUnread ? 1 : 0);
        thread.mutedUnread = thread.muted && (lo > 0 || manualUnread);
    }
    return [...threads.values()].sort((left, right) => Number(!!prefs.pins?.includes(right.id)) - Number(!!prefs.pins?.includes(left.id)) || (right.latest?.stamp || 0) - (left.latest?.stamp || 0));
}

function characterConversation(people, prefs, ownerId, peerId) {
    const owner = people.find(person => person.id === ownerId && person.id !== PLAYER);
    const peer = people.find(person => person.id === peerId && person.id !== PLAYER);
    if (!owner || !peer || owner.id === peer.id || contactDeleted(owner, prefs) || contactDeleted(peer, prefs)) throw new Error('请选择两位不同的有效角色；角色私聊不能代替玩家发言。');
    return { owner, peer, thread: { id: threadKey([owner.id, peer.id]), members: [owner.id, peer.id], viewer: owner.id, name: peer.name } };
}

function characterGroupMembers(people, prefs, ownerId, selected) {
    const members = unique([ownerId, ...(Array.isArray(selected) ? selected : [])]);
    if (!ownerId || !members.includes(ownerId) || members.length < 3 || members.length > 25 || members.includes(PLAYER) || members.some(id => !people.some(person => person.id === id && !contactDeleted(person, prefs)))) throw new Error('请选择手机主人和至少两位不同的 NPC，最多 25 位成员。');
    return members;
}

function characterGroupConversation(people, prefs, groups, ownerId, groupId) {
    const owner = people.find(person => person.id === ownerId && person.id !== PLAYER && !contactDeleted(person, prefs));
    const group = groups.find(group => group.id === groupId && group.members.length >= 3 && group.members.includes(ownerId));
    if (!owner || !group || prefs.deletedThreads?.[groupId] || group.members.some(id => !people.some(person => person.id === id))) throw new Error('该角色不在此群聊中，或群聊、成员已不可用。');
    return { owner, group, thread: { ...group, members: [...group.members], viewer: owner.id } };
}

module.exports = { chatHistory, contactDeleted, conversationDeleted, conversationGroups, privateThreadDeleted, conversationThreads, summarizeThread, indexedConversationThreads, characterConversation, characterGroupMembers, characterGroupConversation };
