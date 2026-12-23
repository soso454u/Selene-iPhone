const test=require('node:test');
const assert=require('node:assert/strict');
const {CallIsland}=require('../src/call-island.cjs');
function fixture(){
    class Node {
        constructor(){this.hidden=false;this.events={};this.classList={add(){},remove(){}};}
        append(){} setAttribute(){} remove(){} addEventListener(k,v){this.events[k]=v;} removeEventListener(k){delete this.events[k];}
    }
    let next=0;const timers=new Map(),actions=[],priority=[];
    const host={setTimeout(fn){timers.set(++next,fn);return next;},clearTimeout(id){timers.delete(id);}};
    const phone={host,doc:new Node(),visible:true,camera:new Node(),panel:new Node(),el:()=>new Node(),button:()=>new Node(),icon:()=>new Node(),musicIsland:{setCallActive:value=>priority.push(value)},action:(k,data)=>actions.push({k,data})};
    const state={scope:'s',trail:{tail:'a'},valid:()=>true};phone.state=state;
    return {phone,state,timers,actions,priority,island:new CallIsland(phone)};
}
test('call island gives call priority, accepts, ends once, and restores music',()=>{
    const f=fixture(),{island,state,timers,actions,priority}=f;
    assert.equal(island.start(state,{id:'a',name:'甲'},'incoming','短摘要'),true);
    assert.deepEqual(priority,[true]);assert.equal(timers.size,1);
    island.answer();assert.equal(island.session.phase,'active');assert.equal(timers.size,1);
    island.session.started=Date.now()-2000;island.finish();island.finish();
    assert.equal(timers.size,0);assert.deepEqual(priority,[true,false]);assert.equal(actions.length,1);
    assert.equal(actions[0].data.status,'已接听');assert.equal(actions[0].data.text,'短摘要');
});
test('call island times out only in valid scope; branch/hide/dispose cancel all timers',()=>{
    const f=fixture(),{island,phone,state,timers,actions}=f;
    island.start(state,{id:'a',name:'甲'},'incoming');island.session.started=Date.now()-31000;island.tick();
    assert.equal(actions[0].data.status,'未接听');assert.equal(timers.size,0);
    island.start(state,{id:'a',name:'甲'},'incoming');phone.state={...state,trail:{tail:'b'}};island.check();
    assert.equal(timers.size,0);assert.equal(actions.length,1);
    phone.state=state;island.start(state,{id:'a',name:'甲'},'outgoing');phone.doc.hidden=true;phone.doc.events.visibilitychange();assert.equal(timers.size,0);
    phone.doc.hidden=false;island.start(state,{id:'a',name:'甲'},'outgoing');island.dispose();assert.equal(timers.size,0);assert.equal(actions.length,1);
    assert.deepEqual(Object.keys(phone.doc.events),[]);
});
test('call island supports fullscreen start, minimize to island, and reopen',()=>{
    const f=fixture(),{island,state}=f;
    assert.equal(island.start(state,{id:'a',name:'甲'},'incoming','测试',{fullscreen:true}),true);
    assert.equal(island.full.hidden,false);
    assert.equal(island.card.hidden,true);
    island.closeFull();
    assert.equal(island.full.hidden,true);
    assert.equal(island.card.hidden,false);
    island.openFull();
    assert.equal(island.full.hidden,false);
    assert.equal(island.card.hidden,true);
    island.cancel();
    assert.equal(island.full.hidden,true);
});
