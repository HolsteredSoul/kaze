// The paper crane. All angles and poses are functions of shot time so that a
// paused scrub, gallery playback and the exported film share the same frames.
(() => {
  'use strict';
  const {sin,cos,PI,exp,min,max}=Math;
  const {camera,tint,curve,plate,ease,clamp,flecks,air,drift,portraits,breeze}=KazeFilm;
  const {sky,clouds,ship,crane,mist,lock,driftHair}=KazeSea;
  const peak=(t,v,w)=>exp(-(((t-v)/w)**2));
  function storm(c,a,t){
    const rise=ease(t,2.65,5.45),swell=sin(2.43*t);
    camera(820-42*t,510-30*t,1.39+.032*t,.019*swell-.053*rise);
    c.drawImage(a.tempest,0,0);
    ship(c,t,344+40*t,704-237*rise+11*sin(3*t),.217,-.05+.063*swell,false);
    ship(c,t,1160+48*t,679-306*rise+14*cos(3*t),.28,.073*cos(2*t),false);
    const x=529+96*t,y=760+47*swell-490*rise;
    ship(c,t,x,y,.657+.044*t,.117*cos(2.44*t)-.23*rise);
    // Wave occlusion and foam are independent of the keel as it clears the sea.
    c.save();c.translate(0,7*sin(t*2.1));c.beginPath();
    c.moveTo(0,590);c.bezierCurveTo(310,587,406,826,619,799);
    c.bezierCurveTo(792,766,870,807,1058,836);
    c.bezierCurveTo(1187,832,1307,751,1672,789);c.lineTo(1672,941);c.lineTo(0,941);c.closePath();
    c.clip();c.drawImage(a.tempest,0,0);c.restore();
    c.save();c.globalCompositeOperation='screen';
    for(let i=0;i<435;i++){
      const [p,r,h,w]=flecks[i],u=(t*(.61+w)+r)%1;
      const X=x-411+781*p-u*187,Y=783-200*(4*u*(1-u))*h+45*sin(5*p+t*2);
      c.globalAlpha=(1-u)*(.2+.66*h)*(1-rise*.88);
      c.fillStyle='#c3defa';c.beginPath();c.arc(X,Y,1.1+4*w,0,PI*2);c.fill();
    }
    for(let i=0;i<480;i++){
      const [p,r,h,w]=flecks[i],s=.4+1.4*h;
      const X=(1930*p+9400-t*s*434)%1920-100,Y=(1340*r+1162*s*t)%1280-200;
      c.globalAlpha=.08+.21*w;
      c.strokeStyle='#cfe1fa';c.lineWidth=s;
      c.beginPath();c.moveTo(X,Y);c.lineTo(X+15*s,Y-34*s);c.stroke();
    }
    c.restore();c.restore();
    clouds(c,t,2450-1170*ease(t,3.64,5),1063-650*ease(t,3.84,5),1.43,ease(t,3.93,5));
  }
  function lift(c,a,t){
    sky(c,a.stars,1.21-.033*t,.7,.04);
    const up=ease(t,0,4.8);
    for(let i=0;i<5;i++){
      const p=i*.7;
      ship(c,t,210+i*274+t*(11+6*i),701+92*sin(p*6)-up*(218+30*i),.113+.039*(i%3),-.16+.063*sin(t+p),false);
    }
    clouds(c,t,429-38*t,604+t*34,1.06,.72);
    ship(c,t,805+58*t,983-330*up,.746-.046*t,-.19+.243*up+.028*cos(t*2.1));
    clouds(c,t,1033-t*108,540+t*156,1.34,.91);
    clouds(c,t,699-t*82,841+18*t,.93,.87);
    mist(c,t,186,true);
    const flash=peak(t,.86,.125)+.36*peak(t,1.15,.085);
    tint(1162,122,1580,1030,'rgba(225,235,255,'+flash*.55+')');
  }
  function eyes(c,a,t,kaze){
    const f=Math.min(119,Math.floor(24*t+.001))+(kaze?120:0);
    c.drawImage(a.eyes,f%15*176,Math.floor(f/15)*120,176,120,kaze?566:1050,kaze?250:245,176,120);
  }
  function farewell(c,a,t){
    const lift=ease(t,2.71,3.59),sail=ease(t,3.25,4.98),breath=peak(t,1.54,.54);
    camera(843-65*lift,472-23*sail,1.154-.062*ease(t,0,3)+.08*sail,.007*cos(2*t));
    c.drawImage(a.send,0,0);
    // Follow the paper with a glance, then tilt the head about the collar.
    c.save();c.beginPath();c.moveTo(841,-60);c.lineTo(1720,-60);c.lineTo(1720,523);
    c.bezierCurveTo(1417,421,1352,456,1262,495);c.lineTo(1187,566);c.lineTo(842,445);c.clip();
    c.translate(1300,488+4*breath);c.rotate(.082*sail-.012*breath);c.translate(-1300,-488);
    c.drawImage(a.send,0,0);eyes(c,a,t,false);
    driftHair(c,t,1058,202,-203,119,5);
    driftHair(c,t,1435,130,184,-84,4);
    c.restore();
    tint(739,539,178,180,'rgba(255,138,32,'+(.33+.09*sin(t*4))+')');
    const flutter=ease(t,2.43,3.25);
    const x=341+24*lift-649*sail,y=605-129*lift-316*sail+flutter*13*sin(8*t);
    const flap=.24+.04*sin(t*4)+flutter*.7*cos(8*t);
    crane(c,t,x,y,323+145*sail,PI-.37+.33*sail,.023+.31*lift-.26*sail,-.045+.22*sail,flap,.94,1-lift);
    air(t+3,.66);c.restore();
  }
  function flight(c,a,t){
    const u=t/5,day=ease(t,.92,4.23);
    sky(c,a.stars,1.25,.74-u*.54,.61);
    c.save();c.globalAlpha=day;sky(c,a.sunrise,1.43,1-u,.2+u*.58);c.restore();
    clouds(c,t,176+t*224,731-131*u,1.02,.78);
    clouds(c,t,-217+t*315,937,1.04,.72);
    mist(c,t,-314,true);
    const x=1875-2150*u,y=456-182*sin(u*PI)+49*sin(t*2);
    const span=236+361*sin(PI*u);
    tint(x,y,span*.66,span*.54,'#ffe3a35a');
    crane(c,t,x,y,span,PI-.56*sin(t*1.21),.08+.24*sin(3*t),.61*sin(t*2.04),.84*sin(t*7.47),.85+.18*day);
    clouds(c,t,-1297+414*t,643+199*sin(t*1.18),1.18,.52);
  }
  function glass(c,a,t){
    // A weighted glass body. The paper tail responds first to a breath of air.
    const wind=ease(t,3.14,3.85),swing=wind*sin((t-3.69)*5.26);
    c.drawImage(a.watch,862-t*9,0,715,688,0,0,1672,941);
    clouds(c,t,96+17*t,822,.8,.16);
    c.save();c.translate(898-49*t,-46);c.rotate(.008*sin(t*2)+.095*swing);
    const z=.722-.033*t;
    c.scale(z,z);c.translate(-512,0);
    c.drawImage(a.bell,0,0,1024,784,0,0,1024,784);
    c.save();c.translate(510,772);c.rotate(.018*cos(t*2)+wind*(.37+.22*sin(t*5)));
    c.drawImage(a.bell,0,772,1024,764,-510,0,1024,764);
    KazeWindWorld.plum(c,28,151,1.72);
    const glint=peak(t,3.62,.26);
    tint(28,151,81,111,'rgba(255,193,45,'+.58*glint+')');
    c.restore();
    tint(681,370,91,135,'rgba(255,251,196,'+(.32+.46*peak(t,4.25,.2))+')');
    c.restore();air(t,.45);
    if(t>3.65)drift(t-3.65,[[1744,180,-855,244,34,8,2],[1930,96,-717,496,22,13,2]]);
  }
  function recognition(c,a,t){
    const start=ease(t,.32,1.1),follow=ease(t,2.61,4.71);
    // Keep drifting toward the letter in the pause between her two glances.
    const drift=10*t*(1-follow);
    camera(723+111*start-100*follow+drift,408-12*start+47*follow,1.39-.165*start+.21*follow+.00072*drift,.005);
    c.drawImage(a.watch,0,0);
    eyes(c,a,t,true);
    driftHair(c,t,399,116,-329,238,7);
    const w=12*sin(t*2.67);
    lock(c,[415,391,330,508,211,558,171+w,659],'#2a1415dd',3.4);
    for(let i=0;i<6;i++){
      const p=.34+.31*sin(t*3+i);
      tint(355+i*8,272-4*i,4+i,8+i,'rgba(255,228,127,'+p+')');
    }
    const x=1920-t*189,y=213+53*sin(3*t)+316*follow;
    crane(c,t,x,y,90+51*t,PI-.51+.73*follow,-.13+.13*cos(2*t),.26*sin(t*3),.85*sin(t*8.2));
    air(t,.61);c.restore();
  }
  function landing(c,a,t){
    const arrive=ease(t,0,2.16),reach=ease(t,0,1.72);
    c.drawImage(a.watch,826-6*t,48,702,543,0,0,1672,941);
    const x=630+178*reach+6*sin(t*2),y=1033-385*reach+22*peak(t,2.24,.143)-32*ease(t,2.37,3.38);
    plate('offer',x,y,1.16,.11-.062*reach,1003,412);
    const span=346+201*arrive,flap=.19+.71*(1-ease(t,1.92,2.76))*sin(8*t);
    const px=x+840*(1-arrive),py=y-span*.077-786*(1-arrive)-27*sin(PI*arrive);
    crane(c,t,px,py,span,PI-.38,.078*cos(t*2),-.048+.17*(1-arrive),flap,1,ease(t,1.9,2.19));
    if(t>2.3){
      c.save();c.globalCompositeOperation='screen';
      tint(px,py,312,180,'rgba(255,184,79,'+(.46*peak(t,3.57,.59))+')');
      c.restore();
    }
    air(t,.6);
  }
  function vow(c,a,t){
    const u=ease(t,.16,3.92),lift=ease(t,1,2.68),fit=ease(t,2.43,3.44),nod=ease(t,3.4,4.4);
    camera(813+101*u,358+36*u,1.47-.18*u,-.008+.012*u);
    // A conscious decision to put on the festival mask. Her gaze rises first.
    c.drawImage(a.kaze,0,0);
    const frame=103+Math.floor(29*ease(t,.31,1.97));
    portraits.head(c,a.kaze,frame,t,true,0,6-13*u+14*nod,.031-.06*u+.063*nod);
    portraits.shoulder(c,a.kaze,portraits.scarf,-9*lift+6*nod,625,756);
    const x=1133-48*lift-236*fit+17*nod,y=1243-1000*lift+15*fit+13*nod;
    const angle=.36-.51*lift+.013*fit+.06*nod;
    c.save();c.globalAlpha=.79*fit;tint(x-58,y+95,321,415,'#281527c9');c.restore();
    portraits.mask(c,a.mask,3.49-.78*t,{x,y,angle,scale:.764-.045*fit});
    air(t,.66);drift(t,[[1511,128,-267,112,13,4,2],[2147,330,-488,59,54,9,4],[2444,238,-298,83,24,14,1]]);
    c.restore();
  }
  const cuts=[5,10,15,20,25,30,34.5,39,44];
  const stills=cuts.map((at,i)=>[at,[1.35,8.18,11,17.45,22.3,28.4,33.19,38.17,42.76][i]]);
  globalThis.KazeIntro=(c,a,time,reduced)=>{
    const t=KazeSea.final(c,time,reduced,stills);
    KazeFilm.set(c,a);
    const j=cuts.findIndex(v=>t<v);
    [storm,lift,farewell,flight,glass,recognition,landing,vow,KazeRun.draw][j](c,a,t-(cuts[j-1]||0));
    KazeFilm.fade(t);
  };
})();
