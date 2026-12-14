const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {runInNewContext} = require('node:vm');
const {createGame} = require('../demon-roulette/core.cjs');
const window = {};
for(const name of ['minds','players']) runInNewContext(readFileSync(require.resolve('../mini-games-pack/shared/roulette-'+name+'.js'),'utf8'),{window});
const {strategy,choices,prompt,decode} = window.RoulettePlayers;

function match(n,seed=3) {
    const seats = Array.from({length:n},(_,i)=>({id:'s'+i,name:'座位'+i,kind:i===1?'char':'npc'}));
    const game = createGame({id:'test',seats,rng:()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)});
    game.start();
    return game;
}
test('strategy and indexed model choices are legal across two to six seats',()=>{
    const used = new Set();
    for (let n=2;n<=6;n++) for(let seed=1;seed<=24;seed++) {
        const game=match(n,seed*487);
        let steps=0;
        while(game.state.phase==='playing') {
            assert(++steps<500);
            const id=game.state.currentSeatId, seat=game.projectState(id);
            const action=strategy(seat), opts=choices(seat);
            const choice=opts.findIndex(option=>JSON.stringify(action)===JSON.stringify(option));
            assert(choice>=0);
            assert.deepEqual(decode({choice},opts).action,action);
            if(action.item) used.add(action.item);
            assert.equal(game.applyAction(id,action),seat.revision+1);
        }
        assert(game.state.winnerSeatId);
        assert.equal(choices(game.projectState('s0')).length,0);
    }
    assert.equal(used.size,5);
});
test('only the acting seat sees its inspection, no hidden order enters a model turn',()=>{
    const game=match(2);
    game.player('s0').items.glass=1;
    game.applyAction('s0',{type:'use-item',item:'glass'});
    const own=game.projectState('s0'), other=game.projectState('s1');
    assert.equal(choices(other).length,0);
    assert.equal(prompt(other,[],'').私有查验,'未知');
    assert.notEqual(prompt(own,choices(own),'').私有查验,'未知');
    assert.doesNotMatch(JSON.stringify(prompt(other,[],'')),/chamber|shell-inspected|private|audience/);
    game.state.shotgun.chamber.reverse();
    assert.deepEqual(strategy(own),strategy(game.projectState('s0')));
});
test('model cannot inject actions or out-of-range targets',()=>{
    const opts=choices(match(2).projectState('s0'));
    for (const choice of [-1,opts.length,1.5,'0',null,{},undefined]) assert.throws(()=>decode({choice},opts));
    const result=decode({choice:0,targetSeatId:'unknown',action:{type:'win'},line:'好'.repeat(120)},opts);
    assert.equal(result.action,opts[0]);
    assert.equal(result.line.length,60);
});
