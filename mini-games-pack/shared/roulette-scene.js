// An orrery made of procedural geometry. No image, font or network dependencies.
(function (root) {
  'use strict';
  const tau = Math.PI * 2;
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const azimuth = (i,n) => n === 2 ? (i-.5)*Math.PI : i*tau/n;
  // 月蚀牌面：漆底上刻骨白细线，十二罗马数字、放射扇区与中心月蚀。
  function dial(canvas) {
    canvas.width = canvas.height = 768;
    const c = canvas.getContext('2d');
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

  function webgl(canvas, gl, face) {
    const T = root.THREE;
    const renderer = new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
    const world = new T.Scene(), cam = new T.PerspectiveCamera(34,1,.1,50);
    const ray = new T.Raycaster();
    const metal = color => new T.MeshPhongMaterial({color,specular:0xf3d6ae,shininess:56});
    const brass = metal(0xa9763f), gold = metal(0xf0c582), dark = metal(0x24101d);
    const flat = color => new T.MeshBasicMaterial({color});
    const mesh = (shape,mat,x,y,z,parent=world) => {
      const obj = new T.Mesh(shape,mat);
      obj.position.set(x,y,z); parent.add(obj); return obj;
    };
    const ring = (r,w,y,mat=brass) => {
      const obj = mesh(new T.TorusGeometry(r,w,6,80),mat,0,y,0);
      obj.rotation.x = Math.PI/2;
      return obj;
    };
    const lamp = (color,x,y,z,power) => {
      const light = new T.DirectionalLight(color,power);
      light.position.set(x,y,z); world.add(light);
    };
    world.add(new T.HemisphereLight(0xffe6cc,0x5a3a5a,.95));
    lamp(0xffdca6,-3,6,4,2.24); lamp(0xe06e9a,4,2,-4,2.5);
    lamp(0xffc38a,5,.65,3,1.18);
    mesh(new T.CylinderGeometry(2.96,2.69,.36,72),dark,0,-.21,0);
    const texture = new T.CanvasTexture(face);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy());
    const plate = mesh(new T.CircleGeometry(2.93,80),new T.MeshBasicMaterial({map:texture}),0,0,0);
    plate.rotation.x = -Math.PI/2;
    ring(2.94,.045,0); ring(2.78,.045,-.32); ring(2.87,.017,-.18,gold);
    ring(1.32,.02,.025,gold); ring(3.18,.009,-.14,gold);
    mesh(new T.CylinderGeometry(.69,.82,.17,48),dark,0,.09,0);
    ring(.81,.026,.04); ring(.56,.023,.2); ring(.46,.015,.19,gold);
    const pointer=ring(1.13,.021,.15,flat(0xf6d79b));
    ring(.64,.035,.19,gold);
    // Crescent cut from two arcs, with a bevel to catch the rim lights.
    const curve = new T.Shape();
    curve.absarc(0,0,1.04,1.04, tau-1.04,false);
    curve.absarc(.533,0,1.04*Math.sin(1.04),-Math.PI/2,Math.PI/2,true);
    const moon = mesh(new T.ExtrudeGeometry(curve,{depth:.08,bevelThickness:.045,bevelSize:.04,bevelSegments:2,curveSegments:32}),gold,0,1.38,0);
    moon.rotation.z = .38;
    // Concentric meridians are one line batch with an enamel star at each pole.
    const lines=[];
    for(let i=0;i<64;i++){
      const a=i*tau/64,u=Math.sin(a),v=Math.cos(a);
      const r=i%8===0?1.49:i%2===0?1.36:1.32;
      lines.push(u*1.26,v*1.26,0,u*r,v*r,0);
    }
    const ticks=new T.BufferGeometry();
    ticks.setAttribute('position',new T.Float32BufferAttribute(lines,3));
    const halo=new T.LineSegments(ticks,new T.LineBasicMaterial({color:0xf3cf98}));
    halo.position.set(0,1.38,-.22); world.add(halo);
    const meridian=ring(1.24,.019,1.38,gold);
    meridian.rotation.x=0; meridian.position.z=-.22;
    // Gilded inset and small stars sit just above the front bevel.
    const etching = new T.BufferGeometry().setFromPoints(Array.from({length:49},(_,i)=>{
      const a=1.32+i*(tau-2.64)/48;
      return new T.Vector3(.94*Math.cos(a),.94*Math.sin(a),.13);
    }));
    moon.add(new T.Line(etching,new T.LineBasicMaterial({color:0xffefc4})));
    for (let i=-2;i<=2;i++) {
      const r=i===0?.081:.035;
      const fleck=mesh(new T.OctahedronGeometry(r),flat(0xffefca),-.79*Math.cos(i*.39),.79*Math.sin(i*.39),.14,moon);
      fleck.scale.y=1.7;
    }
    const glowCanvas=document.createElement('canvas');
    glowCanvas.width=glowCanvas.height=128;
    const ctx=glowCanvas.getContext('2d'), glow=ctx.createRadialGradient(64,64,0,64,64,64);
    glow.addColorStop(0,'#fff1c9dd'); glow.addColorStop(.42,'#e9a45a66'); glow.addColorStop(1,'#7a2f3a00');
    ctx.fillStyle=glow; ctx.fillRect(0,0,128,128);
    const aura=new T.CanvasTexture(glowCanvas);
    const light=new T.Sprite(new T.SpriteMaterial({map:aura,blending:T.AdditiveBlending,depthWrite:false}));
    light.position.set(.15,1.37,.04); world.add(light);
    const gemMat = new T.ShaderMaterial({
      uniforms:{pulse:{value:0},tint:{value:new T.Color()}},
      vertexShader:`
        varying vec3 n;
        varying vec3 eye;
        varying vec3 point;
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.);
          point=position; n=normalize(normalMatrix*normal); eye=-mv.xyz;
          gl_Position=projectionMatrix*mv;
        }`,
      fragmentShader:`
        uniform float pulse;
        uniform vec3 tint;
        varying vec3 n;
        varying vec3 eye;
        varying vec3 point;
        void main(){
          float edge=pow(max(0.,1.-abs(dot(normalize(n),normalize(eye)))),2.);
          float shine=max(0.,dot(normalize(n),normalize(vec3(-.6,.8,.4))));
          float wave=sin(28.*point.y+4.*sin(9.*point.x+point.z*6.));
          float veil=pow(.5+.5*wave,5.)*.18;
          vec3 color=mix(vec3(.12,.05,.08),tint,.17+shine*.45+veil+point.y*.36);
          color+=vec3(1.,.93,.82)*(edge+pulse*.6+.36*pow(shine,6.));
          color+=vec3(1.,.98,.9)*pow(shine,64.);
          gl_FragColor=vec4(color,1.);
        }`,
    });
    const stone = new T.SphereGeometry(.49,32,22);
    const gem = mesh(stone,gemMat,.1,1.4,.08);
    gem.position.x=.23;
    const hoop = ring(.76,.018,1.4,gold);
    hoop.rotation.x = 1.12; hoop.position.x=.21;
    const motes = [];
    for (let i=0;i<420;i++) motes.push((Math.random()-.5)*12,Math.random()*8-2,(Math.random()-.5)*12);
    const stars = new T.BufferGeometry();
    stars.setAttribute('position',new T.Float32BufferAttribute(motes,3));
    world.add(new T.Points(stars,new T.PointsMaterial({color:0xffdfad,size:.028,transparent:true,opacity:.78})));
    const pearl=new T.SphereGeometry(.48,16,12);
    const pins = Array.from({length:6},() => {
      const pin = new T.Group(); world.add(pin);
      mesh(new T.CylinderGeometry(.19,.31,.15,28),gold,0,.095,0,pin);
      const jewel = mesh(pearl,new T.MeshPhongMaterial({shininess:64,specular:0xffffff}),0,.44,0,pin);
      mesh(new T.CylinderGeometry(.2,.15,.08,24),dark,0,.19,0,pin);
      jewel.scale.set(.45,.52,.45);
      const halo = mesh(new T.TorusGeometry(.36,.025,5,32),flat(0xffd581),0,.05,0,pin);
      halo.rotation.x = Math.PI/2;
      return {pin,jewel,halo};
    });
    return {
      resize(w,h) {renderer.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix();},
      hit(x,y) {
        ray.setFromCamera({x:x*2-1,y:1-y*2},cam);
        return pins.findIndex(({pin}) => pin.visible && ray.intersectObject(pin,true).length);
      },
      draw({angle,tilt,zoom,seats,pulse,time,hot}) {
        const r = Math.max(9.65,11.9/cam.aspect)/zoom;
        cam.position.set(r*Math.sin(angle)*Math.cos(tilt),.78+r*Math.sin(tilt),r*Math.cos(angle)*Math.cos(tilt));
        cam.lookAt(0,.78,0);
        light.scale.setScalar(3.6+pulse);
        halo.rotation.z=time*.12+pulse*.33;
        pointer.scale.setScalar(.9+pulse*.7);
        pointer.material.color.set(hot?0xff7f76:0xf6d79b);
        gem.rotation.y = time*.75 + pulse*2.6;
        gem.position.y = 1.38+.08*Math.sin(time*1.8)+pulse*.25;
        gemMat.uniforms.pulse.value = pulse;
        gemMat.uniforms.tint.value.setRGB(...(hot ? [1,.23,.18] : [1.,.78,.48]));
        hoop.rotation.y = time*.35;
        pins.forEach(({pin,jewel,halo},i) => {
          const p = seats[i];
          pin.visible = !!p;
          if (!p) return;
          const a = azimuth(i,seats.length);
          pin.position.set(Math.sin(a)*2,0,Math.cos(a)*2);
          jewel.material.color.set(p.color);
          jewel.material.emissive.set(p.color).multiplyScalar((p.turn ? .48:.12)+(p.hit?pulse:0));
          halo.visible = p.selected || p.turn;
          halo.material.color.set(p.turn?0xffe2a8:0xffc98a);
          halo.scale.setScalar(1+.09*Math.sin(time*3));
          jewel.position.y = p.turn ? .62+.07*Math.sin(time*3) : .41;
          jewel.rotation.y = time;
        });
        renderer.render(world,cam);
      },
      destroy() {
        const assets = new Set([texture,aura]);
        world.traverse(o => {if(o.geometry) assets.add(o.geometry); if(o.material) assets.add(o.material);});
        assets.forEach(a => a.dispose());
        renderer.dispose(); renderer.forceContextLoss();
      },
    };
  }

  function fallback(canvas, face) {
    const c = canvas.getContext('2d');
    let points = [];
    return {
      resize(w,h) { canvas.width=w; canvas.height=h; },
      hit(x,y) { return points.findIndex(([u,v]) => Math.hypot(u-x*canvas.width,v-y*canvas.height)<canvas.height*.11); },
      draw({angle,tilt,zoom,seats,time,pulse}) {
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
    const face = dial(document.createElement('canvas'));
    const canvas = stage.querySelector('canvas');
    const gl = canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
    const engine = gl ? webgl(canvas,gl,face) : fallback(canvas,face);
    canvas.dataset.renderer = gl ? 'three' : 'canvas';
    const state = {angle:0,tilt:.53,zoom:1,seats:[],time:0,pulse:0};
    const reduced = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame=0,last=0,dirty=true,dead=false;
    function queue() { if (!dead && !document.hidden && !frame) frame=requestAnimationFrame(tick); }
    function tick(now) {
      frame=0;
      if (dead || document.hidden) return;
      if (dirty || now-last>=(state.pulse>.05?32:66)) {
        state.time+=Math.min(.08,(now-last)/1000); last=now;
        engine.draw(state); dirty=false; state.pulse*=.77;
      }
      if (!reduced) queue();
    }
    function update(patch) { Object.assign(state,patch); if(reduced) state.pulse=0; dirty=true; queue(); }
    function resize() {
      const w=stage.clientWidth,h=stage.clientHeight;
      if (!w || !h) return;
      const scale=Math.min(root.devicePixelRatio||1,1.65,800/w);
      engine.resize(Math.round(w*scale),Math.round(h*scale));
      update({});
    }
    const observer = new ResizeObserver(resize); observer.observe(stage);
    const fingers = new Map();
    let distance=0,drag=false;
    const span = () => {
      const [a,b] = fingers.values(); return Math.hypot(a.x-b.x,a.y-b.y);
    };
    canvas.onpointerdown = e => {
      canvas.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      drag=fingers.size>1;
      if (drag) distance=span();
    };
    function zoom(k) { update({zoom:clamp(state.zoom*k,.72,1.65)}); }
    canvas.onpointermove = e => {
      const p=fingers.get(e.pointerId); if (!p) return;
      const dx=e.clientX-p.x,dy=e.clientY-p.y;
      if (!drag && Math.hypot(dx,dy)<4) return;
      drag=true; p.x=e.clientX; p.y=e.clientY;
      if (fingers.size>1) { const d=span(); if(distance) zoom(d/distance); distance=d; }
      else update({angle:state.angle-dx*.014,tilt:clamp(state.tilt+dy*.009,.14,1.36)});
    };
    canvas.onpointerup = e => {
      if (!fingers.delete(e.pointerId) || drag) return;
      const b=canvas.getBoundingClientRect();
      const index=engine.hit((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height);
      if (index>=0) select(index);
      else update({pulse:1});
    };
    canvas.onlostpointercapture = canvas.onpointercancel = e => fingers.delete(e.pointerId);
    canvas.onwheel = e => {e.preventDefault(); zoom(Math.exp(-e.deltaY*.002));};
    function visibility() {
      fingers.clear();
      if (document.hidden) {cancelAnimationFrame(frame); frame=0;}
      else resize();
    }
    document.addEventListener('visibilitychange',visibility);
    resize();
    return {
      update, reset:()=>update({angle:0,tilt:.53,zoom:1}),
      destroy() {
        dead=true; observer.disconnect(); cancelAnimationFrame(frame);
        document.removeEventListener('visibilitychange',visibility);
        engine.destroy();
      },
    };
  };
})(window);
