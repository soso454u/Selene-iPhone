const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){
addStyle("#launchKitchen { flex-direction:row; align-items:center; justify-content:center; gap:12px; padding:4px; color:#754b31; background:#fff2d9 }\n#launchKitchen svg { width:52px }\n.ki { width:100%;height:100%;display:flex;flex-direction:column;overflow:hidden;color:#633e2e;font:600 14px system-ui,sans-serif;background:#f5d4a3;user-select:none;-webkit-user-select:none }\n.ki * { box-sizing:border-box }\n.ki button { appearance:none;cursor:pointer;font:inherit;border:none;padding:0;background:none;color:inherit;touch-action:manipulation;-webkit-tap-highlight-color:transparent }\n.ki button:active:not(:disabled) { scale:.96 }\n.ki header,.ki-counter,.ki-footer,.ki-register {display:flex;align-items:center;justify-content:space-between}\n.ki header {flex:none;height:46px;background:#fff8e7;border-bottom:3px solid #855139;font-weight:800;font-size:16px}\n.ki header button {padding:12px;font-size:14px}\n.ki main {position:relative;flex:1;min-height:0;container-type:size;display:grid;grid-template-rows:32% 7% 24% 26% 11%;background:repeating-linear-gradient(90deg,#edbc89 0 2px,#f7d7a7 3px 62px,#f3cc96 62px 66px)}\n.ki-room {position:relative;overflow:hidden;background:#a3b99b}\n.ki-hall {position:absolute;width:100%;height:100%;object-fit:cover;inset:0}\n.ki-register {position:absolute;inset:6px 8px auto;font-weight:800;font-size:12px}\n.ki-register span {border:2px solid #965c43;padding:4px 10px;background:#fff7dd;border-radius:20px;box-shadow:0 2px #91573564}\n.ki-queue {position:absolute;inset:39% 0 -3%;pointer-events:none}\n.ki-guest {position:absolute;bottom:0;width:30%;height:100%;transform-origin:50% 100%;filter:drop-shadow(0 3px #6632203b)}\n.ki-guest>svg {width:100%;height:100%;display:block;transform-origin:50% 100%;animation:ki-nod 2.5s ease-in-out infinite}\n.ki-guest.tail {left:-5%;transform:scale(.8)}\n.ki-guest.waiting {left:16%;transform:scale(.88)}\n.ki-guest.first {left:40%}\n.ki-guest.tail>svg {animation-delay:-.7s}\n.ki-guest.waiting>svg {animation-delay:-1.4s}\n.ki[data-stage=served] .first>svg {animation:ki-bite .47s ease-in-out 3}\n.ki-meal {position:absolute;width:68%;height:53%;left:16%;bottom:-6%;animation:ki-lift .45s ease-out 3 alternate}\n.ki-meal svg {position:absolute;inset:0;width:100%;height:100%}\n.ki-meal .ki-dish {inset:6% 10%;width:80%;height:70%;animation:ki-eat 1.4s steps(3) forwards}\n.ki.leaving .ki-guest {transition:left .76s ease-in-out,transform .76s ease-in-out}\n.ki.leaving .first {left:106%;transform:rotate(8deg)}\n.ki.leaving .waiting {left:40%;transform:scale(1)}\n.ki.leaving .tail {left:16%;transform:scale(.88)}\n.ki.leaving .joining {left:-5%;transform:scale(.8);animation:ki-enter .76s ease-out}\n.ki.leaving .ki-order,.ki.leaving .ki-meal {opacity:0}\n.ki.reading .ki-meter i {animation-play-state:paused}\n@keyframes ki-enter {from{left:-36%}}\n@keyframes ki-bite {50%{transform:translateY(4%) rotate(-4deg) scaleY(.94)}}\n@keyframes ki-lift {50%{transform:translateY(-17%) rotate(4deg)}}\n@keyframes ki-eat {to{clip-path:inset(100% 0 0 0)}from{clip-path:inset(0 0 0 0)}}\n@media(prefers-reduced-motion:reduce){.ki .ki-guest,.ki .ki-guest * {animation:none!important;transition:none!important}}\n.ki-order {position:absolute;left:25%;top:19%;text-align:center;background:#fffcf2;border:2px solid #905537;box-shadow:0 3px #743c2938;border-radius:16px;min-width:46%;padding:5px 9px;font-size:clamp(13px,2.4cqh,17px)}\n.ki-order:before {content:'';position:absolute;bottom:-7px;left:65%;background:#fffcf2;width:10px;height:10px;rotate:45deg;border:solid #905537;border-width:0 2px 2px 0}\n.ki-order small {display:block;font-size:11px;color:#976143}\n.ki-order .done {text-decoration:line-through;color:#55866e}\n.ki .ki-book,.ki .ki-action,.ki-menu section>button {border-radius:12px;background:#487660;color:#fff9e3;border:2px solid #355848;box-shadow:0 3px #354a38;padding:8px 15px;min-width:80px;font-weight:800}\n.ki .ki-book {position:absolute;right:3%;bottom:5%;min-width:0;padding:8px 12px;background:#fff0c7;color:#713d2c;border-color:#965832;box-shadow:0 3px #7b482b}\n.ki-counter {padding:0 4%;background:#e39f61;border-block:3px solid #925233;box-shadow:inset 0 3px #ffc681,0 4px #b67446;font-size:13px}\n.ki-counter span{font-size:11px}\n.ki-bins {display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(2,minmax(0,1fr));gap:7px 5px;padding:1.6cqh 3% .7cqh}\n.ki-bins button {display:flex;align-items:center;justify-content:center;flex-direction:column;min-height:0;font-size:11px;line-height:14px;border:2px solid #ae6c45;border-radius:11px;background:#fff1ce;box-shadow:inset 0 3px #e8c498,0 3px #ac633f;overflow:hidden}\n.ki-bins button:nth-child(-n+4) {background:#e2b283;border-color:#8a4b32;box-shadow:inset 0 3px #ac6446,0 3px #8a4a32;color:#512e20}\n.ki-bins button:disabled {opacity:.68;box-shadow:none}\n.ki-bins svg {height:calc(100% - 16px);max-width:90%}\n.ki-work {display:flex;align-items:center;justify-content:space-between;min-height:0;padding:2% 2% 0}\n.ki-work button{position:relative;width:56%;height:100%}\n.ki-work .ki-plate {width:44%;background:repeating-linear-gradient(90deg,#fff8 0 10px,transparent 10px 20px),repeating-linear-gradient(#fffa 0 10px,transparent 10px 20px),#d98958;height:84%;border-radius:12px}\n.ki-work button>svg {width:100%;height:100%}\n .ki-work i {position:absolute;top:41%;left:45%;width:73%;height:69%;transform:translate(-50%,-50%);pointer-events:none}\n.ki-work .ki-plate i {left:50%;top:44%;height:78%;width:79%}\n.ki-work .ki-dish {width:100%;height:100%;overflow:visible;animation:ki-toss .28s ease-out}\n.ki[data-stage=ready] .ki-dish {animation:ki-plate .4s ease-out}\n@keyframes ki-plate {from{opacity:.6;transform:translate(-100%,-34%) rotate(-18deg)}}\n.ki-footer {background:#fff1d5;border-top:3px solid #9e6440;padding:0 4%;gap:12px}\n.ki-note {text-align:center;flex:1;font-size:13px}\n.ki-meter {position:relative;height:12px;border-radius:10px;margin-bottom:5px;background:linear-gradient(to right,#d67644 17%,#fac86a 17% 36%,#58ae71 36% 64%,#fac86a 64% 83%,#d67644 83%)}\n.ki-meter i {position:absolute;top:-4px;left:0;margin-left:-3px;width:6px;height:20px;background:#643427;outline:2px solid white;border-radius:3px;animation:ki-heat 1.25s linear infinite alternate}\n.ki-menu:not([hidden]) {position:absolute;inset:0;background:#53271885;display:grid;place-items:center;z-index:3}\n.ki-menu section {display:flex;flex-direction:column;gap:9px;max-height:85cqh;width:85%;text-align:center;padding:18px;background:#fff3d7;border:3px solid #91522e;border-radius:18px}\n.ki-menu p{margin:0;font-size:12px}\n.ki-menu section>div {overflow:auto;overscroll-behavior:contain}\n.ki-menu .ki-recipe {display:flex;align-items:center;gap:6px;width:100%;min-height:46px;border-bottom:1px dashed #c6956d}\n.ki-menu .ki-recipe>small {margin-left:auto;white-space:nowrap}\n.ki-recipe span small {display:block;font-weight:500;font-size:11px;margin:2px 0 4px}\n.ki-recipe.current {color:#31654d;background:#e6efd4}\n.ki-menu label {display:flex;align-items:center;justify-content:center;gap:4px;min-height:36px;font-size:13px}\n.ki-menu input {width:18px;height:18px;accent-color:#487660}\n.ki .ki-action:disabled {background:#f5e4c7;color:#865138;border-color:transparent;box-shadow:none}\n.ki[data-stage=served] .ki-book {visibility:hidden}\n.ki-menu svg {width:36px}\n@keyframes ki-heat {to{left:100%}}\n@keyframes ki-nod {50%{translate:0 3px}}\n@keyframes ki-toss {from{transform:translateY(-24px) rotate(-20deg)}}\n\n@container (max-height:560px){\n  .ki-order{top:22%;font-size:12px;padding:3px 7px}\n  .ki-order small{font-size:10px}\n  .ki .ki-book{padding:6px 9px}\n  .ki-register span{font-size:11px;padding:2px 8px}\n}\n@media(max-height:610px){\n  #appMount .ph-home{gap:10px;padding:12px}\n  .ph-home .ph-app-tile{padding-block:8px;gap:4px}\n  .ph-home .ph-widget{padding:10px}\n  .ph-home .ph-app-icon{width:48px;height:48px}\n}\n".replace(/\.\.?\/assets\/([\w.-]+)/g,(_,file)=>asset(file)));
// 小熊食堂的前厅、客人、餐具和食材。SVG 各层可独立响应点单和上菜动作。
(function(root){
  'use strict';
  const svg=(view,body,cls='')=>`<svg ${cls==='ki-hall'?'preserveAspectRatio="none"':''} class="${cls}" aria-hidden="true" viewBox="${view}" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
  const hall=svg('0 0 400 210',`<defs>
    <linearGradient id="kiSky" x2="0" y2="1"><stop stop-color="#89c7cd"/><stop offset="1" stop-color="#fff3cd"/></linearGradient>
    <pattern id="kiBricks" width="48" height="28" patternUnits="userSpaceOnUse"><path fill="#ce7554" d="M0 0h48v28H0z"/><path d="M0 0h48M0 14h48M24 0v14M0 14v14" fill="none" stroke="#f0986b" stroke-width="2"/></pattern>
    <pattern id="kiAwning" width="48" height="52" patternUnits="userSpaceOnUse"><path fill="#588873" d="M0 0h24v37a12 12 0 01-24 0z"/><path fill="#fff0c7" d="M24 0h24v37a12 12 0 01-24 0z"/><path d="M0 39h48" stroke="#7f503e" opacity=".15" stroke-width="4"/></pattern></defs>
    <rect width="400" height="210" fill="url(#kiBricks)"/><path fill="#835039" d="M10 24h278v160H10z"/><rect x="15" y="26" width="268" height="150" fill="url(#kiSky)"/>
    <path d="M0 125Q56 63 149 126T289 87V181H0" fill="#aab979"/>
    ${[24,71,97,152,205,255].map((x,i)=>`<g transform="translate(${x} ${112+(i*23)%37})"><circle cy="-9" r="22" fill="${['#698c64','#99ad62','#efab60'][i%3]}"/><circle cx="-8" cy="-18" r="13" fill="#fff9a4" opacity=".27"/><path d="M0-20V40M0 0l-9-8" stroke="#6b785e" stroke-width="3"/></g>`).join('')}
    <path d="M40 155L118 35h18L61 155m18 0l69-120h7L89 155" fill="#fff" opacity=".25"/>
    <path d="M86 45v135m107-135v135M11 154h277" stroke="#965f40" stroke-width="9"/><path d="M86 45v135m107-135v135M11 154h277" stroke="#efbe84" stroke-width="4"/>
    <rect y="172" width="400" height="38" fill="#507665"/>
    <rect x="295" y="56" width="95" height="82" rx="4" fill="#8b5234" stroke="#633524" stroke-width="3"/><rect x="301" y="62" width="83" height="70" rx="2" fill="#355652" stroke="#e9ad70" stroke-width="3"/>
    <g fill="#fff3ce" font-family="Georgia" font-weight="bold" text-anchor="middle"><text x="343" y="80" font-size="12">MENU</text><text x="343" y="118" font-size="9">★　★　★</text></g>
    <path d="M311 88h64m-63 6h32m15 0h13m-62 6h30m20 0h14" stroke="#f4d9a1" stroke-width="2"/>
    <g transform="translate(345 164)">${[-1,-.6,0,.6,1].map((v,i)=>`<ellipse transform="rotate(${v*63})" cy="-17" rx="7" ry="19" fill="${i%2?'#668955':'#9eae5c'}" stroke="#405b42" stroke-width="2"/>`).join('')}<path fill="#ffdfa4" stroke="#91563f" stroke-width="3" d="M-21-5H21L16 28H-16z"/><path d="M-20 3h40" stroke="#e49b6e" stroke-width="6"/></g>
    <rect y="189" width="400" height="21" fill="#da9760"/>
    <rect width="400" height="52" fill="url(#kiAwning)"/>
    <path d="M53 0v52" stroke="#835739" stroke-width="3"/><circle cx="53" cy="68" r="17" fill="#fff4b8"/><path d="M26 67q5-25 27-25t27 25z" fill="#ce6241" stroke="#873f34" stroke-width="3"/><path d="M38 57l6-6" stroke="#ffa474" stroke-width="4"/>`,'ki-hall');
  function guest(i) {
    const n=i%5,coat=['#c37b48','#f1efdf','#e3a861','#a99b9a','#f1c89f'][n],shirt=['#729e83','#da7665','#6492ad','#9e7391','#d59c45'][n];
    const ears=n===1?'<path d="M27 41Q12-8 32 5Q39 9 43 34M60 37Q64-5 77 5Q84 12 74 40"/><path d="M30 16l5 16m39-17-6 17" stroke="#edb4a1" stroke-width="6"/>':n===2?'<path d="M16 50L18 14L44 28M58 28L84 14L85 50Z"/>':'<circle cx="22" cy="35" r="13"/><circle cx="78" cy="35" r="13"/><path d="M17 35q4-10 11-2m45 1q8-7 10 2" stroke="#a86045" fill="none" stroke-width="5"/>';
    return svg('0 0 100 113',`<g stroke="#683e31" stroke-width="2.7" fill="${coat}">${ears}<path fill="${shirt}" d="M11 116Q12 72 50 72T89 116"/><path fill="#fff2ce" d="M25 84L37 99L50 89L63 99L75 84"/>
      <path d="M11 53C15 10 84 11 89 53C104 107-4 107 11 53Z"/>
      <path d="M18 52Q26 25 52 28" stroke="#fff9d9" opacity=".32" stroke-width="5" fill="none"/>
      <ellipse cx="50" cy="70" rx="17" ry="12" fill="#fff0cb" stroke="none"/>
      <g fill="#492c26" stroke="none"><ellipse cx="30" cy="57" rx="3" ry="4"/><ellipse cx="70" cy="57" rx="3" ry="4"/><ellipse cx="50" cy="65" rx="5" ry="3.5"/></g>
      <path d="M50 67v4m-7 1q3 4 7-1q4 5 7 1" stroke-width="2" fill="none"/>
      <path d="M21 66l5 1m48 0 5-1" stroke="#f08c77" stroke-width="5"/>
      ${n===0?'<path d="M41 25Q22 8 42 13L51 20L61 11Q80 10 61 28Z" fill="#da694a"/><circle cx="51" cy="21" r="5" fill="#ffcd60"/>':n===3?'<path d="M18 52h65"/><circle cx="30" cy="57" r="12" fill="none"/><circle cx="70" cy="57" r="12" fill="none"/>':n===4?'<path d="M14 32Q21 9 52 12T87 32Z" fill="#709c70"/><path d="M38 31h52" stroke-width="5"/>':''}
      <ellipse cx="23" cy="109" rx="11" ry="8"/><ellipse cx="77" cy="109" rx="11" ry="8"/></g>`);
  }
  const pan=svg('0 0 210 174',`<rect x="16" y="24" width="159" height="137" rx="17" fill="#73655a" stroke="#734533" stroke-width="4"/><rect x="16" y="17" width="159" height="130" rx="15" fill="#aaa89a" stroke="#765342" stroke-width="3"/><ellipse cx="94" cy="96" rx="70" ry="55" fill="#f69445"/>
    <ellipse cx="94" cy="79" rx="86" ry="68" fill="#bd5240" stroke="#5c392e" stroke-width="4"/><ellipse cx="94" cy="70" rx="86" ry="65" fill="#473c3c" stroke="#362b2d" stroke-width="4"/>
    <ellipse cx="94" cy="70" rx="81" ry="61" fill="#635552" stroke="#9e8275" stroke-width="3"/><ellipse cx="94" cy="72" rx="65" ry="48" fill="#493e3d"/>
    <path d="M41 64C44 35 99 27 131 43M132 98Q120 110 101 111" stroke="#928278" stroke-width="5" fill="none"/>
    <path d="M152 117L194 159" stroke="#4f332d" stroke-width="24"/><path d="M153 118L194 159" stroke="#b97446" stroke-width="17"/><path d="M159 120l32 31" stroke="#de9760" stroke-width="4"/>`);
  const plate=svg('0 0 160 140',`<ellipse cx="80" cy="78" rx="76" ry="58" fill="#a1643f" opacity=".35"/><ellipse cx="80" cy="71" rx="76" ry="59" fill="#e1d4bf" stroke="#865c46" stroke-width="3"/><ellipse cx="80" cy="65" rx="76" ry="58" fill="#fffaf0" stroke="#875941" stroke-width="3"/><ellipse cx="80" cy="65" rx="69" ry="51" stroke="#759b86" stroke-width="3" fill="none"/><ellipse cx="80" cy="66" rx="54" ry="38" fill="#f2eada"/>`);
  const colors={cabbage:'#71ad4a',lemon:'#ffdb62',tomato:'#f45e3d',strawberry:'#f15b60',grape:'#9571c5',corn:'#ffc844',blueberry:'#6f7fc9',peach:'#ffa296',watermelon:'#7eae55',carrot:'#fa8737',potato:'#e6b568',rose:'#e15668',cherry:'#b94457',pumpkin:'#ee862d',tulip:'#e380b4',pineapple:'#efb94c',sakurafruit:'#ec9db1',mango:'#ffbc3b',goldapple:'#ffcc52',sunflower:'#edb337'};
  const art={egg:'<path fill="#fff9e3" d="M5 26Q7 8 23 10Q36 3 42 16Q52 34 34 37Q9 44 5 26Z"/><circle cx="26" cy="23" r="10" fill="#ffb932"/>',
    rice:'<path fill="#fff8db" d="M7 25Q3 19 10 15Q11 8 18 10Q21 4 29 9Q38 5 39 15Q46 16 43 27"/><path fill="#e3eff1" d="M4 23H45Q41 41 25 41T4 23Z"/><path d="M9 30H40" stroke="#5790aa"/>',
    milk:'<path fill="#fff9e8" d="M12 16L18 7H32L37 16V42H12Z"/><path fill="#7cb8bc" d="M12 20H37V35H12ZM17 4H33V9H17Z"/><circle cx="24" cy="28" r="5" fill="#fff"/>',
    butter:'<path fill="#ffe498" d="M4 20L28 9L44 17V32L18 41L4 33Z"/><path d="M4 20L18 27L44 17M18 27V41" fill="#fff5bd"/>',
    onion:'<g fill="#73b955">'+Array.from({length:12},(_,i)=>`<circle cx="${11+i%4*9}" cy="${13+Math.floor(i/4)*10+i%2*4}" r="6"/><circle cx="${11+i%4*9}" cy="${13+Math.floor(i/4)*10+i%2*4}" r="2" fill="#def1a3" stroke="none"/>`).join('')+'</g>'};
  function food(id) {
    const leaf=id==='cabbage',color=colors[id]||'#efa444';
    const base=leaf?'<path d="M20 41Q6 37 8 23C-3 11 12 4 18 9Q29 0 34 11Q49 11 40 27Q37 40 20 41Z"/><path stroke="#e6efaa" stroke-width="4" d="M22 38L24 13M22 32L12 19M23 35L36 18"/>':id==='carrot'?'<path d="M6 41Q17 2 32 16T6 41"/><path fill="#7ba752" d="M30 16Q23 0 36 7L42 4Q49 17 30 16"/>':'<ellipse cx="24" cy="27" rx="17" ry="15"/><path fill="#81ac54" d="M24 15Q5 13 14 6L23 10Q36-1 38 8Q37 15 24 15Z"/><path d="M13 25l4-5" stroke="#fff2bc" stroke-width="4"/>';
    const cond=['salt','sugar','pepper'].includes(id);
    return svg('0 0 48 48',`<g fill="${color}" stroke="#865139" stroke-width="2">${cond?`<rect x="11" y="12" width="26" height="31" rx="6" fill="${id==='pepper'?'#a57455':'#fff8e3'}"/><rect x="12" y="6" width="24" height="10" rx="3" fill="${id==='sugar'?'#ef927e':id==='salt'?'#80b4b1':'#a06243'}"/><path d="M17 22v12" stroke="white" stroke-width="4"/>`:art[id]||base}</g>`);
  }
  root.SeleneBistroArt={hall,guest,pan,plate,food};
})(window);

;
// 炉灶和餐盘只接收可食用部分，备料区的碗、瓶、罐不会传入这里。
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
    const ready=stage==='ready',done=ready||stage==='heat';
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
    } else if(kind==='pudding') {
      oval(80,80,62,26,'#b45725','#974220');
      path('M31 74L43 32H117L129 74Q129 93 80 93T31 74Z','#ffe5a5','#b57438',2);
      path('M43 32Q50 63 56 59T66 47Q86 52 113 42L115 30Z','#b36531');
      oval(80,32,37,15,'#ae5428','#863c1d');oval(76,29,30,10,'#dd7936');
      path('M48 52l-3 17','none','#fff9d9',6);oval(84,24,17,8,'#fff7e4');oval(84,19,11,7,'#fff9ea');
      oval(88,12,8,8,'#d94645','#ad3035');oval(85,9,2,2,'#fff8e6');
    } else if(kind==='rice') {
      path('M16 72C16 52 33 19 79 18C122 18 142 48 143 73C138 110 26 114 16 72Z','#d28a31','#924d26',2);
      oval(80,60,60,38,'#ffcd68');scatter(226,80,59,59,38,rice);
      scatter(36,79,58,56,34,id==='egg'?curd:chunk);
      scatter(55,80,58,58,33,rice);
      if(savory){scatter(32,80,58,56,34,onion);scatter(17,80,56,56,32,()=>{oval(0,0,3.2,3,'#ea6527','#bd4c1e');oval(-.6,-1,1.5,1,'#ffa137')})}
      else mint();
    } else if(kind==='leaves') {
      scatter(22,79,61,49,28,leaf);scatter(12,80,62,48,26,()=>oval(0,0,5,3,'#fff2ae','#cb9141'));scatter(13,80,61,44,27,onion);
    } else if(kind==='soup'||kind==='jam') {
      path('M13 54Q20 109 80 109T147 54','#bd7752','#82412f',2);
      oval(80,53,67,42,'#fff1be','#834430');oval(80,54,61,36,dark);oval(80,56,58,33,base);
      path('M32 56C33 21 134 18 126 59S33 83 55 51Q69 35 99 48Q106 59 81 59','none','#fff3ce',4);
      scatter(9,81,57,43,21,kind==='jam'?berry:chunk);mint();
    } else if(kind==='jelly') {
      oval(80,82,60,22,base,dark);path('M31 73L44 31H116L129 73Q126 94 80 94T31 73',base,dark,2);
      oval(80,35,37,16,dark);path('M49 47l-6 19','none','#fff5ec',6);scatter(8,80,32,27,10,berry);mint();
    } else if(kind==='cake'||kind==='tart') {
      for(let i=0;i<3;i++) {oval(80,78-i*14,58,26,'#ad5e31','#87462c');oval(80,72-i*14,58,26,'#ffd995','#9b552e')}
      oval(80,43,53,24,base,dark);path('M30 48q9 6 11 21t10-1q0-7 9-4t8 15q4 12 8 0l4-23Z',base);
      scatter(18,80,42,43,17,berry);mint();
    } else {
      scatter(32,80,62,55,31,chunk);scatter(14,81,57,47,26,savory?onion:berry);mint();
    }
    if(stirs||ready) for(const x of [55,79,104])path(`M${x} 25q-9-10 0-17t0-13`,'none','#fffcdfac',4);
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
    function join(){queue.unshift(pick([0,1,2,3,4].filter(i=>!queue.includes(i))))}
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
    const {food,hall,guest,pan,plate}=root.SeleneBistroArt;
    const farm=root.SeleneFarmKitchen, recipes=root.SeleneFarmActivities.recipes;
    const app=document.createElement('section');app.className='ki';container.replaceChildren(app);
    const $=sel=>app.querySelector(sel);
    let home,menu,order,needs,used,stirs,stars,result;
    const orders=root.SeleneBistroOrders, line=orders.line();
    let allowGold=false, timer=0;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const guestSlot=(n,cls)=>`<div class="ki-guest ${cls}" data-guest="${n}">${guest(n)}</div>`;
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
      app.innerHTML=`<header><button data-do="exit">‹ 桌面</button><b>小熊食堂</b><button data-do="farm">农场 ›</button></header>
        <main><div class="ki-room">${hall}<div class="ki-register"><span>金币 <b>${home.coins}</b></span><span>第 ${Math.floor(home.dishes/3)+1} 天　${home.dishes%3} / 3</span></div>
          <div class="ki-queue">${guestSlot(last,'tail')}${guestSlot(second,'waiting')}${guestSlot(first,'first')}</div>
          <div class="ki-order"><b>${order.dish}</b><small></small></div><button class="ki-book" data-do="book">菜谱</button></div>
          <div class="ki-counter"><b></b><span>${order.store==='practice'?'练习餐 · 不耗库存':`${order.store==='goldBag'?'金色':'普通'}食材 × ${order.qty}`}</span></div>
          <div class="ki-bins">${available.map(id=>`<button data-food="${id}">${food(id)}<span>${names[id]||order.name}</span></button>`).join('')}</div>
          <div class="ki-work"><button class="ki-pan" aria-label="翻炒" data-do="stir">${pan}<i></i></button><button class="ki-plate" aria-label="上菜" data-do="serve">${plate}<i></i></button></div>
          <div class="ki-footer"><div class="ki-note" aria-live="polite"></div><button class="ki-action" data-do="next"></button></div>
          <div class="ki-menu" hidden><section><b>今天的菜谱</b>
            <p>客人自己点餐 · 上菜才扣库存</p>
            <div>${menu.map(m=>`<div class="ki-recipe ${m===order?'current':''}">${food(orders.needs(m)[0])}
              <span>${m.dish}${m===order?' · 本单':''}<small>${orders.needs(m).map(i=>names[i]||m.name).join(' · ')}</small></span>
              <small>${m.store==='practice'?'练习':(m.store==='goldBag'?'金色 ':'')+'×'+m.qty}</small></div>`).join('')}</div>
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
      $('.ki-order small').innerHTML=needs.map(id=>`<span class="${used.includes(id)?'done':''}">${names[id]||order.name}</span>`).join(' · ');
      $('.ki-counter b').textContent=({prep:'按单放入食材',stir:`翻炒 ${stirs} / 3`,heat:'把握火候',ready:'装盘完成',served:'客人已取餐'})[status];
      for(const b of app.querySelectorAll('[data-food]')) b.disabled=used.includes(b.dataset.food)||status!=='prep';
      $('.ki-note').innerHTML=({prep:`还差 ${missing.length} 样 · 点食材下锅`,stir:'点炒锅翻炒三次',heat:'<div class="ki-meter"><i></i></div>指针进入绿区时出锅',ready:'点餐盘给客人上菜',served:`${'★'.repeat(stars)}　金币 +${result?.coins}　经验 +${result?.xp}`})[status];
      $('.ki-action').textContent=({prep:'查看菜谱',stir:'翻炒',heat:'出锅',ready:'上菜',served:home.dishes%3===0?'次日开店':'下一位'})[status];
      const dish=used.length && !result ? root.SeleneDish.picture(order.id,status,used,stirs) : ''; 
      $('.ki-pan i').innerHTML=stars?'':dish;
      if(stirs && !stars) $('.ki-pan').animate([{transform:'rotate(-5deg) translateY(-6px)'},{transform:'none'}],{duration:260});
      $('.ki-plate i').innerHTML=stars&&!result?dish:'';
      if(result) dine();
    }
    function dine(){
      $('.ki-order').textContent='开动啦！';
      $('.ki-counter b').textContent='享用中';
      $('.ki-book').disabled=true;
      $('.ki-action').textContent='用餐中';
      $('.ki-action').disabled=true;
      $('.ki-register').innerHTML=`<span>金币 ${home.coins}</span><span>第 ${Math.ceil(home.dishes/3)} 天　${(home.dishes-1)%3+1} / 3</span>`;
      $('.ki-guest.first').insertAdjacentHTML('beforeend',`<div class="ki-meal">${plate}${root.SeleneDish.picture(order.id,'ready',used,stirs)}</div>`);
      timer=setTimeout(()=>{
        $('.ki-order').textContent=stars===3?'太好吃了！':'谢谢招待！';
        $('.ki-counter b').textContent='客人吃完了';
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
        if(!needs.includes(id))return $('.ki-note').textContent=`客人没点${names[id]}，换一样吧`;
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
