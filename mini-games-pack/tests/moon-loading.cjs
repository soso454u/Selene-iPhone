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
                play(){calls.push('play');},seekTo(){calls.push('seek');},previousTrack(){},nextTrack(){},togglePlayback(){},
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
        assert.deepEqual(errors,[]);
        console.log(offline?'离线版':'按需版','慢加载、自动开局、取消、切歌与超时通过');
    } finally { await page.close(); }
}
(async()=>{
    const browser=await chromium.launch({channel:'chrome'});
    try { for (const offline of [false,true]) await run(browser,offline); }
    finally { await browser.close(); }
})().catch(error=>{ console.error(error); process.exitCode=1; });
