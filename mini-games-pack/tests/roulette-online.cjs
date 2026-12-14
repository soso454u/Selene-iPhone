// Two isolated browser contexts against a real server. This is not a claim
// of testing two physical devices; public-device acceptance remains separate.
const { chromium } = require('playwright-core');
const { once } = require('node:events');
const { readFileSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const { createHttpServer } = require('../../demon-roulette/server.cjs');
const { RoomService } = require('../../demon-roulette/service.cjs');

(async () => {
    const root = join(__dirname, '../..');
    const { JsonRoomStore } = require('../../demon-roulette/store.cjs');
    const path = join(require('node:fs').mkdtempSync(join(require('node:os').tmpdir(),'selene-browser-')), 'rooms.json');
    const options = { accessToken:'browser-access' };
    let service = new RoomService({store:new JsonRoomStore(path)});
    let server = createHttpServer(service, options);
    server.listen(0, '127.0.0.1');await once(server, 'listening');
    const serverUrl = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
        args: ['--disable-features=LocalNetworkAccessChecks'] });
    const contexts = await Promise.all([browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })]);
    async function install(page, name) {
        await page.evaluate(async ({ name, serverUrl }) => {
            const install = (await import('/dist/games/demon-roulette.js')).default;
            const style = css => { const node = document.createElement('style'); node.textContent = css; document.head.append(node); };
            install({ window, document, performance, localStorage, Image, CustomEvent, ResizeObserver, FileReader,
                requestAnimationFrame: requestAnimationFrame.bind(window), cancelAnimationFrame: cancelAnimationFrame.bind(window),
                setTimeout: setTimeout.bind(window), clearTimeout: clearTimeout.bind(window), setInterval: setInterval.bind(window), clearInterval: clearInterval.bind(window), addStyle: style });
            window.rouletteChar = () => ({ cards: [{name:'星客'+name,key:'private-key-'+name}], valid: () => true, avatar: '', cancel() {}, async choose(actor,turn) {
                window.modelCalls++;
                window.modelInput={actor,turn};
                return {choice:0,line:'轮到我了',want:'private-memory'};
            } });
            window.modelCalls = 0;
            window.game = window.MG_GAMES['demon-roulette'].create({ container: document.querySelector('#mount'), getRecord: () => ({}), onSaveRecord() {} });
            document.querySelector('[data-dr="mode-online"]').click();
            if(!document.querySelector('.dr-server'))return;
            document.querySelector('.dr-server').value = serverUrl;
            document.querySelector('.dr-access').value = 'browser-access';
            document.querySelector('.dr-player-name').value = name;
        }, { name, serverUrl });
    }
    async function pageFor(context, name) {
        const page = await context.newPage();
        page.setDefaultTimeout(10000);
        await page.route(serverUrl+'/**', route => {
            const path = new URL(route.request().url()).pathname;
            if (path === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><meta name="viewport" content="width=device-width"><body><div id="mount"></div><script type="module" src="/dist/games/demon-roulette.js"></script>' });
            if (path.startsWith('/dist/') && existsSync(join(root, path))) return route.fulfill({ path: join(root, path) });
            return route.continue();
        });
        await page.goto(serverUrl+'/');
        await install(page, name);
        return page;
    }
    try {
        const host = await pageFor(contexts[0], '设备甲');
        await host.locator('[data-dr="online-create"]').click();
        await host.locator('.dr-online-status.online').waitFor();
        const invite = await host.locator('.dr-online-status b').innerText();
        const guest = await pageFor(contexts[1], '设备乙');
        await guest.locator('.dr-invite').fill(invite);
        await guest.locator('[data-dr="online-join"]').click();
        await guest.locator('.dr-online-status.online').waitFor();
        await host.locator('.dr-online-roster').getByText('设备乙').waitFor();
        assert.equal(await host.locator('.dr-online-seat').count(), 2);
        assert.equal(await guest.locator('.dr-online-seat').count(), 2);
        assert.equal(await host.locator('.dr-online-roster').getByText(/Char|NPC/).count(), 0);

        assert(await host.locator('[data-dr="online-start"]').isDisabled());
        await guest.locator('[data-dr="online-ready"]').click();
        await host.locator('[data-dr="online-start"]').click();
        await host.locator('.dr-seals').waitFor();await guest.locator('.dr-seals').waitFor();
        await host.locator('[data-dr="other"]').click();
        await guest.locator('[data-dr="other"]').waitFor();
        await guest.locator('[data-dr="other"]').click();
        await host.locator('[data-dr="other"]').waitFor();

        const room = Array.from(service.rooms.values())[0];
        const ids = room.game.state.players.map(player => player.id);
        room.game.player(ids[0]).items.glass = 1;
        room.game.state.shotgun.chamber = ['blank', 'live'];
        service.changed(room);
        await host.locator('[data-dr="item-glass"]:enabled').waitFor();
        await host.locator('[data-dr="item-glass"]').click();await host.locator('[data-dr="use"]').click();
        await host.locator('.dr-check').waitFor();
        assert.equal(await guest.locator('.dr-check').count(), 0);
        assert.match(await host.locator('.dr-check').innerText(), /空印/);

        const fallback=guest.waitForResponse(r=>r.url().includes('/state?seatId=')&&r.status()===200);
        for(const ws of server.realtime.wss.clients)if(ws.sessions.has(ids[1]))ws.terminate();
        const snapshot=await (await fallback).json();
        assert.equal(snapshot.you.currentShell,null);
        assert.equal(snapshot.revision,room.game.state.revision);
        await guest.getByText(/HTTP 已同步/).waitFor();
        await guest.locator('.dr-online-status').waitFor({state:'detached'});
        for (const ws of server.realtime.wss.clients) if (ws.sessions.has(ids[1])) ws.close(4001, '测试手动恢复');
        await host.locator('.dr-seats').getByText(/离线 · 真人/).waitFor();
        const revision = room.game.state.revision;
        await guest.reload();
        await install(guest, '设备乙');
        await guest.locator('[data-dr="online-resume"]').click();
        await guest.locator('.dr-seals').waitFor();
        assert.equal(room.game.state.revision, revision);
        await host.waitForFunction(()=>!document.querySelector('.dr-seats').textContent.includes('离线'));
        assert.equal(room.credentials.get(ids[1]).connected,true);
        assert.equal(await guest.evaluate(() => modelCalls), 0);
        assert(!await guest.evaluate(()=>JSON.stringify(localStorage).includes('browser-access')));
        await guest.locator('[data-dr="log"]').click();
        await guest.locator('.dr-sheet').getByText(/使用窥镜/).waitFor();
        await guest.locator('[data-dr="close"]').click();
        // Replace both the listener and RoomService, preserving only the disk snapshot.
        const port=server.address().port;
        server.realtime.close();
        await new Promise(resolve=>server.close(resolve));
        await service.store.flush();
        service=new RoomService({store:new JsonRoomStore(path)});
        await service.init();
        server=createHttpServer(service,options);
        server.listen(port,'127.0.0.1');await once(server,'listening');
        await host.locator('[data-dr="other"]:enabled').waitFor();
        const restored=service.room(invite);
        assert.equal(restored.game.state.revision,revision);
        assert.equal(restored.game.state.currentSeatId,ids[0]);
        assert.equal(restored.game.state.shotgun.chamber.length,2);
        await host.locator('.dr-check').waitFor();
        assert.equal(await guest.locator('.dr-check').count(),0);
        for(let i=0;i<60&&restored.game.state.phase==='playing';i++){
            const before=restored.game.state.revision;
            const actor=restored.game.state.currentSeatId===ids[0]?host:guest;
            await actor.locator('[data-dr="other"]').click();
            await host.waitForFunction(()=>!document.querySelector('.dr-check'));
            await (actor===host?guest:host).locator('[data-dr="other"],.dr-result').first().waitFor();
            assert.equal(restored.game.state.revision,before+1);
        }
        const winner=restored.game.player(restored.game.state.winnerSeatId).name;
        for(const page of [host,guest]){
            await page.locator('.dr-result').waitFor();
            assert.equal(await page.locator('.dr-result').innerText(),winner+' 获胜');
            assert.equal(await page.evaluate(()=>modelCalls),0);
        }
        for(const page of [host,guest]){
            await page.locator('[data-dr="leave"]').click();
            await page.locator('[data-dr="online-forget"]').click();
            await page.locator('[data-dr="online-forget-confirm"]').click();
        }
        await host.locator('[data-dr="online-create"]').click();
        await host.locator('.dr-online-status.online').waitFor();
        const next=await host.locator('.dr-online-status b').innerText();
        await guest.locator('.dr-invite').fill(next);
        await guest.locator('[data-dr="online-join"]').click();
        await guest.locator('.dr-online-status.online').waitFor();
        async function add(page,kind,count){
            await page.locator('[data-dr="online-add"]').click();
            await page.locator('.dr-online-kind').selectOption(kind);
            await page.locator('[data-dr="online-add-save"]').click();
            await page.locator('.dr-sheet').waitFor({state:'hidden'});
            await host.locator('.dr-online-seat').nth(count-1).waitFor();
        }
        await add(guest,'npc',3);
        await guest.locator('[data-dr="remove-2"]').click();
        await host.locator('.dr-online-seat').nth(2).waitFor({state:'detached'});
        await add(host,'char',3);
        await add(guest,'char',4);
        await add(host,'npc',5);
        await guest.locator('[data-dr="online-ready"]').click();
        await host.locator('[data-dr="online-start"]').click();
        await host.locator('[data-dr="other"]').click();
        await guest.locator('[data-dr="other"]').click();
        for(const page of [host,guest]){
            await page.waitForFunction(()=>window.modelCalls===1);
            const {actor,turn}=await page.evaluate(()=>modelInput);
            assert.equal(actor.id,turn.你);
            assert.equal(actor.seatToken,undefined);
            assert.equal(actor.key,'private-key-'+(page===host?'设备甲':'设备乙'));
        }
        const mixed=service.room(next);
        await host.waitForFunction(()=>document.querySelector('.dr-feed')?.textContent.includes('夜鸦'));
        assert(!JSON.stringify(service.exportRooms()).includes('private-'));
        assert.equal(mixed.game.state.players.length,5);
        console.log('通过：HTTP 回退、移除托管席、双端独立模拟 Char 与本地 NPC 同桌');
        await host.screenshot({ path: '/tmp/selene-online-host.png' });
        await guest.screenshot({ path: '/tmp/selene-online-guest.png' });
        console.log('通过：两个独立浏览器上下文、纯真人邀请码房间、双向行动、准备、查验隔离、刷新及重启恢复、同步结算');
    } finally {
        await Promise.all(contexts.map(context => context.close()));
        await browser.close();server.realtime.close();await new Promise(resolve => server.close(resolve));
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
