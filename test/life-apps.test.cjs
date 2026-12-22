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

test('new app layout organizes the desktop once while retaining widgets and the Dock', () => {
    const legacy=[['album','music','redbook','douyin','weibo','x','forum','notifications'],['imagegen','debug','characterPhone'],['messages','contacts','moments','settings']];
    const home=phoneSettings({homeLayout:legacy,homeWidgets:[{id:'count',type:'countdown',targetDate:'2026-12-09',dateMode:'device',page:0,size:'small'}]});
    assert.deepEqual(home.homeLayout[0],require('../src/home-layout.cjs').PRIMARY_APPS); assert.deepEqual(home.homeLayout[2],legacy[2]);
    assert.deepEqual(home.homeLayout[1],require('../src/home-layout.cjs').SECONDARY_APPS.filter(key=>!['notes','fortune','sleep','hotsearch','radar','highlights','calendar'].includes(key)));
    assert.equal(home.homeWidgets[0].dateMode,'device');
    const board=homeBoard(home);
    assert.ok(board.pages.flat().includes('widget:count'));
    assert.deepEqual(phoneSettings(home).homeLayout,home.homeLayout);
});

const { lifeStorySources, lifeStoryMessages, parseLifeSuggestions, knownSuggestion, importLifeSuggestions }=require('../src/life-story.cjs');
const { wishRef, wishCountdown }=require('../src/life-data.cjs');

const wishQuote='顾砚卿与林遥约好2027年1月3日一起去看电影。';
const orderQuote='林遥已经支付38.20元购买两张电影票，等待使用。';
const sourceRows=()=>[
    {name:'甲',is_user:false,mes:'<think>隐藏思考</think><content>'+wishQuote+'\n'+orderQuote+'</content><CACHE_MEMORY>秘密历史</CACHE_MEMORY><side_story>未发生订单</side_story>'},
    {name:'玩家',is_user:true,mes:'我答应了。<think>不要读我</think>'},
    {name:'系统',is_system:true,mes:'系统内容'},
];
const lifeModel=(items)=>JSON.stringify({items});
const wishSuggestion={kind:'wishlist',floor:1,quote:wishQuote,title:'看电影',note:'两人约定',targetDate:'2027-01-03'};
const orderSuggestion={kind:'orders',floor:1,quote:orderQuote,title:'电影票',category:'ticket',status:'待使用',detail:'两张',amount:'38.20'};

test('life extraction uses only bounded eligible current body and requires exact evidence, amount and complete date',()=>{
    const chat=sourceRows(), trail=lineage(chat), settings=phoneSettings({excludeTags:''});
    const sources=lifeStorySources(chat,trail,settings);
    assert.deepEqual(sources.map(row=>row.floor),[1,2]);
    const payload=JSON.stringify(lifeStoryMessages(sources,'all'));
    for(const banned of ['隐藏思考','秘密历史','未发生订单','不要读我','系统内容']) assert.ok(!payload.includes(banned));
    const result=parseLifeSuggestions(lifeModel([wishSuggestion,orderSuggestion,{...wishSuggestion,title:'不存在',quote:'原文里没有写过的内容'},{...wishSuggestion,title:'未知日期',targetDate:'2027-01-04'},{...orderSuggestion,title:'错误金额',amount:'99'}]),sources);
    assert.equal(result.rejected,1);assert.equal(result.items[0].item.targetDate,'2027-01-03');
    assert.equal(result.items[1].item.amount,'38.20');assert.equal(result.items[2].item.targetDate,'');assert.equal(result.items[3].item.amount,'');
    assert.equal(parseLifeSuggestions(lifeModel([orderSuggestion]),sources,'wishlist').items.length,0);
    assert.throws(()=>parseLifeSuggestions(lifeModel(Array(9).fill(wishSuggestion)),sources),/无效/);
    const bounded=Array.from({length:30},(_,i)=>({is_user:true,mes:'x'.repeat(4000)+i}));
    const tailSources=lifeStorySources(bounded,lineage(bounded),settings);
    assert.ok(tailSources.length<=8 && tailSources.reduce((sum,row)=>sum+row.text.length,0)<=12000);
    assert.equal(tailSources.at(-1).floor,30);
});

