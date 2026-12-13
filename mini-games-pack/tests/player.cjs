// SELENE_PLAYER_DIR points to an unpacked Selene player. Use a fresh, offline browser context per entry.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const {readFileSync, existsSync} = require('node:fs');
const {join, resolve} = require('node:path');
const root = resolve(__dirname,'../..');
assert(process.env.SELENE_PLAYER_DIR, '请设置 SELENE_PLAYER_DIR 指向播放器解压目录');
const player = resolve(process.env.SELENE_PLAYER_DIR);
const jquery = process.env.SELENE_JQUERY || require.resolve('jquery');
const version = JSON.parse(readFileSync(join(player,'manifest.json'))).version;

function sample(beats, seconds = 20) {
    const rate = 24000, buffer = Buffer.alloc(44 + seconds*rate*2);
    buffer.write('RIFF'); buffer.writeUInt32LE(buffer.length-8,4); buffer.write('WAVEfmt ',8);
    buffer.writeUInt32LE(16,16); buffer.writeUInt16LE(1,20); buffer.writeUInt16LE(1,22);
    buffer.writeUInt32LE(rate,24); buffer.writeUInt32LE(rate*2,28); buffer.writeUInt16LE(2,32);
    buffer.writeUInt16LE(16,34); buffer.write('data',36); buffer.writeUInt32LE(buffer.length-44,40);
    for (const time of beats) for (let i=0; i<rate*.075; i++) {
        const pulse = 24000*Math.sin(2*Math.PI*i*96/rate)*Math.exp(-100*i/rate);
        buffer.writeInt16LE(Math.round(pulse),44+2*(Math.round(time*rate)+i));
    }
    return buffer;
}
const times = Array.from({length:36},(_,i)=>.63+i*.5);
const variable = [.623];
for(let i=0;i<38;i++) variable.push(variable[i] + (i===20 ? 2.4 : .7-.015*Math.min(i,40-i)));
const audio = { intro:sample(times), silent:sample([]), tempo:sample(variable,25) };

