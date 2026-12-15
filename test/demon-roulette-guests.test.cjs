'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {randomBytes}=require('node:crypto');
const {createHttpServer}=require('../demon-roulette/server.cjs');
const {RoomService}=require('../demon-roulette/service.cjs');
const {guestAuth}=require('../demon-roulette/guests.cjs');
const WebSocket=require('ws');

const secret=()=>randomBytes(32).toString('hex');
const origin='https://tavern.example.org';
async function fixture(t,options={}){
    const admin=secret(),guestKey=secret();
    const service=new RoomService();
    const server=createHttpServer(service,{guestKey,accessToken:admin,allowedOrigin:origin+',loopback',...options});
    server.listen(0,'127.0.0.1');await once(server,'listening');
    t.after(()=>new Promise(resolve=>{server.realtime.close();server.close(resolve);}));
    const base='http://127.0.0.1:'+server.address().port;
    async function call(path,access='',body,seat='',source=origin){
        const response=await fetch(base+path,{headers:{Origin:source,'X-Selene-Access':access,Authorization:'Bearer '+seat},
            method:body===undefined?'GET':'POST',body:body===undefined?undefined:JSON.stringify(body)});
        return {status:response.status,data:await response.json().catch(()=>null)};
    }
    const guest=async()=> (await call('/v1/guests','',{})).data;
    async function hello(token,seat){
        const socket=new WebSocket(base.replace('http','ws')+'/v1/ws',{origin});
        await once(socket,'open');
        socket.send(JSON.stringify({type:'hello',accessToken:token,seatId:seat.seatId,seatToken:seat.seatToken,inviteCode:seat.inviteCode}));
        const [raw]=await once(socket,'message');
        return {socket,message:JSON.parse(raw)};
    }
    return {service,admin,guestKey,server,call,guest,hello,base};
}

test('signed access and refresh tokens have independent purposes and expiries',()=>{
    let clock=0;
    const auth=guestAuth(secret(),()=>clock,100);
    const first=auth.session(),id=auth.verify(first.guestToken).id;
    assert.throws(()=>auth.verify(first.refreshToken),{code:'GUEST_INVALID'});
    assert.throws(()=>auth.session(first.guestToken),{code:'GUEST_INVALID'});
    assert.throws(()=>auth.verify(first.guestToken+'x'),{code:'GUEST_INVALID'});
    clock=100;
    assert.throws(()=>auth.verify(first.guestToken),{code:'GUEST_EXPIRED'});
    const next=auth.session(first.refreshToken);
    assert.equal(auth.verify(next.guestToken).id,id);
    clock=7*86400000;
    assert.throws(()=>auth.session(first.refreshToken),{code:'GUEST_EXPIRED'});
    assert.throws(()=>guestAuth('short'));
});

test('public seat access requires both guest and seat, including WS, managed seats and restart',async t=>{
    const {guest,call,service,hello,guestKey,admin}=await fixture(t);
    const a=await guest(),b=await guest();
    assert.equal((await call('/health/details',a.guestToken)).status,401);
    assert.equal((await call('/health/details',admin)).status,200);
    assert.equal((await call('/v1/rooms',admin,{})).status,401);
    const seat=(await call('/v1/rooms',a.guestToken,{name:'甲',requireReady:false,guestId:'forged'})).data;
    const root='/v1/rooms/'+seat.inviteCode;
    assert(service.room(seat.inviteCode).requireReady);
    assert.equal((await call(root+'/join',a.guestToken,{})).status,409);
    const bot={ownerSeatId:seat.seatId,kind:'char'};
    assert.equal((await call(root+'/join',b.guestToken,bot,seat.seatToken)).status,401);
    assert.equal((await call(root+'/join',a.guestToken,bot,seat.seatToken)).status,201);
    const path=root+'/state?seatId='+seat.seatId;
    for(const op of [path,root+'/events?seatId='+seat.seatId])
        assert.equal((await call(op,b.guestToken,undefined,seat.seatToken)).status,401);
    for(const op of ['/reconnect','/actions','/start'])
        assert.equal((await call(root+op,b.guestToken,{seatId:seat.seatId,seatToken:seat.seatToken},seat.seatToken)).status,401);
    assert.equal((await hello(b.guestToken,seat)).message.error.code,'INVALID_SEAT_CREDENTIAL');
    const {message}=await hello(a.guestToken,seat);
    assert.equal(message.type,'sync');
    assert.doesNotMatch(JSON.stringify(message),/guestId|guestToken|seatToken|tokenHash|chamber/);
    const disk=JSON.stringify(service.exportRooms());
    for(const v of [a.guestToken,a.refreshToken,seat.seatToken,guestKey,admin])assert(!disk.includes(v));
    const next=new RoomService();
    next.restoreRoom(JSON.parse(disk)[0]);
    const renewed=guestAuth(guestKey).session(a.refreshToken);
    assert.equal(next.reconnect(seat.inviteCode,seat,guestAuth(guestKey).verify(renewed.guestToken).id).seatId,seat.seatId);
});

