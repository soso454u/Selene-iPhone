const assert = require('node:assert/strict');
const { test } = require('node:test');
const { PLAYER, active, lineage, makeEvent, visibleInPhone } = require('../src/domain.cjs');
const { PLATFORMS } = require('../src/media.cjs');

const old = lineage([{ name: '甲', is_user: false, mes: '前情' }]);
const session = { scope: 'chat-a', trail: lineage([{ name: '甲', is_user: false, is_system: false, mes: '前情' }]) };
const post = makeEvent(session.scope, old, { kind: 'post', thread: 'moments', text: '今天下雨', speakerId: 'a', participants: ['a'], audience: ['a', PLAYER] }, []);

test('local posts and their interactions follow the chat without changing story eligibility', () => {
    for (const thread of Object.keys(PLATFORMS)) {
        for (const kind of ['post', 'like', 'comment', 'follow', 'collect', 'repost']) {
            const row = { ...post, thread, kind };
            assert.equal(visibleInPhone(row, session), true);
            assert.equal(active(row, session.trail), false);
            assert.equal(visibleInPhone(row, { ...session, scope: 'chat-b' }), false);
            assert.equal(visibleInPhone({ ...row, origin: 'tavern' }, session), false);
        }
    }
    assert.equal(visibleInPhone({ ...post, kind: 'message' }, session), false);
    assert.equal(visibleInPhone({ ...post, kind: 'comment', thread: 'treehole' }, session), false);
});

test('chat feed excludes removed posts, hidden interactions, echoes and private data', () => {
    for (const trail of [old, session.trail]) {
        const current = { ...session, trail };
        for (const patch of [{ deleted: true }, { echoOf: 'copy' }, { audience: ['a'] }]) {
            assert.equal(visibleInPhone({ ...post, ...patch }, current), false);
        }
        current.prefs = { hiddenSocial: [post.id] };
        assert.equal(visibleInPhone(post, current), false);
        assert.equal(visibleInPhone({ ...post, id: 'reply', kind: 'comment', target: post.id }, current), false);
    }
});

test('local sent and generated messages survive hidden floors in chat only, without crossing branches', () => {
    const chat = [{ name: '甲', is_user: false, is_system: false, mes: '前情', send_date: '旧时间' }];
    const people = [{ id: PLAYER }, { id: 'a' }];
    const rows = people.map(({ id }) => makeEvent('s', lineage(chat), {
        speakerId: id, participants: [PLAYER, 'a'], text: '手机消息',
    }, people));
    const legacy = { ...rows[0], anchor: { length: 1, key: rows[0].anchor.key } };
    const visible = row => visibleInPhone(row, { scope: 's', trail: lineage(chat) }, true);
    for (let i = 0; i < 8; i++) chat.push({ name: '甲', mes: '继续' + i });
    assert.ok(rows.every(visible));
    chat[0].is_system = true;
    assert.ok(visible(legacy));
    assert.ok(rows.every(visible));
    assert.ok(rows.every(row => !active(row, lineage(chat)) && !visibleInPhone(row, { scope: 's', trail: lineage(chat) })));
    for (const patch of [{ scope: 'else' }, { deleted: true }, { origin: 'tavern' }, { audience: ['a'] }, { id: 'auto:1' }, { echoOf: '1' }]) {
        assert.equal(visible({ ...rows[0], ...patch }), false);
    }
    chat[0].send_date = '刷新时间';
    chat[0].mes += '\n<CACHE_MEMORY>缓存</CACHE_MEMORY>';
    assert.ok(rows.every(visible));
    chat[0].swipe_id = 1;
    assert.ok(!rows.some(visible));
    chat[0].swipe_id = 0;
    chat[0].mes = '改写前情';
    assert.ok(!rows.some(visible));
    chat[0].mes = '前情';
    assert.ok(rows.every(visible));
    chat.length = 0;
    assert.ok(!rows.some(visible));
});
