// 暮光海桥 · 2.5D 伪透视无尽跑酷（自由横移 · 海上电车/跳跃/滑铲 · 火车顶奔跑 · 磁铁/双倍/弹簧鞋/滑板护盾 · 联动Q版形象）
(function (root) {
  'use strict';

  const STORAGE_HERO = 'selene_runner_hero_v1';
  const MILESTONES = [1000, 3000, 6000, 10000, 16000, 24000, 34000, 46000, 60000, 76000, 94000, 115000];
  const FAR_Z = 95; // 生成/渲染的最远距离（米）
  const FOV = 12; // 透视焦距：scale = FOV / (FOV + z)
  const REVIVE_COST = 30;

  const DIFF_CFG = {
    adv: { label: '进阶', baseSpeed: 8.2, accel: 0.055, maxSpeed: 17.5, density: 1.0 },
    hard: { label: '极难', baseSpeed: 9.2, accel: 0.07, maxSpeed: 20.5, density: 1.18 },
    extreme: { label: '极限', baseSpeed: 10.2, accel: 0.088, maxSpeed: 24, density: 1.36 },
  };

  const PRESETS = [
    { id: 'pre-cyber', label: '赛博少年', cfg: { species: 9, skin: 1, hairStyle: 14, hairColor: 11, eyeStyle: 4, eyeColor: 6, mouthStyle: 7, blush: 5, headAcc: 11, glasses: 0, outfit: 12, outfitColor: 4, handItem: 4, bg: 4 } },
    { id: 'pre-rock', label: '摇滚学长', cfg: { species: 0, skin: 2, hairStyle: 15, hairColor: 6, eyeStyle: 8, eyeColor: 8, mouthStyle: 6, blush: 3, headAcc: 14, glasses: 0, outfit: 10, outfitColor: 6, handItem: 10, bg: 4 } },
    { id: 'pre-sword', label: '古风剑客', cfg: { species: 0, skin: 0, hairStyle: 17, hairColor: 7, eyeStyle: 2, eyeColor: 2, mouthStyle: 1, blush: 5, headAcc: 15, glasses: 0, outfit: 19, outfitColor: 9, handItem: 6, bg: 4 } },
    { id: 'pre-witch', label: '魔法少女', cfg: { species: 5, skin: 0, hairStyle: 11, hairColor: 0, eyeStyle: 9, eyeColor: 9, mouthStyle: 0, blush: 0, headAcc: 8, glasses: 0, outfit: 4, outfitColor: 0, handItem: 1, bg: 4 } },
    { id: 'pre-bunny', label: '甜心兔娘', cfg: { species: 2, skin: 1, hairStyle: 1, hairColor: 1, eyeStyle: 5, eyeColor: 1, mouthStyle: 5, blush: 4, headAcc: 3, glasses: 0, outfit: 18, outfitColor: 1, handItem: 2, bg: 4 } },
    { id: 'pre-fox', label: '狐仙大人', cfg: { species: 6, skin: 0, hairStyle: 20, hairColor: 7, eyeStyle: 2, eyeColor: 4, mouthStyle: 7, blush: 1, headAcc: 1, glasses: 0, outfit: 7, outfitColor: 6, handItem: 5, bg: 4 } },
  ];

  function fmt(n) {
    return (Math.floor(n) || 0).toLocaleString('en-US');
  }
  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }
  function createSubwayRunner({ container, getRecord, onSaveRecord }) {
    const AC = root.SeleneAntiCheat;

    const icon = root.SeleneUI.icon;

    // ---------- 状态 ----------
    let diff = 'adv';
    let dailyMode = false;
    let rng = Math.random;
    let art, crashSpeed;
    let runToken = null;
    let rafId = null;
    let lastTs = 0;
    let paused = false;
    let pauseShield = null;
    let destroyed = false;
    let resizeObs = null;

    let W = 360;
    let H = 560;
    let DPR = 1;
    let cx = 180;
    let horizonY = 120;
    let groundY = 580;
    let laneGap = 108;
    let pxPerM = 78;

    // 跑酷状态
    let phase = 'menu'; // menu | run | dying | over
    let speed = 0;
    let dist = 0;
    let score = 0;
    let runCoins = 0;
    let elapsed = 0;
    let nextMilestoneIdx = 0;
    let revived = false;
    let invuln = 0;
    let shake = 0;
    let stumbleT = 0;
    let demoScroll = 0; // 菜单背景滚动
    let crashReason = '';
    let lastCheck = null;

    const player = {
      lane: 0, // 横向目标位置，1 单位为原车道间距
      x: 0, // 连续车道位置
      y: 0, // 离地高度（米）
      vy: 0,
      jumping: false,
      slide: 0, // 滑铲剩余时间
      bob: 0,
      surfaceY: 0, // 起跳后脚下可接收投影的路面、斜坡或车顶
      slope: null,
      roofTrain: null, // 正站在其车顶的火车实体
      magnet: 0,
      x2: 0,
      shoes: 0,
      board: false, // 滑板护盾（免撞一次）
    };

    let entities = []; // {kind, lane, z, len, y, vz, hit, color, ...}
    let particles = [];
    let floatTexts = [];
    let banner = { text: '', sub: '', ttl: 0, color: '#fbbf24' };
    let nextEntityZ = 30;
    // ---------- 角色 ----------
    let heroes = [];
    let heroIdx = 0;
    let look;

    function buildHeroes() {
      const list = [];
      // 只在跑道上去掉头像底框，不改衣橱里的原图。
      const transparent = (cfg, fallback) => {
        if (!cfg || !root.SeleneAvatarMaker) return fallback;
        try {
          return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(root.SeleneAvatarMaker.renderAvatarSVG({ ...cfg, bg: 4 }));
        } catch { return fallback; }
      };
      try {
        const svg = localStorage.getItem('selene_phone_custom_avatar_svg_v1');
        const cfg = JSON.parse(localStorage.getItem('selene_phone_custom_avatar_v1') || 'null');
        const src = transparent(cfg, svg);
        if (src) list.push({ id: 'custom', label: '我的形象', cfg, src });
      } catch {}
      for (const av of AC.getWardrobeAvatars()) {
        if (!av) continue;
        const src = transparent(av.cfg, av.svgUri);
        if (src) list.push({ id: 'w-' + av.id, label: av.name || '衣橱', cfg: av.cfg, src });
      }
      if (root.SeleneAvatarMaker && typeof root.SeleneAvatarMaker.renderAvatarSVG === 'function') {
        const cat = { id:'pre-sailor', label:'海风小猫', cfg:{...PRESETS[0].cfg, species:1, hairColor:7, hairStyle:3, outfitColor:12, outfit:0, headAcc:0} };
        const catSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="#47648b" d="M12 64Q13 41 32 41T52 64"/><path fill="#ed5546" d="M14 38H51L43 56H21Z"/><path fill="#fff6df" stroke="#a18280" stroke-width="2" d="M8 26L9 4L24 15Q32 12 40 15L55 4L56 26C67 58 -3 58 8 26Z"/><path fill="#e6a39b" d="M12 21V11L20 17ZM52 21V11L44 17Z"/><path stroke="#594453" stroke-width="4" stroke-linecap="round" d="M21 28v3M43 28v3M31 33h2"/></svg>`;
        list.push({...cat,src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(catSvg)});
        PRESETS.forEach((p) => {
          try {
            const uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(root.SeleneAvatarMaker.renderAvatarSVG(p.cfg));
            list.push({ id: p.id, label: p.label, cfg:p.cfg, src: uri });
          } catch {}
        });
      }
      if (!list.length) list.push({ id: 'default', label: '小可爱', src: AC.getPlayerAvatarInfo(null).uri });
      return list;
    }

    function applyHero(idx) {
      heroIdx = clamp(idx, 0, heroes.length - 1);
      const h = heroes[heroIdx];
      try { localStorage.setItem(STORAGE_HERO, h.id); } catch {}
      look = root.SeleneAvatarMaker?.getRunnerAppearance(h.cfg || {}) || {
        ear:'cat',style:3,skin:'#fff2cc',hair:{hi:'#fff9eb',main:'#fff0db',dark:'#a996ae'},outfit:{main:'#496892'}
      };
      if (h.id === 'pre-sailor') look.hair = { hi:'#fffef1',main:'#fff1df',dark:'#b29eab' };
      const cfg = h.cfg || {};
      const pal = root.SeleneAvatarMaker.dollPalette(cfg);
      look.frames = root.SelenePixelDoll.runner(cfg,{...pal,hair:look.hair});
      const thumb = container.querySelector('#srHeroThumb');
      thumb.src = h.src;
      container.querySelector('#srHeroName').textContent = h.label;
      picker.style.display = 'none';
      container.querySelectorAll('.sr-hero').forEach((el, i) => el.classList.toggle('sel', i === heroIdx));
    }

    // ---------- DOM ----------
    const penalty = AC.checkAbandonedRun('subway-runner');
    const rec0 = getRecord() || {};
    container.innerHTML = `
      <div class="sr-root">
        ${penalty ? `<div class="mg-run-notice">${penalty.message}</div>` : ''}
        <div class="sr-stage" id="srStage" data-phase="menu">
        <div class="sr-toolbar">
          <div style="display:flex;gap:4px;" id="srDiffs">
            ${AC.DIFFS.map((d) => `<button class="sr-pill${d.id === diff ? ' active' : ''}" data-diff="${d.id}">${d.label}</button>`).join('')}
          </div>
          <div style="display:flex;gap:4px;">
            <button class="sr-tool" id="srDailyBtn">${icon('calendar',{size:14})}每日</button>
            <button class="sr-tool" id="srHeroBtn" aria-label="切换角色">${icon('user',{size:14})}</button>
            <button class="sr-tool" id="srPauseBtn" aria-label="暂停" disabled>${icon('pause',{size:15})}</button>
          </div>
        </div>
          <canvas class="sr-canvas" id="srCanvas"></canvas>
          <div class="sr-hud">
            <div class="sr-chip"><small>分数</small><span id="srScore">0</span></div>
            <div class="sr-chip">${icon('coin',{size:15})}<span id="srCoins">0</span></div>
            <div class="sr-chip"><small>速度</small><span id="srSpeed">×1.0</span></div>
          </div>
          <div class="sr-powers" id="srPowers"></div>
          <div class="sr-overlay" id="srStart">
            <div class="sr-sign">

              <div class="sr-title">暮光海桥</div>
              <div class="sr-best">最高 ${fmt(rec0.bestScore)} 分　·　最远 ${fmt(rec0.bestDistance)} m</div>
            </div>
            <div class="sr-ticket">
              <div class="sr-howto">横拖移动　·　轻点跳跃　·　下滑过吊牌</div>
              <div class="sr-btnrow">
                <button class="sr-btn ghost" id="srPickBtn" aria-label="更换角色"><img id="srHeroThumb" alt=""/><span id="srHeroName"></span>${icon('swap',{size:15})}</button>
                <button class="sr-btn" id="srStartBtn">开始跑酷 ${icon('right')}</button>
              </div>
            </div>
          </div>
          <div class="sr-overlay" id="srOver" style="display:none;"></div>
          <div class="sr-picker" id="srPicker" style="display:none;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div style="font-size:13px;font-weight:900;color:#1e293b;">选择跑酷角色</div>
              <button class="sr-tool" id="srPickerClose">收起</button>
            </div>
            <div class="sr-strip" id="srStrip"></div>
            <div style="font-size:10px;color:#94a3b8;">左右滑动选择，自动记住本次穿搭</div>
          </div>
        </div>
        <div class="sr-tip">方向键 / WASD 移动　·　空格跳跃　·　P 暂停</div>
      </div>
    `;

    const stage = container.querySelector('#srStage');
    const canvas = container.querySelector('#srCanvas');
    const ctx = canvas.getContext('2d');
    const startOv = container.querySelector('#srStart');
    const overOv = container.querySelector('#srOver');
    const picker = container.querySelector('#srPicker');
    const powersEl = container.querySelector('#srPowers');

    pauseShield = AC.attachPauseShield(stage, (p) => setPaused(p));

    // ---------- 尺寸 ----------
    function resize() {
      const rect = stage.getBoundingClientRect();
      DPR = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(240, rect.width);
      H = Math.max(320, rect.height);
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      cx = W / 2;
      horizonY = H * .355;
      groundY = H * .81;
      laneGap = W * .265;
      pxPerM = Math.min(H * .092, W * .165);
      art = root.SeleneRunnerArt.create(ctx,{W,H,DPR,horizonY,groundY,laneGap,pxPerM,scaleAt,sxAt,syAt});
    }
    if (typeof ResizeObserver !== 'undefined') {
      resizeObs = new ResizeObserver(resize);
      resizeObs.observe(stage);
    }

    // ---------- 透视 ----------
    const scaleAt = (z) => FOV / (FOV + z);
    const syAt = (z) => horizonY + (groundY - horizonY) * scaleAt(z);
    const sxAt = (lane, z) => cx + lane * laneGap * scaleAt(z);
    resize();

    // ---------- 路段生成 ----------
    function addCoin(lane, z, y) {
      entities.push({ kind: 'coin', lane, z, y: y || 0, spin: rng() * 6 });
    }
    function coinLine(lane, z, n, y) {
      for (let i = 0; i < n; i++) addCoin(lane, z + i * 1.5, y || 0);
    }
    function coinArc(lane, z) {
      // 越过障碍的金币弧线
      const ys = [0.2, 0.75, 1.2, 1.45, 1.2, 0.75, 0.2];
      for (let i = 0; i < ys.length; i++) addCoin(lane, z + (i - 3) * 1.3, ys[i]);
    }

    function genChunk() {
      const cfg = DIFF_CFG[diff];
      const z0 = nextEntityZ;
      const progress = clamp((dist + z0) / 900, 0, 1); // 跑得越远越难
      const roll = rng();
      // 每个路段独立布置，障碍不吸附到固定的三条中线。
      const offset = (rng()-.5)*.35;
      const lanes = [offset-1, offset, offset+1];
      const freeLane = lanes[Math.floor(rng() * 3)];

      if (dist+z0<31 || roll>.79) {
        // 海风弯道：两排浮标之间留出连续变化的通道，星币标出路线。
        const dir = rng()>.5 ? 1 : -1;
        const length = Math.max(28, speed*2.4);
        for(let i=0;i<13;i++) {
          const t=i/12, center=dir*(.68+progress*.29)*Math.sin(t*Math.PI*2);
          const z=z0+4+t*length;
          addCoin(center,z,0);
          if(i%2===0) for(const side of [-1,1]) {
            const x = center+side*(.9-progress*.16);
            if(Math.abs(x)<1.39) entities.push({kind:'buoy', lane:x, z, len:.52});
          }
        }
        nextEntityZ = z0+length+9;
      } else if (dist + z0 > 145 && roll < 0.08) {
        // 对向列车从隔离区间进入，不和前一组静态障碍合围。
        const ln = lanes.filter(lane=>lane!==freeLane)[rng()<.5 ? 0 : 1];
        const vz = 6 + progress * 3;
        const z = (z0 + 8) * (1 + vz / speed);
        entities.push({ kind: 'train', lane: ln, z, len: 12, color: 0, vz, oncoming: true });
        coinLine(freeLane, z0 + 2, 7);
        nextEntityZ = z0 + 28;
      } else if (roll < 0.17) {
        // 纯金币线 + 偶尔道具
        const end = rng()*2.2-1.1;
        for(let i=0;i<10;i++) addCoin(freeLane+(end-freeLane)*(.5-.5*Math.cos(i*Math.PI/9)),z0+2+i*1.55,0);
        if (rng() < 0.30) spawnPower(lanes.filter((l) => l !== freeLane)[Math.floor(rng() * 2)], z0 + 6);
        nextEntityZ = z0 + 18;
      } else if (roll < 0.16 + 0.30 * cfg.density) {
        // 栏杆阵：1~2 道低/高栏，保证至少一条可通行道（跳跃/滑铲皆可）
        const others = lanes.filter((l) => l !== freeLane);
        const nBar = rng() < 0.45 + progress * 0.4 ? 2 : 1;
        const pick = rng() < 0.5 ? others.slice(0, nBar) : others.reverse().slice(0, nBar);
        pick.forEach((ln, i) => {
          const kind = rng() < 0.5 ? 'low' : 'high';
          entities.push({ kind, lane: ln, z: z0 + 4 + (i === 1 && rng() < 0.5 ? 3 : 0), len: 0.8 });
        });
        if (rng() < 0.4) coinArc(freeLane, z0 + 4);
        else coinLine(freeLane, z0 + 2, 4);
        nextEntityZ = z0 + 16;
      } else if (roll < .60 + .22 * (cfg.density-1)) {
        // 火车阵：1~2 条车道静态火车，一条可带跳板上顶
        const others = lanes.filter((l) => l !== freeLane);
        const withRamp = rng() < 0.55;
        const incline = withRamp ? Math.max(6, speed * .58) : 0;
        if (rng() < 0.5) others.reverse();
        others.forEach((ln, i) => {
          const len = 10 + rng() * 9 + progress * 6;
          const z = z0 + 3 + (i === 1 ? rng() * 6 : incline);
          const train = { kind: 'train', lane: ln, z, len, color: Math.floor(rng() * 4) };
          entities.push(train);
          if (withRamp && i === 0) {
            entities.push({ kind:'ramp', lane:ln, z:z-incline, len:incline, train });
            for(let j=1;j<=3;j++) addCoin(ln,z-incline*(1-j/4),root.SeleneRunnerArt.slopeHeight(j/4));
            // 车顶金币
            for (let k = 0; k < Math.floor(len / 2.2); k++) addCoin(ln, z + 1.5 + k * 2.2, ROOF_H);
          }
        });
        if (rng() < 0.35) coinLine(freeLane, z0 + 2, 6);
        nextEntityZ = z0 + 33 + progress * 8 + incline;
      } else if (roll < .70 + .15 * (cfg.density-1)) {
        // 警示牌阵：两条车道挡死，必须走空道
        const others = lanes.filter((l) => l !== freeLane);
        others.forEach((ln) => entities.push({ kind: 'sign', lane: ln, z: z0 + 5, len: 0.8 }));
        coinLine(freeLane, z0 + 1, 7);
        nextEntityZ = z0 + 18;
      } else {
        // 道具 + 混合小障碍
        spawnPower(freeLane, z0 + 5);
        const others = lanes.filter((l) => l !== freeLane);
        if (rng() < 0.7) entities.push({ kind: rng() < 0.5 ? 'low' : 'high', lane: others[0], z: z0 + 5, len: 0.8 });
        coinLine(freeLane, z0 + 2, 5);
        nextEntityZ = z0 + 17;
      }
      // 根据当前速度留出反应间距
      nextEntityZ += Math.max(4, speed * 0.30);
    }

    function spawnPower(lane, z) {
      const kinds = ['magnet', 'x2', 'shoes', 'board'];
      entities.push({ kind: 'power', power: kinds[Math.floor(rng() * kinds.length)], lane, z, y: 0.6 });
    }

    // ---------- 粒子 / 飘字 / 横幅 ----------
    function addBurst(x, y, color, count) {
      for (let i = 0; i < (count || 10); i++) {
        const a = (Math.PI * 2 * i) / (count || 10) + Math.random() * 0.5;
        const spd = 40 + Math.random() * 90;
        particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 30, color, life: 0.4 + Math.random() * 0.3, size: 2.5 + Math.random() * 3 });
      }
    }
    function addFloat(text, x, y, color) {
      floatTexts.push({ text, x, y, color: color || '#fff', life: 0.9, maxLife: 0.9 });
    }
    function showBanner(text, sub, color) {
      banner = { text, sub: sub || '', ttl: 2.2, color: color || '#fbbf24' };
    }

    // ---------- HUD ----------
    const hudCache = { score: -1, coins: -1, speed: '', powers: '' };
    function updateHud() {
      const s = Math.floor(score * multiplier());
      if (s !== hudCache.score) {
        hudCache.score = s;
        container.querySelector('#srScore').textContent = fmt(s);
      }
      if (runCoins !== hudCache.coins) {
        hudCache.coins = runCoins;
        container.querySelector('#srCoins').textContent = fmt(runCoins);
      }
      const spd = '×' + (speed / DIFF_CFG[diff].baseSpeed).toFixed(1);
      if (spd !== hudCache.speed) {
        hudCache.speed = spd;
        container.querySelector('#srSpeed').textContent = spd;
      }
      let pw = '';
      for (const [id,name,duration] of [['magnet','磁铁',8],['x2','双倍',10],['shoes','弹簧鞋',12]]) {
        const sec = Math.ceil(player[id]);
        if (sec) pw += `<div class="sr-pw"><i style="width:${sec/duration*100}%"></i>${name} ${sec}s</div>`;
      }
      if (player.board) pw += '<div class="sr-pw">滑板护盾 ×1</div>';
      if (pw !== hudCache.powers) {
        hudCache.powers = pw;
        powersEl.innerHTML = pw;
      }
    }

    // ---------- 游戏流程 ----------
    function resetWorld() {
      entities = [];
      particles = [];
      floatTexts = [];
      nextEntityZ = 30;
      banner.ttl = 0;
    }

    const multiplier = () => AC.DIFFS.find((d) => d.id === diff)?.mult || 1;
    const pauseBtn = container.querySelector('#srPauseBtn');
    const diffButtons = container.querySelectorAll('#srDiffs button, #srDailyBtn');
    function lockSettings(locked) {
      diffButtons.forEach((b) => { b.disabled = locked; });
      pauseBtn.disabled = !locked;
    }

    function startGame() {
      if (phase !== 'menu' && phase !== 'over') return;
      lockSettings(true);
      stage.dataset.phase = 'run';
      const cfg = DIFF_CFG[diff];
      rng = dailyMode ? AC.createSeededRng(`${AC.getTodaySeedStr()}-runner-${diff}`) : Math.random;
      resetWorld();
      phase = 'run';
      // 暖场直道给第一次上手的玩家留出读图时间。
      coinLine(0, 7, 6);
      entities.push({kind:'low', lane:0, z:21, len:0.8});
      coinArc(0, 21);
      speed = cfg.baseSpeed;
      dist = 0;
      score = 0;
      runCoins = 0;
      elapsed = 0;
      nextMilestoneIdx = 0;
      revived = false;
      invuln = 0;
      shake = 0;
      Object.assign(player, { lane: 0, x: 0, y: 0, vy: 0, jumping: false, slide: 0, bob: 0, roofTrain: null, surfaceY:0, slope:null, magnet: 0, x2: 0, shoes: 0, board: false });
      startOv.style.display = 'none';
      overOv.style.display = 'none';
      picker.style.display = 'none';
      setPaused(false);
      runToken = AC.startRun('subway-runner', { diff, daily: dailyMode });
      lastTs = performance.now();
      updateHud();
    }

    function saveRecords(finalScore) {
      const rec = getRecord() || {};
      const achieved = MILESTONES.filter((m) => finalScore >= m).length;
      onSaveRecord({
        bestScore: Math.max(rec.bestScore || 0, finalScore),
        bestDistance: Math.max(rec.bestDistance || 0, Math.floor(dist)),
        bestCoins: Math.max(rec.bestCoins || 0, runCoins),
        totalCoins: (rec.totalCoins || 0) + runCoins,
        runs: (rec.runs || 0) + 1,
        cleared: Math.max(rec.cleared || 0, achieved),
        lastDiff: diff,
      });
      return rec;
    }

    function crash(reason) {
      if (invuln > 0 || phase !== 'run') return;
      if (player.board) {
        // 滑板护盾：免撞一次
        player.board = false;
        invuln = 1.4;
        shake = 8;
        const px = sxAt(player.x, 0);
        const py = syAt(0) - player.y * pxPerM;
        addBurst(px, py - 40, '#f59e0b', 18);
        addFloat('滑板挡下撞击!', px, py - 90, '#fbbf24');
        // 清掉面前障碍
        entities.forEach((e) => { if (e.z < 9 && e.kind !== 'coin' && e.kind !== 'power') e.z = -999; });
        updateHud();
        return;
      }
      phase = 'dying';
      crashSpeed = speed;
      picker.style.display = 'none';
      stumbleT = 0;
      shake = 12;
      const px = sxAt(player.x, 0);
      const py = syAt(0) - player.y * pxPerM;
      addBurst(px, py - 40, '#ef4444', 22);
      crashReason = reason;
    }

    // 先决定是否续跑，同一枚对局令牌只结算一次。
    function gameOver() {
      pauseBtn.disabled = true;
      overOv.style.display = 'flex';
      if (!revived && runCoins >= REVIVE_COST) {
        phase = 'offer';
        overOv.innerHTML = `<div class="sr-card"><strong>${crashReason}</strong>
          <p>本局 ${runCoins} 枚金币，可续跑一次。</p>
          <button class="sr-btn" id="srReviveBtn">花 ${REVIVE_COST} 金币继续</button>
          <button class="sr-btn ghost" id="srFinishBtn">结束并结算</button></div>`;
        overOv.querySelector('#srFinishBtn').onclick = settleRun;
        overOv.querySelector('#srReviveBtn').onclick = () => {
          if (phase !== 'offer') return;
          revived = true;
          speed = crashSpeed;
          runCoins -= REVIVE_COST;
          phase = 'run';
          pauseBtn.disabled = false;
          invuln = 1.8;
          entities = entities.filter((e) => e.z >= 14 || e.kind === 'coin' || e.kind === 'power');
          Object.assign(player, { vy: 0, y: 0, jumping: false, slide: 0, roofTrain: null, surfaceY:0, slope:null });
          overOv.style.display = 'none';
          lastTs = performance.now();
          showBanner('继续出发', '短暂无敌 1.8 秒', '#4ade80');
          updateHud();
        };
      } else settleRun();
    }

    function settleRun() {
      if (!runToken?.active) return;
      phase = 'over';
      stage.dataset.phase = 'over';
      lockSettings(false);
      const finalScore = Math.floor(score * multiplier());
      lastCheck = AC.finishRun(runToken, { won: false, score: finalScore, maxScorePerSec: 500 });
      const prev = lastCheck.valid ? saveRecords(finalScore) : getRecord() || {};
      const newBest = lastCheck.valid && finalScore > (prev.bestScore || 0);
      overOv.innerHTML = `<div class="sr-card">
        <div class="sr-line">${icon('train')} ${DIFF_CFG[diff].label}${dailyMode ? ' · 每日' : ''}　×${multiplier()}</div>
        <h3>${crashReason}</h3><div class="sr-score-big">${fmt(finalScore)}</div>
        <p>${fmt(dist)} m　·　金币 ${runCoins}　·　${newBest ? '新纪录' : '最高 ' + fmt(prev.bestScore)}</p>
        ${lastCheck.valid ? '' : `<p>${lastCheck.reason}</p>`}
        <button class="sr-btn" id="srRetryBtn">${icon('restart')} 再来一局</button>
        <button class="sr-btn ghost" id="srOverHeroBtn">${icon('swap')} 换角色</button></div>`;
      overOv.querySelector('#srRetryBtn').onclick = startGame;
      overOv.querySelector('#srOverHeroBtn').onclick = openPicker;
    }

    function setPaused(p) {
      if (phase !== 'run' && p) return;
      paused = p;
      touchStart = null;
      held.clear();
      if (!p) picker.style.display = 'none';
      pauseBtn.innerHTML = icon(p ? 'play' : 'pause',{size:15});
      pauseBtn.setAttribute('aria-label', p ? '继续' : '暂停');
      if (pauseShield) pauseShield.setPaused(p);
      if (!p) lastTs = performance.now();
    }

    // ---------- 操作 ----------
    const held = new Set();
    const steer = key => ['ArrowLeft','a','A'].includes(key) ? -1 : ['ArrowRight','d','D'].includes(key) ? 1 : 0;
    const release = e => held.delete(steer(e.key));
    const blur = () => { held.clear(); touchStart = null; };
    window.addEventListener('keyup', release);
    window.addEventListener('blur', blur);
    function doJump() {
      if (phase !== 'run' || paused) return;
      AC.recordAction(runToken);
      if (player.slide > 0) player.slide = 0;
      if (!player.jumping) {
        player.jumping = true;
        player.roofTrain = player.slope = null;
        player.vy = player.shoes > 0 ? 10.6 : 7.4;
      }
    }
    function doSlide() {
      if (phase !== 'run' || paused) return;
      AC.recordAction(runToken);
      if (player.jumping) {
        player.vy = Math.min(player.vy, -13); // 快速下落
      }
      player.slide = 0.72;
    }

    function onKeyDown(e) {
      if ((e.repeat && !['a','A','d','D','ArrowLeft','ArrowRight'].includes(e.key)) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (picker.style.display !== 'none') {
        if (e.key === 'Escape') picker.style.display = 'none';
        return;
      }
      if (e.key === 'Enter' && e.target.tagName === 'BUTTON') return;
      if (e.key === 'p' || e.key === 'P') {
        if (phase === 'run') setPaused(!paused);
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && (phase === 'menu' || phase === 'over')) {
        const btn = phase === 'menu' ? container.querySelector('#srStartBtn') : overOv.querySelector('#srRetryBtn');
        if (btn) { e.preventDefault(); btn.click(); }
        return;
      }
      if (phase !== 'run' || paused) return;
      const direction = steer(e.key);
      if (direction) {
        e.preventDefault();
        if (e.repeat) return;
        held.add(direction);
        player.lane = clamp(player.lane + direction*.18,-1.23,1.23);
        AC.recordAction(runToken);
      }
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') { e.preventDefault(); doJump(); }
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); doSlide(); }
    }
    window.addEventListener('keydown', onKeyDown);

    // 到达阈值立即响应，抬手不重复触发。捕获后允许手指划出画面。
    let touchStart = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (phase !== 'run' || paused || touchStart || e.button !== 0) return;
      touchStart = { x:e.clientX, y:e.clientY, id:e.pointerId, origin:player.lane, time:performance.now() };
      canvas.setPointerCapture(e.pointerId);
    });
    function swipe(e) {
      if (e.pointerId !== touchStart?.id || phase!=='run' || paused) return;
      const dx = e.clientX - touchStart.x, dy = e.clientY - touchStart.y;
      const end = e.type === 'pointerup';
      if (!touchStart.drag && Math.max(Math.abs(dx), Math.abs(dy)) < 10) {
        if (!end) return;
        if (performance.now()-touchStart.time<360) doJump();
      } else if (touchStart.drag || Math.abs(dx)>Math.abs(dy)) {
        if (!touchStart.drag) AC.recordAction(runToken);
        else if (Math.abs(dy)>28 && Math.abs(dy)>Math.abs(e.clientX-touchStart.lastX)) {
          if (dy<0) doJump(); else doSlide();
          touchStart.y=e.clientY;
        }
        touchStart.lastX=e.clientX;
        touchStart.drag = true;
        const target = touchStart.origin + dx/laneGap;
        player.lane = clamp(target,-1.23,1.23);
        touchStart.origin += player.lane-target;
        if (!end) return;
      } else if (dy<0) doJump();
      else doSlide();
      touchStart = null;
    }
    canvas.addEventListener('pointermove', swipe);
    canvas.addEventListener('pointerup', swipe);
    canvas.addEventListener('lostpointercapture', (e) => {
      if (touchStart?.id === e.pointerId) touchStart = null;
    });

    function onVis() {
      if (document.hidden && phase === 'run' && !paused) setPaused(true);
    }
    document.addEventListener('visibilitychange', onVis);

    // ---------- 逻辑 ----------
    const GRAV = 21;
    const ROOF_H = 2.9;

    function step(dt) {
      // 菜单态也滚动背景
      if (phase === 'menu') {
        demoScroll += dt * 2.2;

        updateFx(dt);
        return;
      }
      if (paused || phase === 'over' || phase === 'offer') return;
      elapsed += dt;

      if (phase === 'dying') {
        stumbleT += dt;
        speed = Math.max(0, speed - dt * 26);
        moveWorld(speed * dt, true);
        updateFx(dt);
        if (stumbleT > 0.85) gameOver();
        return;
      }

      const cfg = DIFF_CFG[diff];
      speed = Math.min(cfg.maxSpeed, speed + cfg.accel * dt * speed * 0.35 + cfg.accel * dt * 2);
      const move = speed * dt;
      dist += move;
      const powerMult = player.x2 > 0 ? 2 : 1;
      score += move * 2 * powerMult;

      // 里程碑
      const diffMult = AC.DIFFS.find((d) => d.id === diff)?.mult || 1;
      while (nextMilestoneIdx < MILESTONES.length && score * diffMult >= MILESTONES[nextMilestoneIdx]) {
        const m = MILESTONES[nextMilestoneIdx];
        nextMilestoneIdx++;
        showBanner(`突破 ${fmt(m)} 分里程碑！`, '盲盒掉落进度 +1', '#fde047');
        addBurst(sxAt(player.x, 0), syAt(0) - 90, '#fde047', 20);
      }

      // 玩家横向
      if (held.size && !touchStart) {
        const dir = Number(held.has(1))-Number(held.has(-1));
        player.lane = clamp(player.lane + dt*dir*3.5,-1.23,1.23);
      }
      player.x += (player.lane - player.x) * (1 - Math.exp(-dt * 21));
      player.bob += Math.min(move * 1.35, dt * 17);

      const previousY = player.y;
      const previousSlide = player.slide;
      moveWorld(move, false);
      followSurface(dt);

      if (player.slide > 0) player.slide = Math.max(0, player.slide - dt);
      if (invuln > 0) invuln = Math.max(0, invuln - dt);
      if (player.magnet > 0) player.magnet = Math.max(0, player.magnet - dt);
      if (player.x2 > 0) player.x2 = Math.max(0, player.x2 - dt);
      if (player.shoes > 0) player.shoes = Math.max(0, player.shoes - dt);

      checkCollisions(move, previousY, previousSlide, dt);
      updateFx(dt);
      updateHud();
    }

    // 斜坡和车顶共用一条连续的地面曲线。换道离开时保留当前高度，自然下落。
    function followSurface(dt) {
      const aligned = e => Math.abs(player.x - e.lane) < .55;
      const onPath = e => aligned(e) && e.z <= 0 && e.z + e.len > 0;
      const ramp = entities.find(e => e.kind==='ramp' && onPath(e));
      const train = entities.find(e => e.kind==='train' && !e.oncoming && onPath(e));
      const height = ramp ? root.SeleneRunnerArt.slopeHeight(-ramp.z/ramp.len) : train ? ROOF_H : 0;
      const prev = player.y;
      player.surfaceY = height <= prev+.12 ? height : 0;
      const supported = (ramp && (player.slope===ramp || height <= prev+.12)) || (train && prev>=ROOF_H-.04);
      if (!player.jumping && !supported && prev>0) {
        player.jumping = true;
        player.vy = 0;
      }
      if (player.jumping) {
        player.y += player.vy*dt;
        player.vy -= GRAV*dt;
        if (player.y>height || player.vy>0 || prev<height-.12) {
          player.slope = player.roofTrain = null;
          if (player.y>0) return;
          player.y = 0;
        } else player.y = height;
        player.jumping = false;
        player.vy = 0;
      } else if (supported) player.y = height;
      player.slope = ramp && player.y===height ? ramp : null;
      player.roofTrain = train && player.y===ROOF_H ? train : null;
    }

    function moveWorld(move, demo) {
      for (const e of entities) {
        e.z -= move + (e.vz ? e.vz * (move / Math.max(0.001, speed)) : 0);
      }
      entities = entities.filter(e=>e.z+(e.len||0) > (e.kind==='ramp'||e.kind==='train'?-9:-1));
      nextEntityZ -= move;
      if (!demo) while (nextEntityZ < FAR_Z) genChunk();
    }

    function checkCollisions(move, previousY, previousSlide, dt) {
      const px = player.x;
      const slideTop = 0.3;
      const standTop = 1.6;
      const pTop = player.y + (player.slide > 0 ? slideTop : standTop);
      const pBot = player.y;

      for (const e of entities) {
        if (e.kind === 'coin') {
          // 磁铁吸引
          if (player.magnet > 0 && e.z < 7 && e.z > -1) {
            e.lane += (player.x - e.lane) * 0.22;
            e.y += (player.y + 0.6 - e.y) * 0.22;
          }
          if (Math.abs(e.z) < 0.75 && Math.abs(e.lane - px) < 0.55 && Math.abs(e.y - (player.y + 0.7)) < 1.05) {
            e.z = -999;
            runCoins++;
            const gain = 5 * (player.x2 > 0 ? 2 : 1);
            score += gain;
            addBurst(sxAt(px, 0), syAt(0) - player.y * pxPerM - 46, '#fde047', 6);
            updateHud();
          }
          continue;
        }
        if (e.kind === 'power') {
          if (Math.abs(e.z) < 0.8 && Math.abs(e.lane - px) < 0.6 && Math.abs(e.y - (player.y + 0.7)) < 1.3) {
            e.z = -999;
            const pxS = sxAt(px, 0);
            const pyS = syAt(0) - player.y * pxPerM - 70;
            if (e.power === 'magnet') { player.magnet = 8; addFloat('磁铁 8s', pxS, pyS, '#f87171'); }
            else if (e.power === 'x2') { player.x2 = 10; addFloat('双倍分数 10s', pxS, pyS, '#c4b5fd'); }
            else if (e.power === 'shoes') { player.shoes = 12; addFloat('弹簧鞋 12s', pxS, pyS, '#4ade80'); }
            else { player.board = true; addFloat('滑板护盾!', pxS, pyS, '#fbbf24'); }
            addBurst(pxS, pyS, '#fff', 12);
            updateHud();
          }
          continue;
        }

        // 低栏只有一个深度。在经过栏杆的瞬间计算脚底高度，避免越过后落地又被判撞。
        if (e.kind === 'low') {
          if (e.z > 0 || e.z + move <= 0 || Math.abs(e.lane - px) > .55 || invuln > 0) continue;
          const crossing = (e.z + move) / move;
          const feet = previousY + (pBot - previousY) * crossing;
          const sliding = previousSlide > dt * crossing && feet + slideTop < .32;
          if (!sliding && feet <= 1.02) return crash('撞上了低栏杆！跳或铲都能过');
          continue;
        }

        // 其他障碍仍按原来的碰撞窗口判断。
        if (e.z > 0.55 || e.z + (e.len || 0.8) < -0.45) continue;
        if (Math.abs(e.lane - px) > (e.kind==='buoy' ? .37 : .55)) continue;
        if (invuln > 0) continue;

        if (e.kind === 'buoy' && pBot < .75) return crash('碰到了浮标，沿星币弧线跑或跳过');
        if (e.kind === 'high') {
          // 高吊牌：只有滑铲能过
          if (!(player.slide > 0 && pTop < 0.72)) return crash('撞上了高吊牌！只能滑铲通过');
        } else if (e.kind === 'sign') {
          if (pBot < 2.25) return crash('撞上了警示牌！这条道走不通');
        } else if (e.kind === 'train') {
          const onRoof = player.roofTrain === e || player.slope?.train === e;
          if (!onRoof && pBot < ROOF_H - 0.25) {
            return crash(e.oncoming ? '被对向火车撞飞了！' : '撞上了火车！');
          }
        }
      }
    }

    function updateFx(dt) {
      if (shake > 0) shake = Math.max(0, shake - dt * 24);
      if (banner.ttl > 0) banner.ttl = Math.max(0, banner.ttl - dt);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 160 * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = floatTexts.length - 1; i >= 0; i--) {
        const f = floatTexts[i];
        f.y -= 30 * dt;
        f.life -= dt;
        if (f.life <= 0) floatTexts.splice(i, 1);
      }
    }

    // ---------- 渲染 ----------
    function render() {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.save();
      if (shake > 0.2) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

      const menu = phase === 'menu';
      const time = menu ? demoScroll / 2.2 : elapsed;
      art.bridge(menu ? demoScroll : dist,time);
      const visible = entities.slice();
      visible.sort((a,b) => b.z + (b.len || 0) - a.z - (a.len || 0));
      drawRunner(menu,visible,time);

      // 粒子与飘字
      for (const p of particles) {
        ctx.globalAlpha = clamp(p.life * 2.4, 0, 1);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      ctx.font = '900 12px sans-serif';
      ctx.textAlign = 'center';
      for (const f of floatTexts) {
        ctx.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(15,23,42,0.7)';
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
      }
      ctx.globalAlpha = 1;

      // 横幅：一张纸质小票，颜色只留在左侧一点。
      if (banner.ttl > 0 && phase === 'run') {
        const a = Math.min(1, banner.ttl * 1.8);
        ctx.globalAlpha = a;
        const bw = Math.min(W - 44, 244), bh = banner.sub ? 52 : 34;
        const bx = (W - bw) / 2, by = 42;
        const rr = (x, y, w, h, r) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); };
        ctx.fillStyle = 'rgba(31,17,22,0.22)';
        rr(bx, by + 3, bw, bh, 14); ctx.fill();
        const paper = ctx.createLinearGradient(0, by, 0, by + bh);
        paper.addColorStop(0, '#fff8e8'); paper.addColorStop(1, '#f1e2c9');
        ctx.fillStyle = paper; rr(bx, by, bw, bh, 14); ctx.fill();
        ctx.strokeStyle = 'rgba(96,58,48,0.22)'; ctx.lineWidth = 1;
        rr(bx + .5, by + .5, bw - 1, bh - 1, 13.5); ctx.stroke();
        ctx.fillStyle = banner.color;
        ctx.beginPath(); ctx.arc(bx + 16, by + bh / 2, 4, 0, Math.PI * 2); ctx.fill();
        ctx.textAlign = 'left';
        ctx.fillStyle = '#3a2830';
        ctx.font = '700 15px "Songti SC",STSong,serif';
        ctx.fillText(banner.text, bx + 28, by + (banner.sub ? 23 : 22));
        if (banner.sub) {
          ctx.fillStyle = '#7d6b72';
          ctx.font = '11px system-ui,sans-serif';
          ctx.fillText(banner.sub, bx + 28, by + 40);
        }
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }

    function drawRunner(menu,visible,time) {
      const x = sxAt(player.x,0);
      const base = menu ? H*.755 : groundY;
      const size = Math.min(laneGap*.99, H*.17);
      const y = base - player.y * pxPerM;
      const stride = menu ? demoScroll*2.3 : player.bob;
      const artRunner=root.SeleneRunnerArt;
      const pose=artRunner.pose(look,player,stride,player.lane-player.x,phase==='dying'?stumbleT:0);
      const surface=menu?0:Math.min(player.y,player.surfaceY||0);
      const cast=()=>{
        ctx.save();ctx.translate(x,base-surface*pxPerM);ctx.scale(size/100,size/100);
        artRunner.shadow(ctx,pose,(player.y-surface)*pxPerM/size,(x/W-.295)*.75);
        ctx.restore();
      };
      // 路面的投影被障碍物遮挡；上坡后再把影子落在坡面或车顶。
      if(!surface)cast();
      for(const e of visible)art.entity(e,time);
      if(surface)cast();
      ctx.save(); ctx.translate(x,y); ctx.scale(size/100,size/100);
      if (invuln>0) ctx.globalAlpha=.77+Math.cos(elapsed*20)*.2;
      artRunner.runner(ctx,pose,player);
      ctx.restore();
    }

    function loop(ts) {
      if (destroyed) return;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      // 固定上限的小步长，避免低帧率时跨过拾取窗口。
      const ticks = Math.max(1, Math.ceil(dt * 90));
      for (let i = 0; i < ticks; i++) step(dt / ticks);
      if (!paused) render();
      rafId = requestAnimationFrame(loop);
    }

    // ---------- UI 事件 ----------
    container.querySelector('#srStartBtn').onclick = startGame;
    container.querySelector('#srPickBtn').onclick = () => openPicker();
    container.querySelector('#srHeroBtn').onclick = () => {
      if (phase !== 'run') return;
      if (!paused) setPaused(true);
      openPicker();
    };
    container.querySelector('#srPauseBtn').onclick = () => {
      if (phase === 'run') setPaused(!paused);
    };
    container.querySelectorAll('#srDiffs .sr-pill').forEach((btn) => {
      btn.onclick = () => {
        diff = btn.dataset.diff;
        container.querySelectorAll('#srDiffs .sr-pill').forEach((b) => b.classList.toggle('active', b === btn));
        if (phase === 'over') {
          phase = 'menu';
          stage.dataset.phase = 'menu';
          startOv.style.display = 'flex';
          overOv.style.display = 'none';
          const best = getRecord() || {};
          startOv.querySelector('.sr-best').textContent = `最高 ${fmt(best.bestScore)} 分　·　最远 ${fmt(best.bestDistance)} m`;
          player.slide = player.y = player.lane = player.x = invuln = 0;
          player.jumping = false; player.roofTrain = player.slope = null;
          player.board = false;
          resetWorld();
        }
      };
    });
    const dailyBtn = container.querySelector('#srDailyBtn');
    dailyBtn.onclick = () => {
      dailyMode = !dailyMode;
      dailyBtn.setAttribute('aria-pressed', String(dailyMode));
    };
    container.querySelector('#srPickerClose').onclick = () => { picker.style.display = 'none'; };

    function openPicker() {
      picker.style.display = picker.style.display === 'none' ? 'block' : 'none';
    }

    function buildPickerStrip() {
      const strip = container.querySelector('#srStrip');
      strip.innerHTML = '';
      heroes.forEach((h, i) => {
        const b = document.createElement('button');
        b.className = 'sr-hero' + (i === heroIdx ? ' sel' : '');
        b.type = 'button';
        b.innerHTML = '<img alt=""/><span></span>';
        b.firstChild.src = h.src;
        b.lastChild.textContent = h.label;
        b.onclick = () => applyHero(i);
        strip.appendChild(b);
      });
    }

    // ---------- 启动 ----------
    heroes = buildHeroes();
    let savedHero = '';
    try { savedHero = localStorage.getItem(STORAGE_HERO) || ''; } catch {}
    const idx = heroes.findIndex((h) => h.id === savedHero);
    buildPickerStrip();
    applyHero(idx >= 0 ? idx : 0);
    resetWorld();
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);

    return {
      destroy() {
        if (phase === 'offer' || phase === 'dying') settleRun();
        destroyed = true;
        if (rafId) cancelAnimationFrame(rafId);
        if (resizeObs) resizeObs.disconnect();
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', release);
        window.removeEventListener('blur', blur);
        document.removeEventListener('visibilitychange', onVis);
        // 未结算的对局保留锁以触发防 S/L；已结束的静默清理
        if (phase === 'over') AC.abortRunQuiet(runToken);
      },
    };
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['subway-runner'] = {
    id: 'subway-runner',
    name: '暮光海桥',
    badge: '新游戏',
    desc: '横拖自由跑位，沿星币曲线绕过浮标、跃上电车',
    gradient: 'linear-gradient(145deg, #e58c7e, #625785)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="13" rx="3"/><path d="M5 10h14M9 16l-2 5M15 16l2 5M7 19h10"/><circle cx="9" cy="13" r="1" fill="currentColor"/><circle cx="15" cy="13" r="1" fill="currentColor"/></svg>',
    formatStat: (rec) => (rec && rec.bestScore ? `最高 ${fmt(rec.bestScore)} · 金币 ${fmt(rec.totalCoins || rec.bestCoins)}` : '海桥自由跑酷 · 横拖移动'),
    create: createSubwayRunner,
  };
})(typeof window !== 'undefined' ? window : globalThis);
