'use strict';

// Offline campaign, using real route inputs on the fixed clock. The pause
// check runs on the ordinary URL so the browser polls a controller every frame.
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const mountain = require('./route.cjs'), crossing = require('./crossing.cjs');
const tides = require('./tides.cjs'), ren = require('./ren.cjs');
require('../src/paths.js');
require('../src/journeys.js');
const {KazePaths:paths, KazeGame} = globalThis;
const url = pathToFileURL(resolve(process.argv[2] || 'index.html')).href;
const mode = (page, name) => page.locator('#frame[data-mode="' + name + '"]').waitFor();
const tap = (page, action) => page.locator('[data-action="' + action + '"]:visible').tap();
const save = page => page.evaluate(() => JSON.parse(localStorage.getItem('kaze.v1')));
const ready = page => page.waitForFunction(() => window.qa?.mode === 'title');
const advance = (page, frames) => page.evaluate(commands => {
  for (let i = 0; i < commands.length; i += 240) qa.advance(commands.slice(i, i + 240));
}, frames);

async function run(page, stage, frames) {
  // This route takes VI directly from V's result after The signal.
  if (stage !== 5) {
    await mode(page, 'story');
    assert.equal(await page.evaluate(() => qa.movie.i), stage);
    await tap(page, 'skip');
  }
  await mode(page, 'play');
  if (stage === 6) await gates(page, frames);
  else await advance(page, frames);
  assert.deepEqual(await page.evaluate(() => [qa.game.stage, qa.game.done, qa.game.deaths]), [stage, true, 0]);
}

// Stop on the exact ticks of the final opening and each following refill.
// The latter used to replace the release notice after less than 0.1 seconds.
async function gates(page, frames) {
  let tick = 0, from = 0;
  const stops = [];
  const ref = new KazeGame(6, kind => {
    if (kind === 'nova' || (kind === 'crystal' && ref.stars === 3)) stops.push(tick);
  });
  for (const cmd of frames) {
    tick++;
    ref.step(1/120, cmd);
  }
  assert.equal(stops.length, 3);
  for (const [count, end] of stops.entries()) {
    await advance(page, frames.slice(from, end));
    from = end;
    const state = await page.evaluate(() => {
      const g = qa.game, last = g.level.rings.at(-1);
      return [g.stars, g.level.pickups.filter(p => p.kind === 'crystal' && p.x > last.x && !p.active).length];
    });
    assert.deepEqual(state, [3, count]);
    assert.ok(await page.locator('#notice').isVisible());
    assert.equal(await page.locator('#notice').textContent(), 'The fleet is free');
  }
  await advance(page, frames.slice(from));
}

async function bellwater(page) {
  await page.goto(url + '#test');
  await ready(page);
  await tap(page, 'chapters');
  await tap(page, 'ahead');
  await tap(page, 'act2');
  await run(page, 4, tides.inputs(4));
  await mode(page, 'ren');
  const pending = await save(page);
  assert.ok(paths.renPending(pending.paths));
  return pending;
}

async function signal(page, action, answered) {
  // Observe the scheduled strikes as well as the caption. A muted or missing
  // score would otherwise look indistinguishable from an intentional skip.
  await page.evaluate(() => {
    const hit = KazeAudio.prototype._hit;
    window.knocks = [];
    KazeAudio.prototype._hit = function (name, at) {
      if (this.storyPage === 5 && name === 'wood') knocks.push(Math.round((at - this.storyStart) * 1000));
      return hit.apply(this, arguments);
    };
  });
  await tap(page, action);
  await mode(page, 'story');
  assert.equal(await page.evaluate(() => qa.movie.i), 5);
  assert.deepEqual(await page.evaluate(() => window.knocks), answered ? [700, 1050] : []);
  const captions = await page.evaluate(() => [0, 2, 6].map(t => {
    qa.seekStory(t);
    return document.getElementById('caption').textContent;
  }));
  if (answered) assert.match(captions[0], /two knocks/i);
  else {
    assert.match(captions[0], /crane/i);
    assert.doesNotMatch(captions.join(' '), /knock/i);
    assert.deepEqual(await page.evaluate(() => window.knocks), []);
  }
  assert.match(captions[2], /coal/i);
}

