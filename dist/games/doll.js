const asset=file=>new URL('./assets/'+file,import.meta.url).href;
export default function({window,document,performance,localStorage,Image,CustomEvent,ResizeObserver,FileReader,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,setInterval,clearInterval,addStyle}){

// 80 格全身纸娃娃。每个小物都是独立色号图，锚点和朝向不受肤色与发色影响。
(function(root){
  'use strict';
  const palette={k:'#251b2b',w:'#fff8ef',y:'#ffd56e',g:'#73bda0',p:'#ff92ac',r:'#c64867',b:'#83b7de',t:'#945743',s:'#825994',a:'#ffe3ac',d:'#45415a',l:'#c6edff'};
  const motifs={
    star:'...y.../...w.../..ywy../ywwwwwy/..ywy../...w.../...y...',
    heart:'.pp.pp./pwppppp/ppppppr/.ppppr./..ppr../...r...',
    bow:'ppp.....ppp/pwppp.pppwp/prrppwppprp/rppprprpppr/ppppprppppp/..rp...pr../.rp.....pr.',
    flower:'...www.../..wwww.../wwwwwwww./wwwyyywww/.wwyyyww./..wwwwww./.www.wwg./..g...gg.',
    crescent:'...yyy../..yw..../.yw...../yw....../ya....../ya....wy/.ya..ay./..yyyy..',
    crown:'.....y...../y...ywy...y/yy..yyy..yy/ywyyyyyyywy/.yyyrwryyy./.tyyyyyyyt./.yyyyyyyyy.',
    horn:'....p./...pp./..pwp./.pwwpp/pppprr/rrrrr.',
    tiara:'...y.../...y.../.yygyy./ywggggy/yygwgyy/.tyyyt./yytttyy',
    cat:'p...../pp..../pwp.../pwwp../pwwpp./rrrrrp',
    bunny:'.ww./wppw/wppw/wppw/wppw/.ww./.pr.',
    headphone:'..ddd./.dkkdd/dkppkd/dkwpkd/dkppkd/dkppkd/.dkkdd/..ddd.',
    wand:'.....y...../....ywy..../.yyywwwyyy./..ywwwwwy../...ywwwy.../..ywy.ywy../..yy.p.yy../.....p...../.....w...../.....p...../.....w...../.....p...../.....r...../.....r.....',
    milk:'.......r./......r../.ttttttt./wwwwwwwww/ppwpwpppp/.pwppppr./.pwppppr./.pwpkkpp./.kkppkrp./.rrrrrrr.',
    bear:'.ttt...ttt./tattatatatt/.ttttttttt./.ttktttktt./.tttawatt../..tttkttt../tttrrrrttt./.tttaaattt./..ttaaatt../.ttt...ttt.',
    game:'..ddddddd../.dwwwwwwwd./ddbbbbbwbdd/dwkwwwrwwpd/dkkkwwwwprd/dwkwwwrwwwd/ddddddddddd',
    glow:'....y..../...ywy.../..ywwwy../yyywwwyyy/.ywwwwwy./..ywwwy../..yy.yy../.yy...yy.',
    baton:'...ppp.../..pwwwp../..pwpwp../..pwpwp../..pwpwp../..pwpwp../..pwwwp../..rrrrr../....w..../....p..../....p..../....r....',
    flowers:'..ww...pp../.wyw.ppyp../..wwyypppw./ggppwywwwyw/.gpypwwggw./..gppgggg../..awwwwwa../...awwwa.../...rrrrr.../....aaa....',
    coffee:'...d..../...d..../.ddddddd/kkkkkkkk/.twttttd/.twaaaad/.twggggd/.twggggd/.twttttd/.ddddddd',
    instant:'..ggggg..yy../.gwwwwwggwwg./ggggggggggggg/gwwwwwwwwwwwg/gwwdddddwwypg/gwdklbbkdwprg/gwdkblbkdwwwg/ggdkbbbkdgggg/.ggdddddgggg./..ggkkkkkgg../....wwwww..../....wpppw..../....wwwww....',
    camera:'...ddd..yy./dddwwddddd./wwwwwwwwwww/dkkddkkkddd/dddkblbkddd/dddkbbdkddd/ddddkkkdddd/.ddddddddd.',
    guitar:'......yyy/......kty/......tk./.....tk../.....tk../....tk.../...rtkr../..rwwrr../..rkwr.../.rwwrrr../rrwddrr../rrwwrrr../.rrrrr...',
    ball:'...ktkk.../..tykyyt../.ykkykyyt./tyyykykktt/tkkkyyyykt/tyyykyykkk/.tyykykkt./..ttkkkt../...tttt...',
    board:'..ppp../.pwwwp./.pwppp./.ppyypr/.ppyyp./.pbbbp./.pbbbp./.ppyypr/.ppyypr/.pwppp./.pwwwp./..ppp..',
    book:'sssssssss/syyyyyyys/syswwwsys/syswywsys/sywwywwys/syswywsys/syswwwsys/syyyyyyys/srrrrrrrs/swwwwwwws/sssssssss',
    cake:'....g..../...prr.../..wrrrw../.wwwwwww./wwppwppww/wpppppppw/waaaaaaaw/wrrrrrrrw/aaaaaaaaa/ddddddddd',
    stick:'..bbb../.blllb./.blwlb./.blwlb./.blwlb./.blwlb./.blwlb./.blllb./..ddd../..www../..ddd../..ddd..'
  };
  const items=['','wand','milk','bear','game','glow','baton','flowers','coffee','camera','guitar','ball','board','book','cake','stick','instant'];
  const sprites={};
  for(const [id,raw] of Object.entries(motifs)) {
    const cells=[];
    raw.split('/').forEach((row,y)=>[...row].forEach((key,x)=>{if(palette[key])cells.push([x,y,palette[key]])}));
    sprites[id]=cells;
  }
  // 服装轮廓、领型、印花、下装按原有衣橱编号排列。
  const looks=[
    'sailor bow skirt','puff lace frill','hood pocket wide','blazer tie plaid','cape star skirt','apron lace frill',
    'jacket zip stripe','robe flower skirt','bib strap wide','puff moon wide','jacket belt slim','shirt tie slim',
    'vest zip cargo','tee sport stripe','coat belt slim','blazer crown skirt','vest tie plaid','jacket stud slim',
    'puff heart frill','robe belt slim','hood space cargo','shirt flower shorts','knit button wide','blazer flower skirt',
    'jacket sport wide','tee print wide','jacket pocket cargo','coat button skirt','robe button skirt','hood zip cargo',
    'cape lace frill','bib heart frill','coat cross slim','sailor tie plaid','knit scarf wide','cape tie plaid',
    'puff bow skirt', 'robe tie wide', 'cape flower skirt', 'apron heart skirt', 'puff star skirt', 'tee belt stripe',
    'jacket strap cargo', 'coat strap slim', 'jacket belt cargo', 'hood lace wide', 'robe cross skirt', 'knit star wide',
    'cape flower frill', 'coat tie cargo', 'vest stud shorts', 'apron pocket wide', 'vest cross cargo', 'cape heart frill',
    'jacket sport stripe', 'vest lace skirt', 'shirt space shorts', 'puff heart skirt', 'robe scarf wide', 'robe moon frill'
  ].map(v=>v.split(' '));
  root.SeleneDollParts={sprites,items,looks};
})(window);

;
// 80 格头发。正面发缘从同一顶发色面向下延伸，背面按发型从后脑自然落到背上。
(function(root){
  'use strict';
  const fringes={
    airy:[28,25,24,23,22,20,17,15,15,17,20,22,23,24,25,28],
    blunt:[26,25,25,25,25,24,25,25,25,25,24,25,25,25,25,26],
    hime:[30,26,25,25,24,25,25,25,25,25,25,24,25,25,26,30],
    sidewave:[27,24,21,23,24,24,23,22,20,17,15,19,21,22,24,27],
    middle:[27,24,22,21,23,25,23,16,16,23,25,23,21,22,24,27],
    part37:[27,24,24,25,24,24,23,23,21,18,15,18,21,23,24,26],
    messy:[27,22,25,22,20,26,22,24,27,21,23,24,20,25,22,26],
    hanfu:[33,25,24,22,20,18,16,14,14,16,18,20,22,24,25,33],
    slick:[24,20,18,17,16,16,15,15,15,15,16,16,17,18,20,24],
    forward:[26,23,20,25,23,20,24,27,23,18,21,25,22,23,22,26],
    perm:[26,22,23,25,22,21,23,25,22,20,21,24,24,22,23,26],
    spiky:[26,21,24,20,18,24,21,16,23,20,17,24,21,23,20,26],
    none:[26,21,19,18,17,16,16,16,16,16,16,17,18,19,21,26]
  };
  function hairLayer({rect,poly,oval,both,dot,hs,bangs,h1,h2,h3,h4,h5,skin0,skin1,pose,ink,accent}){
    const sway=pose?.sway||0, slide=pose?.slide||0;
    const loose=[0,3,5,11,18,20,24].includes(hs);
    function front(){
      const fringe=fringes[bangs]||fringes.airy;
      const divided=['airy','middle','hanfu'].includes(bangs);
      const part=bangs==='part37'||bangs==='sidewave'?45:39;
      // 仅在脸的上缘画投影，避免贯穿额头的横线。发顶和鬓发的阴影不断开。
      rect(skin0,25,14,30,9);
      for(let x=20;x<=59;x++){
        const t=Math.min(15,Math.max(0,(x-24.5)/2)),i=Math.floor(t);
        const y=Math.round(fringe[i]+((fringe[i+1]??fringe[i])-fringe[i])*(t-i));
        const edge=Math.min(x-20,59-x);
        const crown=Math.round(22-Math.sqrt(Math.max(0,18**2-(x-39.5)**2*.85)));
        const start=Math.max(5,crown+1);
        const end=edge<5?Math.round(30-edge*.65):y;
        if(edge>=5 && end<23)rect(skin1,x,end,1,1);
        rect(edge<2?h2:h3,x,start,1,end-start);
        rect(h2,x,end-3,1,2);dot(x,end-1,h1);
        if(edge>=4&&edge<10&&end>21)rect(h4,x,end-7,1,3);
      }
      if(divided||part===45){
        poly(h2,part-1,5,part+2,5,part+1,9,part-1,13,part,8);
        for(const d of [-1,1]){
          const at=(x,y,w,col)=>rect(col,part+d*x-(d<0?w-1:0),y,w);
          for(let n=0;n<11;n++){
            const y=9+Math.round(n*.45+n*n*.025);
            at(n+2,y,2,h4);
            if(n>2&&n<7)at(n+2,y,1,h5);
            if(bangs==='airy' && n<9)at(n+1,14+Math.round(n*.83),1,h2);
          }
        }
        if(bangs==='middle')both(()=>{poly(h2,26,21,32,18,35,20,35,23,32,25,33,22,31,21);rect(h4,30,18,3)});
      }else{
        both(()=>{poly(h4,24,17,28,11,37,10,34,13,31,13,28,16);rect(h5,26,15,3);rect(h5,31,12,3)});
        for(const x of [28,34,44,50]){
          const y=fringe[(x-24)/2];poly(h2,x,14,x+1,y-3,x-1,y-2);
        }
      }
      both(()=>{
        const tip=hs===5?36:loose?38:33;
        poly(h1,19,24,25,24,24,tip,21,tip-4,19,tip-2);
        poly(h2,19,22,24,23,23,tip-3,21,tip-7,20,tip-5);
        poly(h3,20,18,23,21,22,tip-8,20,tip-6);
        rect(h4,21,21,1,4);
      });
    }
    function back(){
      const lengths=[53,37,36,42,44,57,36,38,36,38,36,55,38,35,34,38,39,38,47,33,62,46,38,37,59,35,40];
      const end=lengths[hs];
      const curly=[0,11,18,24,26].includes(hs);
      const long=end>42;
      const straight=hs===20||hs===5;
      const spread=long?16:hs===19?13:17;
      // 发梢的侧移比发根滞后，一条扫描线只移动整数格，不会把脸和身体一起拉伸。
      for(let y=13;y<=end+2;y++){
        const u=Math.min(1,Math.max(0,(y-24)/(end-24)));
        const shift=Math.round((long?5:1.5)*sway*u*u + slide*9*u);
        const width=Math.round(Math.min(21,16+(y-13)*.65,21-(21-spread)*u+(curly?2*Math.sin(u*10):0)));
        for(let x=-width;x<width;x++){
          const s=Math.abs(x+.5)/width;
          const wave=curly?Math.round(2*Math.sin(y*.29+x*.12)):0;
          const t=x+wave;
          const tail=straight?1.5*Math.cos(t*.58):2*Math.sin(t*1.26+hs)+Math.cos(t*.56);
          const limit=end+tail-s*s*(long?3:6)-slide*7*u;
          if(y>limit)continue;
          const band=((t+hs*3+Math.round(x*(1-u)*.22))%8+8)%8;
          let col=y>=limit-1.5||s>.94?h1:y>=limit-4||s>.81||band===0&&u>.24?h2:h3;
          if(col===h3 && (band===2||band===3) && y<limit-6 && y>18+Math.abs(t)*.24)col=h4;
          if(col===h3 && y===17+Math.round(t*t*.012))col=h5;
          dot(40+x+shift,y,col);
        }
      }
      if([6,17].includes(hs)){
        const x=hs===17?40:51, y=hs===17?12:18, w=Math.round(sway*6);
        poly(h1,x-5,y,x+5,y,x+9,33,x+w+7,48,x+w,59,x+w-2,53,x+w-8,56,x-7,29);
        poly(h2,x-4,y,x+4,y,x+7,32,x+w+4,46,x+w,54,x+w-4,48,x-5,30);
        poly(h3,x-3,y,x+2,y,x+4,28,x+w,50,x-3,34);
        rect(h4,x-3,y+6,4,4);rect(ink,x-6,y,12,5);rect(accent,x-5,y+1,10,3);
      }
    }
    return {front,back};
  }
  root.SeleneDollHair=hairLayer;
})(window);

;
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

;
// 按现有解锁范围采样。额外配件共用一个名额池，手动穿戴不受限制。
(function(root){
  'use strict';
  function roll(canWear, sizes, random = Math.random) {
    function pick(key, choices) {
      const candidates=choices.filter(i=>canWear(key,i));
      return candidates.length ? candidates[Math.floor(random()*candidates.length)] : 0;
    }
    const all=(key,from=0)=>Array.from({length:sizes[key]-from},(_,i)=>i+from);
    const choose=key=>pick(key,all(key));
    const species=random()<.56 ? 0 : choose('species');
    const hairStyle=pick('hairStyle',all('hairStyle').filter(i=>!species || i!==21));
    const cfg={
      species,hairStyle,hairColor:choose('hairColor'),skin:choose('skin'),
      bangsStyle:random()<.72?0:choose('bangsStyle'),faceShape:choose('faceShape'),
      earStyle:random()<.84?0:pick('earStyle',[1,2,3]),
      eyeStyle:random()<.7?pick('eyeStyle',[0,0,3,7,10,11]):choose('eyeStyle'),
      eyeColor:choose('eyeColor'),noseStyle:random()<.8?0:pick('noseStyle',[1,2,3,6]),
      mouthStyle:random()<.62?pick('mouthStyle',[0,1,1,2,3,6]):choose('mouthStyle'),
      blush:pick('blush',[0,0,0,1,2,5]),outfit:choose('outfit'),outfitColor:choose('outfitColor'),
      headAcc:0,glasses:0,handItem:0
    };
    const chance=random();
    if(chance<.4)return cfg;
    const ears=species!==0 || [2,8,21].includes(hairStyle);
    const pool={
      headAcc:ears?[1,7,10]:all('headAcc',1),
      handItem:all('handItem',1), glasses:all('glasses',1),
      earStyle:[4,5,6,7],noseStyle:[4,5],blush:[3,4]
    };
    const slots=['headAcc','headAcc','headAcc','handItem','handItem','glasses','earStyle','noseStyle','blush']
      .filter(k=>pool[k].some(i=>canWear(k,i)));
    if(!slots.length)return cfg;
    const first=slots[Math.floor(random()*slots.length)];
    cfg[first]=pick(first,pool[first]);
    if(chance>=.9){
      const second=first==='handItem'?'headAcc':'handItem';
      cfg[second]=pick(second,pool[second]);
    }
    return cfg;
  }
  root.SeleneWardrobeRoll=roll;
})(window);

;
// Q版半身与头像共用一套图层，衣服编号与像素形象共用 looks。
(function(root){
  'use strict';
  const ink='#493142', cream='#fffaf1';
  const pair=svg=>svg+`<g transform="translate(200 0) scale(-1 1)">${svg}</g>`;
  const group=(transform,svg)=>`<g transform="${transform}">${svg}</g>`;
  function details({mix,skin,outfit,eye}, cfg) {
    const c=outfit.main, shadow=mix(c,ink,.47), light=mix(c,cream,.46);
    const defs=`<defs>
      <linearGradient id="vdSkin" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${skin.shade}"/><stop offset=".55" stop-color="${skin.fill}"/><stop offset=".87" stop-color="${skin.fill}"/><stop offset="1" stop-color="${mix(skin.shade,'#ffacb3',.3)}"/></linearGradient>
      <linearGradient id="vdIris" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#382436"/><stop offset=".45" stop-color="${mix(eye.top,ink,.5)}"/><stop offset=".78" stop-color="${eye.mid}"/><stop offset="1" stop-color="${eye.bot}"/></linearGradient>
      <radialGradient id="vdRouge"><stop stop-color="${cfg.blush===1?'#ff935f':'#ff759d'}" stop-opacity=".66"/><stop offset="1" stop-color="#ff91a6" stop-opacity="0"/></radialGradient>
      <linearGradient id="vdCloth" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${shadow}"/><stop offset=".36" stop-color="${c}"/><stop offset=".85" stop-color="${c}"/><stop offset="1" stop-color="${mix(shadow,c,.4)}"/></linearGradient>
    </defs>`;
    const hands=pair(`<circle cx="64" cy="166" r="10" fill="${skin.fill}" stroke="#402b40" stroke-width="3.4"/>`);
    const cheeks=pair(`<ellipse cx="69" cy="113" rx="14" ry="7.5" fill="url(#vdRouge)"/>
      <path d="M66 112l-1 2m5-2-1 2m5-2-1 2" fill="none" stroke="#e47482" stroke-width="1.1"/><circle cx="65" cy="110" r="1.3" fill="#fff"/>`);
    return {defs,hands,cheeks};
  }
  // 所有刘海从左鬓内缘 (59,84) 走到右鬓内缘 (141,84)，发顶、鬓角与刘海只描一次边。
  const fringe={
    airy:'C75 82 93 70 100 54C107 70 125 82 141 84',
    blunt:'Q68 86 79 85L81 81L83 85Q100 87 117 85L119 81L121 85Q132 86 141 84',
    hime:'L70 84L72 76L73 85Q100 87 127 85L128 76L130 84H141',
    sidewave:'Q62 81 65 75C81 89 105 92 119 68Q132 70 141 84',
    middle:'C69 72 83 67 86 73Q88 78 80 83C96 85 98 64 100 54C102 64 104 85 120 83Q112 78 114 73C117 67 131 72 141 84',
    part37:'Q62 70 75 60C82 82 111 92 132 79L141 84',
    messy:'Q62 74 73 69L67 84Q83 82 94 71Q92 81 87 87Q105 83 109 67Q110 80 127 86L123 75Q132 82 141 84',
    hanfu:'Q80 80 100 51Q120 80 141 84',
    slick:'C66 48 86 66 100 58C122 62 134 55 141 84',
    forward:'Q65 73 82 68Q81 80 76 84Q94 81 99 70L98 87Q113 83 117 69Q133 76 141 84',
    perm:'Q67 70 79 86Q90 68 102 86Q114 63 126 84Q135 77 141 84',
    spiky:'Q62 76 69 70L64 85Q79 81 88 68L86 82Q95 80 103 64Q103 76 112 86L118 70Q128 82 134 82L133 75Q139 80 141 84',
    none:'C65 65 79 57 100 57S135 65 141 84'
  };
  function frontHair(hair,style,bangs){
    const crown=style===15?'C152 69 152 58 159 48Q147 49 139 54Q134 36 116 26L117 38Q97 24 81 33L88 38Q63 40 51 54L56 58Q44 70 47 87':
      style===19?'C153 22 47 22 47 87':'C152 54 134 35 100 35S48 54 47 87';
    const long=[0,1,6,7,9,11,17,20,22,24].includes(style);
    const right=style===5?'Q144 103 140 126L151 126Q154 101 153 87':long?'C148 105 136 121 144 137C142 122 155 109 153 87':'C145 94 141 108 142 116Q154 107 153 87';
    const left=style===5?'Q46 101 49 126L60 126Q56 103 59 84':long?'C45 109 58 122 56 137C64 121 52 105 59 84':'Q46 107 58 116C59 108 55 94 59 84';
    const outline=`M59 84${fringe[bangs]||fringe.airy}${right}${crown}${left}Z`;
    const parted=bangs==='airy'||bangs==='middle'||bangs==='hanfu';
    const shine=parted?pair('<path d="M62 69Q70 52 89 49M61 75l-1 2"/>'):'<path d="M64 64Q76 51 94 51M107 51Q118 51 126 55M133 60l2 2"/>';
    const wisps=parted?pair('<path d="M97 48Q92 67 70 75M100 37l-1 7"/>'):
      bangs==='sidewave'?'<path d="M117 51Q107 68 73 80"/>':bangs==='blunt'||bangs==='hime'?'<path d="M78 68Q79 74 81 81M122 68Q121 74 119 81"/>':'<path d="M62 72Q69 60 79 59M125 58Q136 65 139 74"/>';
    return `<path d="${outline}" fill="url(#amHairGrad)" stroke="${hair.dark}" stroke-width="3.2"/>
      <g fill="none" stroke="${hair.dark}" opacity=".42" stroke-width="1.8">${wisps}</g>
      <g fill="none" stroke="${hair.hi}" opacity=".76" stroke-width="3.6">${shine}</g>`;
  }
  function eyes(style) {
    const large=style===7;
    const lash=style===10?'M65 96Q73 87 87 97':style===2?'M63 89Q66 94 70 92Q80 87 87 95':'M66 91Q67 94 70 93Q79 86 87 95';
    const spark=style===0||style===11?'<path d="M81 99l1.3 3 2.7 1-2.7 1.1L81 107l-1.2-2.9-2.8-1.1 2.8-1Z" fill="#fff4c8"/>':'';
    const single=`<ellipse cx="78" cy="100" rx="10.8" ry="11.3" fill="#fffaf3"/>
      <ellipse cx="78" cy="100" rx="${style===3?8.6:9.1}" ry="${style===3?8.8:10.3}" fill="url(#vdIris)" stroke="#422638" stroke-width="1.9"/>
      <ellipse cx="78" cy="98" rx="4.8" ry="6.8" fill="#331f35" opacity=".84"/>
      <path d="M72 104q3 5 9 3" stroke="${style===11?'#ffd788':'#ffe4cc'}" stroke-width="2" opacity=".8" fill="none"/>
      <path d="${lash}" fill="none" stroke="#432336" stroke-width="3.4"/>
      <circle cx="74.6" cy="95.7" r="3.1" fill="#fff"/><circle cx="83.2" cy="98" r="1.25" fill="#fff"/>${spark}
      ${style===13?'<path d="M67 106q-6 8 0 8t0-8" fill="#91dbf9" stroke="#5397c9"/>':''}`;
    const left=large?group('translate(78 100) scale(1.12) translate(-78 -100)',single):single;
    if(style===6)return left+'<path d="M112 102q10-12 20 0" stroke="#432336" stroke-width="4" fill="none"/>';
    return pair(left);
  }
  const bunnyBow=pair(`<path d="M101 39C79 36 69 7 78 5C88 1 98 21 101 39Z" fill="#fff0ea" stroke="${ink}" stroke-width="2.6"/><path d="M96 33Q80 19 81 11Q90 14 96 33" fill="#f795ae"/>
    <path d="M100 37Q79 23 80 42Q82 54 100 41Z" fill="#f9839e" stroke="#883e5d" stroke-width="2.5"/><path d="M87 37l5 2" stroke="#ffc3cb" stroke-width="2.5"/>`)+`<circle cx="100" cy="39" r="5.3" fill="#ffbdc9" stroke="#883e5d" stroke-width="2.3"/>`;
  const spray=`<path d="M151 168Q133 147 140 135L165 146L176 140Q174 152 151 168Z" fill="#fff2d5" stroke="${ink}" stroke-width="2.5"/><path d="M147 149q-14-18 4-11l8 4q22-14 7 7" fill="#569b73" stroke="#346452" stroke-width="2"/>`+
    [[158,134,'#ec829c'],[147,140,'#ffe0af'],[167,143,'#bc9add']].map(([x,y,color])=>`<g transform="translate(${x} ${y})">${[0,72,144,216,288].map(r=>`<circle transform="rotate(${r})" cy="-4" r="4" fill="${color}"/>`).join('')}<circle r="3" fill="#fff5ad"/></g>`).join('')+'<path d="M145 156l12 4m-11 5 10-8" stroke="#e36279" stroke-width="3"/>';
  root.SeleneVectorDoll={details,eyes,bunnyBow,spray,group,pair,frontHair};
})(window);

;
// 推箱子 Q 版捏人屋 · 男女通用多样化角色工坊（多形象保存 + 基础免费/通关盲盒掉落稀有部件 + 无白边高清导出）
(function (root) {
  'use strict';

  const STORAGE_KEY = 'selene_phone_custom_avatar_v1';
  const SVG_KEY = 'selene_phone_custom_avatar_svg_v1';
  const WARDROBE_KEY = 'selene_phone_saved_avatars_v1';

  const SPECIES = [
    { name: '萌系人类', ear: 'human', tail: 'none' },
    { name: '软萌猫崽', ear: 'cat', tail: 'cat' },
    { name: '长耳兔兔', ear: 'rabbit', tail: 'puff' },
    { name: '毛绒小熊', ear: 'bear', tail: 'puff' },
    { name: '小恶魔', ear: 'elf', tail: 'devil' },
    { name: '天使精灵', ear: 'elf', tail: 'wings' },
    { name: '小狐仙', ear: 'fox', tail: 'foxtail' },
    { name: '垂耳小狗', ear: 'puppy', tail: 'dogtail' },
    { name: '龙族少年', ear: 'dragon', tail: 'dragonwing' },
    { name: '赛博机械', ear: 'cyber', tail: 'cyberwing' },
  ];

  const SKINS = [
    { name: '瓷白', fill: '#fff4ec', shade: '#f3d8c6' },
    { name: '白皙', fill: '#ffeedf', shade: '#efcbb2' },
    { name: '暖杏', fill: '#fde0c2', shade: '#e3b892' },
    { name: '蜜桃', fill: '#fbd0b8', shade: '#de9f82' },
    { name: '小麦', fill: '#e4b28a', shade: '#c28a60' },
    { name: '浅紫灵', fill: '#f1e8ff', shade: '#d4c1f7' },
  ];

  const HAIR_COLORS = [
    { name: '丁香紫', main: '#b794f6', dark: '#7c52c9', hi: '#e9dcff' },
    { name: '樱花粉', main: '#ff9ec2', dark: '#d64c82', hi: '#ffd9e8' },
    { name: '奶油金', main: '#ffd978', dark: '#cf9427', hi: '#fff3c7' },
    { name: '焦糖棕', main: '#b87d56', dark: '#7a4b2e', hi: '#e4b99b' },
    { name: '海盐蓝', main: '#7cc4ff', dark: '#2d76c4', hi: '#cfeaff' },
    { name: '薄荷绿', main: '#7be4c0', dark: '#2c9b78', hi: '#d1faec' },
    { name: '炭黑', main: '#3d4157', dark: '#1e202e', hi: '#787e9e' },
    { name: '银白', main: '#eef2f9', dark: '#9aa5be', hi: '#ffffff' },
    { name: '莓果红', main: '#f45b78', dark: '#ab2340', hi: '#ffb5c4' },
    { name: '奶茶灰', main: '#c5b8b0', dark: '#807168', hi: '#eee7e3' },
    { name: '蜜桃橘', main: '#ffa66b', dark: '#c96226', hi: '#ffd8bc' },
    { name: '极光青', main: '#56e0e8', dark: '#1a8b96', hi: '#c9f8fb' },
  ];

  const EYE_COLORS = ['#6d4aff', '#ff4d8d', '#2563eb', '#16a34a', '#d97706', '#2b2d42', '#06b6d4', '#ec4899', '#ef4444', '#a855f7'];
  // 12 款预设渐变瞳色（一键点击，无需手动调色，矢量 Q 版 & 像素风双端通用）
  const EYE_GRADIENTS = [
    { name: '星河紫蓝', top: '#3b1d8f', mid: '#6366f1', bot: '#38bdf8' },
    { name: '落日橘粉', top: '#be185d', mid: '#fb7185', bot: '#fde047' },
    { name: '极光青紫', top: '#0e7490', mid: '#2dd4bf', bot: '#c084fc' },
    { name: '樱花奶金', top: '#db2777', mid: '#f9a8d4', bot: '#fef08a' },
    { name: '翡翠金辉', top: '#065f46', mid: '#10b981', bot: '#fde047' },
    { name: '冰海琉璃', top: '#1d4ed8', mid: '#38bdf8', bot: '#e0f2fe' },
    { name: '暗夜绯红', top: '#450a0a', mid: '#dc2626', bot: '#fb923c' },
    { name: '霓虹赛博', top: '#4c1d95', mid: '#ec4899', bot: '#22d3ee' },
    { name: '蜜桃乌龙', top: '#9a3412', mid: '#fb923c', bot: '#fbcfe8' },
    { name: '幻彩星瞳', top: '#6d28d9', mid: '#ec4899', bot: '#fde047' },
    { name: '薄荷海盐', top: '#0f766e', mid: '#34d399', bot: '#bae6fd' },
    { name: '暮光紫金', top: '#312e81', mid: '#8b5cf6', bot: '#fbbf24' },
  ];
  const EYE_COLOR_NAMES = [
    '星紫', '莓粉', '晴蓝', '翠绿', '琥珀', '墨黑', '冰青', '玫红', '绯红', '幻紫',
    ...EYE_GRADIENTS.map((g) => g.name),
  ];
  const EYE_COLOR_SWATCHES = [
    ...EYE_COLORS,
    ...EYE_GRADIENTS.map((g) => `linear-gradient(135deg, ${g.top} 0%, ${g.mid} 52%, ${g.bot} 100%)`),
  ];
  const EYE_COLOR_COUNT = EYE_COLOR_NAMES.length;

  const OUTFIT_COLORS = [
    { name: '薰衣草', main: '#8b74f6', accent: '#fde047' },
    { name: '草莓奶', main: '#ff7aa2', accent: '#ffffff' },
    { name: '海盐蓝', main: '#5aa9fa', accent: '#fef08a' },
    { name: '抹茶绿', main: '#52c48c', accent: '#fff7d6' },
    { name: '黑巧酷', main: '#31364c', accent: '#f472b6' },
    { name: '奶油杏', main: '#f6bd60', accent: '#ffffff' },
    { name: '酒红', main: '#be123c', accent: '#fde68a' },
    { name: '雾霾紫', main: '#7e6bc4', accent: '#f9a8d4' },
    { name: '雪白', main: '#f1f5f9', accent: '#6366f1' },
    { name: '深海蓝', main: '#1e3a8a', accent: '#38bdf8' },
    { name: '燕麦奶', main: '#e7d5be', accent: '#9a6b47' },
    { name: '樱雾粉', main: '#f9a8d4', accent: '#fff1f2' },
    { name: '复古牛仔', main: '#4f74a8', accent: '#fbbf24' },
    { name: '森林墨绿', main: '#1f6f5b', accent: '#fde68a' },
  ];

  // 27 款男女通用发型（含 寸头 / 金色大波浪 / 前刺 / 纹理烫）
  const HAIR_STYLES = [
    '微卷长发', '软萌双马尾', '元气丸子头', '蓬松波波头', '狼尾短发', '公主切长直',
    '单侧高马尾', '慵懒低双马尾', '羊角小卷', '法式麻花辫', '清爽短发', '星云大波浪',
    '少年碎盖', '清爽三七分', '帅气大背头', '热血刺猬头', '韩系中分卷', '古风束发高马尾',
    '慵懒中长卷(男)', '利落寸头(男)', '仙气长直发', '猫耳双丸子', '侧编单麻花', '美式微分碎发(男)',
    '金色大波浪', '潮流前刺(男)', '韩系纹理烫(男)',
  ];
  const EAR_STYLES = ['圆润小耳', '精灵尖耳', '招风萌耳', '柔和垂耳', '酷炫耳钉', '羽翼仙耳', '机械耳饰', '珍珠耳坠'];
  const FACE_SHAPES = ['精致瓜子脸', '日系小V脸', '柔美鹅蛋脸', '软萌圆下巴', '俊朗少年颌'];
  const EYE_STYLES = [
    '星星亮眼', '弯弯笑眼', '温柔猫眼', '元气圆眼', '酷酷半眯',
    '爱心眼', '眨眼Wink', '水汪汪大眼', '高冷细眼', '十字星瞳',
    '无辜下垂眼', '星光渐变眼', '异色双瞳', '泪眼汪汪', '狐狸媚眼', '机械扫描瞳',
  ];
  const NOSE_STYLES = ['无鼻萌系', '小巧点鼻', '圆润团鼻', '俏皮翘鼻', '鼻贴创可贴', '萌宠小鼻', '精致鼻影'];
  const MOUTH_STYLES = [
    '猫咪嘴', '元气微笑', '开心大笑', '害羞小嘴', '傲娇嘟嘴', '吐舌卖萌', '小虎牙笑', '帅气勾唇',
    '元气露齿笑', '委屈波浪嘴', '咬唇微张', '叼草酷嘴', '惊讶O型嘴', '坏笑露牙',
  ];
  const BLUSH_STYLES = ['粉嫩腮红', '蜜桃晕染', '可爱雀斑', '创可贴', '爱心贴纸', '无'];
  const HEAD_ACC = [
    '无', '月亮发卡', '小皇冠', '大蝴蝶结', '画家贝雷帽', '天使光环', '恶魔小角', '小雏菊',
    '巫师尖帽', '毛线针织帽', '星星发夹', '头戴耳机', '街头鸭舌帽', '运动发带', '头顶墨镜', '古风玉冠',
    '猫耳发箍', '兔耳蝴蝶结', '暗夜恶魔环', '小蜜蜂触角',
  ];
  const GLASSES = [
    '无', '圆框眼镜', '酷炫墨镜', '星星墨镜', '单边眼罩', '甜酷口罩',
    '粉金墨镜', '心形墨镜', '赛博护目镜', '金丝半框', '猫眼墨镜', '单片贵族镜',
  ];
  // 60 套男女多样穿搭
  const OUTFITS = [
    '水手服', '奶油蓬蓬裙', '连帽卫衣', '学院小西装', '星夜斗篷', '女仆围裙', '运动夹克', '古风小袄',
    '元气背带裤', '毛绒睡衣', '帅气皮衣', '衬衫领带', '机能马甲', '篮球球衣', '英伦风衣', '王子礼服',
    '学院毛衣马甲', '朋克铆钉夹克', '洛丽塔蕾丝裙', '古风武侠劲装', '萌趣宇航服', '夏日海岛衬衫',
    '温柔针织开衫', '法式小香风', '美式棒球服', '甜酷露肩毛衣', '复古牛仔外套', '奶油风大衣',
    '新中式盘扣旗袍', '赛博机能冲锋衣', '哥特暗黑礼服', '甜心草莓吊带裙', '白大褂医生服', '校园JK格子裙',
    '韩系高领毛衣', '魔法学院长袍',
    '元气啦啦队', '和风浴衣', '齐胸襦裙', '护士小披肩', '复古波点裙', '法式条纹衫',
    '街头工装裤', '侦探风衣', '飞行员夹克', '兔子连帽睡衣', '唐装小袄', '圣诞毛衣',
    '森林精灵斗篷', '海盗船长服', '舞台亮片服', '奶茶店员围裙', '机甲战衣', '小红帽斗篷',
    '元气运动套装', '学院背心裙', '夏日度假衬衫', '荷叶边吊带裙', '浴袍居家服', '星月女巫裙',
  ];
  const HAND_ITEMS = [
    '无', '魔法棒', '草莓奶茶', '小熊玩偶', '掌上游戏机', '发光星星',
    '粉色讨伐棒', '小花束', '冰美式咖啡', '复古相机', '电吉他', '小篮球',
    '街头滑板', '星光魔法书', '草莓大蛋糕', '应援荧光棒', '薄荷拍立得',
  ];
  const BG_DECO = ['星光泡泡', '樱花爱心', '奶油纯白', '梦境紫云', '透明底'];

  // 14 款独立刘海（矢量 Q 版 / 80×80 全身像素通用）
  const BANGS_STYLES = [
    '随发型默认', '空气八字刘海', '萌系齐刘海', '公主切平刘海',
    '法式偏分刘海', '韩系中分逗号', '清爽三七分', '凌乱层次碎刘海',
    '古风龙须中分', '帅气大背头', '潮流前刺刘海', '韩系纹理烫刘海',
    '热血尖刺刘海', '无刘海露额头',
  ];

  function resolveBangsKey(hs, bangsIdx) {
    const manual = [
      null, 'airy', 'blunt', 'hime', 'sidewave', 'middle', 'part37',
      'messy', 'hanfu', 'slick', 'forward', 'perm', 'spiky', 'none',
    ];
    if (bangsIdx > 0 && manual[bangsIdx]) return manual[bangsIdx];
    if (hs === 5) return 'hime';
    if (hs === 1 || hs === 2 || hs === 3 || hs === 20 || hs === 21) return 'blunt';
    if (hs === 11 || hs === 24) return 'sidewave';
    if (hs === 4 || hs === 12 || hs === 18 || hs === 23) return 'messy';
    if (hs === 13) return 'part37';
    if (hs === 14) return 'slick';
    if (hs === 15) return 'spiky';
    if (hs === 16) return 'middle';
    if (hs === 17) return 'hanfu';
    if (hs === 19) return 'none';
    if (hs === 25) return 'forward';
    if (hs === 26) return 'perm';
    return 'airy';
  }

  // 衣橱筛选：按风格挑衣服；收藏只存在本机，不进衣橱存档。
  const OUTFIT_FILTERS = [
    { id: 'all', label: '全部' }, { id: 'sweet', label: '甜美' }, { id: 'cool', label: '酷帅' },
    { id: 'school', label: '学院' }, { id: 'ancient', label: '古风' }, { id: 'daily', label: '日常' },
    { id: 'sport', label: '运动' }, { id: 'fantasy', label: '奇幻' },
  ];
  const OUTFIT_TAG = ['school','sweet','daily','school','fantasy','sweet','sport','ancient','daily','daily',
    'cool','school','cool','sport','cool','fantasy','school','cool','sweet','ancient',
    'fantasy','daily','daily','sweet','sport','cool','daily','daily','ancient','cool',
    'fantasy','sweet','daily','school','daily','fantasy','sport','ancient','ancient','daily',
    'sweet','daily','cool','cool','cool','sweet','ancient','sweet','fantasy','fantasy',
    'cool','daily','fantasy','sweet','sport','school','daily','sweet','daily','fantasy'];
  const FAV_KEY = 'selene_phone_avatar_favs_v1';
  function loadFavorites() {
    try {
      const list = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
      return Array.isArray(list) ? list.filter((n) => Number.isInteger(n) && n >= 0 && n < OUTFITS.length) : [];
    } catch { return []; }
  }
  function saveFavorites(list) {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(list)); } catch {}
  }

  function isUnlocked(cat, idx) {
    if (cat === 'bangsStyle' || cat === 'faceShape') return true;
    if (cat === 'eyeColor' && idx >= 10) return true;
    if (cat === 'glasses' && idx >= 6) return true;
    if (root.SeleneDrops && typeof root.SeleneDrops.isPartUnlocked === 'function') {
      return root.SeleneDrops.isPartUnlocked(cat, idx);
    }
    return true;
  }

  function getEyePalette(idx) {
    const i = ((idx || 0) % EYE_COLOR_COUNT + EYE_COLOR_COUNT) % EYE_COLOR_COUNT;
    if (i < EYE_COLORS.length) {
      const c = EYE_COLORS[i];
      return { isGrad: false, top: mixHex(c, '#140c1e', 0.45), mid: c, bot: mixHex(c, '#ffffff', 0.42), solid: c };
    }
    const g = EYE_GRADIENTS[i - EYE_COLORS.length];
    return { isGrad: true, top: g.top, mid: g.mid, bot: g.bot, solid: g.mid };
  }

  function mixHex(c1, c2, t) {
    const p = (h) => {
      const s = String(h || '#000000').replace('#', '');
      const n = s.length === 3 ? s.split('').map((x) => x + x).join('') : s.padEnd(6, '0');
      return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
    };
    const [r1, g1, b1] = p(c1);
    const [r2, g2, b2] = p(c2);
    const ch = (a, b) => Math.max(0, Math.min(255, Math.round(a + (b - a) * t))).toString(16).padStart(2, '0');
    return `#${ch(r1, r2)}${ch(g1, g2)}${ch(b1, b2)}`;
  }

  function dollPalette(cfg) {
    return {skin:SKINS[cfg.skin]||SKINS[1],hair:HAIR_COLORS[cfg.hairColor]||HAIR_COLORS[3],
      outfit:OUTFIT_COLORS[cfg.outfitColor]||OUTFIT_COLORS[0], eye:getEyePalette(cfg.eyeColor),
      bangs:resolveBangsKey(cfg.hairStyle,cfg.bangsStyle||0),mix:mixHex};
  }
  // 从旧形象配置即时渲染，不批量改写用户已存的 SVG。
  function wardrobeUri(item){
    if(!item.cfg) return item.svgUri;
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(renderAvatarSVG({...item.cfg,bg:4}));
  }

  // 服装正面细节。矢量 Q 版与衣橱缩略图共用，编号与像素 looks 一一对应。
  function outfitBody(oc, skin, outfit) {
    let bodySvg = `<path d="M72 138 Q100 132 128 138 Q134 156 135 181 Q100 190 65 181 Q66 156 72 138 Z" fill="url(#vdCloth)" stroke="#493142" stroke-width="3" stroke-linejoin="round"/>`;
    if (outfit === 0) bodySvg += `<path d="M74 139 L100 160 L126 139 L120 156 L100 166 L80 156 Z" fill="#fff" stroke="#332840" stroke-width="3" stroke-linejoin="round"/><path d="M94 158 L106 158 L100 172 Z" fill="${oc.accent}" stroke="#332840" stroke-width="2.5"/>`;
    else if (outfit === 1) bodySvg += `<path d="M62 174 Q74 166 84 174 Q94 166 100 174 Q106 166 116 174 Q126 166 138 174 L138 182 Q100 192 62 182 Z" fill="#fff" opacity=".9"/><circle cx="100" cy="154" r="6" fill="${oc.accent}" stroke="#332840" stroke-width="2.5"/>`;
    else if (outfit === 2) bodySvg += `<path d="M84 140 Q100 154 116 140" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><line x1="94" y1="148" x2="94" y2="166" stroke="#fff" stroke-width="3" stroke-linecap="round"/><line x1="106" y1="148" x2="106" y2="166" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
    else if (outfit === 3) bodySvg += `<path d="M88 139 L100 166 L112 139 Z" fill="#fff" stroke="#332840" stroke-width="2.5"/><path d="M97 144 L103 144 L101 163 L99 163 Z" fill="${oc.accent}"/>`;
    else if (outfit === 4) bodySvg += `<path d="M68 140 Q100 152 132 140 L144 178 Q100 188 56 178 Z" fill="${oc.main}" stroke="#332840" stroke-width="4"/><circle cx="100" cy="148" r="7" fill="${oc.accent}" stroke="#332840" stroke-width="2.5"/>`;
    else if (outfit === 5) bodySvg += `<path d="M80 142 L120 142 L126 184 Q100 190 74 184 Z" fill="#fff" stroke="#332840" stroke-width="2.8"/><path d="M92 146 L108 146 L100 156 Z" fill="${oc.accent}" stroke="#332840" stroke-width="2"/>`;
    else if (outfit === 6) bodySvg += `<line x1="100" y1="138" x2="100" y2="186" stroke="#fff" stroke-width="3.5"/><line x1="72" y1="158" x2="92" y2="158" stroke="${oc.accent}" stroke-width="4" stroke-linecap="round"/><line x1="108" y1="158" x2="128" y2="158" stroke="${oc.accent}" stroke-width="4" stroke-linecap="round"/>`;
    else if (outfit === 7) bodySvg += `<path d="M84 139 L118 164 L112 170 L78 144 Z" fill="${oc.accent}" stroke="#332840" stroke-width="2.4"/><circle cx="110" cy="158" r="4" fill="#fff"/>`;
    else if (outfit === 8) bodySvg += `<rect x="76" y="138" width="48" height="22" fill="#fff"/><path d="M82 138 L82 158 M118 138 L118 158" stroke="${oc.main}" stroke-width="6"/><rect x="76" y="156" width="48" height="28" rx="6" fill="${oc.main}" stroke="#332840" stroke-width="3"/><circle cx="84" cy="161" r="3" fill="${oc.accent}"/><circle cx="116" cy="161" r="3" fill="${oc.accent}"/>`;
    else if (outfit === 9) bodySvg += `<circle cx="100" cy="154" r="4.5" fill="${oc.accent}"/><circle cx="100" cy="168" r="4.5" fill="${oc.accent}"/><path d="M74 140 Q100 150 126 140" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`;
    else if (outfit === 10) bodySvg += `<path d="M78 138 L100 154 L122 138 L128 154 L100 162 L72 154 Z" fill="#1e202e" stroke="#332840" stroke-width="2.6"/><line x1="100" y1="154" x2="100" y2="186" stroke="${oc.accent}" stroke-width="3.2"/>`;
    else if (outfit === 11) bodySvg += `<rect x="74" y="138" width="52" height="48" rx="6" fill="#fff" stroke="#332840" stroke-width="3"/><path d="M96 142 L104 142 L106 174 L100 182 L94 174 Z" fill="${oc.main}" stroke="#332840" stroke-width="2.2"/>`;
    else if (outfit === 12) bodySvg += `<rect x="76" y="144" width="18" height="16" rx="4" fill="#1e202e" stroke="${oc.accent}" stroke-width="2"/><rect x="106" y="144" width="18" height="16" rx="4" fill="#1e202e" stroke="${oc.accent}" stroke-width="2"/><line x1="72" y1="168" x2="128" y2="168" stroke="${oc.accent}" stroke-width="4"/>`;
    else if (outfit === 13) bodySvg += `<path d="M84 139 Q100 150 116 139" fill="none" stroke="${oc.accent}" stroke-width="4"/><text x="100" y="172" text-anchor="middle" font-size="18" font-weight="900" fill="${oc.accent}">23</text>`;
    else if (outfit === 14) bodySvg += `<path d="M78 139 L100 164 L122 139" fill="none" stroke="#332840" stroke-width="3"/><circle cx="90" cy="162" r="3.5" fill="${oc.accent}"/><circle cx="110" cy="162" r="3.5" fill="${oc.accent}"/><circle cx="90" cy="175" r="3.5" fill="${oc.accent}"/><circle cx="110" cy="175" r="3.5" fill="${oc.accent}"/>`;
    else if (outfit === 15) bodySvg += `<path d="M74 142 L126 142" stroke="#facc15" stroke-width="5"/><line x1="100" y1="142" x2="100" y2="186" stroke="#facc15" stroke-width="4"/><circle cx="100" cy="156" r="5" fill="#f43f5e" stroke="#facc15" stroke-width="2"/>`;
    else if (outfit === 16) bodySvg += `<path d="M84 139 L100 158 L116 139 Z" fill="#fff" stroke="#332840" stroke-width="2.5"/><path d="M74 166 H126" stroke="${oc.accent}" stroke-width="4" stroke-dasharray="6 4"/>`;
    else if (outfit === 17) bodySvg += `<path d="M74 140 L100 158 L126 140" fill="none" stroke="#1e202e" stroke-width="5"/><circle cx="80" cy="152" r="2.5" fill="#e2e8f0"/><circle cx="120" cy="152" r="2.5" fill="#e2e8f0"/><circle cx="80" cy="166" r="2.5" fill="#e2e8f0"/><circle cx="120" cy="166" r="2.5" fill="#e2e8f0"/>`;
    else if (outfit === 18) bodySvg += `<path d="M62 172 Q74 162 86 172 Q100 162 114 172 Q126 162 138 172 L138 182 Q100 192 62 182 Z" fill="#fff"/><path d="M90 144 L110 144 L100 156 Z" fill="${oc.accent}" stroke="#332840" stroke-width="2.2"/>`;
    else if (outfit === 19) bodySvg += `<path d="M76 139 L124 174 L118 182 L70 146 Z" fill="#1e202e" stroke="${oc.accent}" stroke-width="2.2"/><rect x="70" y="164" width="60" height="8" rx="3" fill="${oc.accent}" stroke="#332840" stroke-width="2"/>`;
    else if (outfit === 20) bodySvg += `<rect x="74" y="140" width="52" height="44" rx="10" fill="#f8fafc" stroke="#332840" stroke-width="3"/><rect x="86" y="150" width="28" height="16" rx="4" fill="#38bdf8" stroke="#332840" stroke-width="2"/><circle cx="93" cy="158" r="2.5" fill="#f43f5e"/><circle cx="107" cy="158" r="2.5" fill="#4ade80"/>`;
    else if (outfit === 21) bodySvg += `<circle cx="82" cy="156" r="6" fill="${oc.accent}" opacity=".8"/><circle cx="118" cy="166" r="7" fill="#fff" opacity=".8"/><circle cx="96" cy="174" r="5" fill="${oc.accent}" opacity=".8"/>`;
    else if (outfit === 22) bodySvg += `<path d="M86 138 L100 162 L114 138 Z" fill="#fff" stroke="#332840" stroke-width="2.4"/><line x1="100" y1="162" x2="100" y2="186" stroke="#332840" stroke-width="2.6"/><circle cx="95" cy="167" r="2.4" fill="${oc.accent}"/><circle cx="95" cy="176" r="2.4" fill="${oc.accent}"/>`;
    else if (outfit === 23) bodySvg += `<path d="M74 140 H126 M74 140 V184 M126 140 V184" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="4 3"/><line x1="100" y1="138" x2="100" y2="186" stroke="#fff" stroke-width="3"/><circle cx="95" cy="152" r="2.6" fill="#facc15"/><circle cx="95" cy="164" r="2.6" fill="#facc15"/><circle cx="95" cy="176" r="2.6" fill="#facc15"/>`;
    else if (outfit === 24) bodySvg += `<path d="M72 138 L84 182 L62 182 Z M128 138 L116 182 L138 182 Z" fill="#fff" stroke="#332840" stroke-width="2.4"/><path d="M84 139 Q100 148 116 139" fill="none" stroke="${oc.accent}" stroke-width="4"/><text x="92" y="166" text-anchor="middle" font-size="13" font-weight="900" fill="${oc.accent}">B</text><line x1="100" y1="144" x2="100" y2="186" stroke="#fff" stroke-width="2.6"/>`;
    else if (outfit === 25) bodySvg += `<path d="M72 146 Q100 156 128 146" fill="none" stroke="${skin.fill}" stroke-width="10" stroke-linecap="round"/><path d="M70 151 Q100 160 130 151" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><path d="M94 166 L100 172 L106 166" fill="none" stroke="${oc.accent}" stroke-width="2.6" stroke-linecap="round"/>`;
    else if (outfit === 26) bodySvg += `<rect x="84" y="138" width="32" height="48" fill="#fff" stroke="#332840" stroke-width="2.4"/><path d="M78 139 L88 156 L84 184 M122 139 L112 156 L116 184" fill="none" stroke="#facc15" stroke-width="2" stroke-dasharray="3 2"/><rect x="75" y="154" width="11" height="10" rx="2" fill="${oc.main}" stroke="#332840" stroke-width="2"/><rect x="114" y="154" width="11" height="10" rx="2" fill="${oc.main}" stroke="#332840" stroke-width="2"/>`;
    else if (outfit === 27) bodySvg += `<path d="M80 138 L96 164 L84 164 Z M120 138 L104 164 L116 164 Z" fill="#fff" opacity=".85" stroke="#332840" stroke-width="2.4"/><rect x="70" y="166" width="60" height="6" rx="3" fill="${oc.accent}" stroke="#332840" stroke-width="2"/><rect x="95" y="165" width="10" height="8" rx="2" fill="#332840"/>`;
    else if (outfit === 28) bodySvg += `<path d="M86 138 H114 V147 H86 Z" fill="${oc.accent}" stroke="#332840" stroke-width="2.2"/><path d="M92 147 Q114 152 122 170" fill="none" stroke="${oc.accent}" stroke-width="3" stroke-linecap="round"/><circle cx="106" cy="151" r="2.2" fill="#fff"/><circle cx="114" cy="158" r="2.2" fill="#fff"/><circle cx="119" cy="166" r="2.2" fill="#fff"/>`;
    else if (outfit === 29) bodySvg += `<path d="M76 140 H124 L116 154 H84 Z" fill="#0f172a" stroke="#38bdf8" stroke-width="2.2"/><line x1="100" y1="154" x2="100" y2="186" stroke="#38bdf8" stroke-width="2.8"/><path d="M74 166 L90 170 M126 166 L110 170" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round"/>`;
    else if (outfit === 30) bodySvg += `<path d="M86 138 L100 166 L114 138 Z" fill="#1e1b2e" stroke="#332840" stroke-width="2.4"/><path d="M92 146 L108 146 L100 158 Z" fill="#e11d48" stroke="#332840" stroke-width="2"/><path d="M62 174 Q74 166 86 174 Q100 166 114 174 Q126 166 138 174 L138 182 Q100 192 62 182 Z" fill="#1e1b2e"/>`;
    else if (outfit === 31) bodySvg += `<rect x="76" y="138" width="48" height="14" fill="#fff"/><line x1="84" y1="138" x2="84" y2="154" stroke="#fb7185" stroke-width="3.5"/><line x1="116" y1="138" x2="116" y2="154" stroke="#fb7185" stroke-width="3.5"/><circle cx="92" cy="166" r="3.6" fill="#f43f5e"/><circle cx="108" cy="172" r="3.6" fill="#f43f5e"/><circle cx="102" cy="159" r="3" fill="#fff"/>`;
    else if (outfit === 32) bodySvg += `<path d="M70 138 Q100 132 130 138 L138 182 Q100 192 62 182 Z" fill="#f8fafc" stroke="#332840" stroke-width="3.6"/><path d="M88 139 L100 164 L112 139 Z" fill="${oc.main}" stroke="#332840" stroke-width="2.2"/><path d="M82 142 Q82 162 94 164" fill="none" stroke="#475569" stroke-width="2.6" stroke-linecap="round"/><circle cx="95" cy="164" r="3.2" fill="#94a3b8" stroke="#334155" stroke-width="1.5"/>`;
    else if (outfit === 33) bodySvg += `<rect x="74" y="138" width="52" height="26" fill="#fff" stroke="#332840" stroke-width="2.6"/><path d="M93 144 L107 144 L100 156 Z" fill="${oc.accent}" stroke="#332840" stroke-width="2"/><path d="M70 164 H130 L138 182 Q100 192 62 182 Z" fill="${oc.main}" stroke="#332840" stroke-width="3"/><path d="M84 164 V184 M100 164 V186 M116 164 V184 M70 174 H130" stroke="#fff" stroke-width="1.6" opacity=".65"/>`;
    else if (outfit === 34) bodySvg += `<rect x="86" y="133" width="28" height="14" rx="6" fill="${oc.main}" stroke="#332840" stroke-width="3"/><path d="M80 150 V184 M93 148 V186 M107 148 V186 M120 150 V184" stroke="#fff" stroke-width="1.8" opacity=".35"/>`;
    else if (outfit === 35) bodySvg += `<path d="M68 138 Q100 148 132 138 L142 182 Q100 192 58 182 Z" fill="#312e81" stroke="#1e1b4b" stroke-width="3.6"/><path d="M88 140 L100 162 L112 140 Z" fill="#fff"/><path d="M96 144 L104 144 L102 160 L98 160 Z" fill="${oc.accent}"/><path d="M78 164 l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" fill="#fde047"/>`;
    else if (outfit === 36) bodySvg += `<path d="M74 139 L100 152 L126 139" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M66 176 L75 170 L84 176 L93 170 L100 176 L107 170 L116 176 L125 170 L134 176 L134 183 Q100 191 66 183 Z" fill="#fff" opacity=".92"/><path d="M66 178 Q100 186 134 178" fill="none" stroke="${oc.accent}" stroke-width="3.6"/><circle cx="64" cy="158" r="7" fill="${oc.accent}" stroke="#332840" stroke-width="2.4"/><circle cx="136" cy="158" r="7" fill="${oc.accent}" stroke="#332840" stroke-width="2.4"/>`;
    else if (outfit === 37) bodySvg += `<path d="M84 139 L114 178 L106 182 L78 146 Z" fill="#fff" opacity=".92"/><path d="M116 139 L86 178 L94 182 L122 146 Z" fill="${oc.accent}" opacity=".92"/><rect x="68" y="162" width="64" height="11" rx="2" fill="${oc.accent}" stroke="#332840" stroke-width="2.4"/><path d="M100 162 l8 5 -8 6 -8 -6z" fill="#fff" stroke="#332840" stroke-width="1.8"/>`;
    else if (outfit === 38) bodySvg += `<path d="M70 150 Q100 142 130 150 L132 158 Q100 150 68 158 Z" fill="${oc.accent}" stroke="#332840" stroke-width="2.4"/><path d="M100 156 Q96 172 100 186 M96 160 Q88 172 84 188" fill="none" stroke="${oc.accent}" stroke-width="3.4" stroke-linecap="round"/><path d="M70 166 Q100 176 130 166 L138 182 Q100 192 62 182 Z" fill="#fff" opacity=".5"/>`;
    else if (outfit === 39) bodySvg += `<path d="M70 138 Q100 132 130 138 L140 162 Q100 172 60 162 Z" fill="#fff" stroke="#332840" stroke-width="2.8"/><rect x="97" y="145" width="6" height="15" fill="#ef4444"/><rect x="92.5" y="149.5" width="15" height="6" fill="#ef4444"/><path d="M60 162 Q100 172 140 162" fill="none" stroke="${oc.accent}" stroke-width="3"/>`;
    else if (outfit === 40) bodySvg += `<g fill="#fff" opacity=".85"><circle cx="80" cy="150" r="3"/><circle cx="95" cy="146" r="3"/><circle cx="110" cy="150" r="3"/><circle cx="122" cy="158" r="3"/><circle cx="74" cy="162" r="3"/><circle cx="90" cy="166" r="3"/><circle cx="106" cy="170" r="3"/><circle cx="120" cy="172" r="3"/><circle cx="78" cy="176" r="3"/><circle cx="100" cy="182" r="3"/><circle cx="124" cy="182" r="3"/></g><rect x="68" y="156" width="64" height="6" rx="3" fill="${oc.accent}" stroke="#332840" stroke-width="2"/><path d="M70 138 Q100 146 130 138" fill="none" stroke="#fff" stroke-width="3"/>`;
    else if (outfit === 41) bodySvg += `<g stroke="${oc.accent}" stroke-width="4" opacity=".9"><path d="M72 146 H128"/><path d="M68 158 H132"/><path d="M72 170 H128"/><path d="M74 182 H126"/></g><path d="M86 138 Q100 148 114 138" fill="none" stroke="#332840" stroke-width="2.4"/>`;
    else if (outfit === 42) bodySvg += `<path d="M74 138 L100 156 L126 138" fill="none" stroke="#fff" stroke-width="3.4"/><rect x="80" y="148" width="16" height="13" rx="3" fill="#1e202e" stroke="${oc.accent}" stroke-width="2"/><rect x="106" y="148" width="16" height="13" rx="3" fill="#1e202e" stroke="${oc.accent}" stroke-width="2"/><rect x="68" y="166" width="64" height="6" rx="2" fill="${oc.accent}" stroke="#332840" stroke-width="1.8"/><rect x="84" y="172" width="14" height="10" rx="2" fill="${oc.main}" stroke="#332840" stroke-width="1.8"/><rect x="102" y="172" width="14" height="10" rx="2" fill="${oc.main}" stroke="#332840" stroke-width="1.8"/>`;
    else if (outfit === 43) bodySvg += `<path d="M80 138 L100 162 L120 138 Z" fill="#fff" opacity=".85" stroke="#332840" stroke-width="2.4"/><path d="M86 140 L100 158 L114 140" fill="none" stroke="${oc.accent}" stroke-width="2.6"/><rect x="68" y="164" width="64" height="8" rx="2" fill="none" stroke="#332840" stroke-width="3"/><rect x="95" y="163" width="10" height="10" rx="2" fill="${oc.accent}" stroke="#332840" stroke-width="1.8"/><circle cx="86" cy="154" r="2.4" fill="${oc.accent}"/><circle cx="86" cy="176" r="2.4" fill="${oc.accent}"/>`;
    else if (outfit === 44) bodySvg += `<path d="M82 137 Q100 146 118 137" fill="none" stroke="${oc.accent}" stroke-width="5" stroke-linecap="round"/><line x1="100" y1="144" x2="100" y2="188" stroke="#fff" stroke-width="2.8"/><path d="M68 176 H132" stroke="${oc.accent}" stroke-width="5" stroke-linecap="round"/><circle cx="78" cy="158" r="4" fill="${oc.accent}" stroke="#332840" stroke-width="1.6"/><path d="M118 150 l4 4 -4 4 -4 -4z" fill="#fff" stroke="#332840" stroke-width="1.4"/>`;
    else if (outfit === 45) bodySvg += `<path d="M90 140 Q92 150 88 156 M110 140 Q108 150 112 156" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/><path d="M84 160 h32 v18 q-16 8 -32 0z" fill="#fff" opacity=".85" stroke="#332840" stroke-width="2.2"/><circle cx="100" cy="168" r="4" fill="#fbcfe8"/><circle cx="94" cy="162" r="2.6" fill="${oc.accent}"/><circle cx="106" cy="162" r="2.6" fill="${oc.accent}"/><circle cx="90" cy="154" r="2" fill="${oc.accent}"/><circle cx="110" cy="154" r="2" fill="${oc.accent}"/>`;
    else if (outfit === 46) bodySvg += `<rect x="86" y="134" width="28" height="8" rx="3" fill="${oc.accent}" stroke="#332840" stroke-width="2.2"/><line x1="100" y1="142" x2="100" y2="188" stroke="${oc.accent}" stroke-width="3"/><path d="M88 152 h24 M88 164 h24 M88 176 h24" stroke="${oc.accent}" stroke-width="2.6" stroke-linecap="round"/><circle cx="100" cy="152" r="3" fill="${oc.accent}" stroke="#332840" stroke-width="1.4"/><circle cx="100" cy="164" r="3" fill="${oc.accent}" stroke="#332840" stroke-width="1.4"/><circle cx="100" cy="176" r="3" fill="${oc.accent}" stroke="#332840" stroke-width="1.4"/><path d="M68 138 v50 M132 138 v50" stroke="${oc.accent}" stroke-width="4"/>`;
    else if (outfit === 47) bodySvg += `<path d="M68 150 l8 -5 8 5 8 -5 8 5 8 -5 8 5 8 -5 8 5 8 -5" fill="none" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M68 176 l8 5 8 -5 8 5 8 -5 8 5 8 -5 8 5 8 -5 8 5" fill="none" stroke="#f43f5e" stroke-width="3" stroke-linejoin="round"/><path d="M100 158 l5 9 10 2 -7 7 2 10 -10 -5 -10 5 2 -10 -7 -7 10 -2z" fill="#fff" stroke="#fbbf24" stroke-width="2"/>`;
    else if (outfit === 48) bodySvg += `<path d="M66 138 Q100 132 134 138 L144 176 Q100 190 56 176 Z" fill="#fff" opacity=".45" stroke="#332840" stroke-width="2.6"/><path d="M92 138 Q100 148 108 138" fill="none" stroke="#fff" stroke-width="3"/><path d="M100 148 q-8 6 -2 12 q6 -4 2 -12z" fill="#52c48c" stroke="#332840" stroke-width="1.6"/><path d="M78 158 q6 10 0 18 M122 158 q-6 10 0 18" fill="none" stroke="#fff" stroke-width="2.4" opacity=".8"/>`;
    else if (outfit === 49) bodySvg += `<path d="M70 138 L100 158 L130 138 L134 146 L100 168 L66 146 Z" fill="${oc.accent}" stroke="#332840" stroke-width="2.4" stroke-linejoin="round"/><path d="M62 160 L138 172 L138 180 L62 168 Z" fill="#d6425a" stroke="#332840" stroke-width="2"/><circle cx="100" cy="150" r="5" fill="#facc15" stroke="#332840" stroke-width="2"/><path d="M84 176 h8 v10 h-8z M110 176 h8 v10 h-8z" fill="#1e202e"/>`;
    else if (outfit === 50) bodySvg += `<path d="M84 138 L100 156 L116 138 Z" fill="#fff" opacity=".85"/><g fill="#fde047"><path d="M76 152 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2z"/><path d="M122 158 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2z"/><path d="M94 168 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2z"/><path d="M120 176 l1.5 3 3 1.5 -3 1.5 -1.5 3 -1.5 -3 -3 -1.5 3 -1.5z"/></g><line x1="100" y1="156" x2="100" y2="188" stroke="${oc.accent}" stroke-width="3.4"/>`;
    else if (outfit === 51) bodySvg += `<path d="M82 146 L118 146 L124 188 Q100 194 76 188 Z" fill="#fff" stroke="#332840" stroke-width="2.6"/><path d="M84 142 L82 150 M116 142 L118 150" stroke="#332840" stroke-width="3"/><rect x="88" y="162" width="24" height="14" rx="3" fill="${oc.accent}" stroke="#332840" stroke-width="1.8"/><circle cx="100" cy="156" r="3.4" fill="${oc.accent}"/>`;
    else if (outfit === 52) bodySvg += `<path d="M70 140 H94 V154 H70 Z M106 140 H130 V154 H106 Z" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/><circle cx="100" cy="160" r="6" fill="#38bdf8" stroke="#0e7490" stroke-width="2.4"/><path d="M72 170 L88 164 M128 170 L112 164 M72 180 L88 176 M128 180 L112 176" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round"/><line x1="100" y1="166" x2="100" y2="188" stroke="#e2e8f0" stroke-width="2.4"/>`;
    else if (outfit === 53) bodySvg += `<path d="M66 138 Q100 130 134 138 L142 176 Q100 190 58 176 Z" fill="#e23b45" opacity=".88" stroke="#7f1d2e" stroke-width="2.6"/><path d="M90 138 Q100 146 110 138" fill="none" stroke="#ffd5d8" stroke-width="3"/><path d="M100 150 l-9 5 9 5 9 -5z" fill="#fde68a" stroke="#7f1d2e" stroke-width="1.6"/><circle cx="100" cy="155" r="3" fill="#fde68a" stroke="#7f1d2e" stroke-width="1.4"/>`;
    else if (outfit === 54) bodySvg += `<path d="M78 138 Q70 160 68 182 M122 138 Q130 160 132 182" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><line x1="100" y1="140" x2="100" y2="188" stroke="#fff" stroke-width="2.8"/><rect x="86" y="134" width="28" height="7" rx="3" fill="#fff" stroke="#332840" stroke-width="1.8"/><path d="M72 166 H92 M108 166 H128" stroke="${oc.accent}" stroke-width="3.2" stroke-linecap="round"/>`;
    else if (outfit === 55) bodySvg += `<path d="M84 138 L100 152 L116 138 Z" fill="#fff"/><path d="M92 140 L108 140 L100 160 Z" fill="${oc.accent}" stroke="#332840" stroke-width="1.8"/><path d="M74 142 Q72 160 76 180 M126 142 Q128 160 124 180" fill="none" stroke="${oc.accent}" stroke-width="5" opacity=".85"/><path d="M66 176 Q100 190 134 176 L136 182 Q100 194 64 182 Z" fill="#fff" opacity=".8"/>`;
    else if (outfit === 56) bodySvg += `<path d="M84 138 L94 152 L80 160 Z M116 138 L106 152 L120 160 Z" fill="#fff" stroke="#332840" stroke-width="2" stroke-linejoin="round"/><g fill="${oc.accent}"><path d="M100 162 l3 3 -3 3 -3 -3z"/><path d="M84 170 l3 3 -3 3 -3 -3z"/><path d="M116 170 l3 3 -3 3 -3 -3z"/><path d="M100 178 l3 3 -3 3 -3 -3z"/></g><path d="M72 146 h4 M124 146 h4" stroke="#fff" stroke-width="2.6"/>`;
    else if (outfit === 57) bodySvg += `<path d="M86 138 l6 6 M114 138 l-6 6" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/><path d="M80 140 Q100 150 120 140" fill="none" stroke="#fff" stroke-width="3"/><path d="M62 176 Q70 168 78 176 Q86 168 94 176 Q100 168 106 176 Q114 168 122 176 Q130 168 138 176 L138 184 Q100 194 62 184 Z" fill="#fff" opacity=".9"/><path d="M64 180 Q100 190 136 180" fill="none" stroke="${oc.accent}" stroke-width="3"/>`;
    else if (outfit === 58) bodySvg += `<path d="M82 138 L100 160 L118 138 Z" fill="#fff" opacity=".85" stroke="#332840" stroke-width="2.2"/><path d="M70 150 Q100 140 130 150" fill="none" stroke="${oc.accent}" stroke-width="3.4"/><rect x="66" y="164" width="68" height="8" rx="2" fill="${oc.accent}" stroke="#332840" stroke-width="2"/><path d="M100 166 l-10 -4 v10z M100 166 l10 -4 v10z" fill="${oc.accent}" stroke="#332840" stroke-width="1.8"/><path d="M74 186 Q100 194 126 186" fill="none" stroke="#fff" stroke-width="3"/>`;
    else bodySvg += `<path d="M66 138 Q78 136 86 140 L86 158 Q74 156 66 150 Z M134 138 Q122 136 114 140 L114 158 Q126 156 134 150 Z" fill="${oc.accent}" opacity=".85" stroke="#332840" stroke-width="2.2"/><path d="M112 152 a9 9 0 1 0 9 12 a7 7 0 1 1 -9 -12z" fill="#fde047" stroke="#332840" stroke-width="1.8"/><g fill="#fff"><path d="M86 162 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2z"/><path d="M118 174 l1.6 3.4 3.4 1.6 -3.4 1.6 -1.6 3.4 -1.6 -3.4 -3.4 -1.6 3.4 -1.6z"/><path d="M80 178 l1.6 3.4 3.4 1.6 -3.4 1.6 -1.6 3.4 -1.6 -3.4 -3.4 -1.6 3.4 -1.6z"/></g>`;
    return bodySvg;
  }
  function renderAvatarSVG(cfg, portrait = false, view = '') {
    if (cfg && cfg.artStyle === 'pixel') return root.SelenePixelDoll.svg(cfg, dollPalette(cfg), portrait, view === 'body' ? '16 38 48 44' : '');
    const vector = root.SeleneVectorDoll;
    const parts = vector.details(dollPalette(cfg), cfg);
    const {group, pair} = vector;
    const sp = SPECIES[cfg.species % SPECIES.length] || SPECIES[0];
    const skin = SKINS[cfg.skin % SKINS.length] || SKINS[1];
    const hc = HAIR_COLORS[cfg.hairColor % HAIR_COLORS.length] || HAIR_COLORS[2];
    const eyePal = getEyePalette(cfg.eyeColor);
    const ec = eyePal.isGrad ? 'url(#amEyeGrad)' : eyePal.solid;
    const hairTopCol = mixHex(hc.main, hc.hi, 0.24);
    const hairBotCol = mixHex(hc.main, hc.dark, 0.16);
    const hairGradDef = `<linearGradient id="amHairGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${hairTopCol}"/><stop offset="58%" stop-color="${hc.main}"/><stop offset="100%" stop-color="${hairBotCol}"/></linearGradient>`;
    const eyeGradDef = eyePal.isGrad
      ? `<linearGradient id="amEyeGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${eyePal.top}"/><stop offset="52%" stop-color="${eyePal.mid}"/><stop offset="100%" stop-color="${eyePal.bot}"/></linearGradient>`
      : '';
    const eyeDefs = `<defs>${hairGradDef}${eyeGradDef}</defs>`;
    const oc = OUTFIT_COLORS[cfg.outfitColor % OUTFIT_COLORS.length] || OUTFIT_COLORS[0];
    const hs = cfg.hairStyle % HAIR_STYLES.length;
    const faceSh = (cfg.faceShape || 0) % FACE_SHAPES.length;
    const earSt = (cfg.earStyle || 0) % EAR_STYLES.length;
    const es = cfg.eyeStyle % EYE_STYLES.length;
    const ns = (cfg.noseStyle || 0) % NOSE_STYLES.length;
    const ms = cfg.mouthStyle % MOUTH_STYLES.length;
    const bs = cfg.blush % BLUSH_STYLES.length;
    const acc = cfg.headAcc % HEAD_ACC.length;
    const gl = cfg.glasses % GLASSES.length;
    const outfit = cfg.outfit % OUTFITS.length;
    const item = cfg.handItem % HAND_ITEMS.length;
    const bg = cfg.bg % BG_DECO.length;

    // 1. 背景（严丝合缝铺满 200x200，绝不留圆角白边！）
    let bgSvg = '';
    if (bg === 0) {
      bgSvg = `<rect width="200" height="200" fill="#f3efff"/><circle cx="32" cy="38" r="10" fill="#fde047" opacity=".55"/><circle cx="168" cy="46" r="13" fill="#c4b5fd" opacity=".48"/><circle cx="162" cy="158" r="11" fill="#f9a8d4" opacity=".48"/><path d="M36 154l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#a78bfa" opacity=".7"/>`;
    } else if (bg === 1) {
      bgSvg = `<rect width="200" height="200" fill="#fff0f6"/><circle cx="40" cy="40" r="12" fill="#fbcfe8"/><circle cx="164" cy="52" r="9" fill="#f9a8d4" opacity=".6"/><path d="M160 150c-4-7-14-4-14 3 0 6 14 14 14 14s14-8 14-14c0-7-10-10-14-3z" fill="#fb7185" opacity=".45"/>`;
    } else if (bg === 2) {
      bgSvg = `<rect width="200" height="200" fill="#fdfbf7"/>`;
    } else if (bg === 3) {
      bgSvg = `<defs><linearGradient id="amBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e0e7ff"/><stop offset="100%" stop-color="#fce7f3"/></linearGradient></defs><rect width="200" height="200" fill="url(#amBg)"/><ellipse cx="50" cy="180" rx="52" ry="22" fill="#fff" opacity=".65"/><ellipse cx="150" cy="182" rx="54" ry="24" fill="#fff" opacity=".65"/>`;
    }

    // 2. 尾巴/翅膀
    let tailSvg = '';
    if (sp.tail === 'cat') {
      tailSvg = `<path d="M134 170 Q168 164 166 138 Q164 126 156 132" fill="none" stroke="${hc.dark}" stroke-width="11" stroke-linecap="round"/><path d="M134 170 Q168 164 166 138 Q164 126 156 132" fill="none" stroke="${hc.main}" stroke-width="6.5" stroke-linecap="round"/>`;
    } else if (sp.tail === 'puff') {
      tailSvg = `<circle cx="144" cy="168" r="13" fill="#fff" stroke="#332840" stroke-width="3.4"/>`;
    } else if (sp.tail === 'devil') {
      tailSvg = `<path d="M134 170 Q166 168 166 142" fill="none" stroke="#332840" stroke-width="5" stroke-linecap="round"/><path d="M166 134 L175 144 L166 149 L157 144 Z" fill="#f43f5e" stroke="#332840" stroke-width="2.5"/>`;
    } else if (sp.tail === 'wings') {
      tailSvg = `<ellipse cx="46" cy="148" rx="22" ry="12" transform="rotate(-24 46 148)" fill="#fff" stroke="#94a3b8" stroke-width="3"/><ellipse cx="154" cy="148" rx="22" ry="12" transform="rotate(24 154 148)" fill="#fff" stroke="#94a3b8" stroke-width="3"/>`;
    } else if (sp.tail === 'foxtail') {
      tailSvg = `<path d="M119 149C147 148 151 161 166 163C178 165 185 175 187 190C178 184 174 191 158 188C139 185 130 169 119 149Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.2"/><path d="M162 165C173 165 181 174 184 187Q177 184 165 187L159 182L166 182L160 175L166 176Z" fill="#fffaf4"/>`;
    } else if (sp.tail === 'dogtail') {
      tailSvg = `<path d="M134 168 Q162 154 158 136" fill="none" stroke="${hc.dark}" stroke-width="10" stroke-linecap="round"/><path d="M134 168 Q162 154 158 136" fill="none" stroke="${hc.main}" stroke-width="6" stroke-linecap="round"/>`;
    } else if (sp.tail === 'dragonwing') {
      tailSvg = `<path d="M62 146 L24 128 L34 156 L58 160 Z" fill="${oc.main}" stroke="#332840" stroke-width="3" stroke-linejoin="round"/><path d="M138 146 L176 128 L166 156 L142 160 Z" fill="${oc.main}" stroke="#332840" stroke-width="3" stroke-linejoin="round"/>`;
    } else if (sp.tail === 'cyberwing') {
      tailSvg = `<path d="M58 146 L26 134 L34 152 L56 158 Z" fill="#38bdf8" opacity=".75" stroke="#0284c7" stroke-width="2.5"/><path d="M142 146 L174 134 L166 152 L144 158 Z" fill="#38bdf8" opacity=".75" stroke="#0284c7" stroke-width="2.5"/>`;
    }

    // 3. 后发（27款精绘：贝塞尔流线发束 + 发丝纹理 + 丝带细节）
    const drawBraid = (x, flip) => {
      const d = flip ? -1 : 1;
      return `<g>` +
        `<path d="M${x} 112 C${x - 10 * d} 122 ${x - 8 * d} 134 ${x + 1 * d} 138 C${x + 10 * d} 132 ${x + 9 * d} 120 ${x} 112 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.2" stroke-linejoin="round"/>` +
        `<path d="M${x - 6 * d} 129 C${x - 12 * d} 138 ${x - 7 * d} 148 ${x + 2 * d} 151 C${x + 10 * d} 146 ${x + 8 * d} 136 ${x + 1 * d} 131 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.2" stroke-linejoin="round"/>` +
        `<path d="M${x - 5 * d} 145 C${x - 10 * d} 153 ${x - 6 * d} 162 ${x + 1 * d} 165 C${x + 9 * d} 160 ${x + 7 * d} 151 ${x + 1 * d} 147 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.2" stroke-linejoin="round"/>` +
        `<path d="M${x - 4 * d} 160 C${x - 8 * d} 168 ${x - 4 * d} 175 ${x} 177 C${x + 6 * d} 173 ${x + 6 * d} 166 ${x + 1 * d} 162 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3" stroke-linejoin="round"/>` +
        `<path d="M${x - 2 * d} 176 C${x - 6 * d} 184 ${x - 1 * d} 190 ${x + 3 * d} 192 C${x + 4 * d} 185 ${x + 6 * d} 180 ${x + 3 * d} 175 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="2.8" stroke-linejoin="round"/>` +
        `<path d="M${x - 5 * d} 123 L${x + 5 * d} 133 M${x + 5 * d} 135 L${x - 5 * d} 146 M${x - 4 * d} 150 L${x + 4 * d} 159 M${x + 4 * d} 162 L${x - 3 * d} 170" stroke="${hc.dark}" stroke-width="2" stroke-linecap="round" opacity=".65"/>` +
        `<path d="M${x - 7 * d} 173 Q${x} 170 ${x + 7 * d} 173 L${x + 9 * d} 181 L${x} 177 L${x - 9 * d} 181 Z" fill="${oc.accent}" stroke="${hc.dark}" stroke-width="2.2" stroke-linejoin="round"/>` +
        `<circle cx="${x}" cy="175" r="3.5" fill="${oc.accent}" stroke="${hc.dark}" stroke-width="2"/>` +
      `</g>`;
    };
    const drawBow = (cx, cy, rot) => `<g transform="rotate(${rot} ${cx} ${cy})"><path d="M${cx} ${cy} L${cx - 11} ${cy - 6} Q${cx - 13} ${cy} ${cx - 10} ${cy + 6} Z M${cx} ${cy} L${cx + 11} ${cy - 6} Q${cx + 13} ${cy} ${cx + 10} ${cy + 6} Z" fill="${oc.accent}" stroke="${hc.dark}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="${cx}" cy="${cy}" r="3.8" fill="${oc.accent}" stroke="${hc.dark}" stroke-width="2.2"/></g>`;

    let backHair = '';
    if (hs === 0) {
      // 微卷长发：自然层次微卷发尾
      backHair = `<path d="M50 74 C39 110 34 146 46 168 C40 176 48 184 62 180 C74 186 90 186 100 182 C110 186 126 186 138 180 C152 184 160 176 154 168 C166 146 161 110 150 74 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8" stroke-linejoin="round"/><path d="M48 122 Q42 148 54 170 M152 122 Q158 148 146 170" fill="none" stroke="${hc.dark}" stroke-width="2.2" stroke-linecap="round" opacity=".4"/><path d="M46 134 Q44 150 50 162 M154 134 Q156 150 150 162" fill="none" stroke="${hc.hi}" stroke-width="2.6" stroke-linecap="round" opacity=".6"/>`;
    } else if (hs === 1) {
      // 软萌双马尾：高扎弧形飘逸马尾 + 蝴蝶结发绳
      backHair = `<ellipse cx="100" cy="90" rx="50" ry="42" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8"/>` +
        `<path d="M52 78 C24 72 16 108 24 148 C28 164 38 176 48 178 C40 164 42 146 50 132 C44 144 48 160 56 166 C56 144 58 114 58 90 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.6" stroke-linejoin="round"/>` +
        `<path d="M148 78 C176 72 184 108 176 148 C172 164 162 176 152 178 C160 164 158 146 150 132 C156 144 152 160 144 166 C144 144 142 114 142 90 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.6" stroke-linejoin="round"/>` +
        `<path d="M34 98 C26 118 28 142 38 160 M166 98 C174 118 172 142 162 160" fill="none" stroke="${hc.hi}" stroke-width="2.8" stroke-linecap="round" opacity=".65"/>` +
        drawBow(52, 82, -24) + drawBow(148, 82, 24);
    } else if (hs === 2) {
      // 元气丸子头：饱满螺旋双丸子 + 丝带 + 颈后碎发
      backHair = `<path d="M52 106 L44 134 L58 128 L66 138 L134 138 L142 128 L156 134 L148 106 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.5" stroke-linejoin="round"/>` +
        `<circle cx="52" cy="50" r="20" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8"/><path d="M42 46 Q52 38 62 48 Q54 60 44 54" fill="none" stroke="${hc.dark}" stroke-width="2.2" stroke-linecap="round" opacity=".45"/><path d="M44 42 Q52 36 59 42" fill="none" stroke="${hc.hi}" stroke-width="2.8" stroke-linecap="round" opacity=".7"/>` +
        `<circle cx="148" cy="50" r="20" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8"/><path d="M138 48 Q148 38 158 46 Q156 58 144 54" fill="none" stroke="${hc.dark}" stroke-width="2.2" stroke-linecap="round" opacity=".45"/><path d="M141 42 Q148 36 156 42" fill="none" stroke="${hc.hi}" stroke-width="2.8" stroke-linecap="round" opacity=".7"/>` +
        drawBow(62, 62, 34) + drawBow(138, 62, -34);
    } else if (hs === 3) {
      // 蓬松波波头：内扣包脸齐肩发尾
      backHair = `<path d="M50 74 C46 96 32 131 54 150 C64 156 80 154 100 154 C120 154 136 156 146 150 C168 131 154 96 150 74 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8" stroke-linejoin="round"/><path d="M46 118 Q46 138 60 146 M154 118 Q154 138 140 146" fill="none" stroke="${hc.hi}" stroke-width="2.8" stroke-linecap="round" opacity=".55"/>`;
    } else if (hs === 4) {
      // 狼尾短发：外翘分层碎尾
      backHair = `<path d="M48 92 C44 114 38 134 32 146 L52 140 L44 158 L64 148 L72 158 L100 148 L128 158 L136 148 L156 158 L148 140 L168 146 C162 134 156 114 152 92 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.6" stroke-linejoin="round"/><path d="M52 126 L44 146 M148 126 L156 146" stroke="${hc.dark}" stroke-width="2" opacity=".4"/>`;
    } else if (hs === 5) {
      // 公主切长直：利落垂顺长发底
      backHair = `<path d="M46 84 C42 124 35 155 41 181 Q50 186 63 182 L66 176 L67 184 Q100 190 133 184 L134 176 L137 182 Q150 186 159 181 C165 155 158 124 154 84 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8" stroke-linejoin="round"/><path d="M56 120 V176 M144 120 V176" stroke="${hc.dark}" stroke-width="2" opacity=".3"/><path d="M52 114 V156 M148 114 V156" stroke="${hc.hi}" stroke-width="2.6" stroke-linecap="round" opacity=".5"/>`;
    } else if (hs === 6) {
      // 单侧高马尾：跃动弧形侧马尾 + 蝴蝶结
      backHair = `<ellipse cx="100" cy="90" rx="50" ry="42" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8"/>` +
        `<path d="M134 56 C166 44 184 82 174 134 C170 150 158 164 148 166 C156 150 158 130 152 114 C156 128 148 144 140 150 C146 128 144 98 134 76 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.6" stroke-linejoin="round"/>` +
        `<path d="M156 78 C168 100 166 126 156 148" fill="none" stroke="${hc.hi}" stroke-width="3" stroke-linecap="round" opacity=".65"/>` +
        drawBow(138, 60, 28);
    } else if (hs === 7) {
      // 慵懒低双马尾：耳下柔顺垂坠双尾 + 丝带
      backHair = `<ellipse cx="100" cy="90" rx="50" ry="42" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8"/>` +
        `<path d="M54 120 C36 128 30 154 36 178 C40 184 50 186 56 176 C52 164 56 152 60 144 C58 158 60 170 66 174 C66 154 64 134 58 122 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.5" stroke-linejoin="round"/>` +
        `<path d="M146 120 C164 128 170 154 164 178 C160 184 150 186 144 176 C148 164 144 152 140 144 C142 158 140 170 134 174 C134 154 136 134 142 122 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.5" stroke-linejoin="round"/>` +
        drawBow(54, 124, -18) + drawBow(146, 124, 18);
    } else if (hs === 8) {
      // 羊角小卷：蓬松螺旋羊角卷
      backHair = `<ellipse cx="100" cy="90" rx="50" ry="42" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8"/>` +
        `<path d="M52 78 C22 72 16 106 30 124 C42 136 58 124 54 108 C50 96 38 96 36 106 C35 113 44 114 46 108" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="M148 78 C178 72 184 106 170 124 C158 136 142 124 146 108 C150 96 162 96 164 106 C165 113 156 114 154 108" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>` +
        drawBow(52, 78, -28) + drawBow(148, 78, 28);
    } else if (hs === 9) {
      // 法式麻花辫：自然后发 + 左侧真实编织麻花辫
      backHair = `<path d="M48 84 C40 110 44 136 58 146 L142 146 C156 136 160 110 152 84 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8"/>` + drawBraid(50, false);
    } else if (hs === 10 || hs === 12 || hs === 13 || hs === 14 || hs === 16) {
      backHair = `<path d="M50 86 C46 108 50 126 60 132 L140 132 C150 126 154 108 150 86 C150 54 128 40 100 40 C72 40 50 54 50 86 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8"/>`;
    } else if (hs === 11) {
      // 星云大波浪：层叠 S 形海浪长卷
      backHair = `<path d="M50 73 C46 90 21 105 42 140 C26 154 32 176 52 184 Q74 174 100 184 Q126 174 148 184 C168 176 174 154 158 140 C179 105 154 90 150 73 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8" stroke-linejoin="round"/><path d="M42 114 Q34 128 44 142 Q34 158 48 174 M158 114 Q166 128 156 142 Q166 158 152 174" fill="none" stroke="${hc.hi}" stroke-width="3" stroke-linecap="round" opacity=".65"/>`;
    } else if (hs === 15) {
      // 热血刺猬头：凌厉多向放射尖刺
      backHair = `<path d="M44 92 Q41 81 36 78 L46 77 Q42 66 38 61 L63 67 Q96 50 138 63 L158 54 L153 76 L164 72 L152 98 L155 116 L140 110 L145 127 L53 126 L58 113 L42 117Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.6" stroke-linejoin="round"/>`;
    } else if (hs === 17) {
      // 古风束发高马尾：发冠束发 + 飘逸长马尾
      backHair = `<path d="M86 44 C86 24 94 14 100 14 C106 14 114 24 114 44 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.6"/>` +
        `<path d="M108 22 C148 18 168 62 162 124 C158 144 148 158 138 164 C146 142 146 116 138 92 C142 110 136 128 128 138 C134 110 128 76 112 46 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.6" stroke-linejoin="round"/>` +
        `<rect x="88" y="34" width="24" height="8" rx="3" fill="${oc.accent}" stroke="${hc.dark}" stroke-width="2.4"/>` +
        `<ellipse cx="100" cy="90" rx="50" ry="42" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8"/>`;
    } else if (hs === 18) {
      // 慵懒中长卷(男)：及肩外翻微卷碎发
      backHair = `<path d="M46 84 C36 110 38 136 48 152 L60 146 L56 158 L74 150 L126 150 L144 158 L140 146 L152 152 C162 136 164 110 154 84 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.6" stroke-linejoin="round"/>`;
    } else if (hs === 19) {
      // 利落寸头(男)
      backHair = `<ellipse cx="100" cy="84" rx="46" ry="37" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8"/>`;
    } else if (hs === 20) {
      // 仙气长直发：超长飘逸垂顺长发
      backHair = `<path d="M50 75 C38 120 36 158 40 188 L64 182 L78 190 L100 184 L122 190 L136 182 L160 188 C164 158 162 120 150 75 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8" stroke-linejoin="round"/><path d="M52 118 Q48 150 50 176 M148 118 Q152 150 150 176" fill="none" stroke="${hc.hi}" stroke-width="2.8" stroke-linecap="round" opacity=".55"/>`;
    } else if (hs === 21) {
      // 猫耳双丸子：立体尖耳发髻 + 柔顺中长后发
      backHair = `<path d="M46 88 C40 116 44 144 58 154 L142 154 C156 144 160 116 154 88 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8"/>` +
        `<path d="M48 64 C46 42 54 24 62 24 C70 24 80 40 84 50 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8" stroke-linejoin="round"/><path d="M58 50 Q62 34 72 46" fill="none" stroke="${hc.hi}" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>` +
        `<path d="M152 64 C154 42 146 24 138 24 C130 24 120 40 116 50 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8" stroke-linejoin="round"/><path d="M142 50 Q138 34 128 46" fill="none" stroke="${hc.hi}" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>`;
    } else if (hs === 22) {
      // 侧编单麻花：垂顺后发 + 右侧真实编织麻花辫
      backHair = `<path d="M48 84 C40 112 44 140 58 150 L142 150 C156 140 160 112 152 84 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8"/>` + drawBraid(150, true);
    } else if (hs === 23) {
      // 美式微分碎发(男)
      backHair = `<ellipse cx="100" cy="86" rx="49" ry="40" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8"/>`;
    } else if (hs === 24) {
      // 金色大波浪：丰盈双层大卷波浪
      backHair = `<path d="M50 72 C46 90 21 108 40 144 C22 160 30 184 54 188 C72 178 86 188 100 184 C114 188 128 178 146 188 C170 184 178 160 160 144 C179 108 154 90 150 72 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8" stroke-linejoin="round"/><path d="M38 112 Q28 128 44 142 Q32 160 50 176 M162 112 Q172 128 156 142 Q168 160 150 176" fill="none" stroke="${hc.hi}" stroke-width="3.4" stroke-linecap="round" opacity=".72"/><path d="M46 126 Q42 142 52 158 M154 126 Q158 142 148 158" fill="none" stroke="${hc.dark}" stroke-width="2" stroke-linecap="round" opacity=".38"/>`;
    } else if (hs === 25) {
      // 潮流前刺(男)
      backHair = `<path d="M50 88 C46 62 64 40 100 40 C136 40 154 62 150 88 L142 104 L58 104 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8"/>`;
    } else {
      // 韩系纹理烫(男)
      backHair = `<path d="M46 92 C36 66 56 36 100 36 C144 36 164 66 154 92 C158 108 150 122 140 120 L60 120 C50 122 42 108 46 92 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.8" stroke-linejoin="round"/>`;
    }

    const bodySvg = outfitBody(oc, skin, outfit);

    // 5. 头部 + 多样耳朵形状 + 种族耳朵
    let earSvg = `<circle cx="54" cy="100" r="10" fill="${skin.fill}" stroke="#332840" stroke-width="3.6"/><circle cx="146" cy="100" r="10" fill="${skin.fill}" stroke="#332840" stroke-width="3.6"/>`;
    if (earSt === 1 || (earSt === 0 && sp.ear === 'elf')) {
      earSvg = pair(`<path d="M56 94Q46 96 32 89Q38 108 54 110Z" fill="${skin.fill}" stroke="#573849" stroke-width="3"/><path d="M41 98Q46 99 51 105" fill="none" stroke="${skin.shade}" stroke-width="2.6"/>`);
    } else if (earSt === 2) {
      earSvg = `<ellipse cx="49" cy="100" rx="13" ry="11" transform="rotate(-12 49 100)" fill="${skin.fill}" stroke="#332840" stroke-width="3.6"/><path d="M46 97 Q50 100 47 104" fill="none" stroke="${skin.shade}" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="151" cy="100" rx="13" ry="11" transform="rotate(12 151 100)" fill="${skin.fill}" stroke="#332840" stroke-width="3.6"/><path d="M154 97 Q150 100 153 104" fill="none" stroke="${skin.shade}" stroke-width="2.4" stroke-linecap="round"/>`;
    } else if (earSt === 3) {
      earSvg = `<ellipse cx="53" cy="104" rx="8.5" ry="13" transform="rotate(14 53 104)" fill="${skin.fill}" stroke="#332840" stroke-width="3.6"/><ellipse cx="147" cy="104" rx="8.5" ry="13" transform="rotate(-14 147 104)" fill="${skin.fill}" stroke="#332840" stroke-width="3.6"/>`;
    } else if (earSt === 4) {
      earSvg = `<circle cx="54" cy="100" r="10" fill="${skin.fill}" stroke="#332840" stroke-width="3.6"/><circle cx="51" cy="107" r="3.2" fill="#e2e8f0" stroke="#332840" stroke-width="1.8"/><circle cx="146" cy="100" r="10" fill="${skin.fill}" stroke="#332840" stroke-width="3.6"/><circle cx="149" cy="107" r="3.2" fill="#e2e8f0" stroke="#332840" stroke-width="1.8"/><circle cx="149" cy="98" r="2.2" fill="#38bdf8" stroke="#332840" stroke-width="1.5"/>`;
    } else if (earSt === 5) {
      earSvg = `<path d="M56 94 L32 82 L44 98 L36 106 L52 108 Z" fill="#fff" stroke="#64748b" stroke-width="2.8" stroke-linejoin="round"/><path d="M144 94 L168 82 L156 98 L164 106 L148 108 Z" fill="#fff" stroke="#64748b" stroke-width="2.8" stroke-linejoin="round"/>`;
    } else if (earSt === 6) {
      earSvg = `<rect x="42" y="88" width="13" height="24" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="2.6"/><circle cx="48.5" cy="100" r="3" fill="#38bdf8"/><rect x="145" y="88" width="13" height="24" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="2.6"/><circle cx="151.5" cy="100" r="3" fill="#38bdf8"/>`;
    } else if (earSt === 7) {
      earSvg = `<circle cx="54" cy="100" r="10" fill="${skin.fill}" stroke="#332840" stroke-width="3.6"/><line x1="52" y1="109" x2="52" y2="116" stroke="#facc15" stroke-width="2"/><circle cx="52" cy="119" r="4.2" fill="#fff7ed" stroke="#d97706" stroke-width="1.8"/><circle cx="146" cy="100" r="10" fill="${skin.fill}" stroke="#332840" stroke-width="3.6"/><line x1="148" y1="109" x2="148" y2="116" stroke="#facc15" stroke-width="2"/><circle cx="148" cy="119" r="4.2" fill="#fff7ed" stroke="#d97706" stroke-width="1.8"/>`;
    }
    let topAnimalEars = '';
    if (sp.ear === 'cat') topAnimalEars = `<path d="M56 62 L62 28 L86 48 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.6" stroke-linejoin="round"/><path d="M62 54 L65 36 L78 48 Z" fill="#fda4af"/><path d="M144 62 L138 28 L114 48 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.6" stroke-linejoin="round"/><path d="M138 54 L135 36 L122 48 Z" fill="#fda4af"/>`;
    else if (sp.ear === 'rabbit') topAnimalEars = `<ellipse cx="75" cy="28" rx="10" ry="23" transform="rotate(-12 75 28)" fill="#fff" stroke="#332840" stroke-width="3.5"/><ellipse cx="75" cy="30" rx="5" ry="14" transform="rotate(-12 75 30)" fill="#fda4af"/><ellipse cx="125" cy="28" rx="10" ry="23" transform="rotate(12 125 28)" fill="#fff" stroke="#332840" stroke-width="3.5"/><ellipse cx="125" cy="30" rx="5" ry="14" transform="rotate(12 125 30)" fill="#fda4af"/>`;
    else if (sp.ear === 'bear') topAnimalEars = `<circle cx="62" cy="48" r="15" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.6"/><circle cx="62" cy="48" r="8" fill="#fda4af"/><circle cx="138" cy="48" r="15" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.6"/><circle cx="138" cy="48" r="8" fill="#fda4af"/>`;
    else if (sp.ear === 'fox') topAnimalEars = `<path d="M52 64 L54 20 L88 46 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.6" stroke-linejoin="round"/><path d="M58 54 L59 32 L78 46 Z" fill="#fff"/><path d="M148 64 L146 20 L112 46 Z" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.6" stroke-linejoin="round"/><path d="M142 54 L141 32 L122 46 Z" fill="#fff"/>`;
    else if (sp.ear === 'puppy') topAnimalEars = `<ellipse cx="48" cy="96" rx="13" ry="26" transform="rotate(14 48 96)" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.6"/><ellipse cx="152" cy="96" rx="13" ry="26" transform="rotate(-14 152 96)" fill="${hc.main}" stroke="${hc.dark}" stroke-width="3.6"/>`;
    else if (sp.ear === 'dragon') topAnimalEars = `<path d="M68 48 L54 20 L82 40 Z" fill="#facc15" stroke="#332840" stroke-width="3.2"/><path d="M132 48 L146 20 L118 40 Z" fill="#facc15" stroke="#332840" stroke-width="3.2"/>`;
    else if (sp.ear === 'cyber') topAnimalEars = `<rect x="44" y="76" width="12" height="30" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="2.6"/><rect x="144" y="76" width="12" height="30" rx="5" fill="#1e293b" stroke="#38bdf8" stroke-width="2.6"/><line x1="76" y1="42" x2="70" y2="20" stroke="#38bdf8" stroke-width="3.2"/><circle cx="70" cy="18" r="5" fill="#38bdf8"/>`;

    let blushSvg = '';
    if (bs === 0 || bs === 1) blushSvg = parts.cheeks;
    else if (bs === 2) blushSvg = `<ellipse cx="70" cy="112" rx="8" ry="4.5" fill="#ff8fab" opacity=".42"/><ellipse cx="130" cy="112" rx="8" ry="4.5" fill="#ff8fab" opacity=".42"/><circle cx="66" cy="111" r="1.4" fill="#9a5b3c"/><circle cx="72" cy="114" r="1.4" fill="#9a5b3c"/><circle cx="128" cy="114" r="1.4" fill="#9a5b3c"/><circle cx="134" cy="111" r="1.4" fill="#9a5b3c"/>`;
    else if (bs === 3) blushSvg = `<rect x="118" y="109" width="18" height="8" rx="3" transform="rotate(-12 127 113)" fill="#fde68a" stroke="#b45309" stroke-width="1.8"/>`;
    else if (bs === 4) blushSvg = `<path d="M128 110c-2-3-6-2-6 1 0 3 6 6 6 6s6-3 6-6c0-3-4-4-6-1z" fill="#fb7185"/>`;

    // 5 款精致日系 Q 版脸型轮廓（柔和梅紫描边 + 细腻下颌收束，告别宽圆饼脸）
    const facePaths = [
      'M56 88 C56 58 74 49 100 49 C126 49 144 58 144 88 C144 114 128 134 100 139 C72 134 56 114 56 88 Z',
      'M57 87 C57 58 75 49 100 49 C125 49 143 58 143 87 C143 111 124 132 100 140 C76 132 57 111 57 87 Z',
      'M55 89 C55 58 74 49 100 49 C126 49 145 58 145 89 C145 117 128 138 100 138 C72 138 55 117 55 89 Z',
      'M54 91 C54 59 73 49 100 49 C127 49 146 59 146 91 C146 121 129 139 100 139 C71 139 54 121 54 91 Z',
      'M56 88 C56 58 74 49 100 49 C126 49 144 58 144 88 C144 111 134 126 119 135 C111 139 106 140 100 140 C94 140 89 139 81 135 C66 126 56 111 56 88 Z',
    ];
    const faceOutline = facePaths[faceSh] || facePaths[0];
    const headSvg = `${group('translate(0 6) translate(100 100) scale(.95 .85) translate(-100 -100)',earSvg)}
      ${group('translate(100 100) scale(1.07 1) translate(-100 -100)',`<path d="${faceOutline}" fill="url(#vdSkin)" stroke="#573849" stroke-width="2.6"/>`)}
      ${blushSvg}`;

    // 6. 眼睛
    let eyesSvg = '';
    if ([0,2,3,6,7,10,11,13].includes(es)) eyesSvg = vector.eyes(es);
    else if (es === 1) eyesSvg = `<path d="M68 102 Q78 90 88 102" fill="none" stroke="#2b2238" stroke-width="4.5" stroke-linecap="round"/><path d="M112 102 Q122 90 132 102" fill="none" stroke="#2b2238" stroke-width="4.5" stroke-linecap="round"/>`;
    else if (es === 4) eyesSvg = `<rect x="69" y="96" width="18" height="10" rx="5" fill="${ec}" stroke="#2b2238" stroke-width="3"/><line x1="67" y1="96" x2="89" y2="96" stroke="#2b2238" stroke-width="4" stroke-linecap="round"/><circle cx="76" cy="101" r="2.2" fill="#fff"/><rect x="113" y="96" width="18" height="10" rx="5" fill="${ec}" stroke="#2b2238" stroke-width="3"/><line x1="111" y1="96" x2="133" y2="96" stroke="#2b2238" stroke-width="4" stroke-linecap="round"/><circle cx="120" cy="101" r="2.2" fill="#fff"/>`;
    else if (es === 5) eyesSvg = `<path d="M78 109 C66 101 68 90 78 96 C88 90 90 101 78 109 Z" fill="${ec}" stroke="#2b2238" stroke-width="2.6"/><circle cx="75" cy="98" r="2.2" fill="#fff"/><path d="M122 109 C110 101 112 90 122 96 C132 90 134 101 122 109 Z" fill="${ec}" stroke="#2b2238" stroke-width="2.6"/><circle cx="119" cy="98" r="2.2" fill="#fff"/>`;
    else if (es === 8) eyesSvg = `<path d="M68 99 L88 102 L86 107 L70 106 Z" fill="${ec}" stroke="#2b2238" stroke-width="2.8"/><path d="M132 99 L112 102 L114 107 L130 106 Z" fill="${ec}" stroke="#2b2238" stroke-width="2.8"/>`;
    else if (es === 9) eyesSvg = `<circle cx="78" cy="100" r="9.5" fill="#2b2238"/><path d="M78 93l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="${ec}"/><circle cx="122" cy="100" r="9.5" fill="#2b2238"/><path d="M122 93l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="${ec}"/>`;
    else if (es === 12) eyesSvg = `<ellipse cx="78" cy="100" rx="8.5" ry="10" fill="#2b2238"/><ellipse cx="78" cy="103" rx="6" ry="5.5" fill="${ec}"/><circle cx="75" cy="96" r="3.2" fill="#fff"/><ellipse cx="122" cy="100" rx="8.5" ry="10" fill="#2b2238"/><ellipse cx="122" cy="103" rx="6" ry="5.5" fill="#f59e0b"/><circle cx="119" cy="96" r="3.2" fill="#fff"/>`;
    else if (es === 14) eyesSvg = `<path d="M65 95 L88 101 L84 106 L69 104 Z" fill="${ec}" stroke="#2b2238" stroke-width="2.8"/><path d="M63 94 L71 96" stroke="#2b2238" stroke-width="3.2" stroke-linecap="round"/><circle cx="77" cy="100" r="2.2" fill="#fff"/><path d="M135 95 L112 101 L116 106 L131 104 Z" fill="${ec}" stroke="#2b2238" stroke-width="2.8"/><path d="M137 94 L129 96" stroke="#2b2238" stroke-width="3.2" stroke-linecap="round"/><circle cx="123" cy="100" r="2.2" fill="#fff"/>`;
    else eyesSvg = `<rect x="68" y="94" width="20" height="12" rx="4" fill="#0f172a" stroke="#38bdf8" stroke-width="2.4"/><circle cx="78" cy="100" r="3.5" fill="#38bdf8"/><rect x="112" y="94" width="20" height="12" rx="4" fill="#0f172a" stroke="#38bdf8" stroke-width="2.4"/><circle cx="122" cy="100" r="3.5" fill="#38bdf8"/>`;

    // 6.5 鼻子
    let noseSvg = '';
    if (ns === 1) noseSvg = `<circle cx="100" cy="109" r="1.9" fill="#7a4b3c" opacity=".75"/>`;
    else if (ns === 2) noseSvg = `<ellipse cx="100" cy="109" rx="3.4" ry="2.5" fill="${skin.shade}" stroke="#5c3d2e" stroke-width="1.4"/><circle cx="99" cy="108" r="1" fill="#fff" opacity=".8"/>`;
    else if (ns === 3) noseSvg = `<path d="M99 105 Q103 108 98 111" fill="none" stroke="#5c3d2e" stroke-width="2.2" stroke-linecap="round"/>`;
    else if (ns === 4) noseSvg = `<g transform="rotate(-6 100 109)"><rect x="93" y="106" width="14" height="6" rx="2.8" fill="#ffdcab" stroke="#ba7056" stroke-width="1.3"/><path d="M98 107v4m4-4v4" stroke="#ec986b" stroke-width="1.2"/><path d="M95 108h1m8 2h1" stroke="#fff"/></g>`;
    else if (ns === 5) noseSvg = `<path d="M96.5 107 L103.5 107 L100 111.5 Z" fill="#fb7185" stroke="#5c3d2e" stroke-width="1.4" stroke-linejoin="round"/>`;
    else if (ns === 6) noseSvg = `<path d="M99 103 L98 110" stroke="${skin.shade}" stroke-width="2.4" stroke-linecap="round"/><circle cx="100.5" cy="109" r="1.3" fill="#fff" opacity=".85"/>`;

    // 7. 嘴巴
    let mouthSvg = '';
    if (ms === 0) mouthSvg = `<path d="M91 116 Q95.5 122 100 116 Q104.5 122 109 116" fill="none" stroke="#332840" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
    else if (ms === 1) mouthSvg = `<path d="M92 116 Q100 124 108 116" fill="none" stroke="#332840" stroke-width="3.2" stroke-linecap="round"/>`;
    else if (ms === 2) mouthSvg = `<path d="M90 114 Q100 128 110 114 Z" fill="#ff758f" stroke="#332840" stroke-width="3" stroke-linejoin="round"/>`;
    else if (ms === 3) mouthSvg = `<circle cx="100" cy="118" r="3.6" fill="#ff758f" stroke="#332840" stroke-width="2.6"/>`;
    else if (ms === 4) mouthSvg = `<path d="M94 119 Q100 114 106 119" fill="none" stroke="#332840" stroke-width="3.2" stroke-linecap="round"/>`;
    else if (ms === 5) mouthSvg = `<path d="M91 116 Q100 122 109 116" fill="none" stroke="#332840" stroke-width="3"/><ellipse cx="102" cy="122" rx="4.5" ry="5" fill="#ff758f" stroke="#332840" stroke-width="2.4"/>`;
    else if (ms === 6) mouthSvg = `<path d="M90 115 Q100 125 110 115 Z" fill="#ff758f" stroke="#332840" stroke-width="2.8"/><path d="M94 116 L97 120 L99 116 Z" fill="#fff"/>`;
    else if (ms === 7) mouthSvg = `<path d="M91 119 Q102 121 110 114" fill="none" stroke="#332840" stroke-width="3.2" stroke-linecap="round"/>`;
    else if (ms === 8) mouthSvg = `<path d="M89 115 Q100 127 111 115 Z" fill="#fff" stroke="#332840" stroke-width="2.8" stroke-linejoin="round"/>`;
    else if (ms === 9) mouthSvg = `<path d="M88 122 Q91 113 97 117 Q100 120 103 117 Q109 113 112 122" fill="none" stroke="#332840" stroke-width="3" stroke-linecap="round"/>`;
    else if (ms === 10) mouthSvg = `<ellipse cx="100" cy="118" rx="5.5" ry="3.6" fill="#fb7185" stroke="#332840" stroke-width="2.4"/><line x1="96" y1="117" x2="104" y2="117" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`;
    else if (ms === 11) mouthSvg = `<path d="M92 119 Q101 121 109 115" fill="none" stroke="#332840" stroke-width="3" stroke-linecap="round"/><line x1="105" y1="118" x2="120" y2="126" stroke="#84cc16" stroke-width="2.6" stroke-linecap="round"/>`;
    else if (ms === 12) mouthSvg = `<ellipse cx="100" cy="119" rx="4.5" ry="5.5" fill="#ff758f" stroke="#332840" stroke-width="2.8"/>`;
    else mouthSvg = `<path d="M90 118 Q101 125 111 114" fill="none" stroke="#332840" stroke-width="3" stroke-linecap="round"/><path d="M103 119 L106 123 L108 117 Z" fill="#fff" stroke="#332840" stroke-width="1.4"/>`;

    // 8. 12 款眼镜 / 墨镜 / 护目镜 / 口罩
    let glassesSvg = '';
    if (gl === 1) glassesSvg = `<circle cx="78" cy="100" r="14" fill="rgba(255,255,255,0.22)" stroke="#332840" stroke-width="3"/><circle cx="122" cy="100" r="14" fill="rgba(255,255,255,0.22)" stroke="#332840" stroke-width="3"/><line x1="92" y1="100" x2="108" y2="100" stroke="#332840" stroke-width="3"/>`;
    else if (gl === 2) glassesSvg = `<rect x="62" y="90" width="32" height="20" rx="6" fill="#1e202e" stroke="#332840" stroke-width="3"/><rect x="106" y="90" width="32" height="20" rx="6" fill="#1e202e" stroke="#332840" stroke-width="3"/><line x1="94" y1="98" x2="106" y2="98" stroke="#332840" stroke-width="3"/><line x1="68" y1="95" x2="76" y2="104" stroke="#fff" stroke-width="2.5" opacity=".5"/>`;
    else if (gl === 3) glassesSvg = `<circle cx="78" cy="100" r="14" fill="rgba(250,204,21,0.45)" stroke="#d97706" stroke-width="3"/><circle cx="122" cy="100" r="14" fill="rgba(250,204,21,0.45)" stroke="#d97706" stroke-width="3"/><line x1="92" y1="100" x2="108" y2="100" stroke="#d97706" stroke-width="3"/>`;
    else if (gl === 4) glassesSvg = `<line x1="56" y1="88" x2="144" y2="112" stroke="#1e202e" stroke-width="3.2"/><rect x="66" y="90" width="24" height="21" rx="8" fill="#1e202e" stroke="#fff" stroke-width="2"/>`;
    else if (gl === 5) glassesSvg = `<rect x="78" y="110" width="44" height="24" rx="10" fill="#fff" stroke="#332840" stroke-width="3"/><path d="M96 122l4 3 4-3" fill="none" stroke="#ff7aa2" stroke-width="2.5" stroke-linecap="round"/>`;
    else if (gl === 6) glassesSvg = `<defs><linearGradient id="amSunRG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f472b6" stop-opacity=".88"/><stop offset="100%" stop-color="#fbbf24" stop-opacity=".75"/></linearGradient></defs><rect x="62" y="90" width="32" height="20" rx="8" fill="url(#amSunRG)" stroke="#d97706" stroke-width="2.8"/><rect x="106" y="90" width="32" height="20" rx="8" fill="url(#amSunRG)" stroke="#d97706" stroke-width="2.8"/><line x1="94" y1="98" x2="106" y2="98" stroke="#d97706" stroke-width="2.8"/><line x1="68" y1="95" x2="75" y2="102" stroke="#fff" stroke-width="2.4" opacity=".7"/><line x1="112" y1="95" x2="119" y2="102" stroke="#fff" stroke-width="2.4" opacity=".7"/>`;
    else if (gl === 7) glassesSvg = `<path d="M78 113 C62 103 63 87 74 91 C76.5 92 78 94 78 95 C78 94 79.5 92 82 91 C93 87 94 103 78 113 Z" fill="rgba(244,63,94,0.78)" stroke="#be123c" stroke-width="2.6"/><path d="M122 113 C106 103 107 87 118 91 C120.5 92 122 94 122 95 C122 94 123.5 92 126 91 C137 87 138 103 122 113 Z" fill="rgba(244,63,94,0.78)" stroke="#be123c" stroke-width="2.6"/><line x1="91" y1="96" x2="109" y2="96" stroke="#be123c" stroke-width="2.8"/>`;
    else if (gl === 8) glassesSvg = `<rect x="58" y="88" width="84" height="23" rx="10" fill="rgba(15,23,42,0.88)" stroke="#22d3ee" stroke-width="3"/><path d="M64 96 H136" stroke="#38bdf8" stroke-width="4" opacity=".75" stroke-linecap="round"/><path d="M68 93 L78 105 M122 93 L132 105" stroke="#fff" stroke-width="2.2" opacity=".6"/>`;
    else if (gl === 9) glassesSvg = pair(`<path d="M63 104C57 81 94 80 93 103M63 96L55 94" fill="none" stroke="#aa6b40" stroke-width="2.2"/><path d="M63 104Q75 125 93 103" stroke="#e6a764" fill="none" stroke-width="1.1"/><path d="M66 92L70 90" stroke="#ffe0a5" stroke-width="2.3"/>`)+`<path d="M93 98Q100 95 107 98" stroke="#b67946" stroke-width="2" fill="none"/>`;
    else if (gl === 10) glassesSvg = `<path d="M58 88 L93 93 L90 109 Q74 113 62 105 Z" fill="rgba(59,7,100,0.86)" stroke="#2e1065" stroke-width="2.8" stroke-linejoin="round"/><path d="M142 88 L107 93 L110 109 Q126 113 138 105 Z" fill="rgba(59,7,100,0.86)" stroke="#2e1065" stroke-width="2.8" stroke-linejoin="round"/><line x1="92" y1="96" x2="108" y2="96" stroke="#2e1065" stroke-width="2.8"/><line x1="66" y1="94" x2="74" y2="103" stroke="#e9d5ff" stroke-width="2.2" opacity=".65"/>`;
    else if (gl === 11) glassesSvg = `<circle cx="122" cy="100" r="15" fill="rgba(254,249,195,0.22)" stroke="#d97706" stroke-width="3"/><path d="M136 106 Q144 120 138 134" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="3 2"/>`;

    const bangsKey = resolveBangsKey(hs,cfg.bangsStyle||0);
    const hair = vector.frontHair(hc,hs,bangsKey);

    // 10. 头饰（16种）
    let accSvg = '';
    if (acc === 1) accSvg = `<path d="M126 54 A12 12 0 1 0 138 68 A9 9 0 1 1 126 54 Z" fill="#fde047" stroke="#332840" stroke-width="2.8"/>`;
    else if (acc === 2) accSvg = `<path d="M80 44 L84 22 L95 34 L100 18 L105 34 L116 22 L120 44 Z" fill="#facc15" stroke="#332840" stroke-width="3" stroke-linejoin="round"/>`;
    else if (acc === 3) accSvg = `<ellipse cx="86" cy="40" rx="14" ry="9" transform="rotate(-14 86 40)" fill="#fb7185" stroke="#332840" stroke-width="3"/><ellipse cx="114" cy="40" rx="14" ry="9" transform="rotate(14 114 40)" fill="#fb7185" stroke="#332840" stroke-width="3"/><circle cx="100" cy="41" r="6" fill="#f43f5e" stroke="#332840" stroke-width="2.8"/>`;
    else if (acc === 4) accSvg = `<ellipse cx="104" cy="42" rx="44" ry="18" transform="rotate(6 104 42)" fill="${oc.main}" stroke="#332840" stroke-width="3.6"/><line x1="106" y1="24" x2="108" y2="16" stroke="#332840" stroke-width="3.6" stroke-linecap="round"/>`;
    else if (acc === 5) accSvg = `<ellipse cx="100" cy="22" rx="28" ry="8" fill="none" stroke="#facc15" stroke-width="5"/>`;
    else if (acc === 6) accSvg = `<path d="M68 48 Q58 26 76 36 Z" fill="#f43f5e" stroke="#332840" stroke-width="3"/><path d="M132 48 Q142 26 124 36 Z" fill="#f43f5e" stroke="#332840" stroke-width="3"/>`;
    else if (acc === 7) accSvg = `<circle cx="132" cy="54" r="6" fill="#fff" stroke="#332840" stroke-width="2"/><circle cx="142" cy="54" r="6" fill="#fff" stroke="#332840" stroke-width="2"/><circle cx="137" cy="48" r="6" fill="#fff" stroke="#332840" stroke-width="2"/><circle cx="137" cy="60" r="6" fill="#fff" stroke="#332840" stroke-width="2"/><circle cx="137" cy="54" r="4.5" fill="#facc15"/>`;
    else if (acc === 8) accSvg = `<ellipse cx="100" cy="48" rx="52" ry="12" fill="#4c1d95" stroke="#1e1b4b" stroke-width="3.4"/><path d="M66 46 L100 8 L134 46 Z" fill="#5b21b6" stroke="#1e1b4b" stroke-width="3.4" stroke-linejoin="round"/><rect x="74" y="40" width="52" height="7" fill="#facc15"/>`;
    else if (acc === 9) accSvg = `<path d="M54 58 C54 24 146 24 146 58 Z" fill="${oc.main}" stroke="#332840" stroke-width="3.6"/><rect x="52" y="50" width="96" height="14" rx="7" fill="#fff" stroke="#332840" stroke-width="3.2"/><circle cx="100" cy="22" r="10" fill="#fff" stroke="#332840" stroke-width="3"/>`;
    else if (acc === 10) accSvg = `<path d="M68 58l4 8 8 3-8 3-4 8-4-8-8-3 8-3z" fill="#fde047" stroke="#332840" stroke-width="2.2"/>`;
    else if (acc === 11) accSvg = `<path d="M46 98 C46 34 154 34 154 98" fill="none" stroke="#332840" stroke-width="7"/><rect x="38" y="84" width="14" height="28" rx="7" fill="${oc.accent}" stroke="#332840" stroke-width="3"/><rect x="148" y="84" width="14" height="28" rx="7" fill="${oc.accent}" stroke="#332840" stroke-width="3"/>`;
    else if (acc === 12) accSvg = `<path d="M52 56 C52 24 148 24 148 56 Z" fill="${oc.main}" stroke="#332840" stroke-width="3.6"/><path d="M48 54 L166 56 L156 64 L52 62 Z" fill="#1e202e" stroke="#332840" stroke-width="2.8"/>`;
    else if (acc === 13) accSvg = `<rect x="50" y="56" width="100" height="13" rx="6" fill="${oc.accent}" stroke="#332840" stroke-width="3"/>`;
    else if (acc === 14) accSvg = `<rect x="66" y="42" width="26" height="16" rx="5" fill="#1e202e" stroke="#332840" stroke-width="2.6"/><rect x="108" y="42" width="26" height="16" rx="5" fill="#1e202e" stroke="#332840" stroke-width="2.6"/><line x1="92" y1="50" x2="108" y2="50" stroke="#332840" stroke-width="2.8"/>`;
    else if (acc === 15) accSvg = `<rect x="84" y="28" width="32" height="16" rx="4" fill="#fde047" stroke="#332840" stroke-width="2.8"/><circle cx="100" cy="36" r="4" fill="#38bdf8"/>`;
    else if (acc === 16) accSvg = `<path d="M62 50 L68 24 L86 44 Z" fill="#1e202e" stroke="#332840" stroke-width="2.8"/><path d="M138 50 L132 24 L114 44 Z" fill="#1e202e" stroke="#332840" stroke-width="2.8"/>`;
    else if (acc === 17) accSvg = vector.bunnyBow;
    else if (acc === 18) accSvg = `<ellipse cx="100" cy="22" rx="28" ry="8" fill="none" stroke="#a855f7" stroke-width="5"/><circle cx="100" cy="14" r="4" fill="#f43f5e"/>`;
    else if (acc === 19) accSvg = `<path d="M84 44 Q78 24 72 22" fill="none" stroke="#332840" stroke-width="3"/><circle cx="72" cy="22" r="5" fill="#facc15" stroke="#332840" stroke-width="2.2"/><path d="M116 44 Q122 24 128 22" fill="none" stroke="#332840" stroke-width="3"/><circle cx="128" cy="22" r="5" fill="#facc15" stroke="#332840" stroke-width="2.2"/>`;

    // 11. 手持小物（12种）
    let itemSvg = '';
    if (item === 1) itemSvg = `<line x1="142" y1="168" x2="162" y2="124" stroke="#f59e0b" stroke-width="4.5" stroke-linecap="round"/><path d="M164 114l4 8 9 2-7 6 2 9-8-4-8 4 2-9-7-6 9-2z" fill="#fde047" stroke="#332840" stroke-width="2.2"/>`;
    else if (item === 2) itemSvg = `<rect x="136" y="146" width="22" height="26" rx="5" fill="#fbcfe8" stroke="#332840" stroke-width="2.8"/><rect x="134" y="143" width="26" height="6" rx="3" fill="#fff" stroke="#332840" stroke-width="2.4"/><line x1="147" y1="143" x2="150" y2="132" stroke="#f43f5e" stroke-width="3.5" stroke-linecap="round"/>`;
    else if (item === 3) itemSvg = `<circle cx="144" cy="144" r="5" fill="#b87d56" stroke="#332840" stroke-width="2"/><circle cx="158" cy="144" r="5" fill="#b87d56" stroke="#332840" stroke-width="2"/><circle cx="151" cy="154" r="12" fill="#c98d64" stroke="#332840" stroke-width="2.6"/><circle cx="147" cy="152" r="1.8" fill="#1e2028"/><circle cx="155" cy="152" r="1.8" fill="#1e2028"/><ellipse cx="151" cy="157" rx="4" ry="2.8" fill="#fde68a"/>`;
    else if (item === 4) itemSvg = `<rect x="134" y="150" width="32" height="20" rx="6" fill="#6366f1" stroke="#332840" stroke-width="2.8"/><rect x="142" y="154" width="16" height="12" rx="2" fill="#bae6fd"/>`;
    else if (item === 5) itemSvg = `<path d="M150 138l5 10 11 2-8 7 2 11-10-5-10 5 2-11-8-7 11-2z" fill="#fde047" stroke="#d97706" stroke-width="2.6"/>`;
    else if (item === 6) itemSvg = `<line x1="140" y1="170" x2="164" y2="122" stroke="#fb7185" stroke-width="5.5" stroke-linecap="round"/><path d="M156 122 L172 122 M164 114 L164 130" stroke="#f43f5e" stroke-width="5" stroke-linecap="round"/>`;
    else if (item === 7) itemSvg = vector.spray;
    else if (item === 8) itemSvg = `<rect x="136" y="146" width="22" height="26" rx="4" fill="#92400e" stroke="#332840" stroke-width="2.6"/><rect x="136" y="146" width="22" height="9" rx="3" fill="#fff" opacity=".88"/><line x1="148" y1="146" x2="152" y2="133" stroke="#1e2028" stroke-width="3"/>`;
    else if (item === 9) itemSvg = `<rect x="134" y="148" width="30" height="22" rx="5" fill="#334155" stroke="#1e2028" stroke-width="2.6"/><circle cx="149" cy="159" r="7" fill="#93c5fd" stroke="#fff" stroke-width="2"/>`;
    else if (item === 10) itemSvg = `<line x1="138" y1="168" x2="168" y2="126" stroke="#1e2028" stroke-width="5" stroke-linecap="round"/><ellipse cx="142" cy="164" rx="12" ry="9" transform="rotate(-35 142 164)" fill="#ef4444" stroke="#332840" stroke-width="2.6"/>`;
    else if (item === 11) itemSvg = `<circle cx="152" cy="158" r="14" fill="#f97316" stroke="#332840" stroke-width="2.8"/><path d="M138 158 H166 M152 144 V172" stroke="#332840" stroke-width="2"/>`;
    else if (item === 12) itemSvg = `<rect x="134" y="152" width="38" height="12" rx="6" transform="rotate(-24 153 158)" fill="#38bdf8" stroke="#332840" stroke-width="2.6"/><circle cx="144" cy="168" r="3.5" fill="#facc15"/><circle cx="162" cy="160" r="3.5" fill="#facc15"/>`;
    else if (item === 13) itemSvg = `<rect x="136" y="146" width="26" height="30" rx="4" fill="#7c3aed" stroke="#332840" stroke-width="2.6"/><path d="M149 154l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="#fde047"/>`;
    else if (item === 14) itemSvg = `<rect x="136" y="154" width="28" height="18" rx="4" fill="#fff" stroke="#332840" stroke-width="2.5"/><rect x="136" y="154" width="28" height="6" rx="3" fill="#fbcfe8"/><circle cx="150" cy="150" r="5" fill="#ef4444" stroke="#332840" stroke-width="2"/>`;
    else if (item === 15) itemSvg = `<rect x="148" y="130" width="8" height="34" rx="4" transform="rotate(14 152 147)" fill="#f472b6" stroke="#332840" stroke-width="2.2"/><rect x="144" y="160" width="8" height="14" rx="2" transform="rotate(14 148 167)" fill="#1e2028"/>`;

    else if (item === 16) itemSvg = `<g transform="translate(128 141) rotate(9 19 14)" stroke="#30273e" stroke-width="2.3">
      <rect x="6" width="14" height="8" rx="3" fill="#8cddcb"/><rect x="27" y="1" width="7" height="6" rx="2" fill="#ffdb73"/>
      <rect y="4" width="38" height="27" rx="6" fill="#88d7bf"/><path d="M1 11H37V23H1Z" fill="#fff7df" stroke="none"/>
      <circle cx="16" cy="17" r="9" fill="#fffdf6"/><circle cx="16" cy="17" r="6" fill="#4974a0"/>
      <circle cx="14" cy="15" r="2.2" fill="#cbf8ff" stroke="none"/><path d="M29 15h5m-5 4h5" stroke="#ff879d"/>
      <path d="M10 28h18v12H10z" fill="#fffdf6"/><path d="M13 30h12v6H13z" fill="#f699ac" stroke="none"/></g>`;

    const tall = sp.ear === 'rabbit' || [8,17].includes(acc);
    const frame = view === 'body' ? '50 128 100 68' : portrait ? (tall ? '21 0 158 158' : '26 9 148 148') : '0 0 200 200';
    const face = headSvg + eyesSvg + noseSvg + group('translate(100 120) scale(.84) translate(-100 -118)',mouthSvg) + glassesSvg;
    const person = (portrait ? '' : tailSvg) + backHair + bodySvg + parts.hands + face + hair + topAnimalEars + accSvg + (portrait ? '' : itemSvg);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${frame}" stroke-linejoin="round" stroke-linecap="round">${eyeDefs}${parts.defs}${bgSvg}${person}</svg>`;
  }

  // 衣橱缩略图只画衣服区域：矢量直接拼衣服图层，像素沿用像素纸娃娃的身体取景。
  // 缩略图按可见配置缓存，来回切换标签或反复试穿时不必重画整面衣橱。
  const outfitPreviewCache = new Map();
  function outfitPreview(cfg, outfitIdx) {
    const c = { ...cfg, outfit: outfitIdx, bg: 4 };
    const key = [c.artStyle, outfitIdx, c.outfitColor, c.skin, c.hairStyle, c.hairColor, c.bangsStyle, c.species,
      c.faceShape, c.earStyle, c.eyeStyle, c.eyeColor, c.noseStyle, c.mouthStyle, c.blush, c.headAcc, c.glasses, c.handItem].join('|');
    if (outfitPreviewCache.has(key)) return outfitPreviewCache.get(key);
    let svg;
    if (c.artStyle === 'pixel') svg = renderAvatarSVG(c, false, 'body');
    else {
      const oc = OUTFIT_COLORS[c.outfitColor % OUTFIT_COLORS.length] || OUTFIT_COLORS[0];
      const skin = SKINS[c.skin % SKINS.length] || SKINS[1];
      const parts = root.SeleneVectorDoll.details(dollPalette(c), c);
      svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="50 128 100 68">${parts.defs}${outfitBody(oc, skin, outfitIdx)}${parts.hands}</svg>`;
    }
    if (outfitPreviewCache.size > 540) outfitPreviewCache.clear();
    outfitPreviewCache.set(key, svg);
    return svg;
  }
  function outfitPreviewUri(cfg, outfitIdx) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(outfitPreview(cfg, outfitIdx));
  }

  function loadWardrobe() {
    try {
      const arr = JSON.parse(localStorage.getItem(WARDROBE_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  }

  function saveWardrobe(list) {
    try { localStorage.setItem(WARDROBE_KEY, JSON.stringify(list)); } catch {}
  }

  function createAvatarMakerGame({ container, onSaveRecord, getRecord, onPlaySokoban }) {
    // 取景和试穿都独立于角色配置。存入衣橱和发给小游戏的始终是标准取景。
    const trialKey = 'selene_phone_avatar_preview_all_v1';
    let allAccess = false;
    let portrait = false;
    try { allAccess = localStorage.getItem(trialKey) === '1'; } catch {}
    const canWear = (cat, idx) => allAccess || isUnlocked(cat, idx);
    let savedCfg = null;
    try { savedCfg = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch {}
    const state = {
      species: savedCfg?.species ?? 0,
      skin: savedCfg?.skin ?? 1,
      hairStyle: savedCfg?.hairStyle ?? 0,
      bangsStyle: savedCfg?.bangsStyle ?? 0,
      hairColor: savedCfg?.hairColor ?? 2,
      faceShape: savedCfg?.faceShape ?? 0,
      earStyle: savedCfg?.earStyle ?? 0,
      eyeStyle: savedCfg?.eyeStyle ?? 0,
      eyeColor: savedCfg?.eyeColor ?? 0,
      noseStyle: savedCfg?.noseStyle ?? 0,
      mouthStyle: savedCfg?.mouthStyle ?? 0,
      blush: savedCfg?.blush ?? 0,
      headAcc: savedCfg?.headAcc ?? 0,
      glasses: savedCfg?.glasses ?? 0,
      outfit: savedCfg?.outfit ?? 0,
      outfitColor: savedCfg?.outfitColor ?? 0,
      handItem: savedCfg?.handItem ?? 0,
      bg: savedCfg?.bg ?? 0,
      artStyle: savedCfg?.artStyle === 'pixel' ? 'pixel' : 'vector',
      tab: 'hair',
      outfitFilter: 'all',
      activeSlotId: null,
    };

    const TABS = [
      { id: 'species', label: '种族' },
      { id: 'hair', label: '发型' },
      { id: 'face', label: '五官' },
      { id: 'acc', label: '配饰' },
      { id: 'outfit', label: '衣橱' },
      { id: 'hand', label: '手持' },
    ];

    container.innerHTML = `
      <div class="am-stage">
        <div class="am-preview-card">
          <div class="am-preview-row">
            <button type="button" class="am-avatar-box" id="amAvatarBox" aria-label="大头像模式" aria-pressed="false"></button>
            <div class="am-side-btns">
              <button class="mg-btn soft" id="amStyleBtn">切换全身像素</button>
              <button class="mg-btn soft" id="amRandomBtn">随机搭配</button>
              <button class="mg-btn" id="amSaveNewBtn">存为新形象</button>
              <button class="mg-btn soft" id="amPlayBtn">去推箱子</button>
              <button class="mg-btn soft" id="amPinBuddyBtn">设为悬浮窗</button>
              <button class="mg-btn soft" id="amExportBtn">导出 PNG</button>
            </div>
          </div>
          <div class="am-view-tools">
            <button type="button" id="amFrameBtn">
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7V3h4m6 0h4v4m0 6v4h-4m-6 0H3v-4"/><circle cx="10" cy="8" r="2"/><path d="M6 14q4-5 8 0"/></svg>
              <span></span>
            </button>
            <button type="button" id="amAccessBtn" aria-haspopup="dialog">
              <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="6" cy="7" r="4"/><path d="m9 10 7 7m-4-4 3-3m0 6 2-2"/></svg>
              <span></span>
            </button>
          </div>
          <div class="am-wardrobe-strip" id="amWardrobe"></div>
          <div class="am-toast" id="amToast" role="status"></div>
          <dialog class="am-trial" aria-labelledby="amTrialTitle" aria-describedby="amTrialInfo">
            <form>
              <h2 id="amTrialTitle">全衣橱试穿</h2>
              <p id="amTrialInfo"></p>
              <input id="amCode" aria-label="衣橱兑换码" placeholder="输入兑换码" autocomplete="off" spellcheck="false" maxlength="40" enterkeyhint="done" />
              <div role="alert"></div>
              <footer>
                <button type="button" class="mg-btn soft" id="amCancelTrial">取消</button>
                <button type="submit" class="mg-btn" id="amConfirmTrial"></button>
              </footer>
            </form>
          </dialog>
        </div>
        <div class="am-tabs" id="amTabs" style="grid-template-columns:repeat(6,1fr)"></div>
        <div class="am-panel" id="amPanel"></div>
      </div>
    `;

    const avatarBox = container.querySelector('#amAvatarBox');
    const styleBtn = container.querySelector('#amStyleBtn');
    const wardrobeEl = container.querySelector('#amWardrobe');
    const tabsEl = container.querySelector('#amTabs');
    const panelEl = container.querySelector('#amPanel');
    const toastEl = container.querySelector('#amToast');

    let toastTimer = null;
    function showToast(msg) {
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
    }

    const accessBtn = container.querySelector('#amAccessBtn');
    const frameBtn = container.querySelector('#amFrameBtn');
    const trial = container.querySelector('.am-trial');
    const code = trial.querySelector('#amCode');
    const feedback = trial.querySelector('[role=alert]');
    function renderAccess() {
      accessBtn.querySelector('span').textContent = allAccess ? '试穿中 · 退出' : '兑换码';
      accessBtn.classList.toggle('active', allAccess);
    }
    accessBtn.onclick = () => {
      trial.querySelector('#amTrialInfo').textContent = allAccess
        ? '退出后恢复原有解锁范围。已经保存的形象可以继续使用。'
        : '兑换后，矢量和像素的所有部件都能自由搭配、随机和保存。不会消耗盲盒。';
      trial.querySelector('#amConfirmTrial').textContent = allAccess ? '退出试穿' : '兑换试穿';
      code.hidden = allAccess;
      feedback.textContent = '';
      trial.showModal();
      if (!allAccess) code.focus();
    };
    trial.querySelector('#amCancelTrial').onclick = () => trial.close();
    trial.onclose = () => { code.value = ''; };
    code.oninput = () => { feedback.textContent = ''; };
    trial.querySelector('form').onsubmit = (event) => {
      event.preventDefault();
      if (!allAccess && code.value.trim().toUpperCase() !== 'SELENE-ALL') {
        feedback.textContent = '兑换码不对，请检查后再试';
        code.select();
        return;
      }
      allAccess = !allAccess;
      let message = allAccess ? '已开启全衣橱试穿' : '已恢复原有解锁范围';
      try {
        if (allAccess) localStorage.setItem(trialKey, '1');
        else localStorage.removeItem(trialKey);
      } catch { message += '（仅本次有效）'; }
      trial.close();
      renderAccess();
      renderPanel();
      showToast(message);
    };
    renderAccess();

    avatarBox.onclick = frameBtn.onclick = () => {
      portrait = !portrait;
      renderPreview();
    };
    function renderPreview() {
      avatarBox.style.imageRendering = state.artStyle === 'pixel' ? 'pixelated' : 'auto';
      avatarBox.innerHTML = renderAvatarSVG(state, portrait);
      avatarBox.setAttribute('aria-pressed', String(portrait));
      frameBtn.querySelector('span').textContent = portrait ? (state.artStyle === 'pixel' ? '切回全身' : '切回半身') : '看大头像';
      container.querySelector('#amExportBtn').textContent = portrait ? '导出头像 PNG' : '导出 PNG';
      if (styleBtn) {
        styleBtn.textContent = state.artStyle === 'pixel' ? '切回半身Q版' : '切换全身像素';
      }
    }

    if (styleBtn) {
      styleBtn.onclick = () => {
        state.activeSlotId=null;
        state.artStyle = state.artStyle === 'pixel' ? 'vector' : 'pixel';
        renderPreview();
        if (state.tab === 'outfit') renderPanel();
        showToast(state.artStyle === 'pixel' ? '已切换为全身像素形象' : '已切回精致矢量 Q 版形象');
      };
    }

    function renderWardrobe() {
      const list = loadWardrobe();
      if (!list.length) {
        wardrobeEl.innerHTML = '<span class="am-wardrobe-empty">点「存为新形象」把搭配留在这里</span>';
        return;
      }
      wardrobeEl.innerHTML = list.map((item) => `
        <div class="am-slot-pill ${state.activeSlotId === item.id ? 'active' : ''}" data-load="${item.id}">
          <img src="${wardrobeUri(item)}" alt="" />
          <span>${item.name}</span>
          <button type="button" class="am-slot-del" data-del="${item.id}" title="删除">×</button>
        </div>
      `).join('');

      wardrobeEl.querySelectorAll('[data-load]').forEach((el) => {
        el.onclick = (e) => {
          if (e.target.dataset.del) return;
          const found = loadWardrobe().find((x) => x.id === el.dataset.load);
          if (!found) return;
          Object.assign(state, { bangsStyle: 0, faceShape: 0 }, found.cfg, { activeSlotId: found.id });
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(found.cfg));
            localStorage.setItem(SVG_KEY, wardrobeUri(found));
            localStorage.setItem('selene_sokoban_hero', found.id);
          } catch {}
          renderPreview();
          renderPanel();
          renderWardrobe();
          showToast(`已切换为「${found.name}」并设为推箱子主角`);
        };
      });

      wardrobeEl.querySelectorAll('[data-del]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const next = loadWardrobe().filter((x) => x.id !== btn.dataset.del);
          saveWardrobe(next);
          if (state.activeSlotId === btn.dataset.del) state.activeSlotId = null;
          renderWardrobe();
        };
      });
    }

    function renderTabs() {
      tabsEl.innerHTML = TABS.map((t) => `<button type="button" class="am-tab ${state.tab === t.id ? 'active' : ''}" data-tab="${t.id}">${t.label}</button>`).join('');
      tabsEl.querySelectorAll('.am-tab').forEach((b) => {
        b.onclick = () => { state.tab = b.dataset.tab; renderTabs(); renderPanel(); };
      });
    }

    function optionGroup(title, cat, items, curIdx, onPick, swatchColors = null) {
      const wrap = document.createElement('div');
      wrap.className = 'am-group';
      wrap.innerHTML = `<div class="am-group-title">${title}</div><div class="am-chips"></div>`;
      const row = wrap.querySelector('.am-chips');
      items.forEach((label, idx) => {
        const unlocked = canWear(cat, idx);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `am-chip ${idx === curIdx ? 'active' : ''} ${unlocked ? '' : 'locked'}`;
        if (!unlocked) {
          btn.innerHTML = `🔒 ${label}`;
          btn.onclick = () => showToast(`「${label}」需通关小游戏掉落盲盒解锁！`);
        } else if (swatchColors) {
          btn.innerHTML = `<span class="am-dot" style="background:${swatchColors[idx]}"></span>${label}`;
          btn.onclick = () => { onPick(idx); state.activeSlotId=null; renderPreview(); renderPanel(); };
        } else {
          btn.textContent = label;
          btn.onclick = () => { onPick(idx); state.activeSlotId=null; renderPreview(); renderPanel(); };
        }
        row.appendChild(btn);
      });
      return wrap;
    }

    // 衣橱用缩略图直接看款式：点图试穿只切换选中态，不重建整面衣橱。
    // 衣橱：风格标签筛选 + 收藏 + 缩略图。点图试穿只切换选中态，不重建整面衣橱。
    let previewObserver;
    function outfitGroup(title) {
      const wrap = document.createElement('div');
      wrap.className = 'am-group';
      wrap.innerHTML = `<div class="am-group-title">${title}</div><div class="am-filters" role="group" aria-label="按风格筛选"></div><div class="am-looks"></div><div class="am-looks-empty" hidden>还没有收藏，点缩略图右上角的小星收藏款式</div>`;
      const filters = wrap.querySelector('.am-filters');
      const grid = wrap.querySelector('.am-looks');
      const emptyEl = wrap.querySelector('.am-looks-empty');
      let favorites = loadFavorites();
      const visible = () => OUTFITS.map((_, i) => i).filter((i) => {
        const f = state.outfitFilter;
        return f === 'all' || (f === 'fav' ? favorites.includes(i) : OUTFIT_TAG[i] === f);
      });
      function toggleFavorite(idx) {
        favorites = favorites.includes(idx) ? favorites.filter((n) => n !== idx) : [...favorites, idx];
        saveFavorites(favorites);
        const btn = grid.querySelector(`[data-outfit="${idx}"]`);
        if (btn) {
          const fav = btn.querySelector('.am-look-fav');
          if (fav) { fav.classList.toggle('on', favorites.includes(idx)); fav.textContent = favorites.includes(idx) ? '★' : '☆'; }
        }
        if (state.outfitFilter === 'fav') drawGrid();
      }
      // Native lazy loading alone still builds every SVG before the first paint.
      const loadPreview = img => { img.src = outfitPreviewUri(state, Number(img.dataset.look)); };
      if (typeof IntersectionObserver === 'function') {
        previewObserver = new IntersectionObserver((entries, observer) => {
          if (observer !== previewObserver) return;
          for (const {target, isIntersecting} of entries) {
            if (!isIntersecting || !target.isConnected) continue;
            observer.unobserve(target);
            loadPreview(target);
          }
        }, {rootMargin:'100px 0px'});
      }
      function drawGrid() {
        previewObserver?.disconnect();
        const list = visible();
        grid.innerHTML = list.map((idx) => {
          const label = OUTFITS[idx], unlocked = canWear('outfit', idx), on = idx === state.outfit;
          const fav = favorites.includes(idx);
          return `<button type="button" class="am-chip am-look ${on ? 'active' : ''} ${unlocked ? '' : 'locked'}" data-outfit="${idx}" aria-pressed="${on}">` +
            `<i class="am-look-fav ${fav ? 'on' : ''}" aria-hidden="true">${fav ? '★' : '☆'}</i>` +
            `<span class="am-look-pic"><img alt="" draggable="false" decoding="async" data-look="${idx}"></span>` +
            `<span class="am-look-name">${unlocked ? '' : '<i class="am-look-lock" aria-hidden="true">🔒</i>'}${label}</span></button>`;
        }).join('');
        for (const img of grid.querySelectorAll('img[data-look]')) {
          if (previewObserver) previewObserver.observe(img);
          else loadPreview(img);
        }
        emptyEl.hidden = list.length > 0;
      }
      function drawFilters() {
        filters.innerHTML = OUTFIT_FILTERS.map((f) =>
          `<button type="button" class="am-filter ${state.outfitFilter === f.id ? 'active' : ''}" data-filter="${f.id}">${f.label}</button>`
        ).join('') + `<button type="button" class="am-filter ${state.outfitFilter === 'fav' ? 'active' : ''}" data-filter="fav">★ 收藏</button>`;
      }
      filters.onclick = (e) => {
        const id = e.target.closest('[data-filter]')?.dataset.filter;
        if (!id) return;
        state.outfitFilter = id;
        drawFilters();
        drawGrid();
      };
      grid.onclick = (e) => {
        const btn = e.target.closest('.am-look');
        if (!btn) return;
        const idx = Number(btn.dataset.outfit);
        if (e.target.closest('.am-look-fav')) { toggleFavorite(idx); return; }
        const label = OUTFITS[idx];
        if (!canWear('outfit', idx)) { showToast(`「${label}」需通关小游戏掉落盲盒解锁！`); return; }
        state.outfit = idx; state.activeSlotId = null;
        grid.querySelectorAll('.am-look').forEach((b) => {
          const on = b === btn;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        renderPreview();
      };
      drawFilters();
      drawGrid();
      return wrap;
    }

    function renderPanel() {
      previewObserver?.disconnect();
      previewObserver = null;
      panelEl.innerHTML = '';
      if (state.tab === 'species') {
        panelEl.appendChild(optionGroup('角色种族', 'species', SPECIES.map((x) => x.name), state.species, (i) => { state.species = i; }));
        panelEl.appendChild(optionGroup('肤色', 'skin', SKINS.map((c) => c.name), state.skin, (i) => { state.skin = i; }, SKINS.map((c) => c.fill)));
      } else if (state.tab === 'hair') {
        const presets=document.createElement('div');presets.className='am-presets';
        const styles=[
          ['amMoon','奶茶月牙',{artStyle:'vector',hairStyle:24,bangsStyle:4,hairColor:9,faceShape:2,
            eyeStyle:3,eyeColor:0,noseStyle:3,mouthStyle:9,outfit:0,outfitColor:10,headAcc:1}],
          ['amPink','莓果汽水',{hairStyle:12,hairColor:3,outfit:25,outfitColor:11}],
          ['amInk','午夜街头',{hairStyle:26,hairColor:6,outfit:25,outfitColor:4,glasses:10}],
          ['amSea','海盐制服',{hairStyle:3,hairColor:6,outfit:0,outfitColor:2,headAcc:1}],
          ['amSummer','夏日取景',{hairStyle:3,bangsStyle:4,hairColor:3,eyeColor:2,eyeStyle:3,outfit:26,outfitColor:10,headAcc:1,handItem:canWear('handItem',9)?9:0}],
          ['amSunbeam','晴光小葵',{artStyle:state.artStyle,hairStyle:24,bangsStyle:6,hairColor:2,faceShape:2,
            eyeStyle:11,eyeColor:20,noseStyle:1,mouthStyle:8,outfit:23,outfitColor:11,handItem:16,bg:0}],
          ['amSunny','奶油金卷',{hairStyle:24,bangsStyle:5,hairColor:2,outfit:0,outfitColor:2}]
        ];
        for(const [id,label,look] of styles){
          const preset=document.createElement('button');
          preset.type='button';preset.id=id;preset.className='am-chip';preset.textContent=label;
          preset.onclick=()=>{
            Object.assign(state,{species:0,skin:0,bangsStyle:0,earStyle:0,faceShape:0,
              eyeStyle:0,eyeColor:5,noseStyle:0,mouthStyle:1,blush:0,bg:2,
              artStyle:'pixel',headAcc:0,glasses:0,handItem:0,activeSlotId:null},look);
            renderPreview();renderPanel();renderWardrobe();
          };
          presets.appendChild(preset);
        }
        panelEl.appendChild(presets);
        panelEl.appendChild(optionGroup('27 款男女发型（含大波浪/前刺/寸头/纹理烫）', 'hairStyle', HAIR_STYLES, state.hairStyle, (i) => { state.hairStyle = i; }));
        panelEl.appendChild(optionGroup('14 款独立刘海（矢量Q版 / 全身像素均可自由更换）', 'bangsStyle', BANGS_STYLES, state.bangsStyle, (i) => { state.bangsStyle = i; }));
        panelEl.appendChild(optionGroup('12 种发色', 'hairColor', HAIR_COLORS.map((c) => c.name), state.hairColor, (i) => { state.hairColor = i; }, HAIR_COLORS.map((c) => c.main)));
      } else if (state.tab === 'face') {
        panelEl.appendChild(optionGroup('5 种脸型 / 像素下巴（矢量 & 像素双模式通用）', 'faceShape', FACE_SHAPES, state.faceShape, (i) => { state.faceShape = i; }));
        panelEl.appendChild(optionGroup('8 种耳朵形状 / 耳饰', 'earStyle', EAR_STYLES, state.earStyle, (i) => { state.earStyle = i; }));
        panelEl.appendChild(optionGroup('16 种眼型', 'eyeStyle', EYE_STYLES, state.eyeStyle, (i) => { state.eyeStyle = i; }));
        panelEl.appendChild(optionGroup('22 种瞳色（含 12 款一键渐变星瞳，无需调色）', 'eyeColor', EYE_COLOR_NAMES, state.eyeColor, (i) => { state.eyeColor = i; }, EYE_COLOR_SWATCHES));
        panelEl.appendChild(optionGroup('7 种鼻子 / 鼻饰', 'noseStyle', NOSE_STYLES, state.noseStyle, (i) => { state.noseStyle = i; }));
        panelEl.appendChild(optionGroup('14 种嘴巴表情', 'mouthStyle', MOUTH_STYLES, state.mouthStyle, (i) => { state.mouthStyle = i; }));
        panelEl.appendChild(optionGroup('腮红 / 脸饰', 'blush', BLUSH_STYLES, state.blush, (i) => { state.blush = i; }));
      } else if (state.tab === 'acc') {
        panelEl.appendChild(optionGroup('20 种头饰 / 帽子 / 耳机', 'headAcc', HEAD_ACC, state.headAcc, (i) => { state.headAcc = i; }));
        panelEl.appendChild(optionGroup('12 款墨镜 / 眼镜 / 护目镜 / 口罩', 'glasses', GLASSES, state.glasses, (i) => { state.glasses = i; }));
      } else if (state.tab === 'outfit') {
        panelEl.appendChild(outfitGroup(`衣橱 · ${OUTFITS.length} 套穿搭`));
        panelEl.appendChild(optionGroup('14 种服装配色', 'outfitColor', OUTFIT_COLORS.map((c) => c.name), state.outfitColor, (i) => { state.outfitColor = i; }, OUTFIT_COLORS.map((c) => c.main)));
      } else {
        panelEl.appendChild(optionGroup('17 种手持小物', 'handItem', HAND_ITEMS, state.handItem, (i) => { state.handItem = i; }));
        panelEl.appendChild(optionGroup('展示背景（导出无白边，推箱子自动透明）', 'bg', BG_DECO, state.bg, (i) => { state.bg = i; }));
      }
    }

    function saveAsNewAvatar() {
      const cfg = {
        species: state.species, skin: state.skin, hairStyle: state.hairStyle, bangsStyle: state.bangsStyle, hairColor: state.hairColor,
        faceShape: state.faceShape, earStyle: state.earStyle, eyeStyle: state.eyeStyle, eyeColor: state.eyeColor, noseStyle: state.noseStyle,
        mouthStyle: state.mouthStyle, blush: state.blush, headAcc: state.headAcc, glasses: state.glasses,
        outfit: state.outfit, outfitColor: state.outfitColor, handItem: state.handItem, bg: state.bg,
        artStyle: state.artStyle,
      };
      const transparentSvg = renderAvatarSVG({ ...cfg, bg: 4 });
      const dataUri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(transparentSvg);
      const list = loadWardrobe();
      const id = 'custom_' + Date.now();
      const label = `${SPECIES[cfg.species].name.slice(-2)}#${list.length + 1}`;
      list.unshift({ id, name: label, cfg, svgUri: dataUri });
      if (list.length > 12) { showToast('衣橱已满，请先整理一个空位');return; }
      saveWardrobe(list);
      state.activeSlotId = id;
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
        localStorage.setItem(SVG_KEY, dataUri);
        localStorage.setItem('selene_sokoban_hero', id);
        window.dispatchEvent(new CustomEvent('selene:avatar-changed', { detail: { id, name: label, cfg, dataUri } }));
      } catch {}
      const rec = getRecord() || {};
      onSaveRecord({ savedCount: (Number(rec.savedCount) || 0) + 1 });
      renderWardrobe();
      showToast(`✨ 已存为「${label}」并设为推箱子主角！`);
    }

    container.querySelector('#amRandomBtn').onclick = () => {
      state.activeSlotId=null;
      Object.assign(state, root.SeleneWardrobeRoll(canWear, {
        species:SPECIES.length,skin:SKINS.length,hairStyle:HAIR_STYLES.length,
        hairColor:HAIR_COLORS.length,bangsStyle:BANGS_STYLES.length,faceShape:FACE_SHAPES.length,
        eyeStyle:EYE_STYLES.length,eyeColor:EYE_COLOR_COUNT,mouthStyle:MOUTH_STYLES.length,
        headAcc:HEAD_ACC.length,glasses:GLASSES.length,outfit:OUTFITS.length,
        outfitColor:OUTFIT_COLORS.length,handItem:HAND_ITEMS.length
      }));
      renderWardrobe();
      renderPreview();
      renderPanel();
    };

    container.querySelector('#amSaveNewBtn').onclick = saveAsNewAvatar;

    container.querySelector('#amPlayBtn').onclick = () => {
      if (!state.activeSlotId) saveAsNewAvatar();
      if (!state.activeSlotId) return;
      if (typeof onPlaySokoban === 'function') {
        onPlaySokoban();
      } else if (window.SeleneGameCenter && typeof window.SeleneGameCenter.openGame === 'function') {
        window.SeleneGameCenter.openGame('sokoban');
      }
    };

    container.querySelector('#amPinBuddyBtn').onclick = () => {
      if (!state.activeSlotId) saveAsNewAvatar();
      if (!state.activeSlotId) return;
      if (root.SeleneFloatingBuddy) {
        root.SeleneFloatingBuddy.setEnabled(true, 'both');
        showToast('📌 已将你的 Q 版形象挂到小手机桌面悬浮窗！');
      }
    };

    container.querySelector('#amExportBtn').onclick = () => {
      // 严丝合缝满幅导出，无任何圆角白边！
      const isPortrait = portrait;
      const pixel = state.artStyle === 'pixel';
      const svgText = renderAvatarSVG(state, isPortrait);
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 512;
        const g = c.getContext('2d');
        g.clearRect(0, 0, 512, 512);
        g.imageSmoothingEnabled = !pixel;
        g.drawImage(img, 0, 0, 512, 512);
        const a = document.createElement('a');
        a.download = isPortrait ? 'selene-portrait.png' : 'sokoban-chibi-hero.png';
        a.href = c.toDataURL('image/png');
        a.click();
        showToast(`已导出 512×512 ${isPortrait ? '头像' : pixel ? '全身' : '半身'} PNG`);
      };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgText);
    };

    renderPreview();
    renderWardrobe();
    renderTabs();
    renderPanel();

    return { destroy() {
      previewObserver?.disconnect();
      previewObserver = null;
      clearTimeout(toastTimer);
      if (trial.open) trial.close();
    } };
  }

  function getRunnerAppearance(cfg = {}) {
    return {
      ear: (SPECIES[cfg.species] || SPECIES[0]).ear, style: cfg.hairStyle ?? 3,
      skin: (SKINS[cfg.skin] || SKINS[1]).fill,
      hair: { ...(HAIR_COLORS[cfg.hairColor] || HAIR_COLORS[3]) },
      outfit: { ...(OUTFIT_COLORS[cfg.outfitColor] || OUTFIT_COLORS[12]) },
    };
  }
  root.SeleneAvatarMaker = { renderAvatarSVG, getRunnerAppearance, dollPalette, wardrobeUri, outfitPreview };
  root.MG_GAMES = root.MG_GAMES || {};
  root.MG_GAMES['avatar-maker'] = {
    id: 'avatar-maker',
    name: '推箱子Q版捏人',
    badge: '捏人',
    desc: '10种族×27男女发型×多样五官×36穿搭 · 支持存多套形象 · 稀有装扮靠盲盒掉落',
    gradient: 'linear-gradient(145deg, #c084fc, #f472b6)',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="9" r="5" fill="currentColor" opacity=".25"/><circle cx="12" cy="9" r="5"/><path d="M5 20c1.5-4 12.5-4 14 0" stroke-linecap="round"/></svg>',
    formatStat: (rec) => {
      const cnt = loadWardrobe().length;
      return cnt ? `衣橱已存 ${cnt} 个 Q 版主角` : '基础免费 + 通关掉落稀有装扮';
    },
    create: createAvatarMakerGame,
  };
})(typeof window !== 'undefined' ? window : globalThis);


}