test('confirmed story links are branch-specific, idempotent, persist on edits and tombstones, and preserve manual records',()=>{
    const chat=sourceRows(),trail=lineage(chat),sources=lifeStorySources(chat,trail,phoneSettings());
    const suggestions=parseLifeSuggestions(lifeModel([wishSuggestion,orderSuggestion]),sources).items;
    const manual=addWish(null,'manual','手动心愿');
    const {life,added}=importLifeSuggestions(manual,suggestions,{trail,stamp:123,rpTime:'2026年12月9日'});
    assert.equal(added,2);assert.equal(lifeItems(life,'wishlist',trail).length,2);
    assert.equal(importLifeSuggestions(life,suggestions,{trail,stamp:234,rpTime:''}).added,0);
    assert.equal(knownSuggestion(life,{...suggestions[0],id:'different',link:{...suggestions[0].link,title:'另外的标题'}}),true);
    const branch=lineage([{...chat[0],mes:'<content>不同剧情。</content>'},...chat.slice(1)]);
    assert.deepEqual(lifeItems(life,'wishlist',branch).map(row=>row.id),['manual']);
    assert.throws(()=>importLifeSuggestions(manual,suggestions,{trail:branch,stamp:123}),/剧情已变化/);
    const id=suggestions[0].id;
    assert.throws(()=>mutateLife(life,{kind:'wishlist',operation:'delete',id},{...options('x'),trail:branch}),/移除/);
    const edited=mutateLife(life,{kind:'wishlist',operation:'edit',id,item:{title:'约会',note:'改',targetDate:'2027-01-05'}},{...options('x'),trail});
    assert.deepEqual(edited.wishlist[id].link,suggestions[0].link);
    const deleted=mutateLife(edited,{kind:'wishlist',operation:'delete',id},{...options('x'),trail});
    assert.equal(knownSuggestion(deleted,suggestions[0]),true);
    assert.equal(mergeLife(life,deleted,true).wishlist[id].deleted,true);
    assert.ok(mergeLife(life,deleted,true).wishlist[id].link);
    assert.equal(importLifeSuggestions(deleted,suggestions,{trail,stamp:234}).added,0);
    assert.deepEqual(cleanLife(portablePrefs({life:edited}).life),edited);
});

test('linked countdown updates from the current wish and never exposes the title in another chat or divergent branch',()=>{
    const chat=sourceRows(),trail=lineage(chat);
    const [suggestion]=parseLifeSuggestions(lifeModel([wishSuggestion]),lifeStorySources(chat,trail,phoneSettings())).items;
    const {life}=importLifeSuggestions(null,[suggestion],{trail,stamp:123});
    const scope='test:chat1',ref=wishRef(scope,suggestion.id);
    const widget=phoneSettings({homeWidgets:[{id:'w',type:'countdown',title:'不能泄露的标题',targetDate:'2027-01-03',wishRef:ref}]}).homeWidgets[0];
    assert.equal(widget.title,'');assert.equal(widget.targetDate,'');assert.deepEqual(widget.wishRef,ref);
    const state={scope,trail,life,rpTime:'2027年1月1日'};
    assert.equal(wishCountdown(widget,state).main,'还剩 2 天');assert.equal(wishCountdown(widget,state).title,'看电影');
    assert.equal(wishCountdown(widget,{...state,scope:'test:chat2'}).title,'共同清单');
    assert.equal(wishCountdown(widget,{...state,trail:lineage([{mes:'另一个分支'}])}).main,'暂不可用');
    const updated=mutateLife(life,{kind:'wishlist',operation:'edit',id:suggestion.id,item:{title:'新的约定',targetDate:'2027-01-06'}},{...options('x'),trail});
    assert.equal(wishCountdown(widget,{...state,life:updated}).main,'还剩 5 天');
    const done=mutateLife(updated,{kind:'wishlist',operation:'toggle',id:suggestion.id,done:true},{...options('x'),trail});
    assert.equal(wishCountdown(widget,{...state,life:done}).main,'已完成');
    const deleted=mutateLife(done,{kind:'wishlist',operation:'delete',id:suggestion.id},{...options('x'),trail});
    assert.equal(wishCountdown(widget,{...state,life:deleted}).main,'暂不可用');
});

