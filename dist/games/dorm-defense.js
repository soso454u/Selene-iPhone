const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){

// 宿舍防线 · 16-bit 像素猛鬼塔防（5 夜递增尸潮 + 远近多鬼种 + 无尽梦魇夜 ∞ + 4联炮阵 + 主动技）
(function (root) {
  'use strict';

  const CW = 320;
  const CH = 350;
  const CLEAR_NIGHT = 5; // 守完第 5 夜即达成通关并解锁高难盲盒，同时支持继续冲刺无尽梦魇夜 ∞

  const DIFF_CFG = {
    adv: { hpMul: 1.0, dmgMul: 1.0, spdMul: 1.0, startGold: 42, goldRateMul: 1.05 },
    hard: { hpMul: 1.32, dmgMul: 1.25, spdMul: 1.12, startGold: 36, goldRateMul: 0.96 },
    extreme: { hpMul: 1.68, dmgMul: 1.5, spdMul: 1.24, startGold: 30, goldRateMul: 0.88 },
  };

  const NIGHT_TITLES = [
    '第 1 夜 · 午夜敲门',
    '第 2 夜 · 诅咒双煞',
    '第 3 夜 · 狂暴鬼潮',
    '第 4 夜 · 血月降临',
    '第 5 夜 · 深渊宿管王',
  ];

  const ROOM_LAYOUT = [
    { id: 0, name: '101', x: 12, y: 16, w: 122, h: 140, doorX: 134, doorY: 66, doorW: 12, doorH: 40, side: 'left' },
    { id: 1, name: '102', x: 186, y: 16, w: 122, h: 140, doorX: 174, doorY: 66, doorW: 12, doorH: 40, side: 'right' },
    { id: 2, name: '201', x: 12, y: 192, w: 122, h: 140, doorX: 134, doorY: 242, doorW: 12, doorH: 40, side: 'left' },
    { id: 3, name: '202', x: 186, y: 192, w: 122, h: 140, doorX: 174, doorY: 242, doorW: 12, doorH: 40, side: 'right' },
  ];

  function getTurretSlots(r, lv) {
    const count = lv <= 0 ? 0 : lv <= 2 ? 1 : lv <= 4 ? 2 : lv <= 6 ? 3 : 4;
    const isL = r.side === 'left';
    const slots = [
      { x: isL ? r.x + r.w - 22 : r.x + 22, y: r.y + r.h - 24 },
      { x: isL ? r.x + r.w - 22 : r.x + 22, y: r.y + 34 },
      { x: isL ? r.x + r.w - 52 : r.x + 52, y: r.y + r.h - 24 },
      { x: isL ? r.x + r.w - 52 : r.x + 52, y: r.y + 78 },
    ];
    return slots.slice(0, count);
  }

  function bedCost(lv) { return Math.round(16 * Math.pow(1.7, lv - 1)); }
  function bedIncome(lv) { return Math.round(4 * Math.pow(1.6, lv - 1)); }
  function doorCost(lv) { return Math.round(16 * Math.pow(1.68, lv - 1)); }
  function doorMaxHp(lv) { return Math.round(140 * Math.pow(1.64, lv - 1)); }
  function turretCost(lv) { return lv === 0 ? 18 : Math.round(24 * Math.pow(1.7, lv)); }
  function turretShotDmg(lv) { return lv === 0 ? 0 : Math.round(8 * Math.pow(1.4, lv - 1)); }
  function frostCost(lv) { return lv === 0 ? 24 : Math.round(30 * Math.pow(1.72, lv)); }

  // ========================
  // 像素精灵：字符串点阵 → 离屏画布缓存
  // ========================
  const sprCache = new Map();
  function makeSprite(key, rows, pal) {
    if (sprCache.has(key)) return sprCache.get(key);
    const h = rows.length;
    const w = rows[0].length;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d');
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < w; x++) {
        const c = pal[row[x]];
        if (!c) continue;
        g.fillStyle = c;
        g.fillRect(x, y, 1, 1);
      }
    }
    sprCache.set(key, cv);
    return cv;
  }
  function flashSprite(srcCv) {
    const key = srcCv.__flashKey || (srcCv.__flashKey = 'F' + sprCache.size + '_' + srcCv.width + 'x' + srcCv.height);
    if (sprCache.has(key)) return sprCache.get(key);
    const cv = document.createElement('canvas');
    cv.width = srcCv.width;
    cv.height = srcCv.height;
    const g = cv.getContext('2d');
    g.drawImage(srcCv, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, cv.width, cv.height);
    sprCache.set(key, cv);
    return cv;
  }

  const GHOST_DEFS = {
    imp: {
      scale: 2, pal: { o: '#4d0a10', X: '#e0363f', x: '#b32330', k: '#ffe978' },
      eyeDy: -4, eyeDx: 5, eyeColor: '#ffe978',
      rowsA: [
        '....oooo....',
        '..ooXXXXoo..',
        '.oXXXXXXXXo.',
        'oXXXXXXXXXXo',
        'oXkXXXXXkXXo',
        'oXXXXXXXXXXo',
        'oXXXxxxxXXo'.replace('x', 'X'), // 保持 12 列
        'oXXXXXXXXXXo',
        'oXXXXXXXXXXo',
        'oXoXXoXXoXXo',
        'oXooXXoXXoXo',
        '.oo.oo.oo.oo',
      ],
      rowsB: [
        '....oooo....',
        '..ooXXXXoo..',
        '.oXXXXXXXXo.',
        'oXXXXXXXXXXo',
        'oXkXXXXXkXXo',
        'oXXXXXXXXXXo',
        'oXXXXXXXXXXo',
        'oXXXXXXXXXXo',
        'oXXXXXXXXXXo',
        'oXXoXXoXXoXo',
        'oXoXXoXXoXXo',
        '.oo.oo.oo.oo',
      ],
    },
    hunter: {
      scale: 2, pal: { K: '#e8e2d4', o: '#2b0a12', X: '#a1123a', x: '#7f0c2c', k: '#fef08a' },
      eyeDy: -4, eyeDx: 8, eyeColor: '#fef08a',
      rowsA: [
        'KK............KK',
        'KKK..........KKK',
        'KKoo........ooKK',
        '..ooXXXXXXXXoo..',
        '.oXXXXXXXXXXXXo.',
        'oXXXXXXXXXXXXXXo',
        'oXXkkXXXXXXkkXXo',
        'oXXkkXXXXXXkkXXo',
        'oXXXXXXXXXXXXXXo',
        'oXXXXkkkkkkXXXXo',
        'oXXXXkXkkXkXXXXo',
        'oXXXXXXXXXXXXXXo',
        'oXxXXXXXXXXXXxXo',
        'oXXXXXXXXXXXXXXo',
        'oXXoXXXoXXXoXXXo',
        'oXooXoooXoooXoXo',
      ],
      rowsB: [
        'KK............KK',
        'KKK..........KKK',
        'KKoo........ooKK',
        '..ooXXXXXXXXoo..',
        '.oXXXXXXXXXXXXo.',
        'oXXXXXXXXXXXXXXo',
        'oXXkkXXXXXXkkXXo',
        'oXXkkXXXXXXkkXXo',
        'oXXXXXXXXXXXXXXo',
        'oXXXXkkkkkkXXXXo',
        'oXXXXkXkkXkXXXXo',
        'oXXXXXXXXXXXXXXo',
        'oXxXXXXXXXXXXxXo',
        'oXXXXXXXXXXXXXXo',
        'oXXXoXXXoXXXoXXo',
        'oXoXoooXoooXooXo',
      ],
    },
    curser: {
      scale: 2, pal: { o: '#2e1052', X: '#7c3aed', H: '#4c1d95', k: '#fde047', B: '#e879f9', b: '#c026d3' },
      eyeDy: -5, eyeDx: 5, eyeColor: '#fde047',
      rowsA: [
        '.....oooooo.....',
        '...ooXXXXXXoo...',
        '..oXXXXXXXXXXo..',
        '.oXXHHHHHHHHXXo.',
        '.oXHHHHHHHHHHXo.',
        'oXHHkkHHHHkkHHXo',
        'oXHHHHHHHHHHHHXo',
        'oXXHHHHHHHHHHXXo',
        'oXXXXXXXXXXXXXXo',
        'oXXXXXXBBXXXXXXo',
        'oXXXXXBbBBXXXXXo'.replace('XXXXXBbBBXXXXX', 'XXXXXBbBBXXXXX'),
        'oXXXXXXBBXXXXXXo',
        'oXXXXXXXXXXXXXXo',
        'oXXXXXXXXXXXXXXo',
        'oXoXXXoXXXoXXXoX',
        'ooXoooXoooXoooXo',
      ],
      rowsB: [
        '.....oooooo.....',
        '...ooXXXXXXoo...',
        '..oXXXXXXXXXXo..',
        '.oXXHHHHHHHHXXo.',
        '.oXHHHHHHHHHHXo.',
        'oXHHkkHHHHkkHHXo',
        'oXHHHHHHHHHHHHXo',
        'oXXHHHHHHHHHHXXo',
        'oXXXXXXXXXXXXXXo',
        'oXXXXXXBBXXXXXXo',
        'oXXXXXBbBBXXXXXo',
        'oXXXXXXBBXXXXXXo',
        'oXXXXXXXXXXXXXXo',
        'oXXXXXXXXXXXXXXo',
        'oXXXoXXXoXXXoXXo',
        'oXoooXoooXoooXXo',
      ],
    },
    warden: {
      scale: 2, pal: { K: '#ffd23f', k: '#a16207', o: '#3f0713', X: '#be123c', x: '#9f1239', W: '#f8fafc', e: '#fef08a', B: '#7f1d1d', g: '#fbbf24' },
      eyeDy: -6, eyeDx: 9, eyeColor: '#fef08a',
      rowsA: [
        '......KKKKKK........',
        '......KkKKkK........',
        '.....oooooooooo.....',
        '....oXXXXXXXXXXo....',
        '...oXXXXXXXXXXXXo...',
        '..oXXXXXWWWWXXXXXo..',
        '..oXXXXWWWWWWXXXXo..',
        '.oXXXXXeeXXeeXXXXXo.',
        '.oXXXXXXXXXXXXXXXXo.',
        '.oXXXXeeeeeeeeXXXXo.',
        '.oXXXXeXXXXXXeXXXXo.',
        'oXXXXXXXXXXXXXXXXXXo',
        'oXXXBBXXXXXXXXBBXXXo',
        'oXXXBBBBXXXXBBBBXXXo',
        'oXXXXBBXXggXXBBXXXXo',
        'oXXXXXXXggggXXXXXXXo',
        'oXXXXXXXXggXXXXXXXXo',
        'oXXXXXXXggggXXXXXXXo',
        'oXXoXXXXoXXXXoXXXXoX',
        'oXooXXXooXXXXooXXXoX',
      ],
      rowsB: [
        '......KKKKKK........',
        '......KkKKkK........',
        '.....oooooooooo.....',
        '....oXXXXXXXXXXo....',
        '...oXXXXXXXXXXXXo...',
        '..oXXXXXWWWWXXXXXo..',
        '..oXXXXWWWWWWXXXXo..',
        '.oXXXXXeeXXeeXXXXXo.',
        '.oXXXXXXXXXXXXXXXXo.',
        '.oXXXXeeeeeeeeXXXXo.',
        '.oXXXXeXXXXXXeXXXXo.',
        'oXXXXXXXXXXXXXXXXXXo',
        'oXXXBBXXXXXXXXBBXXXo',
        'oXXXBBBBXXXXBBBBXXXo',
        'oXXXXBBXXggXXBBXXXXo',
        'oXXXXXXXggggXXXXXXXo',
        'oXXXXXXXXggXXXXXXXXo',
        'oXXXXXXXggggXXXXXXXo',
        'oXXXXoXXXXoXXXXoXXXo',
        'oXooXXXooXXXXooXXXoX',
      ],
    },
  };

  const FLOOR_ROWS = [
    'AAAAAAAAAAAAAAAA',
    'AffAAAAAAAAAAAfA',
    'AAAAAAAAAAAAAAAA',
    'AAAAAAAAfAAAAAAA',
    'KKKKKKKKKKKKKKKK',
    'BBBBBBBBBBBBBBBB',
    'BBBfBBBBBBBBBBBB',
    'BBBBBBBBBBBfBBBB',
    'KKKKKKKKKKKKKKKK',
    'AAAAAAAAAAAAAAAA',
    'AAAAfAAAAAAAAAAA',
    'AAAAAAAAAAAAAAAA',
    'KKKKKKKKKKKKKKKK',
    'BBBBBBBBBBBBBBBB',
    'BBBBBBBfBBBBBBBB',
    'BBBBBBBBBBBBfBBB',
  ];
  const FLOOR_PAL = { A: '#4d3a2a', B: '#43311f', K: '#2e2013', f: '#2b1d10' };
  const CORRIDOR_PAL = { A: '#232c47', B: '#1d2438', K: '#141a2c', f: '#10152a' };

  const BRICK_ROWS = [
    'hhhhhhhhhhhhhhhh',
    'hmmmmmmmmmmmmmmh',
    'hMBBBBBBMMBBBBBh',
    'hMBBBBBBMMBBBBBh',
    'hMMMMMMMMMMMMMMh',
    'hMBBBBMMBBBBBBMh',
    'hMBBBBMMBBBBBBMh',
    'hMMMMMMMMMMMMMMh',
    'hMBBBBBBMMBBBBBh',
    'hMBBBBBBMMBBBBBh',
    'hMMMMMMMMMMMMMMh',
    'hMBBBBMMBBBBBBMh',
    'hMBBBBMMBBBBBBMh',
    'hMMMMMMMMMMMMMMh',
    'hmmmmmmmmmmmmmmh',
    'hhhhhhhhhhhhhhhh',
  ];
  const BRICK_PAL = { h: '#5c6a94', m: '#39415c', M: '#232a40', B: '#48537a' };
  const BRICK_PLAYER_PAL = { h: '#7dd3fc', m: '#2c5d7c', M: '#17384c', B: '#3f7ea6' };
  const BRICK_OVER_PAL = { h: '#fdba74', m: '#9a4a12', M: '#54280a', B: '#b45f1c' };

  const BED_ROWS = [
    'oooooooooooooooooooooooo',
    'ohhhhhhhhhhhhhhhhhhhhhho',
    'ohhhhhhhhhhhhhhhhhhhhhho',
    'ohhPPPPhBBBBBBBBBBBBBBho',
    'ohhPPPPPhBBBBBBBBBBBBBBo',
    'ohhPPPpPhBBBBBBBBBBBBBBo',
    'ohhhhhhhhhssssssssssssho',
    'oBBBBBBBBBBBBBBBBBBBBBBo',
    'oBbbbbbbbbbbbbbbbbbbbbBo',
    'oBBBBBBBBBBBBBBBBBBBBBBo',
    'oooooooooooooooooooooooo',
    'LL....................LL',
  ];
  function bedPal(lv) {
    const B = lv >= 6 ? '#a855f7' : lv >= 3 ? '#3b82f6' : '#2f9e8f';
    const b = lv >= 6 ? '#7e22ce' : lv >= 3 ? '#1d4ed8' : '#1f7a6d';
    const s = lv >= 6 ? '#c084fc' : lv >= 3 ? '#93c5fd' : '#7fd8cb';
    return { o: '#241708', h: lv >= 6 ? '#b8860b' : '#8a5a33', P: '#eef2f7', p: '#c9d4e2', B, b, s, L: '#1c1108' };
  }

  const DESK_ROWS = [
    '......lll.......',
    '.....llLll......',
    '......lLl.......',
    '.......l........',
    '.....LLLLL......',
    'oooooooooooooooo',
    'oDDDDDDDDDDDDDDo',
    'oDddddddddddddDo',
    'oDDDDDDDDDDDDDDo',
    'oDLLoDDDDDD oLDo'.replace(' o', 'o'),
    'oDLLoDDDDDDDoLDo',
    'oLLLooooooooLLLo',
  ];
  const DESK_PAL = { o: '#241708', D: '#9a6a3c', d: '#b9885a', L: '#33210f', l: '#fbbf24' };

  const DOOR_ROWS = [
    'oooooooooooo',
    'oDDDDDDDDDDo',
    'oDPPPPPPPPDo',
    'oDPppppppPDo',
    'oDPppppppPDo',
    'oDPPPPPPPPDo',
    'oDDDDDDDDDDo',
    'oDPPPPPPPPDo',
    'oDPppppKKPDo',
    'oDPppppKKPDo',
    'oDPPPPPPPPDo',
    'oDDDDDDDDDDo',
    'oDPPPPPPPPDo',
    'oDPppppppPDo',
    'oDPppppppPDo',
    'oDPPPPPPPPDo',
    'oDDDDDDDDDDo',
    'oDDDDDDDDDDo',
    'oooooooooooo',
    '............',
  ];
  function doorPal(lv) {
    if (lv >= 5) return { o: '#4a3005', D: '#b8860b', P: '#ffd766', p: '#e0ae2e', K: '#fff3c2' };
    if (lv >= 3) return { o: '#0f2a3d', D: '#2c6a94', P: '#4aa3d8', p: '#3b87b5', K: '#dbe7f0' };
    return { o: '#2e1a0a', D: '#7c4a22', P: '#96603a', p: '#835231', K: '#ffd23f' };
  }

  const TURRET_ROWS = [
    '....oooooooo....',
    '..ooXXXXXXXXoo..',
    '.oXXXXXXXXXXXXo.',
    'oXXXXbbbbbbXXXXo',
    'oXXXbbbbbbbbXXXo',
    'oXXbbbBBBBbbbXXo',
    'oXXbbBBBBBBbbXXo',
    'oXXbbBBBBBBbbXXo',
    'oXXbbbBBBBbbbXXo',
    'oXXXbbbbbbbbXXXo',
    'oXXXXbbbbbbXXXXo',
    '.oXXXXXXXXXXXXo.',
    '..ooXXXXXXXXoo..',
    '....oooooooo....',
    '..LL........LL..',
    '................',
  ];
  function turretPal(lv, isOver) {
    const B = isOver ? '#fb923c' : lv >= 5 ? '#c084fc' : lv >= 3 ? '#7dd3fc' : '#94a3b8';
    return { o: '#131a26', X: '#3b4b63', b: '#2a3850', B, L: '#0c1119' };
  }

  const BARREL_ROWS = [
    '..oooooooooo..',
    '.oXXXXXXXXXXo.',
    'oXXXXXXXXXXXXo',
    'oXXHHHHHHHHHHo',
    '.oXXXXXXXXXXo.',
    '..oooooooooo..',
  ];
  const BARREL_PAL = { o: '#0c1119', X: '#5a6b85', H: '#93a7c4' };

  const MUZZLE_ROWS = [
    '...XX...',
    '.X.XX.X.',
    'XX.XX.XX',
    '..XXXX..',
    '..XXXX..',
    'XX.XX.XX',
    '.X.XX.X.',
    '...XX...',
  ];
  const MUZZLE_PAL = { X: '#ffe066' };

  const DD_CSS = `
.ddv2{user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;display:flex;flex-direction:column;gap:7px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC',sans-serif}
.ddv2 .dd-pen{background:#450a0a;border:2px solid #ef4444;color:#fecaca;border-radius:10px;padding:7px 10px;font-size:11px;box-shadow:0 3px 0 #7f1d1d}
.ddv2 .dd-topbar{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap}
.ddv2 .dd-diffs{display:flex;gap:4px}
.ddv2 .dd-chip{appearance:none;border:0;border-radius:8px;padding:5px 10px;font-size:11px;font-weight:800;cursor:pointer;color:#cbd5e1;background:#1c2438;box-shadow:0 3px 0 #0d1322,inset 0 1px 0 rgba(255,255,255,.09)}
.ddv2 .dd-chip:active{transform:translateY(2px);box-shadow:0 1px 0 #0d1322}
.ddv2 .dd-chip.on{color:#fff;background:linear-gradient(180deg,#818cf8,#4f46e5);box-shadow:0 3px 0 #2e2a8c,inset 0 1px 0 rgba(255,255,255,.25)}
.ddv2 .dd-chip.daily.on{background:linear-gradient(180deg,#fbbf24,#d97706);color:#1c1108;box-shadow:0 3px 0 #92400e}
.ddv2 .dd-hud{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;background:linear-gradient(180deg,#141b30,#0d1322);border:2px solid #2b3454;border-radius:12px;padding:6px 8px;color:#e2e8f0;font-size:11px;text-align:center;box-shadow:0 4px 0 #080c18,inset 0 1px 0 rgba(255,255,255,.06)}
.ddv2 .dd-hud small{display:block;color:#7d8ab0;font-size:9.5px;letter-spacing:1px}
.ddv2 .dd-hud b{font-size:12px;font-weight:900}
.ddv2 .dd-stage{position:relative;width:100%;max-width:320px;margin:0 auto;border-radius:12px;overflow:hidden;border:3px solid #2b3454;background:#070a16;box-shadow:0 5px 0 #0a0e1c,0 12px 28px rgba(0,0,0,.5)}
.ddv2 .dd-stage canvas{display:block;width:100%;height:auto;image-rendering:pixelated;touch-action:none}
.ddv2 .dd-upgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
.ddv2 .dd-up{appearance:none;border:2px solid #33415e;border-radius:11px;background:linear-gradient(180deg,#232d47,#151c30);color:#f8fafc;font-size:10px;cursor:pointer;padding:6px 2px 5px;display:flex;flex-direction:column;align-items:center;gap:1px;box-shadow:0 4px 0 #0a0f1e,inset 0 1px 0 rgba(255,255,255,.08);line-height:1.2}
.ddv2 .dd-up:active{transform:translateY(3px);box-shadow:0 1px 0 #0a0f1e}
.ddv2 .dd-up .i{font-size:15px}
.ddv2 .dd-up .n{font-weight:900;font-size:10.5px}
.ddv2 .dd-up .lv{font-size:9px;color:#7dd3fc;font-weight:800;letter-spacing:.5px}
.ddv2 .dd-up .c{font-size:10px;font-weight:900;color:#fde047}
.ddv2 .dd-up .c.no{color:#7d8ab0}
.ddv2 .dd-up .max{font-size:9.5px;color:#4ade80;font-weight:900}
.ddv2 .dd-up.poor{opacity:.62}
.ddv2 .dd-up.maxed{border-color:#1f6b3a}
.ddv2 .dd-skills{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.ddv2 .dd-skill{appearance:none;border:0;border-radius:11px;padding:9px 6px;color:#fff;font-size:11px;font-weight:900;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.28)}
.ddv2 .dd-skill:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.45)}
.ddv2 .dd-skill.emp{background:linear-gradient(180deg,#38bdf8,#1d4ed8)}
.ddv2 .dd-skill.over{background:linear-gradient(180deg,#fb923c,#b91c1c)}
.ddv2 .dd-skill.cd{filter:grayscale(.55);opacity:.65}
.ddv2 .dd-tip{text-align:center;font-size:10.5px;color:#64748b}
.ddv2 .dd-card{background:#141a2e;border:3px solid #38bdf8;border-radius:14px;padding:16px 14px;text-align:center;color:#f8fafc;width:86%;max-width:280px;box-shadow:0 6px 0 #0c4a6e,0 18px 40px rgba(0,0,0,.7)}
.ddv2 .dd-card h3{margin:0 0 4px;font-size:19px;font-weight:900}
.ddv2 .dd-card .rs{color:#cbd5e1;font-size:12px;margin-bottom:10px}
.ddv2 .dd-card .stats{background:#0a0e1c;border:2px solid #232c47;border-radius:10px;padding:9px 10px;font-size:12px;line-height:1.9;margin-bottom:12px;text-align:left}
.ddv2 .dd-card .go{width:100%;padding:11px;border:0;border-radius:11px;background:linear-gradient(180deg,#38bdf8,#4f46e5);color:#fff;font-weight:900;font-size:13px;cursor:pointer;box-shadow:0 4px 0 #1e3a8a,inset 0 1px 0 rgba(255,255,255,.3)}
.ddv2 .dd-card .go:active{transform:translateY(3px);box-shadow:0 1px 0 #1e3a8a}
`;

  function injectDdStyle() {
    if (typeof document === 'undefined' || document.getElementById('dd-v2-style')) return;
    const s = document.createElement('style');
    s.id = 'dd-v2-style';
    s.textContent = DD_CSS;
    document.head.appendChild(s);
  }

  function createDormDefenseGame({ container, onSaveRecord, getRecord }) {
    injectDdStyle();
    const AC = root.SeleneAntiCheat;
    let diff = 'adv';
    let dailyMode = false;
    let avatarStyle = null;
    let avatarImg = null;
    let avatarIsPixel = true;
    let rng = Math.random;
    let runToken = null;
    let rafId = null;
    let lastTs = 0;
    let paused = false;
    let pauseShield = null;
    let ended = false;

    let elapsed = 0;
    let night = 1;
    let clearedNight5 = false;
    let nightKills = 0;
    let totalKills = 0;
    let spawnQueue = [];
    let spawnTimer = 0;
    let prepTimer = 0;
    let banner = { text: '', sub: '', ttl: 0, color: '#fbbf24' };

    let rooms = [];
    let playerRoomIdx = 0;
    let enemies = [];
    let projectiles = [];
    let enemyOrbs = [];
    let zaps = [];
    let particles = [];
    let floatTexts = [];
    let healBeams = [];
    let shockwaves = [];
    let spawnFx = [];
    let shake = 0;
    let roommateImgs = [];

    let empCd = 0;
    let overCd = 0;
    let overclockTimer = 0;
    let tapZapCd = 0;
    let combo = 0;
    let comboTimer = 0;
    let maxCombo = 0;

    // 精灵资源（本局内复用全局缓存）
    const sprFloor = makeSprite('floor', FLOOR_ROWS, FLOOR_PAL);
    const sprCorr = makeSprite('corr', FLOOR_ROWS, CORRIDOR_PAL);
    const sprBrick = makeSprite('brick', BRICK_ROWS, BRICK_PAL);
    const sprBrickP = makeSprite('brickP', BRICK_ROWS, BRICK_PLAYER_PAL);
    const sprBrickO = makeSprite('brickO', BRICK_ROWS, BRICK_OVER_PAL);
    const sprDesk = makeSprite('desk', DESK_ROWS, DESK_PAL);
    const sprBarrel = makeSprite('barrel', BARREL_ROWS, BARREL_PAL);
    const sprMuzzle = makeSprite('muzzle', MUZZLE_ROWS, MUZZLE_PAL);
    const ghostSpr = {};
    for (const kind in GHOST_DEFS) {
      const d = GHOST_DEFS[kind];
      ghostSpr[kind] = [
        makeSprite('g_' + kind + '_a', d.rowsA, d.pal),
        makeSprite('g_' + kind + '_b', d.rowsB, d.pal),
      ];
    }
    const bedSpr = [1, 3, 6].map((t) => makeSprite('bed' + t, BED_ROWS, bedPal(t)));
    const doorSpr = [1, 3, 5].map((t) => makeSprite('door' + t, DOOR_ROWS, doorPal(t)));
    const turretSpr = {};
    const floorPat = { cv: null, pat: null };
    const corrPat = { cv: null, pat: null };
    const brickPat = { norm: null, player: null, over: null };
    const lightCv = document.createElement('canvas');
    lightCv.width = CW;
    lightCv.height = CH;

    function bedSprite(lv) { return bedSpr[lv >= 6 ? 2 : lv >= 3 ? 1 : 0]; }
    function doorSprite(lv) { return doorSpr[lv >= 5 ? 2 : lv >= 3 ? 1 : 0]; }
    function turretSprite(lv, isOver) {
      const k = (isOver ? 'o' : 'n') + (lv >= 5 ? 2 : lv >= 3 ? 1 : 0);
      if (!turretSpr[k]) turretSpr[k] = makeSprite('tur' + k, TURRET_ROWS, turretPal(lv, isOver));
      return turretSpr[k];
    }

    function loadAvatar() {
      const info = AC.getPlayerAvatarInfo(avatarStyle);
      avatarIsPixel = info.isPixel;
      AC.loadAvatarImage(info.uri, (img) => { avatarImg = img; });
      const wardrobe = AC.getWardrobeAvatars();
      roommateImgs = [];
      for (let i = 0; i < 3; i++) {
        const av = wardrobe[i % Math.max(1, wardrobe.length)];
        if (av && av.svgUri) {
          AC.loadAvatarImage(av.svgUri, (img) => { roommateImgs[i] = img; });
        }
      }
    }

    function addFloat(text, x, y, color, big) {
      floatTexts.push({ text, x, y, color: color || '#fff', life: 0.78, maxLife: 0.78, big: Boolean(big) });
    }

    function addBurst(x, y, color, count) {
      for (let i = 0; i < (count || 8); i++) {
        const a = (Math.PI * 2 * i) / (count || 8) + Math.random() * 0.5;
        const spd = 40 + Math.random() * 85;
        particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, color, life: 0.28 + Math.random() * 0.22, size: 3 });
      }
    }

    function showBanner(text, sub, color) {
      banner = { text, sub: sub || '', ttl: 2.5, color: color || '#fbbf24' };
    }

    function pickTargetRoom(preferPlayer) {
      const alive = rooms.filter((r) => r.alive);
      if (!alive.length) return 0;
      if (preferPlayer && rooms[0].alive && rng() < 0.55) return 0;
      return alive[Math.floor(rng() * alive.length)].id;
    }

    function makeEnemy(kind, n) {
      const cfg = DIFF_CFG[diff];
      const scale = Math.pow(1.28, n - 1);
      const defs = {
        imp: { r: 10, hp: 145, dmg: 11, spd: 86, gold: 10, range: 0 },
        hunter: { r: 14, hp: 520, dmg: 22, spd: 66, gold: 28, range: 0 },
        curser: { r: 13, hp: 340, dmg: 16, spd: 56, gold: 24, range: 92 }, // 远程发射诅咒黑球炸门
        warden: { r: 19, hp: 1450, dmg: 34, spd: 58, gold: 80, range: 0, summon: true }, // 宿管 Boss：会召唤小鬼
      };
      const d = defs[kind];
      const fromTop = rng() < 0.45;
      const x = CW / 2 + (rng() - 0.5) * 20;
      const y = fromTop ? -14 : CH + 14;
      spawnFx.push({ x, y: fromTop ? 8 : CH - 8, life: 0.6, max: 0.6 });
      return {
        kind,
        x,
        y,
        r: d.r,
        hp: Math.round(d.hp * cfg.hpMul * scale),
        maxHp: Math.round(d.hp * cfg.hpMul * scale),
        dmg: Math.round(d.dmg * cfg.dmgMul * (1 + (n - 1) * 0.22)),
        spd: d.spd * cfg.spdMul,
        gold: Math.round(d.gold * (1 + (n - 1) * 0.2)),
        range: d.range,
        summon: Boolean(d.summon),
        summonCd: 5.5,
        targetRoom: pickTargetRoom(kind === 'warden' || n >= 3),
        atkCd: 0.4,
        lunge: 0,
        hitFlash: 0,
        stunTimer: 0,
        slowTimer: 0,
        rageTimer: 0,
      };
    }

    function startNight(n) {
      night = n;
      nightKills = 0;
      spawnQueue = [];
      if (n === 1) {
        spawnQueue = ['imp', 'hunter', 'imp', 'imp'];
      } else if (n === 2) {
        spawnQueue = ['imp', 'hunter', 'curser', 'imp', 'hunter', 'curser'];
      } else if (n === 3) {
        spawnQueue = ['imp', 'hunter', 'curser', 'hunter', 'imp', 'imp', 'curser', 'hunter'];
      } else if (n === 4) {
        spawnQueue = ['curser', 'warden', 'imp', 'hunter', 'curser', 'imp', 'hunter'];
      } else {
        // 第 5 夜及无尽梦魇夜：多宿管 Boss + 诅咒鬼 + 狂暴鬼潮
        const extra = n - 5;
        spawnQueue = ['warden', 'curser', 'hunter', 'imp', 'curser', 'hunter', 'warden'];
        for (let i = 0; i < extra * 2; i++) {
          spawnQueue.push(i % 3 === 0 ? 'warden' : (i % 2 === 0 ? 'curser' : 'hunter'));
        }
      }
      spawnTimer = 0.6;
      const title = n <= NIGHT_TITLES.length ? NIGHT_TITLES[n - 1] : `无尽梦魇 · 第 ${n} 夜`;
      showBanner(`🌙 ${title}`, `本夜来袭 ${spawnQueue.length} 只猛鬼 · 守住 101 钢门！`, n >= 5 ? '#f43f5e' : '#fde047');
      updateHud();
    }

    function damageEnemy(idx, dmg, color, showNum) {
      const e = enemies[idx];
      if (!e || ended) return;
      e.hp -= dmg;
      e.hitFlash = 0.11;
      if (showNum) addFloat(`-${Math.round(dmg)}`, e.x + (Math.random() - 0.5) * 14, e.y - 14, color || '#fde047');
      if (e.hp <= 0) {
        const pr = rooms[playerRoomIdx];
        if (pr && pr.alive) pr.gold += e.gold;
        totalKills += 1;
        nightKills += 1;
        // 连杀赏金：3 秒内连续击杀递增额外金币
        combo += 1;
        comboTimer = 3;
        maxCombo = Math.max(maxCombo, combo);
        addBurst(e.x, e.y, e.kind === 'warden' ? '#f43f5e' : '#fb923c', e.kind === 'warden' ? 24 : 12);
        addFloat(`+${e.gold}G`, e.x, e.y - 4, '#fde047', e.kind === 'warden');
        if (combo >= 3 && pr && pr.alive) {
          const bonus = Math.min(combo, 8) * 2;
          pr.gold += bonus;
          addFloat(`🔥 连杀x${combo} +${bonus}G`, e.x, e.y - 20, '#fbbf24', combo >= 6);
        }
        if (e.kind === 'warden') {
          shockwaves.push({ x: e.x, y: e.y, r: 8, maxR: 70, color: '#fde047', life: 0.35 });
        }
        enemies.splice(idx, 1);

        // 本夜全歼 → 发放通关赏金并进入整备期，紧接着开启下一夜！
        if (enemies.length === 0 && spawnQueue.length === 0) {
          const bonus = 35 + night * 25;
          if (pr && pr.alive) pr.gold += bonus;
          if (night === CLEAR_NIGHT && !clearedNight5) {
            clearedNight5 = true;
            showBanner('🏆 守完 5 夜达成通关！', `+${bonus}G · 已解锁高难盲盒，继续挑战无尽梦魇夜 ∞`, '#4ade80');
          } else {
            showBanner(`✨ 第 ${night} 夜击退！`, `赏金 +${bonus}G · 3 秒后进入第 ${night + 1} 夜`, '#38bdf8');
          }
          prepTimer = 3.2;
          updateHud();
        }
      }
    }

    function initGame() {
      const seedStr = dailyMode ? `${AC.getTodaySeedStr()}-dorm-${diff}` : `${Date.now()}-${Math.random()}`;
      rng = AC.createSeededRng(seedStr);
      const cfg = DIFF_CFG[diff];
      elapsed = 0;
      night = 1;
      clearedNight5 = false;
      totalKills = 0;
      ended = false;
      paused = false;
      shake = 0;
      empCd = 0;
      overCd = 0;
      overclockTimer = 0;
      tapZapCd = 0;
      combo = 0;
      comboTimer = 0;
      maxCombo = 0;
      prepTimer = 0;
      if (pauseShield) pauseShield.setPaused(false);
      playerRoomIdx = 0;

      rooms = ROOM_LAYOUT.map((lay, i) => ({
        ...lay,
        isPlayer: i === 0,
        alive: true,
        gold: cfg.startGold,
        goldAcc: 0,
        bedLv: 1,
        doorLv: 1,
        doorHp: doorMaxHp(1),
        doorMaxHp: doorMaxHp(1),
        doorFlash: 0,
        turretLv: i === 0 ? 1 : 0,
        turretCd: 0.4,
        aimX: 0,
        aimY: 0,
        hasAim: false,
        muzzleFlash: 0,
        frostLv: 0,
        aiCd: 1.5 + rng() * 1.4,
      }));

      enemies = [];
      projectiles = [];
      enemyOrbs = [];
      zaps = [];
      particles = [];
      floatTexts = [];
      healBeams = [];
      shockwaves = [];
      spawnFx = [];
      runToken = AC.startRun('dorm-defense', { diff, daily: dailyMode });
      lastTs = performance.now();
      hideOverlay();
      startNight(1);
    }

    function buyUpgrade(kind) {
      if (ended || paused) return;
      const r = rooms[playerRoomIdx];
      if (!r || !r.alive) return;
      AC.recordAction(runToken);
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;

      if (kind === 'bed') {
        const c = bedCost(r.bedLv);
        if (r.gold < c || r.bedLv >= 9) return;
        r.gold -= c; r.bedLv += 1;
        addBurst(r.x + 30, r.y + 40, '#fbbf24', 12);
        addFloat(`🛏️ 产金+${bedIncome(r.bedLv)}/s`, r.x + 48, r.y + 22, '#fde047');
      } else if (kind === 'door') {
        const c = doorCost(r.doorLv);
        if (r.gold < c || r.doorLv >= 9) return;
        r.gold -= c; r.doorLv += 1;
        r.doorMaxHp = doorMaxHp(r.doorLv);
        r.doorHp = r.doorMaxHp;
        addBurst(r.doorX + 6, r.doorY + 20, '#38bdf8', 12);
        addFloat(`🚪 钢门满血 Lv.${r.doorLv}`, r.doorX, r.doorY - 4, '#7dd3fc');
      } else if (kind === 'turret') {
        const c = turretCost(r.turretLv);
        if (r.gold < c || r.turretLv >= 9) return;
        r.gold -= c; r.turretLv += 1;
        const cnt = getTurretSlots(r, r.turretLv).length;
        addBurst(cx + 22, cy + 28, '#f97316', 14);
        addFloat(`🔫 ${cnt}联炮阵 Lv.${r.turretLv}`, cx + 10, cy + 12, '#fb923c', true);
      } else if (kind === 'frost') {
        const c = frostCost(r.frostLv);
        if (r.gold < c || r.frostLv >= 6) return;
        r.gold -= c; r.frostLv += 1;
        addBurst(cx - 18, cy + 28, '#38bdf8', 12);
        addFloat(`❄️ 冰修仪 Lv.${r.frostLv}`, cx - 8, cy + 12, '#7dd3fc');
      }
      updateHud();
    }

    function castEmp() {
      if (ended || paused || empCd > 0) return;
      const r = rooms[playerRoomIdx];
      if (!r || !r.alive) return;
      AC.recordAction(runToken);
      empCd = 13;
      const ox = r.doorX + 6;
      const oy = r.doorY + 20;
      shake = 9;
      shockwaves.push({ x: ox, y: oy, r: 10, maxR: 135, color: '#38bdf8', life: 0.45 });
      let hitCount = 0;
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (Math.hypot(e.x - ox, e.y - oy) < 165) {
          hitCount++;
          e.stunTimer = Math.max(e.stunTimer, 2.8);
          e.slowTimer = Math.max(e.slowTimer, 5.0);
          e.x += Math.sign((CW / 2) - e.x || 1) * 18;
          zaps.push({ x1: ox, y1: oy, x2: e.x, y2: e.y, color: '#38bdf8', life: 0.3 });
          damageEnemy(i, 42 + r.turretLv * 18, '#38bdf8', true);
        }
      }
      addFloat(hitCount > 0 ? `⚡ 群控麻痹 ${hitCount} 只!` : '⚡ 电磁脉冲!', ox + 10, oy - 18, '#7dd3fc', true);
      updateHud();
    }

    function castOverclock() {
      if (ended || paused || overCd > 0) return;
      const r = rooms[playerRoomIdx];
      if (!r || !r.alive) return;
      AC.recordAction(runToken);
      overCd = 15;
      overclockTimer = 5.5;
      const heal = Math.round(r.doorMaxHp * 0.42);
      r.doorHp = Math.min(r.doorMaxHp, r.doorHp + heal);
      addBurst(r.doorX + 6, r.doorY + 20, '#4ade80', 14);
      addFloat(`🔥 火力2倍 +${heal}门血`, r.x + r.w / 2, r.y + r.h / 2, '#fde047', true);
      updateHud();
    }

    function tapGhost(px, py) {
      if (ended || paused || tapZapCd > 0 || !enemies.length) return;
      const r = rooms[playerRoomIdx];
      if (!r || !r.alive) return;
      let bestIdx = -1, bestD = 44;
      for (let i = 0; i < enemies.length; i++) {
        const d = Math.hypot(px - enemies[i].x, py - enemies[i].y);
        if (d < bestD) { bestD = d; bestIdx = i; }
      }
      if (bestIdx < 0) return;
      AC.recordAction(runToken);
      tapZapCd = 0.26;
      const e = enemies[bestIdx];
      const dmg = 10 + r.bedLv * 4 + r.turretLv * 4;
      zaps.push({ x1: r.doorX + 6, y1: r.doorY + 20, x2: e.x, y2: e.y, color: '#fde047', life: 0.16 });
      addBurst(e.x, e.y, '#fde047', 5);
      damageEnemy(bestIdx, dmg, '#fde047', true);
    }

    function finishGame(won, reason) {
      if (ended) return;
      ended = true;
      const r = rooms[playerRoomIdx];
      const diffMult = AC.DIFFS.find((d) => d.id === diff)?.mult || 1;
      const score = Math.round((night * 220 + totalKills * 35 + (r ? r.bedLv * 45 + r.turretLv * 60 : 0) + (won ? 700 : 0)) * diffMult);
      const check = AC.finishRun(runToken, {
        won,
        score,
        minSeconds: won ? 25 : 3,
        minActions: won ? 8 : 1,
        maxScorePerSec: 240,
      });

      const rec = getRecord() || {};
      const bestNight = Math.max(rec.bestNight || 0, night);
      const bestScore = Math.max(rec.bestScore || 0, check.valid ? score : 0);
      const diffRank = { adv: 1, hard: 2, extreme: 3 };
      const clearedHard = won && (diff === 'hard' || diff === 'extreme');
      if (check.valid) {
        onSaveRecord({
          bestNight,
          bestSec: Math.max(rec.bestSec || 0, Math.floor(elapsed)),
          bestScore,
          clears: (rec.clears || 0) + (won ? 1 : 0),
          highestDiff: won && (diffRank[diff] > (diffRank[rec.highestDiff] || 0)) ? diff : (rec.highestDiff || ''),
          clearedNew: clearedHard,
          lastDiff: diff,
          score,
          maxCombo: Math.max(rec.maxCombo || 0, maxCombo),
        });
      }

      const ov = container.querySelector('#ddOverlay');
      ov.style.display = 'flex';
      ov.innerHTML = `
        <div class="dd-card">
          <h3 style="color:${won ? '#fde047' : '#f87171'};">${won ? `🏆 坚守至第 ${night} 夜！` : `💀 倒在第 ${night} 夜`}</h3>
          <div class="rs">${reason}</div>
          <div class="stats">
            <div>抵达夜数：<b style="color:#7dd3fc">第 ${night} 夜</b> · 击杀 <b style="color:#fb923c">${totalKills} 只猛鬼</b></div>
            <div>守夜时长：<b>${Math.floor(elapsed)}s</b> · 最高连杀 <b style="color:#fbbf24">x${maxCombo}</b></div>
            <div>得分 <b style="color:#fbbf24;font-size:15px">${score}</b> · 历史最佳 ${rec.bestScore || 0}</div>
            ${!check.valid ? `<div style="color:#f87171;margin-top:4px;">⚠️ ${check.reason}</div>` : ''}
            ${clearedHard && check.valid ? `<div style="color:#4ade80;margin-top:4px;">🎁 高难 5 夜通关已触发盲盒掉落！</div>` : ''}
          </div>
          <button class="go" id="ddRestartBtn" type="button">🌙 再战新局</button>
        </div>
      `;
      ov.querySelector('#ddRestartBtn').onclick = initGame;
    }

    function hideOverlay() {
      const ov = container.querySelector('#ddOverlay');
      if (ov) ov.style.display = 'none';
    }

    function updateHud() {
      const r = rooms[playerRoomIdx];
      const nEl = container.querySelector('#ddNight');
      const gEl = container.querySelector('#ddGold');
      const dEl = container.querySelector('#ddDoor');
      const cEl = container.querySelector('#ddLeft');
      if (nEl) nEl.textContent = night > CLEAR_NIGHT ? `第${night}夜 ∞` : `第${night}/${CLEAR_NIGHT}夜`;
      if (gEl && r) gEl.textContent = `${Math.floor(r.gold)}G`;
      if (dEl && r) dEl.textContent = `${Math.max(0, Math.ceil(r.doorHp))}/${r.doorMaxHp}`;
      if (cEl) cEl.textContent = combo >= 2 ? `剩${enemies.length + spawnQueue.length}只 🔥x${combo}` : `剩${enemies.length + spawnQueue.length}只`;

      if (!r) return;
      const setBtn = (id, icon, label, cost, lv, maxLv) => {
        const el = container.querySelector(id);
        if (!el) return;
        if (lv >= maxLv) {
          el.className = 'dd-up maxed';
          el.innerHTML = `<span class="i">${icon}</span><span class="n">${label}</span><span class="lv">Lv.${lv}</span><span class="max">已满级</span>`;
        } else {
          const ok = r.gold >= cost;
          el.className = `dd-up${ok ? '' : ' poor'}`;
          el.innerHTML = `<span class="i">${icon}</span><span class="n">${label}</span><span class="lv">Lv.${lv}</span><span class="c${ok ? '' : ' no'}">${cost}G</span>`;
        }
      };
      setBtn('#ddUpBed', '🛏️', '升床', bedCost(r.bedLv), r.bedLv, 9);
      setBtn('#ddUpDoor', '🚪', '强门', doorCost(r.doorLv), r.doorLv, 9);
      setBtn('#ddUpTurret', '🔫', '炮阵', turretCost(r.turretLv), r.turretLv, 9);
      setBtn('#ddUpFrost', '❄️', '冰修', frostCost(r.frostLv), r.frostLv, 6);

      const empBtn = container.querySelector('#ddEmpBtn');
      const overBtn = container.querySelector('#ddOverBtn');
      if (empBtn) {
        empBtn.textContent = empCd > 0 ? `⚡ 电磁群控 (${Math.ceil(empCd)}s)` : '⚡ 电磁群控 (震退3s)';
        empBtn.classList.toggle('cd', empCd > 0);
      }
      if (overBtn) {
        overBtn.textContent = overclockTimer > 0
          ? `🔥 火力超载 (${overclockTimer.toFixed(1)}s)`
          : (overCd > 0 ? `🔧 抢修超载 (${Math.ceil(overCd)}s)` : '🔧 抢修+2倍火力');
        overBtn.classList.toggle('cd', overCd > 0 && overclockTimer <= 0);
      }
    }

    function step(dt) {
      if (ended || paused) return;
      elapsed += dt;
      if (shake > 0) shake = Math.max(0, shake - dt * 26);
      if (empCd > 0) empCd = Math.max(0, empCd - dt);
      if (overCd > 0) overCd = Math.max(0, overCd - dt);
      if (overclockTimer > 0) overclockTimer = Math.max(0, overclockTimer - dt);
      if (tapZapCd > 0) tapZapCd = Math.max(0, tapZapCd - dt);
      if (banner.ttl > 0) banner.ttl = Math.max(0, banner.ttl - dt);
      if (comboTimer > 0) {
        comboTimer = Math.max(0, comboTimer - dt);
        if (comboTimer === 0) combo = 0;
      }

      // 夜波刷怪与换夜整备
      if (prepTimer > 0) {
        prepTimer -= dt;
        if (prepTimer <= 0) startNight(night + 1);
      } else if (spawnQueue.length > 0) {
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          const kind = spawnQueue.shift();
          enemies.push(makeEnemy(kind, night));
          spawnTimer = Math.max(0.85, 2.3 - night * 0.2);
          updateHud();
        }
      }

      const cfg = DIFF_CFG[diff];

      for (const r of rooms) {
        if (!r.alive) continue;
        if (r.doorFlash > 0) r.doorFlash = Math.max(0, r.doorFlash - dt);
        if (r.muzzleFlash > 0) r.muzzleFlash = Math.max(0, r.muzzleFlash - dt);

        const inc = bedIncome(r.bedLv) * cfg.goldRateMul * dt;
        r.gold += inc;
        r.goldAcc += inc;
        if (r.isPlayer && r.goldAcc >= Math.max(4, bedIncome(r.bedLv))) {
          addFloat(`+${Math.floor(r.goldAcc)}G`, r.x + 38, r.y + 24, '#fde047');
          r.goldAcc = 0;
        }

        // 冰霜维修仪：修门 + 减速最近猛鬼
        if (r.frostLv > 0) {
          if (r.doorHp < r.doorMaxHp) {
            r.doorHp = Math.min(r.doorMaxHp, r.doorHp + r.frostLv * 18 * dt);
            if (Math.random() < dt * 4.5) {
              healBeams.push({ x1: r.x + 26, y1: r.y + r.h - 24, x2: r.doorX + 6, y2: r.doorY + 20, color: '#4ade80', life: 0.16 });
            }
          }
          const fx = r.side === 'left' ? r.x + 26 : r.x + r.w - 26;
          const fy = r.y + r.h - 24;
          for (const e of enemies) {
            if (Math.hypot(e.x - fx, e.y - fy) < 175) {
              e.slowTimer = Math.max(e.slowTimer, 0.5);
              if (Math.random() < dt * 2.5) {
                healBeams.push({ x1: fx, y1: fy, x2: e.x, y2: e.y, color: '#38bdf8', life: 0.14 });
              }
            }
          }
        }

        // AI 室友发育
        if (!r.isPlayer) {
          r.aiCd -= dt;
          if (r.aiCd <= 0) {
            r.aiCd = 2.2 + rng() * 1.4;
            if (r.doorHp < r.doorMaxHp * 0.55 && r.gold >= doorCost(r.doorLv) && r.doorLv < 7) {
              r.gold -= doorCost(r.doorLv); r.doorLv += 1; r.doorMaxHp = doorMaxHp(r.doorLv); r.doorHp = r.doorMaxHp;
            } else if (r.turretLv < r.bedLv && r.gold >= turretCost(r.turretLv) && r.turretLv < 7) {
              r.gold -= turretCost(r.turretLv); r.turretLv += 1;
            } else if (r.gold >= bedCost(r.bedLv) && r.bedLv < 7) {
              r.gold -= bedCost(r.bedLv); r.bedLv += 1;
            }
          }
        }

        // 炮阵锁定射程内最近猛鬼
        r.hasAim = false;
        if (r.turretLv > 0 && enemies.length > 0) {
          const rateBoost = r.isPlayer && overclockTimer > 0 ? 2.1 : 1.0;
          r.turretCd -= dt * rateBoost;
          const slots = getTurretSlots(r, r.turretLv);
          const primary = slots[0];
          let nearest = null, bestD = 195;
          for (const e of enemies) {
            const d = Math.hypot(e.x - primary.x, e.y - primary.y);
            if (d < bestD) { bestD = d; nearest = e; }
          }
          if (nearest) {
            r.hasAim = true;
            r.aimX = nearest.x;
            r.aimY = nearest.y;
            if (r.turretCd <= 0) {
              r.turretCd = Math.max(0.25, 0.56 - r.turretLv * 0.03);
              r.muzzleFlash = 0.09;
              const dmg = turretShotDmg(r.turretLv);
              const isOver = r.isPlayer && overclockTimer > 0;
              for (const s of slots) {
                const ang = Math.atan2(nearest.y - s.y, nearest.x - s.x);
                projectiles.push({
                  x: s.x + Math.cos(ang) * 14,
                  y: s.y + Math.sin(ang) * 14,
                  vx: Math.cos(ang) * 330,
                  vy: Math.sin(ang) * 330,
                  dmg,
                  color: isOver ? '#f97316' : (r.turretLv >= 5 ? '#c084fc' : '#fde047'),
                  fromPlayer: r.isPlayer,
                  life: 0.75,
                });
              }
            }
          }
        }
      }

      // 玩家/室友炮弹命中判定
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) { projectiles.splice(i, 1); continue; }
        for (let ei = enemies.length - 1; ei >= 0; ei--) {
          const e = enemies[ei];
          if (Math.hypot(p.x - e.x, p.y - e.y) < e.r + 5) {
            addBurst(p.x, p.y, p.color, 4);
            damageEnemy(ei, p.dmg, p.color, p.fromPlayer);
            projectiles.splice(i, 1);
            break;
          }
        }
      }

      // 诅咒鬼发射的远程黑球
      for (let i = enemyOrbs.length - 1; i >= 0; i--) {
        const ob = enemyOrbs[i];
        ob.x += ob.vx * dt;
        ob.y += ob.vy * dt;
        ob.life -= dt;
        const target = rooms[ob.roomId];
        if (ob.life <= 0 || !target || !target.alive) { enemyOrbs.splice(i, 1); continue; }
        if (Math.hypot(ob.x - (target.doorX + 6), ob.y - (target.doorY + 20)) < 16) {
          target.doorHp -= ob.dmg;
          target.doorFlash = 0.18;
          if (target.isPlayer) shake = 4;
          addBurst(ob.x, ob.y, '#c084fc', 6);
          addFloat(`-${ob.dmg}`, target.doorX + 6, target.doorY, '#e879f9');
          enemyOrbs.splice(i, 1);
          if (target.doorHp <= 0) {
            target.alive = false;
            addBurst(target.doorX + 6, target.doorY + 20, '#f97316', 20);
            if (target.isPlayer) {
              finishGame(clearedNight5, `第 ${night} 夜 101 宿舍钢门被诅咒鬼轰破！`);
              return;
            }
          }
        }
      }

      // 猛鬼群 AI
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.lunge > 0) e.lunge = Math.max(0, e.lunge - dt * 5);
        if (e.stunTimer > 0) { e.stunTimer = Math.max(0, e.stunTimer - dt); continue; }
        if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);

        // 宿管 Boss 周期召唤小鬼
        if (e.summon) {
          e.summonCd -= dt;
          if (e.summonCd <= 0 && enemies.length < 9) {
            e.summonCd = 6.2;
            const imp = makeEnemy('imp', night);
            imp.x = e.x + (rng() - 0.5) * 18;
            imp.y = e.y + (rng() - 0.5) * 18;
            imp.targetRoom = e.targetRoom;
            enemies.push(imp);
            addFloat('👹 召唤小鬼!', e.x, e.y - 24, '#f43f5e');
          }
        }

        let target = rooms[e.targetRoom];
        if (!target || !target.alive) {
          e.targetRoom = pickTargetRoom(true);
          target = rooms[e.targetRoom];
        }
        if (!target) continue;

        const spdMul = e.slowTimer > 0 ? 0.62 : 1.0;
        const gx = target.side === 'left' ? target.doorX + target.doorW + 13 : target.doorX - 13;
        const gy = target.doorY + target.doorH / 2;
        const dx = gx - e.x;
        const dy = gy - e.y;
        const d = Math.hypot(dx, dy) || 1;
        const stopDist = e.range > 0 ? e.range : 9;

        if (d > stopDist) {
          e.x += (dx / d) * e.spd * spdMul * dt;
          e.y += (dy / d) * e.spd * spdMul * dt;
        } else {
          e.atkCd -= dt * spdMul;
          if (e.atkCd <= 0) {
            if (e.range > 0) {
              // 诅咒鬼发射紫黑诅咒球
              e.atkCd = 1.45;
              const ang = Math.atan2(gy - e.y, gx - e.x);
              enemyOrbs.push({ x: e.x, y: e.y, vx: Math.cos(ang) * 150, vy: Math.sin(ang) * 150, dmg: e.dmg, roomId: target.id, life: 2.0 });
            } else {
              e.atkCd = e.kind === 'imp' ? 0.72 : 0.92;
              e.lunge = 1;
              target.doorHp -= e.dmg;
              target.doorFlash = 0.2;
              if (target.isPlayer) shake = e.kind === 'warden' ? 7 : 4;
              addBurst(target.doorX + 6, target.doorY + 20, '#ef4444', 5);
              addFloat(`-${e.dmg}`, target.doorX + 6, target.doorY + 2, '#f87171');
              if (target.doorHp <= 0) {
                target.alive = false;
                addBurst(target.doorX + 6, target.doorY + 20, '#f97316', 20);
                if (target.isPlayer) {
                  finishGame(clearedNight5, `第 ${night} 夜 101 宿舍钢门被猛鬼攻破！`);
                  return;
                }
                e.targetRoom = pickTargetRoom(true);
              }
            }
          }
        }
      }

      for (let i = zaps.length - 1; i >= 0; i--) { zaps[i].life -= dt; if (zaps[i].life <= 0) zaps.splice(i, 1); }
      for (let i = healBeams.length - 1; i >= 0; i--) { healBeams[i].life -= dt; if (healBeams[i].life <= 0) healBeams.splice(i, 1); }
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.life -= dt;
        sw.r += (sw.maxR - sw.r) * Math.min(1, dt * 10);
        if (sw.life <= 0) shockwaves.splice(i, 1);
      }
      for (let i = spawnFx.length - 1; i >= 0; i--) { spawnFx[i].life -= dt; if (spawnFx[i].life <= 0) spawnFx.splice(i, 1); }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = floatTexts.length - 1; i >= 0; i--) {
        const f = floatTexts[i]; f.y -= 26 * dt; f.life -= dt;
        if (f.life <= 0) floatTexts.splice(i, 1);
      }

      if (Math.floor(elapsed * 5) !== Math.floor((elapsed - dt) * 5)) updateHud();
    }

    // ---------- 绘制 ----------

    function patternOf(ctx, cv) {
      return ctx.createPattern(cv, 'repeat');
    }

    function drawWalls(ctx, r, sprB) {
      const T = 6; // 墙厚
      const pat = patternOf(ctx, sprB);
      ctx.fillStyle = '#0b0f1c';
      ctx.fillRect(r.x - T - 2, r.y - T - 2, r.w + T * 2 + 4, r.h + T * 2 + 4);
      ctx.fillStyle = pat;
      ctx.fillRect(r.x - T, r.y - T, r.w + T * 2, r.h + T * 2);
      // 内侧房间区域由地板覆盖；门洞处抠掉墙（门画在墙层之上）
      ctx.clearRect(r.x, r.y, r.w, r.h);
      const dx = r.side === 'left' ? r.doorX - 1 : r.doorX - 1;
      ctx.clearRect(dx - T, r.doorY - 2, r.doorW + T * 2 + 2, r.doorH + 4);
      // 墙顶高光与内侧阴影
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(r.x - T, r.y - T, r.w + T * 2, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(r.x - 1, r.y - 1, r.w + 2, 2);
    }

    function drawRoomProps(ctx, r, idx) {
      // 床与书桌
      const bx = r.side === 'left' ? r.x + 10 : r.x + r.w - 58;
      const by = r.y + 26;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(bedSprite(r.bedLv), bx, by, 48, 28);
      const dxk = r.side === 'left' ? r.x + r.w - 42 : r.x + 8;
      const dyk = r.y + 18;
      ctx.drawImage(sprDesk, dxk, dyk, 32, 24);

      const av = r.isPlayer ? avatarImg : roommateImgs[(idx - 1) % Math.max(1, roommateImgs.length)];
      if (av) {
        ctx.imageSmoothingEnabled = r.isPlayer ? !avatarIsPixel : true;
        ctx.drawImage(av, bx + 2, by - 12, 24, 24);
        ctx.imageSmoothingEnabled = false;
      }
      // 门牌
      ctx.fillStyle = r.isPlayer ? '#0e5d7c' : '#26314e';
      ctx.fillRect(r.x + r.w / 2 - 17, r.y - 3, 34, 13);
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(r.x + r.w / 2 - 17, r.y - 3, 34, 2);
      ctx.fillStyle = '#e8f4ff';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(r.isPlayer ? `${r.name}·你` : r.name, r.x + r.w / 2, r.y + 7);
    }

    function drawDoor(ctx, r) {
      const spr = doorSprite(r.doorLv);
      const wob = r.doorFlash > 0 ? (Math.random() - 0.5) * 2 : 0;
      const dx = r.doorX - 5 + wob;
      const dy = r.doorY - 4;
      ctx.imageSmoothingEnabled = false;
      if (!r.alive) {
        // 破门：歪斜的残破门板 + 黑洞
        ctx.fillStyle = '#05070f';
        ctx.fillRect(dx, dy, 24, 48);
        ctx.save();
        ctx.translate(dx + 8, dy + 26);
        ctx.rotate(0.5);
        ctx.globalAlpha = 0.85;
        ctx.drawImage(spr, 0, 0, 24, 40);
        ctx.restore();
        ctx.globalAlpha = 1;
        return;
      }
      ctx.drawImage(spr, dx, dy, 24, 48);
      const hpRatio = Math.max(0, r.doorHp / r.doorMaxHp);
      // 裂纹随损伤增多
      if (hpRatio < 0.66) {
        ctx.strokeStyle = 'rgba(10,8,6,0.85)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(dx + 4, dy + 6); ctx.lineTo(dx + 12, dy + 18); ctx.lineTo(dx + 8, dy + 30);
        ctx.stroke();
      }
      if (hpRatio < 0.33) {
        ctx.beginPath();
        ctx.moveTo(dx + 18, dy + 10); ctx.lineTo(dx + 10, dy + 24); ctx.lineTo(dx + 17, dy + 40);
        ctx.stroke();
        ctx.fillStyle = 'rgba(20,8,4,0.28)';
        ctx.fillRect(dx, dy, 24, 48);
      }
      if (r.doorFlash > 0) {
        ctx.fillStyle = `rgba(239,68,68,${Math.min(0.55, r.doorFlash * 2.4)})`;
        ctx.fillRect(dx, dy, 24, 48);
      }
      // 门血条
      ctx.fillStyle = '#0a0e1a';
      ctx.fillRect(r.doorX - 10, r.doorY - 9, 34, 5);
      ctx.fillStyle = hpRatio > 0.45 ? '#4ade80' : '#f43f5e';
      ctx.fillRect(r.doorX - 9, r.doorY - 8, 32 * hpRatio, 3);
    }

    function drawTurretUnit(ctx, r, s, lv) {
      const isOver = r.isPlayer && overclockTimer > 0;
      const spr = turretSprite(lv, isOver);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(spr, s.x - 12, s.y - 12, 24, 24);
      const ang = r.hasAim ? Math.atan2(r.aimY - s.y, r.aimX - s.x) : (r.side === 'left' ? 0 : Math.PI);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(ang);
      ctx.drawImage(sprBarrel, 4, -5, 21, 9);
      if (r.muzzleFlash > 0) {
        ctx.drawImage(sprMuzzle, 24, -6, 12, 12);
      }
      ctx.restore();
    }

    function drawEnemyUnit(ctx, e) {
      const def = GHOST_DEFS[e.kind];
      const frame = (Math.floor(elapsed * 4 + e.x * 0.13) & 1);
      const spr = ghostSpr[e.kind][frame];
      const lx = e.lunge > 0 ? Math.sin(e.lunge * Math.PI) * 5 * (e.kind === 'warden' ? 1.4 : 1) : 0;
      const bob = Math.sin(elapsed * 5 + e.x * 0.7) * 2.2;
      const w = spr.width * def.scale;
      const h = spr.height * def.scale;
      const x = Math.round(e.x + lx - w / 2);
      const y = Math.round(e.y + bob - h / 2);

      // 投影
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(e.x + lx, e.y + h / 2 - 4, w * 0.32, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      if (e.stunTimer > 0) {
        ctx.fillStyle = 'rgba(56,189,248,0.36)';
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 6, 0, Math.PI * 2); ctx.fill();
      } else if (e.slowTimer > 0) {
        ctx.fillStyle = 'rgba(125,211,252,0.26)';
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 5, 0, Math.PI * 2); ctx.fill();
      }
      if (e.kind === 'warden') {
        ctx.strokeStyle = 'rgba(244,63,94,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 6 + Math.sin(elapsed * 6) * 2, 0, Math.PI * 2); ctx.stroke();
      }

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(e.hitFlash > 0 ? flashSprite(spr) : spr, x, y, w, h);

      // 血条
      const bw = e.kind === 'warden' ? 44 : 28;
      ctx.fillStyle = '#0a0e1a';
      ctx.fillRect(e.x - bw / 2 - 1, y - 7, bw + 2, 5);
      ctx.fillStyle = e.kind === 'warden' ? '#fde047' : '#f43f5e';
      ctx.fillRect(e.x - bw / 2, y - 6, Math.max(0, (e.hp / e.maxHp) * bw), 3);
    }

    function applyLighting(ctx) {
      const g = lightCv.getContext('2d');
      g.clearRect(0, 0, CW, CH);
      g.fillStyle = night >= 4 ? 'rgba(10,4,18,0.66)' : 'rgba(4,6,20,0.58)';
      g.fillRect(0, 0, CW, CH);
      g.globalCompositeOperation = 'destination-out';
      // 走廊微弱环境光
      const amb = g.createLinearGradient(148, 0, 172, 0);
      amb.addColorStop(0, 'rgba(255,255,255,0)');
      amb.addColorStop(0.5, 'rgba(255,255,255,0.28)');
      amb.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = amb;
      g.fillRect(140, 0, 40, CH);
      for (const r of rooms) {
        if (!r.alive) continue;
        const cx = r.x + r.w / 2;
        const cy = r.y + r.h / 2;
        const rad = g.createRadialGradient(cx, cy, 18, cx, cy, r.w * 0.85);
        rad.addColorStop(0, 'rgba(255,255,255,0.85)');
        rad.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = rad;
        g.fillRect(r.x - 20, r.y - 20, r.w + 40, r.h + 40);
        // 门口手电锥形光
        const dir = r.side === 'left' ? 1 : -1;
        const ox = r.doorX + 6;
        const oy = r.doorY + r.doorH / 2;
        const flick = 0.5 + Math.sin(elapsed * 9 + r.id * 2) * 0.06;
        const lg = g.createLinearGradient(ox, oy, ox + dir * 120, oy);
        lg.addColorStop(0, `rgba(255,255,255,${flick})`);
        lg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = lg;
        g.beginPath();
        g.moveTo(ox, oy - 6);
        g.lineTo(ox + dir * 120, oy - 34);
        g.lineTo(ox + dir * 120, oy + 34);
        g.lineTo(ox, oy + 6);
        g.closePath();
        g.fill();
      }
      // 猛鬼在黑暗中仅隐约显形
      for (const e of enemies) {
        const rg = g.createRadialGradient(e.x, e.y, 2, e.x, e.y, e.r + 16);
        rg.addColorStop(0, 'rgba(255,255,255,0.5)');
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = rg;
        g.fillRect(e.x - e.r - 16, e.y - e.r - 16, (e.r + 16) * 2, (e.r + 16) * 2);
      }
      ctx.drawImage(lightCv, 0, 0);
    }

    function render() {
      const canvas = container.querySelector('#ddCanvas');
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = false;

      if (!floorPat.pat) {
        floorPat.pat = patternOf(ctx, sprFloor);
        corrPat.pat = patternOf(ctx, sprCorr);
        brickPat.norm = patternOf(ctx, sprBrick);
        brickPat.player = patternOf(ctx, sprBrickP);
        brickPat.over = patternOf(ctx, sprBrickO);
      }

      ctx.save();
      if (shake > 0.2) ctx.translate(Math.round((Math.random() - 0.5) * shake), Math.round((Math.random() - 0.5) * shake));

      // 走廊地面
      ctx.fillStyle = '#0d1226';
      ctx.fillRect(0, 0, CW, CH);
      ctx.fillStyle = corrPat.pat;
      ctx.fillRect(0, 0, CW, CH);
      // 走廊中央地毯
      ctx.fillStyle = night >= 4 ? '#3d1531' : '#262a55';
      ctx.fillRect(148, 0, 24, CH);
      ctx.fillStyle = night >= 4 ? 'rgba(244,63,94,0.45)' : 'rgba(129,140,248,0.4)';
      ctx.fillRect(150, 0, 2, CH);
      ctx.fillRect(168, 0, 2, CH);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (let y = 10; y < CH; y += 26) ctx.fillRect(155, y, 10, 2);

      // 房间
      for (let idx = 0; idx < rooms.length; idx++) {
        const r = rooms[idx];
        const isOver = r.isPlayer && overclockTimer > 0;
        const sprB = !r.alive ? sprBrick : (r.isPlayer ? (isOver ? sprBrickO : sprBrickP) : sprBrick);
        drawWalls(ctx, r, sprB);
        // 地板
        ctx.fillStyle = !r.alive ? '#241418' : floorPat.pat;
        ctx.fillRect(r.x, r.y, r.w, r.h);
        if (r.alive) {
          // 地板边缘阴影
          const eg = ctx.createLinearGradient(r.x, r.y, r.x, r.y + 14);
          eg.addColorStop(0, 'rgba(0,0,0,0.35)');
          eg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = eg;
          ctx.fillRect(r.x, r.y, r.w, 14);
          drawRoomProps(ctx, r, idx);

          if (r.turretLv > 0) {
            const slots = getTurretSlots(r, r.turretLv);
            for (const s of slots) drawTurretUnit(ctx, r, s, r.turretLv);
          }

          if (r.frostLv > 0) {
            const fx = r.side === 'left' ? r.x + 24 : r.x + r.w - 24;
            const fy = r.y + r.h - 24 + Math.sin(elapsed * 6) * 2;
            ctx.fillStyle = '#075985';
            ctx.fillRect(fx - 8, fy - 8, 16, 16);
            ctx.fillStyle = '#0ea5e9';
            ctx.fillRect(fx - 6, fy - 6, 12, 12);
            ctx.fillStyle = '#bae6fd';
            ctx.fillRect(fx - 5, fy - 1, 10, 3);
            ctx.fillRect(fx - 1, fy - 5, 3, 10);
          }
        } else {
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.fillRect(r.x, r.y, r.w, r.h);
          ctx.strokeStyle = '#3f1d1d';
          ctx.lineWidth = 2;
          for (let k = 0; k < 4; k++) {
            ctx.beginPath();
            ctx.moveTo(r.x + 12 + k * 28, r.y + r.h - 14 - (k % 2) * 8);
            ctx.lineTo(r.x + 30 + k * 26, r.y + r.h - 26 + (k % 2) * 6);
            ctx.stroke();
          }
          ctx.fillStyle = '#f87171';
          ctx.font = 'bold 12px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('💀 已破门', r.x + r.w / 2, r.y + r.h / 2);
        }
        drawDoor(ctx, r);
      }

      // 刷怪传送门预告
      for (const fx of spawnFx) {
        const p = 1 - fx.life / fx.max;
        ctx.strokeStyle = `rgba(168,85,247,${0.85 * (1 - p)})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(fx.x, fx.y, 4 + p * 16, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(fx.x, fx.y, 2 + p * 9, 0, Math.PI * 2); ctx.stroke();
      }

      for (const e of enemies) drawEnemyUnit(ctx, e);

      // 夜景照明 + 手电光锥
      applyLighting(ctx);

      // 发光物（灯光之上）：鬼眼、弹道、诅咒球、电击、治疗线、粒子
      ctx.globalCompositeOperation = 'lighter';
      for (const e of enemies) {
        const def = GHOST_DEFS[e.kind];
        const bob = Math.sin(elapsed * 5 + e.x * 0.7) * 2.2;
        const lx = e.lunge > 0 ? Math.sin(e.lunge * Math.PI) * 5 : 0;
        ctx.fillStyle = def.eyeColor;
        ctx.globalAlpha = 0.9;
        ctx.fillRect(Math.round(e.x + lx - def.eyeDx) - 1, Math.round(e.y + bob + def.eyeDy) - 1, 3, 3);
        ctx.fillRect(Math.round(e.x + lx + def.eyeDx) - 1, Math.round(e.y + bob + def.eyeDy) - 1, 3, 3);
        ctx.globalAlpha = 1;
      }
      for (const p of projectiles) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
      }
      for (const ob of enemyOrbs) {
        ctx.fillStyle = '#c084fc';
        ctx.beginPath(); ctx.arc(ob.x, ob.y, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(ob.x, ob.y, 2.2, 0, Math.PI * 2); ctx.fill();
      }
      for (const hb of healBeams) {
        ctx.strokeStyle = hb.color || '#4ade80';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(hb.x1, hb.y1); ctx.lineTo(hb.x2, hb.y2); ctx.stroke();
      }
      for (const z of zaps) {
        ctx.strokeStyle = z.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(z.x1, z.y1);
        ctx.lineTo((z.x1 + z.x2) / 2 + (Math.random() - 0.5) * 14, (z.y1 + z.y2) / 2 + (Math.random() - 0.5) * 14);
        ctx.lineTo(z.x2, z.y2);
        ctx.stroke();
      }
      for (const sw of shockwaves) {
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 3;
        ctx.globalAlpha = Math.max(0, sw.life * 2.2);
        ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (const p of particles) {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.globalCompositeOperation = 'source-over';

      ctx.textAlign = 'center';
      for (const f of floatTexts) {
        ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
        ctx.font = f.big ? 'bold 12px monospace' : 'bold 11px monospace';
        ctx.fillStyle = '#000';
        ctx.fillText(f.text, f.x + 1, f.y + 1);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
      }
      ctx.globalAlpha = 1;

      if (banner.ttl > 0) {
        ctx.globalAlpha = Math.min(1, banner.ttl * 1.5);
        ctx.fillStyle = 'rgba(10,13,26,0.92)';
        ctx.fillRect(10, 10, CW - 20, 44);
        ctx.fillStyle = banner.color;
        ctx.fillRect(10, 10, 4, 44);
        ctx.fillRect(CW - 14, 10, 4, 44);
        ctx.strokeStyle = banner.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(12, 12, CW - 24, 40);
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = banner.color;
        ctx.fillText(banner.text, CW / 2, 28);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '10px sans-serif';
        ctx.fillText(banner.sub, CW / 2, 44);
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }

    function loop(ts) {
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      step(dt);
      render();
      rafId = requestAnimationFrame(loop);
    }

    const penalty = AC.checkAbandonedRun('dorm-defense');

    container.innerHTML = `
      <div class="ddv2">
        ${penalty ? `<div class="dd-pen">⚠️ ${penalty.message}</div>` : ''}
        <div class="dd-topbar">
          <div class="dd-diffs" id="ddDiffs">
            ${AC.DIFFS.map((d) => `<button type="button" class="dd-chip${d.id === diff ? ' on' : ''}" data-diff="${d.id}">${d.label}</button>`).join('')}
          </div>
          <div style="display:flex;gap:4px;">
            <button type="button" class="dd-chip daily" id="ddDailyBtn">每日</button>
            <button type="button" class="dd-chip" id="ddStyleBtn">像素</button>
            <button type="button" class="dd-chip" id="ddPauseBtn" aria-label="暂停或继续">${window.SeleneUI.icon('pause', {size:14})}</button>
          </div>
        </div>

        <div class="dd-hud">
          <div><small>夜波</small><b id="ddNight" style="color:#fde047">第1/5夜</b></div>
          <div><small>金币</small><b id="ddGold" style="color:#fbbf24">42G</b></div>
          <div><small>钢门</small><b id="ddDoor" style="color:#38bdf8">140/140</b></div>
          <div><small>鬼潮</small><b id="ddLeft" style="color:#f43f5e">剩4只</b></div>
        </div>

        <div class="dd-stage" id="ddStageWrap">
          <canvas id="ddCanvas" width="${CW}" height="${CH}"></canvas>
          <div id="ddOverlay" style="display:none;position:absolute;inset:0;background:rgba(5,7,15,0.8);align-items:center;justify-content:center;z-index:20;"></div>
        </div>

        <div class="dd-upgrid">
          <button type="button" class="dd-up" id="ddUpBed"></button>
          <button type="button" class="dd-up" id="ddUpDoor"></button>
          <button type="button" class="dd-up" id="ddUpTurret"></button>
          <button type="button" class="dd-up" id="ddUpFrost"></button>
        </div>

        <div class="dd-skills">
          <button type="button" class="dd-skill emp" id="ddEmpBtn">⚡ 电磁群控 (震退3s)</button>
          <button type="button" class="dd-skill over" id="ddOverBtn">🔧 抢修+2倍火力</button>
        </div>
        <div class="dd-tip">守完 5 夜通关，之后无缝冲刺无尽梦魇夜 ∞ · 点猛鬼可电击补刀 · 连杀有赏金</div>
      </div>
    `;

    const stageWrap = container.querySelector('#ddStageWrap');
    const canvas = container.querySelector('#ddCanvas');
    pauseShield = AC.attachPauseShield(stageWrap, (p) => {
      paused = p;
      pauseShield.setPaused(p);
      if (!p) lastTs = performance.now();
    });

    container.querySelector('#ddPauseBtn').onclick = () => {
      if (ended) return;
      paused = !paused;
      pauseShield.setPaused(paused);
      if (!paused) lastTs = performance.now();
    };

    container.querySelectorAll('#ddDiffs button').forEach((btn) => {
      btn.onclick = () => {
        diff = btn.dataset.diff;
        container.querySelectorAll('#ddDiffs button').forEach((b) => {
          b.classList.toggle('on', b.dataset.diff === diff);
        });
        AC.abortRunQuiet(runToken);
        initGame();
      };
    });

    const dailyBtn = container.querySelector('#ddDailyBtn');
    dailyBtn.onclick = () => {
      dailyMode = !dailyMode;
      dailyBtn.classList.toggle('on', dailyMode);
      AC.abortRunQuiet(runToken);
      initGame();
    };

    const styleBtn = container.querySelector('#ddStyleBtn');
    styleBtn.onclick = () => {
      avatarStyle = avatarStyle === 'pixel' ? 'vector' : 'pixel';
      styleBtn.textContent = avatarStyle === 'pixel' ? '像素' : 'Q版';
      loadAvatar();
    };

    container.querySelector('#ddUpBed').onclick = () => buyUpgrade('bed');
    container.querySelector('#ddUpDoor').onclick = () => buyUpgrade('door');
    container.querySelector('#ddUpTurret').onclick = () => buyUpgrade('turret');
    container.querySelector('#ddUpFrost').onclick = () => buyUpgrade('frost');
    container.querySelector('#ddEmpBtn').onclick = castEmp;
    container.querySelector('#ddOverBtn').onclick = castOverclock;

    canvas.addEventListener('pointerdown', (e) => {
      if (ended || paused) return;
      const rect = canvas.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * CW;
      const py = ((e.clientY - rect.top) / rect.height) * CH;
      tapGhost(px, py);
    });

    function onVis() {
      if (document.hidden && !ended && !paused) {
        paused = true;
        pauseShield.setPaused(true);
      }
    }
    document.addEventListener('visibilitychange', onVis);

    loadAvatar();
    initGame();
    rafId = requestAnimationFrame(loop);

    return {
      destroy() {
        if (rafId) cancelAnimationFrame(rafId);
        document.removeEventListener('visibilitychange', onVis);
        if (!ended) AC.abortRunQuiet(runToken);
      },
    };
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['dorm-defense'] = {
    id: 'dorm-defense',
    name: '宿舍防线',
    badge: '无尽塔防',
    desc: '5夜递增鬼潮 + 无尽梦魇夜 ∞ · 远近多鬼种 + 4联炮阵与群控技能',
    gradient: 'linear-gradient(145deg, #0f172a, #0d9488)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4v5c0 5-3.5 8.5-8 9-4.5-.5-8-4-8-9V7l8-4z"/><path d="M9 12l2 2 4-4"/></svg>',
    formatStat: (rec) => (rec?.bestNight ? `最高第${rec.bestNight}夜 · ${rec.bestScore || 0}分` : '5夜通关 · 无尽梦魇'),
    create: createDormDefenseGame,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
