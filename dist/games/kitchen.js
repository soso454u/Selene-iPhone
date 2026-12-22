const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){
addStyle("#launchKitchen { flex-direction:row; align-items:center; justify-content:center; gap:12px; padding:4px; color:#754b31; background:#fff2d9 }\n#launchKitchen svg { width:52px }\n.ki { --ink:#54331f;--soft:#8c6448;--paper:#fffaf0;--wood:#c98d57;--wood-dark:#8f5a35;--sage:#4f7d62;--red:#c94f3d;\n  width:100%;height:100%;display:flex;flex-direction:column;overflow:hidden;color:var(--ink);font:600 14px system-ui,sans-serif;background:#f3dcb6;user-select:none;-webkit-user-select:none }\n.ki * { box-sizing:border-box }\n.ki button { appearance:none;cursor:pointer;font:inherit;border:none;padding:0;background:none;color:inherit;touch-action:manipulation;-webkit-tap-highlight-color:transparent }\n.ki button:active:not(:disabled) { scale:.96 }\n.ki button:focus-visible { outline:3px solid #2f6fb0;outline-offset:2px }\n.ki header,.ki-counter,.ki-footer,.ki-register {display:flex;align-items:center;justify-content:space-between}\n.ki header {flex:none;height:46px;background:var(--paper);border-bottom:2px solid #d9b98f;font-weight:800;font-size:16px}\n.ki header button {padding:12px;font-size:14px}\n.ki main {position:relative;flex:1;min-height:0;container-type:size;display:grid;grid-template-rows:35.5% 7% 23.5% 24% 10%;background:#f3dcb6}\n\n.ki-sprite {display:block;background-repeat:no-repeat}\n.ki-food {aspect-ratio:1;background-image:url('../assets/kitchen-pantry.webp');background-size:700% 400%}\n.ki-dish,.ki-empty {aspect-ratio:224/206;background-image:url('../assets/kitchen-dishes.webp');background-size:600% 400%}\n.ki-face {width:100%;aspect-ratio:320/360;background-image:url('../assets/kitchen-guests.webp');background-size:300% 200%}\n\n.ki-room {position:relative;overflow:hidden;background:#f1cf9c url('../assets/kitchen-room.webp') 30% 34%/auto 132%}\n.ki-register {position:absolute;inset:8px 10px auto;font-size:12px;font-weight:750;z-index:1}\n.ki-register>span {position:relative;display:flex;align-items:center;gap:6px;height:26px;padding:0 11px 0 6px;background:#fffaf0f2;border-radius:13px;box-shadow:0 2px 6px #6b421f38}\n.ki-register .ki-day {padding-left:11px}\n.ki-coin>i {width:17px;height:17px;border-radius:50%;background:radial-gradient(circle at 38% 32%,#ffe9a6,#f0b53b 62%,#cf8a24);box-shadow:inset 0 0 0 2px #fff3c65c}\n.ki-coin u {position:absolute;left:100%;margin-left:6px;color:#a35a10;text-decoration:none;font-weight:850;font-size:14px;text-shadow:0 0 5px #fff8e8,0 0 5px #fff8e8;animation:ki-gain 1.3s ease-out forwards}\n.ki-day em {display:flex;gap:4px}\n.ki-day em i {width:8px;height:8px;border-radius:50%;background:#e2cdb0}\n.ki-day em i.on {background:var(--red)}\n.ki-queue {position:absolute;inset:0;pointer-events:none}\n.ki-guest {position:absolute;bottom:-1px;width:min(40%,59cqh * .37);transform-origin:50% 100%}\n.ki-face {transform-origin:50% 100%;animation:ki-nod 2.8s ease-in-out infinite}\n.ki-guest.first {left:2%;width:min(42%,31cqh)}\n.ki-guest.waiting {left:47%;width:min(26%,20cqh)}\n.ki-guest.tail {left:73%;width:min(26%,20cqh)}\n.ki-guest.tail .ki-face {animation-delay:-.7s}\n.ki-guest.waiting .ki-face {animation-delay:-1.4s}\n.ki[data-stage=served] .first .ki-face {animation:ki-bite .47s ease-in-out 3}\n.ki-meal {position:absolute;width:62%;left:19%;bottom:-3%;filter:drop-shadow(0 3px 3px #4a2a1455)}\n.ki-meal .ki-sprite {width:100%}\n.ki-meal .ki-dish {position:absolute;inset:0;animation:ki-eat 1.4s steps(4) forwards}\n.ki.leaving .ki-guest {transition:left .76s ease-in-out,width .76s ease-in-out}\n.ki.leaving .first {left:-46%}\n.ki.leaving .waiting {left:2%;width:min(42%,31cqh)}\n.ki.leaving .tail {left:47%}\n.ki.leaving .joining {left:73%;width:min(26%,20cqh);animation:ki-enter .76s ease-out}\n.ki.leaving .ki-order,.ki.leaving .ki-meal {opacity:0}\n.ki.reading .ki-meter i {animation-play-state:paused}\n\n.ki-order {position:absolute;left:38%;right:10px;top:42px;display:flex;align-items:center;gap:8px;padding:7px 10px 7px 8px;background:var(--paper);border-radius:14px;box-shadow:0 1px 0 #fff inset,0 5px 14px #6b421f42}\n.ki-order::before {content:'';position:absolute;left:-7px;top:52%;width:16px;height:16px;background:inherit;rotate:45deg;border-radius:3px}\n.ki-order>.ki-dish {position:relative;flex:none;width:clamp(56px,13cqh,78px)}\n.ki-order>div {min-width:0;display:grid;gap:3px}\n.ki-order b {font-size:clamp(13px,2.7cqh,16px);font-weight:800;line-height:1.2}\n.ki-order small {display:flex;gap:4px}\n.ki-order small span {position:relative;width:clamp(20px,4.6cqh,27px);padding:2px;border-radius:7px;background:#f4e6cd}\n.ki-order small .done {background:#d5e5d2}\n.ki-order small .done .ki-food {opacity:.38}\n.ki-order small .done::after,.ki-bins .used::after {content:'';position:absolute;left:50%;top:44%;width:6px;height:11px;border:solid var(--sage);border-width:0 3px 3px 0;transform:translate(-50%,-50%) rotate(42deg)}\n.ki-stock {font-size:11px;font-weight:600;color:var(--soft)}\n.ki-order.say {left:42%;right:auto;min-width:40%;min-height:46px;padding:9px 16px;justify-content:center;font-size:15px;font-weight:800;animation:ki-pop .3s ease-out}\n.ki-stars {display:inline-flex;gap:2px;margin-right:7px;vertical-align:-3px}\n.ki-stars i {width:17px;height:17px;background:#e3d0b3;clip-path:polygon(50% 2%,64% 34%,98% 38%,73% 61%,80% 96%,50% 78%,20% 96%,27% 61%,2% 38%,36% 34%)}\n.ki-stars .on {background:#efa92d;animation:ki-pop .35s ease-out backwards}\n.ki-stars .on:nth-child(2) {animation-delay:.12s}.ki-stars .on:nth-child(3) {animation-delay:.24s}\n\n.ki-counter {position:relative;padding:0 10px 0 12px;gap:10px;background:linear-gradient(#dfaa73,#cb8e58 60%,#b87b48);box-shadow:inset 0 2px #f2cb9a,0 3px 8px #6b421f45;z-index:1}\n.ki-counter ol {flex:1;display:flex;margin:0;padding:0;list-style:none;counter-reset:step}\n.ki-counter li {position:relative;flex:1;display:flex;align-items:center;gap:5px;font-size:12px;font-weight:700;color:#5b3519;counter-increment:step}\n.ki-counter li::before {content:counter(step);display:grid;place-items:center;flex:none;width:19px;height:19px;border-radius:50%;background:#ffffff66;font-size:11px}\n.ki-counter .now {color:#3b1f0c}\n.ki-counter .now::before {background:var(--paper);box-shadow:0 0 0 3px #fff6e45c}\n.ki-counter .done::before {content:'✓';background:var(--sage);color:#fff}\n.ki .ki-book {flex:none;height:28px;padding:0 12px;border-radius:14px;background:var(--paper);color:#7a3f22;font-size:13px;font-weight:800;box-shadow:0 2px 4px #6b421f4d}\n\n.ki-bins {display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(2,minmax(0,1fr));padding:0 8px 4px;background:\n  linear-gradient(#a86d42,#8f5a35) 0 50%/100% 5px no-repeat,linear-gradient(#a86d42,#8f5a35) 0 100%/100% 5px no-repeat,\n  linear-gradient(#6b421f2b,transparent 16px),linear-gradient(#6b421f1f,transparent) 0 calc(50% + 14px)/100% 12px no-repeat,#f7e5c6}\n.ki-bins button {position:relative;display:flex;align-items:center;justify-content:flex-end;flex-direction:column;min-height:0;padding-bottom:6px}\n.ki-bins .ki-food {height:calc(100% - 11px);min-height:0;filter:drop-shadow(0 3px 2px #6b421f40);transition:translate .16s ease-out}\n.ki-bins button:hover:not(:disabled) .ki-food {translate:0 -3px}\n.ki-bins button>span {position:relative;margin-top:-4px;padding:1px 8px;border-radius:7px;background:var(--paper);font-size:11px;font-weight:700;line-height:15px;box-shadow:0 1px 2px #6b421f45}\n.ki-bins .used .ki-food {opacity:.32}\n.ki-bins .used::after {width:9px;height:17px;border-width:0 4px 4px 0;top:38%}\n.ki:not([data-stage=prep]) .ki-bins {filter:saturate(.72) brightness(.97)}\n.ki-bins .ki-flying {position:absolute;bottom:21px;z-index:4;pointer-events:none;opacity:1}\n\n.ki-work {position:relative;display:flex;align-items:flex-end;justify-content:center;gap:2%;min-height:0;padding:0 2% 6px;background:linear-gradient(#0000 0 74%,#e0b98233),repeating-linear-gradient(90deg,#e9c999 0 1px,transparent 1px 25%),#f0d5aa;container-type:size}\n.ki-work button {position:relative;height:100%}\n.ki-pan {width:min(54%,122cqh)}\n.ki-plate {width:44%}\n.ki-pan>span,.ki-plate>span {position:absolute;display:block}\n.ki-stove {left:4%;right:4%;bottom:0;aspect-ratio:400/274;background:url('../assets/kitchen-stove.webp') 50%/100% 100%}\n.ki-fire {left:29%;width:42%;bottom:39%;height:20%;border-radius:50%;opacity:0;background:radial-gradient(#ffdf7a 8%,#ff9a3c 42%,#ff6a2a88 62%,transparent 72%)}\n.ki:is([data-stage=stir],[data-stage=heat]) .ki-fire {opacity:1;animation:ki-fire .5s ease-in-out infinite alternate}\n.ki-skillet {left:21%;width:61%;bottom:35%;aspect-ratio:400/378;background:url('../assets/kitchen-pan.webp') 50%/100% 100%;transform-origin:45% 80%}\n.ki-skillet i {position:absolute;left:5%;top:14%;width:76%;height:60%;pointer-events:none}\n.ki-skillet .ki-dish {display:block;width:100%;height:100%;aspect-ratio:auto;background:none;overflow:visible;animation:ki-toss .28s ease-out}\n.ki-steam {left:26%;width:40%;top:-6%;height:34%;pointer-events:none;opacity:0}\n.ki-steam u {position:absolute;bottom:0;left:12%;width:26%;height:70%;border-radius:50%;background:#fff;filter:blur(7px);opacity:0;animation:ki-steam 1.9s ease-out infinite}\n.ki-steam u:nth-child(2) {left:42%;animation-delay:.6s}.ki-steam u:nth-child(3) {left:68%;animation-delay:1.2s}\n.ki:is([data-stage=stir],[data-stage=heat]) .ki-steam {opacity:1}\n.ki[data-stage=stir] .ki-skillet {animation:ki-hint 1.5s ease-in-out infinite}\n.ki-plate::before {content:'';position:absolute;inset:auto 0 2%;aspect-ratio:380/162;background:url('../assets/kitchen-mat.webp') 50%/100% 100%}\n.ki-plate>span {left:14%;width:72%;bottom:14%;filter:drop-shadow(0 4px 3px #54331f40)}\n.ki-plate .ki-sprite {width:100%}\n.ki[data-stage=ready] .ki-plate .ki-dish {animation:ki-plate .4s ease-out}\n.ki[data-stage=ready] .ki-plate>span {animation:ki-hint 1.5s .5s ease-in-out infinite}\n\n.ki-footer {background:var(--paper);box-shadow:0 -2px 8px #6b421f2e;padding:0 12px 0 16px;gap:14px;z-index:1}\n.ki-note {flex:1;min-width:0;font-size:12px;line-height:1.35;color:var(--soft)}\n.ki-note b {display:block;font-size:15px;font-weight:800;color:var(--ink)}\n.ki .ki-action,.ki-menu section>button {height:min(44px,82%);min-width:132px;padding:0 20px;border-radius:22px;background:var(--red);color:#fff;font-size:16px;font-weight:800;box-shadow:0 3px #96362a}\n.ki .ki-action:active:not(:disabled) {translate:0 2px;box-shadow:0 1px #96362a}\n.ki[data-stage=prep] .ki-action {background:#f1dcbc;color:#6b3d1f;box-shadow:0 3px #d3b388}\n.ki .ki-action:disabled {background:#efdfc6;color:#7d5a3f;box-shadow:none}\n.ki-meter {position:relative;height:14px;border-radius:7px;margin:3px 0 7px;background:linear-gradient(90deg,#e58a5b 0 17%,#f6cf77 17% 36%,#6fb07b 36% 64%,#f6cf77 64% 83%,#e58a5b 83%);box-shadow:inset 0 1px 3px #54331f59}\n.ki-meter i {position:absolute;top:-4px;left:0;margin-left:-4px;width:8px;height:22px;background:var(--ink);border:2px solid #fff;border-radius:5px;box-shadow:0 1px 4px #54331f80;animation:ki-heat 1.25s linear infinite alternate}\n\n.ki-menu:not([hidden]) {position:absolute;inset:0;background:#3a221194;display:flex;align-items:flex-end;z-index:3;animation:ki-fade .18s ease-out}\n.ki-menu section {display:flex;flex-direction:column;gap:8px;max-height:88cqh;width:100%;padding:18px 14px 14px;background:var(--paper);border-radius:22px 22px 0 0;animation:ki-sheet .26s cubic-bezier(.22,1,.36,1)}\n.ki-menu section>b {font-size:18px;padding:0 4px}\n.ki-menu p {margin:-4px 0 2px;padding:0 4px;font-size:12px;font-weight:500;color:var(--soft)}\n.ki-menu section>div {display:grid;grid-template-columns:repeat(3,1fr);gap:8px;overflow:auto;overscroll-behavior:contain;padding:2px}\n.ki-recipe {position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;padding:8px 6px 9px;border-radius:14px;background:#f7ead2}\n.ki-recipe .ki-dish {width:min(78px,88%)}\n.ki-recipe span {margin-top:3px;font-size:13px;font-weight:750}\n.ki-recipe small {margin-top:2px;font-size:11px;font-weight:500;line-height:1.35;color:var(--soft)}\n.ki-recipe em {position:absolute;left:6px;top:6px;padding:1px 6px;border-radius:7px;background:#fffaf0e8;font-style:normal;font-size:11px;font-weight:700;color:var(--soft)}\n.ki-recipe.current {background:#dfead9;box-shadow:inset 0 0 0 2px var(--sage)}\n.ki-recipe.current em {background:var(--sage);color:#fff}\n.ki-menu label {display:flex;align-items:center;justify-content:center;gap:6px;min-height:36px;font-size:13px}\n.ki-menu input {width:18px;height:18px;accent-color:var(--sage)}\n.ki-menu section>button {flex:none;height:44px}\n.ki[data-stage=served] .ki-book {visibility:hidden}\n\n@keyframes ki-enter {from{left:104%}}\n@keyframes ki-bite {50%{transform:translateY(4%) rotate(-3deg) scaleY(.95)}}\n@keyframes ki-eat {from{clip-path:inset(0)}to{clip-path:inset(82% 0 0 0)}}\n@keyframes ki-plate {from{opacity:.4;transform:translate(-90%,-46%) rotate(-22deg)}}\n@keyframes ki-heat {to{left:100%}}\n@keyframes ki-nod {50%{transform:scaleY(.982)}}\n@keyframes ki-toss {from{transform:translateY(-24px) rotate(-14deg)}}\n@keyframes ki-fire {from{transform:scale(.92,.86)}to{transform:scale(1.06,1.12)}}\n@keyframes ki-steam {30%{opacity:.62}to{opacity:0;transform:translateY(-95%) scale(1.5)}}\n@keyframes ki-hint {50%{translate:0 -3px}}\n@keyframes ki-pop {from{opacity:0;transform:scale(.6)}70%{transform:scale(1.08)}}\n@keyframes ki-gain {15%{opacity:1}70%{opacity:1;transform:translateY(-2px)}to{opacity:0;transform:translateY(-12px)}}\n@keyframes ki-fade {from{opacity:0}}\n@keyframes ki-sheet {from{transform:translateY(36px)}}\n@media(prefers-reduced-motion:reduce){.ki *,.ki *::before {animation-duration:.01ms!important;animation-iteration-count:1!important;transition:none!important}.ki-meter i {animation-duration:2.4s!important;animation-iteration-count:infinite!important}.ki-steam {display:none!important}}\n\n@container (max-height:520px){\n  .ki-order {top:36px;padding:5px 8px 5px 6px}\n  .ki-register {top:5px}\n  .ki-register>span {height:23px}\n  .ki-bins button>span {line-height:13px;padding-inline:6px}\n  .ki .ki-action {min-width:112px}\n}\n@media(max-height:610px){\n  #appMount .ph-home{gap:10px;padding:12px}\n  .ph-home .ph-app-tile{padding-block:8px;gap:4px}\n  .ph-home .ph-widget{padding:10px}\n  .ph-home .ph-app-icon{width:48px;height:48px}\n}\n".replace(/\.\.?\/assets\/([\w.-]+)/g,(_,file)=>asset(file)));
// 小熊食堂的插画精灵。图集在 kitchen.css 里引用一次，这里只负责定位到某一格。
(function(root){
  'use strict';
  const PANTRY='egg rice milk butter onion salt sugar pepper cabbage lemon tomato strawberry grape corn blueberry peach watermelon carrot potato rose cherry pumpkin tulip pineapple sakurafruit mango goldapple sunflower'.split(' ');
  const DISHES='egg custard sunny cabbage strawberry tomato carrot potato corn sunflower watermelon lemon grape peach blueberry cherry rose pineapple mango pumpkin tulip goldapple sakurafruit plate'.split(' ');
  const GUESTS=['小熊','兔兔','橘猫','浣熊','白熊','狐狸'];
  const cell=(cls,i,cols,rows)=>`<i class="${cls}" aria-hidden="true" style="background-position:${i%cols*100/(cols-1)}% ${Math.floor(i/cols)*100/(rows-1)}%"></i>`;
  root.SeleneBistroArt={
    guests:GUESTS,
    guest:n=>cell('ki-sprite ki-face',n%GUESTS.length,3,2),
    food:id=>cell('ki-sprite ki-food',Math.max(0,PANTRY.indexOf(id)),7,4),
    dish:id=>cell('ki-sprite ki-dish',DISHES.indexOf(id),6,4),
    plate:()=>cell('ki-sprite ki-empty',DISHES.indexOf('plate'),6,4)
  };
})(window);

;
// 锅里的样子。只画可食用的部分；装盘后的成品用插画，见 bistro-art.js。
(function(root){
  'use strict';
  const dishes={
    sunny:['fried','#ffc023','#da8128'],custard:['pudding','#ffdf9a','#bf582b'],
    egg:['rice','#ffc52e','#c87915'],cabbage:['leaves','#95cc46','#468533'],tomato:['soup','#ee5931','#ad3721'],
    carrot:['roast','#ff933b','#c25129'],potato:['cake','#f7b63c','#bf6228'],corn:['roast','#ffe150','#ca8e18'],
    strawberry:['jam','#f76162','#a32342'], grape:['jam','#a775ca','#6f428a'],sunflower:['cake','#efca77','#9b632c'],
    watermelon:['jelly','#fe7863','#bc424c'],lemon:['tart','#ffd84c','#eb9a23'],peach:['tart','#ffb578','#e77361'],
    blueberry:['cake','#7869ac','#463974'],cherry:['jelly','#c43852','#861538'],rose:['cake','#ff9da8','#c8496e'],
    pineapple:['rice','#ffcb36','#b97417'],mango:['rice','#ffb027','#d67228'],pumpkin:['soup','#ffa22b','#c9641b'],
    tulip:['tart','#ff8b6a','#da4263'],goldapple:['roast','#ffd85e','#cf6d26'],sakurafruit:['jelly','#ffb3c3','#df6686']
  };
  function picture(id,stage,used,stirs) {
    const [kind,base,dark]=dishes[id];
    // 布丁、羹汤和糕点出锅后才成形，在锅里始终是拌匀的食材。
    const done=stage==='heat'&&['fried','rice','leaves','roast'].includes(kind);
    const savory=['egg','cabbage','tomato','carrot','potato','corn','pumpkin','pineapple'].includes(id);
    const rand=root.SeleneAntiCheat.createSeededRng('food-'+id+'-'+stirs);
    const pick=a=>a[Math.floor(rand()*a.length)];
    const f=n=>Number(n.toFixed(1));
    const parts=[];
    const add=s=>parts.push(s);
    const oval=(x,y,w,h,color,line='none',a=0)=>add(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${w}" ry="${h}" fill="${color}" stroke="${line}" transform="rotate(${f(a)} ${f(x)} ${f(y)})"/>`);
    const path=(d,fill,line='none',width=1)=>add(`<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${width}"/>`);
    const stamp=(x,y,a,scale,draw)=>{add(`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${f(scale)})">`);draw();add('</g>')};
    const scatter=(n,x,y,w,h,draw)=>{
      const pts=Array.from({length:n},()=>{const theta=rand()*6.283,r=Math.sqrt(rand());return [x+r*w*Math.cos(theta),y+r*h*Math.sin(theta)]});
      for(const [u,v] of pts.sort((a,b)=>a[1]-b[1])) stamp(u,v,rand()*170-85,.72+rand()*.44,draw);
    };
    const rice=()=>oval(0,0,4.6,2.25,pick(['#fff3bc','#fff9db','#ffe095','#ffce69']),'#dca25e');
    const onion=()=>{oval(0,1,4.4,3.3,'#347533');oval(0,-.7,4.4,3,'#70b53b','#327733');oval(.4,-.6,2.3,1.2,'#dcf488')};
    const curd=()=>{path('M-8-1Q-7-6-2-4Q1-8 4-4Q11-3 6 2Q6 7 1 5Q-8 8-8-1Z','#ffbd1d','#d98315');path('M-6-1Q-4-4-2-2L2-4L5-1L2 1L-2 0L-5 3Z','#ffea77')};
    const chunk=()=>{path('M-7-5Q0-8 7-4L6 5L-6 6Z',base,dark,1.3);path('M-6 2L6 1V5L-6 6Z',dark);path('M-4-3L2-4','none','#fff5bc',1.8)};
    const berry=()=>{oval(0,1,6,6,dark);oval(0,-1,5.5,5,base);oval(-2,-3,1.8,1.2,'#fff4df')};
    const leaf=()=>{path('M0 18Q-14 15-13 7Q-21-2-12-7Q-10-21 2-14Q16-17 13-6Q22 6 0 18Z',pick(['#63a831','#85bd41','#aed857']),'#417338',1.6);path('M0 18L-3 4L-11-5L-2 1L0-12L2 4L10-2L4 8L3 17Z','#eff7b0')};
    const mint=()=>stamp(81,34,-15,.67,()=>{stamp(-9,0,-51,1,leaf);stamp(9,-3,38,.85,leaf)});
    if(used.length) oval(80,75,62,34,'#68351944');
    if(!done) {
      const mixed=stirs>0;
      if(used.includes('milk'))oval(80,64,52,26,'#fff4cf','#e2b177');
      if(used.includes('butter'))oval(66,62,35,21,'#fecc4888','#f6dc65');
      if(used.includes('rice'))scatter(118,mixed?80:98,63,mixed?55:32,mixed?31:22,rice);
      if(used.includes(id)||used.includes('egg')) {
        if(used.includes('egg')&&(!mixed||id==='sunny')){path('M18 65Q13 37 40 41Q65 17 76 45Q96 64 73 81Q41 96 18 65Z','#fff4d8','#ddb466',1.5);oval(49,57,17,15,'#ffa622','#e18813');oval(45,52,7,4,'#ffdc65','none',-25)}
        else if(id==='cabbage')scatter(9,80,59,46,27,leaf);
        else scatter(mixed?27:18,80,62,49,29,id==='egg'?curd:chunk);
      }
      if(used.includes('onion'))scatter(19,74,59,47,27,onion);
      if(used.some(i=>['salt','sugar','pepper'].includes(i)))scatter(42,76,62,44,25,()=>oval(0,0,1.3,.95,used.includes('pepper')?'#562e27':'#fffaf0'));
    } else if(kind==='fried') {
      path('M20 77Q4 47 32 41Q43 13 80 24Q106 13 125 41Q157 61 128 84Q102 109 77 93Q38 109 20 77Z','#ffedc1','#ad562c',4);
      oval(79,57,29,24,'#ffa11a','#da6920');oval(73,52,22,16,'#ffbb27');oval(68,48,8,4,'#fff4b5','none',-22);
      scatter(54,80,60,53,29,()=>oval(0,0,1.2,1,'#632e25'));
      scatter(10,42,80,23,7,onion);
    } else if(kind==='rice') {
      path('M16 72C16 52 33 19 79 18C122 18 142 48 143 73C138 110 26 114 16 72Z','#d28a31','#924d26',2);
      oval(80,60,60,38,'#ffcd68');scatter(226,80,59,59,38,rice);
      scatter(36,79,58,56,34,id==='egg'?curd:chunk);
      scatter(55,80,58,58,33,rice);
      if(savory){scatter(32,80,58,56,34,onion);scatter(17,80,56,56,32,()=>{oval(0,0,3.2,3,'#ea6527','#bd4c1e');oval(-.6,-1,1.5,1,'#ffa137')})}
      else mint();
    } else if(kind==='leaves') {
      scatter(22,79,61,49,28,leaf);scatter(12,80,62,48,26,()=>oval(0,0,5,3,'#fff2ae','#cb9141'));scatter(13,80,61,44,27,onion);
    } else {
      scatter(32,80,62,55,31,chunk);scatter(14,81,57,47,26,savory?onion:berry);mint();
    }
    if(stirs) for(const x of [55,79,104])path(`M${x} 25q-9-10 0-17t0-13`,'none','#fffcdfac',4);
    return `<svg class="ki-dish" viewBox="0 0 160 120" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${parts.join('')}</svg>`;
  }
  root.SeleneDish={picture};
})(window);

;
// 来客和订单分别抽取，避免刚离开的客人或刚做过的菜马上重复。
(function(root){
  'use strict';
  function pick(list){return list[Math.floor(Math.random()*list.length)]}
  function line(){
    const queue=[];
    function join(){queue.unshift(pick([0,1,2,3,4,5].filter(i=>!queue.includes(i))))}
    for(let i=0;i<3;i++)join();
    return {queue,advance(){join();queue.pop()}};
  }
  function choose(menu,previous,allowGold){
    const candidates=menu.filter(m=>m.id!==previous && (allowGold||m.store!=='goldBag'));
    const farm=candidates.filter(m=>m.store!=='practice');
    const basics=candidates.filter(m=>m.store==='practice');
    return pick(farm.length&&Math.random()<.72?farm:basics);
  }
  function needs(m){return [m.store==='practice'?'egg':m.id,m.side,...(m.id==='egg'?['onion']:[]),m.spice]}
  root.SeleneBistroOrders={line,choose,needs};
})(window);

;
// 独立小熊食堂。仅上菜时结算。看菜谱、试做、退出都不预扣库存。
(function(root){
  'use strict';
  const practice=[
    {dish:'葱花蛋炒饭',id:'egg',side:'rice',spice:'salt'},
    {dish:'奶香布丁',id:'custard',side:'milk',spice:'sugar'},
    {dish:'黄油煎蛋',id:'sunny',side:'butter',spice:'pepper'}
  ];
  const names={egg:'鸡蛋',milk:'牛奶',rice:'米饭',onion:'葱花',butter:'黄油',salt:'盐',sugar:'糖',pepper:'胡椒'};
  function mount(container,{onExit,onFarm}) {
    const {food,guest,dish,plate}=root.SeleneBistroArt;
    const farm=root.SeleneFarmKitchen, recipes=root.SeleneFarmActivities.recipes;
    const app=document.createElement('section');app.className='ki';container.replaceChildren(app);
    const $=sel=>app.querySelector(sel);
    let home,menu,order,needs,used,stirs,stars,result;
    const orders=root.SeleneBistroOrders, line=orders.line();
    let allowGold=false, timer=0;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const guestSlot=(n,cls)=>`<div class="ki-guest ${cls}" data-guest="${n}">${guest(n)}</div>`;
    const steps=['备料','翻炒','出锅','上菜'];
    const starRow=n=>`<span class="ki-stars" aria-label="${n} 星">${[1,2,3].map(i=>`<i class="${i<=n?'on':''}"></i>`).join('')}</span>`;
    const register=(day,done)=>`<span class="ki-coin"><i></i><b>${home.coins}</b></span><span class="ki-day">第 ${day} 天<em aria-label="今天已招待 ${done} 位，共 3 位">${[1,2,3].map(i=>`<i class="${i<=done?'on':''}"></i>`).join('')}</em></span>`;
    // 食材从格子飞进锅里，只是装饰，不影响下锅判定。
    function toss(button){
      const sprite=button.querySelector('.ki-food');
      if(reduced||!sprite.animate)return;
      const from=sprite.getBoundingClientRect(),to=$('.ki-pan').getBoundingClientRect(),scale=from.width/sprite.offsetWidth||1;
      const flying=sprite.cloneNode();
      flying.classList.add('ki-flying');
      sprite.after(flying);
      const dx=(to.left+to.width*.42-from.left-from.width/2)/scale,dy=(to.top+to.height*.3-from.top-from.height/2)/scale;
      flying.animate([{transform:'none'},{transform:`translate(${dx*.55}px,${Math.min(dy*.2,0)-34}px) rotate(80deg) scale(1.1)`,offset:.45},{transform:`translate(${dx}px,${dy}px) rotate(200deg) scale(.55)`,opacity:.5}],{duration:430,easing:'ease-in'}).finished.catch(()=>{}).then(()=>flying.remove());
    }
    function start() {
      home=farm.read();
      menu=[];
      for(const store of ['bag','goldBag']) for(const crop of farm.crops) {
        const {id,name}=crop, qty=home[store][id];
        if(!qty) continue;
        const sweet=!['cabbage','tomato','carrot','potato','corn','pumpkin','pineapple'].includes(id);
        menu.push({id,store,qty,name,dish:recipes[id],side:['pineapple','mango'].includes(id)?'rice':sweet?'milk':id==='cabbage'?'onion':'butter',spice:sweet?'sugar':id==='potato'?'pepper':'salt'});
      }
      menu.push(...practice.map(m=>({...m,name:'鸡蛋',store:'practice'}))); 
      order=orders.choose(menu,order?.id,allowGold);
      needs=orders.needs(order);
      used=[];stirs=0;stars=0;result=null;
      const ingredient=needs[0];
      const [last,second,first]=line.queue;
      const hasGold=menu.some(m=>m.store==='goldBag');
      const available=[ingredient,'rice','milk','butter','onion','salt','sugar','pepper'];
      const practiceOrder=order.store==='practice';
      app.innerHTML=`<header><button data-do="exit">‹ 桌面</button><b>小熊食堂</b><button data-do="farm">农场 ›</button></header>
        <main><div class="ki-room"><div class="ki-register">${register(Math.floor(home.dishes/3)+1,home.dishes%3)}</div>
          <div class="ki-queue">${guestSlot(last,'tail')}${guestSlot(second,'waiting')}${guestSlot(first,'first')}</div>
          <div class="ki-order">${dish(order.id)}<div><b>${order.dish}</b><small></small><span class="ki-stock">${practiceOrder?'练习餐，不耗库存':`${order.store==='goldBag'?'金色':'普通'}食材，库存 ${order.qty}`}</span></div></div></div>
          <div class="ki-counter"><ol>${steps.map(t=>`<li>${t}</li>`).join('')}</ol><button class="ki-book" data-do="book">菜谱</button></div>
          <div class="ki-bins">${available.map(id=>`<button data-food="${id}">${food(id)}<span>${names[id]||order.name}</span></button>`).join('')}</div>
          <div class="ki-work"><button class="ki-pan" aria-label="翻炒" data-do="stir"><span class="ki-stove"></span><span class="ki-fire"></span><span class="ki-skillet"><i></i></span><span class="ki-steam"><u></u><u></u><u></u></span></button><button class="ki-plate" aria-label="上菜" data-do="serve"><span></span></button></div>
          <div class="ki-footer"><div class="ki-note" aria-live="polite"></div><button class="ki-action" data-do="next"></button></div>
          <div class="ki-menu" hidden><section><b>今天的菜谱</b>
            <p>客人自己点餐，上菜才扣库存</p>
            <div>${menu.map(m=>`<div class="ki-recipe ${m===order?'current':''}">${dish(m.id)}
              <span>${m.dish}</span><small>${orders.needs(m).map(i=>names[i]||m.name).join('、')}</small>
              <em>${m===order?'本单':m.store==='practice'?'练习':(m.store==='goldBag'?'金色 ':'')+'×'+m.qty}</em></div>`).join('')}</div>
            ${hasGold?`<label><input type="checkbox" id="kiGold" ${allowGold?'checked':''}> 从下一单起可用金色食材</label>`:''}
            <button data-do="close">回到灶台</button></section></div></main>`;
      app.dataset.stage='prep';
      app.classList.remove('leaving');
      if(hasGold) $('#kiGold').onchange=e=>{allowGold=e.target.checked};
      update();
    }
    function update() {
      const missing=needs.filter(i=>!used.includes(i));
      const status=result?'served':stars?'ready':missing.length?'prep':stirs<3?'stir':'heat';
      app.dataset.stage=status;
      const step=['prep','stir','heat','ready','served'].indexOf(status);
      $('.ki-order small').innerHTML=needs.map(id=>`<span class="${used.includes(id)?'done':''}" title="${names[id]||order.name}">${food(id)}</span>`).join('');
      app.querySelectorAll('.ki-counter li').forEach((li,i)=>{li.className=i<step?'done':i===step?'now':''});
      for(const b of app.querySelectorAll('[data-food]')) {
        b.disabled=used.includes(b.dataset.food)||status!=='prep';
        b.classList.toggle('used',used.includes(b.dataset.food));
      }
      $('.ki-note').innerHTML=({prep:`<b>按单放食材</b>还差 ${missing.length} 样`,stir:`<b>点锅翻炒</b>${stirs} / 3`,heat:'<div class="ki-meter"><i></i></div>指针走到绿色时出锅',ready:`<b>${['','火候一般','火候不错','火候刚好'][stars]}</b>端给客人吧`,served:`${starRow(stars)}金币 +${result?.coins}，经验 +${result?.xp}`})[status];
      $('.ki-action').textContent=({prep:'查看菜谱',stir:'翻炒',heat:'出锅',ready:'上菜',served:home.dishes%3===0?'次日开店':'下一位'})[status];
      $('.ki-skillet i').innerHTML=used.length&&!stars?root.SeleneDish.picture(order.id,status,used,stirs):'';
      if(stirs && !stars) $('.ki-skillet').animate([{transform:'rotate(-7deg) translateY(-12px)'},{transform:'none'}],{duration:260});
      $('.ki-plate span').innerHTML=stars&&!result?dish(order.id):plate();
      if(result) dine();
    }
    function dine(){
      $('.ki-order').classList.add('say');
      $('.ki-order').textContent='开动啦！';
      $('.ki-book').disabled=true;
      $('.ki-action').textContent='用餐中';
      $('.ki-action').disabled=true;
      $('.ki-register').innerHTML=register(Math.ceil(home.dishes/3),(home.dishes-1)%3+1);
      $('.ki-coin').insertAdjacentHTML('beforeend',`<u>+${result.coins}</u>`);
      $('.ki-guest.first').insertAdjacentHTML('beforeend',`<div class="ki-meal">${plate()}${dish(order.id)}</div>`);
      timer=setTimeout(()=>{
        $('.ki-order').innerHTML=starRow(stars)+['','能吃饱就很好！','谢谢招待！','太好吃了！'][stars];
        $('.ki-action').textContent=home.dishes%3===0?'次日开店':'下一位';
        timer=setTimeout(()=>{
          app.classList.add('leaving');
          line.advance();
          $('.ki-queue').insertAdjacentHTML('afterbegin',guestSlot(line.queue[0],'joining'));
          timer=setTimeout(start,reduced?100:840);
        },reduced?400:650);
      },reduced?500:1550);
    }
    app.onclick=e=>{
      const button=e.target.closest('button');if(!button||button.disabled)return;
      const {food:id,do:action}=button.dataset;
      if(action==='exit')return onExit();
      if(action==='farm')return onFarm();
      if(result)return;
      if(action==='close'){ $('.ki-menu').hidden=true;app.classList.remove('reading');return; }
      const stage=app.dataset.stage;
      if(action==='book'||(action==='next'&&stage==='prep')){ $('.ki-menu').hidden=false;app.classList.add('reading');return; }
      if(stage==='prep'&&id){
        if(!needs.includes(id))return $('.ki-note').innerHTML=`<b>客人没点${names[id]}</b>换一样吧`;
        toss(button);
        used.push(id);
      } else if(stage==='stir'&&['stir','next'].includes(action)) stirs++;
      else if(stage==='heat'&&action==='next') {
        const bar=$('.ki-meter').getBoundingClientRect(),pin=$('.ki-meter i').getBoundingClientRect();
        const err=Math.abs((pin.left+pin.width/2-bar.left)/bar.width-.5);
        stars=err<=.14?3:err<=.33?2:1;
      } else if(stage==='ready'&&['next','serve'].includes(action)) {
        result=farm.serve(order.id,order.store,stars);
        if(!result){start();$('.ki-note').textContent='库存或存储空间不足，本单未扣款';return}
        home=result.home;
      } else return;
      update();
    };
    start();
    return {destroy(){clearTimeout(timer);app.onclick=null;app.remove()}};
  }
  root.SeleneKitchenApp={mount};
})(window);


}
