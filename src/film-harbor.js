// Home waters. These takes share the film's 1672 × 941 gate and its clock.
// A chosen path determines the objects at the pier. Only an earned rescue
// brings the people, the guardian or the little boat into the composition.
(() => {
  'use strict';
  const {PI,sin,cos,exp}=Math;
  const {silk,red,crane}=KazeSea;
  const {ease,tint,flecks}=KazeFilm;
  const light={glow(c,x,y,r,color){tint(x,y,r,r,color+'bf')}};
  const blue=['#0e348a','#136fcf','#53e2ff'];
  const ink='#271524',gold='#ffc874',cream='#fff1bb';
  const peak=(t,x,w)=>exp(-(((t-x)/w)**2));
  const shapes=new Map();
  function paint(c,d,fill,line,width=1){
    if(!shapes.has(d))shapes.set(d,new Path2D(d));
    const shape=shapes.get(d);
    if(fill){c.fillStyle=fill;c.fill(shape)}
    if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke(shape)}
  }
  function shade(c,x,y,X,Y,...colors){
    const g=c.createLinearGradient(x,y,X,Y);
    colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));
    return g;
  }
  function cord(c,x,y,X,Y,dip,w){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+X)*.5,(y+Y)*.5+dip,X,Y);
    c.lineWidth=w;c.strokeStyle=ink;c.stroke();
    c.lineWidth=w*.52;c.strokeStyle='#cb8142';c.stroke();
    c.lineWidth=w*.19;c.strokeStyle=cream;c.stroke();
  }
  function flock(c,t,x,y){
    for(const side of [-1,1])for(let j=1;j<=2;j++){
      const phase=t-.16*j;
      const dx=side*(132+180*j)*(1-.1*t),dy=54+71*j+32*sin(3*phase);
      crane(c,t,x+dx,y+dy,151-24*j,-1.53+.44*side,.21,.31*side,.8*sin(7*phase));
    }
  }
  function signal(c,t,x,y,z,roll){
    // The two streamers of the Bellwater yoke hang below the red masthead.
    c.save();c.translate(x,y);c.scale(z,z);c.rotate(roll);c.translate(16,-853);
    silk(c,0,0,t,593,33,.018,blue,.3);
    silk(c,0,26,t,411,17,-.071,blue,.86);
    paint(c,'M-13 -28H14V42H-13Z',gold,ink,3);
    paint(c,'M-10 -21H11V32H-10Z','#174fa4');
    c.restore();
  }
  function boat(c,t,x,y,z){
    // The same hull, red streamer and jade lamp as Ren's playable rescue.
    c.save();c.translate(x,y);c.scale(-z,z);
    tint(0,5,161,22,'#111c2c');
    c.save();c.beginPath();c.rect(-228,-218,376,221);c.clip();
    c.rotate(.054*cos(2.14*t));KazeFilm.plate('ship',-104,-175,.156);
    silk(c,0,-164,t,117,10,.07,red);
    tint(77,-49,39,41,'#16efad');tint(77,-49,13,13,'#eeffce');c.restore();
    for(let j=0;j<63;j++){
      const [f,h,w]=flecks[j],u=(t*1.1+f)%1;
      c.globalAlpha=.81*(1-u);
      c.fillStyle=j%3?'#fffdd9':'#b3fff6';
      c.fillRect(66-213*u+w*60,-3+16*h+2*sin(t*5+j),5+16*w,2);
    }
    c.restore();
  }
  function tow(c,t,x,y,z,roll){
    const X=x+277+43*cos(t),Y=y+99+13*sin(t*2.4+.81);
    const depth=z*2.1;
    cord(c,x+422*z,y-(142+430*roll)*z,X-62*depth,Y-36*depth,49,6);
    boat(c,t,X,Y,depth);
  }
  function answer(c,t){
    // A glint along the wet grain catches each impact on the rail.
    for(const beat of [1.75,2.25]){
      const k=(t-beat)/.58;
      if(k<0||k>=1)continue;
      c.save();c.globalCompositeOperation='screen';c.globalAlpha=.86*(1-k);
      tint(692-448*k,797-k*26,252,25,'#ffae37');
      tint(875+375*k,808-k*11,161,24,'#ffcf73');c.restore();
    }
  }
  function lamp(c,t,x,y,z,lit=true){
    KazeAscentFilm.lamp(c,t,x,y,z,light,+lit);
    silk(c,x,y+47*z,t,62*z,8*z,1.68,red);
  }
  function pierDeck(c){
    const timber=shade(c,0,6,0,76,'#b96228','#592938','#21132a');
    paint(c,'M-305 -15H479L531 8L525 51H-305Z',timber,ink,6);
    for(let j=0;j<10;j++){
      const x=j*53;
      cord(c,x,-13,x+10,9,0,3);
      if(j%3)continue;
      c.save();c.translate(x+9,0);
      paint(c,'M-13 27H18L21 189H-18Z',timber,ink,4);
      for(let k=0;k<4;k++)cord(c,-14,31+7*k,18,27+8*k,9,6);
      for(let k=0;k<13;k++){
        const f=flecks[13*j+k];
        c.fillStyle=k%2?'#ffffcd':'#142d37';
        c.fillRect(-39+32*f[1],185+24*f[0],16+41*f[2],2.4);
      }
      c.restore();
    }
    cord(c,-30,9,526,9,0,6);
    cord(c,-30,41,526,41,0,3);
  }
  function families(c,t,m){
    const flags=m.sash==='gale'&&m.harbor==='gale';
    for(let j=0;j<3;j++){
      const x=148+99*j,z=[1.08,.76,1.16][j],q=t-.34*j;
      const wave=.25+.69*ease(q,.15,1.65)+.13*sin(q*3.64);
      const arm=(j===1?.99:0)+.24-wave;
      // Carry the three rooftop silhouettes onto the pier. The lamps lift
      // in sequence as the leading boat draws level with the family.
      c.save();c.translate(0,-496);
      KazeAscentFilm.resident(c,7.86+.24*sin(3*q),x,z,['#1c646c','#b03b25','#295475'][j],arm,j===1);
      c.restore();
      const a=.24-wave,b=x+z*(-10+61*cos(a)+10*sin(a)),h=-6+z*(-100+61*sin(a)-10*cos(a));
      if(flags){
        cord(c,b,h,b+14,h-91,0,5);
        silk(c,b+14,h-91,q,139*z,14*z,.17,red,j);
      }
      const X=b+z*(13+9*cos(q*4)),Y=h+46*z;
      cord(c,b,h,X,Y-29*z,4,3);
      lamp(c,q,X,Y,.51*z);
    }
  }
  function welcome(c,t,m){
    c.save();c.translate(343,666);c.scale(.63,.63);
    pierDeck(c);families(c,t,m);c.restore();
  }
  function quay(c,t,m){
    if(m.rescued)boat(c,t,904-61*t,766+13*sin(t*1.78),1.18+.19*ease(t,0,4));
    const relay=m.aid==='beacon'&&m.harbor==='gale';
    if(m.signal||relay){
      // Match the camera and local coordinates of the rocking bow plate.
      const k=1-(1-t/4)**2,z=.762-.065*k;
      KazeFilm.camera(854-22*k,442+25*k,1.157-.119*k);
      c.translate(1370-107*k+8*cos(t*2.4),279-28*k+13*sin(t*2.35));
      c.rotate(.019*sin(t*1.62)-.026);c.scale(z,z);
      if(m.signal){
        c.save();c.translate(-170,61);
        silk(c,0,0,t,397,22,.15,blue);
        silk(c,0,22,t,243,15,-.014,blue,.4);
        paint(c,'M-13 -19L15 -27L18 17L-6 33Z','#1765a6',ink,3);
        paint(c,'M-9 -13L12 -19M-5 23L14 11',null,gold,3);c.restore();
      }
      if(relay){
        // A wave along the gunwale, one light or scarf at a time.
        for(let i=0;i<4;i++){
          const f=ease(t,.16+i*.31,.87+i*.31),x=-143+211*i,y=366+33*i;
          if(m.sash==='gale')silk(c,x,y,t,181*f,23,-.19,red,i*.52);
          else if(m.sash==='beacon'){
            cord(c,x,y,x,y+57,0,7);
            lamp(c,t+i,x,y+120,1,f);
          }
        }
      }
      c.restore();
    }
  }
  function knot(c,t,cut){
    // Match the band Ren tied before he sailed. Cut ends have ragged
    // corners. The unbroken sash lifts on the same beat as the folded bird.
    const dye=shade(c,-30,-118,32,111,'#691832','#fc460d','#aa1014','#ee4119','#700e16');
    paint(c,'M-46 -105Q4 -115 45 -105Q53 0 47 104Q6 114 -43 107Q-36 0 -46 -105Z',dye,'#661a23',4);
    paint(c,'M-34 -101Q-28 0 -32 106M37 -102L35 105',null,gold,3);
    if(cut){
      for(let j=0;j<3;j++){
        c.save();c.translate(-14,73+j*10);c.rotate(-1.14+.33*j+.09*sin(5*t+j));
        paint(c,'M0 -13Q-59 -21 -126 -12L-109 0L-131 14L-85 9Q-49 2 -3 18Z',dye,'#751921',3);
        paint(c,'M-17 -6L-109 -6',null,gold,2);c.restore();
      }
    }else silk(c,-7,72,t,519,36,-.98,red);
    paint(c,'M-41 45Q-1 26 38 44Q52 73 31 101L-32 108Q-52 87 -41 45Z',dye,ink,4);
    paint(c,'M-27 43Q-1 81 -22 106M18 41Q43 71 18 103',null,gold,3);
  }
  function wind(c,t,x,y,z){
    c.save();c.translate(x,y);c.scale(z,z);
    KazeAscentFilm.wind(c,t,f=>[-1420+1580*f+157*sin(7*f),143-440*f**3+108*sin(9*f+t)],84);
    c.restore();
  }
  function hands(c,t,m,x,y,angle,rx,ry,release){
    if(m.sash==='beacon'||m.sash==='gale'){
      c.save();c.translate(x,y);c.rotate(angle);c.scale(.704,.704);
      c.translate(-436,187);c.rotate(-.46);
      knot(c,t,m.sash==='beacon');c.restore();
    }
    if(m.gate&&t>2.45){
      c.save();c.globalAlpha=ease(t,2.45,3.65)*(1-ease(t,4.57,5.35));
      wind(c,t,823+153*release,512-497*release,.83);c.restore();
    }
    if(m.rescue){
      const u=ease(t,.13,2.61),up=ease(t,3.38,5.3);
      crane(c,t,rx+45+313*(1-u)-252*up,ry-38-771*(1-u)-890*up,254-30*up,
        2.95-.64*up,.14+.21*up,-.12,.31+.59*(1-u+up)*sin(7*t),1.07,u*(1-up));
    }
  }
  function breath(c,t,m,dragon){
    const visit=ease(t,.12,2.72),leave=ease(t,3.84,5.66);
    const x=1651-933*visit-925*leave,y=115+223*visit**3-219*leave+21*cos(t*4);
    const z=.22+.17*visit-.19*leave;
    dragon.fly(c,x,y,z,-.31*visit+.59*leave,t+3);
    const puff=ease(t,1.9,2.9)*(1-ease(t,3.43,4.19));
    if(!puff)return;
    const warm=m.sash==='beacon';
    const dx=438-(x-171),dy=461-(y+54);
    c.save();c.translate(x-171,y+54);c.globalCompositeOperation='screen';
    for(let j=0;j<53;j++){
      const [a,b,w]=flecks[j],u=(t*.94+a)%1,s=(b-.5)*94;
      c.globalAlpha=puff*sin(PI*u)*.89;
      const X=u*dx+s*u+28*sin(u*7+t),Y=u*dy+(w-.5)*u*63;
      tint(X,Y,15+u*33,17+u*31,warm?'#ff601e':'#6df3d9');
      c.fillStyle=warm?'#ffce59':'#fff5cc';c.fillRect(X,Y,2+3*w,7);
    }
    c.restore();
  }
  function wick(c,t,lit,bend){
    paint(c,'M-49 -29L-13 2H11L50 -29Z','#852a1d',ink,5);
    paint(c,'M-49 -29H50M-13 -1H15',null,gold,5);
    for(let j=-1;j<=1;j++){
      c.save();c.translate(j*18,-25);c.rotate(j*.28);
      paint(c,'M-6 0L-9 -52L0 -45L7 -61L5 0Z','#ed3917',ink,3);
      paint(c,'M1 0V-44',null,'#ffc668',2);
      c.translate(0,-48);c.scale(lit,lit);c.rotate(.11*sin(t*6+j)-bend);
      tint(0,-29,83,113,'#ff9812df');
      paint(c,'M0 15Q-31 4 -16 -38L-9 -24Q6 -41 6 -75Q42 4 0 15Z','#ff8f1b');
      paint(c,'M0 8Q-18 4 3 -35Q17 -7 0 8Z',cream);c.restore();
    }
  }
  function pier(c,t,m){
    const family=m.helped&&m.aid!=='gale',dragon=m.helped&&m.aid==='gale';
    const cut=m.sash==='beacon',whole=m.sash==='gale',gust=m.harbor==='gale';
    if(!family&&!dragon&&!cut&&!whole&&m.aid!=='beacon'&&m.aid!=='gale')return;
    c.save();c.translate(-28,764);
    pierDeck(c);
    if(family){
      c.save();c.translate(92,0);c.scale(.78,.78);families(c,t,m);c.restore();
    }
    c.translate(471,0);
    const pole=shade(c,-15,0,15,0,'#372030','#aa5633','#522435','#281329');
    paint(c,'M-14 23L-13 -317L0 -336L13 -317L15 23Z',pole,ink,4);
    for(const y of [-299,-281,-245,-66,-48]){
      c.fillStyle=gold;c.fillRect(-14,y,28,6);
    }
    // Missed aid is an empty pier. Only the unlit stair lantern or the
    // closed shutters remain to identify which path Kaze tried.
    if(!m.helped&&m.aid==='beacon'){
      cord(c,0,-135,-201,-187,24,10);
      cord(c,-166,-168,-166,-124,0,5);lamp(c,t,-166,-71,.84,false);
    }
    if(!m.helped&&m.aid==='gale'){
      paint(c,'M-201 -171H0V-13H-201Z',shade(c,0,-174,0,-15,'#293b5b','#246572','#19253c'),ink,7);
      for(let j=0;j<7;j++)cord(c,-197,-164+23*j,-8,-164+23*j,0,6);
      paint(c,'M-212 -14V-181H-191V-14ZM-203 -62L-27 -172H-3L-194 -44Z','#713d37',ink,4);
      paint(c,'M-208 -175V-18M-194 -62L-27 -167',null,gold,2);
    }
    if(cut){
      c.save();c.translate(0,-249);
      wick(c,t,dragon&&!gust?ease(t,2.36,3.09):1,gust?.14+1.01*peak(t,3.1,.74):.04);
      c.restore();
    }
    if(whole){
      const drop=m.aid==='gale'&&!gust?183*ease(t,2.3,4.17):0;
      silk(c,0,-278+drop,t,423,40,-.13,red);
      if(m.aid==='beacon'&&!gust){
        const y=-119-98*ease(t,.4,2.9);
        cord(c,-12,-278,-91,y,25,6);lamp(c,t,-91,y,1.04);
      }
    }
    if(!gust&&dragon){
      cord(c,0,-186,-42,-157,8,6);lamp(c,t,-42,-99,.96);
    }
    c.restore();
  }
  function flight(c,t,m,u){
    if(m.gate){
      c.save();c.globalAlpha=.8*(1-ease(t,2.34,4.04));
      wind(c,t,503+236*u,521-417*u,.84);c.restore();
    }
    if(m.rescue){
      for(const dir of [-1,1]){
        const x=755+331*dir+123*sin(t*1.48+dir)+131*u;
        const y=489-303*u+54*sin(1.73*t+dir);
        crane(c,t,x,y,191-87*u,-1.13+dir*.55,.18,dir*.41,.68*sin(t*7.3+dir),1.11);
      }
    }
  }
  globalThis.KazeHarbor={flock,signal,tow,answer,welcome,quay,hands,breath,pier,flight};
})();
