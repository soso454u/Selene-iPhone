// Run after building. The fixture uses an isolated storage context and no network.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

async function checkHomeSwipes(page) {
    // Real touch input gives the nested icon implicit pointer capture.
    const session = await page.context().newCDPSession(page);
    const icon = page.locator('.home-page').first().locator('.app-icon').nth(2);
    const rect = await icon.boundingBox();
    const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
    const touch = (type, offset) => session.send('Input.dispatchTouchEvent', {
        type, touchPoints: offset == null ? [] : [{ id: 1, x: x + offset, y }],
    });
    const swipe = async (distance, end = 'touchEnd') => {
        await touch('touchStart', 0);
        for (let i = 1; i <= 4; i++) await touch('touchMove', distance * i / 4);
        await touch(end);
    };
    const at = index => page.waitForFunction(index => {
        const root = document.querySelector('#tavern-pocket-host').shadowRoot;
        const pages = root.querySelector('.home-pages');
        return pages && !pages.classList.contains('is-swiping') &&
            Math.abs(pages.scrollLeft - index * pages.clientWidth) <= 1 &&
            root.querySelectorAll('.home-page-dot')[index].hasAttribute('aria-current');
    }, index);
    await swipe(-80, 'touchCancel');
    await at(0);
    await swipe(-80);
    await page.waitForTimeout(55); // Start the next swipe during the first animation.
    await swipe(-80);
    await at(2);
    await swipe(80);
    await at(1);
    await swipe(80);
    await at(0);
    await touch('touchStart', 0);
    await page.locator('.home-editing').waitFor();
    await touch('touchMove', -45);
    await page.locator('.home-drag-ghost').waitFor();
    await touch('touchCancel');
    await page.locator('.home-drag-ghost').waitFor({state:'detached'});
    await page.locator('.home-edit-control').filter({hasText:'完成'}).tap();
    await at(0);
    await session.detach();
}

async function checkWindowDrag(page, panel, frame) {
    const home = await panel.boundingBox();
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem(storageKey)).windowPosition);
    const settle = async () => { await panel.evaluate(p => Promise.all(p.getAnimations().map(a => a.finished))); await frame(); };
    const drag = async (x, y, dx, dy) => {
        await page.mouse.move(x, y); await page.mouse.down();
        await page.mouse.move(x + dx, y + dy, { steps: 8 }); await page.mouse.up(); await settle();
        return panel.boundingBox();
    };
    const anchor = await saved();
    assert(anchor && anchor.y > 0 && anchor.y < 1);
    // A small push past the edge springs back. A big one parks the phone at the edge.
    const back = await drag(home.x + 60, home.y + 20, 50, 0);
    assert(Math.abs(back.x - home.x) < 1 || back.x + back.width <= 402);
    assert.equal(await page.locator('.phone-tuck').isVisible(), false);
    const from = await panel.boundingBox();
    const parked = await drag(from.x + 60, from.y + 20, 300, 0);
    assert(parked.x + 84 <= 402.5 && parked.x > from.x + 200);
    assert.deepEqual(await saved(), anchor);
    await page.mouse.click(parked.x + 40, parked.y + 300); await settle();
    const restored = await panel.boundingBox();
    assert(Math.abs(restored.x - from.x) < 1 && Math.abs(restored.y - from.y) < 1);
    // The title bar never leaves the top of the screen.
    assert((await drag(from.x + 60, from.y + 20, 0, -400)).y >= 7.5);
    const top = await panel.boundingBox();
    await drag(top.x + 60, top.y + 20, 0, home.y - top.y);
    assert(Math.abs((await panel.boundingBox()).y - home.y) < 1);
}

