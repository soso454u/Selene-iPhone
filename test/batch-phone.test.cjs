const test=require('node:test');const assert=require('node:assert/strict');
const {batchPlan,batchMessages,parseBatch,mergePrivate}=require('../src/batch-phone.cjs');
const {PLAYER}=require('../src/domain.cjs');
const people=[{id:PLAYER,name:'玩家'},{id:'a',name:'角色甲'},{id:'b',name:'角色乙'}];
test('batch only accepts explicit supported sections and NPC owners',()=>{
    assert.throws(()=>batchPlan({actor:PLAYER,sections:['moments']},people));
    assert.deepEqual(batchPlan({actor:'a',sections:['x']},people).social,['x']);
    const plan=batchPlan({actor:'a',sections:['moments','private:notes'],publicFacts:'今天在公园',hint:'简短'},people);
    assert.equal(batchMessages(plan,[],people,{platformPrompts:{}},'').length,2);
    const raw={social:[{platform:'moments',actorId:'a',text:'今天散步。'}],private:{actorId:'a',contents:{notes:[{title:'便签',content:'读书'}]}}};
    const result=parseBatch(JSON.stringify(raw),plan,[],people,['玩家']);
    assert.equal(result.length,2);
    assert.equal(result[1].description,'读书');
    assert.throws(()=>parseBatch(JSON.stringify({...raw,social:[{platform:'moments',actorId:PLAYER,text:'错误'}]}),plan,[],people,['玩家']));
    assert.throws(()=>parseBatch(JSON.stringify({...raw,private:{actorId:'b',contents:raw.private.contents}}),plan,[],people,['玩家']));
});
test('no unknown NPC or player private messages',()=>{
    const plan=batchPlan({actor:'a',sections:['private:messages']},people);
    for(const peer of ['玩家','不在联系人内'])assert.throws(()=>parseBatch(JSON.stringify({private:{actorId:'a',contents:{messages:[{peer,messages:[{from:'peer',text:'hi'}]}]}}}),plan,[],people,['玩家']));
});
test('merge preserves old records, skips exact duplicates and rejects overflow',()=>{
    const old=[{title:'one'}];assert.deepEqual(mergePrivate(old,[{title:'one'},{title:'two'}],'notes'),[{title:'one'},{title:'two'}]);
    assert.throws(()=>mergePrivate(Array.from({length:30},(_,i)=>({title:String(i)})),[{title:'new'}],'notes'));
});
test('blank facts use bounded recent main body once and permit grounded candidates',()=>{
    const {batchStorySources}=require('../src/batch-phone.cjs');
    const {lineage}=require('../src/domain.cjs');
    const chat=Array.from({length:8},(_,i)=>({name:'角色甲',mes:'<think>不读取的思考</think><content>'+('第'+i+'段在公园散步。').repeat(300)+'</content><side_story>不读取的番外</side_story>'}));
    const sources=batchStorySources(chat,lineage(chat),{storyTags:'content',excludeTags:'think,side_story'});
    assert(sources.length<=4);
    assert(sources.reduce((n,row)=>n+row.text.length,0)<=4000);
    assert.equal(sources.at(-1).floor,8);
    const plan=batchPlan({actor:'a',sections:['moments','notes']},people);
    const messages=batchMessages(plan,sources,people,{},'');
    const payload=JSON.parse(messages[1].content);
    assert.equal(payload.publicFacts,'');
    assert(payload.storySource.length>0);
    assert(!payload.lifeSource);
    assert.doesNotMatch(JSON.stringify(payload),/不读取的思考|不读取的番外/);
    const result=parseBatch(JSON.stringify({social:[{platform:'moments',actorId:'a',text:'今天在公园散步。'}],extra:{notes:[{author:'角色甲',text:'散步后回家'}]}}),plan,sources,people,['玩家']);
    assert.equal(result.length,2);
    const combined=batchPlan({actor:'a',sections:['wishlist','moments']},people);
    const shared=JSON.parse(batchMessages(combined,sources,people,{},'')[1].content);
    assert(shared.lifeSource);
    assert(!shared.storySource);
});
test('manual facts stay preferred and missing story evidence can produce empty results',()=>{
    const {batchStorySources}=require('../src/batch-phone.cjs');
    const {lineage}=require('../src/domain.cjs');
    const plan=batchPlan({actor:'a',sections:['moments','notes'],publicFacts:'只分享公园散步'},people);
    const payload=JSON.parse(batchMessages(plan,[{floor:1,text:'其他剧情'}],people,{},'')[1].content);
    assert.equal(payload.publicFacts,'只分享公园散步');
    assert(!payload.storySource);
    const blank=batchPlan({actor:'a',sections:['moments','notes']},people);
    assert.deepEqual(batchStorySources([],lineage([]),{}),[]);
    assert.deepEqual(parseBatch(JSON.stringify({social:[],extra:{notes:[]}}),blank,[],people,['玩家']),[]);
    assert.throws(()=>parseBatch(JSON.stringify({social:[{platform:'moments',actorId:'a',text:'无依据剧情'}]}),blank,[],people,['玩家']));
    assert.throws(()=>parseBatch(JSON.stringify({social:[],extra:{notes:[{author:'角色甲',text:'无依据剧情'}]}}),blank,[],people,['玩家']));
});
