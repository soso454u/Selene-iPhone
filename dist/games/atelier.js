const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){

// Selene 小手机 · 独立 App：Q版形象工坊（捏人 + 多形象衣橱 + 悬浮桌宠 + 导出）
// 与小游戏厅（SeleneGameCenter）、独立萌宠农场（SeleneFarmApp）实时共享形象、盲盒稀有装扮与铭牌
(function (root) {
  'use strict';

  const RECORDS_KEY = 'selene_phone_minigames_records_v1';

  function loadRecords() {
    try {
      return JSON.parse(localStorage.getItem(RECORDS_KEY) || '{}') || {};
    } catch {
      return {};
    }
  }

  function saveRecords(records) {
    try {
      localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
    } catch {
      // 忽略隐私模式或配额限制
    }
  }

  function mountAvatarApp(mountEl, options = {}) {
    const game = (root.MG_GAMES || {})['avatar-maker'];
    if (!game) {
      mountEl.innerHTML = '<div style="padding:24px;text-align:center;color:#666">未加载 games/avatar-maker.js</div>';
      return { destroy() {} };
    }

    let toastTimer = null;

    const rootEl = document.createElement('div');
    rootEl.className = 'mg-root avatar-app-root';
    rootEl.innerHTML = `
      <header class="mg-topbar farm-app-topbar">
        <button class="mg-nav-btn" id="aaBackBtn">${typeof options.onExit === 'function' ? '‹ 桌面' : ''}</button>
        <div class="mg-title" id="aaTitle">Q版形象</div>
        <div class="fa-right-group">
          ${typeof options.onOpenFarm === 'function' ? `<button class="mg-nav-btn right" id="aaGoFarm" aria-label="前往独立萌宠农场">${window.SeleneUI ? window.SeleneUI.icon("farm", { size: 17 }) : "农场"}</button>` : ''}
          ${typeof options.onOpenGameCenter === 'function' ? `<button class="mg-nav-btn right" id="aaGoArcade" aria-label="前往小游戏厅">${window.SeleneUI ? window.SeleneUI.icon("joystick", { size: 17 }) : "游戏"}</button>` : ''}
        </div>
      </header>
      <main class="mg-body no-scroll" id="aaBody"></main>
      <div class="mg-badge-toast" id="aaBadgeToast"></div>
    `;

    mountEl.innerHTML = '';
    mountEl.appendChild(rootEl);

    const backBtn = rootEl.querySelector('#aaBackBtn');
    const goFarmBtn = rootEl.querySelector('#aaGoFarm');
    const goArcadeBtn = rootEl.querySelector('#aaGoArcade');
    const bodyEl = rootEl.querySelector('#aaBody');
    const badgeToast = rootEl.querySelector('#aaBadgeToast');

    backBtn.onclick = () => {
      if (typeof options.onExit === 'function') options.onExit();
    };
    if (goFarmBtn) {
      goFarmBtn.onclick = () => {
        if (typeof options.onOpenFarm === 'function') options.onOpenFarm();
      };
    }
    if (goArcadeBtn) {
      goArcadeBtn.onclick = () => {
        if (typeof options.onOpenGameCenter === 'function') options.onOpenGameCenter();
      };
    }

    function showUnlockToast(badge) {
      if (!badge) return;
      badgeToast.innerHTML = `
        <div class="mg-toast-inner" style="background:${badge.theme}">
          <span class="mg-toast-ic">${badge.icon}</span>
          <div class="mg-toast-text">
            <strong>获得新铭牌 · ${badge.name}</strong>
            <small>点此立即佩戴到小手机</small>
          </div>
          <span class="mg-toast-act">佩戴</span>
        </div>
      `;
      badgeToast.classList.add('show');
      badgeToast.onclick = () => {
        if (root.SeleneBadges) root.SeleneBadges.equip(badge.id);
        badgeToast.classList.remove('show');
      };
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => badgeToast.classList.remove('show'), 4200);
    }

    const instance = game.create({
      container: bodyEl,
      getRecord: () => loadRecords()['avatar-maker'] || {},
      onPlaySokoban: typeof options.onOpenGameCenter === 'function'
        ? () => options.onOpenGameCenter('sokoban')
        : null,
      onSaveRecord: (patch) => {
        const records = loadRecords();
        records['avatar-maker'] = { ...(records['avatar-maker'] || {}), ...patch };
        saveRecords(records);

        if (root.SeleneBadges) {
          const { newlyUnlocked } = root.SeleneBadges.evaluate(records);
          if (newlyUnlocked && newlyUnlocked.length) {
            showUnlockToast(newlyUnlocked[0]);
          }
        }
      },
    });

    return {
      destroy() {
        if (toastTimer) clearTimeout(toastTimer);
        if (instance && typeof instance.destroy === 'function') instance.destroy();
        mountEl.innerHTML = '';
      },
    };
  }

  root.SeleneAvatarApp = { mount: mountAvatarApp };
})(typeof window !== 'undefined' ? window : globalThis);


}
