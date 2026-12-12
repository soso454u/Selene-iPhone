// Selene 小手机 · 像素游戏公共工具：统一调色板、字符串像素图精灵缓存、3×5 像素字体、Q版形象像素化、粒子/飘字/震屏
(function (root) {
  'use strict';

  // 基于 Sweetie-16 扩展的统一调色板，所有像素游戏共用，保证配色协调
  const PAL = {
    ink: '#1a1c2c', plum: '#5d275d', red: '#b13e53', orange: '#ef7d57', yellow: '#ffcd75',
    lime: '#a7f070', green: '#38b764', teal: '#257179', navy: '#29366f', blue: '#3b5dc9',
    sky: '#41a6f6', cyan: '#73eff7', white: '#f4f4f4', silver: '#94b0c2', slate: '#566c86',
    steel: '#333c57', void: '#10121c', pink: '#f58ac0', purple: '#8f4fd0', brown: '#8a5a3c',
    bark: '#4e3426', gold: '#f8b84a', skin: '#f2c6a0', blood: '#73172d',
  };

  // 统一尺寸规范：16px 逻辑格；主角与普通怪物占 1 格高，精英 1.25 格，Boss 2 格
  const SIZE = { tile: 16, hero: 16, mob: 14, elite: 20, boss: 32 };

  const spriteCache = new Map();

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, w | 0);
    c.height = Math.max(1, h | 0);
    return c;
  }

  // rows: 字符串数组，'.' 或 ' ' 为透明；colors: { 字符: 颜色 }
  function sprite(rows, colors, opts = {}) {
    const key = opts.key || rows.join('\n') + '|' + JSON.stringify(colors) + '|' + (opts.outline || '');
    const hit = spriteCache.get(key);
    if (hit) return hit;
    const pad = opts.outline ? 1 : 0;
    const w = rows.reduce((m, r) => Math.max(m, r.length), 0);
    const h = rows.length;
    const c = makeCanvas(w + pad * 2, h + pad * 2);
    const g = c.getContext('2d');
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const col = colors[ch] || PAL[colors[ch]] || null;
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(x + pad, y + pad, 1, 1);
      }
    }
    const out = opts.outline ? outline(c, opts.outline) : c;
    spriteCache.set(key, out);
    return out;
  }

  function outline(src, color = PAL.ink) {
    const w = src.width;
    const h = src.height;
    const sg = src.getContext('2d');
    const data = sg.getImageData(0, 0, w, h).data;
    const c = makeCanvas(w, h);
    const g = c.getContext('2d');
    g.fillStyle = color;
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (solid(x, y)) continue;
        if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) g.fillRect(x, y, 1, 1);
      }
    }
    g.drawImage(src, 0, 0);
    return c;
  }

  // 水平翻转（朝向）
  function flipX(src) {
    const key = src;
    if (flipX.cache.has(key)) return flipX.cache.get(key);
    const c = makeCanvas(src.width, src.height);
    const g = c.getContext('2d');
    g.translate(src.width, 0);
    g.scale(-1, 1);
    g.drawImage(src, 0, 0);
    flipX.cache.set(key, c);
    return c;
  }
  flipX.cache = new WeakMap();

  // 纯色剪影（受击闪白）
  function silhouette(src, color = '#ffffff') {
    const cache = silhouette.cache.get(src) || {};
    if (cache[color]) return cache[color];
    const c = makeCanvas(src.width, src.height);
    const g = c.getContext('2d');
    g.drawImage(src, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, c.width, c.height);
    cache[color] = c;
    silhouette.cache.set(src, cache);
    return c;
  }
  silhouette.cache = new WeakMap();

  // 把用户矢量 Q 版形象降采样成硬边像素小人，保证与像素世界同一比例与画风
  function pixelateImage(img, w, h, opts = {}) {
    const c = makeCanvas(w, h);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, w, h);
    const id = g.getImageData(0, 0, w, h);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 110) {
        d[i + 3] = 0;
      } else {
        d[i + 3] = 255;
        // 轻度色阶量化，去掉抗锯齿产生的脏中间色
        d[i] = Math.round(d[i] / 24) * 24;
        d[i + 1] = Math.round(d[i + 1] / 24) * 24;
        d[i + 2] = Math.round(d[i + 2] / 24) * 24;
      }
    }
    g.putImageData(id, 0, 0);
    return opts.outline === false ? c : outline(c, opts.outline || PAL.ink);
  }

  // 3×5 像素字体（数字、大写字母与常用符号），用于伤害数字、分数、连击提示
  const GLYPHS = {
    0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001',
    5: '111100111001111', 6: '111100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001111',
    A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
    F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
    K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
    P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
    U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
    Z: '111001010100111', '+': '000010111010000', '-': '000000111000000', x: '000101010101000', '!': '010010010000010',
    ':': '000010000010000', '/': '001001010100100', '%': '101001010100101', '.': '000000000000010', ' ': '000000000000000',
  };
  const glyphCache = new Map();

  function glyph(ch, color) {
    const k = ch + color;
    if (glyphCache.has(k)) return glyphCache.get(k);
    const bits = GLYPHS[ch] || GLYPHS[String(ch).toUpperCase()] || GLYPHS[' '];
    const c = makeCanvas(3, 5);
    const g = c.getContext('2d');
    g.fillStyle = color;
    for (let i = 0; i < 15; i++) if (bits[i] === '1') g.fillRect(i % 3, (i / 3) | 0, 1, 1);
    glyphCache.set(k, c);
    return c;
  }

  function textWidth(str, scale = 1) {
    return String(str).length * 4 * scale - scale;
  }

  // align: 'left' | 'center' | 'right'；默认带 1px 深色描边保证任意背景可读
  function drawText(ctx, str, x, y, opts = {}) {
    const s = String(str);
    const scale = opts.scale || 1;
    const color = opts.color || PAL.white;
    const shadow = opts.shadow === undefined ? PAL.ink : opts.shadow;
    const w = textWidth(s, scale);
    let sx = Math.round(opts.align === 'center' ? x - w / 2 : opts.align === 'right' ? x - w : x);
    const sy = Math.round(y);
    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    for (const ch of s) {
      if (shadow) {
        const sg = glyph(ch, shadow);
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) {
          ctx.drawImage(sg, sx + dx * scale, sy + dy * scale, 3 * scale, 5 * scale);
        }
      }
      ctx.drawImage(glyph(ch, color), sx, sy, 3 * scale, 5 * scale);
      sx += 4 * scale;
    }
    ctx.imageSmoothingEnabled = prevSmooth;
    return w;
  }

  // 方块粒子池
  function createParticles(max = 260) {
    const pool = [];
    return {
      spawn(x, y, opts = {}) {
        const n = opts.count || 8;
        for (let i = 0; i < n && pool.length < max; i++) {
          const a = opts.angle !== undefined ? opts.angle + (Math.random() - 0.5) * (opts.spread || Math.PI * 2) : Math.random() * Math.PI * 2;
          const sp = (opts.speed || 60) * (0.4 + Math.random() * 0.8);
          pool.push({
            x, y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            g: opts.gravity || 0,
            life: (opts.life || 0.5) * (0.6 + Math.random() * 0.6),
            t: 0,
            size: opts.size || (Math.random() < 0.5 ? 1 : 2),
            color: Array.isArray(opts.color) ? opts.color[(Math.random() * opts.color.length) | 0] : opts.color || PAL.white,
          });
        }
      },
      update(dt) {
        for (let i = pool.length - 1; i >= 0; i--) {
          const p = pool[i];
          p.t += dt;
          if (p.t >= p.life) {
            pool[i] = pool[pool.length - 1];
            pool.pop();
            continue;
          }
          p.vy += p.g * dt;
          p.vx *= 0.96;
          p.vy *= 0.96;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
      },
      draw(ctx) {
        for (const p of pool) {
          ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
          ctx.fillStyle = p.color;
          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        }
        ctx.globalAlpha = 1;
      },
      clear() { pool.length = 0; },
      get size() { return pool.length; },
    };
  }

  // 像素飘字（伤害、得分、连击）
  function createFloaters(max = 40) {
    const list = [];
    return {
      add(x, y, str, opts = {}) {
        if (list.length >= max) list.shift();
        list.push({ x, y, str: String(str), color: opts.color || PAL.white, scale: opts.scale || 1, life: opts.life || 0.8, t: 0, rise: opts.rise || 18 });
      },
      update(dt) {
        for (let i = list.length - 1; i >= 0; i--) {
          list[i].t += dt;
          if (list[i].t >= list[i].life) list.splice(i, 1);
        }
      },
      draw(ctx) {
        for (const f of list) {
          const k = f.t / f.life;
          const pop = k < 0.15 ? 1 + (0.15 - k) * 3 : 1;
          ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1;
          drawText(ctx, f.str, f.x, f.y - easeOutCubic(Math.min(1, k * 1.4)) * f.rise, { color: f.color, scale: Math.max(1, Math.round(f.scale * pop)), align: 'center' });
        }
        ctx.globalAlpha = 1;
      },
      clear() { list.length = 0; },
    };
  }

  // 基于 trauma 的震屏，强度平方衰减，像素取整避免模糊
  function createShake() {
    let trauma = 0;
    let ox = 0;
    let oy = 0;
    return {
      add(v) { trauma = Math.min(1, trauma + v); },
      update(dt) {
        trauma = Math.max(0, trauma - dt * 1.8);
        const m = trauma * trauma * 4;
        ox = Math.round((Math.random() * 2 - 1) * m);
        oy = Math.round((Math.random() * 2 - 1) * m);
      },
      get x() { return ox; },
      get y() { return oy; },
      reset() { trauma = 0; ox = 0; oy = 0; },
    };
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
  function easeOutBack(t) { const c1 = 1.70158; const c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function easeInOutQuad(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  // 整数倍缩放画布：逻辑分辨率 w×h，CSS 宽度铺满容器，像素边缘保持锐利
  function setupPixelCanvas(canvas, w, h) {
    canvas.width = w;
    canvas.height = h;
    canvas.style.imageRendering = 'pixelated';
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return ctx;
  }

  function buildSprite(rows, pal, flat) {
    const h = rows.length;
    let w = 0;
    rows.forEach((r) => { if (r.length > w) w = r.length; });
    const cv = makeCanvas(w + 2, h + 2);
    const g = cv.getContext('2d');
    const solid = (x, y) => y >= 0 && y < h && x >= 0 && x < rows[y].length && rows[y][x] !== '.' && !!pal[rows[y][x]];
    for (let y = -1; y <= h; y++) {
      for (let x = -1; x <= w; x++) {
        if (solid(x, y)) {
          g.fillStyle = flat || pal[rows[y][x]];
          g.fillRect(x + 1, y + 1, 1, 1);
        } else if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
          g.fillStyle = flat || '#100b16';
          g.fillRect(x + 1, y + 1, 1, 1);
        }
      }
    }
    return cv;
  }
  function bobRows(rows, split) {
    const blank = '.'.repeat(rows[0].length);
    return [blank, ...rows.slice(0, split - 1), ...rows.slice(split)];
  }

  const SLIME_A = [
    '................', '................', '................', '................',
    '......gggg......', '....gglllggg....', '...glwwllgggg...', '..glwwlggggggg..',
    '..gllgggggggdg..', '.ggggkggggkgggd.', '.gggkkgggkkgggd.', '.ggggggggggggdd.',
    '.gggggmmggggddd.', '..dgggggggggdd..', '...dddddddddd...', '................',
  ];
  const SLIME_B = [
    '................', '................', '................', '................', '................',
    '.....gggggg.....', '...gglllgggg....', '..glwwllggggg...', '.glwwlgggggggdg.',
    '.gllggkggggkggd.', 'gggggkkggggkkggd', 'ggggggggggggggdd', 'gggggggmmgggdddd',
    '.dggggggggggddd.', '..dddddddddddd..', '................',
  ];

  root.SelenePixelKit = {
    buildSprite, bobRows, SLIME_A, SLIME_B,
    PAL,
    SIZE,
    makeCanvas,
    sprite,
    outline,
    flipX,
    silhouette,
    pixelateImage,
    drawText,
    textWidth,
    createParticles,
    createFloaters,
    createShake,
    setupPixelCanvas,
    lerp,
    clamp,
    easeOutCubic,
    easeOutBack,
    easeInOutQuad,
  };
})(typeof window !== 'undefined' ? window : globalThis);
