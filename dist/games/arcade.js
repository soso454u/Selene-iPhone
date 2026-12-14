const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){
addStyle("\n/* ========================\n   游戏大厅 v2（分类 / 推荐 / 最近在玩 / 双列卡片）\n   ======================== */\n.mg-lobby2 {\n  gap: 12px;\n  padding-top: 12px;\n  background:\n    radial-gradient(circle at 0% 0%, rgba(167, 139, 250, 0.16), transparent 42%),\n    radial-gradient(circle at 100% 30%, rgba(244, 114, 182, 0.12), transparent 38%),\n    var(--mg-bg);\n}\n.mg-lobby2 button { font-family: inherit; }\n\n.mg-l-hero {\n  position: relative;\n  overflow: hidden;\n  flex: 0 0 auto;\n  border-radius: 16px;\n  padding: 14px 14px 12px;\n  color: #fff;\n  background: #332b5e;\n  box-shadow: 0 4px 14px rgba(40, 32, 84, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.12);\n}\n.mg-l-hero-glow {\n  position: absolute;\n  inset: 0;\n  pointer-events: none;\n  background: linear-gradient(120deg, rgba(255, 255, 255, 0.09), transparent 45%);\n}\n.mg-l-hero-row {\n  position: relative;\n  display: grid;\n  grid-template-columns: 62px 1fr auto;\n  align-items: center;\n  gap: 12px;\n}\n.mg-l-avatar {\n  appearance: none;\n  width: 62px;\n  height: 62px;\n  border-radius: 14px;\n  border: 1.5px solid rgba(255, 255, 255, 0.4);\n  background: linear-gradient(160deg, rgba(255, 255, 255, 0.32), rgba(255, 255, 255, 0.08));\n  display: grid;\n  place-items: center;\n  padding: 0;\n  cursor: pointer;\n  overflow: hidden;\n  font-size: 28px;\n  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.22);\n}\n.mg-l-avatar img {\n  width: 112%;\n  height: 112%;\n  object-fit: contain;\n  transform: translateY(6%);\n}\n.mg-l-avatar:active { transform: scale(0.95); }\n.mg-l-hero-text { min-width: 0; }\n.mg-l-kicker {\n  font-size: 10px;\n  letter-spacing: 1.6px;\n  font-weight: 800;\n  opacity: 0.72;\n  white-space: nowrap;\n}\n.mg-l-title {\n  margin: 2px 0 5px;\n  font-size: 21px;\n  font-weight: 900;\n  letter-spacing: 0.5px;\n  white-space: nowrap;\n  text-shadow: 0 2px 10px rgba(0, 0, 0, 0.25);\n}\n.mg-l-plate { cursor: pointer; display: inline-block; max-width: 100%; }\n.mg-l-buddy {\n  appearance: none;\n  align-self: start;\n  border: 1px solid rgba(255, 255, 255, 0.3);\n  background: rgba(255, 255, 255, 0.12);\n  color: #fff;\n  border-radius: 14px;\n  padding: 6px 8px;\n  display: grid;\n  justify-items: center;\n  gap: 1px;\n  cursor: pointer;\n  font-size: 15px;\n}\n.mg-l-buddy small { font-size: 9px; font-weight: 800; opacity: 0.85; }\n.mg-l-buddy.on { background: rgba(74, 222, 128, 0.25); border-color: rgba(134, 239, 172, 0.7); }\n.mg-l-stats {\n  position: relative;\n  margin-top: 12px;\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: 6px;\n}\n.mg-l-stat {\n  appearance: none;\n  position: relative;\n  border: 1px solid rgba(255, 255, 255, 0.16);\n  background: rgba(10, 8, 30, 0.28);\n  color: #fff;\n  border-radius: 14px;\n  padding: 7px 4px 6px;\n  display: grid;\n  justify-items: center;\n  gap: 2px;\n  cursor: pointer;\n  min-width: 0;\n}\n.mg-l-stat.static { cursor: default; }\n.mg-l-stat:not(.static):active { transform: scale(0.96); }\n.mg-l-stat b {\n  font-size: 12px;\n  font-weight: 900;\n  display: inline-flex;\n  align-items: center;\n  gap: 3px;\n  white-space: nowrap;\n}\n.mg-l-stat b img { width: 16px; height: 16px; border-radius: 50%; background: #fff; }\n.mg-l-stat small {\n  font-size: 10px;\n  opacity: 0.7;\n  font-weight: 700;\n  max-width: 100%;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.mg-l-dot {\n  position: absolute;\n  top: 5px;\n  right: 8px;\n  width: 7px;\n  height: 7px;\n  border-radius: 50%;\n  background: #ff4d6d;\n  box-shadow: 0 0 0 2px rgba(255, 77, 109, 0.3);\n  animation: mg-l-pulse 1.4s ease-in-out infinite;\n}\n@keyframes mg-l-pulse { 50% { transform: scale(1.35); } }\n\n/* 新游戏推荐 */\n.mg-l-feature {\n  appearance: none;\n  position: relative;\n  flex: 0 0 auto;\n  border: 0;\n  border-radius: 16px;\n  padding: 12px 14px;\n  display: grid;\n  grid-template-columns: 74px 1fr auto;\n  align-items: center;\n  gap: 12px;\n  text-align: left;\n  color: #fff;\n  cursor: pointer;\n  overflow: hidden;\n  background: #0e7490;\n  box-shadow: 0 4px 14px rgba(14, 116, 144, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.2);\n}\n.mg-l-feature::after {\n  content: '';\n  position: absolute;\n  inset: 0;\n  background: linear-gradient(115deg, transparent 30%, rgba(255, 255, 255, 0.28) 45%, transparent 60%);\n  transform: translateX(-100%);\n  animation: mg-l-shine 3.6s ease-in-out infinite;\n  pointer-events: none;\n}\n@keyframes mg-l-shine { 60%, 100% { transform: translateX(100%); } }\n.mg-l-feature:active { transform: scale(0.985); }\n.mg-l-feature-art {\n  position: relative;\n  width: 74px;\n  height: 62px;\n  border-radius: 16px;\n  overflow: hidden;\n  background: linear-gradient(180deg, rgba(255, 255, 255, 0.35), rgba(255, 255, 255, 0.08));\n  display: grid;\n  place-items: center;\n}\n.mg-l-feature-track {\n  position: absolute;\n  left: 50%;\n  bottom: -6px;\n  width: 64px;\n  height: 46px;\n  transform: translateX(-50%) perspective(60px) rotateX(48deg);\n  background:\n    repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.55) 0 3px, transparent 3px 9px),\n    linear-gradient(90deg, transparent 18%, rgba(0, 0, 0, 0.18) 18% 22%, transparent 22% 78%, rgba(0, 0, 0, 0.18) 78% 82%, transparent 82%);\n  background-size: 100% 9px, 100% 100%;\n  animation: mg-l-track 0.6s linear infinite;\n}\n@keyframes mg-l-track { to { background-position: 0 9px, 0 0; } }\n.mg-l-feature-ic { position: relative; width: 30px; height: 30px; color: #fff; filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3)); }\n.mg-l-feature-ic svg { width: 100%; height: 100%; }\n.mg-l-feature-body { display: grid; gap: 3px; min-width: 0; }\n.mg-l-feature-tag {\n  justify-self: start;\n  font-size: 9px;\n  font-weight: 900;\n  letter-spacing: 1px;\n  padding: 2px 7px;\n  border-radius: 999px;\n  background: rgba(255, 255, 255, 0.92);\n  color: #0e7490;\n}\n.mg-l-feature-body b { font-size: 16px; font-weight: 900; text-shadow: 0 2px 6px rgba(0, 0, 0, 0.2); }\n.mg-l-feature-body small {\n  font-size: 11px;\n  font-weight: 700;\n  opacity: 0.92;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.mg-l-feature-go {\n  padding: 8px 13px;\n  border-radius: 999px;\n  background: #fff;\n  color: #0f172a;\n  font-size: 12px;\n  font-weight: 900;\n  box-shadow: 0 4px 0 rgba(0, 0, 0, 0.15);\n}\n\n/* 农场入口 */\n.mg-l-farm {\n  appearance: none;\n  flex: 0 0 auto;\n  border: 1px solid rgba(34, 197, 94, 0.28);\n  border-radius: 14px;\n  padding: 9px 12px;\n  display: grid;\n  grid-template-columns: 40px 1fr auto;\n  align-items: center;\n  gap: 10px;\n  text-align: left;\n  cursor: pointer;\n  background: #f2fbf4;\n}\n.mg-l-farm:active { transform: scale(0.985); }\n.mg-l-farm-ic {\n  width: 40px;\n  height: 40px;\n  border-radius: 12px;\n  display: grid;\n  place-items: center;\n  color: #fff;\n  background: #16a34a;\n  box-shadow: 0 3px 8px rgba(22, 163, 74, 0.28);\n}\n.mg-l-farm-body { display: grid; gap: 2px; min-width: 0; }\n.mg-l-farm-body b { font-size: 13px; font-weight: 900; color: #14532d; }\n.mg-l-farm-body em {\n  font-style: normal;\n  font-size: 9px;\n  font-weight: 800;\n  padding: 1px 6px;\n  margin-left: 4px;\n  border-radius: 999px;\n  background: #16a34a;\n  color: #fff;\n  vertical-align: 1px;\n}\n.mg-l-farm-body small {\n  font-size: 10.5px;\n  font-weight: 700;\n  color: #4d7c0f;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.mg-l-farm-go { font-size: 11px; font-weight: 900; color: #15803d; }\n\n.mg-l-section {\n  margin: 4px 2px -4px;\n  font-size: 13px;\n  font-weight: 900;\n  color: var(--mg-ink);\n  display: flex;\n  align-items: center;\n  gap: 6px;\n}\n.mg-l-section::before {\n  content: '';\n  width: 4px;\n  height: 13px;\n  border-radius: 4px;\n  background: linear-gradient(180deg, #8b5cf6, #ec4899);\n}\n\n/* 最近在玩 */\n.mg-l-recent {\n  display: flex;\n  gap: 8px;\n  overflow-x: auto;\n  padding: 2px 2px 4px;\n  scrollbar-width: none;\n  flex: 0 0 auto;\n}\n.mg-l-recent::-webkit-scrollbar { display: none; }\n.mg-l-recent-item {\n  appearance: none;\n  flex: 0 0 auto;\n  border: 1px solid var(--mg-line);\n  background: #fff;\n  border-radius: 999px;\n  padding: 4px 11px 4px 4px;\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 11.5px;\n  font-weight: 800;\n  color: var(--mg-ink);\n  cursor: pointer;\n  box-shadow: 0 3px 10px rgba(20, 24, 40, 0.05);\n}\n.mg-l-recent-ic {\n  width: 26px;\n  height: 26px;\n  border-radius: 50%;\n  display: grid;\n  place-items: center;\n  color: #fff;\n}\n.mg-l-recent-ic svg { width: 15px; height: 15px; }\n\n/* 分类标签 */\n.mg-l-tabs {\n  display: flex;\n  gap: 6px;\n  overflow-x: auto;\n  padding: 2px;\n  scrollbar-width: none;\n  flex: 0 0 auto;\n}\n.mg-l-tabs::-webkit-scrollbar { display: none; }\n.mg-l-tab {\n  appearance: none;\n  flex: 0 0 auto;\n  border: 1px solid var(--mg-line);\n  background: #fff;\n  color: #4b5063;\n  border-radius: 999px;\n  padding: 6px 11px;\n  font-size: 12px;\n  font-weight: 800;\n  cursor: pointer;\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  transition: background 0.15s ease, color 0.15s ease;\n}\n.mg-l-tab small {\n  font-size: 10px;\n  font-weight: 900;\n  padding: 0 5px;\n  border-radius: 999px;\n  background: #f1f0f7;\n  color: #8a8ea0;\n}\n.mg-l-tab.active {\n  background: #332b5e;\n  border-color: #332b5e;\n  color: #fff;\n}\n.mg-l-tab.active small { background: rgba(255, 255, 255, 0.25); color: #fff; }\n\n/* 双列游戏卡片 */\n.mg-l-grid {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 10px;\n  flex: 0 0 auto;\n}\n.mg-l-card {\n  appearance: none;\n  position: relative;\n  overflow: hidden;\n  border: 1px solid var(--mg-line);\n  border-radius: 16px;\n  background: #fff;\n  padding: 12px 12px 11px;\n  display: grid;\n  gap: 4px;\n  text-align: left;\n  cursor: pointer;\n  min-width: 0;\n  box-shadow: 0 2px 8px rgba(20, 24, 40, 0.05);\n  transition: transform 0.14s ease, box-shadow 0.14s ease;\n  animation: mg-l-in 0.32s ease both;\n}\n@keyframes mg-l-in { from { opacity: 0; transform: translateY(6px); } }\n.mg-l-card::before {\n  content: '';\n  position: absolute;\n  top: -40px;\n  right: -40px;\n  width: 110px;\n  height: 110px;\n  border-radius: 50%;\n  background: var(--card-grad);\n  opacity: 0.13;\n}\n.mg-l-card:active { transform: scale(0.97); }\n.mg-l-card-top {\n  position: relative;\n  display: flex;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 4px;\n  margin-bottom: 4px;\n}\n.mg-l-card-ic {\n  width: 44px;\n  height: 44px;\n  border-radius: 12px;\n  display: grid;\n  place-items: center;\n  color: #fff;\n  background: var(--card-grad);\n  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.14);\n}\n.mg-l-card-ic svg { width: 25px; height: 25px; }\n.mg-l-card-badge {\n  font-size: 9.5px;\n  font-weight: 900;\n  padding: 2px 7px;\n  border-radius: 999px;\n  background: #fff0f4;\n  color: #e03c68;\n  white-space: nowrap;\n}\n.mg-l-card-name {\n  position: relative;\n  font-size: 14px;\n  font-weight: 900;\n  color: var(--mg-ink);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.mg-l-card-stat {\n  position: relative;\n  font-size: 10.5px;\n  font-weight: 700;\n  color: var(--mg-muted);\n  line-height: 1.35;\n  min-height: 28px;\n  display: -webkit-box;\n  -webkit-line-clamp: 2;\n  -webkit-box-orient: vertical;\n  overflow: hidden;\n}\n.mg-l-card.played .mg-l-card-stat { color: #5b54e6; }\n.mg-l-card-play {\n  position: relative;\n  justify-self: start;\n  margin-top: 2px;\n  padding: 4px 10px;\n  border-radius: 999px;\n  background: #f0effc;\n  color: var(--mg-accent);\n  font-size: 11px;\n  font-weight: 900;\n}\n.mg-l-card.played .mg-l-card-play { background: #332b5e; color: #fff; }\n.mg-l-foot {\n  text-align: center;\n  font-size: 10.5px;\n  color: #a0a3b1;\n  padding: 4px 0 6px;\n}\n\n/* 顶栏与弹窗通用细节 */\n.mg-topbar .mg-nav-btn { border-radius: 10px; }\n.mg-topbar .mg-nav-btn:active { background: rgba(108, 99, 255, 0.08); opacity: 1; }\n.mg-modal { animation: mg-modal-pop 0.24s cubic-bezier(0.2, 0.9, 0.3, 1.3) both; }\n@keyframes mg-modal-pop { from { opacity: 0; transform: scale(0.92) translateY(8px); } }\n.mg-btn { box-shadow: 0 3px 0 rgba(0, 0, 0, 0.12); }\n.mg-btn:active { transform: translateY(2px) scale(0.98); box-shadow: 0 1px 0 rgba(0, 0, 0, 0.12); }\n\n.mg-l-stat b svg { vertical-align: -2px; }\n.mg-l-buddy span { display: inline-flex; }\n.mg-l-avatar > svg { color: rgba(255, 255, 255, 0.9); }\n".replace(/\.\.?\/assets\/([\w.-]+)/g,(_,file)=>asset(file)));
// 每章独立结算一次。主线按层固定地图，重试时保留学习路线的机会。
(function(root){
  'use strict';
  const length=5, chapters=60, total=length*chapters;
  const regions=['青苔','月影','余烬','流晶','沉星','霜痕','苍雷','雾隐','残阳','永夜','黑曜','终焉'];
  const gates=['石门','回廊','断桥','祭坛','王庭'];
  const names=['十字震地','斜角震地','近身震地','交替震地'];
  const directions=[[1,0],[-1,0],[0,1],[0,-1]];
  const diagonals=[[1,1],[-1,1],[1,-1],[-1,-1]];
  function cleared(rec={}){
    // 旧版只有通关计数。抵达第五层但没有通关的记录不能直接跳过首领。
    const count=rec?.chaptersCleared ?? (Number(rec?.clears)>0 ? 1 : 0);
    return Math.max(0,Math.min(chapters,Math.trunc(Number(count)||0)));
  }
  function chapter(n){
    const region=Math.floor((n-1)/5),gate=(n-1)%5;
    const pattern=n===chapters?3:(n-1)%4;
    return {name:regions[region]+gates[gate],first:(n-1)*length+1,last:n*length,pattern,attack:names[pattern]};
  }
  function slam(pattern,round){
    if(pattern===3)pattern=round%2;
    return {directions:pattern===2?directions.concat(diagonals):pattern===1?diagonals:directions,range:pattern===2?1:2};
  }
  // 7×7 中保留起点与楼梯，放柱子之前检查所有剩余格能互通。
  function connected(walls){
    const seen=new Set([38]),queue=[38];
    for(const pos of queue){
      for(const [dc,dr] of directions){
        const c=pos%7+dc,r=Math.floor(pos/7)+dr,id=r*7+c;
        if(c<0||r<0||c>6||r>6||seen.has(id)||walls.has(id))continue;
        seen.add(id);queue.push(id);
      }
    }
    return seen.size===49-walls.size;
  }
  function theme(f){
    // 每章前四层轮换场景，首领固定在深渊王座。
    const room=(f-1)%length;
    return room===length-1 ? 4 : (room+Math.floor((f-1)/(length*5)))%4;
  }
  function floorPlan(f,cfg,seed='campaign'){
    const rng=root.SeleneAntiCheat.createSeededRng(`dtx:${seed}:${f}`);
    const n=Math.ceil(f/length),room=(f-1)%length,depth=Math.floor((n-1)/12);
    const boss=room===length-1;
    const take=list=>list.splice(Math.floor(rng()*list.length),1)[0];
    const cells=Array.from({length:49},(_,i)=>i);
    // 领主像素图高于一格，给头顶和脚下的血条留出空间。
    const throne=boss?take([9,10,11,16,17,18]):-1;
    const reserved=new Set(boss?[throne-7,throne,throne+7]:[]);
    const options=cells.filter(i=>i%7>0&&i%7<6&&i>=7&&i<42&&i!==38&&!reserved.has(i));
    const walls=new Set();
    const count=3+((n+room)%3)+Math.min(2,depth);
    while(options.length&&walls.size<count){
      const id=take(options);walls.add(id);
      if(!connected(walls))walls.delete(id);
    }
    const tile=id=>({c:id%7,r:Math.floor(id/7)});
    const free=cells.filter(i=>!walls.has(i)&&i!==38&&i!==3&&!reserved.has(i));
    const runes=[];
    if(n>1){
      const near=free.filter(i=>i>=15&&i<38&&i%7>0&&i%7<6);
      for(const kind of boss||depth>=2?['heal','refresh']:[f%2?'heal':'refresh']){
        const id=take(near);free.splice(free.indexOf(id),1);runes.push({...tile(id),kind});
      }
    }
    const spawns=free.filter(i=>i<35&&i!==31);
    const enemies=[];
    const add=kind=>enemies.push({...tile(take(spawns)),kind});
    if(boss)enemies.push({...tile(throne),kind:'boss'});
    const types=['slime','archer','bomber'];
    const pool=f===1?types.slice(0,2):[...types,types[(room+n)%3],'slime'];
    const amount=Math.min(8,3+room+cfg.enemyCntAdd+Math.floor(depth/2)-(boss?2:0));
    for(let i=0;i<amount;i++)add(pool[Math.floor(rng()*pool.length)]);
    return {walls:Array.from(walls,tile),enemies,runes,boss,theme:theme(f),
      pattern:chapter(n).pattern,bossHp:8+depth+(f===total?2:0),lavaStep:cfg.lavaStep-Math.floor(depth/2)};
  }
  root.SeleneDungeonCampaign={length,chapters,total,cleared,chapter,theme,floorPlan,slam};
})(window);

;
// Selene 小手机 · 游戏厅主控制器（17款小游戏 + 独立农场联动入口 + 铭牌佩戴系统 + 奇迹盲盒/Q版小宠物图鉴）
(function (root) {
  'use strict';

  const STORAGE_KEY = 'selene_phone_minigames_records_v1';
  const FARM_STORAGE_KEY = 'selene_phone_homestead_v2';
  const RECENT_KEY = 'selene_phone_minigames_recent_v1';
  const FEATURED_ID = 'subway-runner';
  const ORDER = [
    'subway-runner',
    'dungeon-tactics',
    'bullet-survivor',
    'rhythm-dungeon',
    'trap-tower',
    'dorm-defense',
    'pixel-cars',
    'match3',
    'jigsaw',
    'merge2048',
    'suika',
    'tile-match',
    'sokoban',
    'tetris',
    'pacman',
    'moon-keys',
    'demon-roulette',
  ];

  const CATEGORIES = [
    { id: 'all', name: '全部', icon: '✨' },
    { id: 'action', name: '动作街机', icon: '⚡' },
    { id: 'pixel', name: '像素冒险', icon: '👾' },
    { id: 'casual', name: '休闲消除', icon: '🍬' },
    { id: 'puzzle', name: '益智创作', icon: '🧩' },
  ];
  const CATEGORY_OF = {
    'subway-runner': 'action',
    tetris: 'action',
    pacman: 'action',
    'moon-keys': 'action',
    'demon-roulette': 'puzzle',
    'dungeon-tactics': 'pixel',
    'bullet-survivor': 'pixel',
    'rhythm-dungeon': 'pixel',
    'trap-tower': 'pixel',
    'dorm-defense': 'pixel',
    'pixel-cars': 'casual',
    match3: 'casual',
    'tile-match': 'casual',
    suika: 'casual',
    merge2048: 'casual',
    jigsaw: 'puzzle',
    sokoban: 'puzzle',
  };

  function loadRecent() {
    try {
      const arr = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
      return Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  }

  function saveRecent(list) {
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 6)));
    } catch {
      // 忽略隐私模式或配额限制
    }
  }

  function uiIcon(name, opts) {
    return root.SeleneUI && typeof root.SeleneUI.icon === 'function' ? root.SeleneUI.icon(name, opts) : '';
  }

  function readFarmSummary() {
    try {
      const raw = JSON.parse(localStorage.getItem(FARM_STORAGE_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return null;
      const bagN = Object.values(raw.bag || {}).reduce((s, v) => s + (Number(v) || 0), 0);
      const bagG = Object.values(raw.goldBag || {}).reduce((s, v) => s + (Number(v) || 0), 0);
      return {
        level: Number(raw.level) || 1,
        coins: Number(raw.coins) || 0,
        bagTotal: bagN + bagG,
      };
    } catch {
      return null;
    }
  }

  function loadRecords() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
    } catch {
      return {};
    }
  }

  function saveRecords(records) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      // 忽略隐私模式或配额限制
    }
  }

  function mountGameCenter(mountEl, options = {}) {
    const records = loadRecords();
    let writeTimer = null;
    function flushRecords() {
      if (writeTimer === null) return;
      clearTimeout(writeTimer);
      writeTimer = null;
      saveRecords(records);
    }
    function scheduleWrite() {
      if (writeTimer === null) writeTimer = setTimeout(flushRecords, 250);
    }
    document.addEventListener('visibilitychange', flushRecords);
    let activeId = null;
    let activeInstance = null;
    let badgeFilter = 'all';
    let dropTab = 'box';
    let lastReward = null;
    let lobbyCat = 'all';

    const rootEl = document.createElement('div');
    rootEl.className = 'mg-root';
    rootEl.innerHTML = `
      <header class="mg-topbar">
        <button class="mg-nav-btn" id="mgBackBtn"></button>
        <div class="mg-title" id="mgTitle">小游戏厅</div>
        <button class="mg-nav-btn right" id="mgRightBtn"></button>
      </header>
      <main class="mg-body" id="mgBody"></main>
      <div id="mgBadgeOverlay"></div>
      <div class="mg-badge-toast" id="mgBadgeToast"></div>
    `;
    mountEl.innerHTML = '';
    mountEl.appendChild(rootEl);

    const backBtn = rootEl.querySelector('#mgBackBtn');
    const titleEl = rootEl.querySelector('#mgTitle');
    const rightBtn = rootEl.querySelector('#mgRightBtn');
    const bodyEl = rootEl.querySelector('#mgBody');
    const badgeOverlay = rootEl.querySelector('#mgBadgeOverlay');
    const badgeToast = rootEl.querySelector('#mgBadgeToast');
    let toastTimer = null;

    function destroyActive() {
      if (activeInstance && typeof activeInstance.destroy === 'function') {
        activeInstance.destroy();
      }
      activeInstance = null;
      activeId = null;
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
        if (!activeId) openLobby();
      };
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => badgeToast.classList.remove('show'), 4200);
    }

    function showDropToast(boxCount) {
      badgeToast.innerHTML = `
        <div class="mg-toast-inner" style="background:linear-gradient(135deg,#ec4899,#8b5cf6)">
          <span class="mg-toast-ic">🎁</span>
          <div class="mg-toast-text">
            <strong>掉落奇迹盲盒！</strong>
            <small>当前拥有 ${boxCount} 个 · 可抽 Q 版萌宠与稀有装扮</small>
          </div>
          <span class="mg-toast-act">去拆盒</span>
        </div>
      `;
      badgeToast.classList.add('show');
      badgeToast.onclick = () => {
        badgeToast.classList.remove('show');
        openDropCabinet('box');
      };
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => badgeToast.classList.remove('show'), 4600);
    }

    function openDropCabinet(tab) {
      if (!activeId && options.onLaunchGame) return options.onOpenBlindBoxApp(tab);
      const D = root.SeleneDrops;
      if (!D) return;
      if (activeId) options.onCover?.(true);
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
                <button type="button" class="mg-btn dark" id="mgEquipJustGot" style="margin-top:8px;padding:6px 14px">🐾 立即带在身边</button>
              </div>
            `;
          } else {
            const pt = lastReward.part;
            rewardHtml = `
              <div class="mg-reward-card part">
                <span class="mg-rarity-pill ${pt.rarity}">${pt.rarity} · 解锁 Q 版稀有装扮</span>
                <div class="mg-reward-emoji">${pt.icon}</div>
                <div class="mg-reward-name">${pt.name}</div>
                <div class="mg-reward-desc">已永久加入你的推箱子 Q 版捏人衣橱！</div>
                <button type="button" class="mg-btn" id="mgGoAvatarMaker" style="margin-top:8px;padding:6px 14px">🎨 去捏人穿戴</button>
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
            <button type="button" class="mg-gift-btn ${st.boxes > 0 ? 'ready' : ''}" id="mgCrackBoxBtn" ${st.boxes <= 0 ? 'disabled' : ''}>
              <span class="mg-gift-ic">🎁</span>
              <strong>${st.boxes > 0 ? `点此拆开盲盒（剩余 ${st.boxes} 个）` : '暂无盲盒 · 通关任意游戏即掉落！'}</strong>
              <small>随机掉落 Q 版随行小宠物卡 或 捏人限定发型/穿搭/手持</small>
            </button>
          </div>
        `;
      } else {
        contentHtml = `
          <div class="mg-pet-info-box">
            🐾 <b>宠物三大用途：</b>① 陪你进推箱子闯关 ② 在「萌宠家园 · QQ农场」加速作物生长+最高+40%收益（还能喂食换装！）③ 开启<b>小手机桌面悬浮窗</b>随时戳一戳卖萌！
          </div>
          <div class="mg-buddy-bar" id="mgBuddyBar"></div>
          <div class="mg-equipped-bar">
            <span>当前随行：</span>
            ${
              eqPet
                ? `<span class="mg-pet-pill"><img src="${D.petDataUri(eqPet)}" alt="">${eqPet.name} · 亲密Lv.${(() => { try { return JSON.parse(localStorage.getItem('selene_phone_homestead_v2') || '{}')?.petCare?.bondLv || 1; } catch { return 1; } })()}</span><button class="mg-mini-link" id="mgUnequipPet">卸下</button>`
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
                  <div class="mg-pet-art" style="background:${owned ? p.bg : '#eceef5'}">${hideMeta ? '<div class="mg-mystery-box">?</div>' : D.renderPetSVG(p)}</div>
                  <div class="mg-pet-name">${hideMeta ? '？？？隐藏皮肤' : p.name}</div>
                  <div class="mg-pet-desc">${hideMeta ? '【神秘隐藏款】在奇迹盲盒中有概率抽中解锁！' : p.desc}</div>
                  ${
                    owned
                      ? `<button type="button" class="mg-btn ${isEq ? 'soft' : ''}" data-equip-pet="${p.id}" style="width:100%;padding:5px 8px;font-size:11px;margin-top:6px">${isEq ? '随行中' : '带在身边'}</button>`
                      : `<div class="mg-pet-lock-tip">${p.hidden ? '隐藏款 · 盲盒概率掉落' : '通关盲盒掉落'}</div>`
                  }
                </div>
              `;
            }).join('')}
          </div>
        `;
      }

      badgeOverlay.innerHTML = `
        <div class="mg-overlay">
          <div class="mg-modal mg-badge-modal">
            <div class="mg-badge-head">
              <div>
                <div class="mg-modal-title" style="margin:0;text-align:left">🎁 奇迹盲盒 · 萌宠馆</div>
                <div class="mg-badge-sub">通关/刷分自动掉落 · 萌宠可随行进推箱子</div>
              </div>
              <button class="mg-btn soft" id="mgCloseDrops">关闭</button>
            </div>
            <div class="mg-badge-tabs" style="grid-template-columns:repeat(2,1fr)">
              <button class="am-tab ${dropTab === 'box' ? 'active' : ''}" data-dtab="box">🎁 拆盲盒 (${st.boxes})</button>
              <button class="am-tab ${dropTab === 'pets' ? 'active' : ''}" data-dtab="pets">🐾 小宠物 (${ownedPetCount}/${D.PETS.length})</button>
            </div>
            ${contentHtml}
          </div>
        </div>
      `;

      badgeOverlay.querySelector('#mgCloseDrops').onclick = () => {
        badgeOverlay.innerHTML = '';
        lastReward = null;
        if (activeId) options.onCover?.(false);
        else openLobby();
      };
      badgeOverlay.querySelectorAll('[data-dtab]').forEach((b) => {
        b.onclick = () => openDropCabinet(b.dataset.dtab);
      });
      const crackBtn = badgeOverlay.querySelector('#mgCrackBoxBtn');
      if (crackBtn) {
        crackBtn.onclick = () => {
          const reward = D.openBox();
          if (reward) {
            lastReward = reward;
            openDropCabinet('box');
          }
        };
      }
      const eqJustBtn = badgeOverlay.querySelector('#mgEquipJustGot');
      if (eqJustBtn && lastReward && lastReward.pet) {
        eqJustBtn.onclick = () => {
          D.equipPet(lastReward.pet.id);
          openDropCabinet('pets');
        };
      }
      const goAvatarBtn = badgeOverlay.querySelector('#mgGoAvatarMaker');
      if (goAvatarBtn) {
        goAvatarBtn.onclick = () => {
          badgeOverlay.innerHTML = '';
          lastReward = null;
          openGame('avatar-maker');
        };
      }
      const buddyBar = badgeOverlay.querySelector('#mgBuddyBar');
      if (buddyBar && root.SeleneFloatingBuddy) {
        const bCfg = root.SeleneFloatingBuddy.loadCfg();
        buddyBar.innerHTML = `
          <span>📌 小手机桌面悬浮窗：</span>
          <button type="button" class="mg-btn ${bCfg.enabled ? '' : 'soft'}" id="mgToggleBuddy" style="padding:4px 10px;font-size:11px">${bCfg.enabled ? '已开启' : '点此开启'}</button>
          <button type="button" class="mg-btn soft" id="mgCycleBuddyMode" style="padding:4px 8px;font-size:11px">${bCfg.mode === 'both' ? '👥双人同框' : bCfg.mode === 'avatar' ? '🧑仅小人' : '🐾仅宠物'}</button>
        `;
        buddyBar.querySelector('#mgToggleBuddy').onclick = () => {
          root.SeleneFloatingBuddy.toggle();
          openDropCabinet('pets');
        };
        buddyBar.querySelector('#mgCycleBuddyMode').onclick = () => {
          const nextMap = { both: 'avatar', avatar: 'pet', pet: 'both' };
          root.SeleneFloatingBuddy.setEnabled(true, nextMap[bCfg.mode] || 'both');
          openDropCabinet('pets');
        };
      }
      const unPetBtn = badgeOverlay.querySelector('#mgUnequipPet');
      if (unPetBtn) {
        unPetBtn.onclick = () => {
          D.equipPet(null);
          openDropCabinet('pets');
        };
      }
      badgeOverlay.querySelectorAll('[data-equip-pet]').forEach((btn) => {
        btn.onclick = () => {
          const pid = btn.dataset.equipPet;
          D.equipPet(eqPet && eqPet.id === pid ? null : pid);
          openDropCabinet('pets');
        };
      });
    }

    function openBadgeCabinet() {
      const B = root.SeleneBadges;
      if (!B) return;
      const { unlockedMap } = B.evaluate(records);
      const equipped = B.getEquipped();
      const totalUnlocked = Object.keys(unlockedMap).length;

      const list = B.BADGES.filter((b) => {
        const has = Boolean(unlockedMap[b.id]);
        if (badgeFilter === 'owned') return has;
        if (badgeFilter === 'locked') return !has;
        return true;
      });

      badgeOverlay.innerHTML = `
        <div class="mg-overlay">
          <div class="mg-modal mg-badge-modal">
            <div class="mg-badge-head">
              <div>
                <div class="mg-modal-title" style="margin:0;text-align:left">我的铭牌柜</div>
                <div class="mg-badge-sub">已解锁 ${totalUnlocked}/${B.BADGES.length} · 佩戴后同步展示在小手机</div>
              </div>
              <button class="mg-btn soft" id="mgCloseBadges">关闭</button>
            </div>

            <div class="mg-equipped-bar">
              <span>当前佩戴：</span>
              ${B.renderPillHTML(equipped, 'md')}
              ${equipped ? '<button class="mg-mini-link" id="mgUnequipBtn">卸下</button>' : ''}
            </div>

            <div class="mg-badge-tabs">
              <button class="am-tab ${badgeFilter === 'all' ? 'active' : ''}" data-f="all">全部 (${B.BADGES.length})</button>
              <button class="am-tab ${badgeFilter === 'owned' ? 'active' : ''}" data-f="owned">已获得 (${totalUnlocked})</button>
              <button class="am-tab ${badgeFilter === 'locked' ? 'active' : ''}" data-f="locked">未解锁 (${B.BADGES.length - totalUnlocked})</button>
            </div>

            <div class="mg-badge-grid">
              ${list.map((b) => {
                const owned = Boolean(unlockedMap[b.id]);
                const isEq = equipped && equipped.id === b.id;
                const rar = B.RARITY_META[b.rarity] || B.RARITY_META.common;
                return `
                  <div class="mg-badge-card ${owned ? 'owned' : 'locked'} ${isEq ? 'equipped' : ''}">
                    <div class="mg-badge-top">
                      ${B.renderPillHTML(b, 'sm')}
                      <span class="mg-rarity" style="color:${rar.color}">${rar.label}</span>
                    </div>
                    <div class="mg-badge-desc">${b.desc}</div>
                    <div class="mg-badge-foot">
                      <span class="mg-badge-prog">${b.progress(records)}</span>
                      ${
                        owned
                          ? `<button class="mg-btn ${isEq ? 'soft' : ''}" data-equip="${b.id}" style="padding:4px 10px;font-size:11px">${isEq ? '佩戴中' : '佩戴'}</button>`
                          : `<span class="mg-lock-tag">🔒 未解锁</span>`
                      }
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;

      badgeOverlay.querySelector('#mgCloseBadges').onclick = () => {
        badgeOverlay.innerHTML = '';
        if (!activeId) openLobby();
      };
      const unBtn = badgeOverlay.querySelector('#mgUnequipBtn');
      if (unBtn) {
        unBtn.onclick = () => {
          B.equip(null);
          openBadgeCabinet();
        };
      }
      badgeOverlay.querySelectorAll('.mg-badge-tabs .am-tab').forEach((btn) => {
        btn.onclick = () => {
          badgeFilter = btn.dataset.f;
          openBadgeCabinet();
        };
      });
      badgeOverlay.querySelectorAll('[data-equip]').forEach((btn) => {
        btn.onclick = () => {
          B.equip(btn.dataset.equip);
          openBadgeCabinet();
        };
      });
    }

    function openLobby() {
      destroyActive();
      flushRecords();
      const B = root.SeleneBadges;
      const D = root.SeleneDrops;
      const AC = root.SeleneAntiCheat;
      const evalRes = B ? B.evaluate(records) : { unlockedMap: {} };
      const equipped = B ? B.getEquipped() : null;
      const unlockedCnt = Object.keys(evalRes.unlockedMap || {}).length;
      const totalBadges = B ? B.BADGES.length : 0;
      const dropSt = D ? D.loadState() : { boxes: 0, pets: {} };
      const eqPet = D ? D.getEquippedPet() : null;
      const buddyOn = root.SeleneFloatingBuddy ? root.SeleneFloatingBuddy.loadCfg().enabled : false;
      let avatarUri = '';
      try {
        avatarUri = AC && typeof AC.getPlayerAvatarInfo === 'function' ? AC.getPlayerAvatarInfo().uri : '';
      } catch {}

      titleEl.textContent = '小游戏厅';
      backBtn.textContent = typeof options.onExit === 'function' ? '‹ 桌面' : '';
      backBtn.onclick = () => {
        if (typeof options.onExit === 'function') options.onExit();
      };
      rightBtn.textContent = '清空记录';
      rightBtn.onclick = () => {
        if (!Object.keys(records).length && !(dropSt.unlockedParts || []).length && !Object.keys(dropSt.pets || {}).length) return;
        if (confirm('要清空所有小游戏的本地记录、铭牌与盲盒萌宠吗？')) {
          for (const k of Object.keys(records)) delete records[k];
          saveRecords(records);
          saveRecent([]);
          if (B) B.resetAll();
          if (D) D.resetAll();
          openLobby();
        }
      };

      const registry = root.MG_GAMES || {};
      const ids = [...ORDER, ...Object.keys(registry).filter((id) => !ORDER.includes(id))]
        .filter((id) => !['homestead','avatar-maker'].includes(id) && registry[id]);
      const playedCnt = ids.filter((id) => records[id] && Object.keys(records[id]).length).length;
      const recentIds = loadRecent().filter((id) => ids.includes(id)).slice(0, 4);
      const featured = registry[FEATURED_ID] ? FEATURED_ID : null;

      const farmSum = readFarmSummary();
      const farmStatTxt = farmSum
        ? `Lv.${farmSum.level} · 💰${farmSum.coins} · 仓库 ${farmSum.bagTotal} 份`
        : '种菜偷菜 · 萌宠打工 · 数据与游戏厅互通';

      const catCounts = {};
      for (const id of ids) {
        const c = CATEGORY_OF[id] || 'casual';
        catCounts[c] = (catCounts[c] || 0) + 1;
      }
      if (lobbyCat !== 'all' && !catCounts[lobbyCat]) lobbyCat = 'all';

      bodyEl.className = 'mg-body mg-lobby2';
      bodyEl.innerHTML = `
        <section class="mg-l-hero">
          <div class="mg-l-hero-glow"></div>
          <div class="mg-l-hero-row">
            <button type="button" class="mg-l-avatar" id="mgHeroAvatar" title="更换 Q 版形象">
              ${avatarUri ? `<img src="${avatarUri}" alt="我的形象" />` : uiIcon('user', { size: 26 })}
            </button>
            <div class="mg-l-hero-text">
              <div class="mg-l-kicker">SELENE ARCADE · ${ids.length} 款</div>
              <div class="mg-l-title">摸鱼游戏厅</div>
              <div class="mg-l-plate" id="mgHeroPlateClick">${B ? B.renderPillHTML(equipped, 'sm') : ''}</div>
            </div>
            <button type="button" class="mg-l-buddy ${buddyOn ? 'on' : ''}" id="mgQuickBuddy" title="开关小手机悬浮桌宠">
              <span>${uiIcon('pin', { size: 15 })}</span><small>${buddyOn ? '桌宠开' : '桌宠'}</small>
            </button>
          </div>
          <div class="mg-l-stats">
            <button type="button" class="mg-l-stat" id="mgOpenDrops">
              <b>${uiIcon('gift', { size: 14 })} ${dropSt.boxes || 0}</b><small>盲盒</small>
              ${dropSt.boxes > 0 ? '<i class="mg-l-dot"></i>' : ''}
            </button>
            <button type="button" class="mg-l-stat" id="mgOpenBadges">
              <b>${uiIcon('badge', { size: 14 })} ${unlockedCnt}/${totalBadges}</b><small>铭牌</small>
            </button>
            <button type="button" class="mg-l-stat" id="mgHeroPetClick">
              <b>${eqPet && D ? `<img src="${D.petDataUri(eqPet)}" alt="" />` : uiIcon('paw', { size: 14 })} ${Object.keys(dropSt.pets || {}).length}</b>
              <small>${eqPet ? eqPet.name : '萌宠'}</small>
            </button>
            <div class="mg-l-stat static">
              <b>${uiIcon('joystick', { size: 14 })} ${playedCnt}/${ids.length}</b><small>已玩过</small>
            </div>
          </div>
        </section>

        ${featured ? renderFeatured(registry[featured], records[featured]) : ''}

        <button type="button" class="mg-l-farm" id="mgGoFarmApp">
          <span class="mg-l-farm-ic">${uiIcon('farm', { size: 21 })}</span>
          <span class="mg-l-farm-body">
            <b>萌宠农场 <em>独立 App</em></b>
            <small>${farmStatTxt}</small>
          </span>
          <span class="mg-l-farm-go">去农场 ›</span>
        </button>

        ${recentIds.length ? `
          <div class="mg-l-section">最近在玩</div>
          <div class="mg-l-recent">
            ${recentIds.map((id) => `
              <button type="button" class="mg-l-recent-item" data-play="${id}">
                <span class="mg-l-recent-ic" style="background:${registry[id].gradient}">${registry[id].icon}</span>
                <span>${registry[id].name}</span>
              </button>
            `).join('')}
          </div>
        ` : ''}

        <div class="mg-l-section">全部游戏</div>
        <div class="mg-l-tabs" id="mgCatTabs">
          ${CATEGORIES.filter((c) => c.id === 'all' || catCounts[c.id]).map((c) => `
            <button type="button" class="mg-l-tab ${lobbyCat === c.id ? 'active' : ''}" data-cat="${c.id}">
              ${c.name}<small>${c.id === 'all' ? ids.length : catCounts[c.id]}</small>
            </button>
          `).join('')}
        </div>
        <div class="mg-l-grid" id="mgLobbyList"></div>
        <div class="mg-l-foot">通关或刷新纪录有概率掉落奇迹盲盒 · 进度保存在本机</div>
      `;

      bodyEl.querySelector('#mgOpenDrops').onclick = () => openDropCabinet('box');
      bodyEl.querySelector('#mgOpenBadges').onclick = openBadgeCabinet;
      bodyEl.querySelector('#mgHeroPlateClick').onclick = openBadgeCabinet;
      bodyEl.querySelector('#mgHeroPetClick').onclick = () => openDropCabinet('pets');
      bodyEl.querySelector('#mgHeroAvatar').onclick = () => openGame('avatar-maker');
      const quickBuddyBtn = bodyEl.querySelector('#mgQuickBuddy');
      if (root.SeleneFloatingBuddy) {
        quickBuddyBtn.onclick = () => {
          root.SeleneFloatingBuddy.toggle('both');
          openLobby();
        };
      } else {
        quickBuddyBtn.style.display = 'none';
      }
      const featBtn = bodyEl.querySelector('[data-featured]');
      if (featBtn) featBtn.onclick = () => openGame(featBtn.dataset.featured);
      bodyEl.querySelectorAll('[data-play]').forEach((b) => {
        b.onclick = () => openGame(b.dataset.play);
      });
      bodyEl.querySelectorAll('[data-cat]').forEach((b) => {
        b.onclick = () => {
          lobbyCat = b.dataset.cat;
          bodyEl.querySelectorAll('[data-cat]').forEach((x) => x.classList.toggle('active', x === b));
          renderGrid();
        };
      });
      const goFarmBtn = bodyEl.querySelector('#mgGoFarmApp');
      goFarmBtn.onclick = () => {
        if (typeof options.onOpenFarm === 'function') {
          options.onOpenFarm();
        } else if (root.SeleneFarmApp && typeof root.SeleneFarmApp.mount === 'function') {
          destroyActive();
          root.SeleneFarmApp.mount(mountEl, {
            onExit: () => mountGameCenter(mountEl, options),
            onOpenGameCenter: (gid) => mountGameCenter(mountEl, { ...options, initialGame: gid || null }),
          });
        } else {
          openGame('homestead');
        }
      };

      const listEl = bodyEl.querySelector('#mgLobbyList');
      function renderGrid() {
        listEl.innerHTML = '';
        for (const id of ids) {
          if (lobbyCat !== 'all' && (CATEGORY_OF[id] || 'casual') !== lobbyCat) continue;
          const game = registry[id];
          const rec = records[id];
          const played = rec && Object.keys(rec).length;
          const card = document.createElement('button');
          card.className = 'mg-l-card' + (played ? ' played' : '');
          card.type = 'button';
          card.style.setProperty('--card-grad', game.gradient);
          card.innerHTML = `
            <span class="mg-l-card-top">
              <span class="mg-l-card-ic">${game.icon}</span>
              ${game.badge ? `<span class="mg-l-card-badge">${game.badge}</span>` : ''}
            </span>
            <span class="mg-l-card-name">${game.name}</span>
            <span class="mg-l-card-stat">${(game.formatStat ? game.formatStat(rec) : '') || '尚未挑战'}</span>
            <span class="mg-l-card-play">${played ? '继续' : '开始'} ▶</span>
          `;
          card.onclick = () => openGame(id);
          listEl.appendChild(card);
        }
      }
      renderGrid();
    }

    function renderFeatured(game, rec) {
      const stat = game.formatStat ? game.formatStat(rec) : '';
      return `
        <button type="button" class="mg-l-feature" data-featured="${game.id || FEATURED_ID}" style="--card-grad:${game.gradient}">
          <span class="mg-l-feature-art">
            <span class="mg-l-feature-track"></span>
            <span class="mg-l-feature-ic">${game.icon}</span>
          </span>
          <span class="mg-l-feature-body">
            <span class="mg-l-feature-tag">NEW · 新游戏</span>
            <b>${game.name}</b>
            <small>${stat || '用你的 Q 版形象冲刺 · 三条轨道无限跑'}</small>
          </span>
          <span class="mg-l-feature-go">开跑</span>
        </button>
      `;
    }

    function openGame(id) {
      if (id === 'avatar-maker' && options.onOpenAvatarApp) return options.onOpenAvatarApp();
      if (options.onLaunchGame && !root.MG_GAMES?.[id]?.create) return options.onLaunchGame(id);
      const game = (root.MG_GAMES || {})[id];
      if (!game) return;
      destroyActive();
      activeId = id;
      saveRecent([id, ...loadRecent().filter((x) => x !== id)]);
      titleEl.textContent = game.name;
      backBtn.textContent = '‹ 大厅';
      backBtn.onclick = openLobby;
      rightBtn.innerHTML = `${uiIcon('gift', { size: 14 })} 盲盒`;
      rightBtn.onclick = () => openDropCabinet('box');

      bodyEl.className = 'mg-body no-scroll';
      bodyEl.innerHTML = '';

      activeInstance = game.create({
        container: bodyEl,
        music: options.music,
        getRecord: () => records[id] || {},
        onSaveRecord: (patch) => {
          const prev = records[id] || {};
          const next = { ...prev, ...patch };
          if (Object.keys(patch).every(key => prev[key] === patch[key])) return;
          records[id] = next;
          scheduleWrite();
          if (document.hidden) flushRecords();

          // 检测通关或高阶里程碑，按概率掉落奇迹盲盒（带冷却与保底，避免刷屏）
          let droppedBox = false;
          if (root.SeleneDrops && id !== 'avatar-maker' && id !== 'homestead') {
            const prevCleared = Number(prev.cleared) || 0;
            const nextCleared = Number(next.cleared) || 0;
            const prevHardClears = Number(prev.clears) || 0;
            const nextHardClears = Number(next.clears) || 0;
            const prevBest = Number(prev.bestScore) || 0;
            const nextBest = Number(next.bestScore) || 0;
            const prevTile = Number(prev.maxTile) || 0;
            const nextTile = Number(next.maxTile) || 0;
            const prevFruit = Number(prev.maxFruit) || 0;
            const nextFruit = Number(next.maxFruit) || 0;

            const clearedNew = nextCleared > prevCleared || (Boolean(patch.won) && nextHardClears > prevHardClears);
            const scoreStep = Math.floor(nextBest / 5000) > Math.floor(prevBest / 5000) && nextBest >= 5000;
            const tileStep = nextTile > prevTile && nextTile >= 1024;
            const fruitStep = nextFruit > prevFruit && nextFruit >= 9;

            const nowTs = Date.now();
            const lastDropTs = Number(records._lastBoxDropTs) || 0;
            const pityCnt = Number(records._boxPity) || 0;
            const cooldownOk = nowTs - lastDropTs >= 600 * 1000;

            const guaranteed =
              (nextTile >= 2048 && prevTile < 2048) ||
              (nextFruit >= 10 && prevFruit < 10) ||
              (clearedNew && pityCnt >= 14);

            let chance = 0;
            if (clearedNew) chance = Math.max(chance, 0.06);
            if (scoreStep) chance = Math.max(chance, 0.08);
            if (tileStep) chance = Math.max(chance, 0.12);
            if (fruitStep) chance = Math.max(chance, 0.12);

            if (chance > 0 && (guaranteed || (cooldownOk && Math.random() < chance))) {
              const totalBoxes = root.SeleneDrops.grantBox(1);
              records._lastBoxDropTs = nowTs;
              records._boxPity = 0;
              flushRecords();
              droppedBox = true;
              showDropToast(totalBoxes);
            } else if (clearedNew) {
              records._boxPity = pityCnt + 1;
            }
          }

          if (root.SeleneBadges) {
            const { newlyUnlocked } = root.SeleneBadges.evaluate(records);
            if (newlyUnlocked && newlyUnlocked.length && !droppedBox) {
              showUnlockToast(newlyUnlocked[0]);
            }
          }
        },
      });
    }

    if (options.badgesOnly) {
      openBadgeCabinet();
    } else if (options.initialGame && (root.MG_GAMES || {})[options.initialGame]) {
      openGame(options.initialGame);
    } else {
      openLobby();
    }

    const api = {
      openLobby,
      openGame,
      openBadgeCabinet,
      openDropCabinet,
      destroy() {
        destroyActive();
        flushRecords();
        document.removeEventListener('visibilitychange', flushRecords);
        mountEl.innerHTML = '';
      },
    };
    root.SeleneGameCenter.openGame = openGame;
    root.SeleneGameCenter.openLobby = openLobby;
    root.SeleneGameCenter.openDropCabinet = openDropCabinet;
    return api;
  }

  root.SeleneGameCenter = { mount: mountGameCenter };
})(typeof window !== 'undefined' ? window : globalThis);

