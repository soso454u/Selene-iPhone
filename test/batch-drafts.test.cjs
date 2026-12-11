const {test}=require('node:test');
const assert=require('node:assert/strict');
const {BatchDrafts,draftPreview,applyDraftLife}=require('../src/batch-drafts.cjs');
const {lineage,before}=require('../src/domain.cjs');
const {parseLifeSuggestions}=require('../src/life-story.cjs');
const {lifeItems}=require('../src/life-data.cjs');
function fixture(){const rows=new Map();return {readMeta:async key=>structuredClone(rows.get(key)),updateMeta:async(key,update)=>{const next=update(rows.get(key));if(next!==undefined)rows.set(key,structuredClone(next));return next!==undefined;}};}
test('completed replies survive story edits, closed dialogs, reloads and other chat scopes',async()=>{
 const ledger=fixture(),first=new BatchDrafts(ledger);
 const draft={id:'d1',scope:'chat-a',tail:'old-story',created:1,plan:{actor:{id:'a',name:'甲'}},raw:'完整生成内容，不随正文变化删除',items:[{id:'one',section:'notes',title:'便签',description:'内容'}],savedIds:[]};
 await first.put('chat-a',draft);
 const reload=new BatchDrafts(ledger);
 assert.equal((await reload.get('chat-a','d1')).raw,draft.raw);
 assert.equal(await reload.get('chat-b','d1'),null);
 assert.deepEqual(await reload.list('chat-b'),[]);
 assert.equal(draftPreview({...await reload.get('chat-a','d1'),changed:true}).items.length,1);
 await reload.markSaved('chat-a','d1',['one']);
 assert.equal(draftPreview(await reload.get('chat-a','d1')).items.length,0);
 assert.equal((await reload.get('chat-a','d1')).raw,draft.raw);
 await reload.put('chat-a',{...draft,id:'d2',created:2,error:'格式错误',items:[],raw:'格式错误的原始回复也保留'});
 assert.equal((await reload.list('chat-a')).length,2);
 assert.match((await reload.get('chat-a','d2')).raw,/也保留/);
});
test('recovered old-branch life content saves as manual reference, keeps existing rows and is idempotent',()=>{
 const old=lineage([{mes:'我们约好周五一起去海边看日落。',name:'甲'}]);
 const source={floor:1,anchor:before(old),text:'我们约好周五一起去海边看日落。'};
 const candidates=parseLifeSuggestions(JSON.stringify({items:[{kind:'wishlist',floor:1,quote:source.text,title:'一起看海'}]}),[source]).items;
 const latest=lineage([{mes:'我们留在家里看电影。',name:'甲'}]);
 const saved=applyDraftLife(null,candidates,{trail:latest,stamp:100,rpTime:'周五',draftId:'draft1'});
 const row=lifeItems(saved.life,'wishlist',latest)[0];
 assert.equal(row.title,'一起看海');assert.equal(row.referenceOnly,true);assert(!row.link);
 assert.match(row.note,/先前剧情/);
 assert.equal(applyDraftLife(saved.life,candidates,{trail:latest,stamp:101,rpTime:'周五',draftId:'draft1'}).added,0);
 const unchanged=applyDraftLife(null,candidates,{trail:old,stamp:100,rpTime:'周五',draftId:'draft1'});
 assert.deepEqual(lifeItems(unchanged.life,'wishlist',old)[0].link.anchor,source.anchor);
});
