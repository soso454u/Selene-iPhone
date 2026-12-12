// 农场小厨房与田间奇遇，共用原农场的仓库、行情和奖励结算。
(function(root) {
  'use strict';
  const recipes = {
    cabbage:'蒜香小白菜', strawberry:'奶油草莓酱', tomato:'番茄浓汤', carrot:'蜜汁胡萝卜', potato:'香煎土豆饼',
    corn:'黄油烤玉米', sunflower:'葵花籽酥', watermelon:'西瓜凉粉', lemon:'柠檬挞', grape:'葡萄软糖',
    peach:'蜜桃派', blueberry:'蓝莓松饼', cherry:'樱桃布丁', rose:'玫瑰糖糕', pineapple:'菠萝炒饭',
    mango:'芒果糯米饭', pumpkin:'南瓜羹', tulip:'郁金香造型酥', goldapple:'焦糖苹果', sakurafruit:'樱花果冻'
  };
  const visits = [
    ['🌧️','乌云盖顶','接雨浇田',{xp:6},'water'], ['🪶','天降金凤','拾取金羽',{fertGold:1}],
    ['🦗','蝗虫来袭','敲锣驱赶',{coins:25,xp:6},'bug'], ['🌈','雨后双虹','寻找彩宝',{gems:1}],
    ['🐝','蜜蜂授粉','引蜂入田',{xp:5},'grow'], ['🐦','小鸟报喜','收下种子钱',{coins:22}],
    ['🐹','地鼠翻土','收下肥料',{fert:1}], ['🍃','风吹麦浪','清理杂草',{coins:10},'weed'],
    ['🌠','流星划过','许愿',{xp:16}], ['🐇','白兔赶集','卖出花环',{coins:30}],
    ['🦋','蓝蝶来访','追随蝴蝶',{xp:8,coins:12}], ['☀️','暖阳丰收','沐浴阳光',{fert:1},'grow']
  ];
  function create({home,grant,persist,toast,later,banner}) {
    function visit(now) {
      if(now<home.visitAt || !banner.hidden) return;
      const options=visits.filter(v=>v[1]!==home.lastVisit);
      const [icon,name,action,reward,effect]=options[Math.floor(Math.random()*options.length)];
      home.lastVisit=name;
      home.visitAt=now+90000+Math.floor(Math.random()*120000);
      banner.textContent=`${icon} ${name}　${action} ›`;
      banner.hidden=false;
      const expire=()=>{banner.hidden=true; banner.onclick=null;};
      later(expire,16000);
      banner.onclick=()=>{
        if(banner.hidden) return;
        const time=Date.now();
        for(const p of home.plots) {
          if(!p.unlocked || !p.cropId) continue;
          const left=p.growMs-(time-p.plantedAt);
          if(effect==='bug' || effect==='weed') p[effect]=false;
          if(left>0 && (effect==='grow'||(effect==='water'&&!p.watered))) {
            if(effect==='water') p.watered=true;
            p.growMs-=Math.floor(left*(effect==='water'?.35:.25));
          }
        }
        grant(reward,banner); expire(); persist();
        const labels={coins:'金币',xp:'经验',fert:'化肥',fertGold:'金肥',gems:'钻石'};
        const changes={grow:'生长加速',water:'全田浇水',bug:'清除害虫',weed:'清除杂草'};
        toast([name,changes[effect],...Object.entries(reward).map(([k,v])=>labels[k]+' +'+v)].filter(Boolean).join(' · '));
      };
      persist();
    }
    return {visit};
  }
  // A single settlement per harvested plot. No offline rolls or inventory mutations.
  function harvestIncident(level, plot, portions, random = Math.random) {
    if (level < 3 || portions < 2) return null;
    const tended = plot.watered && !plot.bug && !plot.weed;
    if (random() >= (tended ? 0.04 : 0.09)) return null;
    const events = ['鸟群偷食', '阵风吹落', '野兔闯入', '搬运碰伤'];
    const cause = events[Math.floor(random() * events.length)];
    return { cause, loss: Math.min(portions - 1, Math.ceil(portions * 0.1)) };
  }
  root.SeleneFarmActivities={create,recipes,harvestIncident};
})(window);
