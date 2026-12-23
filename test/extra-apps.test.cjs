const {test}=require('node:test');
const assert=require('node:assert/strict');
const {phoneSettings}=require('../src/context.cjs');
const {homeBoard,boardPatch,moveTile}=require('../src/home-board.cjs');
const {lineage,before,PLAYER}=require('../src/domain.cjs');
const {EXTRA_APPS,extraItems,saveExtraList,mergeExtra,fortuneDate}=require('../src/extra-data.cjs');
const {portablePrefs,mergeBackupData}=require('../src/portable.cjs');
const {batchPlan,parseBatch}=require('../src/batch-phone.cjs');
const trail=lineage([{mes:'今天是2030年1月2日。',name:'角色',is_user:false}]);
const options={trail,anchor:before(trail),rpTime:'2030年1月2日 20:00',now:100};
test('extension opt-in retains existing desktop, names, widgets and skin-aware dragging',()=>{
 const old=phoneSettings({homeNames:{album:'照片'},homeIcons:{album:'https://example.com/icon.png'},homeWidgets:[{id:'memo',type:'note',text:'已有内容'}]});
 const enabled=phoneSettings({...old,extraApps:true});
 assert.deepEqual(enabled.homeLayout[0],old.homeLayout[0]);
 assert.deepEqual(enabled.homeLayout[2],old.homeLayout[2]);
 assert.deepEqual(enabled.homeLayout[1].filter(key=>!EXTRA_APPS.includes(key)),old.homeLayout[1]);
 assert.deepEqual(enabled.homeWidgets,old.homeWidgets);
 assert.deepEqual(enabled.homeIcons,old.homeIcons);
 assert.equal(enabled.homeNames.album,'照片');
 assert.equal(old.notifyBanner,false); assert.equal(old.extraApps,false);
 assert.deepEqual(enabled.homeLayout[1].slice(0,EXTRA_APPS.length),EXTRA_APPS);
 const disabled=phoneSettings({...enabled,extraApps:false});
 assert.deepEqual(homeBoard(disabled),homeBoard(old));
 const board=homeBoard(disabled),moved=moveTile(board,'album',0,'music');
 const saved=phoneSettings({...disabled,...boardPatch(moved,disabled.homeWidgets,disabled)});
 assert(EXTRA_APPS.every(key=>saved.homeLayout.flat().includes(key)));
 for(const skin of ['default','obsidian','journal','jelly','handheld']){
  const settings=phoneSettings({...enabled,skin});
  const keys=homeBoard(settings).pages.flat();
  assert(EXTRA_APPS.every(key=>keys.includes(key)));
  assert.equal(new Set(keys).size,keys.length);
 }
});
test('reading notes skips unrelated extension records', () => {
    const extra = {
        notes: { note: { text: '今晚见', anchor: options.anchor } },
        get highlights() { assert.fail('notes must not scan highlights'); },
    };
    assert.deepEqual(extraItems(extra, 'notes', trail).map(row => row.text), ['今晚见']);
});
test('extension records follow branch, reject stale hidden IDs, keep tombstones and portable data',()=>{
 const saved=saveExtraList(null,'notes',[{id:'n1',author:'角色',text:'热牛奶在冰箱里'}],options);
 assert.equal(extraItems(saved,'notes',trail).length,1);
 const alternate=lineage([{mes:'另一条剧情',name:'角色',is_user:false}]);
 assert.equal(extraItems(saved,'notes',alternate).length,0);
 assert.throws(()=>saveExtraList(saved,'notes',[{id:'n1',text:'覆盖'}],{...options,trail:alternate}),/其他剧情分支/);
 const removed=saveExtraList(saved,'notes',[],options);
 assert.equal(extraItems(mergeExtra(removed,saved,true),'notes',trail).length,0);
 assert.deepEqual(portablePrefs({extra:saved,life:{},seen:{a:1}}).extra,saved);
 const backup={events:[],prefs:{extra:removed}};
 const restored=mergeBackupData(backup,{events:[],prefs:{extra:saved}}, {},true);
 assert.equal(extraItems(restored.prefs.extra,'notes',trail).length,0);
 assert.throws(()=>saveExtraList(null,'notes',Array.from({length:41},(_,i)=>({id:'n'+i,text:'x'})),options),/上限/);
});
test('daily fortune uses the civil RP date; generated extras keep reviewed batch protocol',()=>{
 assert.equal(fortuneDate('2030年1月2日 清晨 08:00'),fortuneDate('2030-01-02 晚上 23:00'));
 const people=[{id:PLAYER,name:'玩家'},{id:'actor',name:'角色'}];
 const plan=batchPlan({actor:'actor',sections:['notes','radar'],publicFacts:'角色在图书馆，手机电量为0%。'},people);
 const items=parseBatch(JSON.stringify({extra:{notes:[{author:'角色',text:'我在图书馆'}],radar:[{name:'角色',location:'图书馆',battery:0}]}}),plan,[],people,['玩家']);
 assert.equal(items.length,2);assert.equal(items[1].extra.battery,0);
 assert.throws(()=>parseBatch(JSON.stringify({extra:{notes:[{author:'玩家',text:'代写'}]}}),plan,[],people,['玩家']),/角色无效/);
 assert.throws(()=>parseBatch(JSON.stringify({extra:{hotsearch:[]}}),plan,[],people,['玩家']),/未选/);
 const ordinary=batchPlan({actor:'actor',sections:['moments'],publicFacts:'公开内容'},people);
 assert.throws(()=>parseBatch(JSON.stringify({social:[],extra:{notes:[]}}),ordinary,[],people,['玩家']),/未选/);
});

