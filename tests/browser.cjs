'use strict';

// Optional integration check. Point NODE_PATH at the directory containing
// Playwright. Run "node tests/browser.cjs" or pass the packaged HTML file.
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const { inputs } = require('./route.cjs');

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
    const unlocked = (await readSave())?.unlocked ?? 0;
    const frames = stage === 3 ? require('./dragon.cjs').inputs() : inputs(stage);
    if (delay) await advance(Array(delay).fill({move: 0, jump: false, attack: false}));
    await advance(frames);
    const result = await status();
    assert.ok(result.done, 'Incomplete route ' + JSON.stringify(result));
    assert.equal(result.deaths, 0);
    if (stage === 3) assert.ok(result.motes >= 0 && result.motes <= result.total);
    else assert.equal(result.motes, result.total);
    assert.equal(result.seals, 3, stage === 3 ? 'Three broken bindings required' : 'Missing seals');
    assert.ok(Math.abs(result.time - (frames.length + delay) / 120) < 0.001);
    await mode(stage === 3 ? 'win' : 'clear');
    const save = await readSave();
    assert.equal(save.bests.length, 4);
    const best = save.bests[stage];
    assert.equal(save.unlocked, stage === 3 ? unlocked : Math.max(unlocked, stage + 1));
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
  // The dragon can be tried immediately. The two middle chapters stay locked.
  const locks = () => page.locator('#levels button').evaluateAll(els => els.map(el => el.disabled));
  await click('chapters');
  await mode('chapters');
  assert.deepEqual(await locks(), [false, true, true, false]);
  await click('title');
  await mode('title');
  await click('stage-3');
  await mode('play');
  assert.equal((await status()).stage, 3);
  await press('Escape');
  await mode('pause');
  await click('title');
  await mode('title');
  assert.equal((await readSave())?.unlocked ?? 0, 0);

  await press('Enter');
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

  for (let stage = 0; stage < 4; stage++) {
    await press('Enter');
    await finish(stage);
  }
  await press('Enter');
  await mode('title');
  const records = await readSave();
  await page.reload();
  await mode('title');
  assert.deepEqual((await readSave()).bests, records.bests);

  for (const stage of [3, 2, 1, 0]) {
    await click('chapters');
    await mode('chapters');
    assert.deepEqual(await locks(), [false, false, false, false]);
    await click('stage-' + stage);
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
