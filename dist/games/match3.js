const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){

// 甜点消消乐 · 60fps 丝滑动画 + 300 关收集/破冰 + L/T 炸弹 + 彩虹球 + 道具版
(function (root) {
  'use strict';

  const SIZE = 8;
  const CELL = 40;
  const PAD = 8;
  const CANVAS_SIZE = SIZE * CELL + PAD * 2; // 336

  // 6 种 Q 弹甜点糖果配色
  const CANDIES = [
    { name: '草莓糖', c1: '#ff9ec2', c2: '#ff3b7f', dark: '#b81753', shape: 'heart' },
    { name: '柠檬星', c1: '#fff08a', c2: '#ffb703', dark: '#b87400', shape: 'star' },
    { name: '青柠叶', c1: '#95f9a6', c2: '#22c55e', dark: '#137a3a', shape: 'clover' },
    { name: '蓝莓钻', c1: '#93d5ff', c2: '#2563eb', dark: '#153a99', shape: 'drop' },
    { name: '葡萄球', c1: '#e0b3ff', c2: '#8b5cf6', dark: '#5426b8', shape: 'berry' },
    { name: '蜜桃晶', c1: '#ffd099', c2: '#f97316', dark: '#b34205', shape: 'diamond' },
  ];

  // 300 个递增难度关卡（前期轻松爽滑，中后期步数收紧 + 双层厚冰 + 高收集目标）
  const LEVELS = Array.from({ length: 300 }, (_, i) => {
    const lvl = i + 1;
    const tier = Math.floor(i/30), stage = i%10;
    const moves = 40 - Math.min(8, tier) - Math.floor(stage/3);
    const targetScore = Math.min(5600,1200+i*90,2600+tier*295+stage*65);
    const icePattern = i ? (i<30 ? i%4 : (i+tier)%9) : -1;
    const collectType = (i+Math.floor(i/9))%CANDIES.length;
    const collectNeed = 10 + tier + Math.floor(stage*.65);
    return {
      id: lvl,
      moves,
      targetScore,
      icePattern,
      collectType,
      collectNeed,
      stars: [targetScore, Math.round(targetScore * 1.45), Math.round(targetScore * 1.95)],
    };
  });

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function createMatch3Game({ container, onSaveRecord, getRecord }) {
    let uidSeq = 1;
    const state = {
      levelIdx: Math.min(Math.max((getRecord()?.maxLevel || 1) - 1, getRecord()?.cleared || 0), LEVELS.length - 1),
      board: [], // 8x8 tile objects: { id, type, special, x, y, scale, alpha, bounce }
      ice: [],   // 8x8 number (0=无冰, 1=薄冰, 2=厚冰)
      score: 0,
      moves: 20,
      collected: 0,
      iceLeft: 0,
      combo: 0,
      selected: null,
      phase: 'idle', // idle | swap | revert | clear | fall | shuffle
      anim: null,
      particles: [],
      beams: [],
      floats: [],
      hintPair: null,
      idleMs: 0,
      shake: 0,
      hammerMode: false,
      pickerOpen: false,
      won: false,
      over: false,
      tools: { hammer: 2, shuffle: 2, addMoves: 1 },
      usedBooster: false,
      startTs: Date.now(),
      raf: null,
      lastTs: 0,
    };

    const curLevel = () => LEVELS[state.levelIdx];
    const cellX = (c) => PAD + c * CELL + CELL / 2;
    const cellY = (r) => PAD + r * CELL + CELL / 2;

    function makeTile(type, r, c, special = null, startY = null) {
      return {
        id: uidSeq++,
        type,
        special, // null | 'row' | 'col' | 'wrap' | 'bomb'
        x: cellX(c),
        y: startY !== null ? startY : cellY(r),
        tx: cellX(c),
        ty: cellY(r),
        scale: 1,
        alpha: 1,
      };
    }

    function buildIce(pattern) {
      const ice = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
      let count = 0;
      if (pattern < 0) return { ice, count };
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          let v = 0;
          if (pattern === 0 && r >= 2 && r <= 5 && c >= 2 && c <= 5) v = 1;
          else if (pattern === 1 && (r === 3 || r === 4) && c >= 1 && c <= 6) v = 2;
          else if (pattern === 2 && ((r + c) % 2 === 0) && r >= 1 && r <= 6 && c >= 1 && c <= 6) v = 1;
          else if (pattern === 3 && ((r === 1 || r === 6 || c === 1 || c === 6) && r >= 1 && r <= 6 && c >= 1 && c <= 6)) v = 1;
          else if (pattern === 4 && (r===c || r+c===7)) v=1;
          else if (pattern === 5 && Math.abs(r-3.5)+Math.abs(c-3.5)===4) v=1;
          else if (pattern === 6 && (c===2 || c===5)) v=r%3===1?2:1;
          else if (pattern === 7 && (r+c)%4===1) v=1;
          else if (pattern === 8 && Math.min(r,7-r)<2 && Math.min(c,7-c)<2) v=1;
          if (v > 0) { ice[r][c] = v; count += v; }
        }
      }
      return { ice, count };
    }

    function initBoard() {
      state.board = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          let t = Math.floor(Math.random() * CANDIES.length);
          while (
            (c >= 2 && state.board[r][c - 1].type === t && state.board[r][c - 2].type === t) ||
            (r >= 2 && state.board[r - 1][c].type === t && state.board[r - 2][c].type === t)
          ) {
            t = Math.floor(Math.random() * CANDIES.length);
          }
          state.board[r][c] = makeTile(t, r, c, null, cellY(r) - (SIZE - r) * 16 - 40);
        }
      }
      if (!findHintMove()) shuffleBoard(false);
    }

    function loadLevel(idx) {
      const safe = ((idx % LEVELS.length) + LEVELS.length) % LEVELS.length;
      state.levelIdx = safe;
      const lvl = LEVELS[safe];
      state.score = 0;
      state.moves = lvl.moves;
      state.collected = 0;
      state.combo = 0;
      state.selected = null;
      state.hammerMode = false;
      state.pickerOpen = false;
      state.won = false;
      state.over = false;
      state.tools = { hammer: safe >= 35 ? 1 : 2, shuffle: safe >= 35 ? 1 : 2, addMoves: 1 };
      state.usedBooster = false;
      state.startTs = Date.now();
      state.particles = [];
      state.beams = [];
      state.floats = [];
      state.hintPair = null;
      state.idleMs = 0;
      const iceData = buildIce(lvl.icePattern);
      state.ice = iceData.ice;
      state.iceLeft = iceData.count;
      initBoard();
      // 开场下落动画
      state.phase = 'fall';
      state.anim = { t: 0, dur: 380 };
      updateHud();
      renderModal();
    }

    // 匹配检测（支持 3连、4连条纹、L/T 包装炸弹、5连彩虹球）
    function findMatches() {
      const hRuns = [];
      const vRuns = [];

      for (let r = 0; r < SIZE; r++) {
        let c = 0;
        while (c < SIZE) {
          const tile = state.board[r][c];
          if (!tile || tile.special === 'bomb') { c++; continue; }
          let end = c + 1;
          while (end < SIZE && state.board[r][end] && state.board[r][end].special !== 'bomb' && state.board[r][end].type === tile.type) end++;
          if (end - c >= 3) hRuns.push({ r, c1: c, c2: end - 1, type: tile.type, cells: Array.from({ length: end - c }, (_, k) => [r, c + k]) });
          c = end;
        }
      }

      for (let c = 0; c < SIZE; c++) {
        let r = 0;
        while (r < SIZE) {
          const tile = state.board[r][c];
          if (!tile || tile.special === 'bomb') { r++; continue; }
          let end = r + 1;
          while (end < SIZE && state.board[end][c] && state.board[end][c].special !== 'bomb' && state.board[end][c].type === tile.type) end++;
          if (end - r >= 3) vRuns.push({ c, r1: r, r2: end - 1, type: tile.type, cells: Array.from({ length: end - r }, (_, k) => [r + k, c]) });
          r = end;
        }
      }

      const matched = new Set();
      const specials = [];
      const usedCross = new Set();

      // 检测 L/T 交叉生成包装炸弹
      for (const h of hRuns) {
        for (const v of vRuns) {
          if (h.type !== v.type) continue;
          if (v.c >= h.c1 && v.c <= h.c2 && h.r >= v.r1 && h.r <= v.r2) {
            const key = `${h.r},${v.c}`;
            if (!usedCross.has(key)) {
              usedCross.add(key);
              specials.push({ r: h.r, c: v.c, type: h.type, special: 'wrap' });
            }
          }
        }
      }

      for (const h of hRuns) {
        h.cells.forEach(([r, c]) => matched.add(`${r},${c}`));
        const len = h.cells.length;
        const mid = h.cells[Math.floor(len / 2)];
        if (len >= 5) specials.push({ r: mid[0], c: mid[1], type: h.type, special: 'bomb' });
        else if (len === 4 && !usedCross.has(`${mid[0]},${mid[1]}`)) specials.push({ r: mid[0], c: mid[1], type: h.type, special: 'col' });
      }
      for (const v of vRuns) {
        v.cells.forEach(([r, c]) => matched.add(`${r},${c}`));
        const len = v.cells.length;
        const mid = v.cells[Math.floor(len / 2)];
        if (len >= 5) specials.push({ r: mid[0], c: mid[1], type: v.type, special: 'bomb' });
        else if (len === 4 && !usedCross.has(`${mid[0]},${mid[1]}`)) specials.push({ r: mid[0], c: mid[1], type: v.type, special: 'row' });
      }

      return { matched, specials };
    }

    function findHintMove() {
      const dirs = [[0, 1], [1, 0]];
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          const a = state.board[r][c];
          if (!a) continue;
          for (const [dr, dc] of dirs) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= SIZE || nc >= SIZE) continue;
            const b = state.board[nr][nc];
            if (!b) continue;
            if (a.special === 'bomb' || b.special === 'bomb') return [[r, c], [nr, nc]];
            state.board[r][c] = b;
            state.board[nr][nc] = a;
            const ok = findMatches().matched.size > 0;
            state.board[r][c] = a;
            state.board[nr][nc] = b;
            if (ok) return [[r, c], [nr, nc]];
          }
        }
      }
      return null;
    }

    function spawnBurst(x, y, color, count = 8) {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 1.6 + Math.random() * 3.0;
        state.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.8,
          r: 3 + Math.random() * 3.2,
          color,
          ttl: 20 + Math.floor(Math.random() * 10),
          maxTtl: 30,
        });
      }
    }

    function addFloat(x, y, text, color = '#fff', size = 16) {
      state.floats.push({ x, y, text, color, size, ttl: 42, maxTtl: 42 });
    }

    function expandSpecials(matchedSet) {
      const queue = [...matchedSet];
      const visited = new Set();
      while (queue.length) {
        const key = queue.shift();
        if (visited.has(key)) continue;
        visited.add(key);
        const [r, c] = key.split(',').map(Number);
        const t = state.board[r]?.[c];
        if (!t || !t.special) continue;
        if (t.special === 'row') {
          state.beams.push({ type: 'row', r, ttl: 16, color: CANDIES[t.type].c1 });
          state.shake = Math.max(state.shake, 5);
          for (let x = 0; x < SIZE; x++) {
            const k = `${r},${x}`;
            if (!matchedSet.has(k)) { matchedSet.add(k); queue.push(k); }
          }
        } else if (t.special === 'col') {
          state.beams.push({ type: 'col', c, ttl: 16, color: CANDIES[t.type].c1 });
          state.shake = Math.max(state.shake, 5);
          for (let y = 0; y < SIZE; y++) {
            const k = `${y},${c}`;
            if (!matchedSet.has(k)) { matchedSet.add(k); queue.push(k); }
          }
        } else if (t.special === 'wrap') {
          state.shake = Math.max(state.shake, 7);
          spawnBurst(cellX(c), cellY(r), '#ffd166', 16);
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const nr = r + dy, nc = c + dx;
              if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) {
                const k = `${nr},${nc}`;
                if (!matchedSet.has(k)) { matchedSet.add(k); queue.push(k); }
              }
            }
          }
        } else if (t.special === 'bomb') {
          state.shake = Math.max(state.shake, 8);
          for (let y = 0; y < SIZE; y++) {
            for (let x = 0; x < SIZE; x++) {
              if (state.board[y][x]?.type === t.type) {
                const k = `${y},${x}`;
                if (!matchedSet.has(k)) { matchedSet.add(k); queue.push(k); }
              }
            }
          }
        }
      }
    }

    function beginClear(matchedSet, specials = []) {
      expandSpecials(matchedSet);
      state.combo += 1;
      const gain = matchedSet.size * 35 * state.combo;
      state.score += gain;

      let cx = 0, cy = 0;
      const lvl = curLevel();
      for (const key of matchedSet) {
        const [r, c] = key.split(',').map(Number);
        const tile = state.board[r][c];
        cx += cellX(c);
        cy += cellY(r);
        if (tile) {
          if (tile.type === lvl.collectType) state.collected = Math.min(lvl.collectNeed, state.collected + 1);
          spawnBurst(cellX(c), cellY(r), CANDIES[tile.type].c2, 6);
        }
        if (state.ice[r][c] > 0) {
          state.ice[r][c] -= 1;
          state.iceLeft = Math.max(0, state.iceLeft - 1);
          spawnBurst(cellX(c), cellY(r), '#bae6fd', 5);
        }
      }
      if (matchedSet.size) {
        cx /= matchedSet.size;
        cy /= matchedSet.size;
        addFloat(cx, cy, `+${gain}`, '#fff', 15);
        if (state.combo >= 2) {
          const words = ['', '', 'COMBO ×2!', '太棒了 ×3!', '超丝滑 ×4!', '绝了!'];
          addFloat(CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 20, words[Math.min(5, state.combo)], '#ffe066', 20);
        }
      }

      state.phase = 'clear';
      state.anim = { t: 0, dur: 170, matched: matchedSet, specials };
      updateHud();
    }

    function applyGravityAndFall() {
      const { matched, specials } = state.anim;
      for (const key of matched) {
        const [r, c] = key.split(',').map(Number);
        state.board[r][c] = null;
      }
      for (const sp of specials) {
        state.board[sp.r][sp.c] = makeTile(sp.type, sp.r, sp.c, sp.special);
        state.board[sp.r][sp.c].scale = 0.2;
      }

      for (let c = 0; c < SIZE; c++) {
        let write = SIZE - 1;
        for (let r = SIZE - 1; r >= 0; r--) {
          if (state.board[r][c]) {
            const tile = state.board[r][c];
            state.board[write][c] = tile;
            if (write !== r) state.board[r][c] = null;
            tile.ty = cellY(write);
            tile.tx = cellX(c);
            write--;
          }
        }
        let dropIdx = 1;
        for (let r = write; r >= 0; r--) {
          const t = Math.floor(Math.random() * CANDIES.length);
          const tile = makeTile(t, r, c, null, PAD - dropIdx * CELL);
          state.board[r][c] = tile;
          dropIdx++;
        }
      }
      state.phase = 'fall';
      state.anim = { t: 0, dur: 250 };
    }

    function shuffleBoard(showNotice = true) {
      const tiles = [];
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          if (state.board[r][c]) tiles.push(state.board[r][c]);
        }
      }
      for (let i = tiles.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
      }
      let idx = 0;
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          const tile = tiles[idx++];
          tile.tx = cellX(c);
          tile.ty = cellY(r);
          state.board[r][c] = tile;
        }
      }
      if (showNotice) addFloat(CANVAS_SIZE / 2, CANVAS_SIZE / 2, '自动洗牌!', '#7dd3fc', 18);
      state.phase = 'fall';
      state.anim = { t: 0, dur: 260 };
    }

    function checkEndConditions() {
      const lvl = curLevel();
      const scoreOk = state.score >= lvl.targetScore;
      const collectOk = state.collected >= lvl.collectNeed;
      const iceOk = state.iceLeft <= 0;

      if (scoreOk && collectOk && iceOk) {
        state.won = true;
        const stars = state.score >= lvl.stars[2] ? 3 : state.score >= lvl.stars[1] ? 2 : 1;
        const rec = getRecord() || {};
        const starMap = { ...(rec.stars || {}) };
        starMap[lvl.id] = Math.max(starMap[lvl.id] || 0, stars);
        const elapsed = Math.max(1, Math.round((Date.now() - state.startTs) / 1000));
        const prevFast = Number(rec.fastestSec) || 0;
        onSaveRecord({
          bestScore: Math.max(rec.bestScore || 0, state.score),
          maxLevel: Math.max(rec.maxLevel || 1, Math.min(LEVELS.length, state.levelIdx + 2)),
          cleared: Object.keys(starMap).length,
          stars: starMap,
          fastestSec: prevFast ? Math.min(prevFast, elapsed) : elapsed,
          lastSec: elapsed,
          noBoosterClear: Boolean(rec.noBoosterClear || !state.usedBooster),
        });
        renderModal();
        return;
      }

      if (state.moves <= 0) {
        state.over = true;
        const rec = getRecord() || {};
        onSaveRecord({ bestScore: Math.max(rec.bestScore || 0, state.score) });
        renderModal();
        return;
      }

      if (!findHintMove()) {
        shuffleBoard(true);
      }
    }

    function startSwap(r1, c1, r2, c2) {
      if (state.phase !== 'idle' || state.won || state.over) return;
      if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
      const a = state.board[r1][c1];
      const b = state.board[r2][c2];
      if (!a || !b) return;
      state.selected = null;
      state.hintPair = null;
      state.idleMs = 0;
      state.combo = 0;
      state.phase = 'swap';
      state.anim = {
        t: 0, dur: 145, r1, c1, r2, c2,
        a, b,
        ax0: a.x, ay0: a.y, bx0: b.x, by0: b.y,
      };
    }

    function finishSwap() {
      const { r1, c1, r2, c2, a, b } = state.anim;
      state.board[r1][c1] = b;
      state.board[r2][c2] = a;
      b.x = b.tx = cellX(c1); b.y = b.ty = cellY(r1);
      a.x = a.tx = cellX(c2); a.y = a.ty = cellY(r2);

      // 彩虹球特殊组合
      if (a.special === 'bomb' || b.special === 'bomb') {
        state.moves -= 1;
        const matched = new Set([`${r1},${c1}`, `${r2},${c2}`]);
        const other = a.special === 'bomb' ? b : a;
        const bothBomb = a.special === 'bomb' && b.special === 'bomb';
        for (let r = 0; r < SIZE; r++) {
          for (let c = 0; c < SIZE; c++) {
            const tile = state.board[r][c];
            if (!tile) continue;
            if (bothBomb || tile.type === other.type) {
              matched.add(`${r},${c}`);
              if (other.special && other.special !== 'bomb' && !tile.special) {
                tile.special = Math.random() < 0.5 ? 'row' : 'col';
              }
            }
          }
        }
        state.shake = 9;
        beginClear(matched, []);
        return;
      }

      // 任意两个特效相邻交换直接引爆
      if (a.special && b.special) {
        state.moves -= 1;
        const matched = new Set([`${r1},${c1}`, `${r2},${c2}`]);
        for (let x = 0; x < SIZE; x++) { matched.add(`${r1},${x}`); matched.add(`${r2},${x}`); }
        for (let y = 0; y < SIZE; y++) { matched.add(`${y},${c1}`); matched.add(`${y},${c2}`); }
        beginClear(matched, []);
        return;
      }

      const { matched, specials } = findMatches();
      if (!matched.size) {
        // 无法消除，丝滑弹回
        state.board[r1][c1] = a;
        state.board[r2][c2] = b;
        state.phase = 'revert';
        state.anim = { t: 0, dur: 145, r1, c1, r2, c2, a, b, ax0: a.x, ay0: a.y, bx0: b.x, by0: b.y };
        return;
      }

      state.moves -= 1;
      beginClear(matched, specials);
    }

    function useHammerAt(r, c) {
      if (state.tools.hammer <= 0) return;
      const tile = state.board[r]?.[c];
      if (!tile) return;
      state.tools.hammer -= 1;
      state.usedBooster = true;
      state.hammerMode = false;
      updateToolButtons();
      state.combo = 0;
      beginClear(new Set([`${r},${c}`]), []);
    }

    // ========================
    // Canvas 渲染
    // ========================
    function drawCandy(t, x, y, scale, alpha, pulse = 0) {
      const info = CANDIES[t.type];
      const rad = (CELL * 0.41) * scale * (1 + pulse * 0.08);
      ctx.save();
      ctx.translate(x, y);
      ctx.globalAlpha = alpha;

      // 底部柔和投影
      ctx.fillStyle = 'rgba(10, 12, 28, 0.28)';
      ctx.beginPath();
      ctx.ellipse(0, rad * 0.85, rad * 0.78, rad * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();

      if (t.special === 'bomb') {
        // 彩虹魔力球
        const ang = (performance.now() / 600) % (Math.PI * 2);
        const grad = ctx.createRadialGradient(-rad * 0.25, -rad * 0.25, 2, 0, 0, rad);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.35, '#ff77b7');
        grad.addColorStop(0.65, '#38bdf8');
        grad.addColorStop(1, '#7c3aed');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
        // 旋转彩点
        const colors = ['#ffe066', '#ff6b8b', '#4ade80', '#38bdf8', '#f97316', '#c084fc'];
        colors.forEach((col, i) => {
          const a = ang + (i * Math.PI * 2) / 6;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * rad * 0.56, Math.sin(a) * rad * 0.56, 3.2, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
        return;
      }

      const grad = ctx.createRadialGradient(-rad * 0.3, -rad * 0.35, rad * 0.1, 0, 0, rad * 1.15);
      grad.addColorStop(0, info.c1);
      grad.addColorStop(0.65, info.c2);
      grad.addColorStop(1, info.dark);
      ctx.fillStyle = grad;

      ctx.beginPath();
      if (info.shape === 'heart') {
        ctx.moveTo(0, rad * 0.85);
        ctx.bezierCurveTo(-rad * 1.2, rad * 0.15, -rad * 1.05, -rad * 0.95, 0, -rad * 0.35);
        ctx.bezierCurveTo(rad * 1.05, -rad * 0.95, rad * 1.2, rad * 0.15, 0, rad * 0.85);
      } else if (info.shape === 'star') {
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? rad : rad * 0.5;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
      } else if (info.shape === 'clover') {
        ctx.roundRect(-rad * 0.86, -rad * 0.86, rad * 1.72, rad * 1.72, rad * 0.48);
      } else if (info.shape === 'drop') {
        ctx.moveTo(0, -rad);
        ctx.bezierCurveTo(rad * 1.05, -rad * 0.1, rad * 0.95, rad * 0.95, 0, rad * 0.95);
        ctx.bezierCurveTo(-rad * 0.95, rad * 0.95, -rad * 1.05, -rad * 0.1, 0, -rad);
      } else if (info.shape === 'diamond') {
        ctx.moveTo(0, -rad);
        ctx.lineTo(rad * 0.92, 0);
        ctx.lineTo(0, rad);
        ctx.lineTo(-rad * 0.92, 0);
        ctx.closePath();
      } else {
        ctx.arc(0, 0, rad * 0.92, 0, Math.PI * 2);
      }
      ctx.fill();

      // 精致柔边描光 + 果冻双层高光 + 甜点小装饰
      ctx.strokeStyle = 'rgba(255,255,255,0.42)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.58)';
      ctx.beginPath();
      ctx.ellipse(-rad * 0.28, -rad * 0.34, rad * 0.34, rad * 0.17, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(-rad * 0.44, -rad * 0.16, rad * 0.09, 0, Math.PI * 2);
      ctx.fill();

      if (info.shape === 'heart') {
        // 草莓小绿叶点缀
        ctx.fillStyle = '#4ade80';
        ctx.beginPath(); ctx.ellipse(-rad * 0.18, -rad * 0.66, rad * 0.22, rad * 0.1, -0.35, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(rad * 0.18, -rad * 0.66, rad * 0.22, rad * 0.1, 0.35, 0, Math.PI * 2); ctx.fill();
      } else if (info.shape === 'clover') {
        // 抹茶方糖奶油裱花
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath(); ctx.arc(0, 0, rad * 0.24, 0, Math.PI * 2); ctx.fill();
      } else if (info.shape === 'berry') {
        // 葡萄软糖小星点
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath(); ctx.arc(rad * 0.25, rad * 0.22, rad * 0.12, 0, Math.PI * 2); ctx.fill();
      }

      // 特效标记（条纹 / 包装炸弹）
      if (t.special === 'row') {
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-rad * 0.78, -3); ctx.lineTo(rad * 0.78, -3); ctx.moveTo(-rad * 0.78, 3); ctx.lineTo(rad * 0.78, 3); ctx.stroke();
      } else if (t.special === 'col') {
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-3, -rad * 0.78); ctx.lineTo(-3, rad * 0.78); ctx.moveTo(3, -rad * 0.78); ctx.lineTo(3, rad * 0.78); ctx.stroke();
      } else if (t.special === 'wrap') {
        ctx.strokeStyle = '#fff59d';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, 0, rad * 0.95, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }

    function drawFrame(ts) {
      if (!state.lastTs) state.lastTs = ts;
      const dt = Math.min(48, ts - state.lastTs);
      state.lastTs = ts;

      // 更新动画状态机
      if (state.phase === 'idle' && !state.won && !state.over && !state.pickerOpen) {
        state.idleMs += dt;
        if (state.idleMs > 3200 && !state.hintPair) {
          state.hintPair = findHintMove();
        }
      } else if (state.phase === 'swap' || state.phase === 'revert') {
        state.anim.t += dt;
        const p = Math.min(1, state.anim.t / state.anim.dur);
        const e = easeOutCubic(p);
        const { a, b, ax0, ay0, bx0, by0 } = state.anim;
        a.x = ax0 + (bx0 - ax0) * e;
        a.y = ay0 + (by0 - ay0) * e;
        b.x = bx0 + (ax0 - bx0) * e;
        b.y = by0 + (ay0 - by0) * e;
        if (p >= 1) {
          if (state.phase === 'swap') finishSwap();
          else {
            a.x = cellX(state.anim.c1); a.y = cellY(state.anim.r1);
            b.x = cellX(state.anim.c2); b.y = cellY(state.anim.r2);
            state.phase = 'idle';
          }
        }
      } else if (state.phase === 'clear') {
        state.anim.t += dt;
        const p = Math.min(1, state.anim.t / state.anim.dur);
        for (const key of state.anim.matched) {
          const [r, c] = key.split(',').map(Number);
          const tile = state.board[r][c];
          if (tile) {
            tile.scale = 1 + 0.25 * Math.sin(p * Math.PI) - p * 0.85;
            tile.alpha = 1 - p;
          }
        }
        if (p >= 1) applyGravityAndFall();
      } else if (state.phase === 'fall') {
        state.anim.t += dt;
        const p = Math.min(1, state.anim.t / state.anim.dur);
        const e = easeOutBack(p);
        for (let r = 0; r < SIZE; r++) {
          for (let c = 0; c < SIZE; c++) {
            const tile = state.board[r][c];
            if (!tile) continue;
            tile.x += (tile.tx - tile.x) * Math.min(1, e * 0.42 + p * 0.58);
            tile.y += (tile.ty - tile.y) * Math.min(1, e * 0.42 + p * 0.58);
            tile.scale += (1 - tile.scale) * 0.3;
          }
        }
        if (p >= 1) {
          for (let r = 0; r < SIZE; r++) {
            for (let c = 0; c < SIZE; c++) {
              const tile = state.board[r][c];
              if (!tile) continue;
              tile.x = tile.tx;
              tile.y = tile.ty;
              tile.scale = 1;
            }
          }
          const { matched, specials } = findMatches();
          if (matched.size) beginClear(matched, specials);
          else {
            state.phase = 'idle';
            checkEndConditions();
          }
        }
      }

      // 渲染棋盘（Retina 高清缩放）
      ctx.save();
      ctx.setTransform(M3_DPR, 0, 0, M3_DPR, 0, 0);
      ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      if (state.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
        state.shake *= 0.82;
      }

      // 棋盘格子底色 + 冰块层
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          const x = PAD + c * CELL;
          const y = PAD + r * CELL;
          ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.04)';
          ctx.beginPath();
          ctx.roundRect(x + 2, y + 2, CELL - 4, CELL - 4, 8);
          ctx.fill();

          const iceLvl = state.ice[r][c];
          if (iceLvl > 0) {
            ctx.fillStyle = iceLvl >= 2 ? 'rgba(125, 211, 252, 0.55)' : 'rgba(186, 230, 253, 0.34)';
            ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.roundRect(x + 2, y + 2, CELL - 4, CELL - 4, 8);
            ctx.fill();
            ctx.stroke();
          }
        }
      }

      // 选中框 & 提示呼吸
      const pulseWave = Math.sin(ts / 180) * 0.5 + 0.5;
      if (state.selected) {
        const { r, c } = state.selected;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.roundRect(PAD + c * CELL + 2, PAD + r * CELL + 2, CELL - 4, CELL - 4, 10);
        ctx.stroke();
      }

      // 绘制糖果
      for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
          const tile = state.board[r][c];
          if (!tile) continue;
          const isHint = state.hintPair && state.hintPair.some(([hr, hc]) => hr === r && hc === c);
          drawCandy(tile, tile.x, tile.y, tile.scale, tile.alpha, isHint ? pulseWave : 0);
        }
      }

      // 行列光波特效
      for (let i = state.beams.length - 1; i >= 0; i--) {
        const b = state.beams[i];
        ctx.save();
        ctx.globalAlpha = b.ttl / 16;
        ctx.fillStyle = b.color;
        if (b.type === 'row') ctx.fillRect(PAD, PAD + b.r * CELL + 6, SIZE * CELL, CELL - 12);
        else ctx.fillRect(PAD + b.c * CELL + 6, PAD, CELL - 12, SIZE * CELL);
        ctx.restore();
        b.ttl--;
        if (b.ttl <= 0) state.beams.splice(i, 1);
      }

      // 粒子
      for (let i = state.particles.length - 1; i >= 0; i--) {
        const p = state.particles[i];
        p.x += p.vx; p.y += p.vy; p.vy += 0.15; p.ttl--;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.ttl / p.maxTtl);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        if (p.ttl <= 0) state.particles.splice(i, 1);
      }

      // 飘字连击
      for (let i = state.floats.length - 1; i >= 0; i--) {
        const f = state.floats[i];
        f.y -= 0.7; f.ttl--;
        ctx.save();
        ctx.globalAlpha = Math.min(1, f.ttl / 14);
        ctx.font = `900 ${f.size}px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif`;
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(18, 20, 38, 0.85)';
        ctx.lineWidth = 4;
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
        if (f.ttl <= 0) state.floats.splice(i, 1);
      }

      ctx.restore();
      state.raf = requestAnimationFrame(drawFrame);
    }

    // ========================
    // UI 装配与交互
    // ========================
    container.innerHTML = `
      <div class="m3-stage">
        <div class="m3-top-card">
          <div class="m3-top-row">
            <button class="pc-level-pill" id="m3LvlPill" style="flex:0 0 auto;padding:4px 12px">第 1 关</button>
            <div class="m3-goal-pills">
              <span class="m3-goal-tag" id="m3CollectTag"></span>
              <span class="m3-goal-tag" id="m3IceTag" style="display:none"></span>
            </div>
            <div class="m3-moves-badge"><small>步数</small><strong id="m3Moves">24</strong></div>
          </div>
          <div class="m3-score-row">
            <span class="m3-score-num" id="m3Score">0</span>
            <div class="m3-progress"><div class="m3-progress-fill" id="m3Bar" style="width:0%"></div></div>
            <span class="m3-stars" id="m3Stars">☆☆☆</span>
          </div>
        </div>

        <div class="m3-canvas-wrap">
          <canvas class="m3-canvas" id="m3Canvas" width="${CANVAS_SIZE}" height="${CANVAS_SIZE}"></canvas>
        </div>

        <div class="pc-orb-bar m3-orbs">
          <button class="pc-orb-btn orange" id="m3HammerBtn">
            <span class="pc-orb-icon">🔨</span>
            <span class="pc-orb-cnt" id="m3HammerCnt">2</span>
            <span class="pc-orb-label">小锤子</span>
          </button>
          <button class="pc-orb-btn green" id="m3ShuffleBtn">
            <span class="pc-orb-icon">⟳</span>
            <span class="pc-orb-cnt" id="m3ShuffleCnt">2</span>
            <span class="pc-orb-label">洗牌</span>
          </button>
          <button class="pc-orb-btn blue" id="m3AddMovesBtn">
            <span class="pc-orb-icon">+5</span>
            <span class="pc-orb-cnt" id="m3AddCnt">1</span>
            <span class="pc-orb-label">加步数</span>
          </button>
          <button class="pc-orb-btn pink" id="m3LevelsBtn">
            <span class="pc-orb-icon">⊞</span>
            <span class="pc-orb-label">300关</span>
          </button>
        </div>
      </div>
      <div id="m3ModalHost"></div>
    `;

    const M3_DPR = Math.min(3, Math.max(2, window.devicePixelRatio || 2));
    const canvas = container.querySelector('#m3Canvas');
    canvas.width = Math.round(CANVAS_SIZE * M3_DPR);
    canvas.height = Math.round(CANVAS_SIZE * M3_DPR);
    const ctx = canvas.getContext('2d');
    const modalHost = container.querySelector('#m3ModalHost');
    const hammerBtn = container.querySelector('#m3HammerBtn');

    function updateToolButtons() {
      hammerBtn.classList.toggle('active-orb', state.hammerMode);
      hammerBtn.disabled = state.tools.hammer <= 0;
      const shBtn = container.querySelector('#m3ShuffleBtn');
      const addBtn = container.querySelector('#m3AddMovesBtn');
      shBtn.disabled = state.tools.shuffle <= 0;
      addBtn.disabled = state.tools.addMoves <= 0;
      container.querySelector('#m3HammerCnt').textContent = String(state.tools.hammer);
      container.querySelector('#m3ShuffleCnt').textContent = String(state.tools.shuffle);
      container.querySelector('#m3AddCnt').textContent = String(state.tools.addMoves);
    }

    hammerBtn.onclick = () => {
      if (state.phase !== 'idle' || state.tools.hammer <= 0) return;
      state.hammerMode = !state.hammerMode;
      state.selected = null;
      updateToolButtons();
      if (state.hammerMode) addFloat(CANVAS_SIZE / 2, 34, '点一颗糖果直接敲掉!', '#ffe066', 14);
    };
    container.querySelector('#m3ShuffleBtn').onclick = () => {
      if (state.phase !== 'idle' || state.tools.shuffle <= 0) return;
      state.tools.shuffle -= 1;
      state.usedBooster = true;
      updateToolButtons();
      shuffleBoard(true);
    };
    container.querySelector('#m3AddMovesBtn').onclick = () => {
      if (state.won || state.over || state.tools.addMoves <= 0) return;
      state.tools.addMoves -= 1;
      state.usedBooster = true;
      state.moves += 5;
      addFloat(CANVAS_SIZE / 2, 34, '步数 +5（仅限1次）', '#7dd3fc', 15);
      updateToolButtons();
      updateHud();
    };
    const openPicker = () => { state.pickerOpen = true; renderModal(); };
    container.querySelector('#m3LevelsBtn').onclick = openPicker;
    container.querySelector('#m3LvlPill').onclick = openPicker;

    // 坐标换算 + 点击/滑动双支持
    function pointerToCell(e) {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * CANVAS_SIZE;
      const y = ((e.clientY - rect.top) / rect.height) * CANVAS_SIZE;
      const c = Math.floor((x - PAD) / CELL);
      const r = Math.floor((y - PAD) / CELL);
      if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return null;
      return { r, c };
    }

    let drag = null;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('lostpointercapture', (e) => { if (drag?.id === e.pointerId) drag = null; });
    canvas.addEventListener('pointerdown', (e) => {
      if (state.phase !== 'idle' || state.won || state.over) return;
      if (drag || e.button !== 0) return;
      const cell = pointerToCell(e);
      if (!cell) return;
      if (state.hammerMode) {
        useHammerAt(cell.r, cell.c);
        return;
      }
      canvas.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, ...cell, x: e.clientX, y: e.clientY, swapped: false };
    });

    canvas.addEventListener('pointermove', (e) => {
      if (drag?.id !== e.pointerId || drag.swapped || state.phase !== 'idle') return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) < 16) return;
      drag.swapped = true;
      if (Math.abs(dx) > Math.abs(dy)) startSwap(drag.r, drag.c, drag.r, drag.c + (dx > 0 ? 1 : -1));
      else startSwap(drag.r, drag.c, drag.r + (dy > 0 ? 1 : -1), drag.c);
    });

    canvas.addEventListener('pointerup', (e) => {
      if (drag?.id !== e.pointerId) return;
      if (!drag.swapped && state.phase === 'idle') {
        const { r, c } = drag;
        if (!state.selected) {
          state.selected = { r, c };
        } else if (state.selected.r === r && state.selected.c === c) {
          state.selected = null;
        } else if (Math.abs(state.selected.r - r) + Math.abs(state.selected.c - c) === 1) {
          startSwap(state.selected.r, state.selected.c, r, c);
        } else {
          state.selected = { r, c };
        }
      }
      drag = null;
    });

    function updateHud() {
      const lvl = curLevel();
      container.querySelector('#m3LvlPill').textContent = `第 ${lvl.id} 关`;
      container.querySelector('#m3Moves').textContent = String(state.moves);
      container.querySelector('#m3Score').textContent = String(state.score);
      const candyName = CANDIES[lvl.collectType].name;
      const colDone = state.collected >= lvl.collectNeed;
      container.querySelector('#m3CollectTag').innerHTML = `<i style="background:${CANDIES[lvl.collectType].c2}"></i>${candyName} ${state.collected}/${lvl.collectNeed}${colDone ? ' ✓' : ''}`;
      const iceTag = container.querySelector('#m3IceTag');
      if (lvl.icePattern >= 0) {
        iceTag.style.display = 'inline-flex';
        iceTag.textContent = state.iceLeft > 0 ? `❄ 冰块 ${state.iceLeft}` : '❄ 破冰 ✓';
      } else {
        iceTag.style.display = 'none';
      }
      const pct = Math.min(100, Math.round((state.score / lvl.stars[2]) * 100));
      container.querySelector('#m3Bar').style.width = `${pct}%`;
      const sCount = state.score >= lvl.stars[2] ? 3 : state.score >= lvl.stars[1] ? 2 : state.score >= lvl.stars[0] ? 1 : 0;
      container.querySelector('#m3Stars').textContent = '★'.repeat(sCount) + '☆'.repeat(3 - sCount);
      updateToolButtons();
    }

    function renderModal() {
      if (state.pickerOpen) {
        const starMap = getRecord()?.stars || {};
        modalHost.innerHTML = `
          <div class="mg-overlay">
            <div class="mg-modal pc-picker-modal">
              <div class="mg-modal-title">甜点消消乐 · 选择关卡</div>
              <div class="pc-level-grid" id="m3LvlGrid"></div>
              <div class="mg-modal-actions" style="margin-top:12px">
                <button class="mg-btn soft" id="m3ClosePicker">返回游戏</button>
              </div>
            </div>
          </div>
        `;
        const gridEl = modalHost.querySelector('#m3LvlGrid');
        const maxUnlocked = Math.min(LEVELS.length - 1, Math.max((getRecord()?.maxLevel || 1) - 1, Object.keys(starMap).length));
        LEVELS.forEach((lvl, idx) => {
          const b = document.createElement('button');
          b.type = 'button';
          const st = starMap[lvl.id] || 0;
          const locked = idx > maxUnlocked && st === 0;
          b.className = `pc-lvl-item${idx === state.levelIdx ? ' current' : ''}${st > 0 ? ' done' : ''}${locked ? ' locked' : ''}`;
          b.disabled = locked;
          b.innerHTML = `<strong>${locked ? '🔒' : lvl.id}</strong><span style="color:#f59e0b">${st ? '★'.repeat(st) : (locked ? '未解锁' : '目标' + lvl.targetScore)}</span>`;
          if (!locked) b.onclick = () => loadLevel(idx);
          gridEl.appendChild(b);
        });
        modalHost.querySelector('.pc-level-grid .current')?.scrollIntoView({block:'nearest'});
        modalHost.querySelector('#m3ClosePicker').onclick = () => {
          state.pickerOpen = false;
          renderModal();
        };
        return;
      }

      if (!state.won && !state.over) {
        modalHost.innerHTML = '';
        return;
      }
      const lvl = curLevel();
      const sCount = state.score >= lvl.stars[2] ? 3 : state.score >= lvl.stars[1] ? 2 : 1;
      modalHost.innerHTML = `
        <div class="mg-overlay">
          <div class="mg-modal">
            <div class="mg-modal-title">${state.won ? '🍬 过关啦！' : '步数用完啦'}</div>
            <div class="mg-modal-desc">${
              state.won
                ? `获得 <b style="color:#f59e0b">${'★'.repeat(sCount)}</b> · 得分 <b>${state.score}</b> · 用时 <b>${Math.max(1, Math.round((Date.now() - state.startTs) / 1000))}秒</b>`
                : `当前得分 <b>${state.score}</b>${state.tools.addMoves > 0 ? '，还剩 1 次「+5步」救场机会。' : '，加步道具已用完，请重开本关！'}`
            }</div>
            <div class="mg-modal-actions">
              <button class="mg-btn soft" id="m3Retry">重玩本关</button>
              ${
                state.won
                  ? `<button class="mg-btn" id="m3Next">${state.levelIdx + 1 < LEVELS.length ? '下一关' : '回到第1关'}</button>`
                  : (state.tools.addMoves > 0 ? `<button class="mg-btn" id="m3Revive">+5 步(仅1次)</button>` : '')
              }
            </div>
          </div>
        </div>
      `;
      modalHost.querySelector('#m3Retry').onclick = () => loadLevel(state.levelIdx);
      const next = modalHost.querySelector('#m3Next');
      if (next) next.onclick = () => loadLevel(state.levelIdx + 1);
      const revive = modalHost.querySelector('#m3Revive');
      if (revive) {
        revive.onclick = () => {
          if (state.tools.addMoves <= 0) return;
          state.tools.addMoves -= 1;
          state.usedBooster = true;
          state.moves += 5;
          state.over = false;
          updateHud();
          renderModal();
        };
      }
    }

    loadLevel(state.levelIdx);
    state.raf = requestAnimationFrame(drawFrame);

    return {
      destroy() {
        if (state.raf) cancelAnimationFrame(state.raf);
      },
    };
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['match3'] = {
    id: 'match3',
    name: '甜点消消乐',
    badge: '300关',
    desc: '60帧丝滑下落 + 300关递增破冰收集 + 彩虹连环炸',
    gradient: 'linear-gradient(145deg, #ff7aa2, #f43f5e)',
    icon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7-4.6-9.2-8.5C1.1 9.5 2.7 5.5 6.3 5.1c2-.2 3.7.9 4.7 2.4 1-1.5 2.7-2.6 4.7-2.4 3.6.4 5.2 4.4 3.5 7.4C19 16.4 12 21 12 21z"/></svg>',
    formatStat: (rec) => (rec?.bestScore ? `最高分 ${rec.bestScore} · 第 ${rec.maxLevel || 1}/300 关` : '共 300 关 · 丝滑果冻手感'),
    create: createMatch3Game,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
