const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const {createGame}=require('../demon-roulette/core.cjs');
const window={};
for(const key of ['minds','players','table']) {
    runInNewContext(readFileSync(require.resolve('../mini-games-pack/shared/roulette-'+key+'.js'),'utf8'),{window});
}
const {mind,observe,remember,perspective}=window.RouletteMinds;
const {strategy,prompt,choices}=window.RoulettePlayers;
function fixture(kinds=['human','char','smart-npc']) {
    let authority;
    window.RouletteCore={createGame:options=>authority=createGame({...options,rng:()=>.34})};
    const seats=kinds.map((kind,i)=>({id:'s'+i,kind,name:'角色'+i}));
    const table=window.RouletteTable.table(seats,'local');
    return {authority,table};
}
function reveal(table,to) {
    return table.commit({type:'shoot',targetSeatId:to},table.view.revision);
}
test('same total, different hidden composition: identical projection, prompt and choice',()=>{
    const {authority}=fixture();
    authority.state.shotgun.chamber=['blank','live','live'];
    const a=authority.projectState('s0');
    authority.state.shotgun.chamber=['live','blank','blank'];
    const b=authority.projectState('s0');
    assert.deepEqual(a,b);
    assert.deepEqual(prompt(a,choices(a)),prompt(b,choices(b)));
    assert.deepEqual(strategy(a),strategy(b));
    assert(!JSON.stringify(a).match(/"(live|blank|chamber)"/));
});
test('inspection affects only its owner and cannot enter the table feed or a different model request',()=>{
    const {table,authority}=fixture();
    authority.player('s1').items.glass=1;
    authority.state.shotgun.chamber=['blank','live','blank'];
    reveal(table,'s2');
    const a=table.plan();
    const chosen=a.resolve({choice:a.turn.可选.find(c=>c.行动==='窥镜').choice,want:'私下打算',line:'先看看。'});
    assert(table.commit(chosen.action,a.revision,chosen));
    assert(!table.commit(chosen.action,a.revision,chosen));
    const checked=table.plan();
    assert.equal(checked.turn.私有查验,'蚀印');
    assert.equal(checked.turn.个人视角.私人打算,'私下打算');
    assert.equal(table.view.you.currentShell,null);
    const reply=checked.resolve({choice:0,line:'查验秘密',mood:'绝密心情'});
    table.commit(reply.action,checked.revision,reply);
    assert.equal(table.last.speech,null);
    const b=table.plan();
    assert.equal(b.turn.私有查验,'未知');
    assert.equal(b.turn.你,'s2');
    assert.doesNotMatch(JSON.stringify([b.turn,table.history,table.last]),/私下打算|查验秘密|绝密心情/);
    assert.match(JSON.stringify(b.turn),/先看看/);
    reveal(table,'s1'); reveal(table,'s2');
    assert.doesNotMatch(JSON.stringify(table.plan().turn),/查验秘密|绝密心情/);
});
test('one failing model seat does not switch off its neighbours and retries are capped',()=>{
    const {table}=fixture();
    reveal(table,'s1');
    assert(table.plan().turn);
    table.takeover('本席暂停');
    assert(!table.plan().turn);
    reveal(table,'s0');
    assert(table.plan().turn);
    for(let i=0;i<30;i++){table.retry();table.plan();}
    assert.equal(table.calls,18);
    assert(table.plan().action);
});
test('local human versus NPC has one controllable human seat and keeps AI inspection off the board',()=>{
    const {table,authority}=fixture(['human','npc']);
    authority.player('s0').items.glass=1;
    table.commit({type:'use-item',item:'glass'},table.view.revision);
    assert.ok(table.view.you.currentShell);
    reveal(table,'s1');
    assert.equal(table.canControl('s0'),true);
    assert.equal(table.canControl('s1'),false);
    assert.equal(table.isMain('s0'),true);
    assert.equal(table.isMain('s1'),false);
    assert.equal(table.view.you.seatId,'s0');
    assert.equal(table.waitingRemote(),false);
});
test('social appraisal changes real target choices, without sharing minds or preferring the human',()=>{
    const {authority}=fixture(['npc','npc','npc','human']);
    const state=authority.projectState('s0');
    const t={warmth:.9,reactivity:.8,drive:.4,voice:.9,curiosity:.4,care:.8};
    for(const item of Object.keys(state.players[0].items)) state.players[0].items[item]=0;
    const m=mind('s0',12);
    Object.assign(m.t,t);
    const first=strategy(state,m).targetSeatId;
    observe(m,[],{from:first,to:'s0',line:'我们试试合作。',intent:'offer'});
    assert.notEqual(strategy(state,m).targetSeatId,first);
    const prior=m.stress;
    observe(m,[{type:'shot',actorSeatId:first,data:{targetSeatId:'s0',damage:1}}]);
    assert(m.stress>prior);
    assert.equal(strategy(state,m).targetSeatId,first);
    const quiet=mind('s2',19);
    quiet.t.reactivity=.1;
    observe(quiet,[{type:'shot',actorSeatId:first,data:{targetSeatId:'s2',damage:1}}]);
    assert(quiet.stress<m.stress);
    remember(m,{want:'另有打算',priority:'explore'});
    assert(m.t.curiosity>t.curiosity);
    assert.doesNotMatch(JSON.stringify(perspective(quiet)),/另有打算/);
});
test('handoff cannot reuse previous input and never passes a private view to another human',()=>{
    const {table,authority}=fixture(['human','human']);
    authority.player('s0').items.glass=1;
    table.commit({type:'use-item',item:'glass'},table.view.revision);
    assert.ok(table.view.you.currentShell);
    reveal(table,'s1');
    assert.equal(table.handoff,true);
    assert.equal(table.view.you.currentShell,null);
    assert.equal(reveal(table,'s0'),false);
    table.pass();
    assert.equal(table.view.you.seatId,'s1');
    assert.equal(table.view.you.currentShell,null);
    assert(reveal(table,'s0'));
});