test('five extra apps share short explicit story queue with life records and reject stale sources',()=>{
 const {extraNoteText}=require('../src/extra-data.cjs');
 const {mutateLife,lifeNoteText,queueLifeNote,pendingLifeNotes,serializeLifeNotes,mergeLife}=require('../src/life-data.cjs');
 const {handoffs}=require('../src/domain.cjs');
 const raws={notes:{author:'角色',text:'冰箱贴'.repeat(150)},sleep:{target:'角色',type:'warning',time:'02:00',note:'早点睡'},hotsearch:{title:'校园热搜',summary:'消息'.repeat(200),comments:[{nickname:'路人',text:'不应进入正文的热评'}]},radar:{name:'角色',location:'图书馆',status:'读书',battery:25},highlights:{speaker:'角色',text:'私密收藏'.repeat(150),kind:'manual'}};
 let extra,life;
 for(const [kind,row] of Object.entries(raws)){
  extra=saveExtraList(extra,kind,[{id:kind+'1',...row}],options);
  const summary=extraNoteText(extra,kind,kind+'1',trail);
  assert(summary.length>0&&summary.length<=100);
  life=queueLifeNote(life,{operation:'add',kind,id:kind+'1',summary},{...options,id:'life-summary:'+kind,audience:['玩家'],now:Object.keys(raws).indexOf(kind),extra});
 }
 life=mutateLife(life,{kind:'wishlist',operation:'add',item:{title:'一起看海'}},{...options,id:'wish1',stamp:110});
 life=queueLifeNote(life,{operation:'add',kind:'wishlist',id:'wish1',summary:lifeNoteText(life,'wishlist','wish1',trail)},{...options,id:'life-summary:wish1',audience:['玩家'],now:10,extra});
 assert.equal(pendingLifeNotes(life,trail,extra).length,6);
 const sent=serializeLifeNotes(life,trail,'batch',extra);
 assert(sent.block.length<=600&&sent.ids.length<=3&&sent.ids.length>0);
 assert.doesNotMatch(sent.block,/不应进入正文的热评/);
 assert(handoffs(sent.block)[0].events.every(e=>e.知情范围.length===1&&e.知情范围[0]==='玩家'));
 const next=lineage([{mes:'今天是2030年1月2日。',name:'角色',is_user:false},{mes:'继续\n'+sent.block,name:'玩家',is_user:true}]);
 assert.equal(pendingLifeNotes(life,next,extra).length,6-sent.ids.length);
 const changed=saveExtraList(extra,'notes',[{id:'notes1',author:'角色',text:'已改内容'}],options);
 assert.equal(pendingLifeNotes(life,trail,changed).length,5);
 const deleted=saveExtraList(extra,'highlights',[],options);
 assert.equal(pendingLifeNotes(life,trail,deleted).length,5);
 assert.equal(pendingLifeNotes(life,lineage([{mes:'另一条剧情',name:'角色'}]),extra).length,0);
 const cleared=queueLifeNote(life,{operation:'clear'},{trail,extra});
 assert.equal(pendingLifeNotes(mergeLife(life,cleared),trail,extra).length,0);
 assert.throws(()=>queueLifeNote(life,{operation:'add',kind:'notes',id:'notes1',summary:'过期摘要'},{...options,id:'life-summary:stale',audience:['玩家'],now:30,extra}),/重新打开再选/);
});

test('extra story handoff honors global pause, feature switch and sends once in manual mode',async()=>{
 const {Sync}=require('../src/sync.cjs');
 const {queueLifeNote}=require('../src/life-data.cjs');
 const {extraNoteText}=require('../src/extra-data.cjs');
 const {handoffs}=require('../src/domain.cjs');
 const chat=[{mes:'今天是2030年1月2日。',name:'角色',is_user:false}];
 const extra=saveExtraList(null,'notes',[{id:'n1',author:'角色',text:'牛奶在冰箱'}],options);
 const life=queueLifeNote(null,{operation:'add',kind:'notes',id:'n1',summary:extraNoteText(extra,'notes','n1',trail)},{...options,id:'life-summary:extra',audience:['玩家'],now:1,extra});
 const ledger={readMeta:async()=>({life,extra}),query:async()=>({rows:[]})};
 const state={scope:'s',chat,context:{saveChat:async()=>{}},settings:{sync:'pause',lifeSync:true,extraApps:true,syncChars:5200}};
 const sync=new Sync({ledger,getState:()=>state,onError:assert.fail,onChange(){}});
 const send=async()=>{sync.begin('normal');chat.push({mes:'继续',name:'玩家',is_user:true});await sync.sent(chat.length-1);return handoffs(chat.at(-1).mes);};
 assert.equal((await send()).length,0);state.settings.sync='off';assert.equal((await send()).length,0);
 state.settings.sync='manual';state.settings.extraApps=false;assert.equal((await send()).length,0);
 state.settings.extraApps=true;state.settings.lifeSync=false;assert.equal((await send()).length,0);
 state.settings.lifeSync=true;const sent=await send();assert.equal(sent.length,1);assert.equal(sent[0].events[0].id,'life-summary:extra');
 assert.equal((await send()).length,0);
});
