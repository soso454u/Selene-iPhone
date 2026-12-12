const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){

// 奶油 2048 挑战版 · 60fps 丝滑滑动合并 + 4×4进阶/4×4障碍极难/3×3极限 三档挑战 + 马卡龙立体数字块
(function (root) {
  'use strict';

  const TILE_STYLES = {
    [-1]: { bg: '#64748b', dark: '#334155', text: '#e2e8f0' },
    2:    { bg: '#fff8ef', dark: '#e6d7c3', text: '#6b5344' },
    4:    { bg: '#ffedd5', dark: '#f3cfa4', text: '#6b4c35' },
    8:    { bg: '#fdba74', dark: '#ea8c38', text: '#ffffff' },
    16:   { bg: '#fb923c', dark: '#d96614', text: '#ffffff' },
    32:   { bg: '#fb7185', dark: '#d83a56', text: '#ffffff' },
    64:   { bg: '#f43f5e', dark: '#be123c', text: '#ffffff' },
    128:  { bg: '#fcd34d', dark: '#d99b0e', text: '#ffffff' },
    256:  { bg: '#fbbf24', dark: '#c98508', text: '#ffffff' },
    512:  { bg: '#a78bfa', dark: '#7c3aed', text: '#ffffff' },
    1024: { bg: '#60a5fa', dark: '#2563eb', text: '#ffffff' },
    2048: { bg: '#34d399', dark: '#059669', text: '#ffffff' },
    4096: { bg: '#f472b6', dark: '#db2777', text: '#ffffff' },
  };

  const MODES = [
    { id: 'hard4', label: '4×4进阶', size: 4, undoMax: 1, fourRate: 0.28, doubleSpawnAt: 256, doubleRate: 0.14, rocks: 0, goal: 2048 },
    { id: 'hell4', label: '4×4极难', size: 4, undoMax: 0, fourRate: 0.34, doubleSpawnAt: 128, doubleRate: 0.18, rocks: 1, goal: 2048 },
    { id: 'tight3', label: '3×3极限', size: 3, undoMax: 0, fourRate: 0.25, doubleSpawnAt: 99999, doubleRate: 0, rocks: 0, goal: 512 },
  ];

  function createMerge2048Game({ container, onSaveRecord, getRecord }) {
    const LOGICAL = 352;
    const DPR = Math.min(3, Math.max(2, window.devicePixelRatio || 2));

    let uid = 1;
    const state = {
      modeIdx: 0,
      size: 4,
      tiles: [], // { id, val (-1=石块障碍), r, c, x, y, scale }
      score: 0,
      maxTile: 2,
      undoLeft: 1,
      reachedGoal: false,
      reached4096: false,
      celebrateText: '',
      history: null,
      over: false,
      particles: [],
      raf: null,
    };

    const curMode = () => MODES[state.modeIdx] || MODES[0];

    function spawnTile(forceVal = null) {
      const occupied = new Set(state.tiles.map((t) => `${t.r},${t.c}`));
      const empty = [];
      for (let r = 0; r < state.size; r++) {
        for (let c = 0; c < state.size; c++) {
          if (!occupied.has(`${r},${c}`)) empty.push([r, c]);
        }
      }
      if (!empty.length) return;
      const [r, c] = empty[Math.floor(Math.random() * empty.length)];
      const m = curMode();
      const val = forceVal !== null ? forceVal : (Math.random() < m.fourRate ? 4 : 2);
      state.tiles.push({ id: uid++, val, r, c, x: c, y: r, scale: 0.2 });
    }

    function reset(newModeIdx = state.modeIdx) {
      state.modeIdx = ((newModeIdx % MODES.length) + MODES.length) % MODES.length;
      const m = curMode();
      state.size = m.size;
      state.tiles = [];
      state.score = 0;
      state.maxTile = 2;
      state.undoLeft = m.undoMax;
      state.reachedGoal = false;
      state.reached4096 = false;
      state.celebrateText = '';
      state.history = null;
      state.over = false;
      state.particles = [];
      // 极难模式在中间区域放 1 块固定石块障碍，大幅提高走位难度
      for (let i = 0; i < m.rocks; i++) {
        const rr = 1 + Math.floor(Math.random() * (m.size - 2));
        const cc = 1 + Math.floor(Math.random() * (m.size - 2));
        state.tiles.push({ id: uid++, val: -1, r: rr, c: cc, x: cc, y: rr, scale: 1 });
      }
      spawnTile(2);
      spawnTile();
      updateHud();
      renderModal();
    }

    function canMove() {
      const n = state.size;
      if (state.tiles.length < n * n) return true;
      const grid = Array.from({ length: n }, () => Array(n).fill(0));
      for (const t of state.tiles) grid[t.r][t.c] = t.val;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (grid[r][c] < 0) continue;
          if (r + 1 < n && grid[r][c] === grid[r + 1][c]) return true;
          if (c + 1 < n && grid[r][c] === grid[r][c + 1]) return true;
        }
      }
      return false;
    }

    function spawnBurst(c, r, color) {
      const pad = 10;
      const cell = (LOGICAL - pad * 2) / state.size;
      const cx = pad + (c + 0.5) * cell;
      const cy = pad + (r + 0.5) * cell;
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        state.particles.push({ x: cx, y: cy, vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 2.4, color, ttl: 18 });
      }
    }

    function slide(dir) {
      if (state.over || state.celebrateText) return;
      const n = state.size;
      const prevSnap = {
        score: state.score,
        maxTile: state.maxTile,
        tiles: state.tiles.map((t) => ({ id: t.id, val: t.val, r: t.r, c: t.c })),
      };

      const grid = Array.from({ length: n }, () => Array(n).fill(null));
      for (const t of state.tiles) grid[t.r][t.c] = t;

      let moved = false;
      let mergedThisTurn = false;
      const nextTiles = [];

      // 支持固定障碍石块（val === -1）分段的滑动合并
      const processLine = (cells, writePos) => {
        let segStart = 0;
        const flushSegment = (segCells, startIdx) => {
          const list = segCells.filter(Boolean);
          let idx = 0;
          let out = startIdx;
          while (idx < list.length) {
            const cur = list[idx];
            const [tr, tc] = writePos(out);
            if (idx + 1 < list.length && list[idx + 1].val === cur.val) {
              const mergedVal = cur.val * 2;
              const t = { id: uid++, val: mergedVal, r: tr, c: tc, x: cur.x, y: cur.y, scale: 1.25 };
              nextTiles.push(t);
              state.score += mergedVal;
              if (mergedVal > state.maxTile) state.maxTile = mergedVal;
              spawnBurst(tc, tr, (TILE_STYLES[mergedVal] || TILE_STYLES[4096]).bg);
              moved = true;
              mergedThisTurn = true;
              idx += 2;
            } else {
              if (cur.r !== tr || cur.c !== tc) moved = true;
              cur.r = tr;
              cur.c = tc;
              nextTiles.push(cur);
              idx += 1;
            }
            out += 1;
          }
        };

        for (let k = 0; k < cells.length; k++) {
          if (cells[k] && cells[k].val === -1) {
            flushSegment(cells.slice(segStart, k), segStart);
            nextTiles.push(cells[k]);
            segStart = k + 1;
          }
        }
        flushSegment(cells.slice(segStart), segStart);
      };

      for (let i = 0; i < n; i++) {
        if (dir === 'left') {
          processLine(grid[i], (k) => [i, k]);
        } else if (dir === 'right') {
          processLine([...grid[i]].reverse(), (k) => [i, n - 1 - k]);
        } else if (dir === 'up') {
          processLine(Array.from({ length: n }, (_, r) => grid[r][i]), (k) => [k, i]);
        } else if (dir === 'down') {
          processLine(Array.from({ length: n }, (_, r) => grid[n - 1 - r][i]), (k) => [n - 1 - k, i]);
        }
      }

      if (!moved) return;
      state.history = prevSnap;
      state.tiles = nextTiles;
      spawnTile();
      // 高分阶段若空滑不合并，有概率额外刷出 1 块干扰数字，提升走位压力
      const m = curMode();
      if (!mergedThisTurn && state.maxTile >= m.doubleSpawnAt && Math.random() < m.doubleRate) {
        spawnTile(2);
      }

      const rec = getRecord() || {};
      onSaveRecord({
        bestScore: Math.max(rec.bestScore || 0, state.score),
        maxTile: Math.max(rec.maxTile || 2, state.maxTile),
      });

      if (state.maxTile >= m.goal && !state.reachedGoal) {
        state.reachedGoal = true;
        state.celebrateText = `🏆 攻克 ${m.label}，成功合成 ${m.goal}！可以继续冲击更高极限！`;
      } else if (state.maxTile >= 4096 && !state.reached4096) {
        state.reached4096 = true;
        state.celebrateText = '👑 传奇达成 4096！你已经是数字大师！';
      }

      if (!canMove()) state.over = true;
      updateHud();
      renderModal();
    }

    function undo() {
      if (!state.history || state.undoLeft <= 0) return;
      state.undoLeft -= 1;
      state.score = state.history.score;
      state.maxTile = state.history.maxTile || state.maxTile;
      state.tiles = state.history.tiles.map((t) => ({ ...t, x: t.c, y: t.r, scale: 1 }));
      state.history = null;
      state.over = false;
      updateHud();
      renderModal();
    }

    let lastDrawTs = 0;
    function draw(ts) {
      if (!lastDrawTs) lastDrawTs = ts;
      const dtSec = Math.min(0.05, Math.max(0.004, (ts - lastDrawTs) / 1000));
      lastDrawTs = ts;
      const glide = 1 - Math.pow(0.00008, dtSec);
      const pop = 1 - Math.pow(0.0005, dtSec);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, LOGICAL, LOGICAL);

      const n = state.size;
      const pad = 10;
      const gap = n === 3 ? 11 : 9;
      const cell = (LOGICAL - pad * 2 - gap * (n - 1)) / n;

      // 奶油木盘底板
      ctx.fillStyle = '#e7d7c7';
      ctx.beginPath(); ctx.roundRect(0, 0, LOGICAL, LOGICAL, 18); ctx.fill();

      // 空槽位
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const x = pad + c * (cell + gap);
          const y = pad + r * (cell + gap);
          ctx.fillStyle = 'rgba(255, 248, 240, 0.56)';
          ctx.beginPath(); ctx.roundRect(x, y, cell, cell, 12); ctx.fill();
        }
      }

      // 立体马卡龙数字块（含固定石块障碍）
      for (const t of state.tiles) {
        t.x += (t.c - t.x) * glide;
        t.y += (t.r - t.y) * glide;
        if (Math.abs(t.c - t.x) < 0.005) t.x = t.c;
        if (Math.abs(t.r - t.y) < 0.005) t.y = t.r;
        t.scale += (1 - t.scale) * pop;
        if (Math.abs(1 - t.scale) < 0.005) t.scale = 1;

        const st = TILE_STYLES[t.val] || TILE_STYLES[4096];
        const cx = pad + t.x * (cell + gap) + cell / 2;
        const cy = pad + t.y * (cell + gap) + cell / 2;
        const sz = cell * t.scale;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = st.dark;
        ctx.beginPath(); ctx.roundRect(-sz / 2, -sz / 2 + 2, sz, sz - 1, 12); ctx.fill();
        ctx.fillStyle = st.bg;
        ctx.beginPath(); ctx.roundRect(-sz / 2, -sz / 2, sz, sz - 4, 12); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath(); ctx.roundRect(-sz / 2 + 5, -sz / 2 + 3, sz - 10, sz * 0.24, 6); ctx.fill();

        if (t.val === -1) {
          ctx.fillStyle = st.text;
          ctx.font = `900 ${Math.round(cell * 0.36)}px -apple-system,sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🪨', 0, -1);
        } else {
          const digits = String(t.val).length;
          const baseFont = n === 3 ? (digits >= 4 ? 26 : digits === 3 ? 32 : 38) : (digits >= 4 ? 21 : digits === 3 ? 26 : 32);
          ctx.fillStyle = st.text;
          ctx.font = `900 ${Math.round(baseFont * t.scale)}px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(t.val), 0, -1);
        }
        ctx.restore();
      }

      for (let i = state.particles.length - 1; i >= 0; i--) {
        const pt = state.particles[i];
        pt.x += pt.vx; pt.y += pt.vy; pt.ttl--;
        ctx.save();
        ctx.globalAlpha = pt.ttl / 18;
        ctx.fillStyle = pt.color;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        if (pt.ttl <= 0) state.particles.splice(i, 1);
      }

      state.raf = requestAnimationFrame(draw);
    }

    container.innerHTML = `
      <div class="mg-hud">
        <div class="mg-stat-group">
          <div class="mg-chip"><span class="label">分</span><span id="m2Score">0</span></div>
          <div class="mg-chip"><span class="label">最高</span><span id="m2Best">0</span></div>
        </div>
        <div style="display:flex;gap:5px">
          <button class="mg-btn soft" id="m2ModeBtn">4×4进阶</button>
          <button class="mg-btn soft" id="m2UndoBtn">撤回(1)</button>
          <button class="mg-btn soft" id="m2ResetBtn">重开</button>
        </div>
      </div>
      <div class="jg-wrap">
        <canvas class="jg-canvas" id="m2Canvas" style="border-color:#e7d7c7"></canvas>
      </div>
      <div class="mg-dpad">
        <button class="tt-key d-up" id="m2Up">▲</button>
        <button class="tt-key d-left" id="m2Left">◀</button>
        <button class="tt-key d-down" id="m2Down">▼</button>
        <button class="tt-key d-right" id="m2Right">▶</button>
      </div>
      <div class="mg-tip" id="m2Tip">4×4进阶：高概率刷4 + 256后空滑增压，仅1次撤回！</div>
      <div id="m2ModalHost"></div>
    `;

    const canvas = container.querySelector('#m2Canvas');
    canvas.width = Math.round(LOGICAL * DPR);
    canvas.height = Math.round(LOGICAL * DPR);
    canvas.style.width = `${LOGICAL}px`;
    canvas.style.height = `${LOGICAL}px`;
    const ctx = canvas.getContext('2d');
    const modalHost = container.querySelector('#m2ModalHost');

    container.querySelector('#m2Up').onclick = () => slide('up');
    container.querySelector('#m2Down').onclick = () => slide('down');
    container.querySelector('#m2Left').onclick = () => slide('left');
    container.querySelector('#m2Right').onclick = () => slide('right');
    container.querySelector('#m2UndoBtn').onclick = undo;
    container.querySelector('#m2ResetBtn').onclick = () => reset(state.modeIdx);
    const modeBtn = container.querySelector('#m2ModeBtn');
    modeBtn.onclick = () => reset(state.modeIdx + 1);

    window.SeleneSwipe.bind(canvas, (r, c) => slide(c ? (c > 0 ? 'right' : 'left') : (r > 0 ? 'down' : 'up')));

    function onKeyDown(e) {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
      if (e.key === 'ArrowUp' || e.key === 'w') slide('up');
      else if (e.key === 'ArrowDown' || e.key === 's') slide('down');
      else if (e.key === 'ArrowLeft' || e.key === 'a') slide('left');
      else if (e.key === 'ArrowRight' || e.key === 'd') slide('right');
      else if (e.key === 'z') undo();
    }
    window.addEventListener('keydown', onKeyDown);

    function updateHud() {
      const m = curMode();
      container.querySelector('#m2Score').textContent = String(state.score);
      container.querySelector('#m2Best').textContent = String(Math.max(getRecord()?.bestScore || 0, state.score));
      modeBtn.textContent = m.label;
      const ub = container.querySelector('#m2UndoBtn');
      if (ub) { ub.textContent = `撤回(${state.undoLeft})`; ub.disabled = state.undoLeft <= 0 || !state.history; }
      const tip = container.querySelector('#m2Tip');
      if (tip) {
        tip.textContent = m.id === 'hard4'
          ? '4×4进阶：高概率刷4 + 256后空滑加压，每局仅 1 次撤回！'
          : m.id === 'hell4'
            ? '4×4极难：🪨 固定石块障碍 + 0 撤回 + 128后空滑双刷！'
            : '3×3极限：紧绷 9 宫格 + 0 撤回，目标合成 512！';
      }
    }

    function renderModal() {
      if (state.celebrateText) {
        modalHost.innerHTML = `
          <div class="mg-overlay">
            <div class="mg-modal">
              <div class="mg-modal-title">${state.maxTile} 达成！</div>
              <div class="mg-modal-desc">${state.celebrateText}</div>
              <div class="mg-modal-actions">
                <button class="mg-btn soft" id="m2New">重新开始</button>
                <button class="mg-btn" id="m2Keep">继续挑战</button>
              </div>
            </div>
          </div>
        `;
        modalHost.querySelector('#m2New').onclick = () => reset(state.modeIdx);
        modalHost.querySelector('#m2Keep').onclick = () => { state.celebrateText = ''; renderModal(); };
        return;
      }

      if (!state.over) { modalHost.innerHTML = ''; return; }
      const canUndo = state.undoLeft > 0 && !!state.history;
      modalHost.innerHTML = `
        <div class="mg-overlay">
          <div class="mg-modal">
            <div class="mg-modal-title">棋盘满啦</div>
            <div class="mg-modal-desc">模式 <b>${curMode().label}</b> · 得分 <b>${state.score}</b> · 最大 <b>${state.maxTile}</b></div>
            <div class="mg-modal-actions">
              ${canUndo ? '<button class="mg-btn soft" id="m2UndoOver">撤回一步</button>' : ''}
              <button class="mg-btn" id="m2RetryOver">再来一局</button>
            </div>
          </div>
        </div>
      `;
      const uo = modalHost.querySelector('#m2UndoOver');
      if (uo) uo.onclick = undo;
      modalHost.querySelector('#m2RetryOver').onclick = () => reset(state.modeIdx);
    }

    reset(0);
    state.raf = requestAnimationFrame(draw);

    return {
      destroy() {
        window.removeEventListener('keydown', onKeyDown);
        if (state.raf) cancelAnimationFrame(state.raf);
      },
    };
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['merge2048'] = {
    id: 'merge2048',
    name: '奶油 2048 挑战',
    badge: '高难度',
    desc: '4×4进阶 / 4×4石块极难 / 3×3极限 · 限时撤回与空滑增压',
    gradient: 'linear-gradient(145deg, #fbbf24, #f97316)',
    icon: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="18" height="18" rx="4" opacity=".25"/><text x="12" y="15.5" text-anchor="middle" font-size="8.5" font-weight="900">2048</text></svg>',
    formatStat: (rec) => (rec?.bestScore ? `最高分 ${rec.bestScore} · 最大 ${rec.maxTile || 2}` : '4×4进阶 / 石块极难 / 3×3极限'),
    create: createMerge2048Game,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
