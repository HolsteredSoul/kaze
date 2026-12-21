// IV and V. All poses, including the rider, are functions of the page clock.
(() => {
  'use strict';
  const {PI,cos,sin,min,max,exp}=Math;
  const tau=PI*2;
  function ease(x){x=max(0,min(1,x));return x*x*(3-2*x)}
  function peak(t,at,w){return exp(-(((t-at)/w)**2))}

  // A slack cable carries its own weight. The light races back from each
  // anchor to the ward as the links straighten and the head is hauled up.
  function binding(c,t,x,y,dx,dy,sag,order,tight,fx){
    const n=[17,15,18][order];
    const bow=sag*(1-tight),wave=1-(t-5.63-order*.29)/1.1;
    c.save();c.translate(x,y);
    const glint=peak(t,.59+.56*order,.25);
    for(let k=n;k>0;k--){
      const f=k/n,b=4*f*(1-f),warm=peak(f,wave,.125);
      const h=k%2?11:4.5;
      c.save();
      c.translate(f*dx,f*dy+b*bow);
      const tangent=dy+4*(1-2*f)*bow;
      c.rotate(Math.atan2(tangent,dx));
      c.scale(Math.hypot(dx,tangent)/(38*n),1);
      c.beginPath();c.ellipse(0,0,26,h,0,0,tau);
      c.lineWidth=14;c.strokeStyle='#200f1b';c.stroke();
      c.lineWidth=10;c.strokeStyle='#814127';c.stroke();
      c.globalAlpha=tight;c.strokeStyle='#b9330d';c.stroke();
      c.globalAlpha=1;c.lineWidth=5;c.strokeStyle='#e89a43';c.stroke();
      c.globalAlpha=warm;c.strokeStyle='#fffdd3';c.stroke();
      c.globalAlpha=1;
      c.beginPath();c.ellipse(0,-2,26,h,0,PI,2*PI);
      c.lineWidth=2;c.strokeStyle='#ffec99';c.stroke();
      c.globalAlpha=max(warm,.53*glint,.27*tight);
      if(c.globalAlpha>.02)fx.glow(c,0,0,52,'#ff9921');
      c.restore();
    }
    c.restore();
  }

  // Several tapered streams share the same narrow root in the throat.
  // The curves run outwards. Their crests move at different speeds.
  function breath(c,t,heat,burst,fx){
    if(heat<.001)return;
    c.save();c.translate(245,363);
    c.globalCompositeOperation='screen';
    c.globalAlpha=heat;
    fx.glow(c,0,0,180+18*sin(13*t),'#ff3311');
    fx.glow(c,-10,-3,80+60*burst,'#ffb225');
    if(burst>0){
      c.globalAlpha=burst;
      fx.glow(c,-319,0,358,'#ff480f');
      const front=125+930*ease((t-7.72)/.75);
      for(const [i,color] of ['#fc350dd8','#ff850ecc','#ffbc2acc','#ffe980'].entries()){
        c.fillStyle=color;
        for(let k=-2;k<=2;k++){
          const seed=i*.47+k*1.93;
          const len=front*(1-.13*i-.106*k*k+.088*sin(11*t+seed));
          const phase=seed-12*t;
          c.beginPath();
          for(let j=0;j<=192;j++){
            const f=1-Math.abs(j/96-1),d=f*len;
            const bend=.16*sin(phase+d*.019)+.065*sin(phase*1.4+d*.037);
            const y=(.34*k+bend)*max(0,d-90)*(.37-.052*i);
            const r=min(d*1.5,13+d*.155)*(1-.14*i)*(1-f**3)*(.81+.26*cos(d*.026+phase));
            c.lineTo(-d,y+(j<96?-r:r));
          }
          c.closePath();c.fill();
        }
      }
      fx.glow(c,-4,0,62,'#fff69a');
      for(let j=0;j<119;j++){
        const f=(j*.618+t*(.84+.095*(j%7)))%1,d=f*front;
        const y=sin(j*71.4)*d*.37-36*f*f;
        const len=(j%4===0?82:21)*f,h=len*.19;
        c.globalAlpha=burst*sin(f*PI);
        c.fillStyle=j%2?'#ffbf39':'#fffac2';
        c.beginPath();c.moveTo(-d,y);
        c.bezierCurveTo(-d-h,y-h*1.4,-d-.57*len,y+.4*h,-d-len,y-h);
        c.quadraticCurveTo(-d-len*.5,y+h*.55,-d,y);c.fill();
      }
    }
    c.restore();
  }

  // The seam follows the tongue and the overlapping scales at the hinge.
  let jaw,skull;
  function warning(c,a,t,u,outcome,fx){
    const aid=outcome?.memory?.aid;
    const pull=ease((t-5.67)/1.61)-ease((t-9.4)/1.6);
    const heat=ease((t-6.28)/1.62)-ease((t-9.01)/1.44);
    const blast=ease((t-7.72)/.43)-ease((t-9.12)/.52);
    const near=ease(t/5.2);
    const pitch=-.19-.09*near+.018*sin(2*t)+.45*pull+.11*blast;
    const x=749-26*near+49*pull+17*blast,y=213+29*near+9*cos(2*t)-31*pull;
    const z=.78+.15*near-.048*pull;
    const mouth=KazeStory.mouth(3,t,'Dragon',outcome);
    fx.cover(c,a.storm,1.07+.09*u,.38,.34);
    c.fillStyle='#160f2545';c.fillRect(0,0,1280,720);
    c.save();c.translate(x,y);c.rotate(pitch);c.scale(z,z);c.translate(-295,-235);
    if(!jaw){
      jaw=new Path2D('M-5 404 L62 380 H160 C196 407 202 352 276 375 Q285 405 229 435 C300 448 281 476 313 478 Q253 460 228 475 Q255 485 261 501 L269 601 H-5Z');
      skull=new Path2D('M-5 404 L62 380 H160 Q233 400 252 420 L233 601 H-5Z');
      skull.rect(-10,-10,1020,630);
    }
    c.save();c.clip(skull,'evenodd');c.drawImage(a.dragon,0,0,1000,588);c.restore();
    c.save();c.translate(284,377);c.rotate(.122*(1-mouth)*(1-heat));
    c.translate(-284,-377);c.clip(jaw);c.drawImage(a.dragon,0,0,1000,588);c.restore();
    fx.glow(c,293,235,43+10*mouth+21*heat,'#ffab28');
    c.save();c.translate(284+13*pull,237-5*pull);
    c.rotate(-.12);c.scale(1-.58*heat,1);
    c.fillStyle='#642817';c.fill(new Path2D('M0 -9 Q6 0 0 9 Q-8 0 0 -9'));
    c.fillStyle='#fff8d2';c.fillRect(-3,-6,2,3);c.restore();
    breath(c,t,heat,blast,fx);
    c.restore();

    const hx=x+z*(329*cos(pitch)-76*sin(pitch));
    const hy=y+z*(329*sin(pitch)+76*cos(pitch));
    binding(c,t,hx,hy,529-hx,-148-hy,92+9*sin(t*1.5),0,pull,fx);
    binding(c,t,hx,hy,1500-hx,16-hy,76+9*cos(t*1.6),1,pull,fx);
    binding(c,t,hx,hy,1290-hx,882-hy,84+7*sin(t*1.8),2,pull,fx);
    const frame=Math.floor(t*24)%24,r=z*(127+11*pull);
    fx.glow(c,hx,hy,r*1.35,'#ff5a12');
    c.drawImage(a.ward,frame%6*256,Math.floor(frame/6)*256,256,256,hx-r,hy-r,2*r,2*r);
    if(pull>0){
      c.save();c.globalAlpha=.73*pull;fx.glow(c,hx,hy,r,'#fff36f');c.restore();
    }
    // Kaze leans in, then ducks under the involuntary jet.
    const duck=ease((t-7.13)/.94)-ease((t-9.47)/1.53);
    const cx=107+11*near-42*duck,cy=454-8*near+29*duck+4*sin(3*t);
    const lean=-.28+.05*near-.139*duck;
    c.save();c.translate(cx,cy);
    c.rotate(lean);c.scale(-1,1);
    c.drawImage(a.courier,-341,-185,687,527);
    c.restore();
    // A plan, not a result. Kaze raises the stair light, or tests the air
    // between her palm and the guardian. The smoke still stings its eye.
    const ready=ease((t-.22)/1.6)*(1-ease((t-5.22)/1.6));
    const px=cx+215*cos(lean)-104*sin(lean),py=cy+215*sin(lean)+104*cos(lean);
    if(aid==='beacon'){
      const lift=41*ready+4*sin(t*2.6);
      KazeAscentFilm.lamp(c,t,px,py-55-lift,1.04,fx);
      c.save();c.globalAlpha=.67*ready;c.globalCompositeOperation='screen';
      fx.glow(c,px,py,113,'#ff7e18');c.restore();
    }
    if(aid==='gale'&&t<7){
      c.save();c.globalAlpha=.53*(1-ease((t-5.58)/1.42));
      c.drawImage(a.cloud,x-245+56*ready,y-71-24*ready,435,145);
      c.globalAlpha=ready;
      KazeAscentFilm.wind(c,t,f=>[
        px+(x-px)*f-27*sin(f*PI),
        py-22+(y-py-12)*f-53*sin(2*PI*f)+16*sin(PI*f)*cos(t*3)
      ],43);
      c.restore();
    }
    if(blast>0){
      c.save();c.globalCompositeOperation='screen';c.globalAlpha=.58*blast;
      fx.glow(c,165,314,271,'#ff7719');c.restore();
    }
  }

  let guardian;
  function guide(a){
    if(!guardian||guardian.art!==a)guardian=new KazeDragon(a,{});
    return guardian;
  }
  function flight(c,a,t,u,fx){
    const dive=sin(PI*u),z=.66-.34*ease(u);
    fx.cover(c,a.tide,1.19-.12*u,.16+.26*u,.87-.68*u);
    c.save();c.globalAlpha=.79*(1-ease(u*2));
    c.drawImage(a.cloud,453-358*t,166-113*t,1380,460);c.restore();
    c.save();c.translate(1280,0);c.scale(-1,1);
    guide(a).fly(c,717-334*u,321+93*dive-49*u,z,-.14*cos(PI*u),.72*t+1);
    const {x,y,tx,ty}=guardian.spine.bones[8];
    c.translate(x,y);c.rotate(Math.atan2(ty,tx));c.scale(4*z,4*z);
    c.translate(0,-38);
    KazeHero.draw(c,{facing:-1,grounded:true,land:.87,time:t});
    c.restore();
    c.save();c.globalAlpha=.95*(1-ease(u*1.9));
    c.drawImage(a.cloud,-17-550*t,315+154*t,1410,470);
    c.restore();
  }

  const blue=['#092f74','#0889d2','#55deff'];
  const ink='#101426';
  function reflection(c,t){
    // Broken vertical strokes confined to the surface below each post.
    c.save();
    for(let j=0;j<32;j++){
      const u=j/32;
      const dx=15*sin(4*t+j*3.1)+55*u*sin(2.8*t+j*.84);
      const y=353+j*9,w=25+13*sin(j*1.74+t),h=5+3*cos(t*2+j);
      c.globalAlpha=.67*(1-u);
      for(const side of [-1,1]){
        const x=dx+side*266;
        c.fillStyle=ink;c.fillRect(x-w*.88,y,w*2,h);
        c.fillStyle='#da6939';c.fillRect(x-w*.51,y,w*.74,h*.66);
      }
      c.globalAlpha=u*(1-u);
      c.fillStyle='#281625';c.fillRect(dx-172,y,344,h);
      c.fillStyle=j%4?'#f2b146':'#ffdf85';c.fillRect(dx-87+43*cos(j),y,w*4,h*.82);
    }
    c.restore();
  }
  function signalBell(c,t,x,y,z,phase,reduced,fx){
    c.save();c.translate(x,y);c.scale(z,z);
    c.lineJoin='round';
    const sun=peak(t,7.8+phase*.19,.26);
    reflection(c,t+phase);
    // Each yoke has a pair of blue streamers like the playable signal bells.
    const timber=c.createLinearGradient(-26,0,27,0);
    for(const [f,color] of [[0,'#542235'],[.23,'#ff9e58'],[.38,'#c94024'],[1,'#451228']])timber.addColorStop(f,color);
    for(const side of [-1,1]){
      c.save();c.translate(side*266,0);
      c.scale(side,1);
      c.fillStyle=timber;c.strokeStyle=ink;c.lineWidth=8;
      c.fillRect(-26,-487,53,837);c.strokeRect(-26,-487,53,837);
      for(let j=0;j<48;j++){
        c.fillStyle=j%2?'#42101c68':'#ffd07a83';
        c.fillRect(17*cos(j*1.41),631*sin(j*32)*.54,1.6,76*sin(j*2.7));
      }
      for(const h of [-424,-347,283,334]){
        c.fillStyle='#df9941';c.fillRect(-32,h,64,16);c.strokeRect(-32,h,64,16);
        c.fillStyle='#ffed9c';c.fillRect(-30,h,60,4);
      }
      c.restore();
      KazeSea.silk(c,side*266,-338,t,331,32,-1.13+.08*side,blue,phase+side*.53);
    }
    c.save();c.translate(0,-470);c.rotate(.04*sin(3*t+phase));c.translate(0,470);
    // The answer belongs to the next chapter. Keep the clock past both knocks.
    KazeBell.draw(c,t,reduced);
    c.globalCompositeOperation='screen';c.globalAlpha=.57+.43*sun;
    fx.glow(c,-22,35,305,'#ffae24');
    if(sun>.01){
      c.globalAlpha=sun;fx.glow(c,-22,52,106,'#fff7b1');
      c.fillStyle='#fff9d1';
      c.fill(new Path2D('M-22 -49 L-18 47 L54 52 L-18 56 L-22 149 L-26 56 L-103 52 L-26 47Z'));
    }
    c.restore();
    c.beginPath();c.moveTo(-397,-559);c.quadraticCurveTo(0,-484,397,-559);
    c.lineTo(318,-453);c.quadraticCurveTo(0,-434,-318,-453);
    c.closePath();c.fillStyle=ink;c.fill();
    c.beginPath();c.moveTo(-375,-540);c.quadraticCurveTo(0,-477,375,-540);
    c.strokeStyle='#e8a242';c.lineWidth=10;c.stroke();
    c.beginPath();c.moveTo(-328,-481);c.quadraticCurveTo(0,-454,328,-481);
    c.strokeStyle='#c43d1a';c.lineWidth=22;c.stroke();
    c.beginPath();c.moveTo(-318,-489);c.quadraticCurveTo(0,-466,318,-489);
    c.strokeStyle='#ffb04f';c.lineWidth=4;c.stroke();
    for(let j=-10;j<=10;j++){
      const dx=j*32,dy=-499-24*(j/10)**2;
      c.beginPath();c.arc(dx,dy,4.6,0,tau);c.fillStyle='#dda051';c.fill();
    }
    c.fillStyle=ink;c.fillRect(-35,-544,70,115);
    c.strokeStyle='#ce8f3d';c.lineWidth=4;c.strokeRect(-29,-539,58,105);
    c.fillStyle='#ffd276';c.fill(new Path2D('M0 -530 L17 -485 L0 -444 L-17 -485Z'));
    c.fillStyle='#972113';c.fill(new Path2D('M0 -517 L10 -485 L0 -459 L-10 -485Z'));
    for(const r of [150,192,221]){
      c.beginPath();c.ellipse(0,358,r*1.8+18*sin(t*3+r),14+.24*(r-140),0,0,tau);
      c.strokeStyle='#b9ffef80';c.lineWidth=3;c.stroke();
    }
    c.restore();
  }

  function ferry(c,t,u,fx){
    const x=1345-340*ease(u*1.7),y=497+6*sin(t*2.4);
    c.save();c.translate(x,y);
    for(let j=0;j<20;j++){
      const f=j/20,speed=(.52*t+.207*j)%1;
      c.globalAlpha=.84*(1-f);
      c.fillStyle=j%3?'#0b2549':'#91f9ff';
      c.fillRect(-154+speed*271,5+j*3,81+45*sin(t+j),3+2*cos(t*2.3+j));
      c.fillStyle=j%3?'#ffad39':'#ffeba6';
      c.fillRect(-168+18*f*sin(4*t+j),6+j*3,13+12*cos(t+j),2.4);
    }
    c.globalAlpha=1;
    c.rotate(.029*sin(t*2.1));
    // Keep the order and coats of the family on the summit roof. They
    // turn towards the signal bells as their skiff moves into position.
    c.save();c.scale(-1,1);c.translate(0,-506);
    const {resident}=KazeAscentFilm;
    resident(c,t,-77,.82,'#156166',.52,false);
    resident(c,t,-19,.57,'#c13d1c',.67,true);
    resident(c,t,47,.91,'#264f68',-.07,false);
    c.restore();
    c.lineWidth=4;c.strokeStyle=ink;
    c.fillStyle='#10304a';
    const hull=new Path2D('M-182 -66Q-49 -24 177 -54L134 -3Q21 9 -134 0Z');
    c.fill(hull);c.stroke(hull);
    c.fillStyle='#de9142';
    c.fill(new Path2D('M-177 -62Q-28 -21 174 -52Q68 -21 -159 -44ZM-153 -26Q-5 -4 150 -28L141 -18Q5 0 -145 -18Z'));
    for(let j=-6;j<=6;j++){
      c.fillStyle='#fff2af';c.fillRect(21*j,-29-.19*j*j,7,7);
    }
    c.fillStyle=ink;c.fillRect(-129,-174,8,133);
    c.fillRect(-168,-175,58,7);
    c.translate(-158,-170);c.rotate(.069*sin(t*2.43));
    KazeAscentFilm.lamp(c,t,0,47,.68,fx);
    c.restore();
  }

  function bellwater(c,a,t,u,reduced,fx,memory){
    // Look beyond the last yoke into the empty lane of reflected moonlight.
    c.save();c.translate(1280,0);c.scale(-1,1);
    fx.cover(c,a.tide,1.07+.04*u,.53-.11*u,.69);c.restore();
    if(memory?.helped&&memory.aid==='gale'){
      const lift=ease(u*1.67);
      c.save();c.globalAlpha=.72;
      c.drawImage(a.cloud,560+296*lift,218-143*lift,924,308);
      c.save();c.globalAlpha=1;
      guide(a).fly(c,1371-420*lift-56*u,216+72*lift+17*sin(t*2),.188,.19*cos(t*1.6),t*.88);
      c.restore();
      c.drawImage(a.cloud,495+59*lift,266+131*lift,990,330);
      KazeAscentFilm.wind(c,t,f=>[624+692*f,423-99*f+43*sin(f*PI*1.65+t*.52)],69);
      c.restore();
    }
    signalBell(c,t,722-57*u,348-.5*u,.314+.02*u,1,reduced,fx);
    signalBell(c,t,329-112*u,337+12*u,.542+.057*u,0,reduced,fx);
    if(memory?.helped&&memory.aid!=='gale')ferry(c,t,u,fx);
  }

  globalThis.KazeGuardianFilm=function(c,a,i,t,later,u,reduced,outcome,fx){
    if(i===3)warning(c,a,t,u,outcome,fx);
    else if(!later)flight(c,a,t,u,fx);
    else bellwater(c,a,t,u,reduced,fx,outcome?.memory);
    const shade=c.createLinearGradient(0,490,0,720);
    shade.addColorStop(0,'#05071a00');shade.addColorStop(1,'#06081bc4');
    c.fillStyle=shade;c.fillRect(0,490,1280,230);
  };
})();