const GAME_ID='rhythm-dungeon', campaign=window.SeleneDungeonCampaign, MAX_FLOOR=campaign.total;
const LEVELS={length:300}, TOTAL_LEVELS=300, fmt=n=>(Math.floor(n)||0).toLocaleString('en-US');
window.MG_GAMES['bullet-survivor'] = {
    id: 'bullet-survivor',
    name: '弹幕幸存者',
    badge: '像素肉鸽',
    desc: '无限卷轴战场 · 武器进化与宝箱构筑 · 精英怪与双 Boss 螺旋弹幕',
    gradient: 'linear-gradient(145deg, #f97316, #dc2626)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l2.6 5.4L20 8.5l-4 4 1 5.5-5-2.7L7 18l1-5.5-4-4 5.4-1.1L12 2z"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/></svg>',
    formatStat: (rec) => (rec?.bestSec ? `最长${rec.bestSec}s · ${rec.bestScore || 0}分` : '120s 弹幕生存'),};
window.MG_GAMES['demon-roulette'] = {
    id: 'demon-roulette',
    name: '恶魔轮盘',
    badge: '3D',
    desc: '星盘对决 · 本地 / 在线联机',
    gradient: 'linear-gradient(145deg,#34757d,#141932)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="8"/><path d="m12 4 2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="currentColor"/></svg>',
    formatStat: rec => Number(rec?.games) ? (Number(rec.wins)||0)+' 胜 / '+Number(rec.games)+' 局' : '本地 AI · Char · 在线房间',};
