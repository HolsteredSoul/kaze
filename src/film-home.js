// Home waters. The ember clears the last three gates, then the sky opens.
(() => {
  'use strict';
  const {PI,sin,cos,min,max,pow,exp}=Math;
  const {camera,plate,tint,air,sunpath,drift,flecks,ease,clamp}=KazeFilm;
  const {sky,clouds,ship,crane,mist,silk,driftHair,indigo,red}=KazeSea;
  const peak=(t,x,w)=>exp(-(((t-x)/w)**2));
  let guardian;
  function gate(c,t,x,y,r,alpha){
    c.save();c.translate(x,y);c.scale(r,r);c.rotate(.19*t);
    c.globalAlpha=alpha;
    for(const [w,color,radius] of [[.089,'#ff854535',1],[.025,'#efa549',1],[.009,'#fffdcc',1],[.0031,'#fcaa4d',.94]]){
      c.strokeStyle=color;c.lineWidth=w;
      c.beginPath();c.arc(0,0,radius,0,2*PI);c.stroke();
    }
    for(let i=0;i<32;i++){
      c.rotate(PI/16);
      if(i%4===0)tint(.965,0,.29,.16,'#ff8a35b0');
      const p=i%4?.027:.084;
      c.fillStyle=i%4?'#ffbc50':'#ffffd0';
      c.beginPath();c.moveTo(.966-p,0);c.lineTo(.963,p*.38);c.lineTo(.966+p,0);c.lineTo(.963,-p*.38);c.closePath();c.fill();
    }
    c.restore();
  }
  function passage(c,a,t,m){
    sky(c,a.stars,1.07+.065*t,.3,.53);
    clouds(c,t,701-62*t,899,.76,.63);
    const X=821+74*sin(t*1.1),Y=438+36*sin(1.31*t);
    c.save();c.globalCompositeOperation='screen';
    for(const d of [4.1,2.63,1.16]){
      const z=d-t;
      if(z<-.43)continue;
      const r=317/max(.125,z+.61);
      gate(c,t,X+z*46,Y-z*15,r,clamp(1.27-z*.22));
      tint(X,Y,1280,890,'rgba(255,190,111,'+.45*peak(t,d,.142)+')');
    }
    const x=X+186*cos(t*2.8),y=Y+97*sin(2.3*t);
    for(let i=0;i<265;i++){
      const [u,v,d]=flecks[i],l=(u+t*.61)%1,j=PI*2*v;
      c.globalAlpha=.25+.51*l;
      const left=X+1327*l*l*cos(j),top=Y+701*l*l*sin(j);
      c.strokeStyle='#ffd578';c.lineWidth=1+2*d;
      c.beginPath();c.moveTo(left,top);c.lineTo(left+104*l**4*cos(j),top+61*l**4*sin(j));c.stroke();
    }
    c.restore();
    if(m?.flock)KazeHarbor.flock(c,t,x,y);
    tint(x,y,190,171,'#ffa831b2');
    crane(c,t,x,y,332-42*t,-1.65+.41*cos(t*2.8),.12,.66*sin(t*2.8),.81*sin(t*7.3),1.22);
    tint(X,Y,2137,1645,'rgba(255,240,185,'+ease(t,4.11,4.98)+')');
  }
  function dawn(c,a,t){
    sky(c,a.sunrise,1.28-.044*t,.23+.1*t,.37);
    for(let i=0;i<6;i++){
      const p=i*.69;
      ship(c,t,133+i*209+t*71,515+78*cos(2.5*i+t)-51*t,.119+.03*sin(i),-.13+.043*cos(t+p),false);
    }
    clouds(c,t,491-81*t,541,.81,.93);
    ship(c,t,95+141*t,694+t*14,.416+.029*t,-.09+.058*sin(t*2));
    guardian??=new KazeDragon(a,{});
    // The gameplay rig expects a 1280 x 720 field with its nose facing left.
    c.save();c.scale(1672/1280,941/720);c.translate(1280,0);c.scale(-1,1);
    const u=ease(t,.03,5),height=379+68*cos(t*1.92)-205*ease(t,3,5);
    guardian.fly(c,1501-2037*u,height,.37+.26*sin(t*PI*.2),.08+.12*sin(2*t)+.26*ease(t,3,5),t+.7);
    c.restore();
    clouds(c,t,1403-162*t,893,.81,.92);
    mist(c,t,251,true);
    tint(846,412,1990,1273,'rgba(255,239,179,'+(1-ease(t,0,.61))+')');
  }
  function landfall(c,a,t,m){
    const u=ease(t,0,4);
    camera(857-33*u,435+41*u,1.26-.18*u,.012*cos(t*1.52));
    c.drawImage(a.bay,0,0);
    sunpath(t,475,940,707,241);KazeFilm.seabirds(t);
    if(m?.helped&&m.aid==='gale'){
      guardian??=new KazeDragon(a,{});
      guardian.fly(c,1690-t*470,212+76*cos(t*1.82),.22+.06*sin(t*1.1),.12*sin(t*1.7),t);
    }
    for(let i=0;i<4;i++){
      ship(c,t,371+234*i+t*15,517+14*sin(i*2+t),.084+.02*i,-.04*sin(t*2+i),false);
    }
    // Mirror the inbound fleet. The long red pennant leads the eye to Ren.
    c.save();c.translate(1672,0);c.scale(-1,1);
    const x=85+156*t,y=679+15*sin(t*2.3);
    const z=.45+.041*t,roll=.047*sin(t*1.82);
    ship(c,t,x,y,z,roll);
    if(m?.signal)KazeHarbor.signal(c,t,x,y,z,roll);
    c.beginPath();c.moveTo(-40,y+33);
    for(let j=0;j<100;j++)c.lineTo(j*18,y+36+6*sin(j*.72+t*4)+3*cos(j*2.3));
    c.lineTo(1800,941);c.lineTo(-40,941);c.closePath();c.clip();
    c.drawImage(a.bay,0,0);c.restore();
    sunpath(t,713,941,707,279);
    c.save();c.globalCompositeOperation='screen';
    for(let i=0;i<131;i++){
      const [j,k,l]=flecks[i],z=(j+t*1.2)%1;
      c.fillStyle='#fff8d2';c.globalAlpha=(1-z)*.88;
      c.beginPath();c.ellipse(1672-x-178-68*u+z*(85+390*k),y+47-149*z*(1-z)*l+17*k,2+8*l,2.1,0,0,PI*2);c.fill();
    }
    c.restore();
    if(m?.rescued)KazeHarbor.tow(c,t,1672-x,y,z,roll);
    if(m?.helped&&m.aid!=='gale')KazeHarbor.welcome(c,t,m);
    plate('back',318,349,1.08-.33*u,-.05+.057*u,894,166);
    air(t,.6);c.restore();
  }
  function together(c,a,t,m){
    // Kaze carries the new letter. Ren reaches under its far wing.
    const offer=ease(t,0,1.78),meet=ease(t,.45,2.57),release=ease(t,3.73,5.39);
    const lift=126*ease(t,2.69,3.91)-41*release;
    const x=370+235*offer-148*release,y=831-178*offer-lift+5*sin(t*2.4);
    const rx=1577-477*meet+124*release,ry=826-183*meet-lift+6*sin(t*2.4-.2);
    c.drawImage(a.rail,0,146,1672,487,0,0,1672,941);
    sunpath(t+1,365,935,693,290,true);
    plate('reach',rx,ry,.694,.047+.124*(1-meet)-.21*release,445,383);
    const angle=.127-.027*offer+.21*release;
    KazeWindFilm.offer(c,x,y,.704,angle);
    if(m)KazeHarbor.hands(c,t,m,x,y,angle,rx,ry,release);
    const span=486+34*meet-80*release;
    const bx=x+45+186*meet+215*release,by=y-33-4*meet-pow(release,1.3)*803;
    const flap=.28+.044*sin(t*4)+.61*ease(t,2.4,3.62)*sin((t-3.48)*6.88);
    crane(c,t,bx,by,span,.39-.94*release,.172+.22*release,-.075+.17*release,flap,1.05,1-release);
    tint(563,164,394,287,'#ffd67453');air(t,.79);
  }
  function coda(c,a,t,o){
    const route=o.memory?.harbor??o.route;
    const u=ease(t,-.38,5.68),gale=route==='gale',beacon=route==='beacon';
    camera(845,501-72*u,1.26-.112*u);
    c.drawImage(a.bay,0,0);sunpath(t,476,940,707,297);
    const count=o.full?5:2;
    for(let i=0;i<count;i++){
      const x=224+i*313+16*t,y=526+26*sin(i*2.45)+3*sin(t*2+i);
      ship(c,t+i,x,y,.112+.04*cos(i),.018*sin(2*t+i),false);
    }
    const m=o.memory;
    if(m?.helped&&m.aid==='gale'){
      guardian??=new KazeDragon(a,{});
      KazeHarbor.breath(c,t,m,guardian);
    }
    if(gale){
      for(let i=0;i<3;i++)silk(c,1681,158+176*i,t,472-i*68,19,-.1,indigo,i*.81);
    }
    if(beacon||!o.full){
      const n=beacon?19:1;
      for(let i=0;i<n;i++){
        const [h,k,w]=flecks[i],x=155+h*1364+38*sin(t*.87+i),y=790-k*443-t*(39+46*w);
        const z=.36+.66*w;
        c.save();c.translate(x,y);c.scale(z,z);c.rotate(.097*sin(t*2+i));
        tint(0,0,89,93,'#ff9e289e');
        c.fillStyle='#96251a';c.fillRect(-13,-27,26,54);
        for(let j=0;j<3;j++){
          c.fillStyle=['#fd5119','#ffb735','#fff2ae'][j];c.beginPath();c.roundRect(-19+5*j,-23+j,38-10*j,46-j*2,8);c.fill();
        }
        c.restore();
      }
    }
    if(m)KazeHarbor.pier(c,t,m);
    KazeWindFilm.lamp(c,t,321,267,.75);
    const z=.84-.315*u,anchor=1065-173*u;
    c.save();c.translate(anchor,985);c.scale(z,z);c.translate(-853,-1024);
    c.drawImage(a.together,0,0);
    driftHair(c,t,608,233,-527,141,6);driftHair(c,1.4+t,1162,91,126,67,3);
    silk(c,1166,266,t,292,10,PI+.39,indigo,.42);
    c.restore();
    if(m)KazeHarbor.flight(c,t,m,u);
    const span=326-237*u;
    crane(c,t,536+312*u+125*sin(t*1.38),426-291*u+46*sin(t*1.72),span,-1.17+.54*cos(t*1.47),.24,.51*sin(1.61*t),.72*sin(7.6*t),1.12);
    drift(t,[[1858,47,-285,67,32,17,3],[1701,72,-175,136,13,2,1],[1459,-112,-190,217,46,11,5]]);
    mist(c,t,81,true);c.restore();
  }
  const cuts=[5,10,14,17,20.5,23,27,33,38.5,44];
  const stills=cuts.map((at,i)=>[at,[2.26,7.61,13.62,15.75,19.99,22.37,25.2,30.96,36.1,42.2][i]]);
  globalThis.KazeHome=(c,a,time,reduced,outcome)=>{
    const t=KazeSea.final(c,time,reduced,stills);
    KazeFilm.set(c,a);
    const j=cuts.findIndex(v=>t<v),s=t-(cuts[j-1]||0);
    const m=outcome.memory;
    if(j>=3&&j<=6){
      [KazeFilm.rail,KazeFilm.courier,KazeFilm.brother,KazeFilm.harbor][j-3](s);
      if(j===3&&m?.answered)KazeHarbor.answer(c,s);
      if(j===6&&m)KazeHarbor.quay(c,s,m);
    }
    else if(j===7)KazeEmbrace.draw(c,a,s);
    else if(j===8)together(c,a,s,m);
    else if(j===9)coda(c,a,s,outcome);
    else [passage,dawn,landfall][j](c,a,s,m);
    KazeFilm.fade(t);
  };
})();
