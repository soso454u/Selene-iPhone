const {chromium}=require('playwright-core');
const path=require('node:path');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../preview.html')).href;
async function test(browser){
  const page=await browser.newPage({viewport:{width:960,height:720}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  const result=await page.evaluate(async()=>{
    const base={skin:1,species:0,hairStyle:21,hairColor:5,bangsStyle:13,faceShape:0,earStyle:2,blush:0,eyeStyle:0,eyeColor:17,mouthStyle:6,noseStyle:4,headAcc:17,glasses:9,outfit:13,outfitColor:13,handItem:7,bg:2};
    const looks=[{skin:0,faceShape:2,hairStyle:24,hairColor:9,outfit:0,outfitColor:10,bangsStyle:4,headAcc:1,glasses:0,noseStyle:3,earStyle:0,handItem:0,eyeColor:0,eyeStyle:3,mouthStyle:9}, {headAcc:0,glasses:0,noseStyle:0,earStyle:0,handItem:0,bangsStyle:1,mouthStyle:1},
      {hairStyle:0,hairColor:2,outfit:0,outfitColor:2,eyeColor:0},
      {hairStyle:1,hairColor:3,outfit:18,outfitColor:11,eyeColor:4,headAcc:3},
      {hairStyle:20,hairColor:7,outfit:7,outfitColor:6,species:6,headAcc:1},
      {hairStyle:11,hairColor:0,outfit:4,outfitColor:0,species:5,headAcc:8},
      {hairStyle:14,hairColor:11,outfit:12,outfitColor:4,species:9,headAcc:11},
      {hairStyle:3,hairColor:7,outfit:0,outfitColor:12,species:1}];
    const cfgs=looks.map((look,i)=>({...base,...(i<2?{}:looks[1]),...(i>1?{bangsStyle:0}:{}),...look}));
    const svg=(cfg,portrait=false)=>SeleneAvatarMaker.renderAvatarSVG(cfg,portrait);
    const uri=(cfg,portrait)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg(cfg,portrait));
    const run=cfg=>SelenePixelDoll.runner(cfg,SeleneAvatarMaker.dollPalette(cfg));
    const poses=[
      ['跑步',0,false,0],['跨步',Math.PI/2,false,0],['跳跃',.3,true,0],['滑行',.3,false,1]
    ];
    const frames=poses.map(()=>new Map());
    for(let outfit=0;outfit<60;outfit++){
      const cfg={...cfgs[2],hairStyle:10,outfit};
      const frame=run(cfg);
      poses.forEach(([,stride,jump,slide],i)=>{
        const key=frame(stride,jump,slide).toDataURL();
        if(!frames[i].has(key))frames[i].set(key,[]);
        frames[i].get(key).push(outfit);
      });
      for(const portrait of [false,true]) {
        const image=new Image();image.src=uri(cfg,portrait);await image.decode();
      }
    }
    const slides=[...cfgs.slice(0,2).map(c=>uri(c)), ...cfgs.slice(2,4).map(c=>uri(c)),...cfgs.slice(4).map(c=>uri(c)),...cfgs.slice(4).map(c=>run(c)(0,false,0).toDataURL())];
    document.body.style='display:grid;grid-template-columns:repeat(4,240px);gap:0;padding:0;margin:0;background:#fff9f0';
    document.body.replaceChildren();
    for(const [i,src] of slides.entries()){
      const img=new Image();img.src=src;await img.decode();img.width=img.height=240;
      if(i>=8) img.style.imageRendering='pixelated';document.body.append(img);
    }
    return frames.map((map,i)=>({pose:poses[i][0],count:map.size,duplicates:[...map.values()].filter(v=>v.length>1)}));
  });
  console.log('同色跑酷背影',result);
  await page.screenshot({path:path.join(__dirname,'looks.png')});
  assert.deepEqual(errors,[]);
  for(const {pose,count,duplicates} of result)assert.equal(count,60,pose+'重复款式 '+JSON.stringify(duplicates));
}
(async()=>{const browser=await chromium.launch({channel:'chrome'});try{await test(browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
