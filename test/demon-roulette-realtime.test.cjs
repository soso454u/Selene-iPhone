'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { mkdtemp, readFile, stat } = require('node:fs/promises');
const { readFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { execFileSync } = require('node:child_process');
const https = require('node:https');
const WebSocket = require('ws');
const { createHttpServer, startFromEnvironment } = require('../demon-roulette/server.cjs');
const { RoomService } = require('../demon-roulette/service.cjs');
const { JsonRoomStore } = require('../demon-roulette/store.cjs');

async function fixture(t, options = {}) {
    let id = 0;
    const service = new RoomService({ rng: () => .42, idFactory: () => `id-${++id}`, tokenFactory: () => `token-${++id}`, inviteFactory: () => 'ABC123' });
    const server = createHttpServer(service, { accessToken: 'server-pass', heartbeatMs: 100, ...options });
    server.listen(0, '127.0.0.1');await once(server, 'listening');
    const port = server.address().port,base = `http://127.0.0.1:${port}`;
    t.after(() => new Promise(resolve => {server.realtime.close();server.close(resolve);}));
    async function request(path, body, access = 'server-pass', token) {
        const response = await fetch(base + path, {method: body === undefined ? 'GET' : 'POST',headers:{'Content-Type':'application/json','X-Selene-Access':access,...(token?{Authorization:'Bearer '+token}:{})},body:body === undefined ? undefined : JSON.stringify(body)});
        return {status:response.status,body:await response.json()};
    }
    async function pair() {
        const host = (await request('/v1/rooms',{name:'设备甲'})).body;
        const guest = (await request('/v1/rooms/ABC123/join',{name:'设备乙',kind:'human'})).body;
        return {host,guest};
    }
    function connect(credential, accessToken = 'server-pass', seats = []) {
        const ws = new WebSocket(`ws://127.0.0.1:${port}/v1/ws`);
        const messages = [],waiters = [];
        ws.on('message',raw => {
            const message = JSON.parse(raw.toString());messages.push(message);
            for(const [index,waiter] of waiters.entries())if(waiter.match(message)){waiters.splice(index,1);clearTimeout(waiter.timer);waiter.resolve(message);break;}
        });
        function waitFor(match, timeout = 2000) {
            const predicate = typeof match === 'function' ? match : message => message.type === match;
            const found = messages.find(predicate);if(found)return Promise.resolve(found);
            return new Promise((resolve,reject)=>{const waiter={match:predicate,resolve,timer:setTimeout(()=>reject(Error('等待 WebSocket 消息超时')),timeout)};waiters.push(waiter);});
        }
        const opened = once(ws,'open');
        return {ws,messages,waitFor,async ready(){
            await opened;ws.send(JSON.stringify({type:'hello',accessToken,inviteCode:credential.inviteCode,seatId:credential.seatId,seatToken:credential.seatToken,seats}));
            await waitFor('sync');return this;
        },send(message){ws.send(JSON.stringify(message));return waitFor(result=>result.requestId===message.requestId&&result.type==='action-result');}};
    }
    return {service,server,request,pair,connect};
}

test('two human WebSocket clients synchronize turns, actions, speech and private inspections', async t => {
    const {service,pair,connect} = await fixture(t);
    const {host,guest} = await pair();
    const a = await connect(host).ready(),b = await connect(guest).ready();
    t.after(() => {a.ws.close();b.ws.close();});
    a.send({type:'start',requestId:'start-1'});
    const started = await b.waitFor(message => message.type==='sync'&&message.states[guest.seatId].phase==='playing');
    const revision = started.states[guest.seatId].revision;
    a.send({type:'action',requestId:'shot-1',seatId:host.seatId,expectedRevision:revision,action:{type:'shoot',targetSeatId:guest.seatId},speech:{line:'轮到你了。',intent:'challenge'}});
    const shot = await b.waitFor(message => message.type==='sync'&&message.states[guest.seatId].revision===revision+1);
    assert.equal(shot.states[guest.seatId].currentSeatId,guest.seatId);
    assert.equal(shot.states[guest.seatId].roomSpeech.at(-1).line,'轮到你了。');
    assert.equal(Object.hasOwn(shot.states[guest.seatId].shotgun,'chamber'),false);

    b.send({type:'action',requestId:'shot-2',seatId:guest.seatId,expectedRevision:revision+1,action:{type:'shoot',targetSeatId:host.seatId}});
    await a.waitFor(message => message.type==='sync'&&message.states[host.seatId].revision===revision+2);
    const room = service.room('ABC123');
    room.game.state.shotgun.chamber = ['blank','live'];
    room.game.player(host.seatId).items.glass = 1;
    const current = room.game.state.revision;
    a.send({type:'action',requestId:'glass-1',seatId:host.seatId,expectedRevision:current,action:{type:'use-item',item:'glass'}});
    const own = await a.waitFor(message => message.type==='sync'&&message.states[host.seatId].you.currentShell==='blank');
    const other = await b.waitFor(message => message.type==='sync'&&message.states[guest.seatId].revision===current+1);
    assert.equal(own.states[host.seatId].you.currentShell,'blank');
    assert.equal(other.states[guest.seatId].you.currentShell,null);
    assert(other.states[guest.seatId].events.every(event => event.type!=='shell-inspected'));
});

test('disconnect presence and reconnect restore the original seat without resetting the game', async t => {
    const {pair,connect} = await fixture(t);
    const {host,guest} = await pair();
    const a = await connect(host).ready(),b = await connect(guest).ready();
    a.send({type:'start',requestId:'start-1'});
    const started = await a.waitFor(message => message.type==='sync'&&message.states[host.seatId].phase==='playing');
    const revision = started.states[host.seatId].revision;
    b.ws.close();await once(b.ws,'close');
    const offline = await a.waitFor(message => message.type==='sync'&&message.states[host.seatId].players.find(p=>p.id===guest.seatId).connected===false);
    assert(offline);
    const restored = await connect(guest).ready();
    t.after(() => {a.ws.close();restored.ws.close();});
    const state = restored.messages.find(message=>message.type==='sync').states[guest.seatId];
    assert.equal(state.revision,revision);
    assert.equal(state.you.seatId,guest.seatId);
    assert.equal(state.phase,'playing');
    await a.waitFor(message => message.type==='sync'&&message.states[host.seatId].players.find(p=>p.id===guest.seatId).connected===true);
});

test('server access authentication, room rate limits and heartbeat are enforced', async t => {
    const {request,pair,connect} = await fixture(t,{rateLimits:{http:[100,60000],room:[2,60000],ws:[30,60000],action:[60,10000]}});
    const health = await request('/health');
    assert.equal(health.status,200);assert.equal(health.body.accessRequired,true);
    const denied = await request('/v1/rooms',{name:'无口令'},'wrong');
    assert.equal(denied.status,401);
    const {host} = await pair();
    const limited = await request('/v1/rooms',{name:'超限'});
    assert.equal(limited.status,429);
    const client = await connect(host).ready();
    const ping = once(client.ws,'ping');await ping;
    assert.equal(client.ws.readyState,WebSocket.OPEN);
    client.ws.close();
    const unauthorized = connect(host,'wrong');
    const closed=once(unauthorized.ws,'close');
    unauthorized.ready().catch(()=>{});
    assert.equal((await closed)[0],4401);
});

test('persistent snapshots restore hidden state and accept the original seat token after restart', async t => {
    const directory = await mkdtemp(join(tmpdir(),'selene-roulette-store-'));
    const path = join(directory,'rooms.json');
    const store = new JsonRoomStore(path);
    let id = 0;
    const options = {rng:()=>.42,idFactory:()=>`id-${++id}`,tokenFactory:()=>`token-${++id}`,inviteFactory:()=>`ABC123`};
    const first = new RoomService({...options,store});await first.init();
    const host = first.create({name:'甲'}),guest = first.join(host.inviteCode,{name:'乙'});
    first.start(host.inviteCode,{seatId:host.seatId,body:{seatToken:host.seatToken},headers:{}});
    first.act(host.inviteCode,{seatId:host.seatId,body:{seatToken:host.seatToken,expectedRevision:first.room(host.inviteCode).game.state.revision,action:{type:'shoot',targetSeatId:guest.seatId}},headers:{}});
    await store.flush();
    const before = first.room(host.inviteCode).game.state;
    const saved = await readFile(path,'utf8');
    assert(!saved.includes(host.seatToken));assert(!saved.includes(guest.seatToken));
    assert.equal((await stat(path)).mode&0o777,0o600);

    const second = new RoomService({...options,store:new JsonRoomStore(path)});await second.init();
    const restored = second.reconnect(host.inviteCode,{seatId:host.seatId,seatToken:host.seatToken});
    assert.equal(restored.state.revision,before.revision);
    assert.deepEqual(second.room(host.inviteCode).game.state.shotgun.chamber,before.shotgun.chamber);
    assert.equal(restored.state.you.seatId,host.seatId);
    assert.equal(restored.state.players.find(p=>p.id===guest.seatId).connected,false);
});

test('HTTPS transport also serves authenticated WSS connections', async t => {
    try {execFileSync('openssl',['version'],{stdio:'ignore'});} catch {t.skip('需要 openssl 生成临时测试证书');return;}
    const directory = await mkdtemp(join(tmpdir(),'selene-roulette-tls-'));
    const key = join(directory,'key.pem'),cert = join(directory,'cert.pem');
    execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',key,'-out',cert,'-subj','/CN=localhost','-days','1'],{stdio:'ignore'});
    const service = new RoomService();
    const server = createHttpServer(service,{accessToken:'tls-pass',tls:{key:readFileSync(key),cert:readFileSync(cert)}});
    server.listen(0,'127.0.0.1');await once(server,'listening');
    t.after(()=>new Promise(resolve=>{server.realtime.close();server.close(resolve);}));
    const port = server.address().port;
    const health = await new Promise((resolve,reject)=>https.get({host:'127.0.0.1',port,path:'/health',rejectUnauthorized:false},response=>{let text='';response.on('data',chunk=>text+=chunk);response.on('end',()=>resolve(JSON.parse(text)));}).on('error',reject));
    assert.equal(health.ok,true);
    const host = service.create({name:'加密设备'});
    const ws = new WebSocket(`wss://127.0.0.1:${port}/v1/ws`,{rejectUnauthorized:false});
    await once(ws,'open');
    ws.send(JSON.stringify({type:'hello',accessToken:'tls-pass',inviteCode:host.inviteCode,seatId:host.seatId,seatToken:host.seatToken}));
    const [raw] = await once(ws,'message');
    const message = JSON.parse(raw.toString());
    assert.equal(message.type,'sync');
    assert.equal(message.states[host.seatId].you.seatId,host.seatId);
    ws.close();

    const guestServer=createHttpServer(new RoomService(),{guestKey:require('node:crypto').randomBytes(32).toString('hex'),
        accessToken:'tls-admin',tls:{key:readFileSync(key),cert:readFileSync(cert)}});
    guestServer.listen(0,'127.0.0.1');await once(guestServer,'listening');
    t.after(()=>new Promise(resolve=>{guestServer.realtime.close();guestServer.close(resolve);}));
    const endpoint={host:'127.0.0.1',port:guestServer.address().port,rejectUnauthorized:false};
    for(const origin of ['tauri://localhost','https://qq.soso123.xyz']){
        const call=(method,path,token='')=>new Promise((resolve,reject)=>{
            const req=https.request({...endpoint,method,path,headers:{Origin:origin,'X-Selene-Access':token,'Content-Type':'application/json'}},res=>{
                let text='';res.on('data',c=>text+=c);
                res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,text}));
            });
            req.on('error',reject);req.end(method==='POST'?'{}':undefined);
        });
        for(const [method,path,status] of [['GET','/health',200],['OPTIONS','/v1/rooms',204]]){
            const res=await call(method,path);
            assert.equal(res.status,status);
            assert.equal(res.headers['access-control-allow-origin'],origin);
            assert.equal(res.headers.vary,'Origin');
        }
        const {guestToken}=JSON.parse((await call('POST','/v1/guests')).text);
        const {inviteCode,seatId,seatToken}=JSON.parse((await call('POST','/v1/rooms',guestToken)).text);
        const socket=new WebSocket('wss://127.0.0.1:'+endpoint.port+'/v1/ws',{origin,rejectUnauthorized:false});
        await once(socket,'open');
        socket.send(JSON.stringify({type:'hello',accessToken:guestToken,inviteCode,seatId,seatToken}));
        const sync=JSON.parse((await once(socket,'message'))[0]);
        assert.equal(sync.type,'sync');
        assert.equal(sync.states[seatId].you.seatId,seatId);
        socket.close();
    }
});

