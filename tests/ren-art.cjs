'use strict';
// Run with Playwright and Chrome. Sample the
// simulation itself so a new course can't silently invalidate the art test.
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const {inputs,control}=require('./ren.cjs');

async function check({world,commands,scale,reduced,images,drift=false}) {
  const ensure=(ok,reason)=>{if(!ok)throw Error(world.aid+' '+reason)};
  const art={};
  for(const [key,uri] of Object.entries(images)){
    const img=new Image();
    img.src=uri;await img.decode();art[key]=img;
  }
  const frame=document.createElement('canvas'),g=new KazeRen(world);
  frame.width=1280*scale;frame.height=720*scale;
  const c=frame.getContext('2d',{willReadFrequently:true});
  c.scale(scale,scale);
  const read=(x,y,w,h)=>c.getImageData(x*scale,y*scale,w*scale,h*scale).data;
  const same=(a,b)=>a.every((v,i)=>v===b[i]);
  function draw(){
    c.clearRect(0,0,1280,720);
    const state=JSON.stringify(g);
    KazeRenArt.draw(c,art,g,reduced);
    ensure(JSON.stringify(g)===state,'drawing changed play');
    ensure(c.getTransform().a===scale&&c.getTransform().e===0&&c.lineCap==='butt'&&
      c.globalAlpha===1&&c.globalCompositeOperation==='source-over','leaked drawing state');
    const data=read(0,0,1280,720);
    for(let i=3;i<data.length;i+=4)if(data[i]!==255)throw Error('Gap in painted background');
    return data;
  }
  const start=draw(),seen=new Set(),rail=[];
  ensure(same(start,draw()),'paused drawing changed');
  g.time+=.31;
  ensure(same(start,draw())===reduced,'weather and rig motion');
  g.time-=.31;
  for(const cmd of commands){
    g.step(1/120,cmd);
    const cue=g.phase!=='sail'?'rail'+g.knocks:g.hit?'hit':g.retryAt>=0?'retry':
      g.line>0&&!g.rescued?'throw':g.boat.result==='miss'?'miss':
      g.rescueTime>.8?'tow':g.boost?'boost':g.sheltered?'reefed':g.next?.kind;
    if(!cue||seen.has(cue))continue;
    seen.add(cue);draw();
    if(g.phase!=='sail')rail.push({
      hand:read(464,480,304,88),chime:read(96,96,176,120)
    });
    if(cue==='throw'){
      // Check both port and starboard. An early sail position hid the little
      // boat in the neutral crossing even when the player had it in reach.
      const left=g.boat.x<640, pixels=read(left?12:1092,280,176,128);
      let warm=0;
      for(let i=0;i<pixels.length;i+=4)if(pixels[i]>181&&pixels[i+1]>112&&pixels[i+2]<184)warm++;
      ensure(warm>300*scale*scale,'boat obscured by sail');
    }
  }
  ensure(g.done&&rail.length===3,'rail phases');
  // Both strikes meet the same wood. In reduced motion the two illuminated
  // fish distinguish the count without particles or camera movement.
  ensure(!same(rail[0].hand,rail[1].hand)&&!same(rail[0].hand,rail[2].hand),'hand did not drop');
  ensure(!same(rail[0].chime,rail[1].chime)&&!same(rail[1].chime,rail[2].chime),'missing bell response');
  ensure(drift ? seen.has('hit')&&seen.has('retry')&&seen.has('miss') :
    ['reef','wind','boost','squall','reefed','boat','throw','tow'].every(cue=>seen.has(cue)),'missing crossing cue');
  console.log(world.aid,frame.width,frame.height,{reduced},[...seen].join(', '));
}

(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {
    const page=await browser.newPage({offline:true});
    page.on('console',message=>console.log(message.text()));
    const images={};
    for(const key of ['cliff','tide','tempest','ship','embrace','fist','rail','bell']){
      const file=['cliff','tide'].includes(key)?key:'film-'+key;
      images[key]='data:image/webp;base64,'+fs.readFileSync(path.join(__dirname,'../art',file+'.webp')).toString('base64');
    }
    for(const file of ['film-art','film-sea','ren-physics','ren','ren-art-sea','ren-art-rail','ren-art']){
      await page.addScriptTag({path:path.join(__dirname,'../src',file+'.js')});
    }
    for(const aid of ['neutral','gale','beacon']){
      const world={aid,signal:aid!=='neutral',helped:aid!=='neutral'};
      const reduced=aid==='beacon',scale=aid==='neutral'?1:.375;
      await page.evaluate(check,{world,commands:inputs(world),scale,reduced,images});
    }
    const commands=[],g=new KazeRen();
    while(!g.done&&g.time<85){
      const cmd=g.deaths?control(g,false):{};
      g.step(1/120,cmd);commands.push(cmd);
    }
    await page.evaluate(check,{world:{aid:'neutral'},commands,scale:.375,reduced:false,images,drift:true});
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
