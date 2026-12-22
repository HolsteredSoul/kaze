// Dragon's Wake. Arena clocks, collisions and the climb are independent of rendering.
(() => {
  'use strict';
  const {sin, min, max, abs} = Math;
  function makeLevel() {
    const platforms = [], checkpoints = [], pickups = [], hints = [], walls = [], arenas = [], spikes = [];
    let end = -160, last;
    function deck(gap, y, w, kind='palace', life=.95){
      const x = end + gap;
      last = {x,y,w,baseX:x,baseY:y,dx:0,dy:0,kind,active:true,shake:0,life};
      platforms.push(last);
      end = x+w;
    }
    const roof=(gap,y,w)=>deck(gap,y,w,'roof');
    const hint=(kind,x=end-510)=>hints.push({kind,x});
    const light=(off=100)=>checkpoints.push({x:last.x+off,y:last.y,active:false});
    function path(big=false){
      const marks=big ? [[102,177],[156,177],[210,177],[264,177],[318,177]]
                      : [[45,160],[98,181],[151,161]];
      for(const [n,h] of marks)pickups.push({kind:'mote',x:end+n,y:last.y-h,active:true});
    }
    function climb(top){
      const x=end-20;
      hint('wall',x-470);
      walls.push({x,top,bottom:last.y});
      for(let y=last.y-80;y>top+8;y-=60)pickups.push({x:x-28,y,kind:'mote',active:true});
      deck(-20,top,312);
    }
    function duel(gap,y){
      deck(gap,y,1110);
      light(107);
      arenas.push({x:last.x,y,i:arenas.length});
    }
    // A long first leap shows why a second press matters. The first rooftop
    // gives a full second to jump clear once the tiles begin to break.
    deck(0,525,737);
    hint('dash',240);path(true);
    roof(355,462,278);path();
    deck(163,537,500);climb(310);
    path();roof(174,406,244);path();duel(168,536);
    // A collapsing causeway leads to the second battlement.
    hint('roof',end-425);path();
    roof(168,459,234);path();
    roof(179,390,250);path();
    deck(178,478,422);light();path(true);
    deck(352,570,443);climb(296);
    path();roof(186,373,251);path();
    roof(176,455,255);path();duel(165,542);
    // Climb beside the dragon. The next row of roofs falls away.
    path(true);deck(366,493,372);light();
    path();deck(186,575,490);climb(310);
    path();roof(186,382,232);path();
    roof(170,461,240);path();
    roof(178,515,230);path(true);
    deck(347,419,396);light();
    path();roof(164,474,256);path();duel(152,555);
    // One high crossing with three tailwinds. Miss a crystal and the
    // lower balconies offer a slower route back onto the summit.
    path();deck(176,477,229);
    path();roof(160,403,227);
    path();deck(174,394,350);light();
    const launch=end;
    hint('chain',launch-390);
    for(let i=0;i<4;i++){
      const offset=i*250, height=last.y-177-i*35;
      pickups.push({kind:'mote',x:launch+offset+125,y:height,active:true});
      pickups.push({kind:'mote',x:launch+offset+185,y:height,active:true});
      if(i<3)pickups.push({kind:'crystal',x:launch+offset+290,y:height+20,active:true});
    }
    deck(241,565,404);
    deck(105,462,225);
    deck(135,362,1100);
    const goal={x:last.x+405,y:last.y};
    return {start:{x:250,y:525}, platforms, checkpoints, pickups, hints, walls, arenas, spikes,launch,
      springs:[], goal,width:goal.x+637,motes:pickups.filter(item=>item.kind==='mote').length};
  }
  function crossing(g){
    const c=g.crossing;
    c.platforms=[];
    c.route=c.aid==='gale'?(c.sash==='beacon'?'smoke':'shutters'):
      (c.sash==='gale'?'pennant':'stairs');

    // After the first binding, an early leap leaves the collapsing causeway.
    // Each intervention unfolds the next landing. The shutter run starts
    // in the air, so even its first landing needs a successful cut.
    function deck(x,y,w,requires){
      const s={kind:'crossing',x,y,w,baseX:x,baseY:y,requires,active:false};
      c.platforms.push(s);
      return s;
    }
    function land(kind,x,s){
      c.targets.push({kind,x,y:s.y-32,action:'land',deck:s});
    }
    function cut(kind,x,y){
      c.targets.push({kind,x,y,action:'dash'});
    }
    // Redirect the same nine motes when the player commits to this fork.
    // The gold lines describe either a running leap or the two sides of
    // a wind target, leaving a clear opening for the chime itself.
    const upper=[];
    function row(x,y){
      upper.push([x,y],[x+54,y],[x+108,y]);
    }
    function gust(x,y){
      upper.push([x-125,y],[x-71,y],[x+81,y]);
    }
    function leap(x,y){
      upper.push([x+93,y-160],[x+147,y-181],[x+201,y-161]);
    }
    if(c.route==='shutters'){
      cut('gate',3730,355);deck(3820,414,248,1);
      cut('gate',4245,237);deck(4340,362,258,2);
      cut('gate',4775,183);deck(4860,264,155,3);
      row(3860,382);gust(4245,237);gust(4775,183);
    }else{
      land(c.route==='pennant'?'pennant':'wick',3740,deck(3570,414,285,0));
      if(c.route==='stairs'){
        land('wick',4120,deck(4015,324,245,1));
        land('wick',4520,deck(4380,260,280,2));
        deck(4660,260,335,3);
        leap(3807,414);leap(4212,324);row(4730,228);
      }else if(c.route==='pennant'){
        cut('bell',4035,237);deck(4180,364,200,2);
        cut('bell',4565,183);deck(4710,288,285,3);
        gust(4035,237);gust(4565,183);row(4840,256);
      }else{
        cut('vent',4035,237);cut('vent',4285,205);
        deck(4410,310,585,3);
        gust(4035,237);gust(4285,205);row(4590,278);
      }
    }
    c.trace=g.level.pickups.filter(m=>m.x>c.targets[0].x&&m.x<g.level.checkpoints[1].x)
      .map((m,i)=>({m,low:[m.x,m.y],high:upper[i]}));
  }
  function unfold(g){
    const c=g.crossing;
    for(const s of c.platforms)s.active=g.seals>0&&s.requires<=(c.engaged?c.progress:0);
  }
  function routeMotes(g,engaged){
    const c=g.crossing;
    c.engaged=engaged;
    for(const {m,low,high} of c.trace)[m.x,m.y]=engaged?high:low;
    unfold(g);
  }
  function intervene(g,oldX,oldY,wasDashing){
    const {crossing:c,player:p}=g;
    if(!g.seals||p.x<3570||p.x>4810)return;
    for(let i=0;i<c.targets.length&&i<=c.progress;i++){
      const s=c.targets[i];
      if(s.deck){
        if(g.standing!==s.deck||abs(p.x-s.x)>80)continue;
      }else if(!wasDashing||oldX>=s.x||p.x<s.x||abs(oldY-32-s.y)>45)continue;
      if(!i&&!c.engaged)routeMotes(g,true);
      if(!c.engaged)continue;
      // The first vent supplies a second gust even on a replay of this
      // section. Match the normal crystal's upward kick on the last tick.
      if(i===1&&s.kind==='vent'){
        p.canDash=true;
        if(p.dashing)g.lift=-400;else p.vy=-400;
      }
      if(i!==c.progress)return;
      c.progress++;
      c.at=g.time;
      c.helped=c.progress===c.targets.length;
      unfold(g);
      g.onEvent(c.helped?'allies':'chime',s.x,s.y,c.progress);
      return;
    }
  }
  function respawn(g){
    const old=g.boss;
    g.boss={wall:null,arena:null,elapsed:0,phase:0,open:false,hint:'',waves:[],shots:[],
      hit:-10,cut:-10,shotLock:0,wasHeld:old?.wasHeld||false,
      pair:null,readyAt:0,twinReady:false,guardWave:null,parryAt:-10,splitHit:-10,
      focus:old?.savedFocus||0,savedFocus:old?.savedFocus||0,
      broken:-10,down:null,free:old?.free??-1,freedomAt:old?.freedomAt??-1,
      boltX:null,thunder:false,counterAt:-10,counterX:0,counterY:0,launchAt:-10,
      wardX:0,wardY:0,health:0,wind:0,
      roar:old?.roar||false,firstWave:false,secondWave:false,warning:false};
    g.player.wall=false;
    // Keep the earned lights. The player may choose either route again.
    routeMotes(g,false);
  }
  function ascend(g,dt,input,oldX,oldY){
    const p=g.player,b=g.boss;
    if(!b.wall){
      for(const wall of g.level.walls){
        const face=wall.x-28;
        if(oldX>face+2 || p.x<face || p.y<=wall.top+1 || p.y>wall.bottom+16)continue;
        // Braking can carry the runner past the banner after Right is
        // released. Stop at its front face without widening the grab zone.
        if(input.move>0 && p.vx>=0){
          // Let a jump back onto the lip clear the last body length
          // without turning into a second wall run.
          if(p.vy<0 && p.y<wall.top+68){p.x=face;break}
          b.wall=wall;
          g.onEvent('wall',wall.x,oldY);
        }else if(p.vx>0){
          p.x=face;p.vx=0;
        }
        break;
      }
    }
    if(!b.wall)return;
    const {x,top}=b.wall;
    // The banner catches the runner once, so they needn't hold a perfect input.
    p.x=x-28;p.y=oldY-470*dt;p.vx=0;p.vy=-470;
    p.grounded=false;p.wall=true;p.dashing=false;p.facing=1;
    g.standing=null;g.coyote=g.lift=g.dashLeft=g.dashBuffer=g.jumpBuffer=0;g.cutting=false;
    if(p.y<=top){
      p.x=x+5;p.y=top;p.vx=400;p.vy=0;
      p.grounded=p.canDash=true;p.wall=false;b.wall=null;
      g.standing=g.level.platforms.find(s=>s.baseX===x&&s.baseY===top);
    }
  }
  function ignite(g,a,n){
    const b=g.boss;
    b.waves.push({x:a.x+852,y:a.y,vx:-(420+a.i*50),age:0,h:56+a.i*6,number:n});
    g.onEvent('flame',a.x+852,a.y,n);
  }
  function breakLock(g){
    const b=g.boss;
    b.down=b.arena;b.arena=null;b.open=false;b.broken=g.time;
    b.shots.length=b.waves.length=0;b.hint='';b.wind=0;
    // Bank only the focus from completed bindings. Retrying a fight
    // restores its opening charge, never a second reward for one hit.
    b.savedFocus=b.focus;b.pair=b.guardWave=null;b.twinReady=false;
    ++g.seals;
    if(g.seals===1)unfold(g);
    g.onEvent('strike',b.wardX,b.wardY,g.seals);
    if(g.seals===3)b.freedomAt=g.time+.65;
  }
  function gainFocus(g){
    const {boss:b,player:p}=g;
    if(g.training>=3&&b.focus<KazeDojo.combat.focus)
      g.onEvent('focus',p.x,p.y-78,++b.focus);
  }
  function charged(g){
    return g.training>=3&&g.boss.focus===KazeDojo.combat.focus&&!g.player.grounded&&g.boss.open;
  }
  // Trained techniques only apply during a binding. A rushed second
  // press breaks the rhythm. No held or buffered inputs become counters.
  function trainedCut(g){
    const {boss:b,player:p,time:t}=g,rules=KazeDojo.combat;
    const twin=b.twinReady,splitter=charged(g);
    b.guardWave=null;b.twinReady=false;
    if(t<b.readyAt){
      b.pair=null;
      b.readyAt=max(b.readyAt,t+rules.cooldown);
      return;
    }
    b.cut=t;
    b.readyAt=t+(splitter||twin?rules.recovery:rules.cooldown);
    if(splitter)b.focus=0;
    // The second cut may overtake the first if Kaze closes the distance.
    // Count both landings on one pair, regardless of their arrival order.
    const pair=splitter?null:twin?b.pair:{at:t,hits:0};
    b.pair=twin?null:pair;
    b.shots.push({x:p.x+23,y:p.y-33,vx:1010,age:0,arena:b.arena,pair,twin,splitter});
    g.onEvent(splitter?'splitter':twin?'twin':'blade',p.x,p.y-33,1);
  }
  // The sword is aimed at the lock. Each swing commits one visible traveling blade.
  // Before the dragon exhales, the ward turns incoming shots into sparks.
  function swing(g,dt,input){
    const {player:p,boss:b,time:t}=g;
    const want=input.attack&&!b.wasHeld;
    b.wasHeld=!!input.attack;
    if(b.arena&&g.training>0){
      if(want&&b.parryAt!==t)trainedCut(g);
    }else{
      if(want)b.shotLock=t+.115;
      if(b.shotLock>t&&t-b.cut>=.345&&!p.wall){
        b.shotLock=0;b.cut=t;
        const aim=b.arena?1:p.facing;
        b.shots.push({x:p.x+23*aim,y:p.y-33,vx:aim*1010,age:0,arena:b.arena});
        g.onEvent('blade',p.x,p.y-33,aim);
      }
    }
    for(let i=b.shots.length-1;i>=0;i--){
      const s=b.shots[i],target=s.arena&&s.arena===b.arena;
      const dx=target?b.wardX-s.x:0,dy=target?b.wardY-s.y:0;
      const d=target?max(1,Math.hypot(dx,dy)):1;
      if(target){
        const speed=s.splitter?1660:s.twin?1520:1100;
        s.vx=speed*dx/d;
        s.vy=speed*dy/d;
      }
      s.age+=dt;s.x+=s.vx*dt;s.y+=(s.vy||0)*dt;
      if(target&&d<=43){
        b.shots.splice(i,1);b.hit=t;
        // Sky Splitter spends its charge only on a glowing ward and
        // stays committed if the next cycle begins during its flight.
        if(!b.open&&!s.returned&&!s.splitter){
          if(s.pair&&s.pair===b.pair){
            b.pair=null;b.twinReady=false;
            b.readyAt=max(b.readyAt,s.pair.at+KazeDojo.combat.recovery);
          }
          g.onEvent('block',b.wardX,b.wardY);continue;
        }
        if(s.pair&&++s.pair.hits===2)gainFocus(g);
        if(s.splitter)b.splitHit=t;
        b.health=max(0,b.health-(s.splitter?3:s.returned?2:1));
        if(b.health===0){breakLock(g);break}
        g.onEvent('chip',b.wardX,b.wardY,b.health);
      }else if(s.age>1.1)b.shots.splice(i,1);
    }
  }
  function counter(g,i,parry=false){
    const b=g.boss,p=g.player;
    b.waves.splice(i,1);
    b.counterAt=g.time;b.counterX=p.x+34;b.counterY=p.y-29;
    b.shots.push({x:b.counterX,y:b.counterY,vx:1100,age:0,arena:b.arena,returned:true,parry});
    if(parry){
      b.parryAt=b.cut=g.time;b.readyAt=g.time+KazeDojo.combat.recovery;
      b.pair=b.guardWave=null;b.twinReady=false;
      gainFocus(g);
    }
    g.onEvent(parry?'parry':'counter',b.counterX,b.counterY);
  }
  function duel(g,a,dt,input){
    const b=g.boss,p=g.player;
    b.elapsed+=dt;
    // No invisible exit. The rotating energy tether marks the blocked edge.
    p.x=max(a.x+35,min(p.x,a.x+588));
    if(p.x===a.x+588&&p.vx>0)p.vx=0;
    if(p.x===a.x+35&&p.vx<0)p.vx=0;
    b.phase+=dt;
    if(b.phase>=5.45){
      b.phase-=5.45;
      b.firstWave=b.secondWave=b.warning=false;
      b.boltX=null;b.thunder=false;
    }
    const q=b.phase;
    b.wardX=a.x+807+sin(b.elapsed*1.75)*18;
    b.wardY=a.y-118+sin(b.elapsed*2.14)*17;
    b.wind=max(0,min(1,(q-.49)/1.1,(2.03-q)/.46));
    if(q>=.49&&!b.warning){b.warning=true;g.onEvent('warning',a.x+850,a.y-220)}
    if(q>=1.59&&!b.firstWave){b.firstWave=true;ignite(g,a,0)}
    if(a.i===2&&q>=2.79&&!b.secondWave){b.secondWave=true;ignite(g,a,1)}
    // Fix the danger column a full beat before impact. Keep its location
    // constant while the player escapes, even when pace assistance is on.
    if(a.i>0 && q>=.37 && b.boltX==null)b.boltX=a.i===2?a.x+588:p.x;
    if(b.boltX!=null && q>=1.31 && q<1.47){
      if(!b.thunder){b.thunder=true;g.onEvent('thunder',b.boltX,a.y)}
      if(abs(p.x-b.boltX)<46){g.die();return}
    }
    b.open=(q>=2.25||g.time-b.counterAt<1.1) && !b.waves.some(w=>w.number===0 && w.x>p.x-35);
    b.guardWave=null;
    b.twinReady=!!b.pair&&g.time>=b.readyAt&&!charged(g)&&KazeDojo.combat.twin(g.time-b.pair.at);
    for(let i=b.waves.length-1;i>=0;i--){
      const w=b.waves[i];w.age+=dt;w.x+=w.vx*dt;
      if(w.x<a.x-76){b.waves.splice(i,1);continue}
      // Only a forward burst close to a living flame catches the crest.
      // Dashing high over it or retreating remains an ordinary dodge.
      if(p.dashing&&p.facing===1&&w.x-p.x>=-30&&w.x-p.x<92&&p.y>=w.y-w.h-51){
        counter(g,i);continue;
      }
      // Predict contact at the current approach speed, capped by the
      // tether. The guard and its gold cue share this exact window.
      if(g.training>=2&&p.grounded&&!p.dashing&&g.time>=b.readyAt&&w.x>=p.x-35){
        const rules=KazeDojo.combat;
        const reach=min(a.x+588,p.x+max(0,p.vx)*rules.guard);
        if(rules.parry(max(0,(w.x-reach-35)/-w.vx))){
          b.guardWave=w;
          if(input.attack&&!b.wasHeld){counter(g,i,true);continue}
        }
      }
      if(abs(w.x-p.x)<35&&p.y>w.y-w.h+9){
        g.die();return;
      }
    }
    b.hint=!b.open||b.waves.some(w=>w.x>p.x-18&&w.x-p.x<440)?'fire':'ward';
    if(b.boltX!=null&&q<1.31&&(a.i===2||abs(p.x-b.boltX)<82))b.hint=a.i===2?'brake':'bolt';
  }
  function step(g,dt,input,oldX,oldY,wasDashing){
    const {player:p,level:L,boss:b,time:t}=g;
    if(!b.roar&&t>.28){b.roar=true;g.onEvent('roar',p.x,180)}
    b.hint='';
    ascend(g,dt,input,oldX,oldY);
    const next=L.arenas[g.seals];
    if(!b.arena&&next&&p.x>=next.x+110&&p.y<=next.y+5){
      b.arena=next;b.health=next.i+1;b.elapsed=b.phase=0;
      b.warning=b.firstWave=b.secondWave=false;
      b.boltX=null;b.thunder=false;
      g.onEvent('roar',next.x+835,next.y-230,next.i);
    }
    if(b.arena){
      duel(g,b.arena,dt,input);
      if(g.dead){
        if(g.training>0)b.wasHeld=!!input.attack;
        return;
      }
    }
    if(!b.arena&&next&&p.x>next.x+106&&p.y>next.y+5){
      // Falling below the entrance cannot bypass the barrier on a late air jump.
      p.x=next.x+106;
    }
    swing(g,dt,input);
    intervene(g,oldX,oldY,wasDashing);
    if(b.freedomAt>=0&&t>=b.freedomAt&&b.free<0){
      b.free=t;g.onEvent('freedom',p.x+100,p.y-120);
    }
    if(b.free>=0&&b.launchAt<0&&L.pickups.some(item=>item.kind==='crystal'&&!item.active)){
      b.launchAt=t;g.onEvent('launch',p.x,p.y);
    }
  }
  globalThis.KazeEncounter={makeLevel,crossing,respawn,step,goalReady:g=>g.boss.free>=0};
})();
