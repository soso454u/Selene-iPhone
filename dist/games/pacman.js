const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){

// 霓虹迷宫吃豆人 · 300 关递增难度 + 60fps 连续移动 + Retina 高清大画布 + 速通计时
(function (root) {
  'use strict';

  const CELL = 23;
  const ROWS = 17;
  const COLS = 15;
  const W = COLS * CELL; // 345
  const H = ROWS * CELL; // 391
  const TOTAL_LEVELS = 300;

  const MAZE_TEMPLATES = [
    {
      name: '霓虹街区',
      wall: '#3b82f6',
      map: [
        '###############',
        '#o.....#.....o#',
        '#.###.###.###.#',
        '#.............#',
        '#.###.#.#.###.#',
        '#.....#.#.....#',
        '#####.#.#.#####',
        '    #.....#    ',
        '#####.# #.#####',
        '#.............#',
        '#.###.###.###.#',
        '#...#.....#...#',
        '###.#.###.#.###',
        '#.....#.#.....#',
        '#.###.#.#.###.#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: '星光回廊',
      wall: '#a855f7',
      map: [
        '###############',
        '#o...........o#',
        '#.###.#.#.###.#',
        '#.#...#.#...#.#',
        '#.#.#######.#.#',
        '#.............#',
        '###.###.###.###',
        '    #.....#    ',
        '###.#.# #.#.###',
        '#.....#.#.....#',
        '#.#####.#####.#',
        '#.............#',
        '#.###.###.###.#',
        '#.#.........#.#',
        '#.#.###.###.#.#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: '赛博核心',
      wall: '#10b981',
      map: [
        '###############',
        '#o...#...#...o#',
        '#.##.#.#.#.##.#',
        '#......#......#',
        '#.####.#.####.#',
        '#.............#',
        '####.##.##.####',
        '    #.....#    ',
        '####.# # #.####',
        '#.............#',
        '#.##.#####.##.#',
        '#....#...#....#',
        '####.#.#.#.####',
        '#......#......#',
        '#.####.#.####.#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: '樱花迷阵',
      wall: '#ec4899',
      map: [
        '###############',
        '#o.....#.....o#',
        '#.##.#.#.#.##.#',
        '#.##.#...#.##.#',
        '#......#......#',
        '#.####.#.####.#',
        '###...#.#...###',
        '    #.....#    ',
        '###.#.# #.#.###',
        '#.....#.#.....#',
        '#.###.#.#.###.#',
        '#.#.........#.#',
        '#.#.#######.#.#',
        '#......#......#',
        '#.####.#.####.#',
        '#o...........o#',
        '###############',
      ],
    },
    {
      name: '极光堡垒',
      wall: '#06b6d4',
      map: [
        '###############',
        '#o..#.....#..o#',
        '#.#.#.###.#.#.#',
        '#.............#',
        '###.###.###.###',
        '#.............#',
        '###.##.#.##.###',
        '    #.....#    ',
        '###.#.# #.#.###',
        '#.............#',
        '#.###.###.###.#',
        '#...#.....#...#',
        '#.#.#.###.#.#.#',
        '#.#.........#.#',
        '#.###.#.#.###.#',
        '#o....#.#....o#',
        '###############',
      ],
    },
    {
      name: '熔岩深渊',
      wall: '#f97316',
      map: [
        '###############',
        '#o...........o#',
        '#.####.#.####.#',
        '#....#.#.#....#',
        '#.##.#...#.##.#',
        '#.............#',
        '####.#.#.#.####',
        '    #.....#    ',
        '####.# # #.####',
        '#......#......#',
        '#.##.#####.##.#',
        '#.#.........#.#',
        '#.#.###.###.#.#',
        '#.............#',
        '#.###.#.#.###.#',
        '#o....#.#....o#',
        '###############',
      ],
    },
  ];

  function buildMaze(tpl,idx) {
    const grid=tpl.map.map(row=>[...row]);
    const rand=root.SeleneAntiCheat.createSeededRng('maze-'+idx);
    for(const [r,c] of [[11,7],[7,6],[7,8],[5,7],[9,7],[3,7]]) grid[r][c]=' ';
    const gates=[], dots=[];
    for(let r=1;r<ROWS-1;r++) for(let c=1;c<COLS-1;c++) {
      const pass=(y,x)=>grid[y][x]!=='#';
      if(grid[r][c]==='#' && ((pass(r-1,c)&&pass(r+1,c))||(pass(r,c-1)&&pass(r,c+1)))) gates.push([r,c]);
      if(grid[r][c]==='.') dots.push([r,c]);
    }
    for(let i=0; i<(idx<6?0:2+idx%5) && gates.length; i++) {
      const [[r,c]]=gates.splice(Math.floor(rand()*gates.length),1); grid[r][c]='.';
    }
    if(idx>=6) for(let i=0;i<2;i++) {
      const [[r,c]]=dots.splice(Math.floor(rand()*dots.length),1); grid[r][c]='o';
    }
    return grid.map(row=>row.join(''));
  }

  function getLevelConfig(idx) {
    const tpl = MAZE_TEMPLATES[idx % MAZE_TEMPLATES.length];
    const tier = Math.floor(idx / MAZE_TEMPLATES.length);
    const ghostSpeed = Math.min(119, 70 + idx * 0.57) - tier%5;
    const playerSpeed = Math.min(122, 98 + idx * 0.24);
    const chaseProb = Math.min(0.91, 0.7 + idx * 0.002);
    const powerMs = Math.max(3200, 6800 - idx * 32) + tier%4*150;
    const extraGhost = idx >= 18; // 19关起增加第5只高速幽灵！
    return {
      idx,
      name: `${tpl.name}${tier > 0 ? `·${tier + 1}阶` : ''}`,
      wall: tpl.wall,
      get map() { return buildMaze(tpl,idx); },
      ghostSpeed,
      playerSpeed,
      chaseProb,
      powerMs,
      extraGhost,
    };
  }

  function createPacmanGame({ container, onSaveRecord, getRecord }) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const state = {
      levelIdx: 0,
      cfg: getLevelConfig(0),
      grid: [],
      dotsLeft: 0,
      score: 0,
      lives: 3,
      powerMs: 0,
      ghostCombo: 0,
      player: null,
      ghosts: [],
      floats: [],
      dyingMs: 0,
      flashMs: 0,
      won: false,
      over: false,
      pickerOpen: false,
      paused: false,
      pausedAt: 0,
      startTs: Date.now(),
      elapsedSec: 0,
      raf: null,
      lastTs: 0,
    };

    const centerOf = (v) => v * CELL + CELL / 2;

    function isWall(r, c) {
      if (r < 0 || r >= ROWS) return true;
      const wc = ((c % COLS) + COLS) % COLS;
      return state.grid[r][wc] === '#';
    }

    function resetEntities() {
      const cfg = state.cfg;
      state.player = {
        x: centerOf(7), y: centerOf(11),
        dr: 0, dc: -1, nextDr: 0, nextDc: -1,
        speed: cfg.playerSpeed,
        mouth: 0,
      };
      const base = cfg.ghostSpeed;
      state.ghosts = [
        { x: centerOf(6), y: centerOf(7), dr: 0, dc: -1, color: '#ff4d7d', speed: base, homeX: centerOf(6), homeY: centerOf(7) },
        { x: centerOf(8), y: centerOf(7), dr: 0, dc: 1, color: '#38bdf8', speed: base + 4, homeX: centerOf(8), homeY: centerOf(7) },
        { x: centerOf(7), y: centerOf(5), dr: 0, dc: -1, color: '#fb923c', speed: base - 2, homeX: centerOf(7), homeY: centerOf(5) },
        { x: centerOf(7), y: centerOf(9), dr: 0, dc: 1, color: '#c084fc', speed: base + 2, homeX: centerOf(7), homeY: centerOf(9) },
      ];
      if (cfg.extraGhost) {
        state.ghosts.push({
          x: centerOf(7), y: centerOf(3), dr: 0, dc: 1, color: '#22c55e', speed: base + 7, homeX: centerOf(7), homeY: centerOf(3),
        });
      }
    }

    function loadLevel(idx, keepScore = false) {
      const safe = Math.max(0, Math.min(TOTAL_LEVELS - 1, idx));
      state.levelIdx = safe;
      state.cfg = getLevelConfig(safe);
      state.grid = state.cfg.map.map((row) => row.split(''));
      state.dotsLeft = 0;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (state.grid[r][c] === '.' || state.grid[r][c] === 'o') state.dotsLeft++;
        }
      }
      if (!keepScore) {
        state.score = 0;
        state.lives = 3;
      }
      state.powerMs = 0;
      state.ghostCombo = 0;
      state.dyingMs = 0;
      state.flashMs = 0;
      state.won = false;
      state.over = false;
      state.paused = false;
      pauseBtn.textContent = '暂停';
      canvas.style.opacity = '1';
      state.pickerOpen = false;
      state.startTs = Date.now();
      state.elapsedSec = 0;
      state.floats = [];
      resetEntities();
      updateHud();
      renderModal();
    }

    function setDir(dr, dc) {
      if (!state.player || state.paused || state.dyingMs > 0 || state.pickerOpen) return;
      state.player.nextDr = dr;
      state.player.nextDc = dc;
      if (state.player.dr === 0 && state.player.dc === 0) {
        const col = ((Math.floor(state.player.x / CELL) % COLS) + COLS) % COLS;
        const row = Math.floor(state.player.y / CELL);
        if (!isWall(row + dr, col + dc)) {
          state.player.dr = dr;
          state.player.dc = dc;
        }
      } else if (dr === -state.player.dr && dc === -state.player.dc) {
        state.player.dr = dr;
        state.player.dc = dc;
      }
    }

    function addFloat(x, y, text, color = '#ffe066') {
      state.floats.push({ x, y, text, color, ttl: 40 });
    }

    function moveEntity(ent, dtSec, speed, chooseNextDir) {
      let rem = speed * dtSec;
      let guard = 0;
      const EPS = 0.01;
      while (rem > EPS && guard++ < 8) {
        const col = ((Math.floor(ent.x / CELL) % COLS) + COLS) % COLS;
        const row = Math.floor(ent.y / CELL);
        const cx = centerOf(col);
        const cy = centerOf(row);
        const atCenter = Math.abs(ent.x - cx) <= EPS && Math.abs(ent.y - cy) <= EPS;

        if (atCenter) {
          ent.x = cx;
          ent.y = cy;
          chooseNextDir(row, col);
          if (ent.dr === 0 && ent.dc === 0) break;
          if (isWall(row + ent.dr, col + ent.dc)) {
            ent.dr = 0;
            ent.dc = 0;
            break;
          }
        }

        if (ent.dr === 0 && ent.dc === 0) break;

        let distToNext = rem;
        if (ent.dc > 0) {
          const targetX = ent.x < cx - EPS ? cx : cx + CELL;
          distToNext = targetX - ent.x;
        } else if (ent.dc < 0) {
          const targetX = ent.x > cx + EPS ? cx : cx - CELL;
          distToNext = ent.x - targetX;
        } else if (ent.dr > 0) {
          const targetY = ent.y < cy - EPS ? cy : cy + CELL;
          distToNext = targetY - ent.y;
        } else if (ent.dr < 0) {
          const targetY = ent.y > cy + EPS ? cy : cy - CELL;
          distToNext = ent.y - targetY;
        }

        const step = Math.min(rem, Math.max(distToNext, EPS));
        ent.x += ent.dc * step;
        ent.y += ent.dr * step;

        if (ent.x < 0) ent.x += W;
        else if (ent.x >= W) ent.x -= W;

        if (step >= distToNext - EPS) {
          const nCol = ((Math.floor(ent.x / CELL) % COLS) + COLS) % COLS;
          const nRow = Math.floor(ent.y / CELL);
          if (Math.abs(ent.x - centerOf(nCol)) < 0.25) ent.x = centerOf(nCol);
          if (Math.abs(ent.y - centerOf(nRow)) < 0.25) ent.y = centerOf(nRow);
        }

        rem -= step;
      }
    }

    function update(dtMs) {
      if (state.won || state.over || state.pickerOpen) return;
      state.elapsedSec = Math.max(1, Math.round((Date.now() - state.startTs) / 1000));
      if (state.flashMs > 0) state.flashMs = Math.max(0, state.flashMs - dtMs);

      if (state.dyingMs > 0) {
        state.dyingMs -= dtMs;
        if (state.dyingMs <= 0) {
          state.lives -= 1;
          updateHud();
          if (state.lives <= 0) {
            state.over = true;
            onSaveRecord({ bestScore: Math.max(getRecord()?.bestScore || 0, state.score) });
            renderModal();
          } else {
            resetEntities();
          }
        }
        return;
      }

      const dtSec = dtMs / 1000;
      if (state.powerMs > 0) {
        state.powerMs = Math.max(0, state.powerMs - dtMs);
        if (state.powerMs === 0) state.ghostCombo = 0;
      }

      const p = state.player;
      p.mouth = (p.mouth + dtSec * 14) % (Math.PI * 2);

      moveEntity(p, dtSec, p.speed, (r, c) => {
        if ((p.nextDr !== 0 || p.nextDc !== 0) && !isWall(r + p.nextDr, c + p.nextDc)) {
          p.dr = p.nextDr;
          p.dc = p.nextDc;
        }
      });

      const pr = Math.floor(p.y / CELL);
      const pc = ((Math.floor(p.x / CELL) % COLS) + COLS) % COLS;
      const tile = state.grid[pr]?.[pc];
      if (tile === '.' || tile === 'o') {
        state.grid[pr][pc] = ' ';
        state.dotsLeft -= 1;
        if (tile === '.') {
          state.score += 10;
        } else {
          state.score += 50;
          state.powerMs = state.cfg.powerMs;
          state.ghostCombo = 0;
          addFloat(p.x, p.y - 10, '能量爆发!', '#7dd3fc');
        }
        updateHud();
        if (state.dotsLeft <= 0) {
          state.won = true;
          state.score += 500 + state.levelIdx * 40;
          const rec = getRecord() || {};
          const prevFast = Number(rec.fastestSec) || 0;
          const fastestSec = prevFast ? Math.min(prevFast, state.elapsedSec) : state.elapsedSec;
          onSaveRecord({
            cleared: Math.max(Number(rec.cleared) || 0, state.levelIdx + 1),
            bestScore: Math.max(Number(rec.bestScore) || 0, state.score),
            fastestSec,
            lastSec: state.elapsedSec,
          });
          updateHud();
          renderModal();
          return;
        }
      }

      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (const g of state.ghosts) {
        const spd = state.powerMs > 0 ? g.speed * 0.72 : g.speed;
        moveEntity(g, dtSec, spd, (r, c) => {
          const valid = dirs.filter(([dr, dc]) => !isWall(r + dr, c + dc) && !(dr === -g.dr && dc === -g.dc));
          const pool = valid.length ? valid : dirs.filter(([dr, dc]) => !isWall(r + dr, c + dc));
          if (!pool.length) return;
          pool.sort((a, b) => {
            const da = Math.hypot(centerOf(c + a[1]) - p.x, centerOf(r + a[0]) - p.y);
            const db = Math.hypot(centerOf(c + b[1]) - p.x, centerOf(r + b[0]) - p.y);
            return state.powerMs > 0 ? db - da : da - db;
          });
          const pick = Math.random() < state.cfg.chaseProb ? pool[0] : pool[Math.floor(Math.random() * pool.length)];
          g.dr = pick[0];
          g.dc = pick[1];
        });

        const dist = Math.hypot(p.x - g.x, p.y - g.y);
        if (dist < CELL * 0.66) {
          if (state.powerMs > 0) {
            state.ghostCombo += 1;
            const bonus = 200 * Math.pow(2, state.ghostCombo - 1);
            state.score += bonus;
            addFloat(g.x, g.y - 8, `+${bonus}`, '#4ade80');
            g.x = g.homeX;
            g.y = g.homeY;
            updateHud();
          } else {
            state.dyingMs = 750;
            state.flashMs = 300;
            addFloat(p.x, p.y - 10, '哎呀!', '#ff5c8a');
            break;
          }
        }
      }
    }

    function draw(ts) {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = state.flashMs > 0 ? '#2b0d1b' : '#0b0e1d';
      ctx.fillRect(0, 0, W, H);

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const ch = state.grid[r][c];
          const x = c * CELL;
          const y = r * CELL;
          if (ch === '#') {
            ctx.fillStyle = 'rgba(20, 32, 74, 0.92)';
            ctx.strokeStyle = state.cfg.wall;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(x + 2, y + 2, CELL - 4, CELL - 4, 6);
            ctx.fill();
            ctx.stroke();
          } else if (ch === '.') {
            ctx.fillStyle = '#fde68a';
            ctx.beginPath();
            ctx.arc(x + CELL / 2, y + CELL / 2, 2.7, 0, Math.PI * 2);
            ctx.fill();
          } else if (ch === 'o') {
            const rPulse = 5.2 + Math.sin(ts / 140) * 1.5;
            ctx.fillStyle = '#ffffff';
            ctx.shadowColor = '#facc15';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(x + CELL / 2, y + CELL / 2, rPulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
          }
        }
      }

      const p = state.player;
      if (p) {
        let ang = 0;
        if (p.dc < 0) ang = Math.PI;
        else if (p.dr < 0) ang = -Math.PI / 2;
        else if (p.dr > 0) ang = Math.PI / 2;

        ctx.save();
        ctx.translate(p.x, p.y);
        if (state.dyingMs > 0) {
          const prog = 1 - state.dyingMs / 750;
          const open = 0.1 + prog * 0.9;
          ctx.fillStyle = '#facc15';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, CELL * 0.44 * (1 - prog * 0.4), ang + open * Math.PI, ang + (2 - open) * Math.PI);
          ctx.closePath();
          ctx.fill();
        } else {
          const open = 0.06 + (Math.sin(p.mouth) * 0.5 + 0.5) * 0.24;
          ctx.fillStyle = '#facc15';
          ctx.shadowColor = 'rgba(250,204,21,0.5)';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, CELL * 0.44, ang + open * Math.PI, ang + (2 - open) * Math.PI);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      for (const g of state.ghosts) {
        const scared = state.powerMs > 0;
        const blink = scared && state.powerMs < 1600 && Math.floor(ts / 140) % 2 === 0;
        const bodyColor = scared ? (blink ? '#e2e8f0' : '#2563eb') : g.color;
        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.fillStyle = bodyColor;
        const r = CELL * 0.42;
        ctx.beginPath();
        ctx.arc(0, -1, r, Math.PI, 0);
        ctx.lineTo(r, r * 0.85);
        ctx.lineTo(r * 0.45, r * 0.55);
        ctx.lineTo(0, r * 0.85);
        ctx.lineTo(-r * 0.45, r * 0.55);
        ctx.lineTo(-r, r * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-3.6, -2.2, 2.9, 0, Math.PI * 2);
        ctx.arc(3.6, -2.2, 2.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = scared ? '#f43f5e' : '#0f172a';
        ctx.beginPath();
        ctx.arc(-3.6 + g.dc * 1.2, -2.2 + g.dr * 1.2, 1.5, 0, Math.PI * 2);
        ctx.arc(3.6 + g.dc * 1.2, -2.2 + g.dr * 1.2, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (let i = state.floats.length - 1; i >= 0; i--) {
        const f = state.floats[i];
        f.y -= 0.55;
        f.ttl--;
        ctx.save();
        ctx.globalAlpha = Math.min(1, f.ttl / 12);
        ctx.font = '900 13px -apple-system,sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
        if (f.ttl <= 0) state.floats.splice(i, 1);
      }
      ctx.restore();
    }

    function loop(ts) {
      if (!state.lastTs) state.lastTs = ts;
      const dt = Math.min(40, ts - state.lastTs);
      state.lastTs = ts;
      if (!state.paused) { update(dt); draw(ts); }
      state.raf = requestAnimationFrame(loop);
    }

    container.innerHTML = `
      <div class="mg-hud">
        <div class="mg-stat-group">
          <button class="mg-chip" id="pmLvlBtn" style="cursor:pointer"><span class="label">关</span><span id="pmLvl">1/300</span></button>
          <div class="mg-chip"><span class="label">分</span><span id="pmScore">0</span></div>
          <div class="mg-chip"><span class="label">命</span><span id="pmLives" style="color:#f43f5e">♥♥♥</span></div>
        </div>
        <button class="mg-btn soft" id="pmPause">暂停</button>
        <button class="mg-btn soft" id="pmReset">重开</button>
      </div>
      <div class="pm-wrap">
        <canvas class="pm-canvas" id="pmCanvas" width="${Math.round(W * dpr)}" height="${Math.round(H * dpr)}" style="width:${W}px;height:${H}px"></canvas>
        <div class="mg-dpad">
          <button class="tt-key d-up" id="pmUp">▲</button>
          <button class="tt-key d-left" id="pmLeft">◀</button>
          <button class="tt-key d-down" id="pmDown">▼</button>
          <button class="tt-key d-right" id="pmRight">▶</button>
        </div>
        <div class="mg-tip">迷宫内滑动或按键转向 · 19关起解锁第5只高速幽灵</div>
      </div>
      <div id="pmModalHost"></div>
    `;

    const canvas = container.querySelector('#pmCanvas');
    const ctx = canvas.getContext('2d');
    const modalHost = container.querySelector('#pmModalHost');

    const pauseBtn = container.querySelector('#pmPause');
    function togglePause() {
      if (state.won || state.over || state.pickerOpen) return;
      state.paused = !state.paused;
      if (state.paused) state.pausedAt = Date.now();
      else state.startTs += Date.now() - state.pausedAt;
      pauseBtn.textContent = state.paused ? '继续' : '暂停';
      canvas.style.opacity = state.paused ? '.35' : '1';
    }
    function onVisibility() { if (document.hidden && !state.paused) togglePause(); }
    pauseBtn.onclick = togglePause;
    document.addEventListener('visibilitychange', onVisibility);
    container.querySelector('#pmUp').onclick = () => setDir(-1, 0);
    container.querySelector('#pmDown').onclick = () => setDir(1, 0);
    container.querySelector('#pmLeft').onclick = () => setDir(0, -1);
    container.querySelector('#pmRight').onclick = () => setDir(0, 1);
    container.querySelector('#pmReset').onclick = () => loadLevel(state.levelIdx, false);
    container.querySelector('#pmLvlBtn').onclick = () => { state.pickerOpen = true; renderModal(); };

    window.SeleneSwipe.bind(canvas, setDir, { distance: 15, repeat: true });

    function onKeyDown(e) {
      if (e.key.toLowerCase() === 'p' && !e.repeat) togglePause();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
      if (e.key === 'ArrowUp' || e.key === 'w') setDir(-1, 0);
      else if (e.key === 'ArrowDown' || e.key === 's') setDir(1, 0);
      else if (e.key === 'ArrowLeft' || e.key === 'a') setDir(0, -1);
      else if (e.key === 'ArrowRight' || e.key === 'd') setDir(0, 1);
    }
    window.addEventListener('keydown', onKeyDown);

    function updateHud() {
      container.querySelector('#pmLvl').textContent = `${state.levelIdx + 1}/${TOTAL_LEVELS} · ${state.cfg.name}`;
      container.querySelector('#pmScore').textContent = String(state.score);
      container.querySelector('#pmLives').textContent = '♥'.repeat(Math.max(0, state.lives)) || '0';
    }

    function renderModal() {
      if (state.pickerOpen) {
        const cleared = Number(getRecord()?.cleared) || 0;
        const maxUnlocked = Math.min(TOTAL_LEVELS - 1, cleared);
        modalHost.innerHTML = `
          <div class="mg-overlay">
            <div class="mg-modal pc-picker-modal">
              <div class="mg-modal-title">迷宫选关（${cleared}/${TOTAL_LEVELS}）</div>
              <div class="pc-level-grid">
                ${Array.from({ length: TOTAL_LEVELS }, (_, i) => {
                  const locked = i > maxUnlocked;
                  const done = i < cleared;
                  return `<button type="button" class="pc-lvl-item ${i === state.levelIdx ? 'current' : ''} ${done ? 'done' : ''} ${locked ? 'locked' : ''}" data-lvl="${i}" ${locked ? 'disabled' : ''}><strong>${locked ? '🔒' : i + 1}</strong><span>${getLevelConfig(i).name}</span>${done ? '<em>✓</em>' : ''}</button>`;
                }).join('')}
              </div>
              <div class="mg-modal-actions" style="margin-top:10px">
                <button class="mg-btn soft" id="pmClosePicker">关闭</button>
              </div>
            </div>
          </div>
        `;
        modalHost.querySelectorAll('.pc-lvl-item:not([disabled])').forEach((btn) => {
          btn.onclick = () => loadLevel(Number(btn.dataset.lvl), false);
        });
        modalHost.querySelector('.pc-level-grid .current')?.scrollIntoView({block:'nearest'});
        modalHost.querySelector('#pmClosePicker').onclick = () => { state.pickerOpen = false; renderModal(); };
        return;
      }

      if (!state.won && !state.over) { modalHost.innerHTML = ''; return; }
      const hasNext = state.levelIdx + 1 < TOTAL_LEVELS;
      modalHost.innerHTML = `
        <div class="mg-overlay">
          <div class="mg-modal">
            <div class="mg-modal-title">${state.won ? '🏆 迷宫清空！' : '👻 被幽灵抓光啦'}</div>
            <div class="mg-modal-desc">本局得分 <b>${state.score}</b>${state.won ? ` · 用时 <b>${state.elapsedSec}秒</b>` : ''}</div>
            <div class="mg-modal-actions">
              <button class="mg-btn soft" id="pmRetry">重玩本关</button>
              ${state.won && hasNext ? '<button class="mg-btn" id="pmNext">下一关</button>' : ''}
            </div>
          </div>
        </div>
      `;
      modalHost.querySelector('#pmRetry').onclick = () => loadLevel(state.levelIdx, false);
      const next = modalHost.querySelector('#pmNext');
      if (next) next.onclick = () => loadLevel(state.levelIdx + 1, true);
    }

    const startIdx = Math.min(TOTAL_LEVELS - 1, Number(getRecord()?.cleared) || 0);
    loadLevel(startIdx, false);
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
  root.MG_GAMES['pacman'] = {
    id: 'pacman',
    name: '迷宫吃豆人',
    badge: '300关',
    desc: '300关霓虹迷宫 · 多变近路 · 幽灵越追越快',
    gradient: 'linear-gradient(145deg, #facc15, #ea580c)',
    icon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 8.5 15.3L12 12l8.5-5.3A10 10 0 0 0 12 2z"/></svg>',
    formatStat: (rec) => (rec?.cleared ? `已通关 ${rec.cleared}/300 · 最高 ${rec.bestScore || 0}` : '300关霓虹迷宫挑战'),
    create: createPacmanGame,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
