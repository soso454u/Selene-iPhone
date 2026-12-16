const {test}=require('node:test');
const assert=require('node:assert/strict');
const {batchBackground,excerpt}=require('../src/batch-context.cjs');
const {batchPlan,batchMessages,parseBatch}=require('../src/batch-phone.cjs');
const {phoneContents,characterMessages}=require('../src/character-phone.cjs');
const {PLAYER,lineage,makeEvent,parseStory}=require('../src/domain.cjs');
const {paintStoryImage,showStoryDescription,storyImageTarget}=require('../src/story-images.cjs');
const people=[{id:PLAYER,name:'玩家'},{id:'a',name:'角色甲',index:0},{id:'b',name:'角色乙',notes:'习惯简短说话，不喝酒。'}];
test('bounded context reads active lore, character/NPC profiles and deep historical memory without duplicating prose',async()=>{
 const chat=[{name:'角色甲',mes:'今天下雨。',extra:{memory:'旧记录。'.repeat(10000)+'角色甲每天给阳台的花浇水。'}}],trail=lineage(chat);
 const session={chat,trail,scope:'s',settings:{lore:true,dynamic:true},people,context:{name1:'玩家',characterId:0,characters:[{avatar:'a.png',description:'角色甲说话克制，不爱聚会。',data:{extensions:{}}}]}};
 const background=await batchBackground(session,people[1],{loadLore:async()=>({getSortedEntries:async()=>[{constant:true,content:'故事发生在架空的海边小城。'},{constant:true,disable:true,content:'禁用世界书不可读'}]})});
 assert.match(background.actor,/不爱聚会/);assert.match(background.npc[0].profile,/不喝酒/);assert.match(background.memory,/阳台的花/);assert.match(background.world,/海边/);assert.doesNotMatch(background.world,/禁用/);
 assert(background.actor.length+background.npc.reduce((n,r)=>n+r.profile.length,0)+background.memory.length+background.world.length<=4000);
 assert(excerpt('x'.repeat(10000)+'角色甲习惯吃早饭',['角色甲'],100).includes('角色甲'));
 const plan=batchPlan({actor:'a',sections:['douyin','forum','x','notes','hotsearch']},people);plan.background=background;
 const payload=JSON.parse(batchMessages(plan,[],people,{},'')[1].content);assert.equal(payload.background.memory,background.memory);
 const media=[{description:'窗边一盆花',prompt:'anime style, potted flowers beside a window, soft morning light'}];
 const social=['douyin','forum','x'].map(platform=>({platform,actorId:'a',text:'窗边的花开了。',media,comments:[{nickname:'看花的人',text:'颜色真好看'}]}));
 const rows=parseBatch(JSON.stringify({social,extra:{hotsearch:[{title:'海边图书馆夜间开放',summary:'周末也能借书。'}],notes:[{author:'角色甲',text:'花浇过了，明早别重复浇。'}]}}),plan,[],people,['玩家']);
 assert.equal(rows.find(r=>r.section==='douyin').comments.length,1);assert(rows.find(r=>r.section==='x').payload.sideStory);assert.match(rows.find(r=>r.section==='forum').payload.media[0].fields.prompt,/anime/);
 social[0].media=[{type:'s-video',description:'车窗倒影，低头看平板电脑。背景音是翻页声。随后镜头切到机场。'}];
 const fallback=parseBatch(JSON.stringify({social}),plan,[],people,['玩家']).find(r=>r.section==='douyin').payload.media[0];
 assert.equal(fallback.type,'s-video');assert(fallback.fields.localPrompt);
 assert.match(fallback.fields.prompt,/tablet computer/);assert.doesNotMatch(fallback.fields.prompt,/airport|sound|翻页/);
});
test('append snapshots preserve archives beyond one-request limits and retain original message sources',()=>{
 const trail=lineage([{mes:'正文'}]),events=[];
 for(let n=0;n<33;n++)events.push(makeEvent('s',trail,{kind:'phoneSnapshot',speakerId:'a',payload:{section:'notes',append:n!==0,items:[{title:'便签'+n,content:'内容'+n}] }},people,{id:'n'+n,stamp:n}));
 const notes=phoneContents(events,'a',trail).notes;assert.equal(notes.items.length,33);assert(notes.items.some(i=>i.title==='便签0'));
 for(let n=0;n<2;n++)events.push(makeEvent('s',trail,{kind:'phoneSnapshot',speakerId:'a',payload:{section:'messages',append:true,items:[{peer:'角色乙',messages:[{from:'owner',text:'第'+n+'次问候',time:''}]}]}},people,{id:'m'+n,stamp:100+n}));
 const messages=characterMessages(events,'a',trail,people);assert.deepEqual(new Set(messages.map(r=>r.sourceId)),new Set(['m0','m1']));
});
test('native prompt metadata is parsed but never printed as picture description; image and description switch exclusively',()=>{
 const regexes=require('../regex-imessage-native.json');const rule=regexes.find(r=>r.scriptName.startsWith('06｜'));
 const raw='<photo prompt="anime style, flowers near a window">窗边一盆花</photo>',re=new RegExp(rule.findRegex.slice(1,rule.findRegex.lastIndexOf('/')),'gi');
 const html=raw.replace(re,rule.replaceString);assert(html.includes('data-prompt="anime style'));assert.equal(html.replace(/<[^>]*>/g,'' ).trim(),'窗边一盆花');
 const parsed=parseStory({name:'角色甲',mes:'<im sender="char" name="角色甲" time="10:00">'+raw+'</im>'},people,{imessage:true});assert.match(parsed[0].payload.components[0].fields.prompt,/anime/);
 const style=()=>({setProperty(k,v){this[k]=v;}});
 const description={textContent:'窗边一盆花',hidden:false,style:style(),querySelector(){return this.mark;},prepend(mark){this.mark=mark;}},visual={style:style(),replaceChildren(image){this.image=image;},hidden:false};
 const photo={dataset:{},style:style(),firstElementChild:visual,lastElementChild:description,ownerDocument:{createElement:()=>({style:style(),setAttribute(){}})},querySelector:()=>visual.image};
 paintStoryImage(photo,'blob:test');assert(description.hidden);assert(!visual.hidden);showStoryDescription(photo);assert(!description.hidden);assert(visual.hidden);assert(description.mark);assert.equal(photo.style['border-radius'],'16px');assert.equal(description.style.padding,'12px 14px 12px 46px');paintStoryImage(photo,'blob:test');assert(visual.hidden);
 assert.equal(storyImageTarget({closest:()=>null}),null);
});

