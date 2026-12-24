import {surface} from './runtime.js';
import {OrbitCamera} from './selene-0.2.2/camera.js';
import {createHeightField, createOrganicPatch, createTerrainChunk, smoothstep} from './selene-0.2.2/terrain.js';
import {createWatercolorMaterial} from './selene-0.2.2/watercolor.js';
import {createVegetationBatch} from './selene-0.2.2/vegetation.js';

const step = 1.62;
const heightAt = createHeightField({seed:839, amplitude:2.45, frequency:.08, flatten:[
    {center:[0,0],radius:[7.2,5.6]}, {center:[0,-5],radius:[6,3]}
]});
const pathAt = (x,z) => {
    const lane = Math.abs(z+3.7+.2*Math.sin(x*1.6));
    const bend = Math.abs(x+5.6+.32*Math.sin(z));
    return 1-smoothstep(.28,.94,Math.min(lane,bend));
};
const tree=[448,512], small=[192,288], ground=[256,384], building=[512,623];
const sizes = {
    oak:tree,willow:tree,apple:tree,grass:small,flowers:small,lily:small,carrot:small,cabbage:small,
    turf:ground,path:ground,soil:ground,water:ground,shrub:ground,roof:building,plaster:building,wood:building,stone:building
};
function art(ctx,name,retry=false) {
    const tier = ctx.profile.textureSize <= 512 ? 0 : 1;
    const size = sizes[name][tier];
    const url = new URL('./selene-0.2.2/ready/'+name+'-'+size+'.webp',import.meta.url);
    if (retry) url.searchParams.set('retry','1');
    return ctx.scope.asset(url.href,async()=>{
        const image = new Image();
        image.crossOrigin='anonymous';
        image.decoding='async';
        image.src=url.href;
        await image.decode();
        const T=ctx.THREE, map = new T.Texture(image);
        map.colorSpace=T.SRGBColorSpace;
        map.anisotropy=tier?4:2;
        if (['turf','path','soil','water'].includes(name)) {
            map.wrapS=map.wrapT=T.MirroredRepeatWrapping;
            map.repeat.set(2,2);
        }
        map.needsUpdate=true;
        return map;
    });
}

function meadow(ctx,maps) {
    const {THREE:T,scope,scene,profile}=ctx;
    scene.background=new T.Color(0xe7ecca);
    scene.fog=new T.Fog(0xfff7da,49,62);
    scene.add(new T.HemisphereLight(0xfff9ed,0xb4c689,1.95));
    const sun=new T.DirectionalLight(0xffefce,1.83);
    sun.position.set(-6,10,4);
    scene.add(sun);
    const terrain=createWatercolorMaterial(ctx,{map:maps.turf,pathMap:maps.path,vertexColors:true});
    const cells=Math.ceil(20/profile.terrainStep);
    const tintAt=(x,z)=>{
        const sun=.5+.5*Math.cos(x*1.3+Math.sin(z))*Math.sin(z*.8);
        const shade=.63+.37*smoothstep(.5,1.3,Math.min(Math.hypot((x+.7)/2,(z+5.2)/1.48),
            Math.hypot(x-4.7,z+3.9)/1.7,Math.hypot(x+3.8,z+3.5)/1.51,Math.hypot(x-2.65,z-3.95)/1.2));
        return [(.78+.22*sun)*shade,(.86+.14*sun)*shade,(.73+.23*sun)*shade];
    };
    for (const x of [-20,0]) for (const z of [-20,0]) {
        scene.add(createTerrainChunk(ctx,{origin:[x,z],cells:[cells,cells],step:20/cells,
            tileSize:8,heightAt,paintAt:pathAt,tintAt},terrain));
    }
    return sun;
}

