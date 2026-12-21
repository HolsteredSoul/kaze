'use strict';

const assert = require('node:assert/strict');
require('../src/paths.js');
require('../src/journeys.js');
const {KazePaths: P, KazeJourneys: J} = globalThis;
const empty = P.normalize(null);
const neutral = {sash:'neutral', aid:'neutral', helped:false, signal:false, answered:false, rescued:false};
const skip = {answered:false, rescued:false};
const answer = {answered:true, rescued:false};
const rescue = {answered:true, rescued:true};
const feats = {world:{helped:true, signal:true, ...rescue}};
const stats = {motes:30, time:42, seals:3};
const pick = (s, stage, id) => P.choose(P.finish(s, stage), stage, id);
const reload = prefs => J.load(JSON.parse(JSON.stringify(prefs)));

// Make each branch start from a saved, immutable snapshot.
function save(state) {
  const restored = P.normalize(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(restored, state);
  Object.freeze(restored.marks);
  Object.freeze(restored.choices);
  return Object.freeze(restored);
}

// One input can only grant the feat belonging to its chapter. Keep the
// first two decisions separate even if a later route supersedes them.
const chosen = save(pick(pick(null, 0, 'gale'), 2, 'beacon'));
const wake = save(P.finish(chosen, 3, feats));
const tide = save(P.finish(wake, 4, feats));
const fog = save(P.choose(tide, 4, 'gale'));
assert.equal(P.pending(tide), 4);
assert.equal(P.pending(fog), null);
assert.equal(P.renPending(fog), true, 'A delayed Ren answer is independent of the fog choice');
assert.equal(P.renSkipped(fog), false);
assert.deepEqual(P.ren(wake, rescue), wake);
assert.deepEqual(P.world(wake, 7), {...neutral, sash:'gale', aid:'beacon', helped:true});
assert.deepEqual(P.world(fog, 5), {...P.world(wake, 7), signal:true});

for (const result of [skip, answer, rescue]) {
  const done = save(P.ren(fog, result));
  assert.deepEqual(P.choose(P.ren(tide, result), 4, 'gale'), done);
  assert.equal(P.renPending(done), false);
  assert.equal(P.renSkipped(done), result === skip);
  for (const replay of [skip, answer, rescue]) assert.deepEqual(P.ren(done, replay), done);
  for (const stage of [3, 4]) assert.deepEqual(P.finish(done, stage), done);
  for (let stage = 0; stage <= 7; stage++) {
    assert.deepEqual(P.world(done, stage), {
      sash:stage > 0 ? 'gale' : 'neutral', aid:stage > 2 ? 'beacon' : 'neutral',
      helped:stage > 3, signal:stage > 4, ...(stage > 4 ? result : skip)
    });
    assert.deepEqual(P.effects(done, stage), P.effects(fog, stage));
  }
  for (const stage of [-1, 4.5, 8, '5', undefined, null, NaN, Infinity]) {
    assert.deepEqual(P.world(done, stage), neutral);
  }
  assert.equal(P.outcome(done).id, 'gbg');
}

// Direct V can signal alone. Replaying a missed objective can earn it
// after skipping Ren without reopening the sequence or losing the choice.
const direct = save(P.finish(null, 4, feats));
assert.deepEqual(P.world(direct, 5), {...neutral, signal:true});
assert.equal(P.renPending(direct), true);
const missed = save(P.ren(P.finish(null, 4), skip));
assert.equal(P.pending(missed), 4);
const replay = save(P.finish(P.choose(missed, 4, 'beacon'), 4, feats));
assert.deepEqual(P.world(replay, 7), {...neutral, signal:true});
assert.equal(P.renPending(replay), false);
assert.equal(P.outcome(replay).id, '--b');

// Direct IV helps the families. Returning to III keeps their assistance
// on Beacon. The dragon must still be helped in a new run on Gale.
const shortcut = save(P.finish(null, 3, feats));
assert.deepEqual(P.world(shortcut, 4), {...neutral, helped:true});
for (const aid of ['beacon', 'gale']) {
  const changed = save(pick(shortcut, 2, aid));
  assert.deepEqual(P.world(changed, 4), {...neutral, aid, helped:aid === 'beacon'});
  const earned = save(P.finish(changed, 3, feats));
  assert.deepEqual(P.world(earned, 4), {...neutral, aid, helped:true});
}

// Invalid results must leave the sequence resumable. Truthy non-booleans
// and unrelated chapters cannot award a journey achievement.
for (const bad of [undefined, null, 0, 1, 'true', [], {}, Infinity]) {
  for (const input of [bad, {answered:bad, rescued:false}, {answered:true, rescued:bad}]) {
    assert.deepEqual(P.ren(tide, input), tide);
  }
  for (const stage of [3, 4]) {
    assert.deepEqual(P.finish(chosen, stage, {world:{helped:bad, signal:bad}}), P.finish(chosen, stage));
  }
}
assert.deepEqual(P.ren(tide, {answered:false, rescued:true}), tide);
for (const stage of [0, 1, 2, 5, 6]) assert.deepEqual(P.finish(null, stage, feats), P.finish(null, stage));

// Phase VII saves with or without a pending decision remain playable.
// Only a new clear of V should schedule Ren, even on a finished journey.
for (const choice of [null, 'beacon']) {
  const paths = {v:1, marks:[3, 5, 1, 9, 1, 1, 1], choices:['beacon', 'gale', choice]};
  const legacy = J.load({paths, bests:Array(7).fill({...stats, streak:20}), clears:127, unlocked:6});
  assert.deepEqual(legacy.paths, paths);
  assert.equal(P.renPending(legacy.paths), false);
  assert.equal(P.renSkipped(legacy.paths), false);
  assert.equal(P.pending(legacy.paths), choice ? null : 4);
  assert.deepEqual(P.ren(legacy.paths, rescue), paths);
  const pending = reload(J.finish(legacy, 4, {...stats, ...feats}));
  assert.equal(P.renPending(pending.paths), true);
  const finished = reload({...pending, paths:P.ren(pending.paths, rescue)});
  assert.deepEqual(finished.paths.choices, paths.choices);
  assert.deepEqual(finished.paths.marks, paths.marks);
  assert.equal(P.renPending(reload(J.finish(finished, 4, stats)).paths), false);
  assert.deepEqual(P.world(finished.paths, 7), {...neutral, sash:'beacon', aid:'gale', signal:true, ...rescue});
  for (const prefs of [pending, finished]) {
    const fresh = reload(J.reset(prefs));
    assert.deepEqual(fresh.paths, empty);
    assert.deepEqual(fresh.bests, legacy.bests);
    assert.equal(J.next(fresh), 0);
    assert.equal(J.next(prefs), null);
  }
}

// The v1 extension is bounded and requires matching chapter clears.
const bare = {v:1, marks:fog.marks, choices:fog.choices};
assert.deepEqual(P.world({...direct, wake:127}, 7), {...neutral, signal:true, ...rescue});
assert.deepEqual(P.normalize({...shortcut, wake:1}), P.finish(null, 3));
assert.deepEqual(P.normalize({...shortcut, wake:127}), shortcut);
for (const bad of [-1, 0, 1.5, 128, 2 ** 32 + 7, '63', true, [63], {}, NaN, Infinity]) {
  assert.deepEqual(P.normalize({...bare, wake:bad}), bare);
}
for (let bits = 0; bits < 128; bits++) {
  assert.deepEqual(P.normalize({...chosen, wake:bits}), chosen);
  const state = save(P.normalize({...fog, wake:bits}));
  const view = P.world(state, 7);
  // Signal needs a V entry. Rescue needs a finished, answered sequence.
  const entered = !!(bits & 4), done = entered && !!(bits & 8);
  const answered = done && !!(bits & 16);
  assert.equal(view.helped, !!(bits & (1 | 64))); // Beacon accepts neutral family help.
  assert.equal(P.renPending(state), entered && !done);
  assert.equal(view.signal, entered && !!(bits & 2));
  assert.equal(view.answered, answered);
  assert.equal(view.rescued, answered && !!(bits & 32));
}

const extended = P.extend([{name:'Low Tide', numeral:'VIII', art:'tide', sceneArt:'tide'}]);
assert.equal(extended.renPending(extended.normalize(tide)), true);
const later = extended.finish(extended.ren(tide, rescue), 7);
assert.deepEqual(extended.world(later, 8), {...P.world(tide, 5), ...rescue});
assert.deepEqual(P.normalize(later), P.ren(tide, rescue));
console.log('Phase VIII projections, shortcuts, Ren, save bounds, legacy replays and resets passed.');
