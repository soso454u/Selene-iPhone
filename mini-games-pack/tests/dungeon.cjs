// 独立浏览器存档。使用游戏已有的测试接口模拟清怪，移动、选强化、结算和读档均走实际流程。
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const url = require('node:url').pathToFileURL(path.resolve(__dirname,'../preview.html')).href;
const key = 'selene_phone_minigames_records_v1';
async function test(browser) {
  const page = await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(4500);
  const errors=[],shots=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  await page.addInitScript(()=>window.__MG_DEBUG=true);
  await page.clock.install();
  await page.goto(url);
  const tap=s=>page.locator(s).first().tap();
  const text=s=>page.locator(s).innerText();
  const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k))['dungeon-tactics'],key);
  async function open(record) {
    if(record) await page.evaluate(([k,r])=>localStorage.setItem(k,JSON.stringify({'dungeon-tactics':r})),[key,record]);
    await page.reload();
    await tap('#launchArcade');
    await page.evaluate(()=>SeleneGameCenter.openGame('dungeon-tactics'));
    await page.waitForSelector('#dtStartBtn');
  }
  async function fit() {
    const bounds = await page.evaluate(()=>['#mgBody','.dtx-panel'].map(s=>{
      const el=document.querySelector(s);return [el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth];
    }));
    assert(bounds.flat().every(v=>v<=1),`${await text('.dtx-title')} 有溢出 ${JSON.stringify(bounds)}`);
  }
  async function shot() {
    if(!process.argv.includes('--preview'))return;
    await page.waitForTimeout(400);
    shots.push((await page.locator('.dtx-root').screenshot()).toString('base64'));
  }
  async function clearChapter(first,preview=false) {
    await tap('#dtStartBtn');
    await page.clock.fastForward(65000);
    for(let f=first;f<first+4;f++) {
      assert.equal(await page.evaluate(()=>document.querySelector('#mgBody').__dtDebug.state().floor),f);
      await page.evaluate(()=>{
        const d=document.querySelector('#mgBody').__dtDebug;
        d.setTurn(30,2);d.killAll();d.place(2,0);
      });
      for(let i=0;i<2;i++)await page.keyboard.press('Space',{delay:35});
      assert.equal(await page.evaluate(()=>document.querySelector('#mgBody').__dtDebug.state().lavaRing),0);
      await page.keyboard.press('ArrowRight',{delay:35});
      await page.waitForSelector('.dtx-perk');
      await fit();
      if(preview && f===first)await shot();
      await tap('.dtx-perk');
    }
    assert(await page.evaluate(()=>document.querySelector('#mgBody').__dtDebug.state().enemies.some(e=>e.kind==='boss')));
    if(preview) {
      await page.waitForTimeout(1600);
      await shot();
    }
    await page.evaluate(()=>document.querySelector('#mgBody').__dtDebug.killAll());
    await page.waitForSelector('#dtRestartBtn');
    await fit();
    assert.doesNotMatch(await text('.dtx-title'),/未计入/);
  }
  await open({bestFloor:5,clears:1,bestScore:99001});
  await fit();assert.equal(await text('#dtFloor'),'6/300');
  await tap('#dtPrev');assert.equal(await text('#dtFloor'),'1/300');
  await tap('#dtNext');assert(await page.isDisabled('#dtNext'));
  await clearChapter(6);
  assert.equal((await save()).chaptersCleared,2);assert.equal((await save()).bestScore,99001);
  await tap('#dtRestartBtn');assert.equal(await text('#dtFloor'),'11/300');
  assert.equal(await text('#dtHp'),'10/10');assert.equal(await text('#dtPerks'),'');
  await tap('#dtDailyBtn');await open();assert.equal(await text('#dtFloor'),'11/300');
  await tap('#dtPrev');await clearChapter(6);assert.equal((await save()).chaptersCleared,2);
  console.log('旧档第 6 层续玩、选强化、跨章重置、保留最高分、刷新及重玩通过');
  await open({bestFloor:5,clears:0});await tap('#dtDailyBtn');assert.equal(await text('#dtFloor'),'1/5');
  await clearChapter(1);assert.equal((await save()).chaptersCleared,0);
  await open();assert.equal(await text('#dtFloor'),'1/300');
  await tap('#dtStartBtn');await page.evaluate(()=>{const d=document.querySelector('#mgBody').__dtDebug;d.gotoFloor(5);d.killAll()});
  await page.waitForSelector('#dtMenuBtn');assert.match(await text('.dtx-title'),/未计入/);assert.equal((await save()).chaptersCleared,0);
  await fit();console.log('每日短局和未通过校验的对局均未推进主线');
  await open({chaptersCleared:59,bestFloor:295,clears:59});
  await page.selectOption('#dtChapter','3');assert.equal(await text('#dtFloor'),'11/300');
  await page.selectOption('#dtChapter','60');assert.equal(await text('#dtFloor'),'296/300');
  await tap('[data-diff="hard"]');await fit();await clearChapter(296);
  assert.equal((await save()).chaptersCleared,60);assert.equal((await save()).bestFloor,300);
  assert.match(await text('.dtx-title'),/征服地牢/);assert.doesNotMatch(await text('#dtRestartBtn'),/301/);
  await tap('#dtMenuBtn');assert(await page.isDisabled('#dtNext'));
  assert.equal(await text('#dtFloor'),'296/300');
  if(process.argv.includes('--preview')) {
    await page.setViewportSize({width:375,height:740});
    await open({chaptersCleared:59,bestFloor:295,clears:59});await shot();
    await clearChapter(296,true);await shot();
    const sheet=await browser.newPage({viewport:{width:1500,height:740}});
    await sheet.setContent(`<body style="margin:0;display:flex;align-items:center;background:#10121c;gap:14px;padding:12px;width:max-content">${shots.map(data=>`<img src="data:image/png;base64,${data}">`).join('')}</body>`);
    await sheet.locator('body').screenshot({path:path.join(__dirname,'dungeon.png')});
  }
  assert.deepEqual(errors,[]);
  console.log('第 300 层通关、选章边界和 320×568 面板通过');
}
(async()=>{const browser=await chromium.launch({channel:'chrome'});try{await test(browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
