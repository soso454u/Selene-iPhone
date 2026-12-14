(function (root) {
  'use strict';
  const {items,choices}=root.RoulettePlayers;
  const {roster,portrait,button,colors,esc,roles}=root.RouletteSeats;
  const {table,modelSeat}=root.RouletteTable;
  const num=n=>Math.max(0,Math.trunc(Number(n)||0));
  const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${items[k][2]}"/></svg>`;

  function create({container,getRecord,onSaveRecord}) {
    container.classList.add('dr-host');
    container.innerHTML=`<section class="dr">
      <header></header>
      <div class="dr-stage"><canvas aria-label="星盘，拖动旋转，双指或滚轮缩放"></canvas>
        <div class="dr-stamp"></div>${button('reset','⟲ 复位','dr-reset')}
      </div>
      <div class="dr-panel"></div>
      <div class="dr-sheet" hidden></div>
    </section>`;
    const el=container.querySelector('.dr'), find=s=>el.querySelector(s);
    const panel=find('.dr-panel'), sheet=find('.dr-sheet'), stamp=find('.dr-stamp');
    const scene=root.rouletteScene(find('.dr-stage'),select);
    let bridge=root.rouletteChar?.(), setup=roster(bridge), game, target, serial=0;
    let timer,timeout,request,deferred,remark,dead=false,overlay='',item='',notice='';
    const human=()=>game?.current()?.kind==='human' && !game.handoff;
    const paused=()=>dead || document.hidden || !!overlay;
    const player=id=>game.seats.find(s=>s.id===id);
    el.addEventListener('error',e=>{if(e.target.tagName==='IMG') e.target.remove();},true);

    function menu() {
      const rec=getRecord();
      el.classList.add('dr-home');
      find('header').innerHTML=`<span>☾　${num(rec.wins)} 胜 · ${num(rec.games)} 局</span>${button('help','玩法')}`;
      stamp.innerHTML='<b>恶魔轮盘</b><small>✧　E C L I P S E　✧</small>';
      panel.innerHTML=setup.menu();
      scene.update({seats:setup.seats().map((_,i)=>({color:colors[i]})),hot:false,pulse:0});
    }
    function start() {
      if (setup.seats().some(modelSeat) && !bridge?.valid()) {
        leave(); return show('stale');
      }
      el.classList.remove('dr-home');
      game=table(setup.seats(),'local-'+(++serial));
      remark=null; item=''; notice=''; target='s1';
      render();
    }
    function select(i) {
      if (!human() || paused() || !game.view.players[i]?.alive || 's'+i===game.current().id) return;
      target='s'+i; render();
    }
    function seat(p,i) {
      const active=game.view.currentSeatId===p.id;
      const selected=human() && target===p.id;
      const role=game.local.has(p.id)?'本地接管':roles[p.kind];
      const flag=active?'行动':selected?'目标':p.skipTurns?'锁定':'';
      const status=p.alive?'♥'.repeat(p.health)+'♡'.repeat(p.maxHealth-p.health)+(p.skipTurns?' ⊘':''):'出局';
      return button('seat'+i,`${portrait(game.seats[i])}<span>${esc(p.name)}</span><b>${status}</b>
        <small>${flag||role}</small>`,'dr-seat'+(selected?' active':'')+(active?' turn':''),!p.alive);
    }
    function feedback() {
      const last=game.last;
      if (!last) return '<div class="dr-feed">选择目标，再揭印或使用道具。</div>';
      const talk=last.speech;
      return `<div class="dr-feed" aria-live="polite">
        ${portrait(player(last.from))}<div><span>${esc(last.text)}${last.repeat?' · 继续':''}</span>
        ${talk?'<q>'+esc(game.name(last.from)+(talk.to?' 对 '+game.name(talk.to):'')+'「'+talk.line+'」')+'</q>':''}
        ${notice?'<em>'+esc(notice)+'</em>':''}</div></div>`;
    }
    function controls() {
      const {players,winnerSeatId:winner}=game.view;
      if (winner) return `<div class="dr-result">${portrait(player(winner))}<strong>${esc(game.name(winner))} 获胜</strong></div>
        <div class="dr-row">${button('leave','重新组桌')}${button('start','再来一局','primary')}</div>`;
      const actor=game.current(),me=players.find(p=>p.id===actor.id);
      const bag=Object.keys(items).map(k=>button('item-'+k,`${icon(k)}<span>${items[k][0]} ${me.items[k]}</span>`,
        item===k?'active':'',!human()||!me.items[k])).join('');
      let row;
      if (!human()) {
        const state=request?'正在思考':game.watching()?'本地观战':modelSeat(actor) && (game.local.has(actor.id)||game.calls>=game.limit)?'本地接管':'正在行动';
        row=`<span>${esc(actor.name)} · ${state}</span>${request?button('auto','此席本地接管'):''}`;
      } else if (item) {
        const can=choices(game.view).some(a=>a.item===item && (!a.targetSeatId || a.targetSeatId===target));
        row=button('cancel','取消')+button('use',can?'使用'+items[item][0]:'暂不可用','primary',!can);
      } else row=button('self','对自己揭印')+button('other','对 '+esc(game.name(target))+' 揭印','primary');
      const aside=remark?'<div class="dr-tip">给 '+esc(game.name(remark.to))+' · '+esc(remark.line)+'</div>':'';
      return `${aside}<div class="dr-row dr-items">${bag}</div>${item?'<div class="dr-tip">'+items[item][1]+'</div>':''}
        <div class="dr-row ${human()?'':'dr-wait'}">${row}</div>`;
    }
    function render(reveal=false) {
      const {players,shotgun:s,you,winnerSeatId}=game.view;
      const actor=game.current();
      const title=winnerSeatId?'终局':notice?'本地接管 · '+actor.name:actor.name.slice(0,6)+' 行动';
      find('header').innerHTML=`<span>${esc(title)}</span>${human()&&!you.currentShell?button('say',remark?'改话':'搭话'):''}${button('log','记录')}${button('help','玩法')}${button('menu','换桌')}`;
      stamp.innerHTML=`<span class="dr-seals">余印　${s.remaining}　${'◆'.repeat(s.remaining)}${s.sawedOff?'　×2':''}</span>`+
        (you.currentShell?`<span class="dr-check">仅你可见 · ${you.currentShell==='live'?'蚀印':'空印'}</span>`:'');
      panel.innerHTML=`<div class="dr-seats ${players.length>=3?'compact':''}" style="--cols:${Math.min(3,players.length)}">${players.map(seat).join('')}</div>
        ${feedback()}${controls()}`;
      if (reveal) {
        const last=game.last;
        const fx=document.createElement('div');
        fx.className='dr-fx '+(last.damage?'hit':'');
        fx.innerHTML=last.item ? icon(last.item)+items[last.item][0] : last.damage?'蚀印　−'+last.damage:'空印';
        stamp.append(fx);
        find('.dr-feed').classList.add('reveal');
      }
      scene.update({hot:s.sawedOff, pulse:reveal?1:0,seats:players.map((p,i)=>({
        color:p.alive?colors[i]:'#364051',selected:human() && p.id===target,turn:p.id===(actor?.id || winnerSeatId),
        hit:reveal && p.id===game.last.to,
      }))});
      if (game.handoff) show('pass');
    }
    function apply(result,revision) {
      if (paused() || !game?.commit(result.action,revision,result)) return;
      remark=null; item=''; notice='';
      const {players,winnerSeatId}=game.view;
      if (!players.some(p=>p.id===target && p.alive && p.id!==game.current()?.id))
        target=players.find(p=>p.alive && p.id!==game.current()?.id)?.id;
      if (winnerSeatId) {
        const rec=getRecord();
        onSaveRecord({games:num(rec.games)+1,wins:num(rec.wins)+Number(winnerSeatId==='s0')});
      }
      render(true); schedule();
    }
    function stop() {
      clearTimeout(timer); clearTimeout(timeout); deferred=null;
      if (request) {request=null; bridge.cancel();}
    }
    function local(reason) {
      stop(); notice=game.current().name+' · '+reason+'，此席改为本地决策';
      game.takeover(notice); render(); schedule();
    }
    async function act() {
      if (paused() || !game?.current() || human() || request) return;
      const task=game.plan();
      if (!task.turn) return apply(task,task.revision);
      request=task; render();
      timeout=setTimeout(()=>local('请求超时'),30000);
      let result;
      try {
        result=task.resolve(await bridge.choose(task.actor,task.turn));
      } catch {
        if (request===task) local('未获得有效选择');
        return;
      }
      if (request!==task) return;
      request=null; clearTimeout(timeout);
      if (overlay) deferred={result,revision:task.revision};
      else apply(result,task.revision);
    }
    function schedule() {
      clearTimeout(timer);
      if (paused() || !game?.current() || game.handoff || human() || request) return;
      if (deferred) {
        const {result,revision}=deferred; deferred=null;
        if (!bridge.valid()) return local('聊天已切换');
        return apply(result,revision);
      }
      timer=setTimeout(act,game.watching()?700:game.last?.speech?1850:1120);
    }
    function show(which) {
      overlay=which; clearTimeout(timer); el.scrollTop=0;
      const edit=which.startsWith('edit'), pass=which==='pass';
      const title=which==='say'?'对 '+esc(game.name(remark?.to||target))+' 说':edit?'安排第 '+(Number(which.slice(-1))+1)+' 席':{log:'本局记录',help:'星盘规则',menu:'离开这桌？',resume:'角色行动已暂停',pass:'请传给下一位',stale:'酒馆聊天已变化'}[which];
      let html;
      if (which==='say') {
        html=`<label>语气<select class="dr-intent">${[['talk','闲聊'],['offer','提议合作'],['challenge','发起挑战']].map(([k,v])=>'<option value="'+k+'" '+(remark?.intent===k?'selected':'')+'>'+v+'</option>').join('')}</select></label>
          <label>公开发言<input maxlength="36" placeholder="想说的话，留空取消" value="${esc(remark?.line||'')}"></label>
          <p>随下一次行动说出，桌上所有人可见。模型席可在后续决策中读到，不会另发请求。</p>${button('ready','确认','primary')}`;
      } else if (which==='help') {
        html=`<p>每人 3 点生命，最后存活者获胜。只知道剩余印数。蚀印扣 1 点，空印无损。对自己揭出空印可再行动，否则交给下一席。用尽后星盘自动刷新。</p>
          <p>拖动星盘旋转，双指缩放。点席位或晶石选对手。点道具查看效果，使用后仍可行动。主位计入战绩，换桌不保留未结束的对局。</p>
          <p>同机真人轮流操作。角色和模型 NPC 按行动请求，连用道具时由本地策略续行，窥镜可追加一次私有决策。每局最多 18 次，超限或真人全部出局后本地继续。</p>
          ${Object.keys(items).map(k=>`<p><b>${items[k][0]}</b>　${items[k][1]}</p>`).join('')}`;
      } else if (which==='log') {
        html='<p>模型请求 '+game.calls+' / '+game.limit+' · 只记公开行动</p>'+game.history.slice().reverse().map(x=>'<p>'+esc(x)+'</p>').join('')+'<hr>'+game.view.players.map(p=>'<p>'+esc(p.name)+' · '+(Object.keys(items).filter(k=>p.items[k]).map(k=>items[k][0]+'×'+p.items[k]).join(' ')||'无道具')+'</p>').join('');
      } else if (edit) html=setup.editor(Number(which.slice(-1)));
      else if (pass) html=portrait(game.current())+'<p>'+esc(game.current().name)+'，确认由你操作后再继续。</p>';
      else if (which==='stale') html='席位已刷新，请重新选择本局角色。';
      else if (which==='menu') html='<p>本局进度会丢失，已结算的战绩保留。</p>'+button('leave','离开对局');
      else html='<p>请求已取消。继续会重新请求一次文字模型，也可改由本地 AI 完成此席。</p>'+button('auto','此席本地接管');
      sheet.classList.toggle('pass',pass);
      sheet.innerHTML=`<article><h3>${title}</h3><div>${html}</div>${button('close',pass?'我已接手':which==='resume'?'继续请求':'返回',edit?'':'primary')}</article>`;
      sheet.hidden=false;
      if (edit) setup.adjust(sheet);
    }
    function close() {
      sheet.hidden=true; sheet.replaceChildren(); overlay='';
    }
    function leave() {
      stop(); close(); game=null; remark=null;
      if (!bridge?.valid()) {bridge=root.rouletteChar?.(); setup=roster(bridge);}
      menu();
    }
    function visibility() {
      if (document.hidden) {
        if (request) {stop(); render(); show('resume');}
        else clearTimeout(timer);
      } else schedule();
    }
    sheet.onchange=e=>{if(e.target.matches('.dr-kind')) setup.adjust(sheet,true);};
    el.onclick=e=>{
      const id=e.target.closest('[data-dr]')?.dataset.dr;
      if (!id || document.hidden || dead || (overlay && !sheet.contains(e.target))) return;
      if (id==='leave') return leave();
      if (id==='auto' || id==='close') {
        const prior=overlay; close();
        if (id==='auto') return local('手动接管');
        if (prior==='pass') {game.pass(); render();}
        if (prior==='resume') game.retry();
        schedule(); return;
      }
      if (id==='reset') return scene.reset();
      if (id==='ready' && overlay==='say') {
        const line=sheet.querySelector('input').value.trim();
        remark=line?{line,to:remark?.to||target,intent:sheet.querySelector('select').value}:null;
        close(); return render();
      }
      if (id==='say' && human() && !game.view.you.currentShell) return show('say');
      if (['help','log','menu'].includes(id) || id.startsWith('edit')) return show(id);
      if (id==='start') return start();
      if (!game) {
        setup.configure(id,sheet); close(); return menu();
      }
      if (!human()) return;
      if (id.startsWith('seat')) return select(Number(id.slice(-1)));
      if (id==='cancel'||id.startsWith('item-')) {
        item=id==='cancel'||item===id.slice(5)?'':id.slice(5); return render();
      }
      const to=id==='self'?game.current().id:target;
      const action=choices(game.view).find(a=>id==='use'?a.item===item && (!a.targetSeatId || a.targetSeatId===to):
        ['other','self'].includes(id) && a.type==='shoot' && a.targetSeatId===to);
      apply({action,...remark},game.view.revision);
    };
    document.addEventListener('visibilitychange',visibility);
    menu();
    return {destroy(){
      dead=true; stop(); scene.destroy(); game=null;
      document.removeEventListener('visibilitychange',visibility);
      el.onclick=sheet.onchange=null; container.classList.remove('dr-host');
    }};
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['demon-roulette'] = {
    id: 'demon-roulette',
    name: '恶魔轮盘',
    badge: '3D',
    desc: '星盘对决 · 本地 AI / Char',
    gradient: 'linear-gradient(145deg,#34757d,#141932)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="8"/><path d="m12 4 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="currentColor"/></svg>',
    formatStat: rec => Number(rec?.games) ? (Number(rec.wins)||0)+' 胜 / '+Number(rec.games)+' 局' : '本地 AI · Char',
    create: create,
  };
})(window);
