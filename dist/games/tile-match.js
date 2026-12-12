const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){

// 软萌叠叠乐（羊了个羊式 3连堆叠消除 · 300 关 + 撤回/移出3张/洗牌道具）
(function (root) {
  'use strict';

  const ICONS = [
    { emoji: '🍓', bg: '#ffe4ee', border: '#fb7185' },
    { emoji: '🍑', bg: '#ffedd5', border: '#fb923c' },
    { emoji: '🍋', bg: '#fef9c3', border: '#eab308' },
    { emoji: '🍀', bg: '#dcfce7', border: '#22c55e' },
    { emoji: '🫐', bg: '#dbeafe', border: '#3b82f6' },
    { emoji: '🍇', bg: '#f3e8ff', border: '#a855f7' },
    { emoji: '🧁', bg: '#fce7f3', border: '#ec4899' },
    { emoji: '🍡', bg: '#f0fdf4', border: '#10b981' },
    { emoji: '🌙', bg: '#eef2ff', border: '#6366f1' },
    { emoji: '⭐', bg: '#fef3c7', border: '#f59e0b' },
    { emoji: '🧶', bg: '#fae8ff', border: '#d946ef' },
    { emoji: '🎀', bg: '#ffe4e6', border: '#f43f5e' },
  ];

  // 300 个递增难度堆叠关卡（前轻松后烧脑，保证每种图案都是 3 的倍数）
  const LEVELS = Array.from({ length: 300 }, (_, i) => {
    const id = i + 1;
    const types = Math.min(ICONS.length, 4 + Math.floor(i / 8));
    const layers = Math.min(9, 2 + Math.floor(i / 12)) - (i>100 ? (i%3) : 0);
    const triplets = Math.min(Math.floor(layers*20/3), 7 + Math.floor(i*.47), layers*6 - (i>85 ? i%8 : 0));
    return { id, types, triplets, layers };
  });

  function createTileMatchGame({ container, onSaveRecord, getRecord }) {
    const state = {
      levelIdx: Math.min(Math.max((getRecord()?.maxLevel || 1) - 1, getRecord()?.cleared || 0), LEVELS.length - 1),
      tiles: [], // { id, type, x, y, layer, removed }
      dock: [],
      reserve: [], // 移出暂存区
      history: [],
      pickerOpen: false,
      won: false,
      over: false,
      tools: { out: 1, undo: 2, shuffle: 1 },
      usedBooster: false,
      startTs: Date.now(),
    };

    const TILE_W = 46;
    const TILE_H = 52;
    const BOARD_W = 332;
    const BOARD_H = 338;

    function buildLevel(idx) {
      const safe = ((idx % LEVELS.length) + LEVELS.length) % LEVELS.length;
      state.levelIdx = safe;
      const lvl = LEVELS[safe];
      const random = root.SeleneAntiCheat.createSeededRng('tiles-'+lvl.id);
      // 每批至多三组，按生成顺序倒着取牌，槽中至多暂留六张。
      const pool = [];
      for (let t=0;t<lvl.triplets;) {
        const batch=[], count=Math.min(lvl.triplets-t,t<4 && safe<6 ? 2 : 3);
        for(let j=0;j<count;j++,t++) {
          const type=t%lvl.types;
          batch.push(type,type,type);
        }
        for(let i=batch.length-1;i>0;i--) {
          const j=Math.floor(random()*(i+1));
          [batch[i],batch[j]]=[batch[j],batch[i]];
        }
        pool.push(...batch);
      }

      const tiles = [];
      let seq = 1;
      const cols = 6;
      const rows = 5;
      const startX = (BOARD_W - cols * TILE_W) / 2;
      const startY = (BOARD_H - rows * TILE_H) / 2;
      const layerPositions = new Map();

      pool.forEach((type, k) => {
        const layer = Math.floor(k / (pool.length / lvl.layers));
        if (!layerPositions.has(layer)) {
          const positions = [];
          const colCount = layer % 2 === 0 ? cols : cols - 1;
          const rowCount = layer % 2 === 0 ? rows : rows - 1;
          for (let row = 0; row < rowCount; row++) for (let col = 0; col < colCount; col++) positions.push({ col, row });
          for (let i = positions.length - 1; i > 0; i--) {
            const j = Math.floor(random() * (i + 1));
            [positions[i], positions[j]] = [positions[j], positions[i]];
          }
          layerPositions.set(layer, positions);
        }
        const { col, row } = layerPositions.get(layer).pop();
        const offset = (layer % 2) * (TILE_W * 0.42);
        const x = Math.round(startX + col * TILE_W + offset);
        const y = Math.round(startY + row * TILE_H + (layer % 2) * 18 - layer * 2);
        tiles.push({ id: seq++, type, x, y, layer, removed: false });
      });

      state.tiles = tiles;
      state.dock = [];
      state.reserve = [];
      state.history = [];
      state.pickerOpen = false;
      state.won = false;
      state.over = false;
      state.tools = { out: 1, undo: safe >= 35 ? 1 : 2, shuffle: 1 };
      state.usedBooster = false;
      state.startTs = Date.now();
      render();
    }

    function isBlocked(tile) {
      for (const other of state.tiles) {
        if (other.removed || other.id === tile.id) continue;
        if (other.layer <= tile.layer) continue;
        if (Math.abs(other.x - tile.x) < TILE_W - 8 && Math.abs(other.y - tile.y) < TILE_H - 8) {
          return true;
        }
      }
      return false;
    }

    function insertToDock(tile, fromReserve = false) {
      if (state.won || state.over) return;
      if (state.dock.length >= 7) return;

      if (!fromReserve) {
        tile.removed = true;
        state.history.push({ tileId: tile.id, fromReserve: false });
      } else {
        state.reserve = state.reserve.filter((t) => t.id !== tile.id);
        state.history.push({ tileId: tile.id, fromReserve: true });
      }

      // 同花色自动靠拢排列
      const sameIdx = state.dock.findLastIndex((t) => t.type === tile.type);
      if (sameIdx !== -1) state.dock.splice(sameIdx + 1, 0, tile);
      else state.dock.push(tile);

      // 检查 3 连消除
      const counts = new Map();
      for (const d of state.dock) counts.set(d.type, (counts.get(d.type) || 0) + 1);
      for (const [tp, cnt] of counts.entries()) {
        if (cnt >= 3) {
          let toDel = 3;
          state.dock = state.dock.filter((d) => {
            if (d.type === tp && toDel > 0) { toDel--; return false; }
            return true;
          });
          // 消除后不可再撤回这步
          state.history = [];
        }
      }

      const leftCount = state.tiles.filter((t) => !t.removed).length + state.reserve.length;
      if (leftCount === 0 && state.dock.length === 0) {
        state.won = true;
        const rec = getRecord() || {};
        const doneSet = new Set(Array.isArray(rec.clearedIds) ? rec.clearedIds : []);
        doneSet.add(state.levelIdx);
        const elapsed = Math.max(1, Math.round((Date.now() - state.startTs) / 1000));
        const prevFast = Number(rec.fastestSec) || 0;
        onSaveRecord({
          cleared: doneSet.size,
          clearedIds: [...doneSet],
          maxLevel: Math.max(rec.maxLevel || 1, Math.min(LEVELS.length, state.levelIdx + 2)),
          fastestSec: prevFast ? Math.min(prevFast, elapsed) : elapsed,
          lastSec: elapsed,
          noBoosterClear: Boolean(rec.noBoosterClear || !state.usedBooster),
        });
      } else if (state.dock.length >= 7) {
        state.over = true;
      }
      render();
    }

    function useUndo() {
      if (!state.history.length || state.won || state.over || state.tools.undo <= 0) return;
      const last = state.history.pop();
      const idx = state.dock.findIndex((t) => t.id === last.tileId);
      if (idx === -1) return;
      state.tools.undo -= 1;
      state.usedBooster = true;
      const [tile] = state.dock.splice(idx, 1);
      if (last.fromReserve) state.reserve.push(tile);
      else tile.removed = false;
      render();
    }

    function useMoveOut() {
      if (!state.dock.length || state.won || state.tools.out <= 0) return;
      state.tools.out -= 1;
      state.usedBooster = true;
      const take = state.dock.splice(0, Math.min(3, state.dock.length));
      state.reserve.push(...take);
      state.over = false;
      state.history = [];
      render();
    }

    function useShuffle() {
      if (state.won || state.over || state.tools.shuffle <= 0) return;
      state.tools.shuffle -= 1;
      state.usedBooster = true;
      const active = state.tiles.filter((t) => !t.removed);
      const types = active.map((t) => t.type);
      for (let i = types.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [types[i], types[j]] = [types[j], types[i]];
      }
      active.forEach((t, i) => { t.type = types[i]; });
      render();
    }

    container.innerHTML = `
      <div class="mg-hud">
        <div class="mg-stat-group">
          <button class="pc-level-pill" id="tmLvlPill" style="flex:0 0 auto;padding:5px 11px">第 1 关</button>
          <div class="mg-chip"><span class="label">剩</span><span id="tmLeft">0</span></div>
        </div>
        <button class="mg-btn soft" id="tmReset">重开</button>
      </div>
      <div class="tm-stage">
        <div class="tm-board" id="tmBoard" style="width:${BOARD_W}px;height:${BOARD_H}px"></div>
        <div class="tm-reserve" id="tmReserve"></div>
        <div class="tm-dock" id="tmDock"></div>
      </div>
      <div class="pc-orb-bar" style="padding:4px 8px 0">
        <button class="pc-orb-btn blue" id="tmOutBtn">
          <span class="pc-orb-icon">⬆</span>
          <span class="pc-orb-cnt" id="tmOutCnt">1</span>
          <span class="pc-orb-label">移出3张</span>
        </button>
        <button class="pc-orb-btn orange" id="tmUndoBtn">
          <span class="pc-orb-icon">↩</span>
          <span class="pc-orb-cnt" id="tmUndoCnt">2</span>
          <span class="pc-orb-label">撤回</span>
        </button>
        <button class="pc-orb-btn green" id="tmShuffleBtn">
          <span class="pc-orb-icon">⟳</span>
          <span class="pc-orb-cnt" id="tmShufCnt">1</span>
          <span class="pc-orb-label">洗牌</span>
        </button>
        <button class="pc-orb-btn pink" id="tmPickBtn">
          <span class="pc-orb-icon">⊞</span>
          <span class="pc-orb-label">300关</span>
        </button>
      </div>
      <div id="tmModalHost"></div>
    `;

    const boardEl = container.querySelector('#tmBoard');
    const reserveEl = container.querySelector('#tmReserve');
    const dockEl = container.querySelector('#tmDock');
    const modalHost = container.querySelector('#tmModalHost');

    container.querySelector('#tmReset').onclick = () => buildLevel(state.levelIdx);
    container.querySelector('#tmOutBtn').onclick = useMoveOut;
    container.querySelector('#tmUndoBtn').onclick = useUndo;
    container.querySelector('#tmShuffleBtn').onclick = useShuffle;
    const openPicker = () => { state.pickerOpen = true; renderModal(); };
    container.querySelector('#tmPickBtn').onclick = openPicker;
    container.querySelector('#tmLvlPill').onclick = openPicker;

    function render() {
      const left = state.tiles.filter((t) => !t.removed).length + state.reserve.length;
      container.querySelector('#tmLvlPill').textContent = `第 ${state.levelIdx + 1}/${LEVELS.length} 关`;
      container.querySelector('#tmLeft').textContent = String(left);
      container.querySelector('#tmOutCnt').textContent = String(state.tools.out);
      container.querySelector('#tmUndoCnt').textContent = String(state.tools.undo);
      container.querySelector('#tmShufCnt').textContent = String(state.tools.shuffle);
      container.querySelector('#tmOutBtn').disabled = state.tools.out <= 0;
      container.querySelector('#tmUndoBtn').disabled = state.tools.undo <= 0;
      container.querySelector('#tmShuffleBtn').disabled = state.tools.shuffle <= 0;

      boardEl.innerHTML = '';
      const sorted = [...state.tiles].filter((t) => !t.removed).sort((a, b) => a.layer - b.layer);
      for (const tile of sorted) {
        const blocked = isBlocked(tile);
        const info = ICONS[tile.type];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `tm-tile${blocked ? ' blocked' : ''}`;
        btn.style.left = `${100 * tile.x / BOARD_W}%`;
        btn.style.width = `${100 * TILE_W / BOARD_W}%`;
        btn.style.top = `${100 * tile.y / BOARD_H}%`;
        btn.style.height = `${100 * TILE_H / BOARD_H}%`;
        btn.disabled = blocked;
        btn.style.zIndex = String(tile.layer * 10 + 1);
        btn.style.background = info.bg;
        btn.style.borderColor = info.border;
        btn.textContent = info.emoji;
        if (!blocked) btn.onclick = () => insertToDock(tile, false);
        boardEl.appendChild(btn);
      }

      reserveEl.innerHTML = '';
      state.reserve.forEach((tile) => {
        const info = ICONS[tile.type];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tm-dock-tile';
        btn.style.background = info.bg;
        btn.style.borderColor = info.border;
        btn.textContent = info.emoji;
        btn.onclick = () => insertToDock(tile, true);
        reserveEl.appendChild(btn);
      });

      dockEl.innerHTML = '';
      for (let i = 0; i < 7; i++) {
        const slot = document.createElement('div');
        slot.className = 'tm-slot';
        const tile = state.dock[i];
        if (tile) {
          const info = ICONS[tile.type];
          slot.innerHTML = `<span class="tm-dock-tile" style="background:${info.bg};border-color:${info.border}">${info.emoji}</span>`;
        }
        dockEl.appendChild(slot);
      }

      renderModal();
    }

    function renderModal() {
      if (state.pickerOpen) {
        const doneSet = new Set(Array.isArray(getRecord()?.clearedIds) ? getRecord().clearedIds : []);
        modalHost.innerHTML = `
          <div class="mg-overlay">
            <div class="mg-modal pc-picker-modal">
              <div class="mg-modal-title">软萌叠叠乐 · 选择关卡（300关）</div>
              <div class="pc-level-grid" id="tmGrid"></div>
              <div class="mg-modal-actions" style="margin-top:12px">
                <button class="mg-btn soft" id="tmClosePicker">返回游戏</button>
              </div>
            </div>
          </div>
        `;
        const gridEl = modalHost.querySelector('#tmGrid');
        const maxUnlocked = Math.min(LEVELS.length - 1, Math.max((getRecord()?.maxLevel || 1) - 1, doneSet.size));
        LEVELS.forEach((lvl, idx) => {
          const b = document.createElement('button');
          b.type = 'button';
          const locked = idx > maxUnlocked && !doneSet.has(idx);
          b.className = `pc-lvl-item${idx === state.levelIdx ? ' current' : ''}${doneSet.has(idx) ? ' done' : ''}${locked ? ' locked' : ''}`;
          b.disabled = locked;
          b.innerHTML = `<strong>${locked ? '🔒' : lvl.id}</strong><span>${lvl.triplets * 3}张</span>${doneSet.has(idx) ? '<em>✓</em>' : ''}`;
          if (!locked) b.onclick = () => buildLevel(idx);
          gridEl.appendChild(b);
        });
        modalHost.querySelector('.pc-level-grid .current')?.scrollIntoView({block:'nearest'});
        modalHost.querySelector('#tmClosePicker').onclick = () => { state.pickerOpen = false; renderModal(); };
        return;
      }

      if (!state.won && !state.over) { modalHost.innerHTML = ''; return; }
      modalHost.innerHTML = `
        <div class="mg-overlay">
          <div class="mg-modal">
            <div class="mg-modal-title">${state.won ? '🎉 叠牌全部清空！' : '🧺 槽位满啦'}</div>
            <div class="mg-modal-desc">${
              state.won
                ? `成功通关第 ${state.levelIdx + 1} 关！`
                : '可以点「移出3张」把槽位腾出来继续，或重开本关。'
            }</div>
            <div class="mg-modal-actions">
              <button class="mg-btn soft" id="tmRetry">重开本关</button>
              ${
                state.won
                  ? `<button class="mg-btn" id="tmNext">${state.levelIdx + 1 < LEVELS.length ? '下一关' : '回到第1关'}</button>`
                  : (state.tools.out > 0 ? `<button class="mg-btn" id="tmRescue">移出3张(仅1次)</button>` : '')
              }
            </div>
          </div>
        </div>
      `;
      modalHost.querySelector('#tmRetry').onclick = () => buildLevel(state.levelIdx);
      const next = modalHost.querySelector('#tmNext');
      if (next) next.onclick = () => buildLevel(state.levelIdx + 1);
      const rescue = modalHost.querySelector('#tmRescue');
      if (rescue) rescue.onclick = useMoveOut;
    }

    buildLevel(state.levelIdx);

    return { destroy() {} };
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['tile-match'] = {
    id: 'tile-match',
    name: '软萌叠叠乐',
    badge: '300关',
    desc: '立体层叠3连消 + 7格卡槽 + 移出/洗牌道具',
    gradient: 'linear-gradient(145deg, #fb7185, #e11d48)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="6" width="12" height="14" rx="2.5" fill="currentColor" opacity=".25"/><rect x="8" y="4" width="12" height="14" rx="2.5"/></svg>',
    formatStat: (rec) => (rec?.cleared ? `已通关 ${rec.cleared}/300 关` : '共 300 关 · 羊了个羊式上头消除'),
    create: createTileMatchGame,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