async function run(browser, entry) {
    const page = await browser.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true});
    page.setDefaultTimeout(6000);
    const errors = [], analysis = [];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*', async route=> {
        const req=route.request(), url=new URL(req.url()), path=decodeURIComponent(url.pathname);
        if(url.origin!=='https://selene.test')return route.abort();
        if(path==='/') {
            const html=readFileSync(join(root,'test/browser.html'),'utf8')
                .replace("this.id === 'tavern-pocket-host'",'true')
                .replace('src="../dist/Selene手机.js"','type="module" src="/dist/index.js"')
                .replace('window.fetch = async', 'const nativeFetch = window.fetch.bind(window); window.fetch = async')
                .replace('const path = String(url);', 'if(!options?.body) return nativeFetch(url, options); const path = String(url);')
                .replace('<main>','<div id="extensions_settings"></div><main>');
            return route.fulfill({contentType:'text/html',body:html});
        }
        if (path.startsWith('/scripts/')) return route.fulfill({contentType:'text/javascript',body:'export {}'});
        const file = path.startsWith('/dist/') ? join(root,path) : join(player,path);
        if (existsSync(file)) return route.fulfill({path:file});
        const name = path.slice(1,-4), buf = audio[name];
        if (path.endsWith('.wav') && buf) {
            const range=req.headers().range;
            if (!range) analysis.push(name);
            const start=range ? Number(range.slice(6).split('-')[0]) : 0;
            const headers={'accept-ranges':'bytes','cache-control':'no-store'};
            if(range) headers['content-range']=`bytes ${start}-${buf.length-1}/${buf.length}`;
            return route.fulfill({status:range?206:200,contentType:'audio/wav',headers,body:buf.subarray(start)});
        }
        return route.fulfill({status:204});
    });
    const first = s=>page.locator(s).first();
    const tap = s=>first(s).tap();
    const wait = s=>first(s).waitFor({state:'visible'});
    const state = ()=>page.evaluate(()=>api.getPlaybackState());
    const select = async index=>{
        assert(await page.evaluate(i=>api.playPlaylist('qa',{startIndex:i}).ok,index));
        await page.waitForFunction(id=>{const s=api.getPlaybackState();return s.trackId===id&&s.playing},Object.keys(audio)[index]);
    };
    try {
        await page.goto('https://selene.test/');
        await page.addScriptTag({path:jquery});
        await page.evaluate(async ({entry,ids})=>{
            const songs=ids.map(id=>{const url=location.origin+'/'+id+'.wav';return {id,source:'direct',title:id,artist:'Selene QA',customAudio:url,audio:url}});
            songs.push({...songs[0],id:'stage',title:'稻香',artist:'周杰伦'});
            localStorage.setItem('safe-music-player-v1',JSON.stringify({playlists:[{id:'qa',name:'测试',songs}],floatingLyrics:false}));
            await import('/'+entry);
        },{entry,ids:Object.keys(audio)});
        await page.waitForFunction(()=>window.__SELENE_MUSIC_PLAYER__?.getBeatMap);
        await page.evaluate(()=>{window.api=window.__SELENE_MUSIC_PLAYER__;api.setVisible(false)});
        await select(0);
        await tap('.launcher'); await tap('[data-app=music]'); await wait('.player-mini');
        assert.match(await first('.player-mini').innerText(),/intro/);
        await tap('.home-indicator'); await tap('[data-app=arcade]'); await wait('.mg-l-card');
        assert.deepEqual(analysis,[]);
        await page.locator('.mg-l-card').filter({hasText:'月光琴阶'}).tap();
        await wait('#mkTempo'); await wait('#mkTempo b:text("自动拍点")');
        assert.deepEqual(analysis,['intro']);
        await tap('.camera'); await wait('.music-card');
        assert.match(await first('.music-card').innerText(),/intro/);
        await tap('.music-card .music-play'); await page.waitForFunction(()=>!api.getPlaybackState().playing);
        await tap('.camera'); await tap('#mkPlay'); await wait('#mkPause:enabled');
        assert((await state()).playing);
        await tap('#mkPause'); await page.waitForFunction(()=>!api.getPlaybackState().playing);
        await tap('#mkResume'); await wait('#mkPause:enabled');
        await page.evaluate(()=>api.seekTo(8)); await wait('#mkResume');
        await tap('#mkResume'); await wait('#mkPause:enabled');
        await select(1); await wait('#mkPlay'); await wait('#mkTap');
        await wait('#mkTap:not(:text("分析中"))');
        assert.match(await first('#mkTempo b').innerText(),/BPM/);
        await select(2); await wait('#mkTempo b:text("自动拍点")');
        await page.evaluate(()=>{document.getElementById('selene-main-music-media').playbackRate=1.5;api.seekTo(2)});
        await page.waitForFunction(()=>api.getPlaybackState().playbackRate===1.5 && api.getPlaybackState().playing && api.getPlaybackState().currentTime>=2 && !document.getElementById('selene-main-music-media').seeking);
        await tap('#mkPlay'); await wait('#mkPause:enabled');
        const result=await first('.mk').evaluate(async game=>{
            const api=window.__SELENE_MUSIC_PLAYER__;
            const {beats}=await api.getBeatMap({trackId:api.getPlaybackState().trackId});
            const roll=game.querySelector('.mk-roll');
            const now=()=>api.getPlaybackState().currentTime;
            const samples=[];
            // The game skips beats too close to the start. Locate the first key near
            // the key face, then use the independent media clock for all six taps.
            const first=game.querySelector('[data-next]');
            const centerOf=note=>(note.getBoundingClientRect().top+note.getBoundingClientRect().height/2-roll.closest('.mk-board').getBoundingClientRect().top)/roll.closest('.mk-board').getBoundingClientRect().height;
            const keyCenter=centerOf(game.querySelector('footer span'));
            const deadline=now()+4;
            while(centerOf(first)<keyCenter-.03 && now()<deadline && api.getPlaybackState().playing) await new Promise(requestAnimationFrame);
            const time=now();
            const start=beats.reduce((best,t,i)=>Math.abs(t-time)<Math.abs(beats[best]-time)?i:best,0);
            for(const beat of beats.slice(start,start+6)) {
                while(now()<beat && api.getPlaybackState().playing)await new Promise(requestAnimationFrame);
                const note=game.querySelector('[data-next]');
                const center=centerOf(note);
                samples.push({beat,time:now(),center,keyCenter});
                note.dispatchEvent(new PointerEvent('pointerdown',{button:0,bubbles:true}));
            }
            return {samples,score:game.querySelector('#mkScore').innerText,combo:game.querySelector('#mkCombo').innerText};
        });
        console.log(entry,version,JSON.stringify(result));
        assert.equal(result.combo,'6');
        assert(result.samples.every(s=>Math.abs(s.center-s.keyCenter)<.04 && Math.abs(s.time-s.beat)<.12));
        assert.equal(result.score,'900');
        await tap('.nav [aria-label="返回大厅"]'); await wait('.mg-l-card');
        assert((await state()).playing);
        assert.deepEqual(analysis,['intro','silent','tempo']);
        // A queue fixture uses synthetic pulses, no search provider or real song required.
        await page.locator('.mg-l-card').filter({hasText:'月光琴阶'}).tap();
        await wait('#mkLevels');
        assert.equal(await page.locator('#mkLibrary option').count(),16);
        await first('#mkLibrary select').selectOption('11');
        await wait('[data-level="119"]');
        await first('#mkLibrary select').selectOption('12');
        await wait('[data-level="120"]:has-text("Magnetic")');
        await wait('[data-level="129"]:has-text("Whiplash")');
        for (const [id,last] of [[13,'ATTITUDE'],[14,'한 페이지가 될 수 있게'],[15,'JUMP']]) {
            await first('#mkLibrary select').selectOption(String(id));
            await wait(`[data-level="${id*10+9}"]:has-text("${last}")`);
        }
        await first('#mkLibrary select').selectOption('0');
        await tap('[data-level="0"]'); await wait('#mkStart');
        assert.equal((await state()).trackId,'tempo');
        await tap('#mkStart'); await wait('.mk-count');
        assert.equal((await state()).trackId,'tempo');
        await wait('#mkPause:enabled');
        assert.equal((await state()).trackId,'stage');
        assert.equal(await first('.mk-sheet').evaluate(el=>el.getAnimations().length),1);
        const lane = await first('.mk-note[data-next]').getAttribute('data-lane');
        await wait('.mk-note[data-lit]');
        const board = await first('.mk-board').boundingBox();
        await page.touchscreen.tap(board.x+board.width*(Number(lane)+.5)/4,board.y+board.height*.94);
        assert.equal(await first('#mkCombo').innerText(),'1');
        // Free mode accepts the first visible row before it reaches the key face.
        const kept=await first('#mkScore').innerText();
        await page.waitForFunction(()=>api.getPlaybackState().currentTime>4,null,{timeout:10000});
        assert(await first('#mkPause').isEnabled());
        assert.equal(await first('#mkCombo').innerText(),'0');
        assert.equal(await first('#mkScore').innerText(),kept);
        await first('#mkRetry').waitFor({state:'visible',timeout:17000});
        assert.equal(await first('.mk-cover h2').innerText(),'演奏失败');
        assert.equal(await first('#mkMiss').innerText(),'MISS 10/10');
        assert.equal(await first('#mkScore').innerText(),kept);
        assert(await first('#mkNext').isHidden());
        await page.waitForFunction(()=>!api.getPlaybackState().playing);
        // A failed chapter releases its own playback before a retry.
        // Restore a non-zero position explicitly to exercise both seek races.
        await page.evaluate(()=>api.playPlaylist('qa',{startIndex:3}));
        await page.waitForFunction(()=>{const s=api.getPlaybackState();return s.trackId==='stage' && s.playing && !s.loading});
        await page.evaluate(()=>api.seekTo(6));
        await page.waitForFunction(()=>{const s=api.getPlaybackState();return s.currentTime>=5 && s.currentTime<9});
        await page.evaluate(()=>api.pause());
        await page.waitForFunction(()=>!api.getPlaybackState().playing);
        // One WebView restores the old position after the first seek. The
        // other accepts the command but reports the change asynchronously.
        await page.evaluate(ignoreFirst=>{
            const seek = api.seekTo;
            window.seeks = 0;
            api.seekTo = seconds=>{
                if (++window.seeks === 1) {
                    if (!ignoreFirst) setTimeout(()=>seek(seconds),210);
                    return api.getPlaybackState();
                }
                return seek(seconds);
            };
        },entry==='index.js');
        await tap('#mkRetry'); await wait('#mkPause:enabled');
        const seeks = await page.evaluate(()=>window.seeks);
        assert(entry==='index.js' ? seeks===2 : seeks>=1 && seeks<=2,'rewind calls: '+seeks);
        assert.equal((await state()).trackId,'stage');
        assert((await state()).currentTime < 1);
        assert.equal(await first('.mk-note[data-next]').getAttribute('data-lane'),lane);
        assert.equal(await first('#mkScore').innerText(),'0');
        await tap('.nav [aria-label="返回大厅"]'); await wait('.mg-l-card');
        await page.waitForFunction(()=>!api.getPlaybackState().playing);
        assert.deepEqual(errors,[]);
        console.log(entry,'音乐 App、灵动岛、自动对拍、暂停/恢复、切歌、静音回退、1.5 倍速、退出通过');
    } catch (e) {
        console.error(entry,errors,analysis,await state().catch(()=>null),await first('.mk').innerText({timeout:300}).catch(()=>''));
        await page.screenshot({path:'/tmp/selene-beat-error.png'});
        throw e;
    } finally { await page.close(); }
}
(async()=>{
    const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']});
    try {for (const entry of ['index.js','selene-script.js']) await run(browser,entry)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
