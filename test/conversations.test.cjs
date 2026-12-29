const { test } = require('node:test');
const assert = require('node:assert/strict');
const { PLAYER, lineage, active, makeEvent, parseStory, screenPeople, serializeHandoff } = require('../src/domain.cjs');
const { DEFAULTS } = require('../src/context.cjs');
const { Ledger } = require('../src/storage.cjs');
const { mergeEvents } = require('../src/cloud.cjs');
const { reconcileStories, pendingSyncEvents } = require('../src/sync.cjs');
const { contactDeleted, conversationDeleted, conversationGroups, conversationThreads, characterConversation } = require('../src/conversations.cjs');
const { mergeBackupData, PREF_KEYS } = require('../src/portable.cjs');
const { Photos, photoSources } = require('../src/photos.cjs');
const { conversationMemory } = require('../src/storage.cjs');

const people = [{ id: PLAYER, name: '小林' }, { id: 'card:actor', name: '小顾', current: true }, { id: 'screen:friend', name: '小宋' }];
const settings = { ...DEFAULTS, storyTags: '', lore: false, dynamic: false };
const reply = mes => ({ name: '小顾', mes, is_user: false, send_date: '2026-11-20T10:00:00Z' });
function fixture(rows = []) {
    const records = new Map(rows.map(row => [row.id, row])), meta = new Map();
    return { records, meta,
        get: async (scope, id) => records.get(id)?.scope === scope ? records.get(id) : undefined,
        readMeta: async key => meta.get(key),
        query: async (scope, { thread, origin, accept = () => true } = {}) => ({ rows: [...records.values()].filter(row => row.scope === scope && (!thread || row.thread === thread) && (!origin || row.origin === origin) && accept(row)) }),
        write: async (items, changes = [], insertOnly = false) => { for (const row of items) if (!insertOnly || !records.has(row.id)) records.set(row.id, row); for (const row of changes) meta.set(row.key, row.value); },
    };
}

test('known contacts and manually created groups open before any messages exist, without exposing NPC private chats', () => {
    const known = [...people, { id: 'screen:new', name: '新联系人', source: '正文手机' }];
    const group = { id: 'group:empty', name: '新群', members: known.slice(0, 3).map(person => person.id) };
    const session = { people: known, groups: [group], prefs: {}, context: { name1: people[0].name } };
    const original = JSON.stringify(session);
    const threads = conversationThreads(session, [], settings);
    assert.ok(threads.find(thread => thread.members.includes('screen:new')));
    assert.ok(threads.find(thread => thread.id === group.id));
    const target = characterConversation(known, {}, people[1].id, people[2].id);
    const secret = makeEvent('scope', lineage([reply('前情')]), { speakerId: target.owner.id, participants: target.thread.members, audience: target.thread.members, thread: target.thread.id, text: 'NPC_PRIVATE_ONLY' }, known);
    const mine = conversationThreads(session, [secret], settings);
    assert.ok(!mine.some(thread => thread.id === secret.thread || thread.latest?.text === secret.text));
    assert.equal(JSON.stringify(session), original);
    session.prefs = { deletedContacts: { 'screen:new': '新联系人' }, deletedThreads: { [group.id]: true } };
    assert.ok(!conversationThreads(session, [], settings).some(thread => thread.id === group.id || thread.members.includes('screen:new')));
});

test('character conversations use the actual sender, two-person audience and private memory, excluding the player', async () => {
    const target = characterConversation(people, {}, people[1].id, people[2].id);
    assert.equal(target.thread.viewer, target.owner.id);
    assert.ok(!target.thread.members.includes(PLAYER));
    for (const ids of [[PLAYER, people[1].id], [people[1].id, PLAYER], [people[1].id, people[1].id], ['missing', people[1].id]]) assert.throws(() => characterConversation(people, {}, ...ids), /不同的有效角色/);
    assert.throws(() => characterConversation(people, { deletedContacts: { [people[2].id]: people[2].name } }, people[1].id, people[2].id), /不同的有效角色/);
    const chat = [reply('前情')], trail = lineage(chat);
    const privateMessage = makeEvent('scope', trail, { speakerId: target.owner.id, participants: target.thread.members, audience: target.thread.members, thread: target.thread.id, text: 'NPC_PRIVATE_ONLY' }, people);
    const playerMessage = makeEvent('scope', trail, { speakerId: PLAYER, participants: [PLAYER, target.owner.id], text: 'PLAYER_PRIVATE_ONLY' }, people);
    const ledger = fixture([privateMessage, playerMessage]);
    const privateMemory = await conversationMemory(ledger, 'scope', trail, target.thread.id, target.peer.id, target.thread.members, () => true, false, target.owner.id);
    assert.deepEqual(privateMemory.recent.map(row => row.text), ['NPC_PRIVATE_ONLY']);
    const playerMemory = await conversationMemory(ledger, 'scope', trail, target.thread.id, target.owner.id, [PLAYER, target.owner.id], () => true);
    assert.equal(playerMemory.recent.length, 0);
    const handoff = JSON.parse(serializeHandoff([privateMessage], 10000).block.split('\n')[1]).events[0];
    assert.equal(handoff.发送者, target.owner.name);
    assert.deepEqual(new Set(handoff.知情范围), new Set([target.owner.name, target.peer.name]));
    assert.ok(!handoff.知情范围.includes(people[0].name));
});

