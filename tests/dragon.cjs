'use strict';

const assert = require('node:assert/strict');
require('../src/game.js');
require('../src/encounter.js');
const { KazeGame, KazeEncounter } = globalThis;
const dt = 1 / 120;

function inputs(lower = false) {
  const g = new KazeGame(3);
  const { platforms } = g.level;
  const leaps = [], frames = [];
  for (let i = 1; i < platforms.length; i++) {
    const end = platforms[i - 1].x + platforms[i - 1].w;
    const gap = platforms[i].x - end;
    if (!lower && end === g.level.launch) {
      leaps.push(end - 48, end + 97, end + 347, end + 597, end + 847);
      break;
    }
    if (gap <= 0) continue; // Run straight into the banners to ascend.
    leaps.push(end - 48);
    if (gap > 300) leaps.push(end + 97);
  }
  let next = 0, heldUntil = 0;
  for (let t = 0; t < 12000 && !g.done && !g.dead; t++) {
    if (g.player.x >= leaps[next]) {
      heldUntil = t + 28;
      next++;
    }
    let jump = t < heldUntil, attack = false;
    const { arena, phase } = g.boss;
    if (arena) {
      jump = (phase >= 1.78 && phase < 2.06) || (arena.i === 2 && phase >= 2.98 && phase < 3.26);
      // Let an early swing glance off the shield. Cut once per binding
      // segment, waiting to finish the last until its second flame passes.
      const swing = at => phase >= at && phase < at + .07;
      attack = (arena.i === 0 && swing(.9)) || swing(2.43) ||
        (arena.i >= 1 && swing(2.88)) || (arena.i === 2 && swing(3.52));
    }
    // The final bolt marks the tether. Brake outside its light.
    const frame = {move: arena?.i === 2 && phase > .76 && phase < 1.48 ? 0 : 1, jump, attack};
    g.step(dt, frame);
    frames.push(frame);
  }
  assert.ok(g.done && g.deaths === 0, 'Dragon route stalled at x=' + Math.round(g.player.x));
  return frames;
}

function checkVictory(frames) {
  const events = [], g = new KazeGame(3, (type, x, y, value) => {
    events.push({type, value, time: g.time});
  });
  const values = kind => events.filter(e => e.type === kind).map(e => e.value);
  const walls = new Set();
  assert.ok(!KazeEncounter.goalReady(g));
  for (const frame of frames) {
    g.step(dt, frame);
    if (g.player.wall) walls.add(g.boss.wall.x);
  }
  assert.equal(g.deaths, 0);
  assert.equal(g.seals, 3);
  assert.equal(g.motes, 92);
  assert.equal(g.motes, g.level.motes);
  assert.ok(g.level.checkpoints.every(c => c.active));
  assert.equal(walls.size, 3);
  assert.ok(frames.every(f => !f.dash));
  const flight = events.filter(e => e.type === 'dash' || e.type === 'crystal').slice(-7);
  assert.deepEqual(flight.map(e => e.type),
    ['dash', 'crystal', 'dash', 'crystal', 'dash', 'crystal', 'dash']);
  assert.equal(values('block').length, 1);
  assert.deepEqual(values('flame'), [0, 0, 0, 1]);
  assert.deepEqual(values('chip'), [1, 2, 1]);
  assert.deepEqual(values('strike'), [1, 2, 3]);
  assert.equal(values('freedom').length, 1);
  assert.ok(g.boss.free >= g.boss.freedomAt);
  assert.ok(g.done && KazeEncounter.goalReady(g));
  assert.equal(events.at(-1).type, 'goal');
  console.log('Dragon', g.time.toFixed(3) + 's,', g.motes, 'motes, 3 wall runs, 3 bindings, 0 deaths');
}

function playUntil(frames, reached) {
  const g = new KazeGame(3);
  for (const frame of frames) {
    g.step(dt, frame);
    if (reached(g)) return g;
  }
  assert.fail('Dragon test did not reach its starting point');
}

function checkDeath(g) {
  const {checkpoint, seals, motes} = g;
  for (let i = 0; i < 900 && !g.dead; i++) g.step(dt, {});
  assert.ok(g.dead);
  for (let i = 0; i < 45 && g.dead; i++) g.step(dt, {});
  assert.ok(!g.dead && g.player.grounded);
  assert.equal(g.deaths, 1);
  assert.equal(g.player.x, checkpoint.x);
  assert.equal(g.player.y, checkpoint.y);
  assert.equal(g.seals, seals);
  assert.equal(g.motes, motes);
  assert.equal(g.boss.arena, null);
  assert.equal(g.boss.waves.length + g.boss.shots.length, 0);
}