async function checkLockSwipes(page) {
    const session = await page.context().newCDPSession(page);
    const lock = async () => {
        await page.locator('[aria-label="控制中心"]').tap();
        await page.locator('.cc-sheet [aria-label="锁屏"]').tap();
    };
    const body = page.locator('.lock-body');
    const swipe = async (selector, dx, dy, end='touchEnd') => {
        const rect = await page.locator(selector).boundingBox();
        for (let i=0; i<=8; i++) await session.send('Input.dispatchTouchEvent', {
            type:i?'touchMove':'touchStart',
            touchPoints:[{id:1,x:rect.x+rect.width/2+dx*i/8,y:rect.y+rect.height/2+dy*i/8}],
        });
        await session.send('Input.dispatchTouchEvent',{type:end,touchPoints:[]});
        await page.waitForTimeout(200);
    };
    await lock();
    await swipe('.unlock',0,-16);
    await swipe('.unlock',65,-15);
    await swipe('.home-indicator',0,-95,'touchCancel');
    assert(await body.isVisible());
    await body.evaluate(el => {
        const list = el.ownerDocument.createElement('div');
        list.className = 'lock-notifications';
        for (let i=0; i<12; i++) {
            const item = el.ownerDocument.createElement('button');
            item.className = 'lock-notification';
            item.textContent = '通知 ' + i;
            list.append(item);
        }
        el.replaceChildren(list);
        list.style.minHeight = '950px';
    });
    const footer = await page.locator('.unlock').boundingBox();
    await swipe('.lock-body',0,-150);
    assert(await body.evaluate(el=>el.scrollTop>0));
    await body.evaluate(el=>el.scrollTop=el.scrollHeight);
    await swipe('.lock-body',0,-130);
    await swipe('.lock-body',0,140);
    assert(await body.evaluate(el=>el.scrollTop+el.clientHeight<el.scrollHeight));
    assert.deepEqual(await page.locator('.unlock').boundingBox(),footer);
    for (const selector of ['.home-indicator','.unlock']) {
        await swipe(selector,0,-115);
        await page.locator('.home-pages').waitFor();
        await lock();
    }
    await page.locator('.unlock').tap();
    await page.locator('.home-pages').waitFor();
    await session.detach();
}

async function checkStatusAndInbox(page, panel) {
    const session = await page.context().newCDPSession(page);
    const swipe = async (selector, dx, dy, cancel = false) => {
        const box = await page.locator(selector).first().boundingBox();
        const x = box.x + box.width * (dx < 0 ? .8 : dx > 0 ? .16 : .5);
        const y = box.y + box.height / 2;
        for (let i = 0; i <= 5; i++) {
            await session.send('Input.dispatchTouchEvent', {
                type: i ? 'touchMove' : 'touchStart',
                touchPoints: [{ id: 1, x: x + dx * i / 5, y: y + dy * i / 5 }],
            });
        }
        await session.send('Input.dispatchTouchEvent', { type: cancel ? 'touchCancel' : 'touchEnd', touchPoints: [] });
    };
    const position = await panel.boundingBox();
    await swipe('.clock', 0, 55, true);
    assert.equal(await page.locator('.nc-sheet').count(), 0);
    await swipe('.clock', 0, 55);
    await page.locator('.nc-sheet').waitFor();
    assert.deepEqual(await panel.boundingBox(), position);
    await page.locator('.nc-close-btn').tap();
    await swipe('.cc-trigger', 0, 55);
    await page.locator('.cc-sheet [aria-label="待带入正文"]').tap();
    await page.locator('.outbox-summary-card').waitFor();
    await page.locator('.wechat-page-head .icon-button').first().tap();
    await page.locator('.dock [data-app=messages]').tap();
    const row = '.inbox-swipe-row';
    await page.locator(row).first().waitFor();
    const opened = page.locator('.inbox-swipe-item.is-open');
    await swipe(row, -90, 2, true);
    assert.equal(await opened.count(), 0);
    await swipe(row, -90, 2);
    await opened.waitFor();
    await swipe(row, 65, 0);
    assert.equal(await opened.count(), 0);
    await swipe(row, -90, 2);
    await opened.locator('.swipe-btn.pin').tap();
    await page.locator('.inbox-swipe-item.is-pinned').first().waitFor();
    assert.equal(await opened.count(), 0);
    await session.detach();
}