window.MG_GAMES['dorm-defense'] = {
    id: 'dorm-defense',
    name: '宿舍防线',
    badge: '无尽塔防',
    desc: '5夜递增鬼潮 + 无尽梦魇夜 ∞ · 远近多鬼种 + 4联炮阵与群控技能',
    gradient: 'linear-gradient(145deg, #0f172a, #0d9488)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4v5c0 5-3.5 8.5-8 9-4.5-.5-8-4-8-9V7l8-4z"/><path d="M9 12l2 2 4-4"/></svg>',
    formatStat: (rec) => (rec?.bestNight ? `最高第${rec.bestNight}夜 · ${rec.bestScore || 0}分` : '5夜通关 · 无尽梦魇'),};
window.MG_GAMES['dungeon-tactics'] = {
    id: 'dungeon-tactics',
    name: '地牢步战',
    badge: '像素战术',
    desc: '300 层地牢 · 60 章首领战 · 层间强化',
    gradient: 'linear-gradient(145deg, #4f46e5, #7c3aed)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 17.5L21 6V3h-3L6.5 14.5M11 19l-6-6M8 16l-4 4M5 21l-2-2"/></svg>',
    formatStat: (rec) => (campaign.cleared(rec)===campaign.chapters?`${MAX_FLOOR} 层已通关`:rec?.bestFloor?`最高 ${rec.bestFloor} / ${MAX_FLOOR} 层`:`${MAX_FLOOR} 层地牢战棋`),};
