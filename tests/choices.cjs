'use strict';

// A phone-size, offline journey using only normal controls and the test clock.
// Pass the packed game path and optionally --shots to save review frames.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const mountain = require('./route.cjs'), dragon = require('./dragon.cjs'), tides = require('./tides.cjs');
const ren = require('./ren.cjs');
require('../src/paths.js');
require('../src/beats.js');
const {KazePaths: paths} = globalThis;
const file = process.argv.slice(2).find(arg => arg !== '--shots') || 'index.html';
const url = pathToFileURL(path.resolve(file));
url.hash = 'test';

async function journey(page) {
  const mode = name => page.waitForFunction(want => window.qa?.mode === want, name);
  const press = key => page.keyboard.press(key);
  const tap = action => page.locator('[data-action="' + action + '"]:visible').tap();
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('kaze.v1')));
  const locks = () => page.locator('#levels button').evaluateAll(els => els.map(el => el.disabled));
  const shot = name => process.argv.includes('--shots') &&
    page.screenshot({path: 'work/p8/qa/mobile-' + name + '.png', animations: 'disabled'});
  async function inside(selector) {
    const clipped = await page.locator(selector).evaluate(root => {
      const frame = document.getElementById('frame').getBoundingClientRect();
      const nodes = [root, ...root.querySelectorAll('button, h2, p, [data-choice] span, .results div')];
      return nodes.flatMap(el => {
        if (el.matches('.echo[hidden]')) return []; // Optional chapter callback.
        const r = el.getBoundingClientRect();
        if (r.width && r.height && r.left >= frame.left - 1 && r.top >= frame.top - 1 &&
            r.right <= frame.right + 1 && r.bottom <= frame.bottom + 1) return [];
        return [{name: el.id || el.textContent.slice(0, 45), box: r.toJSON()}];
      });
    });
    assert.deepEqual(clipped, [], 'Clipped ' + selector + ' content: ' + JSON.stringify(clipped));
    if (selector === '#paper') {
      const paper = await page.locator('#paper').boundingBox();
      const tools = await page.locator('#tools').boundingBox();
      assert.ok(paper.x + paper.width <= tools.x || paper.y + paper.height <= tools.y,
        'Corner controls overlap the paper');
    }
  }
  async function skip(i, after = i === 7 ? 'win' : 'play') {
    await mode('story');
    assert.equal(await page.evaluate(() => qa.movie.i), i);
    await tap('skip');
    await mode(after);
  }
  async function run(i) {
    await mode('play');
    const frames = i < 3 ? mountain.inputs(i) : i === 3 ? dragon.inputs() : tides.inputs(i);
    const result = await page.evaluate(inputs => {
      const g = qa.game;
      for (let j = 0; j < inputs.length; j += 360) qa.advance(inputs.slice(j, j + 360));
      return {stage:g.stage, done:g.done, deaths:g.deaths, seals:g.seals,
        route:g.path?.route, strength:g.path?.strength, count:g.path?.count, total:g.path?.total};
    }, frames);
    assert.deepEqual([result.stage, result.done, result.deaths, result.seals], [i, true, 0, 3]);
    if (i > 0) {
      assert.equal(result.route, i === 3 || i === 4 ? 'gale' : 'beacon');
      assert.equal(result.strength, i >= 5 ? 2 : 1);
      assert.ok(result.count > 0 && result.count <= result.total, JSON.stringify(result));
    }
    return result;
  }
  async function decision(i) {
    await mode('choice');
    const {paths: state} = await save();
    assert.equal(paths.pending(state), i);
    const fork = paths.decision(state, i);
    assert.equal(await page.locator('#choiceTitle').textContent(), fork.title);
    assert.equal(await page.locator('#choicePrompt').textContent(), fork.prompt);
    assert.equal(await page.locator('.memory canvas').isVisible(), i === 0);
    assert.deepEqual(await page.locator('[data-choice] b').allTextContents(), fork.options.map(o => o.label));
    assert.deepEqual(await page.locator('[data-choice] span').allTextContents(), fork.options.map(o => o.detail));
    await inside('#choices');
    await shot('fork-' + (i + 1));
  }

  await page.goto(url.href);
  await mode('title');
  await tap('begin');
  await skip(0);
  await run(0);
  await decision(0);
  await press('Escape');
  await mode('title');
  assert.equal(await page.locator('#begin').textContent(), 'Choose Your Path');
  await tap('begin');
  await mode('choice');
  await page.reload();
  await mode('title');
  await tap('begin');
  await mode('choice');
  assert.equal(paths.pending((await save()).paths), 0);
  await inside('.memory canvas');
  assert.ok(await page.locator('.memory canvas').isVisible());
  const focused = () => page.evaluate(() => document.activeElement.dataset.choice);
  assert.equal(await focused(), 'beacon');
  await press('ArrowRight');
  assert.equal(await focused(), 'gale');
  await press('ArrowLeft');
  await press('Enter');
  await mode('story');
  assert.equal(await page.evaluate(() => qa.movie.i), 1);
  const chosen = await save();
  assert.equal(paths.outcome(chosen.paths).id, 'b--');

  // Replaying I after a reload leaves the first choice in force.
  await page.reload();
  await mode('title');
  await tap('chapters');
  assert.deepEqual(await locks(), [false, false, true, true, true, true, true]);
  await tap('stage-0');
  await skip(0);
  await run(0);
  await mode('clear');
  assert.deepEqual((await save()).paths, chosen.paths);
  assert.match(await page.locator('[data-action="next"]').textContent(), /Beacon I$/);
  for (let i = 1; i < 7; i++) {
    await tap('next');
    if (i !== 5) await skip(i);
    const result = await run(i);
    if (i === 4) {
      await mode('ren');
      const pending = await save();
      assert.equal(paths.renPending(pending.paths), true);
      assert.equal(paths.pending(pending.paths), 4);
      // Skip one knock short of answering. Even a boat already in tow
      // is not a permanent rescue until Ren completes the signal.
      const voyage = ren.inputs(paths.world(pending.paths, 5));
      const partial = await page.evaluate(inputs => {
        for (let j = 0; j < inputs.length; j += 120) qa.advance(inputs.slice(j, j + 120));
        return [qa.ren.rescued, qa.ren.knocks, qa.ren.answered];
      }, voyage.slice(0, voyage.findLastIndex(cmd => cmd.jump)));
      assert.deepEqual(partial, [true, 1, false]);
      assert.equal(await page.locator('[data-press=jump]').getAttribute('aria-label'), 'Knock');
      assert.deepEqual(await save(), pending);
      await press('Escape');
      await mode('pause');
      await inside('#paper');
      await shot('ren-pause');
      await tap('ren-skip');
      await mode('skipRen');
      await inside('#paper');
      assert.deepEqual(await save(), pending, 'Opening the skip confirmation changed Ren’s outcome');
      await tap('confirm-skip');
      await skip(5, 'choice');
      const skipped = await save();
      assert.equal(paths.renPending(skipped.paths), false);
      assert.deepEqual(skipped.bests, pending.bests);
      assert.deepEqual(skipped.paths, paths.ren(pending.paths, {answered:false, rescued:false}));
    }
    if (i === 2 || i === 4) {
      await decision(i);
      await page.locator(i === 2 ? '[data-choice=gale]' : '[data-choice=beacon]').tap();
      await mode('clear');
      assert.equal(paths.pending((await save()).paths), null);
      assert.match(await page.locator('[data-action="next"]').textContent(), i === 2 ? /Gale I$/ : /Beacon II$/);
    }
    if (i === 6) {
      const ending = paths.outcome((await save()).paths);
      assert.equal(ending.id, 'bgb');
      assert.deepEqual(await page.evaluate(() => qa.movie.outcome), ending);
      await skip(7);
      assert.equal(await page.locator('#heading').textContent(), ending.title);
      assert.equal(await page.locator('.epilogue').textContent(), ending.summary);
      await shot('ending');
    } else await mode('clear');
    const world = paths.world((await save()).paths, 7);
    const echo = i === 6 ? KazeBeats.ending(world) : KazeBeats.result(i, world);
    assert.equal(await page.locator('.echo').isVisible(), !!echo);
    if (echo) assert.equal(await page.locator('.echo').textContent(), echo);
    await inside('#paper');
    const label = result.route === 'beacon' ? 'Cranes rescued' : 'Gates cut';
    assert.equal(await page.locator('.results div').last().textContent(), label + result.count + '/' + result.total);
  }

  // Cancelling a reset leaves the ending intact. Confirming starts a fresh
  // story while keeping earned gear, personal bests, ghosts and gallery access.
  const completed = await save();
  await tap('chapters');
  await inside('#paper');
  assert.deepEqual(await locks(), Array(7).fill(false));
  await shot('chapters');
  // A skipped crossing stays resolved on a Bellwater replay, even after reload.
  await page.reload();
  await mode('title');
  await tap('chapters');
  await tap('stage-4');
  await skip(4);
  await run(4);
  await mode('clear');
  assert.deepEqual(await save(), completed);
  await tap('chapters');
  await tap('renew');
  await mode('renew');
  await inside('#paper');
  await tap('title');
  assert.deepEqual(await save(), completed);
  await tap('chapters');
  await tap('renew');
  await tap('reset');
  await mode('story');
  assert.equal(await page.evaluate(() => qa.movie.i), 0);
  await page.reload();
  await mode('title');
  const reset = await save();
  assert.deepEqual(reset.bests, completed.bests);
  assert.equal(reset.unlocked, completed.unlocked);
  assert.deepEqual(reset.paths, paths.normalize(null));
  await tap('chapters');
  assert.deepEqual(await locks(), Array(7).fill(false));
  await tap('gallery');
  assert.equal(await page.locator('[data-action^="scene-"]:enabled').count(), 8);
  await tap('chapters');
  await tap('title');
  await tap('begin');
  await skip(0);
  assert.ok(await page.evaluate(() => qa.game.goldPaper && qa.game.ghost.available));
  await run(0);
  await mode('choice');
  await press('ArrowRight');
  await press('Enter');
  await mode('clear');
  assert.equal(paths.outcome((await save()).paths).id, 'g--');
  await press('Escape');
  await tap('begin');
  await skip(1);
  assert.equal(await page.evaluate(() => qa.game.path.route), 'gale');
}

(async () => {
  const browser = await chromium.launch({channel: 'chrome', headless: true});
  const errors = [];
  try {
    const page = await browser.newPage({viewport:{width:844,height:390}, isMobile:true, hasTouch:true,
      offline:true, reducedMotion:'reduce'});
    page.setDefaultTimeout(12000);
    page.on('pageerror', error => errors.push(error.stack || error.message));
    page.on('requestfailed', request => errors.push(request.url().slice(0, 100)));
    await journey(page);
    assert.deepEqual(errors, []);
    console.log('Offline mobile journey passed. Pending decisions, keyboard, touch, Ren skip, Beacon/Gale/Beacon, layout, replay and reset checked.');
  } finally {
    await browser.close();
    for (const error of errors) console.error(error);
  }
})().catch(error => {console.error(error); process.exitCode = 1});
