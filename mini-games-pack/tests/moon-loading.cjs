// Exercise the public Selene playback protocol with a slow, offline source.
const { chromium } = require('playwright-core');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const root = join(__dirname, '../..');

async function run(browser, offline) {
    const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(5000);
    await page.route('**/*', route => {
        const path = decodeURIComponent(new URL(route.request().url()).pathname);
        if (path === '/') {
            let body = readFileSync(join(root,'test/browser.html'),'utf8').replace("this.id === 'tavern-pocket-host'",'true');
            if (!offline) body = body.replace('src="../dist/Selene手机.js"','type="module" src="/dist/index.js"');
            return route.fulfill({contentType:'text/html',body});
        }
        if (path.startsWith('/dist/')) return route.fulfill({path:join(root,path)});
        return route.fulfill({contentType:'text/javascript',body:'export {}'});
    });
    try {
        await page.clock.install();
        await page.goto('https://selene.test/');
        await page.evaluate(()=>{
            const song = {trackId:'slow',title:'Tears On My Piano',artist:'Charlie Puth'};
            const state = {protocolVersion:1,loaded:true,playing:false,loading:false,currentTime:0,duration:0};
            window.emit = patch => window.dispatchEvent(new CustomEvent('selene-music-playback-state',{detail:Object.assign(state,patch)}));
            window.calls = [];
            window.readySilently = () => Object.assign(state,{playing:true,loading:false,duration:183});
            window.__SELENE_MUSIC_PLAYER__ = {
                getPlaybackState:()=>state,
                getQueueState:()=>({ok:true,items:[{...song,trackRef:{kind:'queue'}}]}),
                playTrack(){ calls.push('select'); emit({...song,playing:false,loading:true,duration:0}); return {ok:true,accepted:true}; },
                pause(){calls.push('pause:'+state.trackId);emit({playing:false,loading:false});},
                play(){
                    calls.push('play');
                    if (window.blockPlay) throw new DOMException('Tap required','NotAllowedError');
                    emit({playing:true,duration:183});
                },seekTo(time){calls.push('seek:'+time);emit({currentTime:time});},previousTrack(){},nextTrack(){},togglePlayback(){},
            };
            emit({});
        });
        const tap = s => page.locator(s).first().tap();
        await tap('.launcher');
        await tap('[data-app=arcade]');
        await page.locator('.mg-l-card').filter({hasText:'月光琴阶'}).tap();
        const launch = async () => {
            await page.locator('#mkLibrary select').selectOption('1');
            await tap('[data-level="11"]');
            await tap('#mkStart');
            await page.clock.runFor(3200);
        };
        await launch();
        await page.clock.runFor(11000);
        assert(await page.locator('.mk-count').isVisible(), await page.locator('.mk-cover h2').textContent());
        assert(await page.locator('#mkPause').isDisabled());
        await page.evaluate(()=>emit({playing:true,loading:false,duration:183}));
        await page.clock.runFor(450);
        assert(await page.locator('#mkPause').isEnabled());
        assert.deepEqual(await page.evaluate(()=>calls),['select']);
        await tap('#mkPause');
        await tap('#mkReset');
        await page.evaluate(()=>emit({trackId:'old',title:'old',playing:false}));
        await launch();
        await tap('#mkCancelLoad');
        assert(await page.locator('#mkLibrary').isVisible());
        assert.equal(await page.evaluate(()=>calls.at(-1)),'pause:slow');
        await launch();
        await page.evaluate(()=>emit({trackId:'other',title:'other',duration:200,playing:true,loading:false}));
        await page.clock.runFor(500);
        assert(await page.locator('#mkLibrary').isVisible());
        assert(!await page.evaluate(()=>calls.includes('pause:other')));
        await launch();
        await page.clock.fastForward(65000);
        assert(await page.locator('#mkRetry').isVisible());
        assert.doesNotMatch(await page.locator('.mk-cover p').textContent(), /最长|连击/);
        await tap('#mkRetry');
        await page.clock.runFor(3400);
        assert.equal(await page.evaluate(()=>calls.at(-1)),'select');
        // The final playback event can be lost in a suspended WebView.
        await page.evaluate(()=>readySilently());
        await page.clock.runFor(1600);
        assert(await page.locator('#mkPause').isEnabled());
        // Restart a chapter, follow the current song, then practise silently.
        await tap('#mkPause');
        await page.evaluate(()=>emit({currentTime:24}));
        await tap('#mkRestart');
        await page.clock.runFor(3600);
        assert.deepEqual(await page.evaluate(()=>calls.slice(-2)),['seek:0','play']);
        assert(await page.locator('#mkPause').isEnabled());
        await tap('#mkPause');
        await tap('#mkReset');
        await page.evaluate(()=>emit({playing:true,currentTime:12}));
        await tap('#mkPlay');
        await page.clock.runFor(3500);
        await tap('#mkPause');
        await tap('#mkRestart');
        await page.clock.runFor(3600);
        assert.equal(await page.evaluate(()=>calls.at(-1)),'seek:0');
        assert(await page.locator('#mkPause').isEnabled());
        await tap('#mkPause');
        await tap('#mkReset');
        // playTrack was accepted but the player settled idle before metadata.
        await page.evaluate(()=>emit({trackId:'old',title:'old',playing:false}));
        await launch();
        await page.evaluate(()=>emit({loading:false,playing:false,duration:0}));
        await page.clock.runFor(2300);
        assert.deepEqual(await page.evaluate(()=>calls.slice(-2)),['select','play']);
        assert(await page.locator('#mkPause').isEnabled());
        await tap('#mkPause');
        await tap('#mkReset');
        // A blocked auto-start must retry on the very next user gesture.
        await page.evaluate(()=>emit({trackId:'old',title:'old',playing:false}));
        await launch();
        await page.evaluate(()=>{window.blockPlay=true;emit({loading:false,playing:false,duration:183});});
        await page.clock.runFor(1800);
        assert(await page.locator('#mkRetry').isVisible());
        assert.deepEqual(await page.evaluate(()=>calls.slice(-2)),['select','play']);
        await page.evaluate(()=>{window.blockPlay=false;});
        await tap('#mkRetry');
        assert.deepEqual(await page.evaluate(()=>calls.slice(-3)),['select','play','play']);
        await page.clock.runFor(400);
        assert(await page.locator('#mkPause').isEnabled());
        await tap('#mkPause');
        await tap('#mkReset');
        const before = await page.evaluate(()=>calls.length);
        await tap('#mkPractice');
        await page.clock.runFor(3200);
        await tap('.mk footer .active');
        assert.notEqual(await page.locator('#mkScore').innerText(),'0');
        await tap('#mkPause');
        await tap('#mkRestart');
        assert.equal(await page.locator('#mkScore').innerText(),'0');
        assert.equal(await page.locator('#mkCombo').innerText(),'0');
        assert.equal(await page.locator('#mkAccuracy').innerText(),'—');
        await page.clock.runFor(3300);
        assert(await page.locator('#mkPause').isEnabled());
        assert.equal(await page.evaluate(()=>calls.length),before);
        await tap('#mkPause');
        await tap('#mkReset');
        await page.evaluate(()=>emit({trackId:'short',playing:true,currentTime:0,duration:4}));
        await tap('#mkPlay');
        await page.clock.runFor(3200);
        await tap('.mk footer .active');
        await page.clock.runFor(4200);
        const result=page.locator('.mk-result');
        assert(await result.isVisible());
        assert.equal(await result.locator('strong').innerText(),await page.locator('#mkAccuracy').innerText());
        assert.match(await result.locator('small').innerText(),/PERFECT\s+0\s+GOOD\s+1\s+MISS\s+[1-9]/);
        if (process.env.SHOTS && !offline) await page.screenshot({path:'/tmp/mk76-result.png'});
        // A short completed chapter still unlocks the next one.
        await tap('#mkReset');
        await launch();
        await page.evaluate(()=>emit({playing:true,loading:false,currentTime:0,duration:4}));
        await page.clock.runFor(4600);
        assert.equal(await page.locator('.mk-cover h2').innerText(),'关卡完成');
        assert(await page.locator('#mkNext').isVisible());
        await tap('#mkReset');
        // At 112 BPM the first miss is at 0.89 s. Hit the second key, then
        // miss eight more. The hit and pause must not reset the counter.
        await tap('#mkPractice');
        await page.clock.runFor(4050);
        assert.equal(await page.locator('#mkMiss').innerText(),'MISS 1/10');
        await tap('.mk footer .active');
        const points=await page.locator('#mkScore').innerText();
        assert(Number(points)>0);
        await page.clock.runFor(4740);
        assert.equal(await page.locator('#mkMiss').innerText(),'MISS 9/10');
        await tap('#mkPause');
        await tap('#mkResume');
        assert.equal(await page.locator('#mkMiss').innerText(),'MISS 9/10');
        await page.clock.runFor(1300);
        assert.equal(await page.locator('.mk-cover h2').innerText(),'演奏失败');
        assert.equal(await page.locator('#mkScore').innerText(),points);
        assert.match(await result.locator('small').innerText(),/MISS\s+10$/);
        assert(await page.locator('#mkNext').isHidden());
        await tap('#mkRetry');
        assert.equal(await page.locator('#mkMiss').innerText(),'MISS 0/10');
        await page.clock.runFor(3300);
        await tap('#mkPause');
        await tap('#mkReset');
        await tap('#mkModes button:last-child');
        await tap('#mkDifficulty button:last-child');
        await page.evaluate(()=>emit({trackId:'external',playing:true,currentTime:0,duration:120}));
        const external=await page.evaluate(()=>calls.length);
        await tap('#mkPlay');
        await page.clock.runFor(14000);
        assert.equal(await page.locator('.mk-cover h2').innerText(),'演奏失败');
        assert.equal(await page.locator('#mkMiss').innerText(),'MISS 10/10');
        assert.equal(await page.evaluate(()=>calls.length),external);
        if (process.env.SHOTS && !offline) await page.screenshot({path:'/tmp/mk77/fail.png'});
        assert.deepEqual(errors,[]);
        console.log(offline?'离线版':'按需版','慢加载、自动补播、点按重试、自动开局、取消、切歌、超时、重开、累计漏键失败与通关通过');
    } finally { await page.close(); }
}
(async()=>{
    const browser=await chromium.launch({channel:'chrome'});
    try { for (const offline of [false,true]) await run(browser,offline); }
    finally { await browser.close(); }
})().catch(error=>{ console.error(error); process.exitCode=1; });
