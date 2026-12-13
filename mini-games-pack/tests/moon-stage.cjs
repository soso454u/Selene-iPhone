// Only Moon Keys, in the same disposable tavern fixture as tests/phone.cjs.
const {chromium}=require('playwright-core');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const assert=require('node:assert/strict');
const root=join(__dirname,'../..');

async function run(browser,offline) {
    const portrait={width:390,height:844};
    const page=await browser.newPage({viewport:portrait,hasTouch:true,isMobile:true});
    page.setDefaultTimeout(5500);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
        const path=decodeURIComponent(new URL(route.request().url()).pathname);
        if (path==='/') {
            let html=readFileSync(join(root,'test/browser.html'),'utf8').replace("this.id === 'tavern-pocket-host'",'true');
            if (!offline) html=html.replace('src="../dist/Selene手机.js"','type="module" src="/dist/index.js"');
            return route.fulfill({contentType:'text/html',body:html});
        }
        if (path.startsWith('/dist/')) return route.fulfill({path:join(root,path)});
        if (path.startsWith('/scripts/')) return route.fulfill({contentType:'text/javascript',body:'export {}'});
        return route.abort();
    });
    const tap=s=>page.locator(s).tap();
    const box=s=>page.locator(s).boundingBox();
    const shot=async name=>{
        if (process.env.SHOTS && !offline) await page.screenshot({path:'/tmp/mk65-'+name+'.png'});
    };
    async function fills(width,height) {
        await page.waitForFunction(([width,height])=>{
            const game=document.querySelector('#tavern-pocket-host').shadowRoot.querySelector('.selene-games').shadowRoot.querySelector('.mk');
            const b=game.getBoundingClientRect();
            return Math.abs(b.x)+Math.abs(b.y)+Math.abs(b.width-width)+Math.abs(b.height-height)<2;
        },[width,height]);
    }
    async function strike(rotated=false) {
        const lane=Number(await page.locator('.mk-note[data-next]').getAttribute('data-lane'));
        const b=await box('.mk-board');
        const u=(lane+.5)/4;
        await page.touchscreen.tap(b.x+b.width*(rotated ? .1 : u),b.y+b.height*(rotated ? u : .91));
    }
    try {
        await page.goto('https://selene.test/');
        await tap('.launcher');
        await tap('[data-app=arcade]');
        await page.locator('.mg-l-card').filter({hasText:'月光琴阶'}).tap();
        await page.locator('#mkExpand').waitFor();
        const original=await box('.phone');
        const small=await box('.mk-board');
        await tap('#mkExpand');
        await fills(390,844);
        assert((await box('.mk-board')).width>small.width);
        await shot('menu');
        await tap('#mkRotate');
        await fills(390,844);
        await shot('turned');
        await tap('#mkRotate');
        await tap('#mkPractice');
        await page.locator('#mkPause:enabled').waitFor();
        await shot('portrait');
        await strike();
        await tap('#mkRotate');
        await strike(true);
        assert.equal(await page.locator('#mkCombo').innerText(),'2');
        await shot('rotated-play');
        const before=await page.locator('#mkScore').innerText();
        const messages=await page.evaluate(async()=>{
            const ctx=SillyTavern.getContext();
            const count=ctx.chat.length;
            await fixture.native();
            return ctx.chat.slice(count).map(m=>m.is_user);
        });
        assert.deepEqual(messages,[true,false]);
        assert(await page.locator('#mkPause').isEnabled());
        assert.equal(await page.locator('#mkScore').innerText(),before);
        await tap('#mkExpand');
        assert.deepEqual(await box('.phone'),original);
        assert.deepEqual(await box('.mk-board'),small);
        await tap('#mkExpand');
        await page.setViewportSize({width:844,height:390});
        await fills(844,390);
        assert(!await page.locator('#mkRotate').isVisible());
        await shot('wide');
        await page.locator('.mk footer .active').waitFor();
        await strike();
        assert(Number(await page.locator('#mkScore').innerText())>Number(before));
        await tap('#mkPause');
        await tap('#mkReset');
        assert((await box('#mkModes')).y >= (await box('.mk-board')).y);
        await shot('wide-menu');
        await tap('#mkModes button:last-child');
        await tap('#mkPractice');
        await page.locator('#mkPause:enabled').waitFor();
        await page.locator('.mk-note[data-next]').waitFor();
        await shot('wide-rhythm');
        // The foreground key must remain visible at its pad, not pass behind it.
        await page.waitForFunction(()=>{
            const root=document.querySelector('#tavern-pocket-host').shadowRoot.querySelector('.selene-games').shadowRoot;
            const next=root.querySelector('.mk-note[data-next]');
            if (!next) return false;
            const pad=root.querySelectorAll('.mk footer span')[next.dataset.lane].getBoundingClientRect();
            const x=pad.left+pad.width/2, y=pad.top+pad.height/2;
            const b=next.getBoundingClientRect();
            return Math.abs(b.top+b.height/2-y)<12 && root.elementFromPoint(x,y)===next;
        });
        await strike();
        assert.equal(await page.locator('#mkCombo').innerText(),'1');
        await shot('wide-hit');
        await tap('#mkPause');
        await tap('#mkReset');
        await page.setViewportSize(portrait);
        await fills(390,844);
        await page.keyboard.press('Escape');
        assert.equal(await page.locator('[data-moon-stage]').count(),0);
        await tap('#mkExpand');
        await page.evaluate(()=>fixture.unload());
        assert.equal(await page.locator('#tavern-pocket-host').count(),0);
        assert.deepEqual(errors,[]);
        console.log(offline?'离线版':'按需版','全屏、旋转触控、正文模拟事件、还原和卸载通过');
    } catch(err) {
        console.error(errors);
        await page.screenshot({path:'/tmp/mk65-error.png'});
        throw err;
    } finally { await page.close(); }
}
(async()=>{
    const browser=await chromium.launch({channel:'chrome'});
    try { for (const offline of [false,true]) await run(browser,offline); }
    finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
