// Runs inside phone.cjs's disposable SillyTavern fixture, in both distributions.
const assert = require('node:assert/strict');
module.exports = async function roulette({page,standalone,tap,wait,shot,read}) {
    const action = key => tap('[data-dr="'+key+'"]');
    const launch = async () => {
        await page.locator('.mg-l-card').filter({hasText:'恶魔轮盘'}).tap();
        await wait('[data-dr=start]');
    };
    const back = async () => {await tap('.nav [aria-label="返回大厅"]'); await wait('.mg-l-card');};
    await page.evaluate(fallback=>{
        const get=HTMLCanvasElement.prototype.getContext;
        if (fallback) HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type==='webgl2'?null:get.call(this,type,...args);
        };
        const original=window.fetch;
        window.turns=[];
        window.fetch=async(url, options)=>{
            if (!String(url).endsWith('/chat-completions/generate')) return original(url,options);
            turns.push(JSON.parse(options.body).messages);
            if (window.hold) await new Promise(resolve=>window.finishTurn=resolve);
            return Response.json({choices:[{message:{content:JSON.stringify({choice:window.choice??0,line:'这次，换我了。<img>'})}}]});
        };
        window.restoreFixture=()=>{window.fetch=original;HTMLCanvasElement.prototype.getContext=get;};
    },standalone);
    await launch();
    const canvas=page.locator('.dr-stage canvas');
    assert.equal(await canvas.getAttribute('data-renderer'),standalone?'canvas':'three');
    await shot('roulette-'+standalone);
    const b=await canvas.boundingBox();
    await page.mouse.move(b.x+b.width/2,b.y+b.height/2); await page.mouse.down();
    await page.mouse.move(b.x+b.width*.8,b.y+b.height*.7,{steps:5}); await page.mouse.up();
    await page.mouse.wheel(0,-50); await action('reset');
    await action('count6'); await action('start'); await action('seat5');
    assert.equal(await page.locator('.dr-seat').count(),6);
    assert.match(await page.locator('[data-dr=other]').innerText(),/雾蓝/);
    await shot('roulette-six-'+standalone);
    // Select the near-right crystal from the reset camera, not the HTML seat.
    const area=await canvas.boundingBox();
    const radius=standalone?Math.min(area.width*.43,area.height*.53)*.72:area.height*.375;
    const x=area.x+area.width/2+radius*Math.sin(Math.PI/3);
    const y=area.y+area.height*(standalone?.59:.65)+(standalone?radius*.5*Math.sin(.53):0);
    await page.touchscreen.tap(x,y);
    await wait('[data-dr=seat1].active');
    await action('help'); await wait('.dr-sheet h3'); await action('close');
    await action('menu'); await action('leave'); await action('count2');
    // Deterministic private inspection, double damage and a full local game.
    await page.locator('[data-dr=start]').evaluate(btn=>{
        const old=Math.random;
        const seq=[.35,0,0,.99,.99,.99,.3,.65,0,0,0];
        try { Math.random=()=>seq.shift()??.5; btn.click(); } finally { Math.random=old; }
    });
    await action('item-glass'); await action('use'); await wait('.dr-check');
    await action('item-knife'); await action('use'); await action('other');
    assert.match(await page.locator('.dr-feed').innerText(),/−2/);
    assert.equal(await page.locator('.dr-check').count(),0);
    for(let i=0;i<4;i++) {
        await page.locator('.dr-result,[data-dr=other]').first().waitFor({timeout:16000});
        if(await page.locator('.dr-result').count()) break;
        await action('other');
    }
    await wait('.dr-result'); await back();
    assert.equal((await read('minigames_records_v1'))['demon-roulette'].games,1);
    assert.equal(await page.evaluate(()=>turns.length),0);
    await launch(); await action('char'); await action('start'); await action('other');
    await wait('.dr-feed q'); await shot('roulette-char-'+standalone);
    assert.match(await page.locator('.dr-feed q').innerText(),/换我了。<img>/);
    assert.equal(await page.locator('.dr-feed img').count(),0);
    const sent=await page.evaluate(()=>turns[0][1].content);
    assert.match(sent,/顾砚卿/); assert.match(sent,/说话克制/); assert.match(sent,/推开办公室/);
    assert.doesNotMatch(sent,/隐藏内容|chamber|seatToken|custom_url|apiKey/);
    await action('log'); await action('close');
    await page.evaluate(()=>window.choice=10000);
    await action('other'); await wait('.dr header span:text("本地接管")');
    await action('menu'); await action('leave'); await action('start');
    await page.evaluate(()=>{window.hold=true;window.choice=0;});
    await action('other'); await wait('[data-dr=auto]');
    await tap('.nav [aria-label="最小化手机"]'); await tap('.launcher'); await wait('.dr-sheet h3');
    await page.evaluate(()=>finishTurn());
    await tap('.dr-sheet [data-dr=auto]'); await wait('.dr header span:text("本地接管")');
    assert.equal(await page.locator('.dr-feed q').count(),0);
    await back();
    await page.evaluate(()=>restoreFixture());
    console.log('通过：恶魔轮盘、六席、道具、结算、Char 决策、非法回复与暂停回收');
};
