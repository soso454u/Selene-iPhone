const {test}=require('node:test');
const assert=require('node:assert/strict');
const {scenePreset,frameNegative}=require('../src/image-prompt.cjs');
const {ImageService}=require('../src/image-service.cjs');
const {batchPlan,batchMessages,parseBatch}=require('../src/batch-phone.cjs');
const {PLAYER,lineage}=require('../src/domain.cjs');
const {mutateLife,lifeItems}=require('../src/life-data.cjs');
const preset=`人物与画风核心（Base&Character）：
masterpiece, 2.5D anime style, refined digital art.
[Camera&Environment] random focus on scenery, diverse perspectives including selfie, POV and third-person views.
[Character Details] perfect face, (abdominal muscles:1.3), detailed hands.
风景 (Scenery)：
photorealistic landscape, forest.
物品 (Items)：
photorealistic objects.
宠物 (Pets)：
realistic animal fur.
电子屏幕 (Screens - 手机/电脑)：
authentic chat screen, UI, glowing pixels.
服装 (Clothing)：
well fitted clothing.
真实书本：
physical book, pages.
真实美食：
food photography, gourmet meal.`;
const task={singleFrame:true,prompt:'woman wearing a grey wool suit, mirror selfie showing outfit from neck down, one hand in pocket',description:'衣帽间对镜自拍，烟灰色西装，未露脸'};
test('multi-category preset contributes only matching picture sections while saved text remains intact',()=>{
 const compiled=scenePreset(preset,task);
 assert.match(compiled,/2.5D anime|well fitted clothing/);
 assert.doesNotMatch(compiled,/food|meal|screen|pixels|animal|forest|book|random|diverse|perfect face|abdominal/i);
 assert.equal(scenePreset(preset,{prompt:task.prompt}),preset);
 assert.equal(scenePreset('user custom style',{singleFrame:true}),'user custom style');
 assert.match(scenePreset(preset,{singleFrame:true,prompt:'a screenshot of a chat'}),/authentic chat screen/);
});
test('link and JSON requests keep frame exclusions exclusively in negative fields without extra text calls',async()=>{
 for(const format of ['link','json']){
  const values=new Map(),requests=[];
  const ledger={readMeta:async key=>values.get(key),saveMeta:async(key,value)=>values.set(key,value)};
  const service=new ImageService({setTimeout,clearTimeout,fetch:async(url,options)=>{requests.push({url:new URL(url),body:options.body?JSON.parse(options.body):null});return new Response(new Blob(['image'],{type:'image/png'}));}},ledger,'test');
  await service.save({mode:'direct',format,endpoint:'https://image.test',extraPrompt:preset,negativePrompt:'blur'});
  const result=await service.generate(task),request=requests[0];
  assert.equal(requests.length,1);
  const positive=format==='link'?request.url.searchParams.get('tag'):request.body.prompt;
  const negative=format==='link'?request.url.searchParams.get('negative'):request.body.negative_prompt;
  assert.doesNotMatch(positive,/collage|contact sheet|split screen|multi-panel|food|chat screen/i);
  assert.match(negative,/blur/);assert.match(negative,/collage/);
  assert.equal(result.requestPrompt,positive);assert.equal(result.requestNegative,negative);
  assert.equal((await service.publicConfig()).extraPrompt,preset);
 }
});
test('batch diary keeps role identity, selected privacy modes and existing entries',()=>{
 const people=[{id:PLAYER,name:'玩家'},{id:'a',name:'角色甲'}];
 const plan=batchPlan({actor:'a',sections:['diary:private','diary:anonymous']},people);
 const input={diary:{actorId:'a',private:[{title:'普通一天',body:'今天整理了书架。',mood:'平静'}],anonymous:[{title:'心情',body:'雨停了，想出去散步。',mood:'开心'}]}};
 const rows=parseBatch(JSON.stringify(input),plan,[],people,['玩家']);
 assert.equal(rows.length,2);assert.match(rows[0].diary.title,/角色甲/);assert.doesNotMatch(rows[1].diary.title,/角色甲/);
 assert(batchMessages(plan,[],people,{},'')[0].content.includes('diary:{actorId'));
 const trail=lineage([{mes:'正文'}]);let life=mutateLife(null,{kind:'diary',operation:'add',item:{title:'原有日记',body:'原内容'}},{id:'old',trail,stamp:1});
 for(const [i,row] of rows.entries())life=mutateLife(life,{kind:'diary',operation:'add',item:row.diary},{id:'new'+i,trail,stamp:2+i});
 assert.equal(lifeItems(life,'diary',trail).length,3);assert.equal(life.diary.old.body,'原内容');
 assert.throws(()=>parseBatch(JSON.stringify({diary:{...input.diary,actorId:PLAYER}}),plan,[],people,['玩家']));
 const privateOnly=batchPlan({actor:'a',sections:['diary:private']},people);
 assert.throws(()=>parseBatch(JSON.stringify(input),privateOnly,[],people,['玩家']));
});
