// Run after building. Use the fixture's mock model and a disposable IndexedDB.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

async function run(browser, offline) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
        const path = decodeURIComponent(new URL(route.request().url()).pathname);
        if (path === '/') {
            let html = readFileSync(join(__dirname, 'browser.html'), 'utf8');
            if (!offline) html = html.replace('src="../dist/Selene手机.js"', 'type="module" src="/dist/index.js"');
            return route.fulfill({ contentType: 'text/html', body: html });
        }
        if (path.startsWith('/dist/')) return route.fulfill({ path: join(__dirname, '..', path) });
        if (path.startsWith('/scripts/')) return route.fulfill({ contentType: 'text/javascript', body: 'export {}' });
        return route.abort();
    });
    await page.addInitScript(() => {
        const style = { format: 'tavern-pocket-style', version: 2, settings: { lore: false, sync: 'auto' } };
        localStorage.setItem('pocket-fixture-card', JSON.stringify({ name: '顾砚卿', avatar: 'gu.png', data: { extensions: { tavern_pocket_style: style } } }));
    });
    const tap = selector => page.locator(selector).first().tap();
    const posts = page.locator('.moments-entry .post-text');
    async function feed(count) {
        await tap('[data-app=moments]');
        await page.locator('.moments-toolbar').waitFor();
        assert.equal(await posts.count(), count);
    }
    try {
        await page.goto('https://selene.test/');
        await tap('.launcher');
        await feed(0);
        await tap('.moments-segments button:nth-child(2)');
        await tap('[aria-label="生成角色动态"]');
        await page.locator('[aria-label="生成动态条数"]').selectOption('3');
        await page.locator('.post-editor input[type=checkbox]').last().check();
        await tap('.post-editor .primary');
        await posts.nth(2).waitFor();
        const original = await posts.allTextContents();
        assert.equal(new Set(original).size, 3);
        // Simulate the host filling in a missing optional flag on reload.
        await page.evaluate(async () => {
            fixture.context.chat[0].is_system = false;
            await fixture.context.saveChat();
        });
        await page.reload();
        await tap('.launcher');
        await feed(3);
        assert.deepEqual(await posts.allTextContents(), original);
        assert.equal(await page.locator('.moments-reply').count(), 15);
        await tap('[aria-label="点赞"]');
        await page.locator('[aria-label="取消点赞"]').first().waitFor();
        assert.doesNotMatch(await page.evaluate(() => fixture.native()), /phone_events|今天的小记录/);
        await tap('.moments-segments button:nth-child(3)');
        await page.evaluate(() => fixture.switchChat());
        await feed(0);
        await page.evaluate(() => fixture.switchChat());
        await feed(3);
        assert.deepEqual(await posts.allTextContents(), original);
        assert.equal(await page.locator('[aria-label="取消点赞"]').count(), 1);
        await tap('[aria-label="动态更多操作"]');
        await page.getByText('删除帖子', { exact: true }).tap();
        await page.getByText('确认删除', { exact: true }).tap();
        await posts.nth(2).waitFor({ state: 'detached' });
        await page.reload();
        await tap('.launcher');
        await feed(2);
        assert.deepEqual(await posts.allTextContents(), original.slice(1));
        await page.evaluate(async () => {
            const replies = Array.from({length:15}, (_,i) => `<s-comment name="观众${i}">讨论${i}</s-comment>`).join('');
            fixture.context.chat.push({ name:'林遥', is_user:true, mes:'有娱乐记者发布了路透图在微博上。' },
                { name:'顾砚卿', is_user:false, mes:`<content>她打开微博。<social name="片场快讯" platform="微博"><s-text>今天的片场路透</s-text><s-gallery><s-image>侧脸</s-image><s-image>背影</s-image></s-gallery><s-comments>${replies}</s-comments></social></content>` });
            await fixture.context.saveChat();
        });
        await page.reload();
        await tap('.launcher');
        await tap('[data-app=weibo]');
        await page.locator('.weibo-post-card').filter({hasText:'娱乐记者'}).waitFor();
        const report = page.locator('.weibo-post-card').filter({hasText:'片场快讯'});
        await report.waitFor();
        assert.equal(await report.locator('.post-media-tile').count(), 2);
        await report.locator('.discussion-open').tap();
        await page.locator('.social-reply').nth(14).waitFor();
        assert.equal(await page.locator('.social-reply').count(), 15);
        assert.deepEqual(errors, []);
        console.log(offline ? '离线版' : '按需版', '绑定角色、3 条动态、刷新、评论与点赞、隔离正文、切换聊天、删除、NPC 路透与 15 条评论通过');
    } finally { await page.close(); }
}
(async () => {
    const browser = await chromium.launch({ channel: 'chrome' });
    try { for (const offline of [false, true]) await run(browser, offline); }
    finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
