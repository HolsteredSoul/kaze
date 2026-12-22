'use strict';

// Offline Chrome, ordinary game clock and real touch gestures.
// node tests/phone.cjs outputs/KAZE.html
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const url = pathToFileURL(resolve(process.argv[2] || 'index.html')).href;
const portrait = {width:390, height:844}, landscape = {width:844, height:390};
const mode = (page, name) => page.locator('#frame[data-mode="' + name + '"]').waitFor({state:'attached'});
const tap = (page, selector) => page.locator(selector).tap();

function fullscreen(api) {
  const log = window.phoneChecks = {requests:0, exits:0};
  const native = Element.prototype.requestFullscreen;
  const prefixed = api === 'webkit';
  let active = null;
  function change(element) {
    active = element;
    document.dispatchEvent(new Event(prefixed ? 'webkitfullscreenchange' : 'fullscreenchange'));
    if (!prefixed) return Promise.resolve();
  }
  function request(...args) {
    log.requests++;
    log.gesture = navigator.userActivation.isActive;
    if (api === 'native') {
      return native.apply(this, args).then(() => { log.result = 'entered'; }, error => {
        log.result = error.name;
        throw error;
      });
    }
    if (api === 'reject') return Promise.reject(new DOMException('Denied', 'NotAllowedError'));
    return change(this);
  }
  function exit() { log.exits++; return change(null); }
  if (api === 'native') {
    Element.prototype.requestFullscreen = request;
    return;
  }
  const standard = !prefixed && api !== 'unsupported';
  Element.prototype.requestFullscreen = standard ? request : undefined;
  Element.prototype.webkitRequestFullscreen = prefixed ? request : undefined;
  Element.prototype.webkitRequestFullScreen = undefined;
  document.exitFullscreen = standard ? exit : undefined;
  document.webkitExitFullscreen = prefixed ? exit : undefined;
  Object.defineProperties(document, {
    fullscreenEnabled: {value:standard}, webkitFullscreenEnabled: {value:prefixed},
    fullscreenElement: {get:() => standard ? active : null},
    webkitFullscreenElement: {get:() => prefixed ? active : null}
  });
}

async function prompt(page, visible) {
  const dialog = page.locator('#rotate[role=dialog]');
  await dialog.waitFor({state:visible ? 'visible' : 'hidden'});
  if (visible) {
    await page.getByRole('dialog', {name:/turn your phone to landscape/i}).waitFor();
    assert.ok(await page.locator('#touch').isHidden(), 'Touch controls remained active behind the prompt');
  }
  assert.equal(await page.locator('#frame').evaluate(el => el.inert), visible);
}

async function rotateInPlay(page, name) {
  await page.setViewportSize(portrait);
  await prompt(page, true);
  await mode(page, 'pause');
  await page.setViewportSize(landscape);
  await prompt(page, false);
  await mode(page, 'pause');
  await tap(page, '[data-action=resume]');
  await mode(page, name);
}

async function targets(page) {
  const boxes = await page.locator('#touch [data-press]').evaluateAll(buttons => buttons.map(button => {
    const {left, top, right, bottom, width, height} = button.getBoundingClientRect();
    const center = document.elementFromPoint(left + width / 2, top + height / 2);
    return {key:button.dataset.press, left, top, right, bottom, width, height, hittable:button.contains(center)};
  }));
  const {width, height} = page.viewportSize();
  assert.deepEqual(boxes.map(b => b.key).sort(), ['attack','jump','left','right']);
  for (const [i, b] of boxes.entries()) {
    const detail = width + '×' + height + ' ' + JSON.stringify(b);
    assert.ok(b.hittable && b.width >= 44 && b.height >= 44, detail);
    assert.ok(b.left >= 0 && b.top >= 0 && b.right <= width && b.bottom <= height, detail);
    for (const a of boxes.slice(0,i)) {
      assert.ok(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom,
        'Overlap with ' + a.key + ' at ' + detail);
    }
  }
}

async function steering(page) {
  const session = await page.context().newCDPSession(page);
  const point = async key => {
    const b = await page.locator('#touch [data-press=' + key + ']').boundingBox();
    return {id:1, x:b.x + b.width / 2, y:b.y + b.height / 2};
  };
  const send = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', {type, touchPoints});
  const held = (key, move) => page.waitForFunction(({key, move}) => {
    const down = [...document.querySelectorAll('#touch .down')];
    return phoneChecks.move === move && (key ? down.length === 1 && down[0].dataset.press === key : !down.length);
  }, {key, move});
  await send('touchStart', await point('left'));
  await held('left', -1);
  await send('touchMove', await point('right'));
  await held('right', 1);
  await send('touchCancel');
  await held(null, 0);
  // A second finger resting on the same key must not spend the air dash.
  const jump = await point('jump');
  await send('touchStart', jump);
  await page.waitForFunction(() => phoneChecks.jump);
  await send('touchStart', jump, {...jump, id:2, x:jump.x + 8});
  await page.evaluate(() => { phoneChecks.heldTicks = 0; });
  await page.waitForFunction(() => phoneChecks.heldTicks >= 8);
  await send('touchCancel');
  await page.waitForFunction(() => !phoneChecks.jump);
  assert.equal(await page.evaluate(() => phoneChecks.presses), 1);
  await session.detach();
}

async function dragon(page) {
  await tap(page, '#menu [data-action=chapters]');
  await tap(page, '#ahead');
  await tap(page, '#wake');
  await mode(page, 'story');
  await tap(page, '#skip');
  await mode(page, 'play');
}

