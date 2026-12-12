const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){

// 节拍地牢 · 16-bit 像素节拍地牢（7×7 网格 · 双侧汇聚节拍轨 · PERFECT/GOOD/MISS 判定 · 4 波怪物 + 暗律领主）
(function () {
  'use strict';

  window.MG_GAMES = window.MG_GAMES || {};

  const GAME_ID = 'rhythm-dungeon';
  const GRID = 7;
  const PX = 3;
  const CELL = 16 * PX;
  const TOP = 8 * PX;
  const W = GRID * CELL; // 336
  const GRID_H = GRID * CELL;
  const TRACK_H = 64;
  const H = TOP + GRID_H + TRACK_H; // 424
  const RES = 2;
  const CX = W / 2;
  const TRACK_Y = TOP + GRID_H;
  const JUDGE_Y = TRACK_Y + 36;
  const OUTLINE = '#100b16';

  const DIFF_CFG = {
    advanced: {
      bpm: 108, windowMs: 195, perfectMs: 85, hp: 8, maxHp: 8,
      waves: [
        [{ type: 'slime', count: 2 }, { type: 'bat', count: 1 }],
        [{ type: 'slime', count: 2 }, { type: 'skeleton', count: 2 }],
        [{ type: 'bat', count: 2 }, { type: 'skeleton', count: 2 }, { type: 'knight', count: 1 }],
        [{ type: 'boss', count: 1 }, { type: 'slime', count: 2 }],
      ],
    },
    extreme: {
      bpm: 126, windowMs: 165, perfectMs: 70, hp: 7, maxHp: 7,
      waves: [
        [{ type: 'slime', count: 2 }, { type: 'bat', count: 2 }],
        [{ type: 'skeleton', count: 3 }, { type: 'bat', count: 1 }],
        [{ type: 'knight', count: 2 }, { type: 'skeleton', count: 2 }],
        [{ type: 'boss', count: 1 }, { type: 'bat', count: 2 }, { type: 'skeleton', count: 1 }],
      ],
    },
    limit: {
      bpm: 142, windowMs: 135, perfectMs: 56, hp: 6, maxHp: 6,
      waves: [
        [{ type: 'bat', count: 2 }, { type: 'skeleton', count: 2 }],
        [{ type: 'knight', count: 2 }, { type: 'bat', count: 2 }],
        [{ type: 'knight', count: 2 }, { type: 'skeleton', count: 3 }],
        [{ type: 'boss', count: 1 }, { type: 'knight', count: 1 }, { type: 'bat', count: 2 }],
      ],
    },
  };

  const ENEMY_TYPES = {
    slime: { name: '节拍史莱姆', hp: 2, dmg: 1, moveEvery: 2, score: 120 },
    bat: { name: '音蝠', hp: 2, dmg: 1, moveEvery: 1, score: 150 },
    skeleton: { name: '骨笛骷髅', hp: 3, dmg: 1, moveEvery: 2, score: 190 },
    knight: { name: '重拍骑士', hp: 5, dmg: 2, moveEvery: 2, score: 280 },
    boss: { name: '暗律领主', hp: 14, dmg: 2, moveEvery: 2, score: 900 },
  };

  /* ---------- 像素美术工具 ---------- */
  function hexToRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function mix(a, b, t) {
    const A = hexToRgb(a);
    const B = hexToRgb(b);
    return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }
  function rgba(h, a) {
    const c = hexToRgb(h);
    return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  }
  function mkRand(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mkCanvas(w, h) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    return cv;
  }
  const { buildSprite, bobRows, SLIME_A, SLIME_B } = window.SelenePixelKit;

  const FONT = {
    '0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'], '2': ['111', '001', '111', '100', '111'],
    '3': ['111', '001', '011', '001', '111'], '4': ['101', '101', '111', '001', '001'], '5': ['111', '100', '111', '001', '111'],
    '6': ['111', '100', '111', '101', '111'], '7': ['111', '001', '010', '010', '010'], '8': ['111', '101', '111', '101', '111'],
    '9': ['111', '101', '111', '001', '111'], '+': ['000', '010', '111', '010', '000'], '-': ['000', '000', '111', '000', '000'],
    'X': ['101', '101', '010', '101', '101'], '!': ['1', '1', '1', '0', '1'], ' ': ['00', '00', '00', '00', '00'],
    'A': ['010', '101', '111', '101', '101'], 'C': ['011', '100', '100', '100', '011'], 'D': ['110', '101', '101', '101', '110'],
    'E': ['111', '100', '110', '100', '111'], 'F': ['111', '100', '110', '100', '100'], 'G': ['011', '100', '101', '101', '011'],
    'H': ['101', '101', '111', '101', '101'], 'I': ['111', '010', '010', '010', '111'], 'K': ['101', '101', '110', '101', '101'],
    'L': ['100', '100', '100', '100', '111'], 'M': ['10001', '11011', '10101', '10001', '10001'], 'N': ['1001', '1101', '1011', '1001', '1001'],
    'O': ['010', '101', '101', '101', '010'], 'P': ['110', '101', '110', '100', '100'], 'R': ['110', '101', '110', '101', '101'],
    'S': ['011', '100', '010', '001', '110'], 'T': ['111', '010', '010', '010', '010'], 'U': ['101', '101', '101', '101', '111'],
    'V': ['101', '101', '101', '101', '010'], 'W': ['10001', '10001', '10101', '11011', '10001'], 'Y': ['101', '101', '010', '010', '010'],
    'B': ['110', '101', '110', '101', '110'],
  };
  const textCache = new Map();
  function pixelText(str, color) {
    const key = str + '|' + color;
    let cv = textCache.get(key);
    if (cv) return cv;
    const glyphs = [...String(str).toUpperCase()].map((ch) => FONT[ch] || FONT[' ']);
    const rows = ['', '', '', '', ''];
    glyphs.forEach((gl, i) => {
      for (let y = 0; y < 5; y++) rows[y] += (i ? '.' : '') + gl[y].replace(/1/g, 'x').replace(/0/g, '.');
    });
    cv = buildSprite(rows, { x: color });
    if (textCache.size > 200) textCache.clear();
    textCache.set(key, cv);
    return cv;
  }

  /* ---------- 精灵图 ---------- */
  const BAT_A = [
    '................', '.....b....b.....', '.....bb..bb.....', '.w...bbbbbb...w.',
    '.ww.wbkbbkbw.ww.', '.wwwwbbeebbwwww.', '..wwwbbeebbwww..', '..ww.bkbbkb.ww..',
    '..w..bbbbbb..w..', '.....bbbbbb.....', '.....bfbbfb.....', '......bbbb......',
    '................', '................', '................', '................',
  ];
  const BAT_B = [
    '................', '.....b....b.....', '.....bb..bb.....', '.....bbbbbb.....',
    '.....bkbbkb.....', '.....bbeebb.....', '.....bbeebb.....', '.....bkbbkb.....',
    '.....bbbbbb.....', '..w..bfbbfb..w..', '.www..bbbb..www.', 'wwww...bb...wwww',
    'ww............ww', '................', '................', '................',
  ];
  const SKELE_A = [
    '................', '.....wwwww......', '....wwwwwww.....', '....wkkwkkw.....',
    '....wkwwkwk.....', '....wwwwwww.....', '.....wkwkw......', '......sss.......',
    '....wwswsww.....', '...w.wswsw.w....', '...w.wwsww.w....', '...s..sss..s....',
    '......w.w.......', '.....ww.ww......', '.....s...s......', '................',
  ];
  const KNIGHT_A = [
    '................', '......yyy.......', '.....aaaaa......', '....aahhhaaa....',
    '....ahaaaaaa....', '....akeekkea....', '....aAAAAAAa....', '..y.aAAAAAAa.y..',
    '.yyy.aayayaa.yy.', 'yYYy.aaaaaaa.yYy', 'yYy..aaayaaa.yYy', 'yyy..aAAAAA..yyy',
    '.y...aaaaaaa...y', '....aaa..aaa....', '....aAa..aAa....', '....kkk..kkk....',
  ];
  const BOSS_A = [
    '....y..........y....', '....yy........yy....', '.....yaaaaaaaay.....', '....aahhhaaaaaaA....',
    '....ahaaaaaaaaaA....', '....akkeekkkeekA....', '....aAkkkkkkkkAA....', '..rr.aAAAAAAAAA.rr..',
    '.rrRhhaaayyaaahhRrr.', '.rRhaaaaayyaaaaahRr.', '.rRAaaayyyyyyaaaARr.', 'rRRAaaaaayyaaaaaARRr',
    'rRRAAaaaayyaaaaAARRr', 'rRR.AAAAAAAAAAAA.RRr', 'rR...aaaa..aaaa...Rr', 'rR...aAAa..aAAa...Rr',
    'R....aAAa..aAAa....R', '.....AAAA..AAAA.....', '....hAAAA..AAAAh....', '....kkkkk..kkkkk....',
  ];
  const ENEMY_ART = {
    slime: { a: SLIME_A, b: SLIME_B, pal: { g: '#5ad25a', l: '#a6f08a', w: '#f4fff0', d: '#2a8a3e', k: '#0f2a16', m: '#0f2a16' }, color: '#5ad25a' },
    bat: { a: BAT_A, b: BAT_B, pal: { w: '#9a70e0', b: '#6a55b0', e: '#ffd23f', k: '#1c1030', f: '#f0e0a0' }, color: '#9a70e0' },
    skeleton: { a: SKELE_A, b: bobRows(SKELE_A, 12), pal: { w: '#ece6d6', s: '#a39d8e', k: '#1a1420' }, color: '#ece6d6' },
    knight: { a: KNIGHT_A, b: bobRows(KNIGHT_A, 13), pal: { a: '#e8843a', A: '#8a4518', h: '#ffb066', e: '#fff2c4', y: '#c8cfdd', Y: '#8a93a8', k: '#201408' }, color: '#e8843a' },
    boss: { a: BOSS_A, b: bobRows(BOSS_A, 14), pal: { a: '#8b93a8', A: '#4c5368', h: '#d0d6e6', r: '#c8283c', R: '#7a1426', y: '#f2c94c', e: '#ff3b3b', k: '#140c1c' }, color: '#c8283c' },
  };

  const THEME = {
    floor: ['#2b2440', '#221c34', '#3a3154', '#14101f'],
    wall: { top: '#6a5a96', hi: '#9583c4', face: '#463a68', dk: '#322850', mortar: '#16101f' },
    moss: ['#5a3fa0', '#7c5cc8'],
    flame: ['#fbeaff', '#e3a8ff', '#b066ff', '#6d28d9'],
    glow: '#a06cff',
  };

  const FLAME_FRAMES = [
    ['..o..', '.oo..', '.oyo.', 'oyyo.', 'oywyo', 'oywyo', '.rrr.'],
    ['...o.', '..oo.', '.oyo.', '.oyyo', 'oywyo', 'oywyo', '.rrr.'],
    ['..o..', '..oo.', '.oyo.', 'oyyyo', 'oywyo', 'oywwo', '.rrr.'],
  ];
  const BANG_ICON = { rows: ['r.r', 'r.r', 'r.r', 'r.r', 'r.r', '...', 'r.r'], pal: { r: '#ff4d6d' } };

  function makeGlow(color, r) {
    const cv = mkCanvas(r * 2, r * 2);
    const g = cv.getContext('2d');
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, rgba(color, 0.9));
    grad.addColorStop(0.35, rgba(color, 0.3));
    grad.addColorStop(1, rgba(color, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, r * 2, r * 2);
    return cv;
  }

  function makeFloorTile(v, seed) {
    const cv = mkCanvas(16, 16);
    const g = cv.getContext('2d');
    const R = mkRand(1009 + seed * 97);
    const [base, dark, light, mortar] = THEME.floor;
    const LAYOUTS = [
      [[0, 0, 16, 16]],
      [[0, 0, 16, 9], [0, 9, 7, 7], [7, 9, 9, 7]],
      [[0, 0, 16, 16]],
      [[0, 0, 8, 16], [8, 0, 8, 16]],
      [[0, 0, 8, 8], [8, 0, 8, 8], [0, 8, 8, 8], [8, 8, 8, 8]],
    ];
    for (const [x, y, w, h] of LAYOUTS[v]) {
      const tone = R();
      const col = tone < 0.3 ? mix(base, dark, 0.45) : tone > 0.8 ? mix(base, light, 0.25) : base;
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
      g.fillStyle = mix(col, light, 0.35);
      g.fillRect(x + 1, y + 1, w - 2, 1);
      g.fillRect(x + 1, y + 1, 1, Math.max(1, h - 3));
      g.fillStyle = mix(col, dark, 0.55);
      g.fillRect(x + 1, y + h - 1, w - 1, 1);
      g.fillRect(x + w - 1, y + 1, 1, h - 1);
      g.fillStyle = mortar;
      g.fillRect(x, y, w, 1);
      g.fillRect(x, y, 1, h);
    }
    for (let i = 0; i < 5; i++) {
      g.fillStyle = R() < 0.5 ? rgba(dark, 0.9) : rgba(light, 0.55);
      g.fillRect(2 + Math.floor(R() * 12), 2 + Math.floor(R() * 12), 1, 1);
    }
    if (v === 2) {
      let cx = 3 + Math.floor(R() * 6);
      let cy = 3 + Math.floor(R() * 4);
      g.fillStyle = mortar;
      for (let i = 0; i < 8; i++) {
        g.fillRect(cx, cy, 1, 1);
        cx += R() < 0.6 ? 1 : 0;
        cy += 1;
        if (cy > 14 || cx > 14) break;
      }
    }
    return cv;
  }

  function drawBricks(g, x0, y0, w, h, wall, R, rowStart) {
    g.fillStyle = wall.face;
    g.fillRect(x0, y0, w, h);
    let row = rowStart || 0;
    for (let by = y0; by < y0 + h; by += 4, row++) {
      const off = row % 2 ? 4 : 0;
      const bh = Math.min(3, y0 + h - by);
      for (let bx = x0 - off; bx < x0 + w; bx += 8) {
        const t = R();
        const col = t < 0.22 ? mix(wall.face, wall.dk, 0.55) : t > 0.84 ? mix(wall.face, wall.top, 0.35) : wall.face;
        const sx = Math.max(x0, bx + 1);
        const ex = Math.min(x0 + w, bx + 8);
        if (ex <= sx) continue;
        g.fillStyle = col;
        g.fillRect(sx, by, ex - sx, bh);
        g.fillStyle = mix(col, wall.hi, 0.45);
        g.fillRect(sx, by, ex - sx, 1);
        g.fillStyle = mix(col, wall.dk, 0.6);
        if (bh > 1) g.fillRect(sx, by + bh - 1, ex - sx, 1);
        g.fillStyle = wall.mortar;
        if (bx >= x0) g.fillRect(bx, by, 1, bh);
      }
      if (by + 3 < y0 + h) {
        g.fillStyle = wall.mortar;
        g.fillRect(x0, by + 3, w, 1);
      }
    }
  }

  function makeBackWall() {
    const cv = mkCanvas(112, 8);
    const g = cv.getContext('2d');
    const R = mkRand(77);
    const wl = THEME.wall;
    drawBricks(g, 0, 2, 112, 5, wl, R, 0);
    g.fillStyle = '#05060a';
    g.fillRect(0, 0, 112, 1);
    g.fillStyle = wl.hi;
    g.fillRect(0, 1, 112, 1);
    g.fillStyle = '#07080c';
    g.fillRect(0, 7, 112, 1);
    for (const tx of [16, 56, 96]) {
      g.fillStyle = '#2b2420';
      g.fillRect(tx - 2, 5, 5, 1);
      g.fillStyle = '#6b5a48';
      g.fillRect(tx - 2, 4, 5, 1);
    }
    return cv;
  }

  let ASSETS = null;
  function ensureAssets() {
    if (ASSETS) return ASSETS;
    const enemy = {};
    Object.keys(ENEMY_ART).forEach((k) => {
      const art = ENEMY_ART[k];
      enemy[k] = {
        frames: [buildSprite(art.a, art.pal), buildSprite(art.b, art.pal)],
        flash: [buildSprite(art.a, art.pal, '#ffffff'), buildSprite(art.b, art.pal, '#ffffff')],
        color: art.color,
      };
    });
    const vig = mkCanvas(W, H);
    const vg = vig.getContext('2d');
    const grad = vg.createRadialGradient(CX, H * 0.48, W * 0.3, CX, H * 0.48, W * 0.85);
    grad.addColorStop(0, 'rgba(6,4,12,0)');
    grad.addColorStop(1, 'rgba(6,4,12,0.6)');
    vg.fillStyle = grad;
    vg.fillRect(0, 0, W, H);
    ASSETS = {
      enemy,
      floors: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => makeFloorTile(i % 5, i)),
      wall: makeBackWall(),
      flames: FLAME_FRAMES.map((f) => buildSprite(f, { w: THEME.flame[0], y: THEME.flame[1], o: THEME.flame[2], r: THEME.flame[3] })),
      glow: makeGlow(THEME.glow, 90),
      goldGlow: makeGlow('#ffd23f', 40),
      redGlow: makeGlow('#ff3b5c', 50),
      vignette: vig,
      bang: buildSprite(BANG_ICON.rows, BANG_ICON.pal),
    };
    return ASSETS;
  }

  /* ---------- Web Audio 节拍合成器 ---------- */
  function createBeatSynth() {
    let ctx = null;
    let muted = false;
    let unlocked = false;

    function unlock() {
      unlocked = true;
      if (muted) return null;
      try {
        if (!ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (AC) ctx = new AC();
        }
        if (ctx && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          const p = ctx.resume();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } catch (_) {
        return null;
      }
      return ctx;
    }

    function ensureCtx() {
      if (muted || !unlocked) return null;
      try {
        if (!ctx) return null;
        if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
          const p = ctx.resume();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
        return ctx.state === 'running' ? ctx : null;
      } catch (_) {
        return null;
      }
    }

    function playKick(accent) {
      const c = ensureCtx();
      if (!c) return;
      try {
        const now = c.currentTime;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(accent ? 155 : 120, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
        gain.gain.setValueAtTime(accent ? 0.24 : 0.16, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.12);
      } catch (_) {}
    }

    function playHat() {
      const c = ensureCtx();
      if (!c) return;
      try {
        const now = c.currentTime;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(6200, now);
        gain.gain.setValueAtTime(0.035, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.05);
      } catch (_) {}
    }

    function playTone(freq, dur, type, vol) {
      const c = ensureCtx();
      if (!c) return;
      try {
        const now = c.currentTime;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = type || 'square';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(vol || 0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + (dur || 0.1));
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(now);
        osc.stop(now + (dur || 0.1) + 0.02);
      } catch (_) {}
    }

    return {
      unlock,
      suspend() { ctx?.suspend?.().catch(() => {}); },
      destroy() { unlocked = false; ctx?.close?.().catch(() => {}); ctx = null; },
      isMuted: () => muted,
      toggleMute: () => { muted = !muted; if (!muted) unlock(); return muted; },
      beat: (idx) => { playKick(idx % 4 === 0); },
      hat: playHat,
      countTick: () => playTone(880, 0.06, 'square', 0.08),
      hit: (perfect) => playTone(perfect ? 660 : 520, 0.08, 'square', 0.1),
      slash: (combo) => playTone(380 + Math.min(combo, 12) * 35, 0.11, 'sawtooth', 0.12),
      miss: () => playTone(150, 0.14, 'sawtooth', 0.13),
      hurt: () => playTone(110, 0.18, 'square', 0.16),
      clear: () => {
        playTone(523, 0.1, 'triangle', 0.14);
        setTimeout(() => playTone(659, 0.1, 'triangle', 0.14), 90);
        setTimeout(() => playTone(784, 0.18, 'triangle', 0.16), 180);
      },
    };
  }

  /* ---------- 样式 ---------- */
  function ensureStyle() {
    if (document.getElementById('rhx-style')) return;
    const st = document.createElement('style');
    st.id = 'rhx-style';
    st.textContent = `
.rhx-root{display:flex;flex-direction:column;gap:7px;user-select:none;-webkit-user-select:none;background:linear-gradient(180deg,#151829,#0b0d17);border:1px solid #262b45;border-radius:18px;padding:9px;color:#e2e8f0;box-shadow:0 10px 26px rgba(10,12,30,.32);}
.rhx-warn{background:#3a0d12;border:1px solid #ef4444;color:#fecaca;border-radius:10px;padding:6px 9px;font-size:11px;}
.rhx-bar{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;}
.rhx-seg{display:flex;gap:2px;background:#0a0c15;padding:3px;border-radius:11px;border:1px solid #23283f;}
.rhx-pill{appearance:none;border:0;border-radius:8px;padding:5px 9px;font-size:11px;font-weight:800;color:#8b95b5;background:transparent;cursor:pointer;line-height:1.15;font-family:inherit;}
.rhx-pill.on{color:#fff;background:linear-gradient(180deg,#f472b6,#c026d3);box-shadow:0 2px 0 #701a75,inset 0 1px 0 rgba(255,255,255,.3);}
.rhx-tools{display:flex;gap:4px;}
.rhx-tool{appearance:none;border:1px solid #2c3352;background:#1a1f33;color:#cbd5e1;border-radius:9px;padding:5px 8px;font-size:11px;font-weight:800;cursor:pointer;box-shadow:0 2px 0 #07080f;font-family:inherit;line-height:1.15;}
.rhx-tool:active{transform:translateY(2px);box-shadow:none;}
.rhx-tool.on{background:#f59e0b;color:#1a1204;border-color:#fbbf24;box-shadow:0 2px 0 #92400e;}
.rhx-hud{display:grid;grid-template-columns:1.4fr .8fr 1fr .9fr;gap:5px;}
.rhx-cell{background:#0a0c15;border:1px solid #23283f;border-radius:10px;padding:4px 7px 5px;min-width:0;box-shadow:inset 0 1px 0 rgba(255,255,255,.04);}
.rhx-lbl{display:block;font-size:9.5px;color:#7c86a8;font-weight:800;letter-spacing:.4px;white-space:nowrap;}
.rhx-val{display:block;font-size:13px;font-weight:900;font-variant-numeric:tabular-nums;font-family:ui-monospace,Menlo,Consolas,monospace;line-height:1.25;white-space:nowrap;}
.rhx-hp{display:flex;align-items:center;gap:5px;margin-top:2px;}
.rhx-hp svg{width:13px;height:12px;flex:none;}
.rhx-hpbar{flex:1;height:9px;background:#2a1620;border-radius:2px;box-shadow:inset 0 0 0 1px #47212f;overflow:hidden;position:relative;}
.rhx-hpbar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(180deg,#ff8b9c 0 34%,#e8364f 34% 78%,#b51f3a 78%);transition:width .2s;}
.rhx-hpbar::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(var(--seg) - 1px),#0a0c15 calc(var(--seg) - 1px) var(--seg));}
.rhx-hpnum{font-size:10.5px;font-weight:900;color:#ff8b9c;font-family:ui-monospace,Menlo,monospace;min-width:30px;text-align:right;}
.rhx-combo-hot{color:#fde047 !important;text-shadow:0 0 8px rgba(253,224,71,.7);}
.rhx-stage{position:relative;width:100%;border-radius:10px;overflow:hidden;background:#07080d;box-shadow:0 0 0 2px #2a2f4a,0 0 0 4px #07080d,0 10px 22px rgba(0,0,0,.45);}
.rhx-stage canvas{display:block;width:100%;height:auto;image-rendering:pixelated;touch-action:none;}
.rhx-notice{margin-top:1px;font-size:10.5px;color:#64748b;text-align:center;min-height:14px;}
.rhx-ov{position:absolute;inset:0;display:none;align-items:center;justify-content:center;z-index:20;background:radial-gradient(circle at 50% 42%,rgba(18,20,38,.72),rgba(4,5,10,.9));}
.rhx-panel{width:88%;max-width:292px;background:linear-gradient(180deg,#1b1f36,#10121f);border:2px solid #573a70;border-radius:14px;box-shadow:0 0 0 2px #07080d,0 18px 40px rgba(0,0,0,.6);padding:13px 13px 12px;text-align:center;color:#f1f5f9;animation:rhxPop .22s ease-out;}
@keyframes rhxPop{from{transform:scale(.9);opacity:0}to{transform:scale(1);opacity:1}}
.rhx-title{font-size:23px;font-weight:900;letter-spacing:3px;color:#f9a8d4;text-shadow:0 2px 0 #701a75,0 0 16px rgba(217,70,239,.4);}
.rhx-title.bad{color:#fca5a5;text-shadow:0 2px 0 #7f1d1d,0 0 16px rgba(239,68,68,.35);}
.rhx-kicker{font-size:10.5px;color:#8b95b5;letter-spacing:1px;margin-top:2px;}
.rhx-how{text-align:left;font-size:11px;line-height:1.55;color:#cbd5e1;background:#0a0c15;border:1px solid #23283f;border-radius:10px;padding:7px 9px;margin:9px 0 8px;display:grid;gap:3px;}
.rhx-how div{display:flex;gap:6px;align-items:flex-start;}
.rhx-how i{font-style:normal;width:16px;flex:none;text-align:center;}
.rhx-how em{font-style:normal;color:#fde047;font-weight:800;}
.rhx-best{font-size:11px;color:#a5b4fc;margin-bottom:9px;}
.rhx-bigbtn{appearance:none;border:0;width:100%;padding:10px;border-radius:11px;font-weight:900;font-size:14px;color:#fff;background:linear-gradient(180deg,#f472b6,#c026d3);box-shadow:0 4px 0 #701a75,inset 0 1px 0 rgba(255,255,255,.3);cursor:pointer;letter-spacing:2px;font-family:inherit;}
.rhx-bigbtn:active{transform:translateY(3px);box-shadow:0 1px 0 #701a75;}
.rhx-stats{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin:10px 0;}
.rhx-stat{background:#0a0c15;border:1px solid #23283f;border-radius:9px;padding:6px 4px;}
.rhx-stat span{display:block;font-size:9.5px;color:#7c86a8;font-weight:800;}
.rhx-stat b{display:block;font-size:15px;font-family:ui-monospace,Menlo,monospace;margin-top:1px;}
.rhx-note{font-size:11px;margin:-2px 0 9px;}
.rhx-bigbtn:focus,.rhx-pill:focus,.rhx-tool:focus{outline:none;}
`;
    document.head.appendChild(st);
  }

  const HEART_SVG = '<svg viewBox="0 0 7 6" shape-rendering="crispEdges"><path fill="#ff4d6d" d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z"/><path fill="#ffd0d8" d="M1 1h1v1H1z"/></svg>';

  function createRhythmDungeonGame({ container, onSaveRecord, getRecord }) {
    const AC = window.SeleneAntiCheat;
    const synth = createBeatSynth();
    ensureStyle();
    const A = ensureAssets();

    let diff = 'advanced';
    let isDaily = false;
    let avatarForceStyle = 'pixel';
    let avatarImg = null;
    let avatarTint = null;
    let avatarIsPixel = true;

    let run = null;
    let rng = Math.random;
    let rafId = 0;
    let lastTs = 0;
    let playing = false;
    let paused = false;
    let gameOver = false;
    let destroyed = false;
    let phase = 'intro'; // intro | play | end

    let beatIntervalMs = 555;
    let beatElapsed = 0;
    let beatCount = -4; // 前 4 拍为预备拍
    let lastActedBeat = -99;
    let halfTicked = false;
    let floorPulse = 0;
    let judgeFlash = null; // {kind:'perfect'|'good'|'miss', t}
    let beatRings = [];

    let player = { x: 3, y: 3, hp: 8, maxHp: 8, hurtFlash: 0, attackAnim: null };
    let enemies = [];
    let waveIdx = 0;
    let score = 0;
    let combo = 0;
    let maxCombo = 0;
    let perfectHits = 0;
    let goodHits = 0;
    let missedBeats = 0;
    let kills = 0;
    let floatTexts = [];
    let particles = [];
    let ghosts = [];
    let shake = 0;
    let banner = null;
    let pauseShield = null;
    let staticLayer = null;
    const timers = new Set();

    const tileX = (x) => x * CELL;
    const tileY = (y) => TOP + y * CELL;

    function later(fn, ms) {
      const id = setTimeout(() => { timers.delete(id); if (!destroyed) fn(); }, ms);
      timers.add(id);
    }

    function loadAvatar() {
      const info = AC ? AC.getPlayerAvatarInfo(avatarForceStyle) : { uri: null, isPixel: true };
      const pix = info.isPixel;
      if (info.uri && AC) {
        AC.loadAvatarImage(info.uri, (img) => {
          if (destroyed) return;
          avatarIsPixel = pix;
          avatarImg = img;
          const t = mkCanvas(64, 64);
          const g = t.getContext('2d');
          g.imageSmoothingEnabled = !pix;
          g.drawImage(img, 0, 0, 64, 64);
          g.globalCompositeOperation = 'source-atop';
          g.fillStyle = 'rgba(255,70,90,0.78)';
          g.fillRect(0, 0, 64, 64);
          avatarTint = t;
        });
      } else {
        avatarImg = null;
      }
    }

    function addFloat(text, x, y, color, big) {
      floatTexts.push({ text, x, y, color: color || '#fff', life: 0.8, max: 0.8, big: !!big });
    }

    function addBurst(x, y, color, count, speed) {
      const n = count || 8;
      for (let i = 0; i < n; i++) {
        const ang = (Math.PI * 2 * i) / n + rng() * 0.5;
        const spd = (speed || 50) + rng() * 90;
        particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 30, color, life: 0.35 + rng() * 0.2, max: 0.55, size: Math.random() < 0.4 ? PX : 2, grav: 150 });
      }
    }

    function comboMult() {
      if (combo >= 18) return 4;
      if (combo >= 10) return 3;
      if (combo >= 4) return 2;
      return 1;
    }

    function updateHud() {
      hpEl.textContent = `${Math.max(0, player.hp)}/${player.maxHp}`;
      hpBar.style.setProperty('--seg', `${100 / Math.max(1, player.maxHp)}%`);
      hpBar.firstElementChild.style.width = `${Math.max(0, player.hp / player.maxHp) * 100}%`;
      waveEl.textContent = `${Math.min(waveIdx + 1, 4)}/4`;
      const mult = comboMult();
      comboEl.textContent = `x${mult} · ${combo}`;
      comboEl.classList.toggle('rhx-combo-hot', mult >= 2);
      scoreEl.textContent = String(score);
    }

    function spawnWave(idx) {
      enemies = [];
      const cfg = DIFF_CFG[diff];
      const spec = cfg.waves[idx] || [];
      const occupied = new Set([`${player.x},${player.y}`]);

      const pickCell = () => {
        const far = [], near = [], any = [];
        for (let y = 0; y < GRID; y++) {
          for (let x = 0; x < GRID; x++) {
            if (occupied.has(`${x},${y}`)) continue;
            const d = Math.abs(x - player.x) + Math.abs(y - player.y);
            if (d >= 3) far.push([x, y]);
            else if (d >= 2) near.push([x, y]);
            else any.push([x, y]);
          }
        }
        const pool = far.length ? far : (near.length ? near : any);
        if (!pool.length) return [0, 0];
        return pool[Math.floor(rng() * pool.length)];
      };

      for (const group of spec) {
        const def = ENEMY_TYPES[group.type];
        for (let i = 0; i < group.count; i++) {
          const [ex, ey] = pickCell();
          occupied.add(`${ex},${ey}`);
          enemies.push({
            id: `${idx}_${group.type}_${i}`,
            type: group.type,
            x: ex, y: ey,
            px: tileX(ex), py: tileY(ey),
            hp: def.hp, maxHp: def.hp,
            dmg: def.dmg,
            moveEvery: def.moveEvery,
            beatCd: def.moveEvery,
            score: def.score,
            hitFlash: 0,
            telegraph: false,
            lunge: null,
            phase: rng() * 2,
            drop: 0.35 + rng() * 0.2,
          });
        }
      }
      const delay = idx === 0 && beatCount < 0 ? -2.2 : 0;
      banner = idx === 3
        ? { title: '暗律领主降临！', sub: '最终决战 · 踩准节拍输出', color: '#ff4d6d', t: delay, dur: 1.6 }
        : { title: `第 ${idx + 1} 波`, sub: idx === 0 ? '踩准节拍，撞向怪物攻击' : '保持连击，伤害倍增', color: '#f9a8d4', t: delay, dur: 1.3 };
      updateHud();
    }

    function startNewRun() {
      synth.unlock();
      if (run && AC && playing && !gameOver) {
        AC.abortRunQuiet(run);
      }
      const cfg = DIFF_CFG[diff];
      const seedStr = isDaily && AC
        ? `rd_daily_${AC.getTodaySeedStr()}_${diff}`
        : `rd_${Date.now()}_${Math.random()}`;
      rng = AC ? AC.createSeededRng(seedStr) : Math.random;
      run = AC ? AC.startRun(GAME_ID, { diff, daily: isDaily }) : null;

      beatIntervalMs = 60000 / cfg.bpm;
      beatElapsed = 0;
      beatCount = -4;
      lastActedBeat = -99;
      halfTicked = false;
      floorPulse = 0;
      judgeFlash = null;
      beatRings = [];
      if (pauseShield && typeof pauseShield.setPaused === 'function') {
        pauseShield.setPaused(false);
      }
      player = { x: 3, y: 3, px: tileX(3), py: tileY(3), hp: cfg.hp, maxHp: cfg.maxHp, hurtFlash: 0, attackAnim: null };
      waveIdx = 0;
      score = 0;
      combo = 0;
      maxCombo = 0;
      perfectHits = 0;
      goodHits = 0;
      missedBeats = 0;
      kills = 0;
      floatTexts = [];
      particles = [];
      ghosts = [];
      shake = 0;
      playing = true;
      paused = false;
      gameOver = false;
      phase = 'play';
      liveBar(true);
      noticeEl.style.color = '#64748b';
      noticeEl.textContent = isDaily
        ? `📅 每日固定种子 (${AC ? AC.getTodaySeedStr() : ''}) · ${cfg.bpm} BPM`
        : `🎵 ${cfg.bpm} BPM · 金色区域 = PERFECT`;
      hideOverlay();
      spawnWave(0);
      lastTs = performance.now();
    }

    function endGame(won) {
      playing = false;
      gameOver = true;
      phase = 'end';
      liveBar(false);
      if (won) synth.clear();
      const diffMult = diff === 'limit' ? 1.5 : diff === 'extreme' ? 1.25 : 1;
      const finalScore = Math.round((score + (won ? 500 + player.hp * 80 : 0) + maxCombo * 15) * diffMult);
      score = finalScore;
      updateHud();

      let valid = true;
      let reason = '';
      if (AC && run) {
        const res = AC.finishRun(run, {
          won,
          score: finalScore,
          minSeconds: won ? 10 : 2,
          minActions: won ? 10 : 1,
          maxScorePerSec: 320,
        });
        valid = res.valid;
        reason = res.reason || '';
        run = null;
      }

      const rec = typeof getRecord === 'function' ? (getRecord() || {}) : {};
      const prevBest = Number(rec.bestScore) || 0;
      const bestScore = Math.max(prevBest, valid ? finalScore : 0);
      const newBest = valid && finalScore > prevBest;
      if (valid && typeof onSaveRecord === 'function') {
        onSaveRecord({
          won,
          bestScore,
          bestCombo: Math.max(Number(rec.bestCombo) || 0, maxCombo),
          clears: won ? (Number(rec.clears) || 0) + 1 : (Number(rec.clears) || 0),
          lastDiff: diff,
          score: finalScore,
        });
      }

      const diffLabel = { advanced: '进阶', extreme: '极难', limit: '极限' }[diff];
      later(() => {
        const ov = container.querySelector('#rdOverlay');
        if (!ov) return;
        ov.style.display = 'flex';
        ov.innerHTML = `
          <div class="rhx-panel">
            <div class="rhx-title ${won ? '' : 'bad'}">${won ? '节拍通关！' : '节奏中断'}</div>
            <div class="rhx-kicker">${won ? `以 ${diffLabel} ${DIFF_CFG[diff].bpm} BPM 制霸 4 波地牢` : `倒在第 ${waveIdx + 1} 波 · ${diffLabel} ${DIFF_CFG[diff].bpm} BPM`}</div>
            <div class="rhx-stats">
              <div class="rhx-stat"><span>最终得分</span><b style="color:#fbbf24;">${finalScore}</b></div>
              <div class="rhx-stat"><span>${newBest ? '新纪录！' : '历史最佳'}</span><b style="color:${newBest ? '#5ee08a' : '#a5b4fc'};">${bestScore}</b></div>
              <div class="rhx-stat"><span>最高连击</span><b>${maxCombo}</b></div>
              <div class="rhx-stat"><span>击杀</span><b>${kills}</b></div>
            </div>
            <div class="rhx-note" style="color:#94a3b8;">PERFECT <b style="color:#fde047;">${perfectHits}</b> · GOOD <b style="color:#7dd3fc;">${goodHits}</b> · MISS <b style="color:#ff5a74;">${missedBeats}</b></div>
            ${!valid ? `<div class="rhx-note" style="color:#f87171;">⚠️ 成绩异常已拦截：${reason}</div>` : ''}
            <button class="rhx-bigbtn" id="rdRetryBtn">再来一局</button>
          </div>`;
        ov.querySelector('#rdRetryBtn').onclick = startNewRun;
      }, won ? 1200 : 800);
    }

    function stepEnemies() {
      const occupied = new Set(enemies.map((e) => `${e.x},${e.y}`));
      for (const e of enemies) {
        e.beatCd -= 1;
        if (e.beatCd > 0) {
          e.telegraph = e.beatCd === 1;
          continue;
        }
        e.beatCd = e.moveEvery;
        e.telegraph = false;

        const dx = player.x - e.x;
        const dy = player.y - e.y;
        const dist = Math.abs(dx) + Math.abs(dy);

        if (dist === 1) {
          e.lunge = { dx: Math.sign(dx), dy: Math.sign(dy), t: 0.18 };
          player.hp -= e.dmg;
          player.hurtFlash = 0.35;
          combo = 0;
          shake = Math.max(shake, 4);
          synth.hurt();
          addFloat(`-${e.dmg}`, player.px + CELL / 2, player.py + 10, '#ff5a74', true);
          addBurst(player.px + CELL / 2, player.py + CELL / 2, '#ff4d6d', 10);
          updateHud();
          if (player.hp <= 0) {
            player.hp = 0;
            endGame(false);
            return;
          }
          continue;
        }

        const candidates = [];
        if (Math.abs(dx) >= Math.abs(dy)) {
          if (dx !== 0) candidates.push([Math.sign(dx), 0]);
          if (dy !== 0) candidates.push([0, Math.sign(dy)]);
        } else {
          if (dy !== 0) candidates.push([0, Math.sign(dy)]);
          if (dx !== 0) candidates.push([Math.sign(dx), 0]);
        }

        for (const [mx, my] of candidates) {
          const nx = e.x + mx;
          const ny = e.y + my;
          if (nx >= 0 && nx < GRID && ny >= 0 && ny < GRID && !occupied.has(`${nx},${ny}`) && !(nx === player.x && ny === player.y)) {
            occupied.delete(`${e.x},${e.y}`);
            e.x = nx;
            e.y = ny;
            occupied.add(`${nx},${ny}`);
            break;
          }
        }
      }
      updateHud();
    }

    function judgeFeedback(kind) {
      judgeFlash = { kind, t: 0 };
      if (kind === 'perfect') {
        addFloat('PERFECT', CX, JUDGE_Y - 22, '#fde047', true);
      } else if (kind === 'good') {
        addFloat('GOOD', CX, JUDGE_Y - 22, '#7dd3fc', true);
      } else {
        addFloat('MISS', CX, JUDGE_Y - 22, '#ff5a74', true);
      }
    }

    function handleMoveInput(dx, dy) {
      if (!playing || paused || gameOver || beatCount < 0) return;
      synth.unlock();
      if (AC && run) AC.recordAction(run);

      const cfg = DIFF_CFG[diff];
      const distToBeat = Math.min(beatElapsed, beatIntervalMs - beatElapsed);
      const targetBeat = beatElapsed <= beatIntervalMs * 0.5 ? beatCount : beatCount + 1;

      if (targetBeat === lastActedBeat) {
        return;
      }
      if (distToBeat > cfg.windowMs) {
        combo = 0;
        missedBeats++;
        synth.miss();
        judgeFeedback('miss');
        updateHud();
        return;
      }

      lastActedBeat = targetBeat;
      const isPerfect = distToBeat <= cfg.perfectMs;
      if (isPerfect) perfectHits++; else goodHits++;
      combo++;
      if (combo > maxCombo) maxCombo = combo;
      judgeFeedback(isPerfect ? 'perfect' : 'good');

      const nx = player.x + dx;
      const ny = player.y + dy;

      if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) {
        synth.hit(isPerfect);
        updateHud();
        return;
      }

      const targetIdx = enemies.findIndex((e) => e.x === nx && e.y === ny);
      if (targetIdx >= 0) {
        const target = enemies[targetIdx];
        const dmg = comboMult() + (isPerfect ? 1 : 0);
        target.hp -= dmg;
        target.hitFlash = 0.18;
        player.attackAnim = { dx, dy, life: 0.16 };
        shake = Math.max(shake, 2);
        synth.slash(combo);
        addFloat(`-${dmg}`, tileX(nx) + CELL / 2, tileY(ny) + 8, isPerfect ? '#fde047' : '#fb923c', dmg >= 3);
        addBurst(tileX(nx) + CELL / 2, tileY(ny) + CELL / 2, '#fde047', 10);

        if (target.hp <= 0) {
          score += target.score * comboMult();
          kills++;
          const set = A.enemy[target.type];
          ghosts.push({ img: set.flash[0], x: target.px, y: target.py, life: 0.35, max: 0.35 });
          addBurst(tileX(nx) + CELL / 2, tileY(ny) + CELL / 2, set.color, 14, 80);
          enemies.splice(targetIdx, 1);
          if (target.type === 'boss') shake = Math.max(shake, 6);
          if (enemies.length === 0) {
            if (waveIdx + 1 >= cfg.waves.length) {
              banner = { title: '地牢肃清！', sub: '暗律领主已倒下', color: '#fde047', t: 0, dur: 2 };
              endGame(true);
              return;
            }
            waveIdx++;
            if (diff !== 'limit' && player.hp < player.maxHp) {
              player.hp++;
              addFloat('+1', player.px + CELL / 2, player.py + 8, '#5ee08a');
            }
            spawnWave(waveIdx);
          }
        }
      } else {
        player.x = nx;
        player.y = ny;
        score += isPerfect ? 20 : 10;
        synth.hit(isPerfect);
      }

      updateHud();
    }

    /* ---------- 渲染 ---------- */
    function rebuildStatic() {
      if (!staticLayer) staticLayer = mkCanvas(W, H);
      const g = staticLayer.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, W, H);
      g.fillStyle = '#07080d';
      g.fillRect(0, 0, W, H);
      g.drawImage(A.wall, 0, 0, W, TOP);
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          const h = ((c * 73856093) ^ (r * 19349663)) >>> 0;
          const roll = (h % 100) / 100;
          const v = roll < 0.12 ? 2 : roll < 0.25 ? 3 : roll < 0.6 ? 1 : 0;
          g.drawImage(A.floors[v + 4 * ((h >>> 12) & 1)], tileX(c), tileY(r), CELL, CELL);
        }
      }
      g.fillStyle = 'rgba(0,0,0,0.38)';
      g.fillRect(0, TOP, W, PX * 2);
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.fillRect(0, TOP + PX * 2, W, PX * 2);
      // 节拍区底色
      g.fillStyle = '#0a0912';
      g.fillRect(0, TRACK_Y, W, TRACK_H);
      g.fillStyle = '#221d38';
      g.fillRect(0, TRACK_Y, W, PX);
      g.fillStyle = '#3a3158';
      g.fillRect(0, TRACK_Y, W, 1);
    }

    function drawShadow(ctx, cx, y, w) {
      const x = Math.round(cx - w / 2);
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.fillRect(x + PX, Math.round(y), w - PX * 2, PX);
      ctx.fillRect(x, Math.round(y) + PX, w, PX);
      ctx.fillRect(x + PX, Math.round(y) + PX * 2, w - PX * 2, PX);
    }

    function drawEnemy(ctx, e, ts) {
      const set = A.enemy[e.type];
      const fr = Math.floor(ts / 380 + e.phase) % 2;
      let img = set.frames[fr];
      if (e.hitFlash > 0) img = set.flash[fr];
      const w = img.width * PX;
      const h = img.height * PX;
      let ox = 0;
      let oy = 0;
      if (e.lunge) {
        const k = Math.sin((1 - e.lunge.t / 0.18) * Math.PI) * 10;
        ox += e.lunge.dx * k;
        oy += e.lunge.dy * k;
      }
      if (e.hitFlash > 0) ox += (Math.random() - 0.5) * 4;
      const dropY = e.drop > 0 ? -e.drop * 110 : 0;
      const cx = e.px + CELL / 2 + ox;
      const baseY = e.py + CELL - PX + oy;
      drawShadow(ctx, cx, e.py + CELL - PX * 4 + oy, e.type === 'boss' ? 14 * PX : 10 * PX);

      if (e.telegraph && e.drop <= 0) {
        const pulse = 0.5 + 0.5 * Math.sin(ts * 0.02);
        ctx.fillStyle = rgba('#ff3b5c', 0.12 + pulse * 0.14);
        ctx.fillRect(tileX(e.x) + PX, tileY(e.y) + PX, CELL - PX * 2, CELL - PX * 2);
        ctx.fillStyle = '#ff4d6d';
        const x0 = tileX(e.x);
        const y0 = tileY(e.y);
        const L = PX * 3;
        ctx.fillRect(x0 + PX, y0 + PX, L, PX); ctx.fillRect(x0 + PX, y0 + PX, PX, L);
        ctx.fillRect(x0 + CELL - PX - L, y0 + PX, L, PX); ctx.fillRect(x0 + CELL - PX * 2, y0 + PX, PX, L);
        ctx.fillRect(x0 + PX, y0 + CELL - PX * 2, L, PX); ctx.fillRect(x0 + PX, y0 + CELL - PX - L, PX, L);
        ctx.fillRect(x0 + CELL - PX - L, y0 + CELL - PX * 2, L, PX); ctx.fillRect(x0 + CELL - PX * 2, y0 + CELL - PX - L, PX, L);
      }

      ctx.globalAlpha = e.drop > 0 ? Math.max(0, 1 - e.drop * 2) : 1;
      if (e.type === 'boss') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.22 + 0.1 * Math.sin(ts * 0.006);
        ctx.drawImage(A.redGlow, cx - 50, baseY - h / 2 - 50, 100, 100);
        ctx.restore();
        ctx.globalAlpha = e.drop > 0 ? Math.max(0, 1 - e.drop * 2) : 1;
      }
      ctx.drawImage(img, Math.round(cx - w / 2), Math.round(baseY - h + dropY), w, h);
      ctx.globalAlpha = 1;

      const topY = baseY - h + dropY;
      // 血量格
      if (e.maxHp <= 6) {
        const pw = PX * 2;
        const total = e.maxHp * (pw + 1) - 1;
        let x = Math.round(cx - total / 2);
        const y = Math.round(topY - PX);
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(x - 1, y - 1, total + 2, pw + 2);
        for (let i = 0; i < e.maxHp; i++) {
          ctx.fillStyle = i < e.hp ? '#ff4d6d' : '#3a2230';
          ctx.fillRect(x, y, pw, pw);
          if (i < e.hp) { ctx.fillStyle = '#ffb0bc'; ctx.fillRect(x, y, pw, 1); }
          x += pw + 1;
        }
      } else {
        const bw = 36;
        const x = Math.round(cx - bw / 2);
        const y = Math.round(topY - PX);
        ctx.fillStyle = OUTLINE;
        ctx.fillRect(x - 1, y - 1, bw + 2, 7);
        ctx.fillStyle = '#3a2230';
        ctx.fillRect(x, y, bw, 5);
        ctx.fillStyle = '#ff4d6d';
        ctx.fillRect(x, y, Math.round(bw * Math.max(0, e.hp / e.maxHp)), 5);
        ctx.fillStyle = '#ffb0bc';
        ctx.fillRect(x, y, Math.round(bw * Math.max(0, e.hp / e.maxHp)), 1);
      }
      // 行动预警图标
      if (e.telegraph && e.drop <= 0) {
        const bob = Math.round(Math.sin(ts * 0.012 + e.phase) * 2);
        const ic = A.bang;
        const ix = Math.round(cx + w / 2 - ic.width * 2 - 2);
        const iy = Math.round(topY - PX * 4 + bob);
        ctx.fillStyle = 'rgba(10,8,16,0.85)';
        ctx.fillRect(ix - 3, iy - 3, ic.width * 2 + 6, ic.height * 2 + 6);
        ctx.drawImage(ic, ix, iy, ic.width * 2, ic.height * 2);
      }
    }

    function drawPlayer(ctx, ts) {
      let ox = 0;
      let oy = 0;
      if (player.attackAnim) {
        const k = Math.sin((1 - player.attackAnim.life / 0.16) * Math.PI) * 12;
        ox += player.attackAnim.dx * k;
        oy += player.attackAnim.dy * k;
      }
      const beatBounce = floorPulse * 3;
      const cx = player.px + CELL / 2 + ox;
      drawShadow(ctx, cx, player.py + CELL - PX * 4 + oy, 11 * PX);
      const size = 42;
      const x = Math.round(cx - size / 2);
      const y = Math.round(player.py + CELL - size - PX * 2 + oy - beatBounce);
      if (gameOver && player.hp <= 0) ctx.globalAlpha = 0.45;
      if (avatarImg) {
        ctx.imageSmoothingEnabled = !avatarIsPixel;
        const useTint = player.hurtFlash > 0 && avatarTint && Math.floor(ts / 70) % 2 === 0;
        ctx.drawImage(useTint ? avatarTint : avatarImg, x, y, size, size);
        ctx.imageSmoothingEnabled = false;
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x + 9, y + 8, size - 18, size - 12);
      }
      ctx.globalAlpha = 1;
    }

    function drawTrack(ctx, ts) {
      const cfg = DIFF_CFG[diff];
      const halfW = 148;
      // 中央判定线轨道
      ctx.fillStyle = '#161226';
      ctx.fillRect(CX - halfW, JUDGE_Y - 2, halfW * 2, 4);
      // GOOD / PERFECT 判定区
      const goodPx = (cfg.windowMs / beatIntervalMs) * halfW;
      const perfPx = (cfg.perfectMs / beatIntervalMs) * halfW;
      ctx.fillStyle = 'rgba(125,211,252,0.14)';
      ctx.fillRect(CX - goodPx, TRACK_Y + 8, goodPx * 2, TRACK_H - 16);
      ctx.fillStyle = `rgba(253,224,71,${0.16 + floorPulse * 0.15})`;
      ctx.fillRect(CX - perfPx, TRACK_Y + 8, perfPx * 2, TRACK_H - 16);
      ctx.fillStyle = 'rgba(125,211,252,0.5)';
      ctx.fillRect(CX - goodPx, TRACK_Y + 8, 1, TRACK_H - 16);
      ctx.fillRect(CX + goodPx, TRACK_Y + 8, 1, TRACK_H - 16);
      ctx.fillStyle = 'rgba(253,224,71,0.6)';
      ctx.fillRect(CX - perfPx, TRACK_Y + 8, 1, TRACK_H - 16);
      ctx.fillRect(CX + perfPx, TRACK_Y + 8, 1, TRACK_H - 16);

      // 双侧汇聚节拍标记（未来 3 拍）
      if (playing && !gameOver) {
        for (let k = 1; k <= 3; k++) {
          const beatIdx = beatCount + k;
          if (beatIdx < 1) continue;
          const tUntil = k * beatIntervalMs - beatElapsed;
          const off = (tUntil / beatIntervalMs) * halfW;
          if (off > halfW) continue;
          const inGood = tUntil <= cfg.windowMs || tUntil >= beatIntervalMs - cfg.windowMs;
          const near = off < goodPx;
          const col = off < perfPx ? '#fde047' : near ? '#7dd3fc' : '#8b83b8';
          const ht = off < perfPx ? 30 : 24;
          ctx.fillStyle = col;
          for (const sx of [CX - off, CX + off]) {
            ctx.fillRect(Math.round(sx - 3), JUDGE_Y - ht / 2, 6, ht);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(Math.round(sx - 1), JUDGE_Y - ht / 2 + 2, 2, ht - 4);
            ctx.fillStyle = col;
          }
          // 拍号小点
          if (beatIdx % 4 === 1) {
            ctx.fillStyle = 'rgba(249,168,212,0.7)';
            ctx.fillRect(Math.round(CX - off - 1), TRACK_Y + 11, 2, 2);
            ctx.fillRect(Math.round(CX + off - 1), TRACK_Y + 11, 2, 2);
          }
        }
      }

      // 节拍扩散环
      for (const r of beatRings) {
        const k = r.t / 0.35;
        ctx.globalAlpha = Math.max(0, 1 - k);
        ctx.fillStyle = r.color;
        const rr = 8 + k * 30;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.fillRect(Math.round(CX + Math.cos(a) * rr) - 1, Math.round(JUDGE_Y + Math.sin(a) * rr * 0.55) - 1, 2, 2);
        }
      }
      ctx.globalAlpha = 1;

      // 中央菱形判定器
      const pop = judgeFlash ? Math.max(0, 1 - judgeFlash.t / 0.25) : 0;
      const scale = 1 + floorPulse * 0.3 + pop * 0.35;
      let dcol = '#f9a8d4';
      if (judgeFlash && judgeFlash.t < 0.35) {
        dcol = judgeFlash.kind === 'perfect' ? '#fde047' : judgeFlash.kind === 'good' ? '#7dd3fc' : '#ff5a74';
      }
      ctx.save();
      ctx.translate(CX, JUDGE_Y);
      ctx.scale(scale, scale);
      ctx.fillStyle = OUTLINE;
      ctx.beginPath();
      ctx.moveTo(0, -13); ctx.lineTo(13, 0); ctx.lineTo(0, 13); ctx.lineTo(-13, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = dcol;
      ctx.beginPath();
      ctx.moveTo(0, -10); ctx.lineTo(10, 0); ctx.lineTo(0, 10); ctx.lineTo(-10, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(-2, -2, 4, 4);
      ctx.restore();

      // 连击
      if (combo > 1) {
        const mult = comboMult();
        const col = mult >= 4 ? '#ff9a2e' : mult >= 3 ? '#fde047' : mult >= 2 ? '#f9a8d4' : '#8b83b8';
        const img = pixelText(`${combo} COMBO`, col);
        ctx.drawImage(img, 14, JUDGE_Y - 14, img.width * 2, img.height * 2);
        if (mult >= 2) {
          const mImg = pixelText(`X${mult}`, '#fde047');
          ctx.drawImage(mImg, 14, JUDGE_Y + 2, mImg.width * 2, mImg.height * 2);
        }
      }
      // BPM
      const bpmImg = pixelText(`${cfg.bpm} BPM`, '#565078');
      ctx.drawImage(bpmImg, W - 14 - bpmImg.width * 2, JUDGE_Y - 8, bpmImg.width * 2, bpmImg.height * 2);
    }

    function render(ts) {
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      if (destroyed) return;
      const canvas = canvasEl;
      if (!canvas) return;
      if (paused) return;

      if (shake > 0) shake = Math.max(0, shake - dt * 22);
      floorPulse = Math.max(0, floorPulse - dt * 4);
      if (judgeFlash) { judgeFlash.t += dt; if (judgeFlash.t > 0.6) judgeFlash = null; }
      for (let i = beatRings.length - 1; i >= 0; i--) { beatRings[i].t += dt; if (beatRings[i].t > 0.35) beatRings.splice(i, 1); }
      const follow = Math.min(1, dt * 16);
      for (const e of enemies) {
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.drop > 0) e.drop = Math.max(0, e.drop - dt);
        if (e.lunge) { e.lunge.t -= dt; if (e.lunge.t <= 0) e.lunge = null; }
        e.px += (tileX(e.x) - e.px) * follow;
        e.py += (tileY(e.y) - e.py) * follow;
      }
      player.px += (tileX(player.x) - player.px) * Math.min(1, dt * 18);
      player.py += (tileY(player.y) - player.py) * Math.min(1, dt * 18);
      if (player.hurtFlash > 0) player.hurtFlash = Math.max(0, player.hurtFlash - dt);
      if (player.attackAnim) { player.attackAnim.life -= dt; if (player.attackAnim.life <= 0) player.attackAnim = null; }
      for (let i = ghosts.length - 1; i >= 0; i--) { ghosts[i].life -= dt; if (ghosts[i].life <= 0) ghosts.splice(i, 1); }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vy += (p.grav || 0) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = floatTexts.length - 1; i >= 0; i--) {
        const f = floatTexts[i];
        f.y -= 30 * dt; f.life -= dt;
        if (f.life <= 0) floatTexts.splice(i, 1);
      }
      if (banner) { banner.t += dt; if (banner.t >= banner.dur) banner = null; }
      if (banner && banner.t < 0) banner = banner;

      const ctx = canvas.getContext('2d');
      ctx.setTransform(RES, 0, 0, RES, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(staticLayer, 0, 0);
      ctx.save();
      if (shake > 0.3) ctx.translate(Math.round((Math.random() - 0.5) * shake), Math.round((Math.random() - 0.5) * shake));

      // 节拍地板脉冲
      if (floorPulse > 0.02) {
        for (let r = 0; r < GRID; r++) {
          for (let c = 0; c < GRID; c++) {
            if ((c + r + Math.max(0, beatCount)) % 2 === 0) {
              ctx.fillStyle = rgba('#b7a6ff', 0.1 * floorPulse);
              ctx.fillRect(tileX(c) + PX, tileY(r) + PX, CELL - PX * 2, CELL - PX * 2);
            }
          }
        }
      }

      // 玩家可移动邻格提示
      if (playing && !gameOver && !paused) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = player.x + dx;
          const ny = player.y + dy;
          if (nx < 0 || nx >= GRID || ny < 0 || ny >= GRID) continue;
          const hasEnemy = enemies.some((e) => e.x === nx && e.y === ny);
          ctx.fillStyle = hasEnemy ? 'rgba(253,224,71,0.12)' : 'rgba(255,255,255,0.05)';
          ctx.fillRect(tileX(nx) + PX, tileY(ny) + PX, CELL - PX * 2, CELL - PX * 2);
        }
      }

      // 敌人与玩家（按行排序）
      for (let r = 0; r < GRID; r++) {
        for (const e of enemies) if (Math.round((e.py - TOP) / CELL) === r) drawEnemy(ctx, e, ts);
        if (Math.round((player.py - TOP) / CELL) === r) drawPlayer(ctx, ts);
      }
      for (const g of ghosts) {
        const k = g.life / g.max;
        ctx.globalAlpha = k;
        const w = g.img.width * PX * (1 + (1 - k) * 0.4);
        const h = g.img.height * PX * (1 - (1 - k) * 0.6);
        ctx.drawImage(g.img, Math.round(g.x + CELL / 2 - w / 2), Math.round(g.y + CELL - PX - h), w, h);
        ctx.globalAlpha = 1;
      }
      for (const p of particles) {
        ctx.globalAlpha = Math.min(1, p.life / (p.max * 0.5));
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // 光照
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.globalCompositeOperation = 'lighter';
      [16, 56, 96].forEach((tx, i) => {
        ctx.globalAlpha = 0.22 + 0.05 * Math.sin(ts * 0.011 + i * 2);
        const x = tx * PX;
        const s = 74 + 5 * Math.sin(ts * 0.017 + i);
        ctx.drawImage(A.glow, x - s, PX * 3 - s * 0.55, s * 2, s * 2);
      });
      ctx.globalAlpha = 0.1 + floorPulse * 0.08;
      ctx.drawImage(A.glow, player.px + CELL / 2 - 45, player.py + CELL / 2 - 45, 90, 90);
      ctx.restore();
      ctx.imageSmoothingEnabled = false;
      [16, 56, 96].forEach((tx, i) => {
        const fr = Math.floor(ts / 110 + i) % 3;
        const img = A.flames[fr];
        ctx.drawImage(img, tx * PX - PX * 3.5, -PX, img.width * PX, img.height * PX);
      });

      drawTrack(ctx, ts);

      // 飘字
      for (const f of floatTexts) {
        const k = f.life / f.max;
        const popK = k > 0.8 ? 1 + (k - 0.8) * 2.5 : 1;
        ctx.globalAlpha = Math.min(1, k * 2);
        const img = pixelText(f.text, f.color);
        const s = (f.big ? PX + 1 : PX) * popK;
        ctx.drawImage(img, Math.round(f.x - (img.width * s) / 2), Math.round(f.y - (img.height * s) / 2), Math.round(img.width * s), Math.round(img.height * s));
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      ctx.drawImage(A.vignette, 0, 0);

      // 预备拍倒计时
      if (playing && !gameOver && beatCount < 0) {
        const n = -beatCount; // 4..1
        const label = n > 1 ? String(n - 1) : 'GO';
        const img = pixelText(label, n > 1 ? '#f9a8d4' : '#5ee08a');
        const pulse = 1 + (1 - beatElapsed / beatIntervalMs) * 0.5;
        const s = PX * 3 * pulse;
        ctx.drawImage(img, CX - (img.width * s) / 2, TOP + GRID_H / 2 - (img.height * s) / 2, img.width * s, img.height * s);
      }

      // 横幅
      if (banner && banner.t >= 0) {
        const t = banner.t;
        const inK = Math.min(1, t / 0.18);
        const outK = Math.min(1, (banner.dur - t) / 0.3);
        const k = Math.min(inK, outK);
        const by = TOP + GRID_H * 0.4;
        ctx.globalAlpha = k;
        ctx.fillStyle = 'rgba(6,5,12,0.78)';
        ctx.fillRect(0, by - 24, W, 48);
        ctx.fillStyle = banner.color;
        ctx.fillRect(0, by - 24, W, 2);
        ctx.fillRect(0, by + 22, W, 2);
        ctx.textAlign = 'center';
        ctx.font = '900 19px system-ui, -apple-system, "PingFang SC", sans-serif';
        ctx.lineWidth = 4;
        ctx.strokeStyle = OUTLINE;
        ctx.strokeText(banner.title, CX, by + 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(banner.title, CX, by + 2);
        ctx.font = '700 11px system-ui, -apple-system, "PingFang SC", sans-serif';
        ctx.fillStyle = banner.color;
        ctx.fillText(banner.sub, CX, by + 16);
        ctx.globalAlpha = 1;
      }
    }

    function loop(ts) {
      if (destroyed) return;
      rafId = requestAnimationFrame(loop);
      try {
        const rawDt = (ts - lastTs) / 1000;
        const dt = Number.isFinite(rawDt) && rawDt > 0 ? Math.min(0.05, rawDt) : 0.016;

        if (playing && !paused && !gameOver) {
          beatElapsed += dt * 1000;
          if (beatElapsed >= beatIntervalMs / 2 && !halfTicked) {
            halfTicked = true;
            if (beatCount >= 0) synth.hat();
          }
          while (beatElapsed >= beatIntervalMs) {
            beatElapsed -= beatIntervalMs;
            beatCount++;
            halfTicked = false;
            if (beatCount <= 0) {
              synth.countTick();
              floorPulse = 0.6;
            } else {
              if (beatCount > 1 && lastActedBeat < beatCount - 1) {
                combo = 0;
                missedBeats++;
                judgeFlash = { kind: 'miss', t: 0 };
                addFloat('MISS', CX, JUDGE_Y - 22, '#ff5a74', true);
                updateHud();
              }
              synth.beat(beatCount);
              floorPulse = 1;
              beatRings.push({ t: 0, color: beatCount % 4 === 1 ? '#f9a8d4' : '#7dd3fc' });
              stepEnemies();
              if (gameOver || !playing) break;
            }
          }
        }

        render(ts);
      } catch (err) {
        console.error('[rhythm-dungeon] loop error:', err);
      }
    }

    /* ---------- DOM ---------- */
    container.innerHTML = `
      <div class="rhx-root">
        <div class="rhx-bar">
          <div class="rhx-seg" id="rdDiffBar">
            <button class="rhx-pill on" data-diff="advanced">进阶 108</button>
            <button class="rhx-pill" data-diff="extreme">极难 126</button>
            <button class="rhx-pill" data-diff="limit">极限 142</button>
          </div>
          <div class="rhx-live" hidden>
            <span id="rdTempo"></span>
            <button class="rhx-tool" id="rdStartBtn" title="重开" aria-label="重开">${window.SeleneUI.icon('restart',{size:16})}</button>
            <button class="rhx-tool on" id="rdPauseBtn" title="暂停" aria-label="暂停">${window.SeleneUI.icon('pause',{size:16})}</button>
          </div>
          <div class="rhx-tools">
            <button class="rhx-tool" id="rdDailyBtn">每日</button>
            <button class="rhx-tool on" id="rdAvatarBtn">像素</button>
            <button class="rhx-tool" id="rdMuteBtn">🔊</button>
          </div>
        </div>
        <div class="rhx-hud">
          <div class="rhx-cell"><span class="rhx-lbl">生命</span><div class="rhx-hp">${HEART_SVG}<div class="rhx-hpbar" id="rdHpBar"><i></i></div><span class="rhx-hpnum" id="rdHp">8/8</span></div></div>
          <div class="rhx-cell"><span class="rhx-lbl">波次</span><span class="rhx-val" id="rdWave">1/4</span></div>
          <div class="rhx-cell"><span class="rhx-lbl">连击</span><span class="rhx-val" id="rdCombo" style="color:#fbbf24;">x1 · 0</span></div>
          <div class="rhx-cell"><span class="rhx-lbl">得分</span><span class="rhx-val" id="rdScore" style="color:#7dd3fc;">0</span></div>
        </div>
        <div class="rhx-stage" id="rdStageWrap">
          <canvas id="rdCanvas" width="${W * RES}" height="${H * RES}"></canvas>
          <div class="rhx-ov" id="rdOverlay"></div>
        </div>
        <div class="rhx-notice" id="rdNotice">滑动或点击移动 · 方向键 / WASD</div>
      </div>
    `;

    const canvasEl = container.querySelector('#rdCanvas');
    const stageWrap = container.querySelector('#rdStageWrap');
    const hpEl = container.querySelector('#rdHp');
    const hpBar = container.querySelector('#rdHpBar');
    const waveEl = container.querySelector('#rdWave');
    const comboEl = container.querySelector('#rdCombo');
    const scoreEl = container.querySelector('#rdScore');
    const startBtn = container.querySelector('#rdStartBtn');
    const pauseBtn = container.querySelector('#rdPauseBtn');
    const dailyBtn = container.querySelector('#rdDailyBtn');
    const avatarBtn = container.querySelector('#rdAvatarBtn');
    const muteBtn = container.querySelector('#rdMuteBtn');
    const noticeEl = container.querySelector('#rdNotice');

    rebuildStatic();

    if (AC && AC.checkAbandonedRun(GAME_ID)) {
      noticeEl.textContent = '⚠️ 检测到上次对局异常中断，已按防 S/L 规则作废。';
      noticeEl.style.color = '#ef4444';
    }

    function hideOverlay() {
      const ov = container.querySelector('#rdOverlay');
      if (ov) { ov.style.display = 'none'; ov.innerHTML = ''; }
    }

    function showIntro() {
      phase = 'intro';
      const rec = typeof getRecord === 'function' ? (getRecord() || {}) : {};
      const ov = container.querySelector('#rdOverlay');
      ov.style.display = 'flex';
      ov.innerHTML = `
        <div class="rhx-panel">
          <div class="rhx-title">节拍地牢</div>
          <div class="rhx-kicker">踩准鼓点 · 清剿 4 波地牢怪</div>
          <div class="rhx-how">
            <div><i>🎵</i><span>节拍标记从两侧汇聚，到达<b>中央菱形</b>瞬间行动</span></div>
            <div><i>✨</i><span><em>金色区域</em>=PERFECT（伤害+1），蓝色=GOOD</span></div>
            <div><i>⚔️</i><span>滑动或点格子攻击，也可用方向键或 WASD</span></div>
            <div><i>🔥</i><span>连击 x2/x3/x4 倍增伤害，红框怪=下拍行动</span></div>
          </div>
          <div class="rhx-best">${rec.bestScore ? `最佳：${rec.bestScore} 分 · 连击 ${rec.bestCombo || 0} · 通关 ${rec.clears || 0} 次` : '首次挑战 · 跟上节奏'}</div>
          <button class="rhx-bigbtn" id="rdGoBtn">开始挑战 · ${DIFF_CFG[diff].bpm} BPM${isDaily ? ' · 每日' : ''}</button>
        </div>`;
      ov.querySelector('#rdGoBtn').onclick = startNewRun;
    }

    function syncPauseButton(){
      cancelGesture();
      pauseBtn.innerHTML=window.SeleneUI.icon(paused?'play':'pause',{size:16});
      pauseBtn.title=paused?'继续':'暂停';
      pauseBtn.setAttribute('aria-label',pauseBtn.title);
    }
    function liveBar(active){
      container.querySelector('.rhx-live').hidden=!active;
      container.querySelector('#rdDiffBar').hidden=active;
      dailyBtn.hidden=active;
      container.querySelector('#rdTempo').textContent=(isDaily?'每日 · ':'')+DIFF_CFG[diff].bpm+' BPM';
      syncPauseButton();
    }
    function setPausedState(nextPaused) {
      if (!playing || gameOver) return;
      paused = Boolean(nextPaused);
      syncPauseButton();
      if (pauseShield && typeof pauseShield.setPaused === 'function') {
        pauseShield.setPaused(paused);
      }
      if (!paused) lastTs = performance.now();
    }

    if (AC && typeof AC.attachPauseShield === 'function') {
      pauseShield = AC.attachPauseShield(stageWrap, (nextPaused) => {
        setPausedState(nextPaused);
      });
    }

    function onVisibilityChange() {
      if (document.hidden) synth.suspend();
      if (document.hidden && playing && !gameOver && !paused) {
        setPausedState(true);
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange);

    container.querySelectorAll('#rdDiffBar button').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (playing && !gameOver) return;
        diff = btn.dataset.diff;
        container.querySelectorAll('#rdDiffBar button').forEach((b) => b.classList.toggle('on', b === btn));
        showIntro();
      });
    });

    dailyBtn.addEventListener('click', () => {
      if (playing && !gameOver) return;
      isDaily = !isDaily;
      dailyBtn.classList.toggle('on', isDaily);
      showIntro();
    });

    avatarBtn.addEventListener('click', () => {
      avatarForceStyle = avatarForceStyle === 'pixel' ? 'vector' : 'pixel';
      avatarBtn.textContent = avatarForceStyle === 'pixel' ? '像素' : 'Q版';
      avatarBtn.classList.toggle('on', avatarForceStyle === 'pixel');
      loadAvatar();
    });

    muteBtn.addEventListener('click', () => {
      const m = synth.toggleMute();
      muteBtn.textContent = m ? '🔇' : '🔊';
    });

    startBtn.addEventListener('click', startNewRun);
    pauseBtn.addEventListener('click', () => {
      if (!playing || gameOver) return;
      setPausedState(!paused);
    });

    const cancelGesture=window.SeleneSwipe.bind(canvasEl,(dy,dx)=>handleMoveInput(dx,dy),{
      distance:14,enabled:()=>playing&&!paused&&!gameOver,tap:stepToward
    });
    function stepToward(ev){
      const rect = canvasEl.getBoundingClientRect();
      const gx = Math.floor(((ev.clientX - rect.left) / rect.width) * GRID);
      const gy = Math.floor((((ev.clientY - rect.top) / rect.height) * H - TOP) / CELL);
      if (gy < 0 || gy >= GRID) return;
      const dx = gx - player.x;
      const dy = gy - player.y;
      if (dx === 0 && dy === 0) return;
      if (Math.abs(dx) >= Math.abs(dy)) handleMoveInput(Math.sign(dx), 0);
      else handleMoveInput(0, Math.sign(dy));
    }

    function onKeyDown(e) {
      if(playing && !gameOver && e.code==='KeyP' && !e.repeat){setPausedState(!paused);return}
      if (phase === 'intro' && e.key === 'Enter') { e.preventDefault(); startNewRun(); return; }
      if (!playing || paused || gameOver) return;
      const map = {
        ArrowUp: [0, -1], KeyW: [0, -1],
        ArrowDown: [0, 1], KeyS: [0, 1],
        ArrowLeft: [-1, 0], KeyA: [-1, 0],
        ArrowRight: [1, 0], KeyD: [1, 0],
      };
      const dir = map[e.code];
      if (dir) {
        e.preventDefault();
        handleMoveInput(dir[0], dir[1]);
      }
    }
    window.addEventListener('keydown', onKeyDown);

    if (window.__MG_DEBUG) {
      container.__rdDebug = {
        state: () => ({ phase, playing, gameOver, beatCount, beatElapsed, hp: player.hp, score, combo, maxCombo, perfectHits, goodHits, missedBeats, kills, waveIdx, enemies: enemies.map((e) => ({ type: e.type, x: e.x, y: e.y, hp: e.hp })) }),
        setBeat: (ms) => { beatElapsed = ms; },
        press: (dx, dy) => handleMoveInput(dx, dy),
        killAll: () => { enemies.slice().forEach((e) => { e.hp = 0; }); enemies = []; waveIdx++; if (waveIdx >= DIFF_CFG[diff].waves.length) endGame(true); else spawnWave(waveIdx); },
        skipCountIn: () => { beatCount = 0; beatElapsed = 0; },
        spawn: (type, x, y) => { const def = ENEMY_TYPES[type]; enemies.push({ id: 'dbg' + Math.random(), type, x, y, px: tileX(x), py: tileY(y), hp: def.hp, maxHp: def.hp, dmg: def.dmg, moveEvery: def.moveEvery, beatCd: def.moveEvery, score: def.score, hitFlash: 0, telegraph: false, lunge: null, phase: 0, drop: 0 }); },
      };
    }

    loadAvatar();
    updateHud();
    showIntro();
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);

    return {
      destroy() {
        destroyed = true;
        synth.destroy();
        cancelAnimationFrame(rafId);
        rafId = 0;
        timers.forEach((id) => clearTimeout(id));
        timers.clear();
        window.removeEventListener('keydown', onKeyDown);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        if (pauseShield && typeof pauseShield.setPaused === 'function') pauseShield.setPaused(false);
        if (run && AC && playing && !gameOver) AC.abortRunQuiet(run);
      },
    };
  }

  window.MG_GAMES[GAME_ID] = {
    id: GAME_ID,
    name: '节拍地牢',
    badge: '硬核像素',
    gradient: 'linear-gradient(145deg, #6366f1, #ec4899)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    desc: '踩准鼓点移动挥砍，连击 x4 清剿 4 波地牢怪与暗律领主！',
    formatStat: (rec) => {
      if (!rec || (!rec.bestScore && !rec.clears)) return '7×7 踩点地牢 · 108/126/142 BPM';
      return `最高 ${rec.bestScore || 0} 分 · 通关 ${rec.clears || 0} 次`;
    },
    create: createRhythmDungeonGame,
  };
})();


}
