// 仅在独立测试页重载游戏模块，观测每一小步的坐标。不在预览中暴露调试入口。
const {chromium}=require('playwright-core');
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'..');
const url=require('node:url').pathToFileURL(path.join(dir,'preview.html')).href;
async function test(browser) {
  const page=await browser.newPage({viewport:{width:320,height:568},isMobile:true,hasTouch:true});
  page.setDefaultTimeout(4000);
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
  await page.goto(url);
  const tap=s=>page.locator(s).first().tap();
  const open=id=>page.evaluate(id=>SeleneGameCenter.openGame(id),id);
  const instrument=(id,code)=>{
    const src=fs.readFileSync(path.join(dir,'games',id+'.js'),'utf8');
    const pos=src.lastIndexOf('    return {\n      destroy()');
    assert(pos>0);
    return page.addScriptTag({content:src.slice(0,pos)+code+'\n'+src.slice(pos)});
  };
  await page.evaluate(()=>{
    const records={};
    for(const name of ['tile-match','match3','pacman','sokoban','pixel-cars']) {
      records[name]={cleared:100,maxLevel:100,level:100,clearedIds:Array.from({length:100},(_,i)=>i),stars:Object.fromEntries(Array.from({length:100},(_,i)=>[i+1,1]))};
    }
    localStorage.setItem('selene_phone_minigames_records_v1',JSON.stringify(records));
  });
  await tap('#launchKitchen');
  for(const selector of ['.ki-action','.ki-order','.ki-pan','.ki-plate']) {
    const box=await page.locator(selector).boundingBox();
    assert(box && box.y>=0 && box.y+box.height<=568 && box.x>=0 && box.x+box.width<=320,selector);
  }
  await tap('[data-do=exit]');
  await tap('#launchArcade');
  const games=await page.evaluate(()=>Object.keys(MG_GAMES).filter(id=>!['avatar-maker','homestead'].includes(id)));
  assert.equal(games.length,15);
  for(const id of games) {
    await open(id); await page.waitForTimeout(90);
    const overflow=await page.evaluate(()=>{
      const body=document.querySelector('#mgBody');
      return [body.scrollHeight-body.clientHeight,body.scrollWidth-body.clientWidth,getComputedStyle(body).overflowY,body.innerText.slice(0,80)];
    });
    assert(overflow[0]<=1 && overflow[1]<=1,'超出范围 '+id+' '+overflow);
    assert(['hidden','clip'].includes(overflow[2]),id);
    if(['tile-match','match3','pacman','sokoban','pixel-cars'].includes(id))assert.match(overflow[3],/101/,id+overflow[3]);
    await tap('#mgBackBtn');
  }
  console.log('15 款固定对局页与旧百关存档续关通过');
  await instrument('subway-runner', `
    cancelAnimationFrame(rafId);
    root.inspectRun={player,get distance(){return dist},get phase(){return phase},get gap(){return laneGap},
      prepare(list){entities=list; nextEntityZ=1000;player.lane=player.x=0;},
      approach(m){while (phase==='run' && dist<m) step(1/120);render();},
      advance(n){ for(let i=0;i<n;i++) step(1/120);render(); }};`);
  await open('subway-runner');await tap('#srStartBtn');
  const session=await page.context().newCDPSession(page);
  for(const [type,x,y] of [['touchStart',130,360],['touchMove',159,360],['touchMove',159,420],['touchEnd']]) {
    await session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]});
  }
  await session.detach();
  const result=await page.evaluate(()=>{
    const {advance,player,prepare,gap}=inspectRun;
    advance(36);const drag=player.x*gap, slide=player.slide;
    prepare([{kind:'high',z:1,lane:0,len:.8}]);advance(72);
    const train={kind:'train',lane:0,z:8,len:12,color:0};
    prepare([{kind:'ramp',z:0,lane:0,len:8,train},train]);
    let delta=0,prev=0,roof=false;
    for(let i=0;i<400;i++) {
      advance(1); delta=Math.max(delta,Math.abs(prev-player.y));prev=player.y;
      if(player.roofTrain)roof=true;
    }
    return {drag,slide,roof,delta,phase:inspectRun.phase,end:player.y};
  });
  console.log('海桥横拖与下滑、高牌、斜坡、车顶、落地',result);
  assert(Math.abs(result.drag-29)<.5 && result.slide>0 && result.roof && result.delta<.11 && result.phase==='run' && result.end===0);
  await tap('#mgBackBtn');
  // First low rail is at 21m. First case clears the sign but used to die on descent.
  for (const [start,action,expected] of [[17.1,'tap','run'],[19.25,'ArrowUp','run'],[18,'ArrowDown','run'],[18,null,'dying'],[13,'ArrowUp','dying']]) {
    await open('subway-runner'); await tap('#srStartBtn');
    await page.evaluate(m=>inspectRun.approach(m),start);
    if (action==='tap') await tap('#srCanvas');
    else if (action) await page.keyboard.press(action);
    const crossing=await page.evaluate(()=>{
      const r=inspectRun;
      r.approach(21);
      const atRail={distance:r.distance,height:r.player.y,phase:r.phase};
      r.approach(24);
      return {atRail,phase:r.phase,distance:r.distance};
    });
    console.log('首道低栏',start,action,crossing);
    assert.equal(crossing.phase,expected);
    if(expected==='run') assert(crossing.distance>=24);
    await tap('#mgBackBtn');
  }
  await instrument('trap-tower',`root.climb=()=>{
    ensureRows(40); player.invuln=99;let last=0;
    for(let n=0;n<18;n++) {
      rows.get(player.r+1).tiles[player.c].type='floor';
      movePlayer(0,1);
      for(let i=0;i<10;i++) {
        step(1/60);const pos=rowTop(0);
        if(pos<last||rowTop(2)!==pos-CELL*2) return false;
        last=pos;
      }
    }
    return player.r===19;
  }`);
  await open('trap-tower');await tap('#ttStartBtn');assert(await page.evaluate(()=>climb()));
  await tap('#mgBackBtn');
  console.log('连续攀登 18 层，相机方向与砖块间距通过');
  await page.reload();
  await page.evaluate(()=>{
    localStorage.setItem('selene_phone_homestead_v2',JSON.stringify({tutorialSeen:true,visitAt:1,lastVisit:'蝗虫来袭',plots:Array.from({length:12},()=>({}))}));
  });
  await tap('#launchFarm');
  for(const s of ['[data-close-modal]','[data-modal-signin]']) if(await page.locator(s).first().isVisible()) await tap(s);
  await tap('#hmVisit');
  const home=await page.evaluate(()=>JSON.parse(localStorage.getItem('selene_phone_homestead_v2')));
  assert.notEqual(home.lastVisit,'蝗虫来袭');assert(home.visitAt>Date.now());
  console.log('农场奇遇与相邻去重通过',home.lastVisit);
  await page.reload();
  await page.evaluate(()=>{
    const key='selene_phone_homestead_v2', state=JSON.parse(localStorage.getItem(key));
    Object.assign(state.plots[0],{unlocked:true,cropId:'cabbage',plantedAt:Date.now()-10000,growMs:180000,seasonsLeft:1});
    Object.assign(state.plots[1],{unlocked:true,cropId:'goldapple',plantedAt:Date.now()-43210000,growMs:43200000,seasonsLeft:2});
    state.bag.goldapple=state.goldBag.goldapple=0;
    localStorage.setItem(key,JSON.stringify(state));
  });
  await tap('#launchFarm');
  for(let i=0;i<2&&await page.locator('#hmModalWrap.open').count();i++)await tap('#hmModal [data-close-modal]');
  await tap('#hmHarvestAll');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('selene_phone_homestead_v2')));
  assert.equal(saved.plots[0].growMs,180000);
  assert.equal(saved.bag.goldapple+saved.goldBag.goldapple,18);
  assert.equal(saved.plots[1].seasonsLeft,1);
  console.log('旧地块保留原倒计时、模拟离线 12 小时后收取 18 份并再生通过');
  assert.deepEqual(errors,[]);
}
(async()=>{const browser=await chromium.launch({channel:'chrome'});try{await test(browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
