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
      resize(w,h) {
        if (canvas.width!==w) canvas.width=w;
        if (canvas.height!==h) canvas.height=h;
      },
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
    let distance=0,drag=false, generation=0, failed=false, mounted=false;
    const seatFields=['alive','color','selected','turn','hit'];
    const span = () => {
      const [a,b] = fingers.values(); return Math.hypot(a.x-b.x,a.y-b.y);
    };
    function queue() {
      if (!dead && !document.hidden && !frame && width && height) frame=requestAnimationFrame(tick);
    }
    function tick(now) {
      frame=0;
      if (dead || document.hidden || !width || !height) return;
      if (last && now-last < 1000/(engine.fps || (mobile?30:60))-1) return queue();
      last=now;
      state.pulse=clamp((until-now)/820,0,1);
      try { engine.draw(state,now); }
      catch (error) { if (engine===backup) throw error; restore(); return; }
      if (state.pulse) queue();
    }
    function update(patch) {
      if (dead) return;
      const seats=patch.seats;
      let changed=seats && (seats.length!==state.seats.length ||
        seats.some((seat,i)=>seatFields.some(key=>seat[key]!==state.seats[i][key])));
      for (const key of ['angle','tilt','zoom','hot','icon']) {
        if (key in patch && state[key]!==patch[key]) changed=true;
      }
      if (patch.pulse && !reduced && !document.hidden) { until=performance.now()+820; changed=true; }
      else if ('pulse' in patch && (until || state.pulse)) { until=0; changed=true; }
      Object.assign(state,patch);
      if (changed) queue();
    }
    function resize() {
      if (dead || document.hidden) return;
      const w=stage.clientWidth, h=stage.clientHeight;
      if (!w || !h) { width=height=0; return; }
      const scale=engine===backup?Math.min(root.devicePixelRatio||1,mobile?1.35:1.65,800/w):1;
      const x=Math.round(w*scale), y=Math.round(h*scale);
      if (width===x && height===y) return;
      width=x; height=y;
      engine.resize(width,height);
      queue();
    }
    function swap(next,view) {
      fingers.clear();
      canvas.replaceWith(next);
      canvas=next; engine=view;
      width=height=0;
      resize();
    }
    function release() {
      generation++;
      if (engine===backup) return;
      engine.destroy();
      swap(flat,backup);
    }
    function restore() {
      if (dead) return;
      failed=true;
      Object.assign(state,{angle:0,tilt:.53,zoom:1});
      release();
      queue();
    }
    // Only retire the view. The match, socket and latest seat state stay live.
    async function mount() {
      if (!root.loadVisual || dead || failed || document.hidden || engine!==backup) return;
      const id=++generation;
      try {
        const {roulette}=await root.loadVisual('roulette');
        if (dead || document.hidden || id!==generation) return;
        const next=flat.cloneNode(false);
        const view=roulette(next,azimuth,()=>{ if (id===generation) restore(); });
        next.dataset.renderer='three';
        if (!mounted) Object.assign(state,{angle:-.26,tilt:.34,zoom:1});
        mounted=true;
        swap(next,view);
      } catch { if (id===generation) restore(); }
    }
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
      if (document.hidden) {
        cancelAnimationFrame(frame);
        frame=last=until=state.pulse=0;
        release();
      } else { resize(); queue(); mount(); }
    }
    document.addEventListener('visibilitychange',visibility);
    resize(); mount();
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