test('per-guest quotas survive refresh and public request origins are checked',async t=>{
    const {call,guest,hello}=await fixture(t,{rateLimits:{connect:[1,60000],guest:[2,60000]}});
    assert.equal((await call('/v1/guests','',{},'','http://not-localhost.example')).status,403);
    assert.equal((await call('/health','',undefined,'','http://localhost:8000')).status,200);
    const a=await guest();
    await guest();
    assert.equal((await call('/v1/guests','',{})).status,429);
    const seat=(await call('/v1/rooms',a.guestToken,{})).data;
    await call('/v1/rooms',a.guestToken,{});
    const b=(await call('/v1/guests','',{refreshToken:a.refreshToken})).data;
    assert.equal((await call('/v1/rooms',b.guestToken,{})).data.error.code,'GUEST_ROOM_LIMIT');
    assert.equal((await hello(a.guestToken,seat)).message.type,'sync');
    assert.equal((await hello(b.guestToken,seat)).message.error.code,'RATE_LIMITED');
});

test('public maintenance keeps health available and denies admission',async t=>{
    const {call,admin}=await fixture(t,{maintenance:true});
    assert.equal((await call('/health')).data.maintenance,true);
    assert.equal((await call('/health/details',admin)).status,200);
    for(const path of ['/v1/guests','/v1/rooms','/v1/rooms/ABC123/join']){
        assert.deepEqual(await call(path,'',{}),{status:503,data:{error:{
            code:'MAINTENANCE',message:'服务器维护中，请稍后再试'
        }}});
    }
});

test('unknown HTTP exceptions never expose status, code, revision or message',async t=>{
    const {call}=await fixture(t,{allowRequest(){
        throw Object.assign(Error('private path'),{status:409,code:'PRIVATE',currentRevision:42});
    }});
    assert.deepEqual(await call('/health'),{status:500,data:{error:{
        code:'INTERNAL_ERROR',message:'服务暂时无法处理请求。'
    }}});
});

test('public retention distinguishes idle lobbies, games and finished rooms',()=>{
    let time=0;
    const s=new RoomService({now:()=>time});s.guestMode=true;
    const lobby=s.create({},'a'),game=s.create({},'b'),done=s.create({},'c');
    s.setConnected(s.room(lobby.inviteCode),lobby.seatId,true);
    s.room(game.inviteCode).game.state.phase='playing';
    s.room(done.inviteCode).game.state.phase='finished';
    time=1800001;s.prune();assert(!s.rooms.has(lobby.inviteCode));
    assert(s.rooms.has(done.inviteCode));
    time=3600001;s.prune();assert(!s.rooms.has(done.inviteCode));
    assert(s.rooms.has(game.inviteCode));
    time=86400001;s.prune();assert.equal(s.rooms.size,0);
});

