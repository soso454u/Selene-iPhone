const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){

// 地牢步战 · 16-bit 像素回合制微战棋（7×7 网格 · 60 章 300 层 · 敌方意图预警 · 技能连击 · 层间强化三选一）
(function (root) {
  'use strict';

  const GRID = 7;
  const PX = 3; // 1 个美术像素 = 3 个逻辑像素
  const CELL = 16 * PX;
  const TOP = 14 * PX;
  const LIP = 2 * PX;
  const W = GRID * CELL;
  const H = TOP + GRID * CELL + LIP;
  const RES = 2;
  const campaign = root.SeleneDungeonCampaign;
  const MAX_FLOOR = campaign.total;
  const OUTLINE = '#100b16';
  const RED = '#ff3b5c';
  const ORANGE = '#ff9a2e';

  const FLOOR_THEMES = [
    { name: '苔石地窖', accent: '#4ade80', floor: ['#2e3441', '#232833', '#3d4454', '#161920'], wall: { top: '#7a8396', hi: '#a3abbd', face: '#4f5769', dk: '#363c4c', mortar: '#1d2029' }, moss: ['#3f7d3a', '#5fa14a'], flame: ['#fff3c4', '#ffd23f', '#ff8a1f', '#c9361b'], glow: '#ff9d3c' },
    { name: '幽蓝古墓', accent: '#38bdf8', floor: ['#253446', '#1c2838', '#33465e', '#0f1720'], wall: { top: '#5f86a6', hi: '#8db3cf', face: '#3c5a75', dk: '#2a4157', mortar: '#121b26' }, moss: ['#2c7a7a', '#46a6a0'], flame: ['#e8fbff', '#8fe3ff', '#38bdf8', '#1d6fb8'], glow: '#58c8ff' },
    { name: '熔岩锻炉', accent: '#fb923c', floor: ['#3a2a26', '#2d1f1c', '#4c3832', '#18100e'], wall: { top: '#8a5a48', hi: '#b07a62', face: '#5e3c30', dk: '#432a22', mortar: '#1f1210' }, moss: ['#a8401c', '#e0662a'], flame: ['#fff3c4', '#ffd23f', '#ff8a1f', '#c9361b'], glow: '#ff7a2a' },
    { name: '紫晶圣殿', accent: '#c084fc', floor: ['#30293f', '#251f33', '#423857', '#140f1d'], wall: { top: '#7d6aa6', hi: '#a894d0', face: '#54467a', dk: '#3b3159', mortar: '#18122a' }, moss: ['#8b5cf6', '#c4a5ff'], flame: ['#fbeaff', '#e3a8ff', '#b066ff', '#6d28d9'], glow: '#c07cff' },
    { name: '深渊王座', accent: '#f43f5e', floor: ['#33202a', '#271820', '#462c37', '#140a0e'], wall: { top: '#86485a', hi: '#ad6a7c', face: '#5a2f3c', dk: '#41202a', mortar: '#1a0b10' }, moss: ['#8a1c34', '#c43454'], flame: ['#fff0f0', '#ffb0b8', '#ff4d6d', '#a3122f'], glow: '#ff4d6d' },
  ];
  FLOOR_THEMES.forEach((t, i) => { t.idx = i; });

  const DIFF_CFG = {
    adv: { hp: 10, maxHp: 10, lavaStep: 14, enemyHpAdd: 0, enemyCntAdd: 0 },
    hard: { hp: 8, maxHp: 8, lavaStep: 11, enemyHpAdd: 1, enemyCntAdd: 1 },
    extreme: { hp: 6, maxHp: 6, lavaStep: 9, enemyHpAdd: 2, enemyCntAdd: 2 },
  };

  const ENEMY_NAMES = { slime: '史莱姆', archer: '骨弓手', bomber: '自爆妖', boss: '铁甲领主' };

  const PERKS = [
    { id: 'heal', icon: '🧪', name: '治疗药水', desc: '立即回复 4 点生命' },
    { id: 'maxhp', icon: '❤️', name: '坚韧之心', desc: '生命上限 +2，并回复 2 点' },
    { id: 'atk', icon: '⚔️', name: '磨利长剑', desc: '普通攻击伤害 +1', max: 2 },
    { id: 'bash', icon: '🛡️', name: '重盾', desc: '盾击冷却 -1，撞墙暴击伤害 +1', max: 2 },
    { id: 'blink', icon: '👢', name: '疾风靴', desc: '瞬步冷却 -1，瞬步距离 +1', max: 2 },
    { id: 'thorns', icon: '🌵', name: '荆棘甲', desc: '被近战攻击时反弹 1 点伤害', max: 2 },
    { id: 'vamp', icon: '🦇', name: '嗜血', desc: '每击杀 2 只怪物回复 1 点生命', max: 2 },
    { id: 'gold', icon: '💰', name: '宝箱', desc: '立即获得 250 分' },
  ];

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

  // 字符像素图 → 带 1px 深色描边的离屏画布
  const { buildSprite, bobRows, SLIME_A, SLIME_B } = window.SelenePixelKit;

  const FONT = {
    '0': ['111', '101', '101', '101', '111'], '1': ['010', '110', '010', '010', '111'], '2': ['111', '001', '111', '100', '111'],
    '3': ['111', '001', '011', '001', '111'], '4': ['101', '101', '111', '001', '001'], '5': ['111', '100', '111', '001', '111'],
    '6': ['111', '100', '111', '101', '111'], '7': ['111', '001', '010', '010', '010'], '8': ['111', '101', '111', '101', '111'],
    '9': ['111', '101', '111', '001', '111'], '+': ['000', '010', '111', '010', '000'], '-': ['000', '000', '111', '000', '000'],
    'X': ['101', '101', '010', '101', '101'], '!': ['1', '1', '1', '0', '1'], ' ': ['00', '00', '00', '00', '00'],
    'A': ['010', '101', '111', '101', '101'], 'C': ['011', '100', '100', '100', '011'], 'E': ['111', '100', '110', '100', '111'],
    'H': ['101', '101', '111', '101', '101'], 'K': ['101', '101', '110', '101', '101'], 'L': ['100', '100', '100', '100', '111'],
    'O': ['010', '101', '101', '101', '010'], 'P': ['110', '101', '110', '100', '100'], 'R': ['110', '101', '110', '101', '101'],
    'S': ['011', '100', '010', '001', '110'], 'T': ['111', '010', '010', '010', '010'], 'U': ['101', '101', '101', '101', '111'],
    'V': ['101', '101', '101', '101', '010'], 'I': ['111', '010', '010', '010', '111'], 'N': ['1001', '1101', '1011', '1001', '1001'],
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
    if (textCache.size > 160) textCache.clear();
    textCache.set(key, cv);
    return cv;
  }

  /* ---------- 敌人精灵 ---------- */
  const ARCHER_A = [
    '................', '.....bbbbb......', '....bbbbbbb.....', '....bkkbkkb..w..',
    '....bkrbkrb..yw.', '....bbbbbbb..y.w', '.....bkbkb...y.w', '......sss....y.w',
    '....bbsbsbb..y.w', '...b.bsbsb.bbbbw', '...b.bbsbb...y.w', '...s..sss....y.w',
    '......b.b....yw.', '.....bb.bb...w..', '.....s...s......', '................',
  ];
  const BOMBER_A = [
    '..........s.....', '.........sSs....', '..........f.....', '.........f......',
    '.....kkkfkk.....', '....khhkkkkk....', '...khhkkkkkkK...', '..khkkkkkkkkkK..',
    '..kkeekkkkeekK..', '..kkkeekkeekkK..', '..kkkkkkkkkkKK..', '..kkkkKKKKkkKK..',
    '...kkkkkkkkKK...', '....KKKKKKKK....', '....oo....oo....', '................',
  ];
  const BOMBER_B = BOMBER_A.map((r, i) => {
    if (i === 0) return '.........S......';
    if (i === 1) return '..........sS....';
    if (i === 14) return '...oo......oo...';
    return r;
  });
  const BOSS_A = [
    '....y..........y....', '....yy........yy....', '.....yaaaaaaaay.....', '....aahhhaaaaaaA....',
    '....ahaaaaaaaaaA....', '....akkeekkkeekA....', '....aAkkkkkkkkAA....', '..rr.aAAAAAAAAA.rr..',
    '.rrRhhaaayyaaahhRrr.', '.rRhaaaaayyaaaaahRr.', '.rRAaaayyyyyyaaaARr.', 'rRRAaaaaayyaaaaaARRr',
    'rRRAAaaaayyaaaaAARRr', 'rRR.AAAAAAAAAAAA.RRr', 'rR...aaaa..aaaa...Rr', 'rR...aAAa..aAAa...Rr',
    'R....aAAa..aAAa....R', '.....AAAA..AAAA.....', '....hAAAA..AAAAh....', '....kkkkk..kkkkk....',
  ];
  const ENEMY_ART = {
    slime: { a: SLIME_A, b: SLIME_B, pal: { g: '#5ad25a', l: '#a6f08a', w: '#f4fff0', d: '#2a8a3e', k: '#0f2a16', m: '#0f2a16' }, color: '#5ad25a' },
    archer: { a: ARCHER_A, b: bobRows(ARCHER_A, 12), pal: { b: '#ece6d6', s: '#a39d8e', k: '#1a1420', r: '#ff4060', w: '#a0622d', y: '#f0e0a0' }, color: '#ece6d6' },
    bomber: { a: BOMBER_A, b: BOMBER_B, pal: { k: '#3a3450', K: '#221d33', h: '#6d6690', e: '#ffd23f', f: '#c8b89a', s: '#ffe14a', S: '#ff7a1a', o: '#e06c2a' }, hot: { k: '#9a2f3c', K: '#5a1424', h: '#e0606a' }, color: '#ff7a1a' },
    boss: { a: BOSS_A, b: bobRows(BOSS_A, 14), pal: { a: '#8b93a8', A: '#4c5368', h: '#d0d6e6', r: '#c8283c', R: '#7a1426', y: '#f2c94c', e: '#ff3b3b', k: '#140c1c' }, color: '#c8283c' },
  };

  const ICONS = {
    sword: { rows: ['......s', '.....s.', '....s..', 'y..s...', '.ys....', '.yy....', 'y..y...'], pal: { s: '#eef3fb', y: '#f2c94c' } },
    aim: { rows: ['..rrr..', '.r...r.', 'r..r..r', 'r.rrr.r', 'r..r..r', '.r...r.', '..rrr..'], pal: { r: '#ff5a74' } },
    bang: { rows: ['ooo', 'ooo', 'ooo', 'ooo', '.o.', '...', 'ooo'], pal: { o: '#ffb02e' } },
    slam: { rows: ['r.r', 'r.r', 'r.r', 'r.r', 'r.r', '...', 'r.r'], pal: { r: '#ff4d6d' } },
    star: { rows: ['..y..', '.yyy.', 'yyyyy', '.yyy.', 'y...y'], pal: { y: '#fde047' } },
    heart: { rows: ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], pal: { r: '#ff4d6d', w: '#ffd0d8' } },
    arrow: { rows: ['w.......', '.wwwwwww', 'w.......'], pal: { w: '#f0e0a0' } },
  };

  const FLAME_FRAMES = [
    ['..o..', '.oo..', '.oyo.', 'oyyo.', 'oywyo', 'oywyo', '.rrr.'],
    ['...o.', '..oo.', '.oyo.', '.oyyo', 'oywyo', 'oywyo', '.rrr.'],
    ['..o..', '..oo.', '.oyo.', 'oyyyo', 'oywyo', 'oywwo', '.rrr.'],
  ];

  let ASSETS = null;
  function ensureAssets() {
    if (ASSETS) return ASSETS;
    const enemy = {};
    Object.keys(ENEMY_ART).forEach((k) => {
      const art = ENEMY_ART[k];
      const set = {
        frames: [buildSprite(art.a, art.pal), buildSprite(art.b, art.pal)],
        flash: [buildSprite(art.a, art.pal, '#ffffff'), buildSprite(art.b, art.pal, '#ffffff')],
        color: art.color,
      };
      if (art.hot) {
        const hp = Object.assign({}, art.pal, art.hot);
        set.hot = [buildSprite(art.a, hp), buildSprite(art.b, hp)];
      }
      enemy[k] = set;
    });
    // 对应十字、斜角、近身和交替震地，复用原领主轮廓和受击帧。
    const boss = ENEMY_ART.boss;
    enemy.boss.armor = [enemy.boss.frames, ...[
      {a:'#86c6e3', A:'#385887', h:'#dbf8ff', r:'#387fc7', R:'#274472', y:'#b2ffff'},
      {a:'#be7753', A:'#784133', h:'#ffcd82', r:'#ef7c30', R:'#a13119', y:'#ffeb79'},
      {a:'#9770ca', A:'#4c3166', h:'#ebc7fc', r:'#cf4780', R:'#801d5e', y:'#ffe489'},
    ].map(colors => [boss.a,boss.b].map(frame=>buildSprite(frame,{...boss.pal,...colors})))];
    const icons = {};
    Object.keys(ICONS).forEach((k) => { icons[k] = buildSprite(ICONS[k].rows, ICONS[k].pal); });
    ASSETS = { enemy, icons, themes: {} };
    return ASSETS;
  }

  function makeGlow(color, r) {
    const cv = mkCanvas(r * 2, r * 2);
    const g = cv.getContext('2d');
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, rgba(color, 0.9));
    grad.addColorStop(0.35, rgba(color, 0.32));
    grad.addColorStop(1, rgba(color, 0));
    g.fillStyle = grad;
    g.fillRect(0, 0, r * 2, r * 2);
    return cv;
  }

  function makeFloorTile(th, v, seed) {
    const cv = mkCanvas(16, 16);
    const g = cv.getContext('2d');
    const R = mkRand(1009 + seed * 97 + th.idx * 131);
    const [base, dark, light, mortar] = th.floor;
    const LAYOUTS = [
      [[0, 0, 16, 16]],
      [[0, 0, 16, 9], [0, 9, 7, 7], [7, 9, 9, 7]],
      [[0, 0, 16, 16]],
      [[0, 0, 8, 16], [8, 0, 8, 16]],
      [[0, 0, 8, 8], [8, 0, 8, 8], [0, 8, 8, 8], [8, 8, 8, 8]],
    ];
    const slabs = LAYOUTS[v];
    for (const [x, y, w, h] of slabs) {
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
    for (let i = 0; i < 6; i++) {
      g.fillStyle = R() < 0.5 ? rgba(dark, 0.9) : rgba(light, 0.6);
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
    } else if (v === 3) {
      const mx = R() < 0.5 ? 8 : 0;
      const my = R() < 0.5 ? 8 : 7;
      for (let i = 0; i < 9; i++) {
        g.fillStyle = th.moss[i % 3 === 0 ? 1 : 0];
        g.fillRect(Math.max(0, Math.min(15, mx + Math.floor(R() * 5) - 2)), Math.max(0, Math.min(15, my + Math.floor(R() * 3) - 1)), 1, 1);
      }
    } else if (v === 4) {
      const bx = 4 + Math.floor(R() * 7);
      const by = 4 + Math.floor(R() * 7);
      g.fillStyle = '#d8d2c0';
      g.fillRect(bx, by, 3, 1);
      g.fillRect(bx - 1, by - 1, 1, 1);
      g.fillRect(bx + 3, by + 1, 1, 1);
      g.fillStyle = rgba('#000000', 0.35);
      g.fillRect(bx, by + 1, 3, 1);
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

  function makePillar(th, v) {
    const cv = mkCanvas(16, 20);
    const g = cv.getContext('2d');
    const R = mkRand(503 + v * 31 + th.idx * 17);
    const wl = th.wall;
    drawBricks(g, 0, 6, 16, 14, wl, R, v);
    g.fillStyle = wl.top;
    g.fillRect(0, 0, 16, 6);
    g.fillStyle = wl.hi;
    g.fillRect(1, 0, 14, 1);
    g.fillRect(1, 1, 1, 3);
    g.fillStyle = mix(wl.top, wl.mortar, 0.4);
    g.fillRect(8, 1, 1, 4);
    g.fillRect(2, 3, 6, 1);
    g.fillStyle = mix(wl.top, wl.dk, 0.6);
    g.fillRect(0, 5, 16, 1);
    g.fillStyle = OUTLINE;
    g.fillRect(0, 0, 1, 20);
    g.fillRect(15, 0, 1, 20);
    g.fillRect(0, 19, 16, 1);
    g.fillStyle = rgba('#000000', 0.25);
    g.fillRect(1, 6, 2, 13);
    g.fillStyle = rgba('#000000', 0.3);
    g.fillRect(1, 6, 14, 1);
    if (v === 1) {
      for (let i = 0; i < 7; i++) {
        g.fillStyle = th.moss[i % 2];
        g.fillRect(2 + Math.floor(R() * 12), 6 + Math.floor(R() * 3), 1, 1 + Math.floor(R() * 2));
      }
    } else {
      g.fillStyle = wl.mortar;
      g.fillRect(10, 8, 1, 2);
      g.fillRect(11, 10, 1, 2);
      g.fillRect(10, 12, 1, 1);
    }
    return cv;
  }

  function makeBackWall(th, doorOpen) {
    const cv = mkCanvas(112, 14);
    const g = cv.getContext('2d');
    const R = mkRand(77 + th.idx * 7);
    const wl = th.wall;
    drawBricks(g, 0, 3, 112, 10, wl, R, 0);
    g.fillStyle = '#05060a';
    g.fillRect(0, 0, 112, 2);
    g.fillStyle = wl.hi;
    g.fillRect(0, 2, 112, 1);
    g.fillStyle = '#07080c';
    g.fillRect(0, 13, 112, 1);
    for (let i = 0; i < 10; i++) {
      const x = Math.floor(R() * 110);
      if (x > 46 && x < 66) continue;
      g.fillStyle = th.moss[i % 2];
      g.fillRect(x, 3, 1, 1 + Math.floor(R() * 3));
    }
    // 拱门
    const frame = wl.hi;
    g.fillStyle = frame;
    g.fillRect(52, 3, 8, 1);
    g.fillRect(51, 4, 10, 1);
    g.fillRect(50, 5, 12, 9);
    g.fillStyle = doorOpen ? '#020203' : '#5a3a22';
    g.fillRect(53, 4, 6, 1);
    g.fillRect(52, 5, 8, 1);
    g.fillRect(51, 6, 10, 8);
    if (doorOpen) {
      g.fillStyle = '#16131c';
      g.fillRect(52, 12, 8, 1);
      g.fillStyle = '#0d0b12';
      g.fillRect(53, 10, 6, 1);
    } else {
      g.fillStyle = '#3e2716';
      for (let x = 52; x < 61; x += 2) g.fillRect(x, 5, 1, 9);
      g.fillStyle = '#2a2a33';
      g.fillRect(51, 7, 10, 1);
      g.fillRect(51, 11, 10, 1);
      g.fillStyle = '#9aa0ad';
      g.fillRect(52, 7, 1, 1);
      g.fillRect(59, 7, 1, 1);
      g.fillRect(52, 11, 1, 1);
      g.fillRect(59, 11, 1, 1);
      g.fillStyle = '#f2c94c';
      g.fillRect(58, 9, 1, 1);
    }
    // 火把托架
    for (const tx of [24, 88]) {
      g.fillStyle = '#2b2420';
      g.fillRect(tx - 2, 9, 5, 1);
      g.fillRect(tx - 1, 10, 3, 1);
      g.fillRect(tx, 11, 1, 2);
      g.fillStyle = '#6b5a48';
      g.fillRect(tx - 2, 8, 5, 1);
    }
    return cv;
  }

  function makeStairs(th) {
    const cv = mkCanvas(16, 16);
    const g = cv.getContext('2d');
    g.fillStyle = th.wall.hi;
    g.fillRect(0, 0, 16, 16);
    g.fillStyle = OUTLINE;
    g.fillRect(1, 1, 14, 14);
    for (let i = 0; i < 4; i++) {
      const col = mix(th.wall.top, '#000000', i * 0.24);
      g.fillStyle = col;
      g.fillRect(2 + i, 2 + i * 3, 12 - i * 2, 3);
      g.fillStyle = mix(col, '#ffffff', 0.25);
      g.fillRect(2 + i, 2 + i * 3, 12 - i * 2, 1);
    }
    return cv;
  }

  function makeLava(seed) {
    const cv = mkCanvas(16, 16);
    const g = cv.getContext('2d');
    const R = mkRand(seed);
    g.fillStyle = '#d9431c';
    g.fillRect(0, 0, 16, 16);
    for (let i = 0; i < 5; i++) {
      const x = Math.floor(R() * 14);
      const y = Math.floor(R() * 14);
      g.fillStyle = '#ff8a24';
      g.fillRect(x, y, 3, 2);
      g.fillStyle = '#ffd34a';
      g.fillRect(x + 1, y, 1, 1);
    }
    for (let i = 0; i < 3; i++) {
      g.fillStyle = '#7a1e10';
      g.fillRect(Math.floor(R() * 14), Math.floor(R() * 14), 2, 1);
    }
    return cv;
  }

  function themeAssets(th) {
    const A = ensureAssets();
    if (A.themes[th.idx]) return A.themes[th.idx];
    const flamePal = { w: th.flame[0], y: th.flame[1], o: th.flame[2], r: th.flame[3] };
    const t = {
      floors: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => makeFloorTile(th, i % 5, i)),
      pillars: [makePillar(th, 0), makePillar(th, 1)],
      wallClosed: makeBackWall(th, false),
      wallOpen: makeBackWall(th, true),
      stairs: makeStairs(th),
      flames: FLAME_FRAMES.map((f) => buildSprite(f, flamePal)),
      glow: makeGlow(th.glow, 90),
      accentGlow: makeGlow(th.accent, 40),
      lava: [makeLava(11), makeLava(23)],
    };
    A.themes[th.idx] = t;
    return t;
  }

  let SHARED = null;
  function sharedFx() {
    if (SHARED) return SHARED;
    const vig = mkCanvas(W, H);
    const g = vig.getContext('2d');
    const grad = g.createRadialGradient(W / 2, H * 0.56, W * 0.28, W / 2, H * 0.56, W * 0.82);
    grad.addColorStop(0, 'rgba(6,4,12,0)');
    grad.addColorStop(1, 'rgba(6,4,12,0.62)');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, H);
    SHARED = { vignette: vig, playerGlow: makeGlow('#ffd9a0', 56), redGlow: makeGlow('#ff3b5c', 60), fireGlow: makeGlow('#ff7a2a', 40) };
    return SHARED;
  }

  /* ---------- 样式 ---------- */
  function ensureStyle() {
    if (document.getElementById('dtx-style')) return;
    const st = document.createElement('style');
    st.id = 'dtx-style';
    st.textContent = `
.dtx-root{display:flex;flex-direction:column;gap:7px;user-select:none;-webkit-user-select:none;background:linear-gradient(180deg,#151829,#0b0d17);border:1px solid #262b45;border-radius:18px;padding:9px;color:#e2e8f0;box-shadow:0 10px 26px rgba(10,12,30,.32);}
.dtx-warn{background:#3a0d12;border:1px solid #ef4444;color:#fecaca;border-radius:10px;padding:6px 9px;font-size:11px;}
.dtx-bar{display:flex;justify-content:space-between;align-items:center;gap:6px;}
.dtx-seg{display:flex;gap:2px;background:#0a0c15;padding:3px;border-radius:11px;border:1px solid #23283f;}
.dtx-pill{appearance:none;border:0;border-radius:8px;padding:5px 10px;font-size:11px;font-weight:800;color:#8b95b5;background:transparent;cursor:pointer;line-height:1.15;font-family:inherit;}
.dtx-pill.on{color:#fff;background:linear-gradient(180deg,#7f86ff,#5a5fe6);box-shadow:0 2px 0 #3437a8,inset 0 1px 0 rgba(255,255,255,.3);}
.dtx-tools{display:flex;gap:4px;}
.dtx-tool{appearance:none;border:1px solid #2c3352;background:#1a1f33;color:#cbd5e1;border-radius:9px;padding:5px 8px;font-size:11px;font-weight:800;cursor:pointer;box-shadow:0 2px 0 #07080f;font-family:inherit;line-height:1.15;}
.dtx-tool:active{transform:translateY(2px);box-shadow:none;}
.dtx-tool.on{background:#f59e0b;color:#1a1204;border-color:#fbbf24;box-shadow:0 2px 0 #92400e;}
.dtx-hud{display:grid;grid-template-columns:1.05fr 1.4fr .85fr;gap:5px;}
.dtx-cell{background:#0a0c15;border:1px solid #23283f;border-radius:10px;padding:4px 8px 5px;min-width:0;box-shadow:inset 0 1px 0 rgba(255,255,255,.04);}
.dtx-lbl{display:block;font-size:9.5px;color:#7c86a8;font-weight:800;letter-spacing:.4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.dtx-val{display:block;font-size:14px;font-weight:900;font-variant-numeric:tabular-nums;font-family:ui-monospace,Menlo,Consolas,monospace;line-height:1.2;}
.dtx-hp{display:flex;align-items:center;gap:5px;margin-top:2px;}
.dtx-hp svg{width:13px;height:12px;flex:none;}
.dtx-hpbar{flex:1;height:9px;background:#2a1620;border-radius:2px;box-shadow:inset 0 0 0 1px #47212f;overflow:hidden;position:relative;}
.dtx-hpbar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(180deg,#ff8b9c 0 34%,#e8364f 34% 78%,#b51f3a 78%);transition:width .2s;}
.dtx-hpbar::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(var(--seg) - 1px),#0a0c15 calc(var(--seg) - 1px) var(--seg));}
.dtx-hpnum{font-size:11px;font-weight:900;color:#ff8b9c;font-family:ui-monospace,Menlo,monospace;min-width:34px;text-align:right;}
.dtx-sub{display:flex;justify-content:space-between;align-items:center;font-size:10.5px;color:#8b95b5;gap:6px;min-height:15px;padding:0 2px;}
.dtx-sub b{color:#e2e8f0;}
.dtx-perkline{display:flex;gap:2px;font-size:12px;letter-spacing:-1px;}
.dtx-stage{position:relative;width:100%;border-radius:10px;overflow:hidden;background:#07080d;box-shadow:0 0 0 2px #2a2f4a,0 0 0 4px #07080d,0 10px 22px rgba(0,0,0,.45);}
.dtx-stage canvas{display:block;width:100%;height:auto;image-rendering:pixelated;touch-action:none;}
.dtx-keys{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:3px;}
.dtx-key{appearance:none;border:0;border-radius:12px;padding:7px 4px 6px;color:#fff;font-weight:900;font-size:12.5px;cursor:pointer;background:var(--c);box-shadow:0 4px 0 var(--d),inset 0 1px 0 rgba(255,255,255,.3);position:relative;display:flex;flex-direction:column;align-items:center;gap:0;font-family:inherit;transition:transform .06s,filter .15s;}
.dtx-key small{font-size:9.5px;opacity:.78;font-weight:700;}
.dtx-key:focus,.dtx-tool:focus,.dtx-pill:focus,.dtx-btn:focus,.dtx-perk:focus{outline:none;}
.dtx-key:active{transform:translateY(3px);box-shadow:0 1px 0 var(--d),inset 0 1px 0 rgba(255,255,255,.2);}
.dtx-key.on{box-shadow:0 4px 0 var(--d),0 0 0 2px #fde047,0 0 14px rgba(253,224,71,.55);}
.dtx-key.cd{filter:grayscale(.75) brightness(.7);}
.dtx-cdb{position:absolute;top:-6px;right:-3px;background:#0a0c15;color:#fde047;border:1px solid #fde047;border-radius:8px;font-size:10px;padding:0 5px;line-height:15px;display:none;}
.dtx-key.cd .dtx-cdb{display:block;}
.dtx-ov{position:absolute;inset:0;display:none;align-items:center;justify-content:center;z-index:20;background:radial-gradient(circle at 50% 42%,rgba(18,20,38,.7),rgba(4,5,10,.9));}
.dtx-panel{width:88%;max-width:292px;background:linear-gradient(180deg,#1b1f36,#10121f);border:2px solid #3a4070;border-radius:14px;box-shadow:0 0 0 2px #07080d,0 18px 40px rgba(0,0,0,.6);padding:13px 13px 12px;text-align:center;color:#f1f5f9;animation:dtxPop .22s ease-out;}
@keyframes dtxPop{from{transform:scale(.9);opacity:0}to{transform:scale(1);opacity:1}}
.dtx-title{font-size:23px;font-weight:900;letter-spacing:3px;color:#fde68a;text-shadow:0 2px 0 #92400e,0 0 16px rgba(251,191,36,.35);}
.dtx-title.bad{color:#fca5a5;text-shadow:0 2px 0 #7f1d1d,0 0 16px rgba(239,68,68,.35);}
.dtx-kicker{font-size:10.5px;color:#8b95b5;letter-spacing:1px;margin-top:2px;}
.dtx-how{text-align:left;font-size:11px;line-height:1.55;color:#cbd5e1;background:#0a0c15;border:1px solid #23283f;border-radius:10px;padding:7px 9px;margin:9px 0 8px;display:grid;gap:3px;}
.dtx-how div{display:flex;gap:6px;align-items:flex-start;}
.dtx-how i{font-style:normal;width:16px;flex:none;text-align:center;}
.dtx-how em{font-style:normal;color:#ff7a8f;font-weight:800;}
.dtx-best{font-size:11px;color:#a5b4fc;margin-bottom:9px;}
.dtx-btn{appearance:none;border:0;width:100%;padding:10px;border-radius:11px;font-weight:900;font-size:14px;color:#fff;background:linear-gradient(180deg,#8b7bff,#6247e8);box-shadow:0 4px 0 #3a2a9a,inset 0 1px 0 rgba(255,255,255,.3);cursor:pointer;letter-spacing:2px;font-family:inherit;}
.dtx-btn:active{transform:translateY(3px);box-shadow:0 1px 0 #3a2a9a;}
.dtx-stats{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin:10px 0;}
.dtx-stat{background:#0a0c15;border:1px solid #23283f;border-radius:9px;padding:6px 4px;}
.dtx-stat span{display:block;font-size:9.5px;color:#7c86a8;font-weight:800;}
.dtx-stat b{display:block;font-size:15px;font-family:ui-monospace,Menlo,monospace;margin-top:1px;}
.dtx-note{font-size:11px;margin:-2px 0 9px;}
.dtx-perks{display:grid;gap:7px;margin-top:10px;}
.dtx-perk{appearance:none;display:flex;align-items:center;gap:10px;text-align:left;background:#0d1020;border:2px solid #2e3560;border-radius:12px;padding:8px 10px;color:#e2e8f0;cursor:pointer;box-shadow:0 3px 0 #05060b;font-family:inherit;}
.dtx-perk:active{transform:translateY(2px);box-shadow:0 1px 0 #05060b;border-color:#fde047;}
.dtx-perk .ic{font-size:20px;width:36px;height:36px;display:grid;place-items:center;background:#1c2140;border-radius:9px;flex:none;box-shadow:inset 0 -3px 0 rgba(0,0,0,.3);}
.dtx-perk b{display:block;font-size:13px;color:#fde68a;}
.dtx-perk span{display:block;font-size:11px;color:#94a3b8;margin-top:1px;}
.dtx-perk kbd{margin-left:auto;font-size:10px;color:#64748b;font-family:ui-monospace,monospace;}
`;
    document.head.appendChild(st);
  }

  const HEART_SVG = '<svg viewBox="0 0 7 6" shape-rendering="crispEdges"><path fill="#ff4d6d" d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z"/><path fill="#ffd0d8" d="M1 1h1v1H1z"/></svg>';

  function createDungeonTacticsGame({ container, onSaveRecord, getRecord }) {
    const AC = root.SeleneAntiCheat;
    ensureStyle();
    const A = ensureAssets();
    const FX = sharedFx();

    let diff = 'adv';
    let dailyMode = false;
    let avatarStyle = null;
    let avatarImg = null;
    let avatarTint = null;
    let avatarIsPixel = true;
    let rng = Math.random;
    let runToken = null;
    let rafId = 0;
    let paused = false;
    let pauseShield = null;
    let ended = false;
    let destroyed = false;
    let phase = 'intro'; // intro | play | reward | end

    let floor = 1;
    let chapterNo = Math.min(campaign.chapters, campaign.cleared(getRecord()) + 1);
    let plan, mapSeed;
    const currentChapter = () => campaign.chapter(dailyMode ? 1 : chapterNo);
    let turn = 0;
    let lavaRing = 0;
    let score = 0;
    let kills = 0;
    let skillMode = null; // null | 'bash' | 'blink'
    let walls = new Set();
    let wallVar = new Map();
    let portal = null;
    let player = {};
    let enemies = [];
    let danger = new Map();
    let anims = [];
    let particles = [];
    let floats = [];
    let ghosts = [];
    let shake = 0;
    let lastTs = 0;
    let banner = null;
    let staticLayer = null;
    let staticDirty = true;
    let enemySeq = 0;
    let rewardChoices = [];
    const timers = new Set();

    const kOf = (c, r) => `${c},${r}`;
    const tileX = (c) => c * CELL;
    const tileY = (r) => TOP + r * CELL;
    const inGrid = (c, r) => c >= 0 && c < GRID && r >= 0 && r < GRID;

    function later(fn, ms) {
      const id = setTimeout(() => { timers.delete(id); if (!destroyed) fn(); }, ms);
      timers.add(id);
    }

    function loadAvatar() {
      const info = AC.getPlayerAvatarInfo(avatarStyle);
      const pix = info.isPixel;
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
    }

    function addFloat(text, c, r, color, big) {
      const pix = /^[-+X0-9 !A-Z]+$/.test(text);
      floats.push({ text, pix, x: tileX(c) + CELL / 2, y: tileY(r) + 8, color: color || '#fff', life: 0.9, max: 0.9, big: !!big });
    }

    function addBurst(c, r, color, count, speed) {
      const cx = tileX(c) + CELL / 2;
      const cy = tileY(r) + CELL / 2;
      const n = count || 10;
      for (let i = 0; i < n; i++) {
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.5;
        const spd = (speed || 60) + Math.random() * 70;
        particles.push({ x: cx, y: cy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 30, color, life: 0.35 + Math.random() * 0.25, max: 0.6, size: Math.random() < 0.4 ? PX : 2, grav: 160 });
      }
    }

    function isLava(c, r, ring) {
      const lr = ring === undefined ? lavaRing : ring;
      return lr > 0 && (c < lr || c >= GRID - lr || r < lr || r >= GRID - lr);
    }

    function enemyAt(c, r) {
      return enemies.find((e) => e.c === c && e.r === r);
    }

    function makeEnemy(kind, c, r) {
      const cfg = DIFF_CFG[diff];
      const defs = {
        slime: { hp: 2 + cfg.enemyHpAdd, dmg: 1 },
        archer: { hp: 2 + cfg.enemyHpAdd, dmg: 2 },
        bomber: { hp: 3 + cfg.enemyHpAdd, dmg: 3 },
        boss: { hp: plan.bossHp + cfg.enemyHpAdd * 2, dmg: 2 },
      };
      const d = defs[kind];
      enemySeq += 1;
      return {
        id: enemySeq, kind, c, r, hp: d.hp, maxHp: d.hp, dmg: d.dmg, stun: 0, intent: null, hitFlash: 0,
        px: tileX(c), py: tileY(r), lunge: null, phase: Math.random() * 2, drop: 0.35 + Math.random() * 0.25,
        slamCd: 2, slams: 0, summoned: false,
      };
    }

    function setupFloor(f) {
      floor = f;
      turn = 0;
      lavaRing = 0;
      skillMode = null;
      portal = null;
      walls = new Set();
      wallVar = new Map();
      enemies = [];
      ghosts = [];
      anims = [];
      player.c = 3;
      player.r = 5;
      player.px = tileX(3);
      player.py = tileY(5);

      plan = campaign.floorPlan(f,DIFF_CFG[diff],mapSeed);
      for (const {c,r} of plan.walls) {
        walls.add(kOf(c,r));
        wallVar.set(kOf(c,r), (c*3+r*5+f)%2);
      }
      for (const {kind,c,r} of plan.enemies) enemies.push(makeEnemy(kind,c,r));
      staticDirty = true;
      const th = FLOOR_THEMES[plan.theme];
      banner = { title:`第 ${floor} 层`, sub:plan.boss ? `铁甲领主 · ${currentChapter().attack}` : th.name, color:th.accent, t:0, dur:1.5 };
      computeEnemyIntents();
      updateHud();
    }

    function addDanger(c, r, dmg, color, src) {
      if (!inGrid(c, r) || walls.has(kOf(c, r))) return;
      const k = kOf(c, r);
      const d = danger.get(k);
      if (d) {
        d.dmg += dmg;
        if (color === RED) d.color = RED;
      } else {
        danger.set(k, { c, r, dmg, color, src });
      }
    }

    function slamTiles(e) {
      const out = [];
      const slam = campaign.slam(plan.pattern,e.slams);
      for (const [dx,dy] of slam.directions) {
        for (let s = 1; s <= slam.range; s++) {
          const c = e.c + dx * s;
          const r = e.r + dy * s;
          if (!inGrid(c, r) || walls.has(kOf(c, r))) break;
          out.push([c, r]);
        }
      }
      return out;
    }

    function computeEnemyIntents() {
      danger = new Map();
      for (const e of enemies) {
        if (e.stun > 0) { e.intent = { type: 'stun' }; continue; }
        const dc = player.c - e.c;
        const dr = player.r - e.r;
        const dist = Math.abs(dc) + Math.abs(dr);

        if (e.kind === 'boss' && e.slamCd <= 0 && dist <= 3) {
          e.intent = { type: 'slam', tiles: slamTiles(e) };
          continue;
        }
        if (e.kind === 'archer' && (e.c === player.c || e.r === player.r)) {
          let blocked = false;
          const sc = Math.sign(dc);
          const sr = Math.sign(dr);
          let cc = e.c + sc;
          let rr = e.r + sr;
          while (cc !== player.c || rr !== player.r) {
            if (walls.has(kOf(cc, rr))) { blocked = true; break; }
            cc += sc; rr += sr;
          }
          if (!blocked) {
            e.intent = { type: 'shoot', tc: player.c, tr: player.r };
            continue;
          }
        }
        if (e.kind === 'bomber' && dist <= 2) {
          e.intent = { type: 'bomb', tc: e.c, tr: e.r };
          continue;
        }
        if (dist === 1) {
          e.intent = { type: 'melee', tc: player.c, tr: player.r };
        } else {
          const stepC = Math.abs(dc) >= Math.abs(dr) ? Math.sign(dc) : 0;
          const stepR = stepC === 0 ? Math.sign(dr) : 0;
          e.intent = { type: 'move', tc: e.c + stepC, tr: e.r + stepR };
        }
      }
      for (const e of enemies) {
        const it = e.intent;
        if (!it) continue;
        if (it.type === 'melee') {
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) addDanger(e.c + dx, e.r + dy, e.dmg, RED, e);
        } else if (it.type === 'shoot') {
          addDanger(it.tc, it.tr, e.dmg, RED, e);
        } else if (it.type === 'bomb') {
          for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (dx || dy) addDanger(e.c + dx, e.r + dy, e.dmg, ORANGE, e);
        } else if (it.type === 'slam') {
          for (const [c, r] of it.tiles) addDanger(c, r, 3, RED, e);
        }
      }
      if (!portal && lavaRing < 2 && (turn + 1) % plan.lavaStep === 0) {
        for (let r = 0; r < GRID; r++) for (let c = 0; c < GRID; c++) {
          if (isLava(c, r, lavaRing + 1) && !isLava(c, r)) addDanger(c, r, 2, ORANGE, 'lava');
        }
      }
    }

    function hurtPlayer(dmg, reason) {
      player.hp -= dmg;
      player.hurt = 0.35;
      shake = Math.max(shake, 5);
      addBurst(player.c, player.r, '#ff4d6d', 12);
      addFloat(`-${dmg}`, player.c, player.r, '#ff5a74', true);
      updateHud();
      if (player.hp <= 0) {
        player.hp = 0;
        addBurst(player.c, player.r, '#ffffff', 18, 90);
        finishGame(false, reason || '在地牢围攻中力竭');
      }
    }

    function healPlayer(n, c, r) {
      const before = player.hp;
      player.hp = Math.min(player.maxHp, player.hp + n);
      if (player.hp > before) addFloat(`+${player.hp - before}`, c === undefined ? player.c : c, r === undefined ? player.r : r, '#5ee08a');
    }

    function killEnemy(e) {
      const idx = enemies.indexOf(e);
      if (idx < 0) return;
      enemies.splice(idx, 1);
      kills += 1;
      score += e.kind === 'boss' ? 350 : 90;
      const set = A.enemy[e.kind];
      ghosts.push({ img: set.flash[0], x: e.px, y: e.py, life: 0.4, max: 0.4 });
      addBurst(e.c, e.r, set.color, 16, 80);
      addBurst(e.c, e.r, '#fff3c4', 6, 40);
      if (e.kind === 'boss') shake = Math.max(shake, 7);
      if (player.vamp > 0) {
        player.vampCount = (player.vampCount || 0) + 1;
        if (player.vampCount >= 2) {
          player.vampCount = 0;
          healPlayer(player.vamp);
        }
      }
      if (enemies.length === 0 && !ended) {
        if (plan.boss) {
          banner = { title: '地牢肃清！', sub: '铁甲领主已倒下', color: '#fde047', t: 0, dur: 2 };
          finishGame(true, dailyMode ? '每日挑战完成' : `第 ${chapterNo} 章 · ${currentChapter().name} 已肃清`);
        } else {
          lavaRing = 0; // 清层后退潮，保证能安全到达最外圈的楼梯。
          portal = { c: 3, r: 0 };
          staticDirty = true;
          banner = { title: '楼层肃清！', sub: '走上楼梯，前往下一层', color: '#5ee08a', t: 0, dur: 1.4 };
          addBurst(3, 0, '#5ee08a', 16, 50);
        }
      }
    }

    function damageEnemy(e, dmg, color) {
      if (!enemies.includes(e)) return;
      e.hp -= dmg;
      e.hitFlash = 0.16;
      addBurst(e.c, e.r, '#fde047', 8);
      addFloat(`-${dmg}`, e.c, e.r, color || '#fde047', dmg >= 4);
      if (e.hp <= 0) killEnemy(e);
    }

    function pushAnim(a) {
      anims.push(a);
    }

    function lungeEnemy(e, tc, tr) {
      e.lunge = { dx: Math.sign(tc - e.c), dy: Math.sign(tr - e.r), t: 0.2 };
    }

    function resolveEnemyTurn() {
      if (ended) return;
      turn += 1;
      if (player.bashCd > 0) player.bashCd -= 1;
      if (player.blinkCd > 0) player.blinkCd -= 1;

      if (portal) { computeEnemyIntents(); updateHud(); return; }
      if (turn > 0 && turn % plan.lavaStep === 0 && lavaRing < 2) {
        lavaRing += 1;
        plan.runes=plan.runes.filter(rune=>!isLava(rune.c,rune.r));
        shake = Math.max(shake, 4);
        banner = { title: '岩浆缩圈！', sub: '外圈地面已被熔岩吞没', color: '#ff9a2e', t: 0, dur: 1.1 };
      }

      if (isLava(player.c, player.r)) {
        hurtPlayer(2, '被收缩的炽热岩浆吞噬');
        if (ended) return;
      }

      const order = enemies.slice();
      for (const e of order) {
        if (!enemies.includes(e)) continue;
        if (isLava(e.c, e.r)) {
          damageEnemy(e, 2, '#ff9a2e');
          if (ended) return;
          if (!enemies.includes(e)) continue;
        }
        if (e.kind === 'boss') e.slamCd -= 1;
        if (e.stun > 0) {
          e.stun -= 1;
          continue;
        }
        const it = e.intent;
        if (!it) continue;

        if (it.type === 'melee') {
          if (Math.abs(player.c - e.c) + Math.abs(player.r - e.r) === 1) {
            lungeEnemy(e, player.c, player.r);
            pushAnim({ type: 'slash', x: tileX(player.c) + CELL / 2, y: tileY(player.r) + CELL / 2, color: '#ff5a74', life: 0.24, max: 0.24, dir: Math.random() < 0.5 ? 1 : -1 });
            hurtPlayer(e.dmg, `被${ENEMY_NAMES[e.kind] || '地牢怪物'}斩杀`);
            if (ended) return;
            if (player.thorns > 0) damageEnemy(e, player.thorns, '#9be36a');
            if (ended) return;
          }
        } else if (it.type === 'shoot') {
          lungeEnemy(e, it.tc, it.tr);
          pushAnim({ type: 'arrow', x1: tileX(e.c) + CELL / 2, y1: tileY(e.r) + CELL / 2, x2: tileX(it.tc) + CELL / 2, y2: tileY(it.tr) + CELL / 2, life: 0.22, max: 0.22 });
          if (player.c === it.tc && player.r === it.tr) {
            hurtPlayer(e.dmg, '被骨弓手冷箭穿心');
            if (ended) return;
          } else {
            addFloat('MISS', it.tc, it.tr, '#cbd5e1');
          }
        } else if (it.type === 'bomb') {
          pushAnim({ type: 'blast', c: e.c, r: e.r, life: 0.42, max: 0.42 });
          shake = Math.max(shake, 7);
          for (let i = 0; i < 18; i++) {
            const a = Math.random() * Math.PI * 2;
            const s = 40 + Math.random() * 120;
            particles.push({ x: tileX(e.c) + CELL / 2, y: tileY(e.r) + CELL / 2, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color: i % 3 ? '#ff8a24' : '#ffd34a', life: 0.5, max: 0.5, size: PX, grav: 40 });
          }
          if (Math.abs(player.c - e.c) <= 1 && Math.abs(player.r - e.r) <= 1) {
            hurtPlayer(e.dmg, '被自爆妖烈焰波及');
            if (ended) return;
          }
          for (const o of enemies.slice()) {
            if (o !== e && Math.abs(o.c - e.c) <= 1 && Math.abs(o.r - e.r) <= 1) {
              damageEnemy(o, 2, '#ff9a2e');
              if (ended) return;
            }
          }
          damageEnemy(e, 99);
          if (ended) return;
          continue;
        } else if (it.type === 'slam') {
          e.slams++;
          e.slamCd = 3;
          pushAnim({ type: 'slam', tiles: it.tiles, c: e.c, r: e.r, life: 0.45, max: 0.45 });
          shake = Math.max(shake, 8);
          if (it.tiles.some(([c, r]) => c === player.c && r === player.r)) {
            hurtPlayer(3, '被铁甲领主的震地重锤砸倒');
            if (ended) return;
          }
        } else if (it.type === 'move') {
          if (inGrid(it.tc, it.tr) && !walls.has(kOf(it.tc, it.tr)) && !enemyAt(it.tc, it.tr) && !(it.tc === player.c && it.tr === player.r)) {
            e.c = it.tc;
            e.r = it.tr;
          }
        }
      }

      const boss = enemies.find((e) => e.kind === 'boss');
      if (boss && !boss.summoned && boss.hp <= boss.maxHp / 2) {
        boss.summoned = true;
        let made = 0;
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1]]) {
          if (made >= 2) break;
          const c = boss.c + dx;
          const r = boss.r + dy;
          if (!inGrid(c, r) || walls.has(kOf(c, r)) || enemyAt(c, r) || (c === player.c && r === player.r) || isLava(c, r)) continue;
          enemies.push(makeEnemy('slime', c, r));
          made += 1;
        }
        if (made) banner = { title: '领主怒吼！', sub: '召唤了史莱姆护卫', color: '#ff4d6d', t: 0, dur: 1.2 };
      }

      computeEnemyIntents();
      updateHud();
    }

    function enterStairs() {
      score += 180;
      healPlayer(1);
      phase = 'reward';
      skillMode = null;
      addBurst(player.c, player.r, '#5ee08a', 14);
      updateHud();
      later(showReward, 380);
    }

    function availablePerks() {
      return PERKS.filter((p) => !p.max || (player.perks[p.id] || 0) < p.max);
    }

    function applyPerk(id) {
      player.perks[id] = (player.perks[id] || 0) + 1;
      if (id === 'heal') healPlayer(4);
      else if (id === 'maxhp') { player.maxHp += 2; healPlayer(2); }
      else if (id === 'atk') player.atk += 1;
      else if (id === 'bash') { player.bashCdMax = Math.max(1, player.bashCdMax - 1); player.bashBonus += 1; }
      else if (id === 'blink') { player.blinkCdMax = Math.max(2, player.blinkCdMax - 1); player.blinkRange += 1; }
      else if (id === 'thorns') player.thorns += 1;
      else if (id === 'vamp') player.vamp += 1;
      else if (id === 'gold') score += 250;
    }

    function chooseReward(i) {
      if (phase !== 'reward' || !rewardChoices[i]) return;
      AC.recordAction(runToken);
      applyPerk(rewardChoices[i].id);
      rewardChoices = [];
      hideOverlay();
      phase = 'play';
      setupFloor(floor + 1);
    }

    function tryStepOnto(tc, tr) {
      player.c = tc;
      player.r = tr;
      player.hop = 1;
      const idx=plan.runes.findIndex(rune=>rune.c===tc&&rune.r===tr);
      if(idx>=0){
        const [rune]=plan.runes.splice(idx,1);
        if(rune.kind==='heal')healPlayer(2);
        else {
          player.bashCd=player.blinkCd=0;
          addFloat('技能就绪',tc,tr,'#8eeaff');
        }
        addBurst(tc,tr,rune.kind==='heal'?'#63f6ae':'#8eeaff',9);
      }
      if (portal && tc === portal.c && tr === portal.r) {
        enterStairs();
        return true;
      }
      return false;
    }

    function actOnTile(tc, tr) {
      if (ended || paused || phase !== 'play') return;
      if (!inGrid(tc, tr)) return;
      const dc = tc - player.c;
      const dr = tr - player.r;
      const dist = Math.abs(dc) + Math.abs(dr);

      if (skillMode === 'blink') {
        if (dist >= 1 && dist <= player.blinkRange && !walls.has(kOf(tc, tr)) && !enemyAt(tc, tr)) {
          AC.recordAction(runToken);
          addBurst(player.c, player.r, '#7dd3fc', 12);
          pushAnim({ type: 'blinkTrail', x1: tileX(player.c), y1: tileY(player.r), x2: tileX(tc), y2: tileY(tr), life: 0.25, max: 0.25 });
          player.px = tileX(tc);
          player.py = tileY(tr);
          addBurst(tc, tr, '#7dd3fc', 12);
          player.blinkCd = player.blinkCdMax;
          skillMode = null;
          if (tryStepOnto(tc, tr)) return;
          resolveEnemyTurn();
        } else {
          skillMode = null;
          updateHud();
        }
        return;
      }

      if (skillMode === 'bash') {
        const target = enemyAt(tc, tr);
        if (dist === 1 && target) {
          AC.recordAction(runToken);
          player.bashCd = player.bashCdMax;
          skillMode = null;
          target.stun = 2;
          player.lunge = { dx: dc, dy: dr, t: 0.2 };
          pushAnim({ type: 'slash', x: tileX(tc) + CELL / 2, y: tileY(tr) + CELL / 2, color: '#7dd3fc', life: 0.26, max: 0.26, dir: 1 });
          const kc = tc + Math.sign(dc);
          const kr = tr + Math.sign(dr);
          let extra = 0;
          if (!inGrid(kc, kr) || walls.has(kOf(kc, kr)) || enemyAt(kc, kr)) {
            extra = 2 + player.bashBonus;
            shake = Math.max(shake, 5);
            floats.push({ text: '撞墙暴击!', pix: false, x: tileX(tc) + CELL / 2, y: tileY(tr) - 4, color: '#ff9a2e', life: 0.9, max: 0.9 });
          } else {
            target.c = kc;
            target.r = kr;
          }
          damageEnemy(target, 2 + extra);
          resolveEnemyTurn();
        } else {
          skillMode = null;
          updateHud();
        }
        return;
      }

      if (dist !== 1) return;
      if (walls.has(kOf(tc, tr))) return;
      AC.recordAction(runToken);

      const target = enemyAt(tc, tr);
      if (target) {
        player.lunge = { dx: dc, dy: dr, t: 0.18 };
        pushAnim({ type: 'slash', x: tileX(tc) + CELL / 2, y: tileY(tr) + CELL / 2, color: '#fff3c4', life: 0.22, max: 0.22, dir: dc + dr > 0 ? 1 : -1 });
        shake = Math.max(shake, 2);
        damageEnemy(target, player.atk);
        resolveEnemyTurn();
        return;
      }

      if (tryStepOnto(tc, tr)) return;
      resolveEnemyTurn();
    }

    function resetPlayer() {
      const cfg = DIFF_CFG[diff];
      player = {
        c: 3, r: 5, px: tileX(3), py: tileY(5), hp: cfg.hp, maxHp: cfg.maxHp, bashCd: 0, blinkCd: 0,
        atk: 2, bashCdMax: 3, blinkCdMax: 4, blinkRange: 2, bashBonus: 0, thorns: 0, vamp: 0, vampCount: 0,
        perks: {}, hop: 0, hurt: 0, lunge: null,
      };
    }

    function showIntro() {
      phase = 'intro';
      ended = false;
      paused = false;
      if (pauseShield) pauseShield.setPaused(false);
      mapSeed = dailyMode ? `${AC.getTodaySeedStr()}-tactics-${diff}` : 'campaign';
      resetPlayer();
      score = 0;
      kills = 0;
      particles = [];
      floats = [];
      setupFloor(currentChapter().first);
      banner = null;
      const rec = getRecord() || {};
      const cleared=campaign.cleared(rec);
      const selected=currentChapter();
      const unlocked=Math.min(cleared+1,campaign.chapters);
      const picker=dailyMode || unlocked===1 ? '' : `<select id="dtChapter" aria-label="选择已解锁章节">${Array.from({length:unlocked},(_,i)=>{
        const n=i+1,ch=campaign.chapter(n);
        return `<option value="${n}" ${n===chapterNo?'selected':''}>第 ${n} 章 · ${ch.name}　${ch.first}–${ch.last} 层</option>`;
      }).join('')}</select>`;
      const ov = container.querySelector('#dtOverlay');
      ov.style.display = 'flex';
      ov.innerHTML = `
        <div class="dtx-panel dtx-intro">
          <div class="dtx-title">地牢步战</div>
          <div class="dtx-kicker">${dailyMode?'每日挑战 · 5 层短局':`主线 ${MAX_FLOOR} 层 · 已完成 ${cleared} / ${campaign.chapters} 章`}</div>
          <div class="dtx-chapter">
            <button id="dtPrev" aria-label="上一章" ${dailyMode||chapterNo===1?'disabled':''}>‹</button>
            <strong>${dailyMode?'每日试炼':`第 ${chapterNo} 章 · ${selected.name}`}<small>${selected.first}–${selected.last} 层　${selected.attack}</small>${picker}</strong>
            <button id="dtNext" aria-label="下一章" ${dailyMode||chapterNo>cleared||chapterNo===campaign.chapters?'disabled':''}>›</button>
          </div>
          <div class="dtx-how">
            <div>点相邻格移动或攻击，避开<em>红色预警</em></div>
            <div>盾击可撞墙，瞬步可跨格，清层上楼选强化</div>
            ${selected.first>1?'<div><span style="color:#62e7a7">绿十字回血</span> · <span style="color:#83dafa">蓝闪电刷新技能</span></div>':''}
          </div>
          <div class="dtx-best">${dailyMode?'每日地图固定，不影响主线进度':'清完首领层后存档，下一章满血出发'}</div>
          <button class="dtx-btn" id="dtStartBtn">${dailyMode?'开始每日挑战':`${chapterNo<=cleared?'重玩':'挑战'}第 ${selected.first} 层`}</button>
        </div>`;
      if(picker) ov.querySelector('#dtChapter').onchange=e=>{chapterNo=Number(e.target.value);showIntro()};
      ov.querySelector('#dtPrev').onclick=()=>{chapterNo--;showIntro()};
      ov.querySelector('#dtNext').onclick=()=>{chapterNo++;showIntro()};
      ov.querySelector('#dtStartBtn').onclick = initGame;
      updateHud();
    }

    function initGame() {
      if (destroyed) return;
      mapSeed = dailyMode ? `${AC.getTodaySeedStr()}-tactics-${diff}` : 'campaign';
      rng = AC.createSeededRng(`${mapSeed}-${currentChapter().first}-${diff}-rewards`);
      resetPlayer();
      score = 0;
      kills = 0;
      ended = false;
      paused = false;
      anims = [];
      particles = [];
      floats = [];
      ghosts = [];
      shake = 0;
      rewardChoices = [];
      if (pauseShield) pauseShield.setPaused(false);
      runToken = AC.startRun('dungeon-tactics', { diff, daily: dailyMode });
      phase = 'play';
      setupFloor(currentChapter().first);
      hideOverlay();
    }

    function showReward() {
      if (phase !== 'reward') return;
      const pool = availablePerks();
      const picks = [];
      while (picks.length < 3 && pool.length) {
        const i = Math.floor(rng() * pool.length);
        picks.push(pool.splice(i, 1)[0]);
      }
      rewardChoices = picks;
      const next = FLOOR_THEMES[campaign.theme(floor + 1)];
      const ov = container.querySelector('#dtOverlay');
      ov.style.display = 'flex';
      ov.innerHTML = `
        <div class="dtx-panel">
          <div class="dtx-title" style="font-size:19px;">选择一项强化</div>
          <div class="dtx-kicker">第 ${floor} 层已肃清 · 下一层：${next ? next.name : ''}</div>
          <div class="dtx-perks">
            ${picks.map((p, i) => `<button class="dtx-perk" data-i="${i}"><div class="ic">${p.icon}</div><div><b>${p.name}${player.perks[p.id] ? ` Lv${player.perks[p.id] + 1}` : ''}</b><span>${p.desc}</span></div><kbd>${i + 1}</kbd></button>`).join('')}
          </div>
        </div>`;
      ov.querySelectorAll('.dtx-perk').forEach((b) => {
        b.onclick = () => chooseReward(Number(b.dataset.i));
      });
    }

    function finishGame(won, reason) {
      if (ended) return;
      ended = true;
      phase = 'end';
      skillMode = null;
      const diffMult = AC.DIFFS.find((d) => d.id === diff)?.mult || 1;
      const finalScore = Math.round((score + (won ? 500 + player.hp * 40 : 0)) * diffMult);
      const check = AC.finishRun(runToken, {
        won,
        score: finalScore,
        minSeconds: won ? 15 : 2,
        minActions: won ? 12 : 1,
        maxScorePerSec: 260,
      });

      const rec = getRecord() || {};
      const prevBest = rec.bestScore || 0;
      const bestFloor = dailyMode ? (rec.bestFloor||0) : Math.max(rec.bestFloor || 0, floor);
      const cleared=campaign.cleared(rec);
      const progress=won&&!dailyMode ? Math.max(cleared,chapterNo) : cleared;
      const advance=won&&check.valid&&!dailyMode&&chapterNo<campaign.chapters;
      const bestScore = Math.max(prevBest, check.valid ? finalScore : 0);
      const diffRank = { adv: 1, hard: 2, extreme: 3 };
      const clearedHard = won && (diff === 'hard' || diff === 'extreme');
      if (check.valid) {
        onSaveRecord({
          bestFloor,
          bestScore,
          chaptersCleared:progress,
          won,
          clears: (rec.clears || 0) + (won ? 1 : 0),
          highestDiff: won && (diffRank[diff] > (diffRank[rec.highestDiff] || 0)) ? diff : (rec.highestDiff || ''),
          clearedNew: clearedHard,
          lastDiff: diff,
          score: finalScore,
          bestKills: Math.max(rec.bestKills || 0, kills),
        });
      }
      updateHud();
      const newBest = check.valid && finalScore > prevBest;
      const perkIcons = Object.keys(player.perks).map((id) => {
        const p = PERKS.find((x) => x.id === id);
        return p ? p.icon.repeat(player.perks[id]) : '';
      }).join('');

      later(() => {
        if(phase!=='end')return;
        const ov = container.querySelector('#dtOverlay');
        if (!ov) return;
        ov.style.display = 'flex';
        ov.innerHTML = `
          <div class="dtx-panel">
            <div class="dtx-title ${won ? '' : 'bad'}">${!check.valid?'本局未计入':!won?'战死地牢':dailyMode?'每日通关':floor===MAX_FLOOR?'征服地牢！':'章节完成！'}</div>
            <div class="dtx-kicker">${reason}</div>
            <div class="dtx-stats">
              <div class="dtx-stat"><span>抵达楼层</span><b>${floor}/${dailyMode?campaign.length:MAX_FLOOR}</b></div>
              <div class="dtx-stat"><span>击杀怪物</span><b>${kills}</b></div>
              <div class="dtx-stat"><span>最终得分</span><b style="color:#fbbf24;">${finalScore}</b></div>
              <div class="dtx-stat"><span>${newBest ? '新纪录！' : '历史最佳'}</span><b style="color:${newBest ? '#5ee08a' : '#a5b4fc'};">${bestScore}</b></div>
            </div>
            ${perkIcons ? `<div class="dtx-note" style="color:#94a3b8;">本局强化：${perkIcons}</div>` : ''}
            ${!check.valid ? `<div class="dtx-note" style="color:#f87171;">⚠️ ${check.reason}</div>` : ''}
            ${clearedHard && check.valid ? '<div class="dtx-note" style="color:#5ee08a;">🎁 高难通关，已参与盲盒掉落判定！</div>' : ''}
            <button class="dtx-btn" id="dtRestartBtn">${advance?`继续第 ${floor+1} 层`:dailyMode?'再战每日挑战':'再战本章'}</button>
            <button class="dtx-return" id="dtMenuBtn">${dailyMode?'返回每日挑战':'选择章节'}</button>
          </div>`;
        ov.querySelector('#dtRestartBtn').onclick = ()=>{if(advance)chapterNo++;initGame()};
        ov.querySelector('#dtMenuBtn').onclick = ()=>{if(advance)chapterNo++;showIntro()};
      }, won ? 1100 : 800);
    }

    function hideOverlay() {
      const ov = container.querySelector('#dtOverlay');
      if (ov) { ov.style.display = 'none'; ov.innerHTML = ''; }
    }

    function updateHud() {
      const q = (s) => container.querySelector(s);
      const th = FLOOR_THEMES[plan.theme];
      const fEl = q('#dtFloor');
      if (fEl) fEl.textContent = `${floor}/${dailyMode?campaign.length:MAX_FLOOR}`;
      const thEl = q('#dtTheme');
      if (thEl) { thEl.textContent = `楼层 · ${th.name}`; thEl.style.color = th.accent; }
      const hpEl = q('#dtHp');
      if (hpEl) hpEl.textContent = `${Math.max(0, player.hp)}/${player.maxHp}`;
      const bar = q('#dtHpBar');
      if (bar) {
        bar.style.setProperty('--seg', `${100 / Math.max(1, player.maxHp)}%`);
        bar.firstElementChild.style.width = `${Math.max(0, player.hp / player.maxHp) * 100}%`;
      }
      const scEl = q('#dtScore');
      if (scEl) scEl.textContent = String(score);
      const lavaEl = q('#dtLava');
      if (lavaEl) {
        const step = plan.lavaStep;
        if(portal) lavaEl.textContent='已肃清 · 前往楼梯';
        else if (lavaRing >= 2) lavaEl.innerHTML = '🔥 岩浆已最大';
        else {
          const left = step - (turn % step);
          lavaEl.innerHTML = `🔥 岩浆缩圈 <b style="color:${left <= 2 ? '#ff9a2e' : '#e2e8f0'}">${left}</b> 回合`;
        }
      }
      const kEl = q('#dtKills');
      if (kEl) kEl.innerHTML = `☠ 击杀 <b>${kills}</b> · 剩余 <b>${enemies.length}</b>`;
      const pEl = q('#dtPerks');
      if (pEl) {
        pEl.textContent = Object.keys(player.perks || {}).map((id) => {
          const p = PERKS.find((x) => x.id === id);
          return p && p.id !== 'heal' && p.id !== 'gold' ? p.icon : '';
        }).join('');
      }
      const setKey = (btn, cd, on) => {
        if (!btn) return;
        btn.classList.toggle('on', on);
        btn.classList.toggle('cd', cd > 0);
        const b = btn.querySelector('.dtx-cdb');
        if (b) b.textContent = String(cd);
      };
      setKey(q('#dtBashBtn'), player.bashCd || 0, skillMode === 'bash');
      setKey(q('#dtBlinkBtn'), player.blinkCd || 0, skillMode === 'blink');
      const tip = q('#dtTip');
      if (tip) {
        tip.textContent = skillMode === 'bash' ? '🛡️ 选择相邻的怪物进行盾击（再点按钮取消）'
          : skillMode === 'blink' ? `⚡ 选择 ${player.blinkRange} 格内的空地瞬移（再点按钮取消）`
            : '';
        tip.style.display = skillMode ? 'block' : 'none';
      }
    }

    /* ---------- 渲染 ---------- */
    function rebuildStatic() {
      const th = FLOOR_THEMES[plan.theme];
      const ta = themeAssets(th);
      if (!staticLayer) staticLayer = mkCanvas(W, H);
      const g = staticLayer.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, W, H);
      g.drawImage(portal ? ta.wallOpen : ta.wallClosed, 0, 0, W, TOP);
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          const h = ((c * 73856093) ^ (r * 19349663) ^ (floor * 83492791)) >>> 0;
          const roll = (h % 100) / 100;
          const v = roll < 0.12 ? 2 : roll < 0.25 ? 3 : roll < 0.33 ? 4 : roll < 0.6 ? 1 : 0;
          g.drawImage(ta.floors[v + 5 * ((h >>> 12) & 1)], tileX(c), tileY(r), CELL, CELL);
        }
      }
      g.fillStyle = 'rgba(0,0,0,0.38)';
      g.fillRect(0, TOP, W, PX * 2);
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.fillRect(0, TOP + PX * 2, W, PX * 2);
      for (const k of walls) {
        const [c, r] = k.split(',').map(Number);
        g.fillStyle = 'rgba(0,0,0,0.32)';
        if (r + 1 < GRID) g.fillRect(tileX(c) + PX, tileY(r + 1), CELL, PX * 3);
        if (c + 1 < GRID) g.fillRect(tileX(c + 1), tileY(r) + PX, PX * 2, CELL);
      }
      g.fillStyle = th.wall.top;
      g.fillRect(0, H - LIP, W, LIP);
      g.fillStyle = th.wall.hi;
      g.fillRect(0, H - LIP, W, PX / 3 * 2);
      g.fillStyle = OUTLINE;
      g.fillRect(0, H - PX, W, PX);
      staticDirty = false;
    }

    function blit(ctx, img, x, y, scale) {
      const s = scale || PX;
      ctx.drawImage(img, Math.round(x), Math.round(y), img.width * s, img.height * s);
    }

    function drawShadow(ctx, cx, y, w) {
      const x = Math.round(cx - w / 2);
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.fillRect(x + PX, Math.round(y), w - PX * 2, PX);
      ctx.fillRect(x, Math.round(y) + PX, w, PX);
      ctx.fillRect(x + PX, Math.round(y) + PX * 2, w - PX * 2, PX);
    }

    function drawDangerTile(ctx, d, ts) {
      const x = tileX(d.c);
      const y = tileY(d.r);
      const pulse = 0.5 + 0.5 * Math.sin(ts * 0.009);
      const onPlayer = d.c === player.c && d.r === player.r;
      ctx.fillStyle = rgba(d.color, (onPlayer ? 0.32 : 0.2) + pulse * 0.12);
      ctx.fillRect(x + PX, y + PX, CELL - PX * 2, CELL - PX * 2);
      ctx.fillStyle = d.color;
      const L = PX * 4;
      ctx.fillRect(x + PX, y + PX, L, PX); ctx.fillRect(x + PX, y + PX, PX, L);
      ctx.fillRect(x + CELL - PX - L, y + PX, L, PX); ctx.fillRect(x + CELL - PX * 2, y + PX, PX, L);
      ctx.fillRect(x + PX, y + CELL - PX * 2, L, PX); ctx.fillRect(x + PX, y + CELL - PX - L, PX, L);
      ctx.fillRect(x + CELL - PX - L, y + CELL - PX * 2, L, PX); ctx.fillRect(x + CELL - PX * 2, y + CELL - PX - L, PX, L);
      const num = pixelText(String(d.dmg), '#ffffff');
      blit(ctx, num, x + CELL - num.width * 2 - PX * 2, y + PX * 2, 2);
    }

    function drawMoveHint(ctx, e) {
      const it = e.intent;
      const dx = it.tc - e.c;
      const dy = it.tr - e.r;
      if (!dx && !dy) return;
      const cx = tileX(e.c) + CELL / 2 + dx * (CELL / 2);
      const cy = tileY(e.r) + CELL / 2 + dy * (CELL / 2);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 3; i++) {
        const w = (3 - i) * 2 - 1;
        if (dx) ctx.fillRect(Math.round(cx + dx * (i * 2 - 2)), Math.round(cy - w), 2, w * 2);
        else ctx.fillRect(Math.round(cx - w), Math.round(cy + dy * (i * 2 - 2)), w * 2, 2);
      }
    }

    function drawEnemy(ctx, e, ts) {
      const set = A.enemy[e.kind];
      const fr = Math.floor(ts / 420 + e.phase) % 2;
      let img = e.kind === 'boss' ? set.armor[plan.pattern][fr] : set.frames[fr];
      if (e.kind === 'bomber' && e.intent && e.intent.type === 'bomb' && Math.floor(ts / 130) % 2 === 0) img = set.hot[fr];
      if (e.hitFlash > 0) img = set.flash[fr];
      const w = img.width * PX;
      const h = img.height * PX;
      let ox = 0;
      let oy = 0;
      if (e.lunge) {
        const k = Math.sin((1 - e.lunge.t / 0.2) * Math.PI) * 12;
        ox += e.lunge.dx * k;
        oy += e.lunge.dy * k;
      }
      if (e.hitFlash > 0) ox += (Math.random() - 0.5) * 4;
      const dropY = e.drop > 0 ? -e.drop * 120 : 0;
      const cx = e.px + CELL / 2 + ox;
      const baseY = e.py + CELL - PX + oy;
      drawShadow(ctx, cx, e.py + CELL - PX * 4 + oy, e.kind === 'boss' ? 14 * PX : 10 * PX);
      ctx.globalAlpha = e.drop > 0 ? Math.max(0, 1 - e.drop * 2) : 1;
      if (e.kind === 'boss') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.25 + 0.1 * Math.sin(ts * 0.006);
        ctx.drawImage(FX.redGlow, cx - 60, baseY - h / 2 - 60, 120, 120);
        ctx.restore();
      }
      blit(ctx, img, cx - w / 2, baseY - h + dropY);
      ctx.globalAlpha = 1;

      const topY = baseY - h + dropY;
      // 血量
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
      // 意图图标
      const it = e.intent;
      let icon = null;
      if (it) {
        if (it.type === 'melee') icon = A.icons.sword;
        else if (it.type === 'shoot') icon = A.icons.aim;
        else if (it.type === 'bomb') icon = A.icons.bang;
        else if (it.type === 'slam') icon = A.icons.slam;
      }
      if (icon && e.drop <= 0) {
        const bob = Math.round(Math.sin(ts * 0.008 + e.phase) * 1.5);
        const ix = Math.round(cx + w / 2 - icon.width * 2 - 2);
        const iy = Math.round(topY - PX * 5 + bob);
        ctx.fillStyle = 'rgba(10,8,16,0.85)';
        ctx.fillRect(ix - 3, iy - 3, icon.width * 2 + 6, icon.height * 2 + 6);
        ctx.fillStyle = it.type === 'bomb' ? ORANGE : RED;
        ctx.fillRect(ix - 3, iy + icon.height * 2 + 2, icon.width * 2 + 6, 1);
        blit(ctx, icon, ix, iy, 2);
      }
      if (e.stun > 0) {
        for (let i = 0; i < 2; i++) {
          const a = ts * 0.005 + i * Math.PI;
          blit(ctx, A.icons.star, cx + Math.cos(a) * 12 - 7, topY - 2 + Math.sin(a) * 4, 2);
        }
      }
    }

    function drawPlayer(ctx, ts) {
      let ox = 0;
      let oy = 0;
      if (player.lunge) {
        const k = Math.sin((1 - player.lunge.t / 0.2) * Math.PI) * 12;
        ox += player.lunge.dx * k;
        oy += player.lunge.dy * k;
      }
      const hop = player.hop > 0 ? Math.sin(player.hop * Math.PI) * 8 : 0;
      const breathe = Math.round(Math.sin(ts * 0.004) * 1);
      const cx = player.px + CELL / 2 + ox;
      drawShadow(ctx, cx, player.py + CELL - PX * 4 + oy, 11 * PX);
      const size = 42;
      const x = Math.round(cx - size / 2);
      const y = Math.round(player.py + CELL - size - PX * 2 + oy - hop + breathe);
      if (ended && player.hp <= 0) ctx.globalAlpha = 0.45;
      if (avatarImg) {
        ctx.imageSmoothingEnabled = !avatarIsPixel;
        const useTint = player.hurt > 0 && avatarTint && Math.floor(ts / 70) % 2 === 0;
        ctx.drawImage(useTint ? avatarTint : avatarImg, x, y, size, size);
        ctx.imageSmoothingEnabled = false;
      } else {
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x + 9, y + 8, size - 18, size - 12);
      }
      ctx.globalAlpha = 1;
    }

    function drawSlash(ctx, a) {
      const p = 1 - a.life / a.max;
      const r = 14 + p * 6;
      ctx.fillStyle = a.color;
      ctx.globalAlpha = Math.max(0, a.life / a.max);
      const start = a.dir > 0 ? -2.4 : -0.7;
      for (let i = 0; i < 9; i++) {
        const ang = start + (i / 8) * 1.7 * (a.dir > 0 ? 1 : -1) * -1 + p * 0.6;
        const sz = i > 2 && i < 7 ? PX : 2;
        ctx.fillRect(Math.round(a.x + Math.cos(ang) * r), Math.round(a.y + Math.sin(ang) * r), sz, sz);
      }
      ctx.globalAlpha = 1;
    }

    function render(ts) {
      if (destroyed) return;
      rafId = requestAnimationFrame(render);
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      const canvas = container.querySelector('#dtCanvas');
      if (!canvas) return;
      if (paused) return;

      if (shake > 0) shake = Math.max(0, shake - dt * 22);
      const follow = Math.min(1, dt * 16);
      for (const e of enemies) {
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.drop > 0) e.drop = Math.max(0, e.drop - dt);
        if (e.lunge) { e.lunge.t -= dt; if (e.lunge.t <= 0) e.lunge = null; }
        e.px += (tileX(e.c) - e.px) * follow;
        e.py += (tileY(e.r) - e.py) * follow;
      }
      player.px += (tileX(player.c) - player.px) * Math.min(1, dt * 18);
      player.py += (tileY(player.r) - player.py) * Math.min(1, dt * 18);
      if (player.hop > 0) player.hop = Math.max(0, player.hop - dt * 6);
      if (player.hurt > 0) player.hurt = Math.max(0, player.hurt - dt);
      if (player.lunge) { player.lunge.t -= dt; if (player.lunge.t <= 0) player.lunge = null; }
      for (let i = anims.length - 1; i >= 0; i--) { anims[i].life -= dt; if (anims[i].life <= 0) anims.splice(i, 1); }
      for (let i = ghosts.length - 1; i >= 0; i--) { ghosts[i].life -= dt; if (ghosts[i].life <= 0) ghosts.splice(i, 1); }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.vy += (p.grav || 0) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = floats.length - 1; i >= 0; i--) {
        const f = floats[i];
        f.y -= 26 * dt; f.life -= dt;
        if (f.life <= 0) floats.splice(i, 1);
      }
      if (banner) { banner.t += dt; if (banner.t >= banner.dur) banner = null; }

      if (staticDirty || !staticLayer) rebuildStatic();
      const th = FLOOR_THEMES[plan.theme];
      const ta = themeAssets(th);
      const ctx = canvas.getContext('2d');
      ctx.setTransform(RES, 0, 0, RES, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#07080d';
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      if (shake > 0.3) ctx.translate(Math.round((Math.random() - 0.5) * shake), Math.round((Math.random() - 0.5) * shake));
      ctx.drawImage(staticLayer, 0, 0);

      // 岩浆
      if (lavaRing > 0) {
        const lf = Math.floor(ts / 380) % 2;
        for (let r = 0; r < GRID; r++) for (let c = 0; c < GRID; c++) {
          if (!isLava(c, r)) continue;
          ctx.drawImage(ta.lava[(lf + c + r) % 2], tileX(c), tileY(r), CELL, CELL);
        }
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.1 + 0.05 * Math.sin(ts * 0.005);
        ctx.fillStyle = '#ff6a1a';
        ctx.fillRect(0, TOP, W, GRID * CELL);
        ctx.restore();
      }

      // 一次性符文，沿用像素格绘制，不遮挡敌方预警。
      for(const rune of plan.runes){
        if(isLava(rune.c,rune.r))continue;
        const heal=rune.kind==='heal', color=heal?'#62e7a7':'#83dafa';
        ctx.save();ctx.translate(tileX(rune.c)+CELL/2,tileY(rune.r)+CELL/2);
        ctx.fillStyle='#0c1924';ctx.fillRect(-12,-12,24,24);
        ctx.strokeStyle=color;ctx.lineWidth=2;ctx.strokeRect(-12,-12,24,24);
        ctx.fillStyle=color;
        const glyph=heal?['00100','00100','11111','00100','00100']:['00110','01100','11111','00110','01100'];
        glyph.forEach((row,y)=>{for(let x=0;x<5;x++)if(row[x]==='1')ctx.fillRect(x*3-7,y*3-7,3,3)});
        ctx.restore();
      }
      // 楼梯
      if (portal) {
        const sx = tileX(portal.c);
        const sy = tileY(portal.r);
        ctx.drawImage(ta.stairs, sx, sy, CELL, CELL);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.45 + 0.2 * Math.sin(ts * 0.006);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(ta.accentGlow, sx + CELL / 2 - 40, sy + CELL / 2 - 40, 80, 80);
        ctx.restore();
        if (Math.random() < 0.25) particles.push({ x: sx + 6 + Math.random() * (CELL - 12), y: sy + CELL - 6, vx: 0, vy: -30 - Math.random() * 20, color: th.accent, life: 0.7, max: 0.7, size: 2, grav: 0 });
      }

      // 可行动格提示
      if (phase === 'play' && !ended) {
        for (let r = 0; r < GRID; r++) for (let c = 0; c < GRID; c++) {
          const dist = Math.abs(c - player.c) + Math.abs(r - player.r);
          const x = tileX(c);
          const y = tileY(r);
          if (skillMode === 'blink') {
            if (dist >= 1 && dist <= player.blinkRange && !walls.has(kOf(c, r)) && !enemyAt(c, r)) {
              ctx.fillStyle = `rgba(125,211,252,${0.16 + 0.08 * Math.sin(ts * 0.01)})`;
              ctx.fillRect(x + PX, y + PX, CELL - PX * 2, CELL - PX * 2);
              ctx.strokeStyle = '#7dd3fc';
              ctx.lineWidth = 2;
              ctx.strokeRect(x + PX + 1, y + PX + 1, CELL - PX * 2 - 2, CELL - PX * 2 - 2);
            }
          } else if (skillMode === 'bash') {
            if (dist === 1 && enemyAt(c, r)) {
              ctx.fillStyle = `rgba(253,224,71,${0.22 + 0.1 * Math.sin(ts * 0.012)})`;
              ctx.fillRect(x + PX, y + PX, CELL - PX * 2, CELL - PX * 2);
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 2;
              ctx.strokeRect(x + PX + 1, y + PX + 1, CELL - PX * 2 - 2, CELL - PX * 2 - 2);
            }
          } else if (dist === 1 && !walls.has(kOf(c, r))) {
            ctx.fillStyle = 'rgba(255,255,255,0.07)';
            ctx.fillRect(x + PX, y + PX, CELL - PX * 2, CELL - PX * 2);
          }
        }
      }

      // 危险预警
      for (const d of danger.values()) drawDangerTile(ctx, d, ts);
      for (const e of enemies) {
        const it = e.intent;
        if (!it || e.drop > 0) continue;
        if (it.type === 'shoot') {
          const x1 = tileX(e.c) + CELL / 2;
          const y1 = tileY(e.r) + CELL / 2;
          const x2 = tileX(it.tc) + CELL / 2;
          const y2 = tileY(it.tr) + CELL / 2;
          const len = Math.hypot(x2 - x1, y2 - y1);
          const n = Math.floor(len / 9);
          const off = (ts * 0.03) % 9;
          ctx.fillStyle = 'rgba(255,90,116,0.85)';
          for (let i = 1; i < n; i++) {
            const t = (i * 9 + off) / len;
            if (t >= 1) break;
            ctx.fillRect(Math.round(x1 + (x2 - x1) * t) - 1, Math.round(y1 + (y2 - y1) * t) - 1, PX, PX);
          }
        } else if (it.type === 'move') {
          drawMoveHint(ctx, e);
        }
      }

      // 墙体与角色（按行排序绘制，保证遮挡关系）
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          const k = kOf(c, r);
          if (walls.has(k)) ctx.drawImage(ta.pillars[wallVar.get(k) || 0], tileX(c), tileY(r) - PX * 4, CELL, 20 * PX);
        }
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

      // 特效
      for (const a of anims) {
        if (a.type === 'slash') drawSlash(ctx, a);
        else if (a.type === 'arrow') {
          const p = 1 - a.life / a.max;
          const x = a.x1 + (a.x2 - a.x1) * Math.min(1, p * 1.4);
          const y = a.y1 + (a.y2 - a.y1) * Math.min(1, p * 1.4);
          ctx.fillStyle = '#f0e0a0';
          const horiz = Math.abs(a.x2 - a.x1) > Math.abs(a.y2 - a.y1);
          if (horiz) ctx.fillRect(Math.round(x - 9), Math.round(y - 1), 18, PX);
          else ctx.fillRect(Math.round(x - 1), Math.round(y - 9), PX, 18);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(Math.round(x - 2), Math.round(y - 2), 5, 5);
        } else if (a.type === 'blast') {
          const p = 1 - a.life / a.max;
          const cx = tileX(a.c) + CELL / 2;
          const cy = tileY(a.r) + CELL / 2;
          ctx.fillStyle = `rgba(255,154,46,${0.5 * (1 - p)})`;
          ctx.fillRect(tileX(a.c - 1), tileY(a.r - 1), CELL * 3, CELL * 3);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 1 - p;
          ctx.imageSmoothingEnabled = true;
          const s = 60 + p * 90;
          ctx.drawImage(FX.fireGlow, cx - s, cy - s, s * 2, s * 2);
          ctx.restore();
          const rr = 10 + p * 60;
          ctx.fillStyle = `rgba(255,240,200,${1 - p})`;
          for (let i = 0; i < 16; i++) {
            const ang = (i / 16) * Math.PI * 2;
            ctx.fillRect(Math.round(cx + Math.cos(ang) * rr), Math.round(cy + Math.sin(ang) * rr), PX, PX);
          }
        } else if (a.type === 'slam') {
          const p = 1 - a.life / a.max;
          ctx.fillStyle = `rgba(255,77,109,${0.55 * (1 - p)})`;
          for (const [c, r] of a.tiles) ctx.fillRect(tileX(c) + PX, tileY(r) + PX, CELL - PX * 2, CELL - PX * 2);
          for (const [c, r] of a.tiles) {
            for (let i = 0; i < 3; i++) particles.length < 220 && Math.random() < 0.08 && particles.push({ x: tileX(c) + Math.random() * CELL, y: tileY(r) + CELL - 6, vx: (Math.random() - 0.5) * 40, vy: -60 - Math.random() * 50, color: '#a39d8e', life: 0.4, max: 0.4, size: PX, grav: 260 });
          }
        } else if (a.type === 'blinkTrail') {
          const k = a.life / a.max;
          ctx.fillStyle = `rgba(125,211,252,${0.5 * k})`;
          for (let i = 0; i <= 4; i++) {
            const t = i / 4;
            ctx.fillRect(Math.round(a.x1 + (a.x2 - a.x1) * t + CELL / 2 - 6), Math.round(a.y1 + (a.y2 - a.y1) * t + CELL / 2 - 6), 12, 12);
          }
        }
      }
      for (const p of particles) {
        ctx.globalAlpha = Math.min(1, p.life / (p.max * 0.5));
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // 光照：火把 + 角色光晕 + 暗角
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.globalCompositeOperation = 'lighter';
      [24, 88].forEach((tx, i) => {
        const fl = 0.3 + 0.06 * Math.sin(ts * 0.011 + i * 2) + 0.04 * Math.sin(ts * 0.031 + i);
        ctx.globalAlpha = fl;
        const x = tx * PX;
        const s = 100 + 6 * Math.sin(ts * 0.017 + i);
        ctx.drawImage(ta.glow, x - s, PX * 6 - s * 0.7, s * 2, s * 2);
      });
      ctx.globalAlpha = 0.12;
      ctx.drawImage(FX.playerGlow, player.px + CELL / 2 - 56, player.py + CELL / 2 - 56, 112, 112);
      ctx.restore();
      ctx.drawImage(FX.vignette, 0, 0);
      ctx.imageSmoothingEnabled = false;
      [24, 88].forEach((tx, i) => {
        const fr = Math.floor(ts / 110 + i) % 3;
        blit(ctx, ta.flames[fr], tx * PX - PX * 3.5, PX * 1, PX);
      });

      // 飘字
      for (const f of floats) {
        const k = f.life / f.max;
        const pop = k > 0.8 ? 1 + (k - 0.8) * 2.5 : 1;
        ctx.globalAlpha = Math.min(1, k * 2);
        if (f.pix) {
          const img = pixelText(f.text, f.color);
          const s = (f.big ? PX + 1 : PX) * pop;
          ctx.drawImage(img, Math.round(f.x - (img.width * s) / 2), Math.round(f.y - (img.height * s) / 2), Math.round(img.width * s), Math.round(img.height * s));
        } else {
          ctx.font = '900 12px system-ui, -apple-system, "PingFang SC", sans-serif';
          ctx.textAlign = 'center';
          ctx.lineWidth = 3;
          ctx.strokeStyle = OUTLINE;
          ctx.strokeText(f.text, f.x, f.y);
          ctx.fillStyle = f.color;
          ctx.fillText(f.text, f.x, f.y);
        }
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // 横幅
      if (banner) {
        const t = banner.t;
        const inK = Math.min(1, t / 0.18);
        const outK = Math.min(1, (banner.dur - t) / 0.3);
        const k = Math.min(inK, outK);
        const by = TOP + GRID * CELL * 0.42;
        ctx.globalAlpha = k;
        ctx.fillStyle = 'rgba(6,5,12,0.78)';
        ctx.fillRect(0, by - 26, W, 52);
        ctx.fillStyle = banner.color;
        ctx.fillRect(0, by - 26, W, 2);
        ctx.fillRect(0, by + 24, W, 2);
        ctx.textAlign = 'center';
        ctx.font = '900 20px system-ui, -apple-system, "PingFang SC", sans-serif';
        ctx.lineWidth = 4;
        ctx.strokeStyle = OUTLINE;
        const sx = (1 - inK) * -30;
        ctx.strokeText(banner.title, W / 2 + sx, by + 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(banner.title, W / 2 + sx, by + 2);
        ctx.font = '700 11px system-ui, -apple-system, "PingFang SC", sans-serif';
        ctx.fillStyle = banner.color;
        ctx.fillText(banner.sub, W / 2 - sx, by + 18);
        ctx.globalAlpha = 1;
      }
    }

    /* ---------- DOM ---------- */
    const penalty = AC.checkAbandonedRun('dungeon-tactics');

    container.innerHTML = `
      <div class="dtx-root">
        ${penalty ? `<div class="dtx-warn">${penalty.message}</div>` : ''}
        <div class="dtx-bar">
          <div class="dtx-seg" id="dtDiffs">
            ${AC.DIFFS.map((d) => `<button class="dtx-pill${d.id === diff ? ' on' : ''}" data-diff="${d.id}">${d.label}</button>`).join('')}
          </div>
          <div class="dtx-tools">
            <button class="dtx-tool" id="dtDailyBtn">每日</button>
            <button class="dtx-tool" id="dtStyleBtn">像素</button>
            <button class="dtx-tool" id="dtPauseBtn" aria-label="暂停或继续">${window.SeleneUI.icon('pause', {size:14})}</button>
          </div>
        </div>
        <div class="dtx-hud">
          <div class="dtx-cell"><span class="dtx-lbl" id="dtTheme">楼层 · 苔石地窖</span><span class="dtx-val" id="dtFloor">1/${MAX_FLOOR}</span></div>
          <div class="dtx-cell"><span class="dtx-lbl">生命</span><div class="dtx-hp">${HEART_SVG}<div class="dtx-hpbar" id="dtHpBar"><i></i></div><span class="dtx-hpnum" id="dtHp">10/10</span></div></div>
          <div class="dtx-cell"><span class="dtx-lbl">得分</span><span class="dtx-val" id="dtScore" style="color:#fbbf24;">0</span></div>
        </div>
        <div class="dtx-sub"><span id="dtLava"></span><span class="dtx-perkline" id="dtPerks"></span><span id="dtKills"></span></div>
        <div class="dtx-stage" id="dtStageWrap">
          <canvas id="dtCanvas" width="${W * RES}" height="${H * RES}"></canvas>
          <div class="dtx-ov" id="dtOverlay"></div>
        </div>
        <div class="dtx-sub" id="dtTip" style="display:none;justify-content:center;color:#fde68a;"></div>
        <div class="dtx-keys">
          <button class="dtx-key" id="dtBashBtn" style="--c:linear-gradient(180deg,#3b82f6,#1d4ed8);--d:#14307a;">🛡️ 盾击<small>击退+眩晕 · Q</small><span class="dtx-cdb"></span></button>
          <button class="dtx-key" id="dtBlinkBtn" style="--c:linear-gradient(180deg,#a855f7,#7c3aed);--d:#4c1d95;">⚡ 瞬步<small>闪现 · E</small><span class="dtx-cdb"></span></button>
          <button class="dtx-key" id="dtWaitBtn" style="--c:linear-gradient(180deg,#475569,#334155);--d:#1a2230;">⏳ 待机<small>跳过回合 · 空格</small></button>
        </div>
      </div>
    `;

    const stageWrap = container.querySelector('#dtStageWrap');
    const canvas = container.querySelector('#dtCanvas');

    pauseShield = AC.attachPauseShield(stageWrap, (p) => {
      if (phase !== 'play' && p) return;
      paused = p;
      pauseShield.setPaused(p);
      lastTs = performance.now();
    });

    container.querySelector('#dtPauseBtn').onclick = () => {
      if (ended || phase !== 'play') return;
      paused = !paused;
      pauseShield.setPaused(paused);
      lastTs = performance.now();
    };

    function abandonQuiet() {
      if (runToken && runToken.active && phase !== 'end') {
        runToken.active = false;
        AC.abortRunQuiet(runToken);
      }
    }

    container.querySelectorAll('#dtDiffs button').forEach((btn) => {
      btn.onclick = () => {
        diff = btn.dataset.diff;
        container.querySelectorAll('#dtDiffs button').forEach((b) => b.classList.toggle('on', b.dataset.diff === diff));
        abandonQuiet();
        showIntro();
      };
    });

    const dailyBtn = container.querySelector('#dtDailyBtn');
    dailyBtn.onclick = () => {
      dailyMode = !dailyMode;
      dailyBtn.classList.toggle('on', dailyMode);
      abandonQuiet();
      showIntro();
    };

    const styleBtn = container.querySelector('#dtStyleBtn');
    styleBtn.onclick = () => {
      avatarStyle = avatarStyle === 'pixel' ? 'vector' : 'pixel';
      styleBtn.textContent = avatarStyle === 'pixel' ? '像素' : 'Q版';
      loadAvatar();
    };

    function toggleSkill(kind) {
      if (ended || paused || phase !== 'play') return;
      if (kind === 'bash' && player.bashCd > 0) return;
      if (kind === 'blink' && player.blinkCd > 0) return;
      skillMode = skillMode === kind ? null : kind;
      updateHud();
    }
    function waitTurn() {
      if (ended || paused || phase !== 'play') return;
      AC.recordAction(runToken);
      skillMode = null;
      addFloat('...', player.c, player.r, '#cbd5e1');
      resolveEnemyTurn();
    }
    container.querySelector('#dtBashBtn').onclick = () => toggleSkill('bash');
    container.querySelector('#dtBlinkBtn').onclick = () => toggleSkill('blink');
    container.querySelector('#dtWaitBtn').onclick = waitTurn;

    canvas.addEventListener('pointerdown', (e) => {
      if (ended || paused || phase !== 'play') return;
      const rect = canvas.getBoundingClientRect();
      const lx = ((e.clientX - rect.left) / rect.width) * W;
      const ly = ((e.clientY - rect.top) / rect.height) * H;
      const c = Math.floor(lx / CELL);
      const r = Math.floor((ly - TOP) / CELL);
      if (!inGrid(c, r)) return;
      if (skillMode) {
        actOnTile(c, r);
        return;
      }
      const dc = c - player.c;
      const dr = r - player.r;
      if (dc === 0 && dr === 0) return;
      if (Math.abs(dc) + Math.abs(dr) === 1) {
        actOnTile(c, r);
        return;
      }
      const steps = Math.abs(dc) >= Math.abs(dr)
        ? [[Math.sign(dc), 0], ...(dr !== 0 ? [[0, Math.sign(dr)]] : [])]
        : [[0, Math.sign(dr)], ...(dc !== 0 ? [[Math.sign(dc), 0]] : [])];
      for (const [sc, sr] of steps) {
        const nc = player.c + sc;
        const nr = player.r + sr;
        if (inGrid(nc, nr) && !walls.has(kOf(nc, nr))) {
          actOnTile(nc, nr);
          return;
        }
      }
    });

    function onKeyDown(e) {
      if (phase === 'reward' && ['1', '2', '3'].includes(e.key)) { e.preventDefault(); chooseReward(Number(e.key) - 1); return; }
      if (e.target?.matches?.('#dtChapter,#dtPrev,#dtNext')) return;
      if (phase === 'intro' && e.key === 'Enter') { e.preventDefault(); initGame(); return; }
      if (ended || paused || phase !== 'play') return;
      const k = e.key;
      if (k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); actOnTile(player.c, player.r - 1); }
      else if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault(); actOnTile(player.c, player.r + 1); }
      else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); actOnTile(player.c - 1, player.r); }
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); actOnTile(player.c + 1, player.r); }
      else if (k === 'q' || k === 'Q') { e.preventDefault(); toggleSkill('bash'); }
      else if (k === 'e' || k === 'E') { e.preventDefault(); toggleSkill('blink'); }
      else if (k === ' ') { e.preventDefault(); waitTurn(); }
      else if (k === 'Escape' && skillMode) { skillMode = null; updateHud(); }
    }
    window.addEventListener('keydown', onKeyDown);

    function onVis() {
      if (document.hidden && !ended && !paused && phase === 'play') {
        paused = true;
        pauseShield.setPaused(true);
      }
    }
    document.addEventListener('visibilitychange', onVis);

    if (root.__MG_DEBUG) {
      container.__dtDebug = {
        state: () => ({ phase, floor, turn, lavaRing, hp: player.hp, maxHp: player.maxHp, score, kills, portal, player: { c: player.c, r: player.r }, enemies: enemies.map((e) => ({ kind: e.kind, c: e.c, r: e.r, hp: e.hp, intent: e.intent && e.intent.type })), danger: [...danger.values()].map((d) => [d.c, d.r, d.dmg]) }),
        gotoFloor: (f) => { setupFloor(f); },
        killAll: () => { enemies.slice().forEach((e) => damageEnemy(e, 99)); },
        place: (c, r) => { player.c = c; player.r = r; computeEnemyIntents(); },
        spawn: (kind, c, r) => { enemies.push(makeEnemy(kind, c, r)); computeEnemyIntents(); },
        setTurn: (t, ring) => { turn = t; if (ring !== undefined) lavaRing = ring; computeEnemyIntents(); updateHud(); },
      };
    }

    loadAvatar();
    showIntro();
    lastTs = performance.now();
    rafId = requestAnimationFrame(render);

    return {
      destroy() {
        destroyed = true;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = 0;
        timers.forEach((id) => clearTimeout(id));
        timers.clear();
        window.removeEventListener('keydown', onKeyDown);
        document.removeEventListener('visibilitychange', onVis);
        if (!ended && runToken) AC.abortRunQuiet(runToken);
      },
    };
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['dungeon-tactics'] = {
    id: 'dungeon-tactics',
    name: '地牢步战',
    badge: '像素战术',
    desc: '300 层地牢 · 60 章首领战 · 层间强化',
    gradient: 'linear-gradient(145deg, #4f46e5, #7c3aed)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 17.5L21 6V3h-3L6.5 14.5M11 19l-6-6M8 16l-4 4M5 21l-2-2"/></svg>',
    formatStat: (rec) => (campaign.cleared(rec)===campaign.chapters?`${MAX_FLOOR} 层已通关`:rec?.bestFloor?`最高 ${rec.bestFloor} / ${MAX_FLOOR} 层`:`${MAX_FLOOR} 层地牢战棋`),
    create: createDungeonTacticsGame,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
