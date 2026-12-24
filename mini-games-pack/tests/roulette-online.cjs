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
    const lobbyTest=process.argv.includes('--lobby');
    const publicTest=lobbyTest||process.argv.includes('--public');
    let official,officialUrl='',clock=Date.now();
    if(publicTest){
        const key=path+'.key',cert=path+'.crt';
        require('node:child_process').execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-subj','/CN=127.0.0.1','-days','1'],{stdio:'ignore'});
        official=createHttpServer(new RoomService(),{tls:{key:readFileSync(key),cert:readFileSync(cert)},guestKey:require('node:crypto').randomBytes(32).toString('hex'),
            accessToken:'admin-only-test',heartbeatMs:250,now:()=>clock});
        official.listen(0,'127.0.0.1');await once(official,'listening');
        officialUrl='https://127.0.0.1:'+official.address().port;
    }
    const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true,
        args: ['--disable-features=LocalNetworkAccessChecks'] });
    const contexts = await Promise.all(Array.from({length:publicTest?4:2},()=>browser.newContext({
        viewport:{width:390,height:844},hasTouch:true,isMobile:true,ignoreHTTPSErrors:publicTest
    })));
    async function install(page, name) {
        await page.evaluate(async ({ name }) => {
            const install = (await import('/dist/games/demon-roulette.js')).default;
            const style = css => { const node = document.createElement('style'); node.textContent = css; document.head.append(node); };
            install({ window, document, performance, localStorage, Image, CustomEvent, ResizeObserver, FileReader,
                requestAnimationFrame: requestAnimationFrame.bind(window), cancelAnimationFrame: cancelAnimationFrame.bind(window),
                setTimeout: setTimeout.bind(window), clearTimeout: clearTimeout.bind(window), setInterval: setInterval.bind(window), clearInterval: clearInterval.bind(window), addStyle: style });
            window.loadVisual = id => import('/dist/games/visual/'+id+'.js');
            window.rouletteChar = () => ({ cards: [{name:'星客'+name,key:'private-key-'+name}], valid: () => true, avatar: '', cancel() {}, async choose(actor,turn) {
                window.modelCalls++;
                window.modelInput={actor,turn};
                return {choice:0,line:'轮到我了',want:'private-memory'};
            } });
            window.modelCalls = 0;
            window.game = window.MG_GAMES['demon-roulette'].create({ container: document.querySelector('#mount'), getRecord: () => ({}), onSaveRecord() {} });
            document.querySelector('[data-dr="mode-online"]').click();
        }, { name });
        if(!publicTest&&await page.locator('[data-dr="server-official"].active').count()){
            await page.getByText(/官方服务尚未开放/).waitFor();
            await page.locator('[data-dr="server-custom"]').click();
        }
        if(await page.locator('[data-dr="online-create"]').count()){
            if(!publicTest){
                await page.locator('.dr-server').fill(serverUrl);
                await page.locator('.dr-access').fill('browser-access');
            }
            if(name)await page.locator('.dr-player-name').fill(name);
        }
    }
    async function pageFor(context, name) {
        const page = await context.newPage();
        page.setDefaultTimeout(10000);
        await page.route('**/demon-roulette/official.json',route=>route.fulfill({json:{url:officialUrl},headers:{'Access-Control-Allow-Origin':'*'}}));
        // Serve all synthetic tavern pages from local files. No traffic to their hosts.
        const site=publicTest?[serverUrl,'https://tavern.example.org:9443','https://23.94.194.240','https://qq.soso123.xyz'][contexts.indexOf(context)]:serverUrl;
        await page.route(site+'/**', route => {
            const path = new URL(route.request().url()).pathname;
            if (path === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><meta name="viewport" content="width=device-width"><body><div id="mount"></div><script type="module" src="/dist/games/demon-roulette.js"></script>' });
            if (path.startsWith('/dist/') && existsSync(join(root, path))) return route.fulfill({ path: join(root, path) });
            return site===serverUrl?route.continue():route.abort();
        });
        const legacy=lobbyTest&&context===contexts[0];
        if(legacy){
            await page.addInitScript(()=>{delete AbortSignal.timeout;});
            await page.route('**/demon-roulette/official.json',route=>route.abort(),{times:1});
            await page.route(officialUrl+'/health',route=>route.fulfill({
                status:503,headers:{'Access-Control-Allow-Origin':site},json:{}
            }),{times:1});
        }
        await page.goto(site+'/');
        await install(page, name);
        if(legacy){
            const retry=page.locator('[data-dr="server-retry"]');
            await page.getByText(/官方目录加载失败/).waitFor();
            await retry.click();
            await page.getByText(/健康检查失败（HTTP 503）/).waitFor();
            await retry.click();
            await page.getByText(/在线 \d+ 人/).waitFor();
            assert(!await retry.isVisible());
        }
        return page;
    }
    try {
        if(lobbyTest){
            const [host,peer,other,privateHost]=await Promise.all(contexts.map(c=>pageFor(c)));
            const rooms=official.roomService.rooms;
            const errors=[];
            for(const p of [host,peer,other,privateHost])p.on('pageerror',e=>errors.push(e.message));
            const btn=(p,key)=>p.locator('[data-dr="'+key+'"]');
            const click=(p,key)=>btn(p,key).click();
            const name=host.locator('.dr-player-name');
            const initial=await name.inputValue();
            assert(initial.length>=3&&/^[一-龥]+$/.test(initial));
            await host.reload();await install(host);
            await name.waitFor();assert.equal(await name.inputValue(),initial);
            await name.fill('星夜旅人');
            await click(host,'mode-local');await click(host,'mode-online');
            assert.equal(await name.inputValue(),'星夜旅人');
            await click(privateHost,'online-create');
            await privateHost.locator('.dr-online-status.online').waitFor();
            assert.equal([...rooms.values()][0].public,false);
            await click(host,'quick');
            await host.getByText('暂时没有可加入的房间',{exact:true}).first().waitFor();
            assert.equal(rooms.size,1);
            await click(host,'create-public');
            await host.locator('.dr-online-status.online').waitFor();
            const code=await host.locator('.dr-online-status b').innerText();
            const room=rooms.get(code);assert(room.public);
            const counts=new Map([[peer,0],[other,0]]);
            for(const page of counts.keys()) {
                page.on('request',r=>{if(r.url().includes('/v1/rooms/public?'))counts.set(page,counts.get(page)+1);});
                await click(page,'hall');
                await page.locator('.dr-hall-list section').waitFor();
            }
            const hide=value=>peer.evaluate(v=>{
                Object.defineProperty(document,'hidden',{configurable:true,value:v});
                document.dispatchEvent(new Event('visibilitychange'));
            },value);
            await hide(true);
            await other.waitForResponse(r=>r.url().includes('/v1/rooms/public?'),{timeout:40000});
            assert.equal(counts.get(peer),1);assert.equal(counts.get(other),2);
            assert.equal(official.realtime.diagnostics().onlineConnections,2);
            await hide(false);await click(peer,'close');
            console.log('通过：大厅 30 秒刷新，隐藏后暂停，无额外 WS');
            assert.equal(await other.locator('.dr-hall-list section').count(),1);
            assert.match(await other.locator('.dr-hall-list').innerText(),/星夜旅人/);
            await click(other,'hall-refresh');
            await click(other,'join-'+code);
            await other.locator('.dr-online-status.online').waitFor();
            await click(other,'quit-room');await btn(other,'online-create').waitFor();
            await click(peer,'quick');
            await peer.locator('.dr-online-status.online').waitFor();
            assert.equal(await peer.locator('.dr-online-status b').innerText(),code);
            await click(peer,'online-ready');await click(host,'online-start');
            const ids=room.game.state.players.map(p=>p.id);
            async function finish(){
                for(let i=0;i<60&&room.game.state.phase==='playing';i++){
                    const actor=room.game.state.currentSeatId===ids[0]?host:peer;
                    await click(actor,'other');
                    await (actor===host?peer:host).locator('[data-dr="other"],.dr-result').first().waitFor();
                }
                await Promise.all([host,peer].map(p=>p.locator('.dr-result').waitFor()));
            }
            await finish();
            const before=room.game.state.id;
            await click(host,'rematch');await host.getByText('已同意',{exact:true}).waitFor();
            assert.equal(room.game.state.phase,'finished');
            await host.reload();await install(host);
            await host.getByText('已同意',{exact:true}).waitFor();
            await click(peer,'rematch');await btn(host,'other').waitFor();
            assert.notEqual(room.game.state.id,before);
            assert.deepEqual(room.game.state.players.map(p=>p.id),ids);
            await finish();
            await click(host,'quit-room');await btn(host,'online-create').waitFor();
            assert.equal(await name.inputValue(),'星夜旅人');
            assert.equal(room.credentials.size,1);
            assert.equal(await peer.locator('.dr-result').count(),1);
            await click(peer,'quit-room');await btn(peer,'online-create').waitFor();
            assert(!rooms.has(code));

            // A lost socket while playing must not race the ordinary reconnect timer.
            const [pending]=rooms.values(),oldHost=pending.hostSeatId;
            await other.locator('.dr-invite').fill(pending.inviteCode);
            await click(other,'online-join');
            await other.locator('.dr-online-status.online').waitFor();
            assert.equal(await other.locator('[data-dr="online-leave"],[data-dr="online-forget"],[data-dr="online-resume"]').count(),0);
            await click(other,'online-ready');await click(privateHost,'online-start');
            await btn(privateHost,'other').waitFor();
            for(const ws of official.realtime.wss.clients)if(ws.primarySeatId===oldHost)ws.terminate();
            await privateHost.locator('.dr-online-status').waitFor();
            await click(privateHost,'quit-room');await btn(privateHost,'online-create').waitFor();
            await other.locator('.dr-result').waitFor();
            assert(!pending.credentials.has(oldHost));
            assert.equal(pending.game.state.winnerSeatId,pending.hostSeatId);
            const remaining=pending.credentials.get(pending.hostSeatId);
            // Force the recovery handshake to fail. The saved guest must survive a reload.
            await other.evaluate(()=>{window.WebSocket=class{constructor(){throw Error('offline');}};});
            for(const ws of official.realtime.wss.clients)if(ws.primarySeatId===pending.hostSeatId)ws.terminate();
            await other.locator('.dr-online-status').waitFor();
            await click(other,'quit-room');await other.getByText(/未能确认服务器离席/).waitFor();
            assert.equal(pending.credentials.size,1);
            await other.reload();await install(other);
            await click(other,'online-create');await other.locator('.dr-online-status.online').waitFor();
            const next=rooms.get(await other.locator('.dr-online-status b').innerText());
            assert.equal(next.credentials.get(next.hostSeatId).guestId,remaining.guestId);
            assert.equal(remaining.connected,false);
            await click(other,'quit-room');await btn(other,'online-create').waitFor();
            assert(!rooms.has(next.inviteCode));
            console.log('通过：中途断线重连退赛、离线回退、刷新后沿用访客新建并退出');

            assert.deepEqual(errors,[]);
            console.log('通过：随机昵称与改名恢复、仅邀请码、空匹配、公开大厅、手动加入与快配、两局实战、投票刷新、依次退出');
            return;
        }
        if(publicTest){
            // Cover both a maintenance health check and maintenance starting after it.
            const headers={'Access-Control-Allow-Origin':serverUrl};
            let issuedDuringMaintenance=0;
            contexts[0].on('request',req=>{
                if(req.url()===officialUrl+'/v1/guests')issuedDuringMaintenance++;
            });
            await contexts[0].route(officialUrl+'/health',route=>route.fulfill({
                headers,json:{maintenance:true,guestMode:true}
            }),{times:1});
            const pages=await Promise.all(contexts.map((c,i)=>pageFor(c,'访客'+i)));
            await pages[1].getByText('在线 0 人',{exact:true}).waitFor();
            await pages[1].route(officialUrl+'/v1/guests',route=>route.fulfill({
                status:503,headers:{'Access-Control-Allow-Origin':new URL(pages[1].url()).origin},
                json:{error:{code:'MAINTENANCE',message:'服务器维护中，请稍后再试'}}
            }),{times:1});
            await pages[1].locator('[data-dr="online-create"]').click();
            await Promise.all(pages.slice(0,2).map(async page=>{
                await page.getByText('服务器维护中，请稍后再试',{exact:true}).waitFor();
                const buttons=page.locator('[data-dr="online-create"],[data-dr="online-join"]');
                assert.equal(await buttons.count(),2);
                for(const button of await buttons.all())assert(await button.isDisabled());
                await page.locator('.dr-invite').fill('ABC123');
                await page.getByText('在线 0 人',{exact:true}).waitFor({timeout:40000});
                for(const button of await buttons.all())assert(await button.isEnabled());
                assert.equal(await page.locator('.dr-invite').inputValue(),'ABC123');
            }));
            assert.equal(issuedDuringMaintenance,0);
            console.log('通过：维护健康检查、访客 503、禁用双按钮、无重复申请、30 秒自动恢复并保留输入');
            const players=[],errors=[];
            for(const page of pages){
                page.on('pageerror',e=>errors.push(e.message));
                page.on('request',req=>{
                    const token=req.headers()['x-selene-access'];
                    if(req.url().startsWith(officialUrl)&&token==='browser-access')errors.push('custom token forwarded');
                    if(req.url().startsWith(serverUrl)&&token?.startsWith('g1.'))errors.push('guest token forwarded');
                });
                await page.getByText('在线 0 人',{exact:true}).waitFor();
            }
            async function enter(i,code){
                const page=pages[i];
                if(code)await page.locator('.dr-invite').fill(code);
                const issued=page.waitForResponse(r=>r.url().endsWith('/v1/guests')&&r.status()===201);
                const seated=page.waitForResponse(r=>r.url().includes('/v1/rooms')&&r.status()===201);
                await page.locator(code?'[data-dr="online-join"]':'[data-dr="online-create"]').click();
                players[i]={...(await (await issued).json()),...(await (await seated).json())};
                await page.locator('.dr-online-status.online').waitFor();
                return players[i].inviteCode;
            }
            const first=await enter(0),second=await enter(2);
            await Promise.all([enter(1,first),enter(3,second)]);
            assert.equal(new Set(players.map(p=>p.guestToken)).size,4);
            assert.equal(official.realtime.diagnostics().activeRooms,2);
            assert.equal(official.realtime.diagnostics().onlinePlayers,4);
            const status=await pages[1].evaluate(async ({base,code,id,seat,guest})=>{
                const r=await fetch(base+'/v1/rooms/'+code+'/actions',{method:'POST',headers:{'X-Selene-Access':guest,Authorization:'Bearer '+seat,'Content-Type':'application/json'},
                    body:JSON.stringify({seatId:id,expectedRevision:2,action:{type:'shoot',targetSeatId:id}})});
                return r.status;
            },{base:officialUrl,code:first,id:players[0].seatId,seat:players[0].seatToken,guest:players[1].guestToken});
            assert.equal(status,401);
            const host=pages[0];
            await host.locator('[data-dr="server-custom"]').click();
            await host.locator('.dr-server').fill(serverUrl);
            await host.locator('.dr-access').fill('browser-access');
            await host.locator('[data-dr="online-create"]').click();
            await host.locator('.dr-online-status.online').waitFor();
            assert.equal(service.rooms.size,1);
            await host.locator('[data-dr="server-official"]').click();
            await host.locator('.dr-online-status.online').waitFor();
            assert.equal(await host.locator('.dr-online-status b').innerText(),first);
            for(const i of [0,2]){
                await pages[i+1].locator('[data-dr="online-ready"]').click();
                await pages[i].locator('[data-dr="online-start"]').click();
                await pages[i].locator('[data-dr="other"]').click();
                await pages[i+1].locator('[data-dr="other"]').waitFor();
            }
            const revision=official.roomService.room(first).game.state.revision;
            const slow=[...official.realtime.wss.clients].find(ws=>ws.primarySeatId===players[1].seatId);
            Object.defineProperty(slow,'bufferedAmount',{value:600*1024});
            official.realtime.sync(slow);
            await pages[1].getByText(/正在重连|连接中断/).waitFor();
            await pages[1].locator('[data-dr="other"]').waitFor();
            const refreshed=pages.map(page=>page.waitForResponse(r=>r.url().endsWith('/v1/guests')&&r.status()===201));
            clock+=31*60000;
            await Promise.all(refreshed);
            for(const i of [1,3])await pages[i].locator('[data-dr="other"]').waitFor();
            assert.equal(official.roomService.room(first).game.state.revision,revision);
            assert.equal(official.roomService.room(first).game.state.currentSeatId,players[1].seatId);
            await pages[1].locator('[data-dr="other"]').click();
            await host.locator('[data-dr="other"]').waitFor();
            assert.deepEqual(errors,[]);
            console.log('通过：4 个隔离上下文、HTTPS/WSS、双房并行、访客隔离、越权拒绝、切服、模拟积压重连、加速到期续签');
            return;
        }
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
            await page.locator('[data-dr="quit-room"]').click();
            await page.locator('[data-dr="online-create"]').waitFor();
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
        await browser.close();if(official){official.realtime.close();await new Promise(r=>official.close(r));}server.realtime.close();await new Promise(resolve => server.close(resolve));
    }
})().catch(error => { console.error(error); process.exitCode = 1; });
