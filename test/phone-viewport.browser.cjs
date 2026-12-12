// Run after building. The fixture uses an isolated storage context and no network.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

async function run(browser, tauri, scale) {
    const page = await browser.newPage({ viewport: { width: 402, height: 874 }, hasTouch: true, isMobile: true });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => {
        const path = new URL(route.request().url()).pathname;
        if (path === '/') {
            const body = readFileSync(join(__dirname, 'browser.html'), 'utf8')
                .replace('dynamic: false', `dynamic: false, scale: ${scale}`)
                .replace('<main>', '<textarea id="send_text"></textarea><main>')
                .replace('src="../dist/Selene手机.js"', 'type="module" src="/dist/index.js"');
            return route.fulfill({ contentType: 'text/html', body });
        }
        if (path === '/dist/index.js') return route.fulfill({path: join(__dirname, '../dist/index.js')});
        return route.fulfill({contentType:'text/javascript', body:'export {}'});
    });
    await page.addInitScript(useFrame => {
        window.frameSize = {width:402, height:874, top:0, left:0};
        if (useFrame) window.__TAURITAVERN__ = {api:{layout:{snapshot:()=>({version:2,safeFrame:frameSize})}}};
        else for (const key of ['height','width']) Object.defineProperty(visualViewport, key, {get:()=>frameSize[key]});
    }, tauri);
    const panel = page.locator('.phone');
    const resize = async (height, width=402) => {
        await page.evaluate(async size => {
            Object.assign(frameSize, size);
            visualViewport.dispatchEvent(new Event('resize'));
            await new Promise(requestAnimationFrame);
        }, {height,width});
        return panel.boundingBox();
    };
    await page.goto('https://selene.test/');
    await page.locator('.launcher').tap();
    await page.locator('.home-pages').waitFor();
    const thirdPage = page.locator('.home-page-dot').nth(2);
    await thirdPage.tap();
    await page.waitForFunction(() => {
        const pages = document.querySelector('#tavern-pocket-host').shadowRoot.querySelector('.home-pages');
        return pages.scrollLeft >= 2 * pages.clientWidth - 1;
    });
    const full = await panel.boundingBox();
    assert(Math.abs(full.width - Math.min(386,392*scale/100)) < 1);
    await page.locator('#send_text').focus();
    for (const height of [810,735,675,610,540,470,410]) {
        const box = await resize(height);
        assert.equal(box.width, full.width);
        assert(box.y + box.height <= height - 7);
    }
    await page.evaluate(async () => { document.activeElement.blur(); await fixture.native(); });
    const short = await resize(410);
    assert.equal(short.width, full.width);
    assert(short.height < 395);
    assert.equal(await thirdPage.getAttribute('aria-current'), 'page');
    for (const height of [480,550,670,782,850]) assert.equal((await resize(height)).width, full.width);
    assert.deepEqual(await resize(874), full);
    await page.locator('.nav [aria-label="最小化手机"]').tap();
    await resize(410);
    await page.locator('.launcher').tap();
    assert.equal((await panel.boundingBox()).width, full.width);
    assert.deepEqual(await resize(874), full);
    await page.locator('#send_text').focus();
    await resize(410);
    await page.evaluate(() => { document.activeElement.blur(); frameSize.height = 874; });
    await page.locator('.phone.keyboard-open').waitFor({state:'hidden'});
    assert.deepEqual(await panel.boundingBox(), full);
    await panel.evaluate(el => el.appendChild(document.createElement('textarea')).focus());
    assert.equal((await resize(410)).width, full.width);
    await panel.evaluate(el => { el.lastChild.blur(); frameSize.height = 874; });
    await page.locator('.phone.keyboard-open').waitFor({state:'hidden'});
    assert.deepEqual(await panel.boundingBox(), full);
    const rotated = await resize(402,874);
    assert(rotated.width < full.width && rotated.height <= 387);
    assert.equal((await resize(874)).width, full.width);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(storageKey)).scale), scale);
    assert.deepEqual(errors, []);
    console.log(tauri?'safeFrame':'visualViewport', scale, full, short, '通过');
    await page.close();
}
(async()=>{
    const browser=await chromium.launch({channel:'chrome'});
    try { await run(browser,false,100); await run(browser,true,80); } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