test('a Selene client can control an attached NPC without sharing its credentials or private view', async t => {
    const {service,request,pair,connect} = await fixture(t);
    const {host,guest} = await pair();
    const npc = (await request('/v1/rooms/ABC123/join',{name:'本机 NPC',kind:'npc',ownerSeatId:host.seatId},undefined,host.seatToken)).body;
    const a = await connect(host,'server-pass',[{seatId:npc.seatId,seatToken:npc.seatToken}]).ready();
    const b = await connect(guest).ready();
    t.after(()=>{a.ws.close();b.ws.close();});
    a.send({type:'start',requestId:'start-mixed'});
    let sync = await a.waitFor(message=>message.type==='sync'&&message.states[host.seatId].phase==='playing');
    let revision = sync.states[host.seatId].revision;
    a.send({type:'action',requestId:'mixed-1',seatId:host.seatId,expectedRevision:revision,action:{type:'shoot',targetSeatId:guest.seatId}});
    await b.waitFor(message=>message.type==='sync'&&message.states[guest.seatId].revision===revision+1);
    b.send({type:'action',requestId:'mixed-2',seatId:guest.seatId,expectedRevision:revision+1,action:{type:'shoot',targetSeatId:npc.seatId}});
    sync = await a.waitFor(message=>message.type==='sync'&&message.states[npc.seatId].currentSeatId===npc.seatId);
    const room = service.room('ABC123');room.game.player(npc.seatId).items.glass=1;room.game.state.shotgun.chamber=['blank','live'];
    a.send({type:'action',requestId:'mixed-glass',seatId:npc.seatId,expectedRevision:revision+2,action:{type:'use-item',item:'glass'}});
    const privateView = await a.waitFor(message=>message.type==='sync'&&message.states[npc.seatId].you.currentShell==='blank');
    assert.equal(privateView.states[npc.seatId].you.seatId,npc.seatId);
    const other = await b.waitFor(message=>message.type==='sync'&&message.states[guest.seatId].revision===revision+3);
    assert.equal(other.states[guest.seatId].you.currentShell,null);
    assert(other.states[guest.seatId].events.every(event=>event.type!=='shell-inspected'));
    b.ws.send(JSON.stringify({type:'action',requestId:'mixed-denied',seatId:npc.seatId,expectedRevision:revision+3,action:{type:'shoot',targetSeatId:host.seatId}}));
    const denied = await b.waitFor(message=>message.type==='error'&&message.requestId==='mixed-denied');
    assert.equal(denied.error.code,'SEAT_NOT_ATTACHED');
    assert.equal(room.game.state.revision,revision+3);
});