test('single image requests preserve described screenshots without injecting hidden prompt words',()=>{
 const {promptFor}=require('../src/image-service.cjs');
 const config={style:'inherit'};
 assert.equal(promptFor(config,{prompt:'flowers near a window'}),'flowers near a window');
 assert.equal(promptFor(config,{singleFrame:true,description:'窗边一盆花',prompt:'anime style, flowers'}),'anime style, flowers');
 assert.doesNotMatch(promptFor(config,{singleFrame:true,prompt:'flowers'}),/collage|panels/);
 const screenshot=promptFor(config,{singleFrame:true,description:'发来的聊天截图',prompt:'a chat screenshot'});
 assert.equal(screenshot,'a chat screenshot');assert.doesNotMatch(screenshot,/collage|panels/);
});

test('prose cards carry per-picture framing without rendering hidden attributes',()=>{
 const {photoSources}=require('../src/photos.cjs');
 const raw='<im sender="char" name="角色甲" time="10:00"><photo aspect="landscape" prompt="flowers">花束</photo></im>'+
  '<social platform="微博" name="角色甲"><s-text>随拍</s-text><s-gallery><s-image prompt="a beach" aspect="portrait">海边</s-image><s-image src="https://example.com/p.png" aspect="square" prompt="a bird">飞鸟</s-image></s-gallery></social>';
 const rows=parseStory({name:'角色甲',mes:raw},people,{imessage:true});
 assert.deepEqual(photoSources(rows).map(p=>p.aspect),['landscape','portrait','square']);
 let display=raw;
 for(const file of ['regex-imessage-native','regex-social-story-weibo']){
  for(const rule of require('../'+file+'.json').filter(r=>r.findRegex.includes('prompt'))){
   display=display.replace(new RegExp(rule.findRegex.slice(1,-3),'gi'),rule.replaceString);
  }
 }
 assert.doesNotMatch(display,/<(?:photo|s-image)\b|aspect="/);
 assert.match(display,/https:\/\/example.com\/p.png/);
 assert.doesNotMatch(display.replace(/<[^>]*>/g,''),/flowers|a beach|a bird|landscape|portrait|square/);
});

test('video covers and photos keep independent English prompts, including manual clears, without leaking into the prose', async()=>{
 const {Photos,photoSources,prepareVisual}=require('../src/photos.cjs');
 const {serializeHandoff}=require('../src/domain.cjs');
 const records=new Map();
 const photos=new Photos({readMeta:k=>records.get(k),saveMeta:(k,v)=>records.set(k,v)});
 const raw='<im sender="char" name="角色甲" time="10:00"><video aspect="landscape" prompt="a red bicycle">自行车铃响</video></im>'+
 '<social platform="抖音" name="角色甲"><s-text>回家路上</s-text><s-video prompt="sunset by the river" aspect="portrait">河边日落</s-video><s-image prompt="a black cat">黑猫</s-image></social>';
 const rows=parseStory({name:'角色甲',mes:raw},people,{imessage:true});
 rows.forEach((row,i)=>row.id='row'+i);
 const items=photoSources(rows);
 assert.deepEqual(items.map(p=>[p.video,p.prompt,p.index]),[[true,'a red bicycle',0],[true,'sunset by the river',0],[false,'a black cat',1]]);
 assert.deepEqual(items.map(p=>p.aspect),['landscape','portrait','']);
 assert.doesNotMatch(serializeHandoff(rows,5000).block,/red bicycle|sunset by the river|black cat/);
 let display=raw;
 for(const file of ['regex-imessage-native','regex-social-story-weibo']){
  const rule=require('../'+file+'.json').find(r=>/^\/<(?:s-)?video/.test(r.findRegex));
  display=display.replace(new RegExp(rule.findRegex.slice(1,-3),'gi'),rule.replaceString);
 }
 assert.doesNotMatch(display,/<(?:s-)?video|red bicycle|sunset by the river/);
 assert.match(display,/自行车铃响/);assert.match(display,/河边日落/);
 const cover=items[1];
 for(const prompt of ['orange sky above a river','']){
  await photos.savePrompt('a',{...cover,sourcePrompt:cover.prompt,sourceDescription:cover.description,prompt,replacePrompt:true});
  const patched=photoSources(await photos.withPrompts('a',rows));
  assert.equal(patched[1].prompt,prompt);assert.equal(patched[2].prompt,'a black cat');
 }
 assert.equal(prepareVisual({type:'video',text:'窗边',coverPrompt:'cat at the window'}).fields.prompt,'cat at the window');
 assert.equal(prepareVisual({type:'photo',text:'场景未说明'}).fields,undefined);
 assert.equal(prepareVisual({type:'photo',text:'场景未说明',fields:{prompt:'English prompt'}}).fields.prompt,'');
 assert.equal(prepareVisual({type:'photo',text:'a wooden bridge over a lake'}).fields.prompt,'a wooden bridge over a lake');
 assert.equal(prepareVisual({type:'s-video',text:'只有背景音乐和车窗的声音'}).fields,undefined);
});
