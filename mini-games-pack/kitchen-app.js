// 独立小熊食堂。仅上菜时结算。看菜谱、试做、退出都不预扣库存。
(function(root){
  'use strict';
  const practice=[
    {dish:'葱花蛋炒饭',id:'egg',side:'rice',spice:'salt'},
    {dish:'奶香布丁',id:'custard',side:'milk',spice:'sugar'},
    {dish:'黄油煎蛋',id:'sunny',side:'butter',spice:'pepper'}
  ];
  const names={egg:'鸡蛋',milk:'牛奶',rice:'米饭',onion:'葱花',butter:'黄油',salt:'盐',sugar:'糖',pepper:'胡椒'};
  function mount(container,{onExit,onFarm}) {
    const {food,guest,dish,plate}=root.SeleneBistroArt;
    const farm=root.SeleneFarmKitchen, recipes=root.SeleneFarmActivities.recipes;
    const app=document.createElement('section');app.className='ki';container.replaceChildren(app);
    const $=sel=>app.querySelector(sel);
    let home,menu,order,needs,used,stirs,stars,result;
    const orders=root.SeleneBistroOrders, line=orders.line();
    let allowGold=false, timer=0;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const guestSlot=(n,cls)=>`<div class="ki-guest ${cls}" data-guest="${n}">${guest(n)}</div>`;
    const steps=['备料','翻炒','出锅','上菜'];
    const starRow=n=>`<span class="ki-stars" aria-label="${n} 星">${[1,2,3].map(i=>`<i class="${i<=n?'on':''}"></i>`).join('')}</span>`;
    const register=(day,done)=>`<span class="ki-coin"><i></i><b>${home.coins}</b></span><span class="ki-day">第 ${day} 天<em aria-label="今天已招待 ${done} 位，共 3 位">${[1,2,3].map(i=>`<i class="${i<=done?'on':''}"></i>`).join('')}</em></span>`;
    // 食材从格子飞进锅里，只是装饰，不影响下锅判定。
    function toss(button){
      const sprite=button.querySelector('.ki-food');
      if(reduced||!sprite.animate)return;
      const from=sprite.getBoundingClientRect(),to=$('.ki-pan').getBoundingClientRect(),scale=from.width/sprite.offsetWidth||1;
      const flying=sprite.cloneNode();
      flying.classList.add('ki-flying');
      sprite.after(flying);
      const dx=(to.left+to.width*.42-from.left-from.width/2)/scale,dy=(to.top+to.height*.3-from.top-from.height/2)/scale;
      flying.animate([{transform:'none'},{transform:`translate(${dx*.55}px,${Math.min(dy*.2,0)-34}px) rotate(80deg) scale(1.1)`,offset:.45},{transform:`translate(${dx}px,${dy}px) rotate(200deg) scale(.55)`,opacity:.5}],{duration:430,easing:'ease-in'}).finished.catch(()=>{}).then(()=>flying.remove());
    }
    function start() {
      home=farm.read();
      menu=[];
      for(const store of ['bag','goldBag']) for(const crop of farm.crops) {
        const {id,name}=crop, qty=home[store][id];
        if(!qty) continue;
        const sweet=!['cabbage','tomato','carrot','potato','corn','pumpkin','pineapple'].includes(id);
        menu.push({id,store,qty,name,dish:recipes[id],side:['pineapple','mango'].includes(id)?'rice':sweet?'milk':id==='cabbage'?'onion':'butter',spice:sweet?'sugar':id==='potato'?'pepper':'salt'});
      }
      menu.push(...practice.map(m=>({...m,name:'鸡蛋',store:'practice'}))); 
      order=orders.choose(menu,order?.id,allowGold);
      needs=orders.needs(order);
      used=[];stirs=0;stars=0;result=null;
      const ingredient=needs[0];
      const [last,second,first]=line.queue;
      const hasGold=menu.some(m=>m.store==='goldBag');
      const available=[ingredient,'rice','milk','butter','onion','salt','sugar','pepper'];
      const practiceOrder=order.store==='practice';
      app.innerHTML=`<header><button data-do="exit">‹ 桌面</button><b>小熊食堂</b><button data-do="farm">农场 ›</button></header>
        <main><div class="ki-room"><div class="ki-register">${register(Math.floor(home.dishes/3)+1,home.dishes%3)}</div>
          <div class="ki-queue">${guestSlot(last,'tail')}${guestSlot(second,'waiting')}${guestSlot(first,'first')}</div>
          <div class="ki-order">${dish(order.id)}<div><b>${order.dish}</b><small></small><span class="ki-stock">${practiceOrder?'练习餐，不耗库存':`${order.store==='goldBag'?'金色':'普通'}食材，库存 ${order.qty}`}</span></div></div></div>
          <div class="ki-counter"><ol>${steps.map(t=>`<li>${t}</li>`).join('')}</ol><button class="ki-book" data-do="book">菜谱</button></div>
          <div class="ki-bins">${available.map(id=>`<button data-food="${id}">${food(id)}<span>${names[id]||order.name}</span></button>`).join('')}</div>
          <div class="ki-work"><button class="ki-pan" aria-label="翻炒" data-do="stir"><span class="ki-stove"></span><span class="ki-fire"></span><span class="ki-skillet"><i></i></span><span class="ki-steam"><u></u><u></u><u></u></span></button><button class="ki-plate" aria-label="上菜" data-do="serve"><span></span></button></div>
          <div class="ki-footer"><div class="ki-note" aria-live="polite"></div><button class="ki-action" data-do="next"></button></div>
          <div class="ki-menu" hidden><section><b>今天的菜谱</b>
            <p>客人自己点餐，上菜才扣库存</p>
            <div>${menu.map(m=>`<div class="ki-recipe ${m===order?'current':''}">${dish(m.id)}
              <span>${m.dish}</span><small>${orders.needs(m).map(i=>names[i]||m.name).join('、')}</small>
              <em>${m===order?'本单':m.store==='practice'?'练习':(m.store==='goldBag'?'金色 ':'')+'×'+m.qty}</em></div>`).join('')}</div>
            ${hasGold?`<label><input type="checkbox" id="kiGold" ${allowGold?'checked':''}> 从下一单起可用金色食材</label>`:''}
            <button data-do="close">回到灶台</button></section></div></main>`;
      app.dataset.stage='prep';
      app.classList.remove('leaving');
      if(hasGold) $('#kiGold').onchange=e=>{allowGold=e.target.checked};
      update();
    }
    function update() {
      const missing=needs.filter(i=>!used.includes(i));
      const status=result?'served':stars?'ready':missing.length?'prep':stirs<3?'stir':'heat';
      app.dataset.stage=status;
      const step=['prep','stir','heat','ready','served'].indexOf(status);
      $('.ki-order small').innerHTML=needs.map(id=>`<span class="${used.includes(id)?'done':''}" title="${names[id]||order.name}">${food(id)}</span>`).join('');
      app.querySelectorAll('.ki-counter li').forEach((li,i)=>{li.className=i<step?'done':i===step?'now':''});
      for(const b of app.querySelectorAll('[data-food]')) {
        b.disabled=used.includes(b.dataset.food)||status!=='prep';
        b.classList.toggle('used',used.includes(b.dataset.food));
      }
      $('.ki-note').innerHTML=({prep:`<b>按单放食材</b>还差 ${missing.length} 样`,stir:`<b>点锅翻炒</b>${stirs} / 3`,heat:'<div class="ki-meter"><i></i></div>指针走到绿色时出锅',ready:`<b>${['','火候一般','火候不错','火候刚好'][stars]}</b>端给客人吧`,served:`${starRow(stars)}金币 +${result?.coins}，经验 +${result?.xp}`})[status];
      $('.ki-action').textContent=({prep:'查看菜谱',stir:'翻炒',heat:'出锅',ready:'上菜',served:home.dishes%3===0?'次日开店':'下一位'})[status];
      $('.ki-skillet i').innerHTML=used.length&&!stars?root.SeleneDish.picture(order.id,status,used,stirs):'';
      if(stirs && !stars) $('.ki-skillet').animate([{transform:'rotate(-7deg) translateY(-12px)'},{transform:'none'}],{duration:260});
      $('.ki-plate span').innerHTML=stars&&!result?dish(order.id):plate();
      if(result) dine();
    }
    function dine(){
      $('.ki-order').classList.add('say');
      $('.ki-order').textContent='开动啦！';
      $('.ki-book').disabled=true;
      $('.ki-action').textContent='用餐中';
      $('.ki-action').disabled=true;
      $('.ki-register').innerHTML=register(Math.ceil(home.dishes/3),(home.dishes-1)%3+1);
      $('.ki-coin').insertAdjacentHTML('beforeend',`<u>+${result.coins}</u>`);
      $('.ki-guest.first').insertAdjacentHTML('beforeend',`<div class="ki-meal">${plate()}${dish(order.id)}</div>`);
      timer=setTimeout(()=>{
        $('.ki-order').innerHTML=starRow(stars)+['','能吃饱就很好！','谢谢招待！','太好吃了！'][stars];
        $('.ki-action').textContent=home.dishes%3===0?'次日开店':'下一位';
        timer=setTimeout(()=>{
          app.classList.add('leaving');
          line.advance();
          $('.ki-queue').insertAdjacentHTML('afterbegin',guestSlot(line.queue[0],'joining'));
          timer=setTimeout(start,reduced?100:840);
        },reduced?400:650);
      },reduced?500:1550);
    }
    app.onclick=e=>{
      const button=e.target.closest('button');if(!button||button.disabled)return;
      const {food:id,do:action}=button.dataset;
      if(action==='exit')return onExit();
      if(action==='farm')return onFarm();
      if(result)return;
      if(action==='close'){ $('.ki-menu').hidden=true;app.classList.remove('reading');return; }
      const stage=app.dataset.stage;
      if(action==='book'||(action==='next'&&stage==='prep')){ $('.ki-menu').hidden=false;app.classList.add('reading');return; }
      if(stage==='prep'&&id){
        if(!needs.includes(id))return $('.ki-note').innerHTML=`<b>客人没点${names[id]}</b>换一样吧`;
        toss(button);
        used.push(id);
      } else if(stage==='stir'&&['stir','next'].includes(action)) stirs++;
      else if(stage==='heat'&&action==='next') {
        const bar=$('.ki-meter').getBoundingClientRect(),pin=$('.ki-meter i').getBoundingClientRect();
        const err=Math.abs((pin.left+pin.width/2-bar.left)/bar.width-.5);
        stars=err<=.14?3:err<=.33?2:1;
      } else if(stage==='ready'&&['next','serve'].includes(action)) {
        result=farm.serve(order.id,order.store,stars);
        if(!result){start();$('.ki-note').textContent='库存或存储空间不足，本单未扣款';return}
        home=result.home;
      } else return;
      update();
    };
    start();
    return {destroy(){clearTimeout(timer);app.onclick=null;app.remove()}};
  }
  root.SeleneKitchenApp={mount};
})(window);
