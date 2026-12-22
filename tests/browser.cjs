'use strict';

// Optional integration check. Point NODE_PATH at the directory containing
// Playwright. Run "node tests/browser.cjs" or pass the packaged HTML file.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const { inputs } = require('./route.cjs');
const { inputs: tides } = require('./tides.cjs');

const file = process.argv[2] || path.join(__dirname, '..', 'index.html');
const url = pathToFileURL(path.resolve(file));
url.hash = 'test';

async function test(page) {
  const readSave = () => page.evaluate(() => JSON.parse(localStorage.getItem('kaze.v1')));
  const click = name => page.locator('[data-action="' + name + '"]:visible').click();
  const press = key => page.keyboard.press(key);
  const mode = async expected => {
    await page.waitForFunction(want => window.qa?.mode === want, expected);
    assert.equal(await page.locator('#error').isVisible(), false);
  };
  const skip = async scene => {
    await mode('story');
    assert.equal(await page.evaluate(() => window.qa.movie.i), scene);
    await click('skip');
  };
  const shortcut = async action => {
    await click('chapters');
    await mode('chapters');
    await click('ahead');
    await mode('ahead');
    await click(action);
  };
  const status = () => page.evaluate(() => {
    const g = window.qa.game;
    return {stage: g.stage, done: g.done, time: g.time, deaths: g.deaths,
      x: g.player.x, checkpoint: g.checkpoint.x, motes: g.motes, seals: g.seals,
      total: g.level.motes, bestStreak:g.bestStreak};
  });
  const advance = async frames => {
    // Render intermediate scenes too. Only regular control inputs are injected.
    for (let i = 0; i < frames.length; i += 240) {
      await page.evaluate(batch => window.qa.advance(batch), frames.slice(i, i + 240));
    }
  };
  async function finish(stage, delay = 0) {
    await mode('play');
    assert.equal((await status()).stage, stage);
    const before = await readSave();
    const previous = before?.bests ?? Array(7).fill(null);
    const frames = stage < 3 ? inputs(stage) : stage === 3 ? require('./dragon.cjs').inputs() : tides(stage);
    if (delay) await advance(Array(delay).fill({move: 0, jump: false, attack: false}));
    await advance(frames);
    const result = await status();
    assert.ok(result.done, 'Incomplete route ' + JSON.stringify(result));
    assert.equal(result.deaths, 0);
    assert.equal(result.motes, result.total);
    assert.equal(result.seals, 3, stage === 3 ? 'Three broken bindings required' : 'Missing seals');
    assert.ok(Math.abs(result.time - (frames.length + delay) / 120) < 0.001);
    if (stage === 4) {
      // Every V clear in this test is the first under Phase VIII, including
      // the Act II shortcut and a replay from a Phase VII save.
      await mode('ren');
      assert.equal(await page.evaluate(state => KazePaths.renPending(state), (await readSave()).paths), true);
      await press('Escape');
      await mode('pause');
      await click('ren-skip');
      await mode('skipRen');
      assert.equal(await page.evaluate(state => KazePaths.renPending(state), (await readSave()).paths), true);
      await click('confirm-skip');
      await skip(5);
      assert.deepEqual(await status(), result, 'Skipping Ren changed the Bellwater result');
    }
    if (stage === 6) await skip(7);
    const fork = [0, 2, 4].indexOf(stage);
    if (fork >= 0 && !before?.paths?.choices?.[fork]) {
      await mode('choice');
      if (stage !== 2) await press('ArrowRight');
      await press('Enter');
    }
    await mode(stage === 6 ? 'win' : 'clear');
    if(stage===6){
      const outcome=await page.evaluate(()=>KazePaths.outcome(JSON.parse(localStorage.getItem('kaze.v1')).paths));
      assert.equal(outcome.id,'gbg');
      assert.equal(await page.locator('#heading').textContent(),outcome.title);
      assert.equal(await page.locator('.epilogue').textContent(),outcome.summary);
    }
    const save = await readSave();
    if (stage === 4) {
      assert.deepEqual(await page.evaluate(state => {
        const {answered, rescued} = KazePaths.world(state, 5);
        return [KazePaths.renPending(state), answered, rescued];
      }, save.paths), [false, false, false], 'Skip should resolve Ren without awarding either feat');
    }
    assert.equal(save.bests.length, 7);
    const best = save.bests[stage];
    assert.deepEqual(save.bests, previous.with(stage, best), 'A clear changed another chapter’s record');
    const next = save.bests.indexOf(null);
    assert.equal(save.unlocked, next === -1 ? 6 : next, 'Continue must stop at the first unfinished chapter');
    assert.equal(best.seals, result.seals);
    assert.equal(best.motes, result.motes);
    assert.equal(best.streak, result.total);
    assert.equal(result.bestStreak, result.total);
    assert.ok(best.time > 0 && best.time <= result.time + 0.01);
    console.log('Chapter', stage + 1, result.time.toFixed(2) + 's', result.motes, 'motes,',
      result.seals, stage === 3 ? 'bindings' : 'seals');
  }

  await page.goto(url.href);
  await mode('title');
  // Direct entries require an explicit detour through the map.
  assert.deepEqual(await page.locator('#menu button:visible').evaluateAll(els => els.map(el => el.dataset.action)),
    ['begin', 'chapters', 'journal', 'dojo', 'free', 'settings', 'guide']);
  for (const id of ['ahead', 'wake', 'act2', 'act3']) assert.ok(await page.locator('#' + id).isHidden());
  assert.equal(await page.locator('#begin').textContent(), 'Begin Journey');
  assert.match(await page.locator('#premise').innerText(),/year ago.*brother Ren/);
  const locks = () => page.locator('#levels button').evaluateAll(els => els.map(el => el.disabled));
  await click('chapters');
  await mode('chapters');
  assert.deepEqual(await locks(), [false, true, true, true, true, true, true]);
  await click('ahead');
  await mode('ahead');
  assert.equal(await page.locator('[data-action=gallery]:visible').count(), 0);
  await click('wake');
  await skip(3);
  await mode('play');
  assert.equal((await status()).stage, 3);
  await press('Escape');
  await mode('pause');
  await click('title');
  await mode('title');
  assert.equal((await readSave())?.unlocked ?? 0, 0);

  await shortcut('act2');
  await mode('story');
  assert.equal(await page.evaluate(() => window.qa.movie.i), 4);
  await press('Escape');
  await mode('title');
  await press('Enter');
  await skip(0);
  await mode('play');
  const start = await status();
  assert.equal(start.stage, 0);
  await advance(inputs(0).slice(0, 690));
  const reached = await status();
  assert.ok(reached.checkpoint > start.checkpoint && reached.x > reached.checkpoint);

  await press('Escape');
  await mode('pause');
  await press('Escape');
  await mode('play');
  assert.deepEqual(await status(), reached);
  await press('r');
  const retry = await status();
  assert.equal(retry.deaths, 1);
  assert.equal(retry.x, reached.checkpoint);
  assert.equal(retry.motes, reached.motes);
  await press('Escape');
  await mode('pause');
  await click('title');
  await mode('title');

  for (let stage = 0; stage < 7; stage++) {
    await press('Enter');
    if (stage !== 5) await skip(stage); // The signal preceded the harbor choice.
    await finish(stage);
  }
  await click('title');
  await mode('title');
  assert.equal(await page.locator('#begin').textContent(), 'Continue · VIII');
  const records = await readSave();
  await page.reload();
  await mode('title');
  assert.deepEqual((await readSave()).bests, records.bests);

  for (const stage of [6, 5, 4, 3, 2, 1, 0]) {
    await click('chapters');
    await mode('chapters');
    assert.deepEqual(await locks(), Array(7).fill(false));
    await click('stage-' + stage);
    await skip(stage);
    await mode('play');
    assert.equal((await status()).stage, stage);
    if (stage === 0) {
      // A slower replay must preserve every completed record and chapter.
      await finish(0, 120);
      assert.deepEqual((await readSave()).bests, records.bests);
    } else {
      await press('Escape');
      await mode('pause');
      await click('title');
      await mode('title');
    }
  }

  // The previous release capped Continue at IV, even with all four records.
  async function loadLegacy(bests, unlocked) {
    const save = {bests, unlocked, clock: true, slow: false, ghost: false, mute: false};
    await page.evaluate(p => localStorage.setItem('kaze.v1', JSON.stringify(p)), save);
    await page.reload();
    await mode('title');
    await press('m'); // Persist the migrated preferences even if loading is read-only.
    const migrated = await readSave();
    assert.deepEqual(migrated.bests, [...bests, null, null, null]);
    assert.equal(migrated.clock, true);
    assert.equal(migrated.ghost, false);
    return migrated;
  }
  const full = await loadLegacy(records.bests.slice(0, 4), 3);
  assert.equal(full.unlocked, 4);
  await press('Enter');
  await skip(4);
  await mode('play');
  assert.equal((await status()).stage, 4);

  // Direct clears can open the later courses without skipping II or III.
  const partial = await loadLegacy([records.bests[0], null, null, null], 1);
  assert.equal(partial.unlocked, 1);
  await shortcut('wake');
  await skip(3);
  await finish(3);
  await press('Escape');
  await mode('title');
  await shortcut('act2');
  await skip(4);
  await finish(4);
  await click('chapters');
  await mode('chapters');
  assert.deepEqual(await locks(), [false, false, true, false, false, false, true]);
  await click('stage-5');
  await skip(5);
  await finish(5);
  await click('chapters');
  await mode('chapters');
  assert.deepEqual(await locks(), [false, false, true, false, false, false, false]);
  await click('title');
  await mode('title');
  // Fill the gap. Continue should now pass all three direct clears.
  for (const stage of [1, 2]) {
    await press('Enter');
    await skip(stage);
    await finish(stage);
  }
  assert.equal((await readSave()).unlocked, 6);

  // An unanswered Phase VII fog choice takes priority over starting VI.
  // Loading that save must not retroactively insert Ren. A new V clear should.
  const oldJourney = {bests: records.bests.slice(0, 5).concat(null, null), unlocked: 5, clears: 31,
    paths: {v: 1, marks: [3, 9, 9, 5, 5, 0, 0], choices: ['gale', 'beacon', null]}};
  async function loadVII() {
    await page.evaluate(p => localStorage.setItem('kaze.v1', JSON.stringify(p)), oldJourney);
    await page.reload();
    await mode('title');
  }
  await loadVII();
  await press('Enter');
  await mode('choice');
  await press('ArrowRight');
  await press('Enter');
  await skip(5);
  await mode('play');
  assert.equal((await status()).stage, 5);
  const migrated = await readSave();
  assert.deepEqual(migrated.bests, oldJourney.bests);
  assert.deepEqual(migrated.paths.marks, oldJourney.paths.marks);
  assert.deepEqual(migrated.paths.choices, ['gale', 'beacon', 'gale']);
  // The same old save with the choice already recorded goes straight to VI.
  oldJourney.paths.choices[2] = 'gale';
  await loadVII();
  await press('Enter');
  await skip(5);
  await mode('play');
  await press('Escape');
  await mode('pause');
  await click('title');
  await mode('title');
  await click('chapters');
  await click('stage-4');
  await skip(4);
  await finish(4);
  assert.deepEqual((await readSave()).paths.choices, migrated.paths.choices);
  console.log('Four-chapter and Phase VII saves, direct entry, Ren skip and Continue passed.');
}

async function main() {
  const browser = await chromium.launch({channel: 'chrome', headless: true});
  const errors = [];
  try {
    const page = await browser.newPage({viewport: {width: 1280, height: 720}});
    await page.context().setOffline(true);
    page.setDefaultTimeout(8000);
    page.on('pageerror', err => errors.push(err.stack || err.message));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text().slice(0, 400)); });
    page.on('requestfailed', req => errors.push(req.url().slice(0, 180) + ' ' + req.failure()?.errorText));
    await test(page);
    assert.equal(errors.length, 0, 'Unexpected browser errors');
    console.log('Passed offline Chrome checks for', file);
  } finally {
    await browser.close();
    for (const error of errors) console.error(error);
  }
}

main().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
