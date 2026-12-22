'use strict';

// Offline campaign check. Seed only the first three chapter records, then
// reach each outcome with regular inputs on the fixed-step clock.
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const dragon = require('./dragon.cjs'), tides = require('./tides.cjs');
const crossing = require('./crossing.cjs'), ren = require('./ren.cjs');
require('../src/paths.js');
require('../src/journeys.js');
const {KazeJourneys: journeys, KazePaths: paths, KazeRen} = globalThis;
const url = pathToFileURL(resolve(process.argv[2] || 'index.html'));
url.hash = 'test';

function seed(sash, aid) {
  let prefs = journeys.load(null);
  for (let stage = 0; stage < 3; stage++) {
    prefs = journeys.finish(prefs, stage, {time:60, motes:27, seals:2, bestStreak:16});
    if (stage !== 1) prefs = journeys.choose(prefs, stage, stage ? aid : sash);
  }
  return prefs;
}

// Stop at the rail so we can try a sustained press before the second knock.
function toRail(world, rescue) {
  const g = new KazeRen(world), frames = [];
  while (g.phase === 'sail' && frames.length < 90 * 120) {
    const cmd = ren.control(g, rescue);
    frames.push(cmd);
    g.step(1/120, cmd);
  }
  assert.equal(g.phase, 'knock');
  return frames;
}

// Stop over the first tall vent while it is quiet. After a full cycle
// only the run with the rescued crew should still be on the valve.
async function checkEscort(page, rescued) {
  const reference = new globalThis.KazeGame(5);
  const vent = reference.level.vents.find(v => v.h > 150);
  const approach = [];
  for (const cmd of tides.inputs(5)) {
    approach.push(cmd);
    reference.step(1/120, cmd);
    if (reference.player.x >= vent.x - 15) break;
  }
  const result = await page.evaluate(({approach, x}) => {
    const g = qa.game;
    qa.advance(approach);
    const entered = Math.abs(g.player.x - x) <= 15 && !g.dead;
    qa.advance(Array(360).fill({move:0}));
    return {entered, crew:g.escort?.x === x, jet:g.level.vents.some(v => v.x === x),
      safe:Math.abs(g.player.x - x) < 40 && g.player.grounded, deaths:g.deaths};
  }, {approach, x:vent.x});
  assert.deepEqual(result, {entered:true, crew:rescued, jet:!rescued, safe:rescued, deaths:rescued ? 0 : 1});
}

