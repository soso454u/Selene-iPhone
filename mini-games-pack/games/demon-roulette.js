(function (root) {
  'use strict';
  const {items, choices, strategy, prompt, decode} = root.RoulettePlayers;
  const colors = ['#80e9ee','#ff668c','#db9fff','#ffbf69','#8ade9c','#91a6ff'];
  const names = ['你','夜鸦','紫藤','烬羽','青荧','雾蓝'];
  const esc = value => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const seal = value => value === 'live' ? '蚀印' : '空印';
  const num = n => Math.max(0,Math.trunc(Number(n)||0));
  const button = (id,text,cls='',disabled=false) =>
    `<button type="button" data-dr="${id}" class="${cls}" ${disabled?'disabled':''}>${text}</button>`;
  const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${items[k][2]}"/></svg>`;

  function create({container,getRecord,onSaveRecord}) {
    container.classList.add('dr-host');
    container.innerHTML = `<section class="dr">
      <header></header>
      <div class="dr-stage">
        <canvas aria-label="星盘，拖动旋转，双指或滚轮缩放"></canvas>
        <div class="dr-stamp"></div>
        ${button('reset','⟲ 复位','dr-reset')}
      </div>
      <div class="dr-panel"></div>
      <div class="dr-sheet" hidden></div>
    </section>`;
    const el = container.querySelector('.dr'), find = s => el.querySelector(s);
    const panel = find('.dr-panel'), sheet = find('.dr-sheet');
    const scene = root.rouletteScene(find('.dr-stage'), select);
    let authority, view, opponent = root.rouletteChar?.(), charMode=false, count=2, target=1;
    let timer, timeout, request, deferred, dead=false, overlay='', item='', lastLine='', notice='', takeover=false;
    let history=[], serial=0;
    const current = () => view?.players.find(p => p.id === view.currentSeatId);
    const myTurn = () => view?.currentSeatId === 's0';
    const paused = () => dead || document.hidden || !!overlay;
    const label = id => view.players.find(p => p.id === id)?.name || '';
    const playerName = i => i === 1 && charMode ? opponent.name.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,24) || 'Char' : names[i];
    const pin = i => `<i style="background:${colors[i]}"></i>`;

    function menu() {
      const rec=getRecord();
      find('header').innerHTML = `<span>☾　SELENE　/　XVII</span>${button('help','玩法')}`;
      find('.dr-stamp').innerHTML='<b>恶魔轮盘</b><small> E C L I P S E </small>';
      panel.innerHTML = `<div class="dr-row dr-intro"><span>拖动旋转 · 双指缩放</span><span>${num(rec.wins)} 胜 / ${num(rec.games)} 局</span></div>
        <div class="dr-row dr-modes">${button('solo','本地策略 AI',!charMode?'active':'')}${button('char','Char 对战',charMode?'active':'',!opponent)}</div>
        <div class="dr-row dr-count"><strong>总席位</strong>${[2,3,4,5,6].map(n=>button('count'+n,n,n===count?'active':'')).join('')}</div>
        <div class="dr-info">${charMode ? `对手 · ${esc(playerName(1))}。每次行动请求一次文字模型，使用角色设定和近期正文。其余席位为本地 AI。` :
          '与 '+(count-1)+' 名本地对手对战，不消耗模型额度。'+(opponent?'选择 Char 可邀请 '+esc(opponent.name.slice(0,18))+'。':'在酒馆单人角色聊天中可开启 Char。')}</div>
        ${button('start',charMode?'邀请角色入局':'开启星盘','primary')}`;
      scene.update({seats:colors.slice(0,count).map(color=>({color})),hot:false});
    }

    function start() {
      if (charMode && !opponent?.valid()) { leave(); return; }
      const seats = Array.from({length:count},(_,i)=>({
        id:'s'+i, name:playerName(i), kind:i===0?'human':charMode && i===1?'char':'npc',
      }));
      authority = root.RouletteCore.createGame({id:'local-'+(++serial),maxSeats:count,seats,rng:Math.random});
      authority.start();
      view=authority.projectState('s0');
      target=1; item=''; lastLine=''; takeover=false; notice='';
      history=['星盘开启 · 你先行动'];
      render();
    }

    function select(i) {
      if (!myTurn() || paused() || !i || !view.players[i]?.alive) return;
      target=i; render();
    }
    function seat(p,i) {
      const status = p.skipTurns ? '锁' : p.id === view.currentSeatId ? '◆' : '';
      return button('seat'+i,`<span>${pin(i)}${esc(p.name)}</span><b>${p.alive?'♥'.repeat(p.health)+'♡'.repeat(p.maxHealth-p.health)+' '+status:'出局'}</b>`,
        'dr-seat'+(i===target?' active':'')+(p.id===view.currentSeatId?' turn':''),!p.alive);
    }
    function render() {
      if (!view) return menu();
      const {players,shotgun:s,you,winnerSeatId} = view;
      const me=players[0], win=winnerSeatId==='s0';
      const finished = !!winnerSeatId;
      const other=players[target];
      const opts=choices(view);
      const canUse = opts.some(a => a.item===item && (!a.targetSeatId || a.targetSeatId===other?.id));
      find('header').innerHTML = `<span>${charMode?(takeover?'本地接管':'Char 对战'):'本地对战'} · ${players.filter(p=>p.alive).length}/${count} 席</span>
        ${button('log','记录')}${button('help','玩法')}${button('menu','换桌')}`;
      find('.dr-stamp').innerHTML=`<span class="dr-seals"><strong>◆ 蚀印 ${s.live}</strong>　◇ 空印 ${s.blank}${s.sawedOff?'　×2':''}</span>`+
        (you.currentShell?`<span class="dr-check">私见 · ${seal(you.currentShell)}</span>`:'');
      let controls;
      if (finished) {
        controls=`<div class="dr-result">${win?'你赢了':esc(label(winnerSeatId))+' 获胜'}</div>
          <div class="dr-row">${button('menu','换桌')}${button('start','再来一局','primary')}</div>`;
      } else {
        const bag = Object.keys(items).map(k=>button('item-'+k,`${icon(k)}<span>${items[k][0]} ${me.items[k]}</span>`,item===k?'active':'',!myTurn()||!me.items[k])).join('');
        const thinking = request ? '等待角色回应…' : current().name+' 行动中';
        controls=`<div class="dr-row dr-items">${bag}</div>
          ${item ? `<div class="dr-tip">${items[item][1]}</div><div class="dr-row">${button('cancel','取消')}${button('use',canUse?'使用'+items[item][0]:'暂不可用','primary',!canUse)}</div>` :
            myTurn() ? `<div class="dr-row">${button('self','对自己揭印')}${button('other','对 '+esc(other.name)+' 揭印','primary')}</div>` :
            `<div class="dr-row dr-wait"><span>${me.alive?'':'观战 · '}${esc(thinking)}</span>${request?button('auto','本地接管'):''}</div>`}`;
      }
      panel.innerHTML = `<div class="dr-seats" style="--cols:${count>3?3:count}">${players.map(seat).join('')}</div>
        <div class="dr-feed" aria-live="polite"><span>${esc(notice || history.at(-1))}</span>
        ${lastLine ? '<q>'+esc(lastLine)+'</q>':''}</div>${controls}`;
      scene.update({hot:s.sawedOff,seats:players.map((p,i)=>({
        color:p.alive?colors[i]:'#342939',selected:i===target && !finished,turn:p.id===view.currentSeatId,
      }))});
    }

    function logEvents(after) {
      const entries=[];
      for (const e of view.events.filter(e => e.id>after)) {
        const actor=label(e.actorSeatId),d=e.data;
        if (e.type==='shot') entries.push(actor+' → '+label(d.targetSeatId)+' · '+seal(d.shell)+(d.damage?' −'+d.damage:'')+(!d.targetAlive?' 出局':''));
        if (e.type==='item-used') entries.push(actor+' 使用'+items[d.item][0]+(d.targetSeatId?' → '+label(d.targetSeatId):''));
        if (e.type==='shell-inspected') entries.push('仅你可见 · '+seal(d.shell));
        if (e.type==='turn-skipped') entries.push(actor+' 跳过');
        if (e.type==='shells-loaded') entries.push('星盘刷新');
      }
      history.push(entries.join(' · '));
      history=history.slice(-80);
    }

    function apply(action, revision, line='') {
      if (paused() || view?.revision!==revision || !action) return;
      const after=view.events.at(-1).id;
      authority.applyAction(view.currentSeatId, action);
      if (line) {lastLine=line; history.push(current().name+'「'+line+'」');}
      view=authority.projectState('s0');
      item=''; notice='';
      logEvents(after);
      if (!view.players[target]?.alive) target=view.players.findIndex((p,i)=>i && p.alive);
      if (!view.players[0].alive && charMode && !takeover && !view.winnerSeatId) {
        takeover=true; history.push('观战期间由本地 AI 接管');
      }
      if (view.winnerSeatId) {
        const rec=getRecord();
        onSaveRecord({games:num(rec.games)+1,wins:num(rec.wins)+Number(view.winnerSeatId==='s0')});
      }
      scene.update({pulse:1});
      render(); schedule();
    }

    function stop() {
      clearTimeout(timer); clearTimeout(timeout); deferred=null;
      if (request) {request=null; opponent.cancel();}
    }
    function local(reason) {
      stop(); takeover=true; history.push(reason); notice=reason;
      render(); schedule();
    }
    async function act() {
      if (paused() || !current() || myTurn() || request) return;
      const seat=authority.projectState(view.currentSeatId);
      if (current().kind!=='char' || takeover || !view.players[0].alive) return apply(strategy(seat),seat.revision);
      const task = request = {};
      const opts=choices(seat);
      render();
      timeout=setTimeout(()=>local('角色等待超时 · 本局转为本地 AI'),30000);
      let result;
      try {
        result=decode(await opponent.choose(prompt(seat,opts,lastLine)),opts);
      } catch {
        if (request===task) local('角色请求失败或选择无效 · 本局转为本地 AI');
        return;
      }
      if (request!==task) return;
      request=null; clearTimeout(timeout);
      if (overlay) deferred={...result,revision:seat.revision};
      else apply(result.action,seat.revision,result.line);
    }
    function schedule() {
      clearTimeout(timer);
      if (!paused() && deferred) {
        const result=deferred; deferred=null;
        if (!opponent.valid()) return local('聊天已切换 · 本局转为本地 AI');
        return apply(result.action,result.revision,result.line);
      }
      if (!paused() && current() && !myTurn() && !request)
        timer=setTimeout(act,view.players[0].alive?1050:380);
    }

    function show(which) {
      overlay=which;
      clearTimeout(timer);
      const title={log:'本局记录',help:'星盘规则',menu:'离开这桌？',resume:'角色行动已暂停'}[which];
      let html;
      if (which==='help') {
        html=`<p>每人 3 点生命，最后存活者获胜。红色蚀印扣 1 点，空印无损。对自己揭出空印可再行动，否则交给下一席。用尽后星盘自动刷新。</p>
          <p>点席位或星盘上的彩色晶石选对手，金框标记目标，◆ 标记当前行动者。道具不占回合。点道具查看效果，再点使用。</p>
          ${Object.keys(items).map(k=>`<p><b>${items[k][0]}</b>　${items[k][1]}</p>`).join('')}`;
      } else if (which==='log') {
        html=history.slice().reverse().map(x=>'<p>'+esc(x)+'</p>').join('')+'<hr>'+view.players.map(p=>'<p>'+esc(p.name)+' · '+(Object.keys(items).filter(k=>p.items[k]).map(k=>items[k][0]+'×'+p.items[k]).join(' ')||'无道具')+'</p>').join('');
      } else if (which==='menu') html='<p>本局进度会丢失，已结算的战绩保留。</p>'+button('leave','离开对局');
      else html='<p>请求已取消。继续会重新请求一次文字模型，也可改由本地 AI 完成本局。</p>'+button('auto','本地接管');
      sheet.innerHTML=`<article><h3>${title}</h3><div>${html}</div>${button('close',which==='resume'?'继续请求':'返回','primary')}</article>`;
      sheet.hidden=false;
    }
    function leave() {
      stop(); overlay=''; sheet.hidden=true; sheet.replaceChildren(); view=authority=null;
      opponent=root.rouletteChar?.(); charMode=charMode && !!opponent; menu();
    }
    function visibility() {
      if (document.hidden) {
        if (request) {stop(); render(); show('resume');}
        else clearTimeout(timer);
      } else schedule();
    }
    el.onclick = e => {
      const id=e.target.closest('[data-dr]')?.dataset.dr;
      if (!id || document.hidden || dead) return;
      if (id==='leave') return leave();
      if (id==='auto' || id==='close') {
        sheet.hidden=true; sheet.replaceChildren(); overlay='';
        if (id==='auto') local('本局由本地 AI 接管');
        else schedule();
        return;
      }
      if (overlay) return;
      if (id==='reset') return scene.reset();
      if (['help','log','menu'].includes(id)) {
        return show(id);
      }
      if (id==='start') return start();
      if (!view) {
        if (id.startsWith('count')) count=Number(id.slice(-1));
        if (id==='char' || id==='solo') charMode=id==='char';
        return menu();
      }
      if (!myTurn()) return;
      if (id.startsWith('seat')) return select(Number(id.slice(-1)));
      if (id==='cancel' || id.startsWith('item-')) {
        item=id==='cancel' || item===id.slice(5) ? '' : id.slice(5); return render();
      }
      const to=view.players[id==='self'?0:target].id;
      const action=choices(view).find(a=>id==='use' ? a.item===item && (!a.targetSeatId || a.targetSeatId===to) :
        ['other','self'].includes(id) && a.type==='shoot' && a.targetSeatId===to);
      apply(action,view.revision);
    };
    document.addEventListener('visibilitychange',visibility);
    menu();
    return {destroy() {
      dead=true; stop(); scene.destroy();
      document.removeEventListener('visibilitychange',visibility);
      el.onclick=null; container.classList.remove('dr-host');
    }};
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['demon-roulette'] = {
    id: 'demon-roulette',
    name: '恶魔轮盘',
    badge: '3D',
    desc: '星盘对决 · 本地 AI / Char',
    gradient: 'linear-gradient(145deg,#a94d71,#241529)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="8"/><path d="m12 4 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="currentColor"/></svg>',
    formatStat: rec => Number(rec?.games) ? (Number(rec.wins)||0)+' 胜 / '+Number(rec.games)+' 局' : '本地 AI · Char',
    create: create,
  };
})(window);
