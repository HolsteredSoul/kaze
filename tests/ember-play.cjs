'use strict';

// Offline campaign feedback and two-thumb play of the final jump. The
// controls check runs on the ordinary URL with a paused browser clock.
const assert = require('node:assert/strict');
const {resolve} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const {inputs} = require('./tides.cjs');
const wind = require('./wind.cjs');
const url = pathToFileURL(resolve(process.argv[2] || 'index.html')).href;

function replay(stage) {
  const frames = inputs(stage), stops = [];
  const ref = new KazeGame(stage, type => {
    if (['release', 'ember', 'ring'].includes(type)) stops.push(Math.round(ref.time * 120));
  });
  for (const frame of frames) ref.step(1/120, frame);
  assert.equal(stops.length, stage === 5 ? 2 : 3);
  return {frames, stops};
}

async function profile(browser, viewport, route) {
  const phone = viewport.width < 1000;
  const page = await browser.newPage({viewport, offline:true, hasTouch:phone, isMobile:phone,
    reducedMotion:viewport.width === 568 ? 'reduce' : 'no-preference'});
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('requestfailed', r => errors.push(r.url().slice(0,120)));
  await page.addInitScript(route => {
    Object.defineProperty(document, 'fullscreenEnabled', {value:false});
    localStorage.setItem('kaze.v1', JSON.stringify({
      mute:true, ghost:false, clock:true, bests:Array.from({length:7}, () => ({time:80,seals:3,motes:51})),
      paths:{v:1,marks:[1,1,1,1,1,1,1],choices:[route,route,route]}
    }));
    window.lost = [];
    document.addEventListener('contextlost', e => lost.push(e.target.id), true);
  }, route);
  const click = selector => page.locator(selector+':visible')[phone ? 'tap' : 'click']();
  const action = name => click('[data-action="'+name+'"]');
  const close = async () => {
    assert.deepEqual(await page.evaluate(() => lost), []);
    assert.deepEqual(errors, []);
    await page.close();
  };
  return {page, click, action, close};
}

async function chapterPair(browser, viewport, route) {
  const {page, click, action, close} = await profile(browser, viewport, route);
  await page.goto(url+'#test');
  const mode = name => page.waitForFunction(name => window.qa?.mode === name, name);
  await mode('title');
  await action('chapters');
  await action('stage-5');
  await mode('story');
  assert.equal(await page.evaluate(() => qa.movie.i), 5);
  await action('skip');
  for (const stage of [5,6]) {
    await mode('play');
    const {frames, stops} = replay(stage);
    let tick = 0;
    async function to(end) {
      await page.evaluate(batch => qa.advance(batch), frames.slice(tick, end));
      tick = end;
    }
    assert.equal(await page.evaluate(() => qa.game.path.route), route);
    const marks = page.locator('#objectives i');
    assert.equal(await marks.count(), stage === 5 ? 1 : 3);
    assert.equal(await page.locator('#objectives .on').count(), 0);
    await click('#pause');
    await action('guide');
    assert.match(await page.locator('#paper .instructions').innerText(), stage === 5 ? /updraft/ : /ships/);
    await action('back');
    await action('resume');

    for (const [i,t] of stops.entries()) {
      await to(t-32);
      const hint = page.locator('#hint');
      assert.ok(await hint.isVisible());
      assert.match(await hint.innerText(), stage === 6 ? /gold ring/i : i ? /ember/i : /updraft/i);
      await to(t+30); // An intervening checkpoint or crystal must leave the cue readable.
      const notice = page.locator('#notice');
      assert.ok(await notice.isVisible());
      assert.equal(await notice.innerText(), stage === 5 ? ['The coal rises','Ember caught'][i]
        : ['3 ships free · Gate 1 / 3','6 ships free · Gate 2 / 3','The fleet is free'][i]);
      assert.equal(await page.locator('#objectives .on').count(), stage === 5 ? i : i+1);
      const fits = await page.evaluate(() => {
        const rect = el => el.getBoundingClientRect();
        const world = rect(document.getElementById('world'));
        // Beacon and Gale paint their banner at y=5..37 in 720 world units.
        const top = world.top + world.height * 37/720;
        const compass = document.getElementById('compass');
        return [...document.querySelectorAll('#objectives i')].every(el => {
          const b = rect(el);
          return b.top > top && b.bottom < world.bottom && b.left > world.left && b.right < world.right &&
            (compass.hidden || b.bottom <= rect(compass).top);
        });
      });
      assert.ok(fits, 'Route instructions or compass overlap the objectives');
      await page.screenshot({type:'jpeg',quality:55});
    }
    await to(frames.length);
    assert.deepEqual(await page.evaluate(() => [qa.game.done,qa.game.deaths]), [true,0]);
    if (stage === 5) {
      await mode('clear');
      assert.match(await page.locator('.echo').innerText(), /live coal/);
      await action('next');
      await mode('story');
      assert.equal(await page.evaluate(() => qa.movie.i), 6);
      await action('skip');
    } else {
      await mode('story');
      assert.equal(await page.evaluate(() => qa.movie.i), 7);
      await action('skip');
      await mode('win');
      await action('restart');
      await mode('play');
      assert.equal(await page.locator('#objectives .on').count(), 0);
    }
  }
  await close();
}