test('a private perspective keeps direct invitations and encounters separate from general chatter',()=>{
    const card=mind('s1',17),other=mind('s2',73);
    card.t.warmth=.9;
    for(const m of [card,other]){
        observe(m,[],{from:'s0',to:'s1',intent:'offer',line:'还按原计划吗？'});
        observe(m,[{type:'shot',actorSeatId:'s0',data:{targetSeatId:'s1',damage:1}}]);
    }
    const a=perspective(card,true),b=perspective(other,false);
    assert.equal(a.刚才对我说.来自,'s0');
    assert.equal(a.上次交手.此前有合作意向,true);
    assert.equal(a.即兴参考,undefined);
    assert.equal(b.刚才对我说,undefined);
    assert.equal(b.上次交手,undefined);
    assert.ok(b.即兴参考.length);
    assert.notDeepEqual(b.即兴参考,perspective(card,false).即兴参考);
    observe(card,[{type:'shot',actorSeatId:'s1',data:{targetSeatId:'s0',damage:0}}]);
    assert.equal(perspective(card,true).刚才对我说,undefined);
});

test('model echo suppression retains actions, original human lines and individual memory',()=>{
    const {table}=fixture();
    const play=(targetSeatId,line)=>table.commit({type:'shoot',targetSeatId},table.view.revision,{line});
    assert(play('s1','你又来？'));
    assert(play('s2','你 又 来！'));
    assert.equal(table.last.speech,null);
    assert(play('s1','让我想想。'));
    assert.equal(table.last.speech.line,'让我想想。');
    assert(play('s1','你又来？'));
    assert.equal(table.last.speech.line,'你又来？');
    assert.equal(table.plan().turn.个人视角.上次开口,undefined);
    assert(play('s0','我不接。'));
    assert.equal(table.plan().turn.个人视角.上次开口,'让我想想。');
});
