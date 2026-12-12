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
    await tap('#mkDifficulty button:last-child');
    assert.equal(await page.locator('#mkTempo b').innerText(),'144 BPM');
    await tap('#mkDifficulty button:nth-child(2)');
    await tap('#mkPractice');
    await ready();
    assert.equal(await page.locator('.mk-track b').innerText(),'112 BPM');
    for (let i=0; i<6; i++) await tap('.mk footer .active');
    assert.equal(await combo(),'6');
    if (process.env.SHOTS) await page.screenshot({path:'/tmp/selene-moon-free.png'});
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
    assert.equal(await page.locator('.mk-track b').innerText(),'84 BPM');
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
        if (i===3 && process.env.SHOTS) await page.screenshot({path:'/tmp/selene-moon-fx.png'});
        if (i===4) {
            assert.equal(kind,'hold');
            assert.equal(await combo(),'3');
            await page.waitForTimeout(470);
        } else if (i===8) {
            assert(['left','right'].includes(kind));
            const sign = kind==='right'?1:-1;
            await touch('touchMove',x-sign*16,y);
            assert.equal(await combo(),'7');
            await touch('touchMove',x+sign*14,y+4);
        } else assert.equal(kind,'tap');
        await touch('touchEnd');
        assert.equal(await combo(),String(i));
    }
    // Two overlapping fingers: a tap on the next lane while finishing a hold.
    for (let i=9;i<12;i++) await tap('.mk footer .active');
    const hold = page.locator('.mk-note[data-lit][data-kind="hold"]');
    await hold.waitFor();
    await hold.evaluate(async key=>{
        const board=key.closest('.mk-board');
        const pads=board.querySelectorAll('footer span');
        const rect=board.getBoundingClientRect();
        const frame=()=>new Promise(requestAnimationFrame);
        const center=()=>{const r=key.getBoundingClientRect();return (r.top+r.height/2-rect.top)/rect.height;};
        const press=(node,id,type)=>node.dispatchEvent(new PointerEvent(type,{bubbles:true,button:0,pointerId:id}));
        const until=performance.now()+1800;
        while(center()<.785 && performance.now()<until) await frame();
        const next=[...board.querySelectorAll('.mk-note')].find(n=>Math.abs(n.offsetTop-key.offsetTop+rect.height*.2)<2);
        press(key,41,'pointerdown');
        await new Promise(resolve=>setTimeout(resolve,240));
        press(pads[next.dataset.lane],42,'pointerdown');
        press(pads[next.dataset.lane],42,'pointerup');
        await new Promise(resolve=>setTimeout(resolve,130));
        press(key,41,'pointerup');
    });
    assert.equal(await combo(),'13');
    assert.equal(await page.locator('#mkLives').innerText(),'♥♥♥');
    await tap('#mgBackBtn');
    await page.waitForFunction(()=>tones.every(t=>t.context.state==='closed'));
    assert.deepEqual(errors,[]);
    console.log('自由连点、静音、节奏点按、长按、短滑、双指交替及音频回收通过');
}
(async()=>{
    const browser=await chromium.launch({channel:'chrome'});
    try {await run(await browser.newPage({viewport:{width:360,height:640},hasTouch:true,isMobile:true}));}
    finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
