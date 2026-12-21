'use strict';

// Offline Chrome, real animation and audio clocks. No #test or media fixtures.
// node tests/playback.cjs [outputs/KAZE.html]
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const url = pathToFileURL(path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')));

function observe() {
  const unlock = KazeAudio.prototype.unlock;
  let audio;
  KazeAudio.prototype.unlock = function () {
    audio = this;
    return unlock.apply(this, arguments);
  };

  // Track decoded sources separately from the synthesized interlude score.
  // The opening and ending each get one stereo master. The six interludes get speech.
  const decoded = new WeakSet(), decode = BaseAudioContext.prototype.decodeAudioData;
  BaseAudioContext.prototype.decodeAudioData = async function (...args) {
    const buffer = await decode.apply(this, args);
    decoded.add(buffer);
    return buffer;
  };
  const proto = AudioBufferSourceNode.prototype, start = proto.start, stop = proto.stop;
  const active = new Map(), samples = new Float32Array(2048);
  const errors = [];
  let started = 0;
  proto.start = function () {
    const result = start.apply(this, arguments);
    if (!audio || this.context !== audio.ctx || !decoded.has(this.buffer)) return result;
    const scene = audio.storyPage, score = this.buffer.duration > 40;
    if (scene < 0 || score !== (scene === 0 || scene === 7)) errors.push('Unexpected decoded source in scene ' + scene);
    if (score && (active.size || this.buffer.numberOfChannels !== 2)) errors.push('Overlapping or mono master');
    const meter = this.context.createAnalyser();
    this.connect(meter);
    active.set(this, {meter, score, id: ++started, offset: arguments[1] || 0});
    this.addEventListener('ended', () => active.delete(this), {once:true});
    return result;
  };
  proto.stop = function (when = 0) {
    const result = stop.apply(this, arguments);
    // Ignore any natural end scheduled in advance. A scene change should
    // cancel the current track and pending lines, allowing a short fade.
    if (when <= this.context.currentTime + .1) active.delete(this);
    return result;
  };
  window.film = {
    errors,
    get ctx() { return audio?.ctx?.state; },
    get count() { return active.size; },
    get time() {
      const range = document.getElementById('storySeek');
      return range.valueAsNumber / Number(range.max) * KazeStory.duration(audio.storyPage);
    },
    audible(score) {
      for (const clip of active.values()) {
        if (clip.score !== score) continue;
        const {meter, id, offset} = clip;
        meter.getFloatTimeDomainData(samples);
        if (samples.some(v => Math.abs(v) > .015)) return {id,offset};
      }
      return null;
    }
  };
}

async function check(page) {
  const mode = name => page.locator('#frame[data-mode="' + name + '"]').waitFor();
  const key = name => page.keyboard.press(name);
  const time = () => page.evaluate(() => film.time);
  const focus = type => page.evaluate(type => window.dispatchEvent(new Event(type)), type);
  const audible = async (previous = 0, score = true) => {
    const clip = await page.waitForFunction(({previous,score}) => {
      if (film.ctx !== 'running') return false;
      const caption = document.getElementById('caption').textContent.trim();
      if (score ? caption || film.count !== 1 : !caption.includes('·')) return false;
      const source = film.audible(score);
      return source && source.id > previous && source;
    }, {previous,score});
    return clip.jsonValue();
  };
  const seek = seconds => page.locator('#storySeek').evaluate((range,t) => {
    range.valueAsNumber = t;
    range.dispatchEvent(new Event('input', {bubbles:true}));
  }, seconds);
  const button = async index => page.evaluate(async index => {
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    pad.buttons[index].pressed = true;
    await frame(); await frame();
    pad.buttons[index].pressed = false;
    await frame(); await frame();
  }, index);
  const quiet = async (state, frozen) => {
    await page.waitForFunction(s => film.ctx === s && !film.count, state);
    if (!frozen) return;
    const t = await time();
    await page.waitForFunction(start => performance.now() > start + 180, await page.evaluate(() => performance.now()));
    assert.equal(await time(), t, 'Story advanced while stopped');
    assert.equal(await page.evaluate(() => film.count), 0, 'Audio restarted while stopped');
  };

  await page.goto(url.href);
  await page.evaluate(observe);
  await key('Enter');
  await mode('story');
  const first = await audible();
  await key('p');
  await quiet('suspended', true);
  const paused = await time();
  await key('ArrowRight');
  assert.ok(Math.abs(await time() - paused - 5) < .15, 'Five-second forward seek');
  await key('ArrowLeft');
  assert.ok(Math.abs(await time() - paused) < .15, 'Five-second reverse seek');
  await seek(6);
  assert.ok(Math.abs(await time() - 6) < .15, 'Range seek');
  await quiet('suspended', true);
  await page.locator('#filmPause').click();
  const resumed = await audible(first.id);
  assert.ok(Math.abs(resumed.offset - 6) < .2, 'Intro resumed at the wrong offset');
  await focus('blur');
  await quiet('suspended', true);
  await focus('focus');
  const refocused = await audible(resumed.id);
  await key('m');
  await quiet('suspended', false);
  await page.waitForFunction(t => film.time > t + .25, await time());
  assert.equal(await page.evaluate(() => film.count), 0, 'Muted film restarted audio');
  await key('m');
  const unmuted = await audible(refocused.id);
  assert.ok(unmuted.offset > refocused.offset, 'Unmute replayed the opening');
  await key('Space');
  await mode('play');
  await quiet('running', false);
  assert.deepEqual(await page.evaluate(() => film.errors), []);

  // A completed legacy save should allow an independent gallery replay.
  await page.evaluate(() => localStorage.setItem('kaze.v1', JSON.stringify({
    bests:Array.from({length:7}, () => ({time:60, seals:3, motes:50})), unlocked:6
  })));
  await page.reload();
  await page.evaluate(observe);
  await page.locator('#menu [data-action=chapters]').click();
  await page.locator('[data-action=gallery]').click();
  // Cancel an active sentence with another line queued, then check the
  // instrumental ending starts alone and clears the previous caption.
  await page.locator('[data-action=scene-1]').click();
  await mode('story');
  const spoken = await audible(0, false);
  await key('Escape');
  await mode('gallery');
  await quiet('running', false);
  await page.locator('[data-action=scene-7]').click();
  await mode('story');
  const home = await audible(spoken.id);
  await page.evaluate(() => {
    window.pad = {id:'Xbox Wireless Controller', index:0, mapping:'standard', connected:true,
      axes:[0,0,0,0], buttons:Array.from({length:17},()=>({pressed:false}))};
    navigator.getGamepads = () => [pad];
    window.dispatchEvent(new Event('gamepadconnected'));
  });
  await button(9);
  await quiet('suspended', true);
  await seek(11);
  await button(15);
  assert.ok(Math.abs(await time() - 16) < .02, 'Gamepad seek between the two knocks');
  await button(9);
  const reply = await audible(home.id);
  assert.ok(Math.abs(reply.offset - 16) < .2, 'Gamepad resume restarted the signal');
  await seek(35);
  const late = await audible(reply.id);
  assert.ok(Math.abs(late.offset - 35) < .2, 'Running seek replayed the score');
  await key('Escape');
  await mode('gallery');
  await quiet('running', false);
  await page.locator('[data-action=scene-7]').focus();
  await button(0);
  await mode('story');
  const replay = await audible(late.id);
  assert.ok(replay.offset < 5 && await time() < 5, 'Gamepad replay skipped the first shot');
  await seek(43.65);
  await mode('gallery');
  await quiet('running', false);
  assert.deepEqual(await page.evaluate(() => film.errors), []);
}

(async () => {
  const browser = await chromium.launch({channel:'chrome', headless:true});
  try {
    const page = await browser.newPage({offline:true, viewport:{width:1280,height:720}});
    page.setDefaultTimeout(9000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('requestfailed', req => errors.push(req.url().slice(0, 120)));
    await check(page);
    assert.deepEqual(errors, []);
    console.log('Offline scores and speech, gamepad, pause, seek, focus, mute, skip, replay and gallery exit passed.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
