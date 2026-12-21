// Ren answers from the deck. Use the same hand and contact point as Home waters.
(() => {
  'use strict';
  const {sin,exp,PI}=Math;
  const {set,plate,ease,clamp,tint,flecks,sunpath}=KazeFilm;

  function chime(c,a,g,t,impact){
    // The paper catches the gust before the heavier glass catches up.
    const gust=.13*sin(2*t)+.14*sin(3.8*t);
    const ring=t&&g.phase==='knock' ? exp(-2*g.phaseTime)*sin(9*g.phaseTime) : 0;
    const kick=t ? .044*impact*sin(g.knockTime*14) : 0;
    c.save();c.translate(242,-9);c.scale(.373,.373);
    c.rotate(.042*sin(2*t)+.074*ring+kick);
    c.drawImage(a.bell,0,0,1024,784,-512,0,1024,784);
    c.save();c.translate(-2,772);c.rotate(gust+.21*ring);
    c.drawImage(a.bell,0,772,1024,764,-510,0,1024,764);c.restore();
    c.globalCompositeOperation='screen';
    // The two fish light in turn, however long the player waits.
    for(let i=0;i<g.knocks;i++){
      const x=i?139:-123,y=i?562:414;
      const flash=i===g.knocks-1?impact:0;
      c.globalAlpha=.53+.37*flash;
      tint(x,y,264,188,'#ff9325');
      tint(x,y,73+118*flash,68+78*flash,'#fff5a9');
    }
    c.restore();
  }

  function draw(c,a,g,reduced){
    const t=reduced?0:g.time,k=g.knocks,dt=g.knockTime;
    const impact=k?1-ease(dt,0,.37):0;
    const answer=k===2?ease(dt,.12,1.72):0;
    c.save();set(c,a);
    // Stay offshore. The rail is in focus and the horizon rises behind it.
    c.save();c.translate(14*sin(1.17*t),12*sin(1.93*t));
    c.drawImage(a.tempest,0,206,1672,735,-36,-32,1744,789);
    c.fillStyle='#20183564';c.fillRect(-40,-35,1760,796);
    if(!reduced)sunpath(t,463,751,487,159,true);
    c.globalCompositeOperation='screen';c.globalAlpha=.2+.62*answer;
    tint(454,435,862,552,'#ffb15b');c.restore();
    chime(c,a,g,t,impact);
    c.translate(0,66);
    c.drawImage(a.rail,0,650,1672,291,0,650,1672,291);

    // A press is the strike. Hold contact for several frames before the recoil.
    // After the second, let the weight of the hand settle into the wood.
    const ready=112+5*sin(2.6*t);
    const spring=1-(1-clamp((dt-.049)/.184))**2;
    const lift=k===0?ready:k===1?spring*ready:23*spring*(1-ease(dt,.25,.52));
    const x=832+.18*lift,y=669-lift;
    c.save();c.globalAlpha=.12+.79*exp(-lift/57);
    tint(x+93,670,394,36,'#2b131e');tint(x+5,668,196,17,'#160c14');c.restore();
    plate('fist',x,y,.826,.00076*lift-.021,378,926);
    if(k&&dt<.37){
      c.globalCompositeOperation='screen';c.globalAlpha=.71*impact;
      tint(835,667,241,26,'#ffcb6b');
      if(!reduced){
        c.fillStyle='#fff0bf';
        for(let i=0;i<14*k;i++){
          const [u,v,w]=flecks[i];
          const dustX=835+(u-.5)*(378+dt*560);
          const dustY=664-(174+343*v)*dt+924*dt*dt;
          if(dustY>664)continue;
          c.beginPath();c.arc(dustX,dustY,1+w*2,0,2*PI);c.fill();
        }
      }
    }
    c.restore();
  }
  globalThis.KazeRenRail={draw};
})();
