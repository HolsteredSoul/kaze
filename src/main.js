// Input, progression, menus and fixed-step clock. No external runtime.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const frame=$('frame'),canvas=$('world'),paper=$('paper'),veil=$('veil');
  const names=KazePaths.chapters.map(c=>c.name);
  const landscapes=KazePaths.chapters.map(c=>c.art);
  const numeral=KazePaths.chapters.map(c=>c.numeral);
  const dragon=3,finalStage=names.length-1,epilogue=names.length,step=1/120,testing=location.hash==='#test';
  // The reunion keeps film slot 7. Act III appends three courses and
  // four films without shifting any existing chapter, record or scene.
  const windStart=names.length,windFilm=epilogue+1;
  names.push(...KazeWind.names);
  numeral.push('VIII','IX','X');
  const audio=new KazeAudio(),images={},pressed=new Map(),taps=new Map(),fingers=new Map();
  const icon=(id,cls='')=>'<svg class="'+cls+'"><use href="#i-'+id+'"/></svg>';
  const text=(el,value)=>{if(el.textContent!==value)el.textContent=value};
  const button=(id,label,css='link')=>'<button class="'+css+'" data-action="'+id+'">'+label+'</button>';
  const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t)%60).padStart(2,'0')+'.'+String(Math.floor(t*100)%100).padStart(2,'0');
  let saved;
  try{saved=JSON.parse(localStorage.getItem('kaze.v1'))}catch{}
  let prefs=KazeJourneys.load(saved);
  const courier=KazeCourier.create({button,icon,dialog,images,numeral,names,landscapes,recordTime:(r,i)=>recordTime(r,i)});
  let practice=false,signalShown=false;
  const journeyComplete=()=>KazeJourneys.next(prefs)===null;
  const locked=i=>i<windStart?KazeJourneys.locked(prefs,i):
    !Number.isInteger(i)||i>=names.length||i-windStart>prefs.wind.length;
  const best=i=>i<windStart?prefs.bests[i]:prefs.wind[i-windStart];
  const recordTime=(r,i)=>KazeJourneys.current(r,i)?stamp(r.time):'Old '+stamp(r.time);
  const knownSeals=r=>r?.seals===3?7:r?.sealMask||0;
  const windSeals=()=>prefs.wind.reduce((n,r)=>n+r.seals,0);
  const choices=KazeChoices.create($('choices'),choose);
  const school=KazeDojoUI.create({$,button,icon,text,stamp,dialog});
  let bout=null;
  let fork=null,trial=null;
  const totalSeals=()=>prefs.bests.reduce((n,r)=>n+(r?.seals||0),0);
  let earned=totalSeals(),movie=null,ren=null,freeSail=false;
  const active=()=>mode==='play'||mode==='ren'||mode==='bout';
  const jumpKey=document.querySelector('#touch [data-press=jump]');
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const pendingRen=()=>KazePaths.renPending(prefs.paths);
  const crossed=()=>KazePaths.renSkipped(prefs.paths)||KazePaths.world(prefs.paths,5).answered;
  function store(){try{localStorage.setItem('kaze.v1',JSON.stringify(prefs))}catch{}}
  let mode='title',game,scene,fromGuide='title',lastTime=0,acc=0,raf=0;
  let touch=matchMedia('(pointer:coarse)').matches,notifyUntil=0,gateNotice=false,lastHint='',lastSeals=-1;
  let gamepad={},padOld={},previous={},ready=false,queued=null,hasPad=false;
  const root=document.documentElement,rotation=$('rotate');
  const phone=touch&&Math.min(innerWidth,innerHeight)<=600;
  const standardFull=root.requestFullscreen&&document.exitFullscreen&&document.fullscreenEnabled!==false;
  const canFullscreen=standardFull||!!(root.webkitRequestFullscreen&&document.webkitExitFullscreen&&document.webkitFullscreenEnabled!==false);
  const fullscreen=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
  let triedFull=false,allowPortrait=false;
  async function toggleFull(){
    triedFull=true;
    if(!canFullscreen)return;
    try{
      if(fullscreen())await (standardFull?document.exitFullscreen():document.webkitExitFullscreen());
      else if(standardFull)await root.requestFullscreen({navigationUI:'hide'});
      else await root.webkitRequestFullscreen();
    }catch{
      // Embedded browsers may deny fullscreen even when the method exists.
      // Keep the game playable in the available viewport.
      $('rotateFull').hidden=true;
    }
  }
  function orientation(){
    if(!phone)return;
    const portrait=innerWidth<innerHeight;
    if(!portrait)allowPortrait=false;
    const show=portrait&&!allowPortrait;
    if(show===!rotation.hidden)return;
    rotation.hidden=!show;
    frame.inert=show;
    clearInput();
    if(show&&active())pause();
    if(movie)syncMovie();
  }
  if(phone){
    const backdrop=$('painting').cloneNode();
    backdrop.id='rotateArt';
    rotation.prepend(backdrop);
    $('rotateFull').addEventListener('click',toggleFull);
    $('portraitPlay').addEventListener('click',()=>{allowPortrait=true;orientation()});
    // A real tap supplies browser activation. Respect a later manual exit.
    document.addEventListener('click',e=>{
      if(e.isTrusted&&!triedFull&&canFullscreen&&!fullscreen()&&!e.target.closest('#rotateFull,#full'))toggleFull();
    },true);
  }
  // Keep overlays at display resolution. Only the scene buffer scales under load.
  let ceiling=1.5,windowStart=0,frames=0,late=0,good=0;
  function budget(now,dt){
    if(!windowStart)windowStart=now;
    if(dt>.025)late++;
    frames++;
    if(now-windowStart<1950)return;
    const fps=(frames-1)*1000/(now-windowStart);
    // A quiet approach between duels is a poor predictor of the next
    // lightning column. Keep the lighter buffer until the last binding.
    if(ren||bout){
      if(fps<46&&canvas.width>1024){ceiling=.8;resize()}
      frames=late=windowStart=0;
      return;
    }
    const fighting=game.boss?.free<0;
    if(fps<54||late>frames*.1){
      good=0;
      if(canvas.width>1280){ceiling=1;resize()}
      else if(fighting&&canvas.width>1024){ceiling=.8;scene.enhance=false;resize()}
      else if(scene.enhance)scene.enhance=false;
      else if(fps<46&&canvas.width>1024){ceiling=.8;resize()}
    }else if(!(fighting&&ceiling<1)&&fps>58&&late<frames*.04&&++good>=2){
      if(!scene.reduced)scene.enhance=true;
      if(ceiling<1){ceiling=1;resize()}
      good=0;
    }
    frames=late=windowStart=0;
  }
  function resize(){
    orientation();
    const box=frame.getBoundingClientRect();
    $('ui').style.transform='scale('+box.width/1280+')';
    frame.style.setProperty('--tap',Math.min(128,44*1280/box.width)+'px');
    // Cap the back buffer to 1080p even on a 4K or high-DPI display.
    const factor=Math.max(.625,Math.min(ceiling,Math.round(box.width*devicePixelRatio/16)/80));
    const w=Math.round(1280*factor);
    if(canvas.width!==w){
      canvas.width=w;canvas.height=Math.round(720*factor);
      if(movie)drawMovie();else if(ren)drawRen();else if(bout)scene.draw();else if(scene)drawCourse();
    }
  }
  resize();window.addEventListener('resize',()=>{ceiling=1.5;resize()});
  if(phone&&window.ResizeObserver)new ResizeObserver(resize).observe(frame);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    frame.addEventListener('pointermove',e=>{
      if(mode!=='title'||e.pointerType!=='mouse')return;
      const px=e.clientX/innerWidth-.5,py=e.clientY/innerHeight-.5;
      $('painting').style.transform='translate('+px*-12+'px,'+py*-8+'px) scale(1.022)';
    });
  }
  for(let i=0;i<19;i++){
    const el=document.createElement('b');
    el.className='leaf';
    el.style.cssText='left:'+(i*79.51%135)+'%;animation-duration:'+(10+i*17%11)+'s;animation-delay:-'+(i*11.33%19)+'s;opacity:'+(i%2?.83:.6)+';width:'+(i%4*.34+.6)+'%;background:'+['#a72810','#d13f12','#fa5e1b'][i%3];
    $('titleLeaves').append(el);
  }
  function settings(){
    $('sound').innerHTML=icon(prefs.mute?'quiet':'sound');
    $('sound').title=(prefs.mute?'Unmute':'Mute')+' (M)';
    $('sound').setAttribute('aria-label',prefs.mute?'Unmute':'Mute');
    $('full').hidden=!canFullscreen;$('full').innerHTML=icon(fullscreen()?'shrink':'full');
    $('full').setAttribute('aria-label',fullscreen()?'Exit full screen':'Full screen');
    $('rotateFull').hidden=!canFullscreen||fullscreen();
    $('timer').hidden=!prefs.clock;
    audio.mute(prefs.mute);
  }
  settings();
  for(const name of ['fullscreenchange','webkitfullscreenchange']){
    document.addEventListener(name,()=>{resize();settings()});
  }
  function clearInput(){
    pressed.clear();taps.clear();fingers.clear();gamepad={};
    for(const el of document.querySelectorAll('#touch .down'))el.classList.remove('down');
    document.activeElement?.blur();
  }
  function setMode(next){
    clearInput();mode=next;
    const inLevel=!['title','chapters','gallery','paths','renew','wind','reel','dojo','ahead','free','journal','settings'].includes(next)&&
      (next!=='choice'||!!game)&&(next!=='guide'||fromGuide==='pause');
    frame.dataset.mode=next;frame.classList.toggle('sailing',!!ren);frame.classList.toggle('playing',inLevel);
    $('tools').style.paddingRight=inLevel&&!active()?'52px':'';
    $('cinema').hidden=$('filmPause').hidden=next!=='story';
    if(next!=='choice')choices.hide();
    $('hud').hidden=!!bout||!inLevel||['story','choice','clear','win','trial'].includes(next);
    $('boutHUD').hidden=next!=='bout';
    $('title').hidden=next!=='title';$('pause').hidden=!active();
    veil.hidden=active()||['story','title','choice'].includes(next);
    $('touch').hidden=!touch||!active();
    if(next==='title'){
      const [label,premise]=courier.destination(prefs);
      text($('begin'),label);
      text($('premise'),premise);
    }
    if(next==='story'){lastTime=0;requestFrame()}
    if(active()){disconnected=false;lastTime=acc=frames=late=windowStart=0;requestFrame()}
    audio.pause(document.hidden||next==='pause'||next==='skipRen'||(next==='guide'&&fromGuide==='pause'));
    if(veil.hidden)paper.replaceChildren();
    if(hasPad&&(!veil.hidden||next==='title'))menuMove(1);
    // A queued chapter can finish loading after the phone has turned.
    if(active()&&!rotation.hidden)pause();
  }
  function dialog(type,tag,title,inside){
    paper.innerHTML='<div class="eyebrow">'+tag+'</div><h2 id="heading">'+title+'</h2>'+inside;
    setMode(type);
  }
  function showGuide(){
    if(mode!=='guide')fromGuide=mode;
    if(bout||fromGuide==='dojo')return school.guide(combatKeys());
    const screen=touch&&!hasPad;
    const course=fromGuide==='pause'?game?.level:null;
    const key=s=>'<kbd>'+s+'</kbd>';
    const jump=screen?icon('jump'):key(hasPad?labels.jump:'Space');
    const attack=screen?icon('blade'):key(hasPad?labels.attack:'X or J');
    const run=screen?'← →':hasPad?key('Stick'):key('A')+key('D');
    dialog('guide',hasPad?controllerName+' controls':'Field guide','How to Play',
      '<p class="instructions">'+(course?.reeds?
        'Jump before a singing reed. Dash right through its heart to wake a current, weave a bridge or call the crystals. A lit reed stays awake after a retry.':
        course?.ember?
        'Ride the last updraft to lift the coal. Land on the ledge, jump, then dash right through the ember. The last lantern keeps it safe when you retry.':
        course?.rings?.length?
        'The crane carries the ember. Dash right through each gold ring to thaw the ships and light a bridge. Lit rings stay open after a retry.':
        'Lanterns save your place. Collect 5, 15 or 30 motes in a row to grow your flock of paper cranes. Seals unlock permanent courier gear.')+'</p>'+
      '<div class="guide">'+
      '<div><b>'+run+'</b>'+(hasPad?'Tilt to move or use the D-pad':'Run left or right'+(screen?'':' · or ← →'))+'</div>'+
      '<div><b>'+jump+'</b>Hold to jump higher</div>'+
      '<div><b>'+jump+(hasPad?key(labels.dash):'')+'</b>'+(hasPad?'Tap '+labels.jump+' at the jump’s peak or press '+labels.dash+' to dash.':'Press again in midair to wind dash.')+'</div>'+
      '<div><b>'+icon('wind')+'</b>Land or touch a blue crystal to refill your dash</div>'+
      '<div><b>'+(screen?icon('pause'):key(hasPad?labels.start:'Esc'))+'</b>Pause or change pace</div>'+
      (screen?'<div><b>'+icon('star')+'</b>Ride the updrafts to high ledges</div>':'<div><b>'+key(hasPad?labels.retry:'R')+'</b>Retry lantern'+(hasPad?'':' · Shift + R restarts chapter')+'</div>')+
      '<h3>'+icon('dragon')+'Dragon’s Wake</h3>'+
      '<div><b>→</b>Hold right to run up walls. Jump over waves of fire.</div>'+
      '<div><b>'+attack+'</b>Cut glowing seals or tap to break a kite’s red thread.</div>'+
      '<p class="counter"><strong>Risky counter</strong> '+(hasPad?'Dash right through fire just before impact for double damage. Tap '+key(labels.dash)+' or jump and tap '+jump+' again while low.':'Jump just before impact, then tap '+jump+' again while low. Dash right through fire for double damage.')+'</p></div>'+
      button('back',(hasPad?key(labels.back):icon('back'))+' Back','back'));
  }
  function showChapters(free=false,sailed=''){
    game=scene=trial=bout=null;
    practice=false;
    audio.stage(0);
    courier.map(prefs,windCourse().route,free,sailed);
  }
  function showSettings(restore){
    courier.settings(prefs);
    if(restore)paper.querySelector('[data-action="'+restore+'"]').focus();
  }
  // Rehearsals use the real graph without committing decisions, bests or ghosts.
  const rehearsals={
    bb:['The lamp steps','Wicks · Families','Land on all three lamps above the fire.','dusk'],
    gb:['The pennant','Sash · Families','Reach the red flag and dash through both bells.','tide'],
    bg:['The rising smoke','Wicks · Dragon','Follow the smoke. Dash through both vents.','storm'],
    gg:['The shutters','Sash · Dragon','String together three high wind gates.','stars']
  };
  function showPaths(){
    trial=null;
    const tiles=Object.entries(rehearsals).map(([id,[name,line,detail,key]])=>
      button('try-'+id,'<img alt="" src="'+images[key].src+'"><span><small>'+line+'</small><b>'+name+'</b>'+detail+'</span>','tryRoute'));
    dialog('paths','Free play · Progress stays separate','The answering bell',
      '<p class="trail">Dragon’s Wake &nbsp; → &nbsp; Bellwater &nbsp; → &nbsp; Ren’s ship</p>'+
      '<p class="pathTip">Take the high path just after the first binding. Who will you help?</p>'+
      '<div class="pathGrid">'+tiles.join('')+'</div>'+button('free',icon('back')+' Free Play','back'));
  }
  function rehearse(id){
    if(!rehearsals[id])return;
    let paths=KazePaths.normalize(null);
    for(const [s,i] of [[0,0],[2,1]]){
      paths=KazePaths.choose(KazePaths.finish(paths,s),s,id[i]==='b'?'beacon':'gale');
    }
    trial={id,paths};
    start(dragon);
  }
  function trialResult(){
    const world=KazePaths.world(trial.paths,7);
    const wake=game.stage===dragon;
    const hint=world.helped?(world.aid==='gale'?'Jump and dash into the high mist.':'Run off the edge onto the family boats.'):'Land on the bell buoys to send a signal.';
    const detail=wake?[KazeBeats.result(dragon,world),hint]:
      [KazeBeats.result(dragon,world),KazeBeats.result(4,world),world.answered?KazeBeats.ending(world):'Ren’s crossing skipped.'];
    dialog('trial','Free play · '+rehearsals[trial.id][0],wake?'The Dragon Is Free':world.answered?'Two knocks':'The answering bell',
      '<div class="trailEcho">'+detail.filter(Boolean).map(s=>'<p>'+s+'</p>').join('')+'</div>'+
      (wake?button('trial-next','Sail to Bellwater','brush')+button('restart','Retry Dragon’s Wake'):'')+
      button('rehearse','Try another path',wake?'link':'brush')+button('free','Free Play'));
  }
  function windCourse(){
    const past=prefs.clears & (1<<finalStage)?KazePaths.effects(prefs.paths,finalStage):null;
    const route=prefs.windPath||(past&&past.route!=='neutral'?past.route:'beacon');
    return {route,strength:past?.route===route?past.strength:1};
  }
  function windReward(n){
    return n>=9?'Aurora trail':n>=6?'Squall clock':n>=3?'Seal map':'Seal map at 3';
  }
  function showWind(films=false){
    game=scene=trial=null;
    audio.stage(0);
    const done=prefs.wind.length,next=KazeJourneys.nextWind(prefs);
    const cards=(films?KazeWindFilm.names:KazeWind.names).map((name,j)=>{
      const open=j<=done,r=prefs.wind[j],n=numeral[windStart+j];
      const label=!open?icon('lock')+' Clear '+numeral[windStart+j-1]:
        films?'▶ &nbsp; '+(n?'Chapter '+n:'Finale'):
        r?icon('seal')+r.seals+'/3 &nbsp; '+icon('star')+r.motes+' &nbsp; '+recordTime(r,j+windStart):'Begin chapter';
      const key=films?'scene-'+(windFilm+j):'wind-'+j;
      return '<button class="stage" data-action="'+key+'" '+(open?'':'disabled')+'>'+
        '<canvas width="640" height="360" aria-hidden="true"></canvas><b>'+
        (films?(open?name:'Unrevealed'):n+' · '+name)+'</b><small>'+label+'</small></button>';
    });
    const lead=next===null?'Play Again':next?'Continue · '+numeral[windStart+next]:'Begin Act III';
    const route=windCourse().route;
    dialog(films?'reel':'wind','Act III  ·  '+windSeals()+' / 9 seals · '+windReward(windSeals()),films?'Story scenes':'The Forgotten Wind',
      (films?'<p class="windLine">The Forgotten Wind</p>':
        '<div class="windChoice" role="group" aria-label="Choose a path">'+
        '<button data-action="beacon" aria-pressed="'+(route==='beacon')+'">Beacon · Guide the lost cranes</button>'+
        '<button data-action="gale" aria-pressed="'+(route==='gale')+'">Gale · Cut the wind gates</button></div>')+
      '<div class="windCards">'+cards.join('')+'</div>'+
      (films?'<div class="windLinks">'+button('wind',icon('back')+' Act III','back')+button('gallery','I–VII films','back')+'</div>':
        button('continue-wind',lead,'brush')+
        '<div class="windLinks">'+button('title',icon('back')+' Title Screen','back')+
        button('chapters','Journey Map','back')+button('reel','Story scenes '+icon('map'),'back')+'</div>'));
    paper.querySelectorAll('canvas').forEach((el,j)=>{
      if(films&&j<=done)KazeWindFilm.draw(el,images,j,7,true,sceneOutcome(epilogue).memory);
      else{
        const c=el.getContext('2d');
        c.scale(.5,.5);
        KazeWindWorld.scene(c,images,windStart+Math.min(j,2),4,.5,true,true,0);
      }
    });
  }
  const sceneOpen=i=>i>=windFilm?i-windFilm<KazeWindFilm.names.length&&i-windFilm<=prefs.wind.length:
    i===epilogue?!!prefs.bests[finalStage]:!locked(i);
  function sceneOutcome(i){
    // A new journey keeps the unlocked film, but only a current VII clear
    // has an ending. Do not borrow another journey's or a projected one.
    if(i>=epilogue)return KazePaths.outcome((prefs.clears & (1<<finalStage))?prefs.paths:null);
    const outcome={memory:KazePaths.memory(prefs.paths,i)};
    if(i===5&&(pendingRen()||KazePaths.renSkipped(prefs.paths)))outcome.skippedRen=true;
    return outcome;
  }
  function gallery(showEnding=false){
    const ending=(prefs.clears & (1<<finalStage))?sceneOutcome(epilogue):null;
    const cards=KazeStory.pages.map(([name],i)=>{
      const open=sceneOpen(i)&&(i===epilogue||KazeJourneys.available(prefs,i));
      const thumbnail=open?'<canvas width="480" height="270" aria-hidden="true"></canvas>':'<img alt="" src="'+images.stars.src+'">';
      return '<button class="stage" '+(open?'':'disabled')+' data-action="scene-'+i+'">'+thumbnail+'<b>'+
        (open?name:'Unrevealed')+'</b><small>'+(open?'▶ &nbsp; '+(i===epilogue?ending?.title||'Epilogue':'Chapter '+numeral[i]):icon('lock')+' Clear chapter '+numeral[i-1])+'</small></button>';
    });
    dialog('gallery','I–VII · The Lost Fleet','Story scenes','<div class="chapterGrid">'+cards.join('')+'</div>'+
      (showEnding&&ending?'<div class="homecoming"><b></b><p></p></div>':'')+'<div class="folioFoot">'+
      button('chapters',icon('back')+' Journey Map','back')+
      (KazeJourneys.available(prefs,windStart)?button('reel','VIII–X films ›','back'):'')+'</div>');
    // Paint the actual branch at the film's own reduced-motion exposures.
    const stills=[7,3,3,3,8,3,8,42];
    paper.querySelectorAll('.stage').forEach((card,i)=>{
      const still=card.querySelector('canvas');
      if(still)KazeStory.draw(still,images,i,stills[i],true,sceneOutcome(i));
    });
    if(showEnding&&ending){
      text(paper.querySelector('.homecoming b'),ending.title);
      text(paper.querySelector('.homecoming p'),ending.summary);
    }
  }
  function story(i,after){
    if(!sceneOpen(i))return;
    const j=i-windFilm;
    movie={i,after,t:0,duration:j>=0?KazeWindFilm.duration(j):KazeStory.duration(i),outcome:sceneOutcome(i),
      paused:false,blurred:false,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
    text($('sceneNumber'),i===epilogue?'Epilogue':j===3?'Finale':'Chapter '+numeral[j<0?i:windStart+j]);
    text($('sceneName'),j>=0?KazeWindFilm.names[j]:KazeStory.pages[i][0]);
    $('storySeek').max=movie.duration;
    setMode('story');syncMovie();
  }
  const heldMovie=()=>document.hidden||!rotation.hidden||movie.paused||movie.blurred;
  function syncMovie(){
    lastTime=0;
    const hold=heldMovie();
    if(hold||prefs.mute)KazeStory.stop();
    if(!hold)audio.story(movie.i,movie.t,movie.outcome);
    audio.pause(hold);
    if(!hold)requestFrame();
    $('filmPause').innerHTML=icon(movie.paused?'play':'pause');
    $('filmPause').setAttribute('aria-label',movie.paused?'Resume scene':'Pause scene');
    $('filmPause').title=movie.paused?'Resume scene (P)':'Pause scene (P)';
    drawMovie();
  }
  function drawMovie(){
    const {i,t,duration,reduced,outcome}=movie;
    // The held exposures cannot show the crane moving. Count the knocks
    // beside the picture without putting dialogue over the silence.
    const taps=i===windFilm?[1.75,2.25,3.5]:i===windFilm+3?[14.75,15.25,15.75]:null;
    text($('knocks'),taps&&(reduced||prefs.mute)&&t<taps[2]+.55?
      taps.filter(at=>t>=at).map(()=>'Tap').join(' · '):'');
    if(i>=windFilm){
      KazeWindFilm.draw(canvas,images,i-windFilm,t,reduced,outcome.memory);
      text($('caption'),KazeWindFilm.caption(i-windFilm,t));
    }else{
      KazeStory.draw(canvas,images,i,t,reduced,outcome);
      text($('caption'),KazeStory.caption(i,t,outcome));
    }
    text($('skipKey'),hasPad?labels.jump:touch?'Tap':'Space');
    $('storySeek').value=t;
    $('storySeek').style.setProperty('--played',t/duration*100+'%');
    if(!heldMovie()&&!prefs.mute)KazeStory.sync(audio.ctx,audio.master,i,t,outcome);
  }
  function endMovie(cancel=false){
    if(!movie)return;
    const {i,after}=movie;
    KazeStory.stop();movie=null;
    if(after==='gallery'){audio.stage(0);gallery(i===epilogue)}
    else if(after==='reel')showWind(true);
    else if(after==='ending'){audio.stage(game.stage);audio.sfx('win');results()}
    else if(after==='harbor'){
      if(cancel)return doAction('title');
      signalShown=true;
      if(KazePaths.decision(prefs.paths,4))askChoice(4);
      else if(game)results();
      else if(KazePaths.pending(prefs.paths)===null&&KazeJourneys.resume(prefs)===5)start(5);
      else doAction('begin');
    }
    else if(i>=windFilm){if(cancel)showWind();else start(windStart+i-windFilm)}
    else if(cancel)doAction('title');
    else start(i);
  }
  function seekStory(seconds){
    if(!movie)return;
    KazeStory.stop();
    movie.t=Math.max(0,seconds);
    if(movie.t>=movie.duration)endMovie();
    else syncMovie();
  }
  $('storySeek').addEventListener('input',e=>seekStory(e.target.valueAsNumber));
  function pause(){
    const restore=mode==='pause'&&hasPad&&document.activeElement?.dataset.action;
    if(bout){
      school.pause(bout,prefs,disconnected);
    }else if(ren){
      const steer=hasPad?'Stick or D-pad':touch?'Arrows':'A / D or ← →';
      const key=hasPad?labels.jump:touch?'Sail':'Space';
      const rescue=touch?'Hold Line beside the boat to tow it.':'Hold it beside the boat to throw a line.';
      const sent=ren.answered&&!trial&&!freeSail;
      const help=sent?(ren.rescued?'Two knocks sent. The little boat is safe.':'Two knocks sent.'):
        steer+' to steer. Hold '+key+' in squalls. Release for reefs and wind. '+rescue+' At the rail, tap '+(touch?'Knock':key)+' twice.';
      dialog('pause',disconnected?'Controller disconnected':freeSail?'Ren · Free play':'The answering bell','At the helm',
        '<p class="helmHelp">'+help+'</p>'+button('resume','Resume','brush')+
        (sent?'':button('restart','Restart crossing')+button('ren-skip',freeSail?'Back to Free Play':'Skip crossing'))+
        button('title','Title Screen')+
        '<div class="options"><button data-action="slow" aria-pressed="'+prefs.slow+'">Pace '+(prefs.slow?'75%':'100%')+'</button>'+
        '<button data-action="sound" aria-pressed="'+!prefs.mute+'">Sound '+(prefs.mute?'off':'on')+'</button></div>');
    }else dialog('pause',disconnected?'Controller disconnected':'Chapter '+numeral[game.stage]+' · '+names[game.stage],game.misses>=3&&!prefs.slow?'Try 75% pace?':'Paused',
      button('resume','Resume','brush')+button('restart','Restart Chapter')+button('guide','How to Play')+button('title','Title Screen')+
      (!trial&&game.ghost?.available?button('ghost','Best ghost '+(prefs.ghost?'on':'off'),'alt'):'')+
      '<div class="options"><button data-action="clock" aria-pressed="'+prefs.clock+'">Timer '+(prefs.clock?'on':'off')+'</button>'+
      '<button data-action="slow" aria-pressed="'+prefs.slow+'">Pace '+(prefs.slow?'75%':'100%')+'</button>'+
      '<button data-action="sound" aria-pressed="'+!prefs.mute+'">Sound '+(prefs.mute?'off':'on')+'</button></div>');
    if(restore)paper.querySelector('[data-action="'+restore+'"]')?.focus();
  }
  function finish(){
    const {stage:i,seals,motes,deaths,bestStreak,clock:time}=game,old=best(i);
    if(trial){
      trial.paths=KazePaths.finish(trial.paths,i,{world:game.crossing,path:game.path});
      if(i===4)startRen(false);else trialResult();
      return;
    }
    if(practice){
      dialog('clear','Free Play · No progress saved',names[i],
        '<p class="instructions">'+stamp(time)+' · '+motes+' motes · '+seals+'/3 seals · '+deaths+' retries</p>'+
        button('restart','Try again','brush')+button('free','Free Play')+button('title','Title Screen'));
      return;
    }
    if(!old||!KazeJourneys.current(old,i)||time<old.time)game.ghost?.save();
    const run={motes,seals,bestStreak,time,sealMask:i===dragon?7:game.sealMask,course:i?2:undefined};
    if(i>=windStart){
      prefs=KazeJourneys.finishWind(prefs,i-windStart,run);
      store();
      if(i===names.length-1)story(windFilm+3,'ending');
      else results();
      return;
    }
    const unfinished=!journeyComplete();
    prefs=KazeJourneys.finish(prefs,i,{...run,deaths,path:game.path,world:game.crossing});
    game.completedJourney=unfinished&&journeyComplete();
    earned=totalSeals();
    store();
    if(i===finalStage)story(epilogue,'ending');
    else if(i===4&&pendingRen())startRen(false);
    else if(i===4&&crossed()&&KazePaths.decision(prefs.paths,i))story(5,'harbor');
    else if(KazePaths.decision(prefs.paths,i))askChoice(i);
    else results();
  }
  function askChoice(i){
    fork=i;
    setMode('choice');
    choices.show(KazePaths.decision(prefs.paths,i),i===0?images:null);
  }
  function choose(id){
    if(mode!=='choice')return;
    prefs=KazeJourneys.choose(prefs,fork,id);
    store();
    if(game){
      if(journeyComplete())game.completedJourney=true;
      results();
    }
    else if(fork===4&&signalShown&&!(prefs.clears&(1<<5)))start(5);
    else if(journeyComplete()&&!pendingRen()&&KazePaths.pending(prefs.paths)===null)gallery(true);
    else doAction('begin');
  }
  function renew(){
    dialog('renew','All ten chapters','Start a new journey?',
      '<p class="instructions">Start at Jade Ascent. Reset this journey’s paths, crossing and both endings. You keep all unlocked chapters, scenes, equipment, ghosts and records.</p>'+
      button('reset','Start New Journey','brush')+button('title','Keep Current Journey'));
  }
  function results(){
    const {stage:i,seals,motes,deaths,path}=game;
    const list=[['Time',stamp(game.clock)],['Motes',motes+'/'+game.level.motes],[i===dragon?'Bindings':'Seals',seals+'/3'],['Retries',deaths]];
    if(path)list.push([path.route==='beacon'?'Cranes rescued':'Gates cut',path.count+'/'+path.total]);
    const stats='<div class="results">'+list.map(([label,n])=>'<div><small>'+label+'</small>'+n+'</div>').join('')+'</div>';
    if(i>=windStart){
      const last=i===names.length-1;
      dialog(last?'win':'clear','Act III · Chapter '+numeral[i]+' complete',names[i],
        '<p class="echo">'+(path.route==='beacon'?
          ['Kaze hears her late mother’s call. The cranes follow Aya’s thread to the archive.',
          'The cranes find the last knot. Freeing every name may cost Kaze the sound of her mother’s voice.',
          'The cranes carry Aya’s last delivery. A mother hears her son’s name. At supper, three taps bring Kaze home.']:
          ['Kaze hears her late mother’s call. The gates open a path to Aya’s thread.',
          'The wind uncovers the last knot. Can Kaze let go if it means never hearing her mother again?',
          'The wind carries Aya’s last delivery. A mother hears her son’s name. At supper, three taps bring Kaze home.'])[i-windStart]+'</p>'+
        stats+'<p class="instructions">'+KazeWind.progress(game)+' reeds awake · Best '+stamp(best(i).time)+
        ' · '+windSeals()+' / 9 seals · '+windReward(windSeals())+'</p>'+
        (last?button('finale','Replay Finale','brush'):button('next',names[i+1],'brush'))+
        button('restart','Replay Chapter')+button('wind','Act III')+button('chapters','Journey Map')+button('title','Title Screen'));
      return;
    }
    const last=i===finalStage,outcome=KazePaths.outcome(prefs.paths);
    const unresolved=journeyComplete()&&(pendingRen()||KazePaths.pending(prefs.paths)!==null);
    const ending=last||(game.completedJourney&&!unresolved);
    const toTitle=ending||unresolved;
    const tag=ending&&journeyComplete()&&!unresolved?'The Lost Fleet complete · '+names[i]:'Chapter '+numeral[i]+' complete';
    const next=KazePaths.effects(prefs.paths,Math.min(i+1,finalStage));
    const onward=next.route==='neutral'?'':(next.route==='beacon'?'Beacon':'Gale')+' '+numeral[next.strength-1];
    const dispatch=last?'They leave Aya’s lamp burning for the families still waiting.':
      i===0?'Kaze carries her mother Aya’s satchel. A courier brings word to every door.':
      i===4?'The gates are frozen. Fetch a coal from Furnace Peak.':'';
    dialog(last?'win':'clear',tag,ending?outcome.title:i===dragon?'The Dragon Is Free':names[i],
      (ending?'<p class="epilogue"></p>':'')+'<p class="echo" hidden></p>'+
      (dispatch?'<p class="dispatch">'+dispatch+'</p>':'')+
      stats+
      '<p class="instructions">'+(game.bestStreak===game.level.motes?'Perfect trail':'Mote streak '+game.bestStreak+' · Best '+prefs.bests[i].streak)+
      ' · '+KazeEquipment.rank(earned)+' · '+earned+' / 21 seals</p>'+KazeEquipment.summary(earned)+
      (ending?'<div class="windPair">'+button('title','Title Screen','brush')+button('wind','Act III · Forgotten Wind','brush')+'</div>':
        button(toTitle?'title':'next',toTitle?'Title Screen':'Next Chapter'+(onward?' · '+onward:''),'brush'))+
      (ending?button('reunion','Replay Reunion'):'')+button('restart','Replay Chapter')+button('chapters','Journey Map'));
    if(ending)text(paper.querySelector('.epilogue'),outcome.summary);
    const world=KazePaths.world(prefs.paths,7);
    const line=last?KazeBeats.ending(world):KazeBeats.result(i,{...world,...game.crossing});
    if(line){
      const echo=paper.querySelector('.echo');
      text(echo,line);echo.hidden=false;
    }
  }
  function notice(msg,duration=1.35,gate=false){
    // The refill and flock cues have their own visual indicators. Leave
    // each sky gate legible even if a crystal fires on the following tick.
    if(gateNotice&&!gate&&game.time<notifyUntil)return;
    game.paceOffer=false;
    gateNotice=gate;
    text($('notice'),msg);notifyUntil=game.time+duration;
  }
  function markObjectives(){
    const {ember,rings,reeds}=game.level, marks=$('objectives');
    const sites=ember?[ember]:reeds||rings||[];
    marks.hidden=!sites.length;
    if(!sites.length)return;
    const caught=ember?.caughtAt>=0;
    marks.setAttribute('aria-label',reeds?KazeWind.progress(game)+' of '+reeds.length+' reeds awake':
      ember?(caught?'Ember caught':'Find the ember'):
      game.stars+' of '+sites.length+' sky gates open');
    // The last three reeds span a single jump. Give each note its own
    // space under the route line, even at the narrowest touch width.
    marks.innerHTML=sites.map((site,j)=>'<i class="'+(ember?'coal ':reeds?'reed ':'')+(caught||site.lit?'on':'')+
      '" style="left:'+(reeds?(j+.5)/sites.length:progress(site.x))*100+'%"></i>').join('');
  }
  function event(type,x,y,v){
    scene.event(type,x,y,v);
    if(type!=='goal'||(game.stage!==finalStage&&game.stage!==names.length-1))audio.sfx(type,v);
    if(type==='reed'){
      markObjectives();
      const strands=game.level.reeds.length-v;
      notice(game.stage===9&&strands<3?['Aya’s thread is free','One strand left','Two strands left'][strands]:
        'Reed awake  ·  '+v+' / '+game.level.reeds.length,1.25,true);
    }
    if(type==='song')notice(['The delta sings','The archive opens','Aya’s thread is free'][game.stage-windStart],2,true);
    if(type==='missReed')game.retryCue='Dash right through the reed';
    if(type==='seal')notice('Wind seal  ·  '+v+' / 3');
    if(type==='parry')notice(game.boss?'Still Guard  ·  Flame returned':'Still Guard  ·  Thread cut',1.1,true);
    if(type==='splitter')notice('Sky Splitter',1.2,true);
    if(type==='twin')notice('Twin Cut',.7);
    if(type==='block')notice('Wait for the seal to glow',.8);
    if(type==='chip')notice(v+(v===1?' cut':' cuts')+' left',.8);
    if(type==='strike')notice('Binding cut  ·  '+v+' / 3');
    if(type==='freedom')notice('The dragon is free',2);
    if(type==='checkpoint'){game.misses=0;notice('Lantern lit')}
    if(type==='death')game.misses=(game.misses||0)+1;
    if(type==='crystal')notice('Wind dash ready',.68);
    if(type==='counter')notice('Counter  ·  Double damage',1.2);
    if(type==='flock')notice('Paper cranes  ·  '+v+' in a row',1.35);
    if(type==='bell')notice('Ride the bell',.76);
    if(type==='release')notice('The coal rises',1.4,true);
    if(type==='ember'){
      markObjectives();
      notice('Ember caught',1.8,true);
    }
    if(type==='ring'){
      markObjectives();
      if(v<game.level.rings.length)notice(KazeFleet.groupSize*v+' ships free  ·  Gate '+v+' / '+game.level.rings.length,2,true);
    }
    if(type==='nova')notice('The fleet is free',2,true);
    if(type==='missEmber'||type==='missRing'){
      game.retryCue=type==='missRing'?'Dash right through the gold ring':
        v==='spring'?'Run into the last updraft':'Dash right through the ember';
    }
    if(type==='respawn'){
      notifyUntil=0;lastHint=null;
      const offer=game.misses>=3&&!prefs.slow;
      if(game.retryCue||offer){
        notice([game.retryCue,offer?'Try 75% pace in Pause':''].filter(Boolean).join(' · '),offer?3:2,true);
        game.paceOffer=offer;
        game.lastCue=game.retryCue;
        game.retryCue='';
      }
    }
  }
  function start(i){
    if(locked(i))return;
    signalShown=false;
    bout=null;
    $('bladeCue').hidden=true;
    const paths=trial?.paths||prefs.paths,world=i>=windStart?sceneOutcome(epilogue).memory:KazePaths.memory(paths,i);
    const effects=i>=windStart?windCourse():KazePaths.effects(paths,i);
    game=new KazeGame(i,event,{...effects,world});
    game.windSeals=windSeals();
    game.memory=world;
    if(i===dragon||game.kites.length)game.training=trial?0:Math.min(prefs.dojo.length,3);
    KazeEscort.prepare(game,world);
    game.clock=0;game.goldPaper=earned>=12;
    previous={};
    const variant=game.crossing?.route ?? (i===5?(game.escort?'sealed':'open'):undefined);
    game.ghost=new KazeGhost(i,KazeJourneys.current(best(i),i)?best(i)?.time||null:null,variant);
    game.ghostOn=!trial&&prefs.ghost&&game.ghost.available;
    scene=new KazeWorld(canvas,images,game);
    lastHint=null;lastSeals=-1;notifyUntil=0;
    $('bindings').hidden=i!==dragon;
    $('attack').hidden=i!==dragon&&!game.kites.length;
    if(i===dragon)notice('Free the dragon',3.5);
    if(game.level.ember)notice('Bring back a live coal',2.8);
    if(game.level.rings?.length)notice('Free the frozen fleet',2.8);
    if(game.level.reeds)notice(i===9?'Wake '+game.level.reeds.length+' reeds to release Aya’s thread':'Wake the '+game.level.reeds.length+' singing reeds',2.8);
    $('chapter').textContent=numeral[i]+'  ·  '+names[i];
    $('pins').innerHTML=[game.level.start,...game.level.checkpoints,game.level.goal].map(p=>'<i style="left:'+progress(p.x)*100+'%"></i>').join('');
    if(game.windSeals>=3&&!game.boss){
      for(const p of game.level.pickups)if(p.kind==='seal'&&!(knownSeals(best(i))&p.bit))
        $('pins').insertAdjacentHTML('beforeend','<b class="sealPin" style="left:'+progress(p.x)*100+'%"></b>');
    }
    markObjectives();
    audio.stage(i);setMode('play');audio.sfx('start');render();
  }
  function combatKeys(){
    return hasPad?{move:'Stick',jump:labels.jump,blade:labels.attack}:
      touch?{move:'← →',jump:'↑',blade:'Blade'}:{move:'A D',jump:'Space',blade:'X / J'};
  }
  function dojo(){
    game=scene=bout=trial=null;
    audio.stage(0);
    school.menu(prefs.dojo,images);
  }
  function spar(i){
    if(!Number.isInteger(i)||i<0||i>5||i>prefs.dojo.length)return;
    game=scene=trial=null;
    previous={};
    bout=new KazeDojo(i,(type,x,y,v)=>{
      scene?.event(type,x,y,v);
      audio.sparring(type,v);
    });
    bout.clock=0;
    bout.records=prefs.dojo;
    scene=new KazeDojoArt(canvas,images,bout,reducedMotion.matches);
    $('attack').hidden=false;
    school.prepare(bout);
    audio.dojo(i);setMode('bout');render();
  }
  function settleBout(){
    audio.sfx(bout.won?'goal':'defeat');
    school.results(bout,prefs.dojo,bout.records);
  }
  // The voyage sits between V and its decision. A saved voyage restarts
  // at the helm. Only a live clear has a Kaze run to show in Results.
  function startRen(practice){
    if(ren?.answered&&!freeSail&&!trial)return;
    if(ren)audio.ren(false);
    freeSail=practice;
    if(practice)scene=game=null;
    previous={};
    $('attack').hidden=true;
    const world=KazePaths.world(trial?.paths||prefs.paths,5);
    audio.stage(4);audio.ren(true);
    ren=new KazeRen(world,(type,x,y,value)=>{
      // The two-second musical reply is presentation. The rescue already
      // belongs to the player at the instant the second knock lands.
      if(type==='renKnock'&&value===2&&!freeSail&&!trial){
        prefs.paths=KazePaths.ren(prefs.paths,{answered:true,rescued:ren.rescued});
        store();
      }
      audio.sfx(type,value);
    });
    setMode('ren');drawRen();
  }
  function leaveRen(){
    audio.ren(false);
    ren=null;freeSail=false;
    jumpKey.setAttribute('aria-label','Jump');
    jumpKey.innerHTML=icon('jump');
  }
  function endRen(){
    if(!ren)return;
    const {answered,rescued}=ren,practice=freeSail;
    leaveRen();
    if(practice){
      audio.stage(0);
      showChapters(true,answered?(rescued?'Boat rescued · Two knocks':'Two knocks sent'):'');
      return;
    }
    const result={answered,rescued:answered&&rescued};
    if(trial){
      trial.paths=KazePaths.ren(trial.paths,result);
      trialResult();return;
    }
    if(!answered){
      prefs.paths=KazePaths.ren(prefs.paths,result);
      store();
    }
    story(5,'harbor');
  }
  function drawBeats(run,action='Jump'){
    const ctx=canvas.getContext('2d');
    ctx.save();
    ctx.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0);
    const shown=KazeBeats.hud(ctx,run,{touch,pad:hasPad,action:hasPad?labels.jump:touch?action:'Space'});
    ctx.restore();
    return shown;
  }
  function drawRen(){
    const ctx=canvas.getContext('2d',{alpha:false});
    ctx.save();
    ctx.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0);
    KazeRenArt.draw(ctx,images,ren,reducedMotion.matches);
    ctx.restore();
    const verb=ren.phase!=='sail'?'Knock':ren.next?.kind==='boat'&&ren.ahead<4?'Line':'Sail';
    if(jumpKey.getAttribute('aria-label')!==verb){
      jumpKey.setAttribute('aria-label',verb);
      text(jumpKey,verb);
    }
    drawBeats(ren,verb);
  }
  function progress(x){
    const L=game.level;
    return Math.max(0,Math.min(1,(x-L.start.x)/(L.goal.x-L.start.x)));
  }
  function doAction(key){
    if(!ready&&key!=='sound'&&key!=='full'){queued=key;return}
    if(key.startsWith('bout-')){spar(Number(key.slice(5)));return}
    if(key.startsWith('try-')){rehearse(key.slice(4));return}
    if(key.startsWith('wind-')){story(windFilm+Number(key.slice(5)),'start');return}
    if(key.startsWith('scene-')){story(Number(key.slice(6)),mode==='reel'?'reel':'gallery');return}
    if(key.startsWith('stage-')){
      const i=Number(key.slice(6));
      bout=null;story(i,'start');return;
    }
    if(key.startsWith('practice-')){practice=true;start(Number(key.slice(9)));return}
    if(key.startsWith('read-')){courier.journal(prefs,key.slice(5));return}
    if(key.startsWith('letter-')){courier.journal(prefs,'letters',Number(key.slice(7)));return}
    switch(key){
      case 'ahead':courier.ahead();break;
      case 'journal':courier.journal(prefs);break;
      case 'free':showChapters(true);break;
      case 'settings':showSettings();break;
      case 'begin':{
        if(pendingRen()){startRen(false);break}
        const pending=KazePaths.pending(prefs.paths),i=KazeJourneys.resume(prefs);
        if(pending===4&&crossed())story(5,'harbor');
        else if(pending!==null)askChoice(pending);
        else if(i===null)showChapters();
        else story(i>=windStart?i+1:i,'start');
        break;
      }
      case 'renew':renew();break;
      case 'reset':prefs=KazeJourneys.reset(prefs);store();story(0,'start');break;
      case 'filmPause':
        movie.paused=!movie.paused;syncMovie();
        document.activeElement?.blur();break;
      case 'wake':story(dragon,'start');break;
      case 'act2':story(4,'start');break;
      case 'dojo':dojo();break;
      case 'wind':showWind();break;
      case 'continue-wind':story(windFilm+(KazeJourneys.nextWind(prefs)??0),'start');break;
      case 'reel':showWind(true);break;
      case 'beacon':case 'gale':
        prefs.windPath=key;store();showWind();
        paper.querySelector('[data-action='+key+']').focus();break;
      case 'finale':story(windFilm+3,'ending');break;
      case 'skip':endMovie();break;
      case 'gallery':gallery();break;
      case 'reunion':story(epilogue,'ending');break;
      case 'rehearse':showPaths();break;
      case 'trial-next':start(4);break;
      case 'ren':startRen(true);break;
      case 'ren-skip':
        if(trial||freeSail)endRen();
        else dialog('skipRen','This journey · Permanent choice','Skip the crossing?',
          '<p class="instructions">A paper crane will bring the news. You give up Ren’s two knocks and the rescue for this journey, even if the little boat is already in tow.</p>'+
          button('resume','Keep sailing','brush')+button('confirm-skip','Skip and send the crane'));
        break;
      case 'confirm-skip':endRen();break;
      case 'restart':if(bout)spar(bout.index);else if(ren)startRen(freeSail);else start(game.stage);break;
      case 'next':
        if(game.stage===4&&signalShown)start(5);
        else story(game.stage+1+(game.stage>=windStart?1:0),'start');
        break;
      case 'title':if(ren)leaveRen();trial=bout=null;practice=signalShown=false;audio.stage(0);scene=game=null;setMode('title');break;
      case 'chapters':showChapters();break;
      case 'back':if(fromGuide==='pause')pause();else if(fromGuide==='dojo')dojo();else setMode('title');break;
      case 'guide':showGuide();break;
      case 'pause':pause();break;
      case 'resume':setMode(bout?'bout':ren?'ren':'play');break;
      case 'ghost':case 'slow':case 'clock':
        prefs[key]=!prefs[key];
        if(key==='slow'&&prefs.slow&&game?.paceOffer){
          if(game.lastCue)notice(game.lastCue,2,true);
          else{notifyUntil=0;game.paceOffer=false;$('notice').hidden=true}
        }
        if(key==='ghost'&&game)game.ghostOn=prefs.ghost;
        store();settings();
        if(mode==='settings')showSettings(key);else pause();
        break;
      case 'sound':
        prefs.mute=!prefs.mute;store();settings();
        if(movie)syncMovie();
        if(mode==='pause')pause();
        else if(mode==='settings')showSettings(key);
        else document.activeElement?.blur();break;
      case 'full':
        toggleFull();
        document.activeElement?.blur();break;
    }
  }
  function hint(objective){
    const {player:p,level:L}=game;
    const blade=game.blade,kite=blade.target;
    if(kite){
      const key=hasPad?labels.attack:touch?'Blade':'X';
      const onPier=game.standing===kite.deck;
      const crossing=!p.grounded&&L.pickups.some(c=>c.kind==='crystal'&&c.x>p.x-54&&c.x<kite.x);
      const msg=blade.guard?key+' now · Still Guard':
        blade.focus===2?(p.grounded?'Jump + ':'')+key+' · Sky Splitter':
        blade.twin?key+' again · Twin Cut':
        (onPier?'Stop before red':crossing?'Dash on blue · Brake on landing':'Brake on the pier')+
        ' or tap '+key+' · '+kite.hp+(kite.hp===1?' cut':' cuts');
      text($('hint'),msg);$('hint').hidden=false;lastHint=null;
      return;
    }
    if(L.reeds){
      const msg=KazeWind.hint(game);
      if(lastHint!==msg){
        lastHint=msg;$('hint').hidden=!msg;text($('hint'),msg);
      }
      return;
    }
    let kind='';
    for(const h of L.hints){
      if(h.ring?.lit)continue;
      const span=h.kind==='jump'?535:h.kind==='crystal'?1120:h.kind==='wall'?470:910;
      if(p.x>=h.x-8&&p.x<h.x+span)kind=h.kind;
    }
    const coal=L.ember;
    if(coal?.releasedAt>=0){
      if(coal.caughtAt>=0)kind='carry';
      else if(p.x>=coal.spring.x-coal.spring.w/2)kind='catch';
      else if(kind==='ember')kind='rise';
    }
    if(game.boss?.hint)kind=game.boss.hint;
    if(objective&&kind==='roof')kind='';
    if(!kind&&L.pickups.some(obj=>obj.kind==='crystal'&&obj.x>p.x-100&&obj.x<p.x+670))kind='chain';
    const id=kind+'/'+touch+hasPad;
    if(id===lastHint)return;
    lastHint=id;
    const key=s=>'<kbd>'+s+'</kbd>';
    const jump=key(touch?'↑':hasPad?labels.jump:'Space');
    const attack=touch?icon('blade'):key(hasPad?labels.attack:'X');
    const right=key(touch?'→':hasPad?'Stick →':'D');
    const wind=hasPad?jump+' again in air or '+key(labels.dash):jump+' again in midair';
    const prompts={
      jump:hasPad?key('Stick')+' Run <i></i> '+jump+' Jump <i></i> '+wind+' to dash':(touch?'← →':key('A')+key('D')+' or '+key('←')+key('→'))+' Run <i></i> Hold '+jump+' to jump at the edge',
      spikes:'Jump over the red spikes',
      dash:jump+' Jump <i></i> '+wind+' to wind dash',
      spring:'Run into the updraft to ride the wind',
      moving:'Moving ledges <i></i> Keep running as you jump',
      falling:'Cracked ledges crumble <i></i> Jump again quickly',
      crystal:'Dash to the blue crystal <i></i> Tap '+jump+' to dash again',
      chain:'Blue crystals refill wind <i></i> Tap '+jump+' to dash again',
      ward:attack+' Wind blade <i></i> Cut the glowing seal on foot or in the air',
      wall:'Hold '+right+' to run up the wall',
      bolt:'Lightning <i></i> Move out of the marked column',
      brake:'Lightning ahead <i></i> Stop before the red column',
      fire:jump+' Jump over fire <i></i> '+(hasPad?'Counter · '+key('→')+key(labels.dash)+' just before impact':'Counter · tap '+jump+' again while low'),
      tide:'Tidal stones rise and fall <i></i> Jump just before the edge',
      lift:'Ride the red bell up <i></i> Jump from the top',
      vent:'Watch the warning bars <i></i> Leap low flames or wait for a gap',
      ember:'Past the vent <i></i> Ride the updraft to lift the coal',
      rise:'Run into the updraft to reach the high ledge',
      catch:'Jump from the ledge <i></i> Dash right through the ember',
      carry:'Carry the ember to the shrine',
      ring:'Dash right through the gold ring to free the ships',
      roof:'The rooftops crumble <i></i> Keep jumping'
    };
    $('hint').hidden=!prompts[kind];$('hint').innerHTML=prompts[kind]||'';
  }
  function drawCourse(){
    scene.draw();
    return game.crossing&&drawBeats(game);
  }
  function render(){
    if(bout){
      scene.draw();
      school.draw(bout,combatKeys());
      if(mode==='bout'&&bout.done)settleBout();
      return;
    }
    if(ren){
      drawRen();
      if(mode==='ren'&&ren.done)endRen();
      return;
    }
    const objective=drawCourse();
    if(game.training&&game.boss)school.dragon(game,combatKeys());
    KazeEquipment.update(game,earned,$('compass'));
    const p=game.player;
    hint(objective);$('notice').hidden=game.time>=notifyUntil;
    text($('count'),String(game.motes));
    text($('streak'),'×'+game.streak+' streak');
    if(lastSeals!==game.seals){
      lastSeals=game.seals;
      const banked=knownSeals(best(game.stage));
      $('seals').innerHTML=[1,2,4].map((bit,n)=>icon('seal',game.boss?
        (n<game.seals?'':'empty'):game.sealMask&bit?'':banked&bit?'banked':'empty')).join('');
    }
    $('charge').classList.toggle('spent',!p.canDash);
    $('fill').style.transform='scaleX('+progress(p.x).toFixed(4)+')';
    $('track').classList.toggle('dim',p.y<138);
    if(prefs.clock)text($('timer'),stamp(game.clock));
    const pins=$('pins').children;
    pins[0].classList.add('on');
    game.level.checkpoints.forEach((pin,i)=>pins[i+1].classList.toggle('on',pin.active));
    if(mode==='play'&&game.done){pins[pins.length-1].classList.add('on');finish()}
  }
  const keys={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'jump',ArrowUp:'jump',KeyW:'jump',KeyZ:'jump',KeyX:'attack',KeyJ:'attack'};
  // Keep even two short taps between frames. A re-press since the previous
  // tick needs one released tick before its rising edge reaches the game.
  function tap(k){
    taps.set(k,Math.min(k==='jump'||k==='attack'?2:1,(taps.get(k)||0)+1));
  }
  function held(k){
    const count=taps.get(k);
    if(count){
      if(previous[k])return false;
      taps.set(k,count-1);
      return true;
    }
    if(gamepad[k])return true;
    for(const value of pressed.values())if(value===k)return true;
    for(const value of fingers.values())if(value===k)return true;
    return false;
  }
  function retry(){
    if(bout){spar(bout.index);return}
    if(ren)ren.retry();
    else game.respawn();
    render();
  }
  function input(){
    const right=held('right'),left=held('left');
    const move=right||left?Number(right)-Number(left):gamepad.move||0;
    const cmd={move,jump:held('jump'),dash:held('dash')};
    if(bout||!ren&&(game?.stage===dragon||game?.kites.length))cmd.attack=held('attack');
    previous=cmd;
    return cmd;
  }
  function menuMove(offset,vertical=false){
    if(mode==='story'){
      if(!vertical)seekStory(movie.t+offset*5);
      return;
    }
    if(mode==='choice')return choices.move(offset);
    const els=[...(veil.hidden?$('menu'):paper).querySelectorAll('button:not(:disabled):not([hidden])')];
    const i=els.indexOf(document.activeElement);
    if(mode==='dojo'){
      if(i<0&&offset>0){school.next().focus();return}
      if(vertical&&i>=0){
        const other=school.neighbor(els[i],offset);
        if(other){other.focus();return}
      }
    }
    if(i<0&&mode==='wind'&&offset>0){
      paper.querySelector('[data-action="continue-wind"]').focus();return;
    }
    if(vertical&&mode==='paths'&&i>=0){
      const target=i===4?2:Math.max(0,Math.min(4,i+2*offset));
      els[target].focus();return;
    }
    if(vertical&&i>=0&&mode==='gallery'&&els.length===paper.querySelectorAll('.stage:enabled').length+1){
      const tiles=[...paper.querySelectorAll('.stage')];
      const n=tiles.indexOf(els[i]);
      const other=n<0?(offset<0?4:0):n+offset*4;
      if(other<0||other>=tiles.length){els.at(-1).focus();return}
      const row=tiles.slice(other<4?0:4,other<4?4:8);
      const target=row.findLast((el,j)=>j<=other%4&&!el.disabled)||row.find(el=>!el.disabled);
      if(target){target.focus();return}
    }
    if(els.length)els[i<0?(offset>0?0:els.length-1):(i+offset+els.length)%els.length].focus();
  }
  function enter(){
    const el=document.activeElement;
    if(el?.matches('#tools button:not([hidden])')){el.click();return}
    if(mode==='story'){endMovie();return}
    if(mode==='choice')return choices.confirm();
    if(el?.tagName==='BUTTON'&&!el.hidden){el.click();return}
    if(mode==='dojo'){school.next().click();return}
    const first=(veil.hidden?$('menu'):paper).querySelector(mode==='wind'?'[data-action=continue-wind]':'button:not(:disabled)');
    first?.click();
  }
  function back(){
    if(mode==='story')endMovie(true);
    else if(mode==='boutEnd')dojo();
    else if(mode==='reel')showWind();
    else if(mode==='gallery'||mode==='ahead'||mode==='renew')showChapters();
    else if(mode==='paths'||mode==='trial')showChapters(true);
    else if(mode==='skipRen')pause();
    else if(active())pause();
    else if(mode==='pause')doAction('resume');
    else if(mode==='guide')doAction('back');
    else if(mode!=='title')doAction('title');
  }
  window.addEventListener('keydown',e=>{
    if(!rotation.hidden||e.metaKey||e.ctrlKey||e.altKey)return;
    const code=e.code;
    if(!e.repeat){audio.unlock();controllerUI(false);if(touch&&code in keys){touch=false;$('touch').hidden=true}}
    if(['Tab','F5','F11','F12'].includes(code))return;
    if(code in keys||['Escape','Enter','KeyP','KeyM','KeyR','KeyF','ArrowDown'].includes(code))e.preventDefault();
    if(e.repeat)return;
    if(code==='KeyM')return doAction('sound');
    if(code==='KeyF')return doAction('full');
    if(code==='KeyP'&&movie)return doAction('filmPause');
    if(code==='Escape'||code==='KeyP')return back();
    if(active()){
      if(code==='KeyR'){if(e.shiftKey)doAction('restart');else retry();return}
      if(code==='Enter'&&document.activeElement.tagName==='BUTTON')document.activeElement.click();
      const k=keys[code];
      if(k){pressed.set(code,k);tap(k)}
    }else{
      if(code==='Enter'||code==='Space')enter();
      if(code==='ArrowUp'||code==='ArrowLeft'||code==='KeyW'||code==='KeyA')menuMove(-1,code==='ArrowUp'||code==='KeyW');
      if(code==='ArrowDown'||code==='ArrowRight'||code==='KeyS'||code==='KeyD')menuMove(1,code==='ArrowDown'||code==='KeyS');
    }
  });
  window.addEventListener('keyup',e=>pressed.delete(e.code));
  function holdFinger(id,action){
    const old=fingers.get(id);
    if(old===action)return;
    fingers.delete(id);
    const heldByAnother=new Set(fingers.values());
    if(old&&!heldByAnother.has(old))$('touch').querySelector('[data-press="'+old+'"]').classList.remove('down');
    if(action){
      fingers.set(id,action);
      if(!heldByAnother.has(action)){
        tap(action);
        $('touch').querySelector('[data-press="'+action+'"]').classList.add('down');
      }
    }
  }
  document.addEventListener('pointerdown',e=>{
    audio.unlock();
    if(e.pointerType==='touch'){touch=true;controllerUI(false);$('touch').hidden=!active()}
    const el=e.target.closest('[data-press]');
    if(!el||!active())return;
    e.preventDefault();el.setPointerCapture(e.pointerId);
    holdFinger(e.pointerId,el.dataset.press);
  });
  // Pointer capture keeps the original target. Hit-test the thumb so a
  // player can reverse direction without releasing the other hand's jump.
  $('touch').addEventListener('pointermove',e=>{
    const from=e.target.closest('[data-press]')?.dataset.press;
    if(!active()||!e.buttons||(from!=='left'&&from!=='right'))return;
    const to=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-press]')?.dataset.press;
    holdFinger(e.pointerId,to==='left'||to==='right'?to:null);
  });
  function fingerUp(e){holdFinger(e.pointerId,null)}
  document.addEventListener('pointerup',fingerUp);document.addEventListener('pointercancel',fingerUp);
  document.addEventListener('lostpointercapture',fingerUp);
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-action]');
    if(el&&!el.disabled)doAction(el.dataset.action);
  });
  window.addEventListener('blur',()=>{
    clearInput();
    if(movie){movie.blurred=true;syncMovie()}
    if(active()&&!testing)pause();
  });
  window.addEventListener('focus',()=>{
    if(movie){movie.blurred=false;syncMovie()}
  });
  document.addEventListener('visibilitychange',()=>{
    if(movie)return syncMovie();
    if(document.hidden&&active())pause();
    audio.pause(document.hidden||mode==='pause'||mode==='skipRen'||(mode==='guide'&&fromGuide==='pause'));
  });
  // Discover controllers already exposed at boot and ones that connect
  // later. With no controller present the title screen needs no frame loop.
  const standard={jump:'A',back:'B',attack:'X',retry:'Y',dash:'RB',start:'Menu'};
  const joystick={jump:'1',back:'2',attack:'3',retry:'4',dash:'6',start:'10'};
  let labels=standard,controllerName='',padSlot=-1,disconnected=false;
  function controllerUI(on){
    if(hasPad===on)return;
    hasPad=on;
    frame.classList.toggle('pad',on);
    if(on){
      touch=false;$('touch').hidden=true;
      if(!active()&&!['story','choice'].includes(mode)&&!document.activeElement?.matches('#menu button,#paper button'))menuMove(1);
    }
    if(mode==='guide')showGuide();
  }
  function pads(){
    try{return navigator.getGamepads?.()||[]}catch{return []}
  }
  function losePad(){
    if(padSlot<0)return;
    padSlot=-1;gamepad={};padOld={};
    $('controller').hidden=true;
    controllerUI(false);
    if(active()){disconnected=true;pause()}
  }
  function discover(){
    const list=pads();
    if(padSlot>=0){
      if(list[padSlot]&&list[padSlot].connected!==false)return;
      losePad();
    }
    for(let i=0;i<list.length;i++){
      const pad=list[i];
      if(!pad||pad.connected===false)continue;
      padSlot=i;
      const xbox=/x[ -]?box|xinput|045e/i.test(pad.id);
      labels=xbox||pad.mapping==='standard'?standard:joystick;
      controllerName=xbox?'Xbox':labels===standard?'Controller':'Joystick';
      text($('padName'),controllerName+' connected');
      text($('padSelect'),labels.jump);
      $('controller').hidden=false;
      controllerUI(true);
      if(disconnected&&mode==='pause')pause();
      disconnected=false;
      requestFrame();return;
    }
  }
  function analog(raw){
    const magnitude=Math.abs(raw);
    return magnitude<=.18?0:Math.sign(raw)*Math.min(1,(magnitude-.18)/.72);
  }
  function poll(){
    const pad=pads()[padSlot];
    if(!pad||pad.connected===false){losePad();discover();return}
    const b=i=>!!pad.buttons[i]?.pressed;
    const x=pad.axes[0]||0,y=pad.axes[1]||0;
    const move=b(14)||b(15)?Number(b(15))-Number(b(14)):analog(x);
    // Lower the release threshold to keep a tilted stick from flickering
    // between menu entries. Gameplay uses the full analog range.
    const s={left:b(14)||x<-(padOld.left ? .34 : .58),right:b(15)||x>(padOld.right ? .34 : .58),
      up:b(12)||y<-(padOld.up ? .34 : .58),down:b(13)||y>(padOld.down ? .34 : .58),
      jump:b(0),attack:b(2),dash:b(5),undo:b(1),retry:b(3),start:b(9),move};
    const fresh=k=>s[k]&&!padOld[k];
    if(!rotation.hidden){padOld=s;return}
    if(fresh('jump')||fresh('attack')||fresh('dash')||fresh('undo')||fresh('retry')||fresh('start')||
       fresh('left')||fresh('right')||fresh('up')||fresh('down')||fresh('move')){
      audio.unlock();controllerUI(true);
    }
    if(active()){
      if(fresh('start'))pause();
      else if(fresh('retry'))retry();
      else{
        gamepad.move=move;
        // Latch only action buttons first pressed in gameplay. A menu
        // confirmation held into the next mode must never launch a jump.
        for(const k of ['jump','attack','dash']){
          if(fresh(k)){gamepad[k]=true;tap(k)}
          else if(!s[k])gamepad[k]=false;
        }
      }
    }else{
      if(fresh('start')&&movie)doAction('filmPause');
      else if(fresh('start')&&mode==='pause')doAction('resume');
      else if(fresh('jump')||(fresh('start')&&mode==='title'))enter();
      else if(fresh('undo'))back();
      else if(fresh('up')||fresh('left'))menuMove(-1,fresh('up'));
      else if(fresh('down')||fresh('right'))menuMove(1,fresh('down'));
    }
    padOld=s;
  }
  window.addEventListener('gamepadconnected',discover);
  window.addEventListener('gamepaddisconnected',e=>{
    if(!e.gamepad||e.gamepad.index===padSlot){losePad();discover()}
  });
  window.addEventListener('focus',discover);
  function tick(cmd){
    if(bout){
      if(!bout.done){
        const fighting=bout.end<0;
        bout.step(step,cmd);
        if(fighting)bout.clock+=step/(prefs.slow?.75:1);
        // Bank the winning hit before the final pose. Pause, rotation or
        // a quick retry during the pose must not discard a learned skill.
        if(fighting&&bout.won){
          prefs=KazeJourneys.finishDojo(prefs,bout);
          store();
        }
      }
      return;
    }
    if(ren){if(!ren.done)ren.step(step,cmd);return}
    if(game.done)return;
    game.step(step,cmd);scene.tick(step);
    if(game.escort&&!game.escortSeen&&game.player.x>game.escort.x-510){
      game.escortSeen=true;
      notice('Ren’s crew sealed the vent',2);
    }
    game.clock+=step/(prefs.slow?.75:1);
    game.ghost.tick(game.player,game.clock,game.dead,game.time-(game.boss||game.blade).cut<.32);
  }
  function requestFrame(){if(!raf&&!testing)raf=requestAnimationFrame(update)}
  function update(now){
    raf=0;
    if(ready&&padSlot>=0)poll();
    if(mode==='story'&&!heldMovie()){
      if(lastTime)movie.t+=Math.max(0,(now-lastTime)/1000);
      lastTime=now;
      if(movie.t>=movie.duration)endMovie();
      else drawMovie();
    }else if(active()){
      const dt=lastTime?Math.min(.075,Math.max(0,(now-lastTime)/1000)):0;
      budget(now,dt);lastTime=now;acc+=dt*(prefs.slow?.75:1);
      while(acc>=step){tick(input());acc-=step}
      render();
    }
    if(active()||(movie&&!heldMovie())||padSlot>=0)requestFrame();
  }
  Promise.all(['day','dusk','moon','cliff','tree','storm','dragon','ward','sunrise','guardian','tide','forge','stars','courier','fleet','home',...KazeFilm.assets].map(async key=>{
    const img=new Image();
    const file=KazeFilm.assets.includes(key)?'film-'+key:key;
    img.src=window.KAZE_ART?.[file]||'art/'+file+'.webp';
    await img.decode();images[key]=img;
  })).then(()=>{
    ready=true;setMode('title');discover();
    if(testing)window.qa={seekStory,get movie(){return movie},get game(){return game},get ren(){return ren},get bout(){return bout},get mode(){return mode},advance(batch){
      if(!active())return;
      for(const cmd of batch)tick(cmd);
      render();
    }};
    if(queued)doAction(queued);
  }).catch(error=>{
    $('error').hidden=false;$('error').textContent='Could not load the game. Open the complete KAZE.html file.';
    console.error(error);
  });
})();
