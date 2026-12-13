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
    assert.equal(await page.locator('.mk-guide').count(),0);
    if (process.env.SHOTS) await page.screenshot({path:'/tmp/selene-moon-free.png'});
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
    assert.equal(await page.locator('.mk-track b').innerText(),'84 BPM');
    if (process.env.SHOTS) await page.screenshot({path:'/tmp/selene-moon-rhythm.png'});
    const session = await page.context().newCDPSession(page);
    const board = await page.locator('.mk-board').boundingBox();
    const width = board.width/4;
    const point = (lane,id=1)=>({id,x:board.x+width*(lane+.5),y:board.y+board.height*.93});
    const send = (type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
    const end = ()=>send('touchEnd');
    const next = page.locator('.mk-note[data-next]');
    async function atKey(selector) {
        await page.waitForFunction(selector=>{
            const board=document.querySelector('.mk-board').getBoundingClientRect();
            const el=document.querySelector(selector);
            if (!el) return false;
            const r=el.getBoundingClientRect();
            const pad=document.querySelector('.mk footer span').getBoundingClientRect();
            return r.top+r.height/2 >= pad.top+pad.height/2-board.height*.016;
        },selector);
    }
    const counters={hold:0,slide:0,linked:0,chord:0,overlap:0};
    let held, expected=0;
    await page.evaluate(()=>window.motion=document.querySelector('.mk-roll').getAnimations()[0]);
    for (let i=0;i<16;i++) {
        await atKey('.mk-note[data-next]');
        const lane=Number(await next.getAttribute('data-lane'));
        const key=await page.locator('.mk footer span').nth(lane).boundingBox();
        const note=await next.boundingBox();
        assert(Math.abs((key.x+key.width/2)-(note.x+note.width/2))<4);
        assert(Math.abs((key.y+key.height/2)-(note.y+note.height/2))<key.height/2);
        if (process.env.SHOTS && i===0) await page.screenshot({path:'/tmp/selene-moon-landing.png'});
        const kind=await next.getAttribute('data-kind');
        const linked=await next.getAttribute('data-slide');
        const chord=await page.locator('.mk-note[data-lit]:not(.held):not([hidden])').count()===2;
        if (held && !await page.locator('.mk-note.held:not([hidden])').count()) {
            await end();
            held=null;
            expected++;
        }
        if (held && i%8===5) {
            await page.waitForFunction(()=>!document.querySelector('.mk-note.held:not([hidden])'));
            await end();
            held=null;
            expected++;
        }
        if (kind==='hold') {
            counters.hold++;
            held=point(lane,4);
            await send('touchStart',held);
            if (process.env.SHOTS) await page.screenshot({path:'/tmp/selene-moon-fx.png'});
        } else if (kind==='tap') {
            if (held) {
                counters.overlap++;
                await send('touchStart',held,point(lane));
            } else if (chord) {
                counters.chord++;
                const other=await page.locator('.mk-note[data-lit]:not([data-next]):not([hidden])').getAttribute('data-lane');
                await send('touchStart',point(Number(other),2),point(lane));
                await end();
                expected++;
            } else {
                await send('touchStart',point(lane));
                await end();
            }
            expected++;
        } else {
            const sign=kind==='right'?1:-1;
            await send('touchStart',point(lane));
            if (linked) {
                counters.linked++;
                if (process.env.SHOTS) await page.screenshot({path:'/tmp/selene-moon-slide.png'});
                for (let step=1;step<=2;step++) {
                    await page.waitForTimeout(310);
                    await send('touchMove',point(lane+sign*(step-.5)));
                    await atKey('.mk-trail:not([hidden]) '+(step===1?'span':'b'));
                    await send('touchMove',point(lane+sign*step));
                }
            } else {
                counters.slide++;
                await send('touchMove',point(lane-sign*.3));
                assert.equal(await combo(),String(expected));
                await send('touchMove',point(lane+sign*.35));
            }
            await end();
            expected++;
        }
        assert.equal(await combo(),String(expected),'row '+i+' '+kind);
    }
    assert(Object.values(counters).every(Boolean),JSON.stringify(counters));
    assert(await page.evaluate(()=>motion===document.querySelector('.mk-roll').getAnimations()[0]));
    assert.equal(await page.locator('#mkLives').innerText(),'♥♥♥');
    // Hard practice begins with a chord followed by a repeated lane.
    await tap('#mkPause');
    await tap('#mkReset');
    await tap('#mkDifficulty button:last-child');
    await tap('#mkPractice');
    await ready();
    await atKey('.mk-note[data-next]');
    await send('touchStart',point(Number(await next.getAttribute('data-lane'))));
    await end();
    await atKey('.mk-note[data-next]');
    const repeat=Number(await next.getAttribute('data-lane'));
    const second=Number(await page.locator('.mk-note[data-lit]:not([data-next]):not([hidden])').getAttribute('data-lane'));
    await send('touchStart',point(second,2),point(repeat));
    await end();
    assert.equal(await combo(),'3');
    assert.equal(Number(await next.getAttribute('data-lane')),repeat);
    await atKey('.mk-note[data-next]');
    await send('touchStart',point(repeat));
    await end();
    assert.equal(await combo(),'4');
    await tap('#mgBackBtn');
    await page.waitForFunction(()=>tones.every(t=>t.context.state==='closed'));
    assert.deepEqual(errors,[]);
    console.log('自由连点、静音、按住期间点按、短滑、连续滑轨、双指同击、动画复用及音频回收通过');
}
(async()=>{
    const browser=await chromium.launch({channel:'chrome'});
    try {await run(await browser.newPage({viewport:{width:360,height:640},hasTouch:true,isMobile:true}));}
    finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
