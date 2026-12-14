'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createGame, ITEMS } = require('../demon-roulette/core.cjs');

const rng = () => 0.42;
function gameWith(count = 2, health = 3) {
    const game = createGame({
        id: 'test-game',
        health,
        rng,
        seats: Array.from({ length: count }, (_, index) => ({ id: `p${index + 1}`, name: `玩家 ${index + 1}` })),
    });
    return game;
}

function give(game, seatId, item, count = 1) {
    game.player(seatId).items[item] = count;
}

test('rooms require two to six seats and every load contains both shell types', () => {
    const lone = gameWith(1);
    assert.throws(() => lone.start(), /至少需要两个座位/);
    const game = gameWith(6);
    game.start();
    assert.equal(game.state.players.length, 6);
    assert.equal(game.state.phase, 'playing');
    for (let load = 0; load < 30; load++) {
        game.loadShells();
        const chamber = game.state.shotgun.chamber;
        assert.ok(chamber.length >= 2 && chamber.length <= 8);
        assert.ok(chamber.includes('live'));
        assert.ok(chamber.includes('blank'));
    }
});

test('public projection exposes only the total but never the chamber or another inspection', () => {
    const game = gameWith();
    game.start();
    const view = game.projectState('p1');
    assert.deepEqual(view.shotgun, {remaining: game.state.shotgun.chamber.length, sawedOff:false});
    assert.deepEqual(view.events.find(e=>e.type==='shells-loaded').data,{remaining:view.shotgun.remaining});
    assert.equal(view.shotgun.sawedOff, false);
    assert.equal(view.you.currentShell, null);
    assert.equal(Object.hasOwn(view.shotgun, 'chamber'), false);
    assert.equal(Object.hasOwn(view, 'private'), false);
    assert.equal(JSON.stringify(view).includes('seatToken'), false);
});

test('a blank self-shot retains the turn while any shot at another player passes it', () => {
    const game = gameWith();
    game.start();
    game.state.shotgun.chamber = ['blank', 'live'];
    game.applyAction('p1', { type: 'shoot', targetSeatId: 'p1' });
    assert.equal(game.state.currentSeatId, 'p1');
    assert.equal(game.player('p1').health, 3);
    game.state.shotgun.chamber = ['blank', 'live'];
    game.applyAction('p1', { type: 'shoot', targetSeatId: 'p2' });
    assert.equal(game.state.currentSeatId, 'p2');
    assert.equal(game.player('p2').health, 3);
});

test('knife doubles only live damage and resets after every shot', () => {
    const game = gameWith();
    game.start();
    give(game, 'p1', 'knife');
    game.state.shotgun.chamber = ['live', 'blank'];
    game.applyAction('p1', { type: 'use-item', item: 'knife' });
    assert.equal(game.projectState('p1').shotgun.sawedOff, true);
    game.applyAction('p1', { type: 'shoot', targetSeatId: 'p2' });
    assert.equal(game.player('p2').health, 1);
    assert.equal(game.state.shotgun.sawedOff, false);

    const blank = gameWith();
    blank.start();
    give(blank, 'p1', 'knife');
    blank.state.shotgun.chamber = ['blank', 'live'];
    blank.applyAction('p1', { type: 'use-item', item: 'knife' });
    blank.applyAction('p1', { type: 'shoot', targetSeatId: 'p1' });
    assert.equal(blank.player('p1').health, 3);
    assert.equal(blank.state.currentSeatId, 'p1');
    assert.equal(blank.state.shotgun.sawedOff, false);
});

test('magnifying glass result is private and all inspections expire when the chamber changes', () => {
    const game = gameWith();
    game.start();
    give(game, 'p1', 'glass');
    game.state.shotgun.chamber = ['live', 'blank'];
    game.applyAction('p1', { type: 'use-item', item: 'glass' });
    assert.equal(game.projectState('p1').you.currentShell, 'live');
    assert.equal(game.projectState('p2').you.currentShell, null);
    assert.ok(game.projectState('p1').events.some(event => event.type === 'shell-inspected' && event.data.shell === 'live'));
    assert.ok(game.projectState('p2').events.every(event => event.type !== 'shell-inspected'));
    game.applyAction('p1', { type: 'shoot', targetSeatId: 'p2' });
    assert.equal(game.projectState('p1').you.currentShell, null);
});

