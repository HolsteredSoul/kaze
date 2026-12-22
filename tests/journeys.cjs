'use strict';

const assert = require('node:assert/strict');
require('../src/paths.js');
require('../src/journeys.js');
const {KazeJourneys: J, KazePaths: P} = globalThis;
const stats = {time: 39.5, motes: 21, seals: 2, deaths: 1, bestStreak: 17};
const best = {time: 39.5, motes: 21, seals: 2, streak: 17};
const reload = prefs => J.load(JSON.parse(JSON.stringify(prefs)));
const locks = prefs => prefs.bests.map((_, i) => J.locked(prefs, i));
const fresh = J.load(null);
assert.deepEqual(locks(fresh), [false, true, true, false, false, true, true]);
assert.equal(J.next(fresh), 0);
for (const i of [-1, null, '0', 1.01, 1, 2, 5, 6, 7]) {
  assert.equal(J.locked(fresh, i), true);
  assert.deepEqual(J.finish(fresh, i, stats), fresh);
}

// All previous save sizes, including every pattern of direct clears.
for (const size of [3, 4, 7]) {
  for (let mask = 0; mask < 1 << size; mask++) {
    const bests = Array.from({length: size}, (_, i) => mask & (1 << i) ? best : null);
    const padded = bests.concat(Array(7 - size).fill(null));
    const missing = padded.indexOf(null);
    const unlocked = Math.min(size - 1, missing === -1 ? 6 : missing);
    const saved = J.load({bests, unlocked, mute: true, ghost: false, clock: true, slow: true});
    assert.deepEqual(saved.bests, padded);
    assert.equal(saved.unlocked, missing === -1 ? 6 : missing);
    assert.equal(J.next(saved), missing === -1 ? null : missing);
    assert.equal(P.pending(saved.paths), null);
    assert.equal(P.effects(saved.paths, 6).route, 'neutral');
    assert.deepEqual(reload(saved), saved);
    assert.deepEqual(reload(J.reset(saved)), {...saved, clears: 0});
  }
}

const legacy = J.load({bests: [best, null, null, null], unlocked: 1, clock: true, ghost: false});
let prefs = J.finish(legacy, 3, stats);
assert.equal(J.next(prefs), 1);
prefs = reload(J.finish(prefs, 4, stats));
assert.equal(P.pending(prefs.paths), 4);
assert.deepEqual(locks(prefs), [false, false, true, false, false, false, true]);
prefs = J.choose(prefs, 4, 'gale');
assert.equal(P.effects(prefs.paths, 5).route, 'gale');
assert.equal(P.effects(prefs.paths, 4).route, 'neutral');
for (const i of [5, 6, 1, 2]) prefs = reload(J.finish(prefs, i, stats));
assert.equal(J.next(prefs), null);
assert.equal(P.pending(prefs.paths), 2);
prefs = J.choose(prefs, 2, 'beacon');
assert.equal(P.outcome(prefs.paths).id, '-bg');

// Replays can recover a missed choice. Closing the game, or escaping to
// play another chapter, must leave an unanswered decision available.
prefs = J.finish(prefs, 0, {...stats, time: 68, motes: 10, bestStreak: 2, seals: 1});
assert.deepEqual(prefs.bests[0], best);
assert.equal(P.pending(reload(prefs).paths), 0);
prefs = J.choose(prefs, 0, 'beacon');
assert.equal(P.outcome(prefs.paths).id, 'bbg');
assert.equal(P.pending(J.finish(prefs, 0, stats).paths), null);
assert.deepEqual(J.choose(prefs, 0, 'gale'), prefs);
const restarted = reload(J.reset(prefs));
assert.deepEqual(restarted.bests, prefs.bests);
assert.deepEqual(locks(restarted), Array(7).fill(false));
assert.equal(restarted.clock, true);
assert.equal(restarted.ghost, false);
assert.equal(J.next(restarted), 0);
assert.equal(P.outcome(restarted.paths).id, '---');
assert.equal(P.outcome(prefs.paths).id, 'bbg', 'Reset mutated prior journey');

prefs = J.finish(restarted, 4, stats);
prefs = reload(J.finish(prefs, 0, stats));
assert.equal(P.pending(prefs.paths), 0);
prefs = reload(J.choose(prefs, 0, 'gale'));
assert.equal(P.pending(prefs.paths), 4);
prefs = J.choose(prefs, 4, 'beacon');
for (const i of [1, 2, 3, 5, 6]) {
  assert.equal(J.next(prefs), i);
  prefs = reload(J.finish(prefs, i, {...stats, time: 29, seals: 3, motes: 18, bestStreak: 12}));
  assert.deepEqual(prefs.bests[i], {...best, time: 29, seals: 3});
  if (i === 2) prefs = J.choose(prefs, 2, 'gale');
}
assert.equal(J.next(prefs), null);
assert.equal(P.outcome(prefs.paths).id, 'ggb');
const rescued = reload(J.finish(prefs, 6, {...stats, path: {route: 'beacon', count: 1, total: 3}}));
assert.notEqual(P.outcome(rescued.paths).summary, P.outcome(prefs.paths).summary);
assert.deepEqual(rescued.bests, prefs.bests);
assert.deepEqual(J.load(null), fresh, 'Original prefs mutated');

