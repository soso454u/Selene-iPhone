const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){

// 水晶俄罗斯方块 · 放大高清棋盘(250×500) + 触屏直滑手势 + 7-Bag + Hold 暂存 + 消行粒子震屏
(function (root) {
  'use strict';

  const COLS = 10;
  const ROWS = 20;
  const CELL = 25; // 放大左侧棋盘：250×500 逻辑尺寸，HiDPI 渲染更清晰爽快

  const SHAPES = {
    I: { light: '#7dd3fc', main: '#0ea5e9', dark: '#0369a1', m: [[1, 1, 1, 1]] },
    O: { light: '#fef08a', main: '#eab308', dark: '#a16207', m: [[1, 1], [1, 1]] },
    T: { light: '#d8b4fe', main: '#a855f7', dark: '#6b21a8', m: [[0, 1, 0], [1, 1, 1]] },
    S: { light: '#86efac', main: '#22c55e', dark: '#15803d', m: [[0, 1, 1], [1, 1, 0]] },
    Z: { light: '#fda4af', main: '#f43f5e', dark: '#be123c', m: [[1, 1, 0], [0, 1, 1]] },
    J: { light: '#93c5fd', main: '#3b82f6', dark: '#1d4ed8', m: [[1, 0, 0], [1, 1, 1]] },
    L: { light: '#fdba74', main: '#f97316', dark: '#c2410c', m: [[0, 0, 1], [1, 1, 1]] },
  };
  const KEYS = Object.keys(SHAPES);

  function rotate(matrix) {
    const h = matrix.length, w = matrix[0].length;
    const res = Array.from({ length: w }, () => Array(h).fill(0));
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) res[c][h - 1 - r] = matrix[r][c];
    return res;
  }

  function createTetrisGame({ container, onSaveRecord, getRecord }) {
    const DPR = Math.min(3, Math.max(2, window.devicePixelRatio || 2));
    const W = COLS * CELL;
    const H = ROWS * CELL;

    const state = {
      board: [],
      bag: [],
      cur: null,
      next: null,
      hold: null,
      holdUsed: false,
      score: 0,
      lines: 0,
      level: 1,
      over: false,
      paused: false,
      particles: [],
      floats: [],
      shake: 0,
      lastTime: 0,
      acc: 0,
      raf: null,
    };

    function makePiece(key) {
      const s = SHAPES[key];
      return { key, ...s, m: s.m.map((r) => [...r]), x: Math.floor((COLS - s.m[0].length) / 2), y: 0 };
    }

    function randInt(max) {
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        const buf = new Uint32Array(1);
        crypto.getRandomValues(buf);
        return buf[0] % max;
      }
      return Math.floor(Math.random() * max);
    }

    function pullFromBag(avoidKey = null) {
      if (!state.bag.length) {
        state.bag = [...KEYS];
        for (let i = state.bag.length - 1; i > 0; i--) {
          const j = randInt(i + 1);
          [state.bag[i], state.bag[j]] = [state.bag[j], state.bag[i]];
        }
      }
      if (avoidKey && state.bag.length > 1 && state.bag[state.bag.length - 1] === avoidKey) {
        const swapIdx = randInt(state.bag.length - 1);
        const last = state.bag.length - 1;
        [state.bag[last], state.bag[swapIdx]] = [state.bag[swapIdx], state.bag[last]];
      }
      return makePiece(state.bag.pop());
    }

    function collides(piece, dx = 0, dy = 0, mat = piece.m) {
      for (let r = 0; r < mat.length; r++) {
        for (let c = 0; c < mat[r].length; c++) {
          if (!mat[r][c]) continue;
          const nx = piece.x + c + dx, ny = piece.y + r + dy;
          if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
          if (ny >= 0 && state.board[ny][nx]) return true;
        }
      }
      return false;
    }

    function spawnRowParticles(r) {
      for (let c = 0; c < COLS; c++) {
        const cell = state.board[r][c];
        const col = cell?.light || '#fff';
        for (let k = 0; k < 2; k++) {
          state.particles.push({
            x: c * CELL + CELL / 2,
            y: r * CELL + CELL / 2,
            vx: (Math.random() - 0.5) * 4.5,
            vy: -1.2 - Math.random() * 2.8,
            size: 3.5 + Math.random() * 3.5,
            color: col,
            ttl: 22,
          });
        }
      }
    }

    function lockPiece() {
      const p = state.cur;
      for (let r = 0; r < p.m.length; r++) {
        for (let c = 0; c < p.m[r].length; c++) {
          if (!p.m[r][c]) continue;
          if (p.y + r >= 0) state.board[p.y + r][p.x + c] = { light: p.light, main: p.main, dark: p.dark };
        }
      }

      let cleared = 0;
      for (let r = ROWS - 1; r >= 0; r--) {
        if (state.board[r].every(Boolean)) {
          spawnRowParticles(r);
          state.board.splice(r, 1);
          state.board.unshift(Array(COLS).fill(null));
          cleared++;
          r++;
        }
      }

      if (cleared) {
        const pts = [0, 100, 300, 500, 800][cleared] || 1000;
        const gain = pts * state.level;
        state.score += gain;
        state.lines += cleared;
        state.level = Math.floor(state.lines / 10) + 1;
        state.shake = Math.min(8, cleared * 2.2);
        const labels = ['', 'SINGLE', 'DOUBLE!', 'TRIPLE!!', 'TETRIS!!!'];
        state.floats.push({ x: W / 2, y: H * 0.42, text: `${labels[cleared] || 'CLEAR!'} +${gain}`, ttl: 38 });
        onSaveRecord({ bestScore: Math.max(getRecord()?.bestScore || 0, state.score) });
      }

      state.cur = state.next;
      state.next = pullFromBag();
      state.holdUsed = false;
      if (collides(state.cur, 0, 0)) {
        state.over = true;
        renderModal();
      }
      updateHud();
    }

    function move(dx, dy) {
      if (state.over || state.paused || !state.cur) return false;
      if (!collides(state.cur, dx, dy)) {
        state.cur.x += dx;
        state.cur.y += dy;
        return true;
      }
      if (dy > 0) lockPiece();
      return false;
    }

    function spin() {
      if (state.over || state.paused || !state.cur) return;
      const rotated = rotate(state.cur.m);
      for (const kick of [0, -1, 1, -2, 2]) {
        if (!collides(state.cur, kick, 0, rotated)) {
          state.cur.m = rotated;
          state.cur.x += kick;
          return;
        }
      }
    }

    function hardDrop() {
      if (state.over || state.paused || !state.cur) return;
      let dist = 0;
      while (!collides(state.cur, 0, dist + 1)) dist++;
      state.cur.y += dist;
      state.score += dist * 2;
      state.shake = 2.5;
      lockPiece();
    }

    function holdPiece() {
      if (state.over || state.paused || !state.cur || state.holdUsed) return;
      const curKey = state.cur.key;
      if (state.hold) {
        const swapKey = state.hold.key;
        state.hold = makePiece(curKey);
        state.cur = makePiece(swapKey);
      } else {
        state.hold = makePiece(curKey);
        state.cur = state.next;
        state.next = pullFromBag();
      }
      state.holdUsed = true;
      updateHud();
    }

    function restart() {
      state.board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
      state.bag = [];
      state.score = 0;
      state.lines = 0;
      state.level = 1;
      state.hold = null;
      state.holdUsed = false;
      state.over = false;
      state.paused = false;
      pauseBtn.textContent = '暂停';
      touch = null;
      state.particles = [];
      state.floats = [];
      state.acc = 0;
      let prevOpen = null;
      try { prevOpen = sessionStorage.getItem('selene_tetris_last_open'); } catch (_) {}
      state.cur = pullFromBag(prevOpen);
      try { sessionStorage.setItem('selene_tetris_last_open', state.cur.key); } catch (_) {}
      state.next = pullFromBag();
      renderModal();
      updateHud();
    }

    container.innerHTML = `
      <div class="tetris-ui">
      <div class="mg-hud" style="margin-bottom:6px">
        <div class="mg-stat-group">
          <div class="mg-chip"><span class="label">分</span><span id="ttScore">0</span></div>
          <div class="mg-chip"><span class="label">最高</span><span id="ttBest">0</span></div>
        </div>
        <div style="display:flex;gap:5px">
          <button class="mg-btn soft" id="ttHoldBtn" style="padding:6px 10px">暂存</button>
          <button class="mg-btn soft" id="ttPauseBtn" style="padding:6px 10px">暂停</button>
        </div>
      </div>
      <div class="tt-layout">
        <div class="tt-main">
          <canvas class="tt-canvas" id="ttCanvas" style="touch-action:none"></canvas>
          <div class="tt-side" style="width:74px">
            <div class="tt-box" style="padding:6px 4px">
              <div class="tt-box-label">下一个</div>
              <canvas id="ttNext" width="58" height="44"></canvas>
            </div>
            <div class="tt-box" style="padding:6px 4px">
              <div class="tt-box-label">暂存</div>
              <canvas id="ttHold" width="58" height="44"></canvas>
            </div>
            <div class="tt-box" style="padding:6px 4px">
              <div class="tt-box-label">级 · 行</div>
              <div class="tt-box-val" style="font-size:12px"><span id="ttLevel">1</span> · <span id="ttLines">0</span></div>
            </div>
            <div class="tt-guide">左右拖动<br>点按旋转<br>下拖加速</div>
            <button class="mg-btn soft" id="ttRestartBtn" style="width:100%;padding:6px 4px">重开</button>
          </div>
        </div>
        <button class="mg-btn dark" id="ttDrop" style="width:100%;max-width:342px;padding:9px 12px">一键直落 · 快速下滑或空格</button>
      </div>
      <div id="ttModalHost"></div>
      </div>
    `;

    const canvas = container.querySelector('#ttCanvas');
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    const ctx = canvas.getContext('2d');
    const nextCanvas = container.querySelector('#ttNext');
    const nctx = nextCanvas.getContext('2d');
    const holdCanvas = container.querySelector('#ttHold');
    const hctx = holdCanvas.getContext('2d');
    const modalHost = container.querySelector('#ttModalHost');
    const pauseBtn = container.querySelector('#ttPauseBtn');

    // 每个手势绑定按下时的方块。即使落地时手指未松开，也不会带动下一块。
    let touch=null;
    canvas.addEventListener('pointerdown',e=>{
      if(touch||state.over||state.paused||!e.isPrimary||e.button!==0)return;
      canvas.setPointerCapture(e.pointerId);
      const unit=canvas.getBoundingClientRect().width/COLS;
      touch={id:e.pointerId,piece:state.cur,unit,startX:e.clientX,startY:e.clientY,
        x:e.clientX,y:e.clientY,ts:e.timeStamp,moved:false,rotated:false,horizontal:false};
    });
    function drag(e){
      const g=touch;
      if(g?.id!==e.pointerId||g.piece!==state.cur||state.paused||state.over)return;
      const dx=e.clientX-g.x, dy=e.clientY-g.y;
      const steps=Math.trunc(dx/g.unit);
      if(steps){
        for(let n=0;n<Math.abs(steps);n++)if(!move(Math.sign(steps),0))break;
        g.x+=steps*g.unit;g.moved=g.horizontal=true;
      }
      if(dy>=g.unit){
        const rows=Math.trunc(dy/g.unit);
        for(let n=0;n<rows;n++)if(!move(0,1))break;
        g.y+=rows*g.unit;g.moved=true;
      }else if(!g.moved&&dy < -g.unit && Math.abs(dx)<-dy){
        spin();g.rotated=g.moved=true;
      }
    }
    canvas.addEventListener('pointermove',drag);
    canvas.addEventListener('pointerup',e=>{
      if(touch?.id!==e.pointerId)return;
      drag(e);
      const g=touch;touch=null;
      if(g.piece!==state.cur||state.paused||state.over)return;
      const dx=e.clientX-g.startX,dy=e.clientY-g.startY;
      if(!g.moved&&Math.hypot(dx,dy)<12)spin();
      else if(!g.rotated&&!g.horizontal&&dy>g.unit*3&&e.timeStamp-g.ts<260)hardDrop();
    });
    const cancel=e=>{if(touch?.id===e.pointerId)touch=null};
    canvas.addEventListener('pointercancel',cancel);
    canvas.addEventListener('lostpointercapture',cancel);
    function onVisibility() {
      if (document.hidden && !state.over && !state.paused) pauseBtn.click();
    }
    document.addEventListener('visibilitychange', onVisibility);

    container.querySelector('#ttDrop').onclick = hardDrop;
    container.querySelector('#ttHoldBtn').onclick = holdPiece;
    container.querySelector('#ttRestartBtn').onclick = restart;
    pauseBtn.onclick = () => {
      touch = null;
      state.paused = !state.paused;
      pauseBtn.textContent = state.paused ? '继续' : '暂停';
    };

    function onKeyDown(e) {
      if (state.over) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', ' '].includes(e.key)) e.preventDefault();
      if (e.key === 'ArrowLeft' || e.key === 'a') move(-1, 0);
      else if (e.key === 'ArrowRight' || e.key === 'd') move(1, 0);
      else if (e.key === 'ArrowDown' || e.key === 's') move(0, 1);
      else if (e.key === 'ArrowUp' || e.key === 'w') spin();
      else if (e.key === ' ') hardDrop();
      else if (e.key === 'c' || e.key === 'Shift') holdPiece();
    }
    window.addEventListener('keydown', onKeyDown);

    function drawMini(c, piece) {
      c.clearRect(0, 0, 58, 44);
      if (!piece) return;
      const m = piece.m, sz = 12;
      const ox = (58 - m[0].length * sz) / 2;
      const oy = (44 - m.length * sz) / 2;
      for (let r = 0; r < m.length; r++) {
        for (let col = 0; col < m[r].length; col++) {
          if (!m[r][col]) continue;
          c.fillStyle = piece.main;
          c.beginPath(); c.roundRect(ox + col * sz + 1, oy + r * sz + 1, sz - 2, sz - 2, 3); c.fill();
          c.fillStyle = piece.light;
          c.fillRect(ox + col * sz + 2, oy + r * sz + 2, sz - 4, 2.5);
        }
      }
    }

    function updateHud() {
      container.querySelector('#ttScore').textContent = String(state.score);
      container.querySelector('#ttBest').textContent = String(Math.max(getRecord()?.bestScore || 0, state.score));
      container.querySelector('#ttLevel').textContent = String(state.level);
      container.querySelector('#ttLines').textContent = String(state.lines);
      drawMini(nctx, state.next);
      drawMini(hctx, state.hold);
    }

    function drawGemBlock(c, x, y, style, alpha = 1) {
      c.save();
      c.globalAlpha = alpha;
      c.fillStyle = style.dark;
      c.beginPath(); c.roundRect(x + 1, y + 1, CELL - 2, CELL - 2, 5); c.fill();
      c.fillStyle = style.main;
      c.beginPath(); c.roundRect(x + 2, y + 2, CELL - 4, CELL - 5, 4); c.fill();
      c.fillStyle = style.light;
      c.fillRect(x + 3.5, y + 3, CELL - 7, 3.5);
      c.restore();
    }

    function renderModal() {
      if (!state.over) { modalHost.innerHTML = ''; return; }
      modalHost.innerHTML = `
        <div class="mg-overlay">
          <div class="mg-modal">
            <div class="mg-modal-title">方块堆满啦</div>
            <div class="mg-modal-desc">得分 <b>${state.score}</b> · 消除 <b>${state.lines}</b> 行</div>
            <div class="mg-modal-actions"><button class="mg-btn" id="ttOverRetry">再来一局</button></div>
          </div>
        </div>
      `;
      modalHost.querySelector('#ttOverRetry').onclick = restart;
    }

    function draw() {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.save();
      ctx.clearRect(0, 0, W, H);
      if (state.shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
        state.shake *= 0.8;
      }

      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      for (let x = 1; x < COLS; x++) { ctx.beginPath(); ctx.moveTo(x * CELL, 0); ctx.lineTo(x * CELL, H); ctx.stroke(); }
      for (let y = 1; y < ROWS; y++) { ctx.beginPath(); ctx.moveTo(0, y * CELL); ctx.lineTo(W, y * CELL); ctx.stroke(); }

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (state.board[r][c]) drawGemBlock(ctx, c * CELL, r * CELL, state.board[r][c]);
        }
      }

      if (state.cur && !state.over) {
        let ghostDy = 0;
        while (!collides(state.cur, 0, ghostDy + 1)) ghostDy++;
        for (let r = 0; r < state.cur.m.length; r++) {
          for (let c = 0; c < state.cur.m[r].length; c++) {
            if (!state.cur.m[r][c]) continue;
            drawGemBlock(ctx, (state.cur.x + c) * CELL, (state.cur.y + r + ghostDy) * CELL, state.cur, 0.22);
            drawGemBlock(ctx, (state.cur.x + c) * CELL, (state.cur.y + r) * CELL, state.cur, 1);
          }
        }
      }

      for (let i = state.particles.length - 1; i >= 0; i--) {
        const pt = state.particles[i];
        pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.16; pt.ttl--;
        ctx.save();
        ctx.globalAlpha = pt.ttl / 22;
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
        ctx.restore();
        if (pt.ttl <= 0) state.particles.splice(i, 1);
      }

      for (let i = state.floats.length - 1; i >= 0; i--) {
        const f = state.floats[i];
        f.y -= 0.7; f.ttl--;
        ctx.save();
        ctx.globalAlpha = Math.min(1, f.ttl / 14);
        ctx.font = '900 17px -apple-system,sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 4;
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = '#fde047';
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
        if (f.ttl <= 0) state.floats.splice(i, 1);
      }
      ctx.restore();
    }

    function loop(ts) {
      if (!state.lastTime) state.lastTime = ts;
      const dt = ts - state.lastTime;
      state.lastTime = ts;
      if (!state.paused && !state.over) {
        const interval = Math.max(115, 600 - (state.level - 1) * 52);
        state.acc += dt;
        if (state.acc >= interval) {
          state.acc = 0;
          move(0, 1);
        }
      }
      draw();
      state.raf = requestAnimationFrame(loop);
    }

    restart();
    state.raf = requestAnimationFrame(loop);

    return {
      destroy() {
        document.removeEventListener('visibilitychange', onVisibility);
        window.removeEventListener('keydown', onKeyDown);
        if (state.raf) cancelAnimationFrame(state.raf);
      },
    };
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['tetris'] = {
    id: 'tetris',
    name: '水晶俄罗斯方块',
    badge: '经典',
    desc: '左右拖动，点按旋转，快速下滑直落',
    gradient: 'linear-gradient(145deg, #60a5fa, #4f46e5)',
    icon: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="13" width="5" height="5" rx="1"/><rect x="9" y="13" width="5" height="5" rx="1"/><rect x="15" y="13" width="5" height="5" rx="1"/><rect x="9" y="7" width="5" height="5" rx="1"/></svg>',
    formatStat: (rec) => (rec?.bestScore ? `最高分 ${rec.bestScore}` : '点按旋转 · 拖动移动'),
    create: createTetrisGame,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