async function run(browser, tauri, scale) {
    const page = await browser.newPage({ viewport: { width: 402, height: 874 }, hasTouch: true, isMobile: true });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => {
        const path = new URL(route.request().url()).pathname;
        if (path === '/') {
            const body = readFileSync(join(__dirname, 'browser.html'), 'utf8')
                .replace('dynamic: false', `dynamic: false, scale: ${scale}, homeIconSize: ${tauri ? 62 : 56}`)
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
    // The scaled panel should follow the pointer without mutating layout until release.
    const start = await panel.boundingBox();
    const bar = await page.locator('.status').boundingBox();
    const x = bar.x + 28, y = bar.y + 18;
    const frame = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.mouse.move(x, y); await page.mouse.down();
    await page.mouse.move(x, y - 45, { steps: 10 }); await frame();
    assert(Math.abs((await panel.boundingBox()).y - start.y + 45) < 1);
    assert(await panel.evaluate(p => p.style.transform.startsWith('translate3d(')));
    await page.locator('.status').dispatchEvent('pointercancel', {pointerId:1});
    await page.mouse.up(); await frame();
    assert.deepEqual(await panel.boundingBox(), start);
    await page.mouse.move(x, y); await page.mouse.down();
    await page.mouse.move(x, y - 35, { steps: 6 }); await page.mouse.up(); await frame();
    assert(Math.abs((await panel.boundingBox()).y - start.y + 35) < 1);
    assert.equal(await panel.evaluate(p => p.style.transform), '');
    await checkWindowDrag(page, panel, frame);
    await checkHomeSwipes(page);
    const thirdPage = page.locator('.home-page-dot').nth(2);
    await thirdPage.tap();
    await page.waitForFunction(() => {
        const pages = document.querySelector('#tavern-pocket-host').shadowRoot.querySelector('.home-pages');
        return pages.scrollLeft >= 2 * pages.clientWidth - 1;
    });
    const full = await panel.boundingBox();
    assert(Math.abs(full.width - Math.min(386,392*scale/100)) < 1);
    const homeMetrics = () => panel.evaluate(el => {
        const clock = el.querySelector('.home-widget');
        const icon = el.querySelector('.home-page .app-icon');
        const pages = el.querySelector('.home-pages');
        return {icon:icon.offsetWidth, clockFits:clock.scrollHeight <= clock.clientHeight + 1,
            scrollable:pages.scrollHeight > pages.clientHeight, dock:el.querySelector('.dock').offsetHeight};
    });
    const normal = await homeMetrics();
    assert.equal(normal.icon, tauri ? 62 : 56);
    await page.evaluate(() => fixture.native());
    assert.deepEqual(await resize(448), full);
    assert.deepEqual(await homeMetrics(), normal);
    assert.deepEqual(await resize(874), full);
    await page.locator('#send_text').focus();
    await page.setViewportSize({width:402,height:410});
    for (const height of [810,735,675,610,540,470,410]) {
        assert.deepEqual(await resize(height), full);
        assert.deepEqual(await homeMetrics(), normal);
    }
    await page.setViewportSize({width:402,height:874});
    await page.evaluate(async () => { document.activeElement.blur(); await fixture.native(); });
    await page.waitForTimeout(1100);
    assert.deepEqual(await resize(410), full);
    assert.deepEqual(await homeMetrics(), normal);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(storageKey)).homeIconSize),normal.icon);
    assert.equal(await thirdPage.getAttribute('aria-current'), 'page');
    for (const height of [480,550,670,782,850]) assert.deepEqual(await resize(height), full);
    assert.deepEqual(await resize(874), full);
    assert.deepEqual(await homeMetrics(), normal);
    await page.locator('[aria-label="控制中心"]').tap();
    await page.locator('.cc-sheet').waitFor();
    await page.locator('.cc-sheet [aria-label="最小化手机"]').tap();
    await page.locator('#send_text').focus();
    await resize(410);
    await page.locator('.launcher').tap();
    assert.deepEqual(await panel.boundingBox(), full);
    assert.deepEqual(await resize(874), full);
    await page.locator('#send_text').focus();
    await resize(410);
    await page.evaluate(() => { document.activeElement.blur(); frameSize.height = 874; });
    await page.locator('.phone.keyboard-open').waitFor({state:'hidden'});
    assert.deepEqual(await panel.boundingBox(), full);
    await panel.evaluate(el => el.appendChild(document.createElement('textarea')).focus());
    const short = await resize(410);
    assert.equal(short.width, full.width);
    assert(short.height < 395);
    await page.locator('#send_text').focus();
    await frame();
    assert.deepEqual(await panel.boundingBox(), full);
    await panel.evaluate(el => el.lastChild.focus());
    await frame();
    assert.deepEqual(await panel.boundingBox(), short);
    await panel.evaluate(el => { el.lastChild.blur(); frameSize.height = 874; });
    await page.locator('.phone.keyboard-open').waitFor({state:'hidden'});
    assert.deepEqual(await panel.boundingBox(), full);
    const rotated = await resize(402,874);
    assert(rotated.width < full.width && rotated.height <= 387);
    assert.equal((await resize(874)).width, full.width);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(storageKey)).scale), scale);
    await checkLockSwipes(page);
    await checkStatusAndInbox(page, panel);
    assert.deepEqual(errors, []);
    console.log(tauri?'safeFrame':'visualViewport', scale, full, short, '通过');
    await page.close();
}
(async()=>{
    const browser=await chromium.launch({channel:'chrome'});
    try { await run(browser,false,100); await run(browser,true,80); } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
