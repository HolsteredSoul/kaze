'use strict';

const assert = require('node:assert/strict');
require('../src/tides.js');
require('../src/game.js');
const { KazeGame } = globalThis;
const dt = 1 / 120;

// Use only ordinary move/jump controls. Every press comes from a visible
// feature of the course: ledge, second row of motes, crystal or plume.
function cues(level, high) {
  const jumps = [];
  const {platforms, pickups, springs, vents} = level;
  for (let i = 0; i < platforms.length - 1; i++) {
    const deck = platforms[i], next = platforms[i + 1];
    const edge = deck.baseX + deck.w, gap = next.baseX - edge;
    const fork = platforms[i + 2]?.baseX < next.baseX;
    if (fork) {
      if (high) jumps.push(edge - 48, next.baseX + next.w - 56);
      else jumps.push(edge - 117);
      i++;
      continue;
    }
    const secret = high && pickups.some(c => c.kind === 'seal' && c.x > edge && c.x <= edge + 334);
    if (springs.some(s => s.x === edge - 55)) {
      if (secret) jumps.push(edge + 103);
      continue;
    }
    jumps.push(edge - 48);
    if (gap > 300 || secret) jumps.push(edge + 97);
    for (const c of pickups) {
      if (c.kind === 'crystal' && c.x > edge && c.x < next.baseX) jumps.push(c.x + 57);
    }
  }
  for (const v of vents) if (v.h < 150) jumps.push(v.x - 147);
  return jumps.sort((a, b) => a - b);
}

function drive(stage, high, onTick) {
  const g = new KazeGame(stage), frames = [];
  const jumps = cues(g.level, high);
  const tall = g.level.vents.filter(v => v.h > 150);
  let next = 0, until = 0, jet = 0;
  for (let tick = 0; tick < 13000 && !g.done && !g.dead; tick++) {
    if (onTick) onTick(g);
    const x = g.player.x;
    if (x >= jumps[next]) {
      until = tick + 28;
      next++;
    }
    let move = 1;
    if (tall[jet] && x >= tall[jet].x - 118) {
      const t = (g.time + tall[jet].phase) % 2.8;
      if (t > .12 && t < 1.6) move = 0;
      else jet++;
    }
    // Read each kite's warning and strike on separate, spaced presses.
    const frame = {move, jump: tick < until, attack:!!g.blade.target && g.time - g.blade.cut > .34};
    g.step(dt, frame);
    frames.push(frame);
  }
  return {game: g, frames};
}

function inputs(stage, high = true) {
  const {game: g, frames} = drive(stage, high);
  assert.ok(g.done && !g.deaths, 'Stalled in chapter ' + (stage + 1) + ' at x=' + Math.round(g.player.x));
  return frames;
}

function checkRun(stage, high) {
  const events = [];
  const g = new KazeGame(stage, type => events.push(type));
  const frames = inputs(stage, high);
  for (const command of frames) g.step(dt, command);
  assert.ok(g.done && g.deaths === 0);
  assert.equal(g.motes, g.level.motes);
  assert.equal(g.bestStreak, g.motes);
  assert.equal(g.seals, high ? 3 : 0);
  assert.equal(events.at(-1), 'goal');
  assert.ok(g.level.checkpoints.every(c => c.active));
  if (stage === 4) assert.equal(events.filter(e => e === 'bell').length, 5);
  if (stage === 5) assert.ok(events.includes('vent') && frames.some(f => !f.move));
  if (stage === 6) {
    assert.equal(g.stars, 3);
    assert.equal(events.filter(e => e === 'ring').length, 3);
    assert.equal(events.filter(e => e === 'nova').length, 1);
  }
  console.log('Chapter', stage + 1, g.time.toFixed(3) + 's,', g.motes, 'motes,', g.seals, 'seals, 0 deaths');
}

function checkRecovery(stage) {
  const lost = new KazeGame(stage);
  for (let i = 0; i < 240 && !lost.dead; i++) lost.step(dt, {move: 1});
  expectRetry(lost);

  // A manual retry at every lantern changes the timing of all later
  // moving decks and jets. The same cues still give a full collection.
  let retries = 0;
  const run = drive(stage, true, g => {
    if (g.checkpoint !== g.level.checkpoints[retries]) return;
    g.respawn();
    retries++;
    for (let i = 0; i < 17 * retries; i++) g.step(dt, {});
  });
  assert.ok(run.game.done && retries === run.game.level.checkpoints.length);
  assert.equal(run.game.deaths, retries);
  assert.equal(run.game.motes, run.game.level.motes);
  assert.equal(run.game.seals, 3);
}

// Exercise the three mechanics through player controls alone.
function reach(stage, condition) {
  const g = new KazeGame(stage);
  for (const command of inputs(stage)) {
    g.step(dt, command);
    if (condition(g)) return g;
  }
  throw Error('Replay missed a feature in chapter ' + (stage + 1));
}

function expectRetry(g) {
  assert.ok(g.dead);
  for (let i = 0; i < 32 && g.dead; i++) g.step(dt, {});
  assert.ok(!g.dead && g.player.grounded);
  assert.equal(g.player.x, g.checkpoint.x);
  assert.equal(g.player.y, g.checkpoint.y);
  assert.equal(g.deaths, 1);
}

function checkMechanics() {
  for (const kind of ['tide', 'lift']) {
    const g = reach(4, g => g.standing?.kind === kind);
    const deck = g.standing, y = deck.y;
    for (let i = 0; i < 90; i++) {
      g.step(dt, {});
      assert.equal(g.player.y, deck.y);
    }
    assert.ok(Math.abs(deck.y - y) > 5);
    if (kind === 'lift') {
      assert.equal(deck.y, deck.baseY - deck.dy);
      g.respawn();
      assert.equal(deck.y, deck.baseY);
    }
  }

  // Stop over the jet during its lull. It must warn, fire and reset us.
  const forge = reach(5, g => g.player.x >= g.level.vents[1].x - 15);
  const jet = forge.level.vents[1];
  let warned = false;
  for (let i = 0; i < 360 && !forge.dead; i++) {
    forge.step(dt, {});
    if (jet.warn > .9) {
      assert.equal(jet.height, 0);
      warned = true;
    }
  }
  assert.ok(warned && jet.height > 0);
  expectRetry(forge);

  // Jump through the first ring without the wind. It remains unlit.
  const miss = reach(6, g => g.player.x >= g.level.rings[0].x - 266);
  for (let i = 0; i < 180 && !miss.dead; i++) miss.step(dt, {move: 1, jump: true});
  assert.equal(miss.stars, 0);
  assert.ok(miss.level.platforms.every(s => !s.ring || !s.active));
  expectRetry(miss);
  const lit = reach(6, g => g.stars === 1);
  lit.respawn();
  assert.equal(lit.stars, 1);
  assert.deepEqual(lit.level.platforms.filter(s => s.ring).map(s => s.active), [true, false, false]);
}

if (require.main === module) {
  for (const stage of [4, 5, 6]) {
    checkRun(stage, true);
    checkRun(stage, false);
    checkRecovery(stage);
  }
  checkMechanics();
  const saves = [4, 5, 6].reduce((n, i) => n + new KazeGame(i).level.checkpoints.length, 0);
  console.log('All', saves, 'checkpoint retries, misses, tides, lifts, vents and stellar bridges passed.');
}

module.exports = {inputs};
