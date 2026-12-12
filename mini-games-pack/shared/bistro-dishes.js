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
