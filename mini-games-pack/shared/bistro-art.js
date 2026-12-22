// 小熊食堂的插画精灵。图集在 kitchen.css 里引用一次，这里只负责定位到某一格。
(function(root){
  'use strict';
  const PANTRY='egg rice milk butter onion salt sugar pepper cabbage lemon tomato strawberry grape corn blueberry peach watermelon carrot potato rose cherry pumpkin tulip pineapple sakurafruit mango goldapple sunflower'.split(' ');
  const DISHES='egg custard sunny cabbage strawberry tomato carrot potato corn sunflower watermelon lemon grape peach blueberry cherry rose pineapple mango pumpkin tulip goldapple sakurafruit plate'.split(' ');
  const GUESTS=['小熊','兔兔','橘猫','浣熊','白熊','狐狸'];
  const cell=(cls,i,cols,rows)=>`<i class="${cls}" aria-hidden="true" style="background-position:${i%cols*100/(cols-1)}% ${Math.floor(i/cols)*100/(rows-1)}%"></i>`;
  root.SeleneBistroArt={
    guests:GUESTS,
    guest:n=>cell('ki-sprite ki-face',n%GUESTS.length,3,2),
    food:id=>cell('ki-sprite ki-food',Math.max(0,PANTRY.indexOf(id)),7,4),
    dish:id=>cell('ki-sprite ki-dish',DISHES.indexOf(id),6,4),
    plate:()=>cell('ki-sprite ki-empty',DISHES.indexOf('plate'),6,4)
  };
})(window);
