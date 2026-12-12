const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){

// 合成大西瓜 · 物理掉落碰撞 + 10级萌果进化 + 摇一摇/魔法消除 + Retina 高清
(function (root) {
  'use strict';

  const FRUITS = [
    { name: '樱桃', r: 15, c1: '#ff9ebb', c2: '#e11d48', dark: '#881337', score: 2, face: '🍒' },
    { name: '草莓', r: 20, c1: '#fda4af', c2: '#f43f5e', dark: '#9f1239', score: 4, face: '🍓' },
    { name: '葡萄', r: 25, c1: '#d8b4fe', c2: '#9333ea', dark: '#581c87', score: 8, face: '🍇' },
    { name: '橘子', r: 30, c1: '#fdba74', c2: '#f97316', dark: '#9a3412', score: 16, face: '🍊' },
    { name: '柠檬', r: 36, c1: '#fef08a', c2: '#eab308', dark: '#854d0e', score: 32, face: '🍋' },
    { name: '猕猴桃', r: 42, c1: '#bbf7d0', c2: '#22c55e', dark: '#14532d', score: 64, face: '🥝' },
    { name: '水蜜桃', r: 49, c1: '#fbcfe8', c2: '#ec4899', dark: '#831843', score: 128, face: '🍑' },
    { name: '菠萝', r: 56, c1: '#fde68a', c2: '#f59e0b', dark: '#78350f', score: 256, face: '🍍' },
    { name: '哈密瓜', r: 64, c1: '#a7f3d0', c2: '#10b981', dark: '#064e3b', score: 512, face: '🍈' },
    { name: '大西瓜', r: 74, c1: '#86efac', c2: '#16a34a', dark: '#14532d', score: 1024, face: '🍉' },
  ];

  function createSuikaGame({ container, onSaveRecord, getRecord }) {
    const W = 348;
    const H = 438;
    const DANGER_Y = 74;
    const DPR = Math.min(3, Math.max(2, window.devicePixelRatio || 2));

    let seq = 1;
    const state = {
      balls: [],
      particles: [],
      floats: [],
      dropX: W / 2,
      curLevel: 0,
      nextLevel: 1,
      maxFruit: 0,
      tools: { shake: 2, pop: 1 },
      cooldown: 0,
      score: 0,
      dangerMs: 0,
      over: false,
      raf: null,
    };

    const randStarter = () => Math.floor(Math.random() * 4); // 樱桃~橘子

    function reset() {
      state.balls = [];
      state.particles = [];
      state.floats = [];
      state.dropX = W / 2;
      state.curLevel = randStarter();
      state.nextLevel = randStarter();
      state.maxFruit = 0;
      state.tools = { shake: 2, pop: 1 };
      state.cooldown = 0;
      state.score = 0;
      state.dangerMs = 0;
      state.over = false;
      updateHud();
      renderModal();
    }

    function spawnBurst(x, y, color, count = 12) {
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const sp = 1.6 + Math.random() * 3.4;
        state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1, r: 3 + Math.random() * 3, color, ttl: 24 });
      }
    }

    function dropBall() {
      if (state.over || state.cooldown > 0) return;
      const lvl = state.curLevel;
      const f = FRUITS[lvl];
      const clampedX = Math.max(f.r + 6, Math.min(W - f.r - 6, state.dropX));
      state.balls.push({
        id: seq++,
        level: lvl,
        r: f.r,
        x: clampedX,
        y: 44,
        vx: (Math.random() - 0.5) * 0.4,
        vy: 1.5,
        age: 0,
        merged: false,
      });
      state.curLevel = state.nextLevel;
      state.nextLevel = randStarter();
      state.cooldown = 22;
      updateHud();
    }

    function shakeBox() {
      if (state.over || state.tools.shake <= 0) return;
      state.tools.shake -= 1;
      updateHud();
      if (state.over) return;
      for (const b of state.balls) {
        b.vx += (Math.random() - 0.5) * 6.5;
        b.vy -= 2.5 + Math.random() * 3.2;
      }
      state.floats.push({ x: W / 2, y: H * 0.45, text: '摇一摇！', color: '#ffe066', ttl: 34 });
    }

    function popSmallest() {
      if (state.over || state.tools.pop <= 0) return;
      state.tools.pop -= 1;
      updateHud();
      if (state.over || !state.balls.length) return;
      let minLvl = Infinity;
      for (const b of state.balls) if (b.level < minLvl) minLvl = b.level;
      const removed = state.balls.filter((b) => b.level === minLvl);
      removed.forEach((b) => spawnBurst(b.x, b.y, FRUITS[b.level].c2, 10));
      state.balls = state.balls.filter((b) => b.level !== minLvl);
      state.floats.push({ x: W / 2, y: H * 0.42, text: `清掉了 ${removed.length} 颗${FRUITS[minLvl].name}!`, color: '#7dd3fc', ttl: 40 });
    }

    function stepPhysics() {
      if (state.over) return;
      if (state.cooldown > 0) state.cooldown--;

      const gravity = 0.42;
      const subSteps = 3;
      const dt = 1 / subSteps;

      for (let s = 0; s < subSteps; s++) {
        for (const b of state.balls) {
          b.vy += gravity * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.vx *= 0.996;
          b.vy *= 0.996;
          b.age += dt;

          if (b.x - b.r < 6) { b.x = 6 + b.r; b.vx = Math.abs(b.vx) * 0.35; }
          if (b.x + b.r > W - 6) { b.x = W - 6 - b.r; b.vx = -Math.abs(b.vx) * 0.35; }
          if (b.y + b.r > H - 6) { b.y = H - 6 - b.r; b.vy = -Math.abs(b.vy) * 0.22; b.vx *= 0.92; }
        }

        // 球体碰撞与同级合成
        const newBalls = [];
        for (let i = 0; i < state.balls.length; i++) {
          const a = state.balls[i];
          if (a.merged) continue;
          for (let j = i + 1; j < state.balls.length; j++) {
            const b = state.balls[j];
            if (b.merged) continue;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dist = Math.hypot(dx, dy);
            const minD = a.r + b.r;
            if (dist < minD) {
              if (a.level === b.level && a.level < FRUITS.length - 1) {
                a.merged = true;
                b.merged = true;
                const nextLvl = a.level + 1;
                const nf = FRUITS[nextLvl];
                const mx = (a.x + b.x) / 2;
                const my = (a.y + b.y) / 2;
                newBalls.push({
                  id: seq++,
                  level: nextLvl,
                  r: nf.r,
                  x: Math.max(nf.r + 6, Math.min(W - nf.r - 6, mx)),
                  y: Math.min(H - nf.r - 6, my),
                  vx: (a.vx + b.vx) * 0.3,
                  vy: -1.6,
                  age: 0,
                  merged: false,
                });
                state.score += nf.score;
                spawnBurst(mx, my, nf.c2, 14);
                state.floats.push({ x: mx, y: my - 8, text: `+${nf.score}`, color: '#fff', ttl: 34 });
                if (nextLvl === FRUITS.length - 1) {
                  state.floats.push({ x: W / 2, y: H * 0.36, text: '🍉 合成大西瓜!!', color: '#fde047', ttl: 65 });
                }
                state.maxFruit = Math.max(state.maxFruit, nextLvl); onSaveRecord({ bestScore: Math.max(getRecord()?.bestScore || 0, state.score), maxFruit: Math.max(getRecord()?.maxFruit || 0, state.maxFruit) });
                updateHud();
                break;
              }
              // 弹性推开
              const nx = dist > 0.001 ? dx / dist : 1;
              const ny = dist > 0.001 ? dy / dist : 0;
              const overlap = (minD - dist) * 0.52;
              a.x -= nx * overlap;
              a.y -= ny * overlap;
              b.x += nx * overlap;
              b.y += ny * overlap;
              const rvx = b.vx - a.vx;
              const rvy = b.vy - a.vy;
              const vn = rvx * nx + rvy * ny;
              if (vn < 0) {
                const imp = -vn * 0.58;
                a.vx -= imp * nx; a.vy -= imp * ny;
                b.vx += imp * nx; b.vy += imp * ny;
              }
            }
          }
        }
        if (newBalls.length) {
          state.balls = state.balls.filter((b) => !b.merged).concat(newBalls);
        }
      }

      // 溢出警戒线判定
      const overflowing = state.balls.some((b) => b.age > 35 && b.y - b.r < DANGER_Y);
      if (overflowing) {
        state.dangerMs += 16;
        if (state.dangerMs > 1800) {
          state.over = true;
          onSaveRecord({ bestScore: Math.max(getRecord()?.bestScore || 0, state.score) });
          renderModal();
        }
      } else {
        state.dangerMs = Math.max(0, state.dangerMs - 40);
      }
    }

    function drawFruit(x, y, lvl, alpha = 1) {
      const f = FRUITS[lvl];
      ctx.save();
      ctx.globalAlpha = alpha;
      const grad = ctx.createRadialGradient(x - f.r * 0.32, y - f.r * 0.32, f.r * 0.12, x, y, f.r);
      grad.addColorStop(0, f.c1);
      grad.addColorStop(0.7, f.c2);
      grad.addColorStop(1, f.dark);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 可爱高光 + 呆萌表情
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.beginPath();
      ctx.ellipse(x - f.r * 0.3, y - f.r * 0.35, f.r * 0.28, f.r * 0.14, -0.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = `${Math.round(f.r * 0.92)}px -apple-system,sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f.face, x, y + 1);
      ctx.restore();
    }

    function draw() {
      stepPhysics();
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // 温暖果篮容器背景
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#fff7ed');
      bg.addColorStop(1, '#ffedd5');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // 警戒虚线
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = state.dangerMs > 400 ? '#ef4444' : 'rgba(234, 88, 12, 0.35)';
      ctx.lineWidth = state.dangerMs > 400 ? 2.4 : 1.5;
      ctx.beginPath(); ctx.moveTo(8, DANGER_Y); ctx.lineTo(W - 8, DANGER_Y); ctx.stroke();
      ctx.restore();

      // 瞄准垂线 + 待落水果
      if (!state.over) {
        const f = FRUITS[state.curLevel];
        const cx = Math.max(f.r + 6, Math.min(W - f.r - 6, state.dropX));
        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = 'rgba(180, 83, 9, 0.28)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(cx, 44); ctx.lineTo(cx, H - 8); ctx.stroke();
        ctx.restore();
        drawFruit(cx, 40, state.curLevel, state.cooldown > 0 ? 0.4 : 0.95);
      }

      // 所有水果球
      for (const b of state.balls) drawFruit(b.x, b.y, b.level, 1);

      // 粒子
      for (let i = state.particles.length - 1; i >= 0; i--) {
        const p = state.particles[i];
        p.x += p.vx; p.y += p.vy; p.vy += 0.14; p.ttl--;
        ctx.save();
        ctx.globalAlpha = p.ttl / 24;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        if (p.ttl <= 0) state.particles.splice(i, 1);
      }

      // 浮字
      for (let i = state.floats.length - 1; i >= 0; i--) {
        const fl = state.floats[i];
        fl.y -= 0.7; fl.ttl--;
        ctx.save();
        ctx.globalAlpha = Math.min(1, fl.ttl / 14);
        ctx.font = '900 15px -apple-system,sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 3.5;
        ctx.strokeText(fl.text, fl.x, fl.y);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
        ctx.restore();
        if (fl.ttl <= 0) state.floats.splice(i, 1);
      }

      state.raf = requestAnimationFrame(draw);
    }

    container.innerHTML = `
      <div class="mg-hud">
        <div class="mg-stat-group">
          <div class="mg-chip"><span class="label">分</span><span id="skScore">0</span></div>
          <div class="mg-chip"><span class="label">最高</span><span id="skBest">0</span></div>
          <div class="mg-chip"><span class="label">下个</span><span id="skNext">🍓</span></div>
        </div>
        <div style="display:flex;gap:5px">
          <button class="mg-btn soft" id="suShake">摇晃</button>
          <button class="mg-btn soft" id="suPop">消小果</button>
          <button class="mg-btn soft" id="suReset">重开</button>
        </div>
      </div>
      <div class="jg-wrap">
        <canvas class="jg-canvas" id="suCanvas" style="border-color:#fdba74"></canvas>
      </div>
      <div class="mg-tip">左右滑动瞄准，松手放下水果 · 相同水果相撞自动升级！</div>
      <div id="suModalHost"></div>
    `;

    const canvas = container.querySelector('#suCanvas');
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    const ctx = canvas.getContext('2d');
    const modalHost = container.querySelector('#suModalHost');

    function setXFromEvent(e) {
      const rect = canvas.getBoundingClientRect();
      state.dropX = ((e.clientX - rect.left) / rect.width) * W;
    }

    let pointer = null;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('pointerdown', (e) => {
      if (state.over || pointer !== null || e.button !== 0) return;
      pointer = e.pointerId;
      canvas.setPointerCapture(pointer);
      setXFromEvent(e);
    });
    canvas.addEventListener('pointermove', (e) => { if (pointer === e.pointerId) setXFromEvent(e); });
    canvas.addEventListener('pointerup', (e) => {
      if (pointer !== e.pointerId) return;
      pointer = null;
      setXFromEvent(e);
      dropBall();
    });
    canvas.addEventListener('lostpointercapture', (e) => { if (pointer === e.pointerId) pointer = null; });
    function onKey(e) {
      if (state.over || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        state.dropX = Math.max(0, Math.min(W, state.dropX + (e.key === 'ArrowLeft' ? -12 : 12)));
      } else if (e.key === ' ' || e.key === 'ArrowDown') {
        if (!e.repeat) dropBall();
      } else return;
      e.preventDefault();
    }
    window.addEventListener('keydown', onKey);

    container.querySelector('#suShake').onclick = shakeBox;
    container.querySelector('#suPop').onclick = popSmallest;
    container.querySelector('#suReset').onclick = reset;

    function updateHud() {
      container.querySelector('#skScore').textContent = String(state.score);
      container.querySelector('#skBest').textContent = String(Math.max(getRecord()?.bestScore || 0, state.score));
      container.querySelector('#skNext').textContent = FRUITS[state.nextLevel].face;
      const shB = container.querySelector('#suShake');
      const ppB = container.querySelector('#suPop');
      if (shB) { shB.textContent = `摇晃(${state.tools.shake})`; shB.disabled = state.tools.shake <= 0; }
      if (ppB) { ppB.textContent = `消小果(${state.tools.pop})`; ppB.disabled = state.tools.pop <= 0; }
    }

    function renderModal() {
      if (!state.over) { modalHost.innerHTML = ''; return; }
      modalHost.innerHTML = `
        <div class="mg-overlay">
          <div class="mg-modal">
            <div class="mg-modal-title">🍉 果篮装满啦！</div>
            <div class="mg-modal-desc">本局得分 <b>${state.score}</b>，最高纪录 <b>${Math.max(getRecord()?.bestScore || 0, state.score)}</b></div>
            <div class="mg-modal-actions">
              <button class="mg-btn" id="suRetry">再来一局</button>
            </div>
          </div>
        </div>
      `;
      modalHost.querySelector('#suRetry').onclick = reset;
    }

    reset();
    state.raf = requestAnimationFrame(draw);

    return {
      destroy() {
        window.removeEventListener('keydown', onKey);
        if (state.raf) cancelAnimationFrame(state.raf);
      },
    };
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['suika'] = {
    id: 'suika',
    name: '合成大西瓜',
    badge: '超上头',
    desc: '物理弹性碰撞 + 10级萌果进化 + 摇晃消小果',
    gradient: 'linear-gradient(145deg, #4ade80, #16a34a)',
    icon: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="13" r="8" opacity=".25"/><path d="M4 13a8 8 0 0 0 16 0H4z"/><circle cx="9.5" cy="15.5" r="1" fill="#14532d"/><circle cx="12" cy="17" r="1" fill="#14532d"/><circle cx="14.5" cy="15.5" r="1" fill="#14532d"/></svg>',
    formatStat: (rec) => (rec?.bestScore ? `最高分 ${rec.bestScore}` : '竖屏单手就能玩停不下来'),
    create: createSuikaGame,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
