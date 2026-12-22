// 在独立 Chrome 上下文操作预览页。只读写浏览器临时存储，不接触用户配置。
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');
const url = pathToFileURL(path.resolve(__dirname, '../preview.html')).href;

async function smoke(browser) {
  const page = await browser.newPage({viewport:{width:360,height:640},hasTouch:true,isMobile:true});
  const errors = [];
  page.on('pageerror', error => { console.error(error); errors.push(error.message); });
  page.on('requestfailed', req => errors.push(req.url().slice(0,120)));
  page.setDefaultTimeout(3500);
  await page.goto(url);
  const tap = selector => page.locator(selector).first().tap();
  const read = key => page.evaluate(k=>JSON.parse(localStorage.getItem(k)), key);
  const home = () => read('selene_phone_homestead_v2');
  const record = async () => (await read('selene_phone_minigames_records_v1'))['subway-runner'];
  const open = id => page.evaluate(id => window.SeleneGameCenter.openGame(id),id);
  const lobby = async () => { await tap('#mgBackBtn'); assert(await page.locator('.mg-l-feature').isVisible()); };
  const swipe = async (from, to) => {
    const session = await page.context().newCDPSession(page);
    for (const [type,point] of [['touchStart',from],['touchMove',to],['touchEnd',null]]) {
      await session.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
    }
    await session.detach();
  };
  assert.equal(await page.evaluate(()=>Object.keys(MG_GAMES).length),19);
  await tap('#launchFarm');
  await tap('[data-close-modal]');
  await tap('[data-modal-signin]');
  const point = await page.evaluate(()=>{
    const stage = document.querySelector('#hmStage');
    const rect = stage.getBoundingClientRect();
    const k = +stage.style.getPropertyValue('--hm-k'), sx = k*36;
    const top = parseFloat(stage.style.getPropertyValue('--hm-sky')) + 40*k;
    return {x:rect.left+rect.width/2+sx, y:rect.top+top+sx*.56*3, sx};
  });
  const {x,y,sx} = point;
  await swipe({x,y}, {x:x-sx, y:y+sx*.56});
  assert.equal((await home()).plots.filter(p=>p.cropId).length,2);
  await tap('#hmCareAll'); await tap('#hmToolFertG'); await page.touchscreen.tap(x,y);
  await tap('#hmHarvestAll');
  assert((await home()).harvestTotal >= 1);
  const stock=h=>(h.bag.cabbage||0)+(h.goldBag.cabbage||0);
  const initial=await home();
  assert.equal(stock(initial),5);
  assert.match(await page.locator('[data-crop=corn]').innerText(),/8时.*14份/);
  await tap('.hm-sbtn[data-open=kitchen]');
  const dish=()=>page.locator('.ki-order b').innerText();
  const first=await dish();
  await tap('.ki-book');await tap('.ki-recipe:last-child');await tap('[data-do=close]');
  assert.equal(await dish(),first);
  await tap('.ki-bins button');await tap('[data-do=farm]');
  assert.equal(stock(await home()),stock(initial));
  // 在临时测试存档固定一份普通库存，随后使用受控随机数覆盖四道不同的点餐流程。
  await page.evaluate(()=>{
    const key='selene_phone_homestead_v2';const state=JSON.parse(localStorage.getItem(key));
    state.bag.cabbage=4;state.goldBag.cabbage=1;localStorage.setItem(key,JSON.stringify(state));
  });
  await page.reload();await tap('#launchFarm');
  await page.evaluate(()=>{
    const choose=SeleneBistroOrders.choose;
    const rolls=[[0,0],[0,0],[.96,0],[.96,.99]];
    SeleneBistroOrders.choose=(...args)=>{
      const fallback=Math.random, next=rolls.shift();
      if(!next)return choose(...args);
      Math.random=()=>next.shift();
      try {return choose(...args)} finally {Math.random=fallback}
    };
  });
  await tap('.hm-sbtn[data-open=bag]'); await tap('#hmDrawerBody [data-open=kitchen]');
  const shots=[];
  const capture=async()=>{
    if(process.argv.includes('--preview'))shots.push('data:image/png;base64,'+(await page.screenshot()).toString('base64'));
  };
  let count=0;
  for(const [name,ingredients] of [
    ['蒜香小白菜',['milk','onion','salt','cabbage']],['葱花蛋炒饭',['egg','rice','salt','onion']],
    ['奶香布丁',['egg','milk','sugar']],['黄油煎蛋',['egg','butter','pepper']]
  ]) {
    assert.equal(await dish(),name);
    if(!count)await capture();
    const next=await page.locator('.ki-guest.waiting').getAttribute('data-guest');
    for(const ingredient of ingredients) await tap(`[data-food=${ingredient}]`);
    assert.equal(await page.locator('.ki-order small span:not(.done)').count(),0);
    for(let i=0;i<3;i++)await tap('.ki-pan');
    if(name==='葱花蛋炒饭')assert(await page.locator('.ki-pan .ki-dish ellipse').count()>200);
    await tap('.ki-action');assert(await page.locator('.ki-plate .ki-dish').isVisible());
    if(!count){assert.equal(stock(await home()),5);await page.waitForTimeout(480);await capture();}
    await tap('.ki-plate');await tap('.ki-plate');
    assert(await page.locator('.ki-meal').isVisible());
    const cooked=await home();assert.equal(cooked.dishes,++count);assert.equal(stock(cooked),4);
    assert.equal(cooked.goldBag.cabbage,1);assert(cooked.coins>initial.coins);
    if(count===1&&shots.length){await page.waitForTimeout(360);await capture()}
    await page.waitForSelector('.ki.leaving');
    if(count===1&&shots.length){await page.waitForTimeout(360);await capture()}
    await page.waitForSelector('.ki[data-stage=prep]');
    assert.equal(await page.locator('.ki-guest.first').getAttribute('data-guest'),next);
    assert.notEqual(await dish(),name);
  }
  await tap('[data-do=farm]');
  if(shots.length){
    const sheet=await browser.newPage({viewport:{width:1440,height:640}});
    await sheet.evaluate(async list=>{
      document.body.style='display:flex;margin:0';
      for(const src of list){const img=new Image();img.src=src;await img.decode();document.body.append(img)}
    },shots);
    await sheet.screenshot({path:path.join(__dirname,'kitchen-preview.png')});await sheet.close();
  }
  const scene=()=>page.evaluate(()=>[document.querySelector('#hmStage').className,localStorage.getItem('selene_phone_homestead_bg_v1'),localStorage.getItem('selene_phone_custom_avatar_v1')]);
  const old=await scene();
  await tap('#hmPlayer');
  for(const mode of ['pixel','vector']) {
    await tap(`[data-farmer=${mode}]`);
    assert.equal((await home()).farmerStyle,mode);assert.deepEqual(await scene(),old);
  }
  await tap('#hmModal [data-close-modal]');
  console.log('通过厨房取消与出锅结算、农夫独立换装');
  for (const panel of ['orders','tasks','codex','bag','shop','steal','pet']) {
    await tap(`[data-open="${panel}"]`);
    assert((await page.locator('#hmDrawerBody').innerText()).length > 5);
    await tap('#hmDrawerClose');
  }
  await tap('#hmPlayer'); await tap('#hmModal [data-nav=avatar]');
  await tap('#amSunny'); assert.equal(await read('selene_phone_saved_avatars_v1'),null); await tap('#amSaveNewBtn');
  const wardrobe = await read('selene_phone_saved_avatars_v1');
  await tap('#aaGoFarm'); assert((await home()).harvestTotal >= 1);
  await tap('#hmPlayer'); await tap('#hmModal [data-nav=blindbox]');
  await tap('#bbGoArcade');
  console.log('通过：农场滑种、照料、金肥收获、七个抽屉、衣橱与盲盒跳转');
  assert(!(await page.locator('#mgBody').innerText()).includes('捏人'));
  await open('subway-runner'); await tap('#srPickBtn');
  await tap('#srStrip .sr-hero:nth-child(2)');
  const selected = () => page.evaluate(()=>localStorage.getItem('selene_runner_hero_v1'));
  assert.equal(await selected(),'w-'+wardrobe[0].id);
  await tap('#srDailyBtn'); await tap('#srStartBtn');
  await page.waitForFunction(()=>Number(document.querySelector('#srCoins').innerText)>0);
  await tap('#srHeroBtn');
  const before = await page.locator('#srScore').innerText();
  await tap('#srStrip .sr-hero:nth-child(4)');
  assert.equal(await selected(),'pre-cyber');
  assert.equal(await page.locator('#srScore').innerText(),before);
  await tap('.ac-pause-veil button');
  await page.locator('#srRetryBtn').waitFor({timeout:6500});
  const result = await record();
  assert.equal(result.runs,1); assert(result.totalCoins>=6 && result.bestDistance>=20);
  await tap('#srRetryBtn'); await swipe({x:170,y:320},{x:90,y:320});
  await page.keyboard.press('ArrowUp'); await page.keyboard.press('p');
  assert(await page.locator('.ac-pause-veil').isVisible());
  await page.keyboard.press('p'); await lobby(); await open('subway-runner');
  assert.equal(await selected(),'pre-cyber'); assert.deepEqual(await record(),result);
  await lobby();
  console.log('通过：衣橱选角、局内换人、拾取、暂停、结算、重试和存档',result);
  for (const [id,start,button] of [
    ['dungeon-tactics','#dtStartBtn','#dtPauseBtn'],['rhythm-dungeon','#rdGoBtn','#rdPauseBtn'],
    ['trap-tower','#ttStartBtn','#ttPauseBtn'],['bullet-survivor','#bsStartBtn','#bsPauseBtn'],
    ['dorm-defense',null,'#ddPauseBtn']]) {
    await open(id); if (start) await tap(start);
    await page.keyboard.press('ArrowUp');
    if (id==='dorm-defense') await tap('#ddUpBed');
    if (id==='bullet-survivor') await tap('#bsDashBtn');
    await tap(button); await tap('.ac-pause-veil button');
    assert(!(await page.locator('.ac-pause-veil').isVisible()), id);
    await lobby(); console.log('通过：',id,'操作、暂停恢复、退出');
  }
  for (const [id,actions] of Object.entries({
    'demon-roulette':['.dr [data-dr=start]','.dr [data-dr=other]'],
    'moon-keys':['#mkPractice','#mkPause:enabled','#mkResume','#mkPause:enabled','#mkReset'],
    'pixel-cars':['#pcHelpOk','.pc-front.ready','#pcSpeedBtn','#pcRestartBtn'],
    'suika':['#suCanvas','Space','#suReset'],
    'merge2048':['ArrowLeft','ArrowRight','#m2ResetBtn'], 'jigsaw':['#jgCanvas','ArrowDown','#jgReset'],
    'tile-match':['.tm-tile:not(.blocked)','#tmUndoBtn','#tmReset'], 'match3':['#m3Canvas','#m3ShuffleBtn'],
    'sokoban':['ArrowUp','#skRight','#skReset'], 'tetris':['ArrowLeft','#ttCanvas','#ttDrop','#ttPauseBtn','#ttRestartBtn'],
    'pacman':['#pmLeft','#pmPause','#pmPause','#pmReset']
  })) {
    await open(id);
    for (const key of actions) {
      if (/^[.#]/.test(key)) await tap(key); else await page.keyboard.press(key);
    }
    await lobby(); console.log('通过：',id,'交互、退出');
  }
  assert.deepEqual(errors,[]);
}
(async () => {
  const browser = await chromium.launch({channel:'chrome',headless:true});
  try { await smoke(browser); } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