window.MG_GAMES['jigsaw'] = {
    id: 'jigsaw',
    name: '华容道拼图',
    badge: '300关',
    desc: '经典留空滑块挪图 · 100张主题图 × 3×3/4×4/5×5',
    gradient: 'linear-gradient(145deg, #c084fc, #9333ea)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor" opacity=".3"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="14" y="14" width="6" height="6" rx="1.5" stroke-dasharray="2 2"/></svg>',
    formatStat: (rec) => (rec?.cleared ? `已完成 ${rec.cleared}/300 关` : '100 张主题画 · 三档滑块拼图'),};
window.MG_GAMES['match3'] = {
    id: 'match3',
    name: '甜点消消乐',
    badge: '300关',
    desc: '60帧丝滑下落 + 300关递增破冰收集 + 彩虹连环炸',
    gradient: 'linear-gradient(145deg, #ff7aa2, #f43f5e)',
    icon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7-4.6-9.2-8.5C1.1 9.5 2.7 5.5 6.3 5.1c2-.2 3.7.9 4.7 2.4 1-1.5 2.7-2.6 4.7-2.4 3.6.4 5.2 4.4 3.5 7.4C19 16.4 12 21 12 21z"/></svg>',
    formatStat: (rec) => (rec?.bestScore ? `最高分 ${rec.bestScore} · 第 ${rec.maxLevel || 1}/300 关` : '共 300 关 · 丝滑果冻手感'),};
