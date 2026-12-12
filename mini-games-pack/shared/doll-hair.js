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
