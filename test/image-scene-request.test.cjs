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
test('link and JSON requests preserve user negatives separately without hidden prompt additions',async()=>{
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
  assert.equal(negative,'blur');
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
test('NAI count tags and named-only subjects preserve base style; scenery keeps generic style without anatomy',()=>{
 const {sceneHasPerson,pictureCharacters}=require('../src/image-prompt.cjs');
 for(const prompt of ['1girl','1boy','2girls','couple','solo','lying on yoga mat, black sports bra, flushed face']){
  assert(sceneHasPerson({prompt}));const text=scenePreset(preset,{singleFrame:true,prompt});assert.match(text,/2.5D anime/);assert.doesNotMatch(text,/photorealistic objects/);
 }
 const landscape=scenePreset(preset,{singleFrame:true,prompt:'forest landscape, no people'});assert.match(landscape,/2.5D anime/);assert.doesNotMatch(landscape,/perfect face|abdominal/);
 assert.deepEqual(pictureCharacters({prompt:'Anna'},[{name:'Ann'},{name:'Anna'}],'Ann'),['Anna']);
});
test('default prompt plan is optional and native parameters pass as per-call overrides',async()=>{
 const values=new Map(),calls=[];const ledger={readMeta:async k=>values.get(k),saveMeta:async(k,v)=>values.set(k,v)};
 const service=new ImageService({setTimeout,clearTimeout},ledger,'native',()=>({}),async()=>({SlashCommandParser:{commands:{sd:{namedArgumentList:['quiet','extend','width','height','steps','cfg','sampler','model'].map(name=>({name})),callback:async(args,prompt)=>{calls.push({args,prompt});return '/image.png';}}}}}));
 assert.equal((await service.publicConfig()).extraPrompt,'');
 await service.applyPromptPreset('builtin:legacy-anime'); assert.match((await service.publicConfig()).extraPrompt,/masterpiece/);
 await service.applyPromptPreset('builtin:default'); assert.equal((await service.publicConfig()).extraPrompt,'');
 assert.equal((await service.publicConfig()).style,'inherit');
 await service.save({niniSize:'1216x832',niniSteps:'32',niniScale:'6',niniSampler:'custom_sampler',model:'chosen-model'});
 await service.generate({singleFrame:true,prompt:'1girl, standing',description:'人物站立'});
 assert.equal(calls[0].args.width,'1216');assert.equal(calls[0].args.height,'832');assert.equal(calls[0].args.cfg,'6');assert.equal(calls[0].args.model,'chosen-model');
 assert.doesNotMatch(calls[0].prompt,/Character appearance references:|Keep each named appearance/);
 await service.applyPromptPreset('builtin:none');assert.equal((await service.publicConfig()).extraPrompt,'');
});
test('OpenAI proxy does not receive tag-engine frame negatives, and proxy character and seeds remain paired',async()=>{
 const values=new Map(),calls=[];const ledger={readMeta:async k=>values.get(k),saveMeta:async(k,v)=>values.set(k,v)};
 const service=new ImageService({setTimeout,clearTimeout,fetch:async(url,options)=>{calls.push(JSON.parse(options.body));return new Response(new Blob(['image'],{type:'image/png'}));}},ledger,'proxy');
 await service.save({mode:'proxy',provider:'openai',endpoint:'https://proxy.test',negativePrompt:'blur'});
 await service.generate({singleFrame:true,prompt:'1girl, selfie',characters:['Alice']});
 assert.equal(calls[0].negativePrompt,'blur');assert.equal(calls[0].character,'Alice');assert.equal(calls[0].seed,calls[0].niniSeed);
});
test('NiniJoker OpenAI transport with NAI model uses documented independent negatives and native parameters',async()=>{
 const values=new Map(),calls=[];const ledger={readMeta:async k=>values.get(k),saveMeta:async(k,v)=>values.set(k,v)};
 const service=new ImageService({setTimeout,clearTimeout,fetch:async(url,options)=>{calls.push({url:String(url),body:JSON.parse(options.body)});return new Response(new Blob(['image'],{type:'image/png'}));}},ledger,'nini');
 const artist='1.15::semi-realism, painterly, visible brushstrokes::';
 const negative='1.3::split screen, collage, multiple views::, bad hands';
 await service.save({mode:'direct',endpoint:'https://v2.ninijoker-api.com/',format:'openai',model:'nai-diffusion-4-5-full',extraPrompt:artist,negativePrompt:negative,niniSize:'832x1216',niniSteps:'28',niniScale:'5',niniSampler:'k_euler_ancestral'});
 const scene='1girl, grey suit, mirror selfie';
 const result=await service.generate({singleFrame:true,prompt:scene});
 assert.equal(calls.length,1);const body=calls[0].body;
 assert.equal(calls[0].url,'https://v2.ninijoker-api.com/v1/images/generations');
 assert.equal(body.prompt,`${scene}, ${artist}`);assert.equal(body.negative_prompt,negative);
 assert.equal(body.size,'832x1216');assert.equal(body.steps,28);assert.equal(body.scale,5);assert.equal(body.sampler,'k_euler_ancestral');assert.equal(body.n,1);assert.equal(body.quality,undefined);
 assert.equal(result.requestPrompt,body.prompt);assert.equal(result.requestNegative,negative);
 const {imageAdapter}=require('../src/image-adapter.cjs');
 assert.equal(imageAdapter({format:'openai',model:'flux.1-dev'}).tags,false);
 assert.equal(imageAdapter({format:'openai',model:'gpt-image-1'}).tags,false);
 assert.equal(imageAdapter({format:'json',model:'SDXL'}).tags,true);
 assert.equal(imageAdapter({format:'openai',model:'custom',promptSystem:'tags',openaiNegative:'negative_prompt'}).negative,'separate');
});

test('NAI5 artist presets replace both prompt fields per image without changing the selected plan', async()=>{
 const requests=[];
 const ledger={readMeta:async()=>undefined,saveMeta:async()=>{}};
 const service=new ImageService({setTimeout,clearTimeout,fetch:async(url,options)=>{
  requests.push(JSON.parse(options.body));
  return new Response(new Blob(['fake'],{type:'image/png'}));
 }},ledger,'nai5');
 await service.save({mode:'direct',model:'nai-diffusion-5-full',format:'json',endpoint:'https://image.test'});
 await service.savePromptPreset('用户方案',{style:'custom',customStyle:'my style',extraPrompt:'my extra',negativePrompt:'my negative'});
 const before=await service.publicConfig();
 const [daily,paint]=['NAI5松弛感·日常','精致感厚涂NAI 5'].map(name=>before.promptPresets.find(p=>p.name===name));
 assert.ok(daily.builtin && paint.builtin);
 assert.equal(daily.values.negativePrompt,paint.values.negativePrompt);
 assert.match(daily.values.negativePrompt,/multiple views, split screen, comic panels/);
 for(const preset of [daily,paint]){
  await service.generate({...task,imagePresetId:preset.id});
  const body=requests.at(-1);
  assert.equal(body.prompt,task.prompt+', '+preset.values.extraPrompt);
  assert.equal(body.negative_prompt,preset.values.negativePrompt);
  assert.equal(body.model,before.model);
 }
 assert.match(requests[0].prompt,/0\.9::artist:ciloranko::, 0\.8::artist:ask \(askzy\)::/);
 assert.ok(requests[1].prompt.includes('[artist:cogecha],{{artist:ciloranko}}'));
 assert.deepEqual(await service.publicConfig(),before);
 await assert.rejects(service.generate({...task,imagePresetId:'missing'}),/重新选择/);
 assert.equal(requests.length,2);
 await service.applyPromptPreset(daily.id);
 await service.generate(task);
 assert.equal(requests[2].prompt,requests[0].prompt);
 await service.generate({...task,imagePresetId:before.activePromptPreset});
 assert.match(requests[3].prompt,/my style, my extra/);
 assert.equal(requests[3].negative_prompt,'my negative');
 assert.equal((await service.publicConfig()).activePromptPreset,daily.id);
});

test('automatic image sizes are resolved per picture before sending, while fixed sizes win',async()=>{
 const {imageSize,imageAspect}=require('../src/image-adapter.cjs');
 const {imageSettings}=require('../src/image-service.cjs');
 const profile={mode:'direct',format:'openai',niniSize:'auto',openaiSize:'auto'};
 assert.equal(imageSize(profile,{aspect:'landscape'}),'1536x1024');
 assert.equal(imageSize({...profile,model:'nai-diffusion-5-full',endpoint:'https://v2.ninijoker-api.com/'},{aspect:'portrait'}),'832x1216');
 assert.equal(imageSize({...profile,openaiSize:'1792x1024'},{aspect:'square'}),'1792x1024');
 assert.equal(imageSettings({niniSize:'bad'}).niniSize,'832x1216');
 assert.equal(imageAspect({aspect:'9999x9999',description:'方图头像'}),'square');
 assert.equal(imageAspect({prompt:'16:9, panoramic view'}),'landscape');
 assert.equal(imageAspect({description:'竖屏自拍'}),'portrait');
 const requests=[];
 const service=new ImageService({setTimeout,clearTimeout,fetch:async(url,options)=>{
  requests.push(options.body ? JSON.parse(options.body) : new URL(url).searchParams.get('size'));
  return new Response(new Blob(['fake'],{type:'image/png'}));
 }},{readMeta:async()=>undefined,saveMeta:async()=>{}},'auto-size');
 for(const [mode,format] of [['direct','json'],['direct','link'],['direct','openai'],['proxy','json']]){
  await service.save({...profile,mode,format,endpoint:'https://image.test'});
  await service.generate({...task,aspect:'landscape'});
  await service.generate({...task,aspect:'square'});
  assert.equal((await service.publicConfig()).niniSize,'auto');
  assert.equal((await service.publicConfig()).openaiSize,'auto');
 }
 assert.deepEqual(requests.slice(0,2).map(r=>[r.width,r.height]),[[1216,832],[1024,1024]]);
 assert.deepEqual(requests.slice(2,4),['1216x832','1024x1024']);
 assert.deepEqual(requests.slice(4,6).map(r=>r.size),['1536x1024','1024x1024']);
 assert.deepEqual(requests.slice(6).map(r=>[r.niniSize,r.openaiSize]),[['1216x832','1536x1024'],['1024x1024','1024x1024']]);
 await service.save({niniSize:'768x1024'});
 await service.generate({...task,aspect:'landscape'});
 assert.equal(requests[8].niniSize,'768x1024');
});