window.MG_GAMES['merge2048'] = {
    id: 'merge2048',
    name: '奶油 2048 挑战',
    badge: '高难度',
    desc: '4×4进阶 / 4×4石块极难 / 3×3极限 · 限时撤回与空滑增压',
    gradient: 'linear-gradient(145deg, #fbbf24, #f97316)',
    icon: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="3" width="18" height="18" rx="4" opacity=".25"/><text x="12" y="15.5" text-anchor="middle" font-size="8.5" font-weight="900">2048</text></svg>',
    formatStat: (rec) => (rec?.bestScore ? `最高分 ${rec.bestScore} · 最大 ${rec.maxTile || 2}` : '4×4进阶 / 石块极难 / 3×3极限'),};
window.MG_GAMES['moon-keys'] = {
    id: 'moon-keys',
    name: '月光琴阶',
    badge: '音乐',
    desc: '160 首歌 · 自由点按与节奏演奏',
    gradient: 'linear-gradient(145deg,#958ae9,#35345e)',
    icon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 2a10 10 0 1 0 12 13A9 9 0 0 1 10 2"/><path d="m17 2 1.5 4L23 7.5 18.5 9 17 13l-1.5-4L11 7.5 15.5 6z"/></svg>',
    formatStat: rec => rec?.bestScore ? `最高 ${rec.bestScore} 分 · ${rec.bestCombo} 连击` : '四轨点奏 · Selene 音乐',};
