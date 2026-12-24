const { chromium } = require('playwright-core');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');

async function run(browser, dark) {
    const page = await browser.newPage({ viewport:{width:390,height:844}, isMobile:true, hasTouch:true });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const parts = ['<trans zh="好孩子。">Good boy.</trans>', '<trans zh="晚安。">Good night.</trans>',
        '<trans>原文</trans>', '<file name="行程.pdf" size="35 KB">周末</file>',
        '<link title="风景" source="旅行">海边</link>', '<sticker name="缺图测试"/>',
        '<trans zh="你好">Hello</trans><trans zh="再见">Bye</trans>', '<video>海浪</video>'];
    const story = parts.map((body,i) => '<im sender="'+(i===1?'user" name="林遥':'char" name="顾砚卿')+'" time="10:0'+i+'">'+body+'</im>').join('');
    await page.route('**/*', route => {
        const path = decodeURIComponent(new URL(route.request().url()).pathname);
        if (path === '/') {
            let body = readFileSync(join(__dirname,'browser.html'),'utf8').replace('顾砚卿拿起手机，给她发了一条微信：“下班了吗？我在楼下等你。”','<content>'+story+'</content>')
                .replace('dynamic: false', "dynamic: false, theme: '"+(dark?'dark':'light')+"'");
            if (!dark) body = body.replace('src="../dist/Selene手机.js"', 'type="module" src="/dist/index.js"');
            return route.fulfill({contentType:'text/html',body});
        }
        if (path.startsWith('/dist/')) return route.fulfill({path:join(__dirname,'..',path)});
        return route.fulfill({contentType:'text/javascript',body:'export {}'});
    });
    await page.goto('https://selene.test/');
    await page.locator('.launcher').tap(); await page.evaluate(()=>fixture.native());
    for (const selector of ['[data-app=messages]','.list-info']) await page.locator(selector).first().tap();
    const chat = page.locator('.wechat-chat');
    await chat.waitFor();
    assert.deepEqual(await chat.locator('.wechat-translation.separate').allTextContents(),['好孩子。已翻译','晚安。已翻译']);
    assert.equal(await chat.locator('.own > .bubble-content > .wechat-translation').count(),1);
    assert.equal(await chat.locator('.wechat-original').first().textContent(),'Good boy.');
    assert.equal(await chat.locator('.wechat-translation').count(),4);
    assert.deepEqual(await chat.locator('.wechat-share-card').allTextContents(),['行程.pdf周末35 KB','风景海边旅行']);
    assert.equal(await chat.locator('.wechat-sticker-label').textContent(),'缺图测试');
    assert.equal(await chat.locator('.wechat-photo-description-bubble').count(),1);
    assert.doesNotMatch(await chat.innerText(),/zh：|size：|source：/);
    const originals = chat.locator('.wechat-original');
    const visible = chat.locator('.wechat-translation:visible');
    assert.equal(await visible.count(),0);
    await originals.nth(3).tap();
    assert.deepEqual(await visible.allTextContents(),['你好已翻译']);
    await originals.nth(3).tap();
    assert.equal(await visible.count(),0);
    await originals.first().tap();
    assert.deepEqual(await visible.allTextContents(),['好孩子。已翻译']);
    await originals.nth(1).tap();
    assert.equal(await visible.count(),2);
    assert.equal(await page.locator('.message-context').count(),0);
    for (const skin of ['obsidian','journal','jelly','handheld','default']) {
        await page.locator('.phone').evaluate((el,value)=>{ el.dataset.skin=value; },skin);
        assert(await chat.locator('.bubbles').evaluate(el=>el.scrollWidth<=el.clientWidth));
        assert(await chat.locator('.wechat-translation.separate').evaluateAll(notes=>notes.every(note=>{
            const box=note.getBoundingClientRect(), original=note.previousElementSibling.getBoundingClientRect();
            const edge=note.parentElement.parentElement.classList.contains('own')?'right':'left';
            return box.top>=original.bottom && Math.abs(box[edge]-original[edge])<1;
        })),skin);
    }
    await originals.first().tap();
    assert.deepEqual(await visible.allTextContents(),['晚安。已翻译']);
    const menu = page.locator('.message-context');
    const overlay = page.locator('.message-context-dismiss');
    const source = originals.first();
    const touch = await page.context().newCDPSession(page);
    // Translation toggles can move the oldest bubble outside the scrollport.
    await page.waitForTimeout(300); // Let the preceding double-tap reaction settle.
    await source.evaluate(el => { el.closest('.bubbles').scrollTop = 0; });
    const box = await source.boundingBox();
    await touch.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
    await menu.waitFor();
    const opened = await menu.elementHandle();
    await touch.send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]});
    await touch.detach();
    // Some WebViews retarget the release click onto the newly inserted backdrop.
    await overlay.dispatchEvent('click',{detail:1});
    assert(await opened.evaluate(el=>el.isConnected), 'release dismissed the menu');
    await source.dispatchEvent('contextmenu');
    assert(await opened.evaluate(el=>el.isConnected), 'contextmenu reopened the menu');
    const details = menu.getByText('详情',{exact:true});
    await details.dispatchEvent('click',{detail:1});
    assert(await opened.evaluate(el=>el.isConnected), 'release selected an action');
    await details.tap();
    await page.locator('.dialog[aria-label="消息详情"]').waitFor();
    await page.locator('.dialog .dismiss').tap();
    await source.click({delay:550});
    await menu.waitFor();
    await overlay.tap({position:{x:10,y:10}});
    await menu.waitFor({state:'detached'});
    assert.deepEqual(await visible.allTextContents(),['晚安。已翻译']);
    assert.deepEqual(errors,[]);
    await page.close();
}
(async()=>{
    const browser = await chromium.launch({channel:'chrome'});
    try { await run(browser,false); await run(browser,true); console.log('chat cards passed'); }
    finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
