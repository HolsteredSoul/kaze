'use strict';
const assert = require('node:assert/strict');
require('../src/wind.js');
require('../src/routefx.js');
require('../src/game.js');
const {KazeGame, KazeWind} = globalThis;
const dt = 1 / 120;

// Use movement and jump. Take the upper shelves for the seals, or jump early
// to stay on the lower pier. Refill on every crystal in the long flights.
function cues(level, high) {
  const {platforms, springs, pickups, spikes} = level;
  const presses = [];
  for (let i = 0; i < platforms.length - 1; i++) {
    const edge = platforms[i].baseX + platforms[i].w;
    const next = platforms[i + 1].baseX;
    if (platforms[i + 3]?.baseX < next) {
      if (high) presses.push(edge - 48, edge + 288, edge + 647);
      else presses.push(edge - 124);
      i += 2;
      continue;
    }
    const seal = high && pickups.some(c => c.kind === 'seal' && c.x > edge && c.x <= edge + 340);
    const thorns = spikes.some(s => s.x === edge - 91);
    if (thorns) presses.push(edge - 154);
    else if (!springs.some(s => s.x === edge - 55)) presses.push(edge - 48);
    if (next - edge > 300 || platforms[i].longStep || seal) presses.push(edge + 97);
    for (const c of pickups) {
      if (c.kind === 'crystal' && c.x > edge && c.x < next) presses.push(c.x + 49);
    }
  }
  for (const s of spikes) {
    if (!platforms.some(p => s.x === p.baseX + p.w - 91)) presses.push(s.x + s.w / 2 - 147);
  }
  return presses.sort((a, b) => a - b);
}

function run(g, high = true, stop, presses = cues(g.level, high).filter(x => x >= g.player.x)) {
  let n = 0, until = 0;
  const lanes = g.level.squalls.filter(s => s.x > g.player.x);
  const frames = [];
  for (let tick = 0; tick < 14000 && !g.done && !g.dead; tick++) {
    if (g.player.x >= presses[n]) {
      until = tick + 23;
      n++;
    }
    let move = 1;
    if (lanes.length && g.player.x >= lanes[0].x - 145) {
      if (KazeWind.windowLeft(lanes[0], g.time) >= .86) lanes.shift();
      else move = 0;
    }
    const frame = {move, jump:tick < until, attack:!!g.blade.target && g.time - g.blade.cut > .34};
    g.step(dt, frame);
    frames.push(frame);
    if (stop?.()) break;
  }
  return frames;
}

function inputs(stage, high = true) {
  const g = new KazeGame(stage);
  const frames = run(g, high);
  assert.ok(g.done && !g.deaths, 'Stalled at ' + [stage, g.player.x, g.player.y]);
  return frames;
}
module.exports = {inputs};

function campaign(stage, effects) {
  const events = [];
  const g = new KazeGame(stage, (type, x, y, value) => events.push({type, x, y, value}), effects);
  return {g, count:type => events.filter(e => e.type === type).map(e => e.value)};
}

function song({g, count}, notes) {
  assert.equal(KazeWind.progress(g), notes);
  assert.deepEqual(count('reed'), Array.from({length:notes}, (_, i) => i + 1));
  assert.deepEqual(count('song'), notes === g.level.reeds.length ? [notes] : []);
  g.level.reeds.forEach((r, i) => {
    assert.equal(r.lit, i < notes);
    assert.equal(r.at >= 0, r.lit);
    assert.ok(g.level.threads.some(item => item.reed === r));
  });
}

function complete(run, deaths = 0, high = true) {
  const {g} = run;
  assert.ok(g.done && !g.dead, 'Stopped at ' + [g.stage, g.player.x, g.player.y]);
  assert.equal(g.deaths, deaths);
  assert.equal(g.seals, high ? 3 : 0);
  if (high) assert.equal(g.motes, g.level.motes);
  song(run, g.level.reeds.length);
}

function replay(stage, high) {
  const result = campaign(stage), {g, count} = result;
  const frames = inputs(stage, high);
  const {reeds, threads} = g.level;
  assert.ok(threads.every(item => !item.active));
  assert.equal(reeds.length, stage - 3);
  if (stage === 7) assert.match(KazeWind.hint(g), /jump at the edge/i);
  for (const input of frames) {
    const note = reeds[g.song];
    if (note && note.x - g.player.x < 120 && note.x > g.player.x + 85) {
      const msg = KazeWind.hint(g);
      assert.match(msg, /dash|crystal/i);
      if (note.fromSpring) assert.match(msg, /updraft/i);
      if (stage === 7 && !g.song) assert.match(msg, /jump again in midair/i);
    }
    g.step(dt, input);
    if (note && note.lit) {
      assert.ok(threads.filter(item => item.reed === note).every(item => item.active));
      assert.equal(note.at, g.time);
    }
  }
  complete(result, 0, high);
  assert.equal(count('checkpoint').length, g.level.checkpoints.length);
  assert.equal(count('missReed').length, 0);
  if (high) assert.equal(g.bestStreak, g.level.motes);
  return g;
}

function retry(result, notes) {
  const {g, count} = result;
  const lantern = g.checkpoint;
  if (g.dead) {
    for (let i = 0; g.dead && i < 35; i++) g.step(dt, {});
  } else g.respawn();
  assert.ok(!g.dead && g.standing && g.player.canDash);
  assert.equal(g.player.x, lantern.x);
  assert.equal(g.player.y, lantern.y);
  assert.equal(count('respawn').length, 1);
  assert.ok(g.level.threads.every(t => t.active === t.reed.lit));
  song(result, notes);
  run(g);
  complete(result, 1);
}

