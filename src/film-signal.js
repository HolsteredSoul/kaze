// The signal and The last crossing. The ice stays intact until Kaze runs
// Starfall. All motion, including the ember trail, can be reconstructed on seek.
(() => {
  'use strict';
  const {sin,cos,PI,min,max}=Math, tau=PI*2;
  const {ease,clamp}=KazeFilm;

  function ice(c,t,x,y,r,light){
    c.save();c.translate(x,y);c.scale(r/200,r/200);
    c.lineJoin='round';
    const rim=c.createLinearGradient(-175,-135,127,186);
    for(const [p,color] of [[0,'#feffff'],[.23,'#78c8ef'],[.46,'#426eb7'],[.73,'#bcfaff'],[1,'#458ac8']])
      rim.addColorStop(p,color);
    for(const [radius,width,color] of [[200,29,'#172654'],[200,23,rim],[200,14,'#28528b'],
      [196,3,'#dbffff'],[204,2,'#acfbff'],[180,2,'#a3f3ffbf']]){
      c.strokeStyle=color;c.lineWidth=width;
      c.beginPath();c.arc(0,0,radius,0,tau);c.stroke();
    }
    for(let i=0;i<36;i++){
      const major=i%9===0;
      c.rotate(tau/36);
      c.beginPath();c.moveTo(184,0);c.lineTo(200,major?12:5);
      c.lineTo(major?239:213,0);c.lineTo(200,major?-12:-5);c.closePath();
      c.fillStyle=major?'#b8ffff':rim;c.fill();c.strokeStyle='#163363';c.stroke();
      if(major){
        c.fillStyle=light?'#ffd262':'#649ada';
        c.beginPath();c.moveTo(193,0);c.lineTo(200,6);c.lineTo(221,0);c.lineTo(200,-6);c.fill();
      }
    }
    // Shards hang straight down, independent of the orientation of the rim.
    for(let j=0;j<26;j++){
      const a=PI*(.04+.92*j/25),x=205*cos(a),y=205*sin(a);
      const h=10+47*(.5+.5*cos(43*j))**2;
      c.beginPath();c.moveTo(x-9,y-4);c.lineTo(x+2,y+h);c.lineTo(x+7,y-7);
      c.fillStyle=rim;c.fill();
      c.strokeStyle='#e2fcffad';c.lineWidth=1.6;c.stroke();
    }
    if(light>0){
      c.globalAlpha*=light;c.strokeStyle='#fff9be';c.lineWidth=5;
      c.beginPath();c.arc(0,0,200,t*2,t*2+4.1);c.stroke();
    }
    c.restore();
  }

  function paper(c,t,x,y,span,yaw,pitch,flap,fire,glow){
    glow(c,x,y,span*.61,fire?'#ffa136':'#97efff');
    KazePaper.draw(c,{time:t,x,y,span,yaw,pitch,roll:.15*sin(4*t),flap,light:.86});
    if(fire){
      c.save();c.globalCompositeOperation='lighter';c.globalAlpha=fire;
      glow(c,x,y+span*.043,span*(.19+.023*sin(11*t)),'#ec5124');
      glow(c,x,y+span*.038,span*.075,'#ffdc5b');
      c.restore();
    }
  }

  function signal(c,a,t,u,reduced,letter,{cover,glow}){
    cover(c,a.tide,1.1+.13*u,.07+.23*u,.22);
    c.save();c.globalAlpha=.58;
    c.drawImage(a.cloud,-950+310*u,252,2250,750);c.restore();
    if(letter){
      const x=1320-783*ease(u,0,.98),y=323+48*cos(t*1.83)-54*u;
      paper(c,t,x,y,180+153*u,PI-.38*cos(t*1.2),.08,.74*sin(t*7.4),0,glow);
    }else{
      // The two strokes are at .70 and 1.05 seconds in the existing score.
      c.save();c.translate(814+22*u,287+9*u);c.scale(1.04,1.04);
      KazeBell.draw(c,t,reduced);c.restore();
      for(const at of [.7,1.05]){
        const f=clamp((t-at)/1.68);
        if(f===0||f===1)continue;
        c.save();c.globalAlpha=.93*(1-f);c.strokeStyle='#ffeaae';c.lineWidth=4-3*f;
        c.beginPath();c.ellipse(810,540,80+710*f,9+64*f,0,0,tau);c.stroke();c.restore();
      }
    }
    // The courier leans into the sound without taking off the mask.
    const lean=ease(t,1.14,2.28)-.3*ease(t,3.93,5.2);
    c.save();c.translate(169+24*lean-35*u,324);c.rotate(-.12+.07*lean);
    c.scale(-1,1);
    c.drawImage(a.courier,-648,-244-4*sin(t*2.1),1160,870);c.restore();
  }

  function peak(c,a,t,u,letter,{cover,glow}){
    c.save();c.translate(1280,0);c.scale(-1,1);
    cover(c,a.forge,1.04+.08*u,.62+.19*u,.04);c.restore();
    const x=367-92*u,y=286+8*u,r=221+22*u;
    // Ren's appeal is seen through the frost. No implication that his boat
    // has reached port or that a skipped voyage earned the two knocks.
    c.save();c.beginPath();c.arc(x,y,r,0,tau);c.clip();
    const w=1110+66*u;
    c.drawImage(a.send,x-.721*w,y-.24*w,w,w*941/1672);
    const cold=c.createRadialGradient(x,y,25,x,y,r);
    cold.addColorStop(0,'#00247900');cold.addColorStop(.54,'#43258519');
    cold.addColorStop(.88,'#2481c49b');cold.addColorStop(1,'#bcefff');
    c.fillStyle=cold;c.fillRect(0,0,760,720);c.restore();
    ice(c,t,x,y,r,0);
    const hot=ease(u,.41,.77);
    c.save();c.globalAlpha=.72*hot;
    glow(c,886+36*u,143,185+8*sin(t*8),'#ffd750');c.restore();
    for(let j=0;j<42;j++){
      const f=(j*.38197+t*(.15+.038*(j%4)))%1;
      const sx=886+36*u+f*(85*cos(j*35)+62*f),sy=141-186*f;
      c.fillStyle=j%2?'#fff0ae':'#ff742b';c.fillRect(sx,sy,2+j%3,3+j%4);
    }
    c.save();c.globalAlpha=.64;c.drawImage(a.cloud,-260-308*u,357,1965,655);c.restore();
    if(letter)paper(c,t,538+405*u,450-262*u+31*sin(t*2.2),192-102*u,.37,.31,.8*sin(7*t),0,glow);
    c.save();c.translate(930+58*u,513+22*u);
    c.drawImage(a.cliff,-115,-83,730,487);
    c.scale(2.57,2.57);
    KazeHero.draw(c,{time:t,grounded:true,facing:-1});
    c.restore();
  }

  function folds(c,a,t,u,{cover,glow}){
    cover(c,a.forge,1.07+.066*u,.9,.05);
    const release=ease(t,3.84,5.36);
    const w=1120-93*release+32*u, left=1280-w, top=-36+37*release;
    c.drawImage(a.courier,left,top,w,w*.75);
    // Catch the coal on the recorded fold, then lift on the gust.
    const palmX=left+.145*w,palmY=top+.421*w;
    const x=palmX-540*release,y=palmY-49-195*release+8*sin(t*7)*release;
    const catchCoal=ease(t,2.55,3.02);
    c.save();c.globalAlpha=.68*(1-release);
    c.translate(palmX,palmY-3);c.scale(1,.18);glow(c,0,0,98,'#321323');c.restore();
    paper(c,t,x,y,289+56*release,PI-.39+.57*release,.08+.26*release,
      .13+.043*sin(5*t)+.17*catchCoal+release*.75*sin(9*t),catchCoal,glow);
    const fall=ease(t,.37,2.94);
    if(fall<1){
      const px=249+(palmX-249)*fall+84*sin(tau*fall);
      const py=110+(palmY-154)*fall-60*sin(PI*fall);
      c.save();c.translate(px,py);c.rotate(5*t);glow(c,0,0,65,'#ff7216');
      c.fillStyle='#9f2710';c.strokeStyle='#ffe177';c.lineWidth=3;
      c.beginPath();c.moveTo(-11,5);c.lineTo(-9,-6);c.lineTo(4,-10);c.lineTo(12,2);
      c.lineTo(3,10);c.closePath();c.fill();c.stroke();glow(c,2,0,12,'#ffdd77');c.restore();
    }
    c.save();c.globalAlpha=catchCoal*(1-release)*.56;c.globalCompositeOperation='screen';
    glow(c,palmX,palmY,153,'#ff6422');c.restore();
  }

  function stars(c,a,t,u,{cover,glow}){
    cover(c,a.stars,1.15,.1+.8*u,.38);
    const drift=ease(u,.08,.94);
    KazeSea.clouds(c,t,999-187*u,401,.75,.58);
    const sx=1107-59*drift,sy=327+9*sin(1.2*t),z=.247+.048*drift,roll=-.04+.025*cos(t);
    KazeSea.ship(c,t,sx,sy,z,roll);
    // The smaller fore-sail catches the red of the mast pennant.
    c.save();c.translate(sx,sy);c.scale(z,z);c.rotate(roll);c.translate(-644,-1010);
    c.beginPath();c.moveTo(689,136);c.quadraticCurveTo(995,314,1113,556);
    c.quadraticCurveTo(946,546,820,704);c.quadraticCurveTo(909,353,689,136);
    const silk=c.createLinearGradient(710,360,1060,550);
    silk.addColorStop(0,'#a3141cb8');silk.addColorStop(.55,'#ff4928a8');silk.addColorStop(1,'#b90c1cda');
    c.fillStyle=silk;c.fill();c.restore();
    KazeSea.clouds(c,t,1313-242*u,424,.58,.9);
    // The glass notes identify each lock, near to far. Leave their ice on.
    for(let k=2;k>=0;k--){
      const x=[259,570,809][k]-drift*(104-31*k),y=371-63*k;
      const dt=t-[5.55,7.1,8.58][k],shine=ease(dt,-.19,.14);
      const r=[159,112,74][k];
      c.save();c.globalAlpha=.4+.6*shine;
      glow(c,x,y,r*1.61,'#76ccff');ice(c,t,x,y,r,shine*(1-ease(dt,.18,1.3)));c.restore();
    }
    KazeSea.clouds(c,t,632-415*u,663,1.19,.88);
    const x=97+498*u,y=482-83*u+22*cos(6*u);
    paper(c,t,x,y,308-121*u,.18+.39*u,.11,.71*sin(7*t),1,glow);
  }

  globalThis.KazeSignalFilm=function(c,a,i,t,later,u,reduced,outcome,fx){
    if(i===5){
      if(later)peak(c,a,t,u,outcome?.skippedRen,fx);
      else signal(c,a,t,u,reduced,outcome?.skippedRen,fx);
    }else if(!later)folds(c,a,t,u,fx);
    else{
      c.save();KazeFilm.set(c,a);c.restore();
      stars(c,a,t,u,fx);
    }
  };
})();