window.MG_GAMES['pacman'] = {
    id: 'pacman',
    name: '迷宫吃豆人',
    badge: '300关',
    desc: '300关霓虹迷宫 · 多变近路 · 幽灵越追越快',
    gradient: 'linear-gradient(145deg, #facc15, #ea580c)',
    icon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 8.5 15.3L12 12l8.5-5.3A10 10 0 0 0 12 2z"/></svg>',
    formatStat: (rec) => (rec?.cleared ? `已通关 ${rec.cleared}/300 · 最高 ${rec.bestScore || 0}` : '300关霓虹迷宫挑战'),};
window.MG_GAMES['pixel-cars'] = {
    id: 'pixel-cars',
    name: '像素毛线团',
    badge: '300关',
    desc: '300关递增难度 · 从底边和左右露边拆毛线',
    gradient: 'linear-gradient(145deg, #f472b6, #ec4899)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11.5" cy="12" r="8" fill="currentColor" opacity=".22"/><circle cx="11.5" cy="12" r="8"/><path d="M5 9.5Q11.5 6.5 18 9.5M4.5 13.5Q11.5 10.5 18.5 13.5M8.5 4.8Q6.5 12 9.5 19.2M14.5 5Q17 12 14 19"/><path d="M17.5 17.5Q21 18.5 20.5 21" stroke-linecap="round"/></svg>',
    formatStat: (rec) => (rec?.cleared ? `已通关 ${rec.cleared}/${TOTAL_LEVELS} 关${rec.starsTotal ? ` · ⭐${rec.starsTotal}` : ''}` : `共 ${TOTAL_LEVELS} 张毛线像素关卡`),};
