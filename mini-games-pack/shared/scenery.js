// 拼图图册 · 以固定种子绘制方形旅行明信片。各象限都留有可用于辨认拼块的纹理。
(function(root){
  'use strict';
  const skies=[
    ['拂晓','#7267ae','#ffc697','#906189','#523e69','#ffdc84'],
    ['海蓝','#4184c6','#b4efe4','#47849b','#26425c','#ffd689'],
    ['暮樱','#bd88bc','#ffc3bb','#b46882','#653d63','#fff1cd'],
    ['金秋','#d88351','#fff0a6','#af5844','#593f49','#ffe35e'],
    ['月夜','#14234d','#6267af','#444889','#222444','#e3f4ff'],
    ['薄荷','#44909e','#faeaca','#4a9182','#264253','#ffe6a7'],
    ['晚霞','#984767','#ffaf66','#984454','#412845','#ffe0a1'],
    ['雪霁','#6886b8','#f8edf1','#8691bd','#414971','#fcf8ec']
  ];
  const names=['灯塔','白帆','风车','林间小屋','热气球','松林','飞鸟','山城','花谷','双峰','湖畔'];
  function paint(ctx,size,idx) {
    const rng=root.SeleneAntiCheat.createSeededRng('postcard-'+idx);
    const scene=idx%11, [,top,light,mid,ink,sun]=skies[Math.floor(idx/11)];
    ctx.save();ctx.scale(size/400,size/400);
    function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
    function oval(x,y,w,h,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,7);ctx.fill();}
    function poly(c,...pts){ctx.fillStyle=c;ctx.beginPath();for(let i=0;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);ctx.closePath();ctx.fill();}
    function gradient(a,b,y,h){const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);rect(0,y,400,h,g);}
    gradient(top,light,0,245);
    const x=65+rng()*270, y=60+rng()*84;
    oval(x,y,40,40,sun);
    for(let i=0;i<68;i++) oval(rng()*400,rng()*195,1+rng(),1,'#fff9d998');
    for(let i=0;i<9;i++) {
      const u=rng()*400,v=20+rng()*130;
      oval(u,v,34,4,'#fff6df78');oval(u+17,v-6,19,4,'#fff6df78');
    }
    for(let layer=0;layer<3;layer++) {
      const pts=[-10,245];
      for(let i=-1;i<=10;i++) {
        const px=i*45,py=155+layer*35-rng()*65;
        pts.push(px,py);
      }
      pts.push(450,245);ctx.globalAlpha=.52+layer*.22;poly(layer===2?ink:mid,...pts);
    }
    ctx.globalAlpha=1;gradient(light,mid,241,159);
    for(let i=0;i<290;i++) {
      const u=rng()*400,v=241+rng()*160;
      rect(u,v,3+rng()*36,rng()*3+1,Math.abs(u-x)<35?sun:rng()<.5?'#fffddd64':'#301e5630');
    }
    const side=x>200?94:306;
    if(scene!==1) oval(side,254,95,17,ink);
    if(scene===0 || scene===2) {
      const k=side;
      poly('#fff0d1',k-23,251,k-12,130,k+12,130,k+23,251);
      for(let i=0;i<3;i++)rect(k-14-i*3,140+i*35,28+6*i,17,'#cf5344');
      rect(k-19,114,38,18,ink);rect(k-13,118,26,10,sun);poly(ink,k-24,114,k,95,k+24,114);
      if(scene===2){ctx.save();ctx.translate(k,134);ctx.rotate(.41);for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);rect(0,0,5,71,ink);rect(4,19,14,51,'#fff1cb');}ctx.restore();}
    } else if(scene===1){
      poly(ink,side-62,272,side+65,272,side+44,294,side-47,294);
      rect(side-2,129,4,148,ink);poly('#fff7d7',side-6,137,side-6,264,side-61,264);poly('#e7644c',side+4,154,side+52,262,side+4,262);
    } else if(scene===4){
      oval(side,110,44,53,'#d85542');oval(side,110,29,53,sun);oval(side,110,12,53,'#ed7359');rect(side-10,166,20,15,ink);
    } else if(scene===7 || scene===3){
      for(let i=0;i<(scene===7?6:1);i++) {
        const u=side+(scene===7?i*27-68:0), v=170+rng()*45,w=scene===7?14:39;
        rect(u-w,v,2*w,250-v,light);poly('#b74641',u-w-6,v,u,v-w,u+w+6,v);rect(u-6,v+10,12,14,ink);rect(u-4,v+12,8,10,sun);
      }
    } else {
      for(let i=0;i<9;i++) {
        const u=side-75+i*18,h=30+rng()*88;
        poly(i%2?mid:ink,u-24,248,u,248-h,u+24,248);
      }
    }
    for(let i=0;i<(scene===6?18:5);i++) {
      const u=rng()*400,v=rng()*125+40;
      poly(ink,u-10,v-5,u,v,u+8,v-6,u,v+4);
    }
    for(let j=0;j<2;j++) {
      const u=j*400;oval(u,412,160,70,ink);
      for(let i=0;i<(scene===8?100:40);i++) {
        const a=u+(1-2*j)*rng()*132,b=320+rng()*74+Math.abs(a-u)*.28;
        rect(a,b,2,65,ink);oval(a,b,3+rng()*6,3+rng()*6,[sun,mid,'#ff9275',light][i%4]);
      }
    }
    ctx.restore();
  }
  root.SeleneScenery={themes:Array.from({length:88},(_,i)=>({id:'postcard-'+i,
    name:skies[Math.floor(i/11)][0]+names[i%11],paint:(ctx,size)=>paint(ctx,size,i)}))};
})(window);