async function running(page) {
  await page.evaluate(() => {
    const step = KazeGame.prototype.step;
    phoneChecks.heldTicks = phoneChecks.presses = 0;
    KazeGame.prototype.step = function (dt, cmd) {
      phoneChecks.move = cmd.move;
      if (cmd.jump && !phoneChecks.jump) phoneChecks.presses++;
      phoneChecks.jump = cmd.jump;
      phoneChecks.heldTicks = cmd.jump ? phoneChecks.heldTicks + 1 : 0;
      return step.apply(this, arguments);
    };
  });
  await prompt(page, false);
  await dragon(page);
  await page.waitForFunction(() => !!document.fullscreenElement);
  await targets(page);
  await tap(page, '#pause');
  await tap(page, '[data-action=clock]');
  await tap(page, '[data-action=resume]');
  async function timerFits() {
    const track = await page.locator('#track').boundingBox();
    const timer = await page.locator('#timer').boundingBox();
    const tools = await page.locator('#tools').boundingBox();
    assert.ok(track.x + track.width <= timer.x && timer.x + timer.width <= tools.x);
  }
  await timerFits();
  // Apply the space a cutout and a home bar would reserve on a wide phone.
  const safe = await page.addStyleTag({content:'body{--left:47px;--right:47px;--bottom:21px}'});
  await page.waitForFunction(() => document.querySelector('#frame').getBoundingClientRect().height <= 369);
  for (const area of ['#frame','#touch']) {
    const box = await page.locator(area).boundingBox();
    assert.ok(box.x >= 47 && box.x + box.width <= landscape.width - 47);
    assert.ok(box.y >= 0 && box.y + box.height <= landscape.height - 21);
  }
  await targets(page);
  await safe.evaluate(style => style.remove());
  await page.setViewportSize({width:568, height:320});
  await prompt(page, false);
  await targets(page);
  await timerFits();
  await tap(page, '#full');
  await page.waitForFunction(() => phoneChecks.exits === 1 && !document.fullscreenElement);
  await steering(page);
  await rotateInPlay(page, 'play');
  assert.equal(await page.evaluate(() => phoneChecks.requests), 1, 'Re-entered fullscreen after a manual exit');
}

async function sailing(page) {
  await prompt(page, true);
  await tap(page, '#rotateFull');
  await page.waitForFunction(() => !!document.webkitFullscreenElement);
  await page.setViewportSize(landscape);
  await prompt(page, false);
  await tap(page, '#menu [data-action=free]');
  await mode(page, 'free');
  await tap(page, '[data-action=ren]');
  await mode(page, 'ren');
  await rotateInPlay(page, 'ren');
  assert.equal(await page.evaluate(() => phoneChecks.requests), 1);
}

async function fallback(page) {
  await prompt(page, true);
  const full = page.locator('#rotateFull');
  assert.ok(await full.isHidden() || await full.isDisabled());
  await tap(page, '#portraitPlay');
  await prompt(page, false);
  await dragon(page);
  await targets(page);
  await tap(page, '#pause');
  await mode(page, 'pause');
}

async function story(page) {
  const clock = () => page.locator('#storySeek').evaluate(el => el.valueAsNumber);
  const advancing = from => page.waitForFunction(t => document.getElementById('storySeek').valueAsNumber > t + .1, from);
  async function still(t) {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.equal(await clock(), t, 'Story ran behind a prompt or lost a manual pause');
  }
  await tap(page, '#begin');
  await mode(page, 'story');
  await advancing(0);
  for (const paused of [false,true]) {
    if (paused) await tap(page, '#filmPause');
    await page.setViewportSize(portrait);
    await prompt(page, true);
    const t = await clock();
    await still(t);
    await page.setViewportSize(landscape);
    await prompt(page, false);
    if (paused) {
      await still(t);
      await tap(page, '#filmPause');
    }
    await advancing(t);
  }
  await tap(page, '#skip');
  await mode(page, 'play');
}

async function native(page) {
  await tap(page, '#begin');
  await mode(page, 'story');
  await page.waitForFunction(() => phoneChecks.result);
  const result = await page.evaluate(() => phoneChecks.result);
  if (result === 'entered') {
    assert.ok(await page.evaluate(() => document.fullscreenElement === document.documentElement));
    await tap(page, '#skip');
    await mode(page, 'play');
    await tap(page, '#full');
    await page.waitForFunction(() => !document.fullscreenElement);
  }
  console.log('Chrome native fullscreen:', result);
}

(async () => {
  const browser = await chromium.launch({channel:'chrome', headless:true});
  try {
    for (const [api, viewport, check] of [
      ['resolve', landscape, running], ['webkit', portrait, sailing],
      ['unsupported', portrait, fallback], ['reject', landscape, story], ['native', landscape, native]
    ]) {
      const page = await browser.newPage({viewport, hasTouch:true, isMobile:true, offline:true, reducedMotion:'reduce'});
      page.setDefaultTimeout(10000);
      const errors = [];
      page.on('pageerror', error => errors.push(error));
      page.on('requestfailed', request => errors.push(new Error(request.url().slice(0,150))));
      await page.addInitScript(fullscreen, api);
      try {
        await page.goto(url);
        assert.equal(await page.evaluate(() => phoneChecks.requests), 0);
        await check(page);
        if (api !== 'unsupported') assert.equal(await page.evaluate(() => phoneChecks.gesture), true);
        assert.deepEqual(errors, []);
        console.log('Phone', api, 'passed');
      } catch (error) {
        console.error('Phone', api, 'failed');
        throw errors[0] || error;
      } finally {
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch(error => {console.error(error); process.exitCode = 1});