window.MG_GAMES['rhythm-dungeon'] = {
    id: GAME_ID,
    name: '节拍地牢',
    badge: '硬核像素',
    gradient: 'linear-gradient(145deg, #6366f1, #ec4899)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    desc: '踩准鼓点移动挥砍，连击 x4 清剿 4 波地牢怪与暗律领主！',
    formatStat: (rec) => {
      if (!rec || (!rec.bestScore && !rec.clears)) return '7×7 踩点地牢 · 108/126/142 BPM';
      return `最高 ${rec.bestScore || 0} 分 · 通关 ${rec.clears || 0} 次`;
    },};
window.MG_GAMES['sokoban'] = {
    id: 'sokoban',
    name: '暖木推箱子',
    badge: '300关',
    desc: '限时步数挑战 + 限次撤回 + 11+角色一键直选',
    gradient: 'linear-gradient(145deg, #fbbf24, #d97706)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 12h16M12 4v16"/></svg>',
    formatStat: (rec) => (rec?.cleared ? `已通关 ${rec.cleared}/${LEVELS.length} 关` : `共 ${LEVELS.length} 个精选关卡`),};
window.MG_GAMES['subway-runner'] = {
    id: 'subway-runner',
    name: '暮光海桥',
    badge: '新游戏',
    desc: '横拖自由跑位，沿星币曲线绕过浮标、跃上电车',
    gradient: 'linear-gradient(145deg, #e58c7e, #625785)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="13" rx="3"/><path d="M5 10h14M9 16l-2 5M15 16l2 5M7 19h10"/><circle cx="9" cy="13" r="1" fill="currentColor"/><circle cx="15" cy="13" r="1" fill="currentColor"/></svg>',
    formatStat: (rec) => (rec && rec.bestScore ? `最高 ${fmt(rec.bestScore)} · 金币 ${fmt(rec.totalCoins || rec.bestCoins)}` : '海桥自由跑酷 · 横拖移动'),};
