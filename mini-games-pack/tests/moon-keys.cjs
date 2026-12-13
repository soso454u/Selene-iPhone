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
        window.keyAudio=0;
        const Audio=window.AudioContext;
        window.AudioContext=class extends Audio {
            constructor(...args) { super(...args); window.keyAudio++; }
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
    // The old controls allowed small errors across a divider.
    const rect=await page.locator('.mk-board').boundingBox();
    const lane=Number(await page.locator('.mk-note[data-next]').getAttribute('data-lane'));
    const visible=await page.locator('.mk-note:not([hidden])').evaluateAll(items=>items.map(n=>Number(n.dataset.lane)));
    const adjacent=[lane-1,lane+1].find(l=>l>=0 && l<=3 && !visible.slice(0,3).includes(l));
    const x=rect.x+(lane+.5+(adjacent==null ? 0 : Math.sign(adjacent-lane)*.56))*rect.width/4;
    await page.touchscreen.tap(x,rect.y+rect.height*.93);
    assert.equal(await combo(),'1');
    assert.equal(await page.locator('.mk-feedback strong').innerText(),'GOOD');
    assert.equal(await page.locator('#mkAccuracy').innerText(),'66.67%');
    assert.match(await page.locator('.mk-note[data-next]').evaluate(n=>getComputedStyle(n).backgroundImage),/svg/);
    for (let i=1; i<6; i++) await tap('.mk footer .active');
    assert.equal(await combo(),'6');
    assert.equal(await page.evaluate(()=>keyAudio),0);
    await tap('.mk footer .active');
    assert.equal(await combo(),'7');
    assert.equal(await page.evaluate(()=>keyAudio),0);
    await tap('#mkPause');
    await tap('#mkReset');
    await tap('#mkModes button:last-child');
    await tap('#mkPractice');
    await ready();
    assert.equal(await page.locator('.mk-track b').innerText(),'84 BPM');
    if (process.env.SHOTS) await page.screenshot({path:'/tmp/selene-moon-rhythm.png'});
    // The beam must taper into its own lane, not rise vertically from the pad.
    assert(await page.evaluate(()=>{
        const beam=document.querySelector('.mk-beams i');
        const foot=document.querySelector('footer span').getBoundingClientRect();
        const r=beam.getBoundingClientRect();
        return Math.abs(r.bottom-foot.y-foot.height/2)<2 && r.width>foot.width+5;
    }));
    const session = await page.context().newCDPSession(page);
    const board = await page.locator('.mk-board').boundingBox();
    const width = board.width/4;
    const point = (lane,id=1)=>({id,x:board.x+width*(lane+.5),y:board.y+board.height*.93});
    if (process.env.CPU_SLOW) await session.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.CPU_SLOW)});
    const send = (type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
    const end = ()=>send('touchEnd');
    const next = page.locator('.mk-note[data-next]');
    async function atKey(selector) {
        const result=await page.waitForFunction(selector=>{
            const board=document.querySelector('.mk-board').getBoundingClientRect();
            const el=document.querySelector(selector);
            if (!el) return false;
            const r=el.getBoundingClientRect();
            const pad=document.querySelector('.mk footer span').getBoundingClientRect();
            if (r.top+r.height/2 < pad.top+pad.height/2-board.height*.016) return false;
            if (!el.hasAttribute('data-next')) return true;
            const key=document.querySelectorAll('.mk footer span')[el.dataset.lane].getBoundingClientRect();
            return {dx:r.x+r.width/2-key.x-key.width/2,dy:r.y+r.height/2-key.y-key.height/2,height:key.height};
        },selector);
        const geometry=await result.jsonValue();
        await result.dispose();
        if (geometry!==true) {
            assert(Math.abs(geometry.dx)<4,JSON.stringify(geometry));
            assert(Math.abs(geometry.dy)<geometry.height/2,JSON.stringify(geometry));
        }
    }
    const counters={hold:0,slide:0,linked:0,chord:0,overlap:0};
    const activeTrail=page.locator('.mk-sustain:not([hidden]):not(.releasing)');
    async function checkTrail(firstLane,lanes) {
        const geometry=await activeTrail.evaluate(mask=>({
            width:mask.offsetWidth, left:mask.offsetLeft, board:mask.parentElement.clientWidth,
        }));
        const unit=geometry.board/4;
        assert(Math.abs(geometry.width-lanes*unit)<1 && Math.abs(geometry.left-firstLane*unit)<1,
            'the live mask must cover only the lanes of this gesture');
    }
    let held, expected=0;
    // Observe successive batches and sample live note positions across handoffs.
    await page.evaluate(()=>{
        const sheets=[...document.querySelectorAll('.mk-sheet')];
        window.motion=new Set();
        window.reversals=0;
        let key,last,top;
        function sample() {
            if (!sheets[0]?.isConnected) return;
            for(const sheet of sheets) for(const a of sheet.getAnimations()) motion.add(a);
            const next=document.querySelector('.mk-note[data-next]');
            if (next) {
                const y=next.getBoundingClientRect().top;
                if (next===key && last===next.style.top && y<top-1) reversals++;
                key=next; last=next.style.top; top=y;
            }
            window.monitor=requestAnimationFrame(sample);
        }
        sample();
    });
    for (let i=0;i<16;i++) {
        await atKey('.mk-note[data-next]');
        const lane=Number(await next.getAttribute('data-lane'));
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
            const ribbon=activeTrail;
            await checkTrail(lane,1);
            const offset=()=>ribbon.locator(':scope > div').evaluate(el=>{
                const matrix=new DOMMatrix(getComputedStyle(el).transform);
                return {y:matrix.m42,scale:matrix.m22};
            });
            const before=await offset();
            await page.waitForTimeout(260);
            const after=await offset();
            assert(after.y>before.y && after.scale===1 && before.scale===1);
            const mask=await ribbon.boundingBox();
            assert(Math.abs(mask.y+mask.height-held.y)<2,'hold ends at the pad centre');
            assert.equal(await ribbon.locator('.mk-trail.hold').count(),1);
            if (process.env.SHOTS) await page.screenshot({path:'/tmp/selene-moon-hold62.png'});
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
                await checkTrail(Math.min(lane,lane+2*sign),3);
                assert.equal(await page.locator('.mk-contact.slide.on').count(),1);
                if (process.env.SHOTS) await page.screenshot({path:'/tmp/selene-moon-slide.png'});
                for (let step=1;step<=2;step++) {
                    await page.waitForTimeout(310);
                    await send('touchMove',point(lane+sign*(step-.5)));
                    // Halfway across the lane the light must already be under
                    // the finger, without waiting for the scoring gate.
                    await page.waitForFunction(([lane,offset])=>{
                        const el=document.querySelectorAll('.mk-contact')[lane];
                        const x=new DOMMatrix(getComputedStyle(el).transform).m41;
                        return Math.abs(x/el.offsetWidth-offset)<.04;
                    },[lane,sign*(step-.5)],{timeout:240});
                    assert.equal(await combo(),String(expected));
                    await atKey('.mk-trail:not([hidden]) '+(step===1?'span':'b'));
                    await send('touchMove',point(lane+sign*step));
                    const light=page.locator('.mk-contact').nth(lane);
                    // Chrome can coalesce touchMove until the next frame.
                    await page.waitForFunction(([lane,offset])=>
                        document.querySelectorAll('.mk-contact')[lane].style.transform==='translateX('+offset+'%)',
                        [lane,sign*step*100],{timeout:240});
                    if (step===2) {
                        assert.equal(await page.locator('.mk-sustain.releasing').count(),1);
                        assert(await light.evaluate(el=>Number(getComputedStyle(el).opacity)>0));
                    }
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
    assert.equal(await page.locator('.mk footer .pressed,.mk-contact.on').count(),0);
    await page.locator('.mk-sustain:not([hidden])').first().waitFor({state:'hidden',timeout:650});
    assert.equal(await page.locator('.mk-sustain:not([hidden])').count(),0);
    assert(Object.values(counters).every(Boolean),JSON.stringify(counters));
    assert.deepEqual(await page.evaluate(()=>{
        cancelAnimationFrame(monitor);
        return [motion.size,reversals];
    }),[2,0]);
    assert.equal(await page.locator('#mkLives,#mkSound').count(),0);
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
    assert.equal(await page.locator('.mk-feedback strong').innerText(),'PERFECT');
    assert.equal(await page.locator('.mk-feedback small').innerText(),'3 COMBO');
    assert.equal(Number(await next.getAttribute('data-lane')),repeat);
    await atKey('.mk-note[data-next]');
    await send('touchStart',point(repeat));
    await end();
    assert.equal(await combo(),'4');
    await page.locator('.mk-feedback[data-tier=MISS]').waitFor();
    assert.equal(await combo(),'0');
    assert.equal(await page.locator('.mk-feedback strong').innerText(),'MISS');
    await tap('#mgBackBtn');
    assert.equal(await page.evaluate(()=>keyAudio),0);
    assert.deepEqual(errors,[]);
    console.log('自由连点、无按键音、按住期间点按、短滑、连续滑轨、双指同击、动画复用通过');
}
(async()=>{
    const browser=await chromium.launch({channel:'chrome'});
    try {await run(await browser.newPage({viewport:{width:360,height:640},hasTouch:true,isMobile:true}));}
    finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
