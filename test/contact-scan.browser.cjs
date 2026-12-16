// Local, disposable SillyTavern fixture. No external network or real contact storage.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

async function run(browser, offline) {
    const page = await browser.newPage({ viewport: offline ? {width:320,height:568} : {width:390,height:844}, hasTouch:true, isMobile:true });
    page.setDefaultTimeout(5500);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
        const path = decodeURIComponent(new URL(route.request().url()).pathname);
        if (path === '/') {
            let html = readFileSync(join(__dirname,'browser.html'),'utf8')
                .replace('顾砚卿推开办公室的门。','<content>杜蔓低声说道：“走吧。”他开始说话，决定不回答。这时候转身，三个走进来，一句话都说不出来。\\n陈晨：好。\\n黎舟：等我。</content>');
            if (!offline) html = html.replace('src="../dist/Selene手机.js"', 'type="module" src="/dist/index.js"');
            return route.fulfill({contentType:'text/html',body:html});
        }
        if (path.startsWith('/dist/')) return route.fulfill({path:join(__dirname,'..',path)});
        if (path === '/scripts/world-info.js') return route.fulfill({contentType:'text/javascript',body:'export const getSortedEntries = () => [{content:"出场人物：黎舟、沈约"}]'});
        if (path.startsWith('/scripts/')) return route.fulfill({contentType:'text/javascript',body:'export {}'});
        return route.abort();
    });
    await page.addInitScript(() => localStorage.setItem('pocket-fixture-card', JSON.stringify({
        name:'顾砚卿',avatar:'gu.png',data:{description:'角色列表：林遥、黎舟、陈晨、吴越',extensions:{}}
    })));
    const tap = selector => page.locator(selector).first().tap();
    const text = name => page.getByText(name,{exact:true}).first();
    const names = page.locator('.contacts-screen .list-row strong');
    const candidates = page.locator('.contact-scanner .scan-name strong');
    const open = async () => { await tap('.launcher'); await tap('[data-app=contacts]'); await names.first().waitFor(); };
    try {
        await page.goto('https://selene.test/');
        await open();
        await tap('[aria-label=新增联系人]');
        await page.locator('[aria-label=联系人姓名]').fill('陈晨');
        await page.locator('[aria-label=联系人设定或备注]').fill('原来的资料');
        await tap('.dialog .primary');
        await text('陈晨').waitFor();
        await tap('.scan-trigger');
        await candidates.first().waitFor();
        assert.deepEqual((await candidates.allTextContents()).sort(),['黎舟','沈约','杜蔓','吴越'].sort());
        assert.equal(await page.locator('.contact-scanner input:checked').count(),0);
        await text('角色卡 · 世界书 · 近期正文').waitFor();
        await text('全选').tap();
        await tap('.wechat-page-head button');
        assert.equal(await names.count(),2);
        await tap('.scan-trigger');
        const search = page.locator('.contact-scanner input[type=search]');
        await search.fill('世界书');
        await text('全选').tap();
        assert.equal(await page.locator('.contact-scanner input:checked').count(),2);
        await search.fill('');
        await text('杜蔓').tap();
        await text('添加（3）').tap();
        await page.locator('.contact-scanner').waitFor({state:'detached'});
        assert.deepEqual((await names.allTextContents()).sort(),['顾砚卿','陈晨','黎舟','沈约','杜蔓'].sort());
        assert.equal(await page.evaluate(()=>fixture.requests.length),0);
        await page.reload();
        await open();
        await text('陈晨').tap();
        await text('原来的资料').waitFor();
        await tap('.wechat-page-head button');
        await tap('.home-indicator');
        await tap('[data-app=messages]');
        await tap('[aria-label=添加联系人或发起聊天]');
        await text('扫描联系人').tap();
        await candidates.first().waitFor();
        assert.deepEqual(await candidates.allTextContents(),['吴越']);
        await text('吴越').tap();
        await page.evaluate(() => fixture.switchChat());
        await page.locator('.contact-scanner').waitFor({ state:'detached' });
        await tap('[data-app=contacts]');
        await names.first().waitFor();
        assert.deepEqual(await names.allTextContents(),['顾砚卿']);
        assert.deepEqual(errors,[]);
        console.log(offline?'离线版':'按需版','三来源合并、取消、筛选全选、部分添加、保留资料、刷新去重及消息页入口通过');
    } finally { await page.close(); }
}

(async()=>{
    const browser = await chromium.launch({channel:'chrome'});
    try { for (const offline of [false,true]) await run(browser,offline); }
    finally { await browser.close(); }
})().catch(error=>{ console.error(error); process.exitCode=1; });
