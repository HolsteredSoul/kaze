'use strict';

const assert = require('node:assert/strict');
require('../src/paths.js');
const story = globalThis.KazePaths;
const empty = story.normalize(null);
const reload = state => story.normalize(JSON.parse(JSON.stringify(state)));
const active = (route, count = 1) => ({path:{route, count}});
const pick = (state, i, id) => story.choose(story.finish(state, i), i, id);
const save = state => Object.freeze({...state, marks:Object.freeze(state.marks), choices:Object.freeze(state.choices)});

// Old saves have chapter bests and no choices. Reject untrusted strings,
// implausible chapter marks and oversized tails in a new journey's data.
for (const raw of [undefined, 'beacon', 1, true, [1], {bests:Array(7).fill({seals:3})},
  {v:2, marks:[1], choices:['gale']}, {v:1, marks:'1', choices:'gale'},
  {v:1, marks:[-1, false, '1', 6, 999, Infinity, NaN], choices:['beacon']}]) {
  assert.deepEqual(story.normalize(raw), empty);
}
const damaged = story.normalize({v:1, marks:[15, 15, 1, 0, 0, 0, 0, 1],
  choices:['beacon', '<img>', 'gale', 'beacon'], unbounded:'a'.repeat(10000)});
assert.deepEqual(damaged, {v:1, marks:[3, 5, 1, 0, 0, 0, 0], choices:['beacon', null, null]});
assert.equal(story.pending(damaged), 2);
assert.equal(story.outcome(damaged).id, 'b--');
assert.deepEqual(reload(damaged), damaged);
assert.ok(JSON.stringify(damaged).length < 128);

const waiting = save(story.finish(null, 0));
assert.equal(story.pending(reload(waiting)), 0);
assert.deepEqual(story.choose(empty, 0, 'beacon'), empty);
for (const stage of [-1, 1.5, NaN, Infinity, '0', null, undefined, [], {}, 7]) {
  assert.deepEqual(story.finish(waiting, stage), waiting);
  assert.deepEqual(story.choose(waiting, stage, 'beacon'), waiting);
  assert.equal(story.decision(waiting, stage), null);
  assert.deepEqual(story.effects(waiting, stage), {route:'neutral', strength:0});
}
for (const bad of [0, null, 'neutral', 'g', ['gale'], '__proto__']) {
  assert.deepEqual(story.choose(waiting, 0, bad), waiting);
}
const choice = story.decision(waiting, 0);
choice.options[0].label = 'changed';
assert.notEqual(story.decision(waiting, 0).options[0].label, 'changed');
const beacon = save(story.choose(waiting, 0, 'beacon'));
assert.equal(story.pending(beacon), null);
assert.deepEqual(story.choose(beacon, 0, 'gale'), beacon);
assert.deepEqual(story.finish(beacon, 0), beacon);
assert.equal(story.decision(beacon, 0), null);
assert.equal(story.decision(story.finish(empty, 0, {bestStreak:14}), 0).prompt, choice.prompt);
assert.notEqual(story.decision(story.finish(empty, 0, {bestStreak:15}), 0).prompt, choice.prompt);

// I → IV via shortcut, then return to III and change discipline. Keep both
// feats on a replay of IV without attributing the wrong one to its new route.
const bare = story.finish(beacon, 3);
for (const path of [active('gale'), active('beacon', 0), active('beacon', '1'), active('beacon', Infinity)]) {
  assert.deepEqual(story.finish(beacon, 3, path), bare);
}
const helped = save(reload(story.finish(beacon, 3, active('beacon'))));
assert.notEqual(story.outcome(helped).summary, story.outcome(bare).summary);
assert.deepEqual(story.finish(helped, 3, active('beacon')), helped);
assert.deepEqual(story.finish(helped, 3), helped);
const after = pick(helped, 2, 'gale'), without = pick(bare, 2, 'gale');
assert.deepEqual(story.effects(after, 3), {route:'gale', strength:1});
assert.notEqual(story.outcome(after).summary, story.outcome(without).summary);
const both = reload(story.finish(after, 3, active('gale')));
const gate = reload(story.finish(without, 3, active('gale')));
assert.equal(new Set([after, without, both, gate].map(s => story.outcome(s).summary)).size, 4);
assert.equal(story.decision(story.finish(after, 4), 4).prompt, story.decision(story.finish(without, 4), 4).prompt);
assert.deepEqual(story.normalize(null), empty);

