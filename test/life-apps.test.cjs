const test = require('node:test');
const assert = require('node:assert/strict');
const { PLAYER, active, lineage, before, threadKey } = require('../src/domain.cjs');
const { moneyCents, walletParts, walletSummary } = require('../src/wallet.cjs');
const { EventIndex } = require('../src/event-index.cjs');
const { cleanLife, lifeItems, mutateLife, mergeLife, manualWeather } = require('../src/life-data.cjs');
const { storyWeather, resolveWeather } = require('../src/story-weather.cjs');
const { normalizeDate, storyDate, countdownSummary } = require('../src/countdown.cjs');
const { phoneSettings } = require('../src/context.cjs');
const { homeBoard } = require('../src/home-board.cjs');
const { portablePrefs, stateHashes, backupState, mergeBackupData } = require('../src/portable.cjs');

test('wallet arithmetic uses cents, only explicit recipients and settled card states', () => {
    const people=[{id:PLAYER,name:'林遥',aliases:['小林']},{id:'a',name:'甲'},{id:'b',name:'乙'}];
    const base={kind:'message',id:'m',participants:[PLAYER,'a'],audience:[PLAYER,'a'],speakerId:'a',speaker:'甲',thread:threadKey([PLAYER,'a'])};
    const row=(id,fields,extra={})=>{
        const source={...base,...extra,id,payload:{components:[{type:'pay',fields,text:'备注'}]}};
        return {...source,wallet:walletParts(source)};
    };
    const records=[
        row('settled',{amount:'0.10',state:'已收款'}),
        row('settled2',{amount:'0.20',state:'已到账'}),
        row('pending',{amount:'9.99',state:'待领取'}),
        row('unknown',{state:'已领取'}),
        row('returned',{amount:'5.00',state:'已退还'}),
        row('out',{amount:'0.07',state:'已收款',to:'甲'},{speakerId:PLAYER}),
        row('group-own',{amount:'3.00',state:'已领取'},{participants:[PLAYER,'a','b'],speakerId:PLAYER}),
        row('group-user',{amount:'0.10',state:'已领取',to:'小林'},{participants:[PLAYER,'a','b']}),
        row('group-other',{amount:'9999',state:'已收款',to:'乙'},{participants:[PLAYER,'a','b']}),
        row('group-unspecified',{amount:'9999',state:'已收款'},{participants:[PLAYER,'a','b']}),
        row('private-others',{amount:'9999',state:'已收款'},{participants:['a','b']}),
        row('not-visible',{amount:'9999',state:'已收款'},{audience:['a']}),
        row('bad',{amount:'3e2',state:'已收款'}),
    ];
    const wallet=walletSummary(records,people);
    assert.equal(wallet.entries.length,9);
    assert.deepEqual([wallet.income,wallet.expense,wallet.net,wallet.pendingCount,wallet.unknownCount],[40,7,33,1,3]);
    for (const bad of ['-1','1.001','1e5','USD 1','1000000000',null,{},true]) assert.equal(moneyCents(bad),null);
    assert.equal(moneyCents('￥ 12.3'),1230);
});

