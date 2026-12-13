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
