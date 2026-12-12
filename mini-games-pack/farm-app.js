// Selene 小手机 · 独立 App：萌宠农场（QQ农场 2.5D）
// 与小游戏厅（SeleneGameCenter）共享 localStorage 与事件总线，萌宠/盲盒/Q版捏人/铭牌/悬浮桌宠全链路实时互通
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

  function mountFarmApp(mountEl, options = {}) {
    const game = (root.MG_GAMES || {})['homestead'];
    if (!game) {
      mountEl.innerHTML = '<div style="padding:24px;text-align:center;color:#666">未加载 games/homestead.js</div>';
      return { destroy() {} };
    }

    let dropTab = 'box';
    let lastReward = null;
    let toastTimer = null;

    const rootEl = document.createElement('div');
    rootEl.className = 'mg-root farm-app-root';
    rootEl.innerHTML = `
      <header class="mg-topbar farm-app-topbar">
        <button class="mg-nav-btn" id="faBackBtn">${typeof options.onExit === 'function' ? '‹ 桌面' : ''}</button>
        <div class="mg-title" id="faTitle">萌宠农场</div>
        <div class="fa-right-group">
          ${typeof options.onOpenGameCenter === 'function' ? '<button class="mg-nav-btn right" id="faGoArcade" title="前往小游戏厅"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 8q1-3 4-3h8q3 0 4 3l2 9q-1 4-6-1H8q-5 5-6 1zM6 10h6M9 7v6m6-2h1m1-2h1"/></svg></button>' : ''}
          <button class="mg-nav-btn right" id="faOpenDrops" title="打开奇迹盲盒与萌宠馆">${root.SeleneUI.icon('gift',{size:16})}盲盒</button>
        </div>
      </header>
      <main class="mg-body no-scroll" id="faBody"></main>
      <div id="faOverlay"></div>
      <div class="mg-badge-toast" id="faBadgeToast"></div>
    `;

    mountEl.innerHTML = '';
    mountEl.appendChild(rootEl);

    const backBtn = rootEl.querySelector('#faBackBtn');
    const goArcadeBtn = rootEl.querySelector('#faGoArcade');
    const openDropsBtn = rootEl.querySelector('#faOpenDrops');
    const bodyEl = rootEl.querySelector('#faBody');
    const overlayEl = rootEl.querySelector('#faOverlay');
    const badgeToast = rootEl.querySelector('#faBadgeToast');

    backBtn.onclick = () => {
      if (typeof options.onExit === 'function') options.onExit();
    };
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

    function openDropCabinet(tab) {
      const D = root.SeleneDrops;
      if (!D) return;
      if (tab) dropTab = tab;
      const st = D.loadState();
      const eqPet = D.getEquippedPet();
      const ownedPetCount = Object.keys(st.pets || {}).length;
      const unlockedPartCount = (st.unlockedParts || []).length;
      const totalParts = D.DROPPABLE_PARTS.length;

      let contentHtml = '';
      if (dropTab === 'box') {
        let rewardHtml = '';
        if (lastReward) {
          if (lastReward.kind === 'pet') {
            const p = lastReward.pet;
            rewardHtml = `
              <div class="mg-reward-card" style="background:${p.bg}">
                <span class="mg-rarity-pill ${p.rarity}">${p.rarity} · ${lastReward.isNew ? 'NEW 萌宠' : `升至 ★${lastReward.star}`}</span>
                <div class="mg-reward-art">${D.renderPetSVG(p)}</div>
                <div class="mg-reward-name">${p.name}</div>
                <div class="mg-reward-desc">${p.desc}</div>
                <button type="button" class="mg-btn dark" id="faEquipJustGot" style="margin-top:8px;padding:6px 14px">🐾 立即带回农场</button>
              </div>
            `;
          } else {
            const pt = lastReward.part;
            rewardHtml = `
              <div class="mg-reward-card part">
                <span class="mg-rarity-pill ${pt.rarity}">${pt.rarity} · 解锁 Q 版稀有装扮</span>
                <div class="mg-reward-emoji">${pt.icon}</div>
                <div class="mg-reward-name">${pt.name}</div>
                <div class="mg-reward-desc">已同步加入你的游戏厅 Q 版捏人衣橱！</div>
                ${
                  typeof options.onOpenAvatarApp === 'function' || typeof options.onOpenGameCenter === 'function'
                    ? '<button type="button" class="mg-btn" id="faGoAvatarMaker" style="margin-top:8px;padding:6px 14px">🎨 去 Q 版形象穿戴</button>'
                    : ''
                }
              </div>
            `;
          }
        }

        contentHtml = `
          <div class="mg-drop-stage">
            <div class="mg-drop-stats">
              <span>🐾 小宠物 ${ownedPetCount}/${D.PETS.length}</span>
              <span>✨ 稀有装扮 ${unlockedPartCount}/${totalParts}</span>
            </div>
            ${rewardHtml}
            <button type="button" class="mg-gift-btn ${st.boxes > 0 ? 'ready' : ''}" id="faCrackBoxBtn" ${st.boxes <= 0 ? 'disabled' : ''}>
              <span class="mg-gift-ic">🎁</span>
              <strong>${st.boxes > 0 ? `点此拆开盲盒（剩余 ${st.boxes} 个）` : '暂无盲盒 · 农场商店兑换或游戏厅通关掉落！'}</strong>
              <small>与小游戏厅实时共享：抽到萌宠立刻进农场打工加速</small>
            </button>
          </div>
        `;
      } else {
        contentHtml = `
          <div class="mg-pet-info-box">
            🐾 <b>跨 App 萌宠联动：</b>在农场里可加速作物生长 + 最高 +40% 收益（喂食换装实时同步），同时同步到游戏厅推箱子与小手机桌面悬浮窗！
          </div>
          <div class="mg-buddy-bar" id="faBuddyBar"></div>
          <div class="mg-equipped-bar">
            <span>当前随行：</span>
            ${
              eqPet
                ? `<span class="mg-pet-pill"><img src="${D.petDataUri(eqPet)}" alt="">${eqPet.name} · 亲密Lv.${(() => { try { return JSON.parse(localStorage.getItem('selene_phone_homestead_v2') || '{}')?.petCare?.bondLv || 1; } catch { return 1; } })()}</span><button class="mg-mini-link" id="faUnequipPet">卸下</button>`
                : '<span style="opacity:.78">暂未携带小宠物</span>'
            }
          </div>
          <div class="mg-pet-grid">
            ${D.PETS.map((p) => {
              const star = st.pets[p.id] || 0;
              const owned = star > 0;
              const isEq = eqPet && eqPet.id === p.id;
              const hideMeta = p.hidden && !owned;
              return `
                <div class="mg-pet-card ${owned ? 'owned' : 'locked'} ${isEq ? 'equipped' : ''}">
                  <div class="mg-pet-top">
                    <span class="mg-rarity-pill ${p.rarity}">${p.hidden ? '隐藏 SP' : p.rarity}</span>
                    ${owned ? `<span class="mg-pet-star">★${star}</span>` : '<span class="mg-lock-tag">🔒</span>'}
                  </div>
                  <div class="mg-pet-art" style="background:${owned ? p.bg : '#eceef5'}">${hideMeta ? '<div class="mg-mystery-box">❓</div>' : D.renderPetSVG(p)}</div>
                  <div class="mg-pet-name">${hideMeta ? '？？？隐藏皮肤' : p.name}</div>
                  <div class="mg-pet-desc">${hideMeta ? '【神秘隐藏款】在奇迹盲盒中有概率抽中解锁！' : p.desc}</div>
                  ${
                    owned
                      ? `<button type="button" class="mg-btn ${isEq ? 'soft' : ''}" data-equip-pet="${p.id}" style="width:100%;padding:5px 8px;font-size:11px;margin-top:6px">${isEq ? '随行中' : '带在身边'}</button>`
                      : `<div class="mg-pet-lock-tip">${p.hidden ? '隐藏款 · 盲盒概率掉落' : '盲盒掉落'}</div>`
                  }
                </div>
              `;
            }).join('')}
          </div>
        `;
      }

      overlayEl.innerHTML = `
        <div class="mg-overlay">
          <div class="mg-modal mg-badge-modal">
            <div class="mg-badge-head">
              <div>
                <div class="mg-modal-title" style="margin:0;text-align:left">🎁 奇迹盲盒 · 萌宠馆</div>
                <div class="mg-badge-sub">与小游戏厅实时同步 · 农场金币也可兑换盲盒</div>
              </div>
              <button class="mg-btn soft" id="faCloseDrops">关闭</button>
            </div>
            <div class="mg-badge-tabs" style="grid-template-columns:repeat(2,1fr)">
              <button class="am-tab ${dropTab === 'box' ? 'active' : ''}" data-dtab="box">🎁 拆盲盒 (${st.boxes})</button>
              <button class="am-tab ${dropTab === 'pets' ? 'active' : ''}" data-dtab="pets">🐾 小宠物 (${ownedPetCount}/${D.PETS.length})</button>
            </div>
            ${contentHtml}
          </div>
        </div>
      `;

      overlayEl.querySelector('#faCloseDrops').onclick = () => {
        overlayEl.innerHTML = '';
        lastReward = null;
      };
      overlayEl.querySelectorAll('[data-dtab]').forEach((b) => {
        b.onclick = () => openDropCabinet(b.dataset.dtab);
      });
      const crackBtn = overlayEl.querySelector('#faCrackBoxBtn');
      if (crackBtn) {
        crackBtn.onclick = () => {
          const reward = D.openBox();
          if (reward) {
            lastReward = reward;
            openDropCabinet('box');
          }
        };
      }
      const eqJustBtn = overlayEl.querySelector('#faEquipJustGot');
      if (eqJustBtn && lastReward && lastReward.pet) {
        eqJustBtn.onclick = () => {
          D.equipPet(lastReward.pet.id);
          openDropCabinet('pets');
        };
      }
      const goAvatarBtn = overlayEl.querySelector('#faGoAvatarMaker');
      if (goAvatarBtn) {
        goAvatarBtn.onclick = () => {
          overlayEl.innerHTML = '';
          lastReward = null;
          if (typeof options.onOpenAvatarApp === 'function') {
            options.onOpenAvatarApp();
          } else if (typeof options.onOpenGameCenter === 'function') {
            options.onOpenGameCenter('avatar-maker');
          }
        };
      }
      const buddyBar = overlayEl.querySelector('#faBuddyBar');
      if (buddyBar && root.SeleneFloatingBuddy) {
        const bCfg = root.SeleneFloatingBuddy.loadCfg();
        buddyBar.innerHTML = `
          <span>📌 小手机桌面悬浮窗：</span>
          <button type="button" class="mg-btn ${bCfg.enabled ? '' : 'soft'}" id="faToggleBuddy" style="padding:4px 10px;font-size:11px">${bCfg.enabled ? '已开启' : '点此开启'}</button>
          <button type="button" class="mg-btn soft" id="faCycleBuddyMode" style="padding:4px 8px;font-size:11px">${bCfg.mode === 'both' ? '👥双人同框' : bCfg.mode === 'avatar' ? '🧑仅小人' : '🐾仅宠物'}</button>
        `;
        buddyBar.querySelector('#faToggleBuddy').onclick = () => {
          root.SeleneFloatingBuddy.toggle();
          openDropCabinet('pets');
        };
        buddyBar.querySelector('#faCycleBuddyMode').onclick = () => {
          const nextMap = { both: 'avatar', avatar: 'pet', pet: 'both' };
          root.SeleneFloatingBuddy.setEnabled(true, nextMap[bCfg.mode] || 'both');
          openDropCabinet('pets');
        };
      }
      const unPetBtn = overlayEl.querySelector('#faUnequipPet');
      if (unPetBtn) {
        unPetBtn.onclick = () => {
          D.equipPet(null);
          openDropCabinet('pets');
        };
      }
      overlayEl.querySelectorAll('[data-equip-pet]').forEach((btn) => {
        btn.onclick = () => {
          const pid = btn.dataset.equipPet;
          D.equipPet(eqPet && eqPet.id === pid ? null : pid);
          openDropCabinet('pets');
        };
      });
    }

    openDropsBtn.onclick = () => openDropCabinet('box');

    const instance = game.create({
      container: bodyEl,
      getRecord: () => loadRecords().homestead || {},
      onSaveRecord: (patch) => {
        const records = loadRecords();
        records.homestead = { ...(records.homestead || {}), ...patch };
        saveRecords(records);

        if (root.SeleneBadges) {
          const { newlyUnlocked } = root.SeleneBadges.evaluate(records);
          if (newlyUnlocked && newlyUnlocked.length) {
            showUnlockToast(newlyUnlocked[0]);
          }
        }
        try {
          window.dispatchEvent(new CustomEvent('selene:farm-updated', { detail: records.homestead }));
        } catch {}
      },
    });

    function onFarmNav({ detail }) {
      if (!detail || detail.handled) return;
      const open = { kitchen:options.onOpenKitchen, avatar: options.onOpenAvatarApp, arcade: options.onOpenGameCenter,
        blindbox: options.onOpenBlindBoxApp || (() => openDropCabinet('box')) }[detail.action];
      if (typeof open !== 'function') return;
      detail.handled = true;
      open();
    }
    root.addEventListener('selene:farm-nav', onFarmNav);
    return {
      openDropCabinet,
      destroy() {
        root.removeEventListener('selene:farm-nav', onFarmNav);
        if (toastTimer) clearTimeout(toastTimer);
        if (instance && typeof instance.destroy === 'function') instance.destroy();
        mountEl.innerHTML = '';
      },
    };
  }

  root.SeleneFarmApp = { mount: mountFarmApp };
})(typeof window !== 'undefined' ? window : globalThis);