test('cloud merges serialization defaults and derived status without making new bubbles, retaining true edits', () => {
    const event = makeEvent('scope', lineage([reply('前情')]), { speakerId: PLAYER, participants: [PLAYER, people[1].id], text: '一起吃饭吧' }, people, { id: 'one' });
    const clean = new Ledger({}).cleanEvents([event], 'scope')[0];
    const local = { ...event, stamp: event.stamp + 7, participation: { source: 'observed' }, echoOf: 'source' };
    assert.equal(mergeEvents([local], [clean]).length, 1);
    assert.deepEqual(mergeEvents([local], [clean])[0].participation, local.participation);
    const oldConflict = { ...clean, id: 'conflict:old', conflictOf: event.id, sync: false, participation: { source: 'old' } };
    const repaired = mergeEvents([local], [clean, oldConflict]);
    assert.equal(repaired.find(row => row.id === oldConflict.id).echoOf, event.id);
    assert.equal(mergeEvents(repaired, repaired).length, 2);
    const realConflict = { ...oldConflict, id: 'conflict:edited', text: '不同的实际消息' };
    assert.equal(mergeEvents([], [clean, realConflict]).find(row => row.id === realConflict.id).echoOf, undefined);
    assert.equal(mergeEvents([{ ...event, text: '本地改写' }], [event]).length, 2);
});

test('upgrade repairs old cloud aliases and a rewritten photo bracketed by the original messages', async () => {
    const scope = 'repair', chat = [reply('前情')];
    const originals = ['第一条', '照片：窗边的一束花', '最后一条'].map((text, index) => makeEvent(scope, lineage(chat), { speakerId: PLAYER, participants: [PLAYER, people[1].id], text, rpTime: '15:31', ...(index === 1 ? { payload: { components: [{ type: 'photo', text: '窗边的一束花', fields: { prompt: 'flowers' } }] } } : {}) }, people, { id: `original:${index}`, stamp: 100 + index }));
    const ledger = fixture([...originals, ...originals.map(row => ({ ...row, id: `conflict:${row.id}`, conflictOf: row.id, sync: false, participation: {} }))]);
    chat.push({ name: '小林', is_user: true, mes: `继续\n${serializeHandoff(originals, 12000).block}` });
    chat.push(reply('<chat owner="char" peer="user" name="小林"><im sender="user" time="15:31">第一条</im><im sender="user" time="15:31"><photo>窗边花瓶里的几枝鲜花，窗外阳光落在花瓣上。</photo></im><im sender="user" time="15:31">最后一条</im><im sender="char" time="15:34">收到了</im></chat>'));
    const trail = lineage(chat), input = { ledger, scope, chat, trail, people, groups: [], settings, valid: () => true };
    const parser = await reconcileStories(input);
    const visible = [...ledger.records.values()].filter(row => active(row, trail) && !row.echoOf && (row.origin === 'phone' || row.parser === parser));
    assert.deepEqual(visible.map(row => row.text), [...originals.map(row => row.text), '收到了']);
    assert.equal(ledger.records.size, 8);
    const raw = JSON.stringify(originals[1]);
    const photos = new Photos(ledger);
    const described = await photos.withDescriptions(scope, visible, trail, parser);
    const image = described.find(row => row.id === originals[1].id);
    assert.equal(image.payload.components[0].displayText, '窗边花瓶里的几枝鲜花，窗外阳光落在花瓣上。');
    assert.equal(image.payload.components[0].text, '窗边的一束花');
    assert.equal(image.payload.components[0].fields.prompt, 'flowers');
    assert.equal(photoSources(described).find(photo => photo.sourceId === image.id).description, image.payload.components[0].displayText);
    assert.equal(JSON.stringify(originals[1]), raw);
    assert.equal((await photos.withDescriptions(scope, visible, trail, 'different-parser')).find(row => row.id === image.id).payload.components[0].displayText, undefined);
    const alternate = lineage([...chat.slice(0, 2), reply('不同的剧情回复')]);
    assert.equal((await photos.withDescriptions(scope, visible, alternate, parser)).find(row => row.id === image.id).payload.components[0].displayText, undefined);
    const restored = new Ledger({}).cleanEvents([...ledger.records.values()], scope);
    const restoredPhotos = new Photos(fixture(restored));
    assert.equal((await restoredPhotos.withDescriptions(scope, visible, trail, parser)).find(row => row.id === image.id).payload.components[0].displayText, image.payload.components[0].displayText);
    await reconcileStories(input);
    assert.equal(ledger.records.size, 8);
});

