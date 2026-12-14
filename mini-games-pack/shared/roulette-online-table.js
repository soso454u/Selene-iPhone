// Public events and private per-seat projections from the authoritative server.
(function(root) {
  'use strict';
  const {mind,observe,remember,speak,freshLine}=root.RouletteMinds;
  const {choices,strategy,prompt,decode,items}=root.RoulettePlayers;
  const limit=18,modelSeat=p=>p.kind==='char'||p.kind==='smart-npc';
  function onlineTable(client) {
    const minds=new Map(),local=new Set(),history=['联机星盘已连接'];
    let view,seats=[],last=null,lastEvent=-1,lastSpeech=0,calls=client.session.calls||0,queried='';
    const seed=id=>Array.from(id).reduce((n,c)=>(n*33+c.charCodeAt(0))>>>0,5381);
    function mindFor(id){if(!minds.has(id))minds.set(id,mind(id,seed(id)));return minds.get(id);}
    function describe(events) {
      const result=[];
      for(const {type,actorSeatId:who,data:d} of events){
        if(type==='shot')result.push(name(who)+' → '+name(d.targetSeatId)+' · '+(d.damage?'蚀印 −'+d.damage:'空印')+(!d.targetAlive?' · 出局':''));
        if(type==='item-used')result.push(name(who)+' 使用'+items[d.item][0]+(d.targetSeatId?' → '+name(d.targetSeatId):''));
        if(type==='turn-skipped')result.push(name(who)+' 跳过');
        if(type==='shells-loaded')result.push('星盘刷新');
      }return result.join(' · ');
    }
    function log(text){if(!text)return;history.push(text);if(history.length>80)history.shift();}
    function sync() {
      const raw=client.primaryState;if(!raw)return false;
      seats=raw.players.map(p=>{
        const localSeat=client.session.controlled?.[p.id];
        if(localSeat)return {...p,key:localSeat.key,bio:localSeat.bio,avatar:localSeat.avatar};
        return p.id===client.session.seatId?{...p,avatar:client.session.mainAvatar}:p;
      });
      view={...raw,events:undefined};
      if(raw.phase==='lobby')return true;
      const events=raw.events.filter(e=>e.id>lastEvent&&['shot','item-used','turn-skipped','shells-loaded'].includes(e.type));
      lastEvent=raw.events.at(-1)?.id||lastEvent;
      const speeches=(raw.roomSpeech||[]).filter(s=>s.id>lastSpeech);
      if(speeches.length)lastSpeech=speeches.at(-1).id;
      for(const speech of speeches){log(name(speech.from)+(speech.to?' 对 '+name(speech.to):'')+'「'+speech.line+'」');}

      for(const p of raw.players)if((events.length||speeches.length)&&client.controls(p.id)&&p.alive&&p.kind!=='human')observe(mindFor(p.id),events,speeches.at(-1));
      for(const event of events)log(describe([event]));
      let index=events.length-1;
      while(index>=0&&!['shot','item-used'].includes(events[index].type))index--;
      if(index>=0){
        const recent=events.slice(index);
        const outcome=recent[0].data,actor=recent[0].actorSeatId;
        const speech=speeches.find(s=>s.revision===raw.revision)||null;
        last={from:actor,to:outcome.targetSeatId,item:outcome.item,damage:outcome.damage,
          text:describe(recent),speech,repeat:recent[0].type==='shot'&&outcome.targetSeatId===actor&&!outcome.damage};
      }
      return true;
    }
    const current=()=>seats.find(p=>p.id===view?.currentSeatId)||null;
    const name=id=>seats.find(p=>p.id===id)?.name||view?.players.find(p=>p.id===id)?.name||'';
    function plan() {
      const actor=current();if(!actor||actor.kind==='human'||!client.controls(actor.id))return null;
      const state=client.state(actor.id),self=mindFor(actor.id);if(!state)return null;
      const opts=choices(state),revision=state.revision,key=state.you.currentShell?'inspection':'open';
      if(modelSeat(actor)&&(local.has(actor.id)===false)&&calls<limit&&(!queried||(key==='inspection'&&queried==='open'))){
        client.session.calls=++calls;client.save();queried=key;if(calls===limit)log('本机模型请求已达上限，此后使用本地策略');
        return {actor,revision,turn:prompt(state,opts,self),resolve:raw=>decode(raw,opts)};
      }
      const action=strategy(state,self),speech=actor.kind==='npc'?speak(self,state,action):null;
      return {actor,revision,action,...speech};
    }
    return {
      get view(){return view;},get last(){return last;},
      get calls(){return calls;},get limit(){return limit;},get local(){return local;},
      get seats(){return seats;},history,current,name,sync,plan,
      watching(){return false;},waitingRemote(){return current()&&!client.controls(current().id);},
      canControl(id){return client.controls(id);},isMain(id){return id===client.session.seatId;},
      async commit(action,revision,reply={}){
        const actor=current();if(!actor||!client.controls(actor.id))return false;
        const state=client.state(actor.id);if(!action||state?.revision!==revision||state.phase!=='playing')return false;
        const to=state.players.find(p=>p.alive&&p.id!==actor.id&&p.id===reply.to)?.id;
        // A dropped acknowledgement must never trigger a second automated move.
        if(actor.kind!=='human'){
          client.session.pendingAI=revision;
          await client.save();
          if(!client.connected||client.state(actor.id)?.revision!==revision)throw Error('等待重新同步');
        }
        const line=actor.kind==='human'?reply.line:freshLine(mindFor(actor.id),reply.line,(state.roomSpeech||[]).slice(-6).map(s=>s.line));
        await client.act(actor.id,action,revision,!state.you.currentShell&&line?{line,to,intent:reply.intent}:null);
        if(actor.kind!=='human'){delete client.session.pendingAI;client.save();}
        if(actor.kind!=='human'&&!state.you.currentShell)remember(mindFor(actor.id),{...reply,line});
        if(action.type==='shoot'||view.currentSeatId!==actor.id)queried='';return true;
      },
      takeover(reason){local.add(current().id);log(reason);},retry(){queried='';},
    };
  }
  root.RouletteOnlineTable={onlineTable};
})(window);
