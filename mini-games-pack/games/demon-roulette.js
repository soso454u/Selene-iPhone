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
      <div class="dr-stage"><canvas aria-label="牌桌，拖动旋转，双指或滚轮缩放"></canvas>
        <div class="dr-stamp"></div>${button('overhead','俯视','dr-overhead')}${button('reset','⟲ 复位','dr-reset')}
      </div>
      <div class="dr-panel"></div>
      <div class="dr-sheet" hidden></div>
    </section>`;
    const el=container.querySelector('.dr'), find=s=>el.querySelector(s);
    const panel=find('.dr-panel'), sheet=find('.dr-sheet'), stamp=find('.dr-stamp');
    let shownEvent=null;
    const scene=root.rouletteScene(find('.dr-stage'),select);
    let bridge=root.rouletteChar?.(), setup=roster(bridge), game, target, serial=0;
    let timer,timeout,request,deferred,remark,dead=false,overlay='',item='',notice='';
    let mode='local',onlineGame=false,submitting=false,recorded='';
    let hallTimer,hallPage=1,hallEpoch=0;
    const online=root.RouletteOnline.create({storage:localStorage,onChange:onlineChanged,onInfo:text=>{
      const label=find('.dr-service-info');if(label)label.textContent=text;
      const retry=find('.dr-retry');if(retry)retry.hidden=!online.retryable;
      const tools=find('.dr-public-tools');if(tools)tools.hidden=!online.publicLobby;
      if((online.maintenance||!online.publicLobby)&&['hall','no-match'].includes(overlay))close();
      for(const button of panel.querySelectorAll('[data-dr="online-create"],[data-dr="online-join"],.dr-public-tools button'))
        button.disabled=online.maintenance;
    }});
    const human=()=>game?.current()?.kind==='human' && game.canControl(game.current().id) && !submitting && (!onlineGame||online.connected);
    const pendingAI=()=>onlineGame&&game?.view?.revision===online.session?.pendingAI&&game?.current()?.kind!=='human';
    const paused=()=>onlineGame&&(!online.connected||pendingAI()) || dead || document.hidden || !!overlay;
    const player=id=>game.seats.find(s=>s.id===id);
    el.addEventListener('error',e=>{if(e.target.tagName==='IMG') e.target.remove();},true);

    function menu() {
      const rec=getRecord();
      el.classList.add('dr-home');
      find('header').innerHTML=`<span>☾　${num(rec.wins)} 胜 · ${num(rec.games)} 局</span>${button('help','玩法')}`;
      stamp.innerHTML='<b>恶魔轮盘</b><small>✧　E C L I P S E　✧</small>';
      panel.innerHTML=modeTabs()+(mode==='local'?setup.menu():onlineMenu());
      const preview=mode==='local'?setup.seats():online.primaryState?.players||[];
      shownEvent=null;
      scene.update({seats:preview.map((_,i)=>({color:colors[i]})),hot:false,pulse:0});
    }
    function modeTabs() {
      return `<div class="dr-row dr-modes">${button('mode-local','本地对局',mode==='local'?'active':'')}${button('mode-online','在线联机',mode==='online'?'active':'')}</div>`;
    }
    function serverModes(){
      const official=online.config.official;
      return `<div class="dr-row dr-modes">${button('server-official','官方公共服',official?'active':'')}${button('server-custom','自建服务器',official?'':'active')}</div>
        <div class="dr-service-info" role="status">${esc(online.info||(official?'正在查询官方服务…':'填写自己的服务器地址和访问口令'))}</div>
        <div class="dr-retry" ${online.retryable?'':'hidden'}>${button('server-retry','重新检测')}</div>`;
    }
    function onlineForm() {
      const config=online.config,locked=!!online.session;
      if(config.official)return locked?'':`<div class="dr-online-config"><label>桌上称呼<input class="dr-player-name" maxlength="32" value="${esc(online.nickname())}"></label>
        <small>查看大厅、建房或加入时获取访客身份。称呼、行动和公开对白会存入房档。</small></div>`;
      return `<details class="dr-online-config" ${locked?'':'open'}><summary>服务器与玩家身份</summary>
        <label>服务器地址<input class="dr-server" type="url" placeholder="https://roulette.example.com" value="${esc(config.serverUrl)}" ${locked?'disabled':''}></label>
        <label>服务器访问口令<input class="dr-access" type="password" autocomplete="off" value="${esc(config.accessToken)}"></label>
        <label>桌上称呼<input class="dr-player-name" maxlength="32" value="${esc(config.playerName)}"></label>
        ${button('online-save','保存连接设置')}</details>`;
    }
    function onlineMenu() {
      const session=online.session,state=online.primaryState;
      if(online.loading)return '<div class="dr-online-status">正在恢复本机凭证</div>';
      if(['creating','joining'].includes(online.status))return '<div class="dr-online-status">'+esc(online.detail)+'</div>';
      if(!session)return `${serverModes()}${onlineForm()}<div class="dr-online-status ${esc(online.status)}">${esc(online.detail||'2–6 台设备可直接真人联机，Char / NPC 均为可选，不强制请求模型。')}</div>
        ${online.config.official?`<div class="dr-public-tools" ${online.publicLobby?'':'hidden'}>
          <div class="dr-row">${button('hall','公共大厅','',online.maintenance)}${button('quick','快速匹配','',online.maintenance)}</div>
          <label>创建房间<select class="dr-visibility"><option value="private">仅邀请码</option><option value="public">公开房间</option></select></label></div>`:''}
        <label class="dr-invite-label">邀请码<input class="dr-invite" maxlength="6" autocapitalize="characters" placeholder="ABC123"></label>
        <div class="dr-row">${button('online-create','创建房间','primary',online.maintenance)}${button('online-join','输入邀请码加入','',online.maintenance)}</div>`;
      const status=`<div class="dr-online-status ${esc(online.status)}"><b>${esc(session.inviteCode)}</b><span>${esc(online.detail||online.status)}</span></div>`;
      const management='<div class="dr-row">'+button('quit-room','退出房间')+'</div>';
      if(!state)return serverModes()+onlineForm()+status+management;
      const lobby=state.phase==='lobby',host=state.hostSeatId===session.seatId;
      const roster=state.players.map((p,i)=>{
        const tag=p.id===state.hostSeatId?'房主':p.ready?'已准备':'待准备';
        const remove=lobby&&session.controlled[p.id]?button('remove-'+i,'移除','',!online.connected):'';
        return `<div class="dr-online-seat">${portrait({...p,...session.controlled[p.id]})}<span>${esc(p.name)}<small>${i+1} 席 · ${roles[p.kind]} · ${p.connected?'在线':'离线'} · ${tag}</small></span>${remove}</div>`;
      }).join('');
      const controls=lobby?`<div class="dr-row">${button('online-add','添加 Char / NPC','',!online.connected||state.players.length>=state.maxSeats)}${host?
        button('online-start','开始对局','primary',state.players.length<2||!online.connected||state.players.some(p=>!p.connected||!p.ready)):
        button('online-ready',state.players.find(p=>p.id===session.seatId)?.ready?'取消准备':'准备','primary',!online.connected)}</div>`:
        button('online-return','返回对局','primary',!online.connected);
      const invite=lobby?`<div class="dr-row">${button('copy-code','复制邀请码')}${button('share-code','分享')}</div>`:'';
      return serverModes()+onlineForm()+status+(lobby&&online.config.official?'<small>'+(state.public?'公开房间 · 大厅可见':'仅邀请码')+'</small>':'')+invite+`<div class="dr-online-roster">${roster}</div>${controls}${management}`;
    }
    async function shareCode(share){
      const code=online.session.inviteCode;
      if(share&&root.navigator.share)return root.navigator.share({text:'Selene 恶魔轮盘 · 邀请码 '+code});
      await root.navigator.clipboard.writeText(code);
      const label=find('.dr-online-status span');if(label)label.textContent='邀请码已复制';
    }
    function saveOnline() {
      if(online.config.official){online.configure({playerName:find('.dr-player-name').value});return;}
      const old=online.config.serverUrl;
      const next=root.RouletteOnline.normalizeServer(find('.dr-server').value);
      if(online.session&&old!==next)throw Error('更换服务器前请先移除本机房间凭证');
      online.configure({serverUrl:find('.dr-server').value,accessToken:find('.dr-access').value,playerName:find('.dr-player-name').value});
      online.setMainAvatar(bridge?.avatar||'');
    }
    async function onlineCreate(isPublic=find('.dr-visibility')?.value==='public'){
      saveOnline();close();await online.createRoom(isPublic);
    }
    async function onlineJoin(invite=find('.dr-invite').value){
      saveOnline();close();await online.joinRoom(invite);
    }
    async function quickMatch(){
      saveOnline();close();
      try{await online.match();}
      catch(error){
        if(dead||mode!=='online'||!online.config.official)return;
        if(error.code!=='NO_MATCH')throw error;
        overlay='no-match';el.scrollTop=0;sheet.hidden=false;
        sheet.innerHTML='<article><h3>暂时没有可加入的房间</h3><p>创建后，其他访客可以看到你的昵称并加入。</p>'+
          button('create-public','创建公开房间','primary')+button('close','取消')+'</article>';
      }
    }
    function stopHall(){clearTimeout(hallTimer);hallEpoch++;}
    async function refreshHall(page){
      stopHall();
      if(dead||document.hidden||overlay!=='hall'||online.maintenance)return;
      const epoch=hallEpoch,list=find('.dr-hall-list'),refresh=find('[data-dr="hall-refresh"]');
      refresh.disabled=true;
      try{
        const result=await online.listRooms(page);
        if(epoch!==hallEpoch)return;
        hallPage=result.page;
        const rows=result.rooms.map(r=>`<section><span>${esc(r.hostName)}<small>${r.count} / ${r.maxSeats} 席 · 等待中</small></span>
          ${button('join-'+esc(r.inviteCode),'加入')}</section>`).join('');
        const html=rows||'<p>暂时没有可加入的房间</p>';
        if(list.innerHTML!==html)list.innerHTML=html;
        find('.dr-hall-pages').innerHTML=hallPage>1||result.hasMore?
          button('hall-prev','上一页','',hallPage===1)+'第 '+hallPage+' 页'+button('hall-next','下一页','',!result.hasMore):'';
      }catch(error){if(epoch===hallEpoch)list.textContent=error.message;}
      finally{
        if(epoch===hallEpoch){
          refresh.disabled=false;
          hallTimer=setTimeout(()=>refreshHall(hallPage),30000);
        }
      }
    }
    function openHall(){
      saveOnline();overlay='hall';el.scrollTop=0;sheet.hidden=false;
      sheet.innerHTML='<article><h3>公共大厅</h3><div class="dr-hall-list">正在查找房间…</div>'+
        '<nav class="dr-hall-pages"></nav><nav>'+button('hall-refresh','刷新')+button('quick','快速匹配','primary')+button('close','返回')+'</nav></article>';
      refreshHall(1);
    }
    function beginOnline() {
      if(!online.primaryState||online.primaryState.phase==='lobby')return;
      el.classList.remove('dr-home');onlineGame=true;game=root.RouletteOnlineTable.onlineTable(online);
      remark=null;item='';notice='';recorded='';game.sync();target=game.view.players.find(p=>p.id!==game.view.you.seatId)?.id;
      render();schedule();
    }
    function onlineChanged() {
      if(dead||mode!=='online')return;
      if(online.status==='leaving'){
        stop();close();el.scrollTop=0;
        panel.innerHTML='<div class="dr-online-status">正在退出房间…</div>';return;
      }
      if(onlineGame&&game){
        if(!online.session){stop();close();onlineGame=false;game=null;menu();return;}
        if(online.primaryState&&game.view.id!==online.primaryState.id){
          stop();close();beginOnline();return;
        }
        if(!online.connected)stop();
        const before=game.view.revision;
        game.sync();
        if(game.view.revision!==before){
          item='';remark=null;notice='';
          if(!game.view.players.some(p=>p.id===target&&p.alive&&p.id!==online.session.seatId))
            target=game.view.players.find(p=>p.alive&&p.id!==online.session.seatId)?.id;
        }
        render();schedule();
      }
      else if(online.connected&&online.primaryState?.phase!=='lobby'&&online.primaryState){close();beginOnline();}
      else menu();
    }
    function start() {
      if (setup.seats().some(modelSeat) && !bridge?.valid()) {
        leave(); return show('stale');
      }
      el.classList.remove('dr-home');
      game=table(setup.seats(),'local-'+(++serial));
      onlineGame=false;recorded='';remark=null; item=''; notice=''; target='s1';
      render();
    }
    function select(i) {
      if (!human() || paused() || !game.view.players[i]?.alive || game.view.players[i].id===game.current().id) return;
      target=game.view.players[i].id; render();
    }
    function seat(p,i) {
      const active=game.view.currentSeatId===p.id;
      const selected=human() && target===p.id;
      const role=game.local.has(p.id)?'本地接管':roles[p.kind];
      const flag=active?'行动':selected?'目标':p.skipTurns?'锁定':'';
      const status=p.alive?'♥'.repeat(p.health)+'♡'.repeat(p.maxHealth-p.health)+(p.skipTurns?' ⊘':''):'出局';
      return button('seat'+i,`${portrait(game.seats[i])}<span><i class="dr-num">${i+1}</i>${esc(p.name)}</span><b>${status}</b>
        <small>${p.left?'已退出':onlineGame&&!p.connected?'离线 · '+roles[p.kind]:flag||role}</small>`,'dr-seat'+(selected?' active':'')+(active?' turn':''),!p.alive);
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
      if(onlineGame&&game.view.phase==='finished'){
        const result=winner?portrait(player(winner))+'<strong>'+esc(game.name(winner))+' 获胜</strong>':'<strong>本局结束 · 无人获胜</strong>';
        const vote=online.config.official&&game.view.rematch;
        const {votes,total,voted}=vote||{};
        const message=total<2?'至少需要两位真人才能再开局':votes===total?'等待所有座位重新连接':'再开一局 · '+votes+' / '+total+' 位真人同意';
        return '<div class="dr-result">'+result+'</div>'+
          (vote?'<div class="dr-service-info dr-vote">'+message+'</div>':'')+
          '<div class="dr-row">'+(vote?button('rematch',voted?'已同意':'再来一局','primary',!online.connected||voted||total<2):'')+button('card','战绩卡')+button('quit-room','退出房间')+'</div>';
      }
      if (winner) return `<div class="dr-result">${portrait(player(winner))}<strong>${esc(game.name(winner))} 获胜</strong></div>
        <div class="dr-row">${button('leave','重新组桌')}${button('card','战绩卡')}${button('start','再来一局','primary')}</div>`;
      const actor=game.current(),me=players.find(p=>p.id===actor.id);
      const bag=Object.keys(items).map(k=>button('item-'+k,`${icon(k)}<span>${items[k][0]} ${me.items[k]}</span>`,
        item===k?'active':'',!human()||!me.items[k])).join('');
      let row;
      if(pendingAI()&&online.connected){
        row=button('continue-ai','上次行动未确认 · 重新决策','primary',submitting);
      }else if (!human()) {
        const state=request?'正在思考':game.waitingRemote()?'等待远端玩家':game.watching()?'本地观战':modelSeat(actor) && (game.local.has(actor.id)||game.calls>=game.limit)?'本地接管':'正在行动';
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
      const {players,shotgun:s,you,winnerSeatId,id,round}=game.view;
      if(winnerSeatId&&recorded!==id+':'+round){
        recorded=id+':'+round;const rec=getRecord();
        if(!onlineGame||online.session.recorded!==recorded){
          if(onlineGame){online.session.recorded=recorded;online.save();}
          onSaveRecord({games:num(rec.games)+1,wins:num(rec.wins)+Number(game.isMain(winnerSeatId))});
        }
      }
      const actor=game.current();
      const title=winnerSeatId||game.view.phase==='finished'?'终局':notice&&!onlineGame?'本地接管 · '+actor.name:actor.name.slice(0,6)+' 行动';
      find('header').innerHTML=`<span>${esc(title)}</span>${human()&&!you.currentShell?button('say',remark?'改话':'搭话'):''}${button('log','记录')}${button('help','玩法')}${onlineGame?(game.view.phase==='playing'?button('quit-room','退出房间'):''):button('menu','换桌')}`;
      stamp.innerHTML=`<span class="dr-seals">余印　${s.remaining}　${'◆'.repeat(s.remaining)}${s.sawedOff?'　×2':''}</span>`+
        (you.currentShell?`<span class="dr-check">仅你可见 · ${you.currentShell==='live'?'蚀印':'空印'}</span>`:'');
      panel.innerHTML=(onlineGame&&online.connected?'<div class="dr-service-info">'+esc(online.info)+'</div>':'')+(onlineGame&&!online.connected?'<div class="dr-online-status">'+esc(online.detail)+'</div>':'')+`<div class="dr-seats ${players.length>=3?'compact':''}" style="--cols:${Math.min(3,players.length)}">${players.map(seat).join('')}</div>
        ${feedback()}${controls()}`;
      panel.querySelectorAll('.dr-seat').forEach((el,i)=>el.style.setProperty('--seat-color',colors[i]));
      if (reveal) {
        const last=game.last;
        const fx=document.createElement('div');
        fx.className='dr-fx '+(last.damage?'hit':'');
        fx.innerHTML=last.item ? icon(last.item)+items[last.item][0] : last.damage?'蚀印　−'+last.damage:'空印';
        stamp.append(fx);
        find('.dr-feed').classList.add('reveal');
      }
      const event=game.last;
      const changed=event!==shownEvent;
      shownEvent=event;
      scene.update({hot:s.sawedOff, icon:items[event?.item]?.[2],
        ...(changed ? {pulse:event?1:0} : {}),seats:players.map((p,i)=>({
        alive:p.alive,color:p.alive?colors[i]:'#364051',selected:human() && p.id===target,turn:p.id===(actor?.id || winnerSeatId),
        hit:p.id===event?.to,
      }))});
      if(game.handoff)show('pass');
    }
    async function apply(result,revision) {
      if (paused()||submitting||!game)return;
      const original=game;submitting=true;let committed=false,failed=null;
      try {
        committed=await game.commit(result.action,revision,result);
        if(!committed||game!==original)return;
        remark=null; item=''; notice='';
        const {players}=game.view;
        if (!onlineGame&&!players.some(p=>p.id===target && p.alive && p.id!==game.current()?.id))
          target=players.find(p=>p.alive && p.id!==game.current()?.id)?.id;
      } catch(error) {failed=error;}
      finally {submitting=false;}
      if(!game||original!==game||online.status==='leaving')return;
      if(failed){notice=failed.message;render();schedule();return;}
      if(committed){render(true);schedule();}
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
      if (paused() || submitting || game?.handoff || !game?.current() || human() || request || game.waitingRemote())return;
      const task=game.plan();
      if(!task)return;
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
      if (paused() || submitting || game?.handoff || !game?.current() || human() || request || game.waitingRemote())return;
      if (deferred) {
        const {result,revision}=deferred; deferred=null;
        if (!bridge.valid()) return local('聊天已切换');
        return apply(result,revision);
      }
      timer=setTimeout(act,game.watching()?700:game.last?.speech?1850:1120);
    }
    function onlineAddEditor() {
      const cards=bridge?.cards||[];
      return `<label>席位身份<select class="dr-online-kind">${['npc','char','smart-npc'].map(k=>`<option value="${k}">${roles[k]}</option>`).join('')}</select></label>
        <label data-online-field="card">选择角色卡<select class="dr-online-card">${cards.map((c,i)=>`<option value="${i}">${esc(c.name)}${c.member?' · 当前聊天':''}</option>`).join('')}</select></label>
        <label data-online-field="name">桌上称呼<input class="dr-online-name" maxlength="32" value="夜鸦"></label>
        <label data-online-field="bio">模型 NPC 设定（可选）<textarea class="dr-online-bio" maxlength="160"></textarea></label>
        <p>此席由本机 Selene 管理。服务器只收到称呼、类型和最终行动，不会收到角色卡、剧情或模型密钥。</p>${button('online-add-save','确认并入席','primary')}`;
    }
    function adjustOnlineAdd() {
      const kind=sheet.querySelector('.dr-online-kind').value;
      sheet.querySelector('[data-online-field="card"]').hidden=kind!=='char';
      sheet.querySelector('[data-online-field="bio"]').hidden=kind!=='smart-npc';
      sheet.querySelector('[data-online-field="name"]').hidden=kind==='char';
      sheet.querySelector('[data-dr="online-add-save"]').disabled=kind==='char'&&!sheet.querySelector('.dr-online-card').options.length;
    }
    async function saveOnlineSeat() {
      if(sheet.querySelector('.dr-online-kind').value!=='npc'&&!bridge?.valid())throw Error('酒馆聊天已变化，请重新打开席位选择');
      const kind=sheet.querySelector('.dr-online-kind').value;
      const card=kind==='char'?bridge?.cards?.[sheet.querySelector('.dr-online-card').value]:null;
      const name=kind==='char'?card?.name:sheet.querySelector('.dr-online-name').value;
      if(card&&Object.values(online.session.controlled).some(p=>p.key===card.key))throw Error('该角色已入席');
      await online.addSeat({kind,name:name||'NPC',key:card?.key,avatar:card?.avatar,bio:sheet.querySelector('.dr-online-bio').value});
      if(!game){close();menu();}
    }
    function run(task) {Promise.resolve(task).catch(error=>{if(dead||online.status==='leaving'||error.name==='AbortError')return;
      if(game){notice=error.message;render();}
      else {const field=find('.dr-sheet:not([hidden]) p')||find('.dr-online-status span')||find('.dr-online-status');if(field)field.textContent=error.message;}});}
    // 终局战绩卡：用 canvas 画成一张可保存、可分享的图片，不影响牌局状态。
    function showCard() {
      if (!game) return;
      const view = game.view, winner = view.winnerSeatId;
      const won = !!winner && game.isMain(winner);
      const rec = getRecord(), w = 720, h = 960;
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const c = canvas.getContext('2d');
      const bg = c.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#2b1421'); bg.addColorStop(1, '#120a12');
      c.fillStyle = bg; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#c9a063'; c.lineWidth = 3; c.strokeRect(28, 28, w - 56, h - 56);
      c.globalAlpha = .55; c.lineWidth = 1; c.strokeRect(42, 42, w - 84, h - 84); c.globalAlpha = 1;
      c.textAlign = 'center'; c.fillStyle = '#e9c78d';
      c.font = '700 64px "Songti SC",STSong,serif';
      [...'恶魔轮盘'].forEach((ch, i) => c.fillText(ch, w / 2 + (i - 1.5) * 86, 168));
      c.font = '20px Georgia,serif'; c.fillStyle = '#bb9a72';
      c.fillText('E C L I P S E', w / 2, 212);
      c.beginPath(); c.moveTo(w / 2 - 120, 244); c.lineTo(w / 2 + 120, 244);
      c.strokeStyle = '#c9a06388'; c.lineWidth = 1; c.stroke();
      c.font = '800 96px "Songti SC",STSong,serif';
      c.fillStyle = won ? '#f3dcae' : '#9c7484';
      c.fillText(won ? '胜利' : '惜败', w / 2, 372);
      c.font = '600 30px system-ui,sans-serif'; c.fillStyle = '#f1e6d6';
      if (winner) c.fillText(game.name(winner) + ' 获胜', w / 2, 428);
      const rows = view.players || [];
      const top = 500, step = Math.min(66, 380 / Math.max(rows.length, 1));
      rows.forEach((p, i) => {
        const y = top + i * step;
        c.beginPath(); c.arc(w / 2 - 170, y - 10, 9, 0, Math.PI * 2);
        c.fillStyle = p.alive || p.id === winner ? colors[i % colors.length] : '#5a4a55'; c.fill();
        c.textAlign = 'left'; c.font = '600 28px system-ui,sans-serif'; c.fillStyle = '#f1e6d6';
        c.fillText(String(game.name(p.id)).slice(0, 12), w / 2 - 140, y);
        c.textAlign = 'right'; c.font = '600 24px system-ui,sans-serif'; c.fillStyle = '#c09b74';
        c.fillText(p.alive || p.id === winner ? '♥'.repeat(Math.max(0, p.health)) || '—' : '出局', w / 2 + 180, y);
      });
      c.textAlign = 'center';
      c.beginPath(); c.moveTo(w / 2 - 120, 846); c.lineTo(w / 2 + 120, 846);
      c.strokeStyle = '#c9a06388'; c.lineWidth = 1; c.stroke();
      c.font = '600 24px system-ui,sans-serif'; c.fillStyle = '#c9a984';
      c.fillText(`第 ${num(view.round)} 轮  ·  本机 ${num(rec.wins)} 胜 / ${num(rec.games)} 局`, w / 2, 884);
      c.font = '14px Georgia,serif'; c.fillStyle = '#8d7358';
      c.fillText('SELENE · DEMON ROULETTE', w / 2, 922);
      const uri = canvas.toDataURL('image/png');
      overlay = 'card'; clearTimeout(timer);
      sheet.innerHTML = `<article><h3>战绩卡</h3><div class="dr-card-art"><img alt="恶魔轮盘战绩卡" src="${uri}"></div>
        <div class="dr-row">${button('share-card','分享 / 保存','primary')}${button('close','返回')}</div></article>`;
      sheet.hidden = false;
    }

    async function shareCard() {
      const img = sheet.querySelector('.dr-card-art img');
      if (!img) return;
      try {
        const blob = await (await fetch(img.src)).blob();
        const file = new File([blob], 'demon-roulette.png', { type: 'image/png' });
        if (root.navigator?.share && root.navigator.canShare?.({ files: [file] })) {
          await root.navigator.share({ files: [file], title: '恶魔轮盘战绩卡' });
        } else {
          const a = document.createElement('a');
          a.href = img.src; a.download = 'demon-roulette.png'; a.click();
        }
      } catch { /* 用户取消分享或浏览器不支持文件分享时保持页面不变 */ }
    }

    function show(which) {
      if(which==='online-add') {
        overlay=which;clearTimeout(timer);
        sheet.innerHTML='<article><h3>添加本机管理席位</h3><div>'+onlineAddEditor()+'</div>'+button('close','返回')+'</article>';
        sheet.hidden=false;adjustOnlineAdd();return;
      }
      overlay=which; clearTimeout(timer); el.scrollTop=0;
      const edit=which.startsWith('edit'),pass=which==='pass';
      const title=which==='say'?'对 '+esc(game.name(remark?.to||target))+' 说':edit?'安排第 '+(Number(which.slice(-1))+1)+' 席':{pass:'请传给下一位',log:'本局记录',help:'星盘规则',menu:'离开这桌？',resume:'角色行动已暂停',stale:'酒馆聊天已变化'}[which];
      let html;
      if (which==='say') {
        html=`<label>语气<select class="dr-intent">${[['talk','闲聊'],['offer','提议合作'],['challenge','发起挑战']].map(([k,v])=>'<option value="'+k+'" '+(remark?.intent===k?'selected':'')+'>'+v+'</option>').join('')}</select></label>
          <label>公开发言<input maxlength="36" placeholder="想说的话，留空取消" value="${esc(remark?.line||'')}"></label>
          <p>随下一次行动说出，桌上所有人可见。模型席可在后续决策中读到，不会另发请求。</p>${button('ready','确认','primary')}`;
      } else if (which==='help') {
        html=`<p>每人 3 点生命，最后存活者获胜。只知道剩余印数。蚀印扣 1 点，空印无损。对自己揭出空印可再行动，否则交给下一席。用尽后星盘自动刷新。</p>
          <p>拖动牌桌旋转，双指缩放。用「俯视」查看全桌，点「复位」回到初始视角。点席位或桌上的座号选对手。点道具查看效果，使用后仍可行动。主位计入战绩，换桌不保留未结束的对局。</p>
          <p>本地对局支持同机换手、Char 和 NPC。在线房间支持 2–6 台设备全部真人，Char / NPC 均为可选；本机添加的 AI 席仍由本机 Selene 决策。模型席每局最多 18 次请求，超限后由本地策略续行。</p>
          ${Object.keys(items).map(k=>`<p><b>${items[k][0]}</b>　${items[k][1]}</p>`).join('')}`;
      } else if (which==='log') {
        html='<p>模型请求 '+game.calls+' / '+game.limit+' · 只记公开行动</p>'+game.history.slice().reverse().map(x=>'<p>'+esc(x)+'</p>').join('')+'<hr>'+game.view.players.map(p=>'<p>'+esc(p.name)+' · '+(Object.keys(items).filter(k=>p.items[k]).map(k=>items[k][0]+'×'+p.items[k]).join(' ')||'无道具')+'</p>').join('');
      } else if (edit) html=setup.editor(Number(which.slice(-1)));
      else if(pass)html=portrait(game.current())+'<p>'+esc(game.current().name)+'，确认由你操作后再继续。</p>';
      else if (which==='stale') html='席位已刷新，请重新选择本局角色。';
      else if (which==='menu') html='<p>本局进度会丢失，已结算的战绩保留。</p>'+button('leave','离开对局');
      else html='<p>请求已取消。继续会重新请求一次文字模型，也可改由本地 AI 完成此席。</p>'+button('auto','此席本地接管');
      sheet.classList.toggle('pass',pass);
      sheet.innerHTML=`<article><h3>${title}</h3><div>${html}</div>${button('close',pass?'我已接手':which==='resume'?'继续请求':'返回',edit?'':'primary')}</article>`;
      sheet.hidden=false;
      if (edit) setup.adjust(sheet);
    }
    function close() {
      stopHall();sheet.hidden=true; sheet.replaceChildren(); overlay='';
    }
    function leave() {
      stop(); close(); game=null;onlineGame=false;remark=null;
      if (!bridge?.valid()) {bridge=root.rouletteChar?.(); setup=roster(bridge);}
      menu();
    }
    function visibility() {
      if(mode==='online') {
        online.watch(!document.hidden);
        if(overlay==='hall'){
          if(document.hidden)stopHall();else refreshHall(hallPage);
          return;
        }
        if(!online.session)return;
        if(document.hidden){stop();online.suspend();}
        else schedule();
        return;
      }
      if (document.hidden) {
        if (request) {stop(); render(); show('resume');}
        else clearTimeout(timer);
      } else schedule();
    }
    sheet.onchange=e=>{if(e.target.matches('.dr-kind'))setup.adjust(sheet,true);if(e.target.matches('.dr-online-kind'))adjustOnlineAdd();};
    panel.oninput=e=>{
      if(!e.isComposing&&online.config.official&&e.target.matches('.dr-player-name'))online.configure({playerName:e.target.value});
    };
    el.onclick=e=>{
      const id=e.target.closest('[data-dr]')?.dataset.dr;
      if (!id || document.hidden || dead || online.status==='leaving' || (overlay && !sheet.contains(e.target))) return;
      if(id==='mode-local'||id==='mode-online') {mode=id==='mode-online'?'online':'local';close();if(mode==='local'&&online.session)online.suspend();menu();online.watch(mode==='online');return;}
      if(id==='server-retry')return online.retry();
      if(id==='server-official'||id==='server-custom'){online.switchMode(id==='server-official');return;}
      if(id==='continue-ai'&&pendingAI()){delete online.session.pendingAI;online.save();notice='';render();schedule();return;}
      if(id==='copy-code'||id==='share-code')return run(shareCode(id==='share-code'));
      if(id==='hall')return openHall();
      if(id==='hall-refresh'||id==='hall-next'||id==='hall-prev')return refreshHall(hallPage+(id==='hall-next'?1:id==='hall-prev'?-1:0));
      if(id.startsWith('join-'))return run(onlineJoin(id.slice(5)));
      if(id==='quick')return run(quickMatch());
      if(id==='create-public')return run(onlineCreate(true));
      if(id==='rematch')return run(online.rematch());
      if(id==='quit-room')return run(online.leaveRoom());
      if(id.startsWith('remove-'))return run(online.leaveSeat(online.primaryState.players[Number(id.slice(7))].id));
      if(id==='online-ready')return run(online.prepare(!online.primaryState.players.find(p=>p.id===online.session.seatId).ready));
      if(id==='online-save')return run((async()=>{saveOnline();menu();})());
      if(id==='online-create')return run(onlineCreate());
      if(id==='online-join')return run(onlineJoin());
      if(id==='online-add')return show('online-add');
      if(id==='online-add-save'){
        const btn=sheet.querySelector('[data-dr="online-add-save"]');btn.disabled=true;
        return run(saveOnlineSeat().finally(()=>{btn.disabled=false;}));
      }
      if(id==='online-start')return run(online.start());
      if(id==='online-return')return beginOnline();
      if (id==='leave') return leave();
      if (id==='auto' || id==='close') {
        const prior=overlay; close();
        if (id==='auto') return local('手动接管');
        if(prior==='pass'){game.pass();render();}
        if (prior==='resume') game.retry();
        schedule(); return;
      }
      if (id==='overhead') return scene.overhead();
      if (id==='reset') return scene.reset();
      if (id==='ready' && overlay==='say') {
        const line=sheet.querySelector('input').value.trim();
        remark=line?{line,to:remark?.to||target,intent:sheet.querySelector('select').value}:null;
        close(); return render();
      }
      if (id==='say' && human() && !game.view.you.currentShell) return show('say');
      if (id==='card') return showCard();
      if (id==='share-card') return shareCard();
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
      dead=true; stopHall();stop();online.destroy();scene.destroy(); game=null;
      document.removeEventListener('visibilitychange',visibility);
      el.onclick=panel.oninput=sheet.onchange=null; container.classList.remove('dr-host');
    }};
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['demon-roulette'] = {
    id: 'demon-roulette',
    name: '恶魔轮盘',
    badge: '3D',
    desc: '牌桌对决 · 本地 / 在线联机',
    gradient: 'linear-gradient(145deg,#34757d,#141932)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="8"/><path d="m12 4 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="currentColor"/></svg>',
    formatStat: rec => Number(rec?.games) ? (Number(rec.wins)||0)+' 胜 / '+Number(rec.games)+' 局' : '本地 AI · Char · 在线房间',
    create: create,
  };
})(window);
