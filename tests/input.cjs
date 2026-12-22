'use strict';

// Optional Playwright + local Chrome. Real-time playback, no #test clock.
// node tests/input.cjs [path/to/KAZE.html]
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const url = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')));

async function open(browser, errors, touch = false, padAtBoot = false) {
  const page = await browser.newPage({hasTouch: touch,
    viewport: touch ? {width: 844, height: 390} : {width: 1280, height: 720}});
  await page.context().setOffline(true);
  page.on('pageerror', error => errors.push(error));
  page.on('requestfailed', req => errors.push(new Error(req.url().slice(0, 180) + ' ' + req.failure()?.errorText)));
  page.setDefaultTimeout(5000);
  if (padAtBoot) await page.addInitScript(() => {
    window.pad = {id: 'Xbox Wireless Controller', index: 1, connected: true,
      mapping: 'standard', axes: [0,0,0,0],
      buttons: Array.from({length: 17}, () => ({pressed: false}))};
    navigator.getGamepads = () => [null, pad.connected ? pad : null];
  });
  await page.goto(url.href);
  if (errors.length) throw errors[0];
  // Observe the same instances used by real rendering and audio events.
  await page.evaluate(() => {
    const {draw, event} = KazeWorld.prototype, unlock = KazeAudio.prototype.unlock;
    KazeWorld.prototype.draw = function () {
      if (window.run !== this.g) window.actions = [];
      window.run = this.g;
      return draw.apply(this, arguments);
    };
    KazeWorld.prototype.event = function (type) {
      if (type === 'respawn') window.actions = [];
      if (['jump', 'double', 'blade', 'dash'].includes(type)) window.actions.push(type);
      return event.apply(this, arguments);
    };
    KazeAudio.prototype.unlock = function () {
      window.soundtrack = this;
      return unlock.apply(this, arguments);
    };
  });
  return page;
}

const mode = (page, name) => page.locator('#frame[data-mode="' + name + '"]').waitFor();
const sound = (page, state) => page.waitForFunction(s => window.soundtrack?.ctx?.state === s, state);
const actions = page => page.evaluate(() => window.actions);
const dash = page => page.waitForFunction(() =>
  window.actions.includes('dash') && run.player.dashing && !run.player.canDash);

async function shortcut(page, id, method) {
  await page.locator('#menu [data-action=chapters]')[method]();
  await page.locator('#ahead')[method]();
  await page.locator('#' + id)[method]();
  await mode(page, 'story');
  await page.locator('#skip')[method]();
  await mode(page, 'play');
}

async function jumpAgain(page, rapid) {
  const keys = page.keyboard;
  await keys.down('Space');
  await page.waitForFunction(() => !run.player.grounded && run.player.vy > 0);
  assert.equal(await page.evaluate(() => run.player.canDash), true, 'Holding consumed the wind dash');
  if (rapid) {
    // Dispatch both transitions in one browser task. No physics tick can
    // sample the released key in between, even on a fast machine.
    await page.evaluate(() => {
      for (const type of ['keyup', 'keydown']) {
        window.dispatchEvent(new KeyboardEvent(type, {code: 'Space', key: ' ', bubbles: true}));
      }
    });
  } else {
    await keys.up('Space');
    await page.waitForFunction(() => !run.lastJump);
    await keys.down('Space');
  }
  await dash(page);
  await keys.up('Space');
  assert.deepEqual(await actions(page), ['jump', 'dash']);
  await page.waitForFunction(() => run.player.grounded && run.player.canDash);
}