test('public CLI uses separate secrets and restores its original guest after restart',async t=>{
    const {spawn}=require('node:child_process');
    const {mkdtemp}=require('node:fs/promises');
    const {join}=require('node:path');
    const dir=await mkdtemp(join(require('node:os').tmpdir(),'selene-guest-'));
    const env={
        DEMON_ROULETTE_GUESTS:'1',DEMON_ROULETTE_TRUST_PROXY:'1',
        DEMON_ROULETTE_PORT:'0',DEMON_ROULETTE_PUBLIC:'1',
        DEMON_ROULETTE_DATA_FILE:join(dir,'public.json'),
        DEMON_ROULETTE_GUEST_KEY:secret(),DEMON_ROULETTE_ACCESS_TOKEN:secret()
    };
    async function launch(){
        const child=spawn(process.execPath,[join(__dirname,'../demon-roulette/server.cjs')],{env});
        t.after(()=>{if(child.exitCode===null)child.kill();});
        const [line]=await once(child.stdout,'data');
        const base=String(line).match(/http:\/\/127\.0\.0\.1:\d+/)[0];
        return {
            async stop(){const done=once(child,'exit');child.kill('SIGTERM');assert.equal((await done)[0],0);},
            async call(path,token='',body,seat=''){
                const res=await fetch(base+path,{method:body?'POST':'GET',body:JSON.stringify(body),
                    headers:{Origin:origin,'X-Selene-Access':token,Authorization:'Bearer '+seat}});
                assert(res.ok,String(res.status));
                return res.json();
            }
        };
    }
    const first=await launch();
    const limits=await first.call('/health/details',env.DEMON_ROULETTE_ACCESS_TOKEN);
    assert.equal(limits.maxRooms,96);assert.equal(limits.maxConnections,128);
    const visitor=await first.call('/v1/guests','',{});
    const host=await first.call('/v1/rooms',visitor.guestToken,{name:'甲'});
    await first.stop();
    const second=await launch();
    const renewed=await second.call('/v1/guests','',{refreshToken:visitor.refreshToken});
    const state=await second.call('/v1/rooms/'+host.inviteCode+'/state?seatId='+host.seatId,renewed.guestToken,undefined,host.seatToken);
    assert.deepEqual(state,host.state);
    await second.stop();
});

test('public CORS and WS accept canonical HTTPS, local HTTP and exact Tauri, never substitute Origin for credentials',async t=>{
    const {base}=await fixture(t);
    const url=base+'/v1/rooms',wsUrl=base.replace('http','ws')+'/v1/ws';
    for(const source of ['tauri://localhost','https://23.94.194.240','https://qq.soso123.xyz','https://other.example:8443',
        'https://[2001:db8::1]:8080','http://localhost:8000','http://127.0.0.1:7777','http://[::1]:8080']){
        const headers={Origin:source};
        const pre=await fetch(url,{method:'OPTIONS',headers:{...headers,'Access-Control-Request-Method':'POST',
            'Access-Control-Request-Headers':'authorization,content-type,x-selene-access'}});
        assert.equal(pre.status,204);
        assert.equal(pre.headers.get('vary'),'Origin');
        assert.equal(pre.headers.get('access-control-allow-origin'),source);
        assert.equal(pre.headers.get('access-control-allow-credentials'),null);
        assert.match(pre.headers.get('access-control-allow-headers'),/X-Selene-Access/i);
        const denied=await fetch(url,{headers,method:'POST',body:'{}'});
        assert.equal(denied.status,401);
        assert.equal(denied.headers.get('access-control-allow-origin'),source);
        const ws=new WebSocket(wsUrl,{origin:source});
        await once(ws,'open');
        ws.send(JSON.stringify({type:'hello'}));
        assert.equal(JSON.parse((await once(ws,'message'))[0]).error.code,'GUEST_INVALID');
        ws.close();
    }
    for(const source of ['null','http://tauri.localhost','tauri://localhost/','tauri://localhost:123','tauri://other',
        'tauri://LOCALHOST','custom://localhost','tauri://*','http://qq.soso123.xyz','http://localhost.evil.test','http://192.168.1.2:8000',
        'https://a.test/','https://a.test?query','https://a.test#frag','https://user@a.test',
        'https://a.test,https://b.test','https://*','file://host','wss://a.test','https://a.test:70000']){
        for(const method of ['OPTIONS','GET']){
            const res=await fetch(url,{method,headers:{Origin:source}});
            assert.equal(res.status,403,source);
            assert(!res.headers.has('access-control-allow-origin'));
        }
        await assert.rejects(once(new WebSocket(wsUrl,{origin:source}),'open'),/403/);
    }
    const native=await fetch(url,{method:'POST',body:'{}'});
    assert.equal(native.status,401);
    assert(!native.headers.has('access-control-allow-origin'));
});