function planting(ctx,maps) {
    const {scene,profile}=ctx;
    let seed=612;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const plants={grass:[],flowers:[],shrub:[]};
    for (let i=0;i<(profile.mobile?460:640)*profile.vegetationDensity;i++) {
        const x=22*random()-11,z=20*random()-10;
        if ((Math.abs(x)<5 && z>-7 && z<3.3) || pathAt(x,z)>.23) continue;
        const r=random(),kind=r<.63?'grass':r<.9?'flowers':'shrub';
        plants[kind].push({position:[x,heightAt(x,z)-.03,z],angle:random()*Math.PI,
            height:kind==='shrub'?.55+random()*.62:.16+random()**2*.57});
    }
    for (const [cx,cz] of [[-3,-3.6],[1,-3.48],[3.9,3.95],[1.78,4.04],[-2.7,4],[-4.1,5.4]]) {
        for (let i=0;i<(profile.mobile?10:14);i++) {
            const x=cx+(random()-.5)*1.25,z=cz+(random()-.5)*.68;
            plants[i%4?'grass':'flowers'].push({position:[x,heightAt(x,z),z],angle:random()*Math.PI,height:.21+random()*.46});
        }
    }
    for (const [name,list] of Object.entries(plants)) {
        const map=maps[name];
        const batch=createVegetationBatch(ctx,{map,plants:list,ratio:map.image.width/map.image.height,alphaTest:.46});
        batch.material.color.setHex(name==='flowers'?0xfaedc5:0xb9d98e);
        scene.add(batch);
    }
}

function grove(ctx,maps) {
    const {THREE:T,scope,scene}=ctx;
    const sprites=new Map();
    function stand(name,x,z,h,base=heightAt(x,z)) {
        const map=maps[name];
        if (!sprites.has(name)) sprites.set(name,scope.own(new T.SpriteMaterial({map,alphaTest:.04,depthWrite:false})));
        const obj=new T.Sprite(sprites.get(name));
        obj.position.set(x,base,z);
        obj.center.set(.5,0);
        obj.scale.set(h*map.image.width/map.image.height,h,1);
        scene.add(obj);
    }
    for (let i=0;i<11;i++) {
        const x=i*2.47-12+.56*Math.cos(i*5);
        stand(i%3?'oak':'apple',x,-10.4+1.5*Math.sin(i*4),4.6+1.34*Math.cos(i*2.2));
    }
    for (const [x,z,h,name] of [[-3.8,-3.65,3.95,'apple'],[4.92,-4,4.1,'willow'],[-4.85,4.6,2.15,'oak'],[-7,-2,5,'oak'],[5,-6.4,4.3,'willow'],
        [7,-2,4,'apple'],[8,3.2,4,'oak'],[-8,4,4,'willow'],[6,7,2.6,'apple'],[-6,8,3,'oak']]) {
        stand(name,x,z,h);
    }
    // A shallow bank and water share exactly the same irregular outline.
    for (const [radius,map,y] of [[[2.1,1.35],maps.path,.012],[[1.92,1.2],maps.water,.024]]) {
        const shape=createOrganicPatch(T,{radius,segments:48,seed:5,uvScale:3});
        const pond=new T.Mesh(scope.own(shape),createWatercolorMaterial(ctx,{map}));
        pond.position.set(2.94,y,-5.4);
        scene.add(pond);
    }
    for (let i=0;i<4;i++) stand('lily',3+1.2*Math.cos(i*2),-5.62+.76*Math.sin(i*2),.38,.03);

}

