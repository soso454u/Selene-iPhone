const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){

// 暖木仓库推箱子 · 15 个经典可解关卡 + 60fps 丝滑推箱动画 + 礼盒粒子 + 选关
(function (root) {
  'use strict';

  // 15 个循序渐进的经典可解推箱子关卡
  const LEVELS = [
    { name: '初入仓库', map: ['  ##### ', '###   # ', '#.@$  # ', '### $.# ', '#.##$ # ', '# # . ##', '#$ *$$.#', '#   .  #', '########'] },
    { name: '双箱归位', map: ['#######', '#     #', '# . . #', '# $ $ #', '#  @  #', '#     #', '#######'] },
    { name: '走廊巧推', map: ['########', '#   #  #', '# $ $  #', '#      #', '#  @  .#', '#   # .#', '########'] },
    { name: '对称仓库', map: [' ####### ', '##  .  ##', '#  $#$  #', '# . @ . #', '#  $#$  #', '##  .  ##', ' ####### '] },
    { name: '回字绕行', map: ['########', '#  . . #', '#  $$  #', '#     ##', '#  @ $ #', '#    . #', '########'] },
    { name: '拐角腾挪', map: ['#########', '#   #   #', '# $ . $ #', '# . @ . #', '# $ . $ #', '#   #   #', '#########'] },
    { name: '三箱排阵', map: ['########', '#      #', '# .$$$ #', '# .@.  #', '#      #', '########'] },
    { name: '小桥流水', map: ['#########', '#       #', '# $ @ $ #', '## ### ##', '#  . .  #', '#       #', '#########'] },
    { name: '储物隔间', map: ['########', '#.  #  #', '# $ #  #', '#. $@$ #', '#   # .#', '########'] },
    { name: '十字中庭', map: ['  #####  ', '  # . #  ', '### $ ###', '#. $@$ .#', '### $ ###', '  # . #  ', '  #####  '] },
    { name: '双门暗道', map: ['#########', '# .   . #', '# $$#$$ #', '#   @   #', '#  .#.  #', '#########'] },
    { name: '阶梯仓库', map: ['  ######', '  #    #', '### $$ #', '#.. @  #', '#..$$###', '#    #  ', '######  '] },
    { name: '环岛运货', map: ['#########', '#   .   #', '# #$#$# #', '# . @ . #', '# #$#$# #', '#   .   #', '#########'] },
    { name: '错位入库', map: ['########', '#  . . #', '# $$ # #', '#  @ $ #', '### .  #', '  ######'] },
    { name: '终极仓库', map: ['#########', '# . # . #', '# $   $ #', '## #$# ##', '#   @   #', '# . $ . #', '#########'] },
  ];

  // 16~300 关：反向拉箱算法生成 100% 必可解的递增难度仓库（从 3 箱到 6 箱，步数深度逐关拉升）
  (function appendSolvableSokobanLevels() {
    const ROOM_NAMES = ['木香阁楼', '转角储藏', '双廊仓库', '暖灯密室', '中庭货栈', '回廊地窖', '星光货仓', '迷踪库房', '巧思仓库', '大师挑战'];
    function rng(seed) {
      let s = (seed * 1103515245 + 12345) >>> 0;
      return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    }
    const baseLen = LEVELS.length;
    function generate(idx, attempt=0) {
      const rand = rng((idx + 1) * 9973 + attempt*137);
      const tier = Math.floor((idx - baseLen) / 17);
      const rows = Math.min(10, 7 + Math.floor(tier / 2));
      const cols = Math.min(10, 8 + Math.floor((tier + 1) / 2));
      const boxCount = Math.min(6, 3 + Math.floor((idx - baseLen) / 22));
      const pullSteps = 15 + Math.min(50, Math.floor((idx-baseLen)*.4)) + idx%9;

      // 构建四周带墙 + 少量随机内柱的仓库
      const g = Array.from({ length: rows }, (_, r) =>
        Array.from({ length: cols }, (_, c) => (r === 0 || r === rows - 1 || c === 0 || c === cols - 1 ? '#' : ' '))
      );
      const pillars = 2 + Math.min(5, Math.floor((idx - baseLen) / 16));
      for (let k = 0; k < pillars; k++) {
        const pr = 2 + Math.floor(rand() * (rows - 4));
        const pc = 2 + Math.floor(rand() * (cols - 4));
        g[pr][pc] = '#';
      }

      // 收集内部空位并放置目标点（同时作为反向拉箱起点）
      const empties = [];
      for (let r = 1; r < rows - 1; r++) {
        for (let c = 1; c < cols - 1; c++) {
          if (g[r][c] === ' ') empties.push([r, c]);
        }
      }
      for (let i = empties.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [empties[i], empties[j]] = [empties[j], empties[i]];
      }
      const targets = empties.slice(0, boxCount);
      const boxes = targets.map(([r, c]) => ({ r, c }));
      let player = { r: empties[boxCount][0], c: empties[boxCount][1] };

      const hasBox = (r, c) => boxes.some((b) => b.r === r && b.c === c);
      const isFree = (r, c) => r > 0 && r < rows - 1 && c > 0 && c < cols - 1 && g[r][c] !== '#' && !hasBox(r, c);
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];

      // 记录工人走到拉箱位的真实路径。倒放路径即可从起点推回所有箱子。
      const path = [];
      for (let step = 0; step < pullSteps; step++) {
        const start=player.r*cols+player.c;
        const queue=[start], prev=new Map([[start,null]]);
        for(let i=0;i<queue.length;i++) {
          const pos=queue[i];
          for(const [dr,dc] of dirs) {
            const next=pos+dr*cols+dc;
            if(!prev.has(next) && isFree(Math.floor(pos/cols)+dr,pos%cols+dc)) {
              prev.set(next,pos); queue.push(next);
            }
          }
        }
        const pulls=[];
        for(const box of boxes) for(const [dr,dc] of dirs) {
          const to=(box.r+dr)*cols+box.c+dc;
          if(prev.has(to) && isFree(box.r+dr*2,box.c+dc*2)) pulls.push({box,dr,dc,to});
        }
        if(!pulls.length) break;
        const {box,dr,dc,to}=pulls[Math.floor(rand()*pulls.length)];
        const walk=[];
        for(let pos=to;pos!==start;pos=prev.get(pos)) walk.push(pos-prev.get(pos));
        path.push(...walk.reverse(),dr*cols+dc);
        box.r+=dr; box.c+=dc;
        player={r:box.r+dr,c:box.c+dc};
      }

      // 渲染成标准字符地图
      const tSet = new Set(targets.map(([r, c]) => `${r},${c}`));
      const bSet = new Set(boxes.map((b) => `${b.r},${b.c}`));
      const map = g.map((row, r) =>
        row.map((ch, c) => {
          if (ch === '#') return '#';
          const k = `${r},${c}`;
          const isT = tSet.has(k);
          const isB = bSet.has(k);
          const isP = player.r === r && player.c === c;
          if (isP) return isT ? '+' : '@';
          if (isB) return isT ? '*' : '$';
          if (isT) return '.';
          return ' ';
        }).join('')
      );
      if(!map.some(row=>row.includes('$')) || (attempt<8 && map.join('').split('$').length<3)) return generate(idx,attempt+1);
      return {map, solution:path.reverse().map(d=>-d)};
    }
    for (let idx=baseLen;idx<300;idx++) {
      let layout;
      LEVELS.push({name:ROOM_NAMES[(idx-baseLen)%ROOM_NAMES.length],
        get map() { return (layout ||= generate(idx)).map; },
        get solution() { return (layout ||= generate(idx)).solution; }
      });
    }
  })();

  function createSokobanGame({ container, onSaveRecord, getRecord }) {
    const state = {
      levelIdx: Math.min(Math.max((getRecord()?.level || 1) - 1, getRecord()?.cleared || 0), LEVELS.length - 1),
      walls: [],
      targets: new Set(),
      boxes: [], // [{ id, r, c, x, y }]
      player: { r: 0, c: 0, x: 0, y: 0, facing: 'down' },
      rows: 0,
      cols: 0,
      steps: 0,
      maxSteps: 60,
      undoLeft: 3,
      usedUndo: false,
      pushes: 0,
      history: [],
      particles: [],
      won: false,
      failed: false,
      pickerOpen: false,
      heroPickerOpen: false,
      startTs: Date.now(),
      raf: null,
    };

    const keyOf = (r, c) => `${r},${c}`;
    const boxAt = (r, c) => state.boxes.find((b) => b.r === r && b.c === c);

    function loadLevel(idx) {
      const safe = ((idx % LEVELS.length) + LEVELS.length) % LEVELS.length;
      state.levelIdx = safe;
      const lines = LEVELS[safe].map;
      state.rows = lines.length;
      state.cols = Math.max(...lines.map((l) => l.length));
      state.walls = Array.from({ length: state.rows }, () => Array(state.cols).fill(false));
      state.targets = new Set();
      state.boxes = [];
      state.history = [];
      state.particles = [];
      state.steps = 0;
      state.pushes = 0;
      state.won = false;
      state.failed = false;
      state.undoLeft = 3;
      state.usedUndo = false;
      state.pickerOpen = false;
      state.heroPickerOpen = false;
      state.startTs = Date.now();

      let bid = 1;
      for (let r = 0; r < state.rows; r++) {
        for (let c = 0; c < lines[r].length; c++) {
          const ch = lines[r][c];
          if (ch === '#') state.walls[r][c] = true;
          else if (ch === '.') state.targets.add(keyOf(r, c));
          else if (ch === '$') state.boxes.push({ id: bid++, r, c, x: c, y: r });
          else if (ch === '*') { state.targets.add(keyOf(r, c)); state.boxes.push({ id: bid++, r, c, x: c, y: r }); }
          else if (ch === '@') state.player = { r, c, x: c, y: r, facing: 'down' };
          else if (ch === '+') { state.targets.add(keyOf(r, c)); state.player = { r, c, x: c, y: r, facing: 'down' }; }
        }
      }
      state.maxSteps = Math.max((LEVELS[safe].solution?.length || 0)+12,36, Math.min(130, 28 + state.boxes.length * 14 + Math.floor(safe * 0.6)));
      // 标记墙外空地，避免地图边角多出多余地板块
      state.outside = Array.from({ length: state.rows }, () => Array(state.cols).fill(false));
      const q = [];
      for (let r = 0; r < state.rows; r++) {
        for (let c = 0; c < state.cols; c++) {
          if ((r === 0 || r === state.rows - 1 || c === 0 || c === state.cols - 1) && !state.walls[r][c]) {
            state.outside[r][c] = true;
            q.push([r, c]);
          }
        }
      }
      while (q.length) {
        const [r, c] = q.shift();
        for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols && !state.walls[nr][nc] && !state.outside[nr][nc]) {
            state.outside[nr][nc] = true;
            q.push([nr, nc]);
          }
        }
      }
      updateHud();
      renderModal();
    }

    function spawnSpark(c, r, color = '#fde047') {
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI * 2 * i) / 10;
        state.particles.push({
          x: c + 0.5, y: r + 0.5,
          vx: Math.cos(a) * 0.08, vy: Math.sin(a) * 0.08,
          color, ttl: 18,
        });
      }
    }

    function move(dr, dc) {
      if (state.won || state.failed || state.pickerOpen || state.heroPickerOpen) return;
      state.player.facing = dr < 0 ? 'up' : dr > 0 ? 'down' : dc < 0 ? 'left' : 'right';
      const nr = state.player.r + dr;
      const nc = state.player.c + dc;
      if (nr < 0 || nr >= state.rows || nc < 0 || nc >= state.cols || state.walls[nr][nc]) return;

      const box = boxAt(nr, nc);
      let pushedBox = null;
      if (box) {
        const br = nr + dr;
        const bc = nc + dc;
        if (br < 0 || br >= state.rows || bc < 0 || bc >= state.cols || state.walls[br][bc] || boxAt(br, bc)) return;
        pushedBox = { id: box.id, prevR: box.r, prevC: box.c };
        box.r = br;
        box.c = bc;
        state.pushes += 1;
        if (state.targets.has(keyOf(br, bc))) spawnSpark(bc, br, '#4ade80');
      }

      state.history.push({ prevR: state.player.r, prevC: state.player.c, pushedBox });
      state.player.r = nr;
      state.player.c = nc;
      state.steps += 1;

      const allDone = [...state.targets].every((k) => {
        const [tr, tc] = k.split(',').map(Number);
        return Boolean(boxAt(tr, tc));
      });
      if (allDone) {
        state.won = true;
        const rec = getRecord() || {};
        const doneSet = new Set(Array.isArray(rec.clearedIds) ? rec.clearedIds : []);
        doneSet.add(state.levelIdx);
        const _skSec = Math.max(1, Math.round((Date.now() - state.startTs) / 1000)); const _skPrev = Number(rec.fastestSec) || 0; onSaveRecord({ level: Math.max(rec.level || 1, Math.min(LEVELS.length, state.levelIdx + 2)),
          cleared: doneSet.size,
          clearedIds: [...doneSet], fastestSec: _skPrev ? Math.min(_skPrev, _skSec) : _skSec, lastSec: _skSec, noUndoClear: Boolean(rec.noUndoClear || !state.usedUndo) });
        renderModal();
      } else if (state.steps >= state.maxSteps) {
        state.failed = true;
        renderModal();
      }
      updateHud();
    }

    function undo() {
      if (!state.history.length || state.won || state.failed || state.undoLeft <= 0) return;
      state.undoLeft -= 1;
      state.usedUndo = true;
      const last = state.history.pop();
      state.player.r = last.prevR;
      state.player.c = last.prevC;
      if (last.pushedBox) {
        const box = state.boxes.find((b) => b.id === last.pushedBox.id);
        if (box) { box.r = last.pushedBox.prevR; box.c = last.pushedBox.prevC; }
        state.pushes = Math.max(0, state.pushes - 1);
      }
      state.steps = Math.max(0, state.steps - 1);
      updateHud();
    }

    // 内置 5 位联动角色 + 全部已保存的多套 Q 版捏人形象
    const HEROES = [
      { id: 'selene', label: '💜 Selene', src: asset('selene-chibi.svg'), scale: 1.12 },
      { id: 'usagi', label: '🐰 乌萨奇', src: asset('usagi.png'), scale: 1.12 },
      { id: 'hachi', label: '🐱 小八', src: asset('hachi_stand.png'), scale: 1.12 },
      { id: 'chii', label: '🐹 吉伊', src: asset('chii.gif'), scale: 1.08 },
      { id: 'dog', label: '🐶 这狗', src: asset('dog.gif'), scale: 1.06 },
    ];
    if (root.SeleneAvatarMaker && typeof root.SeleneAvatarMaker.renderAvatarSVG === 'function') {
      const PRESETS = [
        { id: 'pre-cyber', label: '⚡ 赛博少年', cfg: { species: 9, skin: 1, hairStyle: 14, hairColor: 11, eyeStyle: 4, eyeColor: 6, mouthStyle: 7, blush: 5, headAcc: 11, glasses: 0, outfit: 12, outfitColor: 4, handItem: 4, bg: 4 } },
        { id: 'pre-rock', label: '🎸 摇滚学长', cfg: { species: 0, skin: 2, hairStyle: 15, hairColor: 6, eyeStyle: 8, eyeColor: 8, mouthStyle: 6, blush: 3, headAcc: 14, glasses: 0, outfit: 10, outfitColor: 6, handItem: 10, bg: 4 } },
        { id: 'pre-sword', label: '🗡️ 古风剑客', cfg: { species: 0, skin: 0, hairStyle: 17, hairColor: 7, eyeStyle: 2, eyeColor: 2, mouthStyle: 1, blush: 5, headAcc: 15, glasses: 0, outfit: 19, outfitColor: 9, handItem: 6, bg: 4 } },
        { id: 'pre-witch', label: '🧙 魔法少女', cfg: { species: 5, skin: 0, hairStyle: 11, hairColor: 0, eyeStyle: 9, eyeColor: 9, mouthStyle: 0, blush: 0, headAcc: 8, glasses: 0, outfit: 4, outfitColor: 0, handItem: 1, bg: 4 } },
        { id: 'pre-bunny', label: '🍓 甜心兔娘', cfg: { species: 2, skin: 1, hairStyle: 1, hairColor: 1, eyeStyle: 5, eyeColor: 1, mouthStyle: 5, blush: 4, headAcc: 3, glasses: 0, outfit: 18, outfitColor: 1, handItem: 2, bg: 4 } },
        { id: 'pre-fox', label: '🦊 狐仙大人', cfg: { species: 6, skin: 0, hairStyle: 20, hairColor: 7, eyeStyle: 2, eyeColor: 4, mouthStyle: 7, blush: 1, headAcc: 1, glasses: 0, outfit: 7, outfitColor: 6, handItem: 5, bg: 4 } },
      ];
      PRESETS.forEach((p) => {
        const uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(root.SeleneAvatarMaker.renderAvatarSVG(p.cfg));
        HEROES.push({ id: p.id, label: p.label, src: uri, scale: 1.14 });
      });
    }
    try {
      const savedWardrobe = JSON.parse(localStorage.getItem('selene_phone_saved_avatars_v1') || '[]');
      if (Array.isArray(savedWardrobe) && savedWardrobe.length) {
        savedWardrobe.slice().reverse().forEach((av) => {
          if (av && av.svgUri) {
            HEROES.unshift({ id: av.id, label: `✨ ${av.name || '我的Q版'}`, src: root.SeleneAvatarMaker?.wardrobeUri(av)||av.svgUri, scale: 1.14, isCustom: true });
          }
        });
      } else {
        const customSvg = localStorage.getItem('selene_phone_custom_avatar_svg_v1');
        if (customSvg) HEROES.unshift({ id: 'custom', label: '✨ 我的Q版', src: customSvg, scale: 1.14, isCustom: true });
      }
    } catch (_) {}
    let savedHero = 'selene';
    try { savedHero = localStorage.getItem('selene_sokoban_hero') || 'selene'; } catch (_) {}
    let heroIdx = Math.max(0, HEROES.findIndex((h) => h.id === savedHero));
    const heroImgs = HEROES.map((h) => {
      const img = new Image();
      const entry = { ...h, img, ready: false };
      img.onload = () => { entry.ready = true; };
      img.src = h.src;
      return entry;
    });

    // 推箱子仅保留主角本体，不渲染随行弹跳宠物

    function draw() {
      const w = LOGICAL_SIZE;
      const h = LOGICAL_SIZE;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.clearRect(0, 0, w, h);

      // 平滑插值位置
      state.player.x += (state.player.c - state.player.x) * 0.34;
      state.player.y += (state.player.r - state.player.y) * 0.34;
      for (const b of state.boxes) {
        b.x += (b.c - b.x) * 0.34;
        b.y += (b.r - b.y) * 0.34;
      }

      const cell = Math.floor(Math.min((w - 10) / state.cols, (h - 10) / state.rows));
      const ox = Math.floor((w - cell * state.cols) / 2);
      const oy = Math.floor((h - cell * state.rows) / 2);

      // 地板与立体石砖墙（跳过墙外空地，画面更利落）
      for (let r = 0; r < state.rows; r++) {
        for (let c = 0; c < state.cols; c++) {
          const x = ox + c * cell;
          const y = oy + r * cell;
          if (state.walls[r][c]) {
            ctx.fillStyle = '#5c4b3c';
            ctx.beginPath(); ctx.roundRect(x + 1, y + 1, cell - 2, cell - 2, 6); ctx.fill();
            ctx.fillStyle = '#8b735b';
            ctx.beginPath(); ctx.roundRect(x + 2, y + 2, cell - 4, cell - 7, 5); ctx.fill();
            ctx.fillStyle = 'rgba(255,244,224,0.22)';
            ctx.fillRect(x + 4, y + 3, cell - 8, 3);
            continue;
          }
          if (state.outside && state.outside[r]?.[c]) continue;
          // 暖木地板
          ctx.fillStyle = (r + c) % 2 === 0 ? '#f3e7d3' : '#eadbc2';
          ctx.fillRect(x, y, cell, cell);

          // 目标发光圆环
          if (state.targets.has(keyOf(r, c))) {
            ctx.fillStyle = 'rgba(244, 63, 94, 0.2)';
            ctx.beginPath(); ctx.arc(x + cell / 2, y + cell / 2, cell * 0.32, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f43f5e';
            ctx.beginPath(); ctx.arc(x + cell / 2, y + cell / 2, cell * 0.14, 0, Math.PI * 2); ctx.fill();
          }
        }
      }

      // 立体木箱 / 归位金箱
      for (const b of state.boxes) {
        const x = ox + b.x * cell;
        const y = oy + b.y * cell;
        const ok = state.targets.has(keyOf(b.r, b.c));
        // 投影
        ctx.fillStyle = 'rgba(60, 40, 20, 0.24)';
        ctx.beginPath(); ctx.roundRect(x + 4, y + 7, cell - 8, cell - 7, 7); ctx.fill();
        // 箱体
        ctx.fillStyle = ok ? '#15803d' : '#9a5818';
        ctx.beginPath(); ctx.roundRect(x + 3, y + 3, cell - 6, cell - 6, 7); ctx.fill();
        ctx.fillStyle = ok ? '#4ade80' : '#f59e0b';
        ctx.beginPath(); ctx.roundRect(x + 4, y + 4, cell - 8, cell - 10, 6); ctx.fill();
        // 木板交叉纹理
        ctx.strokeStyle = ok ? '#dcfce7' : '#fef3c7';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 8, y + 8, cell - 16, cell - 16);
        if (ok) {
          ctx.fillStyle = '#ffffff';
          ctx.font = `900 ${Math.max(11, Math.floor(cell * 0.36))}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✓', x + cell / 2, y + cell / 2);
        }
      }

      // 搬运工角色（支持 Selene / 乌萨奇 / 这狗 联动素材）
      const px = ox + (state.player.x + 0.5) * cell;
      const py = oy + (state.player.y + 0.5) * cell;
      const pr = cell * 0.36;
      ctx.fillStyle = 'rgba(40,30,20,0.24)';
      ctx.beginPath(); ctx.ellipse(px, py + pr * 0.92, pr * 0.88, pr * 0.3, 0, 0, Math.PI * 2); ctx.fill();
      const activeHero = heroImgs[heroIdx];
      if (activeHero && activeHero.ready) {
        ctx.save();
        ctx.translate(px, py);
        if (state.player.facing === 'left') ctx.scale(-1, 1);
        const maxSide = cell * (activeHero.scale || 1.1);
        const nw = activeHero.img.naturalWidth || 1;
        const nh = activeHero.img.naturalHeight || 1;
        const ratio = nw / nh;
        let drawW = maxSide;
        let drawH = maxSide;
        if (ratio >= 1) drawH = maxSide / ratio;
        else drawW = maxSide * ratio;
        ctx.drawImage(activeHero.img, -drawW / 2, -drawH * 0.55, drawW, drawH);
        ctx.restore();
      } else {
        // 小耳朵
        ctx.fillStyle = '#6366f1';
        ctx.beginPath(); ctx.arc(px - pr * 0.55, py - pr * 0.65, pr * 0.32, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(px + pr * 0.55, py - pr * 0.65, pr * 0.32, 0, Math.PI * 2); ctx.fill();
        // 身体
        ctx.fillStyle = '#818cf8';
        ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
        // 朝向眼睛
        const ex = state.player.facing === 'left' ? -2.5 : state.player.facing === 'right' ? 2.5 : 0;
        const ey = state.player.facing === 'up' ? -2.5 : state.player.facing === 'down' ? 1.5 : 0;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(px - pr * 0.32 + ex, py - 1 + ey, 2.8, 0, Math.PI * 2);
        ctx.arc(px + pr * 0.32 + ex, py - 1 + ey, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1e1b4b';
        ctx.beginPath();
        ctx.arc(px - pr * 0.32 + ex * 1.2, py - 1 + ey * 1.2, 1.4, 0, Math.PI * 2);
        ctx.arc(px + pr * 0.32 + ex * 1.2, py - 1 + ey * 1.2, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }


      // 归位粒子
      for (let i = state.particles.length - 1; i >= 0; i--) {
        const pt = state.particles[i];
        pt.x += pt.vx; pt.y += pt.vy; pt.ttl--;
        ctx.save();
        ctx.globalAlpha = pt.ttl / 18;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(ox + pt.x * cell, oy + pt.y * cell, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (pt.ttl <= 0) state.particles.splice(i, 1);
      }

      state.raf = requestAnimationFrame(draw);
    }

    container.innerHTML = `
      <div class="mg-hud" style="gap:5px;flex-wrap:nowrap">
        <button class="pc-level-pill" id="skLvlPill" style="flex:1 1 auto;min-width:0;padding:5px 9px;font-size:11px">1/300</button>
        <div class="mg-chip" style="padding:4px 7px;flex:0 0 auto"><span class="label">步</span><span id="skSteps">0</span></div>
        <button class="mg-btn soft" id="skHeroBtn" style="padding:6px 8px;flex:0 0 auto" title="切换推箱子角色">💜 Selene</button>
          <button class="mg-btn soft" id="skMakeHero" style="padding:6px 8px" title="自己捏推箱子Q版主角">🎨</button>
        <button class="mg-btn soft" id="skUndo" style="padding:6px 8px;flex:0 0 auto">撤回</button>
        <button class="mg-btn soft" id="skReset" style="padding:6px 8px;flex:0 0 auto">重开</button>
      </div>
      <div class="sk-board-wrap">
        <canvas class="sk-canvas" id="skCanvas" width="354" height="354" style="background:#3a2f26"></canvas>
      </div>
      <div class="mg-dpad">
        <button class="tt-key d-up" id="skUp">▲</button>
        <button class="tt-key d-left" id="skLeft">◀</button>
        <button class="tt-key d-down" id="skDown">▼</button>
        <button class="tt-key d-right" id="skRight">▶</button>
      </div>
      <div class="mg-tip">滑动棋盘或按键推箱子 · 点顶部关卡名可切换 300 关</div>
      <div id="skModalHost"></div>
    `;

    const LOGICAL_SIZE = 354;
    const DPR = Math.min(3, Math.max(2, window.devicePixelRatio || 2));
    const canvas = container.querySelector('#skCanvas');
    canvas.width = Math.round(LOGICAL_SIZE * DPR);
    canvas.height = Math.round(LOGICAL_SIZE * DPR);
    canvas.style.width = `${LOGICAL_SIZE}px`;
    canvas.style.height = `${LOGICAL_SIZE}px`;
    const ctx = canvas.getContext('2d');
    const modalHost = container.querySelector('#skModalHost');

    container.querySelector('#skUp').onclick = () => move(-1, 0);
    container.querySelector('#skDown').onclick = () => move(1, 0);
    container.querySelector('#skLeft').onclick = () => move(0, -1);
    container.querySelector('#skRight').onclick = () => move(0, 1);
    const heroBtn = container.querySelector('#skHeroBtn');
    const syncHeroBtn = () => { heroBtn.textContent = HEROES[heroIdx].label; };
    syncHeroBtn();
    heroBtn.onclick = () => {
      state.heroPickerOpen = true;
      state.pickerOpen = false;
      renderModal();
    };
    container.querySelector('#skUndo').onclick = undo;
    container.querySelector('#skReset').onclick = () => loadLevel(state.levelIdx);
    const makeHeroBtn = container.querySelector('#skMakeHero');
    if (makeHeroBtn) makeHeroBtn.onclick = () => {
      if (window.SeleneGameCenter && typeof window.SeleneGameCenter.openGame === 'function') {
        window.SeleneGameCenter.openGame('avatar-maker');
      }
    };
    container.querySelector('#skLvlPill').onclick = () => { state.pickerOpen = true; renderModal(); };

    window.SeleneSwipe.bind(canvas, move, { distance: 24, repeat: true });

    function onKeyDown(e) {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
      if (e.key === 'ArrowUp' || e.key === 'w') move(-1, 0);
      else if (e.key === 'ArrowDown' || e.key === 's') move(1, 0);
      else if (e.key === 'ArrowLeft' || e.key === 'a') move(0, -1);
      else if (e.key === 'ArrowRight' || e.key === 'd') move(0, 1);
      else if (e.key === 'z' || e.key === 'Backspace') undo();
    }
    window.addEventListener('keydown', onKeyDown);

    function updateHud() {
      container.querySelector('#skLvlPill').textContent = `${state.levelIdx + 1}/${LEVELS.length} · ${LEVELS[state.levelIdx].name}`;
      container.querySelector('#skSteps').textContent = `${state.steps}/${state.maxSteps}`;
      const uBtn = container.querySelector('#skUndo');
      if (uBtn) { uBtn.textContent = `撤回(${state.undoLeft})`; uBtn.disabled = state.undoLeft <= 0 || !state.history.length; }
      const pEl = container.querySelector('#skPushes'); if (pEl) pEl.textContent = String(state.pushes);
    }

    function renderModal() {
      if (state.heroPickerOpen) {
        modalHost.innerHTML = `
          <div class="mg-overlay">
            <div class="mg-modal pc-picker-modal">
              <div class="mg-modal-title">选择推箱子角色（一键直选）</div>
              <div class="sk-hero-grid" id="skHeroGrid"></div>
              <div class="mg-modal-actions" style="margin-top:12px">
                <button class="mg-btn soft" id="skGoMakeHero">🎨 捏新角色</button>
                <button class="mg-btn" id="skCloseHeroPicker">返回游戏</button>
              </div>
            </div>
          </div>
        `;
        const hGrid = modalHost.querySelector('#skHeroGrid');
        HEROES.forEach((h, idx) => {
          const card = document.createElement('button');
          card.type = 'button';
          card.className = `sk-hero-card${idx === heroIdx ? ' active' : ''}`;
          card.innerHTML = `
            <div class="sk-hero-thumb"><img src="${h.src}" alt=""></div>
            <div class="sk-hero-name">${h.label}</div>
          `;
          card.onclick = () => {
            heroIdx = idx;
            try { localStorage.setItem('selene_sokoban_hero', h.id); } catch (_) {}
            syncHeroBtn();
            state.heroPickerOpen = false;
            renderModal();
          };
          hGrid.appendChild(card);
        });
        modalHost.querySelector('#skGoMakeHero').onclick = () => {
          if (window.SeleneGameCenter && typeof window.SeleneGameCenter.openGame === 'function') {
            window.SeleneGameCenter.openGame('avatar-maker');
          }
        };
        modalHost.querySelector('#skCloseHeroPicker').onclick = () => {
          state.heroPickerOpen = false;
          renderModal();
        };
        return;
      }

      if (state.pickerOpen) {
        const doneSet = new Set(Array.isArray(getRecord()?.clearedIds) ? getRecord().clearedIds : []);
        modalHost.innerHTML = `
          <div class="mg-overlay">
            <div class="mg-modal pc-picker-modal">
              <div class="mg-modal-title">推箱子 · 选择关卡（300关）</div>
              <div class="pc-level-grid" id="skLvlGrid"></div>
              <div class="mg-modal-actions" style="margin-top:12px">
                <button class="mg-btn soft" id="skClosePicker">返回游戏</button>
              </div>
            </div>
          </div>
        `;
        const gridEl = modalHost.querySelector('#skLvlGrid');
        const maxUnlocked = Math.min(LEVELS.length - 1, Math.max(doneSet.size,(getRecord()?.level||1)-1));
        LEVELS.forEach((lvl, idx) => {
          const b = document.createElement('button');
          b.type = 'button';
          const locked = idx > maxUnlocked && !doneSet.has(idx);
          b.className = `pc-lvl-item${idx === state.levelIdx ? ' current' : ''}${doneSet.has(idx) ? ' done' : ''}${locked ? ' locked' : ''}`;
          b.disabled = locked;
          b.innerHTML = `<strong>${locked ? '🔒' : idx + 1}</strong><span>${lvl.name}</span>${doneSet.has(idx) ? '<em>✓</em>' : ''}`;
          if (!locked) b.onclick = () => loadLevel(idx);
          gridEl.appendChild(b);
        });
        modalHost.querySelector('.pc-level-grid .current')?.scrollIntoView({block:'nearest'});
        modalHost.querySelector('#skClosePicker').onclick = () => { state.pickerOpen = false; renderModal(); };
        return;
      }

      if (state.failed) {
        modalHost.innerHTML = `
          <div class="mg-overlay">
            <div class="mg-modal">
              <div class="mg-modal-title">⏱️ 步数耗尽啦</div>
              <div class="mg-modal-desc">本关限 <b>${state.maxSteps}</b> 步，再规划一下推箱路线吧！</div>
              <div class="mg-modal-actions">
                <button class="mg-btn" id="skFailRetry">重开本关</button>
              </div>
            </div>
          </div>
        `;
        modalHost.querySelector('#skFailRetry').onclick = () => loadLevel(state.levelIdx);
        return;
      }

      if (!state.won) { modalHost.innerHTML = ''; return; }
      const hasNext = state.levelIdx + 1 < LEVELS.length;
      modalHost.innerHTML = `
        <div class="mg-overlay">
          <div class="mg-modal">
            <div class="mg-modal-title">📦 全部入库！</div>
            <div class="mg-modal-desc">用了 <b>${state.steps}</b> 步（推箱 ${state.pushes} 次）完成「${LEVELS[state.levelIdx].name}」</div>
            <div class="mg-modal-actions">
              <button class="mg-btn soft" id="skReplay">重玩本关</button>
              <button class="mg-btn" id="skNext">${hasNext ? '下一关' : '回到第1关'}</button>
            </div>
          </div>
        </div>
      `;
      modalHost.querySelector('#skReplay').onclick = () => loadLevel(state.levelIdx);
      modalHost.querySelector('#skNext').onclick = () => loadLevel(state.levelIdx + 1);
    }

    loadLevel(state.levelIdx);
    state.raf = requestAnimationFrame(draw);

    return {
      destroy() {
        window.removeEventListener('keydown', onKeyDown);
        if (state.raf) cancelAnimationFrame(state.raf);
      },
    };
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['sokoban'] = {
    id: 'sokoban',
    name: '暖木推箱子',
    badge: '300关',
    desc: '限时步数挑战 + 限次撤回 + 11+角色一键直选',
    gradient: 'linear-gradient(145deg, #fbbf24, #d97706)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 12h16M12 4v16"/></svg>',
    formatStat: (rec) => (rec?.cleared ? `已通关 ${rec.cleared}/${LEVELS.length} 关` : `共 ${LEVELS.length} 个精选关卡`),
    create: createSokobanGame,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