test('public listeners refuse missing access authentication and insecure direct transport', async t => {
    const names = ['DEMON_ROULETTE_HOST','DEMON_ROULETTE_ACCESS_TOKEN','DEMON_ROULETTE_TLS_KEY','DEMON_ROULETTE_TLS_CERT','DEMON_ROULETTE_TRUST_PROXY','DEMON_ROULETTE_ALLOW_INSECURE'];
    const previous = Object.fromEntries(names.map(name=>[name,process.env[name]]));
    t.after(()=>{for(const name of names)if(previous[name]===undefined)delete process.env[name];else process.env[name]=previous[name];});
    process.env.DEMON_ROULETTE_HOST='0.0.0.0';
    delete process.env.DEMON_ROULETTE_ACCESS_TOKEN;
    await assert.rejects(startFromEnvironment(),/DEMON_ROULETTE_ACCESS_TOKEN/);
    process.env.DEMON_ROULETTE_ACCESS_TOKEN='public-test-only';
    delete process.env.DEMON_ROULETTE_TLS_KEY;delete process.env.DEMON_ROULETTE_TLS_CERT;
    delete process.env.DEMON_ROULETTE_TRUST_PROXY;delete process.env.DEMON_ROULETTE_ALLOW_INSECURE;
    await assert.rejects(startFromEnvironment(),/HTTPS\/WSS/);
});

