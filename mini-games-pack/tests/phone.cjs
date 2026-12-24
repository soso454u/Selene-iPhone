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
        const path = decodeURIComponent(new URL(route.request().url()).pathname)
            .replace(/^\/gh\/soso454u\/Selene-iPhone@v[\d.]+\/dist\/games\/visual\//,'/dist/games/visual/');
        if(path==='/') {
            let html = readFileSync(join(root, 'test/browser.html'), 'utf8').replace("this.id === 'tavern-pocket-host'", 'true');
            html=html.replace('dynamic: false', 'dynamic: false, musicIsland:false');
            html=html.replace('顾砚卿推开办公室的门。','<think>隐藏内容</think><content>顾砚卿推开办公室的门。</content>');
            if(!standalone) html=html.replace('src="../dist/Selene手机.js"','type="module" src="/dist/index.js"');
            return route.fulfill({contentType:'text/html',body:html});
        }
        if(path.startsWith('/dist/games/')) requests.push(path);
        if(path.startsWith('/dist/') && existsSync(join(root,path))) return route.fulfill({path:join(root,path),headers:{'Access-Control-Allow-Origin':'*'}});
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
            localStorage.setItem('selene_phone_equipped_pet_v1',JSON.stringify({id:'pet-mochi'}));
            localStorage.setItem('selene_phone_drops_state_v1',JSON.stringify({boxes:2,pets:{'pet-dog-gif':1,'pet-mochi':1},unlockedParts:[]}));
        });
        await wait('.launcher'); await shot('launcher');
        const launcher = await page.locator('.launcher').boundingBox();
        assert.equal(launcher.width,56);
        await page.mouse.move(launcher.x+28,launcher.y+28); await page.mouse.down();
        await page.mouse.move(60,90,{steps:4}); await page.mouse.up();
        assert.equal(await page.locator('.launcher').isVisible(),true);
        assert(Math.abs((await page.locator('.launcher').boundingBox()).x-32)<1);
        await tap('.launcher'); await wait('.home-pages');
        assert.deepEqual(requests,[]);
        if (process.env.SCENES_ONLY) {
            await require('./visual-lifecycle.cjs')({page,tap,wait,home,requests});
            assert.deepEqual(errors,[]);
            return;
        }
        if (process.env.ROULETTE_ONLY) {
            await page.locator('[data-app=arcade]').first().evaluate(el=>el.click());
            await wait('.mg-l-card');
            assert(!requests.some(p=>p.includes('/visual/')));
            await require('./roulette.cjs')({page,standalone,tap,wait,shot,read});
            assert.deepEqual(errors,[]);
            return;
        }
        const panel = page.locator('.phone');
        const status = page.locator('.status');
        const bar = await status.boundingBox(), initial = await panel.boundingBox();
        await page.mouse.move(bar.x+45,bar.y+18); await page.mouse.down();
        await page.mouse.move(bar.x+47,bar.y+18); await page.mouse.up();
        assert.deepEqual(await panel.boundingBox(),initial);
        await page.mouse.down(); await page.mouse.move(bar.x+96,bar.y+18);
        assert((await panel.boundingBox()).x >= initial.x);
        await status.dispatchEvent('pointercancel',{pointerId:1}); await page.mouse.up();
        assert.deepEqual(await panel.boundingBox(),initial);
        await shot('start');
        await page.locator('.home-page-dot').nth(1).tap();
        await page.waitForTimeout(350);
        await shot('page2');
        const tile = page.locator('[data-board-page="1"] [data-tile]').first();
        await tile.hover(); await page.mouse.down();
        await wait('.home-edit-actions'); await page.mouse.up();
        await tap('.home-edit-control:last-child');
        await wait('.home-search');
        assert.equal(await page.locator('.home-editing,.home-edit-actions').count(),0);
        assert.equal(await page.locator('.home-page-dot[aria-current]').getAttribute('aria-label'),'转到第 2 页');
        await page.locator('.home-page-dot').first().tap();
        await page.waitForTimeout(350);
        await page.evaluate(()=>{
            const root = document.querySelector('#tavern-pocket-host').shadowRoot;
            root.querySelector('[data-app=farm]').click();
            root.querySelector('.home-indicator').click();
        });
        await wait('.home-pages');
        await app('arcade'); await wait('.mg-l-card');
        assert.equal(await read('homestead_v2'),null);
        assert.equal(await page.locator('.mg-l-card').count(),17);
        assert(!requests.some(r=>r.includes('subway-runner') || r.includes('moon-keys') || r.includes('demon-roulette')));
        await shot('lobby');
        await require('./roulette.cjs')({page,standalone,tap,wait,shot,read});
        const actions = [['#srStartBtn'],['#dtStartBtn','#dtPauseBtn'],['#bsStartBtn','#bsDashBtn','#bsPauseBtn'],['#rdGoBtn','#rdPauseBtn'],['#ttStartBtn','#ttPauseBtn'],['#ddUpBed','#ddPauseBtn'],
            ['#pcHelpOk','.pc-front.ready','#pcSpeedBtn','#pcRestartBtn'],['#m3Canvas','#m3ShuffleBtn'],['#jgCanvas','ArrowDown','#jgReset'],
            ['ArrowLeft','ArrowRight','#m2ResetBtn'],['#suCanvas','Space','#suReset'],['.tm-tile:not(.blocked)','#tmUndoBtn','#tmReset'],
            ['ArrowUp','#skRight','#skReset'],['ArrowLeft','#ttCanvas','#ttDrop','#ttPauseBtn','#ttRestartBtn'],['#pmLeft','#pmPause','#pmPause','#pmReset'],['#mkPractice']];
        for (const [i,steps] of actions.entries()) {
            const card = page.locator('.mg-l-card').nth(i);
            const name = await card.locator('.mg-l-card-name').innerText();
            console.log('检查',name);
            await card.tap(); await wait('#mgBody > *');
            if (steps.includes('#m2ResetBtn')) {
                assert.equal(await page.locator('#mgBody .mg-dpad').count(),0);
                const board=await page.locator('#m2Canvas').boundingBox();
                const x=board.x+board.width/2, y=board.y+board.height/2;
                for(const dx of [-55,55]) {
                    await page.mouse.move(x,y); await page.mouse.down();
                    await page.mouse.move(x+dx,y,{steps:4}); await page.mouse.up();
                }
                assert(await page.locator('#m2UndoBtn').isEnabled());
                await shot('2048'); await tap('#m2UndoBtn');
            }
            for (const step of steps) {
                if(/^[.#]/.test(step)) await tap(step); else await page.keyboard.press(step);
            }
            if (steps.includes('#mkPractice')) {
                const note = page.locator('.mk-note[data-next]');
                const key = async () => page.keyboard.press('dfjk'[Number(await note.getAttribute('data-lane'))]);
                await wait('.mk-count');
                assert.equal(await page.locator('.mk-roll').isVisible(),false);
                await wait('#mkPause:enabled');
                // Free play accepts the first dark key immediately, before the guide.
                const box = await note.boundingBox();
                await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
                await key();
                assert.equal(await page.locator('#mkCombo').innerText(),'2');
                await tap('#mkPause'); await tap('#mkResume');
                const board = await page.locator('.mk-board').boundingBox();
                const wrong = (Number(await note.getAttribute('data-lane'))+2)%4;
                await page.touchscreen.tap(board.x+board.width*(wrong+.5)/4,board.y+board.height-16);
                assert.equal(await page.locator('#mkLives,#mkSound').count(),0);
                await tap('#mkPause'); await tap('#mkReset');
                await page.evaluate(() => {
                    const state = window.songState = {protocolVersion:1, trackId:'demo', loaded:true, title:'测试曲', artist:'Selene', duration:180, playing:true, currentTime:0};
                    window.emitSong = patch => window.dispatchEvent(new CustomEvent('selene-music-playback-state',{detail:Object.assign(state,patch)}));
                    window.calls = [];
                    window.__SELENE_MUSIC_PLAYER__ = {
                        // The countdown refreshes the snapshot before the first note.
                        // Keep it on the same clock as the delayed progress event below.
                        getPlaybackState:()=>window.startedAt == null ? state :
                            {...state,currentTime:(performance.now()-startedAt)/1000},
                        play(){calls.push('play'); emitSong({playing:true});},
                        pause(){calls.push('pause'); emitSong({playing:false});},
                        seekTo(){},togglePlayback(){},previousTrack(){},nextTrack(){},
                        async getBeatMap({trackId}) {
                            calls.push(trackId);
                            return {ok:true, protocolVersion:1,trackId,beats:Array.from({length:90},(_,i)=>.1+i*.5),confidence:.95};
                        },
                    };
                    emitSong({});
                });
                await wait('#mkTap');
                assert.equal(await page.locator('#mkTempo b').innerText(),'自动拍点');
                // Searching a level must not start or interrupt the current song.
                await page.evaluate(()=>{
                    __SELENE_MUSIC_PLAYER__.searchMusic = async query => {
                        window.stageQuery = query;
                        return {ok:true,items:[{title:'稻香',artist:'周杰伦',trackRef:{kind:'search'}}]};
                    };
                });
                await tap('[data-level="0"]'); await wait('#mkStart');
                assert.equal(await page.evaluate(()=>stageQuery),'稻香 周杰伦');
                await tap('#mkReset');
                await shot('keys');
                await page.evaluate(()=>{ window.startedAt = performance.now(); emitSong({currentTime:0}); });
                await tap('#mkPlay'); await wait('#mkPause:enabled');
                // Simulate a stale progress event and a congested mobile frame.
                await page.evaluate(async ()=>{
                    const frame = () => new Promise(requestAnimationFrame);
                    await frame();
                    emitSong({currentTime:(performance.now()-startedAt)/1000-.22});
                    delete window.startedAt;
                    await frame();
                    const end = performance.now()+540;
                    while (performance.now()<end) {}
                    await frame();
                    await frame();
                });
                assert(await page.locator('#mkPause').isEnabled());
                assert.equal(await page.locator('#mkLives,#mkSound').count(),0);
                await wait('.mk-note[data-lit]');
                const pad = page.locator('.mk footer span.active');
                assert.equal(await pad.innerText(),'DFJK'[Number(await note.getAttribute('data-lane'))]);
                await pad.tap();
                assert.equal(await page.locator('#mkCombo').innerText(),'1');
                await tap('#mkPause');
                assert.deepEqual(await page.evaluate(()=>calls),['demo']);
                await page.locator('#mkTap').evaluate(button=>{
                    for(let n=0;n<4;n++) {
                        emitSong({currentTime:n*.5});
                        button.dispatchEvent(new PointerEvent('pointerdown',{button:0}));
                    }
                });
                assert.equal(await page.locator('#mkTempo b').innerText(),'120 BPM');
                await tap('#mkResume'); await page.evaluate(()=>emitSong({currentTime:30})); await wait('#mkResume');
                await tap('#mkResume'); await page.evaluate(()=>emitSong({trackId:'next',playing:false,currentTime:0}));
                await wait('#mkPlay'); await tap('#mkPlay'); await wait('#mkPause:enabled');
                await tap('.nav [aria-label="最小化手机"]'); await tap('.launcher'); await wait('#mkResume');
                assert.deepEqual(await page.evaluate(()=>calls),['demo','next','play','pause']);
                await tap('#mkResume'); await shot('playing');
            }
            if (i===0) {
                await shot('runner');
                assert.equal((await read('equipped_pet_v1')).id,'pet-mochi');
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
        assert.deepEqual(await page.evaluate(()=>calls),['demo','next','play','pause','play','pause']);
        assert((await read('minigames_records_v1'))['moon-keys'].bestCombo >= 2);
        await page.evaluate(()=>{
            emitSong({playing:true,trackId:'slow', currentTime:0});
            __SELENE_MUSIC_PLAYER__.getBeatMap = () => new Promise(resolve=>window.finishAnalysis=resolve);
        });
        await page.locator('.mg-l-card').filter({hasText:'月光琴阶'}).tap(); await tap('#mkPlay'); await wait('#mkPause:enabled');
        assert.match(await page.locator('.mk-track b').innerText(),/BPM/);
        const laneBefore = await page.locator('.mk-note[data-next]').getAttribute('data-lane');
        await page.evaluate(()=>finishAnalysis({ok:true,protocolVersion:1,trackId:'slow',confidence:1,
            beats:Array.from({length:50},(_,i)=>.2+.48*i)}));
        await wait('.mk-track b:text("自动拍点")');
        assert.equal(await page.locator('.mk-note[data-next]').getAttribute('data-lane'),laneBefore);
        await tap('#mkPause'); assert.equal(await page.locator('#mkTempo b').innerText(),'自动拍点');
        await page.evaluate(()=>{
            __SELENE_MUSIC_PLAYER__.play = () => new Promise(resolve=>window.finishPlay=()=>{emitSong({playing:true});resolve()});
            emitSong({playing:false});
        });
        await tap('#mkResume'); await tap('.nav [aria-label="返回大厅"]'); await wait('.mg-l-card');
        await page.evaluate(()=>finishPlay());
        await page.waitForFunction(()=>!songState.playing);
        assert.equal(await page.evaluate(()=>calls.length),7);
        // Changing source within one track must invalidate the old analysis, even
        // when it resolves after the replacement returned a low-confidence map.
        await page.evaluate(()=>{
            window.analyses = [];
            window.sourceEvent = actualSource => window.dispatchEvent(new CustomEvent('selene-music-playback-options-state',
                {detail:{protocolVersion:1,trackId:'reload',actualSource}}));
            __SELENE_MUSIC_PLAYER__.getBeatMap = () => new Promise(resolve=>analyses.push(resolve));
            emitSong({trackId:'reload',playing:false,loading:true,duration:0});
        });
        await page.locator('.mg-l-card').filter({hasText:'月光琴阶'}).tap(); await wait('#mkPlay:disabled');
        assert.equal(await page.evaluate(()=>analyses.length),0);
        await page.evaluate(()=>{
            emitSong({playing:true,loading:false,duration:12});
            sourceEvent(''); sourceEvent('新音源'); sourceEvent('新音源');
            const map = {ok:true,protocolVersion:1,trackId:'reload',confidence:1,beats:[0,1,2,3]};
            analyses[1]({...map,confidence:.45}); analyses[0](map);
            window.testMap = map;
        });
        await wait('#mkTap:text("请手动跟拍")');
        assert.match(await page.locator('#mkTempo b').innerText(),/BPM/);
        assert.equal(await page.evaluate(()=>analyses.length),2);
        await page.evaluate(()=>{
            window.__SELENE_MUSIC_PLAYER__ = {...__SELENE_MUSIC_PLAYER__};
            emitSong({}); analyses[2]({...testMap,beats:[0,1,2,13]});
        });
        await wait('#mkTap:text("请手动跟拍")');
        assert.equal(await page.evaluate(()=>analyses.length),3);
        await page.evaluate(()=>{sourceEvent('已确认'); analyses[3]({...testMap,beats:[2,3,4,5]});});
        await wait('#mkTempo b:text("自动拍点")');
        await tap('#mkPlay');
        await page.locator('.mk-board').dispatchEvent('pointerdown',{button:0});
        assert.equal(await page.locator('#mkScore').innerText(),'0');
        await tap('.nav [aria-label="返回大厅"]'); await wait('.mg-l-card');
        await home(); await app('farm'); await wait('#hmStage'); await tap('[data-close-modal]'); await tap('[data-modal-signin]'); await shot('farm');
        const farm = await read('homestead_v2');
        assert.equal(await page.locator('.hm-world').count(),0);
        await tap('#hmView'); await wait('.hm-world');
        await tap('#hmView');
        assert.equal(await page.locator('.hm-world').count(),0);
        assert.deepEqual((await read('homestead_v2')).plots,farm.plots);
        const background = await page.locator('#hmStage').evaluate(el=>getComputedStyle(el).backgroundImage);
        assert.match(background,standalone ? /data:image\/jpeg/ : /farm-watercolor\.jpeg/);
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
        await app('nameplates'); await tap('[data-equip="doll-debut"]');
        assert.equal((await read('user_equipped_badge_v1')).id,'doll-debut');
        await tap('[data-equip="merge-512"]'); await shot('plates');
        assert.equal((await read('user_equipped_badge_v1')).id,'merge-512'); await home();
        await app('blindbox'); await tap('#bbBuyBoxBtn');
        assert.equal((await read('homestead_v2')).coins, farm.coins-150);
        await tap('#bbCrackBtn'); assert.equal((await read('drops_state_v1')).boxes,3);
        await tap('[data-bbtab=pets]'); await tap('[data-equip-pet="pet-dog-gif"]'); await shot('pets');
        assert.equal((await read('equipped_pet_v1')).id,'pet-dog-gif'); await home();
        // A loaded <img> can still be a blank block if page padding consumes its content box.
        const checkPet = async selector => {
            await wait(selector);
            const style = await page.locator(selector).evaluate(async img => {
                await img.decode();
                const css = getComputedStyle(img);
                return [img.naturalWidth > 0, img.naturalHeight > 0, css.padding, css.backgroundImage];
            });
            assert.deepEqual(style,[true,true,'0px','none'],selector);
        };
        await app('buddy'); await tap('[data-buddy-toggle]');
        await checkPet('.scene .fb-pet.companion'); await shot('buddy');
        const buddy = page.locator('.fb-root');
        const pet = await page.locator('.fb-pet').elementHandle();
        const rect = await buddy.boundingBox();
        await page.mouse.move(rect.x+24,rect.y+24); await page.mouse.down();
        await page.mouse.move(30,30,{steps:3}); await page.mouse.up();
        assert(await pet.evaluate(el=>el.isConnected));
        const cfg = await read('floating_buddy_v1');
        assert.deepEqual([cfg.rx,cfg.ry],[0,0]);
        const origin = await buddy.boundingBox();
        await page.mouse.move(origin.x+20,origin.y+20); await page.mouse.down();
        await page.mouse.move(origin.x+54,origin.y+45);
        assert(Math.abs((await buddy.boundingBox()).x-origin.x-34)<1);
        await buddy.dispatchEvent('pointercancel',{pointerId:1}); await page.mouse.up();
        assert.deepEqual(await buddy.boundingBox(),origin);
        assert.deepEqual(await read('floating_buddy_v1'),cfg);
        assert.equal(await page.locator('.fb-heart').count(),0);
        await tap('[data-buddy-mode]');
        assert.equal(await page.locator('.fb-pet').count(),0);
        await tap('[data-buddy-mode]'); await checkPet('.scene .fb-pet.solo');
        await tap('[data-buddy-mode]'); await checkPet('.scene .fb-pet.companion');
        await home(); await checkPet('.selene-buddy .fb-pet.companion'); await shot('home');
        assert.equal(await page.locator('.fb-root').count(),1);
        assert.deepEqual(await buddy.evaluate(el=>[el.offsetLeft,el.offsetTop]),[8,44]);
        await page.reload(); await tap('.launcher'); await wait('.selene-buddy .fb-avatar');
        await checkPet('.selene-buddy .fb-pet.companion');
        assert.deepEqual(await read('saved_avatars_v1'),wardrobe);
        assert.equal((await read('minigames_records_v1')).legacy.bestScore,100);
        assert.equal((await read('equipped_pet_v1')).id,'pet-dog-gif');
        assert.equal(await page.evaluate(()=>!!window.MG_GAMES || !!document.querySelector('head #dtx-style')),false);
        assert.equal((await read('homestead_v2')).coins, farm.coins-150);
        assert.equal((await read('user_equipped_badge_v1')).id, 'merge-512');
        await app('arcade'); await wait('.mg-l-card');
        assert.equal(await page.locator('.fb-root').count(),0);
        await home();
        const custom = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
        await page.evaluate(bg=>{
            const key='selene_phone_homestead_v2';
            const saved=JSON.parse(localStorage.getItem(key));
            localStorage.setItem(key,JSON.stringify({...saved,level:9,harvestTotal:1234,bag:{cabbage:37}}));
            localStorage.setItem('selene_phone_homestead_bg_v1',bg);
        },custom);
        await app('farm'); await wait('#hmStage');
        assert.equal(await page.locator('#hmLv').innerText(),'9');
        assert((await page.locator('#hmStage').evaluate(el=>getComputedStyle(el).backgroundImage)).includes(custom));
        await home();
        const saved=await read('homestead_v2');
        assert.deepEqual([saved.level,saved.harvestTotal,saved.bag.cabbage,saved.coins],[9,1234,37,farm.coins-150]);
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
    const browser=await chromium.launch({channel:'chrome',args:process.env.SCENES_ONLY?['--enable-unsafe-swiftshader']:[]});
    try { await run(browser,false); if (!process.env.SCENES_ONLY) await run(browser,true); } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