async function keyboard(page) {
  const keys = page.keyboard;
  await keys.press('Enter');
  await mode(page, 'story');
  await keys.press('Space');
  await mode(page, 'play');
  await keys.down('ArrowRight');
  await page.waitForFunction(() => run.player.x >= 410);
  await keys.down('Space');
  await page.waitForFunction(() => run.player.vy < 0 && run.player.y < 480);
  await keys.down('Space'); // An auto-repeat while held must not jump again.
  await page.waitForFunction(() => run.standing === run.level.platforms[1]);
  await keys.up('Space');
  assert.deepEqual(await actions(page), ['jump']);
  assert.equal(await page.evaluate(() => run.deaths), 0);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await mode(page, 'pause');
  const frozen = await page.evaluate(() => run.time);
  await sound(page, 'suspended');
  await page.locator('[data-action=slow]').click();
  await page.locator('[data-action=clock]').click();
  assert.equal(await page.evaluate(() => run.time), frozen);
  await keys.press('Escape');
  await mode(page, 'play');
  await page.locator('#timer').waitFor();
  await page.waitForFunction(t => run.time > t + .24, frozen);
  const slowed = await page.evaluate(() => ({speed: run.player.vx, t: run.time, clock: run.clock}));
  assert.equal(slowed.speed, 0, 'blur should release held movement');
  assert.ok(Math.abs((slowed.t - frozen) / (slowed.clock - frozen) - .75) < .001);
  await keys.up('ArrowRight');
  await keys.press('r');
  await page.waitForFunction(() => run.deaths === 1 && run.player.x === run.level.start.x);
  const start = await page.evaluate(() => run.time);
  for (const key of ['ShiftLeft', 'ShiftRight', 'x', 'j']) await keys.press(key);
  await page.waitForFunction(t => run.time > t + .1, start);
  assert.deepEqual(await actions(page), [], 'Unexpected action in chapter I');
  assert.ok(await page.evaluate(() => run.player.x === run.level.start.x && run.player.grounded));
  await jumpAgain(page, false);
  await keys.press('r');
  await jumpAgain(page, true);
  await keys.press('Escape');
  await sound(page, 'suspended');
  await page.locator('[data-action=title]').click();
  await mode(page, 'title');
  await sound(page, 'running');
  // Allow short releases to fade before looking for leftover gameplay sounds.
  await page.waitForFunction(t => soundtrack.ctx.currentTime > t + .23,
    await page.evaluate(() => soundtrack.ctx.currentTime));
  const menu = await page.evaluate(() => ({theme: soundtrack.index, timer: !!soundtrack.timer,
    activeEffects: [...soundtrack.voices].filter(v => !v.music).length}));
  assert.equal(menu.theme, 0);
  await keys.press('m');
  await sound(page, 'suspended');
  await keys.press('m');
  await sound(page, 'running');
  console.log('Single, repeat and rapid wind dashes, blur, pause, pace, timer, retry and mute passed. Title audio', menu);
}

