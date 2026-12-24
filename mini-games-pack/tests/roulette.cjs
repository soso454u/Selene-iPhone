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
    if (!standalone) await wait('.dr-stage canvas[data-renderer=three]');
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
    // Select the near-right chair from the reset camera, not the HTML seat.
    const area=await canvas.boundingBox();
    const radius=standalone?Math.min(area.width*.43,area.height*.53)*.72:area.height*.592;
    const x=area.x+area.width/2+radius*Math.sin(Math.PI/3);
    const y=area.y+area.height*(standalone?.59:.525)+(standalone?radius*.5*Math.sin(.53):0);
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
    // Two distinct cards, a model NPC, a second human and a local observer.
    // The invited non-member never receives the current chat's story.
    await page.evaluate(()=>{
        const st=fixture.context;
        st.characters.push({avatar:'an.png',name:'安云',description:'喜欢捉迷藏，怕高。'});
        st.getThumbnailUrl=()=> 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><circle cx="10" cy="10" r="10" fill="teal"/></svg>');
        window.hold=false; window.turns=[]; window.choice=0;
    });
    await launch(); await action('count6'); await action('char');
    async function arrange(i,kind) {
        await action('edit'+i);
        await page.locator('.dr-kind').selectOption(kind);
        if(kind==='smart-npc') await page.locator('.dr-sheet textarea').fill('只想跟紫藤较劲');
        if(kind==='char') await page.locator('.dr-card').selectOption('1');
        await action('save'+i);
    }
    await arrange(2,'char'); await arrange(3,'smart-npc'); await arrange(4,'human');
    assert.equal(await page.locator('.dr-lineup img').count(),2);
    await shot('roulette-party-'+standalone);
    await action('start');
    assert.doesNotMatch(await page.locator('.dr-seals').innerText(),/蚀印|空印/);
    await action('say'); await page.locator('.dr-intent').selectOption('offer');
    await page.locator('.dr-sheet input').fill('要合作吗？'); await action('ready');
    await action('seat5');
    await action('other');
    await page.locator('.dr-sheet.pass h3').waitFor({timeout:12500});
    const prompts=await page.evaluate(()=>turns.map(x=>JSON.parse(x[1].content)));
    assert.equal(prompts.length,3);
    assert.match(JSON.stringify(prompts[0].桌游.个人视角),/要合作吗/);
    assert.match(prompts[0].设定,/说话克制/); assert.match(prompts[1].设定,/捉迷藏/);
    assert.match(prompts[2].设定,/紫藤较劲/);
    assert.equal(prompts[1].近期正文,undefined); assert.equal(prompts[2].近期正文,undefined);
    assert(!JSON.stringify(prompts[2]).includes('说话克制'));
    assert.deepEqual(prompts.map(p=>p.桌游.你),['s1','s2','s3']);
    for (const {桌游:turn} of prompts) {
        assert.equal(turn.私有查验,'未知');
        assert.equal(turn.蚀印,undefined); assert.equal(turn.空印,undefined);
        assert(Number.isInteger(turn.剩余));
    }
    await action('close'); await wait('[data-dr=other]');
    assert.match(await page.locator('.dr header').innerText(),/玩家5/);
    await action('menu'); await action('leave'); await action('solo'); await action('count2');
    await arrange(1,'human');
    await page.locator('[data-dr=start]').evaluate(btn=>{
        const old=Math.random;
        const seq=[.35,0,0,.99,.99,.99,0,.65,0,0];
        try {Math.random=()=>seq.shift()??.5; btn.click();} finally {Math.random=old;}
    });
    await action('item-glass'); await action('use'); await wait('.dr-check');
    assert.equal(await page.locator('[data-dr=say]').count(),0);
    await action('log');
    assert.doesNotMatch(await page.locator('.dr-sheet').innerText(),/蚀印|空印|仅你可见/);
    await action('close'); await action('other'); await wait('.dr-sheet.pass h3');
    assert.equal(await page.locator('.dr-check').count(),0);
    await action('close'); await wait('[data-dr=other]'); await action('other');
    await wait('.dr-sheet.pass h3'); await action('close');
    assert.match(await page.locator('.dr header').innerText(),/你 行动/);
    await back();
    await page.evaluate(()=>{fixture.context.characters.pop(); delete fixture.context.getThumbnailUrl;});
    await page.evaluate(()=>restoreFixture());
    console.log('通过：恶魔轮盘、六席、道具、结算、Char 决策、非法回复与暂停回收');
};
