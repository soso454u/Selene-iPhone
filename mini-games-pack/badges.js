// Selene 小手机 · 铭牌荣誉系统（分级收集铭牌 Lv.1~Lv.10：不同等级拥有专属配色、边框外观与稀有度徽章）
(function (root) {
  'use strict';

  const EQUIP_KEY = 'selene_phone_user_equipped_badge_v1';
  const UNLOCK_KEY = 'selene_phone_user_unlocked_badges_v1';

  const RARITY_META = {
    common: { label: '青铜 · 普通', color: '#64748b' },
    rare: { label: '蔚蓝 · 稀有', color: '#2563eb' },
    epic: { label: '紫晶 · 史诗', color: '#9333ea' },
    legendary: { label: '鎏金 · 传说', color: '#d97706' },
    mythic: { label: '幻彩 · 神话', color: '#db2777' },
  };

  function totalCleared(records) {
    const ids = ['pixel-cars', 'match3', 'jigsaw', 'tile-match', 'sokoban', 'pacman'];
    return ids.reduce((sum, id) => sum + (Number(records[id]?.cleared) || 0), 0);
  }

  function maxClearedSingle(records) {
    const ids = ['pixel-cars', 'match3', 'jigsaw', 'tile-match', 'sokoban', 'pacman'];
    return Math.max(0, ...ids.map((id) => Number(records[id]?.cleared) || 0));
  }

  function playedGamesCount(records) {
    return Object.keys(records || {}).filter((k) => {
      const r = records[k];
      return r && (r.cleared > 0 || r.bestScore > 0 || r.maxTile > 0 || r.fastestSec > 0 || r.harvestTotal > 0 || r.savedCount > 0);
    }).length;
  }

  function dropStats() {
    if (root.SeleneDrops && typeof root.SeleneDrops.loadState === 'function') {
      const st = root.SeleneDrops.loadState();
      const petIds = Object.keys(st.pets || {});
      const ssrCount = petIds.filter((id) => {
        const p = root.SeleneDrops.PETS.find((x) => x.id === id);
        return p && (p.rarity === 'SSR' || p.rarity === 'SP');
      }).length;
      const spCount = petIds.filter((id) => {
        const p = root.SeleneDrops.PETS.find((x) => x.id === id);
        return p && p.hidden;
      }).length;
      return { pets: petIds.length, parts: (st.unlockedParts || []).length, ssrPets: ssrCount, spPets: spCount };
    }
    return { pets: 0, parts: 0, ssrPets: 0, spPets: 0 };
  }

  // Read existing records so earlier achievements qualify without replaying.
  function milestone(id, lv, name, icon, game, field, goal, unit, desc) {
    const [rarity, colors] = lv <= 2 ? ['common', '#266963,#408878']
      : lv <= 4 ? ['rare', '#225a9e,#188294'] : lv <= 6 ? ['epic', '#7442a6,#b44786']
      : lv <= 8 ? ['legendary', '#ad5c13,#9b3845'] : ['mythic', '#b23276,#664eba,#247590'];
    const value = records => Math.max(0, Number(records[game]?.[field]) || 0);
    return { id, lv, name, icon, rarity, theme: `linear-gradient(125deg,${colors})`, desc,
      check: r => value(r) >= goal, progress: r => `${Math.min(goal, value(r))}/${goal} ${unit}` };
  }

  const BADGES = [
    milestone('farm-first',1,'第一篮春天','🧺','homestead','harvestTotal',1,'份','农场收获第一份作物'),
    milestone('doll-debut',1,'初见如绘','🪞','avatar-maker','savedCount',1,'次','首次保存 Q 版形象'),
    milestone('night-watch',2,'晚安守卫','🕯️','dorm-defense','bestNight',2,'夜','宿舍防线到达第 2 夜'),
    milestone('bridge-wind',2,'追风少年','🌉','subway-runner','bestDistance',300,'米','暮光海桥单次跑出 300 米'),
    milestone('farm-delivery',3,'田野来信','💌','homestead','ordersDone',5,'单','农场完成 5 笔订单'),
    milestone('tower-climber',3,'云梯旅人','🪜','trap-tower','bestFloor',10,'层','无尽陷阱塔到达第 10 层'),
    milestone('survivor-minute',4,'流星漫步','☄️','bullet-survivor','bestSec',60,'秒','弹幕幸存者坚持 60 秒'),
    milestone('tactics-10',4,'地牢掌灯人','🏮','dungeon-tactics','bestFloor',10,'层','地牢步战到达第 10 层'),
    milestone('rhythm-encore',5,'安可之夜','🎵','rhythm-dungeon','clears',1,'次','节拍地牢首次通关'),
    milestone('farm-herbarium',5,'四季标本册','🍀','homestead','codexCount',10,'种','农场图鉴记录 10 种作物'),
    milestone('bridge-coins',6,'落日拾金','🌇','subway-runner','totalCoins',500,'枚','暮光海桥累计拾取 500 枚金币'),
    milestone('doll-collection',6,'衣橱主理人','🧵','avatar-maker','savedCount',20,'次','累计保存 20 次形象'),
    milestone('night-dawn',7,'破晓时分','🌅','dorm-defense','bestNight',5,'夜','宿舍防线到达第 5 夜'),
    milestone('tower-peak',8,'云海之巅','⛰️','trap-tower','bestFloor',50,'层','无尽陷阱塔到达第 50 层'),
    milestone('farm-atlas',9,'万物生长','🌻','homestead','codexCount',20,'种','农场图鉴集齐 20 种作物'),
    milestone('survivor-120',9,'星轨不灭','🌠','bullet-survivor','bestSec',120,'秒','弹幕幸存者坚持 120 秒'),
    // === 关卡里程碑（Lv.1 ~ Lv.10 阶梯递增） ===
    { id: 'first-clear', lv: 1, name: '初试锋芒', icon: '🌱', rarity: 'common', theme: 'linear-gradient(135deg, #52796f, #354f52)', desc: '所有闯关游戏累计通过 5 关', check: (r) => totalCleared(r) >= 5, progress: (r) => `${Math.min(5, totalCleared(r))}/5 关` },
    { id: 'merge-512', lv: 2, name: '512 算术手', icon: '✨', rarity: 'common', theme: 'linear-gradient(135deg, #a16207, #78350f)', desc: '「奶油 2048」单局合出 512 方块', check: (r) => (Number(r['merge2048']?.maxTile) || 0) >= 512, progress: (r) => `最高 ${Number(r['merge2048']?.maxTile) || 0} / 512` },
    { id: 'farm-rookie', lv: 2, name: '田园耕耘者', icon: '🌾', rarity: 'common', theme: 'linear-gradient(135deg, #4d7c0f, #365314)', desc: '在「萌宠农场」累计收获 25 次作物', check: (r) => (Number(r['homestead']?.harvestTotal) || 0) >= 25, progress: (r) => `${Math.min(25, Number(r['homestead']?.harvestTotal) || 0)}/25 次` },
    { id: 'avatar-artist', lv: 2, name: '灵魂捏脸师', icon: '🎨', rarity: 'common', theme: 'linear-gradient(135deg, #7e22ce, #581c87)', desc: '在「Q版形象」保存 3 个专属形象', check: (r) => (Number(r['avatar-maker']?.savedCount) || 0) >= 3, progress: (r) => `${Math.min(3, Number(r['avatar-maker']?.savedCount) || 0)}/3 个` },

    { id: 'arcade-explorer', lv: 3, name: '全能摸鱼王', icon: '🎮', rarity: 'rare', theme: 'linear-gradient(135deg, #4f46e5, #2563eb)', desc: '在 7 款不同游戏中留下游玩记录', check: (r) => playedGamesCount(r) >= 7, progress: (r) => `${Math.min(7, playedGamesCount(r))}/7 款` },
    { id: 'tetris-1200', lv: 3, name: '方块新星', icon: '🔷', rarity: 'rare', theme: 'linear-gradient(135deg, #0284c7, #0369a1)', desc: '「水晶俄罗斯方块」单局突破 1800 分', check: (r) => (Number(r['tetris']?.bestScore) || 0) >= 1800, progress: (r) => `最高 ${Number(r['tetris']?.bestScore) || 0} / 1800 分` },
    { id: 'clear-15', lv: 4, name: '闯关达人', icon: '⭐', rarity: 'rare', theme: 'linear-gradient(135deg, #0ea5e9, #1d4ed8)', desc: '所有游戏累计通过 30 关', check: (r) => totalCleared(r) >= 30, progress: (r) => `${Math.min(30, totalCleared(r))}/30 关` },
    { id: 'speed-sokoban', lv: 4, name: '光速搬砖王', icon: '📦', rarity: 'rare', theme: 'linear-gradient(135deg, #0d9488, #0f766e)', desc: '20 秒内通关一局「暖木推箱子」', check: (r) => Number(r['sokoban']?.fastestSec) > 0 && Number(r['sokoban']?.fastestSec) <= 20, progress: (r) => (r['sokoban']?.fastestSec ? `最快 ${r['sokoban'].fastestSec}s / 20s` : '未速通') },
    { id: 'yarn-20', lv: 4, name: '毛线织梦师', icon: '🧶', rarity: 'rare', theme: 'linear-gradient(135deg, #db2777, #9d174d)', desc: '「像素毛线团」突破 25 关', check: (r) => (Number(r['pixel-cars']?.cleared) || 0) >= 25, progress: (r) => `${Math.min(25, Number(r['pixel-cars']?.cleared) || 0)}/25 关` },
    { id: 'match3-20', lv: 4, name: '星级甜点师', icon: '🍰', rarity: 'rare', theme: 'linear-gradient(135deg, #9333ea, #4f46e5)', desc: '「甜点消消乐」突破 25 关', check: (r) => (Number(r['match3']?.cleared) || 0) >= 25, progress: (r) => `${Math.min(25, Number(r['match3']?.cleared) || 0)}/25 关` },
    { id: 'tile-20', lv: 4, name: '麻将叠叠神', icon: '🀄', rarity: 'rare', theme: 'linear-gradient(135deg, #059669, #047857)', desc: '「软萌叠叠乐」突破 25 关', check: (r) => (Number(r['tile-match']?.cleared) || 0) >= 25, progress: (r) => `${Math.min(25, Number(r['tile-match']?.cleared) || 0)}/25 关` },
    { id: 'sokoban-20', lv: 4, name: '仓库智多星', icon: '🧱', rarity: 'rare', theme: 'linear-gradient(135deg, #b45309, #92400e)', desc: '「暖木推箱子」突破 25 关', check: (r) => (Number(r['sokoban']?.cleared) || 0) >= 25, progress: (r) => `${Math.min(25, Number(r['sokoban']?.cleared) || 0)}/25 关` },
    { id: 'pacman-10', lv: 4, name: '霓虹猎手', icon: '🕹️', rarity: 'rare', theme: 'linear-gradient(135deg, #2563eb, #0891b2)', desc: '「迷宫吃豆人」突破 15 关', check: (r) => (Number(r['pacman']?.cleared) || 0) >= 15, progress: (r) => `${Math.min(15, Number(r['pacman']?.cleared) || 0)}/15 关` },
    { id: 'suika-2000', lv: 4, name: '果园大亨', icon: '🍍', rarity: 'rare', theme: 'linear-gradient(135deg, #16a34a, #15803d)', desc: '「合成大西瓜」单局得分突破 3000', check: (r) => (Number(r['suika']?.bestScore) || 0) >= 3000, progress: (r) => `最高 ${Number(r['suika']?.bestScore) || 0} / 3000` },

    // === 紫晶 · 史诗铭牌（Lv.5 ~ Lv.6） ===
    { id: 'speed-match3', lv: 5, name: '极速甜点师', icon: '🧁', rarity: 'epic', theme: 'linear-gradient(135deg, #c026d3, #7e22ce)', desc: '50 秒内通关任意一局「甜点消消乐」', check: (r) => Number(r['match3']?.fastestSec) > 0 && Number(r['match3']?.fastestSec) <= 50, progress: (r) => (r['match3']?.fastestSec ? `最快 ${r['match3'].fastestSec}s / 50s` : '未速通') },
    { id: 'sokoban-pure', lv: 5, name: '步步为营', icon: '🧭', rarity: 'epic', theme: 'linear-gradient(135deg, #9a3412, #7c2d12)', desc: '0 次撤回通关第 5 关以上「暖木推箱子」', check: (r) => Boolean(r['sokoban']?.noUndoClear) && (Number(r['sokoban']?.cleared) || 0) >= 5, progress: (r) => (r['sokoban']?.noUndoClear && (r['sokoban']?.cleared || 0) >= 5 ? '已达成' : `零撤回且通关 ${Math.min(5, Number(r['sokoban']?.cleared) || 0)}/5 关`) },
    { id: 'jigsaw-12', lv: 5, name: '画廊收藏家', icon: '🖼️', rarity: 'epic', theme: 'linear-gradient(135deg, #9333ea, #be185d)', desc: '「华容道拼图」累计通关 18 关', check: (r) => (Number(r['jigsaw']?.cleared) || 0) >= 18, progress: (r) => `${Math.min(18, Number(r['jigsaw']?.cleared) || 0)}/18 关` },
    { id: 'pet-lover', lv: 5, name: '首席铲屎官', icon: '🐾', rarity: 'epic', theme: 'linear-gradient(135deg, #e11d48, #9333ea)', desc: '在盲盒中收集到 10 只不同萌宠', check: () => dropStats().pets >= 10, progress: () => `${Math.min(10, dropStats().pets)}/10 只` },

    { id: 'clear-50', lv: 6, name: '半百征服者', icon: '🔥', rarity: 'epic', theme: 'linear-gradient(135deg, #ea580c, #b91c1c)', desc: '任意单款游戏突破 60 关', check: (r) => maxClearedSingle(r) >= 60, progress: (r) => `${Math.min(60, maxClearedSingle(r))}/60 关` },
    { id: 'speed-yarn', lv: 6, name: '闪电拆线手', icon: '⚡', rarity: 'epic', theme: 'linear-gradient(135deg, #e11d48, #be123c)', desc: '75 秒内通关任意一局「像素毛线团」', check: (r) => Number(r['pixel-cars']?.fastestSec) > 0 && Number(r['pixel-cars']?.fastestSec) <= 75, progress: (r) => (r['pixel-cars']?.fastestSec ? `最快 ${r['pixel-cars'].fastestSec}s / 75s` : '未速通') },
    { id: 'speed-jigsaw', lv: 6, name: '华容道快手', icon: '🧩', rarity: 'epic', theme: 'linear-gradient(135deg, #0284c7, #4338ca)', desc: '35 秒内还原一局「华容道拼图」', check: (r) => Number(r['jigsaw']?.fastestSec) > 0 && Number(r['jigsaw']?.fastestSec) <= 35, progress: (r) => (r['jigsaw']?.fastestSec ? `最快 ${r['jigsaw'].fastestSec}s / 35s` : '未速通') },
    { id: 'speed-tile', lv: 6, name: '叠叠乐宗师', icon: '🃏', rarity: 'epic', theme: 'linear-gradient(135deg, #047857, #065f46)', desc: '65 秒内通关一局「软萌叠叠乐」', check: (r) => Number(r['tile-match']?.fastestSec) > 0 && Number(r['tile-match']?.fastestSec) <= 65, progress: (r) => (r['tile-match']?.fastestSec ? `最快 ${r['tile-match'].fastestSec}s / 65s` : '未速通') },
    { id: 'jigsaw-pure', lv: 6, name: '冷静大师', icon: '🧊', rarity: 'epic', theme: 'linear-gradient(135deg, #0369a1, #1e3a8a)', desc: '0 次看原图、0 次序号提示通关「华容道拼图」', check: (r) => Boolean(r['jigsaw']?.noHintClear), progress: (r) => (r['jigsaw']?.noHintClear ? '已达成' : '零提示拼完任意一关') },
    { id: 'merge-1024', lv: 6, name: '1024 炼金师', icon: '🔢', rarity: 'epic', theme: 'linear-gradient(135deg, #d97706, #b91c1c)', desc: '「奶油 2048」合出 1024 方块', check: (r) => (Number(r['merge2048']?.maxTile) || 0) >= 1024, progress: (r) => `最高 ${Number(r['merge2048']?.maxTile) || 0} / 1024` },
    { id: 'fashion-icon', lv: 6, name: '百变造型师', icon: '👗', rarity: 'epic', theme: 'linear-gradient(135deg, #be185d, #7e22ce)', desc: '通过盲盒解锁 25 件稀有 Q 版捏人部件', check: () => dropStats().parts >= 25, progress: () => `${Math.min(25, dropStats().parts)}/25 件` },
    { id: 'farm-lord', lv: 6, name: '黄金土地主', icon: '🏡', rarity: 'epic', theme: 'linear-gradient(135deg, #ca8a04, #15803d)', desc: '「萌宠农场」升至 Lv.15 或累计收获 120 次', check: (r) => (Number(r['homestead']?.level) || 0) >= 15 || (Number(r['homestead']?.harvestTotal) || 0) >= 120, progress: (r) => `Lv.${r['homestead']?.level || 1}/15 · 收获 ${r['homestead']?.harvestTotal || 0}/120` },

    // === 鎏金 · 传说铭牌（Lv.7 ~ Lv.8） ===
    { id: 'speed-pacman', lv: 7, name: '迷宫幻影', icon: '👻', rarity: 'legendary', theme: 'linear-gradient(135deg, #f59e0b, #ea580c, #b91c1c)', desc: '45 秒内清空一局「迷宫吃豆人」', check: (r) => Number(r['pacman']?.fastestSec) > 0 && Number(r['pacman']?.fastestSec) <= 45, progress: (r) => (r['pacman']?.fastestSec ? `最快 ${r['pacman'].fastestSec}s / 45s` : '未速通') },
    { id: 'pacman-25', lv: 7, name: '迷宫传奇', icon: '👾', rarity: 'legendary', theme: 'linear-gradient(135deg, #f59e0b, #7c3aed, #db2777)', desc: '「迷宫吃豆人」突破 35 关', check: (r) => (Number(r['pacman']?.cleared) || 0) >= 35, progress: (r) => `${Math.min(35, Number(r['pacman']?.cleared) || 0)}/35 关` },
    { id: 'tetris-3000', lv: 7, name: '水晶方块大师', icon: '💠', rarity: 'legendary', theme: 'linear-gradient(135deg, #eab308, #0284c7, #6d28d9)', desc: '「水晶俄罗斯方块」单局达到 4500 分', check: (r) => (Number(r['tetris']?.bestScore) || 0) >= 4500, progress: (r) => `最高 ${Number(r['tetris']?.bestScore) || 0} / 4500 分` },
    { id: 'ssr-lord', lv: 7, name: '欧皇降临', icon: '🌟', rarity: 'legendary', theme: 'linear-gradient(135deg, #f59e0b, #f97316, #ec4899)', desc: '抽到 2 只以上 SSR 或隐藏 SP 萌宠', check: () => dropStats().ssrPets >= 2, progress: () => `${Math.min(2, dropStats().ssrPets)}/2 只` },

    { id: 'all-arcade', lv: 8, name: '全厅大满贯', icon: '🏆', rarity: 'legendary', theme: 'linear-gradient(135deg, #d97706, #dc2626, #7c3aed)', desc: '体验 11 款游戏且总通关数达到 30 关', check: (r) => playedGamesCount(r) >= 11 && totalCleared(r) >= 30, progress: (r) => `${Math.min(11, playedGamesCount(r))}/11 款 · ${Math.min(30, totalCleared(r))}/30 关` },
    { id: 'no-booster-pro', lv: 8, name: '零道具硬核', icon: '🛡️', rarity: 'legendary', theme: 'linear-gradient(135deg, #1e293b, #b45309, #f59e0b)', desc: '不使用道具通关且单款游戏累计 15 关以上', check: (r) => Boolean(r['pixel-cars']?.noBoosterClear || r['match3']?.noBoosterClear || r['tile-match']?.noBoosterClear) && maxClearedSingle(r) >= 15, progress: (r) => `${(r['pixel-cars']?.noBoosterClear || r['match3']?.noBoosterClear || r['tile-match']?.noBoosterClear) ? '无道具已达' : '未无道具通关'} · ${Math.min(15, maxClearedSingle(r))}/15 关` },
    { id: 'estate-master', lv: 8, name: '梦幻庄园主', icon: '🌸', rarity: 'legendary', theme: 'linear-gradient(135deg, #f59e0b, #16a34a, #ec4899)', desc: '集齐全部 6 件庭院装扮且农场达到 Lv.25', check: (r) => (Number(r['homestead']?.decosCount) || 0) >= 6 && (Number(r['homestead']?.level) || 0) >= 25, progress: (r) => `${Math.min(6, Number(r['homestead']?.decosCount) || 0)}/6 摆件 · Lv.${r['homestead']?.level || 1}/25` },

    // === 幻彩 · 神话铭牌（Lv.9 ~ Lv.10 终极荣誉） ===
    { id: 'merge-2048', lv: 9, name: '2048 至尊皇冠', icon: '💎', rarity: 'mythic', theme: 'linear-gradient(135deg, #ff7eb3, #8b5cf6, #38bdf8)', desc: '「奶油 2048」合出 2048 终极方块', check: (r) => (Number(r['merge2048']?.maxTile) || 0) >= 2048, progress: (r) => `最高 ${Number(r['merge2048']?.maxTile) || 0} / 2048` },
    { id: 'suika-master', lv: 9, name: '大西瓜之神', icon: '🍉', rarity: 'mythic', theme: 'linear-gradient(135deg, #22c55e, #ec4899, #f59e0b)', desc: '「合成大西瓜」成功合出终极完整大西瓜', check: (r) => (Number(r['suika']?.maxFruit) || 0) >= 9, progress: (r) => `最高 ${Math.min(10, (Number(r['suika']?.maxFruit) || 0) + 1)}/10 级水果` },
    { id: 'clear-100', lv: 10, name: '百关传奇', icon: '👑', rarity: 'mythic', theme: 'linear-gradient(135deg, #f43f5e, #8b5cf6, #06b6d4, #facc15)', desc: '任意单款游戏通关 100 关', check: (r) => maxClearedSingle(r) >= 100, progress: (r) => `${Math.min(100, maxClearedSingle(r))}/100 关` },
    { id: 'sp-collector', lv: 10, name: '隐藏图鉴主宰', icon: '🦄', rarity: 'mythic', theme: 'linear-gradient(135deg, #ec4899, #6366f1, #22d3ee, #fde047)', desc: '在奇迹盲盒中集齐 5 款以上隐藏 SP 皮肤', check: () => dropStats().spPets >= 5, progress: () => `${Math.min(5, dropStats().spPets)}/5 款隐藏皮肤` },
  ].sort((a,b) => a.lv - b.lv);

  function loadUnlockedMap() {
    try { return JSON.parse(localStorage.getItem(UNLOCK_KEY) || '{}') || {}; } catch { return {}; }
  }

  function saveUnlockedMap(map) {
    try { localStorage.setItem(UNLOCK_KEY, JSON.stringify(map)); } catch {}
  }

  function getEquippedId() {
    try {
      const raw = localStorage.getItem(EQUIP_KEY);
      if (!raw) return null;
      try {
        const parsed = JSON.parse(raw);
        return typeof parsed === 'string' ? parsed : parsed?.id || null;
      } catch { return raw; }
    } catch { return null; }
  }

  function getBadgeById(id) {
    return BADGES.find((b) => b.id === id) || null;
  }

  function evaluate(records) {
    const unlockedMap = loadUnlockedMap();
    const newlyUnlocked = [];
    for (const b of BADGES) {
      if (b.check(records || {})) {
        if (!unlockedMap[b.id]) {
          unlockedMap[b.id] = Date.now();
          newlyUnlocked.push(b);
        }
      }
    }
    if (newlyUnlocked.length) saveUnlockedMap(unlockedMap);
    return { unlockedMap, newlyUnlocked };
  }

  function equip(id) {
    const badge = id ? getBadgeById(id) : null;
    try {
      if (badge) {
        const payload = { id: badge.id, lv: badge.lv || 1, name: badge.name, icon: badge.icon, rarity: badge.rarity, theme: badge.theme, desc: badge.desc };
        localStorage.setItem(EQUIP_KEY, JSON.stringify(payload));
        window.dispatchEvent(new CustomEvent('selene:badge-changed', { detail: payload }));
      } else {
        localStorage.removeItem(EQUIP_KEY);
        window.dispatchEvent(new CustomEvent('selene:badge-changed', { detail: null }));
      }
    } catch {}
    return badge;
  }

  function getEquipped() {
    const id = getEquippedId();
    return id ? getBadgeById(id) : null;
  }

  function resetAll() {
    try {
      localStorage.removeItem(UNLOCK_KEY);
      localStorage.removeItem(EQUIP_KEY);
      window.dispatchEvent(new CustomEvent('selene:badge-changed', { detail: null }));
    } catch {}
  }

  function renderPillHTML(badge, size = 'md') {
    if (!badge) return `<span class="mg-plate mg-plate-empty ${size}">🏷️ 未佩戴铭牌</span>`;
    const lv = badge.lv || 1;
    const lvTag = badge.rarity === 'mythic' ? `✦Lv.${lv}` : `Lv.${lv}`;
    return `<span class="mg-plate mg-plate-${badge.rarity} ${size}" style="background:${badge.theme}"><span class="mg-plate-lv">${lvTag}</span><span class="mg-plate-ic">${badge.icon}</span><span class="mg-plate-txt">${badge.name}</span></span>`;
  }

  root.SeleneBadges = {
    BADGES,
    RARITY_META,
    evaluate,
    equip,
    getEquipped,
    getBadgeById,
    loadUnlockedMap,
    resetAll,
    renderPillHTML,
    EQUIP_KEY,
  };
})(typeof window !== 'undefined' ? window : globalThis);
