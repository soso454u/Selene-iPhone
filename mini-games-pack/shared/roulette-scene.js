// Keep the original dial active until the optional 3D table is ready.
(function (root) {
  'use strict';
  const tau = Math.PI * 2;
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const azimuth = (i,n) => n === 2 ? (i-.5)*Math.PI : i*tau/n;
  // 月蚀牌面：漆底上刻骨白细线，十二罗马数字、放射扇区与中心月蚀。
  function dial(canvas,size) {
    canvas.width = canvas.height = size;
    const c = canvas.getContext('2d');
    c.scale(size/768,size/768);
    c.translate(384, 384);
    c.beginPath(); c.arc(0, 0, 384, 0, tau); c.clip();
    const grd = c.createRadialGradient(0, 0, 24, 0, 0, 384);
    grd.addColorStop(0, '#51202b'); grd.addColorStop(.42, '#2c1019');
    grd.addColorStop(.8, '#190b11'); grd.addColorStop(1, '#0c0609');
    c.fillStyle = grd; c.fillRect(-384, -384, 768, 768);
    for (let i = 0; i < 24; i++) {
      if (i % 2) continue;
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 349, i * tau / 24, (i + 1) * tau / 24);
      c.closePath(); c.fillStyle = '#e8d3ac0f'; c.fill();
    }
    c.strokeStyle = '#e4cda4';
    for (const [r, w] of [[74, 1.4], [86, 1.4], [140, 1], [172, 1.6], [214, 1.4], [286, 2.6], [300, 1.2], [352, 1], [372, 1.6]]) {
      c.lineWidth = w; c.beginPath(); c.arc(0, 0, r, 0, tau); c.stroke();
    }
    for (let i = 0; i < 144; i++) {
      c.rotate(tau / 144);
      c.lineWidth = 1; c.beginPath(); c.moveTo(0, 354); c.lineTo(0, i % 6 ? 363 : 371); c.stroke();
    }
    c.lineWidth = 1; c.strokeStyle = '#c9a77a44';
    for (let i = 0; i < 24; i++) { c.rotate(tau / 24); c.beginPath(); c.moveTo(0, 176); c.lineTo(0, 284); c.stroke(); }
    c.fillStyle = '#e9d3a9'; c.font = '26px Georgia,serif'; c.textAlign = 'center';
    ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'].forEach((n, i) => {
      c.save(); c.rotate(i * tau / 12); c.translate(0, -330); c.rotate(Math.PI); c.fillText(n, 0, 0); c.restore();
    });
    for (let i = 0; i < 12; i++) {
      c.save(); c.rotate(i * tau / 12 + tau / 24); c.translate(0, -196);
      c.fillStyle = '#f4d9a4'; c.beginPath();
      c.moveTo(0, -5); c.lineTo(1.6, -1.6); c.lineTo(5, 0); c.lineTo(1.6, 1.6); c.lineTo(0, 5);
      c.lineTo(-1.6, 1.6); c.lineTo(-5, 0); c.lineTo(-1.6, -1.6); c.closePath(); c.fill();
      c.restore();
    }
    c.beginPath(); c.arc(0, 0, 62, 0, tau); c.fillStyle = '#0c0609'; c.fill();
    c.lineWidth = 2; c.strokeStyle = '#e9c98f'; c.beginPath(); c.arc(0, 0, 66, 0, tau); c.stroke();
    c.strokeStyle = '#e9c98f55'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 58, 0, tau); c.stroke();
    return canvas;
  }

  function fallback(canvas, face) {
    const c = canvas.getContext('2d');
    let points = [];
    return {
      resize(w,h) { canvas.width=w; canvas.height=h; },
      hit(x,y) { return points.findIndex(([u,v]) => Math.hypot(u-x*canvas.width,v-y*canvas.height)<canvas.height*.11); },
      draw({angle,tilt,zoom,seats,pulse}) {
        const w=canvas.width,h=canvas.height,r=Math.min(w*.43,h*.53)*zoom,sy=Math.sin(tilt);
        c.clearRect(0,0,w,h); c.save(); c.translate(w/2,h*.59);
        c.save(); c.scale(1,sy); c.rotate(angle); c.drawImage(face,-r,-r,2*r,2*r); c.restore();
        c.save(); c.translate(0,-r*.28); c.rotate(.25);
        c.strokeStyle='#f3cf98'; c.beginPath(); c.arc(0,0,r*.42,0,tau); c.stroke();
        c.fillStyle='#e7c48a'; c.beginPath(); c.arc(0,0,r*.35,1.18,tau-1.18);
        c.arc(.133*r,0,r*.324,-Math.PI/2,Math.PI/2,true); c.fill();
        const shine=c.createRadialGradient(0,-r*.09,1,r*.08,0,r*.19);
        shine.addColorStop(0,'#fff6e6'); shine.addColorStop(.32,'#f0b46a'); shine.addColorStop(.86,'#5a2438'); shine.addColorStop(1,'#ffdca6');
        c.fillStyle=shine; c.beginPath(); c.arc(.08*r,0,r*(.17+pulse*.03),0,tau); c.fill(); c.restore();
        points=seats.map((p,i)=>{
          const a=azimuth(i,seats.length)-angle,x=Math.sin(a)*r*.72,y=Math.cos(a)*r*.72*sy;
          c.beginPath(); c.arc(x,y,r*.075,0,tau); c.fillStyle=p.color; c.fill();
          c.lineWidth=p.selected||p.turn?3:1; c.strokeStyle=p.turn?'#ffe4b0':'#f6d79b'; c.stroke();
          c.beginPath(); c.arc(x-r*.025,y-r*.026,r*.023,0,tau); c.fillStyle='#fff9'; c.fill();
          return [x+w/2,y+h*.59];
        });
        c.restore();
      },
      destroy() {},
    };
  }

  root.rouletteScene = function (stage, select) {
    const mobile = root.matchMedia('(any-pointer: coarse)').matches;
    const face = dial(document.createElement('canvas'),mobile?512:768);
    const flat = stage.querySelector('canvas');
    flat.dataset.renderer = 'canvas';
    const backup = fallback(flat,face);
    let engine=backup, canvas=flat;
    const state = {angle:0,tilt:.53,zoom:1,seats:[],pulse:0};
    const reduced = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fingers = new Map();
    let frame=0,last=0,until=0,dead=false,width=0,height=0;
    let distance=0,drag=false;
    const span = () => {
      const [a,b] = fingers.values(); return Math.hypot(a.x-b.x,a.y-b.y);
    };
    function queue() {
      if (!dead && !document.hidden && !frame && width && height) frame=requestAnimationFrame(tick);
    }
    function tick(now) {
      frame=0;
      if (dead || document.hidden || !width || !height) return;
      if (last && now-last < (mobile?31:15)) return queue();
      last=now;
      state.pulse=clamp((until-now)/820,0,1);
      try { engine.draw(state,now); }
      catch (error) { if (engine===backup) throw error; restore(); return; }
      if (state.pulse) queue();
    }
    function update(patch) {
      if (patch.pulse && !reduced && !document.hidden) until=performance.now()+820;
      if (patch.pulse===0) until=0;
      Object.assign(state,patch);
      queue();
    }
    function resize() {
      if (dead) return;
      width=stage.clientWidth; height=stage.clientHeight;
      if (!width || !height) return;
      const scale=engine===backup?Math.min(root.devicePixelRatio||1,mobile?1.35:1.65,800/width):1;
      engine.resize(Math.round(width*scale),Math.round(height*scale));
      queue();
    }
    function swap(next,view) {
      fingers.clear();
      canvas.replaceWith(next);
      canvas=next; engine=view;
      resize();
    }
    function restore() {
      if (dead || engine===backup) return;
      engine.destroy();
      Object.assign(state,{angle:0,tilt:.53,zoom:1});
      swap(flat,backup);
    }
    // Keep the dial usable while a module is in flight. A failed GL canvas
    // cannot be reused for a 2D context, so retain the original one.
    if (root.loadVisual) root.loadVisual('roulette').then(({roulette})=>{
      if (dead) return;
      const next=flat.cloneNode(false);
      const view=roulette(next,azimuth,restore);
      next.dataset.renderer='three';
      Object.assign(state,{angle:-.26,tilt:.34,zoom:1});
      swap(next,view);
    }).catch(restore);
    const observer = typeof ResizeObserver==='function' ? new ResizeObserver(resize) : null;
    if (observer) observer.observe(stage);
    else root.addEventListener('resize',resize);
    function down(e) {
      if (e.target!==canvas || e.button!==0) return;
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      drag=fingers.size>1;
      if (drag) distance=span();
    }
    function zoom(k) { update({zoom:clamp(state.zoom*k,.72,1.65)}); }
    function move(e) {
      const p=fingers.get(e.pointerId); if (!p) return;
      const dx=e.clientX-p.x,dy=e.clientY-p.y;
      if (!drag && Math.hypot(dx,dy)<4) return;
      drag=true; p.x=e.clientX; p.y=e.clientY;
      if (fingers.size>1) { const d=span(); if(distance) zoom(d/distance); distance=d; }
      else update({angle:state.angle-dx*.014,tilt:clamp(state.tilt+dy*.009,.14,1.36)});
    }
    function up(e) {
      if (!fingers.delete(e.pointerId) || drag || e.type!=='pointerup') return;
      const b=canvas.getBoundingClientRect();
      const index=engine.hit((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height);
      if (index>=0) select(index);
    }
    function wheel(e) {if(e.target===canvas){e.preventDefault(); zoom(Math.exp(-e.deltaY*.002));}}
    const input={pointerdown:down,pointermove:move,pointerup:up,lostpointercapture:up,pointercancel:up,wheel};
    for (const [name,fn] of Object.entries(input)) stage.addEventListener(name,fn,{passive:false});
    function visibility() {
      fingers.clear();
      if (document.hidden) {cancelAnimationFrame(frame); frame=until=0;}
      else resize();
    }
    document.addEventListener('visibilitychange',visibility);
    resize();
    return {
      update, overhead:()=>update({angle:0,tilt:1.14,zoom:1.05}), reset:()=>update(engine===backup?{angle:0,tilt:.53,zoom:1}:{angle:-.26,tilt:.34,zoom:1}),
      destroy() {
        dead=true; observer?.disconnect(); cancelAnimationFrame(frame);
        if (!observer) root.removeEventListener('resize',resize);
        for (const [name,fn] of Object.entries(input)) stage.removeEventListener(name,fn);
        fingers.clear();
        document.removeEventListener('visibilitychange',visibility);
        engine.destroy();
        canvas.remove();
      },
    };
  };
})(window);
