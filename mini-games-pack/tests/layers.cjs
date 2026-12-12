// 对照同一套衣服的正面、背影和真实跑酷投影。仅在测试页中组合画面。
const {chromium}=require('playwright-core');
const path=require('node:path'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../preview.html')).href;
async function test(browser){
  const page=await browser.newPage({viewport:{width:960,height:600}});
  await page.goto(url);
  const values=await page.evaluate(async()=>{
    const cfg={species:4,skin:0,hairStyle:3,hairColor:9,eyeStyle:3,eyeColor:4,mouthStyle:12,blush:0,headAcc:0,glasses:0,outfit:32,outfitColor:10,handItem:0,bg:4};
    const fox={...cfg,artStyle:'pixel',species:6,hairStyle:20,hairColor:7,headAcc:1,outfit:7,outfitColor:6};
    const witch={...cfg,species:5,hairStyle:11,hairColor:0,outfit:4,outfitColor:0,headAcc:8};
    document.body.style='margin:0;padding:0;display:block;background:#fcf8f0';
    const canvas=document.createElement('canvas');canvas.width=960;canvas.height=600;document.body.replaceChildren(canvas);
    const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
    const A=SeleneAvatarMaker,R=SeleneRunnerArt,make=cfg=>({frames:SelenePixelDoll.runner(cfg,A.dollPalette(cfg))});
    for(const [i,look] of [cfg,cfg,fox].entries()){
      const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(A.renderAvatarSVG(look,i===1));
      await img.decode();c.drawImage(img,i*240,0,240,240);
    }
    const avatar=make(fox),magic=make(witch);
    c.drawImage(avatar.frames(0,false,0),720,0,240,240);
    const road=c.createLinearGradient(0,240,0,600);road.addColorStop(0,'#976e72');road.addColorStop(1,'#423e57');
    c.fillStyle=road;c.fillRect(0,240,960,360);
    const cases=[[magic,0,0,0],[avatar,1.5,0,0],[avatar,0,.5,0],[avatar,0,0,.4]];
    const shadows=[];
    for(const [i,[look,phase,height,slide]] of cases.entries()){
      const player={jumping:height>0,slide};
      const pose=R.pose(look,player,phase,0,0);
      const mask=document.createElement('canvas');mask.width=mask.height=180;
      const g=mask.getContext('2d');g.translate(80,50);R.shadow(g,pose,height,.21);
      const data=g.getImageData(0,0,180,180).data;
      let alpha=0;for(let j=3;j<data.length;j+=4)alpha+=data[j];shadows.push(alpha);
      c.save();c.translate(120+i*240,494);c.scale(1.48,1.48);
      R.shadow(c,pose,height,.21);c.translate(0,-height*100);R.runner(c,pose,player);c.restore();
    }
    return shadows;
  });
  assert(values.every(n=>n>0));assert(values[1]>values[2]);assert.equal(new Set(values).size,4);
  await page.screenshot({path:path.join(__dirname,'layers.png')});
  const demo=await browser.newPage({viewport:{width:360,height:600},isMobile:true,hasTouch:true});
  const errors=[];demo.on('pageerror',e=>errors.push(e.message));
  await demo.goto(new URL('./tests/fox.html',url).href);
  await demo.tap('#play');
  const frames=new Set();
  for(let i=0;i<16;i++){
    await demo.tap('#step');
    frames.add(await demo.evaluate(()=>look.frames(time*11,false,0).toDataURL()));
  }
  assert.equal(frames.size,16);
  await demo.screenshot({path:path.join(__dirname,'fox.png')});
  for(const id of ['slow','jump','slide'])await demo.tap('#'+id);
  assert.deepEqual(errors,[]);
  console.log('四组投影不同，起跳时影子减淡',values);
}
(async()=>{const browser=await chromium.launch({channel:'chrome'});try{await test(browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
