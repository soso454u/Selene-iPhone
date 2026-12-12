// Selene 硬核反作弊与 Q 版/像素形象联动核心模块
// 1. 禁止刷档（防 S/L 对局锁） 2. 暂停模糊遮罩 3. 每日固定种子 + 结算极速校验 4. 阶梯真难度（装扮零数值加成）
(function (root) {
  'use strict';

  const LOCK_KEY = 'selene_ac_active_runs_v1';
  const PENALTY_KEY = 'selene_ac_sl_penalties_v1';
  const AVATAR_SVG_KEY = 'selene_phone_custom_avatar_svg_v1';
  const AVATAR_CFG_KEY = 'selene_phone_custom_avatar_v1';
  const WARDROBE_KEY = 'selene_phone_saved_avatars_v1';

  const DIFFS = [
    { id: 'adv', label: '进阶', mult: 1.0, badge: '#6366f1', dropEligible: false },
    { id: 'hard', label: '极难', mult: 1.35, badge: '#f59e0b', dropEligible: true },
    { id: 'extreme', label: '极限', mult: 1.75, badge: '#ef4444', dropEligible: true },
  ];

  function loadJson(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key) || 'null');
      return v && typeof v === 'object' ? v : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {}
  }

  function getTodaySeedStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // Mulberry32 确定性伪随机数（每日固定种子挑战）
  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || 'selene');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function createSeededRng(seedStr) {
    let a = hashSeed(seedStr) || 1;
    return function next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 防 S/L 对局锁：刷新或强退未结算的对局立即判负并记入防刷档记录
  function checkAbandonedRun(gameId) {
    const locks = loadJson(LOCK_KEY, {});
    const prev = locks[gameId];
    if (!prev || !prev.active) return null;
    delete locks[gameId];
    saveJson(LOCK_KEY, locks);
    const pen = loadJson(PENALTY_KEY, {});
    pen[gameId] = (Number(pen[gameId]) || 0) + 1;
    saveJson(PENALTY_KEY, pen);
    return {
      abandonedAt: prev.startedAt,
      diff: prev.diff || 'adv',
      totalPenalties: pen[gameId],
      message: `⚠️ 检测到上局中途强退/刷新，已按防刷档规则判负并清空进度（累计判负 ${pen[gameId]} 次）`,
    };
  }

  function startRun(gameId, opts = {}) {
    const locks = loadJson(LOCK_KEY, {});
    const now = Date.now();
    const run = {
      id: `${gameId}_${now}_${Math.floor(Math.random() * 9999)}`,
      gameId,
      diff: opts.diff || 'adv',
      daily: Boolean(opts.daily),
      seed: opts.daily ? `${gameId}_${getTodaySeedStr()}_${opts.diff || 'adv'}` : `${gameId}_${now}_${Math.random()}`,
      startedAt: now,
      perfStart: typeof performance !== 'undefined' ? performance.now() : now,
      actions: 0,
      lastActionPerf: 0,
      spamFlags: 0,
      active: true,
    };
    locks[gameId] = { id: run.id, startedAt: now, diff: run.diff, daily: run.daily, active: true };
    saveJson(LOCK_KEY, locks);
    return run;
  }

  function recordAction(run) {
    if (!run || !run.active) return true;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (run.lastActionPerf > 0 && now - run.lastActionPerf < 22) {
      run.spamFlags += 1;
    }
    run.lastActionPerf = now;
    run.actions += 1;
    return run.spamFlags < 12;
  }

  function finishRun(run, metrics = {}) {
    const locks = loadJson(LOCK_KEY, {});
    if (run && locks[run.gameId] && locks[run.gameId].id === run.id) {
      delete locks[run.gameId];
      saveJson(LOCK_KEY, locks);
    }
    if (!run) return { valid: false, reason: '无效对局令牌' };
    run.active = false;
    const nowPerf = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const elapsedSec = Math.max(0.1, (nowPerf - run.perfStart) / 1000);
    const minSec = Number(metrics.minSeconds) || 2;
    const minActions = Number(metrics.minActions) || 3;
    const maxScorePerSec = Number(metrics.maxScorePerSec) || 600;
    const score = Number(metrics.score) || 0;

    if (run.spamFlags >= 12) {
      return { valid: false, elapsedSec, reason: '检测到高频连点器异常输入，本局成绩作废且不发盲盒' };
    }
    if (metrics.won && elapsedSec < minSec) {
      return { valid: false, elapsedSec, reason: '通关时长低于物理下限，成绩校验未通过' };
    }
    if (metrics.won && run.actions < minActions) {
      return { valid: false, elapsedSec, reason: '有效操作步数异常，成绩校验未通过' };
    }
    if (score > 0 && score / Math.max(1, elapsedSec) > maxScorePerSec) {
      return { valid: false, elapsedSec, reason: '得分速率超出上限，成绩已拦截' };
    }
    return { valid: true, elapsedSec, actions: run.actions };
  }

  function abortRunQuiet(run) {
    // 仅在玩家主动切出大厅但已明确结算后调用；未结算切出保持锁以触发防 S/L！
    if (!run || run.active) return;
    const locks = loadJson(LOCK_KEY, {});
    if (locks[run.gameId] && locks[run.gameId].id === run.id) {
      delete locks[run.gameId];
      saveJson(LOCK_KEY, locks);
    }
  }

  // 暂停模糊遮罩（杜绝暂停偷看弹幕/落点）
  function attachPauseShield(wrapEl, onTogglePause) {
    wrapEl.style.position = 'relative';
    const veil = document.createElement('div');
    veil.className = 'ac-pause-veil';
    veil.style.cssText = 'position:absolute;inset:0;z-index:25;display:none;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:rgba(15,18,32,0.92);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);color:#fff;border-radius:16px;text-align:center;padding:18px;';
    veil.innerHTML = `
      ${root.SeleneUI.icon('pause',{size:24})}
      <strong>已暂停</strong>
      <button type="button" class="mg-btn" style="margin-top:4px;min-height:44px;padding:8px 30px;background:#eeeef6;color:#202438;border-radius:6px;box-shadow:none">继续游戏</button>
    `;
    veil.querySelector('button').onclick = () => onTogglePause(false);
    wrapEl.appendChild(veil);
    return {
      setPaused(p) {
        veil.style.display = p ? 'flex' : 'none';
      },
    };
  }

  // 读取用户当前 Q 版 / 64×64 像素形象（纯外观展示，零属性加成）
  function getFallbackAvatarUri() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="28" r="18" fill="#ffeedf" stroke="#2a2038" stroke-width="3"/><path d="M14 26 C14 10 50 10 50 26 C44 20 20 20 14 26 Z" fill="#b794f6" stroke="#2a2038" stroke-width="3"/><circle cx="25" cy="28" r="3" fill="#2a2038"/><circle cx="39" cy="28" r="3" fill="#2a2038"/><path d="M28 36 Q32 40 36 36" fill="none" stroke="#2a2038" stroke-width="2.5" stroke-linecap="round"/><rect x="20" y="45" width="24" height="15" rx="7" fill="#8b74f6" stroke="#2a2038" stroke-width="3"/></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function getPlayerAvatarInfo(forceStyle = null) {
    let uri = '';
    let isPixel = forceStyle === 'pixel';
    try {
      const cfg = JSON.parse(localStorage.getItem(AVATAR_CFG_KEY) || 'null');
      const style = forceStyle || (cfg && cfg.artStyle === 'pixel' ? 'pixel' : 'vector');
      isPixel = style === 'pixel';
      if (cfg && root.SeleneAvatarMaker && typeof root.SeleneAvatarMaker.renderAvatarSVG === 'function') {
        uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(root.SeleneAvatarMaker.renderAvatarSVG({ ...cfg, artStyle: style, bg: 4 }));
      } else if (root.SeleneAvatarMaker && typeof root.SeleneAvatarMaker.renderAvatarSVG === 'function') {
        const defCfg = { species: 0, skin: 1, hairStyle: 0, bangsStyle: 0, hairColor: 2, earStyle: 0, eyeStyle: 0, eyeColor: 10, noseStyle: 0, mouthStyle: 1, blush: 0, headAcc: 0, glasses: 0, outfit: 0, outfitColor: 0, handItem: 0, bg: 4, artStyle: style };
        uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(root.SeleneAvatarMaker.renderAvatarSVG(defCfg));
      }
    } catch {}
    if (!uri) {
      try { uri = localStorage.getItem(AVATAR_SVG_KEY) || ''; } catch {}
    }
    return { uri: uri || getFallbackAvatarUri(), isPixel };
  }

  function getWardrobeAvatars() {
    try {
      const arr = JSON.parse(localStorage.getItem(WARDROBE_KEY) || '[]');
      if (Array.isArray(arr) && arr.length) return arr;
    } catch {}
    return [];
  }

  function loadAvatarImage(uri, cb) {
    const img = new Image();
    img.onload = () => cb(img);
    img.onerror = () => {
      const fb = new Image();
      fb.onload = () => cb(fb);
      fb.src = getFallbackAvatarUri();
    };
    img.src = uri || getFallbackAvatarUri();
    return img;
  }

  root.SeleneAntiCheat = {
    DIFFS,
    getTodaySeedStr,
    createSeededRng,
    checkAbandonedRun,
    startRun,
    recordAction,
    finishRun,
    abortRunQuiet,
    attachPauseShield,
    getPlayerAvatarInfo,
    getWardrobeAvatars,
    loadAvatarImage,
  };
})(typeof window !== 'undefined' ? window : globalThis);
