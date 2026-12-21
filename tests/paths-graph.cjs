'use strict';

const assert = require('node:assert/strict');
require('../src/paths.js');
const paths = globalThis.KazePaths;
const chapters = [0, 1, 2, 3, 4, 5, 6];
const forks = [0, 2, 4];
const routes = ['beacon', 'gale'];
const stats = {motes: 0, seals: 0, deaths: 2, time: 90, bestStreak: 0};
const start = paths.normalize(null);
const endings = ['bbb', 'bbg', 'bgb', 'bgg', 'gbb', 'gbg', 'ggb', 'ggg'];

function restore(raw) {
  const state = paths.normalize(JSON.parse(JSON.stringify(raw)));
  assert.deepEqual(state, raw);
  return state;
}

// Model the save API, including out-of-order clears and delayed choices.
// The chapter menu only permits a subset of these orders. Repeating a clear
// or confirming a choice twice is not a progress edge.
const nodes = new Map();
const summaries = new Set();
let edges = 0, sinks = 0;

function explore(raw, cleared, picks) {
  // Reload even between a clear and its decision. Key the graph on the
  // actual save. The mask and picks are an independent oracle for each walk.
  const state = restore(raw);
  const key = JSON.stringify(state);
  const seen = nodes.get(key);
  if (seen) {
    assert.ok(seen.ways, 'Progress cycle at ' + key);
    assert.equal(seen.cleared, cleared, 'Lost a chapter clear');
    assert.equal(seen.picks, picks, 'Lost a decision');
    return seen.ways;
  }
  const node = {cleared, picks, ways: 0};
  nodes.set(key, node);
  const done = stage => Boolean(cleared & (1 << stage));
  const pending = forks.filter((stage, i) => done(stage) && picks[i] === '-');
  assert.equal(paths.pending(state), pending[0] ?? null);
  const ending = paths.outcome(state);
  assert.equal(ending.id, picks);
  const next = [];
  for (const stage of chapters) {
    const prior = [...picks].filter((c, i) => forks[i] < stage && c !== '-');
    const route = routes.find(r => r[0] === prior.at(-1)) || 'neutral';
    const strength = prior.filter(c => c === prior.at(-1)).length;
    const effect = paths.effects(state, stage);
    assert.equal(effect.route, route, picks + ' entering chapter ' + (stage + 1));
    assert.equal(effect.strength, strength, picks + ' entering chapter ' + (stage + 1));
    if (stage === 6) assert.equal(ending.route, route);

    const fork = paths.decision(state, stage);
    if (pending.includes(stage)) {
      assert.deepEqual(fork?.options.map(o => o.id), routes);
      for (const {id} of fork.options) {
        const chosen = paths.choose(state, stage, id);
        // Each alternative must change the next chapter's gameplay, even
        // if a later fork has already been answered via a shortcut.
        assert.equal(paths.effects(chosen, stage + 1).route, id);
        const history = [...picks];
        history[forks.indexOf(stage)] = id[0];
        next.push([chosen, cleared, history.join('')]);
      }
    } else assert.equal(fork, null);
    if (!done(stage)) next.push([paths.finish(state, stage, stats), cleared | (1 << stage), picks]);
  }
  assert.equal(JSON.stringify(state), key, 'Sibling branches mutated their parent');
  edges += next.length;
  if (!next.length) {
    assert.equal(cleared, 0b1111111);
    assert.ok(endings.includes(ending.id));
    assert.ok(ending.summary.trim());
    summaries.add(ending.summary);
    sinks++;
    node.ways = 1;
  } else {
    // Memoized DAG path count. A return to an unfinished node above would
    // give a cycle. Every child must have a route to a complete ending.
    node.ways = next.reduce((sum, args) => sum + explore(...args), 0);
  }
  return node.ways;
}

const ways = explore(start, 0, '---');
// Four ordinary chapters have two states each. Each fork has four
// (uncleared, awaiting input, Beacon, Gale), independently of its peers.
assert.equal(nodes.size, 2 ** 4 * 4 ** 3);
// Every ordinary chapter contributes a clear from half of the states.
// Each fork contributes a clear from a quarter and two choices from a quarter.
assert.equal(edges, 4 * nodes.size / 2 + 3 * 3 * nodes.size / 4);
assert.equal(sinks, endings.length);
assert.equal(summaries.size, endings.length);
// Ten actions in any order with three clear-before-choice constraints.
// Each constraint halves 10! orders, each binary choice doubles them.
assert.equal(ways, 3628800);

// Follow the game's immediate decision flow. Different histories can
// converge on the same Starfall mechanics while retaining distinct endings.
function play(stage, state, feats = 0, moves = [], prompts = []) {
  const {route, strength} = paths.effects(state, stage);
  const trace = [...moves, {route, strength}];
  const result = {...stats};
  if (feats & (1 << stage)) {
    if (stage === 0) result.motes = result.bestStreak = 15;
    else result.path = {route, count: 1};
  }
  const after = restore(paths.finish(state, stage, result));
  if (stage === 6) return [{...paths.outcome(after), moves: trace, prompts}];
  const fork = paths.decision(after, stage);
  if (!fork) return play(stage + 1, after, feats, trace, prompts);
  assert.equal(paths.pending(after), stage);
  return fork.options.flatMap(({id}) =>
    play(stage + 1, restore(paths.choose(after, stage, id)), feats, trace, [...prompts, fork.prompt]));
}
const full = play(0, start);
assert.deepEqual(full.map(o => o.id), endings);
for (const route of routes) {
  const group = full.filter(o => o.route === route);
  assert.deepEqual(group.map(o => o.moves[6].strength).sort(), [1, 2, 2, 3]);
}
for (const entry of [3, 4]) {
  assert.deepEqual(play(entry, start).map(o => o.id), ['--b', '--g']);
}

// All seven optional accomplishments, independently on or off. A flock in
// I and a rescue or gate in II–III and IV–V change the respective prompts.
// The reunion remembers both disciplines, even after switching routes.
const codas = full.map(() => new Map());
for (let feats = 0; feats < 128; feats++) {
  const runs = play(0, start, feats);
  assert.deepEqual(runs.map(o => o.id), endings);
  runs.forEach(({title, moves, prompts, summary}, i) => {
    assert.equal(title, full[i].title);
    assert.deepEqual(moves, full[i].moves);
    const changed = prompts.map((text, j) => text !== full[i].prompts[j]);
    assert.deepEqual(changed, [1, 6, 24].map(mask => Boolean(mask & feats)));
    const roles = routes.filter(r => moves.some((m, j) => m.route === r && (feats & (1 << j))));
    const key = roles.join('+');
    if (codas[i].has(key)) assert.equal(summary, codas[i].get(key));
    else {
      assert.ok(![...codas[i].values()].includes(summary), 'Missing ' + key + ' callback in ' + endings[i]);
      codas[i].set(key, summary);
    }
  });
}
console.log(nodes.size, 'states,', edges, 'edges,', ways, 'progress paths,', sinks,
  'distinct endings. Both shortcuts and 8 × 128 chronological feat histories passed.');
