// 使用独立临时浏览器存档，验证试穿前后原有衣橱权限、取景和导出。
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');
const url = pathToFileURL(path.resolve(__dirname, '../preview.html')).href;

async function test(browser) {
  const page = await browser.newPage({viewport:{width:320,height:568}, isMobile:true, hasTouch:true});
  page.setDefaultTimeout(6500);
  const errors=[];
  page.on('pageerror', e=>errors.push(e.message));
  await page.goto(url);
  const tap = selector=>page.locator(selector).first().tap();
  const read = key=>page.evaluate(k=>localStorage.getItem(k),key);
  const avatar = page.locator('#amAvatarBox');
  const frame = ()=>avatar.locator('svg').getAttribute('viewBox');
  const locked = ()=>page.locator('.am-chip.locked').allTextContents();
  const dropsKey='selene_phone_drops_state_v1';
  const savedKey='selene_phone_saved_avatars_v1';
  const trialKey='selene_phone_avatar_preview_all_v1';
  const drops=JSON.stringify({boxes:7,unlockedParts:['hairStyle:1'],pets:{}});
  await page.evaluate(([key,value])=>localStorage.setItem(key,value), [dropsKey,drops]);
  await tap('#launchAvatar');
  assert(await page.locator('.am-presets button').evaluateAll(buttons=>buttons.length===7&&buttons.every(b=>b.scrollWidth<=b.clientWidth+1 && b.clientHeight<=40)));
  await tap('#amSunbeam');
  for(let i=0;i<2;i++) {
    const svg=await avatar.innerHTML();
    assert(svg.includes('#88d7bf') || svg.includes('#73bda0'));
    if(process.env.SHOTS)await avatar.screenshot({path:`/tmp/selene-sunbeam-${i}.png`});
    await tap('#amStyleBtn');
  }
  assert.equal(await read(savedKey),null);
  assert.equal(await read(dropsKey),drops);
  const before = await locked();
  assert(before.length && before.every(name=>!name.includes('软萌双马尾')));
  await tap('#amAccessBtn');
  await page.fill('#amCode','NO'); await tap('#amConfirmTrial');
  assert(await page.locator('.am-trial [role=alert]').isVisible());
  assert.equal(await read(trialKey),null);
  await page.fill('#amCode','  selene-all '); await page.keyboard.press('Enter');
  assert.equal(await read(trialKey),'1');
  for (const tab of ['species','hair','face','acc','outfit','hand']) {
    await tap(`[data-tab=${tab}]`);
    assert.deepEqual(await locked(),[]);
  }
  await tap('#amRandomBtn');
  assert.equal(await read(savedKey),null);
  await tap('#aaBackBtn');await tap('#launchAvatar');
  assert.deepEqual(await locked(),[]);
  await tap('#amPink');await tap('[data-tab=face]');
  const pick = name=>page.getByRole('button',{name,exact:true}).tap();
  await pick('小巧点鼻');
  const mouths=['元气微笑','帅气勾唇','委屈波浪嘴'];
  const shots=[];
  for (const style of ['pixel','vector']) {
    for(const close of [false,true]) {
      if(close)await tap('#amAvatarBox');
      assert.equal(await avatar.getAttribute('aria-pressed'),String(close));
      const images=new Set();
      for(const name of mouths) {
        await pick(name);
        const image=await avatar.screenshot();
        images.add(image.toString('base64'));
        if(style==='pixel') shots.push(await avatar.innerHTML());
      }
      assert.equal(images.size,3,style+' mouth '+close);
    }
    if(style==='pixel') {
      await tap('#amSaveNewBtn');
      const [item]=JSON.parse(await read(savedKey));
      assert.equal(item.cfg.mouthStyle,9);
      assert(decodeURIComponent(item.svgUri).includes('viewBox="0 0 80 80"'));
    }
    for(const close of [true,false]) {
      if(!close)await tap('#amAvatarBox');
      const [download]=await Promise.all([page.waitForEvent('download'),tap('#amExportBtn')]);
      assert.equal(download.suggestedFilename(),close?'selene-portrait.png':'sokoban-chibi-hero.png');
      const png=require('node:fs').readFileSync(await download.path());
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[512,512]);
      const matches=await page.evaluate(async data=>{
        const pic = new Image();pic.src=data;await pic.decode();
        const source=new Image();source.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(document.querySelector('#amAvatarBox').innerHTML);
        await source.decode();
        const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
        const ctx=canvas.getContext('2d');ctx.drawImage(pic,0,0);const actual=canvas.toDataURL();
        ctx.clearRect(0,0,512,512);ctx.imageSmoothingEnabled=document.querySelector('#amAvatarBox').style.imageRendering!=='pixelated';
        ctx.drawImage(source,0,0,512,512);return actual===canvas.toDataURL();
      },'data:image/png;base64,'+png.toString('base64'));
      assert(matches, '导出与当前取景一致');
    }
    if(style==='pixel')await tap('#amStyleBtn');
  }
  await tap('#amAccessBtn');await tap('#amCancelTrial');assert.equal(await read(trialKey),'1');
  await tap('#amAccessBtn');await tap('#amConfirmTrial');
  assert.equal(await read(trialKey),null);
  await tap('[data-tab=hair]');assert.deepEqual(await locked(),before);
  await tap('[data-load]');assert.equal(await frame(),'0 0 80 80');
  await tap('#amFrameBtn');assert.equal(await frame(),'12 -1 56 56');
  await tap('[data-tab=face]');assert(await page.locator('.am-chip.active').filter({hasText:'委屈波浪嘴'}).count());
  assert.equal(await read(dropsKey),drops);
  assert.deepEqual(errors,[]);
  console.log('全衣橱兑换、退出与恢复、两种取景、表情对比、四种 PNG 导出及存档通过');
  if(process.argv.includes('--preview')) {
    const sheet=await browser.newPage({viewport:{width:756,height:540}});
    await sheet.evaluate(({shots,mouths})=>{
      document.body.style='margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:6px;background:#f7ede3;color:#664753;text-align:center;font:600 16px/36px sans-serif';
      document.body.innerHTML=shots.map((svg,i)=>`<div style="background:#fff9ee;border-radius:12px;overflow:hidden">${i<3?mouths[i]:''}${svg}</div>`).join('');
      for(const svg of document.querySelectorAll('svg'))svg.style='width:100%;display:block';
    },{shots,mouths});
    await sheet.screenshot({path:path.join(__dirname,'expressions.png')});
  }
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {await test(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
