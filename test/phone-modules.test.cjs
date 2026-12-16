const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const { postLikes, parseLikes } = require('../src/social-counts.cjs');
const { SocialIndex } = require('../src/media.cjs');
const { ScopeIndex } = require('../src/event-index.cjs');
const { PHONE_VIEWPORT } = require('../src/phone-viewport.cjs');
const { imageRules, DEFAULT_IMAGE_RULES } = require('../src/image-rules.cjs');
const { styleXML, ART_STYLES } = require('../src/image-styles.cjs');
const { imageSettings, promptFor } = require('../src/image-service.cjs');

test('点赞保留零、缩写和已命名的用户，不重复计入已有点赞', () => {
    assert.equal(postLikes().count, 0);
    assert.equal(parseLikes('1.2万'), 12000);
    assert.equal(parseLikes('1.5K+'), 1500);
    assert.equal(parseLikes('1,234'), 1234);
    assert.equal(postLikes({ counts: {}, likeCount: 17 }).count, 17);
    assert.equal(postLikes({ counts: [{kind:'点赞',text:'0'}], likeCount: 7 }).count, 0);
    assert.deepEqual(postLikes({ likes:'甲、乙、甲', likeCount:10 }, [{speaker:'甲'},{speaker:'我'}]), {count:11,names:['甲','乙','我']});
});

test('关注按作者跨页生效，不使自己的帖子进入关注页', () => {
    const follow = {kind:'follow', id:'f', target:'old-post', thread:'douyin', participants:['me','author'],speakerId:'me',stamp:1};
    const index = new ScopeIndex('demo', 1, [follow]);
    assert.deepEqual(index.related('follow', ['author'], row => row.thread==='douyin'), ['f']);
    const post = {id:'new-post',speakerId:'author'};
    const social = new SocialIndex([post,follow]);
    assert.deepEqual(social.reactions(post,'follow'), [follow]);
    assert.deepEqual(social.reactions({id:'own',speakerId:'me'}, 'follow'), []);
    const off = {...follow,id:'off',stamp:2,payload:{reactionActive:false}};
    assert.deepEqual(new SocialIndex([post,follow,off]).reactions(post,'follow'), []);
    index.upsert({...follow,deleted:true});
    assert.deepEqual(index.related('follow', ['author'], row=>!row.deleted), []);
});

test('V3 规则与 A–K 画风独立，默认空，保留自定义提示词', () => {
    const prior = require('../src/image-v2.cjs');
    const v3 = DEFAULT_IMAGE_RULES.replace(/<CHARACTER_AESTHETICS>[\s\S]*?<\/CHARACTER_AESTHETICS>\n\n/, '');
    assert.ok(DEFAULT_IMAGE_RULES.includes('Apply these principles only to visible characters.'));
    assert.equal(imageRules(v3),DEFAULT_IMAGE_RULES);
    assert.equal(imageRules(v3+' custom'),v3+' custom');
    assert.equal(imageRules(prior), DEFAULT_IMAGE_RULES);
    assert.equal(imageRules(prior+' user edit'), prior+' user edit');
    assert.match(DEFAULT_IMAGE_RULES, /<VERSION>3<\/VERSION>/);
    assert.equal(imageRules('自定义文字'), '自定义文字');
    assert.equal(styleXML(imageSettings().style), '');
    assert.equal(ART_STYLES.map(row=>row[0]).join(''), 'ABCDEFGHIJK');
    assert.equal(styleXML().match(/<ART_STYLE_PRESET id=/g).length, 11);
    const portrait = {prompt:'portrait by a lake',singleFrame:true};
    assert.equal(promptFor(imageSettings(),portrait), portrait.prompt);
    for (const [id,,text] of ART_STYLES) {
        assert.equal(styleXML(id).match(/<ART_STYLE_PRESET id=/g).length, 1);
        assert.equal(promptFor(imageSettings({style:id}),portrait).split(text).length,2);
    }
    assert.doesNotMatch(promptFor(imageSettings({style:'B'}),{prompt:'salad, no people',singleFrame:true}), /anatomy|facial|skin/);
});

test('TauriTavern 安全视口不重复扣边距，旧版与异常快照回退', () => {
    const frame={top:12,left:4,width:310,height:360};
    const layout={snapshot:()=>({version:2,safeFrame:frame})};
    const host={__TAURITAVERN__:{api:{layout}},visualViewport:{offsetLeft:2,offsetTop:3,width:320,height:568}};
    assert.deepEqual(PHONE_VIEWPORT.viewport.call({host}),frame);
    for(const read of [()=>({version:1,safeFrame:frame}),()=>({version:2,safeFrame:{width:2,height:2}}),()=>{throw Error()}]) {
        layout.snapshot=read;
        assert.deepEqual(PHONE_VIEWPORT.viewport.call({host}),{left:2,top:3,width:320,height:568});
    }
});

test('农场意外仅在三级后收获结算，照料减风险，最少留一份', () => {
    const window={};
    vm.runInNewContext(readFileSync(require.resolve('../mini-games-pack/shared/farm-activities.js'),'utf8'),{window});
    const incident=window.SeleneFarmActivities.harvestIncident;
    assert.equal(incident(2,{},10,()=>0),null);
    assert.equal(incident(9,{},1,()=>0),null);
    assert.equal(incident(3,{},11,()=>.09),null);
    assert.equal(incident(3,{watered:true},11,()=>.04),null);
    assert.equal(incident(3,{watered:true,weed:true},11,()=>.04).loss,2);
    assert.equal(incident(3,{watered:true},2,()=>0).loss,1);
});