test('HTTP and WS enforce the same origin list before room access', async t => {
    const {server}=await fixture(t,{allowedOrigin:'https://one.example,https://two.example'});
    const base='http://127.0.0.1:'+server.address().port;
    const good=await fetch(base+'/health',{headers:{Origin:'https://two.example'}});
    assert.equal(good.headers.get('access-control-allow-origin'),'https://two.example');
    for(const origin of ['https://wrong.example','tauri://localhost']){
        assert.equal((await fetch(base+'/health',{headers:{Origin:origin}})).status,403);
        const socket=new WebSocket(base.replace('http','ws')+'/v1/ws',{origin});
        await assert.rejects(once(socket,'open'),/403/);
    }
});

test('lobby owner authentication, host migration, readiness and stale actions', async t=>{
    const {request,service,connect}=await fixture(t);
    const host=(await request('/v1/rooms',{requireReady:true})).body;
    const path='/v1/rooms/ABC123/join';
    assert.equal((await request(path,{kind:'char',ownerSeatId:host.seatId})).status,401);
    const guest=(await request(path,{})).body;
    const other=(await request(path,{})).body;
    const a=await connect(host).ready(),b=await connect(guest).ready(),c=await connect(other).ready();
    const room=service.room('ABC123');
    assert.throws(()=>service.startForSeat(room,host.seatId),{code:'NOT_READY'});
    assert.throws(()=>service.lobby(room,guest.seatId,{type:'leave',targetSeatId:other.seatId}),{code:'NOT_OWNER'});
    await a.send({type:'leave',requestId:'leave'});
    assert.equal(room.hostSeatId,guest.seatId);
    await c.send({type:'prepare',ready:true,requestId:'ready'});
    await b.send({type:'start',requestId:'start'});
    const revision=room.game.state.revision;
    const intent={type:'action',seatId:guest.seatId,expectedRevision:revision,requestId:'once',action:{type:'shoot',targetSeatId:other.seatId}};
    await b.send(intent);
    b.ws.send(JSON.stringify(intent));
    await b.waitFor(m=>m.type==='error'&&m.error.code==='REVISION_CONFLICT');
    assert.equal(room.game.state.revision,revision+1);
});