// Play the approach with recorded inputs, then make the jump and second
// press through Chrome's touch or keyboard input pipeline without #test.
async function liveCatch(browser, touch, reed=false) {
  const viewport = touch ? {width:568,height:320} : {width:1280,height:720};
  const {page, action, close} = await profile(browser, viewport, 'beacon');
  const start = new Date('2026-01-01T00:00:00Z');
  await page.clock.install({time:start});
  await page.goto(url);
  await action('chapters');
  if(reed)await action('wind');
  const launch=reed?'wind-0':'stage-5';
  await page.locator('[data-action="'+launch+'"]:visible').waitFor();
  await page.clock.pauseAt(new Date(+start+60000));
  const {frames, stops} = reed?{frames:wind.inputs(7)}:replay(5);
  // In the delta, take the second leap, just before the first reed.
  const jumps=frames.flatMap((cmd,i)=>cmd.jump&&!frames[i-1]?.jump?[i]:[]);
  const jump=reed?jumps[1]:jumps.find(i=>i>stops[0]);
  assert.ok(jump>0);
  await page.evaluate(() => {
    const draw = KazeWorld.prototype.draw;
    KazeWorld.prototype.draw = function () {
      window.runner = this.g;
      return draw.call(this);
    };
  });
  await action(launch);
  await action('skip');
  await page.evaluate(frames => {
    for (const cmd of frames) runner.step(1/120,cmd);
  }, frames.slice(0,jump));
  assert.ok(await page.evaluate(r => runner.player.grounded && (r?runner.song===0:runner.level.ember.caughtAt<0),reed));
  const cdp = await page.context().newCDPSession(page);
  async function point(key,id) {
    const b = await page.locator('#touch [data-press='+key+']').boundingBox();
    return {id,x:b.x+b.width/2,y:b.y+b.height/2};
  }
  const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const right = touch && await point('right',1), up = touch && await point('jump',2);
  if (touch) { await send('touchStart',right); await send('touchStart',right,up); }
  else { await page.keyboard.down('d'); await page.keyboard.down('Space'); }
  await page.clock.runFor(260);
  assert.equal(await page.evaluate(() => runner.player.grounded),false);
  if (touch) await send('touchEnd',up);
  else await page.keyboard.up('Space');
  await page.clock.runFor(110);
  if (touch) await send('touchStart',right,up);
  else await page.keyboard.down('Space');
  await page.clock.runFor(120);
  assert.ok(await page.evaluate(r => (r?runner.song===1:runner.level.ember.caughtAt>0) && !runner.deaths,reed));
  if (touch) await send('touchCancel');
  else { await page.keyboard.up('Space'); await page.keyboard.up('d'); }
  assert.equal(await page.locator('#notice').innerText(),reed?'Reed awake · 1 / 4':'Ember caught');
  await cdp.detach();
  await close();
}

(async () => {
  const browser = await chromium.launch({channel:'chrome',headless:true});
  try {
    await chapterPair(browser,{width:1280,height:720},'beacon');
    await chapterPair(browser,{width:844,height:390},'gale');
    await chapterPair(browser,{width:568,height:320},'beacon');
    await liveCatch(browser,false);
    await liveCatch(browser,true);
    await liveCatch(browser,false,true);
    await liveCatch(browser,true,true);
    console.log('Ember catches and reed dashes on keyboard and touch, all three rescues, guidance, phone layout, restarts and epilogue passed.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