test('new or unanchored images are not collapsed solely because their type or time matches', async () => {
    const scope = 'new-photo', chat = [reply('前情')];
    const original = makeEvent(scope, lineage(chat), { speakerId: PLAYER, participants: [PLAYER, people[1].id], text: '照片：原图', payload: { components: [{ type: 'photo', text: '原图' }] } }, people);
    const ledger = fixture([original]);
    chat.push({ name: '小林', is_user: true, mes: serializeHandoff([original], 10000).block });
    chat.push(reply('<im sender="user"><photo>另一张图</photo></im>'));
    const trail = lineage(chat);
    await reconcileStories({ ledger, scope, chat, trail, people, groups: [], settings, valid: () => true });
    assert.equal([...ledger.records.values()].filter(row => !row.echoOf).length, 2);
});

test('explicit group names, full membership and NPC speakers import into separate named conversations', async () => {
    const body = '<im sender="char" name="小顾" time="18:01">下班了</im><im sender="npc" name="小宋" time="18:02">我也到了</im>';
    const chat = [reply(`<chat owner="user" peer="group" id="work" name="下班群" members="user,char,小宋">${body}</chat><group_chat name="朋友群" members="user,char,小宋">${body}</group_chat>`)];
    const parsed = parseStory(chat[0], people, settings);
    assert.equal(parsed.length, 4);
    assert.notEqual(parsed[0].thread, parsed[2].thread);
    assert.equal(parsed[0].thread, parsed[1].thread);
    assert.equal(parsed[1].speakerId, people[2].id);
    assert.deepEqual(new Set(parsed[1].participants), new Set(people.map(person => person.id)));
    const ledger = fixture(), trail = lineage(chat);
    await reconcileStories({ ledger, scope: 'group', chat, trail, people, groups: [], settings, valid: () => true });
    const groups = conversationGroups([], [...ledger.records.values()], trail);
    assert.deepEqual(groups.map(group => group.name), ['下班群', '朋友群']);
    assert.equal(conversationGroups([], [...ledger.records.values()], lineage([reply('另一分支')])).length, 0);
    const discovered = screenPeople(chat, people.slice(0, 2), settings);
    assert.ok(discovered.some(person => person.name === '小宋'));
    assert.ok(!discovered.some(person => ['下班群', '朋友群', 'group'].includes(person.name)));
    for (const source of ['<chat peer="group" name="不猜成员">' + body + '</chat>', '<group_chat members="user,char,不存在">' + body + '</group_chat>']) assert.equal(parseStory(reply(source), people, settings).length, 0);
    assert.equal(parseStory(reply(`<think><group_chat members="user,char,小宋">${body}</group_chat></think>`), people, settings).length, 0);
});