// Bad individual entries cannot erase valid records or inject markup.
const salvage = J.load({unlocked: -1, clears: 127, slow: 'yes', ghost: 0,
  bests: [{...best, html: '<img>', streak: '<img>'}, {...best, seals: 4}, {...best, time: Infinity},
    best, {...best, motes: -1}, null, null]});
assert.deepEqual(salvage.bests[0], {time: best.time, motes: best.motes, seals: best.seals});
assert.deepEqual(salvage.bests.slice(1), [null, null, best, null, null, null]);
assert.equal(salvage.slow, false);
assert.equal(salvage.ghost, true);
assert.equal(J.next(salvage), 1);
assert.deepEqual(reload(salvage), salvage);
const ship = J.finish(J.finish(fresh, 3, stats), 4, stats);
assert.ok(P.renPending(reload(ship).paths));
const missingBell = reload({...ship, bests:ship.bests.map((r,i)=>i===4?null:r)});
assert.equal(P.renPending(missingBell.paths), false);
assert.equal(P.pending(missingBell.paths), null);
assert.equal(missingBell.paths.marks[4], 0);
assert.ok(missingBell.paths.marks[3]);
// Independent Act III entry never consumes a pending voyage or decision.
let wind = ship;
assert.deepEqual(wind.wind, []);
for (const i of [-1, 1, 2, 3, 1.01, '0', null]) assert.equal(J.finishWind(wind, i, stats), wind);
for (let i = 0; i < 3; i++) {
  wind = reload(J.finishWind(wind, i, stats));
  assert.deepEqual(wind.wind[i], best);
  assert.equal(wind.wind.length, i + 1);
  assert.equal(wind.windClears, (1 << (i + 1)) - 1);
  assert.deepEqual({...wind, wind:[], windClears:0}, ship);
  assert.equal(P.renPending(wind.paths), true);
}
assert.equal(J.finishWind(wind, 3, stats), wind);
assert.equal(J.finishWind(wind, 0, {...stats, seals:9}), wind);
const faster = J.finishWind(wind, 1, {...stats,time:29, motes:17, seals:1});
assert.deepEqual(faster.wind[1], {...best,time:29});
assert.deepEqual(reload(J.reset(faster)).wind, faster.wind);
assert.equal(reload({...wind,windClears:undefined}).windClears,7);
assert.equal(reload({...wind,wind:[best]}).windClears,1);
assert.equal(reload(J.reset(wind)).windClears,0);
assert.equal(J.resume(reload(J.reset(wind))),0);
assert.equal(J.resume(reload({...fresh,wind:[best],windClears:undefined})),8);
assert.equal(J.resume(reload({...fresh,bests:Array(7).fill(best),clears:127})),7);
assert.equal(J.resume(reload({...wind,bests:Array(7).fill(best),clears:127})),null);
assert.deepEqual(Array.from({length:10},(_,i)=>J.available(fresh,i)),[true,...Array(9).fill(false)]);
assert.equal(J.available(reload({...fresh,wind:[best]}),8),true);
assert.deepEqual(reload({...wind,wind:[best,null,best]}).wind,[best]);
assert.deepEqual(reload({...wind,wind:[...wind.wind,best]}),wind);
assert.deepEqual(reload({...wind,wind:'bad'}),ship);
assert.deepEqual(reload({...wind,wind:[{time:0},best]}),ship);
console.log('Act III records, unlocks, invalid saves and pending voyage isolation passed.');
const win = {index:0, clock:6.5, end:6.5, won:true, hitsTaken:0, twins:1, guards:0, splits:0};
for (const invalid of [{index:1},{index:-1},{index:.1},{won:false},{end:-10},{end:null},{clock:0},{clock:Infinity}])
  assert.equal(J.finishDojo(wind, {...win,...invalid}), wind);
let trained = wind;
for (let index=0; index<6; index++) {
  trained = reload(J.finishDojo(trained, {...win,index}));
  assert.deepEqual(trained.dojo[index], {time:6.5,honors:index<3?0:1});
  assert.deepEqual({...trained, dojo:[]}, wind);
}
assert.equal(J.finishDojo(trained, {...win,index:6}), trained);
const improved = J.finishDojo(trained, {...win,index:3,hitsTaken:1,guards:2,splits:1,clock:8});
assert.deepEqual(improved.dojo[3], {time:6.5,honors:3});
assert.deepEqual(trained.dojo[3], {time:6.5,honors:1});
const fast = J.finishDojo(improved, {...win,index:3,hitsTaken:2,clock:6});
assert.deepEqual(reload(J.reset(fast)).dojo[3], {time:6,honors:3});
assert.deepEqual(reload({...fast,dojo:[...fast.dojo,fast.dojo[3]]}),fast);
assert.deepEqual(reload({...fast,dojo:'3'}),wind);
for(const bad of [null,{}, {time:-3},{time:'10'}])
  assert.deepEqual(reload({...fast,dojo:[fast.dojo[3],bad,fast.dojo[1]]}).dojo,[{time:6,honors:0}]);
for(const honors of [4, -1, 1.5, '3', true])
  assert.equal(reload({...fast,dojo:[...fast.dojo.slice(0,3),{time:1,honors}]}).dojo[3].honors,0);
console.log('Dojo unlocks, marks, times, migrations and campaign isolation passed.');
console.log('Legacy saves, shortcuts, pending decisions, replays, new journeys and damaged saves passed.');
