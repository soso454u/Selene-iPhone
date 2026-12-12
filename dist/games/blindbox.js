const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){

// Selene 小手机 · 独立 App：奇迹盲盒 & 萌宠馆（拆盲盒 + 隐藏皮肤图鉴 + 稀有装扮库）
// 与小游戏厅（SeleneGameCenter）、独立萌宠农场（SeleneFarmApp）、Q版形象（SeleneAvatarApp）实时共享数据
(function (root) {
  'use strict';

  const HOME_KEY = 'selene_phone_homestead_v2';
  const BOX_COST = 150;

  function readHomeCoins() {
    try {
      const raw = JSON.parse(localStorage.getItem(HOME_KEY) || 'null');
      return raw ? Number(raw.coins) || 0 : 0;
    } catch {
      return 0;
    }
  }

  function readBondLv() {
    try {
      const raw = JSON.parse(localStorage.getItem(HOME_KEY) || 'null');
      return raw && raw.petCare ? Number(raw.petCare.bondLv) || 1 : 1;
    } catch {
      return 1;
    }
  }

  function spendHomeCoinsForBox() {
    try {
      const raw = JSON.parse(localStorage.getItem(HOME_KEY) || 'null');
      if (!raw || (Number(raw.coins) || 0) < BOX_COST) return false;
      raw.coins = Number(raw.coins) - BOX_COST;
      localStorage.setItem(HOME_KEY, JSON.stringify(raw));
      return true;
    } catch {
      return false;
    }
  }

  function mountBlindBoxApp(mountEl, options = {}) {
    const D = root.SeleneDrops;
    if (!D) {
      mountEl.innerHTML = '<div style="padding:24px;text-align:center;color:#666">未加载 drops.js</div>';
      return { destroy() {} };
    }

    let activeTab = options.initialTab || 'box'; // 'box' | 'pets' | 'parts'
    let petFilter = 'all'; // 'all' | 'hidden' | 'normal'
    let lastReward = null;
    let toastTimer = null;

    const rootEl = document.createElement('div');
    rootEl.className = 'mg-root blindbox-app-root';
    rootEl.innerHTML = `
      <header class="mg-topbar blindbox-app-topbar">
        <button class="mg-nav-btn" id="bbBackBtn">${typeof options.onExit === 'function' ? '‹ 桌面' : ''}</button>
        <div class="mg-title">奇迹盲盒</div>
        <div class="fa-right-group">
          ${typeof options.onOpenFarm === 'function' ? `<button class="mg-nav-btn right" id="bbGoFarm" aria-label="前往独立萌宠农场">${window.SeleneUI ? window.SeleneUI.icon("farm", { size: 17 }) : "农场"}</button>` : ''}
          ${typeof options.onOpenAvatarApp === 'function' ? `<button class="mg-nav-btn right" id="bbGoAvatar" aria-label="前往Q版形象">${window.SeleneUI ? window.SeleneUI.icon("user", { size: 17 }) : "形象"}</button>` : ''}
          ${typeof options.onOpenGameCenter === 'function' ? `<button class="mg-nav-btn right" id="bbGoArcade" aria-label="前往小游戏厅">${window.SeleneUI ? window.SeleneUI.icon("joystick", { size: 17 }) : "游戏"}</button>` : ''}
        </div>
      </header>
      <main class="mg-body" id="bbBody"></main>
      <div class="mg-badge-toast" id="bbToast"></div>
    `;

    mountEl.innerHTML = '';
    mountEl.appendChild(rootEl);

    const backBtn = rootEl.querySelector('#bbBackBtn');
    const goFarmBtn = rootEl.querySelector('#bbGoFarm');
    const goAvatarBtn = rootEl.querySelector('#bbGoAvatar');
    const goArcadeBtn = rootEl.querySelector('#bbGoArcade');
    const bodyEl = rootEl.querySelector('#bbBody');
    const toastEl = rootEl.querySelector('#bbToast');

    backBtn.onclick = () => {
      if (typeof options.onExit === 'function') options.onExit();
    };
    if (goFarmBtn) goFarmBtn.onclick = () => options.onOpenFarm();
    if (goAvatarBtn) goAvatarBtn.onclick = () => options.onOpenAvatarApp();
    if (goArcadeBtn) goArcadeBtn.onclick = () => options.onOpenGameCenter();

    function showNotice(title, sub) {
      toastEl.innerHTML = `
        <div class="mg-toast-inner" style="background:linear-gradient(135deg,#fb7185,#f59e0b)">
          <span class="mg-toast-ic">🎁</span>
          <div class="mg-toast-text">
            <strong>${title}</strong>
            <small>${sub || ''}</small>
          </div>
        </div>
      `;
      toastEl.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
    }

    function render() {
      const st = D.loadState();
      const eqPet = D.getEquippedPet();
      const ownedPetCount = Object.keys(st.pets || {}).length;
      const hiddenAll = D.PETS.filter((p) => p.hidden);
      const hiddenOwned = hiddenAll.filter((p) => st.pets && st.pets[p.id]).length;
      const unlockedPartCount = (st.unlockedParts || []).length;
      const totalParts = D.DROPPABLE_PARTS.length;
      const coins = readHomeCoins();
      const bondLv = readBondLv();

      let tabContent = '';
      if (activeTab === 'box') {
        let rewardHtml = '';
        if (lastReward) {
          if (lastReward.kind === 'pet') {
            const p = lastReward.pet;
            rewardHtml = `
              <div class="mg-reward-card" style="background:${p.bg}">
                <span class="mg-rarity-pill ${p.rarity}">${p.hidden ? '隐藏 SP' : p.rarity} · ${lastReward.isNew ? 'NEW 萌宠' : `升至 ★${lastReward.star}`}</span>
                <div class="mg-reward-art">${D.renderPetSVG(p)}</div>
                <div class="mg-reward-name">${p.name}</div>
                <div class="mg-reward-desc">${p.desc}</div>
                <button type="button" class="mg-btn dark" id="bbEquipJustGot" style="margin-top:8px;padding:6px 14px">🐾 立即带在身边</button>
              </div>
            `;
          } else {
            const pt = lastReward.part;
            rewardHtml = `
              <div class="mg-reward-card part">
                <span class="mg-rarity-pill ${pt.rarity}">${pt.rarity} · 解锁 Q 版稀有装扮</span>
                <div class="mg-reward-emoji">${pt.icon}</div>
                <div class="mg-reward-name">${pt.name}</div>
                <div class="mg-reward-desc">已永久加入你的 Q 版形象衣橱！</div>
                ${
                  typeof options.onOpenAvatarApp === 'function'
                    ? '<button type="button" class="mg-btn" id="bbRewardGoAvatar" style="margin-top:8px;padding:6px 14px">🎨 去 Q 版形象穿戴</button>'
                    : ''
                }
              </div>
            `;
          }
        }

        tabContent = `
          <div class="mg-drop-stage">
            <div class="mg-drop-stats">
              <span>🐾 萌宠 ${ownedPetCount}/${D.PETS.length}</span>
              <span>✨ 隐藏 ${hiddenOwned}/${hiddenAll.length}</span>
              <span>🎀 装扮 ${unlockedPartCount}/${totalParts}</span>
            </div>
            ${rewardHtml}
            <button type="button" class="mg-gift-btn ${st.boxes > 0 ? 'ready' : ''}" id="bbCrackBtn" ${st.boxes <= 0 ? 'disabled' : ''}>
              <span class="mg-gift-ic">🎁</span>
              <strong>${st.boxes > 0 ? `点此拆开盲盒（剩余 ${st.boxes} 个）` : '暂无盲盒 · 可下方兑换或游戏通关掉落！'}</strong>
              <small>概率掉落 5 款隐藏皮肤（乌萨奇 / 小八 / 吉伊 / 摇摆小狗）及 16 只萌宠、捏人装扮</small>
            </button>
            <div class="bb-exchange-card">
              <div>
                <strong>💰 农场金币兑换盲盒</strong>
                <small>当前农场金币：💰${coins} · 每次消耗 💰${BOX_COST}</small>
              </div>
              <button type="button" class="mg-btn ${coins >= BOX_COST ? '' : 'soft'}" id="bbBuyBoxBtn">兑换 1 个</button>
            </div>
          </div>
        `;
      } else if (activeTab === 'pets') {
        const list = D.PETS.filter((p) => {
          if (petFilter === 'hidden') return !!p.hidden;
          if (petFilter === 'normal') return !p.hidden;
          return true;
        });

        tabContent = `
          <div class="mg-pet-info-box">
            <b>跨 App 萌宠联动：</b>抽中的萌宠与隐藏皮肤可在<b>独立农场</b>加速增产（喂食升级亲密度）、<b>推箱子</b>与<b>桌面悬浮窗</b>同步出战！
          </div>
          <div class="mg-buddy-bar" id="bbBuddyBar"></div>
          <div class="mg-equipped-bar">
            <span>当前随行：</span>
            ${
              eqPet
                ? `<span class="mg-pet-pill"><img src="${D.petDataUri(eqPet)}" alt="">${eqPet.name} · 亲密Lv.${bondLv}</span><button class="mg-mini-link" id="bbUnequipPet">卸下</button>`
                : '<span style="opacity:.78">暂未携带小宠物</span>'
            }
          </div>
          <div class="bb-filter-row">
            <button type="button" class="bb-filter-chip ${petFilter === 'all' ? 'active' : ''}" data-pfilter="all">全部 (${D.PETS.length})</button>
            <button type="button" class="bb-filter-chip ${petFilter === 'hidden' ? 'active' : ''}" data-pfilter="hidden">隐藏皮肤 (${hiddenOwned}/${hiddenAll.length})</button>
            <button type="button" class="bb-filter-chip ${petFilter === 'normal' ? 'active' : ''}" data-pfilter="normal">常规萌宠 (${D.PETS.length - hiddenAll.length})</button>
          </div>
          <div class="mg-pet-grid bb-pet-grid">
            ${list.map((p) => {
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
                  <div class="mg-pet-art" style="background:${owned ? p.bg : '#eceef5'}">${hideMeta ? '<div class="mg-mystery-box">?</div>' : D.renderPetSVG(p)}</div>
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
      } else {
        tabContent = `
          <div class="mg-pet-info-box">
            <b>Q 版捏人稀有部件：</b>从盲盒开出的稀有发型、种族、头饰和穿搭会自动同步到「Q版形象」衣橱！
          </div>
          <div class="bb-part-grid">
            ${D.DROPPABLE_PARTS.map((pt) => {
              const unlocked = D.isPartUnlocked(pt.cat, pt.idx);
              return `
                <div class="bb-part-card ${unlocked ? 'owned' : 'locked'}">
                  <span class="mg-rarity-pill ${pt.rarity}">${pt.rarity}</span>
                  <div class="bb-part-ic">${pt.icon}</div>
                  <strong>${unlocked ? pt.name : '？？？'}</strong>
                  <small>${unlocked ? '已解锁' : '盲盒掉落'}</small>
                </div>
              `;
            }).join('')}
          </div>
        `;
      }

      bodyEl.innerHTML = `
        <div class="bb-wrap">
          <div class="mg-badge-tabs">
            <button type="button" class="am-tab ${activeTab === 'box' ? 'active' : ''}" data-bbtab="box">拆盲盒 (${st.boxes})</button>
            <button type="button" class="am-tab ${activeTab === 'pets' ? 'active' : ''}" data-bbtab="pets">萌宠图鉴 (${ownedPetCount}/${D.PETS.length})</button>
            <button type="button" class="am-tab ${activeTab === 'parts' ? 'active' : ''}" data-bbtab="parts">装扮库 (${unlockedPartCount}/${totalParts})</button>
          </div>
          ${tabContent}
        </div>
      `;

      bodyEl.querySelectorAll('[data-bbtab]').forEach((b) => {
        b.onclick = () => {
          activeTab = b.dataset.bbtab;
          render();
        };
      });

      bodyEl.querySelectorAll('[data-pfilter]').forEach((b) => {
        b.onclick = () => {
          petFilter = b.dataset.pfilter;
          render();
        };
      });

      const crackBtn = bodyEl.querySelector('#bbCrackBtn');
      if (crackBtn) {
        crackBtn.onclick = () => {
          const reward = D.openBox();
          if (!reward) return;
          lastReward = reward;
          render();
        };
      }

      const buyBtn = bodyEl.querySelector('#bbBuyBoxBtn');
      if (buyBtn) {
        buyBtn.onclick = () => {
          if (!spendHomeCoinsForBox()) {
            return showNotice('农场金币不足', `需要 💰${BOX_COST} 才能兑换盲盒，先去农场收菜吧！`);
          }
          const left = D.grantBox(1);
          render();
          showNotice('兑换成功！', `已获得 1 个奇迹盲盒（当前共有 ${left} 个）`);
        };
      }

      const eqJustGot = bodyEl.querySelector('#bbEquipJustGot');
      if (eqJustGot && lastReward && lastReward.kind === 'pet') {
        eqJustGot.onclick = () => {
          D.equipPet(lastReward.pet.id);
          render();
          showNotice(`已随行 · ${lastReward.pet.name}`, '农场、悬浮窗与推箱子已同步切换！');
        };
      }

      const goAvReward = bodyEl.querySelector('#bbRewardGoAvatar');
      if (goAvReward && typeof options.onOpenAvatarApp === 'function') {
        goAvReward.onclick = () => options.onOpenAvatarApp();
      }

      const buddyHost = bodyEl.querySelector('#bbBuddyBar');
      if (buddyHost && root.SeleneFloatingBuddy) {
        root.SeleneFloatingBuddy.renderToggleBar(buddyHost);
      }

      const unequipBtn = bodyEl.querySelector('#bbUnequipPet');
      if (unequipBtn) {
        unequipBtn.onclick = () => {
          D.equipPet(null);
          render();
        };
      }

      bodyEl.querySelectorAll('[data-equip-pet]').forEach((b) => {
        b.onclick = () => {
          D.equipPet(b.dataset.equipPet);
          render();
        };
      });
    }

    function onDropOrPetChanged() {
      render();
    }

    root.addEventListener('selene:drop-unlocked', onDropOrPetChanged);
    root.addEventListener('selene:pet-changed', onDropOrPetChanged);

    render();

    return {
      destroy() {
        clearTimeout(toastTimer);
        root.removeEventListener('selene:drop-unlocked', onDropOrPetChanged);
        root.removeEventListener('selene:pet-changed', onDropOrPetChanged);
        mountEl.innerHTML = '';
      },
    };
  }

  root.SeleneBlindBoxApp = {
    mount: mountBlindBoxApp,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
