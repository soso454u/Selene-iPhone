// 每章独立结算一次。主线按层固定地图，重试时保留学习路线的机会。
(function(root){
  'use strict';
  const length=5, chapters=60, total=length*chapters;
  const regions=['青苔','月影','余烬','流晶','沉星','霜痕','苍雷','雾隐','残阳','永夜','黑曜','终焉'];
  const gates=['石门','回廊','断桥','祭坛','王庭'];
  const names=['十字震地','斜角震地','近身震地','交替震地'];
  const directions=[[1,0],[-1,0],[0,1],[0,-1]];
  const diagonals=[[1,1],[-1,1],[1,-1],[-1,-1]];
  function cleared(rec={}){
    // 旧版只有通关计数。抵达第五层但没有通关的记录不能直接跳过首领。
    const count=rec?.chaptersCleared ?? (Number(rec?.clears)>0 ? 1 : 0);
    return Math.max(0,Math.min(chapters,Math.trunc(Number(count)||0)));
  }
  function chapter(n){
    const region=Math.floor((n-1)/5),gate=(n-1)%5;
    const pattern=n===chapters?3:(n-1)%4;
    return {name:regions[region]+gates[gate],first:(n-1)*length+1,last:n*length,pattern,attack:names[pattern]};
  }
  function slam(pattern,round){
    if(pattern===3)pattern=round%2;
    return {directions:pattern===2?directions.concat(diagonals):pattern===1?diagonals:directions,range:pattern===2?1:2};
  }
  // 7×7 中保留起点与楼梯，放柱子之前检查所有剩余格能互通。
  function connected(walls){
    const seen=new Set([38]),queue=[38];
    for(const pos of queue){
      for(const [dc,dr] of directions){
        const c=pos%7+dc,r=Math.floor(pos/7)+dr,id=r*7+c;
        if(c<0||r<0||c>6||r>6||seen.has(id)||walls.has(id))continue;
        seen.add(id);queue.push(id);
      }
    }
    return seen.size===49-walls.size;
  }
  function theme(f){
    // 每章前四层轮换场景，首领固定在深渊王座。
    const room=(f-1)%length;
    return room===length-1 ? 4 : (room+Math.floor((f-1)/(length*5)))%4;
  }
  function floorPlan(f,cfg,seed='campaign'){
    const rng=root.SeleneAntiCheat.createSeededRng(`dtx:${seed}:${f}`);
    const n=Math.ceil(f/length),room=(f-1)%length,depth=Math.floor((n-1)/12);
    const boss=room===length-1;
    const take=list=>list.splice(Math.floor(rng()*list.length),1)[0];
    const cells=Array.from({length:49},(_,i)=>i);
    // 领主像素图高于一格，给头顶和脚下的血条留出空间。
    const throne=boss?take([9,10,11,16,17,18]):-1;
    const reserved=new Set(boss?[throne-7,throne,throne+7]:[]);
    const options=cells.filter(i=>i%7>0&&i%7<6&&i>=7&&i<42&&i!==38&&!reserved.has(i));
    const walls=new Set();
    const count=3+((n+room)%3)+Math.min(2,depth);
    while(options.length&&walls.size<count){
      const id=take(options);walls.add(id);
      if(!connected(walls))walls.delete(id);
    }
    const tile=id=>({c:id%7,r:Math.floor(id/7)});
    const free=cells.filter(i=>!walls.has(i)&&i!==38&&i!==3&&!reserved.has(i));
    const runes=[];
    if(n>1){
      const near=free.filter(i=>i>=15&&i<38&&i%7>0&&i%7<6);
      for(const kind of boss||depth>=2?['heal','refresh']:[f%2?'heal':'refresh']){
        const id=take(near);free.splice(free.indexOf(id),1);runes.push({...tile(id),kind});
      }
    }
    const spawns=free.filter(i=>i<35&&i!==31);
    const enemies=[];
    const add=kind=>enemies.push({...tile(take(spawns)),kind});
    if(boss)enemies.push({...tile(throne),kind:'boss'});
    const types=['slime','archer','bomber'];
    const pool=f===1?types.slice(0,2):[...types,types[(room+n)%3],'slime'];
    const amount=Math.min(8,3+room+cfg.enemyCntAdd+Math.floor(depth/2)-(boss?2:0));
    for(let i=0;i<amount;i++)add(pool[Math.floor(rng()*pool.length)]);
    return {walls:Array.from(walls,tile),enemies,runes,boss,theme:theme(f),
      pattern:chapter(n).pattern,bossHp:8+depth+(f===total?2:0),lavaStep:cfg.lavaStep-Math.floor(depth/2)};
  }
  root.SeleneDungeonCampaign={length,chapters,total,cleared,chapter,theme,floorPlan,slam};
})(window);
