'use strict';

// Exercise the cinema, including the gallery after the final voyage.
// Pass --shots as a second argument to collect full-size review frames.
const assert = require('node:assert/strict');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const url = pathToFileURL(path.resolve(process.argv[2] || 'index.html'));
url.hash = 'test';
const shots = process.argv.includes('--shots');

async function check(browser, mobile) {
  const page = await browser.newPage({viewport: mobile ? {width:844,height:390} :
    {width:1280,height:720}, hasTouch:mobile, offline:true,
    reducedMotion:mobile ? 'reduce' : 'no-preference'});
  const errors = [];
  page.on('pageerror', error=>errors.push(error.message));
  page.on('requestfailed', request=>errors.push(request.url().slice(0,100)));
  page.setDefaultTimeout(9000);
  const shot = name => shots && page.screenshot({path:'work/p7/lead/'+(mobile?'small-':'')+name+'.png'});
  const click = key => page.locator('[data-action="'+key+'"]:visible').click();
  const mode = value => page.waitForFunction(want=>window.qa?.mode === want, value);
  const inside = async selector => {
    const bounds = await page.locator(selector).boundingBox(), screen=await page.locator('#frame').boundingBox();
    assert.ok(bounds&&bounds.y>=screen.y-1&&bounds.x>=screen.x-1&&
      bounds.x+bounds.width<=screen.x+screen.width+1&&bounds.y+bounds.height<=screen.y+screen.height+1,
      'Clipped '+selector+' '+JSON.stringify(bounds));
  };
  await page.goto(url.href);
  await mode('title');
  await shot('title');
  await click('chapters');
  await inside('#paper');
  await shot('chapters');
  await click('gallery');
  await mode('gallery');
  await inside('#paper');
  assert.equal(await page.locator('[data-action^="scene-"]:enabled').count(),1);
  await click('chapters');await click('ahead');
  await click('chapters');await click('gallery');
  assert.equal(await page.locator('[data-action^="scene-"]:enabled').count(),1,'Viewing shortcuts cannot unlock films');
  await page.evaluate(()=>localStorage.setItem('kaze.v1',JSON.stringify({
    bests:Array.from({length:7},()=>({time:59,seals:3,motes:51})), unlocked:6})));
  await page.reload();
  await mode('title');
  await click('chapters');
  await click('gallery');
  await mode('gallery');
  await shot('gallery');
  let captions=0;
  for(let i=0;i<8;i++){
    await click('scene-'+i);
    await mode('story');
    const film=i===0||i===7;
    const duration=await page.evaluate(()=>qa.movie.duration);
    assert.equal(duration,film?44:11);
    const cues=await page.evaluate(()=>{
      const times=[], {i,duration,outcome}=qa.movie;
      let previous='';
      for(let t=.1;t<duration;t+=.2){
        const line=KazeStory.caption(i,t,outcome);
        if(line!==previous&&line)times.push([t,line]);
        previous=line;
      }
      return times;
    });
    if(film){
      assert.deepEqual(cues,[],'The films have no dialogue or captions');
      for(const t of (i===0?[.8,6,13.5,24.25,32,39,43]:[1,6,15.75,16.25,19,22,28,36,40.5])){
        await page.evaluate(s=>qa.seekStory(s),t);
        assert.equal(await page.locator('#caption').textContent(),'','Stale film caption');
        assert.equal(await page.locator('#storySeek').inputValue(),String(t));
        await inside('#skip');
        await inside('#filmPause');
        await inside('#storySeek');
        await shot(i+'-'+t);
      }
    }else{
      assert.equal(cues.length,i===5?3:2);
      if(i===5)assert.equal(cues[0][1],'[Two knocks]');
    }
    for(const [t,line] of cues){
      await page.evaluate(s=>qa.seekStory(s),t);
      assert.equal(await page.locator('#caption').textContent(),line);
      captions++;
      await inside('#caption');
      await inside('#skip');
      await inside('#filmPause');
      assert.ok(await page.evaluate(()=>document.querySelector('#caption').getBoundingClientRect().right<=
        document.querySelector('#skip').getBoundingClientRect().left),'Skip covers text');
      if(shots&&line.includes('·')){
        await page.evaluate(s=>qa.seekStory(s+.9),t);
        await shot(i+'-'+Math.floor(t));
      }
    }
    await page.evaluate(()=>qa.seekStory(qa.movie.duration));
    await mode('gallery');
  }
  assert.equal(captions,13,'Two lines per interlude plus the signal');
  await click('chapters');
  await click('ahead');
  await click('act2');
  await mode('story');
  await page.evaluate(()=>qa.seekStory(qa.movie.duration));
  await mode('play');
  assert.deepEqual(await page.evaluate(()=>[qa.game.stage,qa.game.time,qa.game.clock,qa.game.goldPaper]),[4,0,0,true]);
  assert.equal(await page.locator('#hud #tally').isVisible(),true);
  await page.keyboard.press('Escape');
  await click('title');
  assert.equal(await page.locator('#begin').textContent(),'Continue · VIII');
  await click('chapters');
  await click('renew');
  await mode('renew');
  await click('reset');
  await page.keyboard.press('Space');
  await mode('play');
  assert.equal(await page.evaluate(()=>qa.game.stage),0);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('8 scenes,',captions,'captions, gallery, unlocks, clock and automatic scene exit passed',mobile?'at phone size with reduced motion.':'at 720p.');
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{await check(browser,false);await check(browser,true)}
  finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
