import {surface} from './runtime.js';

const tau = Math.PI*2;

export function roulette(canvas, azimuth, lost) {
  const ctx = surface(canvas,lost,true);
  try { return table(ctx,canvas,azimuth); }
  catch (error) { ctx.scope.dispose(); throw error; }
}

function table(ctx, canvas, azimuth) {
    const {THREE:T, renderer, scene:world, scope} = ctx;
    const cam = new T.PerspectiveCamera(34,1,.1,50);
    const own = resource => scope.own(resource);
    const ray = new T.Raycaster(), center = new T.Vector3();
    const metal = (color,specular=0xb59863,shininess=56) => own(new T.MeshPhongMaterial({color,specular,shininess}));
    const brass=metal(0x93602a), gold=metal(0xd49d4e), wood=metal(0x32180f,0x5f3519,38);
    const piping=metal(0x70421b), leather=metal(0x101a1d,0x53645c,16), black=metal(0x080807,0x342d24);
    const flat = color => own(new T.MeshBasicMaterial({color}));
    function mesh(shape,mat,x,y,z,parent=world) {
      const obj=new T.Mesh(own(shape),own(mat));
      obj.position.set(x,y,z); parent.add(obj); return obj;
    }
    function lamp(color,x,y,z,power) {
      const key=new T.DirectionalLight(color,power);
      key.position.set(x,y,z); world.add(key);
    }
    world.add(new T.HemisphereLight(0xb6e5e4,0x704736,1.08));
    lamp(0xffd399,-4,7,2,1.68);
    lamp(0x66e8e0,3,3,-6,2.85);
    lamp(0xff9242,5,.6,3,.85);
    canvas.style.backgroundImage='url("'+new URL('./salon.jpg',import.meta.url).href+'")';

    function paint(size,draw) {
      const art=canvas.ownerDocument.createElement('canvas');
      art.width=art.height=size;
      draw(art.getContext('2d'),size);
      const map=own(new T.CanvasTexture(art));
      map.colorSpace=T.SRGBColorSpace;
      map.anisotropy=Math.min(ctx.profile.mobile?2:4,renderer.capabilities.getMaxAnisotropy());
      return map;
    }
    const radial=paint(96,c=>{
      const shade=c.createRadialGradient(48,48,4,48,48,48);
      shade.addColorStop(0,'#000e'); shade.addColorStop(.58,'#000a'); shade.addColorStop(1,'#0000');
      c.fillStyle=shade; c.fillRect(0,0,96,96);
    });
    const shadow=own(new T.MeshBasicMaterial({map:radial,transparent:true,depthWrite:false}));
    const plane=own(new T.PlaneGeometry());
    function contact(parent,x,y,z,w,h) {
      const spot=mesh(plane,shadow,x,y,z,parent);
      spot.rotation.x=-Math.PI/2; spot.scale.set(w,h,1);
    }
    contact(world,0,-1.49,0,11,6.8);

    function disc(r,h,y,mat) {
      const obj=mesh(new T.CylinderGeometry(r,r,h,ctx.profile.mobile?56:72),mat,0,y,0);
      obj.scale.z=.64;
    }
    function rim(r,w,y,mat) {
      const obj=mesh(new T.TorusGeometry(r,w,ctx.profile.mobile?5:8,ctx.profile.mobile?64:88),mat,0,y,0);
      obj.rotation.x=Math.PI/2; obj.scale.y=.64; return obj;
    }
    disc(1.94,.14,-1.38,wood);rim(1.92,.038,-1.32,brass);
    disc(1.69,.98,-.85,wood);rim(1.7,.04,-1.22,brass);
    disc(2.94,.33,-.23,wood);rim(2.92,.055,-.39,brass);rim(2.95,.018,-.24,gold);
    rim(2.98,.064,-.12,brass);rim(2.89,.135,-.008,leather);rim(2.74,.023,.052,gold);
    const felt=paint(ctx.profile.textureSize,(c,n)=>{
      c.scale(n/512,n/512);
      const g=c.createRadialGradient(224,175,22,260,248,272);
      g.addColorStop(0,'#1b9967');g.addColorStop(.55,'#096648');g.addColorStop(1,'#00221f');
      c.fillStyle=g;c.fillRect(0,0,512,512);
      // Fine nap baked once into the existing felt, independent of game RNG.
      c.fillStyle='#e7ffdf16';
      for (let i=0;i<2200;i++) c.fillRect((i*197)%512,(i*i*17+i*41)%509,1.8,.8);
      c.translate(256,256);
      c.strokeStyle='#d5d39a88';
      for(const r of [106,111,217,221,244]) {
        c.beginPath();c.arc(0,0,r,0,tau);c.lineWidth=r===217?1.8:.9;c.stroke();
      }
      c.fillStyle='#e4ce92aa';c.font='bold 17px Georgia';c.textAlign='center';
      for(let i=0;i<24;i++) {
        c.rotate(tau/24); c.fillText(['♠','♦','♣','♥'][i%4],0,-225);
      }
    });
    const cloth=mesh(new T.CircleGeometry(2.8,80),new T.MeshPhongMaterial({map:felt,specular:0x062219,shininess:6}),0,.03,0);
    cloth.rotation.x=-Math.PI/2; cloth.scale.y=.64;
    const inlay=rim(1.21,.015,.045,flat(0xd9b577));

    // One instanced mesh for decorative chips, independent of game randomness.
    const stacks=[[-.54,.14,5],[-.33,-.22,8],[-.05,.18,4],[.09,-.19,12],[.45,.08,7],[.69,-.23,5],[-1,.32,1],[.91,.46,1],[-.7,-.56,1]];
    const chipMap=paint(128,c=>{
      c.fillStyle='#ffd9ad'; c.fillRect(0,0,128,128);
      for(let i=0;i<8;i++) {c.fillStyle='#894833';c.fillRect(i*16,0,8,128);}
      c.fillStyle='#613020'; c.fillRect(0,0,128,13);
    });
    const edges=own(new T.MeshPhongMaterial({map:chipMap,shininess:12}));
    const faces=metal(0xffebcd,0x987257,16);
    const chips=own(new T.InstancedMesh(own(new T.CylinderGeometry(.176,.176,.067,ctx.profile.mobile?16:24)),[edges,faces,faces],
      stacks.reduce((sum,s)=>sum+s[2],0)));
    const chip=new T.Object3D();
    const rack=new T.Group(); world.add(rack); rack.add(chips);
    let index=0;
    stacks.forEach(([x,z,count],i)=>{
      contact(rack,x+.045,.039,z+.03,.74,.66);
      for (let j=0;j<count;j++) {
        chip.position.set(x+.007*Math.sin(j),.075+j*.069,z);
        chip.rotation.y=j*.21; chip.updateMatrix();
        chips.setMatrixAt(index,chip.matrix);
        chips.setColorAt(index++,new T.Color([0xf1253a,0x191922,0xffbb52,0xca1527,0xf1ede2][i%5]));
      }
    });

    const profile=new T.Shape();
    profile.moveTo(-.51,-.48);profile.lineTo(-.56,.46);
    profile.bezierCurveTo(-.56,.92,.56,.92,.56,.46);
    profile.lineTo(.51,-.48);profile.closePath();
    const back=own(new T.ExtrudeGeometry(profile,{depth:.105,curveSegments:8,bevelSize:.07,bevelThickness:.065,bevelSegments:3}));
    const seat=own(new T.CylinderGeometry(.59,.55,.18,28));
    const stem=own(new T.CylinderGeometry(.105,.145,.66,16));
    const base=own(new T.CylinderGeometry(.32,.425,.12,24));
    const trim=own(new T.TubeGeometry(new T.CatmullRomCurve3(profile.getPoints(12).slice(0,-1).map(v=>new T.Vector3(v.x,v.y,0)),true),36,.019,5,true));
    const markerGeometry=own(new T.CircleGeometry(.288,36));
    const markerBorder=own(new T.TorusGeometry(.307,.026,6,32));
    const pins=[];
    function makeSeat(i) {
      const pin=new T.Group(); world.add(pin);
      mesh(base,brass,0,-1.4,0,pin);
      mesh(stem,black,0,-1.05,0,pin);
      mesh(seat,leather,0,-.65,0,pin);
      const spine=mesh(back,leather,0,.005,.45,pin);
      spine.rotation.x=.1;
      for(const z of [-.065,.17]) mesh(trim,piping,0,0,z,spine);
      const map=paint(128,c=>{
        c.fillStyle='#081d1b';c.fillRect(0,0,128,128);
        c.textAlign='center'; c.fillStyle='#fff2ca'; c.font='bold 72px Georgia';
        c.fillText(String(i+1),64,81);
        c.font='26px Georgia'; c.fillText(['♠','♥','♣','♦','✦','☾'][i],64,112);
      });
      const sign=mesh(markerGeometry,new T.MeshBasicMaterial({map,depthTest:false,depthWrite:false,transparent:true}),0,.55,.23,pin);
      const outline=mesh(markerBorder,flat(0xdfc281),0,0,0,sign);
      outline.material.transparent=true;outline.material.depthTest=false;
      sign.renderOrder=2;outline.renderOrder=3;
      return {pin,sign,outline};
    }
    // Mint only the item actually used. The existing UI owns the five icons.
    const impressions=new Map();
    const medal=new T.Group();
    world.add(medal);
    mesh(new T.CylinderGeometry(.52,.52,.1,36),gold,0,0,0,medal).rotation.x=Math.PI/2;
    const seal=mesh(new T.CircleGeometry(.48,36),flat(0xffffff),0,0,.056,medal);
    function impression(path) {
      if (!impressions.has(path)) {
        const map=paint(144,c=>{
          c.fillStyle='#521e32'; c.fillRect(0,0,144,144);
          c.translate(24,24); c.scale(4,4);
          c.strokeStyle='#ffeab6'; c.lineCap=c.lineJoin='round'; c.lineWidth=1.7;
          c.stroke(new Path2D(path));
        });
        impressions.set(path,map);
      }
      return impressions.get(path);
    }
    let width,height,lastAngle,lastTilt,lastZoom;
    return {
      fps:ctx.profile.animationFPS,
      resize(w,h) {lastZoom=undefined; width=w; height=h; cam.aspect=w/h; cam.updateProjectionMatrix();},
      hit(x,y) {
        ray.setFromCamera({x:x*2-1,y:1-y*2},cam);
        // Prefer the nearest visible seat number, also on a small touch screen.
        let index=-1, distance=Math.max(20,Math.min(28,height*.10));
        pins.forEach(({pin,sign},i)=>{
          if (!pin.visible) return;
          sign.getWorldPosition(center).project(cam);
          const d=Math.hypot(((center.x+1)/2-x)*width,((1-center.y)/2-y)*height);
          if (d<distance) { index=i; distance=d; }
        });
        if (index>=0) return index;
        const [hit]=ray.intersectObjects(pins.filter(p=>p.pin.visible).map(p=>p.pin),true);
        return hit ? pins.findIndex(p=>p.pin.getObjectById(hit.object.id)) : -1;
      },
      draw({angle,tilt,zoom,seats,pulse,hot,icon},now) {
        const moved=angle!==lastAngle || tilt!==lastTilt || zoom!==lastZoom;
        if (moved) {
          const r = Math.max(9.5+tilt*3.2,15.6/cam.aspect)/zoom;
          cam.position.set(r*Math.sin(angle)*Math.cos(tilt),.58+r*Math.sin(tilt),r*Math.cos(angle)*Math.cos(tilt));
          cam.lookAt(0,.58,0);
          canvas.style.backgroundPosition=(50+Math.sin(angle)*34)+'% '+(36+tilt*38)+'%';
          lastAngle=angle; lastTilt=tilt; lastZoom=zoom;
        }
        medal.visible=!!icon && pulse>0;
        if (medal.visible) {
          const map=impression(icon);
          if (!seal.material.map) seal.material.needsUpdate=true;
          seal.material.map=map;
          medal.position.set(0,.78+(1-pulse)*.58,0).addScaledVector(cam.position,.12);
          medal.quaternion.copy(cam.quaternion);
          medal.rotateY(Math.PI*pulse*pulse*1.8);
          medal.scale.setScalar(Math.min(1,pulse*5));
        }
        rack.rotation.y=.16*pulse;
        inlay.scale.set(1+pulse*.16,.64*(1+pulse*.16),1);
        inlay.material.color.set(hot?0xff6244:0xd9b577);
        while (pins.length < seats.length) pins.push(makeSeat(pins.length));
        pins.forEach(({pin,sign,outline},i) => {
          const p = seats[i];
          pin.visible = !!p;
          if (!p) return;
          const a = azimuth(i,seats.length);
          pin.position.set(Math.sin(a)*3.44,0,Math.cos(a)*2.36);
          pin.rotation.y=a;
          sign.position.y=(p.turn?.83:p.selected?.72:.56)-(p.hit?.28*pulse:0);
          sign.quaternion.copy(pin.quaternion).invert().multiply(cam.quaternion);
          sign.scale.setScalar((p.turn?1.16:p.selected?1.12:1)*(1-.22*Math.cos(a-angle))/Math.sqrt(zoom));
          sign.material.color.set(p.alive===false?0x5b5756:0xffffff);
          outline.material.color.set(p.turn?0xffcd59:p.selected?0xff5460:p.color);
        });
        ctx.draw(cam,width,height,now);
      },
      destroy() { scope.dispose(); }
    };
}
