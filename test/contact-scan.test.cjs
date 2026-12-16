const test = require('node:test');
const assert = require('node:assert/strict');
const { scanContacts, newContacts } = require('../src/contact-scan.cjs');
const { DEFAULTS, basePeople } = require('../src/context.cjs');

function fixture() {
    const context = { name1: '林遥', characterId: 0, characters: [
        { name: '群像', avatar: 'a.png', data: { description: '角色列表：林遥、黎舟、阿黎、过客、陈晨\n## 沈约\n职业：律师\n[{"name":"Amy"},{"name":"Claire"}]\n<character name="安安">' } },
        { name: '别的卡', avatar: 'b.png', description: '姓名：无关人' },
    ] };
    return { context, people: [...basePeople(context), { name: '陈晨', id: 'c', notes: '保留', aliases: ['晨晨'] }],
        settings: { ...DEFAULTS, socialAliases: '阿黎=陈晨', contactRemarks: { c: '小陈' } },
        prefs: { deletedContacts: { old: '过客' } }, chat: [] };
}

test('scan separates multiple profiles, merges sources, excludes player, aliases, deleted and disabled entries', async () => {
    const session = fixture();
    session.chat = [{ mes: '<think>假名：测试</think><content>周宁低声说道：“来。”\n黎舟：好。\n【阿离】等一下\n晨晨：嗯。\n小陈：走吧。</content>无关人：好' }];
    const { candidates } = await scanContacts(session, async () => [
        { comment: '人物档案 · 黎舟', content: '姓名：黎舟\n名字：小九\n身份：老师\n姓名：ＡＭＹ' },
        { content: '姓名：隐身', disable: true }, { content: '姓名：隐藏', enabled: false },
        { comment: '剧情记忆', content: '姓名：旧事' },
    ]);
    assert.deepEqual(candidates.map(c => c.name).sort(), ['Amy','Claire','黎舟','安安','沈约','小九','周宁','阿离'].sort());
    assert.deepEqual(candidates.find(c => c.name === '黎舟').sources, ['角色卡','世界书','近期正文']);
});

test('unavailable worldbook leaves group cards and last 30 dialogue rows, including untagged speech', async () => {
    const session = fixture();
    session.context.groupId = 2;
    session.context.groups = [{ id: 2, members: ['b.png'] }];
    session.people = basePeople(session.context);
    session.context.characters[1].data = { character_book: { entries: [
        { content:'姓名：安晴' }, { content:'姓名：停用人', enabled:false }
    ] } };
    session.chat = [{ mes: '早期人：旧' }, { mes: '宋宁：在' }, ...Array(29).fill({ mes: '普通正文' }),
        { is_system: true, mes: '系统人：略' }, { extra: { isSmallSys: true }, mes: '路人：略' }];
    const result = await scanContacts(session, async () => { throw Error('unavailable'); });
    assert.equal(result.loreFailed, true);
    assert.deepEqual(result.candidates.map(c => c.name), ['无关人', '安晴', '宋宁']);
});

test('save rechecks latest manual names and never replaces old profiles', () => {
    const prior = Object.freeze({ name: 'Amy', notes: '旧资料', id: 'local:1', avatar: 'old' });
    const next = newContacts(fixture(), [prior], ['ＡＭＹ', '陈晨', '阿黎', '过客', '林遥', '小九', '小 九', '<script>']);
    assert.deepEqual(next.map(c => c.name), ['小九']);
    assert.match(next[0].id, /^local:/);
    assert.equal(next[0].notes, '');
    assert.deepEqual(newContacts(fixture(), [prior, ...next], ['小九']), []);
});

test('prose separates names from surrounding words and does not turn narration or labels into contacts', async () => {
    const session = fixture();
    session.context.characters[0].data.description = '## 基本信息\n【时间线】\n姓名：三月\n姓名：黎舟';
    session.chat = [{ mes: `<content>杜蔓低声说道：“走吧。”他开始说话，决定不回答。这时候转身，三个走进来，一句话都说不出来。
温婕又笑了，陈晨没有回答，林遥轻轻点了点头。黎舟只是摇了摇头。
欧阳晴抬头看向窗外。司马明月平静地问道：“怎么了？”
时间：下午
天气：晴
他想了想：等会儿。
【十分钟后】天亮了。
系统提示：退出。
【阿离】别走。
星野：再见。
Mary Jane: Goodbye.</content>` }];
    const { candidates } = await scanContacts(session, async () => []);
    assert.deepEqual(candidates.map(p=>p.name).sort(), ['三月','黎舟','杜蔓','温婕','欧阳晴','司马明月','阿离','星野','Mary Jane'].sort());
    assert.deepEqual(candidates.find(p=>p.name==='黎舟').sources,['角色卡','近期正文']);
});

test('common prose fragments do not crowd out named people or resurface deleted aliases', async () => {
    const session = fixture();
    session.context.characters[0].data.description = '';
    session.chat = [{mes:'她遇见了他。她叫住阿黎，喊住过客。后来她遇见杜蔓。'}, {mes:'他开始说，决定不回答，这时候走进来，三个走到门前，一句话都说不出来。'.repeat(100)}];
    const result = await scanContacts(session,async()=>[]);
    assert.deepEqual(result.candidates,[{name:'杜蔓',sources:['近期正文']}]);
    assert.equal(result.limited,false);
});
