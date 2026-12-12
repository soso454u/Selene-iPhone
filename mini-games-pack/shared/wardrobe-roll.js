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
