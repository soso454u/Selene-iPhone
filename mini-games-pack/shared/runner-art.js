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
