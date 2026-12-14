// Local-only synthetic load. A separate Node process measures the server alone.
'use strict';
const { fork } = require('node:child_process');
const { once } = require('node:events');
const { randomBytes } = require('node:crypto');
const { mkdtempSync, rmSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { setTimeout: wait } = require('node:timers/promises');
const WebSocket = require('ws');
const { createHttpServer } = require('./server.cjs');
const { RoomService } = require('./service.cjs');
const { JsonRoomStore } = require('./store.cjs');
const rooms = Number(process.argv[2] || 64);
const seats=Number(process.argv[3]||2);
if(!Number.isInteger(seats)||seats<2||seats>6)throw Error('席位数应为 2–6');
const origin = 'https://local-test.invalid';
if (!Number.isInteger(rooms) || rooms < 1 || rooms > 200) throw Error('房间数应为 1–200');

async function serve() {
    const dir = mkdtempSync(join(tmpdir(),'selene-load-'));
    const store = new JsonRoomStore(join(dir,'rooms.json'));
    const service = new RoomService({store,maxRooms:rooms});
    // One generator on loopback stands in for many IPs. Guest limits stay enabled.
    const rateLimits = Object.fromEntries(['http','guest','createIp','room','ws','frame'].map(k=>[k,[100000,60000]]));
    const key = () => randomBytes(32).toString('hex');
    const server = createHttpServer(service,{guestKey:key(),accessToken:key(),allowedOrigin:origin,
        maxConnections:rooms*seats,rateLimits});
    server.listen(0,'127.0.0.1');await once(server,'listening');
    let peakHeap=0,peakRSS=0,peakCPU=0,start,base,prev,last,sample;
    process.on('message',async cmd=>{
        if(cmd==='begin'){
            start=last=performance.now();base=prev=process.cpuUsage();
            sample=setInterval(()=>{
                const {rss,heapUsed}=process.memoryUsage(),now=performance.now(),cpu=process.cpuUsage();
                peakHeap=Math.max(peakHeap,heapUsed);peakRSS=Math.max(peakRSS,rss);
                peakCPU=Math.max(peakCPU,(cpu.user+cpu.system-prev.user-prev.system)/(now-last)/10);
                last=now;prev=cpu;
            },250);
            process.send('ok');
        }else{
            clearInterval(sample);
            await store.flush();
            const elapsed=performance.now()-start,cpu=process.cpuUsage(base);
            const stats={...server.realtime.diagnostics(),elapsedMs:Math.round(elapsed),peakHeap,peakRSS:Math.max(peakRSS,process.resourceUsage().maxRSS*1024),
                peakCpuPct:peakCPU.toFixed(1),cpuPct:((cpu.user+cpu.system)/elapsed/10).toFixed(1),snapshotBytes:store.sizeBytes};
            server.realtime.close();server.close(()=>{rmSync(dir,{recursive:true,force:true});process.send(stats);process.disconnect();});
        }
    });
    process.send('http://127.0.0.1:'+server.address().port);
}

async function run() {
    const child=fork(__filename,[String(rooms),String(seats),'serve']);
    try {
        const [base]=await once(child,'message');
        const times=[];
        async function player(invite){
            async function post(path,body,token=''){
                const res=await fetch(base+'/v1/'+path,{method:'POST',headers:{Origin:origin,'X-Selene-Access':token},body:JSON.stringify(body)});
                if(!res.ok)throw Error(path+' '+res.status);
                return res.json();
            }
            const {guestToken}=await post('guests',{});
            const {seatId,seatToken,inviteCode}=await post(invite?'rooms/'+invite+'/join':'rooms',{health:6},guestToken);
            const ws=new WebSocket(base.replace('http','ws')+'/v1/ws',{origin});
            const p={seatId,inviteCode};
            let pending,seq=0;
            ws.on('message',buf=>{
                const m=JSON.parse(buf);
                if(m.type==='sync')p.state=m.states[seatId];
                if(m.type==='error')throw Error(m.error.code);
                if(m.type==='action-result' && pending)pending();
            });
            p.send=(type,fields={})=>new Promise(resolve=>{
                const start=performance.now();
                const timer=setTimeout(()=>{throw Error('ack timeout');},8000);
                pending=()=>{clearTimeout(timer);if(type==='action')times.push(performance.now()-start);resolve();};
                ws.send(JSON.stringify({type,requestId:String(++seq),seatId,...fields}));
            });
            await once(ws,'open');
            ws.send(JSON.stringify({type:'hello',accessToken:guestToken,seatId,seatToken,inviteCode}));
            await once(ws,'message');
            return p;
        }
        const matches=[];
        for(let i=0;i<rooms;i+=4)await Promise.all(Array.from({length:Math.min(4,rooms-i)},async()=>{
            const team=[await player()];
            while(team.length<seats){
                const next=await player(team[0].inviteCode);
                await next.send('prepare',{ready:true});team.push(next);
            }
            await team[0].send('start');
            matches.push(team);
        }));
        child.send('begin');await once(child,'message');
        await Promise.all(matches.map(async(pair,i)=>{
            await wait(i*500/rooms);
            for(let n=0;n<20;n++){
                const state=pair[0].state;
                if(state.phase==='finished')break;
                const actor=pair.find(p=>p.seatId===state.currentSeatId);
                const living=state.players.filter(p=>p.alive);
                const target=living[(living.findIndex(p=>p.id===actor.seatId)+1)%living.length];
                await actor.send('action',{expectedRevision:actor.state.revision,action:{type:'shoot',targetSeatId:target.id},
                    speech:{line:'本地负载测试',to:target.id}});
                await wait(500);
            }
        }));
        child.send('end');const [stats]=await once(child,'message');
        times.sort((a,b)=>a-b);
        console.log(JSON.stringify({rooms,seats,actions:times.length,p95ms:times[Math.floor(times.length*.95)].toFixed(2),...stats}));
    }finally{if(child.connected)child.kill();}
}
(process.argv[4]==='serve' ? serve() : run()).catch(error=>{console.error(error);process.exitCode=1;});