test('wallet index uses sparse projections and handles revisions, deletions, echoes and branch filters', async () => {
    const base={scope:'s',origin:'phone',kind:'message',anchor:{length:0,key:'root'},participants:[PLAYER,'a'],audience:[PLAYER,'a'],names:['玩家','甲'],speakerId:'a',speaker:'甲',thread:threadKey([PLAYER,'a']),stamp:1,text:'hello'};
    const money={...base,id:'money',payload:{components:[{type:'pay',fields:{amount:'100.10',state:'待收款'},text:'test'}],large:'x'.repeat(10000)},editHistory:['large']};
    const normal={...base,id:'normal'};
    const other={...money,id:'branch',anchor:{length:1,key:'other'}};
    const echo={...money,id:'echo',echoOf:'money'};
    let scans=0,revision='1';
    const manager=new EventIndex({ eventRevision:async()=>revision,query:async(_,o)=>{scans++;return {revision,rows:[money,normal,other,echo].map(o.project)};} });
    const index=await manager.load('s'),accept=row=>active(row,{hashes:['root']});
    assert.equal(index.moneyRows.size,2);
    assert.deepEqual(index.walletRows(accept).map(row=>row.id),['money']);
    assert.equal(index.rows.get('money').payload,undefined);
    assert.equal(index.rows.get('normal').wallet,undefined);
    assert.equal(index.rows.get('money').editHistory,undefined);
    const edited={...money,payload:{components:[{type:'pay',fields:{amount:'2.00',state:'已收款'}}]}};
    manager.apply([edited],[{scope:'s',previous:'1',revision:revision='2'}]);
    assert.equal((await manager.load('s')).walletRows(accept)[0].wallet[0].amount,200);
    manager.apply([{...edited,deleted:true}],[{scope:'s',previous:'2',revision:revision='3'}]);
    assert.deepEqual((await manager.load('s')).walletRows(accept),[]);
    assert.equal(scans,1);
});

const options=(id,anchor={length:0,key:'root'})=>({id,stamp:123,rpTime:'2026年12月9日',anchor});
const addWish=(life,id,title)=>mutateLife(life,{kind:'wishlist',operation:'add',item:{title,note:''}},options(id));
test('life records edit individually, preserve toggles, sanitize imported data and retain tombstones', () => {
    let life=addWish(null,'a','看日落');
    life=addWish(life,'b','一起吃饭');
    life=mutateLife(life,{kind:'wishlist',operation:'toggle',id:'a',done:true},options('unused'));
    life=mutateLife(life,{kind:'wishlist',operation:'edit',id:'a',item:{title:'一起看日落',note:'海边'}},options('unused'));
    assert.equal(life.wishlist.a.done,true);
    assert.equal(life.wishlist.b.title,'一起吃饭');
    const older=life;
    life=mutateLife(life,{kind:'wishlist',operation:'delete',id:'a'},options('unused'));
    assert.deepEqual(lifeItems(mergeLife(life,older,true),'wishlist').map(x=>x.id),['b']);
    assert.throws(()=>mutateLife(life,{kind:'wishlist',operation:'toggle',id:'a',done:false},options('unused')),/已移除/);
    assert.deepEqual(cleanLife(JSON.parse('{"wishlist":{"__proto__":{"title":"hi"},"bad id":{"title":"hi"},"valid":{"title":"x","done":"true"}}}')).wishlist,{valid:{stamp:0,rpTime:'',title:'x',note:'',done:false}});
    assert.throws(()=>mutateLife(life,{kind:'orders',operation:'add',item:{title:'票',category:'ticket',status:'待使用',amount:'1e2'}},options('o')),/金额/);
    life=mutateLife(life,{kind:'orders',operation:'add',item:{title:'票',category:'ticket',status:'待使用',amount:'38.20'}},options('o'));
    assert.equal(life.orders.o.amount,3820);
    assert.throws(()=>mutateLife(life,{kind:'orders',operation:'edit',id:'o',item:{title:'票',category:'other',status:'待使用',amount:'1'}},options('x')),/类型/);
});

test('portable life records merge independent edits and tombstones, without transferring unrelated prefs', () => {
    const baseLife=addWish(null,'a','愿望');
    const base={prefs:{life:baseLife},events:[],photos:[]};
    const baseHashes=stateHashes(backupState(base));
    const local={...base,prefs:{life:mutateLife(baseLife,{kind:'wishlist',operation:'delete',id:'a'},options('x'))}};
    const remote={...base,prefs:{life:addWish(baseLife,'b','远端记录'),secret:'ignore'}};
    const merged=mergeBackupData(local,remote,baseHashes);
    assert.deepEqual(lifeItems(merged.prefs.life,'wishlist').map(x=>x.id),['b']);
    assert.equal(merged.prefs.life.wishlist.a.deleted,true);
    assert.equal(portablePrefs(remote.prefs).secret,undefined);
    const order=mutateLife(merged.prefs.life,{kind:'orders',operation:'add',item:{title:'快递',category:'express',status:'待取件',amount:''}},options('parcel'));
    assert.equal(order.orders.parcel.amount,null);
});