async function gamepad(page) {
  // A controller already exposed when this file loads must work without
  // receiving gamepadconnected. Leave slot zero empty like a second player.
  await page.locator('#controller').waitFor();
  assert.match(await page.locator('#padName').textContent(), /Xbox/);
  const focus = id => page.waitForFunction(id => document.activeElement.id === id, id);
  await focus('begin');
  const set = (x, ...ids) => page.evaluate(({x, ids}) => {
    pad.axes[0] = x;
    pad.buttons.forEach((b, i) => b.pressed = ids.includes(i));
    return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, {x, ids});
  const speed = value => page.waitForFunction(value => Math.abs(run.player.vx - value) < .01, value);
  const focusMap = () => page.waitForFunction(() => document.activeElement.dataset.action === 'chapters');
  async function jumpAhead() {
    await set(0, 13);
    await focusMap();
    await set(0, 0);
    await mode(page, 'chapters');
    // Walk the visible map buttons using only D-pad input.
    const count = await page.locator('#paper button:visible:enabled').count();
    for (let i = 0; i < count; i++) {
      if (await page.locator('#ahead').evaluate(el => el === document.activeElement)) break;
      await set(0);
      await set(0, 15);
    }
    await focus('ahead');
    await set(0);
    await set(0, 0);
    await mode(page, 'ahead');
    await focus('wake');
  }
  await jumpAhead();
  await set(0);
  await set(0, 13);
  await focus('act2');
  await set(0, 0);
  await mode(page, 'story');
  await set(0, 1);
  await mode(page, 'title');
  await focus('begin');
  await jumpAhead();
  for(const name of ['act2','act3']){
    await set(0);
    await set(0,13);
    await focus(name);
  }
  await set(0,0);
  await mode(page,'wind');
  await page.waitForFunction(()=>document.activeElement.dataset.action==='continue-wind');
  await set(0);
  await set(0,0);
  await mode(page,'story');
  await set(0);
  await set(0,0);
  await mode(page,'play');
  await page.waitForFunction(()=>run.stage===7 && run.time>.13);
  await set(0);
  await set(0,9);
  await mode(page,'pause');
  await page.locator('#paper [data-action=title]').click();
  await set(0);
  await mode(page,'title');
  // Every title action must be reachable in either direction.
  const order = ['begin','chapters','journal','dojo','free','settings','guide'];
  for (const direction of [13, 12]) {
    for (const action of direction === 13 ? order.slice(1) : order.slice(0, -1).reverse()) {
      await set(0);
      await set(0, direction);
      assert.equal(await page.evaluate(() => document.activeElement.dataset.action), action);
    }
  }
  await set(0, 0);
  await mode(page, 'story');
  assert.ok(Number(await page.locator('#storySeek').inputValue()) < 5, 'Controller skipped the opening storm');
  await set(0);
  await set(0, 0);
  await mode(page, 'play');
  await page.waitForFunction(() => run.time > .13);
  assert.deepEqual(await actions(page), [], 'Held A carried over from the story');
  assert.match(await page.locator('#hint').innerText(), /RB/);
  await set(.15);
  assert.equal(await page.evaluate(() => run.player.x), 250, 'Stick drift moved the player');
  await set(.54);
  await speed(200);
  await set(-.54);
  await speed(-200);
  await set(.94);
  await speed(400);
  await set(.8, 14);
  await speed(-400);
  await set(0, 15);
  await speed(400);
  await set(0, 3);
  await page.waitForFunction(() => run.deaths === 1);
  await set(0);
  await set(0, 0);
  await page.waitForFunction(() => run.player.vy < 0);
  await set(0, 0, 2);
  assert.deepEqual(await actions(page), ['jump'], 'X should be inactive in chapter I');
  await set(0);
  await set(0, 0);
  await dash(page);
  assert.deepEqual(await actions(page), ['jump', 'dash']);
  await set(0, 9);
  await mode(page, 'pause');
  await set(0, 1);
  await mode(page, 'play');
  await set(0, 3);
  await page.waitForFunction(() => run.deaths === 2);
  await set(0);
  await set(0, 5);
  await dash(page);
  assert.deepEqual(await actions(page), ['dash'], 'RB should dash from the ground');
  await set(0);

  // Losing the active device must freeze gameplay. Reconnecting alone must
  // not advance the clock or dismiss the pause screen.
  await page.evaluate(() => {
    pad.connected = false;
    window.dispatchEvent(new Event('gamepaddisconnected'));
  });
  await mode(page, 'pause');
  assert.match(await page.locator('#paper').innerText(), /disconnected/i);
  const frozen = await page.evaluate(() => run.time);
  await page.evaluate(() => {
    pad.connected = true;
    window.dispatchEvent(new Event('gamepadconnected'));
  });
  await set(0);
  assert.equal(await page.evaluate(() => run.time), frozen);
  await set(0, 0);
  await mode(page, 'play');
  await set(0);
  await set(0, 9);
  await mode(page, 'pause');
  await set(0);
  await page.locator('[data-action=title]').click();
  await mode(page, 'title');

  // Start each attack with a fresh chapter so cooldowns cannot mask a binding.
  for (const key of ['x', 'j', 'pad']) {
    await shortcut(page, 'wake', 'click');
    assert.equal(await page.evaluate(() => run.stage), 3);
    await page.keyboard.press('ShiftLeft');
    await page.keyboard.press('ShiftRight');
    await page.waitForFunction(t => run.time > t + .1, await page.evaluate(() => run.time));
    assert.deepEqual(await actions(page), [], 'Shift should be unbound');
    if (key === 'pad') await set(0, 2);
    else await page.keyboard.press(key);
    await page.waitForFunction(() => window.actions.includes('blade'));
    assert.deepEqual(await actions(page), ['blade']);
    await page.keyboard.press('Escape');
    await mode(page, 'pause');
    await page.locator('[data-action=title]').click();
    await mode(page, 'title');
  }
  await set(0);
  await page.evaluate(() => {pad.connected = false});
  await page.locator('#controller').waitFor({state: 'hidden'});
  await page.evaluate(() => {
    Object.assign(pad, {id: 'Arcade joystick', mapping: '', connected: true});
    window.dispatchEvent(new Event('gamepadconnected'));
  });
  assert.match(await page.locator('#padName').textContent(), /Joystick/);
  await set(0, 0);
  await mode(page, 'story');
  await set(0);
  await set(0, 0);
  await mode(page, 'play');
  await set(.54);
  await speed(200);
  await set(0, 0);
  await page.waitForFunction(() => window.actions.includes('jump'));
  await page.close();
  console.log('Mock Xbox / joystick startup, analog tilt, D-pad, A, RB, X, B, Y, Menu and reconnection passed.');
}

async function touch(page) {
  await page.locator('#begin').tap();
  await mode(page, 'story');
  await page.locator('[data-action=skip]').tap();
  await mode(page, 'play');
  assert.equal(await page.locator('[data-press=dash]').count(), 0);
  const attack = page.locator('[data-press=attack]');
  assert.ok(await attack.isHidden(), 'Attack should be hidden in chapter I');
  const session = await page.context().newCDPSession(page);
  const point = async (key, id) => {
    const rect = await page.locator('[data-press=' + key + ']').boundingBox();
    assert.ok(rect, 'Missing ' + key + ' touch control');
    return {id, x: rect.x + rect.width / 2, y: rect.y + rect.height / 2};
  };
  const right = await point('right', 1), jump = await point('jump', 2);
  const send = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', {type, touchPoints});
  await send('touchStart', right);
  await page.waitForFunction(() => run.player.x > 285);
  await send('touchStart', right, jump);
  await page.waitForFunction(() => run.player.vy < 0 && run.player.vx > 0);
  assert.equal(await page.locator('#touch .down').count(), 2);
  assert.equal(await page.evaluate(() => run.player.canDash), true);
  await send('touchEnd');
  await page.locator('[data-press=jump]').tap();
  await dash(page);
  assert.deepEqual(await actions(page), ['jump', 'dash']);
  await page.locator('#pause').tap();
  await mode(page, 'pause');
  await sound(page, 'suspended');
  assert.equal(await page.locator('#touch .down').count(), 0);
  await page.locator('[data-action=title]').tap();
  await mode(page, 'title');
  await shortcut(page, 'wake', 'tap');
  await attack.tap();
  await page.waitForFunction(() => window.actions.includes('blade'));
  assert.deepEqual(await actions(page), ['blade']);
  await page.locator('#pause').tap();
  await mode(page, 'pause');
  await page.locator('[data-action=title]').tap();
  await mode(page, 'title');
  await shortcut(page, 'act2', 'tap');
  assert.equal(await page.evaluate(() => run.stage), 4);
  assert.ok(await attack.isVisible(), 'Kite encounters need the blade in Act II');
  await page.close();
  console.log('Touch, story skip, simultaneous move/jump, wind dash, pause, dragon attack and Act II passed.');
}

async function pendingChoice(page) {
  await page.evaluate(() => {
    const stats = {time:42,motes:45,seals:2,bestStreak:15,deaths:0};
    const save = KazeJourneys.finish(KazeJourneys.load(null),0,stats);
    localStorage.setItem('kaze.v1',JSON.stringify(save));
  });
  await page.reload();
  await page.locator('#controller').waitFor();
  const set = button => page.evaluate(async i => {
    pad.buttons.forEach((b,j) => b.pressed = i === j);
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  },button);
  await set(0);
  await mode(page,'choice');
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.choice),'beacon');
  await set(15);
  assert.equal(await page.evaluate(()=>document.activeElement.dataset.choice),'gale');
  await set(0);
  await mode(page,'story');
  assert.equal(await page.evaluate(()=>KazePaths.outcome(JSON.parse(localStorage.getItem('kaze.v1')).paths).id),'g--');
  await set(9);
  assert.equal(await page.locator('#filmPause').getAttribute('aria-label'),'Resume scene');
  await set(0);
  await mode(page,'play');
  await page.close();
  console.log('Xbox pending decision, selection, scene pause and skip passed.');
}

async function main() {
  const browser = await chromium.launch({channel: 'chrome', headless: true});
  const errors = [];
  try {
    const page = await open(browser, errors);
    await keyboard(page);
    await page.close();
    await gamepad(await open(browser, errors, false, true));
    await pendingChoice(await open(browser, errors, false, true));
    await touch(await open(browser, errors, true));
    if (errors.length) throw errors[0];
  } catch (error) {
    throw errors[0] || error;
  } finally {
    await browser.close();
  }
}
main().catch(error => {console.error(error); process.exitCode = 1;});
