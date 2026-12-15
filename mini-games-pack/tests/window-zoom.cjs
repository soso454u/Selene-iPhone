// Disposable tavern, both bundles. No real character data or servers.
const {chromium}=require('playwright-core');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const assert=require('node:assert/strict');
const root=join(__dirname,'../..');

async function run(browser,offline){
    const portrait={width:390,height:844};
    const page=await browser.newPage({viewport:portrait,hasTouch:true,isMobile:true});
    page.setDefaultTimeout(10000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',route=>{
        const path=decodeURIComponent(new URL(route.request().url()).pathname);
        if(path==='/'){
            let body=readFileSync(join(root,'test/browser.html'),'utf8').replace("this.id === 'tavern-pocket-host'",'true')
                .replace('dynamic: false','dynamic: false, scale:80');
            if(!offline)body=body.replace('src="../dist/Selene手机.js"','type="module" src="/dist/index.js"');
            return route.fulfill({contentType:'text/html',body});
        }
        if(path.startsWith('/dist/'))return route.fulfill({path:join(root,path)});
        if(path.startsWith('/scripts/'))return route.fulfill({contentType:'text/javascript',body:'export {}'});
        return route.abort();
    });
    const tap=s=>page.locator(s).first().tap();
    const panel=page.locator('.phone'), zoom=page.locator('.window-zoom');
    const check=page.getByRole('checkbox',{name:'显示一键放大按钮'});
    const waitSize=({width,height})=>page.waitForFunction(([w,h])=>{
        const b=document.querySelector('#tavern-pocket-host').shadowRoot.querySelector('.phone').getBoundingClientRect();
        return Math.abs(b.width-w)+Math.abs(b.height-h)<1;
    },[width,height]);
    try{
        await page.goto('https://selene.test/');
        await tap('.launcher');
        await page.locator('.home-pages').waitFor();
        const original=await panel.boundingBox();
        await zoom.tap();await waitSize(portrait);
        await zoom.tap();assert.deepEqual(await panel.boundingBox(),original);
        await tap('[data-app=arcade]');
        await page.locator('.mg-l-card').filter({hasText:'恶魔轮盘'}).tap();
        await tap('[data-dr=count6]');await tap('[data-dr=start]');await tap('[data-dr=seat5]');
        const target=page.locator('[data-dr=other]');
        const label=await target.innerText();
        const canvas=await page.locator('.dr-stage canvas').elementHandle();
        const initial=await canvas.boundingBox();
        await zoom.tap();await waitSize(portrait);
        assert((await canvas.boundingBox()).width>initial.width);
        assert(await page.locator('.nav').isHidden());
        await page.setViewportSize({width:844,height:390});await waitSize({width:844,height:390});
        await page.setViewportSize(portrait);await waitSize(portrait);
        assert.equal(await target.innerText(),label);
        await zoom.tap();assert.deepEqual(await panel.boundingBox(),original);
        assert(await canvas.evaluate(c=>c.isConnected));
        await tap('[data-dr=seat1]');assert.notEqual(await target.innerText(),label);
        await tap('.home-indicator');await tap('[data-app=settings]');await tap('[aria-label=外观]');
        await zoom.tap();await check.uncheck();await zoom.waitFor({state:'hidden'});
        assert.deepEqual(await panel.boundingBox(),original);
        await page.reload();await tap('.launcher');await tap('[data-app=settings]');await tap('[aria-label=外观]');
        assert(!await check.isChecked());assert(!await zoom.isVisible());
        await check.check();await zoom.waitFor();
        assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(storageKey)).scale),80);
        assert.deepEqual(errors,[]);
        console.log(offline?'离线版':'按需版','放大、原局横竖屏、还原、触控与设置持久化通过');
    }finally{await page.close();}
}
(async()=>{
    const browser=await chromium.launch({channel:'chrome'});
    try{for(const offline of [false,true])await run(browser,offline);}
    finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
