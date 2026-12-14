// Session authority. Only a human projection reaches the board. Speech and
// relationships are not rule events and cannot influence the random source.
(function(root) {
  'use strict';
  const {mind,observe,remember,speak} = root.RouletteMinds;
  const {choices,strategy,prompt,decode,items} = root.RoulettePlayers;
  const limit=18;
  const modelSeat=p=>p.kind==='char'||p.kind==='smart-npc';
  function table(seats,id) {
    const game=root.RouletteCore.createGame({id,maxSeats:seats.length,seats,rng:Math.random});
    game.start();
    const minds=new Map(seats.map((s,i)=>[s.id,mind(s.id,(Date.now()+i*104729+id.length*919)>>>0)]));
    const local=new Set();
    const history=['星盘开启'];
    let viewer=seats[0].id, calls=0, queried='', lastLine='', lastEvent=game.projectState(viewer).events.at(-1).id;
    let view, handoff=false, last=null;
    function refresh() {
      const raw=game.projectState(viewer);
      const turn=raw.players.find(p=>p.id===raw.currentSeatId);
      handoff=turn?.kind==='human' && turn.id!==viewer;
      view={...raw,events:undefined,you:{seatId:viewer,currentShell:!handoff && turn?.id===viewer?raw.you.currentShell:null}};
    }
    refresh();
    const current=()=>seats.find(p=>p.id===view.currentSeatId);
    const name=id=>seats.find(p=>p.id===id)?.name || '';
    const watching=()=>!view.players.some(p=>p.kind==='human' && p.alive);
    const automated=p=>local.has(p.id)||watching()||calls>=limit;
    function log(text) {history.push(text); if (history.length>80) history.shift();}
    function describe(events) {
      const result=[];
      for(const {type,actorSeatId:who,data:d} of events) {
        if(type==='shot') result.push(name(who)+' → '+name(d.targetSeatId)+' · '+(d.damage?'蚀印 −'+d.damage:'空印')+(!d.targetAlive?' · 出局':''));
        if(type==='item-used') result.push(name(who)+' 使用'+items[d.item][0]+(d.targetSeatId?' → '+name(d.targetSeatId):''));
        if(type==='turn-skipped') result.push(name(who)+' 跳过');
        if(type==='shells-loaded') result.push('星盘刷新');
      }
      return result.join(' · ');
    }
    function commit(action,revision,reply={}) {
      if (!action || view.revision!==revision || view.phase!=='playing' || handoff) return false;
      const actor=current(), self=minds.get(actor.id);
      const privateTurn=game.projectState(actor.id).you.currentShell;
      game.applyAction(actor.id,action);
      // Explicitly whitelist public outcomes, even for the screen owner's turn.
      const events=game.projectState(viewer).events.filter(e=>e.id>lastEvent && ['shot','item-used','turn-skipped','shells-loaded'].includes(e.type));
      lastEvent=events.at(-1).id;
      let speech=null;
      const repeated=reply.line===lastLine || self.spoken.has(reply.line) || history.slice(-10).some(s=>s.includes('「'+reply.line+'」'));
      if (!privateTurn && reply.line && (actor.kind==='human' || !repeated)) {
        const recipient=view.players.find(p=>p.id===reply.to && p.alive && p.id!==actor.id);
        speech={from:actor.id,to:recipient?.id,line:reply.line,intent:reply.intent};
        lastLine=reply.line;
        log(actor.name+(recipient?' 对 '+recipient.name:'')+'「'+reply.line+'」');
      }
      // A response based on an inspection may select an action, but no text
      // from that response is retained or shared, even through later prompts.
      if (!privateTurn && actor.kind!=='human') remember(self,{...reply,line:speech?.line});
      for(const p of view.players) if (p.alive && p.kind!=='human') observe(minds.get(p.id),events,speech);
      const outcome=events[0].data;
      last={from:actor.id,to:action.targetSeatId,item:action.item,damage:outcome.damage,
        text:describe(events),speech,repeat:action.type==='shoot' && action.targetSeatId===actor.id && !outcome.damage};
      log(last.text);
      refresh();
      if (actor.id!==view.currentSeatId || action.type==='shoot') queried='';
      return true;
    }
    function plan() {
      const actor=current();
      if (!actor || actor.kind==='human') return;
      const state=game.projectState(actor.id), self=minds.get(actor.id);
      const opts=choices(state), revision=state.revision;
      // One model decision per sequence, then local continuation. Inspection
      // permits one extra private decision because the available evidence changed.
      const key=state.you.currentShell?'inspection':'open';
      if (modelSeat(actor) && !automated(actor) && (!queried || (key==='inspection' && queried==='open'))) {
        calls++; queried=key;
        if (calls===limit) log('本局模型请求已达上限，此后使用本地策略');
        return {actor,revision,turn:prompt(state,opts,self),resolve:raw=>decode(raw,opts)};
      }
      const action=strategy(state,self);
      const speech=actor.kind==='npc'?speak(self,state,action):null;
      return {actor,revision,action,...speech};
    }
    return {
      get view(){return view;},get last(){return last;},get handoff(){return handoff;},
      get calls(){return calls;},get limit(){return limit;},get local(){return local;},
      seats,history,current,name,watching,plan,commit,
      canControl(id){return !handoff&&id===viewer;},isMain(id){return id===seats[0].id;},waitingRemote(){return false;},
      pass(){if(handoff){viewer=current().id;refresh();}},
      takeover(reason){local.add(current().id); log(reason);},
      retry(){queried='';},
    };
  }
  root.RouletteTable={table,modelSeat,limit};
})(window);