test('group NPC messages hand off with group identity; deletions block new handoffs and restore without erasing history', async () => {
    const scope = 'deleted', trail = lineage([reply('前情')]);
    const privateMessage = makeEvent(scope, trail, { speakerId: PLAYER, participants: [PLAYER, people[1].id], text: '私聊' }, people);
    const groupMessage = makeEvent(scope, trail, { speakerId: people[2].id, participants: people.map(person => person.id), text: 'NPC 群消息', thread: 'group:work', payload: { group: { name: '下班群' } } }, people);
    const ledger = fixture([privateMessage, groupMessage]);
    const handoff = JSON.parse(serializeHandoff([groupMessage], 10000).block.split('\n')[1]).events[0];
    assert.equal(handoff.群聊.名称, '下班群');
    assert.equal(handoff.发送者, people[2].name);
    assert.equal(handoff.知情范围.length, 3);
    const prefs = { deletedContacts: { [people[1].id]: people[1].name }, deletedThreads: { [groupMessage.thread]: true } };
    ledger.meta.set(`${scope}:prefs`, prefs);
    assert.equal(contactDeleted(people[1], prefs), true);
    assert.equal(conversationDeleted(privateMessage, prefs), true);
    assert.equal((await pendingSyncEvents(ledger, scope, trail)).length, 0);
    ledger.meta.set(`${scope}:prefs`, { ...prefs, deletedThreads: { [groupMessage.thread]: false } });
    assert.deepEqual((await pendingSyncEvents(ledger, scope, trail)).map(row => row.id), [groupMessage.id]);
    ledger.meta.set(`${scope}:prefs`, { deletedContacts: { [people[1].id]: '' }, deletedThreads: { [groupMessage.thread]: false } });
    assert.equal((await pendingSyncEvents(ledger, scope, trail)).length, 2);
    assert.equal(ledger.records.size, 2);
    assert.ok(PREF_KEYS.includes('deletedContacts') && PREF_KEYS.includes('deletedThreads'));
    const merged = mergeBackupData({ events: [], prefs, people: [], threads: [] }, { prefs: { deletedContacts: {}, deletedThreads: {} } });
    assert.equal(merged.prefs.deletedThreads[groupMessage.thread], true);
});

test('role groups validate NPC membership, persist empty groups and retain private audience through handoff', async () => {
    const {characterGroupMembers,characterGroupConversation}=require('../src/conversations.cjs');
    const known=[...people,{id:'screen:another',name:'小周'}], owner=known[1].id;
    const members=characterGroupMembers(known,{},owner,[known[2].id,known[3].id,owner]);
    assert.equal(members.length,3); assert.ok(!members.includes(PLAYER));
    for(const selected of [[known[2].id],[PLAYER,known[2].id],[known[2].id,'missing']]) assert.throws(()=>characterGroupMembers(known,{},owner,selected),/至少两位/);
    const group={id:'group:role',name:'朋友群',members};
    const target=characterGroupConversation(known,{},[group],owner,group.id);
    assert.equal(target.thread.viewer,owner);
    assert.throws(()=>characterGroupConversation(known,{deletedThreads:{[group.id]:true}},[group],owner,group.id),/不可用/);
    assert.equal(conversationGroups([group],[],lineage([]))[0].id,group.id);
    const trail=lineage([reply('剧情')]);
    const event=makeEvent('scope',trail,{speakerId:known[2].id,participants:members,audience:members,thread:group.id,text:'群内消息',payload:{group:{name:group.name}}},known);
    const handoff=JSON.parse(serializeHandoff([event],10000).block.split('\n')[1]).events[0];
    assert.equal(handoff.群聊.名称,group.name); assert.deepEqual(new Set(handoff.知情范围),new Set(known.slice(1).map(p=>p.name)));
    assert.equal(conversationThreads({people:known,prefs:{},groups:[group],context:{name1:known[0].name}},[event],settings).some(t=>t.id===group.id),false);
    const restored=new Ledger({}).cleanEvents(JSON.parse(JSON.stringify([event])),'scope');
    assert.equal(restored[0].thread,group.id);
    const ledger=fixture(restored), memory=await conversationMemory(ledger,'scope',trail,group.id,owner,members,()=>true,false,owner);
    assert.deepEqual(memory.recent.map(r=>r.text),['群内消息']);
});

