const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=name=>fs.readFileSync(`${__dirname}/../games/${name}.js`,'utf8');
function data(name,stop,output,extra={}) {
  const code=src(name).split(stop)[0];
  return vm.runInNewContext(code+`return ${output};})({SeleneAntiCheat:ac});`,{ac,...extra});
}
const ac={};vm.runInNewContext(fs.readFileSync(`${__dirname}/../anticheat.js`,'utf8'),{window:ac});Object.assign(ac,ac.SeleneAntiCheat);
function warehouse(map,solution) {
  const stride=map[0].length, str=map.join(''), dirs=[1,-1,stride,-stride];
  const cells=chars=>Array.from(str, (c,i)=>chars.includes(c)?i:-1).filter(i=>i>=0);
  const targets=cells('.*+'),boxes=cells('$*'),[player]=cells('@+');
  const won=b=>b.every(i=>targets.includes(i));
  assert.equal(boxes.length,targets.length);assert(!won(boxes));
  if (solution) {
    let p=player;
    for(const d of solution) {
      p+=d;assert.notEqual(str[p],'#');
      const i=boxes.indexOf(p);if(i<0) continue;
      assert(!boxes.includes(p+d) && str[p+d]!=='#');boxes[i]=p+d;
    }
    assert(won(boxes));return solution.length;
  }
  const queue=[[player,boxes,0]],seen=new Set();
  for(let k=0;k<queue.length;k++) {
    const [p,b,m]=queue[k];
    if(won(b))return m;
    const key=p+'|'+b.join();if(seen.has(key))continue;seen.add(key);
    for(const d of dirs){
      const j=p+d;if(!str[j]||str[j]==='#')continue;
      if(!b.includes(j))queue.push([j,b,m+1]);
      else if(str[j+d] && str[j+d]!=='#' && !b.includes(j+d)) {
        const blocked=q=>str[q]==='#';
        if(!targets.includes(j+d) && (blocked(j+d-1)||blocked(j+d+1)) && (blocked(j+d-stride)||blocked(j+d+stride))) continue;
        queue.push([j,b.map(i=>i===j?i+d:i).sort((a,c)=>a-c),m+1]);
      }
    }
  }
  return Infinity;
}
const rooms=data('sokoban','  function createSokoban','LEVELS');
for(const [i,l] of rooms.slice(0,15).entries()) { assert(warehouse(l.map)<=28+14*(l.map.join('').match(/[$*]/g)||[]).length+Math.floor(i*.6),l.name); }
assert.equal(rooms.length,300);
for(const l of rooms.slice(15)) warehouse(l.map,l.solution);
console.log('推箱子逆向生成回放完成');
const maze=data('pacman','  function createPacman','getLevelConfig');
const mazes=new Set(), bad=[];
for(let i=0;i<300;i++) {
  const g=maze(i).map;
  mazes.add(g.join());assert(g.every(row=>row.length===15));
  const seen=new Set([172]);
  for(const pos of seen) {
    const y=Math.floor(pos/15),x=pos%15;
    for(const [r,c] of [[y+1,x],[y-1,x],[y,(x+1)%15],[y,(x+14)%15]]) if(g[r]?.[c] && g[r][c]!=='#') seen.add(r*15+c);
  }
  const missing=[...g.join('')].flatMap((ch,j)=>'.o'.includes(ch)&&!seen.has(j)?[j]:[]);
  if(missing.length)bad.push([i,missing]);
}
assert.equal(mazes.size,300);assert.equal(bad.length,0);
console.log('迷宫',mazes.size,'不可达',bad.length,bad.slice(0,6));
const yarn=data('pixel-cars','  const STYLE_ID','LEVELS');
console.log('毛线图',yarn.length,new Set(yarn.slice(100).map(l=>l.build().join())).size);
assert.equal(yarn.length,300);
assert.equal(new Set(yarn.slice(100).map(l=>l.build().join())).size,200);
const edgeCode=src('pixel-cars').split('    function exposedEdges')[1].split('    // ---------- 画布')[0];
const grid=[['R','R','R'],['A','B','C'],['R','R','R']];
const edges=vm.runInNewContext(`(function(){function exposedEdges${edgeCode} return {exposedEdges,findExposedPixel};})()`,{state:{rows:3,cols:3,grid}});
assert.equal(edges.exposedEdges(1,1),0);assert(edges.findExposedPixel('A'));assert(edges.findExposedPixel('C'));
grid[1][0]=null;assert.equal(edges.exposedEdges(1,1),2);assert(edges.findExposedPixel('B'));
grid[1][2]=null;assert.equal(edges.exposedEdges(1,1),6);
const match=data('match3','  function createMatch3','LEVELS');assert.equal(match.length,300);
assert.equal(new Set(match.map(l=>l.icePattern)).size,10);
const tileCode=src('tile-match').split('    function insertToDock')[0];
const tiles=vm.runInNewContext(tileCode+`function render(){}return {state,buildLevel,isBlocked};}
return createTileMatchGame({getRecord:()=>null});})({SeleneAntiCheat:ac});`,{ac});
for(let i=0;i<300;i++) {
  tiles.buildLevel(i);assert.equal(tiles.state.levelIdx,i);
  const dock=Array(12).fill(0);
  for(const tile of tiles.state.tiles.slice().reverse()){
    assert(!tiles.isBlocked(tile));tile.removed=true;
    dock[tile.type]=(dock[tile.type]+1)%3;
    assert(dock.reduce((v,n)=>v+n,0)<7);
  }
  assert(dock.every(n=>!n));
}
const win={SeleneAntiCheat:ac};
for(const f of ['shared/scenery','games/jigsaw','shared/doll-parts','shared/doll-hair','shared/pixel-doll','shared/vector-doll','shared/wardrobe-roll','shared/bistro-orders','games/avatar-maker','shared/bistro-dishes','shared/farm-activities']){
  let text=fs.readFileSync(`${__dirname}/../${f}.js`,'utf8');
  if(f==='games/jigsaw')text=text.replace('  function createJigsaw','  root.gallery={THEMES,DIFFS}; function createJigsaw');
  vm.runInNewContext(text,{window:win});
}
const {THEMES,DIFFS}=win.gallery;
assert.equal(new Set(THEMES.flatMap(th=>DIFFS.map(d=>th.id+'_'+d.n))).size,300);
const cfg={artStyle:'pixel',hairStyle:3,skin:0,bg:4,hairColor:3};
for(const [key,n] of Object.entries({outfit:36,headAcc:20,handItem:17,glasses:12,hairStyle:27,eyeStyle:16,species:10,faceShape:5,earStyle:8,noseStyle:7,mouthStyle:14,blush:6})){
  const set=new Set();
  for(let i=0;i<n;i++) {
    const svg=win.SeleneAvatarMaker.renderAvatarSVG({...cfg,[key]:i});assert(!/NaN|undefined/.test(svg));set.add(svg);
  }
  assert.equal(set.size,n,key);
  console.log(key,set.size,'种不同输出 /',n);
}
for(const id of [...Object.keys(win.SeleneFarmActivities.recipes),'egg','sunny','custard']) {
  const svg=win.SeleneDish.picture(id,'ready',[id,'salt'],3);assert(!/NaN|undefined/.test(svg));
}
console.log('通过：露边判定、三消关卡数、叠叠乐逐关消除、拼图键、部件和成品渲染');