test('drink ejects without naming the shell, keeps the turn, and reloads an empty gun', () => {
    const game = gameWith();
    game.start();
    give(game, 'p1', 'drink');
    game.state.shotgun.chamber = ['blank', 'live'];
    game.applyAction('p1', { type: 'use-item', item: 'drink' });
    assert.equal(game.state.currentSeatId, 'p1');
    assert.deepEqual(game.state.shotgun.chamber, ['live']);
    assert.ok(game.projectState('p1').events.every(event => event.type !== 'shell-ejected'));

    give(game, 'p1', 'drink');
    const before = game.state.revision;
    game.applyAction('p1', { type: 'use-item', item: 'drink' });
    assert.equal(game.state.revision, before + 1);
    assert.ok(game.state.shotgun.chamber.length >= 2);
    assert.ok(game.projectState('p1').events.some(event => event.type === 'shells-loaded' && event.id > 2));
});

test('cigarettes heal up to the configured cap without wasting an item at full health', () => {
    const game = gameWith();
    game.start();
    give(game, 'p1', 'cigarettes', 2);
    const revision = game.state.revision;
    assert.throws(() => game.applyAction('p1', { type: 'use-item', item: 'cigarettes' }), /生命值已满/);
    assert.equal(game.player('p1').items.cigarettes, 2);
    assert.equal(game.state.revision, revision);
    game.player('p1').health = 1;
    game.applyAction('p1', { type: 'use-item', item: 'cigarettes' });
    assert.equal(game.player('p1').health, 2);
    assert.equal(game.player('p1').items.cigarettes, 1);
});

test('handcuffs skip the chosen living target in multiplayer turns', () => {
    const game = gameWith(3);
    game.start();
    give(game, 'p1', 'handcuffs');
    game.state.shotgun.chamber = ['blank', 'live'];
    game.applyAction('p1', { type: 'use-item', item: 'handcuffs', targetSeatId: 'p2' });
    game.applyAction('p1', { type: 'shoot', targetSeatId: 'p3' });
    assert.equal(game.state.currentSeatId, 'p3');
    assert.equal(game.player('p2').skipTurns, 0);
    assert.ok(game.projectState('p3').events.some(event => event.type === 'turn-skipped' && event.data.seatId === 'p2'));
});

test('dead seats are skipped and the last living seat wins without a reload', () => {
    const game = gameWith(3, 1);
    game.start();
    game.state.shotgun.chamber = ['live'];
    game.applyAction('p1', { type: 'shoot', targetSeatId: 'p2' });
    assert.equal(game.player('p2').alive, false);
    assert.equal(game.state.currentSeatId, 'p3');
    game.state.shotgun.chamber = ['live'];
    game.applyAction('p3', { type: 'shoot', targetSeatId: 'p1' });
    assert.equal(game.state.phase, 'finished');
    assert.equal(game.state.winnerSeatId, 'p3');
    assert.equal(game.state.currentSeatId, null);
    assert.equal(game.state.shotgun.chamber.length, 0);
});

test('invalid and stale actions cannot consume items, shells, health, turns, or revisions', () => {
    const game = gameWith();
    game.start();
    give(game, 'p1', 'knife');
    const before = JSON.stringify(game.state);
    assert.throws(() => game.applyAction('p2', { type: 'shoot', targetSeatId: 'p1' }), /还没有轮到/);
    assert.throws(() => game.applyAction('p1', { type: 'shoot', targetSeatId: 'missing' }), /目标不存在/);
    assert.throws(() => game.applyAction('p1', { type: 'use-item', item: 'drink' }), /没有这个道具/);
    assert.throws(() => game.applyAction('p1', { type: 'model-says-win' }), /行动类型/);
    assert.equal(JSON.stringify(game.state), before);
});

test('item draws never exceed eight items per living seat', () => {
    const game = gameWith();
    game.start();
    for (const player of game.state.players) {
        for (const item of ITEMS) player.items[item] = 0;
        Object.assign(player.items, { knife: 2, handcuffs: 2, cigarettes: 2, glass: 1, drink: 1 });
    }
    game.loadShells();
    for (const player of game.state.players) {
        assert.equal(ITEMS.reduce((sum, item) => sum + player.items[item], 0), 8);
    }
});
