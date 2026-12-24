const {test}=require('node:test');
const assert=require('node:assert/strict');
const {phoneSettings}=require('../src/context.cjs');
const {homeBoard,boardPatch,moveTile}=require('../src/home-board.cjs');
const {EXTRA_APPS}=require('../src/extra-data.cjs');
const {HOME_LAYOUT_VERSION,PRIMARY_APPS}=require('../src/home-layout.cjs');
const vm=require('node:vm'),fs=require('node:fs');
const sandbox={URL,structuredClone,crypto:require('node:crypto').webcrypto};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../dist/index.js'),'utf8').replace("load('./main.cjs').start(window);","globalThis.Phone=load('./ui.cjs').Phone;"),sandbox);
test('upgrade places extra apps on the second page and later cross-page moves survive normalization',()=>{
 const settings=phoneSettings({extraApps:true,homeLayout:[['music'],['debug'],['messages','contacts','moments','settings'],EXTRA_APPS],homeNames:{notes:'留言'},homeIcons:{notes:'https://example.com/icon.png'},homeWidgets:[{id:'photo',type:'note',text:'保留',page:0,size:'wide'}]});
 // With browser added to PRIMARY_APPS (9 apps) + clock (4 slots), Page 0 has 13/16 slots; a 4-slot widget on Page 0 naturally wraps the overflow icon.
 const withoutOverflow=phoneSettings({...settings,homeWidgets:[]});
 assert.equal(settings.homeLayoutVersion,HOME_LAYOUT_VERSION);
 assert.deepEqual(settings.homeLayout[0],PRIMARY_APPS);
 assert(EXTRA_APPS.every(key=>homeBoard(withoutOverflow).pages[1].includes(key)));
 const games=Object.keys(require('../mini-games-pack/apps.cjs').GAME_APPS);
 assert.equal(homeBoard(withoutOverflow).pages.length,3);
 assert.deepEqual(homeBoard(withoutOverflow).pages[2],games);
 const withGame=moveTile(homeBoard(withoutOverflow),'farm',0,'album');
 const arranged=phoneSettings({...withoutOverflow,...boardPatch(withGame,withoutOverflow.homeWidgets,withoutOverflow)});
 assert(arranged.homeLayout[0].includes('farm'));
 assert.equal(arranged.homeLayout.flat().filter(key=>key==='farm').length,1);
 assert.equal(settings.homeWidgets[0].text,'保留');assert.equal(settings.homeNames.notes,'留言');
 const moved=moveTile(homeBoard(withoutOverflow),'notes',0,'album');
 const saved=phoneSettings({...withoutOverflow,...boardPatch(moved,withoutOverflow.homeWidgets,withoutOverflow)});
 assert(saved.homeLayout[0].includes('notes'));assert(!saved.homeLayout[1].includes('notes'));
 assert.equal(saved.homeIcons.notes,settings.homeIcons.notes);
 assert.deepEqual(phoneSettings(saved).homeLayout,saved.homeLayout);
});
test('long press keeps the same drag alive and holding at the edge moves the app to another page',async()=>{
 const phone=Object.create(sandbox.Phone.prototype),listeners=new Map(),jobs=new Map();let next=0,clock=0,patch;
 const classes=()=>({add(){},remove(){},contains(){return false;}});
 const area={dataset:{boardPage:'1'},classList:classes(),querySelector(){return null;},querySelectorAll(){return [];}};
 const source={dataset:{tile:'album'},classList:classes(),offsetWidth:56,offsetHeight:70,cloneNode(){return {style:{},classList:classes(),setAttribute(){},remove(){}};},closest(selector){return selector==='[data-tile]'?this:null;}};
 const root={isConnected:true,style:{},append(){},classList:classes(),setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0};},addEventListener(name,run){listeners.set(name,run);}};
 const pages={children:[{},area,{}],getBoundingClientRect(){return {left:0,right:200,top:0,bottom:300,width:200};}};
 Object.assign(phone,{homeEditing:false,settings:phoneSettings({}),homePage:0,shadow:{elementFromPoint(){return {closest(selector){return selector==='[data-tile]'?null:area;}};}},host:{setTimeout(run,ms){const id=++next;jobs.set(id,{run,at:clock+ms});return id;},clearTimeout(id){jobs.delete(id);}},action:async(name,data)=>{assert.equal(name,'homeArrange');patch=data;}});
 const tick=ms=>{clock+=ms;for(const [id,job] of [...jobs])if(job.at<=clock){jobs.delete(id);job.run();}};
 const board={pages:[['album'],['music'],[]],dock:['messages','contacts','moments','settings']};
 let entered=0;phone.bindHomeEditing(root,pages,{},board,(page,behavior)=>{assert.equal(behavior,'auto');phone.homePage=page;},()=>{entered++;});
 const event={pointerId:1,button:0,target:source,clientX:80,clientY:80,preventDefault(){}};
 listeners.get('pointerdown')(event);tick(480);assert.equal(entered,1);assert(phone.homeEditing);
 listeners.get('pointermove')({...event,clientX:195});tick(520);assert.equal(phone.homePage,1);
 await listeners.get('pointerup')({...event,type:'pointerup',clientX:195});
 assert(patch.homeLayout[1].includes('album'));assert(!patch.homeLayout[0].includes('album'));
});
test('homeFolders projects folder tiles, hides member apps, protects dock, and restores flat apps when dissolved',()=>{
 const base=phoneSettings({});
 assert.deepEqual(base.homeFolders,[]);
 const withFolder=phoneSettings({homeFolders:[{id:'life',name:'日常',apps:['album','music','messages'],page:0},{id:'dup',name:'重复',apps:['album'],page:1}]});
 assert.equal(withFolder.homeFolders.length,1);
 assert.deepEqual(withFolder.homeFolders[0].apps,['album','music']); // messages stays in dock
 const board=homeBoard(withFolder);
 assert(board.pages[0].includes('folder:life'));
 assert(!board.pages.flat().includes('album'));
 assert(!board.pages.flat().includes('music'));
 assert(board.dock.includes('messages'));
 assert.equal(moveTile(board,'folder:life',-1),null); // folders cannot move into dock
 const dissolved=phoneSettings({...withFolder,...boardPatch(board,withFolder.homeWidgets,withFolder,[])});
 assert.deepEqual(dissolved.homeFolders,[]);
 const flatBoard=homeBoard(dissolved);
 assert(!flatBoard.pages.flat().includes('folder:life'));
 assert(flatBoard.pages.flat().includes('album'));
 assert(flatBoard.pages.flat().includes('music'));
});