test('saved screen chats survive hidden floors and roster changes, without duplicating or joining the current story', async () => {
    const { chatHistory } = require('../src/conversations.cjs');
    const { ScopeIndex, projectEvent } = require('../src/event-index.cjs');
    const { visibleInPhone } = require('../src/domain.cjs');
    const ledger = fixture(), scope = 'history';
    const chat = [reply('开场'), { ...reply('<im sender="char" name="小顾">稍等。</im>'), is_system: false }];
    const load = async (roster = people) => {
        const session = { scope, people: roster, groups: [], settings, chat, trail: lineage(chat), prefs: {} };
        session.parser = await reconcileStories({ ...session, ledger, valid: () => true });
        return session;
    };
    const initial = await load();
    const original = [...ledger.records.values()][0];
    assert.equal(original.text, '稍等。');
    assert.ok(original.anchor.history);
    const legacy = { ...original, anchor: { length: 2, key: original.anchor.key } };
    const restored = new Ledger({}).cleanEvents([legacy], scope)[0];
    assert.equal(mergeEvents([original], [restored]).length, 1);
    const history = (session, rows) => chatHistory(session, new ScopeIndex(scope, 1, rows.map(projectEvent)));
    for (let i = 0; i < 8; i++) chat.push(reply('继续' + i));
    assert.ok(active(original, (await load()).trail));
    chat[0].is_system = true;
    const reimported = await load();
    assert.equal(ledger.records.size, 2);
    assert.ok(!history(reimported, [...ledger.records.values()]).recovered(original));
    assert.deepEqual(history(reimported, [...ledger.records.values()]).archive(original.thread), []);
    chat[1].is_system = true;
    const hidden = await load([...people, { id: 'new', name: '新角色' }]);
    assert.notEqual(hidden.parser, initial.parser);
    assert.equal(visibleInPhone(original, hidden), false);
    // Legacy host rows may mix missing and explicit false visibility flags.
    assert.ok(history(hidden, [restored]).recovered(restored));
    const copies = [...ledger.records.values()];
    const viewer = history(hidden, copies);
    assert.equal(copies.filter(viewer.recovered).length, 1);
    assert.deepEqual(viewer.archive(original.thread), []);
    chat[0].send_date = '新时间';
    chat[0].mes += '\n<CACHE_MEMORY>摘要</CACHE_MEMORY>';
    assert.ok(history(await load(), [original]).recovered(original));
    for (const patch of [{ swipe_id: 1 }, { mes: '修改剧情' }]) {
        chat[1] = { ...chat[1], swipe_id: 0, ...patch };
        const other = history(await load(), copies);
        assert.ok(!copies.some(other.recovered));
        assert.equal(other.archive(original.thread).length, 1);
    }
    chat.length = 1;
    assert.ok(!history(await load(), copies).recovered(original));
});

test('read-only archive is scoped to one player thread and respects explicit removals', () => {
    const { chatHistory } = require('../src/conversations.cjs');
    const { ScopeIndex, projectEvent } = require('../src/event-index.cjs');
    const scope = 's', chat = [reply('改写')], session = { scope, chat, trail: lineage(chat), people, settings, parser: 'p', prefs: {} };
    const row = makeEvent(scope, lineage([reply('原剧情')]), { speakerId: PLAYER, participants: [PLAYER, people[1].id], text: '旧消息' }, people);
    const excluded = [{ deleted: true }, { echoOf: row.id }, { audience: [people[1].id] }, { participants: [people[1].id, people[2].id] },
        { thread: 'chat:other' }, { scope: 'other' }, { kind: 'post' }];
    const rows = [row, ...excluded.map((patch, i) => ({ ...row, id: 'x' + i, ...patch }))];
    const index = new ScopeIndex(scope, 1, rows.map(projectEvent));
    const archive = prefs => chatHistory({ ...session, prefs }, index).archive(row.thread);
    assert.deepEqual(archive({}).map(item => item.id), [row.id]);
    for (const prefs of [{ deletedContacts: { [people[1].id]: true } }, { hiddenBefore: { [row.thread]: row.stamp } },
        { deletedThreads: { [row.thread]: true } }, { hiddenSocial: [row.id] }]) assert.deepEqual(archive(prefs), []);
    assert.equal(active(row, session.trail), false);
});

test('one-shot automatic DMs remain readable after a roster change only when still recognized', () => {
    const { chatHistory } = require('../src/conversations.cjs');
    const { ScopeIndex, projectEvent } = require('../src/event-index.cjs');
    const { storyPlan, autoRecords } = require('../src/story-auto.cjs');
    const chat = [reply('小顾给小林发来一条私信：“等我。”')];
    const session = { scope: 's', chat, trail: lineage(chat), people, settings, parser: 'old', prefs: {}, context: { name1: '小林' } };
    const [row] = autoRecords(session, storyPlan(session, 0, []), {}).records;
    assert.equal(row.text, '等我');
    const index = new ScopeIndex('s', 1, [projectEvent(row)]);
    const changed = { ...session, parser: 'new', people: [...people, { name: '小王', id: 'new' }] };
    assert.ok(chatHistory(changed, index, storyPlan).recovered(row));
    assert.ok(!chatHistory({ ...changed, people: [people[0]] }, index, storyPlan).recovered(row));
    assert.ok(!chatHistory({ ...changed, settings: { ...settings, reverse: false } }, index, storyPlan).recovered(row));
});
