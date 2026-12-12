// Local Selene fixture in a disposable context. No requests reach a live tavern.
const { chromium } = require('playwright-core');
const { readFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const root = join(__dirname, '../..');
async function run(browser, standalone) {
    const page = await browser.newPage({viewport:standalone ? {width:320,height:568} : {width:360,height:640},hasTouch:true,isMobile:true});
    page.setDefaultTimeout(4000);
    const errors = [], requests = [];
    page.on('console', msg => { if (msg.type()==='error') { console.log(msg.text().slice(0,300)); errors.push(msg.text()); } });
    page.on('pageerror', e => { errors.push(e.message); console.error(e.stack); });
    await page.route('**/*', route => {
        const path = decodeURIComponent(new URL(route.request().url()).pathname);
        if(path==='/') {
            let html = readFileSync(join(root, 'test/browser.html'), 'utf8').replace("this.id === 'tavern-pocket-host'", 'true');
            if(!standalone) html=html.replace('src="../dist/Selene手机.js"','type="module" src="/dist/index.js"');
            return route.fulfill({contentType:'text/html',body:html});
        }
        if(path.startsWith('/dist/games/')) requests.push(path);
        if(path.startsWith('/dist/') && existsSync(join(root,path))) return route.fulfill({path:join(root,path)});
        if(['/scripts/personas.js','/scripts/world-info.js','/scripts/extensions/regex/engine.js'].includes(path)) return route.fulfill({contentType:'text/javascript',body:'export {}'});
        errors.push(path);
        return route.abort();
    });
    const tap = sel => page.locator(sel).first().tap();
    const wait = sel => page.locator(sel).first().waitFor({state:'visible'});
    const app = key => tap(`.home-pages [data-app="${key}"]`);
    const home = async () => { await tap('.home-indicator'); await wait('.home-pages'); };
    const read = key => page.evaluate(k=>JSON.parse(localStorage.getItem('selene_phone_'+k)),key);
    const shot = async name => { if(process.env.SHOTS) { await page.waitForTimeout(420); await page.screenshot({path:'/tmp/selene-'+name+'.png'}); } };
    try {
        await page.goto('https://selene.test/');
        await page.evaluate(()=>{
            localStorage.setItem('selene_phone_minigames_records_v1',JSON.stringify({merge2048:{maxTile:512},legacy:{bestScore:100},sokoban:{level:2,cleared:1,clearedIds:[0]},_boxPity:14}));
            localStorage.setItem('selene_phone_drops_state_v1',JSON.stringify({boxes:2,pets:{'pet-dog-gif':1},unlockedParts:[]}));
        });
        await tap('.launcher'); await wait('.home-pages');
        assert.deepEqual(requests,[]);
        await page.evaluate(()=>{
            const root = document.querySelector('#tavern-pocket-host').shadowRoot;
            root.querySelector('[data-app=farm]').click();
            root.querySelector('.home-indicator').click();
        });
        await wait('.home-pages');
        await app('arcade'); await wait('.mg-l-card');
        assert.equal(await read('homestead_v2'),null);
        assert.equal(await page.locator('.mg-l-card').count(),15);
        assert(!requests.some(r=>r.includes('subway-runner')));
        await shot('lobby');
        const actions = [['#srStartBtn'],['#dtStartBtn','#dtPauseBtn'],['#bsStartBtn','#bsDashBtn','#bsPauseBtn'],['#rdGoBtn','#rdPauseBtn'],['#ttStartBtn','#ttPauseBtn'],['#ddUpBed','#ddPauseBtn'],
            ['#pcHelpOk','.pc-front.ready','#pcSpeedBtn','#pcRestartBtn'],['#m3Canvas','#m3ShuffleBtn'],['#jgCanvas','ArrowDown','#jgReset'],
            ['#m2Left','ArrowRight','#m2ResetBtn'],['#suCanvas','Space','#suReset'],['.tm-tile:not(.blocked)','#tmUndoBtn','#tmReset'],
            ['ArrowUp','#skRight','#skReset'],['ArrowLeft','#ttCanvas','#ttDrop','#ttPauseBtn','#ttRestartBtn'],['#pmLeft','#pmPause','#pmPause','#pmReset']];
        for (const [i,steps] of actions.entries()) {
            const card = page.locator('.mg-l-card').nth(i);
            const name = await card.locator('.mg-l-card-name').innerText();
            console.log('检查',name);
            await card.tap(); await wait('#mgBody > *');
            for (const step of steps) {
                if(/^[.#]/.test(step)) await tap(step); else await page.keyboard.press(step);
            }
            if (i===0) {
                await shot('runner');
                await tap('.nav [aria-label=奇迹盲盒]'); await wait('#mgCloseDrops');
                await wait('.selene-games[data-paused]');
                await page.locator('#mgBadgeOverlay .mg-modal').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished.then(()=>true))));
                assert.equal(await page.locator('#mgBadgeOverlay .mg-modal').evaluate(el=>getComputedStyle(el).opacity),'1');
                await tap('#mgCloseDrops'); await tap('.ac-pause-veil button');
                await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
                const score=await page.locator('#srScore').innerText();
                await page.waitForTimeout(200); assert.equal(await page.locator('#srScore').innerText(),score);
                await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});
                await tap('.ac-pause-veil button');
                await tap('.nav [aria-label="最小化手机"]'); await tap('.launcher'); await wait('.ac-pause-veil button');
            }
            await tap('.nav [aria-label="返回大厅"]'); await wait('.mg-l-card');
        }
        await home(); await app('farm'); await wait('#hmStage'); await tap('[data-close-modal]'); await tap('[data-modal-signin]'); await shot('farm');
        const farm = await read('homestead_v2');
        await tap('.hm-sbtn[data-open=kitchen]'); await wait('.ki-order'); await shot('kitchen');
        await tap('.nav [aria-label="萌宠农场"]'); await wait('#hmStage');
        assert.equal((await read('homestead_v2')).coins,farm.coins);
        await home(); await app('atelier'); await tap('#amSaveNewBtn'); await shot('atelier');
        const wardrobe = await read('saved_avatars_v1'); assert.equal(wardrobe.length,1);
        await tap('#amPlayBtn'); await wait('#skRight');
        for (const key of ['Left','Up','Down','Right','Right','Up']) await page.keyboard.press('Arrow'+key);
        await wait('#skNext'); await home();
        assert.equal((await read('minigames_records_v1')).sokoban.cleared,2);
        assert.equal((await read('drops_state_v1')).boxes,3);
        await app('nameplates'); await tap('[data-equip="merge-512"]'); await shot('plates');
        assert.equal((await read('user_equipped_badge_v1')).id,'merge-512'); await home();
        await app('blindbox'); await tap('#bbBuyBoxBtn');
        assert.equal((await read('homestead_v2')).coins, farm.coins-150);
        await tap('#bbCrackBtn'); assert.equal((await read('drops_state_v1')).boxes,3);
        await tap('[data-bbtab=pets]'); await tap('[data-equip-pet="pet-dog-gif"]'); await shot('pets');
        assert.equal((await read('equipped_pet_v1')).id,'pet-dog-gif'); await home();
        await app('buddy'); await tap('[data-buddy-toggle]'); await wait('.fb-pet'); await shot('buddy'); await home();
        await wait('.selene-buddy .fb-pet'); await shot('home');
        assert.equal(await page.locator('.fb-root').count(),1);
        await page.reload(); await tap('.launcher'); await wait('.selene-buddy .fb-avatar');
        assert.deepEqual(await read('saved_avatars_v1'),wardrobe);
        assert.equal((await read('minigames_records_v1')).legacy.bestScore,100);
        assert.equal((await read('equipped_pet_v1')).id,'pet-dog-gif');
        assert.equal(await page.evaluate(()=>!!window.MG_GAMES || !!document.querySelector('head #dtx-style')),false);
        assert.equal((await read('homestead_v2')).coins, farm.coins-150);
        assert.equal((await read('user_equipped_badge_v1')).id, 'merge-512');
        await app('arcade'); await wait('.mg-l-card');
        assert.equal(await page.locator('.fb-root').count(),0);
        await home();
        await page.evaluate(()=>localStorage.setItem('selene_phone_homestead_v2','{"coins":1234}'));
        await app('farm'); await wait('.mount p');
        assert.match(await page.locator('.mount p').first().innerText(),/已保留原数据/);
        assert.deepEqual(await read('homestead_v2'),{coins:1234});
        await page.evaluate(()=>fixture.unload());
        assert.equal(await page.locator('#tavern-pocket-host').count(),0);
        assert.deepEqual(errors,[]);
        console.log(standalone?'离线版通过':'按需版通过',requests.length);
    } catch(e) { await page.screenshot({path:'/tmp/selene-error.png'}); throw e; }
    finally { await page.close(); }
}
(async()=>{
    const browser=await chromium.launch({channel:'chrome'});
    try { await run(browser,false); await run(browser,true); } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
