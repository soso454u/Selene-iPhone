// Touch and audio regression in a temporary Chrome profile, no song downloads.
const {chromium} = require('playwright-core');
const {pathToFileURL} = require('node:url');
const {resolve} = require('node:path');
const assert = require('node:assert/strict');

async function run(page) {
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(5000);
    await page.goto(pathToFileURL(resolve(__dirname,'../preview.html')).href);
    await page.locator('#launchArcade').tap();
    await page.evaluate(()=>{
        window.tones = [];
        const start = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function(...args) {
            tones.push({context:this.context,duration:this.buffer.duration});
            return start.apply(this,args);
        };
        SeleneGameCenter.openGame('moon-keys');
    });
    const tap = selector=>page.locator(selector).tap();
    const ready = ()=>page.locator('#mkPause:enabled').waitFor();
    const combo = ()=>page.locator('#mkCombo').innerText();
    if (process.env.SHOTS) await page.screenshot({path:'/tmp/selene-moon-menu.png'});
    await tap('#mkPractice');
    await ready();
    for (let i=0; i<6; i++) await tap('.mk footer .active');
    assert.equal(await combo(),'6');
    assert.equal(await page.evaluate(()=>tones.length),6);
    await tap('#mkSound');
    await tap('.mk footer .active');
    assert.equal(await combo(),'7');
    assert.equal(await page.evaluate(()=>tones.length),6);
    await tap('#mkPause');
    await tap('#mkReset');
    await tap('#mkSound');
    await tap('#mkModes button:last-child');
    await tap('#mkPractice');
    await ready();
    if (process.env.SHOTS) await page.screenshot({path:'/tmp/selene-moon-rhythm.png'});
    const session = await page.context().newCDPSession(page);
    const touch = (type,x,y)=>session.send('Input.dispatchTouchEvent',
        {type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
    for (const i of Array.from({length:8},(_,i)=>i+1)) {
        const current = page.locator('.mk-note[data-lit]');
        await current.waitFor();
        const kind = await current.getAttribute('data-kind');
        const pad = await page.locator('.mk footer .active').boundingBox();
        const x = pad.x+pad.width/2, y = pad.y+pad.height/2;
        await touch('touchStart',x,y);
        if (i===4) {
            assert.equal(kind,'hold');
            assert.equal(await combo(),'3');
            await page.waitForTimeout(470);
        } else if (i===8) {
            assert(['left','right'].includes(kind));
            await touch('touchMove',x+(kind==='right'?42:-42),y);
        } else assert.equal(kind,'tap');
        await touch('touchEnd');
        assert.equal(await combo(),String(i));
    }
    assert.equal(await page.locator('#mkLives').innerText(),'♥♥♥');
    await tap('#mgBackBtn');
    await page.waitForFunction(()=>tones.every(t=>t.context.state==='closed'));
    assert.deepEqual(errors,[]);
    console.log('自由连点、静音、节奏点按、长按、滑奏及音频回收通过');
}
(async()=>{
    const browser=await chromium.launch({channel:'chrome'});
    try {await run(await browser.newPage({viewport:{width:360,height:640},hasTouch:true,isMobile:true}));}
    finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