test('public list only exposes waiting seats, match reserves the last seat once under concurrent HTTP requests',async t=>{
    const {call,guest,hello,service}=await fixture(t);
    const list='/v1/rooms/public',match='/v1/rooms/match';
    const keys=await Promise.all(Array.from({length:6},async()=> (await guest()).guestToken));
    assert.equal((await call(list)).status,401);
    assert.equal((await call(match,'',{})).status,401);
    const hidden=(await call('/v1/rooms',keys[0],{name:'私密'})).data;
    await hello(keys[0],hidden);
    assert.equal((await call(match,keys[1],{})).data.error.code,'NO_MATCH');
    assert.equal(service.rooms.size,1);
    const host=(await call('/v1/rooms',keys[1],{public:true,maxSeats:2,name:'公开'})).data;
    await hello(keys[1],host);
    assert.deepEqual((await call(list,keys[2])).data,{page:1,hasMore:false,rooms:[
        {inviteCode:host.inviteCode,hostName:'公开',count:1,maxSeats:2,phase:'lobby'}
    ]});
    assert.deepEqual((await call(list,keys[1])).data.rooms,[]);
    const outcomes=await Promise.all(keys.slice(2).map(token=>call(match,token,{name:'访客',kind:'char',inviteCode:hidden.inviteCode})));
    assert.deepEqual(outcomes.map(o=>o.status).sort(),[201,409,409,409]);
    const entered=outcomes.find(o=>o.status===201).data;
    assert.equal(entered.inviteCode,host.inviteCode);
    assert.equal(entered.state.players[1].kind,'human');
    assert.equal(service.rooms.size,2);
    assert.equal(service.room(host.inviteCode).credentials.size,2);
    assert.deepEqual((await call(list,keys[0])).data.rooms,[]);
});

test('public pagination and oldest eligible room use server time and exclude inactive tables',()=>{
    let time=1;
    const s=new RoomService({now:()=>time++});
    const rooms=Array.from({length:15},(_,i)=>{
        const host=s.create({public:true},'host'+i),room=s.room(host.inviteCode);
        if(i)s.setConnected(room,host.seatId,true);
        return room;
    });
    rooms[1].game.state.phase='playing';rooms[2].game.state.phase='finished';
    assert.throws(()=>s.listRooms('viewer',0),{code:'INVALID_PAGE'});
    assert.deepEqual(s.listRooms('viewer',1).rooms.map(r=>r.inviteCode),rooms.slice(3,13).map(r=>r.inviteCode));
    assert.equal(s.listRooms('viewer',1).hasMore,true);
    assert.equal(s.listRooms('viewer',2).rooms.length,2);
    assert.equal(s.match('viewer','甲').inviteCode,rooms[3].inviteCode);
    assert.equal(s.match('viewer','甲').inviteCode,rooms[4].inviteCode);
    assert.throws(()=>s.match('viewer','甲'),{code:'GUEST_ROOM_LIMIT'});
    const legacy=JSON.parse(JSON.stringify(s.exportRooms()[3]));
    delete legacy.public;
    const restored=new RoomService();restored.restoreRoom(legacy);
    assert.equal(restored.room(legacy.inviteCode).public,false);
});

