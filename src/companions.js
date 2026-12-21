// The helpers from Dragon’s Wake. All poses are sampled from the current
// crossing, lift, spring or bridge. No separate clock or saved animation state.
(() => {
  'use strict';
  const {sin,cos,min,max}=Math;
  const unit=x=>min(1,max(0,x));
  function ease(x){x=unit(x);return x*x*(3-2*x)}
  function stroke(c,color,width){
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function pennons(c,x,y,t){
    for(let i=0;i<2;i++){
      const w=sin(t*5+i)*10;
      c.beginPath();c.moveTo(x,y);
      c.bezierCurveTo(x+38,y-14+w,x+53,y+20+w,x+92-18*i,y+i*17-w);
      stroke(c,'#133458',9);stroke(c,'#218bdb',6);stroke(c,'#98ecff',2);
    }
  }
  // The lantern released by the family bears the fleet seal from their letter.
  function lantern(c,light,x,y,t,size,signal){
    c.save();c.translate(x,y);c.scale(size,size);
    for(let i=-1;i<=1;i++){
      const bend=sin(t*4+i)*8;
      c.beginPath();c.moveTo(i*11,44);
      c.quadraticCurveTo(13*i-bend,65,20*i+bend,84-10*Math.abs(i));
      stroke(c,'#8b2716',6);stroke(c,'#ff9454',3);
    }
    KazeAscentFilm.lamp(c,t,0,0,1,light);
    if(signal)pennons(c,24,44,t);
    c.scale(.63,.63);KazeAscentFilm.emblem(c);c.restore();
  }
  function create(g,art,fx,reduced){
    const memory=g.memory||(g.stage===4?g.crossing:null);
    if(!memory?.helped)return null;
    const dragon=memory.aid==='gale'?new KazeDragon(art,fx):null;
    const light={glow(c,x,y,r){c.drawImage(r>100?fx.red:fx.gold,x-r,y-r,2*r,2*r)}};
    const after=g.crossing?.platforms?.[1]?.x;
    const lifts=g.level.platforms.filter(p=>p.kind==='lift'&&p.x>after);
    const bridges=g.level.platforms.filter(p=>p.ring);
    const elapsed=at=>reduced?5:g.time-at;

    function haul(c){
      const {platforms:[boat,next],at,signal}=g.crossing;
      const t=reduced?0:g.time,r=next.rise||0;
      const pull=reduced?0:sin(Math.PI*r),release=signal?ease(elapsed(at)/1.15):0;
      const hand=next.x-59-15*pull,rope=boat.y-44-22*pull;
      c.save();c.lineCap='round';
      // The family from the roof. The first bell takes the slack out of
      // the towline. The child lets the lantern go on the second bell.
      c.beginPath();c.moveTo(hand-23,rope-9);c.lineTo(hand-2,rope);
      c.quadraticCurveTo(hand+44,rope+118-90*r,next.x+39,next.y+10);
      stroke(c,'#311527',7);stroke(c,'#ffc572',3);
      c.save();c.translate(0,boat.y-490);
      KazeAscentFilm.resident(c,8.7+.6*r,hand-26,.55,'#28ada7',.53-.66*pull,false);
      c.restore();
      const child=next.x+222;
      const x=child-87+65*release+5*sin(t*3),y=next.y-116-66*r-184*release+4*sin(3*t);
      if(!signal){
        c.beginPath();c.moveTo(child-16+7*r,next.y-53-6*r);c.quadraticCurveTo(x+13,y+93,x,y+33);
        stroke(c,'#45172b',4);stroke(c,'#ffcc85',2);
      }
      c.save();c.translate(0,next.y-490);c.globalAlpha*=ease(r*3);
      c.save();c.scale(-1,1);
      KazeAscentFilm.resident(c,8.8+.52*r,-child,.4,'#ff6627',.6-.54*r,true);
      c.restore();
      KazeAscentFilm.resident(c,8.8+.42*r,child+94,.52,'#248b91',-.45-.63*release,false);
      c.restore();
      lantern(c,light,x,y,t,.8,signal);
      c.restore();
    }

    // Paint the mist from the animated jaw to the underside of a real
    // platform. Nothing projects into an unlit bridge or a missing deck.
    function breathe(c,t,x,y,size,angle,tx,ty,signal){
      const jawX=x-size*(595*cos(angle)+62*sin(angle));
      const jawY=y+size*(62*cos(angle)-595*sin(angle));
      const dx=tx-jawX,dy=ty-jawY;
      for(let i=-2;i<=2;i++){
        const wave=10*i+8*sin(t*4+i);
        c.beginPath();c.moveTo(jawX,jawY);
        c.bezierCurveTo(jawX+dx*.52,jawY+wave,jawX+dx*.33,ty+wave*1.6,tx,ty+3*i);
        stroke(c,'#007e7c77',i?4:14);stroke(c,i?'#9affeda8':'#ddffed',i?2:5);
      }
      c.save();c.globalAlpha*=.44;
      for(let j=0;j<8;j++){
        const u=(j/8+t*.72)%1,w=50+u*84;
        const a=jawX+dx*u,b=jawY+ease(u)*dy+sin(12*u-t*6)*8;
        c.drawImage(fx.ice,a-w/2,b-w/4,w,w/2);
      }
      c.restore();
      c.drawImage(fx.fog,tx-113,ty-34,226,68);
      dragon.fly(c,x,y,size,angle,t);
      if(signal)pennons(c,x-6,y+size*74,t);
    }

    function behind(c,cam){
      const t=reduced?0:g.time;
      const signal=g.crossing?.signal||memory.signal;
      c.save();c.lineCap='round';
      if(g.stage===4){
        const state=g.crossing;
        if(dragon&&state?.route==='mist'&&cam>2100&&cam<4270&&(!signal||elapsed(state.at)<.82)){
          const q=signal?1:state.progress?ease(elapsed(state.at)/.48):0;
          const leave=signal?ease(elapsed(state.at)/.82):0;
          const [a,b]=state.platforms;
          c.save();c.globalAlpha*=unit((4270-cam)/580)*(1-leave);
          breathe(c,t,a.x+496+(b.x-a.x)*q,369-38*q-176*leave+6*sin(t*3),
            .25,.32+.3*leave,a.x+139+(b.x-a.x)*q,a.y+24+(b.y-a.y)*q,false);
          c.restore();
        }
        for(const p of lifts){
          const x=p.x+p.w/2;
          if(x<cam-1200||x>cam+1340)continue;
          const y=p.y+103+6*sin(3*t);
          if(dragon)breathe(c,t,x+324,y,.23,.29,x+93,p.y+35,signal);
          else{
            c.beginPath();c.moveTo(x+142,p.y+16);
            c.quadraticCurveTo(x+170,p.y-9,x+207,y-71);
            stroke(c,'#2e172f',6);stroke(c,'#ffcb7f',2.5);
            lantern(c,light,x+207,y-55,t,.87,signal);
          }
        }
      }else if(g.stage===5){
        const {spring,releasedAt}=g.level.ember;
        if(spring.x>cam-350&&spring.x<cam+1250&&(releasedAt<0||elapsed(releasedAt)<.44)){
          const q=releasedAt<0?0:ease(elapsed(releasedAt)/.44);
          const x=spring.x+294,y=spring.y-341-182*q+5*sin(t*3);
          c.globalAlpha*=1-q;
          if(dragon)breathe(c,t,x+11,y+19,.24,-.42,spring.x+40,spring.y+20,signal);
          else{
            // Draw the updraft back toward its source, beneath the coal.
            for(let i=-1;i<=1;i++){
              const bend=18*i+8*sin(t*5+i*2);
              c.beginPath();c.moveTo(x,y+55);
              c.bezierCurveTo(x-36,y+108+bend,spring.x+88+bend,spring.y-161,spring.x+11,spring.y-12);
              stroke(c,'#af30187d',i?4:10);stroke(c,'#ffe799b8',i?2:4);
            }
            lantern(c,light,x,y,t,1,signal);
          }
        }
      }else if(g.stage===6){
        for(const p of bridges){
          if(!p.ring.lit||p.x<cam-1200||p.x>cam+1420)continue;
          const q=ease(elapsed(p.ring.at)/.48),y=min(p.y+120,623)+144*(1-q)+5*sin(3*t);
          c.save();c.globalAlpha*=q;
          if(dragon)breathe(c,t,p.x+238,y,.23,.18,p.x+26,p.y+32,signal);
          else for(let i=-1;i<=1;i++){
            const x=p.x+p.w*.5+i*114,h=y+11*sin(i*3+t*4);
            c.beginPath();c.moveTo(x,p.y+22);c.lineTo(x,h-14);
            stroke(c,'#661d32',5);stroke(c,'#ffd57b',2.5);
            lantern(c,light,x,h,t+i,i?.58:.92,!i&&signal);
          }
          c.restore();
        }
      }
      c.restore();
    }
    return {behind,haul};
  }
  window.KazeCompanions={create};
})();
