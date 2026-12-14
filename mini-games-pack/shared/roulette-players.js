// No access to the authority. Each decision uses only that seat's projection.
(function (root) {
  'use strict';
  const items = {
    glass: ['窥镜', '仅自己看见下一印，换印即失效', 'M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0M7 11q4-6 8 0-4 6-8 0'],
    knife: ['裂纹', '下一次揭印若为蚀印则扣两点，揭后复原', 'M14 2 4 14h7l-1 8 10-13h-7z'],
    handcuffs: ['锁链', '让所选对手跳过一次行动，不能叠加', 'M9 15l6-6M7 11l-2 2a4 4 0 0 0 6 6l2-2M11 7l2-2a4 4 0 1 1 6 6l-2 2'],
    cigarettes: ['心火', '回一点生命，满血时不可用', 'M12 22C-1 15 11 8 10 2q7 4 6 10l3-3q5 9-7 13M12 21q-4-3 1-8 4 6-1 8'],
    drink: ['流沙', '移除下一印且不交出回合', 'M5 3h14M5 21h14M7 3c0 10 10 8 10 18M17 3c0 10-10 8-10 18M9 19h6'],
  };

  function choices(view) {
    const me = view.players.find(p => p.id === view.you.seatId);
    if (view.phase !== 'playing' || me.id !== view.currentSeatId) return [];
    const alive = view.players.filter(p => p.alive);
    const list = alive.map(p => ({type:'shoot',targetSeatId:p.id}));
    for (const item of Object.keys(items)) {
      if (!me.items[item]) continue;
      if (item === 'knife' && view.shotgun.sawedOff) continue;
      if (item === 'cigarettes' && me.health === me.maxHealth) continue;
      if (item === 'handcuffs') {
        for (const p of alive) if (p !== me && !p.skipTurns) list.push({type:'use-item',item,targetSeatId:p.id});
      } else list.push({type:'use-item',item});
    }
    return list;
  }

  function strategy(view) {
    const opts = choices(view);
    if (!opts.length) return null;
    const {players, you, shotgun} = view;
    const index = players.findIndex(p => p.id === you.seatId);
    const me = players[index];
    const rivals = players.slice(index + 1).concat(players.slice(0,index)).filter(p => p.alive);
    const next = rivals.find(p => !p.skipTurns);
    const target = rivals.reduce((a,b) => a.health <= b.health ? a : b);
    const use = item => opts.find(a => a.item === item);
    const reveal = p => opts.find(a => a.type === 'shoot' && a.targetSeatId === p.id);
    const risk = you.currentShell ? Number(you.currentShell === 'live') : shotgun.live / shotgun.remaining;
    if (use('cigarettes')) return use('cigarettes');
    if (risk === 0) return reveal(me);
    if (risk < 1 && use('glass')) return use('glass');
    if (risk < 0.5 && use('drink')) return use('drink');
    if (risk >= 0.5 && target.health > 1 && use('knife')) return use('knife');
    const ends = risk === 1 && target.health <= (shotgun.sawedOff ? 2 : 1);
    const lock = next && opts.find(a => a.item === 'handcuffs' && a.targetSeatId === next.id);
    if (lock && !(ends && target === next)) return lock;
    if (risk < 0.34 && me.health > 1 && !shotgun.sawedOff) return reveal(me);
    return reveal(target);
  }

  // Keep the model's vocabulary separate from the service protocol. Never
  // send the human's activity log (it can contain a private inspection).
  function prompt(view, opts, previousLine) {
    const {shotgun:s, you} = view;
    return {
      规则:'最后存活者赢。蚀印扣1，空印无损。对自己揭出空印可继续，否则顺位交接。用道具后继续。印耗尽自动刷新。',
      道具:Object.fromEntries(Object.entries(items).map(([k,[name,tip]]) => [name,tip])),
      席位:view.players.map(p => ({编号:p.id,名字:p.kind==='human'?'玩家':p.name,生命:p.health,上限:p.maxHealth,跳过:p.skipTurns,
        持有:Object.entries(p.items).filter(([,n])=>n).map(([k,n])=>items[k][0]+'×'+n)})),
      你:you.seatId, 蚀印:s.live, 空印:s.blank, 双倍:s.sawedOff,
      私有查验:you.currentShell ? (you.currentShell === 'live' ? '蚀印' : '空印') : '未知',
      近期行动:view.events.filter(e => ['shot','item-used','turn-skipped'].includes(e.type)).slice(-6).map(e => {
        const d = e.data;
        return [e.actorSeatId, d.item ? items[d.item][0] : e.type === 'shot' ? '揭印扣'+d.damage : '跳过', d.targetSeatId];
      }),
      上句台词:previousLine,
      可选:opts.map((a,choice) => ({choice,行动:a.item ? items[a.item][0] : '揭印',目标:a.targetSeatId})),
    };
  }

  function decode(reply, opts) {
    if (!Number.isInteger(reply?.choice) || !opts[reply.choice]) throw Error('无效选择');
    const line = typeof reply.line === 'string' ? reply.line.replace(/\s+/g,' ').trim().slice(0,60) : '';
    return {action:opts[reply.choice],line};
  }
  root.RoulettePlayers = {items, choices, strategy, prompt, decode};
})(window);
