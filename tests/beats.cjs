'use strict';

const assert = require('node:assert/strict');
const crossing = require('./crossing.cjs');
const {control} = require('./ren.cjs');
require('../src/beats.js');
const {KazeBeats, KazeGame, KazeRen} = globalThis;
const dt = 1 / 120;

// Read what the canvas actually receives. No test clock in the cue system.
function cue(g, controls) {
  const text = [];
  let depth = 0;
  const ctx = {
    save() { depth++; }, restore() { depth--; },
    translate() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, fillRect() {},
    measureText(s) { return {width: s.length * 13}; },
    fillText(s, x, y, width = 1) {
      assert.ok(width > 0 && Number.isFinite(x + y));
      assert.doesNotMatch(s, /undefined|null|NaN/);
      text.push(s);
    }
  };
  KazeBeats.hud(ctx, g, controls);
  assert.equal(depth, 0);
  assert.ok(text.length <= 2);
  return text.join(' ');
}

for (const stage of [0, 1, 2, 5, 6]) assert.equal(cue({stage}), '');

for (const [stage, sash, aid, helped, entry, follow] of [
  [3, 'neutral', 'neutral', false, /lamp/, /each step/],
  [3, 'gale', 'beacon', false, /pennant/, /bells/],
  [3, 'beacon', 'gale', false, /wick/, /vents/],
  [3, 'gale', 'gale', false, /gates/, /shutters/],
  [4, 'neutral', 'neutral', false, /buoys/],
  [4, 'gale', 'beacon', true, /boats/],
  [4, 'beacon', 'gale', true, /mist/]
]) {
  const world = {sash, aid, helped}, g = new KazeGame(stage, undefined, {world});
  const cues = new Set();
  let preview = 0;
  for (const command of crossing.inputs(stage, world)) {
    const text = cue(g);
    if (g.boss?.arena || g.player.x > 6000) assert.equal(text, '');
    if (stage === 3 && !g.seals && text.includes('Jump early')) preview += dt;
    if (text) cues.add(text);
    g.step(dt, command);
  }
  assert.ok(g.done && !g.deaths);
  assert.equal(cue(g), '');
  const lines = [...cues].join('\n');
  assert.match(lines, entry);
  if (stage === 3) {
    assert.ok(preview > 1.5);
    assert.match(lines, follow);
    assert.match(lines, aid === 'gale' ? /dragon can see/ : /families are safe/);
  } else {
    assert.match(lines, /One bell.*blue ribbons/);
    assert.match(lines, /bells carry/);
  }
}

// A retry keeps the first chime but puts Kaze back before the fork.
for (const stage of [3, 4]) {
  const world = {aid:'gale', sash:'beacon', helped:true};
  const run = new KazeGame(stage, undefined, {world});
  for (const cmd of crossing.inputs(stage, world)) {
    run.step(dt, cmd);
    if (run.crossing.progress) break;
  }
  run.respawn();
  assert.equal(run.crossing.progress, 1);
  assert.match(cue(run), stage === 3 ? /wick/ : /mist/);
  const normal = new KazeGame(stage, undefined, {world});
  const path = stage === 3 ? require('./dragon.cjs').inputs() : require('./tides.cjs').inputs(4);
  for (const cmd of path) {
    normal.step(dt, cmd);
    assert.doesNotMatch(cue(normal), /dragon can see|bells carry/);
  }
}

function sail(world, rescue) {
  const g = new KazeRen(world), lines = new Set();
  for (let n = 0; n < 90 * 120 && g.phase === 'sail'; n++) {
    const text = cue(g, {action:'Space'});
    if (text) lines.add(text);
    if (g.next?.kind === 'boat' && Math.abs(g.x - g.boat.x) > g.boat.r)
      assert.doesNotMatch(text, /in tow/);
    g.step(dt, control(g, rescue));
  }
  assert.equal(g.phase, 'knock');
  const log = [...lines].join('\n');
  assert.match(log, /Steer Ren/);
  assert.match(log, /Hold Space.*sail/);
  assert.equal(log.includes('Kaze’s bells'), !!world.signal);
  assert.equal(log.includes('in tow'), rescue);
  assert.equal(log.includes('line holds'), rescue);
  assert.match(log, world.aid === 'gale' ? /Kaze’s wind/ : /Kaze’s light/);
  return g;
}

const g = sail({aid:'gale', signal:true}, true);
sail({aid:'beacon'}, false);
// The bell and both rail impacts have clear space. Prompt only on a wait,
// updating in place if a controller was changed or the button is held.
function wait(seconds, jump = false) {
  for (let i = 0; i < seconds * 120; i++) g.step(dt, {jump});
}
assert.equal(cue(g), '');
wait(1);
for (const action of ['Space', 'A', '1', 'Knock'])
  assert.ok(cue(g, {action}).includes(action + ' twice'));
g.step(dt, {jump:true});
wait(.5, true);
assert.equal(cue(g), '');
wait(.6, true);
assert.match(cue(g, {action:'A'}), /Release A/);
g.step(dt, {});
assert.match(cue(g, {action:'1'}), /Tap 1.*more/);
g.step(dt, {jump:true});
assert.ok(g.answered);
assert.equal(cue(g), '');
wait(1.5);
assert.equal(cue(g), '');

// The warning follows the active input. Each hit and the first full
// second back on the approach identify what Ren needs to retry.
const storm = new KazeRen();
storm.step(dt, {jump:true});
for (const action of ['Space', 'Sail', 'A', '1'])
  assert.match(cue(storm, {action}), new RegExp('Release ' + action + '.*lamps'));
while (!storm.hit && storm.time < 8) storm.step(dt);
assert.match(cue(storm), /Reef retry.*lamps/);
for (let i = 0; i < 156; i++) storm.step(dt);
assert.match(cue(storm), /Reef retry.*lamps/);
for (let i = 0; i < 48; i++) storm.step(dt);
assert.match(cue(storm), /Right.*lamps/);
while (storm.next?.kind !== 'squall' && storm.time < 20) storm.step(dt, control(storm));
while (storm.ahead > 2 && storm.time < 20) storm.step(dt);
for (const action of ['Space', 'Sail', 'A', '1'])
  assert.match(cue(storm, {action}), new RegExp('Hold ' + action + '.*wave'));
while (!storm.hit && storm.time < 24) storm.step(dt);
assert.match(cue(storm), /Wave retry.*Hold Space/);
for (let i = 0; i < 156; i++) storm.step(dt);
assert.match(cue(storm, {action:'Sail'}), /Wave retry.*Hold Sail/);
console.log('Seven crossings, both rescue paths, input labels and quiet rail impacts passed.');