// 独立检查地牢地图，不依赖生成器内的连通性判断。
{
  vm.runInNewContext(fs.readFileSync(`${__dirname}/../shared/dungeon-campaign.js`,'utf8'),{window:ac});
  const campaign=ac.SeleneDungeonCampaign;
  assert.equal(campaign.total,300);
  assert.equal(campaign.cleared(null),0);
  assert.equal(campaign.cleared({bestFloor:5}),0);
  assert.equal(campaign.cleared({clears:12}),1);
  assert.equal(campaign.cleared({clears:1,chaptersCleared:0}),0);
  assert.equal(campaign.cleared({chaptersCleared:61}),60);
  assert.notDeepEqual(campaign.slam(3,0),campaign.slam(3,1));
  const id=({c,r})=>r*7+c;
  for(const [enemyCntAdd,lavaStep] of [14,11,9].entries()) {
    const cfg={enemyCntAdd,lavaStep}, layouts=new Set();
    let bosses=0;
    for(let f=1;f<=300;f++) {
      const map=campaign.floorPlan(f,cfg),chapter=campaign.chapter(Math.ceil(f/5));
      assert.deepEqual(map,campaign.floorPlan(f,cfg));
      assert(f>=chapter.first && f<=chapter.last);
      assert.equal(map.pattern,chapter.pattern);
      assert.equal(map.boss,f===chapter.last);
      assert.equal(map.enemies.filter(e=>e.kind==='boss').length,+map.boss);
      if(map.boss) {
        const throne=id(map.enemies.find(e=>e.kind==='boss'));
        assert.equal(map.theme,4);
        assert(![...map.enemies,...map.runes,...map.walls].some(cell=>Math.abs(id(cell)-throne)===7));
      }
      bosses+=+map.boss;
      const used=new Set([38,3]);
      for(const cell of [...map.walls,...map.runes,...map.enemies]) {
        assert(cell.c>=0&&cell.c<7&&cell.r>=0&&cell.r<7&&!used.has(id(cell)),`第 ${f} 层重叠或越界`);
        used.add(id(cell));
      }
      const blocked=new Set(map.walls.map(id)), reached=new Set([38]);
      for(const pos of reached) {
        for(const next of [pos-7,pos+7,pos-1,pos+1]) {
          if(next>=0&&next<49&&Math.abs(pos%7-next%7)<=1&&!blocked.has(next))reached.add(next);
        }
      }
      assert.equal(reached.size+blocked.size,49,`第 ${f} 层有孤岛`);
      layouts.add(JSON.stringify([[...blocked].sort(),map.enemies.map(e=>id(e)+e.kind).sort(),map.runes.map(e=>id(e)+e.kind).sort()]));
    }
    assert.equal(layouts.size,300);
    assert.equal(bosses,60);
    const daily=day=>campaign.floorPlan(1,cfg,day);
    assert.deepEqual(daily('2026-12-12'),daily('2026-12-12'));
    assert.notDeepEqual(daily('2026-12-12'),daily('2026-12-13'));
  }
  console.log('地牢步战三档难度各 300 层地图互通、布局无重复，每档 60 场首领战，旧档与每日种子通过');
}