test('life app views render distinct layouts and expose opt-in preview, selective import and linked widget actions',async()=>{
    const { LIFE_VIEWS,weatherKind }=require('../src/life-apps.cjs');
    const chat=sourceRows(),trail=lineage(chat),sources=lifeStorySources(chat,trail,phoneSettings());
    const result=parseLifeSuggestions(lifeModel([wishSuggestion,orderSuggestion]),sources);
    const state={scope:'mock-scope',trail,life:importLifeSuggestions(null,result.items,{trail,stamp:1}).life,rpTime:'2027年1月1日',weather:{location:'书店',condition:'小雨',temp:'18°C',source:'场景栏'},wallet:{entries:[],income:0,expense:0,net:0,pendingCount:0,unknownCount:0}};
    const calls=[];
    const p={
        state,settings:phoneSettings(),feedTabs:new Map(),content:{scrollTop:0},
        el(tag,cls,...children){return {tag,cls:cls||'',children:children.filter(x=>x!=null),attrs:{},append(...nodes){this.children.push(...nodes.filter(x=>x!=null));},setAttribute(k,v){this.attrs[k]=v;},get textContent(){return this._text??this.children.map(child=>typeof child==='object'?child.textContent??'':String(child)).join('');},set textContent(text){this._text=text;}};},
        button(label,click,cls,name){const node=this.el('button',cls,label);node.click=click;node.attrs['aria-label']=name;return node;},
        icon(name){return this.el('svg','icon-'+name);},
        iconButton(icon,label,cb){return this.button('',cb,'icon-button',label);},
        input(type,value){const node=this.el('input','');node.type=type;node.value=value;node.checked=type==='checkbox'?!!value:false;return node;},
        select(choices,value){const node=this.el('select','');node.value=value;return node;},
        heading(title,caption,controls){return this.el('header','',title,controls);},
        small(value){return this.el('small','small',value);},
        dialog(title,body){this.pop=this.el('dialog','',title,body);},
        closeDialog(){this.pop=null;},render(){},navigate(){},
        async action(name,data){calls.push({name,data});return name==='lifeSuggest'?{...result,id:'preview'}:true;}
    };
    const find=(root,predicate)=>{
        if (!root||typeof root!=='object')return null;
        if (predicate(root))return root;
        for (const child of root.children||[]){const found=find(child,predicate);if(found)return found;}
        return null;
    };
    const named=(root,name)=>find(root,node=>node.attrs?.['aria-label']===name||node.tag==='button'&&node.textContent===name);
    for(const [key,cls] of [['wallet','life-wallet-hero'],['wishlist','life-wish-hero'],['orders','life-receipt'],['weather','weather-hero']]){
        const view=LIFE_VIEWS[key](p,state);
        assert.ok(find(view,node=>node.cls?.split(' ').includes(cls)),key);
    }
    assert.equal(weatherKind('暴雨'),'rain');assert.equal(weatherKind('雷阵雨'),'storm');assert.equal(weatherKind('未知'),'unknown');
    const view=LIFE_VIEWS.wishlist(p,state);
    await named(view,'添加倒计时').click();
    assert.deepEqual(calls.at(-1),{name:'lifeWidget',data:{scope:state.scope,tail:trail.tail,id:result.items[0].id}});
    named(view,'从近期剧情提取生活记录').click();
    assert.equal(calls.filter(x=>x.name==='lifeSuggest').length,0);
    const select=find(p.pop,node=>node.tag==='select');select.value='all';
    await named(p.pop,'读取近期剧情（AI）').click();
    const submit=named(p.pop,'保存所选记录');
    assert.equal(submit.disabled,true);
    const option=named(p.pop,'选择 看电影');option.checked=true;option.onchange();
    assert.equal(submit.disabled,false);
    await submit.click();
    assert.deepEqual(calls.at(-1),{name:'lifeImport',data:{scope:state.scope,tail:trail.tail,preview:'preview',ids:[result.items[0].id]}});
    assert.equal(p.pop,null);
});