async function rescue(page) {
  const pending = await bellwater(page);
  await page.reload();
  await ready(page);
  await tap(page, 'chapters');
  await tap(page, 'gallery');
  await signal(page, 'scene-5', false);
  await page.reload();
  await ready(page);
  await tap(page, 'begin');
  await mode(page, 'ren');
  const voyage = ren.inputs(paths.world(pending.paths, 5), true);
  // Stop at the second press, before even one tick of the closing animation.
  await advance(page, voyage.slice(0, voyage.findLastIndex(f => f.jump) + 1));
  assert.deepEqual(await page.evaluate(() => [qa.ren.knocks, qa.ren.rescued, qa.ren.done]), [2, true, false]);
  await page.reload();
  await ready(page);
  const saved = await save(page);
  assert.deepEqual(saved.bests, pending.bests);
  assert.deepEqual(saved.paths, paths.ren(pending.paths, {answered:true, rescued:true}));
  assert.equal(await page.locator('#begin').textContent(), 'Choose Your Path');
  await signal(page, 'begin', true);
  await tap(page, 'skip');
  await mode(page, 'choice');
  await page.locator('[data-choice=gale]').tap();
  // Continue follows I after the shortcut. Reopen the unlocked VI directly.
  await page.reload();
  await ready(page);
  await tap(page, 'chapters');
  await tap(page, 'gallery');
  await signal(page, 'scene-5', true);
  await tap(page, 'skip');
  await tap(page, 'chapters');
  await tap(page, 'stage-5');
  await mode(page, 'story');
  assert.equal(await page.evaluate(() => qa.movie.i), 5);
  await tap(page, 'skip');
  await mode(page, 'play');
  assert.ok(await page.evaluate(() => !!qa.game.escort));
  return pending;
}

async function ending(page, name, outcome) {
  await mode(page, name);
  const paper = await page.locator('#paper').innerText();
  for (const line of [outcome.title, outcome.summary]) {
    assert.ok(paper.toLowerCase().includes(line.toLowerCase()), 'Missing ' + line + ' on ' + name);
  }
}

async function shortcut(page) {
  const pending = await bellwater(page);
  await tap(page, 'pause');
  await tap(page, 'ren-skip');
  await mode(page, 'skipRen');
  assert.deepEqual(await save(page), pending);
  await signal(page, 'confirm-skip', false);
  await tap(page, 'skip');
  await mode(page, 'choice');
  assert.deepEqual((await save(page)).paths, paths.ren(pending.paths, {answered:false, rescued:false}));
  await page.locator('[data-choice=gale]').tap();
  await tap(page, 'next');
  await run(page, 5, tides.inputs(5));
  assert.equal(await page.evaluate(() => !!qa.game.escort), false);
  await tap(page, 'next');
  await run(page, 6, tides.inputs(6));
  await tap(page, 'skip');
  const coast = await save(page), partial = paths.outcome(coast.paths);
  assert.equal(partial.id, '--g');
  await ending(page, 'win', partial);

  await tap(page, 'title');
  await tap(page, 'begin');
  for (let stage = 0; stage <= 3; stage++) {
    const frames = stage === 3 ? crossing.inputs(3, {sash:'gale', aid:'gale'}) : mountain.inputs(stage);
    await run(page, stage, frames);
    if (stage === 0 || stage === 2) await page.locator('[data-choice=gale]').tap();
    if (stage < 3) await tap(page, 'next');
  }
  const complete = await save(page), outcome = paths.outcome(complete.paths);
  assert.equal(outcome.id, 'ggg');
  assert.notEqual(outcome.title, partial.title);
  await ending(page, 'clear', outcome);
  await tap(page, 'chapters');
  await tap(page, 'gallery');
  await tap(page, 'scene-7');
  await mode(page, 'story');
  assert.equal(await page.evaluate(() => qa.movie.i), 7);
  await page.evaluate(() => qa.seekStory(qa.movie.duration));
  await ending(page, 'gallery', outcome);
  assert.deepEqual(await save(page), complete);
  return coast;
}

