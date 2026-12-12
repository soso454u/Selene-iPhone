// 只在临时浏览器里记录输入，检查滑动、点击、键盘和一指一动作。
const {chromium}=require('playwright-core');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'..');
const url=require('node:url').pathToFileURL(path.join(dir,'preview.html')).href;
async function test(browser){
  const page=await browser.newPage({viewport:{width:360,height:680},isMobile:true,hasTouch:true});
  const errors=[],shots=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(4000);
  await page.goto(url);await page.tap('#launchArcade');
  const session=await page.context().newCDPSession(page);
  const swipe=async(x,y,dx,dy,delay=0)=>{
    for(const [type,t] of [['touchStart',0],['touchMove',.5],['touchMove',1],['touchEnd',null]]){
      await session.send('Input.dispatchTouchEvent',{type,touchPoints:t==null?[]:[{x:x+t*dx,y:y+t*dy}]});
      if(delay&&t===.5)await page.waitForTimeout(delay);
    }
  };
  for(const [name,button,selector,fn] of [
    ['tetris',null,'#ttCanvas'],['rhythm-dungeon','#rdGoBtn','#rdCanvas','handleMoveInput(dx, dy)'],['trap-tower','#ttStartBtn','#ttCanvas','movePlayer(dc, dr)']
  ]){
    let src=fs.readFileSync(path.join(dir,'games',name+'.js'),'utf8');
    if(fn)src=src.replace('function '+fn+' {','function '+fn+' {window.moves.push([...arguments]);');
    else src=src.replace('    restart();\n    state.raf',`    restart(); window.inspect=state;state.cur=makePiece('T');state.acc=-100000;\n    state.raf`);
    await page.addScriptTag({content:'window.moves=[];'+src});
    await page.evaluate(id=>SeleneGameCenter.openGame(id),name);
    if(button)await page.tap(button);
    assert.equal(await page.locator('.tt-pad,.rhx-ctrl,#ttSpin').count(),0);
    const {x,y,width:w,height:h}=await page.locator(selector).boundingBox();
    const cx=x+w/2,cy=y+h/2;
    assert(y>0&&y+h<=680);
    if(!fn){
      const read=()=>page.evaluate(()=>[inspect.cur.x,inspect.cur.y,inspect.cur.m.length,inspect.board.flat().filter(Boolean).length]);
      await swipe(cx,cy,-w*.23,0);assert.deepEqual(await read(),[1,0,2,0]);
      await page.mouse.click(cx,cy);assert.equal((await read())[2],3);
      await swipe(cx,cy,0,-60);assert.equal((await read())[2],2);
      await page.keyboard.press('ArrowRight');assert.equal((await read())[0],2);
      await swipe(cx,cy,0,90,300);assert((await read())[1]>=3);
      await swipe(cx,cy,0,110);assert.equal((await read())[3],4);
      await page.evaluate(()=>{inspect.cur.y=16});
      await swipe(cx,cy,0,150);assert.equal((await read())[3],8);
      await page.tap('#ttDrop');assert.equal((await read())[3],12);
    }else{
      const up=name==='trap-tower'?1:-1;
      await swipe(cx-80,cy,0,-70);await swipe(cx,cy,-80,0);
      await page.mouse.click(cx,y+h*.15);await page.keyboard.press('d');await page.keyboard.press('ArrowDown');
      const moves=await page.evaluate(()=>moves);
      assert.deepEqual(moves,[[0,up],[-1,0],[0,up],[1,0],[0,-up]]);
      if(name==='rhythm-dungeon')await page.waitForTimeout(2150);
    }
    shots.push('data:image/png;base64,'+(await page.screenshot()).toString('base64'));
    console.log(name,'通过',w,h);await page.tap('#mgBackBtn');
  }
  assert.deepEqual(errors,[]);
  const sheet=await browser.newPage({viewport:{width:1080,height:680}});
  await sheet.evaluate(async list=>{
    document.body.style='display:flex;margin:0';
    for(const src of list){const img=new Image();img.src=src;await img.decode();document.body.append(img)}
  },shots);
  await sheet.screenshot({path:path.join(__dirname,'controls.png')});
}
(async()=>{const browser=await chromium.launch({channel:'chrome'});try{await test(browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
