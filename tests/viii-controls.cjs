'use strict';

// node tests/viii-controls.cjs [path/to/KAZE.html]
// #test controls the voyage clock. Use the ordinary URL for live input,
// since controller polling and input sampling happen on animation frames.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const {control} = require('./ren.cjs');
const url = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')));
const mode = (page, name) => page.locator('#frame[data-mode="' + name + '"]').waitFor();
const save = page => page.evaluate(() => localStorage.getItem('kaze.v1'));

async function standalone(page) {
  await page.goto(url.href + '#test');
  await page.waitForFunction(() => window.qa?.mode === 'title');
  // Free play must leave even a pending campaign crossing untouched.
  const saved = await page.evaluate(() => {
    const stats = {time:52, motes:42, seals:2, bestStreak:16, deaths:0};
    let prefs = KazeJourneys.finish(KazeJourneys.load(null), 0, stats);
    prefs = KazeJourneys.choose(prefs, 0, 'gale');
    prefs = KazeJourneys.finish(prefs, 4, stats);
    if (!KazePaths.renPending(prefs.paths)) throw new Error('Missing pending crossing');
    const raw = JSON.stringify(prefs);
    localStorage.setItem('kaze.v1', raw);
    return raw;
  });
  await page.reload();
  await page.waitForFunction(() => window.qa?.mode === 'title');
  await page.locator('#menu [data-action=free]').click();
  await mode(page, 'free');
  await page.locator('[data-action=ren]').click();
  await mode(page, 'ren');
  const time = () => page.evaluate(() => qa.ren.time);
  await page.evaluate(() => qa.advance(Array(120).fill({move:1, jump:true})));
  const before = await time();
  assert.ok(Math.abs(before - 1) < 1e-6);
  await page.keyboard.press('Escape');
  await mode(page, 'pause');
  await page.evaluate(() => qa.advance(Array(120).fill({move:-1})));
  assert.equal(await time(), before, 'Paused crossing advanced');
  await page.keyboard.press('Escape');
  await mode(page, 'ren');
  await page.keyboard.press('r');
  assert.equal(await time(), before, 'R reset elapsed time');
  assert.deepEqual(await page.evaluate(() => [qa.ren.x, qa.ren.distance, qa.ren.trim]), [640, 0, 0]);
  await page.evaluate(() => qa.advance(Array(700).fill({move:0})));
  const after = await time();
  await page.keyboard.press('r');
  assert.equal(await time(), after);
  assert.deepEqual(await page.evaluate(() => [qa.ren.x, qa.ren.ahead, qa.ren.deaths]), [640, 2.5, 1]);
  await page.keyboard.press('Escape');
  await page.locator('[data-action=restart]').click();
  await mode(page, 'ren');
  assert.equal(await time(), 0, 'Pause restart did not restart the crossing');

  const ref = new KazeRen(await page.evaluate(() => qa.ren.world)), frames = [];
  while (ref.phase === 'sail' && ref.time < 90) {
    const cmd = control(ref, false);
    ref.step(1 / 120, cmd);
    frames.push(cmd);
  }
  assert.equal(ref.phase, 'knock');
  const result = await page.evaluate(commands => {
    const g = qa.ren;
    const advance = (ticks, jump = false) => qa.advance(Array(ticks).fill({move:0, jump, dash:false}));
    // Steer through the storm without taking the rescue. Holding the
    // first knock across multiple beats must not answer automatically.
    const labels = new Set(), jump = document.querySelector('[data-press=jump]');
    for (let i = 0; i < commands.length; i += 120) {
      labels.add(jump.getAttribute('aria-label'));
      qa.advance(commands.slice(i, i + 120));
    }
    labels.add(jump.getAttribute('aria-label'));
    const arrival = [g.phase, g.knocks, g.rescued];
    advance(120, true);
    const first = [g.phase, g.knocks, g.answered];
    advance(60);
    advance(1, true);
    advance(600);
    return {labels:[...labels], arrival, first, end:[g.knocks, g.answered, g.done]};
  }, frames);
  assert.deepEqual(result, {labels:['Sail', 'Line', 'Knock'], arrival:['knock', 0, false],
    first:['knock', 1, false], end:[2, true, true]});
  await mode(page, 'free');
  assert.equal(await save(page), saved, 'Standalone answer consumed campaign progress');
  return saved;
}

