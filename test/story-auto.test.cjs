const {test}=require('node:test');
const assert=require('node:assert/strict');
const {storyPlan,storyHint,autoMessages,autoRecords,audienceContext}=require('../src/story-auto.cjs');
const {PLAYER,lineage,active,parseStory,serializeHandoff}=require('../src/domain.cjs');
const {phoneSettings}=require('../src/context.cjs');
const {styleValues}=require('../src/card-style.cjs');
const {portableSettings}=require('../src/portable.cjs');
const {lifeItems}=require('../src/life-data.cjs');
const {extraItems}=require('../src/extra-data.cjs');
const people=[{id:PLAYER,name:'林遥'},{id:'gu',name:'顾砚卿'}];
const text='有娱乐记者将林遥的片场路透图发布到了微博上。';
const chat=[{is_user:true,mes:text},{mes:'<content>顾砚卿给林遥发来一条私信：“明天不要来。”顾砚卿给林遥打来电话。林遥点了一份外卖。路透冲上了热搜。</content><think>八卦发布到了微博</think>'}];
const session={chat,people,trail:lineage(chat),scope:'s',settings:phoneSettings({storyAuto:true,storyAutoMode:'phone',extraApps:true}),context:{name1:'林遥'},parser:'test'};
test('automatic generation is local opt-in, excludes secrets and keeps host instructions transient',()=>{
    assert.equal(phoneSettings().storyAuto,false);
    for(const fn of [styleValues,portableSettings])assert.equal(fn(session.settings).storyAuto,undefined);
    const message={role:'user',content:text},payload={messages:[{role:'system',content:'不变'},message]};
    const state={chat:chat.slice(0,1),settings:session.settings};
    storyHint(payload,state);assert.equal(payload.messages[1].content,text);
    state.settings={...session.settings,storyAutoMode:'story'};
    storyHint(payload,state);storyHint(payload,state);
    assert.equal(payload.messages[0].content,'不变');
    assert.equal(message.content,text);
    assert.equal(payload.messages[1].content.split('【手机联动】').length,2);
    assert.ok(payload.messages[1].content.endsWith(text));
    for(const mes of ['只是在刷微博。','打算在微博发布路透。','<think>记者发布了微博</think>','她悄悄发微博。','她还没发微博。','<im>小张在微博发了路透图。</im>']){
        assert.deepEqual(storyPlan({...session,chat:[{mes}]},0,[]).jobs,[],mes);
    }
});
test('one public request excludes private events, posts and local records remain branch scoped',()=>{
    const plan=storyPlan(session,1,[]);
    assert.deepEqual(plan.jobs.map(j=>j.kind),['weibo','hotsearch']);
    assert.doesNotMatch(JSON.stringify(autoMessages(plan.jobs)),/顾砚卿|明天不要来|外卖|八卦/);
    const result=autoRecords(session,plan,{items:[{kind:'weibo',author:'娱记',text:'片场路透',images:['蓝色风衣'],comments:[{nickname:'林遥',text:'假冒'},{nickname:'路人',text:'期待'}]},{kind:'hotsearch',title:'新剧',text:'片场速报'},{kind:'forum',text:'不应出现'}]});
    assert.deepEqual(result.records.slice(0,3).map(r=>r.kind),['message','call','post']);
    const comments=result.records.filter(r=>r.kind==='comment');
    assert.equal(new Set(comments.map(r=>r.text)).size,15);
    assert.ok(comments.every(r=>r.speaker!=='林遥'&&r.target===result.records[2].id));
    assert.ok(result.records[2].payload.likeCount>=10000);
    assert.deepEqual(result.records[0].audience,[PLAYER,'gu']);
    assert.equal(result.records[3].speaker,'路人');
    assert.ok(result.records.every(r=>!r.sync&&!active(r,lineage([]))));
    const prefs=result.prefs();
    assert.equal(lifeItems(prefs.life,'orders',session.trail).length,1);
    assert.equal(lifeItems(prefs.life,'orders',lineage([])).length,0);
    assert.equal(extraItems(prefs.extra,'hotsearch',session.trail)[0].title,'新剧');
    assert.equal(storyPlan(session,1,[{thread:'weibo',kind:'post'}]).jobs.length,1);
});
test('public commenters see only post facts, forum and X import replies',()=>{
    const post={author:'笔名',text:'花开啦',payload:{visibility:'public',media:[{text:'花',fields:{prompt:'PRIVATE'}}]},existingComments:[]};
    const pack=audienceContext(post,'微博',people,session.settings);
    assert.doesNotMatch(JSON.stringify(pack.messages),/顾砚卿|PRIVATE|林遥/);
    assert.match(JSON.stringify(pack.messages),/路人/);
    assert.match(serializeHandoff([{...post,kind:'post',thread:'weibo'}],5000).block,/陌生网友/);
    for(const platform of ['论坛','X']){
        const [row,c]=parseStory({mes:`<content><social platform="${platform}" name="网友"><s-title>路透</s-title><s-text>等开播</s-text><s-comments><s-comment name="读者">好</s-comment></s-comments></social></content>`},people,session.settings);
        assert.equal(row.thread,platform==='X'?'x':'forum');
        assert.equal(c.target,row.reference);
    }
});

test('comment context trims whole older comments before refusing a request, keeping the post and audience', () => {
    const post={author:'笔名',text:'原帖正文',payload:{visibility:'all'},existingComments:Array.from({length:30},(_,i)=>({nickname:'顾砚卿',text:'回复'+i}))};
    const pack=audienceContext(post,'微博',people,session.settings);
    assert.deepEqual(JSON.parse(pack.messages[1].content).已展示评论,post.existingComments.slice(0,8));
    assert.match(pack.messages[0].content,/仅允许以下昵称评论/);
    const full=audienceContext(post,'微博',people,{...session.settings,compactContext:false});
    assert(full.used>pack.used);
    const limited=audienceContext(post,'微博',people,{...session.settings,budget:pack.used-30});
    assert(limited.used<=pack.used-30);
    assert.equal(JSON.parse(limited.messages[1].content).内容,post.text);
    assert.equal(post.existingComments.length,30);
});
