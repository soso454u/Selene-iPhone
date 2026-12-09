const test=require('node:test');const assert=require('node:assert/strict');
const {batchPlan,batchMessages,parseBatch,mergePrivate}=require('../src/batch-phone.cjs');
const {PLAYER}=require('../src/domain.cjs');
const people=[{id:PLAYER,name:'玩家'},{id:'a',name:'角色甲'},{id:'b',name:'角色乙'}];
test('batch only accepts explicit supported sections and NPC owners',()=>{
    assert.throws(()=>batchPlan({actor:PLAYER,sections:['moments']},people));
    assert.throws(()=>batchPlan({actor:'a',sections:['x']},people));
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
