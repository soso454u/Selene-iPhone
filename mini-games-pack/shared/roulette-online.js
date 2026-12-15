// Network credentials are game-only. Model profiles and API keys never enter it.
(function(root) {
  'use strict';
  const DIRECTORY='https://gcore.jsdelivr.net/gh/soso454u/Selene-iPhone@main/demon-roulette/official.json';
  const MAINTENANCE='服务器维护中，请稍后再试';
  const KEY='selene_phone_demon_roulette_online_v1';
  const escInvite=value=>String(value||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);
  function randomName(){
    const pick=list=>list[Math.floor(Math.random()*list.length)];
    return pick(['月下','星野','晚风','晴空','雾里','流光','微雨','长夜','落雪','南风','青山','花间'])+
      pick(['白鹿','夜猫','小熊','飞鸟','云雀','旅人','海棠','小狐','锦鲤','星星','水母','萤火'])+pick('零一二三四五六七八九');
  }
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
    if(!globalThis.crypto?.subtle||!globalThis.indexedDB)throw Error('加密存储不可用');
    const candidate=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    return new Promise((resolve,reject)=>{
      const open=indexedDB.open(KEY,1);
      open.onupgradeneeded=()=>open.result.createObjectStore('keys');
      open.onerror=()=>reject(open.error);
      let blocked=false;
      open.onblocked=()=>{blocked=true;reject(Error('存储被占用'));};
      open.onsuccess=()=>{
        const db=open.result;
        if(blocked){db.close();return;}
        let tx,keys,get;
        try{tx=db.transaction('keys','readwrite');keys=tx.objectStore('keys');get=keys.get('device');}
        catch(error){db.close();reject(error);return;}
        get.onsuccess=()=>{if(!get.result)keys.put(candidate,'device');};
        tx.oncomplete=()=>{db.close();resolve(get.result||candidate);};
        tx.onabort=()=>{db.close();reject(tx.error);};
      };
    });
  }
  function create({storage,onChange=()=>{},onInfo=()=>{}}) {
    const saved=read(storage);
    let retryable=false,watchId=0,locked=false;
    let maintenance=false,maintenanceRevision=0,publicLobby=false;
    let alternate=null,info='',infoTimer,visible=false,epoch=0,renewing,discovery;
    let config={official:!saved.serverUrl&&!saved.session,serverUrl:saved.serverUrl||'',accessToken:saved.accessToken||'',playerName:saved.playerName||'你'};
    let session=saved.session&&typeof saved.session==='object'?saved.session:null;
    let socket,active=false,attempts=0,reconnectTimer,sequence=0,status='idle',detail='',states={};
    let leaving=false,leaveHandshake;
    const requests=new Map();
    const notify=()=>onChange({status,detail});
    let key,queue=Promise.resolve(),loading=!!saved.data,volatile=false,disposed=false;
    async function restore(){
      try{
        key=await deviceKey();
        const bytes=Uint8Array.from(atob(saved.data),c=>c.charCodeAt(0));
        const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.slice(0,12)},key,bytes.slice(12));
        ({config,session,alternate=null}=JSON.parse(new TextDecoder().decode(plain)));
      }catch{key=null;locked=true;detail='此浏览器无法解锁上次的座位';}
      loading=false;notify();if(visible)watch(true);
    }
    function save() {
      if(locked)return Promise.resolve();
      const snapshot=JSON.stringify({config,session,alternate});
      queue=queue.then(async()=>{
        const bytes=new TextEncoder().encode(snapshot);
        key=key||await deviceKey();
        const iv=crypto.getRandomValues(new Uint8Array(12));
        const data=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes));
        let encoded='';for(const chunk of [iv,data])for(const n of chunk)encoded+=String.fromCharCode(n);
        storage.setItem(KEY,JSON.stringify({data:btoa(encoded)}));
      }).catch(()=>{volatile=true;notify();});
      return queue;
    }
    if(loading)restore();else if(saved.session||saved.accessToken)save();
    function nickname(){
      if(config.official&&!session&&!loading&&!config.nicknameSet&&(!config.playerName||config.playerName==='你')){
        config.playerName=randomName();config.nicknameSet=true;
        if(!saved.data||key)save();
      }
      return config.playerName;
    }
    function setStatus(value,text='') {
      status=value;detail=text;
      if(leaving){
        if(value==='online'||value==='error')leaveHandshake?.(value==='online');
        return;
      }
      notify();
    }
    function switchMode(official) {
      if(loading||leaving||!!config.official===official||['creating','joining'].includes(status))return;
      suspend();epoch++;renewing=discovery=null;
      const old={config,session};
      config=alternate?.config||{official,serverUrl:'',accessToken:'',playerName:'你'};
      session=alternate?.session||null;alternate=old;publicLobby=false;states={};attempts=0;info='';retryable=false;
      save();setStatus('idle');watch(true);
    }
    // Use the host's fetch, including TT's cross-origin delegate. Keep the
    // deadline active until the body has been read, even on older WebViews.
    const pendingFetches=new Set();
    async function fetchJSON(stage,url,options={},timeout=10000){
      if(typeof root.fetch!=='function')throw Error(stage+'失败：缺少 Fetch API');
      if(typeof AbortController!=='function')throw Error(stage+'失败：缺少 AbortController API');
      const controller=new AbortController();
      pendingFetches.add(controller);
      let expired=false,response;
      const timer=setTimeout(()=>{expired=true;controller.abort();},timeout);
      try{
        response=await root.fetch(url,{...options,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:controller.signal});
        const data=await response.json();
        if(!data||typeof data!=='object'||Array.isArray(data))throw new SyntaxError();
        return {response,data};
      }catch(error){
        if(expired)throw Error(stage+'超时');
        if(response&&!response.ok)throw Error(stage+'失败（HTTP '+response.status+'）');
        if(error?.name==='SyntaxError')throw Error(stage+'失败：响应格式不兼容');
        if(error?.name==='NotSupportedError')throw Error(stage+'失败：网络 API 不兼容');
        throw Error(stage+'失败，原因未明');
      }finally{clearTimeout(timer);pendingFetches.delete(controller);}
    }
    async function readPublic(stage,url){
      const {response,data}=await fetchJSON(stage,url,{},8000);
      if(!response.ok)throw Error(stage+'失败（HTTP '+response.status+'）');
      return data;
    }
    async function discover(){
      if(!config.official||discovery)return discovery;
      const current=config;
      discovery=readPublic('官方目录加载',DIRECTORY).then(data=>{
        if(config!==current)return;
        if(!data.url)throw Error('官方服务尚未开放，可切换自建服务器');
        let url;try{url=normalizeServer(data.url);}catch{throw Error('官方服务地址无效');}
        if(!url.startsWith('https://'))throw Error('官方服务地址无效');
        if(current.serverUrl!==url){
          if(session)throw Error('官方地址已更换，原凭证不会转发');
          current.serverUrl=url;delete current.guest;
        }
      }).catch(error=>{if(config===current)discovery=null;throw error;});
      return discovery;
    }
    function checkMaintenance(current,error){
      if(current!==config||!current.official||disposed)return;
      if(error?.code==='MAINTENANCE'){
        maintenance=true;maintenanceRevision++;
        info=MAINTENANCE;
        if(visible)onInfo(info);
      }
      if(maintenance)throw Object.assign(Error(MAINTENANCE),{code:'MAINTENANCE'});
    }
    async function watch(show){
      const id=++watchId;visible=show;clearTimeout(infoTimer);
      if(!show||disposed||loading)return;
      if(session&&!active&&!leaving&&['idle','offline'].includes(status))resume();
      const current=config;
      try{
        if(current.official)await discover();
        if(id!==watchId||config!==current||!visible||disposed)return;
        if(!current.serverUrl)return;
        const revision=maintenanceRevision;
        const health=await readPublic('健康检查',current.serverUrl+'/health');
        if(id!==watchId||config!==current)return;
        if(current.official&&typeof health.guestMode!=='boolean')throw Error('健康检查失败：服务 API 不兼容');
        retryable=false;
        publicLobby=!!(current.official&&health.guestMode&&health.publicLobby);
        if(current.official&&revision===maintenanceRevision)maintenance=health.maintenance===true;
        if(current.official&&maintenance)info=MAINTENANCE;
        else if(health.maintenance)info='服务器维护中';
        else if(current.official&&!health.guestMode)info='官方服务暂不可用';
        else info=Number.isInteger(health.onlinePlayers)?'在线 '+health.onlinePlayers+' 人':'服务器可用';
      }catch(error){
        if(id!==watchId||config!==current)return;
        retryable=true;
        info=error.message;
      }
      if(id===watchId&&config===current&&visible&&!disposed){
        onInfo(info);
        clearTimeout(infoTimer);infoTimer=setTimeout(()=>watch(true),30000);
      }
    }
    function configure(next) {
      if(config.official){
        const name=String(next.playerName||'').trim().slice(0,32);
        if(name&&name!==config.playerName){config.playerName=name;config.nicknameSet=true;save();}
        return;
      }
      const serverUrl=normalizeServer(next.serverUrl);
      if(config.serverUrl&&serverUrl!==config.serverUrl&&config.accessToken&&next.accessToken===config.accessToken)
        throw Error('地址已更换，请先清空旧服务器口令再保存');
      config={serverUrl,accessToken:String(next.accessToken||''),playerName:String(next.playerName||'你').trim().slice(0,32)||'你'};
      info='';retryable=false;save();if(visible)watch(true);return config;
    }
    async function authenticate(){
      if(!config.official)return config.accessToken;
      const current=config;
      await discover();
      if(config!==current||disposed)throw Error('联机已暂停');
      checkMaintenance(current);
      if(current.guest?.expiresAt>Date.now()+15000)return current.guest.guestToken;
      if(renewing)return renewing;
      const refreshToken=current.guest?.refreshToken;
      if(!refreshToken&&session)throw Error('无法恢复访客身份，请退出房间后重新加入');
      renewing=(async()=>{
        try{
          const issue=refreshToken=>fetchJSON('访客认证',current.serverUrl+'/v1/guests',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({refreshToken})});
          let {response:res,data}=await issue(refreshToken);
          // Only a seat-free profile may start over with a new identity.
          if(res.status===401)checkMaintenance(current);
          if(res.status===401&&refreshToken&&!session&&current===config&&!disposed)({response:res,data}=await issue());
          if(!res.ok){
            checkMaintenance(current,data.error);
            if(res.status===401&&session)throw Error('访客身份失效，无法恢复原座位。退出房间后可重新加入。');
            throw Error(data.error?.message||'访客认证失败，请稍后重试');
          }
          if(!data.guestToken||!data.refreshToken||!Number.isFinite(data.expiresAt))throw Error('访客认证响应无效');
          if(current!==config||disposed)throw Error('联机已暂停');
          current.guest=data;await save();return data.guestToken;
        }finally{if(config===current)renewing=null;}
      })();
      return renewing;
    }
    async function request(path,{method='GET',body,seatToken}={}) {
      const current=config,token=await authenticate();
      if(current!==config||disposed)throw Error('联机已暂停');
      const base=normalizeServer(config.serverUrl);
      const {response,data:result}=await fetchJSON('房间请求',base+path,{method,headers:{
        ...(body?{'Content-Type':'application/json'}:{}),
        'X-Selene-Access':token,
        ...(seatToken?{Authorization:'Bearer '+seatToken}:{}),
      },body:body?JSON.stringify(body):undefined});
      if(!response.ok) {
        checkMaintenance(current,result.error);
        if(current===config&&current.official&&result.error?.code==='GUEST_EXPIRED'&&current.guest)current.guest.expiresAt=0;
        const error=Error(result.error?.message||'联机请求失败');error.code=result.error?.code;error.currentRevision=result.error?.currentRevision;throw error;
      }
      return result;
    }
    async function adopt(result) {
      session={matchId:result.state.id,inviteCode:result.inviteCode,seatId:result.seatId,seatToken:result.seatToken,controlled:{},mainAvatar:session?.mainAvatar||''};
      states={[result.seatId]:result.state};await save();if(visible&&!disposed&&!document.hidden){active=true;connect();}else if(!disposed)setStatus('offline','已保留座位，返回后自动连接');
    }
    async function listRooms(page){
      if(!config.official||!publicLobby||session||!visible)throw Error('公共大厅暂不可用');
      return request('/v1/rooms/public?page='+page);
    }
    async function createRoom(isPublic=false) {
      if(isPublic&&!publicLobby)throw Error('公共大厅暂不可用');
      setStatus('creating','正在创建房间');
      try {await adopt(await request('/v1/rooms',{method:'POST',body:{name:config.playerName,maxSeats:6,requireReady:true,...(publicLobby&&isPublic?{public:true}:{})}}));}
      catch(error){
        if(config.official&&error.code==='MAINTENANCE')return setStatus('idle');
        setStatus('error',error.message);throw error;
      }
    }
    async function joinRoom(invite,quick=false) {
      if(quick&&(!config.official||!publicLobby))throw Error('快速匹配暂不可用');
      const inviteCode=escInvite(invite);if(!quick&&inviteCode.length!==6)throw Error('邀请码是六位字母或数字');
      setStatus('joining',quick?'正在寻找公开房间':'正在加入房间');
      try {await adopt(await request(quick?'/v1/rooms/match':'/v1/rooms/'+inviteCode+'/join',{method:'POST',body:{name:config.playerName,kind:'human'}}));}
      catch(error){
        if(config.official&&error.code==='MAINTENANCE')return setStatus('idle');
        setStatus('error',error.message);throw error;
      }
    }
    function hello(accessToken) {
      return {type:'hello',accessToken,inviteCode:session.inviteCode,seatId:session.seatId,seatToken:session.seatToken,
        seats:Object.entries(session.controlled||{}).map(([seatId,seat])=>({seatId,seatToken:seat.seatToken}))};
    }
    function trackMatch(state){
      if(session.matchId===state.id)return;
      if(session.matchId){session.calls=0;delete session.pendingAI;}
      session.matchId=state.id;save();
    }
    async function recover() {
      const original=session;
      try{
        const state=await request('/v1/rooms/'+original.inviteCode+'/state?seatId='+encodeURIComponent(original.seatId),{seatToken:original.seatToken});
        if(leaving||!active||session!==original||status!=='reconnecting'||state.revision<(states[original.seatId]?.revision||0))return;
        trackMatch(state);states[original.seatId]=state;setStatus('reconnecting','HTTP 已同步 · 只读，正在重连 '+(config.serverUrl.startsWith('https:')?'WSS':'WS'));
      }catch{/* The socket reconnect remains scheduled. */}
    }
    async function connect() {
      if(disposed||!active||!session||socket&&(socket.readyState===0||socket.readyState===1))return;
      clearTimeout(reconnectTimer);setStatus(attempts?'reconnecting':'connecting',attempts?'正在恢复原座位':'正在连接服务器');
      const attempt=++epoch;
      let token;
      try{token=await authenticate();}
      catch(error){
        if(disposed||!active||attempt!==epoch)return;
        setStatus('error',error.message);
        if(!leaving&&attempts>0)reconnectTimer=setTimeout(connect,15000);
        return;
      }
      if(disposed||!active||attempt!==epoch)return;
      const wsUrl=normalizeServer(config.serverUrl).replace(/^http/,'ws')+'/v1/ws';
      const protocol=wsUrl.startsWith('wss:')?'WSS':'WS';
      if(typeof root.WebSocket!=='function')return setStatus('error','缺少 WebSocket API');
      try {socket=new root.WebSocket(wsUrl);} catch{return setStatus('error',protocol+' 连接失败');}
      const current=socket;
      current.onopen=()=>{if(current===socket)current.send(JSON.stringify(hello(token)));};
      current.onmessage=event=>{
        if(current!==socket)return;
        let message;try{message=JSON.parse(event.data);}catch{return;}
        if(message.type==='ready')return;
        if(message.type==='sync'){
          const next=message.states?.[session.seatId];
          if(!next||next.revision<(states[session.seatId]?.revision||0))return;
          if(!leaving&&status!=='online'&&visible)watch(true);
          trackMatch(next);attempts=0;states=message.states;setStatus('online','实时同步');return;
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
        if(leaving){leaveHandshake?.(false);return;}
        if(!active)return;
        if([4001,4401,4403,4404].includes(event.code)){active=false;setStatus('error',event.reason||'认证失败或座位已在别处恢复');return;}
        if(event.code===4408&&config.guest)config.guest.expiresAt=0;
        const delay=event.code===4429?30000:Math.min(15000,800*2**Math.min(attempts++,4))+Math.floor(Math.random()*400);
        setStatus('reconnecting',(event.code===4429?'连接频繁，':protocol+' 连接失败，')+Math.ceil(delay/1000)+' 秒后恢复原座位');
        recover();reconnectTimer=setTimeout(connect,delay);
      };
      current.onerror=()=>{if(current===socket&&status!=='online')setStatus(status,protocol+' 连接失败');};
    }
    function rejectRequests(error) {for(const pending of requests.values()){clearTimeout(pending.timer);pending.reject(error);}requests.clear();}
    function send(type,data={}) {
      if((leaving&&type!=='leave')||status!=='online'||!socket||socket.readyState!==1)return Promise.reject(Error('实时连接尚未就绪'));
      const requestId='r'+(++sequence);
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>{requests.delete(requestId);reject(Error('操作未确认，正在重新同步'));socket?.close();},type==='leave'?5000:12000);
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
      if(!session)return;
      delete session.controlled[targetSeatId];delete states[targetSeatId];await save();notify();
    }
    function disconnect() {
      epoch++;active=false;clearTimeout(reconnectTimer);rejectRequests(Error('联机已暂停'));
      if(socket){const old=socket;socket=null;old.close(1000,'客户端暂停');}
    }
    function suspend(){
      if(leaving)return;
      disconnect();setStatus(session?'offline':'idle',session?'座位已保留':'');
    }
    function resume(){
      if(!session||leaving||active)return;
      active=true;connect();
    }
    // One bounded recovery, using the regular authenticated hello. Normal retries
    // and AI actions stay paused until the server acknowledges leave or we give up.
    async function leaveRoom(){
      if(!session||leaving)return;
      leaving=true;clearTimeout(reconnectTimer);notify();
      let confirmed=false;
      try{
        if(status==='online'&&socket?.readyState===1){
          try{await send('leave');confirmed=true;}
          catch(error){if(error.code)throw error;}
        }
        if(!confirmed&&!disposed){
          disconnect();active=true;
          const restored=await new Promise(resolve=>{
            const timer=setTimeout(()=>leaveHandshake?.(false),6000);
            leaveHandshake=ok=>{clearTimeout(timer);leaveHandshake=null;resolve(ok);};
            connect();
          });
          if(restored){
            try{await send('leave');confirmed=true;}
            catch(error){if(error.code)throw error;}
          }
        }
      }catch(error){
        leaving=false;notify();throw error;
      }
      disconnect();session=null;states={};attempts=0;
      await save();
      leaving=false;
      setStatus('idle',confirmed?'已退出房间':'未能确认服务器离席，已在本机退出。原座位将由服务器回收。');
    }
    function setMainAvatar(avatar){if(session){session.mainAvatar=String(avatar||'');save();}}
    return {
      get config(){return {...config};},get session(){return session;},get status(){return leaving?'leaving':status;},get loading(){return loading;},get detail(){return [detail,locked?'原凭证未解锁，未覆盖旧档':volatile?'加密存储不可用，凭证仅本次有效':''].filter(Boolean).join(' · ');},
      get connected(){return !leaving&&status==='online';},get primaryState(){return session?states[session.seatId]:null;},
      state(seatId){return states[seatId]||null;},
      controls(seatId){return Boolean(session&&(session.seatId===seatId||session.controlled?.[seatId]));},
      get publicLobby(){return publicLobby;},nickname,listRooms,match:()=>joinRoom('',true),
      rematch:()=>send('rematch',{matchId:states[session.seatId]?.id}),
      get maintenance(){return !!config.official&&maintenance;},get info(){return info;},get retryable(){return retryable;},
      retry(){
        if(!retryable||!visible||disposed)return;
        retryable=false;info='正在重试…';onInfo(info);
        if(session&&status==='error'&&!socket)connect();
        return watch(true);
      },watch,switchMode,configure,createRoom,joinRoom,addSeat,suspend,leaveRoom,setMainAvatar,
      prepare(ready){return send('prepare',{ready});},leaveSeat,save,
      start(){return send('start');},
      act(seatId,action,expectedRevision,speech){return send('action',{seatId,action,expectedRevision,speech});},
      destroy(){disposed=true;watch(false);for(const controller of pendingFetches)controller.abort();leaveHandshake?.(false);disconnect();},
    };
  }
  root.RouletteOnline={create,read,normalizeServer,escInvite,KEY};
})(window);
