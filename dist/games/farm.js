const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){
addStyle("/* 草场与土地共用一个坐标系。画布外的装饰不截获指针。 */\n#faBody, .mg-body:has(> .hm-stage) { padding:0; container-type:size }\n.farm-app-root .farm-app-topbar .mg-nav-btn { color:#386747; min-height:40px }\n.hm-stage { --paper:#fff9e8; --pine:#306242; --line:#ddcfae; position:relative; isolation:isolate; overflow:hidden; overflow:clip; color:#453620; font-size:12px; background:#9ace64 url('../assets/farm-watercolor.jpeg') center top / 100% 100% no-repeat }\n.hm-stage.hm-painted { background-size:100% var(--hm-landscape); background-position:center top }\n.hm-stage.hm-painted :is(.hm-house,.hm-barn img) { display:none }\n.hm-stage.hm-painted .hm-barn { height:42px }\n.hm-stage.hm-painted .hm-barn-sign { bottom:9px; background:#624736d9 }\n.hm-stage.hm-painted .hm-kennel { filter:saturate(.7); opacity:.89 }\n.hm-stage button { appearance:none; font:inherit; font-weight:700; color:inherit; padding:0; border:0; background:none; cursor:pointer; touch-action:manipulation }\n.hm-stage button:active:not(:disabled) { scale:.96 }\n.hm-stage button:disabled { opacity:.6; cursor:default }\n.hm-stage i,.hm-stage em { font-style:normal }\n.hm-stage img { display:block; width:100%; pointer-events:none }\n.hm-scene,.hm-actors,.hm-field-cv,.hm-tint,.hm-fx-cv,.hm-stage .hm-fx-layer { position:absolute; inset:0; pointer-events:none; z-index:auto }\n.hm-field-cv { pointer-events:auto; touch-action:none }\n.hm-house,.hm-barn,.hm-deco,.hm-actors button,.hm-hero-emote,.hm-bubble { position:absolute }\n.hm-actors button,.hm-barn { pointer-events:auto }\n.hm-scene .hm-barn { z-index:1 }\n.hm-actors { z-index:2; transform:none; display:block }\n.hm-hero { transition:left .43s,top .43s }\n.hm-hero.no-anim { transition:none }\n.hm-hero.flip img { transform:scaleX(-1) }\n.hm-actors .hm-hero.acting { pointer-events:none }\n.hm-hero-emote,.hm-bubble { display:none; top:-14px; right:0; background:var(--paper); padding:3px 6px; border-radius:8px; white-space:nowrap; font-size:10px }\n.hm-hero.acting .hm-hero-emote,.hm-bubble.show { display:block }\n.hm-pet-lv,.hm-barn-sign { position:absolute; bottom:-2px; left:50%; transform:translateX(-50%); background:#66442a; color:var(--paper); padding:2px 6px; border:1px solid #f5d9a7; border-radius:4px; font-size:10px; white-space:nowrap }\n.hm-board-plank { display:block; background:#9d623a; color:white; border:2px solid #66391f; border-radius:4px; padding:1px 3px; font-size:11px }\n.hm-board-notes { display:flex; justify-content:center; gap:3px }\n.hm-board-notes i { padding:1px; background:#fff1c5; transform:rotate(5deg) }\n.hm-board-notes .ok { background:#beef76 }\n.hm-board-legs { display:block; width:64%; height:12px; margin:auto; border-inline:5px solid #643c27 }\n.hm-tint { z-index:3; mix-blend-mode:multiply }\n.ph-dusk .hm-tint { background:#ffca9e66 }\n.ph-night .hm-tint { background:#6161a46b }\n.ph-night .hm-house-glow { position:absolute; inset:32% 22% 12%; box-shadow:0 0 40px 15px #ffe97199; border-radius:50% }\n.hm-stage .hm-fx-layer,.hm-fx-cv { z-index:4 }\n.hm-float,.hm-fly { position:absolute; font-size:19px }\n.hm-float { font-size:13px; font-weight:900; color:white; text-shadow:0 1px 3px #30260f,0 0 5px #30260f; white-space:nowrap; animation:hmRise 1.28s forwards }\n.hm-bump { animation:hmPop .32s }\n@keyframes hmPop { 50% { scale:1.12 } }\n@keyframes hmRise { from { transform:translate(-50%,-8px) } to { transform:translate(-50%,-55px); opacity:0 } }\n/* 农场手册与工具匣 */\n.hm-hud,.hm-side,.hm-dock { position:absolute; z-index:5; display:flex }\n.hm-hud { top:9px; left:9px; right:9px; justify-content:space-between; align-items:start; pointer-events:none }\n.hm-hud>* { pointer-events:auto }\n.hm-hud .hm-player,.hm-res,.hm-hud .hm-weather,.hm-side .hm-sbtn { background:var(--paper); border:1px solid #fff; box-shadow:0 2px 0 #614a3445; border-radius:9px; display:flex; align-items:center; gap:4px }\n.hm-hud .hm-player { position:relative; padding:4px 8px 5px 4px; text-align:left }\n.hm-player-av { width:36px; background:#dfebcb; border-radius:6px }\n.hm-player-lv,.hm-tool em { position:absolute; left:0; bottom:-3px; font:bold 10px/16px monospace; min-width:16px; background:var(--pine); color:white; border-radius:8px }\n.hm-player-lv { text-align:center }\n.hm-xp,.hm-stat-bar,.hm-task-bar { display:block; position:relative; overflow:hidden; background:#dedbc1; border-radius:3px; height:6px }\n.hm-xp { width:72px; height:13px; margin-top:3px; background:#48543e }\n.hm-xp i,.hm-stat-bar i,.hm-task-bar i { display:block; height:100%; background:#62a658 }\n.hm-xp em { position:absolute; inset:0; color:#fff; font: bold 10px/13px monospace; text-align:center }\n.hm-res-row { display:flex; gap:4px; justify-content:end }\n.hm-res,.hm-hud .hm-weather { padding:2px 7px; border-radius:5px; font-size:11px }\n.hm-hud .hm-weather { margin:4px 0 0 auto; background:#204e56d9; color:white; border:none; min-height:24px }\n.hm-ic { width:16px; height:16px }\n.hm-side { top:72px; flex-direction:column; gap:7px }\n.hm-side.left { left:6px }\n.hm-side.right { right:6px }\n.hm-side .hm-sbtn,.hm-tools .hm-tool { position:relative; flex-direction:column; justify-content:center; width:42px; height:43px; gap:2px; color:var(--pine); font-size:11px }\n.hm-sbtn i,.hm-tool i { display:grid; place-items:center }\n.hm-dot.show { position:absolute; top:-3px; right:-2px; width:10px; height:10px; background:#ed6748; border:2px solid white; border-radius:50% }\n.hm-dock { bottom:0; left:0; right:0; flex-direction:column; background:var(--paper); border-top:3px solid #956643; padding:5px 7px max(6px,env(safe-area-inset-bottom)); gap:4px }\n.hm-seed-wrap { position:relative }\n.hm-seed-bar .hm-seed { flex:0 0 113px; padding:4px 1px; position:relative; background:#efe7ce; border:2px solid transparent; border-radius:6px }\n.hm-seed-bar .hm-seed.active { background:#e1efc5; border-color:#558547; color:#315536 }\n.hm-seed.locked { opacity:.65 }\n.hm-seed-name { white-space:nowrap }\n.hm-seed small { display:block;white-space:nowrap; font-size:10px; margin-top:3px }\n.hm-seed-tag { position:absolute; top:-4px; right:-4px; font-size:9px; background:#b44829; color:white; padding:1px 3px; border-radius:4px }\n.hm-tools { display:flex; gap:4px }\n.hm-tools .hm-tool { flex:1; display:flex; background:#e6ebcf; border-radius:6px }\n.hm-tool em { left:auto; bottom:auto; top:-3px; right:-1px; background:#795333 }\n.hm-tool em.blue { background:#35758b }\n.hm-tools .hm-tool:is(.active,.hot) { background:#3a7750; color:white }\n.hm-mode-hint.show { display:flex; position:absolute; inset:0; align-items:center; gap:6px; background:#fff4d2; padding:4px }\n.hm-stage .hm-toast { top:119px; pointer-events:none; z-index:40; width:max-content; max-width:78%; white-space:normal; text-align:center; padding:8px 12px; border-radius:6px }\n/* 手册内页，长列表只滚动内容区 */\n.hm-stage .hm-drawer-backdrop,.hm-modal-wrap { position:absolute; inset:0; z-index:15; visibility:hidden; background:#23362b70; backdrop-filter:none }\n.hm-drawer-backdrop.open,.hm-modal-wrap.open { visibility:visible }\n.hm-modal-wrap { z-index:20; display:grid; place-items:center; padding:15px; grid-template-rows:minmax(0,1fr) }\n.hm-modal,.hm-stage .hm-drawer-sheet { background:var(--paper); border:1px solid #ccb893; border-radius:14px; box-shadow:0 6px 18px #283a302d }\n.hm-stage .hm-drawer-sheet { border-radius:14px 14px 0 0; max-height:84% }\n.hm-stage .hm-drawer-head { background:#efe6cc; border-radius:14px 14px 0 0; padding:5px 11px }\n.hm-stage .hm-drawer-close,.hm-stage .hm-icon-btn { width:36px; height:36px; font-size:18px }\n.hm-drawer-body,.hm-modal { overscroll-behavior:contain; line-height:1.5; scrollbar-width:thin }\n.hm-modal { text-align:center; overflow-y:auto; width:min(100%,360px); max-height:100%; padding:16px }\n.hm-modal-title,.hm-lvup-title { color:var(--pine); font-size:18px; font-weight:900 }\n.hm-modal-sub,.hm-empty,.hm-lvup-tip { padding:12px 0; color:#715a38 }\n.hm-lvup-num { font-size:32px; font-weight:900; color:#af6731 }\n.hm-profile-big { width:92px; margin:auto }\n.hm-steps { text-align:left; padding:0; margin:10px auto; list-style:none }\n.hm-steps li { display:flex; gap:8px; padding:7px 0; border-bottom:1px dashed var(--line) }\n.hm-steps li i { font-size:17px }\n.hm-steps b { margin-right:6px; color:var(--pine) }\n.hm-steps em,.hm-trend.up,.hm-oitem.ok { color:#217843 }\n.hm-stage .hm-btn,.hm-stage .hm-link-btn { color:white; background:var(--pine); padding:7px 10px; border-radius:6px; flex:none; min-height:36px }\n.hm-stage .hm-link-btn,.hm-stage .hm-btn.soft { color:var(--pine); background:#e2e9d0 }\n.hm-stage .hm-link-btn { margin-top:8px }\n.hm-stage .hm-btn.gold { background:#f5c863; color:#5e380e }\n.hm-stage .hm-btn.gem { background:#386485 }\n.hm-stage .hm-btn:is(.wide,.big) { width:100%; margin-top:7px; min-height:42px; font-size:14px }\n.hm-group-title { margin:14px 0 3px; font-weight:800; color:var(--pine) }\n.hm-sec-head,.hm-order-head,.hm-order-foot,.hm-item,.hm-friend,.hm-task,.hm-help-card,.hm-chest,.hm-stat { display:flex; gap:7px; align-items:center; justify-content:space-between; padding:8px 0 }\n.hm-item,.hm-friend,.hm-task,.hm-help-card,.hm-order,.hm-chest { border-bottom:1px dashed var(--line) }\n.hm-item-info,.hm-pet-meta,.hm-stat-bar { flex:1; min-width:0 }\n.hm-item-info small,.hm-help-card small,.hm-chest small { display:block; color:#79694c; font-size:11px }\n.hm-item-ic { font-size:22px }\n.hm-friend-btns,.hm-order-items,.hm-chips,.hm-signin { display:flex; gap:5px; flex-wrap:wrap }\n.hm-friend-btns { max-width:44%; justify-content:end }\n.hm-stage .hm-friend-av { width:35px }\n.hm-order-head strong { margin-right:auto }\n.hm-order-head { padding:0 }\n.hm-order-items,.hm-chips,.hm-signin { justify-content:center; margin:7px auto }\n.hm-oitem,.hm-chip,.hm-otag,.hm-sday,.hm-unlock-card { display:inline-flex; align-items:center; padding:4px 7px; gap:4px; background:#eee8d3; border-radius:5px; font-size:11px }\n.hm-oitem b { font-size:22px }\n.hm-oitem.ok,.hm-sday.done { background:#e2efc6 }\n.hm-sday { flex-direction:column; flex:1 0 21%; padding:6px 2px; position:relative; justify-content:center }\n.hm-sday i,.hm-cx-medal { position:absolute; right:2px; top:0; color:var(--pine) }\n.hm-sday.today,.hm-otag,.hm-cx.master { background:#ffdf92 }\n.hm-grid3,.hm-grid4,.hm-codex { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:6px; padding:6px 0 }\n.hm-grid3 { grid-template-columns:repeat(3,minmax(0,1fr)) }\n.hm-stage .hm-tile-btn,.hm-cx { position:relative; display:grid; text-align:center; background:#f1e9d1; padding:7px 2px; border-radius:5px; align-content:center }\n.hm-tile-btn i,.hm-cx i { font-size:23px }\n.hm-tile-btn.active,.hm-cx.got { background:#e1edc4 }\n.hm-cx.locked { opacity:.6 }\n.hm-stage .hm-pet-hero { display:flex; align-items:center; gap:8px; background:#eee8d3; padding:8px; border-radius:8px }\n.hm-pet-art { width:25%; border-radius:6px; overflow:hidden }\n.hm-pet-art svg { display:block; width:100% }\n.hm-stat { padding:1px 0; font-size:10px }\n.hm-stat-bar.mood i { background:#d78478 }\n.hm-stat-bar.bond i { background:#a387c6 }\n.hm-task-bar { margin:4px 0 }\n@container (max-height:600px) {\n  .hm-side { top:65px; gap:3px }\n  .hm-side .hm-sbtn { width:36px; height:37px; font-size:10px }\n  .hm-tools .hm-tool { height:39px }\n}\n\n/* 两组功能排在天气栏下，给建筑、田地保留一整块可触摸区域。 */\n.hm-stage .hm-side { top:68px; width:calc(50% - 9px); flex-direction:row; gap:2px; border-radius:10px; background:#fffaeaea; box-shadow:0 2px 0 #614a342d }\n.hm-side .hm-sbtn { flex:1; width:auto; min-width:0; height:44px; border:0; background:none; box-shadow:none; font-size:10px }\n.hm-side .hm-sbtn i svg { width:17px; height:17px }\n.hm-side .hm-dot { right:2px; top:2px }\n@container (max-height:540px) { .hm-side .hm-sbtn { height:38px } }\n\n.hm-style-switch { display:flex; gap:4px; margin:7px 0 11px }\n.hm-stage .hm-style-switch button { background:#eee7cd; flex:1; padding:10px 0; border-radius:7px }\n.hm-stage .hm-style-switch [aria-pressed=true] { background:#3d7751; color:white }\n/* 田间奇遇 */\n#hmVisit { position:absolute; left:50%; top:113px; z-index:38; transform:translateX(-50%); border:2px solid #fff1be; border-radius:20px; min-height:40px; padding:0 16px; color:#fff9dd; background:#71412e; font-weight:bold; white-space:nowrap; box-shadow:0 3px 0 #512f2455; animation:hm-arrive .38s ease-out }\n@keyframes hm-arrive { from { opacity:0; margin-top:-7px } }\n\n.hm-stage .hm-world { position:absolute; inset:0; width:100%; height:100%; pointer-events:none }\n.hm-stage .hm-view { position:absolute; z-index:6; top:120px; left:10px; min-width:40px; height:32px; border:1px solid #fff8d4; border-radius:16px; background:#285839ed; color:#fff8dc; box-shadow:0 2px 5px #33411a42; font-size:12px }\n.hm-stage .hm-view[aria-pressed=true] { color:#345332; background:#fff9e8ee }\n.hm-stage.hm-orbit .hm-kennel-img { display:none }\n.hm-orbit .hm-pet img { filter:drop-shadow(0 2px 2px #432d1b48) }\n.hm-orbit .hm-pet::before { content:\"\"; position:absolute; inset:72% 0 0; background:radial-gradient(ellipse,#382a1894,transparent 70%) }\n.hm-orbit .hm-pet-lv { bottom:-8px; border:0; border-radius:12px; font-size:9px; padding:1px 6px; background:#fff4d8e6; color:#655238; box-shadow:0 1px 4px #412e1533 }\n".replace(/\.\.?\/assets\/([\w.-]+)/g,(_,file)=>asset(file)));
// 农场小厨房与田间奇遇，共用原农场的仓库、行情和奖励结算。
(function(root) {
  'use strict';
  const recipes = {
    cabbage:'蒜香小白菜', strawberry:'奶油草莓酱', tomato:'番茄浓汤', carrot:'蜜汁胡萝卜', potato:'香煎土豆饼',
    corn:'黄油烤玉米', sunflower:'葵花籽酥', watermelon:'西瓜凉粉', lemon:'柠檬挞', grape:'葡萄软糖',
    peach:'蜜桃派', blueberry:'蓝莓松饼', cherry:'樱桃布丁', rose:'玫瑰糖糕', pineapple:'菠萝炒饭',
    mango:'芒果糯米饭', pumpkin:'南瓜羹', tulip:'郁金香造型酥', goldapple:'焦糖苹果', sakurafruit:'樱花果冻'
  };
  const visits = [
    ['🌧️','乌云盖顶','接雨浇田',{xp:6},'water'], ['🪶','天降金凤','拾取金羽',{fertGold:1}],
    ['🦗','蝗虫来袭','敲锣驱赶',{coins:25,xp:6},'bug'], ['🌈','雨后双虹','寻找彩宝',{gems:1}],
    ['🐝','蜜蜂授粉','引蜂入田',{xp:5},'grow'], ['🐦','小鸟报喜','收下种子钱',{coins:22}],
    ['🐹','地鼠翻土','收下肥料',{fert:1}], ['🍃','风吹麦浪','清理杂草',{coins:10},'weed'],
    ['🌠','流星划过','许愿',{xp:16}], ['🐇','白兔赶集','卖出花环',{coins:30}],
    ['🦋','蓝蝶来访','追随蝴蝶',{xp:8,coins:12}], ['☀️','暖阳丰收','沐浴阳光',{fert:1},'grow']
  ];
  function create({home,grant,persist,toast,later,banner}) {
    function visit(now) {
      if(now<home.visitAt || !banner.hidden) return;
      const options=visits.filter(v=>v[1]!==home.lastVisit);
      const [icon,name,action,reward,effect]=options[Math.floor(Math.random()*options.length)];
      home.lastVisit=name;
      home.visitAt=now+90000+Math.floor(Math.random()*120000);
      banner.textContent=`${icon} ${name}　${action} ›`;
      banner.hidden=false;
      const expire=()=>{banner.hidden=true; banner.onclick=null;};
      later(expire,16000);
      banner.onclick=()=>{
        if(banner.hidden) return;
        const time=Date.now();
        for(const p of home.plots) {
          if(!p.unlocked || !p.cropId) continue;
          const left=p.growMs-(time-p.plantedAt);
          if(effect==='bug' || effect==='weed') p[effect]=false;
          if(left>0 && (effect==='grow'||(effect==='water'&&!p.watered))) {
            if(effect==='water') p.watered=true;
            p.growMs-=Math.floor(left*(effect==='water'?.35:.25));
          }
        }
        grant(reward,banner); expire(); persist();
        const labels={coins:'金币',xp:'经验',fert:'化肥',fertGold:'金肥',gems:'钻石'};
        const changes={grow:'生长加速',water:'全田浇水',bug:'清除害虫',weed:'清除杂草'};
        toast([name,changes[effect],...Object.entries(reward).map(([k,v])=>labels[k]+' +'+v)].filter(Boolean).join(' · '));
      };
      persist();
    }
    return {visit};
  }
  // A single settlement per harvested plot. No offline rolls or inventory mutations.
  function harvestIncident(level, plot, portions, random = Math.random) {
    if (level < 3 || portions < 2) return null;
    const tended = plot.watered && !plot.bug && !plot.weed;
    if (random() >= (tended ? 0.04 : 0.09)) return null;
    const events = ['鸟群偷食', '阵风吹落', '野兔闯入', '搬运碰伤'];
    const cause = events[Math.floor(random() * events.length)];
    return { cause, loss: Math.min(portions - 1, Math.ceil(portions * 0.1)) };
  }
  root.SeleneFarmActivities={create,recipes,harvestIncident};
})(window);

;
// Selene 小手机 · 萌宠家园（QQ农场风 2.5D 等距农田：Canvas 绘制作物生长阶段 + 天气/昼夜 + 订单/任务/签到/图鉴/萌宠帮忙/偷菜）
(function (root) {
  'use strict';

  const HOME_KEY = 'selene_phone_homestead_v2';
  const AVATAR_SVG_KEY = 'selene_phone_custom_avatar_svg_v1';
  const BG_CUSTOM_KEY = 'selene_phone_homestead_bg_v1';
  const MAX_FARM_LEVEL = 100;
  const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  const UI_FONT = 'system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif';

  // kind 决定作物的植株造型；canopy / peek / bud 为造型配色
  const CROPS = [
    { id: 'cabbage', name: '嫩绿小白菜', icon: '🥬', cost: 6, sell: 16, xp: 10, growSec: 1 * 3600, portions: 5, reqLv: 1, seasons: 1, kind: 'leafy' },
    { id: 'strawberry', name: '奶油草莓', icon: '🍓', cost: 10, sell: 26, xp: 14, growSec: 2 * 3600, portions: 7, reqLv: 2, seasons: 1, kind: 'bush' },
    { id: 'tomato', name: '爆汁小番茄', icon: '🍅', cost: 14, sell: 36, xp: 18, growSec: 3 * 3600, portions: 8, reqLv: 3, seasons: 1, kind: 'vine' },
    { id: 'carrot', name: '脆甜胡萝卜', icon: '🥕', cost: 18, sell: 46, xp: 22, growSec: 4 * 3600, portions: 10, reqLv: 4, seasons: 1, kind: 'root', peek: '#f28c28' },
    { id: 'potato', name: '粉糯小土豆', icon: '🥔', cost: 24, sell: 60, xp: 26, growSec: 6 * 3600, portions: 12, reqLv: 5, seasons: 1, kind: 'root', peek: '#d4a463' },
    { id: 'corn', name: '黄金甜玉米', icon: '🌽', cost: 28, sell: 70, xp: 30, growSec: 8 * 3600, portions: 14, reqLv: 1, seasons: 1, kind: 'tall' },
    { id: 'sunflower', name: '向日葵', icon: '🌻', cost: 34, sell: 84, xp: 35, growSec: 4 * 3600, portions: 10, reqLv: 7, seasons: 1, kind: 'sunflower' },
    { id: 'watermelon', name: '冰镇大西瓜', icon: '🍉', cost: 48, sell: 118, xp: 42, growSec: 8 * 3600, portions: 14, reqLv: 8, seasons: 1, kind: 'ground' },
    { id: 'lemon', name: '香水柠檬', icon: '🍋', cost: 68, sell: 102, xp: 48, growSec: 3 * 3600, portions: 8, reqLv: 10, seasons: 2, kind: 'tree', canopy: '#6fbf4a' },
    { id: 'grape', name: '紫晶葡萄', icon: '🍇', cost: 78, sell: 118, xp: 54, growSec: 4 * 3600, portions: 10, reqLv: 11, seasons: 2, kind: 'trellis' },
    { id: 'peach', name: '蜜桃果树', icon: '🍑', cost: 88, sell: 134, xp: 60, growSec: 6 * 3600, portions: 12, reqLv: 13, seasons: 2, kind: 'tree', canopy: '#7cc257' },
    { id: 'blueberry', name: '爆浆蓝莓', icon: '🫐', cost: 98, sell: 152, xp: 68, growSec: 8 * 3600, portions: 14, reqLv: 15, seasons: 2, kind: 'bush' },
    { id: 'cherry', name: '甜心车厘子', icon: '🍒', cost: 112, sell: 174, xp: 76, growSec: 10 * 3600, portions: 16, reqLv: 17, seasons: 2, kind: 'tree', canopy: '#5fb24a' },
    { id: 'rose', name: '星光玫瑰', icon: '🌹', cost: 120, sell: 295, xp: 88, growSec: 6 * 3600, portions: 12, reqLv: 19, seasons: 1, kind: 'flower', bud: '#e11d48' },
    { id: 'pineapple', name: '黄金菠萝', icon: '🍍', cost: 138, sell: 340, xp: 100, growSec: 8 * 3600, portions: 14, reqLv: 21, seasons: 1, kind: 'spiky' },
    { id: 'mango', name: '太阳芒果', icon: '🥭', cost: 148, sell: 235, xp: 108, growSec: 10 * 3600, portions: 16, reqLv: 23, seasons: 2, kind: 'tree', canopy: '#5aa945' },
    { id: 'pumpkin', name: '魔法南瓜', icon: '🎃', cost: 162, sell: 400, xp: 120, growSec: 8 * 3600, portions: 14, reqLv: 25, seasons: 1, kind: 'ground' },
    { id: 'tulip', name: '琉璃郁金香', icon: '🌷', cost: 185, sell: 460, xp: 135, growSec: 10 * 3600, portions: 16, reqLv: 28, seasons: 1, kind: 'flower', bud: '#f472b6' },
    { id: 'goldapple', name: '奇迹金苹果', icon: '🍏', cost: 220, sell: 360, xp: 155, growSec: 12 * 3600, portions: 18, reqLv: 32, seasons: 2, kind: 'tree', canopy: '#8ccf58' },
    { id: 'sakurafruit', name: '樱花蜜果树', icon: '🌸', cost: 280, sell: 345, xp: 180, growSec: 12 * 3600, portions: 18, reqLv: 36, seasons: 3, kind: 'tree', canopy: '#f4a7c4' },
  ];
  const CROP_MAP = {};
  CROPS.forEach((c) => { CROP_MAP[c.id] = c; });
  const cropById = (id) => CROP_MAP[id] || null;

  // QQ农场经典四级土地：普通黄土 -> 红土地 -> 黑土地 -> 金土地
  const SOIL_TIERS = [
    { name: '黄土', mult: 1.0, upgradeCost: 90, goldBonus: 0.06 },
    { name: '红土', mult: 1.25, upgradeCost: 200, goldBonus: 0.11 },
    { name: '黑土', mult: 1.55, upgradeCost: 380, goldBonus: 0.18 },
    { name: '金土', mult: 2.0, upgradeCost: 0, goldBonus: 0.28 },
  ];
  const SOIL_PAL = [
    { t0: '#c99a68', t1: '#a97848', t2: '#87592f', side: '#8a5a30', sideR: '#6f4523', ridge: 'rgba(250,228,194,0.42)', groove: 'rgba(70,40,16,0.42)', wash: ['#d9b080', '#986a3e', '#b98858'] },
    { t0: '#d68a6a', t1: '#b9644a', t2: '#91442e', side: '#94452d', sideR: '#76321f', ridge: 'rgba(255,218,200,0.38)', groove: 'rgba(80,26,14,0.42)', wash: ['#e09c7f', '#a35136', '#c47456'] },
    { t0: '#7e695c', t1: '#5f4c41', t2: '#43342c', side: '#47372e', sideR: '#33271f', ridge: 'rgba(220,200,186,0.28)', groove: 'rgba(20,12,8,0.5)', wash: ['#8f796c', '#4e3d34', '#6d584c'] },
    { t0: '#f0cd70', t1: '#d6a443', t2: '#ad7b22', side: '#b07a1e', sideR: '#8d5f12', ridge: 'rgba(255,248,210,0.5)', groove: 'rgba(110,70,8,0.4)', wash: ['#f6dc8e', '#c18f2f', '#e0b454'] },
  ];

  // 动态天气（每 4 分钟轮换）
  const WEATHERS = [
    { id: 'sunny', icon: '☀️', name: '晴朗', desc: '全农场正常生长，心情舒畅', speedMult: 1.0, goldMult: 1.0, autoWater: false, sellBonus: 1.0 },
    { id: 'rain', icon: '🌧️', name: '细雨', desc: '自动浇水 + 生长快 20% · 杂草变多', speedMult: 0.8, goldMult: 1.0, autoWater: true, sellBonus: 1.0 },
    { id: 'rainbow', icon: '🌈', name: '彩虹', desc: '金色变异率 ×2 · 卖价 +15%', speedMult: 0.92, goldMult: 2.0, autoWater: false, sellBonus: 1.15 },
    { id: 'breeze', icon: '🦋', name: '暖风', desc: '作物成熟快 25% · 虫害略增', speedMult: 0.75, goldMult: 1.2, autoWater: false, sellBonus: 1.05 },
  ];
  const WEATHER_MS = 240000;
  const MARKET_MS = 180000;
  const ORDER_FREE_MS = 600000;

  const PET_FOODS = [
    { id: 'milk', name: '草莓牛奶', icon: '🥛', cost: 18, hunger: 25, mood: 15, exp: 8 },
    { id: 'cake', name: '奶油小蛋糕', icon: '🍰', cost: 40, hunger: 45, mood: 30, exp: 18 },
    { id: 'fish', name: '秘制小鱼干', icon: '🐟', cost: 70, hunger: 70, mood: 45, exp: 32 },
    { id: 'bento', name: '豪华萌宠便当', icon: '🍱', cost: 125, hunger: 100, mood: 80, exp: 60 },
  ];

  const DECOS = [
    { id: 'sakura', name: '樱花树', icon: '🌸', cost: 140 },
    { id: 'lantern', name: '星空灯笼', icon: '🏮', cost: 180 },
    { id: 'tent', name: '露营帐篷', icon: '⛺', cost: 240 },
    { id: 'fountain', name: '许愿喷泉', icon: '⛲', cost: 300 },
    { id: 'catree', name: '萌宠小窝', icon: '🏡', cost: 360 },
    { id: 'rainbow', name: '彩虹拱门', icon: '🌈', cost: 520 },
  ];

  function makeFriendAvatar(bg1, bg2, emoji) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><circle cx="32" cy="32" r="30" fill="url(#g)" stroke="#fff" stroke-width="3"/><text x="32" y="42" text-anchor="middle" font-size="30">${emoji}</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  // 好友田地作物随玩家当前农场等级动态成长（前期不会偷出天价高阶作物）
  const FRIENDS = [
    { id: 'momo', name: '桃桃羊的蜜瓜田', avatar: makeFriendAvatar('#ffe4e6', '#fbcfe8', '🐑'), cropTiers: ['cabbage', 'carrot', 'peach', 'lemon', 'pineapple', 'pumpkin'], helpBonus: 8 },
    { id: 'pudding', name: '布丁犬的向日葵坡', avatar: makeFriendAvatar('#fef3c7', '#fde68a', '🐶'), cropTiers: ['carrot', 'sunflower', 'corn', 'pineapple', 'pumpkin', 'goldapple'], helpBonus: 9 },
    { id: 'latte', name: '拿铁猫的咖啡园', avatar: makeFriendAvatar('#ffedd5', '#fdba74', '🐱'), cropTiers: ['strawberry', 'tomato', 'watermelon', 'blueberry', 'cherry', 'tulip'], helpBonus: 9 },
    { id: 'mint', name: '薄荷熊的浆果林', avatar: makeFriendAvatar('#dcfce7', '#86efac', '🐻'), cropTiers: ['tomato', 'potato', 'blueberry', 'grape', 'mango', 'sakurafruit'], helpBonus: 10 },
    { id: 'lemon', name: '柠柠鸭的柠檬园', avatar: makeFriendAvatar('#fef9c3', '#fde047', '🐥'), cropTiers: ['cabbage', 'corn', 'lemon', 'watermelon', 'mango', 'goldapple'], helpBonus: 9 },
    { id: 'fox', name: '蓝莓狐的月光田', avatar: makeFriendAvatar('#e0e7ff', '#c7d2fe', '🦊'), cropTiers: ['carrot', 'potato', 'blueberry', 'rose', 'tulip', 'sakurafruit'], helpBonus: 11 },
    { id: 'deer', name: '苹果鹿的果树庄园', avatar: makeFriendAvatar('#fee2e2', '#fca5a5', '🦌'), cropTiers: ['strawberry', 'peach', 'grape', 'cherry', 'pineapple', 'goldapple'], helpBonus: 10 },
    { id: 'honey', name: '蜂蜜兔的甜菜坡', avatar: makeFriendAvatar('#fce7f3', '#f5d0fe', '🐇'), cropTiers: ['cabbage', 'sunflower', 'tomato', 'rose', 'pumpkin', 'tulip'], helpBonus: 10 },
  ];

  function pickRandomFriends(count = 4) {
    const pool = [...FRIENDS];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, count);
  }

  function getFriendCrop(friend, level) {
    const lv = Math.max(1, Number(level) || 1);
    const capLv = lv <= 2 ? 1 : Math.max(1, Math.floor(lv * 0.65));
    const list = (friend.cropTiers || []).map(cropById).filter((c) => c && c.reqLv <= capLv);
    if (!list.length) return CROPS[0];
    return list[Math.floor((list.length - 1) * 0.5)];
  }

  const ORDER_CUSTOMERS = ['🐰 乌萨奇外卖', '🐱 小八甜品屋', '🌟 Selene 花房', '🐹 吉伊野餐篮', '🧁 镇长集市', '🦊 狐狸面包店', '🐻 熊熊果汁铺'];
  const VIP_CUSTOMERS = ['👑 镇长大人', '🎩 庄园管家', '💎 星光百货'];
  const TOTAL_PLOTS = 24;
  // plots[idx] 的存档索引与坐标表一一对应：idx 0..5 为中央 3×2 初始田，之后逐圈向外扩建
  const PLOT_LAYOUT = [
    { col: 1, row: 1 }, { col: 2, row: 1 }, { col: 3, row: 1 },
    { col: 1, row: 2 }, { col: 2, row: 2 }, { col: 3, row: 2 },
    { col: 1, row: 0 }, { col: 2, row: 0 }, { col: 3, row: 0 },
    { col: 1, row: 3 }, { col: 2, row: 3 }, { col: 3, row: 3 },
    { col: 0, row: 1 }, { col: 0, row: 2 }, { col: 0, row: 0 }, { col: 0, row: 3 },
    { col: 4, row: 1 }, { col: 4, row: 2 }, { col: 4, row: 0 }, { col: 4, row: 3 },
    { col: 5, row: 1 }, { col: 5, row: 2 }, { col: 5, row: 0 }, { col: 5, row: 3 },
  ];
  const GRID_COLS = 6;
  const GRID_ROWS = 4;
  const INITIAL_PLOTS = 6;
  const PLOT_UNLOCK_COSTS = [
    0, 0, 0, 0, 0, 0,
    30, 45, 60, 80, 100, 120,
    150, 180, 220, 260, 310, 360,
    420, 480, 550, 620, 700, 800,
  ];
  const PLOT_UNLOCK_REQ_LVS = [
    1, 1, 1, 1, 1, 1,
    2, 2, 3, 3, 4, 5,
    6, 7, 8, 10, 12, 14,
    16, 18, 20, 22, 25, 28,
  ];
  const BOX_EXCHANGE_COST = 200;
  // 偷菜递增冷却（秒）：3分 → 6分 → 12分 → 20分 → 30分封顶，封顶后重置
  const STEAL_CD_STEPS = [180, 360, 720, 1200, 1800];

  const SIGNIN_REWARDS = [
    { coins: 60 }, { fert: 2 }, { coins: 120 }, { gems: 3 }, { fertGold: 1 }, { coins: 200 }, { gems: 5, box: 1 },
  ];

  const TASK_POOL = [
    { type: 'plant', name: '播种作物', icon: '🌱', min: 6, max: 10 },
    { type: 'harvest', name: '收获作物', icon: '🧺', min: 6, max: 12 },
    { type: 'care', name: '浇水 / 除草 / 捉虫', icon: '💧', min: 4, max: 8 },
    { type: 'order', name: '完成小镇订单', icon: '📦', min: 1, max: 3 },
    { type: 'sell', name: '在仓库卖出作物', icon: '💰', min: 5, max: 10 },
    { type: 'steal', name: '去好友家偷菜', icon: '🤭', min: 1, max: 3 },
    { type: 'feed', name: '给萌宠喂食', icon: '🍰', min: 1, max: 1 },
    { type: 'fert', name: '使用化肥', icon: '🧪', min: 1, max: 2 },
  ];

  const FARM_TITLES = [
    [40, '传奇庄园主'], [30, '金牌农场主'], [20, '丰收达人'], [12, '勤劳农夫'], [6, '田园新星'], [3, '见习农夫'], [1, '新手农夫'],
  ];

  const COIN_SVG = '<svg class="hm-ic" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.6" fill="#f9c933" stroke="#a8670f" stroke-width="1.6"/><circle cx="10" cy="10" r="5.6" fill="#fbd75a" stroke="#fff0a8" stroke-width="1.2"/><path d="M7.6 7.4h4.8M7.6 10.2h4.8M10 7.4v5.4" stroke="#a8670f" stroke-width="1.5" stroke-linecap="round"/></svg>';
  const GEM_SVG = '<svg class="hm-ic" viewBox="0 0 20 20" aria-hidden="true"><path d="M5.2 3.2h9.6l4 5L10 18 1.2 8.2z" fill="#56d0f5" stroke="#1b6aa0" stroke-width="1.5" stroke-linejoin="round"/><path d="M1.6 8.2h16.8M7 3.4 10 17.6 13 3.4" fill="none" stroke="#c6f3ff" stroke-width="1"/><path d="M5.6 4.6 4 7.6" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/></svg>';

  const num = (v, d) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  function dayKey(ts) {
    const d = ts ? new Date(ts) : new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function makeEmptyPlot(unlocked) {
    return { unlocked: !!unlocked, soilTier: 0, cropId: null, plantedAt: 0, growMs: 0, seasonsLeft: 0, watered: false, weed: false, bug: false, fertilized: false };
  }

  function normalizePlot(p) {
    const base = makeEmptyPlot(false);
    if (!isObj(p)) return base;
    const out = Object.assign(base, p);
    out.unlocked = !!p.unlocked;
    out.soilTier = clamp(Math.floor(num(p.soilTier, 0)), 0, 3);
    if (out.cropId && !cropById(out.cropId)) out.cropId = null;
    out.plantedAt = num(out.plantedAt, 0);
    out.growMs = Math.max(0, num(out.growMs, 0));
    return out;
  }

  function makeOrder(level) {
    const lv = Math.max(1, level);
    const avail = CROPS.filter((c) => c.reqLv <= lv);
    const r = Math.random();
    const tier = lv >= 4 && r < 0.14 ? 'vip' : lv >= 2 && r < 0.4 ? 'rush' : 'normal';
    const nTypes = Math.min(avail.length, tier === 'vip' ? 3 : Math.random() < 0.5 ? 1 : 2);
    const pool = avail.slice();
    const items = [];
    for (let k = 0; k < nTypes; k++) {
      const c = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      const qty = c.reqLv <= lv - 4 ? randInt(2, 3) : randInt(1, 2);
      items.push({ cropId: c.id, qty });
    }
    const base = items.reduce((s, it) => s + (cropById(it.cropId)?.sell || 20) * it.qty, 0);
    const mult = tier === 'vip' ? 1.9 + Math.random() * 0.3 : tier === 'rush' ? 1.65 + Math.random() * 0.2 : 1.38 + Math.random() * 0.16;
    const list = tier === 'vip' ? VIP_CUSTOMERS : ORDER_CUSTOMERS;
    return {
      id: `ord_${Date.now()}_${Math.floor(Math.random() * 1e6)}`,
      customer: list[Math.floor(Math.random() * list.length)],
      tier,
      items,
      rewardCoins: Math.round(base * mult),
      rewardXp: Math.round((20 + base * 0.22) * (tier === 'normal' ? 1 : 1.3)),
      rewardFert: tier === 'rush' ? 1 : tier === 'normal' && Math.random() < 0.45 ? 1 : 0,
      rewardGem: tier === 'vip' ? (Math.random() < 0.4 ? 3 : 2) : 0,
      expiresAt: tier === 'rush' ? Date.now() + 20 * 60000 : 0,
    };
  }

  function makeOrders(level) {
    return [makeOrder(Math.min(level, 2)), makeOrder(level), makeOrder(level)];
  }

  function normalizeOrder(o, level) {
    if (!isObj(o) || !Array.isArray(o.items) || !o.items.length) return makeOrder(level);
    const items = o.items.filter((it) => isObj(it) && cropById(it.cropId)).map((it) => ({ cropId: it.cropId, qty: Math.max(1, Math.floor(num(it.qty, 1))) }));
    if (!items.length) return makeOrder(level);
    return {
      id: o.id || `ord_${Date.now()}_${Math.floor(Math.random() * 1e6)}`,
      customer: o.customer || ORDER_CUSTOMERS[0],
      tier: ['normal', 'rush', 'vip'].includes(o.tier) ? o.tier : 'normal',
      items,
      rewardCoins: Math.max(1, Math.round(num(o.rewardCoins, 30))),
      rewardXp: Math.max(1, Math.round(num(o.rewardXp, 20))),
      rewardFert: num(o.rewardFert, 0),
      rewardGem: num(o.rewardGem, 0),
      expiresAt: num(o.expiresAt, 0),
    };
  }

  function rollMarketRates() {
    const rates = {};
    CROPS.forEach((c) => { rates[c.id] = Number((0.85 + Math.random() * 0.5).toFixed(2)); });
    return rates;
  }

  function freshHome() {
    const now = Date.now();
    return {
      farmerStyle:'auto', dishes:0, lastVisit:'', visitAt:now+45000,
      coins: 120, gems: 5, xp: 0, level: 1, harvestTotal: 0, ordersDone: 0, init6Migrated: true,
      plots: Array.from({ length: TOTAL_PLOTS }, (_, i) => makeEmptyPlot(i < INITIAL_PLOTS)),
      decos: [], ownedPetAcc: ['none'],
      petCare: { hunger: 75, mood: 80, bondExp: 0, bondLv: 1, decayAt: now },
      stealCooldowns: {}, stealSteps: {}, helpCooldowns: {},
      bag: {}, goldBag: {}, fertNormal: 2, fertGold: 1,
      orders: makeOrders(1), orderFreeAt: 0,
      marketRates: rollMarketRates(), marketUpdatedAt: now,
      weatherId: 'sunny', weatherUntil: now + WEATHER_MS,
      codex: {}, codexSeen: 0, daily: null, signin: { lastDay: '', streak: 0 },
      petHelpAt: 0, lastSeenAt: now, tutorialSeen: false, lastSeed: 'cabbage',
    };
  }

  // 旧存档只做“补字段 + 纠正非法值”，绝不清空玩家进度
  function loadHome() {
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(HOME_KEY) || 'null'); } catch { raw = null; }
    if (!(isObj(raw) && Array.isArray(raw.plots) && raw.plots.length >= 9)) return freshHome();
    const now = Date.now();
    const lv = clamp(Math.floor(num(raw.level, 1)), 1, MAX_FARM_LEVEL);
    const plots = raw.plots.slice(0, TOTAL_PLOTS).map(normalizePlot);
    while (plots.length < TOTAL_PLOTS) plots.push(makeEmptyPlot(false));
    for (let i = 0; i < INITIAL_PLOTS; i++) plots[i].unlocked = true;
    if (!raw.init6Migrated) {
      for (let i = INITIAL_PLOTS; i < 12; i++) {
        const p = plots[i];
        if (p && !p.cropId && !(p.soilTier > 0) && lv < (PLOT_UNLOCK_REQ_LVS[i] || 1)) p.unlocked = false;
      }
    }
    const pcRaw = isObj(raw.petCare) ? raw.petCare : {};
    const orders = (Array.isArray(raw.orders) ? raw.orders : []).slice(0, 3).map((o) => normalizeOrder(o, lv));
    while (orders.length < 3) orders.push(makeOrder(lv));
    return Object.assign({}, raw, {
      coins: Math.max(0, Math.round(num(raw.coins, 0))),
      gems: Math.max(0, Math.round(num(raw.gems, 5))),
      xp: Math.max(0, num(raw.xp, 0)),
      level: lv,
      farmerStyle: ['pixel','vector'].includes(raw.farmerStyle) ? raw.farmerStyle : 'auto',
      dishes: num(raw.dishes,0), lastVisit: String(raw.lastVisit || ''),
      visitAt: num(raw.visitAt, now + 45000),
      harvestTotal: num(raw.harvestTotal, 0),
      ordersDone: num(raw.ordersDone, 0),
      init6Migrated: true,
      plots,
      decos: Array.isArray(raw.decos) ? raw.decos.filter((id) => DECOS.some((d) => d.id === id)) : [],
      ownedPetAcc: Array.isArray(raw.ownedPetAcc) ? raw.ownedPetAcc : ['none'],
      petCare: {
        hunger: clamp(num(pcRaw.hunger, 75), 0, 100),
        mood: clamp(num(pcRaw.mood, 80), 0, 100),
        bondExp: Math.max(0, num(pcRaw.bondExp, 0)),
        bondLv: Math.max(1, Math.floor(num(pcRaw.bondLv, 1))),
        decayAt: num(pcRaw.decayAt, now),
      },
      stealCooldowns: isObj(raw.stealCooldowns) ? raw.stealCooldowns : {},
      stealSteps: isObj(raw.stealSteps) ? raw.stealSteps : {},
      helpCooldowns: isObj(raw.helpCooldowns) ? raw.helpCooldowns : {},
      bag: isObj(raw.bag) ? raw.bag : {},
      goldBag: isObj(raw.goldBag) ? raw.goldBag : {},
      fertNormal: Math.max(0, num(raw.fertNormal, 2)),
      fertGold: Math.max(0, num(raw.fertGold, 0)),
      orders,
      orderFreeAt: num(raw.orderFreeAt, 0),
      marketRates: isObj(raw.marketRates) ? raw.marketRates : rollMarketRates(),
      marketUpdatedAt: num(raw.marketUpdatedAt, now),
      weatherId: WEATHERS.some((w) => w.id === raw.weatherId) ? raw.weatherId : 'sunny',
      weatherUntil: num(raw.weatherUntil, now + WEATHER_MS),
      codex: isObj(raw.codex) ? raw.codex : {},
      codexSeen: num(raw.codexSeen, 0),
      daily: isObj(raw.daily) ? raw.daily : null,
      signin: isObj(raw.signin) ? { lastDay: String(raw.signin.lastDay || ''), streak: num(raw.signin.streak, 0) } : { lastDay: '', streak: 0 },
      petHelpAt: num(raw.petHelpAt, 0),
      lastSeenAt: num(raw.lastSeenAt, now),
      tutorialSeen: raw.tutorialSeen != null ? !!raw.tutorialSeen : num(raw.harvestTotal, 0) > 0,
      lastSeed: cropById(raw.lastSeed) ? raw.lastSeed : 'cabbage',
    });
  }

  function saveHome(st) {
    try { localStorage.setItem(HOME_KEY, JSON.stringify(st)); } catch {}
  }

  const xpNeed = (lv) => lv * 65;

  // 返回本次升了几级（0 表示没升级）
  function addFarmXp(home, delta) {
    if (home.level >= MAX_FARM_LEVEL) { home.level = MAX_FARM_LEVEL; home.xp = 0; return 0; }
    home.xp += delta;
    let gained = 0;
    while (home.level < MAX_FARM_LEVEL && home.xp >= xpNeed(home.level)) {
      home.xp -= xpNeed(home.level);
      home.level += 1;
      home.coins += home.level * 30;
      home.fertNormal = (home.fertNormal || 0) + 1;
      home.gems = (home.gems || 0) + 1;
      gained++;
    }
    if (home.level >= MAX_FARM_LEVEL) { home.level = MAX_FARM_LEVEL; home.xp = 0; }
    return gained;
  }

  const getBondNeed = (lv) => Math.round(120 * Math.pow(Math.max(1, lv), 1.35));
  function getBondTitle(lv) {
    if (lv >= 10) return '一生羁绊';
    if (lv >= 7) return '灵魂搭档';
    if (lv >= 5) return '默契挚友';
    if (lv >= 3) return '贴心玩伴';
    return '初识伙伴';
  }
  const farmTitle = (lv) => (FARM_TITLES.find(([min]) => lv >= min) || FARM_TITLES[FARM_TITLES.length - 1])[1];

  function getEquippedPet() {
    const D = root.SeleneDrops;
    try { return D && typeof D.getEquippedPet === 'function' ? D.getEquippedPet() : null; } catch { return null; }
  }

  function getPetBonus(home) {
    const pet = getEquippedPet();
    let bondBonus = Math.min(0.45, ((home.petCare?.bondLv || 1) - 1) * 0.05);
    if ((home.petCare?.hunger ?? 75) < 20) bondBonus *= 0.5;
    if (!pet) return { pet: null, coinMult: 1, speedMult: 1, label: '去盲盒抽萌宠/隐藏皮肤可增产' };
    const pct = (b) => Math.round((b + bondBonus) * 100);
    if (pet.rarity === 'SP') return { pet, coinMult: 1.5 + bondBonus, speedMult: 0.72, label: `${pet.name}(隐藏SP) +${pct(0.5)}%` };
    if (pet.rarity === 'SSR') return { pet, coinMult: 1.4 + bondBonus, speedMult: 0.78, label: `${pet.name}(SSR) +${pct(0.4)}%` };
    if (pet.rarity === 'SR') return { pet, coinMult: 1.25 + bondBonus, speedMult: 0.86, label: `${pet.name}(SR) +${pct(0.25)}%` };
    return { pet, coinMult: 1.12 + bondBonus, speedMult: 0.92, label: `${pet.name}(R) +${pct(0.12)}%` };
  }

  function getAvatarSrc(style='auto') {
    try {
      if (root.SeleneAntiCheat && (style !== 'auto' || localStorage.getItem('selene_phone_custom_avatar_v1'))) {
        return root.SeleneAntiCheat.getPlayerAvatarInfo(style==='auto' ? null : style).uri;
      }
      const svg = localStorage.getItem(AVATAR_SVG_KEY);
      if (svg) return svg;
    } catch {}
    return asset('selene-chibi.svg');
  }

  function rewardChips(r) {
    const out = [];
    if (r.coins) out.push(`💰${r.coins}`);
    if (r.gems) out.push(`💎${r.gems}`);
    if (r.fert) out.push(`🧪×${r.fert}`);
    if (r.fertGold) out.push(`⚡×${r.fertGold}`);
    if (r.xp) out.push(`⭐${r.xp}`);
    if (r.box) out.push(`🎁盲盒×${r.box}`);
    return out;
  }

  /* ---------------- Canvas 手绘贴图（离屏缓存） ---------------- */

  function traceSoftDiamond(c, cx, cy, sx, sy, r) {
    const k = sy / sx;
    c.beginPath();
    c.moveTo(cx - r, cy - sy + r * k);
    c.quadraticCurveTo(cx, cy - sy, cx + r, cy - sy + r * k);
    c.lineTo(cx + sx - r, cy - r * k);
    c.quadraticCurveTo(cx + sx, cy, cx + sx - r, cy + r * k);
    c.lineTo(cx + r, cy + sy - r * k);
    c.quadraticCurveTo(cx, cy + sy, cx - r, cy + sy - r * k);
    c.lineTo(cx - sx + r, cy + r * k);
    c.quadraticCurveTo(cx - sx, cy, cx - sx + r, cy - r * k);
    c.closePath();
  }

  function rrect(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function seededRand(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }

  // 一块等距田地贴图：soil（已开垦，带土层厚度/垄沟）| grass（未开垦草地）| next（下一块可扩建）
  function paintTile(kind, tier, wet, sx, sy, dpr) {
    const rx = sx * 0.93;
    const ry = sy * 0.93;
    const dep = kind === 'soil' ? Math.max(4, sy * 0.32) : Math.max(2, sy * 0.14);
    const W = 2 * sx + 4;
    const H = 2 * sy + dep + 6;
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(W * dpr);
    cv.height = Math.ceil(H * dpr);
    const c = cv.getContext('2d');
    c.scale(dpr, dpr);
    const cx = W / 2;
    const cy = sy + 2;
    const rand = seededRand((tier + 3) * 977 + (wet ? 47 : 13) + kind.length * 131);
    const sideFaces = (colL, colR, d) => {
      c.beginPath();
      c.moveTo(cx - rx, cy); c.lineTo(cx, cy + ry); c.lineTo(cx, cy + ry + d); c.lineTo(cx - rx, cy + d); c.closePath();
      c.fillStyle = colL; c.fill();
      c.beginPath();
      c.moveTo(cx, cy + ry); c.lineTo(cx + rx, cy); c.lineTo(cx + rx, cy + d); c.lineTo(cx, cy + ry + d); c.closePath();
      c.fillStyle = colR; c.fill();
    };

    if (kind !== 'soil') {
      const next = kind === 'next';
      sideFaces(next ? '#8fae4c' : '#79ad46', next ? '#7c9a3f' : '#67983b', dep);
      traceSoftDiamond(c, cx, cy, rx, ry, 6);
      const g = c.createLinearGradient(cx, cy - ry, cx, cy + ry);
      g.addColorStop(0, next ? '#dfe29a' : '#b6e27c');
      g.addColorStop(1, next ? '#bccb72' : '#97cd5e');
      c.fillStyle = g;
      c.fill();
      c.save();
      c.clip();
      for (let i = 0; i < 14; i++) {
        c.fillStyle = i % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(70,120,40,0.12)';
        c.beginPath();
        c.ellipse(cx - rx + rand() * rx * 2, cy - ry + rand() * ry * 2, 4 + rand() * 7, 2 + rand() * 3, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
      c.strokeStyle = 'rgba(80,128,46,0.7)';
      c.lineWidth = 1.2;
      c.lineCap = 'round';
      [[-0.4, -0.05], [0.35, 0.1], [-0.05, 0.42], [0.1, -0.45]].forEach(([fx, fy]) => {
        const gx = cx + fx * rx;
        const gy = cy + fy * ry;
        c.beginPath();
        c.moveTo(gx, gy); c.quadraticCurveTo(gx - 1.5, gy - 3.5, gx - 3, gy - 4.2);
        c.moveTo(gx, gy); c.quadraticCurveTo(gx + 1.2, gy - 3.2, gx + 2.8, gy - 3.8);
        c.stroke();
      });
      traceSoftDiamond(c, cx, cy, rx - 3, ry - 1.7, 5);
      c.setLineDash(next ? [5, 3.5] : [3.5, 4]);
      c.strokeStyle = next ? 'rgba(120,78,36,0.85)' : 'rgba(255,255,255,0.55)';
      c.lineWidth = next ? 1.6 : 1.2;
      c.stroke();
      c.setLineDash([]);
      if (next) {
        [[cx, cy - ry + 2], [cx + rx - 3, cy], [cx, cy + ry - 2], [cx - rx + 3, cy]].forEach(([px, py]) => {
          c.fillStyle = 'rgba(60,36,14,0.25)';
          c.beginPath(); c.ellipse(px, py + 1, 2.4, 1.1, 0, 0, Math.PI * 2); c.fill();
          c.fillStyle = '#9a6435';
          rrect(c, px - 1.4, py - 5, 2.8, 6, 1); c.fill();
          c.fillStyle = '#d6a36a';
          c.fillRect(px - 1.4, py - 5, 2.8, 1.2);
        });
      }
      return { cv, w: W, h: H, ax: cx, ay: cy };
    }

    const pal = SOIL_PAL[tier] || SOIL_PAL[0];
    c.fillStyle = 'rgba(40,26,10,0.28)';
    traceSoftDiamond(c, cx + 1, cy + dep + 1.5, rx, ry, 6);
    c.fill();
    sideFaces(pal.side, pal.sideR, dep);
    c.strokeStyle = 'rgba(40,22,8,0.35)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(cx - rx, cy + dep); c.lineTo(cx, cy + ry + dep); c.lineTo(cx + rx, cy + dep);
    c.stroke();

    traceSoftDiamond(c, cx, cy, rx, ry, 6);
    const tg = c.createRadialGradient(cx - rx * 0.25, cy - ry * 0.4, 2, cx, cy, rx * 1.05);
    tg.addColorStop(0, pal.t0);
    tg.addColorStop(0.6, pal.t1);
    tg.addColorStop(1, pal.t2);
    c.fillStyle = tg;
    c.fill();
    c.save();
    c.clip();
    for (let i = 0; i < 26; i++) {
      c.fillStyle = pal.wash[Math.floor(rand() * pal.wash.length)];
      c.globalAlpha = 0.18 + rand() * 0.18;
      c.beginPath();
      c.ellipse(cx - rx + 6 + rand() * (rx * 2 - 12), cy - ry + 4 + rand() * (ry * 2 - 8), 4 + rand() * 9, 2 + rand() * 4, (rand() - 0.5) * 0.5, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 1;
    if (wet) {
      c.fillStyle = 'rgba(36,20,8,0.3)';
      c.fillRect(0, 0, W, H);
    }
    // 3 条与右上边平行的翻土垄
    [-0.52, 0, 0.52].forEach((k) => {
      const ox = -rx * k * 0.5;
      const oy = ry * k * 0.5;
      const x1 = cx + ox - rx * 0.62;
      const y1 = cy + oy - ry * 0.62;
      const x2 = cx + ox + rx * 0.62;
      const y2 = cy + oy + ry * 0.62;
      c.strokeStyle = pal.ridge;
      c.lineWidth = Math.max(3, sy * 0.24);
      c.lineCap = 'round';
      c.beginPath(); c.moveTo(x1, y1 - 0.8); c.lineTo(x2, y2 - 0.8); c.stroke();
      c.strokeStyle = pal.groove;
      c.lineWidth = Math.max(1.4, sy * 0.09);
      c.beginPath(); c.moveTo(x1 - 1.6, y1 + 1.6); c.lineTo(x2 - 1.6, y2 + 1.6); c.stroke();
    });
    for (let i = 0; i < 18; i++) {
      const pr = 0.7 + rand() * 1.2;
      c.fillStyle = i % 3 === 0 ? 'rgba(255,236,206,0.32)' : 'rgba(54,30,12,0.3)';
      c.beginPath();
      c.ellipse(cx - rx * 0.7 + rand() * rx * 1.4, cy - ry * 0.7 + rand() * ry * 1.4, pr * 1.3, pr * 0.8, 0, 0, Math.PI * 2);
      c.fill();
    }
    if (wet) {
      c.strokeStyle = 'rgba(255,255,255,0.16)';
      c.lineWidth = 1.6;
      c.beginPath(); c.moveTo(cx - rx * 0.4, cy - ry * 0.25); c.lineTo(cx - rx * 0.12, cy - ry * 0.45); c.stroke();
      c.beginPath(); c.moveTo(cx + rx * 0.1, cy + ry * 0.3); c.lineTo(cx + rx * 0.36, cy + ry * 0.12); c.stroke();
    }
    if (tier === 3) {
      c.fillStyle = 'rgba(255,250,220,0.55)';
      for (let i = 0; i < 6; i++) {
        c.beginPath(); c.arc(cx - rx * 0.6 + rand() * rx * 1.2, cy - ry * 0.5 + rand() * ry, 0.9, 0, Math.PI * 2); c.fill();
      }
    }
    c.restore();
    traceSoftDiamond(c, cx, cy, rx, ry, 6);
    c.strokeStyle = 'rgba(48,28,10,0.45)';
    c.lineWidth = 1.1;
    c.stroke();
    c.strokeStyle = 'rgba(255,240,214,0.55)';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(cx - rx + 5, cy - 1.5); c.lineTo(cx - 4, cy - ry + 1.6);
    c.stroke();
    return { cv, w: W, h: H, ax: cx, ay: cy };
  }

  const CROP_LW = 72;
  const CROP_LH = 92;
  const CROP_BX = 36;
  const CROP_BY = 82;
  const OUT = 'rgba(42,72,24,0.9)';
  const CAN_FILTER = (() => {
    try { const c = document.createElement('canvas').getContext('2d'); return c && 'filter' in c; } catch { return false; }
  })();

  function drawLeaf(c, x, y, len, wid, ang, col) {
    c.save();
    c.translate(x, y);
    c.rotate(ang);
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(wid, -len * 0.25, wid * 0.8, -len * 0.82, 0, -len);
    c.bezierCurveTo(-wid * 0.8, -len * 0.82, -wid, -len * 0.25, 0, 0);
    c.closePath();
    c.fillStyle = col;
    c.fill();
    c.lineWidth = 1.05;
    c.strokeStyle = OUT;
    c.stroke();
    c.beginPath();
    c.moveTo(0, -len * 0.1);
    c.quadraticCurveTo(wid * 0.22, -len * 0.5, 0, -len * 0.86);
    c.strokeStyle = 'rgba(255,255,255,0.42)';
    c.lineWidth = 0.9;
    c.stroke();
    c.restore();
  }

  function blob(c, x, y, r, fill, stroke) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
    if (stroke) { c.lineWidth = 1.05; c.strokeStyle = stroke; c.stroke(); }
  }

  function emoji(c, ch, x, y, size, gold, rot) {
    c.save();
    c.translate(x, y);
    if (rot) c.rotate(rot);
    c.font = `${size}px ${EMOJI_FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    if (gold && CAN_FILTER) c.filter = 'sepia(1) saturate(4.2) hue-rotate(-10deg) brightness(1.12)';
    c.shadowColor = 'rgba(40,24,6,0.35)';
    c.shadowBlur = 2;
    c.shadowOffsetY = 1.2;
    c.fillText(ch, 0, 0);
    c.restore();
  }

  function stem(c, x1, y1, x2, y2, w, col) {
    c.lineCap = 'round';
    c.strokeStyle = OUT;
    c.lineWidth = w + 1.6;
    c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2 + 1.5, (y1 + y2) / 2, x2, y2); c.stroke();
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2 + 1.5, (y1 + y2) / 2, x2, y2); c.stroke();
  }

  function tinyFlower(c, x, y, petal, center) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      blob(c, x + Math.cos(a) * 1.8, y + Math.sin(a) * 1.8, 1.5, petal);
    }
    blob(c, x, y, 1.1, center);
  }

  const KIND_PAINTERS = {
    leafy(c, cr, bx, by, g, st, gold) {
      // Keep the hand-painted leaves at maturity instead of stamping a second cabbage over them.
      const angs = [-1.3, -0.85, -0.42, 0.42, 0.85, 1.3];
      const leaves = gold ? ['#ffdc61', '#eda531'] : ['#99d75e', '#7fc64e'];
      angs.forEach((a, i) => drawLeaf(c, bx, by - 2, (14 + (i % 2) * 3) * g, 8 * g, a, leaves[i % 2]));
      drawLeaf(c, bx, by - 2, 15 * g, 8.5 * g, 0, gold ? '#fff19a' : '#a8e06c');
      if (st === 3) blob(c, bx, by - 9 * g, 7 * g, '#d8f2ac', OUT);
    },
    root(c, cr, bx, by, g, st, gold) {
      const top = st === 4 ? by - 15 : by - 4;
      if (st === 4) emoji(c, cr.icon, bx + 1, by - 8, 21, gold);
      if (st === 3) blob(c, bx, by - 4, 4.5, cr.peek || '#f28c28', 'rgba(90,40,10,0.7)');
      c.fillStyle = '#86572f';
      c.beginPath(); c.ellipse(bx, by - 0.5, 12, 4.4, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#a06c3c';
      c.beginPath(); c.ellipse(bx - 1, by - 1.6, 8, 2.4, 0, 0, Math.PI * 2); c.fill();
      [-0.62, -0.3, 0, 0.3, 0.62].forEach((a, i) => drawLeaf(c, bx, top, (17 + (i % 2) * 4) * g, 3.4 * g + 0.6, a, i % 2 ? '#5fae3c' : '#76c24a'));
    },
    bush(c, cr, bx, by, g, st, gold) {
      const pts = [[-9, -7, 8], [9, -7, 8], [0, -13, 9.5], [-5, -3, 7], [5, -3, 7]];
      pts.forEach(([dx, dy, r]) => blob(c, bx + dx * g, by + dy * g, r * g, '#5aa83b', OUT));
      pts.forEach(([dx, dy, r]) => blob(c, bx + (dx - 1.6) * g, by + (dy - 1.8) * g, r * g * 0.5, 'rgba(150,214,98,0.75)'));
      if (st === 3) [[-7, -10], [6, -12], [0, -18], [8, -5]].forEach(([dx, dy]) => tinyFlower(c, bx + dx * g, by + dy * g, '#fff', '#f6c945'));
      if (st === 4) [[-8, -10], [8, -9], [0, -19], [-1, -4]].forEach(([dx, dy]) => emoji(c, cr.icon, bx + dx, by + dy, 12, gold));
    },
    vine(c, cr, bx, by, g, st, gold) {
      const h = 44 * g;
      c.fillStyle = '#a8763e';
      rrect(c, bx + 5, by - h - 2, 2.6, h + 2, 1); c.fill();
      c.strokeStyle = '#6b4423'; c.lineWidth = 0.8; c.stroke();
      stem(c, bx, by, bx + 2, by - h * 0.95, 1.8, '#5f9e36');
      [0.22, 0.42, 0.62, 0.82].forEach((t, i) => drawLeaf(c, bx + 1, by - h * t, 11 * g, 6 * g, (i % 2 ? 1 : -1) * 1.1, i % 2 ? '#6fb944' : '#86cc56'));
      if (st === 3) [[-6, 0.4], [7, 0.6], [-4, 0.8]].forEach(([dx, t]) => tinyFlower(c, bx + dx, by - h * t, '#ffe66d', '#f59e0b'));
      if (st === 4) [[-7, -16], [8, -25], [-5, -34]].forEach(([dx, dy]) => emoji(c, cr.icon, bx + dx, by + dy, 13, gold));
    },
    trellis(c, cr, bx, by, g, st, gold) {
      const h = 42 * g;
      c.fillStyle = '#a8763e';
      [-13, 13].forEach((dx) => { rrect(c, bx + dx - 1.4, by - h, 2.8, h, 1); c.fill(); });
      rrect(c, bx - 15, by - h - 1, 30, 3, 1.2); c.fill();
      c.strokeStyle = '#6b4423'; c.lineWidth = 0.8; c.stroke();
      stem(c, bx, by, bx - 3, by - h * 0.9, 1.8, '#5f9e36');
      [[-9, 0.55, -1.3], [9, 0.62, 1.3], [-3, 0.85, -0.5], [5, 0.92, 0.6], [0, 0.35, 0.9]].forEach(([dx, t, a], i) => drawLeaf(c, bx + dx * 0.5, by - h * t, 11 * g, 7 * g, a, i % 2 ? '#6fb944' : '#86cc56'));
      if (st === 3) [[-8, 0.6], [8, 0.66]].forEach(([dx, t]) => blob(c, bx + dx, by - h * t, 3.2, '#a3d977', OUT));
      if (st === 4) [[-8, -24], [8, -26], [0, -16]].forEach(([dx, dy]) => emoji(c, cr.icon, bx + dx, by + dy, 15, gold));
    },
    tall(c, cr, bx, by, g, st, gold) {
      [[-6, 46], [6, 40]].forEach(([dx, hh]) => {
        const h = hh * g;
        stem(c, bx + dx, by, bx + dx, by - h, 3, '#73b33e');
        drawLeaf(c, bx + dx, by - h * 0.3, 15 * g, 4 * g, dx < 0 ? -1.15 : 1.15, '#82c34a');
        drawLeaf(c, bx + dx, by - h * 0.58, 13 * g, 3.6 * g, dx < 0 ? 1.0 : -1.0, '#6fb33e');
        if (st >= 3) {
          c.strokeStyle = '#d9b45a'; c.lineWidth = 1.2;
          [-0.4, 0, 0.4].forEach((a) => { c.beginPath(); c.moveTo(bx + dx, by - h); c.lineTo(bx + dx + Math.sin(a) * 5, by - h - 5); c.stroke(); });
        }
      });
      if (st === 4) { emoji(c, cr.icon, bx - 6, by - 24, 16, gold, -0.3); emoji(c, cr.icon, bx + 7, by - 20, 15, gold, 0.3); }
    },
    sunflower(c, cr, bx, by, g, st, gold) {
      const h = 48 * g;
      stem(c, bx, by, bx, by - h, 3, '#6fb33e');
      drawLeaf(c, bx, by - h * 0.3, 14 * g, 7 * g, -1.1, '#7fc34a');
      drawLeaf(c, bx, by - h * 0.5, 13 * g, 6.5 * g, 1.1, '#6cb23e');
      if (st === 2) blob(c, bx, by - h, 3.2, '#9ccc4a', OUT);
      if (st === 3) { blob(c, bx, by - h, 6, '#9ccc4a', OUT); blob(c, bx, by - h, 3, '#f4c542'); }
      if (st === 4) emoji(c, cr.icon, bx, by - h, 28, gold);
    },
    ground(c, cr, bx, by, g, st, gold) {
      [-1.4, -0.7, 0.7, 1.4].forEach((a, i) => drawLeaf(c, bx, by - 2, 15 * g, 9 * g, a, i % 2 ? '#5ea83c' : '#74bd4a'));
      c.strokeStyle = '#5f9e36'; c.lineWidth = 1.1;
      c.beginPath(); c.moveTo(bx + 4, by - 3); c.bezierCurveTo(bx + 14, by - 8, bx + 18, by - 2, bx + 14, by + 1); c.stroke();
      if (st === 3) { tinyFlower(c, bx - 6, by - 10, '#ffd84a', '#f59e0b'); blob(c, bx + 3, by - 5, 4.2, '#7cc04a', OUT); }
      if (st === 4) emoji(c, cr.icon, bx, by - 12, 28, gold);
    },
    spiky(c, cr, bx, by, g, st, gold) {
      const angs = [-1.25, -0.95, -0.62, -0.3, 0, 0.3, 0.62, 0.95, 1.25];
      angs.forEach((a, i) => drawLeaf(c, bx, by - 2, (12 + (1 - Math.abs(a) / 1.3) * 9) * g, 3.2 * g + 0.6, a, i % 2 ? '#4f9a48' : '#6cb85a'));
      if (st === 3) blob(c, bx, by - 8, 5, '#c7a14a', OUT);
      if (st === 4) {
        emoji(c, cr.icon, bx, by - 15, 25, gold);
        [-1.2, 1.2].forEach((a) => drawLeaf(c, bx, by - 1, 10, 3.2, a, '#5fae4c'));
      }
    },
    tree(c, cr, bx, by, g, st, gold) {
      const th = 30 * g;
      c.beginPath();
      c.moveTo(bx - 3.6 * g, by); c.lineTo(bx - 2 * g, by - th); c.lineTo(bx + 2 * g, by - th); c.lineTo(bx + 3.6 * g, by); c.closePath();
      c.fillStyle = '#8b5a2b'; c.fill();
      c.strokeStyle = '#5a3618'; c.lineWidth = 1; c.stroke();
      const ccx = bx;
      const ccy = by - th - 9 * g;
      const canopy = cr.canopy || '#6fbf4a';
      const pts = [[0, -8, 14], [-12, 0, 11], [12, 0, 11], [-6, 7, 10], [7, 7, 10], [0, 0, 12]];
      pts.forEach(([dx, dy, r]) => blob(c, ccx + dx * g, ccy + dy * g, r * g, canopy, cr.id === 'sakurafruit' ? 'rgba(150,60,90,0.8)' : OUT));
      pts.forEach(([dx, dy, r]) => blob(c, ccx + (dx - 2) * g, ccy + (dy - 2.5) * g, r * g * 0.5, 'rgba(255,255,255,0.22)'));
      if (st === 3) [[-9, -3], [8, -6], [-1, -13], [4, 6], [-6, 6]].forEach(([dx, dy]) => tinyFlower(c, ccx + dx * g, ccy + dy * g, cr.id === 'sakurafruit' ? '#fff' : '#ffe1ec', '#f6c945'));
      if (st === 4) [[-10, -2], [10, -4], [-1, -13], [3, 7]].forEach(([dx, dy]) => emoji(c, cr.icon, ccx + dx, ccy + dy, 12.5, gold));
    },
    flower(c, cr, bx, by, g, st, gold) {
      const stems = [[-7, 24], [0, 31], [7, 22]];
      stems.forEach(([dx, h]) => stem(c, bx + dx * 0.4, by, bx + dx, by - h * g, 1.7, '#4e9a3a'));
      drawLeaf(c, bx, by - 1, 12 * g, 5 * g, -0.75, '#6cb84a');
      drawLeaf(c, bx, by - 1, 12 * g, 5 * g, 0.75, '#5aa83c');
      if (st === 3) stems.forEach(([dx, h]) => { c.fillStyle = cr.bud || '#e11d48'; c.beginPath(); c.ellipse(bx + dx, by - h * g - 2, 2.6, 3.8, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = OUT; c.lineWidth = 0.9; c.stroke(); });
      if (st === 4) stems.forEach(([dx, h]) => emoji(c, cr.icon, bx + dx, by - h * g - 4, 16, gold));
    },
  };

  function paintCrop(crop, stage, gold, scale) {
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(CROP_LW * scale);
    cv.height = Math.ceil(CROP_LH * scale);
    const c = cv.getContext('2d');
    c.scale(scale, scale);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const bx = CROP_BX;
    const by = CROP_BY;
    c.fillStyle = 'rgba(52,32,12,0.22)';
    c.beginPath(); c.ellipse(bx, by + 1, stage <= 1 ? 9 : 15, stage <= 1 ? 3 : 4.5, 0, 0, Math.PI * 2); c.fill();
    if (stage === 0) {
      c.fillStyle = '#86572f';
      c.beginPath(); c.ellipse(bx, by - 1.5, 10, 4.6, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#a87444';
      c.beginPath(); c.ellipse(bx - 1, by - 3, 7, 2.4, 0, 0, Math.PI * 2); c.fill();
      [[-4, -3], [1, -4.2], [5, -2.6]].forEach(([dx, dy]) => {
        c.fillStyle = '#fbe7b0';
        c.beginPath(); c.ellipse(bx + dx, by + dy, 1.7, 1.1, 0.3, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#7a4a22'; c.lineWidth = 0.6; c.stroke();
      });
      return cv;
    }
    if (stage === 1) {
      c.fillStyle = '#86572f';
      c.beginPath(); c.ellipse(bx, by - 1, 8, 3.4, 0, 0, Math.PI * 2); c.fill();
      stem(c, bx, by - 2, bx, by - 10, 1.6, '#5b9a32');
      drawLeaf(c, bx, by - 9.5, 9, 4.6, -0.95, '#9be064');
      drawLeaf(c, bx, by - 9.5, 9, 4.6, 0.95, '#86d455');
      return cv;
    }
    const g = stage === 2 ? 0.62 : stage === 3 ? 0.82 : 1;
    if (stage === 4 && gold) {
      const gg = c.createRadialGradient(bx, by - 26, 2, bx, by - 26, 34);
      gg.addColorStop(0, 'rgba(255,226,92,0.75)');
      gg.addColorStop(1, 'rgba(255,214,64,0)');
      c.fillStyle = gg;
      c.fillRect(0, 0, CROP_LW, CROP_LH);
    }
    (KIND_PAINTERS[crop.kind] || KIND_PAINTERS.leafy)(c, crop, bx, by, g, stage, gold);
    return cv;
  }

  function paintWeeds(scale) {
    const W = 60;
    const H = 30;
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(W * scale);
    cv.height = Math.ceil(H * scale);
    const c = cv.getContext('2d');
    c.scale(scale, scale);
    [[12, 22], [44, 18], [30, 27], [22, 12]].forEach(([x, y], i) => {
      [-0.7, -0.3, 0.1, 0.5].forEach((a, k) => drawLeaf(c, x, y, 6 + ((i + k) % 3) * 1.6, 1.8, a, k % 2 ? '#3f7d2a' : '#55963a'));
    });
    return cv;
  }

  function petKennelImg() {
    return '<img class="hm-kennel-img" src="' + asset('farm-kennel.svg') + '" alt="萌宠小窝" draggable="false" />';
  }

  /* ---------------- 游戏实例 ---------------- */

  function createHomesteadGame({ container, onSaveRecord }) {
    const home = loadHome();
    const timers = new Set();
    let destroyed = false;
    const later = (fn, ms) => {
      const id = setTimeout(() => { timers.delete(id); if (!destroyed) fn(); }, ms);
      timers.add(id);
      return id;
    };

    let selectedCropId = cropById(home.lastSeed) && home.level >= cropById(home.lastSeed).reqLv ? home.lastSeed : 'cabbage';
    let toolMode = 'plant';
    let activeDrawer = null;
    let modalOpen = false;
    const modalQueue = [];
    let activeFriends = pickRandomFriends(4);
    let L = null;
    let centers = [];
    let drawOrder = [];
    let bed = null;
    let frontFence = null;
    let spriteCache = new Map();
    let infoPlot = -1;
    let infoUntil = 0;
    let lastRecordJson = '';
    let lastPestAt = Date.now();
    let lastToastAt = 0;
    let curWeather = WEATHERS[0];
    let phase = { id: 'day', name: '白天', icon: '☀️' };
    let rafId = 0;
    let lastFrameTs = 0;
    let heroReturnTimer = null;
    let landscape = null, pendingView = null, wants3D = false, pose = null;
    let fieldDirty = true, fxDirty = true, worldDirty = false, plotsDirty = true;
    const fingers = new Map();

    container.innerHTML = `
      <div class="hm-stage hm-painted" id="hmStage">
        <div class="hm-sky" aria-hidden="true">
          <div class="hm-sun"></div>
          <div class="hm-moon"></div>
          <div class="hm-rainbow"></div>
          <div class="hm-cloud c1"></div><div class="hm-cloud c2"></div><div class="hm-cloud c3"></div>
        </div>
        <button type="button" class="hm-view" id="hmView" aria-label="切换三维农场" aria-pressed="false">3D</button>
        <div class="hm-scene" id="hmScene">
          <div class="hm-house" id="hmHouse"><i class="hm-house-glow"></i><img src="${asset('pet-cottage.svg')}" alt="" draggable="false" /></div>
          <button type="button" class="hm-barn" id="hmBarn" aria-label="仓库">
            <img src="${asset('farm-barn.svg')}" alt="" draggable="false" />
            <span class="hm-barn-sign">仓库 <b id="hmBagCnt">0</b></span>
          </button>
          <div class="hm-decos" id="hmDecos"></div>
        </div>
        <canvas class="hm-field-cv" id="hmFieldCv"></canvas>
        <div class="hm-actors" id="hmActors">
          <button type="button" class="hm-board" id="hmBoard" aria-label="订单板">
            <span class="hm-board-plank"><span class="hm-board-title">订单板</span><span class="hm-board-notes" id="hmBoardNotes"></span></span>
            <span class="hm-board-legs"></span>
            <b class="hm-dot" id="hmDotBoard"></b>
          </button>
          <button type="button" class="hm-kennel" id="hmKennel" aria-label="萌宠小窝">${petKennelImg()}</button>
          <button type="button" class="hm-pet" id="hmPet" aria-label="随行萌宠">
            <img id="hmPetImg" alt="" draggable="false" />
            <span class="hm-pet-lv" id="hmPetLv"></span>
            <span class="hm-bubble" id="hmPetBubble">🐾 我来帮忙!</span>
          </button>
          <button type="button" class="hm-hero" id="hmHero" aria-label="我的形象">
            <img id="hmHeroImg" alt="" draggable="false" />
            <span class="hm-hero-emote" id="hmHeroEmote"></span>
          </button>
        </div>
        <div class="hm-tint" id="hmTint" aria-hidden="true"></div>
        <canvas class="hm-fx-cv" id="hmFxCv" aria-hidden="true"></canvas>
        <div class="hm-fx-layer" id="hmFxLayer" aria-hidden="true"></div>

        <div class="hm-hud">
          <button type="button" class="hm-player" id="hmPlayer" title="形象 / 盲盒 / 游戏厅">
            <span class="hm-player-av"><img id="hmProfileAv" alt="" /></span>
            <span class="hm-player-lv" id="hmLv">1</span>
            <span class="hm-player-meta">
              <b id="hmTitle">新手农夫</b>
              <span class="hm-xp"><i id="hmXpBar"></i><em id="hmXpTxt">0/65</em></span>
            </span>
          </button>
          <div class="hm-res-col">
            <div class="hm-res-row">
              <span class="hm-res coin" id="hmCoinPill">${COIN_SVG}<b id="hmCoins">0</b></span>
              <span class="hm-res gem" id="hmGemPill">${GEM_SVG}<b id="hmGems">0</b></span>
            </div>
            <button type="button" class="hm-weather" id="hmWeatherChip"></button>
          </div>
        </div>

        <div class="hm-side left">
          <button type="button" class="hm-sbtn" data-open="tasks"><i>${root.SeleneUI.icon('tasks')}</i><span>任务</span><b class="hm-dot" id="hmDotTasks"></b></button>
          <button type="button" class="hm-sbtn" data-open="orders"><i>${root.SeleneUI.icon('box')}</i><span>订单</span><b class="hm-dot" id="hmDotOrders"></b></button>
          <button type="button" class="hm-sbtn" data-open="steal"><i>${root.SeleneUI.icon('basket')}</i><span>好友</span><b class="hm-dot" id="hmDotSteal"></b></button>
          <button type="button" class="hm-sbtn" data-open="codex"><i>${root.SeleneUI.icon('book')}</i><span>图鉴</span><b class="hm-dot" id="hmDotCodex"></b></button>
        </div>
        <div class="hm-side right">
          <button type="button" class="hm-sbtn" data-open="shop"><i>${root.SeleneUI.icon('shop')}</i><span>商店</span></button>
          <button type="button" class="hm-sbtn" data-open="pet"><i>${root.SeleneUI.icon('paw')}</i><span>萌宠</span><b class="hm-dot" id="hmDotPet"></b></button>
          <button type="button" class="hm-sbtn" data-open="bag"><i>${root.SeleneUI.icon('basket')}</i><span>仓库</span></button>
          <button type="button" class="hm-sbtn" data-open="kitchen"><i>${root.SeleneUI.icon('pan')}</i><span>厨房</span></button>
        </div>

        <button type="button" id="hmVisit" hidden></button>
        <div class="hm-toast" id="hmToast"></div>

        <div class="hm-dock" id="hmDock">
          <div class="hm-seed-wrap">
            <div class="hm-seed-bar" id="hmSeedBar"></div>
            <div class="hm-mode-hint" id="hmModeHint"></div>
          </div>
          <div class="hm-tools">
            <button type="button" class="hm-tool" id="hmToolFertN"><i>${root.SeleneUI.icon('flask')}</i><span>化肥</span><em id="hmFertNCnt">0</em></button>
            <button type="button" class="hm-tool" id="hmToolFertG"><i>${root.SeleneUI.icon('bolt')}</i><span>金肥</span><em id="hmFertGCnt">0</em></button>
            <button type="button" class="hm-tool" id="hmToolUp"><i>${root.SeleneUI.icon('spade')}</i><span>升土</span></button>
            <button type="button" class="hm-tool pet" id="hmPetHelpBtn"><i>${root.SeleneUI.icon('paw')}</i><span id="hmPetHelpTxt">帮忙</span></button>
            <button type="button" class="hm-tool care" id="hmCareAll"><i>${root.SeleneUI.icon('water')}</i><span>照料</span><em class="blue" id="hmCareCnt">0</em></button>
            <button type="button" class="hm-tool harvest" id="hmHarvestAll"><i>${root.SeleneUI.icon('basket')}</i><span>收获</span><em id="hmReadyCnt">0</em></button>
          </div>
        </div>

        <div class="hm-drawer-backdrop" id="hmDrawerBackdrop">
          <div class="hm-drawer-sheet" role="dialog">
            <div class="hm-drawer-head">
              <strong id="hmDrawerTitle"></strong>
              <button type="button" class="hm-drawer-close" id="hmDrawerClose" aria-label="关闭">✕</button>
            </div>
            <div class="hm-drawer-body" id="hmDrawerBody"></div>
          </div>
        </div>
        <div class="hm-modal-wrap" id="hmModalWrap"><div class="hm-modal" id="hmModal" role="dialog"></div></div>
      </div>
    `;

    const $ = (sel) => container.querySelector(sel);
    const stageEl = $('#hmStage');
    const viewBtn = $('#hmView');
    viewBtn.hidden = !root.loadVisual;
    const fieldCv = $('#hmFieldCv');
    const fxCv = $('#hmFxCv');
    const fctx = fieldCv.getContext('2d');
    const xctx = fxCv.getContext('2d');
    const fxLayer = $('#hmFxLayer');
    const toastEl = $('#hmToast');
    const dockEl = $('#hmDock');
    const seedBarEl = $('#hmSeedBar');
    const modeHintEl = $('#hmModeHint');
    const houseEl = $('#hmHouse');
    const barnEl = $('#hmBarn');
    const decosEl = $('#hmDecos');
    const boardEl = $('#hmBoard');
    const boardNotesEl = $('#hmBoardNotes');
    const kennelEl = $('#hmKennel');
    const petEl = $('#hmPet');
    const petImg = $('#hmPetImg');
    const petLvEl = $('#hmPetLv');
    const petBubble = $('#hmPetBubble');
    const heroEl = $('#hmHero');
    const heroImg = $('#hmHeroImg');
    const heroEmote = $('#hmHeroEmote');
    const coinPill = $('#hmCoinPill');
    const gemPill = $('#hmGemPill');
    const weatherChip = $('#hmWeatherChip');
    const drawerBackdrop = $('#hmDrawerBackdrop');
    const drawerTitle = $('#hmDrawerTitle');
    const drawerBody = $('#hmDrawerBody');
    const modalWrap = $('#hmModalWrap');
    const modalEl = $('#hmModal');
    const harvestBtn = $('#hmHarvestAll');
    const careBtn = $('#hmCareAll');
    const petHelpBtn = $('#hmPetHelpBtn');
    const fertNBtn = $('#hmToolFertN');
    const fertGBtn = $('#hmToolFertG');
    const upBtn = $('#hmToolUp');

    const textCache = {};
    function setText(id, val) {
      const v = String(val);
      if (textCache[id] === v) return;
      textCache[id] = v;
      const el = $('#' + id);
      if (el) el.textContent = v;
    }
    function toggleCls(el, cls, on) { if (el && el.classList.contains(cls) !== !!on) el.classList.toggle(cls, !!on); }

    function showToast(msg, opts) {
      const now = Date.now();
      if (opts && opts.quiet && now - lastToastAt < 1200) return;
      lastToastAt = now;
      toastEl.textContent = msg;
      toastEl.classList.remove('show');
      void toastEl.offsetWidth;
      toastEl.classList.add('show');
      if (showToast.timer) { clearTimeout(showToast.timer); timers.delete(showToast.timer); }
      showToast.timer = later(() => toastEl.classList.remove('show'), 2600);
    }

    /* ---------- 存档 & 记录 ---------- */

    function codexCount() { return CROPS.filter((c) => (home.codex[c.id]?.n || 0) > 0).length; }

    function persist() {
      home.lastSeenAt = Date.now();
      saveHome(home);
      const rec = {
        coins: home.coins,
        level: home.level,
        harvestTotal: home.harvestTotal,
        ordersDone: home.ordersDone,
        decosCount: home.decos.length,
        bestScore: home.harvestTotal * 30,
        gems: home.gems,
        codexCount: codexCount(),
        plotsUnlocked: home.plots.filter((p) => p.unlocked).length,
      };
      const j = JSON.stringify(rec);
      if (j !== lastRecordJson) {
        lastRecordJson = j;
        try { onSaveRecord(rec); } catch {}
      }
      syncHud();
    }

    /* ---------- 天气 / 昼夜 / 行情 ---------- */

    function rollWeather(prev) {
      const weights = { sunny: 40, rain: prev === 'rain' ? 10 : 24, rainbow: prev === 'rain' ? 34 : 8, breeze: 20 };
      let r = Math.random() * Object.values(weights).reduce((a, b) => a + b, 0);
      for (const w of WEATHERS) { r -= weights[w.id]; if (r <= 0) return w; }
      return WEATHERS[0];
    }

    function getWeather() {
      const now = Date.now();
      if (!home.weatherUntil || now >= home.weatherUntil) {
        const w = rollWeather(home.weatherId);
        home.weatherId = w.id;
        home.weatherUntil = now + WEATHER_MS;
        if (w.autoWater) home.plots.forEach((p) => { if (p.unlocked && p.cropId) p.watered = true; });
        saveHome(home);
      }
      if (now - (home.marketUpdatedAt || 0) >= MARKET_MS) {
        home.marketRates = rollMarketRates();
        home.marketUpdatedAt = now;
        saveHome(home);
      }
      return WEATHERS.find((w) => w.id === home.weatherId) || WEATHERS[0];
    }

    function getPhase() {
      const d = new Date();
      const h = d.getHours() + d.getMinutes() / 60;
      if (h >= 5 && h < 7) return { id: 'dawn', name: '清晨', icon: '🌅' };
      if (h >= 7 && h < 17) return { id: 'day', name: '白天', icon: '🌤️' };
      if (h >= 17 && h < 19.2) return { id: 'dusk', name: '傍晚', icon: '🌇' };
      return { id: 'night', name: '夜晚', icon: '🌙' };
    }

    function applyAtmosphere() {
      curWeather = getWeather();
      phase = getPhase();
      WEATHERS.forEach((w) => toggleCls(stageEl, 'w-' + w.id, w.id === curWeather.id));
      ['dawn', 'day', 'dusk', 'night'].forEach((id) => toggleCls(stageEl, 'ph-' + id, id === phase.id));
      const d = new Date();
      const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      setText('hmWeatherChip', `${curWeather.icon} ${curWeather.name} · ${phase.name} ${hm}`);
    }

    /* ---------- 布局 ---------- */

    function plotCell(idx) { return PLOT_LAYOUT[idx] || { col: idx % GRID_COLS, row: Math.floor(idx / GRID_COLS) }; }

    function computeLayout() {
      const W = stageEl.clientWidth || 360;
      const H = stageEl.clientHeight || 640;
      const dpr = Math.min(landscape ? 1.5 : 2.5, Math.sqrt(1500000/(W*H)), Math.max(1, root.devicePixelRatio || 1));
      const dockH = dockEl.offsetHeight || 108;
      const dockTop = H - dockH - 8;
      const hudB = 114;
      const free = dockTop - hudB;
      const painted = stageEl.classList.contains('hm-painted');
      const sx = clamp(Math.min((W - 48) / (GRID_COLS + GRID_ROWS), free / 9.6), 16, 38);
      const sy = sx * 0.56;
      const K = sx / 36;
      const fieldH = (GRID_COLS + GRID_ROWS) * sy;
      const oy = painted ? dockTop - fieldH - 44*K : hudB + 92*K + Math.max(0, free - 9.6*sx)*.46;
      const ox = W / 2 + ((GRID_COLS - GRID_ROWS) / 2) * sx;
      return { W, H, dpr, fxDpr: Math.min(dpr, 1.25), sx, sy, K, ox, oy, dockTop, fieldH, painted };
    }

    function gridPt(col, row) { return { x: L.ox + (row - col) * L.sx, y: L.oy + (row + col) * L.sy }; }

    function place(el, x, bottom, w) {
      el.style.left = `${Math.round(x - w / 2)}px`;
      el.style.top = '';
      el.style.width = `${Math.round(w)}px`;
      el.style.bottom = `${Math.round(L.H - bottom)}px`;
    }

    let heroHome = { x: 0, y: 0 };
    function layout(force = false) {
      if (destroyed || (L && document.hidden)) return;
      const next = computeLayout();
      if (!force && L && ['W','H','dockTop','dpr','painted'].every(key => L[key] === next[key])) return;
      if (!L || L.dpr !== next.dpr || L.K !== next.K) spriteCache = new Map();
      L = next;
      const { W, H, dpr, sx, sy, K } = L;
      [fieldCv, fxCv].forEach((cv) => {
        const scale = cv === fxCv ? L.fxDpr : dpr;
        const width = Math.round(W * scale), height = Math.round(H * scale);
        if (cv.width !== width) cv.width = width;
        if (cv.height !== height) cv.height = height;
        cv.style.width = `${W}px`;
        cv.style.height = `${H}px`;
      });
      centers = home.plots.map((_, idx) => {
        const { col, row } = plotCell(idx);
        return { x: L.ox + (row - col) * sx, y: L.oy + (row + col + 1) * sy, z: row + col };
      });
      drawOrder = home.plots.map((_, i) => i).sort((a, b) => centers[a].z - centers[b].z || centers[a].x - centers[b].x);
      if (landscape) { bed = frontFence = null; landscape.resize(); worldDirty = true; }
      else buildBed();

      const T = gridPt(0, 0);
      place(houseEl, W * .27, L.oy + 14 * K, 106 * K);
      place(barnEl, W * .76, L.oy - 8 * K, 92 * K);
      if (L.painted) {
        stageEl.style.setProperty('--hm-landscape', `${L.dockTop + 8}px`);
        place(barnEl, W*.795, L.oy - 15*K, 82);
      }
      const front = L.oy + L.fieldH;
      heroHome = { x: W * .135, y: front + 21 * K };
      moveHero(heroHome.x, heroHome.y, true);
      place(kennelEl, W * .855, front - 5 * K, 70 * K);
      place(petEl, W * .69, front + 25 * K, 45 * K);
      const boardB = Math.min(L.dockTop - 6, front + 90 * K);
      place(boardEl, W * .46, boardB, 92 * K);
      boardEl.style.display = boardB - front > 64 ? '' : 'none';
      stageEl.style.setProperty('--hm-k', K.toFixed(3));
      stageEl.style.setProperty('--hm-sky', `${Math.round(T.y - 40 * K)}px`);
      renderDecos();
      initAmbient();
      invalidate();
    }

    function decoAnchor(id) {
      const { sx, sy, K, W } = L;
      const front = L.dockTop - 2;
      switch (id) {
        case 'sakura': return { x: W * 0.09, b: front, s: 40 };
        case 'fountain': return { x: W * 0.27, b: front, s: 34 };
        case 'lantern': return { x: W * 0.74, b: front, s: 28 };
        case 'tent': return { x: W * 0.91, b: front, s: 36 };
        case 'catree': return { x: L.ox + 3.7 * sx, b: L.oy + 5.2 * sy + 52 * K, s: 30 };
        case 'rainbow': return { x: L.ox, b: L.oy + 4 * K, s: 44 };
        default: return { x: W / 2, b: front, s: 30 };
      }
    }

    function renderDecos() {
      if (!L) return;
      decosEl.innerHTML = home.decos.map((id) => {
        const d = DECOS.find((x) => x.id === id);
        if (!d) return '';
        const a = decoAnchor(id);
        const s = a.s * L.K;
        return `<span class="hm-deco d-${id}" title="${d.name}" style="left:${Math.round(a.x - s / 2)}px;top:${Math.round(a.b - s)}px;font-size:${Math.round(s)}px">${d.icon}</span>`;
      }).join('');
    }

    function buildBed() {
      const { sx, sy, dpr, K } = L;
      const T = gridPt(0, 0);
      const R = gridPt(0, GRID_ROWS);
      const B = gridPt(GRID_COLS, GRID_ROWS);
      const Lf = gridPt(GRID_COLS, 0);
      const e = 9 * K;
      const Tp = { x: T.x, y: T.y - e * 0.56 };
      const Rp = { x: R.x + e, y: R.y };
      const Bp = { x: B.x, y: B.y + e * 0.56 };
      const Lp = { x: Lf.x - e, y: Lf.y };
      const x0 = Lp.x - 8;
      const y0 = Tp.y - 20 * K;
      const x1 = Rp.x + 8;
      const y1 = Bp.y + 12 * K;
      const mk = () => {
        const cv = document.createElement('canvas');
        cv.width = Math.ceil((x1 - x0) * dpr);
        cv.height = Math.ceil((y1 - y0) * dpr);
        const c = cv.getContext('2d');
        c.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
        return { cv, c };
      };
      const a = mk();
      const c = a.c;
      const poly = (pts) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); };
      c.save();
      c.shadowColor = 'rgba(40,70,20,0.35)';
      c.shadowBlur = 10 * K;
      c.shadowOffsetY = 4 * K;
      poly([Tp, Rp, Bp, Lp]);
      c.fillStyle = L.painted ? 'rgba(142,155,70,.12)' : '#8cc457';
      c.fill();
      c.restore();
      poly([Tp, Rp, Bp, Lp]);
      c.strokeStyle = L.painted ? 'transparent' : 'rgba(255,255,255,0.35)';
      c.lineWidth = 1.5;
      c.stroke();
      home.plots.forEach((p, idx) => {
        if (!p.unlocked) return;
        const ct = centers[idx];
        c.beginPath();
        c.moveTo(ct.x, ct.y - sy - 2); c.lineTo(ct.x + sx + 3, ct.y); c.lineTo(ct.x, ct.y + sy + 2); c.lineTo(ct.x - sx - 3, ct.y);
        c.closePath();
        c.fillStyle = '#dcc293';
        c.fill();
      });
      home.plots.forEach((p, idx) => {
        if (!p.unlocked) return;
        const ct = centers[idx];
        c.fillStyle = 'rgba(160,120,70,0.35)';
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          c.arc(ct.x + (i - 1) * sx * 0.5, ct.y + sy * 0.96 - Math.abs(i - 1) * sy * 0.45, 1.1, 0, Math.PI * 2);
          c.fill();
        }
      });
      const fenceEdge = (ctx, A, Bq, n) => {
        const pts = [];
        for (let i = 0; i <= n; i++) pts.push({ x: A.x + (Bq.x - A.x) * (i / n), y: A.y + (Bq.y - A.y) * (i / n) });
        const ph = 11 * K;
        [[-ph * 0.72, 2.2 * K], [-ph * 0.34, 2.2 * K]].forEach(([dy, wdt]) => {
          ctx.strokeStyle = '#6b4423';
          ctx.lineWidth = wdt + 1.6;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(A.x, A.y + dy); ctx.lineTo(Bq.x, Bq.y + dy); ctx.stroke();
          ctx.strokeStyle = '#c28a52';
          ctx.lineWidth = wdt;
          ctx.beginPath(); ctx.moveTo(A.x, A.y + dy); ctx.lineTo(Bq.x, Bq.y + dy); ctx.stroke();
        });
        pts.forEach((p) => {
          ctx.fillStyle = 'rgba(40,24,8,0.25)';
          ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, 3 * K, 1.3 * K, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#9b6636';
          rrect(ctx, p.x - 2.2 * K, p.y - ph, 4.4 * K, ph + 1, 1.4 * K);
          ctx.fill();
          ctx.strokeStyle = '#5e3a1c';
          ctx.lineWidth = 0.9;
          ctx.stroke();
          ctx.fillStyle = '#e0b07a';
          ctx.beginPath(); ctx.ellipse(p.x, p.y - ph + 0.6, 2.2 * K, 1 * K, 0, 0, Math.PI * 2); ctx.fill();
        });
      };
      if (!L.painted) {
        fenceEdge(c, Lp, Tp, GRID_COLS);
        fenceEdge(c, Tp, Rp, GRID_ROWS);
      }
      const f = mk();
      fenceEdge(f.c, Lp, Bp, GRID_ROWS);
      fenceEdge(f.c, Bp, Rp, GRID_COLS);
      bed = { cv: a.cv, x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
      frontFence = { cv: f.cv, x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }

    function getSprite(key, painter) {
      let s = spriteCache.get(key);
      if (!s) { s = painter(); spriteCache.set(key, s); }
      return s;
    }
    const tileSprite = (kind, tier, wet) => getSprite(`t|${kind}|${tier}|${wet ? 1 : 0}`, () => paintTile(kind, tier, wet, L.sx, L.sy, L.dpr));
    const CROP_SCALE = 1.2;
    const cropSprite = (crop, stage, gold) => getSprite(`c|${crop.id}|${stage}|${gold ? 1 : 0}`, () => paintCrop(crop, stage, gold, L.K * CROP_SCALE * L.dpr));
    const weedSprite = () => getSprite('weeds', () => paintWeeds(L.K * L.dpr));

    /* ---------- 农田绘制 ---------- */

    function plotState(p, now) {
      if (!p.cropId) return null;
      const crop = cropById(p.cropId);
      if (!crop) return null;
      const elapsed = now - p.plantedAt;
      const pct = clamp(elapsed / Math.max(1, p.growMs), 0, 1);
      const ready = elapsed >= p.growMs;
      const stage = ready ? 4 : pct < 0.15 ? 0 : pct < 0.45 ? 1 : pct < 0.78 ? 2 : 3;
      return { crop, elapsed, pct, ready, stage, remain: Math.max(0, p.growMs - elapsed) };
    }

    function nextUnlockIdx() { return home.plots.findIndex((p) => !p.unlocked); }

    function drawStar(c, x, y, r, col, alpha) {
      c.save();
      c.globalAlpha = alpha;
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(x, y - r);
      c.quadraticCurveTo(x, y, x + r, y);
      c.quadraticCurveTo(x, y, x, y + r);
      c.quadraticCurveTo(x, y, x - r, y);
      c.quadraticCurveTo(x, y, x, y - r);
      c.fill();
      c.restore();
    }

    function pill(c, x, y, text, bg, fg, fontPx) {
      c.font = `800 ${fontPx}px ${UI_FONT}`;
      const w = c.measureText(text).width + fontPx * 1.1;
      const h = fontPx + 6;
      rrect(c, x - w / 2, y - h / 2, w, h, h / 2);
      c.fillStyle = bg;
      c.fill();
      c.fillStyle = fg;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(text, x, y + 0.5);
      return w;
    }

    function drawField(t) {
      if (!L) return;
      const c = fctx;
      const { dpr, sx, sy, K } = L;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, L.W, L.H);
      if (!landscape && bed) c.drawImage(bed.cv, bed.x, bed.y, bed.w, bed.h);
      const now = Date.now();
      const nextIdx = nextUnlockIdx();
      const swayAmp = curWeather.id === 'breeze' ? 0.075 : curWeather.id === 'rain' ? 0.05 : 0.03;
      const overlays = [];
      for (let k = 0; k < drawOrder.length; k++) {
        const idx = drawOrder[k];
        const p = home.plots[idx];
        const ct = centers[idx];
        if (!p.unlocked) {
          const isNext = idx === nextIdx;
          if (!isNext && L.painted) continue;
          if (!landscape) {
            const ts = tileSprite(isNext ? 'next' : 'grass', 0, false);
            c.globalAlpha = isNext ? .82 : .47;
            c.drawImage(ts.cv, ct.x - ts.ax, ct.y - ts.ay, ts.w, ts.h);
            c.globalAlpha = 1;
          }
          if (isNext) {
            const reqLv = PLOT_UNLOCK_REQ_LVS[idx] || 1;
            const ok = home.level >= reqLv;
            overlays.push(() => pill(c, ct.x, ct.y, ok ? `+ ${PLOT_UNLOCK_COSTS[idx] || 120}` : `Lv.${reqLv}`, ok ? '#83502c' : '#486337cf', '#fff3d7', Math.max(8, 10 * K)));
          }
          continue;
        }
        const st = plotState(p, now);
        if (!landscape) {
          const ts = tileSprite('soil', p.soilTier || 0, !!(p.cropId && p.watered));
          c.drawImage(ts.cv, ct.x - ts.ax, ct.y - ts.ay, ts.w, ts.h);
        }
        if (toolMode === 'upgrade') {
          const tier = p.soilTier || 0;
          const nx = SOIL_TIERS[tier + 1];
          overlays.push(() => pill(c, ct.x, ct.y - sy * 0.2, nx ? `⬆${nx.name} 💰${SOIL_TIERS[tier].upgradeCost}` : '✨满级金土', nx ? 'rgba(48,26,8,0.82)' : 'rgba(176,122,20,0.9)', '#fff6d8', Math.max(7, 8 * K)));
        }
        if (!st) {
          if (toolMode === 'plant') {
            const a = landscape ? .82 : 0.35 + Math.sin(t * 3 + idx) * 0.18;
            c.save();
            c.globalAlpha = a;
            c.setLineDash([3, 3]);
            c.strokeStyle = '#fffbe8';
            c.lineWidth = 1.4;
            c.beginPath(); c.ellipse(ct.x, ct.y, sx * 0.36, sy * 0.36, 0, 0, Math.PI * 2); c.stroke();
            c.setLineDash([]);
            c.font = `900 ${Math.round(12 * K)}px ${UI_FONT}`;
            c.fillStyle = '#fffbe8';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.fillText('+', ct.x, ct.y);
            c.restore();
          }
          continue;
        }
        if (p.weed) {
          const ws = weedSprite();
          c.drawImage(ws, ct.x - 30 * K, ct.y - 15 * K, 60 * K, 30 * K);
        }
        if ((toolMode === 'fertNormal' || toolMode === 'fertGold') && !st.ready) {
          c.save();
          c.globalAlpha = 0.45 + Math.sin(t * 5) * 0.25;
          traceSoftDiamond(c, ct.x, ct.y, sx * 0.9, sy * 0.9, 5);
          c.strokeStyle = toolMode === 'fertGold' ? '#ffd23f' : '#7ef0a0';
          c.lineWidth = 2.4;
          c.stroke();
          c.restore();
        }
        const gold = st.ready && p.goldRolled && p.gold;
        const painted = st.ready && !gold && landscape?.maps[st.crop.id]?.image;
        const spr = painted || cropSprite(st.crop, st.stage, gold);
        const sc = landscape ? Math.min(1.5,sx/29) : K * CROP_SCALE;
        const sw = CROP_LW * sc;
        const sh = CROP_LH * sc;
        const sway = Math.sin(t * 1.7 + idx * 0.9) * swayAmp * (st.stage >= 2 ? 1 : 0.4);
        const bob = st.ready ? Math.abs(Math.sin(t * 2.6 + idx)) * 2.2 * K : 0;
        c.save();
        c.translate(ct.x, ct.y + sy * 0.12 - bob);
        c.transform(1, 0, sway, 1, 0, 0);
        if (painted) {
          const h = Math.min(1.42*sx,2*sy), w = h*spr.width/spr.height;
          c.drawImage(spr,-w/2,-h,w,h);
        } else c.drawImage(spr, -CROP_BX * sc, -CROP_BY * sc, sw, sh);
        c.restore();
        if (p.bug) {
          const bx = ct.x + Math.sin(t * 1.3 + idx) * 7 * K;
          const by = ct.y - 10 * K + Math.cos(t * 2.1 + idx) * 3 * K;
          emoji(c, '🐛', bx, by, 12 * K, false, Math.sin(t * 2 + idx) * 0.4);
        }
        if (st.ready) {
          const n = gold ? 4 : 2;
          for (let i = 0; i < n; i++) {
            const ph = t * 1.4 + idx * 1.7 + i * 2.1;
            const lifeT = (ph % 1.6) / 1.6;
            const ang = i * 2.3 + idx;
            const sxp = ct.x + Math.cos(ang) * sx * 0.5;
            const syp = ct.y - sy * 1.2 + Math.sin(ang) * sy * 0.9 - lifeT * 8 * K;
            drawStar(c, sxp, syp, (2.5 + Math.sin(lifeT * Math.PI) * 2.5) * K, gold ? '#ffe066' : '#ffffff', Math.sin(lifeT * Math.PI) * 0.95);
          }
        } else {
          const bw = sx * 0.84;
          const bh = Math.max(3.5, 4.2 * K);
          const by = ct.y + sy * 0.5;
          rrect(c, ct.x - bw / 2 - 1, by - 1, bw + 2, bh + 2, bh);
          c.fillStyle = 'rgba(38,22,8,0.62)';
          c.fill();
          rrect(c, ct.x - bw / 2, by, Math.max(bh, bw * st.pct), bh, bh / 2);
          c.fillStyle = st.pct > 0.78 ? '#ffd23f' : '#7ee36b';
          c.fill();
        }
        const issue = p.bug ? '🐛' : p.weed ? '🌿' : !st.ready && !p.watered ? '💧' : '';
        if (issue) {
          overlays.push(() => {
            const bx = ct.x + sx * 0.42;
            const by = ct.y - sy * (landscape ? 1.32 : 2.1) - Math.abs(Math.sin(t * 3 + idx)) * 2.5 * K;
            const r = 8.5 * K;
            c.fillStyle = 'rgba(40,24,8,0.2)';
            c.beginPath(); c.arc(bx + 0.8, by + 1.2, r, 0, Math.PI * 2); c.fill();
            c.fillStyle = '#fffdf6';
            c.beginPath(); c.arc(bx, by, r, 0, Math.PI * 2); c.fill();
            c.beginPath(); c.moveTo(bx - 3 * K, by + r - 1); c.lineTo(bx - 4.5 * K, by + r + 4 * K); c.lineTo(bx + 1 * K, by + r - 1); c.fill();
            c.strokeStyle = issue === '💧' ? '#5ab4e8' : '#e3a33d';
            c.lineWidth = 1.4;
            c.beginPath(); c.arc(bx, by, r, 0, Math.PI * 2); c.stroke();
            emoji(c, issue, bx, by + 0.5, 10 * K, false);
          });
        }
        if (idx === infoPlot && now < infoUntil) {
          overlays.push(() => {
            const txt = st.ready ? `${st.crop.icon} ${st.crop.name} · 可收获` : `${st.crop.icon} ${st.crop.name} · ${formatSec(st.remain)}${p.seasonsLeft > 1 ? ` · 余${p.seasonsLeft}季` : ''}`;
            pill(c, ct.x, ct.y - sy * 3.5, txt, 'rgba(36,22,10,0.86)', '#fff8e6', Math.max(8, 9 * K));
          });
        }
      }
      if (!landscape && frontFence) c.drawImage(frontFence.cv, frontFence.x, frontFence.y, frontFence.w, frontFence.h);
      overlays.forEach((fn) => fn());
    }

    /* ---------- 氛围特效（天气 / 夜晚 / 粒子） ---------- */

    const fx = { drops: [], splashes: [], flies: [], butterflies: [], petals: [], stars: [], motes: [], parts: [] };
    function initAmbient() {
      fxDirty = true;
      const { W, H, K } = L;
      const skyH = Math.max(80, L.oy - 30 * K);
      fx.drops = Array.from({ length: 70 }, () => ({ x: Math.random() * W * 1.2, y: Math.random() * H, v: 420 + Math.random() * 240, l: 8 + Math.random() * 9 }));
      fx.splashes = [];
      fx.stars = Array.from({ length: 26 }, () => ({ x: Math.random() * W, y: 60 + Math.random() * (skyH - 50), r: 0.6 + Math.random() * 1.3, ph: Math.random() * 6 }));
      const fieldBox = () => ({ x: L.ox - 5 * L.sx + Math.random() * 10 * L.sx, y: L.oy + Math.random() * L.fieldH });
      fx.flies = Array.from({ length: 12 }, () => { const p = fieldBox(); return { bx: p.x, by: p.y, ph: Math.random() * 10, sp: 0.4 + Math.random() * 0.6 }; });
      fx.butterflies = Array.from({ length: 4 }, (_, i) => { const p = fieldBox(); return { x: p.x, y: p.y - 20, tx: p.x, ty: p.y, ph: Math.random() * 6, col: ['#ffb3c7', '#ffe27a', '#b8e0ff', '#d9b8ff'][i] }; });
      fx.petals = Array.from({ length: 14 }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: 30 + Math.random() * 30, vy: 14 + Math.random() * 18, rot: Math.random() * 6 }));
      fx.motes = Array.from({ length: 14 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 6 + Math.random() * 10, ph: Math.random() * 6 }));
    }

    function spawnParticles(x, y, n, opt) {
      fxDirty = true;
      queueFrame();
      for (let i = 0; i < n; i++) {
        if (fx.parts.length > 160) fx.parts.shift();
        const a = (opt.spread != null ? -Math.PI / 2 + (Math.random() - 0.5) * opt.spread : Math.random() * Math.PI * 2);
        const sp = (opt.speed || 60) * (0.5 + Math.random() * 0.7);
        fx.parts.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: opt.g != null ? opt.g : 160,
          life: 0, max: (opt.life || 0.7) * (0.7 + Math.random() * 0.5), size: (opt.size || 2.4) * (0.6 + Math.random() * 0.7),
          col: Array.isArray(opt.col) ? opt.col[Math.floor(Math.random() * opt.col.length)] : opt.col, shape: opt.shape || 'dot', rot: Math.random() * 6,
        });
      }
    }

    function drawButterfly(c, b, t, K) {
      const flap = Math.abs(Math.sin(t * 13 + b.ph));
      c.save();
      c.translate(b.x, b.y);
      c.fillStyle = b.col;
      c.strokeStyle = 'rgba(80,50,60,0.6)';
      c.lineWidth = 0.7;
      [-1, 1].forEach((s) => {
        c.beginPath(); c.ellipse(s * (2 + 3 * flap) * K, -1.5 * K, (1 + 3.6 * flap) * K, 3.6 * K, s * 0.5, 0, Math.PI * 2); c.fill(); c.stroke();
        c.beginPath(); c.ellipse(s * (1.6 + 2 * flap) * K, 2.4 * K, (0.8 + 2.4 * flap) * K, 2.4 * K, -s * 0.4, 0, Math.PI * 2); c.fill(); c.stroke();
      });
      c.fillStyle = '#4a3040';
      c.beginPath(); c.ellipse(0, 0, 0.9 * K, 3.4 * K, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }

    function drawFx(t, dt) {
      if (!L) return;
      const c = xctx;
      const { fxDpr:dpr, W, H, K } = L;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, W, H);
      const night = phase.id === 'night';
      const w = curWeather.id;
      if ((night || phase.id === 'dusk') && w !== 'rain') {
        fx.stars.forEach((s) => {
          const a = (night ? 0.8 : 0.35) * (0.55 + 0.45 * Math.sin(t * 2 + s.ph));
          c.globalAlpha = a;
          c.fillStyle = '#fffbe0';
          c.beginPath(); c.arc(s.x, s.y, s.r, 0, Math.PI * 2); c.fill();
        });
        c.globalAlpha = 1;
      }
      if (w === 'rain') {
        c.strokeStyle = 'rgba(220,236,255,0.6)';
        c.lineWidth = 1.1;
        c.beginPath();
        fx.drops.forEach((d) => {
          d.y += d.v * dt;
          d.x -= d.v * dt * 0.16;
          if (d.y > H) {
            if (fx.splashes.length < 30 && Math.random() < 0.5) fx.splashes.push({ x: d.x, y: L.oy + Math.random() * (H - L.oy - 40), age: 0 });
            d.y = -20 - Math.random() * 60;
            d.x = Math.random() * W * 1.2;
          }
          c.moveTo(d.x, d.y);
          c.lineTo(d.x + d.l * 0.16, d.y - d.l);
        });
        c.stroke();
        c.strokeStyle = 'rgba(230,244,255,0.75)';
        c.lineWidth = 0.9;
        fx.splashes = fx.splashes.filter((s) => {
          s.age += dt;
          if (s.age > 0.38) return false;
          c.globalAlpha = 1 - s.age / 0.38;
          c.beginPath(); c.ellipse(s.x, s.y, (1 + s.age * 18) * K, (0.5 + s.age * 7) * K, 0, 0, Math.PI * 2); c.stroke();
          return true;
        });
        c.globalAlpha = 1;
      }
      if (!night && (w === 'breeze' || w === 'sunny' || w === 'rainbow')) {
        const n = w === 'breeze' ? 4 : 2;
        for (let i = 0; i < n; i++) {
          const b = fx.butterflies[i];
          if (Math.hypot(b.tx - b.x, b.ty - b.y) < 6) {
            b.tx = L.ox - 5 * L.sx + Math.random() * 10 * L.sx;
            b.ty = L.oy - 30 * K + Math.random() * (L.fieldH + 30 * K);
          }
          b.x += (b.tx - b.x) * dt * 0.8 + Math.sin(t * 3 + b.ph) * 0.6;
          b.y += (b.ty - b.y) * dt * 0.8 + Math.cos(t * 4 + b.ph) * 0.5;
          drawButterfly(c, b, t, K);
        }
      }
      if (w === 'breeze') {
        c.fillStyle = 'rgba(255,190,214,0.85)';
        fx.petals.forEach((p) => {
          p.x += p.vx * dt; p.y += p.vy * dt + Math.sin(t * 2 + p.rot) * 0.4; p.rot += dt * 2;
          if (p.x > W + 10 || p.y > H) { p.x = -10; p.y = Math.random() * H * 0.7; }
          c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
          c.beginPath(); c.ellipse(0, 0, 3 * K, 1.6 * K, 0, 0, Math.PI * 2); c.fill();
          c.restore();
        });
      }
      if (!night && (w === 'sunny' || w === 'rainbow')) {
        fx.motes.forEach((m) => {
          m.y -= m.v * dt; m.x += Math.sin(t + m.ph) * 0.2;
          if (m.y < 40) { m.y = H - 60; m.x = Math.random() * W; }
          c.globalAlpha = 0.35 + 0.25 * Math.sin(t * 2 + m.ph);
          c.fillStyle = '#fffbe0';
          c.beginPath(); c.arc(m.x, m.y, 1.3 * K, 0, Math.PI * 2); c.fill();
        });
        c.globalAlpha = 1;
      }
      if (night) {
        fx.flies.forEach((f) => {
          const x = f.bx + Math.sin(t * f.sp + f.ph) * 22 * K;
          const y = f.by + Math.cos(t * f.sp * 1.3 + f.ph) * 12 * K - 10 * K;
          const a = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.7 + f.ph));
          c.globalAlpha = a * 0.35;
          c.fillStyle = '#e9ff8a';
          c.beginPath(); c.arc(x, y, 5 * K, 0, Math.PI * 2); c.fill();
          c.globalAlpha = a;
          c.fillStyle = '#fbffd0';
          c.beginPath(); c.arc(x, y, 1.6 * K, 0, Math.PI * 2); c.fill();
        });
        c.globalAlpha = 1;
      }
      if (fx.parts.length) {
        fx.parts = fx.parts.filter((p) => {
          p.life += dt;
          if (p.life >= p.max) return false;
          p.vy += p.g * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += dt * 6;
          const a = 1 - p.life / p.max;
          c.globalAlpha = a;
          if (p.shape === 'star') drawStar(c, p.x, p.y, p.size * 1.6, p.col, a);
          else if (p.shape === 'confetti') {
            c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col; c.fillRect(-p.size, -p.size * 0.5, p.size * 2, p.size); c.restore();
          } else if (p.shape === 'drop') {
            c.fillStyle = p.col; c.beginPath(); c.ellipse(p.x, p.y, p.size * 0.7, p.size * 1.2, 0, 0, Math.PI * 2); c.fill();
          } else {
            c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.size, 0, Math.PI * 2); c.fill();
          }
          return true;
        });
        c.globalAlpha = 1;
      }
    }

    // Keep the existing canvas as a projected layer for crops, labels and taps.
    // Neither the world nor the camera owns a copy of the farm save.
    function stopView(failed = false, suspend = false) {
      if (suspend) pose = landscape?.pose() || pose;
      else { wants3D = false; pose = null; }
      pendingView?.abort();
      pendingView = landscape = ptr = null;
      stageEl.classList.remove('hm-orbit');
      kennelEl.hidden = false;
      kennelEl.style.height = '';
      fingers.clear();
      viewBtn.textContent = '3D';
      viewBtn.setAttribute('aria-pressed', 'false');
      if (destroyed || suspend) return;
      layout(true);
      if (failed) showToast('三维场景不可用，已恢复 2D 农场');
    }

    viewBtn.onclick = () => {
      if (wants3D) return stopView();
      wants3D = true;
      startView();
    };
    async function startView(resume = false) {
      if (destroyed || pendingView || document.hidden) return;
      const job = pendingView = new AbortController();
      const canvas = document.createElement('canvas');
      canvas.className = 'hm-world';
      const failed = () => { if (pendingView === job) stopView(true); };
      viewBtn.textContent = '取消';
      try {
        const { farm } = await root.loadVisual('farm');
        if (job.signal.aborted || document.hidden) return;
        const world = await farm(canvas, job.signal, failed, PLOT_LAYOUT, invalidate, pose);
        if (job.signal.aborted) return;
        landscape = world;
        stageEl.classList.add('hm-orbit');
        job.signal.addEventListener('abort', () => canvas.remove(), { once:true });
        stageEl.insertBefore(canvas, viewBtn);
        ptr = null;
        viewBtn.textContent = '2D';
        viewBtn.setAttribute('aria-pressed','true');
        plotsDirty = true;
        layout(true);
        if (!resume) showToast('拖动草地旋转 · 双指缩放 · 划过田地连种');
      } catch { failed(); }
    };

    function syncPlots() {
      const now = Date.now(), next = nextUnlockIdx();
      landscape.update(home.plots.map((p, i) => {
        if (!p.unlocked) return i === next ? {next:true} : null;
        const st = plotState(p, now);
        const art = st?.ready && !p.gold && ['carrot','cabbage'].includes(p.cropId) ? p.cropId : null;
        return {tier:p.soilTier || 0, wet:!!(p.cropId && p.watered), art};
      }), phase.id === 'night' ? .95 : curWeather.id === 'rain' ? 1.2 : 1.83);
    }
    function drawWorld(ts) {
      if (plotsDirty) { syncPlots(); plotsDirty = false; }
      const projection = landscape.render(L.W,L.H,L.dockTop,ts);
      if (!projection) return;
      fieldDirty = true;
      centers = projection.centers;
      drawOrder.sort((a,b) => centers[b].z - centers[a].z);
      L.sx = projection.unit * .81;
      L.sy = projection.sy;
      const {kennel,pet,unit} = projection;
      const size = Math.max(36,unit*1.32);
      place(kennelEl,kennel.x,kennel.y+size*.5,size);
      kennelEl.style.height = size+'px';
      kennelEl.hidden = kennel.y < 112 || kennel.y > L.dockTop;
      const visible = pet.y > 158 && pet.y < L.dockTop-10 && pet.x > 24 && pet.x < L.W-24;
      place(petEl,visible ? pet.x : L.W*.76,visible ? pet.y : L.dockTop-18,clamp(unit*1.1,36,58));
      const {x,y} = projection.barn;
      const safe = y > 150 && y < L.dockTop - 8 && x > 42 && x < L.W-42;
      place(barnEl,safe ? x : L.W-52,safe ? y : 158,82);
    }

    function invalidate(layer) {
      if (layer === 'world') worldDirty = true;
      else fieldDirty = true;
      queueFrame();
    }
    function queueFrame() {
      if (!destroyed && !rafId && !document.hidden) rafId = root.requestAnimationFrame(frame);
    }
    function frame(ts) {
      rafId = 0;
      if (destroyed || document.hidden || !L || !stageEl.clientWidth || !stageEl.clientHeight) return;
      if (ts - lastFrameTs < 1000/(landscape?.fps || 30) - 1 && lastFrameTs) { rafId = root.requestAnimationFrame(frame); return; }
      const dt = Math.min(.1, lastFrameTs ? (ts - lastFrameTs) / 1000 : .016);
      lastFrameTs = ts;
      if (landscape && (worldDirty || plotsDirty)) {
        worldDirty = false;
        try { drawWorld(ts); } catch { stopView(true); return; }
      }
      if (fieldDirty) { fieldDirty = false; drawField(ts/1000); }
      if (activeDrawer || modalOpen) return;
      if (fxDirty || fx.parts.length || curWeather.id === 'rain') {
        fxDirty = false;
        drawFx(ts/1000, dt);
        if (fx.parts.length || curWeather.id === 'rain') queueFrame();
      }
    }
    function visibility() {
      ptr = null;
      fingers.clear();
      if (document.hidden) {
        root.cancelAnimationFrame(rafId);
        root.cancelAnimationFrame(roTimer);
        rafId = roTimer = lastFrameTs = 0;
        if (pendingView) stopView(false, true);
      } else if (wants3D) startView(true);
      else { layout(); invalidate(); }
    }

    /* ---------- 浮动反馈（飘字 / 飞入仓库） ---------- */

    function floatText(x, y, html, cls) {
      const el = document.createElement('div');
      el.className = `hm-float ${cls || ''}`;
      el.style.left = `${Math.round(x)}px`;
      el.style.top = `${Math.round(y)}px`;
      el.innerHTML = html;
      fxLayer.appendChild(el);
      later(() => el.remove(), 1300);
    }

    function bump(el) {
      if (!el) return;
      el.classList.remove('hm-bump');
      void el.offsetWidth;
      el.classList.add('hm-bump');
    }

    function centerOf(el) {
      const r = el.getBoundingClientRect();
      const s = stageEl.getBoundingClientRect();
      return { x: r.left + r.width / 2 - s.left, y: r.top + r.height / 2 - s.top };
    }

    function flyTo(x, y, html, targetEl, delay) {
      if (!targetEl || typeof document.createElement('div').animate !== 'function') { bump(targetEl); return; }
      const to = centerOf(targetEl);
      const el = document.createElement('div');
      el.className = 'hm-fly';
      el.innerHTML = html;
      el.style.left = `${Math.round(x)}px`;
      el.style.top = `${Math.round(y)}px`;
      fxLayer.appendChild(el);
      const dx = to.x - x;
      const dy = to.y - y;
      const anim = el.animate([
        { transform: 'translate(0,0) scale(0.5)', opacity: 0 },
        { transform: `translate(${dx * 0.12}px, ${-34}px) scale(1.2)`, opacity: 1, offset: 0.28 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.5)`, opacity: 0.85 },
      ], { duration: 760, delay: delay || 0, easing: 'cubic-bezier(.45,0,.7,1)', fill: 'both' });
      anim.onfinish = () => { el.remove(); if (!destroyed) bump(targetEl); };
    }

    /* ---------- 主角 & 萌宠 ---------- */

    function moveHero(x, bottom, instant) {
      if (!L) return;
      const w = 62 * L.K;
      const prevX = parseFloat(heroEl.style.left) || 0;
      if (instant) heroEl.classList.add('no-anim');
      heroEl.style.width = `${Math.round(w)}px`;
      heroEl.style.left = `${Math.round(x - w / 2)}px`;
      heroEl.style.top = `${Math.round(bottom - w * 1.05)}px`;
      if (!instant) toggleCls(heroEl, 'flip', x - w / 2 < prevX - 2);
      if (instant) { void heroEl.offsetWidth; heroEl.classList.remove('no-anim'); }
    }

    function heroAct(idx, emote) {
      if (!L) return;
      const ct = centers[idx];
      const offset = landscape ? (ct.x < L.W/2 ? 1 : -1)*L.sx*1.1 : -L.sx*.35;
      moveHero(ct.x + offset, ct.y + L.sy * 1.15 + 8 * L.K);
      heroEmote.textContent = emote || '';
      toggleCls(heroEl, 'acting', !!emote);
      if (heroReturnTimer) { clearTimeout(heroReturnTimer); timers.delete(heroReturnTimer); }
      heroReturnTimer = later(() => {
        toggleCls(heroEl, 'acting', false);
        moveHero(heroHome.x, heroHome.y);
        later(() => toggleCls(heroEl, 'flip', false), 520);
      }, 3200);
    }

    function renderActors() {
      const src = getAvatarSrc(home.farmerStyle);
      const av = $('#hmProfileAv');
      if (av && av.getAttribute('src') !== src) av.setAttribute('src', src);
      if (heroImg.getAttribute('src') !== src) heroImg.setAttribute('src', src);
      const bonus = getPetBonus(home);
      const D = root.SeleneDrops;
      if (bonus.pet && D) {
        let uri = '';
        try { uri = D.petDataUri(bonus.pet); } catch { uri = ''; }
        if (petImg.getAttribute('src') !== uri) petImg.setAttribute('src', uri);
        petEl.style.visibility = '';
        petEl.title = `${bonus.label} · 亲密 Lv.${home.petCare.bondLv}`;
        setText('hmPetLv', `Lv.${home.petCare.bondLv}`);
      } else {
        petEl.style.visibility = 'hidden';
      }
      renderDecos();
    }

    /* ---------- 种子栏 & 工具 ---------- */

    function formatSec(ms) {
      const s = Math.max(0, Math.ceil(ms / 1000));
      if (s < 60) return `${s}秒`;
      if (s < 3600) return `${Math.floor(s / 60)}分${String(s % 60).padStart(2, '0')}秒`;
      return `${Math.floor(s / 3600)}时${Math.floor((s % 3600) / 60)}分`;
    }
    function formatGrowDur(sec) {
      const m = Math.round(sec / 60);
      return m >= 60 ? `${(m / 60).toFixed(m % 60 === 0 ? 0 : 1)}时` : `${m}分`;
    }

    let seedScroll = 0;
    function renderSeedBar() {
      seedScroll = seedBarEl.scrollLeft || seedScroll;
      const seeds = [...CROPS].sort((a,b)=>a.reqLv-b.reqLv);
      seedBarEl.innerHTML = seeds.map((c) => {
        const locked = home.level < c.reqLv;
        const active = selectedCropId === c.id && toolMode === 'plant';
        const first = !(home.codex[c.id]?.n > 0) && !locked;
        return `
          <button type="button" class="hm-seed ${active ? 'active' : ''} ${locked ? 'locked' : ''}" data-crop="${c.id}" title="${c.name}">
            <span class="hm-seed-ic">${locked ? '🔒' : c.icon}</span>
            <span class="hm-seed-name">${c.name}</span>
            <small>${locked ? `Lv.${c.reqLv}解锁` : `💰${c.cost} · ${formatGrowDur(c.growSec)} · ${c.portions}份`}</small>
            ${c.seasons > 1 && !locked ? `<i class="hm-seed-tag">${c.seasons}季</i>` : first ? '<i class="hm-seed-tag new">新</i>' : ''}
          </button>
        `;
      }).join('');
      seedBarEl.scrollLeft = seedScroll;
    }

    seedBarEl.addEventListener('scroll', () => { seedScroll = seedBarEl.scrollLeft; }, { passive: true });
    seedBarEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-crop]');
      if (!b) return;
      selectSeed(b.dataset.crop);
    });

    function selectSeed(id) {
      const c = cropById(id);
      if (!c) return;
      if (home.level < c.reqLv) return showToast(`🔒 农场升到 Lv.${c.reqLv} 解锁「${c.name}」！`);
      toolMode = 'plant';
      selectedCropId = id;
      home.lastSeed = id;
      updateToolButtons();
      renderSeedBar();
      showToast(`${c.icon} 已选「${c.name}」：点空地播种，按住滑动可连种`, { quiet: true });
    }

    function setTool(mode) {
      toolMode = toolMode === mode ? 'plant' : mode;
      updateToolButtons();
      renderSeedBar();
    }

    function updateToolButtons() {
      invalidate();
      toggleCls(fertNBtn, 'active', toolMode === 'fertNormal');
      toggleCls(fertGBtn, 'active', toolMode === 'fertGold');
      toggleCls(upBtn, 'active', toolMode === 'upgrade');
      const hints = {
        fertNormal: `🧪 化肥模式：点生长中的作物，剩余时间减半（剩 ${home.fertNormal || 0} 袋）`,
        fertGold: `⚡ 金肥模式：点作物瞬间成熟 + 更易金色变异（剩 ${home.fertGold || 0} 袋）`,
        upgrade: '⛏️ 升土模式：点已开垦土地升级 红土 → 黑土 → 金土',
      };
      const on = toolMode !== 'plant';
      toggleCls(modeHintEl, 'show', on);
      if (on) modeHintEl.innerHTML = `<span>${hints[toolMode]}</span><button type="button" class="hm-btn soft sm" data-exit-mode>退出</button>`;
    }

    modeHintEl.addEventListener('click', (e) => { if (e.target.closest('[data-exit-mode]')) setTool(toolMode); });

    /* ---------- 每日任务 / 签到 ---------- */

    function ensureDaily() {
      const today = dayKey();
      if (home.daily && home.daily.day === today && Array.isArray(home.daily.tasks)) return;
      const pool = TASK_POOL.filter((tk) => tk.type !== 'plant' && tk.type !== 'harvest');
      const picks = [TASK_POOL[0], TASK_POOL[1]];
      while (picks.length < 4 && pool.length) picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      const lv = home.level;
      home.daily = {
        day: today,
        chest: false,
        tasks: picks.map((tk) => {
          const need = Math.round(randInt(tk.min, tk.max) * (tk.max > 3 ? 1 + Math.min(1, lv / 30) : 1));
          return { type: tk.type, need, prog: 0, claimed: false, coins: 20 + lv * 6 + need * 3, xp: 10 + lv * 3, gems: Math.random() < 0.35 ? 1 : 0 };
        }),
      };
      saveHome(home);
    }

    function bumpTask(type, n) {
      ensureDaily();
      home.daily.tasks.forEach((tk) => {
        if (tk.type !== type || tk.claimed || tk.prog >= tk.need) return;
        tk.prog = Math.min(tk.need, tk.prog + (n || 1));
        if (tk.prog >= tk.need) {
          const def = TASK_POOL.find((x) => x.type === type);
          later(() => showToast(`✅ 每日任务完成：${def ? def.name : ''}，去「📋任务」领奖`), 900);
        }
      });
    }

    function signinState() {
      const today = dayKey();
      const yest = dayKey(Date.now() - 86400000);
      const si = home.signin;
      const claimedToday = si.lastDay === today;
      let streak = si.streak || 0;
      if (!claimedToday && si.lastDay !== yest) streak = 0;
      if (!claimedToday && streak >= 7) streak = 0;
      const dayIdx = claimedToday ? Math.max(0, (streak - 1) % 7) : streak % 7;
      return { claimedToday, streak, dayIdx };
    }

    function grantReward(r, fromEl) {
      if (r.coins) home.coins += r.coins;
      if (r.gems) home.gems = (home.gems || 0) + r.gems;
      if (r.fert) home.fertNormal = (home.fertNormal || 0) + r.fert;
      if (r.fertGold) home.fertGold = (home.fertGold || 0) + r.fertGold;
      let lv = 0;
      if (r.xp) lv = addFarmXp(home, r.xp);
      if (r.box && root.SeleneDrops && typeof root.SeleneDrops.grantBox === 'function') {
        try { root.SeleneDrops.grantBox(r.box); } catch {}
      }
      if (fromEl) {
        const p = centerOf(fromEl);
        if (r.coins) for (let i = 0; i < 4; i++) flyTo(p.x, p.y, '💰', coinPill, i * 70);
        if (r.gems) flyTo(p.x, p.y, '💎', gemPill, 120);
      }
      return lv;
    }

    function claimSignin(fromEl) {
      const st = signinState();
      if (st.claimedToday) return;
      const r = SIGNIN_REWARDS[st.dayIdx];
      home.signin = { lastDay: dayKey(), streak: st.streak + 1 };
      const lv = grantReward(r, fromEl);
      persist();
      showToast(`📅 签到成功！第 ${st.dayIdx + 1} 天奖励：${rewardChips(r).join(' ')}`);
      if (lv) onLevelUp(lv);
    }

    /* ---------- 图鉴 ---------- */

    function recordCodex(crop, qty, isGold) {
      const e = home.codex[crop.id] || { n: 0, g: 0, m: 0 };
      const msgs = [];
      const r = { coins: 0, gems: 0 };
      if (!e.n) { r.coins += crop.sell; r.gems += 1; msgs.push(`📖 新图鉴「${crop.name}」首次收获：💰${crop.sell} 💎1`); }
      e.n += qty;
      if (isGold) {
        if (!e.g) { r.gems += 1; msgs.push(`✨ 首个金色${crop.name}：💎1`); }
        e.g += qty;
      }
      if (e.n >= 10 && !e.m) { e.m = 1; r.gems += 2; r.coins += crop.sell * 3; msgs.push(`🏅 「${crop.name}」熟练种植达成：💰${crop.sell * 3} 💎2`); }
      home.codex[crop.id] = e;
      if (r.coins) home.coins += r.coins;
      if (r.gems) home.gems = (home.gems || 0) + r.gems;
      return msgs;
    }

    /* ---------- 核心操作 ---------- */

    function goldChance(p) {
      const soil = SOIL_TIERS[p.soilTier || 0] || SOIL_TIERS[0];
      return Math.min(0.65, (soil.goldBonus + (p.fertilized ? 0.14 : 0)) * curWeather.goldMult);
    }

    function clearPlot(p) {
      Object.assign(p, { cropId: null, plantedAt: 0, growMs: 0, seasonsLeft: 0, watered: false, weed: false, bug: false, fertilized: false, gold: false, goldRolled: false });
    }

    const pendingMsgs = [];
    function harvestPlot(idx, delay) {
      const p = home.plots[idx];
      const crop = cropById(p.cropId);
      if (!crop) return null;
      const pest = !!(p.bug || p.weed);
      let extra = p.soilTier >= 2 && Math.random() < (p.soilTier === 3 ? 0.65 : 0.35) ? 1 : 0;
      if (pest) extra = 0;
      const gross = crop.portions + extra;
      const incident = root.SeleneFarmActivities.harvestIncident(home.level, p, gross);
      const qty = gross - (incident?.loss || 0);
      if (incident) pendingMsgs.push(`${crop.icon} ${incident.cause} · 损失 ${incident.loss} 份，实收 ${qty} 份`);
      const isGold = !pest && (p.goldRolled ? !!p.gold : Math.random() < goldChance(p));
      if (isGold) home.goldBag[crop.id] = (home.goldBag[crop.id] || 0) + qty;
      else home.bag[crop.id] = (home.bag[crop.id] || 0) + qty;
      let xpGain = crop.xp * qty;
      if (pest) xpGain = Math.round(xpGain * 0.7);
      home.harvestTotal += qty;
      pendingMsgs.push(...recordCodex(crop, qty, isGold));
      const lv = addFarmXp(home, xpGain);
      bumpTask('harvest', qty);

      const ct = centers[idx];
      const top = ct.y - L.sy * 1.6;
      later(() => {
        floatText(ct.x, top - 10 * L.K, `⭐ +${xpGain}`, 'xp');
        if (qty > 1) floatText(ct.x + 18 * L.K, top + 6 * L.K, `×${qty}`, 'qty');
        spawnParticles(ct.x, ct.y - L.sy * 0.6, 8, { col: ['#8fd35a', '#c9a06a', '#ffe28a'], speed: 70, spread: 2.4, life: 0.6 });
        if (isGold) spawnParticles(ct.x, top, 10, { col: '#ffd84a', shape: 'star', speed: 80, g: 40, life: 0.9, size: 2.4 });
        for (let i = 0; i < Math.min(qty, 2); i++) flyTo(ct.x, top, `${isGold ? '<i class="g">✨</i>' : ''}${crop.icon}`, barnEl, i * 90);
      }, delay || 0);

      const left = (Number(p.seasonsLeft) || 1) - 1;
      if (left > 0) {
        const bonus = getPetBonus(home);
        Object.assign(p, {
          seasonsLeft: left, plantedAt: Date.now(),
          growMs: Math.max(6000, Math.round(crop.growSec * 850 * bonus.speedMult * curWeather.speedMult)),
          watered: curWeather.autoWater, weed: false, bug: false, fertilized: false, gold: false, goldRolled: false,
        });
      } else {
        clearPlot(p);
      }
      return { qty, xpGain, gold: isGold, lv, regrow: left > 0, crop, pest };
    }

    function careOnce(p, now) {
      let coins = 0;
      let msg = '';
      let emote = '💧';
      if (p.bug) { p.bug = false; coins = 6; msg = '🐛 捉虫成功！💰+6'; emote = '🐛'; }
      else if (p.weed) { p.weed = false; coins = 5; msg = '🌿 除草成功！💰+5'; emote = '✂️'; }
      else { p.watered = true; msg = '💧 浇水成功！剩余时间 -35%'; }
      const elapsed = now - p.plantedAt;
      if (elapsed < p.growMs) {
        const rem = p.growMs - elapsed;
        p.growMs = elapsed + Math.max(2000, Math.round(rem * 0.65));
      }
      home.coins += coins;
      const lv = addFarmXp(home, emote === '💧' ? 3 : 4);
      bumpTask('care', 1);
      return { coins, msg, emote, lv };
    }

    function onLevelUp(levels) {
      const lv = home.level;
      const from = lv - levels;
      const newCrops = CROPS.filter((c) => c.reqLv > from && c.reqLv <= lv);
      const newPlots = PLOT_UNLOCK_REQ_LVS.filter((r, i) => r > from && r <= lv && !home.plots[i].unlocked).length;
      let coins = 0;
      for (let l = from + 1; l <= lv; l++) coins += l * 30;
      renderSeedBar();
      spawnConfetti();
      bump($('#hmLv'));
      queueModal(`
        <div class="hm-lvup">
          <div class="hm-lvup-ribbon">升级啦！</div>
          <div class="hm-lvup-num"><small>Lv.</small>${lv}</div>
          <div class="hm-lvup-title">${farmTitle(lv)}</div>
          <div class="hm-chips">${rewardChips({ coins, gems: levels, fert: levels }).map((x) => `<span class="hm-chip">${x}</span>`).join('')}</div>
          ${newCrops.length ? `<div class="hm-lvup-unlock"><b>解锁新种子</b><div>${newCrops.map((c) => `<span class="hm-unlock-card"><i>${c.icon}</i>${c.name}</span>`).join('')}</div></div>` : ''}
          ${newPlots ? `<div class="hm-lvup-tip">🪵 有 ${newPlots} 块新农田可以扩建啦！</div>` : ''}
          <button type="button" class="hm-btn big" data-close-modal>太棒了！</button>
        </div>
      `);
    }

    function spawnConfetti() {
      if (!L) return;
      for (let i = 0; i < 4; i++) {
        spawnParticles(L.W * (0.2 + i * 0.2), L.H * 0.3, 14, { col: ['#ff6b8b', '#ffd23f', '#6ee7b7', '#7dd3fc', '#c4b5fd'], shape: 'confetti', speed: 220, spread: 2.2, g: 260, life: 1.6, size: 3 });
      }
    }

    function flushMsgs(levels) {
      if (pendingMsgs.length) {
        const msgs = pendingMsgs.splice(0);
        msgs.forEach((m, i) => later(() => showToast(m), 400 + i * 1500));
      }
      if (levels) onLevelUp(levels);
    }

    function onPlotTap(idx, swipe) {
      const p = home.plots[idx];
      const now = Date.now();
      const q = swipe ? { quiet: true } : undefined;
      if (!p.unlocked) {
        if (swipe) return;
        const nx = nextUnlockIdx();
        if (idx !== nx) return showToast('🪵 先把带木牌的那块地扩建好，再往外开垦哦');
        const reqLv = PLOT_UNLOCK_REQ_LVS[idx] || 1;
        if (home.level < reqLv) return showToast(`🔒 扩建这块农田需要农场 Lv.${reqLv}（当前 Lv.${home.level}）`);
        const cost = PLOT_UNLOCK_COSTS[idx] || 120;
        if (home.coins < cost) return showToast(`金币不够哦，扩建需要 💰${cost}`);
        home.coins -= cost;
        p.unlocked = true;
        p.soilTier = 0;
        if (!landscape) buildBed();
        const ct = centers[idx];
        spawnParticles(ct.x, ct.y, 18, { col: ['#c9a06a', '#a87444', '#e9d3a8'], speed: 90, spread: 3, g: 120, life: 0.8, size: 3 });
        floatText(ct.x, ct.y - 20 * L.K, '🎉 新农田', 'gold');
        heroAct(idx, '⛏️');
        persist();
        return showToast(`🎉 扩建成功！现在共有 ${home.plots.filter((x) => x.unlocked).length} 块农田`);
      }
      if (toolMode === 'upgrade') {
        if (swipe) return;
        const tier = p.soilTier || 0;
        const nx = SOIL_TIERS[tier + 1];
        if (!nx) return showToast('这块地已经是顶级金土地啦！');
        const cost = SOIL_TIERS[tier].upgradeCost;
        if (home.coins < cost) return showToast(`升级「${nx.name}」需要 💰${cost}`);
        home.coins -= cost;
        p.soilTier = tier + 1;
        const ct = centers[idx];
        spawnParticles(ct.x, ct.y, 14, { col: tier + 1 === 3 ? '#ffd84a' : ['#fff4d0', '#e8b27a'], shape: 'star', speed: 70, g: 30, life: 0.9 });
        heroAct(idx, '⛏️');
        persist();
        return showToast(`✨ 升级为「${nx.name}」！产量与金色变异率提升`);
      }
      const st = plotState(p, now);
      if ((toolMode === 'fertNormal' || toolMode === 'fertGold') && st) {
        if (st.ready) return showToast('这块已经熟啦，直接收获吧！', q);
        const ct = centers[idx];
        if (toolMode === 'fertNormal') {
          if ((home.fertNormal || 0) <= 0) return showToast('普通化肥用完啦，去商店或交订单获得！');
          home.fertNormal -= 1;
          p.growMs = st.elapsed + Math.max(1500, Math.round(st.remain * 0.5));
          showToast('🧪 施肥成功！剩余生长时间减半', q);
        } else {
          if ((home.fertGold || 0) <= 0) return showToast('极速金肥用完啦，去商店补充吧！');
          home.fertGold -= 1;
          p.growMs = st.elapsed;
          showToast('⚡ 极速金肥生效！作物瞬间熟透', q);
        }
        p.fertilized = true;
        bumpTask('fert', 1);
        spawnParticles(ct.x, ct.y - L.sy, 12, { col: toolMode === 'fertGold' ? '#ffd84a' : '#7ef0a0', shape: 'star', speed: 60, g: 20, life: 0.8 });
        heroAct(idx, toolMode === 'fertGold' ? '⚡' : '🧪');
        checkRipen(Date.now(), true);
        persist();
        updateToolButtons();
        return;
      }
      if (!st) {
        if (toolMode !== 'plant') return;
        const crop = cropById(selectedCropId) || CROPS[0];
        if (home.level < crop.reqLv) return showToast(`需要 Lv.${crop.reqLv} 解锁「${crop.name}」`);
        if (home.coins < crop.cost) return showToast(`金币不足，种「${crop.name}」需要 💰${crop.cost}`);
        const bonus = getPetBonus(home);
        home.coins -= crop.cost;
        Object.assign(p, {
          cropId: crop.id, plantedAt: now,
          growMs: Math.max(6000, Math.round(crop.growSec * 1000 * bonus.speedMult * curWeather.speedMult)),
          seasonsLeft: crop.seasons || 1, watered: curWeather.autoWater,
          weed: Math.random() < (curWeather.id === 'rain' ? 0.18 : 0.1),
          bug: Math.random() < (curWeather.id === 'breeze' ? 0.18 : 0.1),
          fertilized: false, gold: false, goldRolled: false,
        });
        bumpTask('plant', 1);
        const ct = centers[idx];
        spawnParticles(ct.x, ct.y - 2, 8, { col: ['#a87444', '#c9a06a'], speed: 50, spread: 2.6, g: 160, life: 0.5 });
        floatText(ct.x, ct.y - 14 * L.K, `-💰${crop.cost}`, 'cost');
        heroAct(idx, '🌱');
        persist();
        if (!swipe) showToast(`🌱 种下 ${crop.icon}${crop.name}${crop.seasons > 1 ? `（可收 ${crop.seasons} 季）` : ''} · 每季 ${crop.portions} 份`, { quiet: true });
        return;
      }
      if (st.ready) {
        if ((p.bug || p.weed) && !swipe) {
          const r = careOnce(p, now);
          const ct = centers[idx];
          spawnParticles(ct.x, ct.y - L.sy, 8, { col: '#8fd35a', speed: 60, life: 0.5 });
          heroAct(idx, r.emote);
          persist();
          showToast(`${r.msg} · 再点一次收获`);
          if (r.lv) onLevelUp(r.lv);
          return;
        }
        const res = harvestPlot(idx);
        heroAct(idx, '🧺');
        persist();
        if (!swipe) {
          const tag = res.gold ? `✨金色${res.crop.icon}×${res.qty}` : `${res.crop.icon}×${res.qty}`;
          showToast(res.pest ? `🐛 虫草啃掉了一部分…收获 ${tag}` : `🧺 收获 ${tag} 进仓库${res.regrow ? ' · 果树进入下一季' : ''}`);
        }
        flushMsgs(res.lv);
        return;
      }
      if (p.bug || p.weed || !p.watered) {
        const r = careOnce(p, now);
        const ct = centers[idx];
        if (r.emote === '💧') spawnParticles(ct.x, ct.y - L.sy * 1.4, 10, { col: '#8fd0ff', shape: 'drop', speed: 50, g: 260, life: 0.6, size: 2.4 });
        else spawnParticles(ct.x, ct.y - L.sy, 8, { col: ['#8fd35a', '#4f8a2f'], speed: 70, life: 0.5 });
        if (r.coins) floatText(ct.x, ct.y - L.sy * 2, `💰+${r.coins}`, 'coin');
        heroAct(idx, r.emote);
        persist();
        showToast(r.msg, q);
        if (r.lv) onLevelUp(r.lv);
        return;
      }
      if (swipe) return;
      infoPlot = idx;
      infoUntil = now + 2600;
      invalidate();
      showToast(`✨ 长势喜人！可用 🧪化肥 / ⚡金肥 催熟`, { quiet: true });
    }

    function harvestAll() {
      const now = Date.now();
      let cnt = 0;
      let goldCnt = 0;
      let levels = 0;
      let k = 0;
      home.plots.forEach((p, idx) => {
        const st = p.unlocked && plotState(p, now);
        if (st && st.ready) {
          const res = harvestPlot(idx, (k++) * 70);
          cnt += res.qty;
          if (res.gold) goldCnt += res.qty;
          levels += res.lv;
        }
      });
      if (!cnt) return showToast('还没有成熟的作物哦～');
      persist();
      showToast(`🧺 一键收获 ${cnt} 份${goldCnt ? `（含 ✨金色×${goldCnt}）` : ''} · 去📦订单换高价`);
      flushMsgs(levels);
    }

    function careAll() {
      const now = Date.now();
      let cnt = 0;
      let coins = 0;
      let levels = 0;
      home.plots.forEach((p, idx) => {
        if (!p.unlocked || !p.cropId) return;
        const st = plotState(p, now);
        let touched = false;
        while (p.bug || p.weed || (!st.ready && !p.watered)) {
          const r = careOnce(p, now);
          coins += r.coins;
          levels += r.lv;
          touched = true;
        }
        if (touched) {
          cnt++;
          const ct = centers[idx];
          spawnParticles(ct.x, ct.y - L.sy * 1.4, 6, { col: '#8fd0ff', shape: 'drop', speed: 50, g: 260, life: 0.6, size: 2.2 });
        }
      });
      if (!cnt) return showToast('农田干干净净，暂时不需要照料～');
      persist();
      showToast(`💧 一键照料 ${cnt} 块田${coins ? `，顺手赚 💰+${coins}` : ''}！`);
      if (levels) onLevelUp(levels);
    }

    function petHelpCd() { return Math.max(5, 15 - ((home.petCare.bondLv || 1) - 1)) * 60000; }

    function petWorkCount(now) {
      let n = 0;
      home.plots.forEach((p) => {
        if (!p.unlocked || !p.cropId) return;
        const st = plotState(p, now);
        if (st.ready || p.bug || p.weed || !p.watered) n++;
      });
      return n;
    }

    function petHelp() {
      const pet = getEquippedPet();
      if (!pet) {
        showToast('还没有随行萌宠～点左上角头像去抽盲盒吧！');
        return;
      }
      const now = Date.now();
      if (now < home.petHelpAt) return showToast(`🐾 ${pet.name} 还在休息，${formatSec(home.petHelpAt - now)} 后可再帮忙`);
      if (home.petCare.hunger < 10) return showToast(`😿 ${pet.name} 饿得走不动了，先去「🐾萌宠」喂点吃的吧`);
      if (!petWorkCount(now)) return showToast(`🐾 ${pet.name}：田里暂时没有需要我帮忙的活儿～`);
      let harvested = 0;
      let cared = 0;
      let coins = 0;
      let levels = 0;
      let k = 0;
      home.plots.forEach((p, idx) => {
        if (!p.unlocked || !p.cropId) return;
        const st = plotState(p, now);
        while (p.bug || p.weed || (!st.ready && !p.watered)) {
          const r = careOnce(p, now);
          coins += r.coins;
          levels += r.lv;
          cared++;
        }
        if (st.ready) {
          const res = harvestPlot(idx, 300 + (k++) * 80);
          harvested += res.qty;
          levels += res.lv;
        }
      });
      home.petHelpAt = now + petHelpCd();
      home.petCare.hunger = Math.max(0, home.petCare.hunger - 6);
      home.petCare.bondExp += 4;
      petRun();
      persist();
      showToast(`🐾 ${pet.name} 帮你${harvested ? `收获 ${harvested} 份、` : ''}照料 ${cared} 次${coins ? `，捡到 💰${coins}` : ''}！`);
      flushMsgs(levels);
    }

    function petRun() {
      if (!L || typeof petEl.animate !== 'function') return;
      const from = centerOf(petEl);
      const pts = [centers[3], centers[1], centers[5], centers[4]].map((c) => ({ x: c.x - from.x, y: c.y - L.sy * 1.2 - from.y }));
      petEl.animate([
        { transform: 'translate(0,0)' },
        { transform: `translate(${pts[0].x}px, ${pts[0].y}px)`, offset: 0.22 },
        { transform: `translate(${pts[1].x}px, ${pts[1].y}px)`, offset: 0.44 },
        { transform: `translate(${pts[2].x}px, ${pts[2].y}px)`, offset: 0.66 },
        { transform: `translate(${pts[3].x}px, ${pts[3].y}px)`, offset: 0.82 },
        { transform: 'translate(0,0)' },
      ], { duration: 2200, easing: 'ease-in-out' });
    }

    function checkRipen(now, silent) {
      let newGold = 0;
      home.plots.forEach((p) => {
        if (!p.unlocked || !p.cropId || p.goldRolled) return;
        if (now - p.plantedAt >= p.growMs) {
          p.goldRolled = true;
          p.gold = !(p.bug || p.weed) && Math.random() < goldChance(p);
          if (p.gold) newGold++;
        }
      });
      if (newGold && !silent) showToast(`✨ 有 ${newGold} 株作物长成了金色变异，快收获！`);
      return newGold;
    }

    function spawnPests(now) {
      let spawned = 0;
      home.plots.forEach((p) => {
        if (spawned >= 2 || !p.unlocked || !p.cropId || p.bug || p.weed) return;
        if (now - p.plantedAt >= p.growMs) return;
        const r = Math.random();
        const bugP = 0.02 * (curWeather.id === 'breeze' ? 1.8 : 1);
        const weedP = 0.02 * (curWeather.id === 'rain' ? 1.8 : 1);
        if (r < bugP) { p.bug = true; spawned++; } else if (r < bugP + weedP) { p.weed = true; spawned++; }
      });
      return spawned;
    }

    function decayPet(now) {
      const pc = home.petCare;
      if (!pc.decayAt) { pc.decayAt = now; return; }
      const steps = Math.floor((now - pc.decayAt) / 600000);
      if (steps > 0) {
        pc.hunger = Math.max(0, pc.hunger - steps);
        pc.mood = Math.max(0, pc.mood - Math.floor(steps * 0.7));
        pc.decayAt += steps * 600000;
      }
    }

    function refreshExpiredOrders(now) {
      let changed = false;
      home.orders = home.orders.map((o) => {
        if (o.expiresAt && now >= o.expiresAt) { changed = true; return makeOrder(home.level); }
        return o;
      });
      return changed;
    }

    function processOffline() {
      const now = Date.now();
      const away = now - (home.lastSeenAt || now);
      decayPet(now);
      refreshExpiredOrders(now);
      curWeather = getWeather();
      let pests = 0;
      if (away > 60000) {
        const chance = Math.min(0.5, (away / 3600000) * 0.35);
        home.plots.forEach((p) => {
          if (p.unlocked && p.cropId && now - p.plantedAt < p.growMs && !p.bug && !p.weed && Math.random() < chance) {
            if (Math.random() < 0.5) p.bug = true; else p.weed = true;
            pests++;
          }
        });
      }
      const preRipe = home.plots.filter((p) => p.unlocked && p.cropId && !p.goldRolled && now - p.plantedAt >= p.growMs).length;
      const gold = checkRipen(now, true);
      if (away > 60000 && (preRipe || pests)) {
        later(() => showToast(`👋 欢迎回来！离开期间 ${preRipe} 块作物成熟${gold ? `（✨金色×${gold}）` : ''}${pests ? `，${pests} 块田冒出虫草` : ''}`), 600);
      }
    }

    /* ---------- HUD 同步 ---------- */

    function canFulfill(ord) {
      return ord.items.every((it) => (home.bag[it.cropId] || 0) + (home.goldBag[it.cropId] || 0) >= it.qty);
    }
    function totalBag() {
      const a = Object.values(home.bag || {}).reduce((s, v) => s + (Number(v) || 0), 0);
      const b = Object.values(home.goldBag || {}).reduce((s, v) => s + (Number(v) || 0), 0);
      return a + b;
    }

    function syncHud() {
      const now = Date.now();
      setText('hmCoins', home.coins);
      setText('hmGems', home.gems || 0);
      setText('hmLv', home.level);
      setText('hmTitle', farmTitle(home.level));
      const maxed = home.level >= MAX_FARM_LEVEL;
      setText('hmXpTxt', maxed ? 'MAX' : `${Math.floor(home.xp)}/${xpNeed(home.level)}`);
      const xpPct = maxed ? 100 : Math.min(100, Math.round((home.xp / xpNeed(home.level)) * 100));
      const bar = $('#hmXpBar');
      if (bar && textCache.xpPct !== xpPct) { textCache.xpPct = xpPct; bar.style.width = `${xpPct}%`; }
      setText('hmFertNCnt', home.fertNormal || 0);
      setText('hmFertGCnt', home.fertGold || 0);
      setText('hmBagCnt', totalBag());
      let ready = 0;
      let care = 0;
      let signature = [home.level, curWeather.id, phase.id, now < infoUntil ? formatSec(infoUntil-now) : ''].join('|');
      home.plots.forEach((p) => {
        signature += p.unlocked ? ':' + p.soilTier : '-';
        if (!p.unlocked || !p.cropId) return;
        const st = plotState(p, now);
        signature += [p.cropId,st.stage,Math.floor(st.pct*48),+p.watered,+p.bug,+p.weed,+p.gold].join(',');
        if (st.ready) ready++;
        if (p.bug || p.weed || (!st.ready && !p.watered)) care++;
      });
      if (textCache.field !== signature) { textCache.field = signature; plotsDirty = true; invalidate(); }
      setText('hmReadyCnt', ready);
      setText('hmCareCnt', care);
      toggleCls(harvestBtn, 'hot', ready > 0);
      toggleCls(careBtn, 'hot', care > 0);
      const pet = getEquippedPet();
      const petReady = !!pet && now >= home.petHelpAt;
      setText('hmPetHelpTxt', !pet ? '帮忙' : petReady ? '帮忙' : formatSec(home.petHelpAt - now).replace(/秒$/, 's'));
      toggleCls(petHelpBtn, 'cooling', !!pet && !petReady);
      const petHasWork = petReady && home.petCare.hunger >= 10 && petWorkCount(now) > 0;
      toggleCls(petHelpBtn, 'hot', petHasWork);
      toggleCls(petBubble, 'show', petHasWork);
      toggleCls($('#hmDotPet'), 'show', petHasWork || (!!pet && home.petCare.hunger < 20));

      const orderReady = home.orders.some(canFulfill);
      toggleCls($('#hmDotOrders'), 'show', orderReady);
      toggleCls($('#hmDotBoard'), 'show', orderReady);
      const notes = home.orders.map((o) => `${o.tier}${canFulfill(o) ? 1 : 0}${o.items[0]?.cropId}`).join('|');
      if (textCache.notes !== notes) {
        textCache.notes = notes;
        boardNotesEl.innerHTML = home.orders.map((o) => `<i class="t-${o.tier} ${canFulfill(o) ? 'ok' : ''}">${cropById(o.items[0]?.cropId)?.icon || '📦'}</i>`).join('');
      }
      toggleCls($('#hmDotSteal'), 'show', activeFriends.some((f) => (home.stealCooldowns[f.id] || 0) <= now));
      ensureDaily();
      const si = signinState();
      const taskClaimable = home.daily.tasks.some((tk) => !tk.claimed && tk.prog >= tk.need) || (!home.daily.chest && home.daily.tasks.every((tk) => tk.claimed));
      toggleCls($('#hmDotTasks'), 'show', !si.claimedToday || taskClaimable);
      toggleCls($('#hmDotCodex'), 'show', codexCount() > (home.codexSeen || 0));
    }

    /* ---------- 抽屉 ---------- */

    function openDrawer(type) {
      if (type === 'help') return showHelp();
      if (type==='kitchen') return requestNav('kitchen');
      activeDrawer = type;
      drawerBackdrop.classList.add('open');
      renderDrawer(false);
    }

    function closeDrawer() {
      activeDrawer = null;
      invalidate();
      drawerBackdrop.classList.remove('open');
      syncHud();
    }

    function renderDrawer(keepScroll = true) {
      if (!activeDrawer) return;
      const scroll = keepScroll ? drawerBody.scrollTop : 0;
      const fn = DRAWERS[activeDrawer];
      if (!fn) return;
      const { title, html } = fn();
      drawerTitle.textContent = title;
      drawerBody.innerHTML = html;
      drawerBody.scrollTop = scroll;
      drawerBackdrop.dataset.kind = activeDrawer;
    }

    function updateCountdowns() {
      if (!activeDrawer) return;
      const now = Date.now();
      let expired = false;
      drawerBody.querySelectorAll('[data-cd]').forEach((el) => {
        const left = Number(el.dataset.cd) - now;
        if (left <= 0) expired = true;
        else el.textContent = formatSec(left);
      });
      if (expired) renderDrawer(true);
    }

    function sellUnit(c) {
      const bonus = getPetBonus(home);
      const rate = home.marketRates[c.id] || 1;
      return Math.round(c.sell * rate * bonus.coinMult * curWeather.sellBonus);
    }

    const activities = root.SeleneFarmActivities.create({home,grant:grantReward,
      persist,toast:showToast,later,banner:$('#hmVisit')});
    const DRAWERS = {
      orders() {
        const now = Date.now();
        const bonus = getPetBonus(home);
        const free = now >= (home.orderFreeAt || 0);
        const cards = home.orders.map((ord, oi) => {
          const ok = canFulfill(ord);
          const tag = ord.tier === 'vip' ? '<span class="hm-otag vip">👑 VIP</span>' : ord.tier === 'rush' ? `<span class="hm-otag rush">⏱ 加急 <i data-cd="${ord.expiresAt}">${formatSec(ord.expiresAt - now)}</i></span>` : '';
          const items = ord.items.map((it) => {
            const c = cropById(it.cropId) || CROPS[0];
            const have = (home.bag[it.cropId] || 0) + (home.goldBag[it.cropId] || 0);
            return `<span class="hm-oitem ${have >= it.qty ? 'ok' : ''}" title="${c.name}"><b>${c.icon}</b><small>${Math.min(have, it.qty)}/${it.qty}</small></span>`;
          }).join('');
          const coins = Math.round(ord.rewardCoins * bonus.coinMult * curWeather.sellBonus);
          return `
            <div class="hm-order t-${ord.tier} ${ok ? 'ready' : ''}">
              <div class="hm-order-head"><strong>${escapeHtml(ord.customer)}</strong>${tag}<button type="button" class="hm-icon-btn" data-skip="${oi}" title="换一单 💰5">↻</button></div>
              <div class="hm-order-items">${items}</div>
              <div class="hm-order-foot">
                <div class="hm-chips">${rewardChips({ coins, xp: ord.rewardXp, fert: ord.rewardFert, gems: ord.rewardGem }).map((x) => `<span class="hm-chip">${x}</span>`).join('')}</div>
                <button type="button" class="hm-btn ${ok ? '' : 'soft'} sm" data-deliver="${oi}" ${ok ? '' : 'disabled'}>${ok ? '✅ 交付' : '备货中'}</button>
              </div>
            </div>`;
        }).join('');
        return {
          title: '📦 小镇订单',
          html: `
            <div class="hm-sec-head">
              <span>交订单比直接卖出多赚 <b>40%+</b>，加急/VIP 奖励更丰厚</span>
              <button type="button" class="hm-btn ${free ? '' : 'soft'} sm" data-refresh-orders>${free ? '🔄 免费刷新' : `🔄 💰15 · <i data-cd="${home.orderFreeAt}">${formatSec(home.orderFreeAt - now)}</i>`}</button>
            </div>
            <div class="hm-orders">${cards}</div>
            <button type="button" class="hm-link-btn" data-open="bag">🧺 打开仓库看看库存 ›</button>`,
        };
      },
      bag() {
        const entries = CROPS.filter((c) => (home.bag[c.id] || 0) > 0 || (home.goldBag[c.id] || 0) > 0);
        let total = 0;
        const now = Date.now();
        const cards = entries.map((c) => {
          const n = home.bag[c.id] || 0;
          const g = home.goldBag[c.id] || 0;
          const rate = home.marketRates[c.id] || 1;
          const unit = sellUnit(c);
          const gUnit = Math.round(unit * 2.5);
          total += n * unit + g * gUnit;
          const trend = rate >= 1.15 ? '<span class="hm-trend up">📈 高价</span>' : rate <= 0.92 ? '<span class="hm-trend down">📉 偏低</span>' : '<span class="hm-trend">➖ 平稳</span>';
          return `
            <div class="hm-item">
              <span class="hm-item-ic">${c.icon}${g ? '<i class="g">✨</i>' : ''}</span>
              <div class="hm-item-info"><strong>${c.name} ${trend}</strong><small>${n ? `普通×${n} · 💰${unit}` : ''}${n && g ? '　' : ''}${g ? `<b class="gold">金色×${g} · 💰${gUnit}</b>` : ''}</small></div>
              <button type="button" class="hm-btn gold sm" data-sell="${c.id}">卖出</button>
            </div>`;
        }).join('');
        return {
          title: `🧺 仓库 · 共 ${totalBag()} 份`,
          html: `
            <button class="hm-btn wide" data-open="kitchen">去厨房做饭 ›</button>
            <div class="hm-sec-head">
              <span>行情每 3 分钟波动 · 下次 <i data-cd="${(home.marketUpdatedAt || now) + MARKET_MS}">${formatSec((home.marketUpdatedAt || now) + MARKET_MS - now)}</i></span>
              ${entries.length ? `<button type="button" class="hm-btn gold sm" data-sell-all>💰 全卖 ${total}</button>` : ''}
            </div>
            ${entries.length ? `<div class="hm-items">${cards}</div>` : '<div class="hm-empty">仓库空空的～先去田里收获，或去「🧺好友」顺点特产吧！</div>'}
            <button type="button" class="hm-link-btn" data-open="orders">📦 先看看订单需要什么 ›</button>`,
        };
      },
      steal() {
        const now = Date.now();
        const pet = getEquippedPet();
        const cards = activeFriends.map((f) => {
          const left = Math.max(0, (home.stealCooldowns[f.id] || 0) - now);
          const helpLeft = Math.max(0, (home.helpCooldowns[f.id] || 0) - now);
          const step = Math.min(STEAL_CD_STEPS.length - 1, Number(home.stealSteps[f.id]) || 0);
          const crop = getFriendCrop(f, home.level);
          return `
            <div class="hm-friend">
              <img class="hm-friend-av" src="${f.avatar}" alt="" />
              <div class="hm-item-info"><strong>${f.name}</strong><small>田里有 ${crop.icon}${crop.name} · 下次冷却 ${Math.round(STEAL_CD_STEPS[step] / 60)} 分${step === STEAL_CD_STEPS.length - 1 ? '(封顶)' : ''}</small></div>
              <div class="hm-friend-btns">
                <button type="button" class="hm-btn sm ${left ? 'soft' : ''}" data-steal="${f.id}" ${left ? 'disabled' : ''}>${left ? `<i data-cd="${home.stealCooldowns[f.id]}">${formatSec(left)}</i>` : '🤭 偷菜'}</button>
                <button type="button" class="hm-btn soft sm" data-help="${f.id}" ${helpLeft ? 'disabled' : ''}>${helpLeft ? `<i data-cd="${home.helpCooldowns[f.id]}">${formatSec(helpLeft)}</i>` : '💧 帮忙'}</button>
              </div>
            </div>`;
        }).join('');
        return {
          title: `🧺 好友庄园 · Lv.${home.level} 匹配`,
          html: `
            <div class="hm-sec-head">
              <span>${pet && home.petCare.bondLv >= 3 ? `🐾 ${pet.name} 会帮你引开看门狗` : '🐕 小心看门狗！亲密 Lv.3 的萌宠可帮你引开'}</span>
              <button type="button" class="hm-btn soft sm" data-shuffle>🔄 换一批</button>
            </div>
            <div class="hm-items">${cards}</div>`,
        };
      },
      pet() {
        const D = root.SeleneDrops;
        let dropSt = { pets: {} };
        try { if (D) dropSt = D.loadState(); } catch {}
        const eqPet = getEquippedPet();
        const curDress = eqPet && D ? D.getPetDress(eqPet.id) : 'none';
        const pc = home.petCare;
        const needExp = getBondNeed(pc.bondLv || 1);
        const pct = Math.min(100, Math.round(((pc.bondExp || 0) / needExp) * 100));
        const hiddenPets = D ? D.PETS.filter((p) => p.hidden) : [];
        const now = Date.now();
        const helpReady = now >= home.petHelpAt;
        const bar = (label, v, cls) => `<div class="hm-stat"><span>${label}</span><div class="hm-stat-bar ${cls}"><i style="width:${Math.round(v)}%"></i></div><b>${Math.round(v)}</b></div>`;
        return {
          title: '🐾 萌宠小屋',
          html: `
            ${eqPet ? `
              <div class="hm-pet-hero">
                <div class="hm-pet-art" style="background:${eqPet.bg}">${D.renderPetSVG(eqPet)}</div>
                <div class="hm-pet-meta">
                  <strong>${eqPet.name} <span class="hm-chip">亲密 Lv.${pc.bondLv} · ${getBondTitle(pc.bondLv || 1)}</span></strong>
                  ${bar('🍖 饱食', pc.hunger, 'food')}
                  ${bar('💗 心情', pc.mood, 'mood')}
                  ${bar('✨ 亲密', pct, 'bond')}
                  <small>${escapeHtml(getPetBonus(home).label)}${pc.hunger < 20 ? ' · 饿了加成减半' : ''}</small>
                </div>
              </div>
              <div class="hm-help-card">
                <div><strong>🐾 萌宠帮忙</strong><small>自动收获成熟作物 + 浇水除草捉虫 · 冷却 ${Math.round(petHelpCd() / 60000)} 分钟（亲密越高越短）</small></div>
                <button type="button" class="hm-btn sm ${helpReady ? '' : 'soft'}" data-pet-help ${helpReady ? '' : 'disabled'}>${helpReady ? '出发！' : `<i data-cd="${home.petHelpAt}">${formatSec(home.petHelpAt - now)}</i>`}</button>
                ${helpReady ? '' : '<button type="button" class="hm-btn gem sm" data-pet-rush>💎2 立即</button>'}
              </div>` : `
              <div class="hm-empty">还没有随行小宠物！抽到萌宠或 <b>隐藏皮肤</b> 后就能来农场打工加速啦～<br/><button type="button" class="hm-btn sm" data-nav="blindbox" style="margin-top:8px">🎁 去抽盲盒</button></div>`}
            <div class="hm-group-title">🍰 喂食（提升饱食 / 心情 / 亲密）</div>
            <div class="hm-grid4">
              ${PET_FOODS.map((fd) => `<button type="button" class="hm-tile-btn" data-food="${fd.id}"><i>${fd.icon}</i><strong>${fd.name}</strong><small>💰${fd.cost} · 亲密+${fd.exp}</small></button>`).join('')}
            </div>
            <div class="hm-group-title">✨ 盲盒隐藏皮肤（抽中可切换出战）</div>
            <div class="hm-grid4">
              ${hiddenPets.map((hp) => {
                const unlocked = !!(dropSt.pets && dropSt.pets[hp.id]);
                const active = eqPet && eqPet.id === hp.id;
                return `<button type="button" class="hm-tile-btn ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-hidden-pet="${hp.id}">${unlocked ? `<img src="${hp.imgSrc}" alt="" />` : '<i>❓</i>'}<strong>${unlocked ? hp.name : '？？？'}</strong><small>${active ? '出战中' : unlocked ? '点击切换' : '盲盒隐藏'}</small></button>`;
              }).join('')}
            </div>
            <div class="hm-group-title">👗 萌宠衣橱（买一次永久通用）</div>
            <div class="hm-grid4">
              ${(D ? D.PET_ACCESSORIES : []).map((acc) => {
                const owned = acc.cost === 0 || home.ownedPetAcc.includes(acc.id);
                const wearing = eqPet && !eqPet.imgSrc && curDress === acc.id;
                return `<button type="button" class="hm-tile-btn ${wearing ? 'active' : ''}" data-pacc="${acc.id}"><i>${acc.icon}</i><strong>${acc.name}</strong><small>${wearing ? '穿戴中' : owned ? '点击穿戴' : `💰${acc.cost}`}</small></button>`;
              }).join('')}
            </div>`,
        };
      },
      shop() {
        let hasCustomBg = false;
        try { hasCustomBg = !!localStorage.getItem(BG_CUSTOM_KEY); } catch {}
        const item = (ic, name, desc, btns) => `<div class="hm-item"><span class="hm-item-ic">${ic}</span><div class="hm-item-info"><strong>${name}</strong><small>${desc}</small></div><div class="hm-friend-btns">${btns}</div></div>`;
        return {
          title: '🏪 农场商店',
          html: `
            <div class="hm-group-title">🧪 农资</div>
            <div class="hm-items">
              ${item('🧪', '普通化肥 ×3', '生长中的作物剩余时间立刻减半', '<button type="button" class="hm-btn sm" data-buy="fertN">💰35</button>')}
              ${item('⚡', '极速金肥 ×1', '瞬间成熟 + 金色变异率提升', '<button type="button" class="hm-btn sm" data-buy="fertG">💰48</button><button type="button" class="hm-btn gem sm" data-buy="fertGgem">💎3 ×2</button>')}
              ${item('🎁', '奇迹盲盒 ×1', '可抽 Q 版萌宠 & 捏人限定装扮', `<button type="button" class="hm-btn sm" data-buy="box">💰${BOX_EXCHANGE_COST}</button><button type="button" class="hm-btn gem sm" data-buy="boxgem">💎12</button>`)}
            </div>
            <div class="hm-group-title">🏡 庭院装饰（摆进农场，集齐 6 件解锁铭牌）</div>
            <div class="hm-grid3">
              ${DECOS.map((d) => {
                const owned = home.decos.includes(d.id);
                return `<button type="button" class="hm-tile-btn ${owned ? 'active' : ''}" data-buy-deco="${d.id}" ${owned ? 'disabled' : ''}><i>${d.icon}</i><strong>${d.name}</strong><small>${owned ? '已摆放' : `💰${d.cost}`}</small></button>`;
              }).join('')}
            </div>
            <div class="hm-group-title">🖼️ 背景</div>
            <div class="hm-items">
              ${item('🖼️', '自定义农场背景', hasCustomBg ? '已启用自定义底图' : '导入你喜欢的图片作为天空草地底图', `<button type="button" class="hm-btn sm" data-pick-bg>选图片</button>${hasCustomBg ? '<button type="button" class="hm-btn soft sm" data-reset-bg>恢复</button>' : ''}`)}
            </div>
            <input type="file" id="hmBgFileInput" accept="image/*" style="display:none" />`,
        };
      },
      tasks() {
        ensureDaily();
        const si = signinState();
        const allClaimed = home.daily.tasks.every((tk) => tk.claimed);
        return {
          title: '📋 每日签到 & 任务',
          html: `
            <div class="hm-group-title">📅 7 日签到 · 已连续 ${si.claimedToday ? si.streak : si.streak} 天</div>
            <div class="hm-signin">
              ${SIGNIN_REWARDS.map((r, i) => {
                const done = si.claimedToday ? i <= si.dayIdx : i < si.dayIdx;
                const today = !si.claimedToday && i === si.dayIdx;
                return `<div class="hm-sday ${done ? 'done' : ''} ${today ? 'today' : ''} ${i === 6 ? 'big' : ''}"><small>第${i + 1}天</small><b>${rewardChips(r).join('<br/>')}</b>${done ? '<i>✓</i>' : ''}</div>`;
              }).join('')}
            </div>
            <button type="button" class="hm-btn ${si.claimedToday ? 'soft' : ''} wide" data-signin ${si.claimedToday ? 'disabled' : ''}>${si.claimedToday ? '今日已签到，明天再来～' : '🎁 签到领奖'}</button>
            <div class="hm-group-title">✅ 今日任务（每天 0 点刷新）</div>
            <div class="hm-items">
              ${home.daily.tasks.map((tk, i) => {
                const def = TASK_POOL.find((x) => x.type === tk.type) || TASK_POOL[0];
                const done = tk.prog >= tk.need;
                return `
                  <div class="hm-task ${tk.claimed ? 'claimed' : done ? 'done' : ''}">
                    <span class="hm-item-ic">${def.icon}</span>
                    <div class="hm-item-info">
                      <strong>${def.name} <em>${tk.prog}/${tk.need}</em></strong>
                      <div class="hm-task-bar"><i style="width:${Math.round((tk.prog / tk.need) * 100)}%"></i></div>
                      <small>${rewardChips({ coins: tk.coins, xp: tk.xp, gems: tk.gems }).join(' ')}</small>
                    </div>
                    <button type="button" class="hm-btn sm ${done && !tk.claimed ? '' : 'soft'}" data-claim-task="${i}" ${done && !tk.claimed ? '' : 'disabled'}>${tk.claimed ? '已领' : done ? '领取' : '进行中'}</button>
                  </div>`;
              }).join('')}
            </div>
            <div class="hm-chest ${allClaimed && !home.daily.chest ? 'ready' : ''} ${home.daily.chest ? 'opened' : ''}">
              <span>${home.daily.chest ? '📭' : '🎁'}</span>
              <div><strong>全部完成宝箱</strong><small>💎5 · ⚡金肥×1 · 🧪化肥×2</small></div>
              <button type="button" class="hm-btn sm ${allClaimed && !home.daily.chest ? 'gold' : 'soft'}" data-chest ${allClaimed && !home.daily.chest ? '' : 'disabled'}>${home.daily.chest ? '已开启' : '开启'}</button>
            </div>`,
        };
      },
      codex() {
        const cnt = codexCount();
        home.codexSeen = cnt;
        return {
          title: `📖 作物图鉴 · ${cnt}/${CROPS.length}`,
          html: `
            <div class="hm-sec-head"><span>首次收获 <b>💰+卖价 💎1</b> · 首个金色 <b>💎1</b> · 收获满 10 个 <b>💎2</b></span></div>
            <div class="hm-codex">
              ${CROPS.map((c) => {
                const e = home.codex[c.id] || {};
                const locked = home.level < c.reqLv;
                const got = (e.n || 0) > 0;
                return `
                  <div class="hm-cx ${got ? 'got' : ''} ${locked ? 'locked' : ''} ${e.m ? 'master' : ''}">
                    <i>${locked ? '🔒' : c.icon}</i>
                    <strong>${locked ? `Lv.${c.reqLv}` : c.name}</strong>
                    <small>${got ? `×${e.n}${e.g ? ` · ✨${e.g}` : ''}` : locked ? '未解锁' : '未收获'}</small>
                    ${e.m ? '<b class="hm-cx-medal">🏅</b>' : ''}
                  </div>`;
              }).join('')}
            </div>`,
        };
      },
    };

    drawerBody.addEventListener('click', (e) => {
      const t = e.target.closest('button, [data-open]');
      if (!t || t.disabled) return;
      const ds = t.dataset;
      const now = Date.now();
      const bonus = getPetBonus(home);
      if (ds.open) return openDrawer(ds.open);
      if (ds.nav) return requestNav(ds.nav);
      if (ds.refreshOrders !== undefined) {
        const free = now >= (home.orderFreeAt || 0);
        if (!free) {
          if (home.coins < 15) return showToast('刷新订单需要 💰15 哦');
          home.coins -= 15;
        } else {
          home.orderFreeAt = now + ORDER_FREE_MS;
        }
        home.orders = makeOrders(home.level);
        persist();
        renderDrawer();
        return showToast('🔄 已刷新 3 张全新小镇订单！');
      }
      if (ds.skip !== undefined) {
        if (home.coins < 5) return showToast('换一单需要 💰5');
        home.coins -= 5;
        home.orders[Number(ds.skip)] = makeOrder(home.level);
        persist();
        return renderDrawer();
      }
      if (ds.deliver !== undefined) {
        const oi = Number(ds.deliver);
        const ord = home.orders[oi];
        if (!ord || !canFulfill(ord)) return;
        let goldBonus = 0;
        ord.items.forEach((it) => {
          let left = it.qty;
          const useN = Math.min(home.bag[it.cropId] || 0, left);
          home.bag[it.cropId] = (home.bag[it.cropId] || 0) - useN;
          left -= useN;
          if (left > 0) {
            const c = cropById(it.cropId);
            home.goldBag[it.cropId] = (home.goldBag[it.cropId] || 0) - left;
            goldBonus += Math.round((c ? c.sell : 30) * 1.4 * left);
          }
        });
        const gain = Math.round(ord.rewardCoins * bonus.coinMult * curWeather.sellBonus) + goldBonus;
        home.coins += gain;
        home.ordersDone = (home.ordersDone || 0) + 1;
        if (ord.rewardFert) home.fertNormal = (home.fertNormal || 0) + ord.rewardFert;
        if (ord.rewardGem) home.gems = (home.gems || 0) + ord.rewardGem;
        const lv = addFarmXp(home, ord.rewardXp);
        bumpTask('order', 1);
        home.orders[oi] = makeOrder(home.level);
        const p = centerOf(t);
        for (let i = 0; i < 5; i++) flyTo(p.x, p.y, '💰', coinPill, i * 60);
        if (ord.rewardGem) flyTo(p.x, p.y, '💎', gemPill, 200);
        persist();
        renderDrawer();
        showToast(`✅ 交付成功！💰+${gain}${goldBonus ? '（含金色加价）' : ''}${ord.rewardFert ? ' 🧪×1' : ''}${ord.rewardGem ? ` 💎${ord.rewardGem}` : ''}`);
        if (lv) { closeDrawer(); onLevelUp(lv); }
        return;
      }
      if (ds.sell || ds.sellAll !== undefined) {
        const list = ds.sell ? [cropById(ds.sell)].filter(Boolean) : CROPS;
        let total = 0;
        let qty = 0;
        list.forEach((c) => {
          const n = home.bag[c.id] || 0;
          const g = home.goldBag[c.id] || 0;
          if (!n && !g) return;
          const unit = sellUnit(c);
          total += n * unit + g * Math.round(unit * 2.5);
          qty += n + g;
          home.bag[c.id] = 0;
          home.goldBag[c.id] = 0;
        });
        if (!total) return;
        home.coins += total;
        bumpTask('sell', qty);
        const p = centerOf(t);
        for (let i = 0; i < Math.min(6, 2 + qty); i++) flyTo(p.x, p.y, '💰', coinPill, i * 60);
        persist();
        renderDrawer();
        return showToast(`💰 卖出 ${qty} 份作物，进账 💰+${total}！`);
      }
      if (ds.shuffle !== undefined) {
        activeFriends = pickRandomFriends(4);
        renderDrawer();
        return showToast('🔄 已为你匹配一批新邻居庄园！');
      }
      if (ds.steal) {
        const f = FRIENDS.find((x) => x.id === ds.steal);
        if (!f) return;
        const crop = getFriendCrop(f, home.level);
        const step = Math.min(STEAL_CD_STEPS.length - 1, Number(home.stealSteps[f.id]) || 0);
        const cdSec = STEAL_CD_STEPS[step];
        const isCap = step >= STEAL_CD_STEPS.length - 1;
        home.stealCooldowns[f.id] = now + cdSec * 1000;
        home.stealSteps[f.id] = isCap ? 0 : step + 1;
        const guarded = getEquippedPet() && home.petCare.bondLv >= 3 ? 0.04 : 0.12;
        if (Math.random() < guarded) {
          const lose = Math.min(10, home.coins);
          home.coins -= lose;
          persist();
          renderDrawer();
          return showToast(`🐕 汪汪！被 ${f.name.slice(0, 3)} 家的看门狗发现了${lose ? `，慌忙中掉了 💰${lose}` : ''}…`);
        }
        const gotGold = Math.random() < 0.05;
        const qty = Math.random() < 0.3 ? 2 : 1;
        if (gotGold) home.goldBag[crop.id] = (home.goldBag[crop.id] || 0) + 1;
        else home.bag[crop.id] = (home.bag[crop.id] || 0) + qty;
        addFarmXp(home, 3);
        bumpTask('steal', 1);
        const p = centerOf(t);
        flyTo(p.x, p.y, crop.icon, barnEl, 0);
        persist();
        renderDrawer();
        const loot = gotGold ? `✨金色${crop.icon}` : `${crop.icon}${crop.name}×${qty}`;
        return showToast(isCap ? `🤭 顺走 ${loot}！触发 30 分钟封顶冷却` : `🤭 顺走 ${loot}（冷却 ${Math.round(cdSec / 60)} 分钟）`);
      }
      if (ds.help) {
        const f = FRIENDS.find((x) => x.id === ds.help);
        if (!f) return;
        home.coins += f.helpBonus;
        const lv = addFarmXp(home, 8);
        home.helpCooldowns[f.id] = now + 180000;
        persist();
        renderDrawer();
        showToast(`💧 帮 ${f.name} 浇水捉虫，获得 💰+${f.helpBonus}！`);
        if (lv) { closeDrawer(); onLevelUp(lv); }
        return;
      }
      if (ds.petHelp !== undefined) { closeDrawer(); return petHelp(); }
      if (ds.petRush !== undefined) {
        if ((home.gems || 0) < 2) return showToast('💎 不足，完成每日任务和 VIP 订单可获得');
        home.gems -= 2;
        home.petHelpAt = 0;
        persist();
        return renderDrawer();
      }
      if (ds.food) {
        const eqPet = getEquippedPet();
        if (!eqPet) return showToast('先去抽一只萌宠带在身边哦！');
        const fd = PET_FOODS.find((x) => x.id === ds.food);
        if (!fd) return;
        if (home.coins < fd.cost) return showToast(`金币不够哦，${fd.name} 需要 💰${fd.cost}`);
        const pc = home.petCare;
        home.coins -= fd.cost;
        pc.hunger = Math.min(100, pc.hunger + fd.hunger);
        pc.mood = Math.min(100, pc.mood + fd.mood);
        pc.bondExp += fd.exp;
        let up = false;
        while (pc.bondExp >= getBondNeed(pc.bondLv)) { pc.bondExp -= getBondNeed(pc.bondLv); pc.bondLv += 1; up = true; }
        bumpTask('feed', 1);
        persist();
        renderActors();
        renderDrawer();
        return showToast(up ? `💖 ${eqPet.name} 亲密度升到 Lv.${pc.bondLv}（${getBondTitle(pc.bondLv)}）！` : `😋 ${eqPet.name} 吃掉了 ${fd.icon}${fd.name}（亲密 +${fd.exp}）`);
      }
      if (ds.hiddenPet) {
        const D = root.SeleneDrops;
        if (!D) return;
        let st = { pets: {} };
        try { st = D.loadState(); } catch {}
        if (!(st.pets && st.pets[ds.hiddenPet])) return showToast('🔒 盲盒隐藏皮肤！去抽盲盒试试手气吧～');
        D.equipPet(ds.hiddenPet);
        renderActors();
        renderDrawer();
        return showToast('✨ 已召唤隐藏皮肤来农场陪伴！');
      }
      if (ds.pacc) {
        const D = root.SeleneDrops;
        const eqPet = getEquippedPet();
        if (!eqPet || !D) return showToast('请先带一只小宠物再换装哦！');
        if (eqPet.imgSrc) return showToast('✨ 隐藏皮肤自带专属造型，无需额外饰品～');
        const acc = D.PET_ACCESSORIES.find((x) => x.id === ds.pacc);
        if (!acc) return;
        if (!(acc.cost === 0 || home.ownedPetAcc.includes(acc.id))) {
          if (home.coins < acc.cost) return showToast(`购买「${acc.name}」需要 💰${acc.cost}`);
          home.coins -= acc.cost;
          home.ownedPetAcc.push(acc.id);
        }
        D.setPetDress(eqPet.id, acc.id);
        persist();
        renderActors();
        renderDrawer();
        return showToast(`✨ 已给 ${eqPet.name} 换上「${acc.name}」！`);
      }
      if (ds.buy) {
        const spend = (coins, gems) => {
          if (coins && home.coins < coins) { showToast(`金币不够哦，需要 💰${coins}`); return false; }
          if (gems && (home.gems || 0) < gems) { showToast(`💎 不足，需要 💎${gems}`); return false; }
          home.coins -= coins || 0;
          home.gems -= gems || 0;
          return true;
        };
        if (ds.buy === 'fertN' && spend(35)) { home.fertNormal += 3; showToast('🧪 购入普通化肥 ×3！'); }
        else if (ds.buy === 'fertG' && spend(48)) { home.fertGold += 1; showToast('⚡ 购入极速金肥 ×1！'); }
        else if (ds.buy === 'fertGgem' && spend(0, 3)) { home.fertGold += 2; showToast('⚡ 购入极速金肥 ×2！'); }
        else if ((ds.buy === 'box' && spend(BOX_EXCHANGE_COST)) || (ds.buy === 'boxgem' && spend(0, 12))) {
          if (root.SeleneDrops) { try { root.SeleneDrops.grantBox(1); } catch {} }
          showToast('🎁 兑换成功！点右上角「🎁盲盒」立刻拆开吧');
        } else return;
        persist();
        updateToolButtons();
        return renderDrawer();
      }
      if (ds.buyDeco) {
        const d = DECOS.find((x) => x.id === ds.buyDeco);
        if (!d || home.decos.includes(d.id)) return;
        if (home.coins < d.cost) return showToast(`金币不足，需要 💰${d.cost}`);
        home.coins -= d.cost;
        home.decos.push(d.id);
        persist();
        renderDecos();
        renderDrawer();
        return showToast(`🏡 已将「${d.name}」摆进庭院！`);
      }
      if (ds.pickBg !== undefined) { const inp = drawerBody.querySelector('#hmBgFileInput'); if (inp) inp.click(); return; }
      if (ds.resetBg !== undefined) {
        try { localStorage.removeItem(BG_CUSTOM_KEY); } catch {}
        applyCustomBg();
        renderDrawer();
        return showToast('已恢复默认农场背景');
      }
      if (ds.signin !== undefined) { claimSignin(t); return renderDrawer(); }
      if (ds.claimTask !== undefined) {
        const tk = home.daily.tasks[Number(ds.claimTask)];
        if (!tk || tk.claimed || tk.prog < tk.need) return;
        tk.claimed = true;
        const lv = grantReward({ coins: tk.coins, xp: tk.xp, gems: tk.gems }, t);
        persist();
        renderDrawer();
        showToast(`🎉 任务奖励：${rewardChips({ coins: tk.coins, xp: tk.xp, gems: tk.gems }).join(' ')}`);
        if (lv) { closeDrawer(); onLevelUp(lv); }
        return;
      }
      if (ds.chest !== undefined) {
        if (home.daily.chest || !home.daily.tasks.every((tk) => tk.claimed)) return;
        home.daily.chest = true;
        grantReward({ gems: 5, fertGold: 1, fert: 2 }, t);
        spawnConfetti();
        persist();
        renderDrawer();
        return showToast('🎁 宝箱开启：💎5 ⚡×1 🧪×2');
      }
    });

    drawerBody.addEventListener('change', (e) => {
      const inp = e.target;
      if (!inp || inp.id !== 'hmBgFileInput') return;
      const file = inp.files && inp.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (destroyed) return;
        try {
          localStorage.setItem(BG_CUSTOM_KEY, String(reader.result || ''));
          applyCustomBg();
          showToast('🖼️ 农场背景图已更换！');
          renderDrawer();
        } catch {
          showToast('图片太大啦，请选一张 2MB 以内的图片');
        }
      };
      reader.readAsDataURL(file);
    });

    function applyCustomBg() {
      try {
        const custom = localStorage.getItem(BG_CUSTOM_KEY);
        if (custom && pendingView) stopView();
        stageEl.style.backgroundImage = custom ? `url("${custom}")` : '';
        // The bundled watercolor and user images share the existing painted field layout.
        if (L) layout();
      } catch {}
    }

    /* ---------- 弹窗 ---------- */

    function queueModal(html, onOpen) {
      modalQueue.push({ html, onOpen });
      if (!modalOpen) nextModal();
    }
    function nextModal() {
      const m = modalQueue.shift();
      if (!m) { modalOpen = false; invalidate(); modalWrap.classList.remove('open'); return; }
      modalOpen = true;
      modalEl.innerHTML = m.html;
      modalWrap.classList.add('open');
      if (m.onOpen) m.onOpen(modalEl);
    }
    modalWrap.addEventListener('click', (e) => {
      const t = e.target.closest('button');
      if (e.target === modalWrap || (t && t.dataset.closeModal !== undefined)) return nextModal();
      if (!t) return;
      if (t.dataset.help!==undefined) { nextModal(); return showHelp(); }
      if (t.dataset.farmer) {
        home.farmerStyle = t.dataset.farmer;
        renderActors(); persist();
        modalEl.querySelector('.hm-profile-big img').src = heroImg.src;
        modalEl.querySelectorAll('[data-farmer]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===t)));
        return;
      }
      if (t.dataset.nav) { nextModal(); return requestNav(t.dataset.nav); }
      if (t.dataset.modalSignin !== undefined) { claimSignin(t); return nextModal(); }
    });

    function showHelp() {
      queueModal(`
        <div class="hm-help">
          <div class="hm-modal-title">🌾 萌宠农场 · 玩法</div>
          <ol class="hm-steps">
            <li><i>🌱</i><div><b>播种</b>在底部选种子，点空地播种；<em>按住滑动</em>可连续播种 / 收获 / 照料</div></li>
            <li><i>💧</i><div><b>照料</b>头顶冒💧🐛🌿时点一下：浇水除草捉虫都能加速生长，虫草不清会少收</div></li>
            <li><i>🧺</i><div><b>收获</b>成熟作物闪闪发光，收获飞进仓库；金土/金肥/彩虹天更易出 ✨金色变异</div></li>
            <li><i>🍃</i><div><b>意外</b>从 3 级起，每块地收获时有 9% 概率损失约一成（向上取整）。浇水并清除虫草后降到 4%，至少保留一份。离线不扣仓库。</div></li>
            <li><i>📦</i><div><b>赚钱</b>交订单比直卖多赚 40%+；行情📈时去仓库卖出更划算</div></li>
            <li><i>🐾</i><div><b>萌宠</b>盲盒抽到的萌宠会加速作物，还能一键「帮忙」自动收菜照料</div></li>
            <li><i>📋</i><div><b>每日</b>签到 7 天领盲盒，完成每日任务开宝箱，图鉴首收送 💎</div></li>
          </ol>
          <button type="button" class="hm-btn big" data-close-modal>开始种田！</button>
        </div>
      `);
    }

    function showSigninModal() {
      const si = signinState();
      if (si.claimedToday) return;
      queueModal(`
        <div class="hm-help">
          <div class="hm-modal-title">📅 每日签到 · 第 ${si.dayIdx + 1} 天</div>
          <div class="hm-signin">
            ${SIGNIN_REWARDS.map((r, i) => `<div class="hm-sday ${i < si.dayIdx ? 'done' : ''} ${i === si.dayIdx ? 'today' : ''} ${i === 6 ? 'big' : ''}"><small>第${i + 1}天</small><b>${rewardChips(r).join('<br/>')}</b>${i < si.dayIdx ? '<i>✓</i>' : ''}</div>`).join('')}
          </div>
          <p class="hm-modal-sub">连续签到 7 天送 🎁奇迹盲盒，断签会从第 1 天重新开始哦</p>
          <button type="button" class="hm-btn big" data-modal-signin>🎁 签到领取</button>
          <button type="button" class="hm-link-btn" data-close-modal>稍后再说</button>
        </div>
      `);
    }

    function showPlayerMenu() {
      queueModal(`
        <div class="hm-help">
          <div class="hm-modal-title">🧑‍🌾 ${farmTitle(home.level)} · Lv.${home.level}</div>
          <div class="hm-profile-big"><img src="${getAvatarSrc(home.farmerStyle)}" alt="" /></div>
          <div class="hm-style-switch" aria-label="农夫形象">${[['auto','跟随衣橱'],['vector','Q 版'],['pixel','像素']].map(([style,name])=>`<button data-farmer="${style}" aria-pressed="${style===home.farmerStyle}">${name}</button>`).join('')}</div>
          <div class="hm-chips center">
            <span class="hm-chip">🧺 收获 ${home.harvestTotal}</span><span class="hm-chip">📦 订单 ${home.ordersDone}</span>
            <span class="hm-chip">📖 图鉴 ${codexCount()}/${CROPS.length}</span><span class="hm-chip">🪵 农田 ${home.plots.filter((p) => p.unlocked).length}/24</span>
          </div>
          <button class="hm-link-btn" data-help>农场玩法</button>
          <div class="hm-menu">
            <button type="button" class="hm-btn wide" data-nav="avatar">🎨 换 Q 版形象 / 衣橱</button>
            <button type="button" class="hm-btn gold wide" data-nav="blindbox">🎁 奇迹盲盒 · 抽萌宠</button>
            <button type="button" class="hm-btn soft wide" data-nav="arcade">🎮 去游戏厅赢盲盒</button>
          </div>
          <button type="button" class="hm-link-btn" data-close-modal>关闭</button>
        </div>
      `);
    }

    // 由宿主（farm-app.js 等）监听并跳转；未处理时给出提示
    function requestNav(action) {
      const detail = { action, handled: false };
      try { root.dispatchEvent(new CustomEvent('selene:farm-nav', { detail })); } catch {}
      if (!detail.handled) {
        const tips = { avatar: '去桌面打开「Q版形象」App 换装吧～', blindbox: '点右上角「🎁盲盒」即可拆盒抽萌宠～', arcade: '从桌面进入「摸鱼游戏厅」通关可掉落盲盒～' };
        showToast(tips[action] || '暂不支持跳转');
      }
    }

    /* ---------- 输入 ---------- */

    let ptr = null;
    function localPt(e) {
      const r = fieldCv.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * L.W, y: ((e.clientY - r.top) / r.height) * L.H };
    }
    function hitPlot(x, y, tileOnly) {
      if (!L) return -1;
      if (landscape) {
        const hit = landscape.hit(x,y,L.W,L.H);
        if (hit >= 0 || tileOnly) return hit;
        return drawOrder.slice().reverse().find(i => home.plots[i].cropId && Math.abs(centers[i].x-x)<L.sx*.57 &&
          y < centers[i].y && y > centers[i].y-L.sy*2) ?? -1;
      }
      for (let k = drawOrder.length - 1; k >= 0; k--) {
        const idx = drawOrder[k];
        const c = centers[idx];
        if (Math.abs(x - c.x) / L.sx + Math.abs(y - c.y) / L.sy <= 1) return idx;
      }
      if (tileOnly) return -1;
      for (let k = drawOrder.length - 1; k >= 0; k--) {
        const idx = drawOrder[k];
        const p = home.plots[idx];
        const c = centers[idx];
        if (!p.unlocked) continue;
        if (Math.abs(x - c.x) < L.sx * 0.5 && y < c.y && y > c.y - L.sy * 3.4) return idx;
      }
      return -1;
    }
    function onPtrDown(e) {
      if (activeDrawer || modalOpen || !L || e.button !== 0) return;
      if (ptr && !landscape) return;
      const pt = localPt(e);
      try { fieldCv.setPointerCapture(e.pointerId); } catch {}
      if (landscape) {
        fingers.set(e.pointerId,pt);
        if (fingers.size > 1) { ptr = null; return; }
      }
      const idx = hitPlot(pt.x, pt.y, false);
      ptr = { id: e.pointerId, visited: new Set(), swiping: false, x0: pt.x, y0: pt.y };
      if (landscape) { ptr.start = idx; return; }
      if (idx >= 0) { ptr.visited.add(idx); onPlotTap(idx, false); }
    }
    function pinch() {
      const [a,b] = fingers.values();
      return Math.hypot(a.x-b.x,a.y-b.y);
    }
    function onPtrMove(e) {
      const old = fingers.get(e.pointerId);
      if (landscape && old) {
        const distance = fingers.size === 2 && pinch();
        fingers.set(e.pointerId,localPt(e));
        if (distance && pinch()) { landscape.zoom(distance/pinch()); invalidate('world'); return; }
      }
      if (!ptr || e.pointerId !== ptr.id || activeDrawer || modalOpen) return;
      const pt = localPt(e);
      if (!ptr.swiping && Math.hypot(pt.x - ptr.x0, pt.y - ptr.y0) > 10) ptr.swiping = true;
      if (!ptr.swiping) return;
      if (landscape) {
        if (ptr.start < 0) { landscape.rotate(pt.x-old.x,pt.y-old.y); invalidate('world'); return; }
        if (!ptr.visited.size) { ptr.visited.add(ptr.start); onPlotTap(ptr.start,false); }
      }
      const idx = hitPlot(pt.x, pt.y, true);
      if (idx >= 0 && !ptr.visited.has(idx)) { ptr.visited.add(idx); onPlotTap(idx, true); }
    }
    fieldCv.addEventListener('lostpointercapture', onPtrUp);
    function onPtrUp(e) {
      fingers.delete(e.pointerId);
      if (ptr?.id !== e.pointerId) return;
      const tap = landscape && !ptr.swiping && e.type === 'pointerup' && !activeDrawer && !modalOpen;
      const idx = ptr.start;
      ptr = null;
      if (tap && idx >= 0) onPlotTap(idx,false);
    }
    function onWheel(e) {
      if (!landscape || modalOpen || activeDrawer) return;
      e.preventDefault();
      landscape.zoom(Math.exp(e.deltaY*.001));
      invalidate('world');
    }
    fieldCv.addEventListener('wheel',onWheel,{passive:false});
    fieldCv.addEventListener('pointerdown', onPtrDown);
    fieldCv.addEventListener('pointermove', onPtrMove);
    fieldCv.addEventListener('pointerup', onPtrUp);
    fieldCv.addEventListener('pointercancel', onPtrUp);

    container.querySelectorAll('.hm-sbtn[data-open]').forEach((b) => { b.onclick = () => openDrawer(b.dataset.open); });
    barnEl.onclick = () => openDrawer('bag');
    boardEl.onclick = () => openDrawer('orders');
    kennelEl.onclick = () => openDrawer('pet');
    petEl.onclick = () => {
      if (petBubble.classList.contains('show')) petHelp();
      else openDrawer('pet');
    };
    heroEl.onclick = showPlayerMenu;
    $('#hmPlayer').onclick = showPlayerMenu;
    weatherChip.onclick = () => showToast(`${curWeather.icon} ${curWeather.name}：${curWeather.desc} · ${formatSec(home.weatherUntil - Date.now())} 后变天`);
    $('#hmDrawerClose').onclick = closeDrawer;
    drawerBackdrop.addEventListener('click', (e) => { if (e.target === drawerBackdrop) closeDrawer(); });
    fertNBtn.onclick = () => { setTool('fertNormal'); };
    fertGBtn.onclick = () => { setTool('fertGold'); };
    upBtn.onclick = () => { setTool('upgrade'); };
    petHelpBtn.onclick = petHelp;
    careBtn.onclick = careAll;
    harvestBtn.onclick = harvestAll;

    function onKey(e) {
      if (destroyed || !container.isConnected) return;
      const tag = (e.target && e.target.tagName) || '';
      if (/INPUT|TEXTAREA|SELECT/.test(tag) || (e.target && e.target.isContentEditable)) return;
      if (e.key === 'Escape') {
        if (modalOpen) { nextModal(); e.preventDefault(); return; }
        if (activeDrawer) { closeDrawer(); e.preventDefault(); return; }
        if (toolMode !== 'plant') { setTool(toolMode); e.preventDefault(); }
        return;
      }
      if (activeDrawer || modalOpen || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (/^[1-9]$/.test(k)) {
        const avail = CROPS.filter((c) => c.reqLv <= home.level);
        const c = avail[Number(k) - 1];
        if (c) selectSeed(c.id);
      } else if (k === 'h') harvestAll();
      else if (k === 'c') careAll();
      else if (k === 'p') petHelp();
      else if (k === 'f') setTool('fertNormal');
      else if (k === 'g') setTool('fertGold');
      else if (k === 'u') setTool('upgrade');
      else return;
      e.preventDefault();
    }
    document.addEventListener('keydown', onKey);

    /* ---------- 启动 & 计时 ---------- */

    let tickN = 0;
    function tick() {
      if (destroyed) return;
      tickN++;
      const now = Date.now();
      if (!document.hidden && !activeDrawer && !modalOpen && !ptr) activities.visit(now);
      const prevW = curWeather.id, prevPhase = phase.id;
      applyAtmosphere();
      if (phase.id !== prevPhase) fxDirty = true;
      if (prevW !== curWeather.id) {
        showToast(`${curWeather.icon} 天气变为「${curWeather.name}」：${curWeather.desc}`);
        initAmbient();
      }
      let changed = checkRipen(now, false) > 0;
      if (!document.hidden && now - lastPestAt >= 20000) {
        lastPestAt = now;
        if (spawnPests(now)) { changed = true; showToast('🐛 田里冒出了虫子/杂草，快去照料！', { quiet: true }); }
      }
      decayPet(now);
      if (refreshExpiredOrders(now)) changed = true;
      if (dayKey() !== (home.daily && home.daily.day)) { ensureDaily(); changed = true; }
      if (changed || tickN % 10 === 0) persist();
      else syncHud();
      updateCountdowns();
      if (tickN % 5 === 0) renderActors();
    }

    let roTimer = 0;
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
      if (document.hidden) return;
      if (roTimer) cancelAnimationFrame(roTimer);
      roTimer = requestAnimationFrame(() => { roTimer = 0; layout(); });
    }) : null;
    if (ro) ro.observe(stageEl);
    const onWinResize = () => layout();
    if (!ro) root.addEventListener('resize', onWinResize);

    const onSync = () => { renderActors(); syncHud(); if (activeDrawer === 'pet') renderDrawer(); };
    root.addEventListener('selene:pet-changed', onSync);
    root.addEventListener('selene:avatar-changed', onSync);

    applyCustomBg();
    processOffline();
    ensureDaily();
    applyAtmosphere();
    layout();
    renderActors();
    updateToolButtons();
    renderSeedBar();
    persist();
    const tickTimer = setInterval(tick, 1000);
    document.addEventListener('visibilitychange', visibility);
    if (!home.tutorialSeen) {
      home.tutorialSeen = true;
      saveHome(home);
      showHelp();
    }
    showSigninModal();

    return {
      destroy() {
        destroyed = true;
        if (pendingView) stopView();
        document.removeEventListener('visibilitychange', visibility);
        fieldCv.removeEventListener('wheel',onWheel);
        fieldCv.removeEventListener('lostpointercapture',onPtrUp);
        clearInterval(tickTimer);
        if (rafId) root.cancelAnimationFrame(rafId);
        if (roTimer) cancelAnimationFrame(roTimer);
        timers.forEach((id) => clearTimeout(id));
        timers.clear();
        if (ro) ro.disconnect();
        root.removeEventListener('resize', onWinResize);
        document.removeEventListener('keydown', onKey);
        root.removeEventListener('selene:pet-changed', onSync);
        root.removeEventListener('selene:avatar-changed', onSync);
        fieldCv.removeEventListener('pointerdown', onPtrDown);
        fieldCv.removeEventListener('pointermove', onPtrMove);
        fieldCv.removeEventListener('pointerup', onPtrUp);
        fieldCv.removeEventListener('pointercancel', onPtrUp);
        home.lastSeenAt = Date.now();
        saveHome(home);
        spriteCache = new Map();
        fx.parts = [];
      },
    };
  }

  // 食堂和农场交替挂载，每次出餐都从存档核对库存，整笔收入与消耗一次写入。
  root.SeleneFarmKitchen={
    read:loadHome,crops:CROPS,
    serve(id,store,stars) {
      const home=loadHome(), crop=cropById(id);
      if(![1,2,3].includes(stars)) return null;
      let coins=0,xp=0;
      if(crop) {
        if(!['bag','goldBag'].includes(store) || !(home[store][id]>0)) return null;
        const weather=WEATHERS.find(w=>w.id===home.weatherId);
        const unit=Math.round(crop.sell*(home.marketRates[id]||1)*getPetBonus(home).coinMult*(weather?.sellBonus||1));
        coins=Math.ceil(Math.round(unit*(store==='goldBag'?2.5:1))*[0,1.05,1.3,1.6][stars]);
        xp=stars*3;
        home[store][id]--;
      } else if (['egg','sunny','custard'].includes(id) && store==='practice') coins=stars;
      else return null;
      home.coins+=coins;home.dishes++;addFarmXp(home,xp);
      try { localStorage.setItem(HOME_KEY,JSON.stringify(home)); } catch { return null; }
      root.dispatchEvent(new CustomEvent('selene:farm-updated',{detail:home}));
      return {home,coins,xp};
    }
  };
  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['homestead'] = {
    id: 'homestead',
    name: '萌宠家园 · QQ农场',
    badge: '新上线',
    desc: '2.5D全景农场 + 24块可扩建土地 + 20种作物 + 订单/任务/图鉴 + 偷菜',
    gradient: 'linear-gradient(145deg, #4ade80, #16a34a)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M9 20v-6h6v6"/></svg>',
    formatStat: (rec) => (rec?.harvestTotal ? `Lv.${rec.level || 1} · 收获 ${rec.harvestTotal} · 💰${rec.coins || 0}` : '2.5D全景农田 · 20种作物 · 偷菜'),
    create: createHomesteadGame,
  };
})(typeof window !== 'undefined' ? window : globalThis);

;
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


}