// Start again from the actual V–VII save. Leave I's sash undecided and
// finish IV last. The main action must not send the player back through V.
async function deferredSash(page, coast) {
  await page.addInitScript(p => localStorage.setItem('kaze.v1', JSON.stringify(p)), coast);
  await page.goto(url + '#test');
  await ready(page);
  await tap(page, 'begin');
  await run(page, 0, mountain.inputs(0));
  await mode(page, 'choice');
  await tap(page, 'title');
  await tap(page, 'chapters');
  await tap(page, 'stage-1');
  await run(page, 1, mountain.inputs(1));
  await tap(page, 'next');
  await run(page, 2, mountain.inputs(2));
  await page.locator('[data-choice=gale]').tap();
  await tap(page, 'next');
  await run(page, 3, crossing.inputs(3, {aid:'gale'}));
  await mode(page, 'clear');
  const pending = await save(page);
  assert.equal(KazeJourneys.next(pending), null);
  assert.equal(paths.pending(pending.paths), 0);
  assert.doesNotMatch(await page.locator('#paper .eyebrow').textContent(), /journey complete/i);
  assert.equal(await page.locator('#paper .brush').getAttribute('data-action'), 'title');
  await tap(page, 'title');
  assert.equal(await page.locator('#begin').textContent(), 'Choose Your Path');
  await tap(page, 'begin');
  await page.locator('[data-choice=gale]').tap();
  const settled = await save(page);
  assert.equal(paths.pending(settled.paths), null);
  assert.deepEqual(settled.bests, pending.bests);
  await ending(page, 'gallery', paths.outcome(settled.paths));
}

async function menu(page, pending) {
  await page.addInitScript(p => localStorage.setItem('kaze.v1', JSON.stringify(p)), pending);
  await page.goto(url);
  await page.waitForFunction(() => document.querySelector('#begin').textContent === 'Continue as Ren');
  await tap(page, 'begin');
  await mode(page, 'ren');
  await page.evaluate(() => {
    window.pad = {id:'Xbox Wireless Controller', index:0, mapping:'standard', connected:true,
      axes:[0,0,0,0], buttons:Array.from({length:17}, () => ({pressed:false}))};
    navigator.getGamepads = () => [pad];
    window.dispatchEvent(new Event('gamepadconnected'));
  });
  const press = index => page.evaluate(async i => {
    for (const pressed of [true, false]) {
      pad.buttons[i].pressed = pressed;
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    }
  }, index);
  await press(9);
  await mode(page, 'pause');
  await press(13);
  await press(13);
  assert.equal(await page.evaluate(() => document.activeElement.dataset.action), 'ren-skip');
  await press(9);
  await mode(page, 'ren');
  assert.deepEqual(await save(page), pending, 'Menu activated the focused skip button');
}

(async () => {
  const browser = await chromium.launch({channel:'chrome', headless:true});
  const errors = [];
  async function check(test, seed) {
    const page = await browser.newPage({offline:true, viewport:{width:844, height:390},
      hasTouch:true, isMobile:true, reducedMotion:'reduce'});
    page.setDefaultTimeout(12000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('requestfailed', req => errors.push(req.url().slice(0, 160)));
    const result = await test(page, seed);
    assert.deepEqual(errors, []);
    await page.close();
    return result;
  }
  try {
    const pending = await check(rescue);
    const coast = await check(shortcut);
    await check(deferredSash, coast);
    await check(menu, pending);
    console.log('Second-knock reload, skipped signal, gate notices, out-of-order endings and Menu resume passed.');
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error); process.exitCode = 1});
