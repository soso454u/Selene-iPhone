// SCENES_ONLY=1 node mini-games-pack/tests/phone.cjs after building.
// Local Chromium fixture only. This does not measure iOS GPU performance.
const assert = require('node:assert/strict');
module.exports = async function scenes({page,tap,wait,home,requests}) {
    const open = key => page.locator('[data-app="'+key+'"]').first().evaluate(el=>el.click());
    const farm = async () => { await open('farm'); await wait('#hmView'); };
    await page.evaluate(()=>{
        const get=HTMLCanvasElement.prototype.getContext, contexts=new Set();
        window.live=()=>[...contexts].filter(gl=>!gl.isContextLost()).length;
        window.draws=0;
        HTMLCanvasElement.prototype.getContext=function(type,...args) {
            if (type==='webgl2' && window.blockGL) return null;
            const gl=get.call(this,type,...args);
            if (type==='webgl2' && gl && !contexts.has(gl)) {
                contexts.add(gl);
                const draw=gl.drawElements;
                gl.drawElements=function(...params){window.draws++;return draw.apply(this,params);};
            }
            return gl;
        };
    });
    const check = async count => assert.equal(await page.evaluate(()=>live()),count);
    const retry = () => page.waitForResponse(r=>r.url().includes('cabbage-') && r.url().includes('retry=1'));
    const cycle = async selector => {
        await wait(selector);
        for (let i=0;i<2;i++) {
            await check(1);
            await tap('.nav [aria-label="最小化手机"]');
            await check(0);
            const retried=selector==='.hm-world' ? retry() : null;
            await tap('.launcher');
            await wait(selector);
            await retried;
        }
        await check(1);
        await page.waitForTimeout(850);
        const draws=await page.evaluate(()=>window.draws);
        assert(draws>0);
        if (selector.includes('dr-stage')) await tap('[data-dr=reset]');
        await page.waitForTimeout(350);
        assert.equal(await page.evaluate(()=>window.draws),draws);
        await page.locator(selector).evaluate(cv=>cv.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
        await page.locator(selector).waitFor({state:'detached'});
        await check(0);
    };

    await farm(); await tap('[data-close-modal]'); await tap('[data-modal-signin]');
    assert(!requests.some(p=>p.includes('/visual/')));
    await page.evaluate(()=>window.blockGL=true);
    await tap('#hmView'); await wait('#hmView:text("3D")'); await check(0);
    await page.evaluate(()=>window.blockGL=false);
    let release;
    const held=new Promise(resolve=>release=resolve);
    await page.route('**/ready/turf-*.webp',async route=>{await held;await route.fallback();},{times:1});
    const loading=page.waitForRequest('**/ready/turf-*.webp');
    await tap('#hmView'); await loading; await home(); release();
    await check(0);
    await page.evaluate(()=>{
        const key='selene_phone_homestead_v2',save=JSON.parse(localStorage.getItem(key));
        Object.assign(save.plots[0],{cropId:'cabbage',plantedAt:Date.now()-60000,growMs:1000,goldRolled:true,gold:false});
        localStorage.setItem(key,JSON.stringify(save));
    });
    let attempts=0;
    await page.route(/ready\/cabbage-.*\.webp/,route=>{
        attempts++;
        return route.fulfill({contentType:'image/webp',body:'invalid'});
    });
    await farm(); await check(0);
    const retried=retry();
    await tap('#hmView'); await wait('.hm-world'); await retried;
    assert.equal(attempts,2);
    await cycle('.hm-world');
    assert.equal(attempts,6);
    await wait('#hmView:text("3D")'); await home();
    await open('arcade'); await wait('.mg-l-card');
    await page.locator('.mg-l-card').filter({hasText:'恶魔轮盘'}).tap();
    await cycle('.dr-stage canvas[data-renderer=three]');
    await wait('.dr-stage canvas[data-renderer=canvas]');
    await home(); await check(0);
    assert.equal(requests.filter(p=>p.endsWith('/three-0.160.1.js')).length,1);
    console.log('通过：按需加载、延迟退出、纹理重试、最小化恢复、静止绘制、上下文丢失');
};