function cottage(ctx,maps) {
    const {THREE:T,scope,scene}=ctx;
    const house=new T.Group();
    house.position.set(-.96,0,-5.03);
    house.scale.setScalar(.82);
    scene.add(house);
    const cube=scope.own(new T.BoxGeometry());
    const wall=createWatercolorMaterial(ctx,{map:maps.plaster});
    const roof=createWatercolorMaterial(ctx,{map:maps.roof,color:0xffc3a2});
    const timber=createWatercolorMaterial(ctx,{map:maps.wood,color:0xb17954});
    const light=scope.own(new T.MeshBasicMaterial({color:0xffe1a2}));
    function block(mat,x,y,z,w,h,d) {
        const obj=new T.Mesh(cube,mat);
        obj.position.set(x,y,z); obj.scale.set(w,h,d); house.add(obj);
        return obj;
    }
    block(wall,0,.88,0,3.2,1.8,2.25);
    block(timber,0,.66,1.14,.69,1.32,.09);
    block(createWatercolorMaterial(ctx,{map:maps.stone}),1,2.53,-.5,.41,1.48,.45);
    const gable=new T.Shape();
    gable.moveTo(-1.12,0); gable.lineTo(1.12,0); gable.lineTo(0,.94);
    const triangle=scope.own(new T.ShapeGeometry(gable));
    for (const s of [-1,1]) {
        block(roof,0,2.22,s*.67,3.7,.15,1.83).rotation.x=s*.66;
        const end=new T.Mesh(triangle,wall);
        end.position.set(1.6*s,1.77,0); end.rotation.y=s*Math.PI/2; house.add(end);
        block(timber,s,1,1.15,.68,.73,.06);
        block(light,s,1,1.19,.55,.57,.04);
        block(timber,s,1,1.22,.05,.6,.03);
        block(timber,s,1,1.22,.58,.05,.03);
    }
    // A small gabled shelter on the verge, outside every expandable bed.
    const porch=new T.Group();
    porch.position.set(2.58,0,4.03);
    porch.rotation.y=-.54;
    scene.add(porch);
    const wood=createWatercolorMaterial(ctx,{map:maps.wood,color:0xffdda1});
    const outline=new T.Shape();
    outline.moveTo(-.65,0); outline.lineTo(-.65,.79); outline.lineTo(0,1.27);
    outline.lineTo(.65,.79); outline.lineTo(.65,0);
    outline.lineTo(.32,0); outline.lineTo(.32,.38);
    outline.absarc(0,.38,.32,0,Math.PI,false);
    outline.lineTo(-.32,0); outline.closePath();
    const cabin=new T.Mesh(scope.own(new T.ExtrudeGeometry(outline,{depth:1.06,curveSegments:8,
        bevelSize:.024,bevelThickness:.024,bevelSegments:2})),wood);
    cabin.position.z=-.53;
    porch.add(cabin);
    const shade=new T.Mesh(cube,scope.own(new T.MeshBasicMaterial({color:0x422b21})));
    shade.position.set(0,.39,.29); shade.scale.set(1,.78,.08);
    porch.add(shade);
    const sill=new T.Mesh(cube,wood);
    sill.position.set(0,.04,.72);sill.scale.set(1.13,.08,.46);porch.add(sill);
    for (const sign of [-1,1]) {
        const eave=new T.Mesh(cube,roof);
        eave.position.set(sign*.38,1.04,0); eave.rotation.z=-sign*.63;
        eave.scale.set(1.05,.115,1.46); porch.add(eave);
    }
}

