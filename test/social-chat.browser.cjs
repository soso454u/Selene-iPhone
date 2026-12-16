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
            html=html.replace('const content = imageDraft ?', `const content = body.messages?.some(m=>m.content.includes('仅模拟指定的剧情平台')) ? {items:[{kind:'weibo',author:'娱乐记者',text:'自动联动测试博文',images:['片场'],comments:comments(15)}]} : imageDraft ?`);
            html=html.replace('comments: comments(15) } } : { messages:', 'comments: comments(4), likeCount:845 } } : { messages:');
            html=html.replace("media: [{ type: 's-image', text: '街角的花' }]", "media: body.messages.some(m=>m.content.includes('新剧片场路透')) ? [{type:'s-video',text:'车窗映出侧脸，她低头看平板电脑。背景音是引擎声。随后镜头切到机场。'},{type:'s-image',text:'窗边的花',fields:{prompt:'wildflowers in a vase',aspect:'square'}}] : [{type:'s-image',text:'街角的花'}]");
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
                { name:'顾砚卿', is_user:false, mes:`<content>她打开微博。<social name="片场快讯" platform="微博"><s-text>今天的片场路透</s-text><s-gallery><s-image prompt="old original portrait">侧脸</s-image><s-image>背影</s-image></s-gallery><s-comments>${replies}</s-comments></social></content>` });
            await fixture.context.saveChat();
        });
        await page.reload();
        await tap('.launcher');
        await tap('[data-app=weibo]');
        await page.locator('.weibo-post-card').filter({hasText:'娱乐记者'}).waitFor();
        const report = page.locator('.weibo-post-card').filter({hasText:'片场快讯'});
        await report.waitFor();
        assert.equal(await report.locator('.post-media-tile').count(), 2);
        // Both the feed dialog and detail sheet keep the primary action on screen.
        await page.setViewportSize({width:320,height:568});
        const checkImage = async (tile,close) => {
            await tile.dblclick();
            const editor=page.locator('.image-editor.quick-image');
            const primary=editor.locator('.image-submit .primary');
            await primary.waitFor();
            const reachable=()=>primary.evaluate(node=>{
                const r=node.getBoundingClientRect();
                const hit=node.getRootNode().elementFromPoint(r.left+r.width/2,r.top+r.height/2);
                const container=node.closest('.note-inline-sheet,.dialog').getBoundingClientRect();
                return r.top>=container.top && r.bottom<=container.bottom+1 && node.contains(hit);
            });
            assert(await reachable(),'quick action visible at 320px');
            assert(!await editor.locator('.image-options').isVisible());
            await editor.locator('.image-more > summary').tap();
            assert(await reachable(),'action stays visible with options expanded');
            await editor.locator('[aria-label="生图数量"]').selectOption('2');
            assert.match(await primary.textContent(),/2 张/);
            assert(await reachable(),'action visible after scrolling');
            await close();
        };
        await checkImage(report.locator('.post-media-tile').first(),()=>tap('[aria-label="关闭对话框"]:visible'));
        const tile = report.locator('.post-media-tile').first();
        const editPrompt = async (before, after, n) => {
            await tile.dblclick();
            const editor = page.locator('.image-editor.quick-image');
            const artist = editor.locator('[aria-label="本次画师串"]');
            assert.equal(await artist.inputValue(),'');
            if (n===1) await artist.selectOption({label:'NAI5松弛感·日常'});
            await editor.locator('.image-prompt-fields > summary').first().tap();
            const prompt = editor.locator('[aria-label="英文生图提示词"]');
            assert.equal(await prompt.inputValue(),before);
            await prompt.fill(after);
            await editor.locator('.image-submit .primary').tap();
            await page.waitForFunction(n=>fixture.slashRequests.length===n,n);
            assert.equal(await page.locator('.social-detail,.photo-viewer').count(),0);
            return page.evaluate(()=>fixture.slashRequests.at(-1).prompt);
        };
        assert.match(await editPrompt('old original portrait','blue glass vase',1),/blue glass vase/);
        assert.match(await page.evaluate(()=>fixture.slashRequests[0].prompt),/0\.9::artist:ciloranko::/);
        await tile.locator('img').first().waitFor();
        assert.match(await editPrompt('blue glass vase','',2),/侧脸/);
        await tile.tap();
        assert.doesNotMatch(await page.evaluate(()=>fixture.slashRequests[1].prompt),/artist:/);
        await page.locator('.photo-viewer [aria-label="本次画师串"]').selectOption({label:'精致感厚涂NAI 5'});
        await tap('.photo-quick .primary');
        await page.waitForFunction(()=>fixture.slashRequests.length===3);
        const sentImages=await page.evaluate(()=>fixture.slashRequests);
        assert.match(sentImages[2].prompt,/侧脸/);
        assert.ok(sentImages[2].prompt.includes('[artist:cogecha],{{artist:ciloranko}}'));
        assert.match(sentImages[0].args.negative,/malformed hands/);
        assert.equal(sentImages[0].args.negative,sentImages[2].args.negative);
        await tap('[aria-label="关闭对话框"]:visible');
        await report.locator('.discussion-open').tap();
        await checkImage(page.locator('.discussion-main-post .post-media-tile').first(),()=>tap('[aria-label="关闭输入面板"]'));
        await page.setViewportSize({width:390,height:844});
        await page.locator('.social-reply').nth(14).waitFor();
        assert.equal(await page.locator('.social-reply').count(), 15);
        // A new tavern round must generate only once, even while minimized.
        await page.evaluate(() => {
            const key='tavern-pocket:v1:settings';
            localStorage.setItem(key,JSON.stringify({...JSON.parse(localStorage.getItem(key)),storyAuto:true,storyAutoMode:'phone'}));
        });
        await page.reload();
        await page.waitForFunction(()=>fixture.events.get('MESSAGE_RECEIVED')?.size);
        await page.evaluate(async()=>{
            const {context}=fixture,emit=(...args)=>context.eventSource.emit(...args);
            await emit('GENERATION_AFTER_COMMANDS','normal',{},false);
            const mes='有娱乐记者将林遥的片场路透图发布到了微博上。';
            context.chat.push({name:'林遥',is_user:true,mes});
            await emit('MESSAGE_SENT',context.chat.length-1);
            await emit('CHAT_COMPLETION_SETTINGS_READY',{messages:[{role:'user',content:mes}]});
            context.chat.push({name:'顾砚卿',mes:'<content>顾砚卿给林遥发来一条私信：“不要外传。”</content>'});
            await emit('MESSAGE_RECEIVED',context.chat.length-1,'normal');
            await emit('CHARACTER_MESSAGE_RENDERED',context.chat.length-1);
            await context.saveChat();
        });
        await page.waitForFunction(()=>fixture.requests.length);
        await tap('.launcher');
        await tap('[data-app=weibo]');
        await page.getByText('自动联动测试博文',{exact:true}).waitFor();
        const sent=await page.evaluate(()=>fixture.requests);
        assert.equal(sent.length,1);assert.doesNotMatch(JSON.stringify(sent),/不要外传/);
        await page.reload();
        await tap('.launcher');
        await tap('[data-app=weibo]');
        await page.getByText('自动联动测试博文',{exact:true}).waitFor();
        assert.equal(await page.evaluate(()=>fixture.requests.length),0);
        await tap('[aria-label="发布动态"]');
        assert.equal(await page.locator('[aria-label="动态可见范围"]').inputValue(),'public');
        await page.locator('.post-editor textarea').first().fill('公开的新照片');
        await tap('.post-editor .primary');
        await page.getByText('公开的新照片',{exact:true}).tap();
        await tap('.generate-comments');
        await page.locator('.social-reply').nth(14).waitFor();
        assert.doesNotMatch(await page.evaluate(()=>JSON.stringify(fixture.requests.at(-1))),/顾砚卿|不要外传/);
        await page.reload();
        await tap('.launcher');
        await tap('[data-app=x]');
        await tap('[aria-label="生成 X 角色动态"]');
        assert.equal(await page.locator('[aria-label="动态可见范围"]').inputValue(),'public');
        assert.equal(await page.locator('.post-editor input[type=checkbox]').last().isChecked(),false);
        await tap('.post-editor .primary');
        await page.locator('.x-post').nth(6).waitFor();
        await tap('[aria-label="X 帖子更多操作"]');
        await tap('.post-sync-summary');
        await tap('.post-sync-toggle input');
        await page.locator('.post-sync-toggle input').waitFor({state:'detached'});
        await tap('[aria-label="X 帖子更多操作"]');
        await tap('.post-sync-summary');
        assert(await page.locator('.post-sync-toggle input').isChecked());
        await tap('.post-sync-toggle input');
        await page.locator('.post-sync-toggle input').waitFor({state:'detached'});
        assert.doesNotMatch(await page.evaluate(()=>fixture.native()),/今天的小记录/);
        await tap('[aria-label="X 帖子更多操作"]');
        await tap('.post-sync-summary');
        await tap('.post-sync-toggle input');
        await page.locator('.post-sync-toggle input').waitFor({state:'detached'});
        const handoff=await page.evaluate(()=>fixture.native());
        assert.match(handoff,/今天的小记录/);
        assert.match(handoff,/模拟评论/);
        for (const platform of ['redbook','forum','moments','x','weibo','douyin']) {
            await page.reload();
            await tap('.launcher');
            await tap('[data-app='+platform+']');
            await tap(platform==='x'?'[aria-label="发布 X 动态"]':'[aria-label="发布动态"]');
            const editor=page.locator('.post-editor');
            const scope=editor.locator('[aria-label="动态可见范围"]');
            assert.equal(await scope.inputValue(),'public',platform);
            await editor.locator('select').first().selectOption('ai');
            assert.equal(await scope.inputValue(),'public',platform);
            if (platform !== 'douyin') continue;
            await scope.selectOption('all');
            const heat=editor.locator('[aria-label="动态热度"]');
            assert(!await heat.isVisible());
            await scope.selectOption('public');
            await heat.selectOption('hot');
            await page.evaluate(() => {
                fixture.context.characters[0].data.description='角色开头'+ '很长的角色背景资料。'.repeat(1600)+'角色结尾';
            });
            await editor.locator('textarea').first().fill('新剧片场路透'.repeat(45));
            await tap('.post-editor .primary');
            await page.locator('.douyin-visual').first().waitFor();
            const requests = await page.evaluate(() => fixture.requests.map(r=>r.messages));
            assert.equal(requests.length,1);
            const content=requests[0].map(m=>m.content).join('\n');
            assert.match(content,/角色开头[\s\S]*角色结尾/);
            assert.match(content,/新剧片场路透/);
            assert.match(content,/每段视频只选一个代表性瞬间/);
            assert.doesNotMatch(content,/<IMAGE_GENERATION_RULES>/);
            await tap('.douyin-visual');
            await page.locator('.douyin-visual').first().dblclick();
            await page.waitForTimeout(420);
            assert.equal(await page.locator('.douyin-comments-dialog,.image-editor,.photo-viewer').count(),0);
            assert(Number(await page.locator('[aria-label="点赞抖音动态"]').first().textContent())>=10000);
            await tap('[aria-label="查看抖音评论"]');
            await page.locator('.douyin-comments-dialog .social-reply').nth(14).waitFor();
            await tap('[aria-label="返回抖音"]');
            await tap('.douyin-media-count');
            await page.locator('.photo-viewer').waitFor();
            assert.equal(await page.locator('.douyin-comments-dialog').count(),0);
            const preview=page.locator('.photo-viewer .photo-prompt-preview').last();
            assert.match(await preview.textContent(),/封面英文提示词 · 本地补词.*tablet computer/);
            assert.doesNotMatch(await preview.textContent(),/airport|wildflowers/);
            await tap('.generated-gallery-nav button:nth-child(2)');
            assert.match(await preview.textContent(),/wildflowers in a vase/);
            assert.doesNotMatch(await preview.textContent(),/本地补词/);
            await tap('.generated-gallery-nav button:first-child');
            await tap('.photo-quick .outline');
            const editorPrompt=page.locator('.image-editor [aria-label="英文生图提示词"]');
            assert.match(await editorPrompt.inputValue(),/car window/);
            await tap('.image-editor .image-prompt-fields summary');
            await editorPrompt.fill('rain on glass, one profile in reflection');
            await tap('.image-editor .image-more > summary');
            await page.getByText('保存画面与提示词',{exact:true}).tap();
            await page.getByText(/画面与提示词已保存/).waitFor();
            assert.equal(await page.evaluate(()=>fixture.requests.length),1);
            await page.reload();
            await tap('.launcher');
            await tap('[data-app=douyin]');
            await tap('.douyin-media-count');
            assert.match(await preview.textContent(),/rain on glass, one profile in reflection/);
            assert.equal(await page.evaluate(()=>fixture.requests.length),0);
        }
        await page.reload();
        await tap('.launcher');
        await tap('[data-app=settings]');
        await tap('[aria-label="上下文与记忆"]');
        const toggle=page.getByLabel('自动精简 Token',{exact:true});
        assert(await toggle.isChecked());
        await toggle.uncheck();
        await page.locator('.settings-save-status').filter({hasText:'已自动保存'}).waitFor();
        await page.reload();
        await tap('.launcher');
        await tap('[data-app=settings]');
        await tap('[aria-label="上下文与记忆"]');
        assert(!await toggle.isChecked());
        assert.deepEqual(errors, []);
        console.log(offline ? '离线版' : '按需版', '绑定角色、3 条动态、刷新、评论与点赞、隔离正文、切换聊天、删除、NPC 路透、自动请求、公开评论、X 隔离、六平台权限、提示词和抖音触控通过');
    } finally { await page.close(); }
}
(async () => {
    const browser = await chromium.launch({ channel: 'chrome' });
    try { for (const offline of [false, true]) await run(browser, offline); }
    finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
