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
 assert.deepEqual(enabled.homeLayout.slice(0,old.homeLayout.length),old.homeLayout);
 assert.deepEqual(enabled.homeWidgets,old.homeWidgets);
 assert.deepEqual(enabled.homeIcons,old.homeIcons);
 assert.equal(enabled.homeNames.album,'照片');
 assert.equal(old.notifyBanner,false); assert.equal(old.extraApps,false);
 assert.deepEqual(enabled.homeLayout.at(-1),EXTRA_APPS);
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