export async function farm(canvas,signal,lost,cells,invalidate,pose) {
    if (signal.aborted) return;
    const ctx=surface(canvas,lost);
    const {THREE:T,scope,scene}=ctx;
    signal.addEventListener('abort',()=>scope.dispose(),{once:true});
    try {
        const maps={};
        const load=names=>Promise.all(names.split(' ').map(async name=>{maps[name]=await art(ctx,name);}));
        await load('turf path soil');
        if (scope.closed) return;
        const sun=meadow(ctx,maps);
        const orbit=new OrbitCamera(T,pose || {angle:-.26,elevation:.78});
        if (pose) orbit.zoom=pose.zoom;
        const camera=orbit.camera,point=new T.Vector3();
        const plots=cells.map(({col,row})=>({x:(2.5-col)*step,z:(row-1.5)*step}));
        const soils=new Map(), attempted=new Set();
        let dirty=true, framing=true, extent='', weather='';
        // Start optional batches only after the playable terrain has been drawn.
        let started=false;
        async function decorate() {
            for (const [names,build] of [['wood roof plaster stone',cottage],['oak willow apple water lily',grove],['grass flowers shrub',planting]]) {
                if (scope.closed) return;
                try { await load(names); } catch { continue; }
                if (scope.closed) return;
                build(ctx,maps);
                dirty=true;
                invalidate('world');
            }
        }
        async function cropArt(name) {
            attempted.add(name);
            for (let attempt=0;attempt<2 && !scope.closed;attempt++) {
                try {
                    const map=await art(ctx,name,attempt>0);
                    if (!scope.closed) {maps[name]=map;invalidate();}
                    return;
                } catch { /* Keep the painted sprite if both attempts fail. */ }
            }
        }
        function update(rows,light) {
            let left=Infinity,right=-Infinity,back=Infinity,front=-Infinity;
            rows.forEach((row,i)=>{
                if (!row) return;
                const bed=plots[i], {x,z}=bed;
                left=Math.min(left,x); right=Math.max(right,x);
                back=Math.min(back,z); front=Math.max(front,z);
                const material=soil(row);
                if (!bed.mesh) {
                    const shape=createOrganicPatch(T,{radius:[.77,.75],segments:36,rings:6,seed:i*1.7,
                        heightAt:(dx,dz)=>.01+(.13+.019*Math.cos(dx*20+dz*1.7+i))*(1-smoothstep(.39,.8,Math.hypot(dx,dz))),uvScale:2.8});
                    const colors=[1,1,1];
                    for (let ring=1;ring<=6;ring++) for (let j=0;j<36;j++) {
                        const edge=smoothstep(3,6,ring);
                        const tone=.96+.08*Math.cos(j*.53+i+ring*.4)-.42*edge;
                        colors.push(tone,tone+.08*edge,tone);
                    }
                    shape.setAttribute('color',new T.Float32BufferAttribute(colors,3));
                    bed.mesh=new T.Mesh(scope.own(shape),material);
                    bed.mesh.position.set(x,0,z);
                    scene.add(bed.mesh); dirty=true;
                }
                if (bed.mesh.material!==material) {bed.mesh.material=material;dirty=true;}
                const crop=row.art;
                if (crop && !attempted.has(crop)) cropArt(crop);
            });
            const bounds=[left,right,back,front].join(',');
            if (bounds!==extent) {
                extent=bounds;
                orbit.target.set((left+right)/2,0,(back+front)/2);
                orbit.span=Math.max(4.8,Math.hypot(right-left+step,front-back+step)*.56);
                framing=true;
            }
            if (weather!==light) {weather=light;sun.intensity=light;dirty=true;}
        }
        function soil(row) {
            const key=row.next?'next':row.tier+(row.wet?'w':'');
            if (!soils.has(key)) {
                const color=new T.Color(row.next?0xd6e6a1:[0xffffff,0xe89c76,0x806865,0xffdb66][row.tier]);
                if (row.wet) color.multiplyScalar(.58);
                soils.set(key,createWatercolorMaterial(ctx,{map:row.next?maps.path:maps.soil,color,vertexColors:true}));
            }
            return soils.get(key);
        }
        function project(x,z,w,h,y=0) {
            point.set(x,y,z).project(camera);
            return {x:(1+point.x)*w/2,y:(1-point.y)*h/2,z:point.z};
        }
        return {
            update, maps, fps:ctx.profile.animationFPS,
            pose:()=>({angle:orbit.angle,elevation:orbit.elevation,zoom:orbit.zoom}),
            rotate(dx,dy) {
                orbit.angle-=dx*.008;
                orbit.elevation=T.MathUtils.clamp(orbit.elevation+dy*.005,.62,1.22);
                framing=true;
            },
            zoom(k) {orbit.zoom=T.MathUtils.clamp(orbit.zoom*k,.68,1.32);framing=true;},
            resize(){framing=true;},
            render(w,h,bottom,time) {
                let projection;
                if (framing) {
                    const free=Math.max(120,bottom-112);
                    const unit=Math.min(w/(2*orbit.span),free/(orbit.span*1.66))/orbit.zoom;
                    orbit.apply();
                    camera.left=-w/(2*unit); camera.right=-camera.left;
                    camera.top=(112+free*.57)/unit; camera.bottom=camera.top-h/unit;
                    camera.updateProjectionMatrix();
                    projection={centers:plots.map(p=>project(p.x,p.z,w,h,.09)),unit,
                        barn:project(-.96,-4.05,w,h),kennel:project(2.58,4.03,w,h,.5),
                        pet:project(1.33,4.08,w,h),sy:unit*step*Math.sin(orbit.elevation)/2};
                    dirty=true;framing=false;
                }
                if (dirty) {ctx.draw(camera,w,h,time);dirty=false;}
                if (!started) { started=true; decorate().catch(lost); }
                return projection;
            },
            hit(x,y,w,h) {
                point.set(x/w*2-1,1-y/h*2,0).unproject(camera);
                const dir=camera.getWorldDirection(new T.Vector3());
                point.addScaledVector(dir,(.09-point.y)/dir.y);
                return plots.findIndex(p=>p.mesh && Math.abs(p.x-point.x)<step/2 && Math.abs(p.z-point.z)<step/2);
            }
        };
    } catch (error) {scope.dispose();throw error;}
}
