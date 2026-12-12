const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){

// 无尽陷阱塔 · 16-bit 像素纵向逃生（4 大主题层无尽攀登 · 地刺/火箭/箭矢/滚石/幽灵 · 连击奖励 · 金币复活）
(function (root) {
  'use strict';

  const COLS = 7;
  const VIEW_ROWS = 9;
  const CELL = 26;
  const VW = COLS * CELL; // 182
  const VH = VIEW_ROWS * CELL; // 234
  const CLEAR_MILESTONE = 50; // 达 50 层即算通关解锁高难盲盒，之后无尽攀登
  const REVIVE_COST = 25;
  const OUTLINE = '#120c1a';
  const FONT_NUM = 'ui-monospace, Menlo, Consolas, monospace';
  const FONT_CN = 'system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif';

  const BIOMES = [
    {
      name: '幽暗古塔', color: '#c084fc',
      floorBase: '#241f3e', floorCells: ['#2d2748', '#282244', '#312a4e', '#262040'], floorHi: '#3d3560', floorLo: '#1a1630', crack: '#141024', moss: '#4f8a5a',
      wallTop: '#6b5aa8', wallMid: '#4a3d7d', wallDark: '#2c2350', wallLine: '#1c1636', wallHi: '#8a78cc',
      fogA: 'rgba(139,92,246,0.66)', fogB: 'rgba(76,29,149,0.95)', fogEdge: '#e879f9',
      torch: '#ffb84a', props: ['web', 'skull', 'pillar', 'crack'],
    },
    {
      name: '熔岩深渊', color: '#fb923c',
      floorBase: '#2e1614', floorCells: ['#3a1c18', '#341813', '#3f201a', '#301712'], floorHi: '#552a20', floorLo: '#200e0c', crack: '#ff6a2a', moss: '#6a3a2a',
      wallTop: '#9a4a22', wallMid: '#6e2f16', wallDark: '#471b0d', wallLine: '#2e1108', wallHi: '#c06a34',
      fogA: 'rgba(239,68,68,0.66)', fogB: 'rgba(127,29,29,0.95)', fogEdge: '#fb923c',
      torch: '#ff8a2a', props: ['ember', 'bones', 'pillar', 'crack'],
    },
    {
      name: '寒冰晶窟', color: '#7dd3fc',
      floorBase: '#14283e', floorCells: ['#1a3450', '#162e48', '#1e3a58', '#142a44'], floorHi: '#2a4a6e', floorLo: '#0e2034', crack: '#0a1626', moss: '#bfe8ff',
      wallTop: '#3d7ab0', wallMid: '#2a5a8a', wallDark: '#1a3a5c', wallLine: '#102a44', wallHi: '#6ab0e0',
      fogA: 'rgba(56,189,248,0.62)', fogB: 'rgba(12,74,110,0.95)', fogEdge: '#7dd3fc',
      torch: '#9adcff', props: ['crystal', 'snow', 'pillar', 'crack'],
    },
    {
      name: '虚空星殿', color: '#f472b6',
      floorBase: '#1a1430', floorCells: ['#221a3e', '#1d1636', '#261e46', '#1a1432'], floorHi: '#342a58', floorLo: '#120e24', crack: '#0a0716', moss: '#8a5ad0',
      wallTop: '#6d3ac0', wallMid: '#4c2688', wallDark: '#2e1656', wallLine: '#1e0e3c', wallHi: '#9868e0',
      fogA: 'rgba(236,72,153,0.62)', fogB: 'rgba(88,28,135,0.95)', fogEdge: '#f472b6',
      torch: '#e88aff', props: ['star', 'crystal', 'pillar', 'crack'],
    },
  ];

  const DIFF_CFG = {
    adv: { fogSpeed: 0.42, maxHp: 3, trapRate: 0.23, boulderRate: 0.14, ghostRate: 0.12, spikePeriod: 2.3 },
    hard: { fogSpeed: 0.58, maxHp: 3, trapRate: 0.30, boulderRate: 0.20, ghostRate: 0.18, spikePeriod: 1.85 },
    extreme: { fogSpeed: 0.76, maxHp: 2, trapRate: 0.36, boulderRate: 0.26, ghostRate: 0.24, spikePeriod: 1.5 },
  };

  function getBiome(floor) {
    return BIOMES[Math.floor(Math.max(0, floor) / 35) % BIOMES.length];
  }

  // ---------- 像素精灵 ----------
  const SPR_DATA = {
    ghost: {
      pal: { a: '#5a2a90', b: '#b184e8', c: '#e0ccff', k: '#1a0f2e', r: '#ff4060' },
      frames: [
        ['....aaaaaa....', '..aabbbbbbba..', '.abccbbbbbba..', '.abkbbbkbbba..', '.abrkbbkrbba..', '.abkbbbkbbba..', 'aabbbbbbbbbbba', 'aabbbbbbbbbbba', 'aabbbbbbbbbbba', 'aabbbbbbabbbaa', '.abbaabbaabba.', '..aa..aa..aa..'],
        ['....aaaaaa....', '..aabbbbbbba..', '.abccbbbbbba..', '.abkbbbkbbba..', '.abrkbbkrbba..', '.abkbbbkbbba..', 'aabbbbbbbbbbba', 'aabbbbbbbbbbba', 'aabbbbbbbbbbba', 'aaabbaabbaabba', '.abba..abba...', '..aa....aa....'],
      ],
    },
    heartFull: { pal: { r: '#f0435e', R: '#a01830', w: '#ffd0d8' }, frames: [['.rr...rr.', 'rwrr.rrrr', 'rwrrrrrrr', 'rrrrrrrrR', '.rrrrrrR.', '..rrrRR..', '...rRR...', '....R....']] },
    heartEmpty: { pal: { r: '#3a3148', R: '#241d33', w: '#4a4258' }, frames: [['.rr...rr.', 'rwrr.rrrr', 'rwrrrrrrr', 'rrrrrrrrR', '.rrrrrrR.', '..rrrRR..', '...rRR...', '....R....']] },
    shieldItem: { pal: { a: '#0e5a8a', b: '#38bdf8', c: '#a8e6ff', w: '#ffffff' }, frames: [['....aa....', '...abba...', '..abcba...', '..acbbba..', '.acbcccba.', '.acbcccba.', '..abcbba..', '...abba...', '....aa....']] },
    potion: { pal: { a: '#5a3a2a', g: '#cfe8f0', r: '#2fbf5a', R: '#178a3a', w: '#e8ffe8' }, frames: [['...aa...', '...gg...', '..g..g..', '.grrrrg.', 'grwrrrRg', 'grwrrrRg', 'grrrrRRg', '.gRRRRg.', '..gggg..']] },
    hourglass: { pal: { a: '#7a5a20', g: '#ffd84a', G: '#c09a28', s: '#fff0b0', w: '#e8f4ff' }, frames: [['.aaaaaa.', 'awwwwwwa', 'awwsswwa', '.awsswa.', '..awwa..', '.awggwa.', 'awggggwa', 'awgGGgwa', '.aaaaaa.']] },
    dart: { pal: { a: '#8a5a2a', b: '#c8ccd4', w: '#ffffff', r: '#f43f5e' }, frames: [['bbba', 'baar']] },
    skull: { pal: { w: '#e8e2d0', v: '#a8a290', k: '#1a1418' }, frames: [['.wwwwww.', 'wwwwwwwv', 'wkkwwkkv', 'wkkwwkkv', 'wwwkwwwv', '.vwvwvv.', '..vvvv..']] },
    bones: { pal: { w: '#e8e2d0', v: '#a8a290' }, frames: [['w.......w.', 'wwvvvvvwwv', 'w.......w.', '...w...w..', '...wvvvw..']] },
    crystal: { pal: { a: '#2a6a9a', b: '#5ad0ff', c: '#bfefff', w: '#ffffff' }, frames: [['...a...', '..aba..', '..acb..', '.abcb..', '.accba.', 'abcccba', 'aaaaaaa']] },
    snow: { pal: { w: '#e8f6ff', v: '#b0d8f0' }, frames: [['.w..w..w', 'wvw.wvw.', '..w..w..', 'w.wvw..w', '.w...wv.']] },
    star: { pal: { y: '#ffe88a', w: '#ffffff' }, frames: [['...y...', '...y...', '.yywyy.', '...y...', '...y...']] },
    web: { pal: { w: '#b8b0c8' }, frames: [['w.......w', '.w.....w.', '..w...w..', '...w.w...', '..w...w..', '.w.....w.', 'w.......w']] },
    ember: { pal: { o: '#ff8a2a', y: '#ffd84a', r: '#c03a10' }, frames: [['.o...o..', '..y.o...', 'o..r..o.', '...y....', '.o..o.y.']] },
    pillar: { pal: { a: '#4a4458', b: '#7a7488', c: '#a8a2b4', d: '#322e40' }, frames: [['.a..aa..a.', '.abbaabba.', 'aaaaaaaaaa', '.bcbbbbbd.', '.bcbbbbbd.', '.bcbbbbbd.', '.bcbbbbbd.', '.bcbbbbbd.', '.bcbbbbbd.', 'aaaaaaaaaa', 'abbbbbbbba']] },
    crack: { pal: { k: '#0a0812' }, frames: [['.k........', '.k.k......', '..k.k..k..', '...k.kk...', '....k..k..', '.....k..k.']] },
  };

  let ASSETS = null;

  function hexRgb(h) {
    const n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function makeSprite(rows, pal, outline) {
    const h = rows.length;
    let w = 0;
    for (const r of rows) w = Math.max(w, r.length);
    const W = w + 2;
    const H = h + 2;
    const solid = new Uint8Array(W * H);
    const cN = document.createElement('canvas'); cN.width = W; cN.height = H;
    const cF = document.createElement('canvas'); cF.width = W; cF.height = H;
    const xN = cN.getContext('2d'); const xF = cF.getContext('2d');
    const dN = xN.createImageData(W, H); const dF = xF.createImageData(W, H);
    const put = (d, i, r, g, b) => { d.data[i * 4] = r; d.data[i * 4 + 1] = g; d.data[i * 4 + 2] = b; d.data[i * 4 + 3] = 255; };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < rows[y].length; x++) {
        const col = pal[rows[y][x]];
        if (!col) continue;
        const rgb = hexRgb(col);
        const i = (y + 1) * W + x + 1;
        solid[i] = 1;
        put(dN, i, rgb[0], rgb[1], rgb[2]);
        put(dF, i, 255, 255, 255);
      }
    }
    const o = hexRgb(outline || OUTLINE);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (solid[i]) continue;
        if ((x > 0 && solid[i - 1]) || (x < W - 1 && solid[i + 1]) || (y > 0 && solid[i - W]) || (y < H - 1 && solid[i + W])) {
          put(dN, i, o[0], o[1], o[2]);
          put(dF, i, 255, 236, 240);
        }
      }
    }
    xN.putImageData(dN, 0, 0); xF.putImageData(dF, 0, 0);
    return { c: cN, f: cF, w: W, h: H };
  }

  function seededRnd(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }

  // 旋转的金币（预渲染 6 帧，含描边与高光）
  function makeCoinFrames() {
    const frames = [];
    for (let f = 0; f < 6; f++) {
      const widths = [8, 7, 4, 2, 4, 7];
      const w = widths[f];
      const c = document.createElement('canvas');
      c.width = 12; c.height = 12;
      const g = c.getContext('2d');
      const cx = 6;
      const px = (x, y, col, ww) => { g.fillStyle = col; g.fillRect(x, y, ww || 1, 1); };
      // 描边
      for (let y = 2; y <= 9; y++) {
        const dy = Math.abs(y - 5.5);
        const shrink = dy > 2.5 ? 1 : 0;
        px(cx - w / 2 - 1 + shrink, y, OUTLINE, w + 2 - shrink * 2);
      }
      for (let y = 3; y <= 8; y++) {
        const dy = Math.abs(y - 5.5);
        const shrink = dy > 1.5 ? 1 : 0;
        px(cx - w / 2 + shrink, y, '#b45309', w - shrink * 2);
      }
      for (let y = 3; y <= 8; y++) {
        const dy = Math.abs(y - 5.5);
        const shrink = dy > 1.5 ? 1 : 0;
        px(cx - w / 2 + shrink, y, y <= 5 ? '#fcd34d' : '#f59e0b', Math.max(1, w - shrink * 2 - 1));
      }
      if (w >= 5) { px(cx - 1, 4, '#fff7c2', 1); px(cx - 1, 5, '#fff7c2', 1); }
      frames.push({ c, f: c, w: 12, h: 12 });
    }
    return frames;
  }

  function makeGlow(color, size) {
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    const g = c.getContext('2d');
    const rg = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, size, size);
    return c;
  }

  // 地刺三态（收起 / 预警半升 / 完全弹出）
  function makeSpikeStates() {
    const states = [];
    for (let st = 0; st < 3; st++) {
      const c = document.createElement('canvas');
      c.width = CELL; c.height = CELL;
      const g = c.getContext('2d');
      g.fillStyle = '#141220'; g.fillRect(3, 4, CELL - 6, CELL - 8);
      g.fillStyle = '#2a2740'; g.fillRect(4, 5, CELL - 8, CELL - 10);
      g.fillStyle = '#3a3654'; g.fillRect(4, 5, CELL - 8, 2);
      for (let k = 0; k < 3; k++) {
        const sx = 6 + k * 6;
        if (st === 2) {
          for (let i = 0; i < 7; i++) {
            const wdt = i < 3 ? 5 : i < 5 ? 3 : 1;
            g.fillStyle = i < 2 ? '#94a3b8' : '#e2e8f0';
            g.fillRect(sx + (5 - wdt) / 2, 6 + i, wdt, 1);
          }
          g.fillStyle = '#ffffff'; g.fillRect(sx + 2, 6, 1, 2);
        } else if (st === 1) {
          g.fillStyle = '#f59e0b'; g.fillRect(sx + 1, CELL - 9, 4, 3);
          g.fillStyle = '#fef08a'; g.fillRect(sx + 2, CELL - 10, 2, 1);
        } else {
          g.fillStyle = '#4a4560'; g.fillRect(sx + 1, CELL - 8, 4, 2);
        }
      }
      states.push(c);
    }
    return states;
  }

  // 火焰喷射口（基座）与火焰帧
  function makeFireTrap() {
    const base = document.createElement('canvas');
    base.width = CELL; base.height = CELL;
    const g = base.getContext('2d');
    g.fillStyle = '#1c1210'; g.fillRect(3, CELL - 8, CELL - 6, 5);
    g.fillStyle = '#3a2418'; g.fillRect(4, CELL - 9, CELL - 8, 6);
    g.fillStyle = '#5a3a22'; g.fillRect(4, CELL - 9, CELL - 8, 2);
    for (let k = 0; k < 4; k++) { g.fillStyle = '#120a08'; g.fillRect(6 + k * 4, CELL - 6, 2, 2); }
    const flames = [];
    for (let f = 0; f < 3; f++) {
      const c = document.createElement('canvas');
      c.width = CELL; c.height = CELL;
      const fg = c.getContext('2d');
      const rnd = seededRnd(31 + f * 7);
      for (let y = CELL - 9; y >= 2; y--) {
        const t = (CELL - 9 - y) / (CELL - 11);
        const half = 3 + t * 7 + Math.sin(f * 2 + y * 0.8) * 1.2;
        const wob = Math.sin(f * 2.4 + y * 0.5) * 1.6;
        for (let x = Math.round(CELL / 2 - half + wob); x <= Math.round(CELL / 2 + half + wob); x++) {
          const edge = Math.abs(x - CELL / 2 - wob) / half;
          const col = t > 0.75 || edge > 0.8 ? '#c03a10' : t > 0.4 || edge > 0.55 ? '#ff7a1a' : edge > 0.3 ? '#ffb84a' : '#fff0a0';
          if (rnd() < 0.88) { fg.fillStyle = col; fg.fillRect(x, y, 1, 1); }
        }
      }
      flames.push(c);
    }
    return { base, flames };
  }

  function makeBoulderFrames() {
    const c = document.createElement('canvas');
    c.width = 22; c.height = 22;
    const g = c.getContext('2d');
    const rnd = seededRnd(99);
    for (let y = 0; y < 22; y++) {
      for (let x = 0; x < 22; x++) {
        const d = Math.hypot(x - 10.5, y - 10.5);
        if (d > 10.5) continue;
        if (d > 9.5) g.fillStyle = OUTLINE;
        else if (d > 8.5) g.fillStyle = '#3a3d47';
        else {
          const v = rnd();
          g.fillStyle = x < 9 && y < 9 ? (v < 0.3 ? '#a8adb8' : '#8a8f9c') : v < 0.25 ? '#7a7f8c' : v < 0.5 ? '#6a6f7c' : '#5d626d';
        }
        g.fillRect(x, y, 1, 1);
      }
    }
    g.fillStyle = '#3a3d47'; g.fillRect(12, 12, 4, 4); g.fillRect(5, 8, 3, 3);
    g.fillStyle = '#c8ccd4'; g.fillRect(6, 5, 3, 2);
    // 铁刺
    g.fillStyle = '#f87171';
    g.fillRect(9, 0, 4, 3); g.fillRect(9, 19, 4, 3); g.fillRect(0, 9, 3, 4); g.fillRect(19, 9, 3, 4);
    g.fillStyle = '#fecdd3'; g.fillRect(10, 0, 2, 1); g.fillRect(0, 10, 1, 2);
    const frames = [];
    for (let f = 0; f < 8; f++) {
      const fc = document.createElement('canvas');
      fc.width = 24; fc.height = 24;
      const fg = fc.getContext('2d');
      fg.imageSmoothingEnabled = false;
      fg.translate(12, 12);
      fg.rotate((Math.PI * 2 * f) / 8);
      fg.drawImage(c, -11, -11);
      frames.push(fc);
    }
    return frames;
  }

  function makeFloorTiles(b, seed) {
    const tiles = [];
    for (let v = 0; v < 4; v++) {
      const c = document.createElement('canvas');
      c.width = CELL; c.height = CELL;
      const g = c.getContext('2d');
      const rnd = seededRnd(seed * 131 + v * 17 + 5);
      g.fillStyle = b.floorBase; g.fillRect(0, 0, CELL, CELL);
      const cells = [[0, 0, 12, 8], [13, 0, 13, 8], [0, 9, 8, 8], [9, 9, 9, 8], [19, 9, 7, 8], [0, 18, 13, 8], [14, 18, 12, 8]];
      for (let ci = 0; ci < cells.length; ci++) {
        const [x, y, w, h] = cells[ci];
        const base = b.floorCells[(ci + v) % b.floorCells.length];
        g.fillStyle = base; g.fillRect(x + 1, y + 1, w - 1, h - 1);
        g.fillStyle = b.floorHi; g.fillRect(x + 1, y + 1, w - 1, 1);
        g.fillStyle = b.floorLo; g.fillRect(x + 1, y + h - 1, w - 1, 1);
        for (let i = 0; i < 3; i++) {
          g.fillStyle = rnd() < 0.5 ? b.floorLo : b.floorHi;
          g.globalAlpha = 0.5;
          g.fillRect(x + 2 + Math.floor(rnd() * Math.max(1, w - 3)), y + 2 + Math.floor(rnd() * Math.max(1, h - 3)), 1, 1);
          g.globalAlpha = 1;
        }
      }
      if (v === 1) {
        g.fillStyle = b.crack;
        g.fillRect(4, 5, 1, 3); g.fillRect(5, 7, 3, 1); g.fillRect(8, 8, 1, 3);
        g.fillRect(17, 16, 4, 1); g.fillRect(20, 17, 1, 3);
      } else if (v === 2) {
        g.fillStyle = b.moss; g.globalAlpha = 0.85;
        g.fillRect(3, 3, 4, 2); g.fillRect(4, 2, 2, 1); g.fillRect(19, 21, 4, 2); g.fillRect(21, 20, 2, 1);
        g.globalAlpha = 1;
      } else if (v === 3) {
        g.fillStyle = b.floorHi; g.fillRect(6, 12, 3, 1); g.fillRect(18, 6, 2, 1);
        g.fillStyle = b.moss; g.globalAlpha = 0.6; g.fillRect(8, 20, 3, 1); g.globalAlpha = 1;
      }
      tiles.push(c);
    }
    return tiles;
  }

  function makeWallTiles(b, seed) {
    const tiles = [];
    for (let v = 0; v < 3; v++) {
      const c = document.createElement('canvas');
      c.width = CELL; c.height = CELL;
      const g = c.getContext('2d');
      const rnd = seededRnd(seed * 57 + v * 23 + 11);
      // 顶部受光面 + 正面砖墙（纵深）
      g.fillStyle = b.wallTop; g.fillRect(0, 0, CELL, 7);
      g.fillStyle = b.wallHi; g.fillRect(0, 0, CELL, 2);
      g.fillStyle = b.wallMid; g.fillRect(0, 7, CELL, CELL - 7);
      g.fillStyle = b.wallDark; g.fillRect(0, CELL - 3, CELL, 3);
      // 砖缝
      g.fillStyle = b.wallLine;
      g.fillRect(0, 12, CELL, 1); g.fillRect(0, 18, CELL, 1);
      const off = v % 2 === 0 ? 6 : 12;
      g.fillRect(off, 7, 1, 5); g.fillRect(off + 12, 7, 1, 5);
      g.fillRect(off - 4, 13, 1, 5); g.fillRect(off + 8, 13, 1, 5); g.fillRect(off + 20 > CELL ? 3 : off + 20, 13, 1, 5);
      g.fillRect(off, 19, 1, 4); g.fillRect(off + 12, 19, 1, 4);
      // 高光与斑驳
      for (let i = 0; i < 8; i++) {
        g.fillStyle = rnd() < 0.5 ? b.wallHi : b.wallDark;
        g.globalAlpha = 0.5;
        g.fillRect(1 + Math.floor(rnd() * (CELL - 3)), 8 + Math.floor(rnd() * (CELL - 11)), 1, 1);
        g.globalAlpha = 1;
      }
      if (v === 1) { g.fillStyle = b.moss; g.globalAlpha = 0.75; g.fillRect(2, 12, 3, 2); g.fillRect(20, 19, 4, 2); g.globalAlpha = 1; }
      if (v === 2) { g.fillStyle = b.wallLine; g.fillRect(8, 8, 1, 4); g.fillRect(9, 11, 3, 1); g.fillRect(16, 14, 1, 5); }
      tiles.push(c);
    }
    // 墙顶收口（下方是地板时画亮沿）
    const cap = document.createElement('canvas');
    cap.width = CELL; cap.height = 4;
    const cg = cap.getContext('2d');
    cg.fillStyle = b.wallDark; cg.fillRect(0, 0, CELL, 4);
    cg.fillStyle = b.wallHi; cg.fillRect(0, 0, CELL, 1);
    return { tiles, cap };
  }

  function ensureAssets() {
    if (ASSETS) return ASSETS;
    const spr = {};
    for (const k of Object.keys(SPR_DATA)) spr[k] = SPR_DATA[k].frames.map((f) => makeSprite(f, SPR_DATA[k].pal));
    const biomes = BIOMES.map((b, i) => ({ def: b, floors: makeFloorTiles(b, i * 7 + 1), walls: makeWallTiles(b, i * 13 + 3) }));
    ASSETS = {
      spr,
      biomes,
      coin: makeCoinFrames(),
      spikes: makeSpikeStates(),
      fire: makeFireTrap(),
      boulder: makeBoulderFrames(),
      glow: {
        warm: makeGlow('rgba(255,170,70,0.6)', 96),
        ice: makeGlow('rgba(150,230,255,0.5)', 96),
        gold: makeGlow('rgba(255,220,80,0.8)', 64),
        cyan: makeGlow('rgba(120,220,255,0.8)', 64),
        white: makeGlow('rgba(255,255,255,0.85)', 64),
        green: makeGlow('rgba(120,255,160,0.75)', 64),
        red: makeGlow('rgba(255,60,80,0.7)', 64),
      },
      urlCache: {},
    };
    return ASSETS;
  }

  function spriteUrl(sprObj, scale) {
    const key = `${sprObj.w}x${sprObj.h}_${scale}_${sprObj.c.__id || (sprObj.c.__id = Math.random().toString(36).slice(2))}`;
    if (ASSETS.urlCache[key]) return ASSETS.urlCache[key];
    const c = document.createElement('canvas');
    c.width = sprObj.w * scale; c.height = sprObj.h * scale;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(sprObj.c, 0, 0, c.width, c.height);
    const url = c.toDataURL();
    ASSETS.urlCache[key] = url;
    return url;
  }

  function hash2(x, y) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }

  function injectStyle() {
    if (document.getElementById('tt-style-v2')) return;
    const st = document.createElement('style');
    st.id = 'tt-style-v2';
    st.textContent = `
.tt-root{display:flex;flex-direction:column;gap:7px;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;}
.tt-bar{display:flex;justify-content:space-between;align-items:center;gap:6px;}
.tt-seg{display:flex;gap:3px;background:#141829;padding:3px;border-radius:10px;border:1px solid #2a3152;box-shadow:inset 0 1px 0 rgba(255,255,255,.04);}
.tt-chip{padding:5px 9px;border-radius:7px;border:none;font-size:11px;font-weight:800;cursor:pointer;background:transparent;color:#8b93b5;transition:background .15s,color .15s;}
.tt-chip.on{background:linear-gradient(180deg,#a78bfa,#7c3aed);color:#fff;box-shadow:0 2px 0 #4c1d95,inset 0 1px 0 rgba(255,255,255,.3);}
.tt-chip.daily.on{background:linear-gradient(180deg,#fbbf24,#f59e0b);color:#1f1300;box-shadow:0 2px 0 #9a5b05,inset 0 1px 0 rgba(255,255,255,.4);}
.tt-chip:active{transform:translateY(1px);}
.tt-stage{position:relative;width:100%;max-width:340px;margin:0 auto;border-radius:14px;overflow:hidden;background:#0b0d18;border:2px solid #3b2a5e;box-shadow:0 0 0 2px #080a12,0 10px 26px rgba(0,0,0,.45);}
.tt-stage canvas{display:block;width:100%;height:auto;touch-action:none;}
.tt-ov{position:absolute;inset:0;display:none;align-items:center;justify-content:center;z-index:20;background:radial-gradient(ellipse at center,rgba(14,10,26,.72),rgba(5,3,12,.9));padding:10px;box-sizing:border-box;}
.tt-ov.lock{pointer-events:none;}
.tt-panel{width:100%;max-width:290px;background:linear-gradient(180deg,#211a3e,#141028);border:2px solid #4a3a78;border-radius:14px;box-shadow:0 0 0 2px #070810,0 14px 34px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.08);color:#eef1ff;padding:14px 14px 12px;box-sizing:border-box;animation:ttPop .28s cubic-bezier(.2,1.4,.4,1) both;}
@keyframes ttPop{from{transform:scale(.85);opacity:0}to{transform:none;opacity:1}}
@keyframes ttFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
.tt-title{font-size:22px;font-weight:900;text-align:center;letter-spacing:2px;background:linear-gradient(180deg,#fff7c2,#fbbf24 55%,#f472b6);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 #3a0a2a);}
.tt-sub{font:700 10px ${FONT_NUM};text-align:center;color:#8b93b5;letter-spacing:2px;margin:2px 0 10px;}
.tt-tower{display:flex;justify-content:center;margin:0 0 10px;padding:6px 0;background:rgba(0,0,0,.25);border-radius:10px;animation:ttFloat 2.4s ease-in-out infinite;}
.tt-how{display:grid;gap:5px;font-size:11.5px;color:#cfd5f5;margin-bottom:10px;}
.tt-how div{display:flex;gap:7px;align-items:center;background:rgba(255,255,255,.04);border-radius:8px;padding:5px 8px;}
.tt-how b{color:#fde68a;}
.tt-best{display:flex;justify-content:space-around;font-size:10px;color:#8b93b5;background:#0c0f1f;border:1px solid #2a2448;border-radius:9px;padding:6px 4px;margin-bottom:10px;text-align:center;}
.tt-best b{display:block;font:900 13px ${FONT_NUM};color:#fde047;}
.tt-go{width:100%;padding:11px 0;border:none;border-radius:11px;cursor:pointer;font-size:14px;font-weight:900;color:#fff;letter-spacing:1px;background:linear-gradient(180deg,#a78bfa,#db2777);box-shadow:0 4px 0 #5b1040,inset 0 1px 0 rgba(255,255,255,.35);transition:transform .06s,box-shadow .06s;}
.tt-go:active{transform:translateY(3px);box-shadow:0 1px 0 #5b1040,inset 0 1px 0 rgba(255,255,255,.35);}
.tt-go.alt{background:linear-gradient(180deg,#3b3558,#262040);box-shadow:0 4px 0 #100c20,inset 0 1px 0 rgba(255,255,255,.15);font-size:12px;margin-top:7px;}
.tt-res{font-size:20px;font-weight:900;text-align:center;letter-spacing:1px;}
.tt-res.win{color:#fde047;text-shadow:0 2px 0 #7a4a05,0 0 18px rgba(253,224,71,.4);}
.tt-res.lose{color:#fb7185;text-shadow:0 2px 0 #5a0f1e;}
.tt-reason{text-align:center;font-size:11px;color:#a3abcf;margin:3px 0 10px;}
.tt-stats{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px;}
.tt-stats div{background:#0c0f1f;border:1px solid #2a2448;border-radius:9px;padding:6px 8px;font-size:10px;color:#8b93b5;}
.tt-stats b{display:block;font:900 15px ${FONT_NUM};color:#fff;}
.tt-newrec{text-align:center;font:900 11px ${FONT_NUM};color:#1f1300;background:linear-gradient(90deg,#fde047,#fb923c);border-radius:6px;padding:3px;margin-bottom:8px;letter-spacing:1px;}
.tt-warn{font-size:10.5px;color:#fca5a5;text-align:center;margin-bottom:6px;}
.tt-okmsg{font-size:10.5px;color:#86efac;text-align:center;margin-bottom:6px;}
.tt-revive{color:#fde68a;font-size:11.5px;text-align:center;background:rgba(245,197,66,.1);border:1px dashed #a8741c;border-radius:9px;padding:7px;margin-bottom:10px;}
.tt-tip{text-align:center;font-size:10.5px;color:#7a83a8;}
`;
    document.head.appendChild(st);
  }

  function createTrapTowerGame({ container, onSaveRecord, getRecord }) {
    const AC = root.SeleneAntiCheat;
    const A = ensureAssets();
    injectStyle();

    let diff = 'adv';
    let dailyMode = false;
    let avatarStyle = null;
    let avatarImg = null;
    let avatarIsPixel = true;
    let petImg = null;
    let rng = Math.random;
    let runToken = null;
    let rafId = null;
    let lastTs = 0;
    let paused = false;
    let pauseShield = null;
    let started = false;
    let ended = false;
    let revivePrompt = false;
    let S = 3;

    let rows = new Map();
    let maxRowGenerated = -1;
    let player = null;
    let fogY = -2.2;
    let fogFreeze = 0;
    let elapsed = 0;
    let animT = 0;
    let milestoneReached = false;
    let nextMilestone = CLEAR_MILESTONE;
    let bonusScore = 0;
    const reduceMotion = root.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let shake = 0;
    let hurtFlash = 0;
    let particles = [];
    let floatTexts = [];
    let darts = [];
    let banner = null;
    let camR = 0;
    let revived = false;
    let maxCombo = 0;

    function loadAvatar() {
      const info = AC.getPlayerAvatarInfo(avatarStyle);
      avatarIsPixel = info.isPixel;
      AC.loadAvatarImage(info.uri, (img) => { avatarImg = img; });
    }

    function loadPet() {
      try {
        const D = root.SeleneDrops;
        const p = D && typeof D.getEquippedPet === 'function' ? D.getEquippedPet() : null;
        if (!p) return;
        const img = new Image();
        img.onload = () => { petImg = img; };
        img.src = D.petDataUri(p);
      } catch (_) {}
    }

    function addFloat(text, x, y, color, size) {
      if (floatTexts.length > 40) floatTexts.shift();
      floatTexts.push({ text, x, y, color: color || '#fff', life: 0.85, maxLife: 0.85, size: size || 8, vy: -26 });
    }

    function addBurst(x, y, colors, count, spd, grav) {
      const n = count || 10;
      for (let i = 0; i < n; i++) {
        if (particles.length > 220) particles.shift();
        const a = (Math.PI * 2 * i) / n + Math.random() * 0.5;
        const v = (spd || 60) * (0.4 + Math.random() * 0.8);
        particles.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (grav ? 40 : 0),
          color: Array.isArray(colors) ? colors[i % colors.length] : colors,
          life: 0.35 + Math.random() * 0.3, max: 0.65, size: Math.random() < 0.4 ? 2 : 1, grav: grav || 0,
        });
      }
    }

    function showBanner(text, sub, color) {
      banner = { text, sub: sub || '', ttl: 2.4, max: 2.4, color: color || '#fbbf24' };
    }

    function generateRow(r) {
      if (rows.has(r)) return;
      const cfg = DIFF_CFG[diff];
      const depthScale = Math.min(0.18, r * 0.0014);
      const tiles = [];
      for (let c = 0; c < COLS; c++) tiles.push({ type: 'floor', crumble: 0, broken: false, coin: false, item: null, phase: rng() * 2.6, deco: rng() < 0.2 ? Math.floor(rng() * 3) : -1 });
      const row = { r, tiles, boulders: [], ghosts: [], arrow: null };

      if (r >= 3) {
        if (r % 25 === 0) {
          // 每 25 层安全补给平台
          tiles[Math.floor(COLS / 2)].item = 'potion';
          tiles[1].coin = true;
          tiles[COLS - 2].coin = true;
        } else {
          const safeCol = Math.floor(rng() * COLS);
          for (let c = 0; c < COLS; c++) {
            if (c === safeCol) continue;
            const roll = rng();
            if (roll < 0.13) {
              tiles[c].type = 'wall';
            } else if (roll < 0.13 + cfg.trapRate + depthScale * 0.6) {
              const troll = rng();
              tiles[c].type = troll < 0.4 ? 'spike' : troll < 0.7 ? 'crumble' : 'fire';
              tiles[c].phase = rng() * cfg.spikePeriod;
            }
          }
          const openCols = tiles.map((t, i) => (t.type !== 'wall' ? i : -1)).filter((i) => i >= 0);
          if (openCols.length < 2) {
            const pick = (safeCol + 1) % COLS;
            tiles[pick].type = 'floor';
            openCols.push(pick);
          }

          const cCol = openCols[Math.floor(rng() * openCols.length)];
          if (rng() < 0.42) tiles[cCol].coin = true;
          else if (r % 20 === 0 && rng() < 0.6) tiles[cCol].item = 'hourglass';
          else if (r % 12 === 0 && rng() < 0.65) tiles[cCol].item = 'shield';
          else if (r % 16 === 0 && rng() < 0.55) tiles[cCol].item = 'potion';

          if (r >= 5 && rng() < cfg.boulderRate + depthScale * 0.5 && tiles.every((t) => t.type !== 'wall')) {
            const dir = rng() < 0.5 ? 1 : -1;
            const spd = (1.6 + rng() * 1.15 + Math.min(1.2, r * 0.008)) * (diff === 'extreme' ? 1.25 : diff === 'hard' ? 1.1 : 1);
            row.boulders.push({ x: dir > 0 ? 0.2 : COLS - 0.2, dir, spd, rot: 0 });
          }

          if (r >= 7 && rng() < cfg.ghostRate + depthScale * 0.45) {
            const spd = 1.2 + rng() * 0.9 + Math.min(0.9, r * 0.006);
            row.ghosts.push({ x: Math.floor(rng() * COLS) + 0.5, dir: rng() < 0.5 ? 1 : -1, spd });
          }

          // 箭矢机关：从墙侧周期性射出飞箭，发射前颤抖预警
          if (r >= 8 && rng() < 0.1 + depthScale * 0.4) {
            const dir = rng() < 0.5 ? 1 : -1;
            row.arrow = { dir, cd: 1.2 + rng() * 1.6, period: 2.2 + rng() * 1.2, warn: 0 };
          }
        }
      }

      rows.set(r, row);
      if (r > maxRowGenerated) maxRowGenerated = r;
    }

    function ensureRows(upTo) {
      while (maxRowGenerated < upTo) generateRow(maxRowGenerated + 1);
    }

    function computeScore() {
      const diffMult = AC.DIFFS.find((d) => d.id === diff)?.mult || 1;
      return Math.round((player.maxR * 25 + player.coins * 35 + bonusScore) * diffMult);
    }

    function resetWorld() {
      const cfg = DIFF_CFG[diff];
      rows = new Map();
      maxRowGenerated = -1;
      ensureRows(20);
      player = {
        c: 3, r: 1, hp: cfg.maxHp, maxHp: cfg.maxHp, shield: 0, invuln: 0,
        coins: 0, maxR: 1, facing: 1,
        px: 3, py: 1, hopT: 1, hopDur: 0.13, hopFromX: 3, hopFromY: 1, buffered: null,
        combo: 0, comboT: 0, dead: false,
      };
      fogY = -2.2;
      fogFreeze = 0;
      elapsed = 0;
      milestoneReached = false;
      nextMilestone = CLEAR_MILESTONE;
      bonusScore = 0;
      shake = 0; hurtFlash = 0;
      particles = []; floatTexts = []; darts = [];
      banner = null;
      camR = 0;
      revived = false;
      maxCombo = 0;
      ended = false;
      revivePrompt = false;
      paused = false;
    }

    function initGame() {
      const seedStr = dailyMode ? `${AC.getTodaySeedStr()}-traptower-${diff}` : `${Date.now()}-${Math.random()}`;
      rng = AC.createSeededRng(seedStr);
      resetWorld();
      if (pauseShield) pauseShield.setPaused(false);
      started = true;
      runToken = AC.startRun('trap-tower', { diff, daily: dailyMode });
      lastTs = performance.now();
      showBanner('幽暗古塔 · 第 1 层', '50 层通关线 · 连击攀登有加成', '#c084fc');
      hideOverlay();
    }

    // 世界高度向上为正。共用连续的相机坐标，跨层时不反向取小数部分。
    const rowTop = r => Math.round((VIEW_ROWS - 1 - r + camR) * CELL * S) / S;
    function cellXY(c, r) {
      return { x: Math.round((c + .5) * CELL), y: rowTop(r) + CELL / 2 };
    }

    function hurtPlayer(reason) {
      if (player.invuln > 0 || ended || revivePrompt || player.dead) return;
      const pos = cellXY(player.px, player.py);
      player.combo = 0; player.comboT = 0;
      if (player.shield > 0) {
        player.shield -= 1;
        player.invuln = 1.1;
        shake = Math.max(shake, 4);
        addBurst(pos.x, pos.y, ['#38bdf8', '#a8e6ff', '#ffffff'], 12, 70);
        addFloat('🛡️ 护盾抵挡!', pos.x, pos.y - 14, '#7dd3fc', 8);
        return;
      }
      player.hp -= 1;
      player.invuln = 1.25;
      shake = Math.max(shake, 7);
      hurtFlash = 0.35;
      addBurst(pos.x, pos.y, ['#f43f5e', '#fecdd3', '#9f1239'], 14, 85, 60);
      addFloat('-1 HP', pos.x, pos.y - 14, '#ff4d6d', 10);
      if (player.hp <= 0) {
        if (!revived && player.coins >= REVIVE_COST) {
          openRevive(reason);
        } else {
          player.dead = true;
          addBurst(pos.x, pos.y, ['#ffffff', '#fb7185', '#c084fc'], 24, 120, 80);
          shake = 9;
          finishGame(milestoneReached, reason || '生命耗尽');
        }
      }
    }

    function openRevive(reason) {
      revivePrompt = true;
      const ov = container.querySelector('#ttOverlay');
      ov.style.display = 'flex';
      ov.innerHTML = `
        <div class="tt-panel">
          <div class="tt-res lose">💀 生命耗尽</div>
          <div class="tt-reason">${reason || '倒在机关之下'} · 第 ${player.maxR} 层</div>
          <div class="tt-revive">🪙 消耗 <b>${REVIVE_COST}</b> 金币原地复活（回 2 HP、毒雾退散、短暂无敌）<br>本局仅限一次 · 当前金币 <b>${player.coins}</b></div>
          <button class="tt-go" id="ttReviveBtn">✨ 金币复活</button>
          <button class="tt-go alt" id="ttGiveUpBtn">放弃并结算</button>
        </div>`;
      ov.querySelector('#ttReviveBtn').onclick = () => {
        revived = true;
        revivePrompt = false;
        player.coins -= REVIVE_COST;
        player.hp = Math.min(2, player.maxHp);
        player.invuln = 2.5;
        fogY = Math.min(fogY, player.r - 5);
        const pos = cellXY(player.px, player.py);
        addBurst(pos.x, pos.y, ['#fde047', '#fff7c2', '#f59e0b'], 26, 110);
        showBanner('✨ 金币复活！', '毒雾退散 · 继续攀登', '#fde047');
        hideOverlay();
        lastTs = performance.now();
      };
      ov.querySelector('#ttGiveUpBtn').onclick = () => {
        revivePrompt = false;
        player.dead = true;
        finishGame(milestoneReached, reason || '生命耗尽');
      };
    }

    function movePlayer(dc, dr) {
      if (!started || ended || paused || revivePrompt) return;
      AC.recordAction(runToken);
      // 跳跃动画进行中：缓冲下一步输入（快速连攀手感）
      if (player.hopT < 1) {
        if (player.hopT > 0.45) player.buffered = { dc, dr };
        return;
      }
      doMove(dc, dr);
    }

    function doMove(dc, dr) {
      const nc = player.c + dc;
      const nr = player.r + dr;
      if (dc !== 0) player.facing = dc > 0 ? 1 : -1;
      if (nc < 0 || nc >= COLS || nr < 0) return;
      ensureRows(nr + 15);
      const row = rows.get(nr);
      if (!row) return;
      const tile = row.tiles[nc];
      if (tile.type === 'wall' || tile.broken) {
        // 撞墙反馈
        const pos = cellXY(player.px, player.py);
        addBurst(pos.x + dc * 10, pos.y, ['#8a78cc', '#4a3d7d'], 4, 40);
        return;
      }

      player.hopFromX = player.px;
      player.hopFromY = player.py;
      player.c = nc;
      player.r = nr;
      player.hopT = 0;

      // 连击：窗口内连续成功移动
      if (player.comboT > 0) player.combo += 1;
      else player.combo = 1;
      player.comboT = 1.05;
      if (player.combo > maxCombo) maxCombo = player.combo;

      const prevBiomeIdx = Math.floor(player.maxR / 35);
      if (nr > player.maxR) {
        player.maxR = nr;
        if (player.combo >= 3) {
          const cb = player.combo * 3;
          bonusScore += cb;
          if (player.combo % 5 === 0) {
            const pos = cellXY(player.px, player.py);
            addFloat(`连击x${player.combo} +${cb}`, pos.x, pos.y - 18, '#fde047', 9);
            addBurst(pos.x, pos.y, ['#fde047', '#fb923c'], 10, 80);
          }
        }
        const newBiomeIdx = Math.floor(player.maxR / 35);
        if (newBiomeIdx > prevBiomeIdx) {
          const b = getBiome(player.maxR);
          showBanner(`✨ 进入 ${b.name}`, `第 ${player.maxR} 层 · 陷阱密度提升`, b.color);
        }
        if (player.maxR >= nextMilestone) {
          const reached = nextMilestone;
          bonusScore += reached === CLEAR_MILESTONE ? 600 : 450;
          const pos = cellXY(player.px, player.py);
          if (reached === CLEAR_MILESTONE) {
            milestoneReached = true;
            showBanner('🏆 突破 50 层通关线！', '+600 分 · 已解锁高难盲盒 · 继续冲刺无尽高塔', '#fde047');
          } else {
            showBanner(`🔥 突破 ${reached} 层里程碑！`, '+450 分 · 无尽纪录刷新中', '#fb923c');
          }
          addBurst(pos.x, pos.y, ['#fde047', '#fff7c2', '#fb923c'], 24, 110);
          nextMilestone += 50;
        }
      }

      const pos = cellXY(player.px, player.py);
      if (tile.coin) {
        tile.coin = false;
        player.coins += 1;
        addBurst(pos.x, pos.y, ['#fcd34d', '#f59e0b', '#fff7c2'], 8, 60);
        addFloat('+35', pos.x, pos.y - 12, '#fde047', 8);
      }
      if (tile.item === 'shield') {
        tile.item = null;
        player.shield = Math.min(2, player.shield + 1);
        addBurst(pos.x, pos.y, ['#38bdf8', '#a8e6ff'], 12, 70);
        addFloat('🛡️ 护盾+1', pos.x, pos.y - 12, '#7dd3fc', 8);
      } else if (tile.item === 'potion') {
        tile.item = null;
        if (player.hp < player.maxHp) {
          player.hp += 1;
          addFloat('❤️ +1 HP', pos.x, pos.y - 12, '#4ade80', 9);
        } else {
          bonusScore += 120;
          addFloat('✨ 满血+120', pos.x, pos.y - 12, '#4ade80', 8);
        }
        addBurst(pos.x, pos.y, ['#4ade80', '#bbf7d0'], 12, 70);
      } else if (tile.item === 'hourglass') {
        tile.item = null;
        fogFreeze = 6;
        addBurst(pos.x, pos.y, ['#ffd84a', '#fff0b0'], 14, 80);
        addFloat('⏳ 毒雾冻结 6s', pos.x, pos.y - 12, '#ffd84a', 9);
      }
    }

    function finishGame(won, reason) {
      if (ended) return;
      ended = true;
      const finalScore = computeScore();
      const check = AC.finishRun(runToken, {
        won,
        score: finalScore,
        minSeconds: won ? 16 : 2,
        minActions: won ? 35 : 2,
        maxScorePerSec: 320,
      });

      const rec = getRecord() || {};
      const bestFloor = Math.max(rec.bestFloor || 0, player.maxR);
      const bestScore = Math.max(rec.bestScore || 0, check.valid ? finalScore : 0);
      const newRecord = check.valid && finalScore > (rec.bestScore || 0);
      const diffRank = { adv: 1, hard: 2, extreme: 3 };
      const clearedHard = won && (diff === 'hard' || diff === 'extreme');
      if (check.valid) {
        onSaveRecord({
          bestFloor,
          bestScore,
          clears: (rec.clears || 0) + (won ? 1 : 0),
          highestDiff: won && (diffRank[diff] > (diffRank[rec.highestDiff] || 0)) ? diff : (rec.highestDiff || ''),
          clearedNew: clearedHard,
          lastDiff: diff,
          score: finalScore,
          maxCombo: Math.max(rec.maxCombo || 0, maxCombo),
        });
      }

      const ov = container.querySelector('#ttOverlay');
      ov.style.display = 'flex';
      ov.innerHTML = `
        <div class="tt-panel">
          <div class="tt-res ${won ? 'win' : 'lose'}">${won ? `🏆 登顶 ${player.maxR} 层！` : '💀 坠入毒雾'}</div>
          <div class="tt-reason">${won ? `已突破 50 层通关线（终止：${reason}）` : reason}</div>
          ${newRecord ? '<div class="tt-newrec">★ NEW RECORD ★</div>' : ''}
          <div class="tt-stats">
            <div>最高抵达<b style="color:#c084fc">${player.maxR} 层</b></div>
            <div>最终得分<b style="color:#fde047">${finalScore}</b></div>
            <div>收集金币<b style="color:#fbbf24">${player.coins} 枚</b></div>
            <div>最高连击<b style="color:#7dd3fc">x${maxCombo}</b></div>
          </div>
          ${!check.valid ? `<div class="tt-warn">⚠️ ${check.reason}</div>` : ''}
          ${clearedHard && check.valid ? '<div class="tt-okmsg">🎁 高难 50+ 层通关已触发盲盒奖励！</div>' : ''}
          <div style="font-size:10px;color:#7a83a8;text-align:center;margin-bottom:8px">历史最佳 ${bestFloor} 层 · ${bestScore} 分 · 耗时 ${Math.round(elapsed)}s</div>
          <button class="tt-go" id="ttRestartBtn">↻ 再次攀登</button>
        </div>`;
      ov.querySelector('#ttRestartBtn').onclick = initGame;
    }

    function hideOverlay() {
      const ov = container.querySelector('#ttOverlay');
      if (ov) { ov.style.display = 'none'; ov.innerHTML = ''; }
    }

    function showStart() {
      started = false;
      ended = false;
      revivePrompt = false;
      resetWorld();
      const rec = getRecord() || {};
      const ov = container.querySelector('#ttOverlay');
      ov.style.display = 'flex';
      const dLabel = (AC.DIFFS.find((d) => d.id === diff) || {}).label || '';
      const towerSvg = `<svg width="72" height="72" viewBox="0 0 72 72"><rect x="22" y="26" width="28" height="40" fill="#4a3d7d" stroke="#1c1636" stroke-width="3"/><rect x="18" y="18" width="36" height="10" fill="#6b5aa8" stroke="#1c1636" stroke-width="3"/><rect x="26" y="6" width="20" height="14" fill="#6b5aa8" stroke="#1c1636" stroke-width="3"/><rect x="31" y="32" width="10" height="12" fill="#ffd84a" stroke="#1c1636" stroke-width="2"/><rect x="31" y="52" width="10" height="14" fill="#241f3e" stroke="#1c1636" stroke-width="2"/><rect x="8" y="44" width="6" height="8" fill="#e879f9" opacity=".8"/><rect x="58" y="36" width="5" height="7" fill="#e879f9" opacity=".6"/></svg>`;
      ov.innerHTML = `
        <div class="tt-panel">
          <div class="tt-title">无尽陷阱塔</div>
          <div class="tt-sub">TRAP TOWER · ${dLabel}${dailyMode ? ' · 每日挑战' : ''}</div>
          <div class="tt-tower">${towerSvg}</div>
          <div class="tt-how">
            <div>🕹 <span><b>滑动或点击</b>跳跃，也可用方向键或 WASD</span></div>
            <div>⚙️ <span>躲避<b>地刺·火焰·飞箭·滚石·幽灵</b>与脆裂石板</span></div>
            <div>🔥 <span>快速连续攀登积攒<b>连击</b>，每 5 连击送分数</span></div>
            <div>🪙 <span>金币 ≥ ${REVIVE_COST} 时坠亡可<b>复活一次</b> · ⏳ 沙漏冻结毒雾</span></div>
          </div>
          <div class="tt-best">
            <div>最高层数<b>${rec.bestFloor || 0}</b></div>
            <div>最高得分<b>${rec.bestScore || 0}</b></div>
            <div>通关次数<b>${rec.clears || 0}</b></div>
          </div>
          <button class="tt-go" id="ttStartBtn">▶ 开始攀登</button>
        </div>`;
      ov.querySelector('#ttStartBtn').onclick = initGame;
    }

    // ---------- 主循环 ----------
    function step(dt) {
      if (!started || ended || paused || revivePrompt) return;
      elapsed += dt;
      const cfg = DIFF_CFG[diff];
      if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
      if (fogFreeze > 0) fogFreeze = Math.max(0, fogFreeze - dt);
      if (shake > 0) shake = Math.max(0, shake - dt * 26);
      if (hurtFlash > 0) hurtFlash = Math.max(0, hurtFlash - dt);
      if (player.comboT > 0) {
        player.comboT -= dt;
        if (player.comboT <= 0) player.combo = 0;
      }
      if (banner) { banner.ttl -= dt; if (banner.ttl <= 0) banner = null; }

      // 跳跃补间
      if (player.hopT < 1) {
        player.hopT = Math.min(1, player.hopT + dt / player.hopDur);
        const t = player.hopT;
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        player.px = player.hopFromX + (player.c - player.hopFromX) * e;
        player.py = player.hopFromY + (player.r - player.hopFromY) * e;
        if (player.hopT >= 1 && player.buffered) {
          const b = player.buffered;
          player.buffered = null;
          doMove(b.dc, b.dr);
        }
      } else {
        player.px = player.c;
        player.py = player.r;
      }

      // 相机平滑跟随
      const targetCam = Math.max(0, player.py - 2.2);
      camR += (targetCam - camR) * (1 - Math.exp(-dt * 8));

      // 毒雾上升
      if (fogFreeze <= 0) {
        const fogBoost = 1 + Math.min(0.85, player.maxR * 0.008);
        fogY += cfg.fogSpeed * fogBoost * dt;
      }
      if (player.r - fogY > 7.2) fogY = player.r - 7.2;

      if (player.py <= fogY + 0.12) {
        finishGame(milestoneReached, '被上升的腐化毒雾吞没');
        return;
      }

      // 站立格机关
      const curRow = rows.get(player.r);
      if (curRow && player.hopT >= 1) {
        const tile = curRow.tiles[player.c];
        if (tile.type === 'crumble' && !tile.broken) {
          tile.crumble += dt;
          if (tile.crumble >= 0.72) {
            tile.broken = true;
            const pos = cellXY(player.c, player.r);
            addBurst(pos.x, pos.y, ['#92400e', '#d97706', '#451a03'], 16, 90, 160);
            hurtPlayer('踩塌了脆裂石板');
          }
        }
        if (tile.type === 'spike') {
          const ph = (elapsed + (tile.phase || 0)) % cfg.spikePeriod;
          if (ph < cfg.spikePeriod * 0.34) hurtPlayer('被地刺机关刺中');
        }
        if (tile.type === 'fire') {
          const ph = (elapsed + (tile.phase || 0)) % 2.6;
          if (ph > 2.0) hurtPlayer('被烈焰喷射烧焦');
        }
      }

      // 活动机关更新（视野附近）
      const minR = Math.max(0, Math.floor(camR) - 2);
      const maxR = Math.floor(camR) + VIEW_ROWS + 2;
      for (let r = minR; r <= maxR; r++) {
        const row = rows.get(r);
        if (!row) continue;
        for (const b of row.boulders) {
          b.x += b.dir * b.spd * dt;
          b.rot += b.dir * b.spd * dt * 3.4;
          if (b.x > COLS + 0.5) b.x = -0.5;
          if (b.x < -0.5) b.x = COLS + 0.5;
          if (Math.abs(r - player.py) < 0.5 && Math.abs(b.x - (player.px + 0.5)) < 0.46) {
            hurtPlayer('被机关滚石撞飞');
          }
        }
        for (const g of row.ghosts) {
          g.x += g.dir * g.spd * dt;
          const gc = Math.floor(g.x);
          if (g.x < 0.45 || g.x > COLS - 0.45 || (row.tiles[gc] && row.tiles[gc].type === 'wall')) {
            g.dir *= -1;
            g.x = Math.max(0.45, Math.min(COLS - 0.45, g.x));
          }
          if (Math.abs(r - player.py) < 0.5 && Math.abs(g.x - (player.px + 0.5)) < 0.46) {
            hurtPlayer('被巡逻幽灵触碰');
          }
        }
        if (row.arrow) {
          const ar = row.arrow;
          if (ar.warn > 0) {
            ar.warn -= dt;
            if (ar.warn <= 0 && darts.length < 24) {
              darts.push({ r, x: ar.dir > 0 ? -0.3 : COLS + 0.3, vx: ar.dir * 5.5 });
            }
          } else {
            ar.cd -= dt;
            if (ar.cd <= 0) {
              ar.cd = ar.period;
              ar.warn = 0.45;
            }
          }
        }
      }

      // 飞箭
      for (let i = darts.length - 1; i >= 0; i--) {
        const d = darts[i];
        d.x += d.vx * dt;
        if (d.x < -1 || d.x > COLS + 1) { darts.splice(i, 1); continue; }
        const row = rows.get(d.r);
        const dc = Math.floor(d.x);
        if (row && row.tiles[dc] && row.tiles[dc].type === 'wall') {
          addBurst(d.x * CELL, cellXY(0, d.r).y, ['#c8ccd4', '#8a5a2a'], 5, 50);
          darts.splice(i, 1);
          continue;
        }
        if (Math.abs(d.r - player.py) < 0.5 && Math.abs(d.x - (player.px + 0.5)) < 0.4) {
          darts.splice(i, 1);
          hurtPlayer('被暗箭射中');
        }
      }

      // 粒子与飘字
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vy += p.grav * dt;
        p.vx *= 0.95;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = floatTexts.length - 1; i >= 0; i--) {
        const f = floatTexts[i];
        f.y += f.vy * dt;
        f.life -= dt;
        if (f.life <= 0) floatTexts.splice(i, 1);
      }
    }

    // ---------- 渲染 ----------
    let ctx = null;
    const canvasEl = () => container.querySelector('#ttCanvas');

    function blit(spr, x, y, flip, flash) {
      const img = flash ? spr.f : spr.c;
      x = Math.round(x); y = Math.round(y);
      if (flip) {
        ctx.save(); ctx.translate(x + spr.w, y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0); ctx.restore();
      } else ctx.drawImage(img, x, y);
    }

    function glowAt(img, x, y, size, alpha) {
      ctx.globalAlpha = alpha == null ? 1 : alpha;
      ctx.drawImage(img, x - size / 2, y - size / 2, size, size);
      ctx.globalAlpha = 1;
    }

    function txt(s, x, y, size, color, align, font, stroke) {
      ctx.font = `900 ${size}px ${font || FONT_NUM}`;
      ctx.textAlign = align || 'left';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = stroke || Math.max(1.6, size / 3.6);
      ctx.strokeStyle = '#0a0612';
      ctx.strokeText(s, x, y);
      ctx.fillStyle = color;
      ctx.fillText(s, x, y);
    }

    function shadow(x, y, w) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y), w, Math.max(1.5, w * 0.32), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    function render() {
      const canvas = canvasEl();
      if (!canvas) return;
      if (!ctx) ctx = canvas.getContext('2d');
      ctx.setTransform(S, 0, 0, S, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.save();
      if (shake > 0.3 && !reduceMotion) ctx.translate(Math.sin(animT * 50) * shake * .18, 0);

      const biome = getBiome(player.maxR);
      const biomeAssets = A.biomes[BIOMES.indexOf(biome)];
      const cfg = DIFF_CFG[diff];
      const baseR = Math.floor(camR);

      ctx.fillStyle = biome.floorLo;
      ctx.fillRect(0, 0, VW, VH);

      for (let vy = 0; vy < VIEW_ROWS + 1; vy++) {
        const r = baseR + (VIEW_ROWS - vy);
        const row = rows.get(r);
        const y = rowTop(r);
        if (y > VH || y < -CELL) continue;
        const rowBiomeAssets = A.biomes[Math.floor(Math.max(0, r) / 35) % BIOMES.length];
        const rb = rowBiomeAssets.def;
        const isMilestoneRow = r > 0 && r % 50 === 0;

        for (let c = 0; c < COLS; c++) {
          const x = c * CELL;
          const tile = row ? row.tiles[c] : null;
          if (!tile) {
            ctx.drawImage(rowBiomeAssets.floors[0], x, y);
            continue;
          }

          if (tile.type === 'wall') {
            const wv = hash2(c, r) % 3;
            ctx.drawImage(rowBiomeAssets.walls.tiles[wv], x, y);
            const below = row && rows.get(r - 1);
            const belowOpen = below && below.tiles[c].type !== 'wall';
            if (belowOpen) ctx.drawImage(rowBiomeAssets.walls.cap, x, y + CELL - 4);
            continue;
          }

          if (tile.broken) {
            ctx.fillStyle = '#07060d';
            ctx.fillRect(x, y, CELL, CELL);
            ctx.fillStyle = '#1e1b2e';
            ctx.fillRect(x + 3, y + 3, 5, 3);
            ctx.fillRect(x + CELL - 9, y + CELL - 6, 6, 3);
            continue;
          }

          const fv = hash2(c * 3 + 1, r * 7 + 2) % 4;
          ctx.drawImage(rowBiomeAssets.floors[fv], x, y);

          // 里程碑金边
          if (isMilestoneRow) {
            ctx.fillStyle = 'rgba(250,204,21,0.18)';
            ctx.fillRect(x, y, CELL, CELL);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(x, y, CELL, 2);
          }

          // 地刺
          if (tile.type === 'spike') {
            const ph = (elapsed + (tile.phase || 0)) % cfg.spikePeriod;
            const active = ph < cfg.spikePeriod * 0.34;
            const warn = !active && ph > cfg.spikePeriod * 0.78;
            ctx.drawImage(A.spikes[active ? 2 : warn ? 1 : 0], x, y);
            if (warn) {
              ctx.strokeStyle = `rgba(245,158,11,${0.5 + Math.sin(animT * 20) * 0.3})`;
              ctx.lineWidth = 1;
              ctx.strokeRect(x + 2.5, y + 2.5, CELL - 5, CELL - 5);
            }
          }

          // 脆裂石板
          if (tile.type === 'crumble') {
            const ratio = Math.min(1, tile.crumble / 0.72);
            const shakeX = ratio > 0.1 ? Math.round(Math.sin(animT * 40) * ratio * 1.5) : 0;
            ctx.fillStyle = '#4a2a10';
            ctx.fillRect(x + 2 + shakeX, y + 2, CELL - 4, CELL - 4);
            ctx.fillStyle = '#7a4a1c';
            ctx.fillRect(x + 3 + shakeX, y + 3, CELL - 6, CELL - 7);
            ctx.fillStyle = '#9a5f28';
            ctx.fillRect(x + 3 + shakeX, y + 3, CELL - 6, 2);
            ctx.fillStyle = '#2a1608';
            ctx.fillRect(x + 8 + shakeX, y + 8, 8, 1);
            ctx.fillRect(x + 14 + shakeX, y + 9, 1, 8);
            ctx.fillRect(x + 15 + shakeX, y + 16, 7, 1);
            if (ratio > 0) {
              ctx.fillStyle = '#fef08a';
              ctx.fillRect(x + 3, y + CELL - 4, Math.round((CELL - 6) * (1 - ratio)), 2);
            }
          }

          // 火焰陷阱
          if (tile.type === 'fire') {
            const ph = (elapsed + (tile.phase || 0)) % 2.6;
            ctx.drawImage(A.fire.base, x, y);
            if (ph > 2.0) {
              const fr = A.fire.flames[Math.floor(animT * 12 + tile.phase * 10) % 3];
              ctx.drawImage(fr, x, y - 4);
              ctx.imageSmoothingEnabled = true;
              glowAt(A.glow.warm, x + CELL / 2, y + CELL / 2 - 4, CELL * 2, 0.5);
              ctx.imageSmoothingEnabled = false;
            } else if (ph > 1.7) {
              // 预警：喷口泛红闪烁
              ctx.fillStyle = `rgba(255,120,40,${0.25 + Math.sin(animT * 24) * 0.2})`;
              ctx.fillRect(x + 4, y + CELL - 9, CELL - 8, 6);
              ctx.imageSmoothingEnabled = true;
              glowAt(A.glow.warm, x + CELL / 2, y + CELL - 5, CELL, 0.5);
              ctx.imageSmoothingEnabled = false;
            }
          }

          // 地面装饰
          if (tile.deco >= 0) {
            const propName = rb.props[hash2(c + 11, r + 7) % rb.props.length];
            const spr = A.spr[propName] ? A.spr[propName][0] : null;
            if (spr) {
              const hx = hash2(c * 5, r * 3);
              blit(spr, x + 4 + (hx % 12), y + 5 + ((hx >> 5) % 10), (hx >> 9) & 1);
            }
          }

          // 金币
          if (tile.coin) {
            const frame = A.coin[Math.floor(animT * 10 + (c + r) * 0.7) % 6];
            const bob = Math.round(Math.sin(animT * 4 + c * 1.3 + r) * 1);
            ctx.imageSmoothingEnabled = true;
            glowAt(A.glow.gold, x + CELL / 2, y + CELL / 2, CELL * 0.9, 0.35 + Math.sin(animT * 5 + c) * 0.1);
            ctx.imageSmoothingEnabled = false;
            blit(frame, x + CELL / 2 - 6, y + CELL / 2 - 6 + bob);
          }

          // 道具
          if (tile.item) {
            const spr = tile.item === 'shield' ? A.spr.shieldItem[0] : tile.item === 'hourglass' ? A.spr.hourglass[0] : A.spr.potion[0];
            const bob = Math.round(Math.sin(animT * 4 + c) * 1.5);
            ctx.imageSmoothingEnabled = true;
            glowAt(tile.item === 'shield' ? A.glow.cyan : tile.item === 'hourglass' ? A.glow.gold : A.glow.green, x + CELL / 2, y + CELL / 2, CELL * 1.1, 0.4 + Math.sin(animT * 5) * 0.12);
            ctx.imageSmoothingEnabled = false;
            shadow(x + CELL / 2, y + CELL - 5, 6);
            blit(spr, x + CELL / 2 - spr.w / 2, y + CELL / 2 - spr.h / 2 + bob - 1);
          }
        }

        // 箭矢发射口（该层左右边缘）与预警
        if (row && row.arrow) {
          const ar = row.arrow;
          const lx = ar.dir > 0 ? 0 : VW - 5;
          ctx.fillStyle = '#2a2440';
          ctx.fillRect(lx, y + CELL / 2 - 4, 5, 8);
          ctx.fillStyle = ar.warn > 0 ? (Math.floor(animT * 16) % 2 ? '#ff4d6d' : '#fecdd3') : '#4a4462';
          ctx.fillRect(lx + (ar.dir > 0 ? 3 : 0), y + CELL / 2 - 2, 2, 4);
          if (ar.warn > 0) {
            // 预警虚线轨迹
            ctx.fillStyle = `rgba(255,80,100,${0.25 + Math.sin(animT * 26) * 0.15})`;
            for (let dx = ar.dir > 0 ? 8 : VW - 12; ar.dir > 0 ? dx < VW - 6 : dx > 6; dx += ar.dir * 10) {
              ctx.fillRect(dx, y + CELL / 2 - 1, 4, 2);
            }
          }
        }

        // 滚石与幽灵
        if (row) {
          for (const b of row.boulders) {
            const bx = b.x * CELL;
            const fr = A.boulder[Math.floor(Math.abs(b.rot) * 1.2) % 8];
            shadow(bx, y + CELL - 4, 9);
            ctx.drawImage(fr, Math.round(bx - 12), Math.round(y + CELL / 2 - 12 + Math.abs(Math.sin(b.rot)) * 1));
          }
          for (const g of row.ghosts) {
            const gx = g.x * CELL;
            const bob = Math.round(Math.sin(animT * 5 + gx * 0.1) * 2);
            const spr = A.spr.ghost[Math.floor(animT * 4 + g.x) % 2];
            ctx.imageSmoothingEnabled = true;
            glowAt(A.glow.ice, gx, y + CELL / 2 + bob, CELL * 1.3, 0.3);
            ctx.imageSmoothingEnabled = false;
            ctx.globalAlpha = 0.92;
            blit(spr, gx - spr.w / 2, y + CELL / 2 - spr.h / 2 + bob, g.dir < 0);
            ctx.globalAlpha = 1;
          }
        }

        // 飞箭
        for (const d of darts) {
          if (d.r !== r) continue;
          const spr = A.spr.dart[0];
          blit(spr, d.x * CELL - spr.w / 2, y + CELL / 2 - 2, d.vx < 0);
        }

        // 楼层标尺
        if (r > 0 && (r % 5 === 0 || isMilestoneRow)) {
          txt(isMilestoneRow ? `★${r}F` : `${r}F`, 3, y + 6, isMilestoneRow ? 7 : 6, isMilestoneRow ? '#fde047' : 'rgba(203,213,225,0.5)', 'left', FONT_NUM, 1.5);
        }
      }

      // 火炬光晕（墙两侧壁灯，按主题色）
      ctx.imageSmoothingEnabled = true;
      for (let r = baseR - baseR % 2; r <= baseR + VIEW_ROWS + 2; r += 2) {
        const fl = 0.5 + Math.sin(animT * 7 + r * 1.7) * 0.15;
        glowAt(A.glow.warm, 3, rowTop(r) + 10, 30, fl * 0.5);
        glowAt(A.glow.warm, VW - 3, rowTop(r) - 6, 30, fl * 0.5);
      }
      ctx.imageSmoothingEnabled = false;

      // 玩家（跳跃补间 + 压扁拉伸）
      const ppos = cellXY(player.px, player.py);
      const hopK = player.hopT < 1 ? Math.sin(player.hopT * Math.PI) : 0;
      const blink = player.invuln > 0 && Math.floor(animT * 16) % 2 === 0;
      shadow(ppos.x, ppos.y + 10, 8 * (1 - hopK * 0.3));
      if (player.shield > 0) {
        ctx.imageSmoothingEnabled = true;
        glowAt(A.glow.cyan, ppos.x, ppos.y, 34, 0.35 + Math.sin(animT * 5) * 0.1);
        ctx.imageSmoothingEnabled = false;
        ctx.strokeStyle = `rgba(125,211,252,${0.7 + Math.sin(animT * 6) * 0.25})`;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(ppos.x, ppos.y, 13, 0, Math.PI * 2); ctx.stroke();
      }
      if (petImg) {
        const petX = ppos.x - player.facing * 13;
        const petY = ppos.y + 6 + Math.sin(animT * 8) * 1;
        shadow(petX, petY + 5, 4);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(petImg, Math.round(petX - 6), Math.round(petY - 7), 12, 12);
        ctx.imageSmoothingEnabled = false;
      }
      if (!blink && !player.dead) {
        const sqX = 1 + hopK * 0.12;
        const sqY = 1 - hopK * 0.08;
        const w = 20 * sqX;
        const h = 20 * sqY;
        if (avatarImg) {
          ctx.imageSmoothingEnabled = !avatarIsPixel;
          ctx.save();
          ctx.translate(Math.round(ppos.x), Math.round(ppos.y + 10 - hopK * 3));
          if (player.facing < 0) ctx.scale(-1, 1);
          ctx.drawImage(avatarImg, -w / 2, -h, w, h);
          ctx.restore();
          ctx.imageSmoothingEnabled = false;
        } else {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(ppos.x - 6, ppos.y - 8 - hopK * 3, 12, 16);
        }
      }

      // 毒雾
      const fogScreenY = rowTop(fogY) + CELL;
      if (fogScreenY < VH) {
        const fy = Math.max(0, fogScreenY);
        const grad = ctx.createLinearGradient(0, fy, 0, VH);
        grad.addColorStop(0, biome.fogA);
        grad.addColorStop(1, biome.fogB);
        ctx.fillStyle = grad;
        ctx.fillRect(0, fy, VW, VH - fy);
        // 双层像素波浪顶边
        for (let layer = 0; layer < 2; layer++) {
          ctx.fillStyle = layer === 0 ? biome.fogEdge : biome.fogB;
          ctx.globalAlpha = layer === 0 ? 0.95 : 0.8;
          for (let wx = 0; wx < VW; wx += 6) {
            const wh = Math.round(Math.sin(animT * (4 + layer * 1.5) + wx * (0.16 - layer * 0.04) + layer * 2) * (2.5 - layer));
            ctx.fillRect(wx, fy - 2 + wh + layer * 3, 6, 4);
          }
          ctx.globalAlpha = 1;
        }
        // 雾中气泡
        for (let i = 0; i < 8; i++) {
          const bx = (hash2(i, 7) % VW);
          const by = fy + 8 + ((animT * 14 + i * 23) % Math.max(10, VH - fy));
          if (by > VH) continue;
          ctx.fillStyle = `rgba(255,255,255,${0.12 + (i % 3) * 0.05})`;
          ctx.fillRect(bx, Math.round(VH - (by - fy)), 1 + (i % 2), 1 + (i % 2));
        }
        if (fogFreeze > 0) {
          ctx.fillStyle = 'rgba(160,230,255,0.9)';
          for (let wx = 2; wx < VW; wx += 12) ctx.fillRect(wx, fy - 4, 2, 2);
        }
      }

      // 粒子与飘字
      for (const p of particles) {
        ctx.globalAlpha = Math.min(1, (p.life / p.max) * 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
      }
      ctx.globalAlpha = 1;
      for (const f of floatTexts) {
        const a = Math.max(0, f.life / f.maxLife);
        ctx.globalAlpha = Math.min(1, a * 1.8);
        txt(f.text, f.x, f.y, f.size, f.color, 'center', /[\u4e00-\u9fa5]/.test(f.text) ? FONT_CN : FONT_NUM);
      }
      ctx.globalAlpha = 1;

      // 暗角
      ctx.restore();
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (!render.vig || render.vigS !== S) {
        render.vigS = S;
        const c = document.createElement('canvas');
        c.width = VW * S; c.height = VH * S;
        const g = c.getContext('2d');
        const rg = g.createRadialGradient(VW * S / 2, VH * S / 2, VW * S * 0.35, VW * S / 2, VH * S / 2, VH * S * 0.7);
        rg.addColorStop(0, 'rgba(0,0,0,0)');
        rg.addColorStop(1, 'rgba(6,3,14,0.5)');
        g.fillStyle = rg; g.fillRect(0, 0, VW * S, VH * S);
        render.vig = c;
      }
      ctx.drawImage(render.vig, 0, 0);
      ctx.restore();
      ctx.setTransform(S, 0, 0, S, 0, 0);

      if (hurtFlash > 0) {
        ctx.fillStyle = `rgba(255,30,60,${hurtFlash * 0.55})`;
        ctx.fillRect(0, 0, VW, 3); ctx.fillRect(0, VH - 3, VW, 3); ctx.fillRect(0, 0, 3, VH); ctx.fillRect(VW - 3, 0, 3, VH);
      }

      if (started) drawHud(biome);

      // 横幅
      if (banner) {
        const a = Math.min(1, banner.ttl * 2, (banner.max - banner.ttl) * 4);
        ctx.globalAlpha = Math.max(0, a);
        const y = 58;
        ctx.fillStyle = 'rgba(8,6,18,0.85)';
        ctx.fillRect(8, y - 12, VW - 16, banner.sub ? 28 : 18);
        ctx.fillStyle = banner.color;
        ctx.fillRect(8, y - 12, VW - 16, 2);
        ctx.fillRect(8, y + (banner.sub ? 14 : 4), VW - 16, 1);
        txt(banner.text, VW / 2, y - 3, 9, banner.color, 'center', FONT_CN, 2.5);
        if (banner.sub) txt(banner.sub, VW / 2, y + 8, 6, '#e2e8f0', 'center', FONT_CN, 1.8);
        ctx.globalAlpha = 1;
      }

      // 连击提示
      if (started && player.combo >= 3 && !ended) {
        const pulse = 1 + Math.sin(animT * 10) * 0.08;
        txt(`COMBO x${player.combo}`, VW - 6, 26, 8 * pulse, '#fde047', 'right', FONT_NUM, 2);
        const cw = 30;
        ctx.fillStyle = 'rgba(8,6,18,0.6)';
        ctx.fillRect(VW - 6 - cw, 31, cw, 2);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(VW - 6 - cw, 31, Math.round(cw * (player.comboT / 1.05)), 2);
      }
    }

    function drawHud(biome) {
      ctx.fillStyle = 'rgba(6,8,18,0.82)';
      ctx.fillRect(0, 0, VW, 15);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(0, 14, VW, 1);
      // 楼层
      txt(`${player.maxR}`, 4, 8, 10, '#ffffff', 'left', FONT_NUM, 2.5);
      txt('F', 4 + ctx.measureText(`${player.maxR}`).width + 3, 9, 6, biome.color, 'left', FONT_NUM, 1.5);
      txt(player.maxR >= CLEAR_MILESTONE ? '∞' : `/ ${CLEAR_MILESTONE}`, 4 + ctx.measureText(`${player.maxR}`).width + 12, 9, 6, '#8b93b5', 'left', FONT_NUM, 1.5);
      // 生命
      for (let i = 0; i < player.maxHp; i++) {
        blit(i < player.hp ? A.spr.heartFull[0] : A.spr.heartEmpty[0], VW / 2 - 18 + i * 11, 3);
      }
      if (player.shield > 0) {
        const spr = A.spr.shieldItem[0];
        blit(spr, VW / 2 + 22, 3);
        if (player.shield > 1) txt('2', VW / 2 + 32, 9, 6, '#7dd3fc', 'left', FONT_NUM, 1.5);
      }
      // 金币
      blit(A.coin[0], VW - 32, 3);
      txt(String(player.coins), VW - 20, 8, 8, '#fde047', 'left', FONT_NUM, 2);
      // 毒雾逼近指示（底部条）
      const gap = player.py - fogY;
      const warnK = Math.max(0, Math.min(1, 1 - (gap - 0.5) / 3));
      if (warnK > 0.05) {
        const bw2 = 60;
        ctx.fillStyle = 'rgba(8,6,18,0.6)';
        ctx.fillRect(4, VH - 6, bw2, 4);
        ctx.fillStyle = warnK > 0.6 ? (Math.floor(animT * 8) % 2 ? '#ff4d6d' : '#f43f5e') : '#c084fc';
        ctx.fillRect(4, VH - 6, Math.round(bw2 * warnK), 4);
        txt('毒雾', 6 + bw2, VH - 4, 5, '#d8b4fe', 'left', FONT_CN, 1.2);
      }
    }

    function loop(ts) {
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      if (!paused) animT += dt;
      step(dt);
      render();
      rafId = requestAnimationFrame(loop);
    }

    // ---------- DOM ----------
    const penalty = AC.checkAbandonedRun('trap-tower');

    container.innerHTML = `
      <div class="tt-root">
        ${penalty ? `<div class="mg-run-notice">${penalty.message}</div>` : ''}
        <div class="tt-bar">
          <div class="tt-seg" id="ttDiffs">
            ${AC.DIFFS.map((d) => `<button class="tt-chip ${d.id === diff ? 'on' : ''}" data-diff="${d.id}">${d.label}</button>`).join('')}
          </div>
          <div class="tt-seg">
            <button class="tt-chip daily" id="ttDailyBtn">每日</button>
            <button class="tt-chip" id="ttStyleBtn">像素</button>
            <button class="tt-chip" id="ttPauseBtn" aria-label="暂停或继续">${window.SeleneUI.icon('pause', {size:14})}</button>
          </div>
        </div>
        <div class="tt-stage" id="ttStageWrap">
          <canvas id="ttCanvas" width="${VW * S}" height="${VH * S}"></canvas>
          <div class="tt-ov" id="ttOverlay"></div>
        </div>
        <div class="tt-tip">滑动或点击跳跃 · 连续攀登攒连击 · 50 层后无尽冲高</div>
      </div>
    `;

    const stageWrap = container.querySelector('#ttStageWrap');
    const canvas = canvasEl();
    (function fitBacking() {
      const cssW = stageWrap.clientWidth || 340;
      const dpr = root.devicePixelRatio || 1;
      S = Math.max(2, Math.min(6, Math.round((cssW * dpr) / VW)));
      canvas.width = VW * S;
      canvas.height = VH * S;
      ctx = null;
    })();

    pauseShield = AC.attachPauseShield(stageWrap, (p) => {
      paused = p;
      pauseShield.setPaused(p);
      if (!p) lastTs = performance.now();
    });

    container.querySelector('#ttPauseBtn').onclick = () => {
      if (!started || ended || revivePrompt) return;
      cancelGesture();
      paused = !paused;
      pauseShield.setPaused(paused);
      if (!paused) lastTs = performance.now();
    };

    function abandonForMenu() {
      if (started && !ended && runToken) AC.finishRun(runToken, { won: false, score: 0 });
      showStart();
    }

    container.querySelectorAll('#ttDiffs button').forEach((btn) => {
      btn.onclick = () => {
        diff = btn.dataset.diff;
        container.querySelectorAll('#ttDiffs button').forEach((b) => b.classList.toggle('on', b.dataset.diff === diff));
        abandonForMenu();
      };
    });

    const dailyBtn = container.querySelector('#ttDailyBtn');
    dailyBtn.onclick = () => {
      dailyMode = !dailyMode;
      dailyBtn.classList.toggle('on', dailyMode);
      abandonForMenu();
    };

    const styleBtn = container.querySelector('#ttStyleBtn');
    styleBtn.onclick = () => {
      avatarStyle = avatarStyle === 'pixel' ? 'vector' : 'pixel';
      styleBtn.textContent = avatarStyle === 'pixel' ? '像素' : 'Q版';
      loadAvatar();
    };

    // 屏幕向上是负 y，塔内向上是正楼层。
    const cancelGesture=root.SeleneSwipe.bind(canvas,(dy,dx)=>movePlayer(dx,dy ? -dy : 0),{
      distance:15,enabled:()=>started&&!ended&&!paused&&!revivePrompt,tap:jumpToward
    });
    function jumpToward(e){
      const rect = canvas.getBoundingClientRect();
      const cx = ((e.clientX - rect.left) / rect.width) * VW;
      const cy = ((e.clientY - rect.top) / rect.height) * VH;
      const pos = cellXY(player.px, player.py);
      const dx = cx - pos.x;
      const dy = cy - pos.y;
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dx) >= Math.abs(dy)) movePlayer(dx > 0 ? 1 : -1, 0);
      else movePlayer(0, dy < 0 ? 1 : -1);
    }

    function onKeyDown(e) {
      if (!started || ended) return;
      const k = e.key;
      if (k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); movePlayer(0, 1); }
      else if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault(); movePlayer(0, -1); }
      else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); movePlayer(-1, 0); }
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); movePlayer(1, 0); }
    }
    window.addEventListener('keydown', onKeyDown);

    function onVis() {
      if (document.hidden && started && !ended && !paused && !revivePrompt) {
        cancelGesture();
        paused = true;
        pauseShield.setPaused(true);
      }
    }
    document.addEventListener('visibilitychange', onVis);

    loadAvatar();
    loadPet();
    showStart();
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);

    return {
      destroy() {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
        cancelGesture();
        window.removeEventListener('keydown', onKeyDown);
        document.removeEventListener('visibilitychange', onVis);
        if (!ended) AC.abortRunQuiet(runToken);
      },
    };
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['trap-tower'] = {
    id: 'trap-tower',
    name: '无尽陷阱塔',
    badge: '无尽逃生',
    desc: '4大主题层无尽攀登 · 地刺/火箭/飞箭/滚石/幽灵 · 连击加成与金币复活',
    gradient: 'linear-gradient(145deg, #7c3aed, #db2777)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 21h10M8 21l1.5-11h5L16 21M7 10h10M9 10V6l3-3 3 3v4M11 15h2v2h-2z"/></svg>',
    formatStat: (rec) => (rec?.bestFloor ? `最高${rec.bestFloor}层 · ${rec.bestScore || 0}分` : '50层通关 · 无尽攀登'),
    create: createTrapTowerGame,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