// Exercise an append-only continuation as an author would. No game assets
// or level geometry are needed to run a narrative extension in memory.
const more = [
  {name:'Low Tide', numeral:'VIII', art:'tide', sceneArt:'tide', decision:{
    title:'The missing ferry', prompt:'The little ferry was lost in fog.',
    beacon:'Light the breakwater', gale:'Lift the fog'
  }},
  {name:'The Narrows', numeral:'IX', art:'moon', sceneArt:'moon'}
];
assert.throws(() => story.extend([more[0]]), /following playable chapter/);
const linear = story.extend([{...more[1], numeral:'VIII'}]);
assert.deepEqual(linear.outcome(linear.finish(both, 7)), story.outcome(both));
assert.equal(linear.pending(linear.normalize(waiting)), 0);
const next = story.extend(more, ({route, id}) => ({
  title:route === 'beacon' ? 'Light on the bow' : 'The fog lifts',
  summary:id[0] === 'b' ? 'Ren lit the wick.' : 'Ren raised the pennant.'
}));
more[0].decision.title = 'overwritten';
assert.equal(next.chapters.length, 9);
assert.equal(story.chapters.length, 7);
assert.equal(next.chapters[7].decision.title, 'The missing ferry');
assert.equal(next.chapters[7].decision.prompt, next.decision(next.finish(null, 7), 7).prompt);
assert.ok(Object.isFrozen(next.chapters[7].decision));
const continuations = new Set();
function walk(stage, state, earned) {
  if (stage === story.chapters.length) {
    const ending = story.outcome(state);
    assert.ok(ending.title.length < 30 && ending.summary.length < 220);
    const restored = next.normalize(JSON.parse(JSON.stringify(state)));
    assert.deepEqual(story.normalize(restored), state);
    assert.equal(next.outcome(restored).id, ending.id + '-');
    assert.equal(next.pending(restored), null);
    for (let i = 0; i < stage; i++) assert.deepEqual(next.effects(restored, i), story.effects(state, i));
    const cleared = next.finish(restored, stage);
    assert.equal(next.pending(cleared), 7);
    for (const option of next.decision(cleared, stage).options) {
      const chosen = next.choose(cleared, stage, option.id);
      assert.equal(next.pending(chosen), null);
      const {route, strength} = next.effects(chosen, 8);
      assert.equal(route, option.id);
      assert.equal(strength, Math.min(3, 1 + [...ending.id].filter(c => c === route[0]).length));
      const result = next.outcome(next.finish(chosen, 8));
      assert.equal(result.id, ending.id + route[0]);
      assert.equal(result.title, route === 'beacon' ? 'Light on the bow' : 'The fog lifts');
      assert.equal(result.summary, ending.id[0] === 'b' ? 'Ren lit the wick.' : 'Ren raised the pennant.');
      continuations.add(result.id);
    }
    return;
  }
  const stats = earned ? {bestStreak:15, ...active(story.effects(state, stage).route)} : {};
  const cleared = story.finish(state, stage, stats);
  const card = story.decision(cleared, stage);
  if (!card) return walk(stage + 1, cleared, earned);
  assert.ok(card.title.length < 30 && card.prompt.length < 220);
  for (const {id, label, detail} of card.options) {
    const selected = story.choose(cleared, stage, id);
    const {strength} = story.effects(selected, stage + 1);
    assert.ok(label.length < 28 && detail.length < 130);
    assert.ok(detail.includes(id === 'beacon' ? strength + ' missed mote' : (3 + strength) + ' seconds'));
    walk(stage + 1, selected, earned);
  }
}
walk(0, empty, false);
walk(0, empty, true);
assert.equal(continuations.size, 16);
console.log('Save bounds, replays, shortcut feats, choice rewards and all 16 extended story paths passed.');