test('weather uses structured current scenes, explicit fields, exclusions, edits and branch-local manual override', () => {
    const settings=phoneSettings();
    const line='2026/12/09 周三 18:20 | 城南书店 | 甲、林遥 | 小雨 18°C';
    const first={mes:line+'\n<content>两人坐在书店。</content>',name:'甲'};
    const chat=[first,{mes:'<think>天气：暴雨</think><content>她说：“明天是晴天。”</content><side_story>天气：雪</side_story>'}];
    assert.deepEqual(storyWeather(chat,settings),{location:'城南书店',condition:'小雨',temp:'18°C',date:'2026年12月9日',time:'18:20',source:'场景栏'});
    const trail=lineage(chat);
    let life=mutateLife(null,{kind:'weather',operation:'save',item:{location:'海边',condition:'晴',temp:'21°C'}},options('x',before(trail)));
    assert.equal(resolveWeather(life,trail,chat,settings).location,'海边');
    chat.push({mes:'<content>当前地点：山间\n天气：多云\n温度：-3℃</content>'});
    const appended=lineage(chat);
    assert.equal(manualWeather(life,appended).location,'海边');
    life=mutateLife(life,{kind:'weather',operation:'reset'},options('x',before(appended)));
    assert.equal(resolveWeather(life,appended,chat,settings).temp,'-3°C');
    chat.splice(1,2,{mes:'<content>地点：新城</content>'});
    const branch=lineage(chat);
    assert.equal(manualWeather(life,branch),null);
    assert.equal(resolveWeather(life,branch,chat,settings).location,'新城');
    assert.equal(resolveWeather(life,branch,chat,settings).condition,'');
    first.mes='<think>'+line+'</think><content>正文未明确天气</content>';
    assert.equal(storyWeather([first],settings),null);
    assert.equal(storyWeather([first],{...settings,storyTags:'novel'}),null);
});

test('countdown uses validated calendar dates and never assumes a missing story year', () => {
    assert.equal(normalizeDate('2024-02-29'),'2024-02-29');
    for(const bad of ['2026-02-29','1900-02-29','2026-04-31','2026-13-01','0000-01-01','2026-5-2']) assert.equal(normalizeDate(bad),'');
    assert.equal(storyDate('12月9日 10:00'),'');
    assert.equal(storyDate('2026年12月9日 10:00'),'2026-12-09');
    assert.equal(countdownSummary('2026-12-10','story','2026年12月9日').days,1);
    assert.equal(countdownSummary('2026-12-08','story','2026年12月9日').days,-1);
    assert.equal(countdownSummary('2026-12-09','story','2026年12月9日').days,0);
    assert.equal(countdownSummary('2026-12-09','story','12月9日').main,'日期未知');
    assert.equal(countdownSummary('2026-12-10','device','1901年1月1日',new Date(2026,11,9,23,45)).days,1);
    assert.equal(countdownSummary('2024-03-01','story','2024年2月28日').days,2);
});

test('new apps migrate onto the second saved desktop page with no changes to existing placements', () => {
    const legacy=[['album','music','redbook','douyin','weibo','x','forum','notifications'],['imagegen','debug','characterPhone'],['messages','contacts','moments','settings']];
    const home=phoneSettings({homeLayout:legacy,homeWidgets:[{id:'count',type:'countdown',targetDate:'2026-12-09',dateMode:'device',page:0,size:'small'}]});
    assert.deepEqual(home.homeLayout[0],legacy[0]); assert.deepEqual(home.homeLayout[2],legacy[2]);
    assert.deepEqual(home.homeLayout[1],[...legacy[1],'wallet','wishlist','orders','weather']);
    assert.equal(home.homeWidgets[0].dateMode,'device');
    const board=homeBoard(home);
    assert.ok(board.pages.flat().includes('widget:count'));
    assert.deepEqual(phoneSettings(home).homeLayout,home.homeLayout);
});