test('fresh match after unanimous consent and reconnect survives JSON restart, exit revokes managed seats only',async()=>{
    const {mkdtemp}=require('node:fs/promises');
    const {join}=require('node:path');
    const path=join(await mkdtemp(join(require('node:os').tmpdir(),'selene-rematch-')),'rooms.json');
    const {JsonRoomStore}=require('../demon-roulette/store.cjs');
    async function open(){
        const service=new RoomService({store:new JsonRoomStore(path)});
        service.guestMode=true;await service.init();return service;
    }
    let s=await open();
    const a=s.create({public:true,health:4},'a'),code=a.inviteCode,b=s.join(code,{},'b');
    const managed=['char','npc'].map(kind=>s.join(code,{kind,ownerSeatId:a.seatId,ownerToken:a.seatToken},'a'));
    let room=s.room(code);
    const ids=[...room.credentials.keys()];
    s.setConnected(room,ids,true);s.lobby(room,b.seatId,{type:'prepare',ready:true});
    s.startForSeat(room,a.seatId);
    const finish=()=>{
        for(const p of room.game.state.players.slice(1)){p.health=0;p.alive=false;}
        room.game.finish();
    };
    finish();
    const previous=room.game.state;
    previous.private.inspected[a.seatId]='live';
    previous.players[0].items.glass=77;
    room.speech.push({id:1,line:'上一局'});
    assert.throws(()=>s.vote(room,managed[0].seatId,previous.id),{code:'INVALID_VOTER'});
    assert.throws(()=>s.vote(room,a.seatId,'wrong'),{code:'MATCH_CHANGED'});
    s.vote(room,a.seatId,previous.id);s.vote(room,a.seatId,previous.id);
    assert.deepEqual(s.view(room,b.seatId).rematch,{total:2,votes:1,voted:false});
    await s.store.flush();s=await open();room=s.room(code);
    assert.equal(room.public,true);
    assert.equal(s.reconnect(code,a,'a').state.rematch.voted,true);
    s.setConnected(room,b.seatId,true);s.vote(room,b.seatId,previous.id);
    assert.equal(room.game.state.phase,'finished');
    s.setConnected(room,a.seatId,true);
    assert.equal(room.game.state.phase,'finished');
    s.setConnected(room,managed.map(c=>c.seatId),true);
    const next=s.view(room,a.seatId);
    assert.equal(next.phase,'playing');assert.notEqual(next.id,previous.id);
    assert.equal(next.winnerSeatId,null);assert.equal(next.you.currentShell,null);
    assert.equal(next.currentSeatId,a.seatId);assert(next.shotgun.remaining>=2);
    assert.deepEqual(next.players.map(p=>p.id),ids);
    assert(next.players.every(p=>p.alive&&p.health===4&&p.items.glass!==77));
    assert(next.revision>previous.revision&&next.events.every(e=>e.id>=previous.nextEventId));
    assert.deepEqual(next.roomSpeech,[]);
    for(const seat of managed){
        assert.equal(s.reconnect(code,seat,'a').roomId,a.roomId);
        assert.equal(room.credentials.get(seat.seatId).ownerSeatId,a.seatId);
    }
    assert.throws(()=>s.actForSeat(room,a.seatId,{expectedRevision:previous.revision}),{code:'REVISION_CONFLICT'});
    finish();
    assert.throws(()=>s.lobby(room,a.seatId,{type:'leave',targetSeatId:b.seatId}),{code:'NOT_OWNER'});
    s.lobby(room,a.seatId,{type:'leave'});
    for(const seat of [a,...managed])assert.throws(()=>s.reconnect(code,seat,'a'),{code:'INVALID_SEAT_CREDENTIAL'});
    assert.equal(s.reconnect(code,b,'b').state.winnerSeatId,a.seatId);
    assert.throws(()=>s.vote(room,b.seatId,next.id),{code:'NOT_ENOUGH_PLAYERS'});
    await s.store.flush();s=await open();room=s.room(code);
    assert.equal(room.credentials.size,1);
    s.lobby(room,b.seatId,{type:'leave'});
    assert.equal(s.rooms.size,0);
    await s.store.flush();assert.equal((await open()).rooms.size,0);
});

test('playing leave retires only the controller and managed seats and advances the turn',()=>{
    const s=new RoomService();
    const a=s.create({},'a'),code=a.inviteCode,b=s.join(code,{},'b'),c=s.join(code,{},'c');
    const npc=s.join(code,{kind:'npc',ownerSeatId:a.seatId,ownerToken:a.seatToken},'a');
    const room=s.room(code);
    s.setConnected(room,[...room.credentials.keys()],true);
    for(const seat of [b,c])s.lobby(room,seat.seatId,{type:'prepare',ready:true});
    s.startForSeat(room,a.seatId);
    assert.throws(()=>s.lobby(room,a.seatId,{type:'leave',targetSeatId:b.seatId}),{code:'NOT_OWNER'});
    assert.equal(room.game.state.currentSeatId,a.seatId);
    s.lobby(room,a.seatId,{type:'leave'});
    for(const seat of [a,npc]){
        assert(!room.credentials.has(seat.seatId));
        assert.equal(room.game.player(seat.seatId).alive,false);
        assert.throws(()=>s.reconnect(code,seat,'a'));
    }
    assert.equal(room.hostSeatId,b.seatId);
    assert.equal(s.reconnect(code,b,'b').state.currentSeatId,b.seatId);
    assert.equal(s.reconnect(code,c,'c').state.phase,'playing');
    s.lobby(room,c.seatId,{type:'leave'});
    assert.equal(room.game.state.phase,'finished');
    assert.equal(room.game.state.winnerSeatId,b.seatId);
    s.lobby(room,b.seatId,{type:'leave'});
    assert(!s.rooms.has(code));
});