async function play(page, {sash, aid, wake, water, helped, signal, rescued, reload}) {
  const mode = name => page.waitForFunction(want => window.qa?.mode === want, name);
  const click = name => page.locator('[data-action="' + name + '"]:visible').click();
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('kaze.v1')));
  const world = {sash, aid, helped, signal};
  async function scene(i) {
    await mode('story');
    assert.equal(await page.evaluate(() => qa.movie.i), i);
    await click('skip');
    await mode('play');
    assert.equal(await page.evaluate(() => qa.game.stage), i);
  }
  async function run(stage, route, success) {
    const before = stage === 3 ? {sash, aid} : {sash, aid, helped};
    const frames = success ? crossing.inputs(stage, before) :
      stage === 3 ? dragon.inputs() : tides.inputs(4);
    const result = await page.evaluate(commands => {
      const g = qa.game, c = g.crossing;
      const start = [c.route, c.helped, c.signal];
      const silk = KazeSea.silk;
      let answered = false;
      if (g.stage === 4) KazeSea.silk = function (...args) {
        if (qa.mode === 'play') {
          if (!c.signal || c.progress !== 2) throw Error('Fleet answered before both bells');
          answered = true;
        }
        return silk(...args);
      };
      try {
        for (let i = 0; i < commands.length; i += 240) qa.advance(commands.slice(i, i + 240));
      } finally { KazeSea.silk = silk; }
      if (answered !== c.signal) throw Error('Blue pennant did not match the crossing');
      return {start, done:g.done, deaths:g.deaths, motes:g.motes, seals:g.seals, helped:c.helped, signal:c.signal};
    }, frames);
    assert.deepEqual(result, {start:[route, stage === 4 && helped, false],
      done:true, deaths:0, motes:stage === 3 ? 92 : 52, seals:3, helped, signal:stage === 4 && signal});
  }

  await page.evaluate(p => localStorage.setItem('kaze.v1', JSON.stringify(p)), seed(sash, aid));
  await page.reload();
  await mode('title');
  await click('begin');
  await scene(3);
  await run(3, wake, helped);
  await mode('clear');
  assert.equal(paths.world((await save()).paths, 4).helped, helped);
  await click('next');
  await scene(4);
  await run(4, water, signal);
  await mode('ren');
  const pending = await save();
  assert.equal(journeys.next(pending), 5);
  assert.equal(paths.renPending(pending.paths), true);
  assert.equal(paths.pending(pending.paths), 4);
  assert.deepEqual(paths.world(pending.paths, 5), {...world, answered:false, rescued:false});
  if (reload) {
    await page.evaluate(() => qa.advance(Array(120).fill({move:1})));
    await page.keyboard.press('Escape');
    await mode('pause');
    await click('title');
    await mode('title');
    await page.reload();
    await mode('title');
    assert.equal(await page.locator('#begin').textContent(), 'Continue as Ren');
    await click('begin');
    await mode('ren');
    assert.deepEqual(await save(), pending);
  }
  const start = await page.evaluate(() => {
    const g = qa.ren;
    return {time:g.time, echo:g.echo, world:g.world, side:Math.sign(g.boat.x - 640), reach:g.boat.r};
  });
  assert.deepEqual(start, {time:0, echo:aid, world, side:aid === 'gale' ? 1 : -1, reach:signal ? 225 : 150});
  const answer = await page.evaluate(commands => {
    const g = qa.ren;
    for (let i = 0; i < commands.length; i += 120) qa.advance(commands.slice(i, i + 120));
    const press = (ticks, jump) => qa.advance(Array(ticks).fill({move:0, jump}));
    press(60, false);
    const arrival = [g.phase, g.knocks, g.deaths, g.boat.result, g.rescued];
    press(120, true);
    const held = [qa.mode, g.phase, g.knocks, g.answered];
    press(60, false);
    press(1, true);
    const second = [qa.mode, g.phase, g.knocks, g.answered];
    press(300, false);
    return {arrival, held, second, done:g.done};
  }, toRail(world, rescued));
  assert.deepEqual(answer, {arrival:['knock', 0, 0, rescued ? 'pass' : 'miss', rescued],
    held:['ren', 'knock', 1, false], second:['ren', 'answer', 2, true], done:true});
  await mode('story');
  assert.equal(await page.evaluate(() => qa.movie.i), 5);
  assert.equal(await page.locator('#sceneName').textContent(), 'The signal');
  assert.equal(paths.pending((await save()).paths), 4);
  await click('skip');
  await mode('choice');
  const answered = await save();
  assert.deepEqual(answered.bests, pending.bests);
  assert.equal(paths.renPending(answered.paths), false);
  assert.deepEqual(paths.world(answered.paths, 5), {...world, answered:true, rescued});
  assert.equal(await page.locator('#choicePrompt').textContent(), paths.decision(answered.paths, 4).prompt);
  await page.locator('[data-choice=gale]').click();
  if (!reload) {
    await mode('clear');
    assert.equal(await page.evaluate(() => qa.game.stage), 4);
    await click('next');
  }
  await mode('play');
  assert.equal(await page.evaluate(() => qa.game.stage), 5);
  const next = await save();
  assert.deepEqual(next.paths.choices, [sash, aid, 'gale']);
  assert.equal(paths.pending(next.paths), null);
  assert.deepEqual(paths.world(next.paths, 5), {...world, answered:true, rescued});
  await checkEscort(page, rescued);
  console.log(wake, water, {helped, signal, rescued, reload:!!reload});
}

(async () => {
  const browser = await chromium.launch({channel:'chrome', headless:true});
  const errors = [];
  try {
    const page = await browser.newPage({viewport:{width:1280, height:720}, offline:true});
    page.setDefaultTimeout(12000);
    page.on('pageerror', e => errors.push(e));
    page.on('requestfailed', r => errors.push(new Error(r.url().slice(0, 160))));
    await page.goto(url.href);
    await page.waitForFunction(() => window.qa?.mode === 'title');
    for (const route of [
      {sash:'beacon', aid:'beacon', wake:'stairs', water:'ferry', helped:true, signal:true, rescued:true, reload:true},
      {sash:'beacon', aid:'gale', wake:'smoke', water:'mist', helped:true, signal:true, rescued:false},
      {sash:'gale', aid:'beacon', wake:'pennant', water:'ferry', helped:true, signal:true, rescued:false},
      {sash:'gale', aid:'beacon', wake:'pennant', water:'buoys', helped:false, signal:true, rescued:true},
      {sash:'gale', aid:'gale', wake:'shutters', water:'mist', helped:true, signal:false, rescued:false}
    ]) await play(page, route);
    if (errors.length) throw errors[0];
    console.log('Offline IV–VI crossings, Ren, save, rescue and two-knock outcomes passed.');
  } catch (error) {
    throw errors[0] || error;
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error); process.exitCode = 1});
