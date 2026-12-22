'use strict';
// Offline campaign shell. Only the initial saves and simulation clock are supplied.
// The menu, practice runs, exits and reset are driven through visible controls.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const url=pathToFileURL(path.resolve(process.argv[2]||'index.html')).href+'#test';
const {inputs}=require('./route.cjs');
const tides=require('./tides.cjs');
const wind=require('./wind.cjs');
async function check(browser,width,height,insets=false) {
  const touch=width<1000;
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,offline:true,
    reducedMotion:touch?'reduce':'no-preference'});
  p.setDefaultTimeout(15000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('requestfailed',req=>errors.push(req.url().slice(0,80)));
  await p.addInitScript(()=>{
    Object.defineProperty(document,'fullscreenEnabled',{value:false});
  });
  const el=key=>p.locator('[data-action="'+key+'"]:visible');
  const click=key=>touch?el(key).tap():el(key).click();
  const mode=want=>p.waitForFunction(w=>window.qa?.mode===w,want);
  const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('kaze.v1')));
  const reload=async raw=>{
    if(raw)await p.evaluate(raw=>localStorage.setItem('kaze.v1',JSON.stringify(raw)),raw);
    await p.reload();await mode('title');
    if(insets)await p.addStyleTag({content:'body{--left:47px;--right:47px;--bottom:21px}'});
    await p.evaluate(()=>window.dispatchEvent(new Event('resize')));
  };
  async function layout() {
    const issues=await p.evaluate(()=>{
      const frame=document.querySelector('#frame').getBoundingClientRect();
      const bad=[];
      for(const el of document.querySelectorAll('#paper,#paper button,#menu button,.letter,.ledger,.turn,.folio dl,.folio p,#premise')){
        const r=el.getBoundingClientRect();
        if(!r.width)continue;
        if(r.top<frame.top-1||r.left<frame.left-1||r.bottom>frame.bottom+1||r.right>frame.right+1||
           el.scrollWidth>el.clientWidth+2)bad.push([qa.mode,el.dataset.action||el.className,r.toJSON()]);
        if(el.matches('button:enabled')){
          for(const f of [.22,.5,.78]){
            const at=document.elementFromPoint(r.left+f*r.width,r.top+.5*r.height);
            if(!el.contains(at))bad.push([qa.mode,el.dataset.action,'obstructed',at?.id]);
          }
          if(r.height<24||r.width<24)bad.push([el.dataset.action,'too small']);
        }
      }
      return bad;
    });
    assert.deepEqual(issues,[],width+' layout '+JSON.stringify(issues));
  }
  const advance=frames=>p.evaluate(frames=>qa.advance(frames),frames);
  await p.goto(url);await mode('title');
  if(insets)await reload();
  await layout();
  await click('chapters');await layout();
  assert.equal(await p.locator('#levels button:enabled').count(),1);
  assert.equal(await p.locator('[data-action=wind]:visible').count(),0);
  await click('ahead');await layout();await click('chapters');await click('gallery');await layout();
  assert.equal(await p.locator('[data-action^=scene-]:enabled').count(),1);
  await click('chapters');await click('journal');await layout();
  assert.match(await p.locator('.letter').innerText(),/Aya/);
  assert.doesNotMatch(await p.locator('.letter').innerText(),/dead|died|loom/);
  for(const key of ['people','gear','records']){await click('read-'+key);await layout()}
  await click('title');await click('settings');await layout();
  for(const key of ['slow','sound','clock','ghost'])await click(key);
  await reload();
  const before=await save();
  assert.deepEqual([before.slow,before.mute,before.clock,before.ghost],[true,true,true,false]);
  await click('free');await layout();
  await click('practice-0');await mode('play');await click('pause');await click('restart');
  await advance(inputs(0));await mode('clear');await layout();
  assert.match(await p.locator('#paper').innerText(),/no progress saved/i);
  assert.deepEqual(await save(),before);
  assert.equal(await p.evaluate(()=>localStorage.length),1,'Practice must not write ghosts');
  await click('free');await click('title');
  const fleet=await p.evaluate(()=>{
    let prefs=KazeJourneys.load(null);
    for(let i=0;i<7;i++){
      prefs=KazeJourneys.finish(prefs,i,{seals:3,time:56,motes:31,world:{helped:true,signal:true}});
      if(i===4)prefs.paths=KazePaths.ren(prefs.paths,{answered:true,rescued:true});
      if([0,2,4].includes(i))prefs=KazeJourneys.choose(prefs,i,'beacon');
    }
    return prefs;
  });
  const old={...fleet,wind:[fleet.bests[0]]};
  delete old.windClears;
  await reload(old);
  assert.equal(await el('begin').textContent(),'Continue · IX');
  assert.match(await p.locator('#premise').innerText(),/Hanging Archive.*Aya/);
  await layout();await click('begin');await mode('story');
  assert.equal(await p.evaluate(()=>qa.movie.i),9);
  await click('skip');await mode('play');await advance(wind.inputs(8));await mode('clear');
  await layout();await reload();
  assert.equal(await el('begin').textContent(),'Continue · X');
  await click('begin');await click('skip');await mode('play');
  await advance(wind.inputs(9));await mode('story');
  assert.equal(await p.evaluate(()=>qa.movie.i),11);
  await click('skip');await mode('win');await layout();
  assert.match(await p.locator('#paper .echo').innerText(),/Aya.*son/);
  const complete=await save();assert.equal(complete.windClears,7);
  await reload();assert.equal(await el('begin').textContent(),'Journey Complete');
  await click('begin');await mode('chapters');await layout();
  assert.equal(await p.locator('.itinerary .stop:enabled').count(),11);
  await click('journal');await layout();
  assert.match(await p.locator('.letter').innerText(),/I let go/);
  for(let n=9;n>=0;n--){await click('letter-'+n);await layout()}
  await click('read-people');await layout();
  assert.match(await p.locator('.folio').innerText(),/towed/);
  await click('read-records');await layout();
  await click('read-gear');await layout();
  await click('gallery');await click('reel');
  assert.equal(await p.locator('[data-action^=scene-]:enabled').count(),4);
  await click('gallery');await click('chapters');await click('renew');await click('reset');
  await mode('story');await reload();
  const fresh=await save();
  assert.equal(fresh.clears,0);assert.equal(fresh.windClears,0);
  assert.deepEqual(fresh.wind,complete.wind);assert.deepEqual(fresh.bests,complete.bests);
  assert.equal(await el('begin').textContent(),'Begin Journey');
  await click('journal');assert.doesNotMatch(await p.locator('.letter').innerText(),/I let go/);
  await click('chapters');await layout();
  assert.equal(await p.locator('.stop.current').getAttribute('data-action'),'stage-0');
  if(width===568){
    // A direct Wind clear can reveal the homecoming, never grant a VII clear.
    const empty=await p.evaluate(()=>KazeJourneys.load(null));
    await reload({...empty,wind:complete.wind,windClears:7,mute:true});
    await click('journal');await click('read-people');await layout();
    assert.match(await p.locator('.folio').innerText(),/Kept a light/);
    assert.doesNotMatch(await p.locator('.folio').innerText(),/missing|searching/i);
    await click('chapters');assert.ok(await el('stage-6').isDisabled());
    await click('wind');await click('reel');await click('scene-11');
    for(const [t,n] of [[13.5,0],[14.75,1],[15.25,2],[15.75,3],[14,0]]){
      await p.evaluate(t=>qa.seekStory(t),t);
      assert.equal(await p.locator('#caption').textContent(),'');
      assert.equal(await p.locator('#knocks').textContent(),Array(n).fill('Tap').join(' · '));
    }
    await p.evaluate(()=>qa.seekStory(16.55));
    assert.match(await p.locator('#caption').textContent(),/I hear you, Mother/);
    assert.equal(await p.locator('#knocks').textContent(),'');

    // Save predating Ren. Replaying V opens the crossing with an existing
    // harbor decision. Resume it after reload and see The signal only once.
    const legacy={...empty,clears:31,unlocked:5,bests:[...fleet.bests.slice(0,5),null,null],
      paths:{v:1,marks:[1,1,1,1,1,0,0],choices:['gale','beacon','gale']}};
    await reload(legacy);await click('chapters');
    assert.match(await p.locator('.itinerary').innerText(),/Earlier voyage/);
    await click('stage-4');await click('skip');await advance(tides.inputs(4));await mode('ren');
    await reload();await click('begin');await mode('ren');await click('pause');
    await click('ren-skip');await mode('skipRen');await layout();
    await click('resume');await mode('ren');await click('pause');await click('ren-skip');
    await click('confirm-skip');await mode('story');
    assert.equal(await p.evaluate(()=>qa.movie.i),5);
    await click('skip');await mode('play');assert.equal(await p.evaluate(()=>qa.game.stage),5);

    // Replaying V between the voyage and the choice must keep that order.
    const interrupted=await save();
    interrupted.paths.choices[2]=null;
    await reload(interrupted);await click('chapters');await layout();
    assert.match(await p.locator('.mapNote').innerText(),/choice open/);
    assert.ok((await el('begin').boundingBox()).height>=35);
    await click('stage-4');await click('skip');await advance(tides.inputs(4));await mode('story');
    assert.equal(await p.evaluate(()=>qa.movie.i),5);await click('skip');await mode('choice');
    await p.locator('[data-choice=gale]').tap();await mode('clear');
    await click('next');await mode('play');assert.equal(await p.evaluate(()=>qa.game.stage),5);
  }
  assert.deepEqual(errors,[]);
  await p.close();console.log(width+'×'+height,'journal, progress, free play, old saves, both endings and reset passed');
}
(async()=>{
  const b=await chromium.launch({channel:'chrome',headless:true});
  try{for(const size of [[568,320],[844,390,true],[1280,720]])await check(b,...size)}
  finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