async function touch(page) {
  await page.locator('#menu [data-action=free]').tap();
  await mode(page, 'free');
  await page.locator('[data-action=ren]').tap();
  await mode(page, 'ren');
  assert.ok(await page.locator('[data-press=attack]').isHidden());
  const session = await page.context().newCDPSession(page);
  const point = async (control, id) => {
    const rect = await page.locator('[data-press=' + control + ']').boundingBox();
    assert.ok(rect, 'Missing Ren touch control ' + control);
    return {id, x:rect.x + rect.width / 2, y:rect.y + rect.height / 2};
  };
  const left = await point('left', 1), sail = await point('jump', 2);
  const send = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', {type, touchPoints});
  await send('touchStart', left);
  await send('touchStart', left, sail);
  await page.waitForFunction(() => window.ship?.steer < -.9 && ship.sheltered && ship.x < 640);
  assert.equal(await page.locator('#touch .down').count(), 2);
  await send('touchEnd');
  await page.waitForFunction(() => !ship.holding && Math.abs(ship.steer) < .05);
  await page.locator('#pause').tap();
  await mode(page, 'pause');
  await page.locator('[data-action=ren-skip]').tap();
  await mode(page, 'free');
  await session.detach();
}

async function keyboard(page) {
  await page.locator('[data-action=ren]').focus();
  await page.keyboard.press('Enter');
  await mode(page, 'ren');
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('Space');
  await page.waitForFunction(() => ship.steer > .9 && ship.x > 640 && ship.sheltered);
  await page.keyboard.press('Escape');
  await mode(page, 'pause');
  await page.keyboard.up('Space');
  await page.keyboard.up('ArrowRight');
  await page.keyboard.press('Escape');
  await mode(page, 'ren');
  await page.waitForFunction(() => !ship.holding && Math.abs(ship.steer) < .05);
  await page.keyboard.press('Escape');
  await page.locator('[data-action=ren-skip]').click();
  await mode(page, 'free');
}

async function controller(page) {
  await page.evaluate(() => {
    window.pad = {id:'Xbox Wireless Controller', index:1, mapping:'standard', connected:true,
      axes:[0,0,0,0], buttons:Array.from({length:17}, () => ({pressed:false}))};
    navigator.getGamepads = () => [null, pad];
    window.dispatchEvent(new Event('gamepadconnected'));
    window.ship = null;
  });
  const set = (x, ...buttons) => page.evaluate(({x, buttons}) => {
    pad.axes[0] = x;
    pad.buttons.forEach((b, i) => b.pressed = buttons.includes(i));
    return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, {x, buttons});
  await page.locator('[data-action=ren]').focus();
  await set(0, 0);
  await mode(page, 'ren');
  await page.waitForFunction(() => window.ship?.time > .15);
  assert.equal(await page.evaluate(() => ship.holding), false, 'Menu A carried over to the sail');
  await set(.54);
  await page.waitForFunction(() => Math.abs(ship.steer - .5) < .01);
  await set(.54, 14, 0);
  await page.waitForFunction(() => ship.steer < -.9 && ship.sheltered);
  await set(0, 9);
  await mode(page, 'pause');
  const frozen = await page.evaluate(() => ship.time);
  await set(0);
  assert.equal(await page.evaluate(() => ship.time), frozen);
  await set(0, 1);
  await mode(page, 'ren');
  await page.waitForFunction(t => ship.time > t && !ship.holding, frozen);
  const starts = await page.evaluate(() => window.crossings);
  await set(0, 3);
  await page.waitForFunction(t => ship.retryAt >= t && ship.time >= t, frozen);
  assert.equal(await page.evaluate(() => window.crossings), starts, 'Y restarted the whole crossing');
  await set(0);
  await set(0, 9);
  await mode(page, 'pause');
  await set(0);
  await page.locator('[data-action=ren-skip]').focus();
  await set(0, 0);
  await mode(page, 'free');
}

(async () => {
  const browser = await chromium.launch({channel:'chrome', headless:true});
  const errors = [];
  try {
    const page = await browser.newPage({offline:true, viewport:{width:844, height:390},
      hasTouch:true, isMobile:true, reducedMotion:'reduce'});
    page.setDefaultTimeout(12000);
    page.on('pageerror', error => errors.push(error));
    page.on('requestfailed', req => errors.push(new Error(req.url().slice(0, 180))));
    const saved = await standalone(page);
    // Changing the hash alone keeps the old document and its test clock.
    await page.evaluate(() => {location.hash = ''});
    await page.reload();
    await mode(page, 'title');
    await page.evaluate(() => {
      const step = KazeRen.prototype.step;
      window.crossings = 0;
      KazeRen.prototype.step = function () {
        if (this.time === 0) window.crossings++;
        window.ship = this;
        return step.apply(this, arguments);
      };
    });
    for (const check of [touch, keyboard, controller]) {
      await check(page);
      assert.equal(await save(page), saved, check.name + ' skip altered campaign progress');
    }
    if (errors.length) throw errors[0];
    console.log('Offline standalone Ren passed. Two knocks, pending save, touch, keyboard, Xbox, pause, retry, restart and skip checked.');
  } catch (error) {
    throw errors[0] || error;
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error); process.exitCode = 1});
