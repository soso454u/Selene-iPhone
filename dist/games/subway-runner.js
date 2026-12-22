const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){
addStyle("/* 暮光海桥 */\n.sr-root { --ink:#3a2a45; --sun:#ffc57d; --coral:#ff8a63; --sea:#5d4a7a; --paper:#fdf5e9; --plum:#241533;\n  display:flex; flex-direction:column; height:100%; min-height:0; gap:6px; color:var(--ink); font-size:12px;\n  user-select:none; -webkit-user-select:none }\n.sr-root button { appearance:none; border:none; font:inherit; font-weight:750; cursor:pointer; touch-action:manipulation;\n  color:inherit; -webkit-tap-highlight-color:transparent }\n.sr-root button:active:not(:disabled) { transform:translateY(1px) }\n.sr-toolbar,.sr-tool,.sr-line,.sr-hud,.sr-chip,.sr-btnrow,.sr-btn { display:flex; align-items:center; gap:5px }\n.sr-stage { position:relative; flex:1; min-height:0; border-radius:18px; background:#6d5a84; overflow:hidden;\n  isolation:isolate; container-type:size; box-shadow:0 10px 28px #3a224826 }\n.sr-canvas,.sr-overlay { position:absolute; inset:0; width:100%; height:100% }\n.sr-canvas { touch-action:none }\n.sr-toolbar { position:absolute; z-index:8; left:10px; right:10px; top:9px; justify-content:space-between; pointer-events:none }\n.sr-toolbar button { pointer-events:auto }\n.sr-tool,.sr-pill { min-height:34px; min-width:36px; justify-content:center; padding:4px 11px; border-radius:99px;\n  background:#1d112c59; backdrop-filter:blur(8px); -webkit-backdrop-filter:blur(8px); box-shadow:inset 0 0 0 1px #ffffff1f }\n.sr-toolbar .sr-tool,.sr-toolbar .sr-pill { color:#fff7ea }\n.sr-toolbar .sr-pill.active,.sr-toolbar .sr-tool[aria-pressed=true] { background:#fff2dc; color:#4a3058; box-shadow:0 2px 8px #2b143b55 }\n.sr-stage:not([data-phase=run]) :is(.sr-powers,.sr-hud,#srHeroBtn,#srPauseBtn), .sr-stage[data-phase=run] :is(#srDiffs,#srDailyBtn) { display:none !important }\n.sr-stage[data-phase=run] .sr-toolbar { justify-content:flex-end }\n.sr-hud,.sr-powers { position:absolute; top:14px; left:14px; pointer-events:none }\n.sr-hud { gap:8px; color:#fff; font-weight:800; font-size:15px; font-variant-numeric:tabular-nums; text-shadow:0 1px 4px #2b143b }\n.sr-chip { padding:2px 9px; border-radius:99px; background:#1d112c4d; backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px) }\n.sr-chip:first-child { font-size:21px; letter-spacing:.01em }\n.sr-chip:nth-child(2) { color:#ffd998 }\n.sr-chip small { font-size:10px; font-weight:650; opacity:.8; margin-right:2px }\n.sr-chip:last-child small { display:none }\n.sr-chip:last-child { font-size:12px }\n.sr-powers { top:52px }\n.sr-pw { background:#1d112c87; padding:5px 10px; color:#fff7ea; border-radius:9px; position:relative; overflow:hidden; font-size:11px; margin-bottom:4px;\n  box-shadow:inset 0 0 0 1px #ffffff14 }\n.sr-pw i { position:absolute; bottom:0; left:0; height:3px; background:linear-gradient(90deg,#ffb463,#ff8a63) }\n.sr-overlay { z-index:5; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:12px;\n  background:radial-gradient(ellipse at 50% 32%, transparent 36%, #1a0f2a5c) }\n#srOver { background:#1b102a8a; backdrop-filter:blur(3px); -webkit-backdrop-filter:blur(3px); padding:16px }\n#srStart { justify-content:space-between; background:linear-gradient(180deg, transparent 50%, #1b1029d9); padding-top:max(50px,10.5cqh) }\n.sr-sign { color:#fff8e9; text-align:center; text-shadow:0 2px 10px #3d1f4e99, 0 1px 2px #2b143b }\n.sr-line { font-weight:700; justify-content:center; letter-spacing:.05em; opacity:.95; font-size:11px }\n.sr-title { font-family:\"Songti SC\",STSong,serif; font-size:clamp(25px,6.4cqh,40px); font-weight:800; letter-spacing:.26em; padding-left:.26em;\n  line-height:1.5; text-shadow:0 0 22px #ffb86f66, 0 2px 10px #2b143b }\n.sr-best { display:inline-block; font-size:11px; font-weight:600; letter-spacing:.03em; padding:3px 12px; border-radius:99px;\n  background:#24163466; border:1px solid #ffffff26; backdrop-filter:blur(6px); -webkit-backdrop-filter:blur(6px) }\n.sr-ticket { width:100%; max-width:340px; color:var(--ink); padding:13px 13px 12px; background:var(--paper);\n  border:1px solid #ecd9bf; border-radius:16px; box-shadow:0 12px 28px #24102c59, inset 0 1px 0 #fff }\n.sr-card,.sr-picker { width:100%; color:var(--ink); padding:14px; background:var(--paper); border:1px solid #ecd9bf;\n  border-radius:18px; box-shadow:0 12px 28px #24102c59, inset 0 1px 0 #fff }\n.sr-howto { text-align:center; font-size:11px; font-weight:650; color:#8a7390; letter-spacing:.03em }\n.sr-btnrow { gap:8px; margin-top:10px }\n.sr-root .sr-btn { min-height:46px; padding:5px 8px; background:linear-gradient(180deg,#ffd08a,#ffb463); color:#3a2136;\n  border-radius:14px; font-size:14px; font-weight:900; justify-content:center; flex:1.2; min-width:0;\n  box-shadow:0 2px 0 #cf8a4f, 0 7px 14px #b76b2f38 }\n.sr-root .sr-btn.ghost { background:#fff; font-size:12px; color:var(--sea); flex:1; border:1px solid #ead8c0; box-shadow:0 1px 0 #e2ccb2 }\n.sr-btn img { width:32px; height:32px; border-radius:8px; object-fit:contain }\n.sr-btn span,.sr-hero span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap }\n.sr-card { max-width:300px; max-height:100%; overflow:auto; padding:18px; text-align:center }\n.sr-card .sr-btn { width:100%; margin-top:8px; flex:none }\n.sr-card h3 { margin:6px 0 2px; font-size:15px; letter-spacing:.04em; color:var(--plum) }\n.sr-score-big { font-size:38px; font-weight:900; color:var(--coral); line-height:1.2; font-variant-numeric:tabular-nums; letter-spacing:-.01em }\n.sr-picker { position:absolute; bottom:0; z-index:30; border-radius:20px 20px 0 0; max-height:100%; overflow:auto;\n  box-shadow:0 -8px 24px #200d2a55 }\n.sr-strip { display:flex; gap:6px; overflow-x:auto; padding:8px 0; overscroll-behavior:contain }\n.sr-root .sr-hero { display:grid; flex:none; width:77px; border:1.5px solid #e9d9c2; background:#fff; border-radius:12px; font-size:11px; padding:5px; gap:5px }\n.sr-hero img { width:60px; height:60px; object-fit:contain }\n.sr-hero.sel { background:#fff0d8; border-color:var(--coral); box-shadow:0 0 0 3px #ffb0663d }\n.sr-tip { text-align:center; color:#7a6a84; font-size:11px; letter-spacing:.02em; opacity:.85 }\n@container (max-height:460px) { #srStart { padding:47px 8px 8px } .sr-btnrow { margin-top:5px } .sr-root .sr-btn { min-height:40px } .sr-title { font-size:clamp(22px,6cqh,30px) } }\n@container (max-width:315px) { .sr-howto { font-size:10px } .sr-hud { gap:6px; left:9px } .sr-chip:first-child { font-size:18px } .sr-chip small { display:none } }\n".replace(/\.\.?\/assets\/([\w.-]+)/g,(_,file)=>asset(file)));
// 暮光海桥。静态远景只在尺寸变化时重绘，桥、路灯和实体共用同一组透视坐标。
(function (root) {
  'use strict';
  const arc = Math.PI * 2;
  const slopeHeight = t => 2.9*t*t*(3-2*t);
  function stops(g, colors) {
    colors.forEach((color,i) => g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  const vertical = (c,y,b,...colors) => stops(c.createLinearGradient(0,y,0,b),colors);
  function oval(c,x,y,w,h,color,angle=0) {
    c.fillStyle=color; c.beginPath(); c.ellipse(x,y,w,h,angle,0,arc); c.fill();
  }
  function box(c,x,y,w,h,r,color) {
    c.fillStyle=color; c.beginPath(); c.roundRect(x,y,w,h,r); c.fill();
  }
  function poly(c,color,...points) {
    c.fillStyle=color; c.beginPath();
    for(let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    c.closePath(); c.fill();
  }
  function stroke(c,color,width,...points) {
    c.strokeStyle=color; c.lineWidth=width; c.beginPath();
    for(let i=0;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
    c.stroke();
  }
  function light(c,x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00');
    oval(c,x,y,r,r,g);
  }
  function create(ctx,{W,H,DPR,horizonY:h,groundY:foot,laneGap:gap,pxPerM:m,scaleAt,sxAt,syAt}) {
    const cache=document.createElement('canvas');
    cache.width=Math.round(W*DPR); cache.height=Math.round(H*DPR);
    const c=cache.getContext('2d'); c.scale(DPR,DPR);
    const sun=W*.295, r=Math.min(W*.097,h*.17), cy=h-r*1.28;
    let seed=183;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    c.fillStyle=vertical(c,0,h,'#706b9e','#ad8eb1','#e6a4af','#ffc7a8','#ffe3b6');
    c.fillRect(0,0,W,h+1);
    light(c,sun,cy,r*4.7,'#ffedcaed'); light(c,sun,cy,r*1.85,'#fff7cbe6');
    oval(c,sun,cy,r,r,vertical(c,cy-r,cy+r,'#fffef0','#fff7d4','#ffe5a6'));
    // 成组的薄云留出天空中部，避免遮住标题和日轮。
    for(const [x,y,w] of [[.06,.54,.23],[.94,.42,.34],[.76,.65,.19],[.21,.84,.28],[.49,.73,.095]]) {
      for(let i=0;i<7;i++) oval(c,(x+(rand()-.5)*w)*W,y*h+rand()*h*.035,w*W*(.15+rand()*.45),.5+rand()*h*.008,'#fff1d53d',-.026);
    }
    for(const [color,points] of [
      ['#eaa092',[0,10,12,6,21,11,32,2,38,7,47,0,57,2,72,15,79,8,91,19,100,12]],
      ['#c47e88',[0,13,8,8,11,9,20,2,25,0,58,0,65,3,72,4,84,12,90,7,100,10]],
      ['#805f79',[0,7,8,5,12,2,24,0,70,0,85,3,93,8,100,6]]
    ]) {
      poly(c,color,0,h,...points.map((p,i)=>i%2?h-p*h*.01:p*W*.01),W,h);
    }
    // 岬角上的白色灯塔。
    c.save(); c.translate(.93*W,h-.078*h); c.scale(W/360,W/360);
    poly(c,'#ffe6cc',-2.8,0,-1.5,-12,1.5,-12,2.8,0);
    c.fillStyle='#9d5668'; c.fillRect(-2,-8,4,3); c.fillRect(-2,-15,4,4);
    poly(c,'#714a64',-3,-15,0,-18,3,-15); light(c,0,-13,9,'#ffdc83db'); oval(c,0,-13,1.4,1.4,'#fff5bf'); c.restore();
    c.fillStyle=vertical(c,h,H,'#edab9d','#757ba1','#436c93','#24597e','#1e486b','#163957','#163457');
    c.fillRect(0,h,W,H-h);
    c.fillStyle='#ffedc5b3'; c.fillRect(0,h,W,1);
    for(let i=0;i<1900;i++) {
      const depth=rand()**2, y=h+depth*(H-h), x=rand()*W;
      const hot=Math.abs(x-sun)<W*(.025+depth*.21+rand()*.105);
      const length=(.003+rand()*.045)*(1+depth*2.4)*W;
      oval(c,x,y,length,.25+depth*1.5,hot?['#ffdc9a98','#fff4c6cb','#ffad8c88'][i%3]:['#c9ecff54','#32286c26','#ffdbcf68','#82e6fc44'][i%4]);
    }
    for (let i = 0; i < 48; i++) {
      const t = i / 48, y = h + 2 + t * (H - h) * .88;
      const w = (0.03 + t * .16) * W;
      oval(c, sun + (rand() - .5) * w, y, w * .5, .8 + t * 4.2, t < .4 ? '#fff1c4b0' : '#ffd39a7a');
    }
    const far=(H-h)/(foot-h);
    const ray=(a,b,color,offset=0)=>poly(c,color,W/2,h,W/2+gap*a*far,H-offset*far,W/2+gap*b*far,H-offset*far);
    ray(-1.73,1.73,vertical(c,h,H,'#d69c89','#805d69','#51445a','#333145','#262537'));
    const reflection=c.createLinearGradient(0,0,W,0);
    stops(reflection,['#fda98b00','#fda98b30','#fda98b00','#16162a1a']); ray(-1.6,1.6,reflection);
    for(const d of [-1,1]) {
      ray(1.46*d,1.49*d,'#ffdeb2be'); ray(1.58*d,1.75*d,'#353048');
      ray(1.58*d,1.61*d,'#a6eeff'); ray(1.62*d,1.73*d,'#8380a0');
      // 护栏上缘和下缘分别投影，随距离自然收窄。
      for(const [a,b,tint] of [[.28,.32,'#4b455f'],[.48,.56,'#3a3449'],[.56,.58,'#ffd4af']]) {
        const x=W/2+1.7*d*gap*2;
        poly(c,tint,W/2,h,x,h+2*(foot-h-m*a),x,h+2*(foot-h-m*b));
      }
    }
    const lights=[];
    for(let i=0;i<60;i++) {
      const depth=rand()*.83;
      lights.push({x:rand()*W,y:h+depth*(H-h),size:.35+depth*1.5,phase:rand()*arc});
    }
    function bridge(distance,time) {
      ctx.drawImage(cache,0,0,W,H);
      for(const p of lights) {
        if(Math.abs(p.x-W/2)<gap*1.78*(p.y-h)/(foot-h)) continue;
        ctx.globalAlpha=.47+.42*Math.sin(time*2+p.phase);
        oval(ctx,p.x,p.y,p.size*3,p.size*.56,'#fffce5');
      }
      ctx.globalAlpha=1;
      for(const [x,y,s] of [[.68,.64,1],[.735,.605,.68],[.64,.57,.57]]) {
        const bx=x*W+Math.sin(time*.19)*W*.05,by=y*h+Math.cos(time*.34+x*24)*3;
        ctx.save(); ctx.translate(bx,by); ctx.scale(s,s); ctx.beginPath();
        const flap=Math.sin(time*3+20*x)*1.6;
        ctx.moveTo(-6,-2+flap); ctx.quadraticCurveTo(-2,-3,0,0); ctx.quadraticCurveTo(2,-3,6,-3+flap);
        ctx.strokeStyle='#65415b'; ctx.lineWidth=1.2; ctx.stroke(); ctx.restore();
      }
      for(let z=144-distance%6;z>-10;z-=6) {
        const s=scaleAt(z), y=syAt(z);
        for(const d of [-1,1]) {
          const a=d*1.375, end=z+2.55;
          poly(ctx,'#ffdb9aab',sxAt(a-.014,z),y,sxAt(a+.014,z),y,sxAt(a+.014,end),syAt(end),sxAt(a-.014,end),syAt(end));
          if(s>1.25) continue;
          const x=sxAt(d*1.7,z);
          stroke(ctx,'#39334c',3*s,x,y,x,y-m*.56*s);
        }
      }
      for (let z = 150 - distance % 9; z > -8; z -= 9) {
        for (const a of [-.5, .5]) {
          poly(ctx, '#f3dfbd33', sxAt(a - .02, z), syAt(z), sxAt(a + .02, z), syAt(z), sxAt(a + .015, z + 3.4), syAt(z + 3.4), sxAt(a - .015, z + 3.4), syAt(z + 3.4));
        }
      }
      for(let z=156-distance%13;z>-3;z-=13) {
        const s=scaleAt(z), y=syAt(z), top=y-m*1.82*s;
        for(const d of [-1,1]) {
          const x=sxAt(d*1.61,z), lamp=x-d*gap*.19*s;
          stroke(ctx,'#332e44',Math.max(.6,4*s),x,y,x,top,lamp,top);
          stroke(ctx,'#ffcb98',s,x-d*1.7*s,y,x-d*1.7*s,top);
          oval(ctx,lamp,top+3*s,6*s,6*s,'#fffbd7');
          light(ctx,lamp,top+3*s,31*s,'#ffab4cc9'); light(ctx,lamp,top+3*s,13*s,'#fff6c9f0');
          oval(ctx,lamp,top+3*s,4.5*s,4.5*s,'#ffffe9');
          oval(ctx,x-d*gap*.07*s,y,12*s,3*s,'#ffb67745');
        }
      }
    }
    // 车身由车顶、朝向中线的侧面和车头组成。近裁面位于镜头前，驶过时仍有连续车身。
    function train(e) {
      const near=Math.max(-9,e.z), far=e.z+e.len;
      if(far<=near) return;
      const lane=e.lane, width=.42, stripe=['#ed7055','#649bd4','#49a598','#d39454'][e.color];
      const pt=(side,z,height)=>[sxAt(lane+side,z),syAt(z)-height*m*scaleAt(z)];
      const roof=(a,b,color)=>poly(ctx,color,...pt(a,near,2.9),...pt(b,near,2.9),...pt(b,far,2.9),...pt(a,far,2.9));
      roof(-width,width,'#e3c4bd'); roof(-.34,.34,'#ac91a0'); roof(-.31,.31,'#c6adb3');
      if(lane) {
        const edge=-Math.sign(lane)*width;
        const panel=(z,end,base,top,color)=>poly(ctx,color,...pt(edge,z,base),...pt(edge,end,base),...pt(edge,end,top),...pt(edge,z,top));
        panel(near,far,0,2.9,'#87748a'); panel(near,far,.27,2.74,'#b19aac');
        panel(near,far,.48,.82,stripe); panel(near,far,1.18,2.51,'#554a69');
        for(let z=far-.35;z>near;z-=1.68) panel(Math.max(z-1.35,near),z,1.36,2.36,'#ffdcaa');
      }
      const s=scaleAt(near), x=sxAt(lane,near), y=syAt(near);
      ctx.save(); ctx.translate(x,y); ctx.scale(s*gap*.0084,s*m*.0145);
      // 落在地面的车影
      oval(ctx,0,-4,66,13,'#170c1c55');
      // 车身：奶白上漆，向车底渐暗
      const hull=vertical(ctx,-206,-12,'#fff7e0','#f0d7c4','#c9a3ad','#98788f');
      box(ctx,-52,-200,104,192,22,hull);
      ctx.strokeStyle='#5a4257'; ctx.lineWidth=2.4;
      ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-52,-200,104,192,22); else ctx.rect(-52,-200,104,192); ctx.stroke();
      box(ctx,-45,-196,90,20,10,'#fffaf0a6');
      oval(ctx,0,-203,12,7,'#ffe2ac'); light(ctx,0,-203,24,'#ffc37d55');
      // 行车牌
      box(ctx,-19,-188,38,12,5,e.oncoming?'#e05a4d':'#f5c27c');
      ctx.fillStyle='#3a2830'; ctx.font='700 8px sans-serif'; ctx.textAlign='center';
      ctx.fillText(e.oncoming?'回程':'海桥',0,-179);
      // 前挡风：圆角玻璃，里面透出暮色
      const glass=vertical(ctx,-172,-104,'#3d3350','#7d5f80','#e7a385');
      box(ctx,-42,-173,84,68,14,glass);
      poly(ctx,'#fff4e340',-38,-152,-6,-171,18,-171,-22,-108,-36,-108);
      stroke(ctx,'#2f2438',2.6,-28,-108,4,-133);
      ctx.fillStyle='#1f1728'; ctx.fillRect(-42,-139,84,2);
      // 灯带与腰线
      box(ctx,-52,-84,104,26,0,stripe);
      box(ctx,-52,-58,104,5,0,'#f7e7ccb0');
      // 头灯
      for(const d of [-1,1]) {
        oval(ctx,d*34,-68,10,8,'#fffbe8');
        oval(ctx,d*34,-68,5.6,4.4,'#ffd98b');
        light(ctx,d*34,-68,e.oncoming?44:20,e.oncoming?'#ff9c7ccf':'#ffd58fd0');
      }
      // 保险杠与车钩
      box(ctx,-40,-34,80,14,6,'#6b5470');
      box(ctx,-9,-30,18,10,3,'#43364f');
      ctx.restore();
    }
    function ramp(e) {
      const point = (d,t) => {
        const z=e.z+t*e.len;
        return [sxAt(e.lane+d,z),syAt(z)-m*slopeHeight(t)*scaleAt(z)];
      };
      const start=Math.max(0,(-9-e.z)/e.len);
      for (const [l,r,color] of [[-.42,.42,'#537887'],[-.42,-.385,'#9ce3d6'],[.385,.42,'#9ce3d6']]) {
        ctx.beginPath();
        for(let i=0;i<=18;i++) ctx.lineTo(...point(l,start+(1-start)*i/18));
        for(let i=18;i>=0;i--) ctx.lineTo(...point(r,start+(1-start)*i/18));
        ctx.closePath(); ctx.fillStyle=color; ctx.fill();
      }
      for(const t of [.18,.46,.74]) if(t>start) {
        stroke(ctx,'#c4fff0',gap*.06*scaleAt(e.z+e.len*t),...point(-.17,t),...point(0,t+.055),...point(.17,t));
      }
    }
    function entity(e,time) {
      if(e.z>86 || e.z + (e.len||0) < -9) return;
      ctx.save(); ctx.globalAlpha=Math.min(1,(86-e.z)/43);
      if(e.kind==='ramp') { ramp(e); ctx.restore(); return; }
      if(e.kind==='train') { train(e); ctx.restore(); return; }
      const s=scaleAt(e.z), x=sxAt(e.lane,e.z), y=syAt(e.z);
      ctx.translate(x,y); ctx.scale(s,s);
      if (e.kind==='buoy') {
        const r=gap*.16;
        oval(ctx,0,0,r*1.22,r*.35,'#33263973');
        box(ctx,-r,-2.6*r,2*r,2.6*r,r*.7,'#e66b53');
        box(ctx,-r,-1.9*r,2*r,.55*r,1,'#fff1ce');
        oval(ctx,0,-2.68*r,r*.35,r*.35,'#ffdf8a');
      } else if(e.kind==='coin' || e.kind==='power') {
        const coin=e.kind==='coin', size=gap*(coin?.09:.205);
        ctx.translate(0,-(e.y+.44)*m+Math.sin(time*4+e.z*.12)*1.5);
        ctx.scale(size,size);
        if(coin) {
          light(ctx,0,0,1.8,'#ffcd4c97');
          ctx.scale(.85+.15*Math.cos(e.spin+time*4),1);
          oval(ctx,0,0,1,1,'#ffdc83'); oval(ctx,0,.02,.8,.8,'#f49945');
          poly(ctx,'#fff9cb',0,-.77,.21,-.2,.62,0,.21,.2,0,.77,-.21,.2,-.62,0,-.21,-.2);
        } else {
          oval(ctx,0,0,1.08,1.08,'#fff6d9'); oval(ctx,0,0,.94,.94,'#596793');
          ctx.fillStyle='white'; ctx.font='bold .95px sans-serif'; ctx.textAlign='center';
          ctx.fillText({magnet:'磁',shoes:'跃',board:'盾',x2:'×2'}[e.power],0,.34);
        }
      } else {
        const w=gap*.41;
        ctx.scale(w/40,m/50);
          const low=e.kind==='low', blocked=e.kind==='sign';
          const top=low?-52:-119, height=low?38:blocked?113:55;
          for(const d of [-1,1]) {
            box(ctx,34*d-4,top,8,-top,2,'#473b53'); box(ctx,34*d-6,-6,12,6,2,'#dec4bb');
          }
          box(ctx,-42,top,84,height,5,'#fff2d0');
          box(ctx,-39,top+3,78,height-6,4,low?'#e46e49':blocked?'#af3c56':'#47789e');
          const center=top+height*.5;
          if(blocked) for(const d of [-1,1]) stroke(ctx,'#fff5dd',8,-17,d*18+center,17,-d*18+center);
          else {
            const d=low?1:-1;
            stroke(ctx,'#fff9dc',7,-14,center+6*d,0,center-6*d,14,center+6*d);
            for(const side of [-1,1]) box(ctx,side*31-2,center-7,4,14,2,'#fff0b3');
          }
      }
      ctx.restore();
    }
    return {bridge,entity};
  }
  // 同一帧的透明度生成投影，缓存随换装后的旧帧一起释放。
  const masks=new WeakMap();
  function shadowMask(frame){
    if(masks.has(frame))return masks.get(frame);
    const mask=document.createElement('canvas');
    mask.width=frame.width+12;mask.height=frame.height+12;
    const g=mask.getContext('2d');
    g.filter='blur(1.25px)';g.drawImage(frame,6,6);
    g.filter='none';g.globalCompositeOperation='source-in';
    const tint=g.createLinearGradient(0,6,0,mask.height-6);
    tint.addColorStop(0,'#30213e42');tint.addColorStop(.6,'#21172f87');tint.addColorStop(1,'#130f23ce');
    g.fillStyle=tint;g.fillRect(0,0,mask.width,mask.height);
    masks.set(frame,mask);return mask;
  }
  function pose(look,p,stride,lean,fall){
    const t=Math.max(0,Math.min(1,(.72-p.slide)/.12,p.slide/.14));
    const slide=t*t*(3-2*t);
    return {slide,frame:look.frames(stride,p.jumping,slide),angle:lean*.12+fall*.8-slide*.27};
  }
  function shadow(c,{frame,angle,slide},height,sunOffset){
    const lift=Math.min(1.5,Math.max(0,height));
    c.save();
    c.globalAlpha=.85/(1+lift*1.8);
    c.translate(lift*sunOffset*44,lift*16);
    c.transform(.94,0,-sunOffset,-.48+slide*.13,0,0);
    c.rotate(angle);
    const mask=shadowMask(frame),pad=6*108/frame.width;
    c.drawImage(mask,-54-pad,-106-pad,108+pad*2,108+pad*2);
    c.restore();
  }
  function runner(c,{frame,angle,slide},p) {
    c.save();c.rotate(angle);
    c.imageSmoothingEnabled=false;
    if(p.board){oval(c,0,-1,26,6,'#83eeed');box(c,-24,-5,48,6,3,'#308390')}
    if(slide>.3)for(const d of [-1,1])stroke(c,'#ffd99d91',2,d*20,1,d*38,12);
    c.drawImage(frame,-54,-106,108,108);
    c.restore();
  }
  root.SeleneRunnerArt={create,pose,shadow,runner,slopeHeight};
})(window);

;
// 暮光海桥 · 2.5D 伪透视无尽跑酷（自由横移 · 海上电车/跳跃/滑铲 · 火车顶奔跑 · 磁铁/双倍/弹簧鞋/滑板护盾 · 联动Q版形象）
(function (root) {
  'use strict';

  const STORAGE_HERO = 'selene_runner_hero_v1';
  const MILESTONES = [1000, 3000, 6000, 10000, 16000, 24000, 34000, 46000, 60000, 76000, 94000, 115000];
  const FAR_Z = 95; // 生成/渲染的最远距离（米）
  const FOV = 12; // 透视焦距：scale = FOV / (FOV + z)
  const REVIVE_COST = 30;

  const DIFF_CFG = {
    adv: { label: '进阶', baseSpeed: 8.2, accel: 0.055, maxSpeed: 17.5, density: 1.0 },
    hard: { label: '极难', baseSpeed: 9.2, accel: 0.07, maxSpeed: 20.5, density: 1.18 },
    extreme: { label: '极限', baseSpeed: 10.2, accel: 0.088, maxSpeed: 24, density: 1.36 },
  };

  const PRESETS = [
    { id: 'pre-cyber', label: '赛博少年', cfg: { species: 9, skin: 1, hairStyle: 14, hairColor: 11, eyeStyle: 4, eyeColor: 6, mouthStyle: 7, blush: 5, headAcc: 11, glasses: 0, outfit: 12, outfitColor: 4, handItem: 4, bg: 4 } },
    { id: 'pre-rock', label: '摇滚学长', cfg: { species: 0, skin: 2, hairStyle: 15, hairColor: 6, eyeStyle: 8, eyeColor: 8, mouthStyle: 6, blush: 3, headAcc: 14, glasses: 0, outfit: 10, outfitColor: 6, handItem: 10, bg: 4 } },
    { id: 'pre-sword', label: '古风剑客', cfg: { species: 0, skin: 0, hairStyle: 17, hairColor: 7, eyeStyle: 2, eyeColor: 2, mouthStyle: 1, blush: 5, headAcc: 15, glasses: 0, outfit: 19, outfitColor: 9, handItem: 6, bg: 4 } },
    { id: 'pre-witch', label: '魔法少女', cfg: { species: 5, skin: 0, hairStyle: 11, hairColor: 0, eyeStyle: 9, eyeColor: 9, mouthStyle: 0, blush: 0, headAcc: 8, glasses: 0, outfit: 4, outfitColor: 0, handItem: 1, bg: 4 } },
    { id: 'pre-bunny', label: '甜心兔娘', cfg: { species: 2, skin: 1, hairStyle: 1, hairColor: 1, eyeStyle: 5, eyeColor: 1, mouthStyle: 5, blush: 4, headAcc: 3, glasses: 0, outfit: 18, outfitColor: 1, handItem: 2, bg: 4 } },
    { id: 'pre-fox', label: '狐仙大人', cfg: { species: 6, skin: 0, hairStyle: 20, hairColor: 7, eyeStyle: 2, eyeColor: 4, mouthStyle: 7, blush: 1, headAcc: 1, glasses: 0, outfit: 7, outfitColor: 6, handItem: 5, bg: 4 } },
  ];

  function fmt(n) {
    return (Math.floor(n) || 0).toLocaleString('en-US');
  }
  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }
  function createSubwayRunner({ container, getRecord, onSaveRecord }) {
    const AC = root.SeleneAntiCheat;

    const icon = root.SeleneUI.icon;

    // ---------- 状态 ----------
    let diff = 'adv';
    let dailyMode = false;
    let rng = Math.random;
    let art, crashSpeed;
    let runToken = null;
    let rafId = null;
    let lastTs = 0;
    let paused = false;
    let pauseShield = null;
    let destroyed = false;
    let resizeObs = null;

    let W = 360;
    let H = 560;
    let DPR = 1;
    let cx = 180;
    let horizonY = 120;
    let groundY = 580;
    let laneGap = 108;
    let pxPerM = 78;

    // 跑酷状态
    let phase = 'menu'; // menu | run | dying | over
    let speed = 0;
    let dist = 0;
    let score = 0;
    let runCoins = 0;
    let elapsed = 0;
    let nextMilestoneIdx = 0;
    let revived = false;
    let invuln = 0;
    let shake = 0;
    let stumbleT = 0;
    let demoScroll = 0; // 菜单背景滚动
    let crashReason = '';
    let lastCheck = null;

    const player = {
      lane: 0, // 横向目标位置，1 单位为原车道间距
      x: 0, // 连续车道位置
      y: 0, // 离地高度（米）
      vy: 0,
      jumping: false,
      slide: 0, // 滑铲剩余时间
      bob: 0,
      surfaceY: 0, // 起跳后脚下可接收投影的路面、斜坡或车顶
      slope: null,
      roofTrain: null, // 正站在其车顶的火车实体
      magnet: 0,
      x2: 0,
      shoes: 0,
      board: false, // 滑板护盾（免撞一次）
    };

    let entities = []; // {kind, lane, z, len, y, vz, hit, color, ...}
    let particles = [];
    let floatTexts = [];
    let banner = { text: '', sub: '', ttl: 0, color: '#fbbf24' };
    let nextEntityZ = 30;
    // ---------- 角色 ----------
    let heroes = [];
    let heroIdx = 0;
    let look;

    function buildHeroes() {
      const list = [];
      // 只在跑道上去掉头像底框，不改衣橱里的原图。
      const transparent = (cfg, fallback) => {
        if (!cfg || !root.SeleneAvatarMaker) return fallback;
        try {
          return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(root.SeleneAvatarMaker.renderAvatarSVG({ ...cfg, bg: 4 }));
        } catch { return fallback; }
      };
      try {
        const svg = localStorage.getItem('selene_phone_custom_avatar_svg_v1');
        const cfg = JSON.parse(localStorage.getItem('selene_phone_custom_avatar_v1') || 'null');
        const src = transparent(cfg, svg);
        if (src) list.push({ id: 'custom', label: '我的形象', cfg, src });
      } catch {}
      for (const av of AC.getWardrobeAvatars()) {
        if (!av) continue;
        const src = transparent(av.cfg, av.svgUri);
        if (src) list.push({ id: 'w-' + av.id, label: av.name || '衣橱', cfg: av.cfg, src });
      }
      if (root.SeleneAvatarMaker && typeof root.SeleneAvatarMaker.renderAvatarSVG === 'function') {
        const cat = { id:'pre-sailor', label:'海风小猫', cfg:{...PRESETS[0].cfg, species:1, hairColor:7, hairStyle:3, outfitColor:12, outfit:0, headAcc:0} };
        const catSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="#47648b" d="M12 64Q13 41 32 41T52 64"/><path fill="#ed5546" d="M14 38H51L43 56H21Z"/><path fill="#fff6df" stroke="#a18280" stroke-width="2" d="M8 26L9 4L24 15Q32 12 40 15L55 4L56 26C67 58 -3 58 8 26Z"/><path fill="#e6a39b" d="M12 21V11L20 17ZM52 21V11L44 17Z"/><path stroke="#594453" stroke-width="4" stroke-linecap="round" d="M21 28v3M43 28v3M31 33h2"/></svg>`;
        list.push({...cat,src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(catSvg)});
        PRESETS.forEach((p) => {
          try {
            const uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(root.SeleneAvatarMaker.renderAvatarSVG(p.cfg));
            list.push({ id: p.id, label: p.label, cfg:p.cfg, src: uri });
          } catch {}
        });
      }
      if (!list.length) list.push({ id: 'default', label: '小可爱', src: AC.getPlayerAvatarInfo(null).uri });
      return list;
    }

    function applyHero(idx) {
      heroIdx = clamp(idx, 0, heroes.length - 1);
      const h = heroes[heroIdx];
      try { localStorage.setItem(STORAGE_HERO, h.id); } catch {}
      look = root.SeleneAvatarMaker?.getRunnerAppearance(h.cfg || {}) || {
        ear:'cat',style:3,skin:'#fff2cc',hair:{hi:'#fff9eb',main:'#fff0db',dark:'#a996ae'},outfit:{main:'#496892'}
      };
      if (h.id === 'pre-sailor') look.hair = { hi:'#fffef1',main:'#fff1df',dark:'#b29eab' };
      const cfg = h.cfg || {};
      const pal = root.SeleneAvatarMaker.dollPalette(cfg);
      look.frames = root.SelenePixelDoll.runner(cfg,{...pal,hair:look.hair});
      const thumb = container.querySelector('#srHeroThumb');
      thumb.src = h.src;
      container.querySelector('#srHeroName').textContent = h.label;
      picker.style.display = 'none';
      container.querySelectorAll('.sr-hero').forEach((el, i) => el.classList.toggle('sel', i === heroIdx));
    }

    // ---------- DOM ----------
    const penalty = AC.checkAbandonedRun('subway-runner');
    const rec0 = getRecord() || {};
    container.innerHTML = `
      <div class="sr-root">
        ${penalty ? `<div class="mg-run-notice">${penalty.message}</div>` : ''}
        <div class="sr-stage" id="srStage" data-phase="menu">
        <div class="sr-toolbar">
          <div style="display:flex;gap:4px;" id="srDiffs">
            ${AC.DIFFS.map((d) => `<button class="sr-pill${d.id === diff ? ' active' : ''}" data-diff="${d.id}">${d.label}</button>`).join('')}
          </div>
          <div style="display:flex;gap:4px;">
            <button class="sr-tool" id="srDailyBtn">${icon('calendar',{size:14})}每日</button>
            <button class="sr-tool" id="srHeroBtn" aria-label="切换角色">${icon('user',{size:14})}</button>
            <button class="sr-tool" id="srPauseBtn" aria-label="暂停" disabled>${icon('pause',{size:15})}</button>
          </div>
        </div>
          <canvas class="sr-canvas" id="srCanvas"></canvas>
          <div class="sr-hud">
            <div class="sr-chip"><small>分数</small><span id="srScore">0</span></div>
            <div class="sr-chip">${icon('coin',{size:15})}<span id="srCoins">0</span></div>
            <div class="sr-chip"><small>速度</small><span id="srSpeed">×1.0</span></div>
          </div>
          <div class="sr-powers" id="srPowers"></div>
          <div class="sr-overlay" id="srStart">
            <div class="sr-sign">

              <div class="sr-title">暮光海桥</div>
              <div class="sr-best">最高 ${fmt(rec0.bestScore)} 分　·　最远 ${fmt(rec0.bestDistance)} m</div>
            </div>
            <div class="sr-ticket">
              <div class="sr-howto">横拖移动　·　轻点跳跃　·　下滑过吊牌</div>
              <div class="sr-btnrow">
                <button class="sr-btn ghost" id="srPickBtn" aria-label="更换角色"><img id="srHeroThumb" alt=""/><span id="srHeroName"></span>${icon('swap',{size:15})}</button>
                <button class="sr-btn" id="srStartBtn">开始跑酷 ${icon('right')}</button>
              </div>
            </div>
          </div>
          <div class="sr-overlay" id="srOver" style="display:none;"></div>
          <div class="sr-picker" id="srPicker" style="display:none;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <div style="font-size:13px;font-weight:900;color:#1e293b;">选择跑酷角色</div>
              <button class="sr-tool" id="srPickerClose">收起</button>
            </div>
            <div class="sr-strip" id="srStrip"></div>
            <div style="font-size:10px;color:#94a3b8;">左右滑动选择，自动记住本次穿搭</div>
          </div>
        </div>
        <div class="sr-tip">方向键 / WASD 移动　·　空格跳跃　·　P 暂停</div>
      </div>
    `;

    const stage = container.querySelector('#srStage');
    const canvas = container.querySelector('#srCanvas');
    const ctx = canvas.getContext('2d');
    const startOv = container.querySelector('#srStart');
    const overOv = container.querySelector('#srOver');
    const picker = container.querySelector('#srPicker');
    const powersEl = container.querySelector('#srPowers');

    pauseShield = AC.attachPauseShield(stage, (p) => setPaused(p));

    // ---------- 尺寸 ----------
    function resize() {
      const rect = stage.getBoundingClientRect();
      DPR = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(240, rect.width);
      H = Math.max(320, rect.height);
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      cx = W / 2;
      horizonY = H * .355;
      groundY = H * .81;
      laneGap = W * .265;
      pxPerM = Math.min(H * .092, W * .165);
      art = root.SeleneRunnerArt.create(ctx,{W,H,DPR,horizonY,groundY,laneGap,pxPerM,scaleAt,sxAt,syAt});
    }
    if (typeof ResizeObserver !== 'undefined') {
      resizeObs = new ResizeObserver(resize);
      resizeObs.observe(stage);
    }

    // ---------- 透视 ----------
    const scaleAt = (z) => FOV / (FOV + z);
    const syAt = (z) => horizonY + (groundY - horizonY) * scaleAt(z);
    const sxAt = (lane, z) => cx + lane * laneGap * scaleAt(z);
    resize();

    // ---------- 路段生成 ----------
    function addCoin(lane, z, y) {
      entities.push({ kind: 'coin', lane, z, y: y || 0, spin: rng() * 6 });
    }
    function coinLine(lane, z, n, y) {
      for (let i = 0; i < n; i++) addCoin(lane, z + i * 1.5, y || 0);
    }
    function coinArc(lane, z) {
      // 越过障碍的金币弧线
      const ys = [0.2, 0.75, 1.2, 1.45, 1.2, 0.75, 0.2];
      for (let i = 0; i < ys.length; i++) addCoin(lane, z + (i - 3) * 1.3, ys[i]);
    }

    function genChunk() {
      const cfg = DIFF_CFG[diff];
      const z0 = nextEntityZ;
      const progress = clamp((dist + z0) / 900, 0, 1); // 跑得越远越难
      const roll = rng();
      // 每个路段独立布置，障碍不吸附到固定的三条中线。
      const offset = (rng()-.5)*.35;
      const lanes = [offset-1, offset, offset+1];
      const freeLane = lanes[Math.floor(rng() * 3)];

      if (dist+z0<31 || roll>.79) {
        // 海风弯道：两排浮标之间留出连续变化的通道，星币标出路线。
        const dir = rng()>.5 ? 1 : -1;
        const length = Math.max(28, speed*2.4);
        for(let i=0;i<13;i++) {
          const t=i/12, center=dir*(.68+progress*.29)*Math.sin(t*Math.PI*2);
          const z=z0+4+t*length;
          addCoin(center,z,0);
          if(i%2===0) for(const side of [-1,1]) {
            const x = center+side*(.9-progress*.16);
            if(Math.abs(x)<1.39) entities.push({kind:'buoy', lane:x, z, len:.52});
          }
        }
        nextEntityZ = z0+length+9;
      } else if (dist + z0 > 145 && roll < 0.08) {
        // 对向列车从隔离区间进入，不和前一组静态障碍合围。
        const ln = lanes.filter(lane=>lane!==freeLane)[rng()<.5 ? 0 : 1];
        const vz = 6 + progress * 3;
        const z = (z0 + 8) * (1 + vz / speed);
        entities.push({ kind: 'train', lane: ln, z, len: 12, color: 0, vz, oncoming: true });
        coinLine(freeLane, z0 + 2, 7);
        nextEntityZ = z0 + 28;
      } else if (roll < 0.17) {
        // 纯金币线 + 偶尔道具
        const end = rng()*2.2-1.1;
        for(let i=0;i<10;i++) addCoin(freeLane+(end-freeLane)*(.5-.5*Math.cos(i*Math.PI/9)),z0+2+i*1.55,0);
        if (rng() < 0.30) spawnPower(lanes.filter((l) => l !== freeLane)[Math.floor(rng() * 2)], z0 + 6);
        nextEntityZ = z0 + 18;
      } else if (roll < 0.16 + 0.30 * cfg.density) {
        // 栏杆阵：1~2 道低/高栏，保证至少一条可通行道（跳跃/滑铲皆可）
        const others = lanes.filter((l) => l !== freeLane);
        const nBar = rng() < 0.45 + progress * 0.4 ? 2 : 1;
        const pick = rng() < 0.5 ? others.slice(0, nBar) : others.reverse().slice(0, nBar);
        pick.forEach((ln, i) => {
          const kind = rng() < 0.5 ? 'low' : 'high';
          entities.push({ kind, lane: ln, z: z0 + 4 + (i === 1 && rng() < 0.5 ? 3 : 0), len: 0.8 });
        });
        if (rng() < 0.4) coinArc(freeLane, z0 + 4);
        else coinLine(freeLane, z0 + 2, 4);
        nextEntityZ = z0 + 16;
      } else if (roll < .60 + .22 * (cfg.density-1)) {
        // 火车阵：1~2 条车道静态火车，一条可带跳板上顶
        const others = lanes.filter((l) => l !== freeLane);
        const withRamp = rng() < 0.55;
        const incline = withRamp ? Math.max(6, speed * .58) : 0;
        if (rng() < 0.5) others.reverse();
        others.forEach((ln, i) => {
          const len = 10 + rng() * 9 + progress * 6;
          const z = z0 + 3 + (i === 1 ? rng() * 6 : incline);
          const train = { kind: 'train', lane: ln, z, len, color: Math.floor(rng() * 4) };
          entities.push(train);
          if (withRamp && i === 0) {
            entities.push({ kind:'ramp', lane:ln, z:z-incline, len:incline, train });
            for(let j=1;j<=3;j++) addCoin(ln,z-incline*(1-j/4),root.SeleneRunnerArt.slopeHeight(j/4));
            // 车顶金币
            for (let k = 0; k < Math.floor(len / 2.2); k++) addCoin(ln, z + 1.5 + k * 2.2, ROOF_H);
          }
        });
        if (rng() < 0.35) coinLine(freeLane, z0 + 2, 6);
        nextEntityZ = z0 + 33 + progress * 8 + incline;
      } else if (roll < .70 + .15 * (cfg.density-1)) {
        // 警示牌阵：两条车道挡死，必须走空道
        const others = lanes.filter((l) => l !== freeLane);
        others.forEach((ln) => entities.push({ kind: 'sign', lane: ln, z: z0 + 5, len: 0.8 }));
        coinLine(freeLane, z0 + 1, 7);
        nextEntityZ = z0 + 18;
      } else {
        // 道具 + 混合小障碍
        spawnPower(freeLane, z0 + 5);
        const others = lanes.filter((l) => l !== freeLane);
        if (rng() < 0.7) entities.push({ kind: rng() < 0.5 ? 'low' : 'high', lane: others[0], z: z0 + 5, len: 0.8 });
        coinLine(freeLane, z0 + 2, 5);
        nextEntityZ = z0 + 17;
      }
      // 根据当前速度留出反应间距
      nextEntityZ += Math.max(4, speed * 0.30);
    }

    function spawnPower(lane, z) {
      const kinds = ['magnet', 'x2', 'shoes', 'board'];
      entities.push({ kind: 'power', power: kinds[Math.floor(rng() * kinds.length)], lane, z, y: 0.6 });
    }

    // ---------- 粒子 / 飘字 / 横幅 ----------
    function addBurst(x, y, color, count) {
      for (let i = 0; i < (count || 10); i++) {
        const a = (Math.PI * 2 * i) / (count || 10) + Math.random() * 0.5;
        const spd = 40 + Math.random() * 90;
        particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 30, color, life: 0.4 + Math.random() * 0.3, size: 2.5 + Math.random() * 3 });
      }
    }
    function addFloat(text, x, y, color) {
      floatTexts.push({ text, x, y, color: color || '#fff', life: 0.9, maxLife: 0.9 });
    }
    function showBanner(text, sub, color) {
      banner = { text, sub: sub || '', ttl: 2.2, color: color || '#fbbf24' };
    }

    // ---------- HUD ----------
    const hudCache = { score: -1, coins: -1, speed: '', powers: '' };
    function updateHud() {
      const s = Math.floor(score * multiplier());
      if (s !== hudCache.score) {
        hudCache.score = s;
        container.querySelector('#srScore').textContent = fmt(s);
      }
      if (runCoins !== hudCache.coins) {
        hudCache.coins = runCoins;
        container.querySelector('#srCoins').textContent = fmt(runCoins);
      }
      const spd = '×' + (speed / DIFF_CFG[diff].baseSpeed).toFixed(1);
      if (spd !== hudCache.speed) {
        hudCache.speed = spd;
        container.querySelector('#srSpeed').textContent = spd;
      }
      let pw = '';
      for (const [id,name,duration] of [['magnet','磁铁',8],['x2','双倍',10],['shoes','弹簧鞋',12]]) {
        const sec = Math.ceil(player[id]);
        if (sec) pw += `<div class="sr-pw"><i style="width:${sec/duration*100}%"></i>${name} ${sec}s</div>`;
      }
      if (player.board) pw += '<div class="sr-pw">滑板护盾 ×1</div>';
      if (pw !== hudCache.powers) {
        hudCache.powers = pw;
        powersEl.innerHTML = pw;
      }
    }

    // ---------- 游戏流程 ----------
    function resetWorld() {
      entities = [];
      particles = [];
      floatTexts = [];
      nextEntityZ = 30;
      banner.ttl = 0;
    }

    const multiplier = () => AC.DIFFS.find((d) => d.id === diff)?.mult || 1;
    const pauseBtn = container.querySelector('#srPauseBtn');
    const diffButtons = container.querySelectorAll('#srDiffs button, #srDailyBtn');
    function lockSettings(locked) {
      diffButtons.forEach((b) => { b.disabled = locked; });
      pauseBtn.disabled = !locked;
    }

    function startGame() {
      if (phase !== 'menu' && phase !== 'over') return;
      lockSettings(true);
      stage.dataset.phase = 'run';
      const cfg = DIFF_CFG[diff];
      rng = dailyMode ? AC.createSeededRng(`${AC.getTodaySeedStr()}-runner-${diff}`) : Math.random;
      resetWorld();
      phase = 'run';
      // 暖场直道给第一次上手的玩家留出读图时间。
      coinLine(0, 7, 6);
      entities.push({kind:'low', lane:0, z:21, len:0.8});
      coinArc(0, 21);
      speed = cfg.baseSpeed;
      dist = 0;
      score = 0;
      runCoins = 0;
      elapsed = 0;
      nextMilestoneIdx = 0;
      revived = false;
      invuln = 0;
      shake = 0;
      Object.assign(player, { lane: 0, x: 0, y: 0, vy: 0, jumping: false, slide: 0, bob: 0, roofTrain: null, surfaceY:0, slope:null, magnet: 0, x2: 0, shoes: 0, board: false });
      startOv.style.display = 'none';
      overOv.style.display = 'none';
      picker.style.display = 'none';
      setPaused(false);
      runToken = AC.startRun('subway-runner', { diff, daily: dailyMode });
      lastTs = performance.now();
      updateHud();
    }

    function saveRecords(finalScore) {
      const rec = getRecord() || {};
      const achieved = MILESTONES.filter((m) => finalScore >= m).length;
      onSaveRecord({
        bestScore: Math.max(rec.bestScore || 0, finalScore),
        bestDistance: Math.max(rec.bestDistance || 0, Math.floor(dist)),
        bestCoins: Math.max(rec.bestCoins || 0, runCoins),
        totalCoins: (rec.totalCoins || 0) + runCoins,
        runs: (rec.runs || 0) + 1,
        cleared: Math.max(rec.cleared || 0, achieved),
        lastDiff: diff,
      });
      return rec;
    }

    function crash(reason) {
      if (invuln > 0 || phase !== 'run') return;
      if (player.board) {
        // 滑板护盾：免撞一次
        player.board = false;
        invuln = 1.4;
        shake = 8;
        const px = sxAt(player.x, 0);
        const py = syAt(0) - player.y * pxPerM;
        addBurst(px, py - 40, '#f59e0b', 18);
        addFloat('滑板挡下撞击!', px, py - 90, '#fbbf24');
        // 清掉面前障碍
        entities.forEach((e) => { if (e.z < 9 && e.kind !== 'coin' && e.kind !== 'power') e.z = -999; });
        updateHud();
        return;
      }
      phase = 'dying';
      crashSpeed = speed;
      picker.style.display = 'none';
      stumbleT = 0;
      shake = 12;
      const px = sxAt(player.x, 0);
      const py = syAt(0) - player.y * pxPerM;
      addBurst(px, py - 40, '#ef4444', 22);
      crashReason = reason;
    }

    // 先决定是否续跑，同一枚对局令牌只结算一次。
    function gameOver() {
      pauseBtn.disabled = true;
      overOv.style.display = 'flex';
      if (!revived && runCoins >= REVIVE_COST) {
        phase = 'offer';
        overOv.innerHTML = `<div class="sr-card"><strong>${crashReason}</strong>
          <p>本局 ${runCoins} 枚金币，可续跑一次。</p>
          <button class="sr-btn" id="srReviveBtn">花 ${REVIVE_COST} 金币继续</button>
          <button class="sr-btn ghost" id="srFinishBtn">结束并结算</button></div>`;
        overOv.querySelector('#srFinishBtn').onclick = settleRun;
        overOv.querySelector('#srReviveBtn').onclick = () => {
          if (phase !== 'offer') return;
          revived = true;
          speed = crashSpeed;
          runCoins -= REVIVE_COST;
          phase = 'run';
          pauseBtn.disabled = false;
          invuln = 1.8;
          entities = entities.filter((e) => e.z >= 14 || e.kind === 'coin' || e.kind === 'power');
          Object.assign(player, { vy: 0, y: 0, jumping: false, slide: 0, roofTrain: null, surfaceY:0, slope:null });
          overOv.style.display = 'none';
          lastTs = performance.now();
          showBanner('继续出发', '短暂无敌 1.8 秒', '#4ade80');
          updateHud();
        };
      } else settleRun();
    }

    function settleRun() {
      if (!runToken?.active) return;
      phase = 'over';
      stage.dataset.phase = 'over';
      lockSettings(false);
      const finalScore = Math.floor(score * multiplier());
      lastCheck = AC.finishRun(runToken, { won: false, score: finalScore, maxScorePerSec: 500 });
      const prev = lastCheck.valid ? saveRecords(finalScore) : getRecord() || {};
      const newBest = lastCheck.valid && finalScore > (prev.bestScore || 0);
      overOv.innerHTML = `<div class="sr-card">
        <div class="sr-line">${icon('train')} ${DIFF_CFG[diff].label}${dailyMode ? ' · 每日' : ''}　×${multiplier()}</div>
        <h3>${crashReason}</h3><div class="sr-score-big">${fmt(finalScore)}</div>
        <p>${fmt(dist)} m　·　金币 ${runCoins}　·　${newBest ? '新纪录' : '最高 ' + fmt(prev.bestScore)}</p>
        ${lastCheck.valid ? '' : `<p>${lastCheck.reason}</p>`}
        <button class="sr-btn" id="srRetryBtn">${icon('restart')} 再来一局</button>
        <button class="sr-btn ghost" id="srOverHeroBtn">${icon('swap')} 换角色</button></div>`;
      overOv.querySelector('#srRetryBtn').onclick = startGame;
      overOv.querySelector('#srOverHeroBtn').onclick = openPicker;
    }

    function setPaused(p) {
      if (phase !== 'run' && p) return;
      paused = p;
      touchStart = null;
      held.clear();
      if (!p) picker.style.display = 'none';
      pauseBtn.innerHTML = icon(p ? 'play' : 'pause',{size:15});
      pauseBtn.setAttribute('aria-label', p ? '继续' : '暂停');
      if (pauseShield) pauseShield.setPaused(p);
      if (!p) lastTs = performance.now();
    }

    // ---------- 操作 ----------
    const held = new Set();
    const steer = key => ['ArrowLeft','a','A'].includes(key) ? -1 : ['ArrowRight','d','D'].includes(key) ? 1 : 0;
    const release = e => held.delete(steer(e.key));
    const blur = () => { held.clear(); touchStart = null; };
    window.addEventListener('keyup', release);
    window.addEventListener('blur', blur);
    function doJump() {
      if (phase !== 'run' || paused) return;
      AC.recordAction(runToken);
      if (player.slide > 0) player.slide = 0;
      if (!player.jumping) {
        player.jumping = true;
        player.roofTrain = player.slope = null;
        player.vy = player.shoes > 0 ? 10.6 : 7.4;
      }
    }
    function doSlide() {
      if (phase !== 'run' || paused) return;
      AC.recordAction(runToken);
      if (player.jumping) {
        player.vy = Math.min(player.vy, -13); // 快速下落
      }
      player.slide = 0.72;
    }

    function onKeyDown(e) {
      if ((e.repeat && !['a','A','d','D','ArrowLeft','ArrowRight'].includes(e.key)) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (picker.style.display !== 'none') {
        if (e.key === 'Escape') picker.style.display = 'none';
        return;
      }
      if (e.key === 'Enter' && e.target.tagName === 'BUTTON') return;
      if (e.key === 'p' || e.key === 'P') {
        if (phase === 'run') setPaused(!paused);
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && (phase === 'menu' || phase === 'over')) {
        const btn = phase === 'menu' ? container.querySelector('#srStartBtn') : overOv.querySelector('#srRetryBtn');
        if (btn) { e.preventDefault(); btn.click(); }
        return;
      }
      if (phase !== 'run' || paused) return;
      const direction = steer(e.key);
      if (direction) {
        e.preventDefault();
        if (e.repeat) return;
        held.add(direction);
        player.lane = clamp(player.lane + direction*.18,-1.23,1.23);
        AC.recordAction(runToken);
      }
      else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') { e.preventDefault(); doJump(); }
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); doSlide(); }
    }
    window.addEventListener('keydown', onKeyDown);

    // 到达阈值立即响应，抬手不重复触发。捕获后允许手指划出画面。
    let touchStart = null;
    canvas.addEventListener('pointerdown', (e) => {
      if (phase !== 'run' || paused || touchStart || e.button !== 0) return;
      touchStart = { x:e.clientX, y:e.clientY, id:e.pointerId, origin:player.lane, time:performance.now() };
      canvas.setPointerCapture(e.pointerId);
    });
    function swipe(e) {
      if (e.pointerId !== touchStart?.id || phase!=='run' || paused) return;
      const dx = e.clientX - touchStart.x, dy = e.clientY - touchStart.y;
      const end = e.type === 'pointerup';
      if (!touchStart.drag && Math.max(Math.abs(dx), Math.abs(dy)) < 10) {
        if (!end) return;
        if (performance.now()-touchStart.time<360) doJump();
      } else if (touchStart.drag || Math.abs(dx)>Math.abs(dy)) {
        if (!touchStart.drag) AC.recordAction(runToken);
        else if (Math.abs(dy)>28 && Math.abs(dy)>Math.abs(e.clientX-touchStart.lastX)) {
          if (dy<0) doJump(); else doSlide();
          touchStart.y=e.clientY;
        }
        touchStart.lastX=e.clientX;
        touchStart.drag = true;
        const target = touchStart.origin + dx/laneGap;
        player.lane = clamp(target,-1.23,1.23);
        touchStart.origin += player.lane-target;
        if (!end) return;
      } else if (dy<0) doJump();
      else doSlide();
      touchStart = null;
    }
    canvas.addEventListener('pointermove', swipe);
    canvas.addEventListener('pointerup', swipe);
    canvas.addEventListener('lostpointercapture', (e) => {
      if (touchStart?.id === e.pointerId) touchStart = null;
    });

    function onVis() {
      if (document.hidden && phase === 'run' && !paused) setPaused(true);
    }
    document.addEventListener('visibilitychange', onVis);

    // ---------- 逻辑 ----------
    const GRAV = 21;
    const ROOF_H = 2.9;

    function step(dt) {
      // 菜单态也滚动背景
      if (phase === 'menu') {
        demoScroll += dt * 2.2;

        updateFx(dt);
        return;
      }
      if (paused || phase === 'over' || phase === 'offer') return;
      elapsed += dt;

      if (phase === 'dying') {
        stumbleT += dt;
        speed = Math.max(0, speed - dt * 26);
        moveWorld(speed * dt, true);
        updateFx(dt);
        if (stumbleT > 0.85) gameOver();
        return;
      }

      const cfg = DIFF_CFG[diff];
      speed = Math.min(cfg.maxSpeed, speed + cfg.accel * dt * speed * 0.35 + cfg.accel * dt * 2);
      const move = speed * dt;
      dist += move;
      const powerMult = player.x2 > 0 ? 2 : 1;
      score += move * 2 * powerMult;

      // 里程碑
      const diffMult = AC.DIFFS.find((d) => d.id === diff)?.mult || 1;
      while (nextMilestoneIdx < MILESTONES.length && score * diffMult >= MILESTONES[nextMilestoneIdx]) {
        const m = MILESTONES[nextMilestoneIdx];
        nextMilestoneIdx++;
        showBanner(`突破 ${fmt(m)} 分里程碑！`, '盲盒掉落进度 +1', '#fde047');
        addBurst(sxAt(player.x, 0), syAt(0) - 90, '#fde047', 20);
      }

      // 玩家横向
      if (held.size && !touchStart) {
        const dir = Number(held.has(1))-Number(held.has(-1));
        player.lane = clamp(player.lane + dt*dir*3.5,-1.23,1.23);
      }
      player.x += (player.lane - player.x) * (1 - Math.exp(-dt * 21));
      player.bob += Math.min(move * 1.35, dt * 17);

      const previousY = player.y;
      const previousSlide = player.slide;
      moveWorld(move, false);
      followSurface(dt);

      if (player.slide > 0) player.slide = Math.max(0, player.slide - dt);
      if (invuln > 0) invuln = Math.max(0, invuln - dt);
      if (player.magnet > 0) player.magnet = Math.max(0, player.magnet - dt);
      if (player.x2 > 0) player.x2 = Math.max(0, player.x2 - dt);
      if (player.shoes > 0) player.shoes = Math.max(0, player.shoes - dt);

      checkCollisions(move, previousY, previousSlide, dt);
      updateFx(dt);
      updateHud();
    }

    // 斜坡和车顶共用一条连续的地面曲线。换道离开时保留当前高度，自然下落。
    function followSurface(dt) {
      const aligned = e => Math.abs(player.x - e.lane) < .55;
      const onPath = e => aligned(e) && e.z <= 0 && e.z + e.len > 0;
      const ramp = entities.find(e => e.kind==='ramp' && onPath(e));
      const train = entities.find(e => e.kind==='train' && !e.oncoming && onPath(e));
      const height = ramp ? root.SeleneRunnerArt.slopeHeight(-ramp.z/ramp.len) : train ? ROOF_H : 0;
      const prev = player.y;
      player.surfaceY = height <= prev+.12 ? height : 0;
      const supported = (ramp && (player.slope===ramp || height <= prev+.12)) || (train && prev>=ROOF_H-.04);
      if (!player.jumping && !supported && prev>0) {
        player.jumping = true;
        player.vy = 0;
      }
      if (player.jumping) {
        player.y += player.vy*dt;
        player.vy -= GRAV*dt;
        if (player.y>height || player.vy>0 || prev<height-.12) {
          player.slope = player.roofTrain = null;
          if (player.y>0) return;
          player.y = 0;
        } else player.y = height;
        player.jumping = false;
        player.vy = 0;
      } else if (supported) player.y = height;
      player.slope = ramp && player.y===height ? ramp : null;
      player.roofTrain = train && player.y===ROOF_H ? train : null;
    }

    function moveWorld(move, demo) {
      for (const e of entities) {
        e.z -= move + (e.vz ? e.vz * (move / Math.max(0.001, speed)) : 0);
      }
      entities = entities.filter(e=>e.z+(e.len||0) > (e.kind==='ramp'||e.kind==='train'?-9:-1));
      nextEntityZ -= move;
      if (!demo) while (nextEntityZ < FAR_Z) genChunk();
    }

    function checkCollisions(move, previousY, previousSlide, dt) {
      const px = player.x;
      const slideTop = 0.3;
      const standTop = 1.6;
      const pTop = player.y + (player.slide > 0 ? slideTop : standTop);
      const pBot = player.y;

      for (const e of entities) {
        if (e.kind === 'coin') {
          // 磁铁吸引
          if (player.magnet > 0 && e.z < 7 && e.z > -1) {
            e.lane += (player.x - e.lane) * 0.22;
            e.y += (player.y + 0.6 - e.y) * 0.22;
          }
          if (Math.abs(e.z) < 0.75 && Math.abs(e.lane - px) < 0.55 && Math.abs(e.y - (player.y + 0.7)) < 1.05) {
            e.z = -999;
            runCoins++;
            const gain = 5 * (player.x2 > 0 ? 2 : 1);
            score += gain;
            addBurst(sxAt(px, 0), syAt(0) - player.y * pxPerM - 46, '#fde047', 6);
            updateHud();
          }
          continue;
        }
        if (e.kind === 'power') {
          if (Math.abs(e.z) < 0.8 && Math.abs(e.lane - px) < 0.6 && Math.abs(e.y - (player.y + 0.7)) < 1.3) {
            e.z = -999;
            const pxS = sxAt(px, 0);
            const pyS = syAt(0) - player.y * pxPerM - 70;
            if (e.power === 'magnet') { player.magnet = 8; addFloat('磁铁 8s', pxS, pyS, '#f87171'); }
            else if (e.power === 'x2') { player.x2 = 10; addFloat('双倍分数 10s', pxS, pyS, '#c4b5fd'); }
            else if (e.power === 'shoes') { player.shoes = 12; addFloat('弹簧鞋 12s', pxS, pyS, '#4ade80'); }
            else { player.board = true; addFloat('滑板护盾!', pxS, pyS, '#fbbf24'); }
            addBurst(pxS, pyS, '#fff', 12);
            updateHud();
          }
          continue;
        }

        // 低栏只有一个深度。在经过栏杆的瞬间计算脚底高度，避免越过后落地又被判撞。
        if (e.kind === 'low') {
          if (e.z > 0 || e.z + move <= 0 || Math.abs(e.lane - px) > .55 || invuln > 0) continue;
          const crossing = (e.z + move) / move;
          const feet = previousY + (pBot - previousY) * crossing;
          const sliding = previousSlide > dt * crossing && feet + slideTop < .32;
          if (!sliding && feet <= 1.02) return crash('撞上了低栏杆！跳或铲都能过');
          continue;
        }

        // 其他障碍仍按原来的碰撞窗口判断。
        if (e.z > 0.55 || e.z + (e.len || 0.8) < -0.45) continue;
        if (Math.abs(e.lane - px) > (e.kind==='buoy' ? .37 : .55)) continue;
        if (invuln > 0) continue;

        if (e.kind === 'buoy' && pBot < .75) return crash('碰到了浮标，沿星币弧线跑或跳过');
        if (e.kind === 'high') {
          // 高吊牌：只有滑铲能过
          if (!(player.slide > 0 && pTop < 0.72)) return crash('撞上了高吊牌！只能滑铲通过');
        } else if (e.kind === 'sign') {
          if (pBot < 2.25) return crash('撞上了警示牌！这条道走不通');
        } else if (e.kind === 'train') {
          const onRoof = player.roofTrain === e || player.slope?.train === e;
          if (!onRoof && pBot < ROOF_H - 0.25) {
            return crash(e.oncoming ? '被对向火车撞飞了！' : '撞上了火车！');
          }
        }
      }
    }

    function updateFx(dt) {
      if (shake > 0) shake = Math.max(0, shake - dt * 24);
      if (banner.ttl > 0) banner.ttl = Math.max(0, banner.ttl - dt);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 160 * dt;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = floatTexts.length - 1; i >= 0; i--) {
        const f = floatTexts[i];
        f.y -= 30 * dt;
        f.life -= dt;
        if (f.life <= 0) floatTexts.splice(i, 1);
      }
    }

    // ---------- 渲染 ----------
    function render() {
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.save();
      if (shake > 0.2) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

      const menu = phase === 'menu';
      const time = menu ? demoScroll / 2.2 : elapsed;
      art.bridge(menu ? demoScroll : dist,time);
      const visible = entities.slice();
      visible.sort((a,b) => b.z + (b.len || 0) - a.z - (a.len || 0));
      drawRunner(menu,visible,time);

      // 粒子与飘字
      for (const p of particles) {
        ctx.globalAlpha = clamp(p.life * 2.4, 0, 1);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      ctx.font = '900 12px sans-serif';
      ctx.textAlign = 'center';
      for (const f of floatTexts) {
        ctx.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(15,23,42,0.7)';
        ctx.strokeText(f.text, f.x, f.y);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
      }
      ctx.globalAlpha = 1;

      // 横幅：一张纸质小票，颜色只留在左侧一点。
      if (banner.ttl > 0 && phase === 'run') {
        const a = Math.min(1, banner.ttl * 1.8);
        ctx.globalAlpha = a;
        const bw = Math.min(W - 44, 244), bh = banner.sub ? 52 : 34;
        const bx = (W - bw) / 2, by = 42;
        const rr = (x, y, w, h, r) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); };
        ctx.fillStyle = 'rgba(31,17,22,0.22)';
        rr(bx, by + 3, bw, bh, 14); ctx.fill();
        const paper = ctx.createLinearGradient(0, by, 0, by + bh);
        paper.addColorStop(0, '#fff8e8'); paper.addColorStop(1, '#f1e2c9');
        ctx.fillStyle = paper; rr(bx, by, bw, bh, 14); ctx.fill();
        ctx.strokeStyle = 'rgba(96,58,48,0.22)'; ctx.lineWidth = 1;
        rr(bx + .5, by + .5, bw - 1, bh - 1, 13.5); ctx.stroke();
        ctx.fillStyle = banner.color;
        ctx.beginPath(); ctx.arc(bx + 16, by + bh / 2, 4, 0, Math.PI * 2); ctx.fill();
        ctx.textAlign = 'left';
        ctx.fillStyle = '#3a2830';
        ctx.font = '700 15px "Songti SC",STSong,serif';
        ctx.fillText(banner.text, bx + 28, by + (banner.sub ? 23 : 22));
        if (banner.sub) {
          ctx.fillStyle = '#7d6b72';
          ctx.font = '11px system-ui,sans-serif';
          ctx.fillText(banner.sub, bx + 28, by + 40);
        }
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }

    function drawRunner(menu,visible,time) {
      const x = sxAt(player.x,0);
      const base = menu ? H*.755 : groundY;
      const size = Math.min(laneGap*.99, H*.17);
      const y = base - player.y * pxPerM;
      const stride = menu ? demoScroll*2.3 : player.bob;
      const artRunner=root.SeleneRunnerArt;
      const pose=artRunner.pose(look,player,stride,player.lane-player.x,phase==='dying'?stumbleT:0);
      const surface=menu?0:Math.min(player.y,player.surfaceY||0);
      const cast=()=>{
        ctx.save();ctx.translate(x,base-surface*pxPerM);ctx.scale(size/100,size/100);
        artRunner.shadow(ctx,pose,(player.y-surface)*pxPerM/size,(x/W-.295)*.75);
        ctx.restore();
      };
      // 路面的投影被障碍物遮挡；上坡后再把影子落在坡面或车顶。
      if(!surface)cast();
      for(const e of visible)art.entity(e,time);
      if(surface)cast();
      ctx.save(); ctx.translate(x,y); ctx.scale(size/100,size/100);
      if (invuln>0) ctx.globalAlpha=.77+Math.cos(elapsed*20)*.2;
      artRunner.runner(ctx,pose,player);
      ctx.restore();
    }

    function loop(ts) {
      if (destroyed) return;
      const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;
      // 固定上限的小步长，避免低帧率时跨过拾取窗口。
      const ticks = Math.max(1, Math.ceil(dt * 90));
      for (let i = 0; i < ticks; i++) step(dt / ticks);
      if (!paused) render();
      rafId = requestAnimationFrame(loop);
    }

    // ---------- UI 事件 ----------
    container.querySelector('#srStartBtn').onclick = startGame;
    container.querySelector('#srPickBtn').onclick = () => openPicker();
    container.querySelector('#srHeroBtn').onclick = () => {
      if (phase !== 'run') return;
      if (!paused) setPaused(true);
      openPicker();
    };
    container.querySelector('#srPauseBtn').onclick = () => {
      if (phase === 'run') setPaused(!paused);
    };
    container.querySelectorAll('#srDiffs .sr-pill').forEach((btn) => {
      btn.onclick = () => {
        diff = btn.dataset.diff;
        container.querySelectorAll('#srDiffs .sr-pill').forEach((b) => b.classList.toggle('active', b === btn));
        if (phase === 'over') {
          phase = 'menu';
          stage.dataset.phase = 'menu';
          startOv.style.display = 'flex';
          overOv.style.display = 'none';
          const best = getRecord() || {};
          startOv.querySelector('.sr-best').textContent = `最高 ${fmt(best.bestScore)} 分　·　最远 ${fmt(best.bestDistance)} m`;
          player.slide = player.y = player.lane = player.x = invuln = 0;
          player.jumping = false; player.roofTrain = player.slope = null;
          player.board = false;
          resetWorld();
        }
      };
    });
    const dailyBtn = container.querySelector('#srDailyBtn');
    dailyBtn.onclick = () => {
      dailyMode = !dailyMode;
      dailyBtn.setAttribute('aria-pressed', String(dailyMode));
    };
    container.querySelector('#srPickerClose').onclick = () => { picker.style.display = 'none'; };

    function openPicker() {
      picker.style.display = picker.style.display === 'none' ? 'block' : 'none';
    }

    function buildPickerStrip() {
      const strip = container.querySelector('#srStrip');
      strip.innerHTML = '';
      heroes.forEach((h, i) => {
        const b = document.createElement('button');
        b.className = 'sr-hero' + (i === heroIdx ? ' sel' : '');
        b.type = 'button';
        b.innerHTML = '<img alt=""/><span></span>';
        b.firstChild.src = h.src;
        b.lastChild.textContent = h.label;
        b.onclick = () => applyHero(i);
        strip.appendChild(b);
      });
    }

    // ---------- 启动 ----------
    heroes = buildHeroes();
    let savedHero = '';
    try { savedHero = localStorage.getItem(STORAGE_HERO) || ''; } catch {}
    const idx = heroes.findIndex((h) => h.id === savedHero);
    buildPickerStrip();
    applyHero(idx >= 0 ? idx : 0);
    resetWorld();
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);

    return {
      destroy() {
        if (phase === 'offer' || phase === 'dying') settleRun();
        destroyed = true;
        if (rafId) cancelAnimationFrame(rafId);
        if (resizeObs) resizeObs.disconnect();
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', release);
        window.removeEventListener('blur', blur);
        document.removeEventListener('visibilitychange', onVis);
        // 未结算的对局保留锁以触发防 S/L；已结束的静默清理
        if (phase === 'over') AC.abortRunQuiet(runToken);
      },
    };
  }

  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['subway-runner'] = {
    id: 'subway-runner',
    name: '暮光海桥',
    badge: '新游戏',
    desc: '横拖自由跑位，沿星币曲线绕过浮标、跃上电车',
    gradient: 'linear-gradient(145deg, #e58c7e, #625785)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="13" rx="3"/><path d="M5 10h14M9 16l-2 5M15 16l2 5M7 19h10"/><circle cx="9" cy="13" r="1" fill="currentColor"/><circle cx="15" cy="13" r="1" fill="currentColor"/></svg>',
    formatStat: (rec) => (rec && rec.bestScore ? `最高 ${fmt(rec.bestScore)} · 金币 ${fmt(rec.totalCoins || rec.bestCoins)}` : '海桥自由跑酷 · 横拖移动'),
    create: createSubwayRunner,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