test('SIGTERM flushes a live CLI room and a new process restores the same turn', async t=>{
    const {spawn}=require('node:child_process');
    const dir=await mkdtemp(join(tmpdir(),'selene-cli-'));
    async function launch(){
        const child=spawn(process.execPath,[join(__dirname,'../demon-roulette/server.cjs')],{env:{
            DEMON_ROULETTE_DATA_FILE:join(dir,'rooms.json'),DEMON_ROULETTE_PORT:'0',
        }});
        t.after(()=>{if(child.exitCode===null)child.kill();});
        const [line]=await once(child.stdout,'data');
        const base=String(line).match(/http:\/\/127\.0\.0\.1:\d+/)[0];
        return {
            async stop(){const done=once(child,'exit');child.kill('SIGTERM');assert.equal((await done)[0],0);},
            async call(path,body,token){
                const res=await fetch(base+path,{method:body?'POST':'GET',headers:token?{Authorization:'Bearer '+token}:{},body:JSON.stringify(body)});
                assert(res.ok);return res.json();
            }
        };
    }
    const first=await launch();
    assert.equal((await first.call('/health')).persistence,true);
    const host=await first.call('/v1/rooms',{name:'甲'});
    const path='/v1/rooms/'+host.inviteCode;
    const guest=await first.call(path+'/join',{name:'乙'});
    const start=await first.call(path+'/start',{seatId:host.seatId},host.seatToken);
    const state=await first.call(path+'/actions',{seatId:host.seatId,expectedRevision:start.revision,action:{type:'shoot',targetSeatId:guest.seatId}},host.seatToken);
    await first.stop();
    const second=await launch();
    const restored=await second.call(path+'/state?seatId='+host.seatId,undefined,host.seatToken);
    assert.deepEqual(restored,state);
    await second.stop();
});

test('connection cap covers pending auth, expires idle clients and protects diagnostics', async t=>{
    const {server,request,pair,connect}=await fixture(t,{maxConnections:1,authTimeoutMs:150,heartbeatMs:1000});
    const {host}=await pair();
    const url='ws://127.0.0.1:'+server.address().port+'/v1/ws';
    const idle=new WebSocket(url);
    const closed=once(idle,'close');
    await once(idle,'open');
    assert.equal(server.realtime.diagnostics().onlineConnections,0);
    await assert.rejects(once(new WebSocket(url),'open'),/503/);
    assert.equal((await closed)[0],4401);
    if(server.realtime.wss.clients.size)await once([...server.realtime.wss.clients][0],'close');
    const a=await connect(host).ready();
    assert.equal((await request('/health/details',undefined,'bad')).status,401);
    assert.equal((await request('/health',undefined,'bad')).body.heapUsed,undefined);
    const {body}=await request('/health/details');
    assert.equal(body.connections,1);
    assert.equal(body.maxConnections,1);
    assert.equal(body.onlineConnections,1);
    assert.equal(body.activeRooms,1);
    assert(body.heapUsed>0&&body.rss>0);
    assert.equal(body.snapshotBytes,null);
    assert.doesNotMatch(JSON.stringify(body),/ABC123|seatId|token-|chamber|speech/);
    a.ws.close();
});