window.MG_GAMES['suika'] = {
    id: 'suika',
    name: '合成大西瓜',
    badge: '超上头',
    desc: '物理弹性碰撞 + 10级萌果进化 + 摇晃消小果',
    gradient: 'linear-gradient(145deg, #4ade80, #16a34a)',
    icon: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="13" r="8" opacity=".25"/><path d="M4 13a8 8 0 0 0 16 0H4z"/><circle cx="9.5" cy="15.5" r="1" fill="#14532d"/><circle cx="12" cy="17" r="1" fill="#14532d"/><circle cx="14.5" cy="15.5" r="1" fill="#14532d"/></svg>',
    formatStat: (rec) => (rec?.bestScore ? `最高分 ${rec.bestScore}` : '竖屏单手就能玩停不下来'),};
window.MG_GAMES['tetris'] = {
    id: 'tetris',
    name: '水晶俄罗斯方块',
    badge: '经典',
    desc: '左右拖动，点按旋转，快速下滑直落',
    gradient: 'linear-gradient(145deg, #60a5fa, #4f46e5)',
    icon: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="3" y="13" width="5" height="5" rx="1"/><rect x="9" y="13" width="5" height="5" rx="1"/><rect x="15" y="13" width="5" height="5" rx="1"/><rect x="9" y="7" width="5" height="5" rx="1"/></svg>',
    formatStat: (rec) => (rec?.bestScore ? `最高分 ${rec.bestScore}` : '点按旋转 · 拖动移动'),};
window.MG_GAMES['tile-match'] = {
    id: 'tile-match',
    name: '软萌叠叠乐',
    badge: '300关',
    desc: '立体层叠3连消 + 7格卡槽 + 移出/洗牌道具',
    gradient: 'linear-gradient(145deg, #fb7185, #e11d48)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="6" width="12" height="14" rx="2.5" fill="currentColor" opacity=".25"/><rect x="8" y="4" width="12" height="14" rx="2.5"/></svg>',
    formatStat: (rec) => (rec?.cleared ? `已通关 ${rec.cleared}/300 关` : '共 300 关 · 羊了个羊式上头消除'),};
window.MG_GAMES['trap-tower'] = {
    id: 'trap-tower',
    name: '无尽陷阱塔',
    badge: '无尽逃生',
    desc: '4大主题层无尽攀登 · 地刺/火箭/飞箭/滚石/幽灵 · 连击加成与金币复活',
    gradient: 'linear-gradient(145deg, #7c3aed, #db2777)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 21h10M8 21l1.5-11h5L16 21M7 10h10M9 10V6l3-3 3 3v4M11 15h2v2h-2z"/></svg>',
    formatStat: (rec) => (rec?.bestFloor ? `最高${rec.bestFloor}层 · ${rec.bestScore || 0}分` : '50层通关 · 无尽攀登'),};
}
