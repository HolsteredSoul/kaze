'use strict';

const assert = require('node:assert/strict');
const mountain = require('./route.cjs');
const dragon = require('./counter.cjs');
const tides = require('./tides.cjs');
require('../src/equipment.js');
const {KazeGame, KazeEquipment: gear} = globalThis;

const titles = ['Apprentice courier', 'Wind courier', 'Sky courier', 'Sun courier', 'Master courier'];
for (let total = 0; total <= 22; total++) {
  const earned = [3, 6, 12, 21].filter(n => n <= total).length;
  const html = gear.summary(total);
  assert.equal(gear.rank(total), titles[earned]);
  assert.deepEqual([...html.matchAll(/<b>([^<]+)<\/b>/g)].map(m => m[1]),
    ['Seal compass', 'Lookout', 'Sun paper', 'Master courier']);
  assert.deepEqual([...html.matchAll(/(\d+) seals<\/span>/g)].map(m => +m[1]), [3, 6, 12, 21]);
  assert.equal(html.split('class="earned"').length - 1, earned);
  assert.equal(html.split('#i-lock').length - 1, 4 - earned);
}
assert.equal(gear.summary('<img src=x>'), gear.summary(0));

// Observe HUD mutations without a browser, including redundant writes.
let hidden = true, text = '', warning = false, writes = 0;
const el = {
  get hidden() { return hidden; }, set hidden(v) { writes++; hidden = v; },
  get textContent() { return text; }, set textContent(v) { writes++; text = v; },
  classList: {toggle(name, on) { assert.equal(name, 'warning'); writes++; warning = on; }}
};
function expectCue(game, total, expected, danger = false) {
  gear.update(game, total, el);
  assert.equal(hidden, !expected);
  assert.equal(text, expected);
  assert.equal(warning, danger);
  const count = writes;
  gear.update(game, total, el);
  assert.equal(writes, count, 'Unchanged cue rewrote the HUD');
}

const g = new KazeGame(0);
const p = g.player, seal = g.level.pickups.find(c => c.kind === 'seal');
expectCue(g, 21, '');
p.x = seal.x - 200;
p.y = seal.y + 232;
expectCue(g, 2, '');
expectCue(g, 3, '↗  Wind seal');
p.x = seal.x;
expectCue(g, 3, '↑  Wind seal');
p.y = seal.y + 32;
p.x += 120;
expectCue(g, 3, '←  Wind seal');
g.level.pickups.push({...seal, x: p.x + 80});
expectCue(g, 3, '→  Wind seal');
g.level.pickups.pop();

const spike = {x: p.x + 240, y: p.y, w: 84, h: 32};
g.level.spikes.push(spike);
expectCue(g, 5, '←  Wind seal');
expectCue(g, 6, 'Spikes', true);
p.facing = -1;
expectCue(g, 6, '←  Wind seal');
p.x = spike.x + spike.w + 10;
expectCue(g, 6, 'Spikes', true);
p.x = seal.x;
g.collect();
assert.equal(g.seals, 1);
expectCue(g, 6, '');
g.respawn();
assert.equal(seal.active, false);

// A cold vent is still a risk. Its center lies outside the warning range.
const forge = new KazeGame(5);
const vent = forge.level.vents[0];
forge.player.x = vent.x - 410;
expectCue(forge, 6, 'Fire vent', true);
forge.dead = true;
expectCue(forge, 6, '');

// The shortcut to Bellwater's first seal starts on a collapsing platform.
const sea = new KazeGame(4);
const tile = sea.level.platforms.find(s => s.kind === 'falling');
sea.player.x = tile.x - 100;
expectCue(sea, 6, 'Fragile tiles', true);
sea.player.x += 180;
sea.player.y = tile.y;
sea.standing = tile;
sea.step(1/120, {});
expectCue(sea, 6, 'Fragile tiles', true);
sea.step(1/120, {jump: true});
expectCue(sea, 6, '↗  Wind seal');
tile.active = false;
sea.player.x = tile.x - 100;
expectCue(sea, 6, '→  Wind seal');

// Replay every authored high route with the HUD running on every tick.
for (let stage = 0; stage < 7; stage++) {
  const route = stage < 3 ? mountain.inputs(stage) : stage === 3 ? dragon.inputs() : tides.inputs(stage);
  const game = new KazeGame(stage), seen = new Set();
  for (const frame of route) {
    game.step(1/120, frame);
    gear.update(game, 21, el);
    if (!hidden) seen.add(text);
  }
  assert.ok(game.done && !game.deaths && game.seals === 3 && game.motes === game.level.motes);
  assert.ok(hidden);
  assert.equal([...seen].some(c => c.includes('Wind seal')), stage !== 3);
  assert.equal(seen.has('Spikes'), stage < 3);
  assert.equal(seen.has('Fragile roof'), stage === 3);
  assert.equal(seen.has('Fragile tiles'), stage === 2 || stage >= 4);
  assert.equal(seen.has('Fire vent'), stage === 5);
}
console.log('Courier ranks, rewards, bearings and Lookout passed. All seven routes cleared with full collections.');
