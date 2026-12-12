// Selene 小手机 · 桌面悬浮桌宠挂件（支持：我的Q版小人 / 随行小宠物 / 双人同框）
(function (root) {
  'use strict';

  const BUDDY_CFG_KEY = 'selene_phone_floating_buddy_v1';
  const AVATAR_SVG_KEY = 'selene_phone_custom_avatar_svg_v1';

  const LINES = {
    both: [
      '今天也要开心摸鱼呀～',
      '推箱子交给我们俩！',
      '主人快去拆盲盒吧 🎁',
      '双倍可爱，贴贴 (｡･ω･｡)ﾉ♡',
      '休息一下喝口水吧 ✨',
      '冲呀！下一关必过！',
    ],
    avatar: [
      '我是你的 Q 版分身 ✨',
      '今天想换哪套穿搭呢？',
      '戳我干嘛呀嘿嘿～',
      '随时陪你逛小手机！',
      '去推箱子大显身手吧！',
    ],
    pet: [
      '呜哇～主人贴贴！🐾',
      '咕噜咕噜…想吃小零食',
      '我会给你带来好运气 ✨',
      '快带我去推箱子玩！',
      '盲盒里还有我的小伙伴哦～',
    ],
  };

  function loadCfg() {
    try {
      const raw = JSON.parse(localStorage.getItem(BUDDY_CFG_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        return {
          ...raw,
          enabled: Boolean(raw.enabled),
          mode: ['both', 'avatar', 'pet'].includes(raw.mode) ? raw.mode : 'both',
          x: typeof raw.x === 'number' ? raw.x : null,
          y: typeof raw.y === 'number' ? raw.y : null,
        };
      }
    } catch {}
    return { enabled: false, mode: 'both', x: null, y: null };
  }

  function saveCfg(cfg) {
    try {
      localStorage.setItem(BUDDY_CFG_KEY, JSON.stringify(cfg));
      window.dispatchEvent(new CustomEvent('selene:floating-buddy-changed', { detail: cfg }));
    } catch {}
  }

  function getAvatarSrc() {
    try {
      if(root.SeleneAntiCheat && localStorage.getItem('selene_phone_custom_avatar_v1')) return root.SeleneAntiCheat.getPlayerAvatarInfo().uri;
      const svg = localStorage.getItem(AVATAR_SVG_KEY);
      if (svg) return svg;
    } catch {}
    return './assets/selene-chibi.svg';
  }

  function getPetInfo() {
    const D = root.SeleneDrops;
    if (!D) return null;
    const eq = D.getEquippedPet();
    if (eq) return { name: eq.name, src: D.petDataUri(eq) };
    // 若尚未佩戴，则自动展示第一只已拥有宠物或默认布丁柴犬预览
    const st = D.loadState();
    const firstId = Object.keys(st.pets || {})[0];
    const fallback = (firstId && D.PETS.find((p) => p.id === firstId)) || D.PETS[0];
    return fallback ? { name: fallback.name, src: D.petDataUri(fallback) } : null;
  }

  let mountedHost = null;
  let elRoot = null;
  let bubbleTimer = null;
  let ctrlTimer = null;
  let observer, drag;

  function bounds() {
    return {
      maxX: Math.max(8, mountedHost.clientWidth - elRoot.offsetWidth - 8),
      maxY: Math.max(44, mountedHost.clientHeight - elRoot.offsetHeight - 12),
    };
  }

  // Legacy x/y stay readable. Map new drags between the preview and the taller home screen.
  function position(cfg = loadCfg()) {
    if (!elRoot || drag || !cfg.enabled) return;
    const {maxX, maxY} = bounds();
    const x = Number.isFinite(cfg.rx) ? 8 + cfg.rx * (maxX - 8) : cfg.x ?? maxX;
    const y = Number.isFinite(cfg.ry) ? 44 + cfg.ry * (maxY - 44) : cfg.y ?? maxY - 56;
    elRoot.style.left = `${Math.max(8, Math.min(maxX, x))}px`;
    elRoot.style.top = `${Math.max(44, Math.min(maxY, y))}px`;
  }

  function revealControlsTemporarily() {
    if (!elRoot) return;
    elRoot.classList.add('fb-show-ctrl');
    if (ctrlTimer) clearTimeout(ctrlTimer);
    ctrlTimer = setTimeout(() => {
      if (elRoot) elRoot.classList.remove('fb-show-ctrl');
    }, 2600);
  }

  function render() {
    if (!mountedHost) return;
    const cfg = loadCfg();
    if (!cfg.enabled) {
      if (elRoot) elRoot.style.display = 'none';
      return;
    }
    if (!elRoot) createDom();
    elRoot.style.display = 'block';

    const avatarSrc = getAvatarSrc();
    const petInfo = getPetInfo();
    const showAvatar = cfg.mode === 'both' || cfg.mode === 'avatar';
    const showPet = (cfg.mode === 'both' || cfg.mode === 'pet') && Boolean(petInfo);

    const stage = elRoot.querySelector('.fb-stage');
    stage.innerHTML = `
      ${showAvatar ? `<img class="fb-avatar" src="${avatarSrc}" alt="Q版小人" draggable="false" />` : ''}
      ${showPet ? `<img class="fb-pet ${showAvatar ? 'companion' : 'solo'}" src="${petInfo.src}" alt="${petInfo.name}" draggable="false" />` : ''}
    `;

    const modeBtn = elRoot.querySelector('.fb-mode-btn');
    if (modeBtn) {
      modeBtn.textContent = cfg.mode === 'both' ? '👥' : cfg.mode === 'avatar' ? '🧑' : '🐾';
      modeBtn.title = cfg.mode === 'both' ? '双人同框（点此切换）' : cfg.mode === 'avatar' ? '仅Q版小人（点此切换）' : '仅小宠物（点此切换）';
    }

    position(cfg);
  }

  function showBubble(text) {
    if (!elRoot) return;
    const b = elRoot.querySelector('.fb-bubble');
    if (!b) return;
    b.textContent = text;
    b.classList.add('show');
    if (bubbleTimer) clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => b.classList.remove('show'), 2600);
  }

  function triggerTapFeedback() {
    if (!elRoot) return;
    revealControlsTemporarily();
    const cfg = loadCfg();
    const pool = LINES[cfg.mode] || LINES.both;
    const line = pool[Math.floor(Math.random() * pool.length)];
    showBubble(line);

    const stage = elRoot.querySelector('.fb-stage');
    if (stage) {
      stage.classList.remove('fb-hop');
      void stage.offsetWidth;
      stage.classList.add('fb-hop');
    }
    const spark = document.createElement('span');
    spark.className = 'fb-heart';
    spark.textContent = ['💖', '✨', '⭐', '🐾'][Math.floor(Math.random() * 4)];
    elRoot.appendChild(spark);
    setTimeout(() => spark.remove(), 750);
  }

  function createDom() {
    elRoot = document.createElement('div');
    elRoot.className = 'fb-root';
    elRoot.innerHTML = `
      <div class="fb-bubble"></div>
      <div class="fb-ctrl-row">
        <button type="button" class="fb-mini-btn fb-mode-btn" title="切换显示模式">👥</button>
        <button type="button" class="fb-mini-btn fb-hide-btn" title="收起悬浮窗">×</button>
      </div>
      <div class="fb-stage"></div>
    `;
    mountedHost.appendChild(elRoot);

    elRoot.querySelector('.fb-mode-btn').onclick = (e) => {
      e.stopPropagation();
      const cfg = loadCfg();
      const nextMap = { both: 'avatar', avatar: 'pet', pet: 'both' };
      cfg.mode = nextMap[cfg.mode] || 'both';
      saveCfg(cfg);
      revealControlsTemporarily();
      showBubble(cfg.mode === 'both' ? '切换：小人+宠物同框！' : cfg.mode === 'avatar' ? '切换：仅显示Q版小人' : '切换：仅显示小宠物');
    };

    elRoot.querySelector('.fb-hide-btn').onclick = (e) => {
      e.stopPropagation();
      const cfg = loadCfg();
      cfg.enabled = false;
      saveCfg(cfg);
    };

    // 自由拖拽 + 轻点戳一戳互动
    const handle = elRoot;
    elRoot.addEventListener('pointerdown', (e) => {
      if (drag || e.button !== 0 || e.isPrimary === false || e.target.closest('.fb-mini-btn')) return;
      const hostRect = mountedHost.getBoundingClientRect();

      drag = {
        pid: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origX: elRoot.offsetLeft, origY: elRoot.offsetTop,
        scale: hostRect.width / mountedHost.offsetWidth || 1,
        ...bounds(),
        moved: false,
      };
      try { handle.setPointerCapture(e.pointerId); } catch { drag = null; }
    });

    function move(e) {
      if (drag?.pid !== e.pointerId || handle !== elRoot) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) > 6) {
        drag.moved = true;
        elRoot.classList.add('fb-dragging');
        elRoot.classList.remove('fb-show-ctrl');
      }
      if (!drag.moved) return;
      const {maxX, maxY} = drag;
      const nx = Math.max(8, Math.min(maxX, drag.origX + dx / drag.scale));
      const ny = Math.max(44, Math.min(maxY, drag.origY + dy / drag.scale));
      elRoot.style.left = `${nx}px`;
      elRoot.style.top = `${ny}px`;
    }
    handle.addEventListener('pointermove', move);

    function finishDrag(event) {
      if (drag?.pid !== event.pointerId || handle !== elRoot) return;
      const commit = event.type === 'pointerup';
      if (commit) move(event);
      const {moved, maxX, maxY} = drag;
      drag = null;
      handle.classList.remove('fb-dragging');
      if (!commit) return position();
      if (!moved) return triggerTapFeedback();
      const cfg = loadCfg();
      cfg.x = parseFloat(handle.style.left);
      cfg.y = parseFloat(handle.style.top);
      if (maxX > 8) cfg.rx = (cfg.x - 8) / (maxX - 8);
      if (maxY > 44) cfg.ry = (cfg.y - 44) / (maxY - 44);
      // A move changes no artwork or controls. Keep the existing image nodes alive.
      try { localStorage.setItem(BUDDY_CFG_KEY, JSON.stringify(cfg)); } catch {}
      position(cfg);
    }
    for (const type of ['pointerup','pointercancel','lostpointercapture']) handle.addEventListener(type, finishDrag);
  }

  function destroy() {
    window.removeEventListener('selene:avatar-changed', render);
    window.removeEventListener('selene:pet-changed', render);
    window.removeEventListener('selene:floating-buddy-changed', render);
    clearTimeout(ctrlTimer);
    clearTimeout(bubbleTimer);
    observer?.disconnect();
    observer = drag = null;
    elRoot?.remove();
    mountedHost = elRoot = null;
  }

  function mount(hostEl) {
    if (mountedHost) destroy();
    mountedHost = hostEl;
    render();
    if (typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(() => position());
      observer.observe(hostEl);
    }
    window.addEventListener('selene:avatar-changed', render);
    window.addEventListener('selene:pet-changed', render);
    window.addEventListener('selene:floating-buddy-changed', render);
  }

  function setEnabled(enabled, mode) {
    const cfg = loadCfg();
    cfg.enabled = Boolean(enabled);
    if (mode && ['both', 'avatar', 'pet'].includes(mode)) cfg.mode = mode;
    saveCfg(cfg);
    if (cfg.enabled) {
      setTimeout(() => showBubble('悬浮挂件已上线！拖我或戳我玩～'), 80);
    }
    return cfg;
  }

  function toggle(mode) {
    const cfg = loadCfg();
    return setEnabled(!cfg.enabled, mode || cfg.mode);
  }

  function renderToggleBar(host) {
    if (!host) return;
    const cfg = loadCfg();
    host.innerHTML = `
      <span>桌面悬浮窗：</span>
      <button type="button" class="mg-btn ${cfg.enabled ? '' : 'soft'}" data-buddy-toggle style="padding:4px 10px;font-size:11px">${cfg.enabled ? '已开启' : '已关闭'}</button>
      <button type="button" class="mg-btn soft" data-buddy-mode style="padding:4px 8px;font-size:11px">${cfg.mode === 'both' ? '小人与宠物' : cfg.mode === 'avatar' ? '仅小人' : '仅宠物'}</button>
    `;
    host.querySelector('[data-buddy-toggle]').onclick = () => {
      toggle();
      renderToggleBar(host);
    };
    host.querySelector('[data-buddy-mode]').onclick = () => {
      const next = { both: 'avatar', avatar: 'pet', pet: 'both' };
      setEnabled(true, next[cfg.mode] || 'both');
      renderToggleBar(host);
    };
  }

  root.SeleneFloatingBuddy = {
    mount,
    destroy,
    renderToggleBar,
    loadCfg,
    setEnabled,
    toggle,
    refresh: render,
  };
})(typeof window !== 'undefined' ? window : globalThis);