function checkWallEntry(frames) {
  for (let i = 0; i < 3; i++) {
    for (const backSteps of [27, 30]) {
      const g = playUntil(frames, game => game.player.x >= game.level.walls[i].x - 38);
      const wall = g.level.walls[i];
      let climbs = 0;
      g.onEvent = type => { if (type === 'wall') climbs++; };

      // Release just before contact. Coasting must stop at the banner,
      // so resuming the run still reaches the upper deck.
      for (let k = 0; k < 20; k++) g.step(dt, {});
      assert.equal(climbs, 0);
      assert.ok(g.player.grounded && g.player.x <= wall.x - 28);
      for (let k = 0; k < 100 && g.player.y !== wall.top; k++) g.step(dt, {move: 1});
      assert.equal(climbs, 1);
      assert.ok(g.player.grounded && g.player.y === wall.top);

      // Drop just inside or just outside the banner, then jump back onto
      // the roof. Neither approach should snap into another climb.
      for (let k = 0; k < backSteps; k++) g.step(dt, {move: -1});
      for (let k = 0; k < 11; k++) g.step(dt, {});
      assert.ok(!g.player.grounded && g.player.y > wall.top);
      assert.equal(g.player.x > wall.x - 28, backSteps === 27);
      for (let k = 0; k < 120; k++) g.step(dt, {move: k < 30 ? 1 : 0, jump: k < 30});
      assert.equal(climbs, 1);
      assert.ok(g.player.grounded && g.player.y === wall.top);
    }
  }
}

function checkBarrier(frames) {
  const g = playUntil(frames, game => game.boss.arena?.i === 0);
  const edge = g.boss.arena.x + 588;
  let blocks = 0, flames = 0;
  g.onEvent = type => {
    if (type === 'block') blocks++;
    if (type === 'flame') flames++;
  };
  // Keep pressing right through two attack cycles. A held button cannot
  // spam cuts, and merely avoiding every wave never unlocks the exit.
  for (let i = 0; i < 1200; i++) {
    const q = g.boss.phase;
    g.step(dt, {move: 1, jump: q >= 1.78 && q < 2.06, attack: true});
    assert.ok(!g.dead && g.player.x <= edge);
  }
  assert.equal(blocks, 1);
  assert.equal(flames, 2);
  assert.equal(g.seals, 0);
  assert.equal(g.boss.health, 1);
  assert.ok(!KazeEncounter.goalReady(g));
  checkDeath(g);
}

function checkFinale(frames) {
  const g = new KazeGame(3);
  const lower = new Set();
  for (const frame of inputs(true)) {
    g.step(dt, frame);
    if (g.standing && g.standing.x > g.level.launch && g.player.y > 400) lower.add(g.standing);
  }
  assert.equal(lower.size, 2);
  assert.ok(g.done && !g.deaths && g.motes === 86);

  // Missing the first refill lands on the first balcony. A manual retry
  // from there returns to the launch lantern with the dragon still free.
  const missed = playUntil(frames, game => game.player.x > game.level.launch + 145);
  for (let i = 0; i < 150 && !missed.player.grounded; i++) missed.step(dt, {move: 1});
  assert.ok(missed.player.grounded && missed.player.y === 565);
  missed.respawn();
  assert.equal(missed.player.x, missed.level.checkpoints.at(-1).x);
  assert.ok(missed.seals === 3 && KazeEncounter.goalReady(missed));
  assert.ok(missed.level.pickups.every(c => c.kind !== 'crystal' || c.active));
}

function checkRecovery(frames) {
  const roof = playUntil(frames, game => game.standing?.kind === 'roof');
  const tile = roof.standing;
  for (let i = 0; i < 140 && tile.active; i++) roof.step(dt, {});
  assert.ok(!tile.active && !roof.player.grounded);
  checkDeath(roof);
  assert.ok(tile.active && !tile.shake);

  // Let the second crest hit. The first two completed bindings survive
  // the retry, but the last fight must restart with all three segments.
  const g = playUntil(frames, game => game.boss.secondWave);
  assert.equal(g.seals, 2);
  assert.equal(g.boss.health, 2);
  checkDeath(g);
  for (let i = 0; i < 20 && !g.boss.arena; i++) g.step(dt, {move: 1});
  assert.equal(g.boss.arena.i, 2);
  assert.equal(g.boss.health, 3);
  assert.ok(!g.boss.open && !g.boss.firstWave && !g.boss.secondWave);
}

if (require.main === module) {
  const frames = inputs();
  checkVictory(frames);
  checkWallEntry(frames);
  checkBarrier(frames);
  checkRecovery(frames);
  checkFinale(frames);
  console.log('Wall, ward, flame, roof, freedom, crystal chain and recovery checks passed.');
}

module.exports = { inputs };
