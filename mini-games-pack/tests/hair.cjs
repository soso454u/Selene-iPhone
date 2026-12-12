const {chromium}=require('playwright-core');
const path=require('node:path');
const assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(path.resolve(__dirname,'../preview.html')).href;
async function sheet(browser){
  const page=await browser.newPage();
  await page.goto(url);
  const sizes=await page.evaluate(async()=>{
    const base={skin:3,species:0,hairStyle:24,hairColor:10,bangsStyle:1,faceShape:0,earStyle:0,blush:0,eyeStyle:0,eyeColor:0,mouthStyle:1,noseStyle:1,headAcc:0,glasses:0,outfit:6,outfitColor:9,handItem:0,bg:2};
    const img=(cfg,portrait=false)=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(SeleneAvatarMaker.renderAvatarSVG(cfg,portrait));
    const run=cfg=>SelenePixelDoll.runner(cfg,SeleneAvatarMaker.dollPalette(cfg));
    document.querySelector('#launchAvatar').click();
    const group=[...document.querySelectorAll('.am-group')].map(el=>[...el.querySelectorAll('.am-chip')].map(b=>b.textContent.replace('🔒 ','')));
    const [hair,bangs]=group;
    document.body.style='display:block;margin:0;padding:0;background:#fff9ee';document.body.replaceChildren();
    async function render(id,tiles,cols,w,h){
      const box=document.createElement('div');box.id=id;box.style=`width:${cols*w}px;display:grid;grid-template-columns:repeat(${cols},1fr);text-align:center;color:#643c36;font:600 14px/28px system-ui;`;
      document.body.append(box);
      for(const [label,...src] of tiles){
        const item=document.createElement('div');item.style='border-bottom:1px solid #eedbbb;';box.append(item);
        item.textContent=label;item.append(document.createElement('br'));
        for(const url of src){const pic=new Image();pic.src=url;await pic.decode();pic.width=pic.height=h;if(url.startsWith('data:image/png'))pic.style.imageRendering='pixelated';item.append(pic)}
      }
    }
    const hairRows=hair.map((name,hairStyle)=>{
      const cfg={...base,skin:0,hairStyle,hairColor:3,bangsStyle:0};
      return [name,img(cfg),img({...cfg,artStyle:'pixel'}),run(cfg)(0,false,0).toDataURL()];
    });
    await render('hair',hairRows,3,420,140);
    const bangsRows=bangs.slice(1).map((name,n)=>{
      const cfg={...base,bangsStyle:n+1};
      return [name,img(cfg,true),img({...cfg,artStyle:'pixel'},true)];
    });
    await render('bangs',bangsRows,4,300,150);
    const moves=[[15,10,6,0],[20,7,7,6],[11,4,0,5]].map(([hairStyle,outfit,hairColor,species])=>{
      const frame=run({...base,hairStyle,outfit,hairColor,species,outfitColor:6,headAcc:species===6?1:0});
      return [hair[hairStyle],...[0,1,2,3].map(i=>frame(i*Math.PI/2,false,0).toDataURL()),frame(0,true,0).toDataURL(),frame(0,false,1).toDataURL()];
    });
    await render('motion',moves,1,1080,180);
    return [new Set(hairRows.map(row=>row[3])).size,new Set(bangsRows.map(row=>row[2])).size];
  });
  for(const name of ['hair','bangs','motion'])await page.locator('#'+name).screenshot({path:path.join(__dirname,name+'.png')});
  console.log('不同发型背影和手动刘海',sizes);assert.deepEqual(sizes,[27,13]);
}
(async()=>{const browser=await chromium.launch({channel:'chrome'});try{await sheet(browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