function miss(stage, index) {
  const result = campaign(stage), {g, count} = result;
  const r = g.level.reeds[index];
  // Omit precisely the midair press for this note. Never change a pose,
  // a platform or the simulation clock to put Kaze behind a closed gate.
  const presses = cues(g.level, true);
  const dash = presses.findIndex(x => Math.abs(x - r.x + 100) < 8);
  assert.ok(dash >= 0);
  presses.splice(dash, 1);
  run(g, true, null, presses);
  assert.ok(g.dead && !g.done);
  assert.deepEqual(count('missReed'), [index + 1]);
  assert.deepEqual(count('death'), [1]);
  assert.ok(g.checkpoint.x < r.x && r.x - g.checkpoint.x < 1300);
  assert.ok(!g.level.checkpoints.some(c => c.x > r.x && c.active));
  retry(result, index);
}

function reverse() {
  const result = campaign(7), {g} = result;
  const r = g.level.reeds[0];
  const approach = cues(g.level, true).filter(x => x < r.x - 170);
  run(g, true, () => g.player.x > r.x - 35, approach);
  g.step(dt, {move:-1, jump:true});
  assert.ok(g.player.dashing && g.player.vx < 0);
  song(result, 0);
  retry(result, 0);
}

function lateDash() {
  const result = campaign(9), {g} = result;
  const r = g.level.reeds.at(-3), next = g.level.reeds.at(-2);
  const approach = cues(g.level, true).filter(x => x < r.x - 180);
  approach.push(r.x - 20);
  run(g, true, () => g.player.x > next.x - next.r - 24, approach);
  assert.ok(!g.dead && r.lit && !next.lit);
  song(result, g.level.reeds.length - 2);
  retry(result, g.level.reeds.length - 2);
}

function detour(stage, route) {
  const result = campaign(stage, {route, strength:1}), {g, count} = result;
  const presses = cues(g.level, true);
  // Keep the full high line but add a single midair press above a short
  // gap. Each discipline asks for the extra wind burst in a different spot.
  const index = (route === 'beacon' ? [9,14,11] : [25,0,1])[stage - 7];
  const pier = g.level.platforms[index];
  presses.push(pier.baseX + pier.w + 97);
  run(g, true, null, presses.sort((a,b) => a-b));
  complete(result);
  const {path} = g;
  assert.deepEqual(path.sites.filter(site => !site.done), []);
  assert.equal(path.count, path.total);
  assert.equal(count(route === 'beacon' ? 'rescue' : 'gale').length, path.total);
  assert.equal(g.bestStreak, g.level.motes);
  // The plain high line still wins but leaves the bonus site untouched.
  const base = new KazeGame(stage, undefined, {route, strength:1});
  run(base);
  assert.ok(base.done && !base.deaths);
  assert.equal(base.path.count, base.path.total - 1);
}

function hitSquall(stage, index) {
  const result = campaign(stage), {g} = result;
  const lane = g.level.squalls[index];
  run(g, true, () => g.player.x >= lane.x - 150);
  assert.ok(!g.dead && g.player.grounded);
  assert.match(KazeWind.hint(g), /brake/i);
  // Wait for the lane to open, then deliberately run on the red X.
  const left = () => KazeWind.windowLeft(lane, g.time);
  for (let i = 0; i < 400 && left() < .8; i++) g.step(dt, {});
  assert.ok(left() >= .8);
  for (let i = 0; i < 200 && left() > 0; i++) g.step(dt, {});
  assert.ok(left() <= 0 && !g.dead);
  for (let i = 0; i < 90 && !g.dead; i++) g.step(dt, {move:1});
  assert.ok(g.dead && Math.abs(g.player.x - lane.x) < lane.w/2);
  retry(result, g.song);
}

if (require.main === module) {
  reverse();
  lateDash();
  for (const stage of [7, 8, 9]) {
    detour(stage, 'beacon');
    detour(stage, 'gale');
    const g = replay(stage, true);
    replay(stage, false);
    const {reeds, checkpoints} = g.level;
    assert.equal(g.level.squalls.length, stage - 4);
    for (let i = 0; i < g.level.squalls.length; i++) hitSquall(stage, i);
    for (let i = 0; i < reeds.length; i++) {
      miss(stage, i);
      const hit = campaign(stage);
      run(hit.g, true, () => hit.g.song > i);
      retry(hit, i + 1);
    }
    for (let i = 0; i < checkpoints.length; i++) {
      const cp = campaign(stage);
      run(cp.g, true, () => cp.g.level.checkpoints[i].active);
      assert.equal(cp.g.checkpoint, cp.g.level.checkpoints[i]);
      retry(cp, cp.g.song);
    }
    const fresh = campaign(stage);
    song(fresh, 0);
    assert.ok(fresh.g.level.threads.every(t => !t.active));
    assert.ok(fresh.g.level.checkpoints.every(c => !c.active));
    console.log(KazeWind.names[stage - 7], g.time.toFixed(2) + 's,', g.motes, 'motes, 3 seals,',
      reeds.length, 'reeds, both routes and', checkpoints.length, 'lantern retries passed');
  }
}