test('multi-seat resume sends one sync, a replaced socket cannot disconnect its successor, and backlog unsubscribes', async t=>{
    const {server,service,pair,connect}=await fixture(t,{heartbeatMs:1000});
    const {host}=await pair();
    const npc=service.join(host.inviteCode,{ownerSeatId:host.seatId,ownerToken:host.seatToken,kind:'npc'});
    const room=service.room(host.inviteCode);
    const extra=[{seatId:npc.seatId,seatToken:npc.seatToken}];
    let notifications=0;
    const off=service.subscribe(room,()=>notifications++);
    const first=await connect(host,'server-pass',extra).ready();
    assert.equal(notifications,1);
    assert.equal(first.messages.filter(m=>m.type==='sync').length,1);
    const oldClosed=once([...server.realtime.wss.clients][0],'close');
    const second=await connect(host,'server-pass',extra).ready();
    await oldClosed;
    off();
    assert.equal(room.listeners.size,1);
    assert(room.credentials.get(npc.seatId).connected);
    const [slow]=server.realtime.wss.clients;
    const gone=once(slow,'close');
    Object.defineProperty(slow,'bufferedAmount',{value:600*1024});
    server.realtime.sync(slow);
    await gone;
    assert.equal(room.listeners.size,0);
    assert.equal(server.realtime.diagnostics().activeRooms,0);
    assert.equal(room.credentials.get(host.seatId).connected,false);
    assert.equal(room.credentials.get(npc.seatId).connected,false);
    second.ws.close();
});

test('snapshot exports coalesce before serialization and flush observes changes during a write', async()=>{
    const dir=await mkdtemp(join(tmpdir(),'selene-burst-'));
    const store=new JsonRoomStore(join(dir,'rooms.json'));
    const service=new RoomService({store});
    let exports=0,writes=0;
    const snapshot=service.exportRooms.bind(service),write=store.write.bind(store);
    service.exportRooms=()=>{exports++;return snapshot();};
    let release;
    const gate=new Promise(resolve=>{release=resolve;});
    store.write=async data=>{writes++;await gate;await write(data);};
    for(let i=0;i<20;i++)service.create();
    assert.equal(exports,0);
    const done=store.flush();
    assert.equal(exports,1);
    for(let i=0;i<20;i++)service.create();
    release();
    await done;
    assert.equal(exports,2);assert.equal(writes,2);
    assert.equal(store.timer,null);
    assert.equal(store.sizeBytes,(await stat(store.path)).size);
    const restored=new RoomService({store:new JsonRoomStore(store.path),maxRooms:2});
    await restored.init();
    assert.equal(restored.rooms.size,40);
    assert.equal(restored.store.sizeBytes,store.sizeBytes);
    assert.throws(()=>restored.create(),{code:'SERVER_FULL'});
});

test('failed save keeps the latest dirty state, retry clears error and timers', async()=>{
    const dir=await mkdtemp(join(tmpdir(),'selene-retry-'));
    const store=new JsonRoomStore(join(dir,'rooms.json'));
    const service=new RoomService({store});
    service.create();
    const write=store.write;
    store.write=async()=>{throw Error('offline');};
    await assert.rejects(store.flush(),/offline/);
    assert(store.writeFailed&&store.pending);
    service.create();
    store.write=write;
    await store.flush();
    assert.equal((await store.load()).length,2);
    assert(!store.writeFailed&&!store.pending&&!store.writing&&!store.timer);
});

test('room capacity reclaims expired rooms without evicting online games',()=>{
    let now=100;
    const service=new RoomService({maxRooms:2,roomTtlMs:50,now:()=>now});
    const a=service.create(),b=service.create();
    service.join(a.inviteCode);
    const active=service.room(a.inviteCode);
    service.startForSeat(active,a.seatId);
    service.setConnected(active,a.seatId,true);
    assert.throws(()=>service.create(),{code:'SERVER_FULL'});
    now+=51;
    service.create();
    assert(service.rooms.has(a.inviteCode)&&!service.rooms.has(b.inviteCode));
    assert.throws(()=>new RoomService({maxRooms:0}),/MAX_ROOMS/);
});