const { lifeNoteText, pendingLifeNotes, queueLifeNote, serializeLifeNotes, anonymousIdentity }=require('../src/life-data.cjs');
const { handoffs, stripHandoff, makeEvent }=require('../src/domain.cjs');
const { Sync, pendingSyncEvents }=require('../src/sync.cjs');
test('private and anonymous diaries survive backup; identity is independent and persistent',()=>{
    const trail=lineage([]),opts={...options('d'),trail};
    let life=mutateLife(null,{kind:'diary',operation:'add',item:{title:'晚安',body:'秘密日记',mode:'private',mood:'想念'}},opts);
    assert.equal(life.identity,null);
    life=mutateLife(life,{kind:'diary',operation:'add',item:{title:'心事',body:'匿名内容',mode:'anonymous',mood:'开心'}},{...opts,id:'anonpost'});
    assert.match(life.identity.name,/^匿名·[A-Z0-9]{6}$/);
    assert.equal(anonymousIdentity('a').id,anonymousIdentity('a').id);
    assert.notEqual(anonymousIdentity('a').id,anonymousIdentity('b').id);
    assert.deepEqual(portablePrefs({life}).life,life);
    assert.deepEqual(mergeLife(null,life).identity,life.identity);
    assert.equal(lifeItems(life,'diary',trail).length,2);
    assert.equal(pendingLifeNotes(life,trail).length,0);
});
test('life notes are explicit, branch-safe, bounded, editable and cancelable',()=>{
    const chat=[{name:'甲',mes:'一段故事'}],trail=lineage(chat);
    let life=null;
    const add=(id,title,body)=>mutateLife(life,{kind:'diary',operation:'add',item:{title,body,mode:'private'}},{...options(id,before(trail)),trail});
    for(let i=0;i<5;i++){
        const id='d'+i;life=add(id,'标题'+i,'秘密'.repeat(200)+'</phone_events>');
        const summary=lifeNoteText(life,'diary',id,trail);
        assert.ok(summary.length<=100);assert.doesNotMatch(summary,/<|>/);
        life=queueLifeNote(life,{operation:'add',kind:'diary',id,summary},{id:'life-summary:'+i,anchor:before(trail),trail,audience:['玩家','甲'],now:i});
    }
    const sent=serializeLifeNotes(life,trail,'batch');
    assert.ok(sent.block.length<=600&&sent.ids.length>0&&sent.ids.length<=3);
    assert.equal(handoffs(sent.block)[0].events.length,sent.ids.length);
    assert.equal(stripHandoff(sent.block),'');
    assert.doesNotMatch(sent.block,/秘密秘密秘密秘密秘密秘密秘密秘密秘密秘密秘密秘密秘密秘密秘密秘密秘密秘密秘密秘密秘密秘密秘密秘密秘密秘密秘密秘密/);
    chat.push({name:'玩家',is_user:true,mes:'继续\n\n'+sent.block});
    assert.equal(pendingLifeNotes(life,lineage(chat)).length,5-sent.ids.length);
    const branch=lineage([{name:'甲',mes:'其他剧情'}]);
    assert.equal(pendingLifeNotes(life,branch).length,0);
    const original=lineage(chat.slice(0,1));
    const deleted=mutateLife(life,{kind:'diary',operation:'delete',id:'d0'},{...options('x'),trail:original});
    assert.equal(pendingLifeNotes(deleted,original).length,4);
    const cleared=queueLifeNote(deleted,{operation:'clear'},{trail:original});
    assert.equal(pendingLifeNotes(mergeLife(life,cleared),original).length,0); // source and pending tombstones both survive merge
    assert.equal(pendingLifeNotes(cleared,original).length,0);
});
test('explicit life handoff sends once in manual mode; pause and off hold it, anonymous interactions never sync',async()=>{
    const chat=[{name:'甲',mes:'前情'}],trail=lineage(chat);
    let life=addWish(null,'a','一起看海');
    life=queueLifeNote(life,{operation:'add',kind:'wishlist',id:'a',summary:lifeNoteText(life,'wishlist','a',trail)},{id:'life-summary:1',anchor:before(trail),trail,audience:['玩家'],now:1});
    const anon=makeEvent('s',trail,{kind:'comment',speakerId:'anon:testing',participants:['anon:testing'],audience:[PLAYER],thread:'treehole',text:'匿名评论'},[],{sync:true});
    const ledger={
        readMeta:async()=>({life}),
        query:async(_,o)=>({rows:[anon].filter(o.accept||(()=>true))}),
        get:async()=>anon,
        write:async()=>{},
    };
    const state={scope:'s',chat,context:{saveChat:async()=>{}},settings:{sync:'pause',lifeSync:true,syncChars:5200}};
    const sync=new Sync({ledger,getState:()=>state,onError:assert.fail,onChange(){}});
    const send=async()=>{sync.begin('normal');chat.push({name:'玩家',is_user:true,mes:'继续'});await sync.sent(chat.length-1);return handoffs(chat.at(-1).mes);};
    assert.equal((await send()).length,0);state.settings.sync='off';assert.equal((await send()).length,0);
    state.settings.sync='manual';state.settings.lifeSync=false;assert.equal((await send()).length,0);
    state.settings.lifeSync=true;const blocks=await send();assert.equal(blocks.length,1);assert.equal(blocks[0].events[0].id,'life-summary:1');
    assert.equal((await send()).length,0);
    assert.deepEqual(await pendingSyncEvents(ledger,'s',lineage(chat)),[]);
});
test('call and anonymous social projections reuse sparse indexes without raw payload',async()=>{
    const trail=lineage([]),base={scope:'s',anchor:before(trail),stamp:1,origin:'phone',participants:[PLAYER,'a'],audience:[PLAYER,'a'],speakerId:'a',speaker:'甲',names:['玩家','甲'],text:'正文',thread:'chat'};
    const call={...base,id:'call',kind:'call',payload:{components:[{type:'call',fields:{state:'已接听',type:'incoming',sec:'20'}}],large:'x'.repeat(10000)}};
    const comment={...base,id:'c',kind:'comment',thread:'treehole',target:'post',text:'匿名评论'};
    const rows=[call,comment,{...call,id:'hidden',deleted:true}];
    const ledger={eventRevision:async()=>1,query:async(_,o)=>({revision:1,rows:rows.map(o.project)})};
    const index=await new EventIndex(ledger).load('s');
    assert.deepEqual(index.callRows(row=>active(row,trail)).map(row=>row.id),['call']);
    assert.equal(index.rows.get('call').payload,undefined);
    assert.equal(index.rows.get('call').calls[0].sec,'20');
    assert.deepEqual(index.related('target',new Set(['post']),row=>row.thread==='treehole'),['c']);
    assert.equal(index.rows.get('c').text,'匿名评论');
});
