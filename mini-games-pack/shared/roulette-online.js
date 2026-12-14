// Network credentials are game-only. Model profiles and API keys never enter it.
(function(root) {
  'use strict';
  const KEY='selene_phone_demon_roulette_online_v1';
  const escInvite=value=>String(value||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
  function normalizeServer(value) {
    const url=new URL(String(value||'').trim());
    if(!['http:','https:','ws:','wss:'].includes(url.protocol)||url.username||url.password||url.search||url.hash)
      throw Error('服务器地址需为 http(s) 或 ws(s) URL，不含账号、查询或锚点');
    url.protocol=url.protocol.replace(/^ws/,'http');
    if(url.protocol==='http:'&&!['localhost','127.0.0.1','[::1]'].includes(url.hostname))throw Error('远程服务器需要 HTTPS');
    return url.href.replace(/\/$/,'');
  }
  function read(storage) {
    try {
      const value=JSON.parse(storage.getItem(KEY)||'{}');
      return value&&typeof value==='object'&&!Array.isArray(value)?value:{};
    } catch {return {};}
  }
  // The non-exportable key stays in this browser's origin, outside phone backups.
  async function deviceKey() {
    const candidate=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    return new Promise((resolve,reject)=>{
      const open=indexedDB.open(KEY,1);
      open.onupgradeneeded=()=>open.result.createObjectStore('keys');
      open.onerror=()=>reject(open.error);
      open.onsuccess=()=>{
        const db=open.result,tx=db.transaction('keys','readwrite'),keys=tx.objectStore('keys'),get=keys.get('device');
        get.onsuccess=()=>{if(!get.result)keys.put(candidate,'device');};
        tx.oncomplete=()=>{db.close();resolve(get.result||candidate);};
        tx.onabort=()=>{db.close();reject(tx.error);};
      };
    });
  }
  function create({storage,onChange=()=>{}}) {
    const saved=read(storage);
    let config={serverUrl:saved.serverUrl||'',accessToken:saved.accessToken||'',playerName:saved.playerName||'你'};
    let session=saved.session&&typeof saved.session==='object'?saved.session:null;
    let socket,active=false,attempts=0,reconnectTimer,sequence=0,status='idle',detail='',states={};
    const requests=new Map();
    const notify=()=>onChange({status,detail});
    let key,queue=Promise.resolve(),loading=!!saved.data,volatile=false,disposed=false;
    async function restore(){
      try{
        key=await deviceKey();
        const bytes=Uint8Array.from(atob(saved.data),c=>c.charCodeAt(0));
        const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12));
        ({config,session}=JSON.parse(new TextDecoder().decode(plain)));
      }catch{detail='此浏览器无法解锁上次的座位';}
      loading=false;notify();
    }
    function save() {
      const bytes=new TextEncoder().encode(JSON.stringify({config,session}));
      queue=queue.then(async()=>{
        key=key||await deviceKey();
        const iv=crypto.getRandomValues(new Uint8Array(12));
        const data=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes));
        let encoded='';for(const chunk of [iv,data])for(const n of chunk)encoded+=String.fromCharCode(n);
        storage.setItem(KEY,JSON.stringify({data:btoa(encoded)}));
      }).catch(()=>{volatile=true;notify();});
      return queue;
    }
    if(loading)restore();else if(saved.session||saved.accessToken)save();
    function setStatus(value,text='') {status=value;detail=text;notify();}
    function configure(next) {
      config={serverUrl:normalizeServer(next.serverUrl),accessToken:String(next.accessToken||''),playerName:String(next.playerName||'你').trim().slice(0,32)||'你'};
      save(); return config;
    }
    async function request(path,{method='GET',body,seatToken}={}) {
      const base=config.serverUrl||normalizeServer(config.serverUrl);
      const response=await root.fetch(base+path,{method,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(10000),headers:{
        ...(body?{'Content-Type':'application/json'}:{}),
        'X-Selene-Access':config.accessToken,
        ...(seatToken?{Authorization:'Bearer '+seatToken}:{}),
      },body:body?JSON.stringify(body):undefined});
      const result=await response.json();
      if(!response.ok) {
        const error=Error(result.error?.message||'联机请求失败');error.code=result.error?.code;error.currentRevision=result.error?.currentRevision;throw error;
      }
      return result;
    }
    async function adopt(result) {
      session={inviteCode:result.inviteCode,seatId:result.seatId,seatToken:result.seatToken,controlled:{},mainAvatar:session?.mainAvatar||''};
      states={[result.seatId]:result.state};await save();if(!disposed&&!document.hidden){active=true;connect();}
    }
    async function createRoom() {
      setStatus('creating','正在创建房间');
      try {await adopt(await request('/v1/rooms',{method:'POST',body:{name:config.playerName,maxSeats:6,requireReady:true}}));}
      catch(error){setStatus('error',error.message);throw error;}
    }
    async function joinRoom(invite) {
      const inviteCode=escInvite(invite);if(inviteCode.length!==6)throw Error('邀请码是六位字母或数字');
      setStatus('joining','正在加入房间');
      try {await adopt(await request('/v1/rooms/'+inviteCode+'/join',{method:'POST',body:{name:config.playerName,kind:'human'}}));}
      catch(error){setStatus('error',error.message);throw error;}
    }
    function hello() {
      return {type:'hello',accessToken:config.accessToken,inviteCode:session.inviteCode,seatId:session.seatId,seatToken:session.seatToken,
        seats:Object.entries(session.controlled||{}).map(([seatId,seat])=>({seatId,seatToken:seat.seatToken}))};
    }
    async function recover() {
      const original=session;
      try{
        const state=await request('/v1/rooms/'+original.inviteCode+'/state?seatId='+encodeURIComponent(original.seatId),{seatToken:original.seatToken});
        if(!active||session!==original||status!=='reconnecting'||state.revision<(states[original.seatId]?.revision||0))return;
        states[original.seatId]=state;setStatus('reconnecting','HTTP 已同步 · 只读，正在重连');
      }catch{/* The socket reconnect remains scheduled. */}
    }
    function connect() {
      if(disposed||!active||!session||socket&&(socket.readyState===0||socket.readyState===1))return;
      clearTimeout(reconnectTimer);setStatus(attempts?'reconnecting':'connecting',attempts?'正在恢复原座位':'正在连接服务器');
      const wsUrl=normalizeServer(config.serverUrl).replace(/^http/,'ws')+'/v1/ws';
      try {socket=new root.WebSocket(wsUrl);} catch(error){setStatus('error',error.message);return;}
      const current=socket;
      current.onopen=()=>{if(current===socket)current.send(JSON.stringify(hello()));};
      current.onmessage=event=>{
        if(current!==socket)return;
        let message;try{message=JSON.parse(event.data);}catch{return;}
        if(message.type==='ready')return;
        if(message.type==='sync'){
          const next=message.states?.[session.seatId];
          if(!next||next.revision<(states[session.seatId]?.revision||0))return;
          attempts=0;states=message.states;setStatus('online','实时同步');return;
        }
        if(message.type==='seat-ready'||message.type==='action-result'){
          const pending=requests.get(message.requestId);if(pending){requests.delete(message.requestId);clearTimeout(pending.timer);pending.resolve(message);}return;
        }
        if(message.type==='pong')return;
        if(message.type==='error'){
          const pending=requests.get(message.requestId);const error=Error(message.error?.message||'联机操作失败');
          error.code=message.error?.code;error.currentRevision=message.error?.currentRevision;
          if(pending){requests.delete(message.requestId);clearTimeout(pending.timer);pending.reject(error);}
          else{detail=error.message;notify();}
        }
      };
      current.onclose=event=>{
        if(current!==socket)return;socket=null;rejectRequests(Error('连接已断开'));
        if(!active)return;
        if([4001,4401,4403,4404].includes(event.code)){active=false;setStatus('error',event.reason||'认证失败或座位已在别处恢复');return;}
        const delay=Math.min(15000,800*2**Math.min(attempts++,4));
        setStatus('reconnecting','连接中断，'+Math.ceil(delay/1000)+' 秒后恢复原座位');
        recover();reconnectTimer=setTimeout(connect,delay);
      };
      current.onerror=()=>{if(current===socket&&status!=='online')detail='无法连接服务器';};
    }
    function rejectRequests(error) {for(const pending of requests.values()){clearTimeout(pending.timer);pending.reject(error);}requests.clear();}
    function send(type,data={}) {
      if(status!=='online'||!socket||socket.readyState!==1)return Promise.reject(Error('实时连接尚未就绪'));
      const requestId='r'+(++sequence);
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>{requests.delete(requestId);reject(Error('操作未确认，正在重新同步'));socket?.close();},12000);
        requests.set(requestId,{resolve,reject,timer});
        socket.send(JSON.stringify({type,requestId,...data}));
      });
    }
    async function addSeat(meta) {
      if(!session)throw Error('请先创建或加入房间');
      const original=session;
      const result=await request('/v1/rooms/'+session.inviteCode+'/join',{method:'POST',seatToken:session.seatToken,body:{name:meta.name,kind:meta.kind,ownerSeatId:session.seatId}});
      if(session!==original)return;
      session.controlled=session.controlled||{};
      session.controlled[result.seatId]={seatToken:result.seatToken,kind:meta.kind,name:meta.name,key:meta.key||'',bio:meta.bio||'',avatar:meta.avatar||''};
      states[result.seatId]=result.state;await save();
      if(socket?.readyState===1)await send('attach-seat',{seatId:result.seatId,seatToken:result.seatToken});
      notify();return result;
    }
    async function leaveSeat(targetSeatId){
      await send('leave',{targetSeatId});
      if(targetSeatId===session.seatId)return forget();
      delete session.controlled[targetSeatId];delete states[targetSeatId];await save();notify();
    }
    function suspend() {
      active=false;clearTimeout(reconnectTimer);rejectRequests(Error('联机已暂停'));
      if(socket){const old=socket;socket=null;old.close(1000,'客户端暂停');}
      setStatus(session?'offline':'idle',session?'已断开，凭证保留':'');
    }
    function resume(){if(!session)throw Error('没有可恢复的房间');active=true;connect();}
    function forget(){suspend();session=null;states={};save();setStatus('idle','房间凭证已从本机移除');}
    function setMainAvatar(avatar){if(session){session.mainAvatar=String(avatar||'');save();}}
    return {
      get config(){return {...config};},get session(){return session;},get status(){return status;},get loading(){return loading;},get detail(){return volatile?'凭证仅本次有效，请勿刷新':detail;},
      get connected(){return status==='online';},get primaryState(){return session?states[session.seatId]:null;},
      state(seatId){return states[seatId]||null;},
      controls(seatId){return Boolean(session&&(session.seatId===seatId||session.controlled?.[seatId]));},
      configure,createRoom,joinRoom,addSeat,connect:resume,suspend,resume,forget,setMainAvatar,
      prepare(ready){return send('prepare',{ready});},leaveSeat,save,
      start(){return send('start');},
      act(seatId,action,expectedRevision,speech){return send('action',{seatId,action,expectedRevision,speech});},
      destroy(){disposed=true;active=false;clearTimeout(reconnectTimer);rejectRequests(Error('游戏已关闭'));if(socket){socket.close(1000,'游戏关闭');socket=null;}requests.clear();},
    };
  }
  root.RouletteOnline={create,read,normalizeServer,escInvite,KEY};
})(window);
