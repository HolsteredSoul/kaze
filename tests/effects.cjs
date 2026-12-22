'use strict';
// Diagnostic comparison at a fixed resolution. Drive the same route with each
// treatment under requestAnimationFrame. This is a browser timing sample.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {inputs}=require('./route.cjs');
const {inputs:tides}=require('./tides.cjs');
const {inputs:sail}=require('./ren.cjs');
const url=require('node:url').pathToFileURL(require('node:path').resolve(process.argv[2]||'index.html')).href;
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.context().setOffline(true);
  await page.goto(url+'#test');
  await page.waitForFunction(()=>window.qa?.mode==='title');
  for(let stage=0;stage<7;stage++){
   await page.click(stage?'[data-action=next]':'#begin');
   // The signal already played between Ren and the harbor choice.
   if(stage!==5)await page.click('[data-action=skip]');
   assert.deepEqual(await page.evaluate(()=>[qa.mode,qa.game.stage]),['play',stage]);
   const route=stage<3?inputs(stage):stage===3?require('./dragon.cjs').inputs():tides(stage);
   for(let n=0;n<2;n++){
    const enhanced=(stage+n)%2===0;
    const result=await page.evaluate(async ({enhanced,route})=>{
     const draw=KazeWorld.prototype.draw;
     let cost=0;
     KazeWorld.prototype.draw=function(){
       this.enhance=enhanced;
       const then=performance.now();
       draw.call(this);
       cost+=performance.now()-then;
     };
     await new Promise(r=>setTimeout(r,220));
     const dt=[];
     const elapsed=await new Promise(resolve=>{
       let start,prev,i=0;
       requestAnimationFrame(function frame(t){
         if(!start)start=t;
         if(prev)dt.push(t-prev);
         const j=Math.min(Math.round((t-start)*.12),960);
         qa.advance(route.slice(i,j));i=j;prev=t;
         if(j===960)resolve(t-start);
         else requestAnimationFrame(frame);
       });
     });
     KazeWorld.prototype.draw=draw;
     dt.sort((a,b)=>a-b);
     return {enhanced,fps:+(1000*dt.length/elapsed).toFixed(2),
       p95Ms:+dt[Math.ceil(dt.length*.95)-1].toFixed(2),
       over25:dt.filter(ms=>ms>25).length,frames:dt.length,
       meanSubmitMs:+(cost/(dt.length+1)).toFixed(3),deaths:qa.game.deaths};
    },{enhanced,route:route.slice(0,960)});
    assert.equal(result.deaths,0);
    assert.deepEqual(await page.evaluate(()=>[qa.mode,qa.game.stage,Math.round(qa.game.time*120)]),['play',stage,960]);
    console.log(JSON.stringify({stage:stage+1,...result}));
    if(n===0){
      await page.keyboard.press('Escape');
      await page.click('[data-action=restart]');
    }else{
      assert.deepEqual(await page.evaluate(f=>{
        const g=qa.game;
        qa.advance(f);
        return [g.done,g.deaths];
      },route.slice(960)),[true,0]);
      if(stage===4){
        // Ren plays between V and its choice, outside either timed segment.
        // Sail past the boat so VI keeps the original full set of vents.
        const world=await page.evaluate(()=>qa.ren.world);
        assert.deepEqual(await page.evaluate(f=>{
          const ren=qa.ren;
          qa.advance(f);
          return [qa.mode,qa.movie?.i,ren.answered,ren.rescued,ren.deaths];
        },sail(world,false)),['story',5,true,false,0]);
        await page.click('[data-action=skip]');
        assert.equal(await page.evaluate(()=>qa.mode),'choice');
      }
      if([0,2,4].includes(stage))await page.click('[data-choice='+(stage===2?'gale':'beacon')+']');
    }
   }
  }
  await page.click('[data-action=skip]');
  await page.locator('#frame[data-mode=win]').waitFor();
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
