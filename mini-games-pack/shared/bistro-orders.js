// 来客和订单分别抽取，避免刚离开的客人或刚做过的菜马上重复。
(function(root){
  'use strict';
  function pick(list){return list[Math.floor(Math.random()*list.length)]}
  function line(){
    const queue=[];
    function join(){queue.unshift(pick([0,1,2,3,4,5].filter(i=>!queue.includes(i))))}
    for(let i=0;i<3;i++)join();
    return {queue,advance(){join();queue.pop()}};
  }
  function choose(menu,previous,allowGold){
    const candidates=menu.filter(m=>m.id!==previous && (allowGold||m.store!=='goldBag'));
    const farm=candidates.filter(m=>m.store!=='practice');
    const basics=candidates.filter(m=>m.store==='practice');
    return pick(farm.length&&Math.random()<.72?farm:basics);
  }
  function needs(m){return [m.store==='practice'?'egg':m.id,m.side,...(m.id==='egg'?['onion']:[]),m.spice]}
  root.SeleneBistroOrders={line,choose,needs};
})(window);
