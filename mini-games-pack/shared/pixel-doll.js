// 所有姿势共用同一坐标系。按像素扫描线合成，最终每种颜色仅生成一条 SVG path。
(function(root){
  'use strict';
  const {sprites,items,looks}=root.SeleneDollParts;
  function paint(cfg,pal,pose=null) {
    const {mix,hair,skin,outfit,eye,bangs}=pal;
    const grid=Array(6400).fill('');
    const ink='#241a29',white='#fffaf2',pink='#ed7093',gold='#ffd268';
    const skin0=skin.fill, skin1=mix(skin.shade,'#ff8990',.35),skin2=mix(skin.shade,'#af4b56',.57);
    const h1=mix(hair.dark,ink,.58),h2=mix(hair.dark,hair.main,.46),h3=hair.main,h4=mix(hair.main,hair.hi,.48),h5=hair.hi;
    const c=outfit.main, dark=mix(c,ink,.54),mid=mix(c,ink,.23),light=mix(c,white,.41),accent=outfit.accent;
    const hs=cfg.hairStyle||0,sp=cfg.species||0,hat=cfg.headAcc||0,gl=cfg.glasses||0;
    const [top,print,bottom]=looks[cfg.outfit]||looks[0];
    const step=pose?.step||0,slide=pose?.slide||0,air=pose?.air;
    let flip=false,dx=0,dy=0;
    function dot(x,y,col){x=Math.round((flip?79-x:x)+dx);y=Math.round(y+dy);if(x>=0&&x<80&&y>=0&&y<80)grid[y*80+x]=col}
    function rect(col,x,y,w=1,h=1){for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(x+i,y+j,col)}
    function oval(col,x,y,rx,ry){for(let j=-ry;j<=ry;j++){const w=Math.round(rx*Math.sqrt(1-(j/(ry+.3))**2));rect(col,x-w,y+j,2*w+1)}}
    function poly(col,...v){
      const ys=v.filter((_,i)=>i%2);
      for(let y=Math.floor(Math.min(...ys));y<Math.max(...ys);y++) {
        const xs=[];
        for(let i=0,j=v.length-2;i<v.length;j=i,i+=2) {
          const a=v[i+1],b=v[j+1];
          if((a>y+.5)!==(b>y+.5))xs.push(Math.round(v[i]+(v[j]-v[i])*(y+.5-a)/(b-a)));
        }
        xs.sort((a,b)=>a-b);for(let k=0;k<xs.length;k+=2)rect(col,xs[k],y,xs[k+1]-xs[k]);
      }
    }
    function both(fn){for(const d of [1,-1]){flip=d<0;fn(d)}flip=false}
    function sprite(name,x,y,outline=true){
      const cells=sprites[name];if(!cells)return;
      if(outline)for(const [u,v] of cells)rect(ink,x+u-1,y+v-1,3,3);
      for(const [u,v,col] of cells)dot(x+u,y+v,col);
    }
    function outline(){
      const src=grid.slice();
      for(let i=80;i<6320;i++)if(src[i])for(const d of [-80,80,-1,1])if(!src[i+d])grid[i+d]=ink;
    }
    const hairLayer=root.SeleneDollHair({rect,poly,oval,both,dot,hs,bangs,h1,h2,h3,h4,h5,skin0,skin1,pose,ink,accent});
    const long=[0,5,11,20,24].includes(hs),twin=[1,7].includes(hs),bob=[3,4,18].includes(hs);
    function locks() {
      both(d=>{
        if(!pose&&(long||bob)){
          const end=long?(hs===20?60:56):hs===18?45:39;
          poly(h1,21,18,38,24,36,end-2,29,end+1,26,end-3,21,end,22,end-5,17,end-2,20,31);
          poly(h2,23,20,30,28,25,end-2,21,end-6,23,end-10,19,end-9,22,30);
          if(long)poly(h3,24,34,26,37,23,45,25,53,21,48,23,41);
        }
        if(twin || (!pose&&d<0&&[6,17].includes(hs))){
          const y=hs===7?28:hs===21?14:19, shift=pose?pose.sway*d*4:0;
          poly(h1,25,y,15,y-3,10,y+3,10+shift,y+18,6+shift,y+22,13+shift,y+21,17+shift,y+30,20,y+14,26,y+10);
          poly(h3,21,y,15,y-1,12,y+4,12+shift,y+18,16+shift,y+15,17+shift,y+24,19,y+7);
          poly(h4,15,y+2,17,y+1,14+shift,y+13,13,y+7);rect(accent,17,y,5,4);rect(white,18,y,2,2);
        }
        if(hs===8||hs===21||hs===2){
          const x=hs===2?23:18,y=hs===2?11:hs===8?27:13;
          oval(h1,x,y,9,9);oval(h3,x-1,y-2,7,6);oval(h4,x-3,y-4,4,2);rect(h5,x-4,y-5,3,1);
        }
        if((hs===9&&d===(pose?-1:1))||(hs===22&&d===(pose?1:-1))) for(let i=0;i<5;i++){
          const x=19+i%2+(pose?Math.round(pose.sway*d*i):0),y=34+i*5;oval(ink,x,y,5,4);oval(h2,x,y,4,3);rect(h4,x-2,y-2,3,2);if(i===4)rect(pink,x-3,y+2,6,3);
        }
      });
    }
    function legs(){
      if(pose && slide>.5) {
        if(sp===6)foxTail(true);
        // 滑铲时腿向侧前伸，鞋底向镜头，身体与头部不缩放。
        poly(ink,26,62,47,58,58,64,68,69,63,77,32,76,22,71);
        poly(mid,27,63,42,61,52,65,62,72,35,74,25,70);
        poly(dark,30,70,46,66,63,72,39,74);
        for(const [x,y] of [[60,64],[49,69]]) {
          rect(ink,x-1,y-1,13,9);rect(white,x,y,11,7);rect(mid,x+2,y+1,8,5);rect(accent,x+4,y+2,5);
        }
        return;
      }
      both(d=>{
        const lift=pose?(air?(d===1?6:12):Math.max(0,step*d)*11):0;
        dy=-lift+slide*lift;dx=pose?step*1.5+slide*(d===1?15:6):0;
        if(pose)rect(mid,30,51+lift,9,12);
        const skirt=['frill','plaid','skirt','shorts'].includes(bottom);
        rect(ink,29,61,10,13);rect(skin1,30,62,8,10);rect(skin0,31,64,6,6);rect(white,30,68,8,4);rect('#cebccb',30,68,8);
        poly(ink,28,70,38,70,39,76,37,78,23,78,23,74);rect('#a08b9a',25,74,12,3);rect(white,25,74,12,2);rect(white,28,72,8,3);rect(dark,31,71,6,2);rect(light,32,72,3);
        if(pose){rect(dark,26,72,11,4);rect(c,28,73,7);rect(accent,28,75,7)}
        if(!skirt){
          const l=bottom==='slim'?29:25;
          poly(ink,l+4,53,41,53,40,71,37,73,l,73,l-1,69,l+2,66);
          poly(mid,l+4,54,40,54,38,70,l+1,71,l+3,67);
          poly(c,l+5,55,38,55,34,64,35,67,l+2,70);
          poly(dark,39,57,38,71,32,71,36,68,33,68);
          rect(light,l+5,58,2,6);rect(light,l+3,69,4);rect(dark,l+1,71,7);
          if(bottom==='stripe')rect(white,l+4,57,2,11);
          if(bottom==='cargo'){rect(dark,l+2,60,7,6);rect(light,l+2,60,7,2);dot(l+5,62,gold)}
        }
        dx=dy=0;
      });
      // 背面从腿到裙摆之间穿出，抬腿时收短同侧尾根，露出鞋底。
      if(sp===6&&pose)foxTail(true);
      if((!pose||slide<=.5)&&['skirt','plaid','frill','shorts'].includes(bottom)){
        dx=Math.round(step*2-slide*6);dy=Math.round(slide*11-Math.abs(step));
        const hem=bottom==='frill'?66:bottom==='shorts'?60:64;
        poly(ink,29,51,51,51,56,hem-1,49,hem+1,31,hem+1,24,hem-1);
        poly(dark,30,52,50,52,54,hem-2,45,hem,31,hem-1,26,hem-2);
        for(let x=28;x<=49;x+=5){poly(mid,x+2,54,x+5,54,x+4,hem-2,x-1,hem-2);rect(c,x+1,56,2,hem-58);if(bottom==='plaid')rect(light,x+2,56,1,6)}
        rect(light,27,hem-3,26);if(bottom==='frill')for(let x=26;x<54;x+=4)rect(white,x,hem-2,3,2);
      }
    }
    // 摆臂与同侧腿反相。肩、肘、腕和袖口共用关节点。
    function sleeve(d,shirt,sh){
      const swing=step*d, reach=air?5:0;
      const ex=Math.round(23-2*swing-reach-slide*4),ey=Math.round(49+3*swing-reach);
      const x=Math.round(21+3*swing-reach-slide*6),y=Math.round(51+6*swing-reach-slide*4);
      const cuff=top==='robe'?6:top==='puff'?5:4;
      const shade=swing<-.3?sh:shirt;
      const line=(color,ax,ay,bx,by,r)=>{
        const n=Math.max(1,Math.abs(ax-bx),Math.abs(ay-by));
        for(let i=0;i<=n;i++)oval(color,Math.round(ax+(bx-ax)*i/n),Math.round(ay+(by-ay)*i/n),r,r);
      };
      line(ink,31,43,ex,ey,5);line(ink,ex,ey,x,y,cuff);
      line(sh,31,43,ex,ey,4);line(sh,ex,ey,x,y,cuff-1);
      line(shade,30,42,ex,ey-1,3);line(shade,ex,ey-1,x,y-1,cuff-2);
      rect(light,ex-2,ey-3,3);oval(ink,x,y+2,4,3);oval(skin1,x,y+2,3,2);rect(skin0,x-2,y+2,4,2);
      rect(dark,x-cuff,y-2,cuff*2,3);rect(top==='robe'?gold:light,x-cuff+1,y-2,cuff*2-2);
    }
    function clothes(){
      const pale=['sailor','shirt','bib','vest','apron','coat'].includes(top), shirt=pale?'#fff3e6':c;
      const sh=pale?'#d6bac0':mid;
      both(d=>{
        if(pose)return sleeve(d,shirt,sh);
        const x=23,y=56;
        poly(ink,29,42,35,44,x+4,y+4,x-3,y+2,x-3,y-3);
        oval(skin1,x+1,y,3,4);oval(skin0,x+1,y,2,3);
        poly(ink,32,40,26,43,19,51,28,56,34,46);
        poly(sh,31,41,26,45,21,51,28,54,34,45);
        poly(shirt,32,42,27,44,23,50,29,52);
        if(top!=='tee'&&top!=='shirt') {poly(sh,22,49,29,51,27,56,19,54);rect(dark,20,54,7,2);rect(c,21,54,4)}
        if(top==='puff')oval(light,26,48,5,4);
        if(top==='cape')poly(dark,32,40,16,59,27,58,36,46);
      });
      poly(ink,29,41,37,38,44,38,51,41,53,56,27,56);
      poly(sh,30,42,50,42,51,55,29,55);
      poly(shirt,31,42,49,42,48,52,37,54,30,53);
      rect(skin1,36,38,8,5);rect(skin0,38,40,5,3);
      poly(dark,33,41,39,43,47,41,44,45,36,45);
      rect(light,31,46,1,4);rect(sh,29,54,21);
      if(['blazer','vest','jacket','coat','bib','robe','knit'].includes(top))both(()=>{
        poly(mid,29,42,33,41,40,48,38,55,29,55);poly(c,30,43,33,42,38,49,37,53,30,52);rect(light,31,44,2,6);
      });
      if(top==='hood'){both(()=>{poly(dark,29,40,39,44,38,47,27,42);rect(white,34,45,1,5)})}
      if(top==='sailor'||print==='bow'){both(()=>poly(dark,28,41,35,42,40,46,35,47));}
      if(top==='robe'){
        poly(dark,30,41,33,41,46,53,43,54);poly(light,47,41,50,41,36,54,34,53);
      }
      if(pose){backPanel();return}
      switch(print){
        case 'bow':sprite('bow',34,45);break;
        case 'tie':poly(dark,38,44,42,44,43,52,40,54,37,52);rect(accent,38,44,4,2);break;
        case 'belt':rect(ink,29,51,22,3);rect(gold,38,51,4,3);break;
        case 'button':for(let y=45;y<54;y+=3)rect(gold,39,y,2,2);break;
        case 'lace':case 'scarf':rect(white,31,44,18,2);for(let x=32;x<49;x+=4)rect(accent,x,46,2,3);break;
        case 'pocket':rect(mid,33,50,14,4);rect(light,35,50,10);break;
        case 'zip':case 'stud':rect(white,39,44,1,11);for(let y=45;y<54;y+=3)rect(gold,44,y,2,1);break;
        case 'strap':rect(c,32,46,16,9);both(()=>{rect(mid,32,41,3,10);rect(gold,33,47,2,2)});break;
        case 'sport':rect(white,36,46,8,2);rect(white,41,47,2,6);break;
        case 'cross':rect('#d34362',43,46,7,3);rect('#d34362',45,44,3,7);break;
        case 'print':rect(white,34,47,11,5);sprite('heart',36,46,false);sprite('star',42,45,false);rect(white,34,53,6);break;
        default:sprite(({moon:'crescent',space:'star'})[print]||print,36,45,false);
      }
    }
    function face(){
      const jaw=[0,-1,1,2,4][cfg.faceShape||0];
      both(()=>{
        const ext=[1,4,3,1,1,4,2,1][cfg.earStyle||0];
        oval(skin2,23,31,3+ext,4);oval(skin0,22,31,2+ext,3);rect(skin1,20,31,3,2);
        if([1,5].includes(cfg.earStyle)||sp===4||sp===5)poly(skin1,16,27,24,29,24,35,20,33);
      });
      poly(skin2,22,18,57,18,57,33,53,37,47+jaw,40,33-jaw,40,25,36,22,32);
      poly(skin1,23,18,56,18,56,33,52,36,47+jaw,39,33-jaw,39,25,35,23,31);
      poly(skin0,25,21,53,21,54,33,50,36,46+jaw,39,34-jaw,39,26,35);
      both(d=>{
        const es=cfg.eyeStyle||0;
        rect(skin2,28,23,6);rect(skin1,27,24,2);
        if(es===1||(es===6&&d<0)){rect(ink,28,29,7);rect(ink,29,28,5);rect(ink,27,30,2)}
        else {
          const y=[4,8,14].includes(es)?28:es===10?27:26;
          const col=es===12&&d<0?{top:'#733548',mid:'#cd6f3d',bot:gold}:eye;
          rect(white,26,y+1,10,32-y);rect(ink,28,y,7,33-y);rect(ink,26,y,10,2);rect(ink,28,y-1,5);rect(ink,25,y-1,2,2);
          rect(col.top,29,y+2,5,31-y);rect(col.mid,29,31,5,2);rect(col.bot,30,32,3);rect(ink,31,y+1,2,3);
          rect(white,28,y+1,2,2);rect(white,33,31);rect(skin1,29,33,5);
          dot(28,32,skin0);dot(34,32,skin0);rect(ink,29,32,5);rect(col.bot,30,31,2);dot(32,30,white);
          if(es===2||es===14)rect(ink,24,y-2,2,2);
          if(es===2)rect(skin0,29,32,5);
          if(es===8)rect(skin0,28,31,7,2);
          if(es===11)rect(col.bot,29,32,5);
          if(es===3||es===7)rect(white,30,30,2);
          if(es===5)sprite('heart',28,27,false);
          if(es===9||es===11){rect(white,31,28,1,4);rect(white,30,29,3)}
          if(es===13||es===7)rect('#9bd9fa',26,32,2,2);
          if(es===15){rect(ink,26,26,10,6);rect('#50eafa',27,28,8)}
        }
        switch(cfg.blush||0){
          case 0:case 1:oval(cfg.blush?'#f6a288':'#ffa5b5',28,34,3,1);rect('#ffd4c9',27,34);break;
          case 2:for(const x of [27,29,32])dot(x,33+x%3,skin2);break;
          case 3:if(d===1){rect('#f1bc86',25,33,6,3);rect(white,27,33,2,3)}break;
          case 4:rect(pink,26,33,4,2);rect(pink,27,35,2);break;
        }
        if(cfg.earStyle===3){oval(skin2,20,35,2,3);oval(skin0,20,35,1,2)}
        if(cfg.earStyle>=4){rect(ink,20,34,3,4);rect([gold,white,'#5ddfee',white][cfg.earStyle-4],20,34,2,3)}
      });
      switch(cfg.noseStyle){
        case 1: dot(39,33,skin1);break;
        case 2: rect(skin2,38,33,4);rect(skin1,39,32,2);dot(39,32,white);break;
        case 3: rect(skin2,39,33,2);dot(41,32,skin1);break;
        case 4: rect('#e2a871',36,32,8,2);rect('#ffe1b4',39,32,2,2);break;
        case 5: rect(ink,38,32,4);rect(ink,39,33,2);dot(39,32,white);break;
        case 6: rect(skin1,39,31,1,3);dot(40,33,skin2);break;
      }
      // 鼻子和嘴巴之间留一行肤色，头像放大时保留每种表情的轮廓。
      const lip='#ac455f';
      switch(cfg.mouthStyle||0){
        case 0: rect(lip,37,36,2);dot(39,35,lip);rect(lip,40,36,2);break;
        case 1: rect(lip,38,36,4);dot(37,35,lip);dot(42,35,lip);break;
        case 2: rect(lip,36,35,8);rect(lip,37,36,6,2);rect(pink,38,37,4);break;
        case 3: rect(lip,39,36,2);break;
        case 4: rect(lip,39,35,2);dot(41,36,lip);rect(lip,39,37,2);break;
        case 5: rect(lip,37,35,6);rect(lip,39,36,4,2);rect(pink,39,36,3,3);break;
        case 6: rect(lip,37,35,6,2);rect(white,38,35,2);dot(38,36,white);rect(pink,40,37,2);break;
        case 7: rect(lip,38,36,4);rect(lip,42,35,2);break;
        case 8: rect(lip,36,35,8,2);rect(white,37,35,6);rect(lip,38,37,4);break;
        case 9: // 委屈波浪嘴：下垂嘴角、双拱和中间收紧的唇线
          both(()=>{rect(lip,35,36,1,2);rect(lip,36,35,3);rect(lip,38,36,2)});
          break;
        case 10: rect(lip,38,36,4,2);rect(pink,39,37,2);dot(40,36,white);break;
        case 11: rect(lip,38,36,4);rect('#71ae58',41,36,4);rect('#679448',45,35,3);break;
        case 12: rect(lip,38,35,4,3);rect(pink,39,36,2);break;
        case 13: rect(lip,37,36,6,2);rect(lip,41,35,3);rect(white,39,36,4);dot(43,34,lip);break;
      }
    }
    function head(){
      // 发顶的轮廓只由发型控制，换刘海不会产生额外的尖角。
      oval(h1,39,23,21,17);oval(h2,39,21,20,17);oval(h3,39,21,18,16);
      if([4,12,15,23,25,26].includes(hs))both(()=>{
        poly(h2,23,13,17,13,20,17,14,22,21,21,16,30,23,27,21,35,28,29);
        poly(h3,24,14,18,19,23,18,18,23,23,22,20,30,28,21);
      });
      if(hs===4)both(()=>poly(h2,23,24,25,35,18,41,21,40,15,44,29,43,30,29));
      if(hs===17){oval(h1,39,8,7,6);oval(h3,38,7,5,4);rect(gold,32,9,15,2)}
      if(pose)hairLayer.back();
      else {face();hairLayer.front()}
      if(hs===23)poly(h1,26,16,34,9,31,15,26,22);
      if(hs===24)both(()=>{poly(h4,18,27,23,32,17,39,19,32);rect(h5,19,32,2,3)});
      if(hs===19){oval(h2,39,12,14,6);rect(h3,29,9,14,2)}
      if(hs===15||hs===25)for(let i=0;i<5;i++)poly(h2,22+i*6,14,26+i*6+(hs===25?4:0),3+i%2*3,31+i*6,13);
      if(hs===26)for(let i=0;i<4;i++)oval(h4,30+i*6,11+i%2*2,2,1);
      if(!pose&&(hs===24||hs===11))both(()=>{poly(h2,19,24,23,30,20,36,25,44,20,51,23,55,17,53,19,44,16,38);poly(h4,18,32,21,37,23,43,19,40);rect(h5,20,39,2,2)});
    }
    function extras(){
      both(()=>{
        if([1,6].includes(sp)||hat===16||hs===21){poly(ink,19,17,19,4,33,12);poly(h3,21,14,21,6,31,12);poly(pink,22,13,22,9,27,13)}
        if(sp===2||hat===17){poly(ink,24,16,19,4,21,1,26,1,32,13);poly(white,25,15,21,4,22,2,25,2,30,13);poly('#f485a6',26,14,23,4,25,5,29,13)}
        if(sp===3||sp===7){oval(ink,21,14,6,sp===7?10:6);oval(h3,21,14,5,sp===7?9:5);oval(skin1,21,14,3,4)}
        if(sp===4||hat===6)sprite('horn',23,4);
        if(sp===8){poly(gold,25,14,19,3,25,7,28,4,29,13);rect('#dc7258',23,10,5,3)}
        if(sp===9||hat===11)sprite('headphone',16,23);
        if(hat===19){poly(ink,29,10,24,3,26,3,31,10);oval(gold,24,3,3,2)}
        if(!pose&&hat===14){rect(ink,25,11,15,3);rect(ink,25,12,10,6);rect('#59617f',26,13,8,3);rect(white,27,13,2)}
      });
      if(sp===5||hat===5||hat===18){oval(hat===18?ink:'#f2af32',40,4,15,3);oval(hat===18?'#a94ac0':'#fff8a7',40,4,13,2);oval(h2,40,5,10,1)}
      if([4,8,9,12].includes(hat)){
        oval(dark,39,12,21,8);oval(c,38,10,19,7);rect(light,24,9,11,2);
        if(hat===4){rect(dark,43,1,3,4);sprite('star',24,10,false)}
        if(hat===8){poly(dark,23,12,39,0,57,6,45,6,53,15);rect(gold,21,14,38,2);oval(ink,39,17,26,2)}
        if(hat===9){oval(white,40,3,4,3);rect(light,19,14,41,5);for(let i=20;i<60;i+=3)rect(c,i,14,1,5)}
        if(hat===12){poly(ink,28,14,57,14,66,20,37,19);poly(mid,30,15,57,15,63,19,38,18);sprite('star',31,6,false)}
      }
      if(hat===13){rect(white,20,14,39,4);rect(pink,21,15,37,2)}
      const deco={1:['crescent',20,16],2:['crown',34,2],3:['bow',16,10],7:['flower',19,15],10:['star',20,16],15:['tiara',36,2],17:['bow',21,10]}[hat];
      if(deco){
        flip=!!pose && [1,3,7,10,17].includes(hat);
        sprite(...deco);flip=false;
      }
      if(!pose&&gl){
        if(gl===5){poly(ink,27,32,53,32,47,40,33,40);rect('#41394c',31,34,18,3);rect('#726079',32,34,16)}
        else {
          both(d=>{
            if((gl===11||gl===4)&&d<0)return;
            const rim=gl===9||gl===11?gold:gl===6?'#df9c89':ink;
            if([1,9,11].includes(gl)){
              rect(rim,25,24,12);rect(rim,24,25,1,8);rect(rim,37,25,1,8);rect(rim,26,33,10);rect(white,26,26,2);if(gl===11)rect(gold,23,31,1,8);
            }else {
              poly(rim,gl===10?20:23,24,39,25,37,33,34,35,27,34,24,31);rect('#383242',26,26,10,6);rect('#625569',27,26,7);rect('#fff0ed',27,27,2);
              if(gl===3||gl===7)sprite(gl===3?'star':'heart',28,26,false);
              if(gl===8)rect('#57fffd',24,28,16,2);
            }
          });
          if(gl!==11)rect(ink,37,26,6,2);
        }
      }
    }
    // 背面使用各自的领型、下摆和背饰。避开正面的领带、拉链和口袋。
    function backPanel(){
      const flutter=Math.round(pose.sway*3), edge=slide>.5?56:63;
      const trim=top==='robe'?gold:accent;
      rect(mid,29,41,22,15);rect(c,30,42,19,12);rect(light,30,44,2,8);
      rect(dark,29,54,22,2);
      both(d=>{
        const edgeY=55+Math.round(d*step*2);
        poly(mid,29,43,34,48,36,edgeY,27,edgeY,29,50);
        poly(dark,28,edgeY-1,40,54,40,56,27,edgeY+1);
        if(d*step>.2)poly(light,29,48,35,51,29,50);
      });
      if(top==='sailor'){
        rect(white,29,41,22,14);rect(mid,29,40,22,11);rect(c,30,41,20,9);
        rect(white,31,48,18);both(()=>rect(white,31,42,1,7));
        sprite(print==='bow'?'bow':'star',print==='bow'?34:36,49);
      } else if(top==='cape'){
        poly(ink,28,39,52,39,61+flutter,edge,50,edge-1,41,edge+2,33,edge-1,19+flutter,edge);
        poly(dark,29,40,51,40,59+flutter,edge-2,50,edge-3,41,edge,33,edge-3,21+flutter,edge-2);
        poly(c,31,40,49,40,53+flutter,edge-5,38,edge-2,26+flutter,edge-5);
        both(()=>{poly(mid,33,43,34,49,28,edge-4,25,edge-4);rect(gold,30,edge-4,3)});
        if(print==='flower'&&bottom==='frill'){
          // 森林精灵：叶脉从肩头延伸到斗篷下摆。
          both(()=>{poly('#42856b',29,44,39,50,36,53,28,49);rect('#acdf95',31,48,4,2)});
          sprite('flower',36,45,false);
        }else if(print==='flower'){
          rect(light,29,48,22,4);sprite('flower',36,45,false);
        }else if(print==='heart'){
          poly('#a72d49',27,41,53,41,48,49,40,53,32,49);
          poly('#ed5262',29,41,51,41,46,48,40,51,34,48);
          sprite('heart',36,45,false);
        }else sprite(print==='star'?'crescent':print==='tie'?'star':'heart',36,44,false);
        rect(gold,39,edge-3,3,2);
      } else if(top==='robe'){
        both(()=>{poly(mid,29,41,24,43,14,57,27,61,34,47);poly(c,28,43,17,55,26,58,33,46);
          poly(trim,17,54,28,57,27,59,16,56);rect(trim,29,49,11,3);
          poly(dark,37,51,40,54,28+flutter,edge,26+flutter,edge-4);
          poly(trim,37,52,39,53,29+flutter,edge-2,28+flutter,edge-3)});
        if(print==='tie')sprite('bow',34,47);
        else if(print==='scarf'){
          rect(white,28,49,24,4);rect(light,37,48,6,6);rect(white,41,52,3,6);
        }else if(print==='cross'){
          both(()=>poly(gold,28,42,31,42,41,49,39,51));
          rect(dark,36,48,8,3);rect(gold,39,47,2,5);
        }else if(print==='button'){
          rect(dark,39,41,2,13);for(let y=44;y<=52;y+=4)rect(gold,37,y,6,2);
        }else sprite(print==='flower'?'flower':print==='moon'?'crescent':'star',36,45);
      } else if(top==='hood'){
        poly(dark,27,40,52,40,52,45,45,51,34,51,27,46);poly(light,29,40,51,40,49,45,41,49,31,45);
        rect(c,32,42,15,3);rect(trim,32,53,16);
        if(print==='space')sprite('star',36,45);
        if(print==='lace')both(()=>sprite('bunny',31,45));
        if(print==='zip')both(()=>{rect(dark,30,46,4,8);rect('#67efff',31,47,2,5)});
      } else if(top==='bib'||top==='apron'){
        rect(white,29,40,22,13);both(()=>{poly(mid,29,40,33,40,50,52,47,54);rect(c,29,51,11,5)});
        if(print==='pocket'){rect(dark,33,48,14,7);rect(light,34,49,12,2);dot(40,52,gold)}
        else if(print==='heart'&&top==='apron'){rect('#d34362',35,48,10,3);rect('#d34362',38,45,4,9)}
        else sprite(print==='strap'?'star':print==='lace'?'bow':'heart',print==='lace'?34:36,48,false);
      } else if(top==='vest' && print==='zip'){
        rect('#1e2035',28,40,24,16);both(()=>{rect('#53edf3',29,42,3,9);rect('#516086',32,43,3,10)});
        poly('#5ad8ff',35,43,45,43,39,48,44,48,36,54,39,49,35,49,40,45);rect(white,37,43,5);
      } else if(print==='sport'&&top==='jacket'&&bottom==='stripe'){
        both(()=>{poly(white,28,42,40,48,40,51,28,45);poly(light,28,47,40,53,40,55,28,49)});
      } else if(print==='sport'){
        rect(white,34,44,5,2);rect(white,37,46,2,2);rect(white,34,48,5);rect(white,34,49,2,2);rect(white,34,51,5);
        for(const y of [44,48,51])rect(white,41,y,5);rect(white,44,44,2,8);both(()=>rect(trim,30,43,2,10));
        if(top==='jacket')both(()=>rect(dark,28,52,12,3));
      } else if(top==='coat'||top==='blazer'){
        poly(mid,29,49,51,49,55,edge-2,40,edge-4,25,edge-2);rect(dark,28,51,24,2);rect(light,36,51,8,2);
        rect(light,39,42,1,8);both(()=>rect(gold,32,51,2,2));
        if(print==='strap'){
          poly(dark,27,41,53,41,55,48,40,51,25,48);
          poly(light,28,41,52,41,53,47,40,49,27,47);rect(gold,39,46,2,2);
        }
        if(print==='button')both(()=>{rect(white,29,43,4,7);rect(gold,30,47,2,2)});
        if(print==='tie')both(()=>{rect(gold,27,43,9,2);rect(gold,30,46,6,2)});
        if(print==='cross'){rect('#fffafa',30,40,20,10);rect('#d6425a',36,44,8,3);rect('#d6425a',39,42,2,7)}
        if(print==='crown'||print==='flower')sprite(print,35,42,false);
      } else if(top==='jacket'){
        both(()=>{poly(dark,28,41,40,46,40,49,28,44);rect(trim,29,53,11)});
        if(print==='stud')for(let i=29;i<51;i+=4)rect(gold,i,43,2,2);
        if(print==='zip')rect(white,30,46,20,2);
        if(print==='pocket')rect(light,34,45,12,6);
        if(print==='belt'){
          rect(ink,29,52,22,3);
          if(bottom==='cargo')both(()=>{poly(white,27,44,39,47,39,50,29,48);rect(gold,34,50,5,1)});
        }
      } else {
        const mark={moon:'crescent',lace:'bow',tie:'star',print:'heart',button:'flower'}[print]||print;
        if(print==='scarf'){
          rect(accent,27,39,26,4);poly(accent,46,40,57,40,67,43+flutter,65,47+flutter,46,44);
        }else sprite(mark,mark==='bow'?34:36,44,false);
        if(top==='puff'){
          if(print==='lace')for(let x=28;x<52;x+=4)rect(white,x,48,3,3);
          if(print==='heart'&&bottom==='skirt')both(()=>rect(white,31,42,3,11));
          sprite('bow',34,51);
        }
        if(top==='vest'&&print==='tie')rect(dark,29,52,22,3);
        if(top==='vest'&&print==='stud'){
          for(let y=44;y<=52;y+=4)for(let x=32;x<=48;x+=4)rect((x+y)%8?gold:white,x,y,2,2);
        }
        if(top==='vest'&&print==='cross'){
          both(()=>poly(dark,27,42,40,46,40,54,30,50));rect('#76ecff',37,46,6,5);
        }
        if(top==='shirt'&&print==='space'){
          oval(gold,40,46,4,4);both(()=>{rect(white,30,50,10,2);rect(light,32,53,6)});
        }
        if(top==='knit')for(let x=31;x<50;x+=4)rect(light,x,52,2,3);
      }
    }
    // 一条狐尾，根部从腰后探出。沿弧线取圆截面，先描整条外边再铺毛色。
    function foxTail(back=false){
      const sway=pose?.sway||0;
      const lift=Math.max(0,-step);
      const tuck=back?slide:0;
      const baseX=back?40+step*1.5:51;
      const baseY=back?55-Math.abs(step)*2:49;
      const tipY=74-3*lift-(air?4:0)-3*tuck+1.5*sway;
      const points=[];
      for(let i=0;i<=40;i++){
        const t=i/40, u=1-t;
        const x=baseX+(back?29:20)*(t*t*(1.75-.75*t))+sway*6*t*t-61*tuck*t;
        const y=baseY+(tipY-baseY)*(t+1.58*t*u*(1-2*t))+tuck*8*u;
        const r=2.1*u+5.6*Math.sin(Math.PI*t)**.86*t**.45;
        points.push({x:Math.round(x),y:Math.round(y),r:Math.round(r),t});
      }
      for(const {x,y,r} of points)oval(ink,x,y,r+1,r+1);
      const shade=mix(h2,h3,.48),snow=mix(h5,white,.77);
      for(const {x,y,r,t} of points){
        for(let j=-r;j<=r;j++)for(let k=-r;k<=r;k++){
          if(j*j+k*k>(r+.3)**2)continue;
          const side=(j-.44*k)/(r+1);
          const tuft=t+(k+j*.35)/36>.81+.045*Math.cos(j*1.7);
          const color=tuft?(side>.36?h4:snow):side>.6?h2:side>.24?shade:side<-.52?h4:h3;
          dot(x+k,y+j,color);
        }
      }
    }
    if(sp===6&&!pose)foxTail();
    if(!pose)locks();
    legs();
    dx=Math.round(-slide*6-step*1.5);dy=Math.round(slide*13-Math.abs(step)*2);clothes();
    dy=pose?Math.round(-Math.abs(step)*2+slide*13):0;dx=pose?Math.round(step-slide*10):0;
    if(pose)locks();
    head();extras();dx=dy=0;
    if(!pose&&cfg.handItem)sprite(items[cfg.handItem],13,[1,6,10,15].includes(cfg.handItem)?45:53);
    outline();
    return grid;
  }
  function svg(cfg,pal,portrait=false,box){
    const grid=paint(portrait ? {...cfg,handItem:0} : cfg,pal), paths=new Map();
    const frame=box||(portrait ? '12 -1 56 56' : '0 0 80 80');
    for(let i=0;i<6400;){const col=grid[i];if(!col){i++;continue}let j=i+1;while(j%80&&grid[j]===col)j++;
      paths.set(col,(paths.get(col)||'')+`M${i%80} ${Math.floor(i/80)}h${j-i}v1H${i%80}z`);i=j;}
    const bg=['#f2eaff','#ffe9e8','#fff9ee','#383450'][cfg.bg];
    let scene=bg?`<path fill="${bg}" d="M0 -1h80v81H0z"/><ellipse cx="40" cy="77" rx="24" ry="2" fill="#b45a8640"/>`:'';
    if(bg&&cfg.bg!==2)for(const [x,y] of [[9,15],[69,27],[11,39],[67,60],[7,58],[58,6]])scene+=`<path fill="${cfg.bg===1?'#ff97ad':'#fff'}" d="M${x} ${y}h2v2h2v2h-2v2h-2v-2h-2v-2h2z"/>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${frame}" shape-rendering="crispEdges">${scene}${[...paths].map(([color,d])=>`<path fill="${color}" d="${d}"/>`).join('')}</svg>`;
  }
  function runner(cfg,pal){
    const cache=new Map();
    return (stride,jumping,slide)=>{
      const crouch=Math.round(slide*5)/5;
      const phase=jumping?0:Math.round(stride*8/Math.PI)%16;
      const step=jumping ? .7 : Math.sin(phase*Math.PI/8)*(1-crouch);
      const sway=jumping?-.65:Math.sin(phase*Math.PI/8-.85)*(1-crouch);
      const key=jumping?'air':phase+':'+crouch;
      if(!cache.has(key)){
        const grid=paint(cfg,pal,{step,sway,slide:crouch,air:jumping});
        const frame=document.createElement('canvas');frame.width=frame.height=80;
        const c=frame.getContext('2d');
        grid.forEach((color,i)=>{if(color){c.fillStyle=color;c.fillRect(i%80,Math.floor(i/80),1,1)}});
        cache.set(key,frame);
      }
      return cache.get(key);
    };
  }
  root.SelenePixelDoll={svg,runner};
})(window);
