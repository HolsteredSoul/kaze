// Dragon's Wake. Painted rigid head, jointed forelimbs and a spine of overlapping
// lacquered scales. All animation here follows the fixed simulation clock.
(() => {
  'use strict';
  const {sin,cos,PI,abs,max,min,floor,atan2,hypot,sqrt}=Math, TAU=PI*2;
  const sat=x=>min(1,max(0,x));
  const ease=x=>(x=sat(x),x*x*(3-2*x));
  const ring=(c,x,y,r,w,color)=>{
    c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle=color;c.lineWidth=w;c.stroke();
  };
  function texture(w,h,paint){
    const a=document.createElement('canvas');a.width=w;a.height=h;
    paint(a.getContext('2d',{willReadFrequently:true}));
    return a;
  }
  function shade(c,y1,y2,...stops){
    const color=c.createLinearGradient(0,y1,0,y2);
    stops.forEach((s,i)=>color.addColorStop(i/(stops.length-1),s));
    return color;
  }
  function ink(c,path,fill,edge,w=1){
    if(typeof path==='string')path=new Path2D(path);
    if(fill){c.fillStyle=fill;c.fill(path)}
    if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke(path)}
  }
  const inkBlue='#0a1322',leafGold='#f8c057';
  const petal=new Path2D('M-12 0Q-2 -8 11 -1Q1 8 -12 0');
  const star=new Path2D('M0 -12 Q1 -1 9 0 Q1 1 0 12 Q-1 1 -9 0 Q-1 -1 0 -12');
  const crescent=new Path2D('M-54 -62 Q62 0 -54 62 Q17 0 -54 -62');
  const guard=new Path2D('M0 -27L23 0L0 27L-23 0Z');
  const feather=new Path2D('M3 7 Q18 -13 42 -18 L26 -3 33 -4 19 5 25 6 Q13 12 3 7');
  const splinter=new Path2D('M0 -275L12 -24L28 0L12 24L0 275L-12 24L-28 0L-12 -24Z');
  function paintArm(c){
    c.translate(11,57);
    ink(c,'M-6 -28 Q38 -61 78 -25 Q120 -9 152 -17 L147 22 Q115 31 71 28 Q1 54 -6 16Z',
      shade(c,-38,36,'#61e0cc','#095c61','#0b2a3b','#151327','#cf8241'),inkBlue,4);
    for(let i=0;i<5;i++){
      c.save();c.translate(27*i,0);
      ink(c,'M-4 -31 L32 -17 L7 -7 L38 2 L8 18 L28 29',null,i===4?'#ffdf76':'#0b2031',5);
      ink(c,'M-4 -31 L32 -17 L7 -7 L38 2 L8 18 L28 29',null,leafGold,1.5);
      c.restore();
    }
    ink(c,'M116 -23 L143 -24 L146 26 L119 29Z',shade(c,-24,27,'#ffd586','#ad3017','#520e17','#dba13e'),inkBlue,3);
    for(const x of [119,138])ink(c,'M'+x+' -26l4 56',null,'#ffce5d',5);
  }
  function paintTalon(c){
    c.translate(13,31);
    ink(c,'M-7 13 Q-6 -26 46 -21 L63 0 L49 14 Q27 8 7 20Z',
      shade(c,-22,17,'#3bbab1','#12374a','#0f1f34','#a3642a'),inkBlue,4);
    ink(c,'M8 -14 L25 -1 L12 13 M24 -18 L42 -5 L30 11',null,leafGold,2);
    ink(c,'M42 -2 Q68 -38 92 38 Q73 14 48 13Z',
      shade(c,-12,32,'#fffada','#ffc048','#b76332','#fffccf'),inkBlue,3);
    ink(c,'M53 -7 Q76 -12 89 32 Q71 0 53 -7','#fff9c3');
  }
  function limb(c,assets,x,y,reach,t){
    c.save();c.translate(x,y);c.rotate(1.25+.22*sin(t)-.47*reach);
    c.drawImage(assets.arm,-11,-57);c.translate(134,0);
    c.rotate(1.34+.23*sin(t+.7)-.31*reach);
    c.drawImage(assets.arm,-11,-57);c.translate(139,0);
    c.rotate(.42*reach);
    for(let n=-1;n<=1;n++){
      c.save();c.translate(0,n*11);c.rotate(n*(.28+.23*reach)+.08*sin(t*2+n));
      c.scale(1-.13*abs(n),-1);c.drawImage(assets.claw,-13,-31);c.restore();
    }
    c.restore();
  }
  function paintFlame(c){
    c.translate(85,121);
    ink(c,'M-44 0 Q-70 -48 -20 -91 Q-33 -68 -11 -67 Q-5 -99 56 -110 Q21 -94 41 -62 Q60 -73 119 -61 Q54 -57 48 -28 Q88 -46 170 -22 Q78 -26 67 -8 L162 -2 Q36 16 -44 0Z',
      shade(c,-100,0,'#ffdc69','#fb5109','#db1204','#ffb203'),'#840c14',4);
    ink(c,'M-36 0 Q-57 -31 -21 -67 Q-33 -40 -10 -47 Q-12 -81 24 -89 Q4 -77 20 -49 Q31 -57 68 -58 Q22 -52 22 -21 Q57 -34 116 -21 L49 -13 L109 -3Z',
      shade(c,-85,0,'#fff9ab','#ffbb07','#fffc99'));
    ink(c,'M-28 0 Q-37 -27 -14 -37 Q-23 -17 -6 -27 L8 -54 Q2 -28 11 -11 L58 -7Z','#fffeed');
  }
  let cache;
  function artwork(){
    return cache??={
      arm:texture(175,110,paintArm),claw:texture(116,78,paintTalon),
      flame:texture(265,144,paintFlame),
    };
  }
  function streamers(c,t){
    for(const left of [false,true]){
      const dy=left?-94:30;
      c.beginPath();c.moveTo(135,259);
      const h=205+dy+sin(t*2)*26,v=318+dy+65*sin(t*2-.5);
      c.bezierCurveTo(30,244,-14,155+dy,-124,h);
      c.bezierCurveTo(-212,h+40,-195,v,-290,v);
      c.bezierCurveTo(-372,v,-400,161+dy+73*sin(t*2-1),-515,264+dy+70*sin(t*2-1));
      c.strokeStyle='#3e281f';c.lineWidth=7;c.stroke();
      c.strokeStyle='#ffcf78';c.lineWidth=4;c.stroke();
      c.strokeStyle='#fff8cc';c.lineWidth=1.7;c.stroke();
    }
  }
  function flash(c,img,x,y,r){c.drawImage(img,x-r,y-r,r*2,r*2)}
  // Repeat the dojo's shapes as well as its colors at phone scale.
  // These remain visible with reduced motion and at every detail level.
  function technique(c,g,fx){
    const {player:p,boss:b}=g;
    if(b.guardWave){
      const w=b.guardWave;
      KazeDojoArt.cue(c,w.x,w.y-w.h-38,false);
    }else if(b.twinReady){
      KazeDojoArt.cue(c,p.x+47,p.y-65,true);
    }
    if(b.focus===KazeDojo.combat.focus){
      const ready=b.open&&!p.grounded&&g.time>=b.readyAt;
      c.save();c.translate(p.x,p.y-91);
      if(ready)flash(c,fx.ice,0,0,73);
      for(let i=0;i<2;i++){
        c.scale(-1,1);
        ink(c,feather,ready?'#fffedf':'#73eff9',inkBlue,3);
      }
      if(ready)ink(c,star,'#fff6a6',inkBlue,2);
      c.restore();
    }
  }
  function parrySeal(c,fx,x,y,q,extra){
    c.save();c.translate(x,y);
    const r=extra?1+q*.47:1;
    c.scale(r,r);c.globalAlpha=1-q*q;
    flash(c,fx.gold,0,0,106);
    ring(c,0,0,45,8,inkBlue);ring(c,0,0,45,4,'#ffdd66');
    ring(c,0,0,37,2,'#fff9ae');
    ink(c,guard,'#a94420','#fff9ba',3);ink(c,star,'#fff9ba');
    if(extra)c.rotate(q*1.15);
    for(let i=0;i<8;i++){
      c.rotate(PI/4);c.translate(0,45);
      ink(c,star,'#fff9ba','#bf521b',1);c.translate(0,-45);
    }
    c.restore();
  }
  function splitWard(c,fx,b,q,extra){
    c.save();c.translate(b.wardX,b.wardY);c.rotate(.63);
    c.globalAlpha=1-q*q;
    const d=extra?1-(1-q)**4:.72;
    for(const side of [-1,1]){
      c.beginPath();c.arc(109*side*d,0,84+12*d,(side-1)*PI/2-1.46,(side-1)*PI/2+1.46);
      c.strokeStyle=inkBlue;c.lineWidth=10;c.stroke();
      c.strokeStyle='#7bfaff';c.lineWidth=5;c.stroke();
    }
    c.drawImage(fx.ice,-90,-372,180,744);
    c.scale(1-.9*q,.92+d*.35);
    ink(c,splinter,'#8af9ff',inkBlue,3);
    c.scale(.51,.94);ink(c,splinter,'#fffdeb');
    c.restore();
  }
  class Guardian {
    constructor(art,fx){
      this.art=art;this.fx=fx;this.parts=artwork();
      this.spine=new KazeSpine();
    }
    // Unbound flight in the homecoming. The head and limbs use the battle rig.
    fly(c,x,y,size,pitch,t){
      this.spine.pose(x,y,size,pitch,t,true);
      this.spine.draw(c,size,t,true,limb,this.parts,0);
      c.save();c.translate(x,y);c.scale(size,size);
      c.rotate(pitch);c.translate(-657,-302);
      streamers(c,t);
      c.drawImage(this.art.guardian,0,0,1000,588);
      c.restore();
    }
    sky(c,g,cam,offset,extra){
      const b=g.boss,t=g.time,x=535*733/846-offset,y=167;
      const free=b.free>=0;
      c.save();
      if(free){
        const sunX=385-(cam-g.level.arenas[2].x)*.068;
        if(extra){
          c.translate(sunX,238);c.rotate(t*.082);
          for(let i=0;i<12;i++){
            c.rotate(TAU/12);c.globalAlpha=.21+.08*sin(t*1.8+i);
            c.drawImage(this.fx.gold,-62,55,124,630+196*sin(i));
          }
          c.restore();c.save();
          // Lacquer-red petals mark the change in the wind.
          for(let i=0;i<28;i++){
            const x=((i*499+154*t-cam*.5)%1440+1440)%1440-60;
            const y=710-(i*229+t*56+30*sin(t+i))%802;
            c.save();c.translate(x,y);c.rotate(t*2.4+i*11);
            c.scale(1+sin(i)*.3,.34+.55*cos(t*3+i));
            c.fillStyle=i%2?'#e23b1a':'#ff9264';c.fill(petal);c.restore();
          }
        }
        c.restore();return;
      }else if(extra){
        // Lit rim of the eclipse. Keep the dark disc clear.
        c.translate(x,y);c.rotate(t*.16);c.globalAlpha=.45;
        for(let i=0;i<6;i++){
          c.rotate(TAU/6);flash(c,this.fx.gold,93,0,32+12*sin(4*t+i*27));
        }
        c.restore();c.save();
      }
      if(extra){
        // One stroke for the rain. The wind reverses at the moment of release.
        c.beginPath();
        for(let i=0;i<86;i++){
          const a=((i*347.19-cam*.37-t*241)%1400+1400)%1400-60;
          const h=(i*73.153+t*(784+36*(i%7)))%803-55;
          c.moveTo(a,h);c.lineTo(a-9,h+24+i%5);
        }
        c.globalAlpha=1;c.strokeStyle='#ebffff5c';c.lineWidth=1.1;c.stroke();
        const bolt=t%6.8;
        if(bolt<.48){
          c.globalAlpha=.45*sin(PI*bolt/.48);
          flash(c,this.fx.ice,1270-offset,136,335);
          c.beginPath();c.moveTo(1121-offset,0);c.lineTo(994-offset,101);
          c.lineTo(1032-offset,97);c.lineTo(940-offset,168);c.lineTo(966-offset,167);
          c.lineTo(823-offset,280);c.lineWidth=2;c.strokeStyle='#cdffff';c.stroke();
        }
      }
      c.restore();
    }
    behind(c,g,cam,extra){
      const b=g.boss,t=g.time,a=b.arena,{parts,fx}=this;
      const hit=t-b.broken,away=hit<2.8?sin(PI*hit/2.8):0;
      const free=b.free>=0,escape=free?t-b.free:0;
      const wind=b.wind,opening=1-ease((t-1.2)/2);
      const approaching=g.level.arenas[g.seals];
      const close=max(1-ease(hit/1.48),a?1:approaching?1-ease((approaching.x-cam)/1110):0);
      const travel=(1-close)*(1-opening);
      const beat=sin(t*1.67),surge=sin(t*1.18);
      // The dragon dives beyond the roof, doubles back and rises on the
      // opposite side after the last chain gives way.
      const retreat=b.freedomAt>=0&&!free?ease(hit/.63):0;
      let size=.65+.036*beat+.07*opening+wind*.062-.26*travel-.14*away;
      let hx=1060+42*surge-59*opening+118*wind-79*away+travel*154*beat+retreat*685;
      let hy=204+21*beat+54*opening-41*travel+wind*9-144*away+retreat*891;
      let rot=-.10+cos(t*1.5)*.08-wind*.37+.23*away;
      if(free){
        // On release the head sweeps out of the lower cloud bank. Show the
        // entire silhouette in profile before overtaking the runner.
        const rise=ease(escape/2.7);
        const flight=ease((g.player.x-g.level.launch+290)/790);
        const farewell=ease((g.player.x-g.level.goal.x+1010)/989);
        hx=1680-1320*rise+40*surge+137*flight-farewell*1740;
        hy=543-rise*352+36*beat+flight*100-farewell*525;
        size=.42-.139*rise+.123*flight-.21*farewell;
        rot=.26*(1-rise)+.085*sin(escape*2.32)-.08*flight+.37*farewell;
      }
      c.save();c.translate(cam,0);
      if(free){c.translate(1280,0);c.scale(-1,1)}
      this.spine.pose(hx,hy,size,rot,t,free);
      this.spine.draw(c,size,t,free,limb,parts,wind);
      c.save();c.translate(hx,hy);c.scale(size,size);
      c.rotate(rot);c.translate(-657,-302);
      // Convert the throat anchor to world units for the directed breath.
      this.mx=cam+hx+size*(-424*cos(rot)-62*sin(rot));
      this.my=hy+size*(-424*sin(rot)+62*cos(rot));
      if(extra)streamers(c,t);
      c.drawImage(free?this.art.guardian:this.art.dragon,0,0,1000,588);
      c.globalAlpha=.69+.14*beat;
      flash(c,free?fx.ice:fx.gold,295,235,55+wind*57);
      if(extra||wind){
        c.drawImage(free?fx.ice:fx.red,120-100*wind,223,341+200*wind,25);
      }
      if(!free){
        c.globalAlpha=.45+.48*wind;
        flash(c,fx.red,246,365,100+165*wind);
        flash(c,fx.gold,229,365,48+110*wind);
        if(wind>.16){
          c.globalAlpha=wind;
          for(let i=0;i<16;i++){
            const u=((i*.127+t*1.38)%1),angle=i*4.3+t;
            const x=234+(1-u)*262*cos(angle),y=365+(1-u)*142*sin(angle);
            flash(c,fx.gold,x,y,9+17*u);
          }
        }
      }
      c.restore();
      c.restore();
      if(a){
        const target=a.x+852;
        const q=b.phase;
        const second=a.i===2?min(sat((q-2.2)/.5),sat((3.01-q)/.22)):0;
        const charge=max(second,wind);
        if(charge>0){
          const z=a.i===2&&q>=2.2?q-1.2:q;
          const burst=min(ease((z-1.43)/.17),ease((2.03-z)/.32));
          // Point the jet at the place where the rolling wave actually spawns.
          const dx=target-this.mx,dy=a.y-this.my;
          c.save();c.translate(this.mx,this.my);c.rotate(atan2(dy,dx));
          const length=hypot(dx,dy);
          c.globalAlpha=charge*.65;
          c.drawImage(fx.red,-90,-88,length+180,176);
          c.globalAlpha=charge;
          flash(c,fx.gold,0,0,62+charge*72);
          if(burst>0){
            c.scale(length/300,burst);
            for(let j=0;j<3;j++){
              c.beginPath();c.moveTo(-14,1);
              const w=[51,36,20][j];
              for(let i=0;i<=12;i++)c.lineTo(i*25,-w*(.28+i/14)-sin(46*t-i)*8);
              for(let i=12;i>=0;i--)c.lineTo(i*25,w*(.29+i/13)+cos(54*t-i)*6);
              c.fillStyle=['#ff3c0b','#ffae00','#fffec5'][j];c.fill();
            }
          }
          c.restore();
          flash(c,fx.red,target,a.y,charge*154);
        }
      }
    }
    lightning(c,b,t,extra){
      if(b.boltX==null||b.phase>1.68)return;
      const q=b.phase,y=b.arena.y,x=b.boltX;
      const mark=sat((q-.37)/.94),fire=q>=1.31;
      const light=fire?this.fx.ice:this.fx.red;
      c.save();c.translate(x,y);
      c.globalAlpha=fire?sat((1.68-q)/.21):.28+.59*mark;
      c.drawImage(light,-132,-y-110,264,y+315);
      c.fillStyle=fire?'#c1ffff85':'#fa471924';c.fillRect(-46,-y,92,y);
      c.fillStyle=fire?'white':'#ff6632';c.fillRect(-46,-8,92,9);
      for(const sign of [-1,1]){
        c.fillRect(sign*46-1,-y,2,y);
        if(!fire)for(let i=0;i<3;i++){
          const yy=-(1-mark)*107-49-i*20;
          c.beginPath();c.moveTo(0,yy);c.lineTo(22*sign,yy-16);
          c.strokeStyle='#fff7ae';c.lineWidth=5;c.stroke();
        }
      }
      flash(c,light,0,0,fire?214:85);
      if(fire){
        c.beginPath();c.moveTo(0,0);
        for(let j=1;j<=20;j++){
          const v=sin(j*17.51+floor(t*19))*min(42,9+j*6);
          c.lineTo(v,-j*y/20);
          if(extra&&j%5===2){c.lineTo(v*2,-(j+1)*y/20);c.lineTo(v*3,-(j+4)*y/20);c.moveTo(v,-j*y/20)}
        }
        c.lineJoin='round';c.lineWidth=22;c.strokeStyle='#316df884';c.stroke();
        c.lineWidth=11;c.strokeStyle='#47faff';c.stroke();
        c.lineWidth=4;c.strokeStyle='white';c.stroke();
      }
      c.restore();
    }
    ward(c,b,t){
      const a=b.arena,open=b.open,{ice,gold,red}=this.fx;
      const x=b.wardX,y=b.wardY,hurt=sat(1-(t-b.hit)*4);
      const glow=open?gold:red;
      const r=66+37*(1-ease(b.elapsed/.64))+hurt*13+(open?8:0);
      c.save();
      const barrier=a.x+614;
      c.drawImage(glow,barrier-44,a.y-222,88,291);
      // Braided tether and binding at the movement limit.
      for(const side of [-1,1]){
        c.beginPath();c.moveTo(barrier,a.y-1);
        c.quadraticCurveTo(x-85,y+97+side*36,x,y);
        c.strokeStyle='#401023';c.lineWidth=7;c.stroke();
        c.strokeStyle=side>0?'#ff6719':'#fed68c';c.lineWidth=4;c.stroke();
        c.setLineDash([5,7]);c.strokeStyle='#922212';c.lineWidth=3;c.stroke();c.setLineDash([]);
      }
      c.translate(barrier,a.y);
      for(let i=0;i<8;i++){
        const q=(i*.125+t*.68)%1;
        c.globalAlpha=sat(1.4-q*1.4);
        c.fillStyle=open?'#fffdc2':'#ff7056';c.fillRect(-3,-q*218,6,16);
      }
      c.translate(x-barrier,y-a.y);
      c.globalAlpha=1;flash(c,glow,0,0,r*2.15);
      const f=floor(t*24)%24;
      c.drawImage(this.art.ward,(f%6)*256,floor(f/6)*256,256,256,-r,-r,2*r,2*r);
      if(open){
        flash(c,gold,0,0,r*.85);
        ring(c,0,0,r,2.5,'#fffc99');
        c.save();c.rotate(t*.94);
        for(let i=0;i<6;i++){
          c.rotate(PI/3);c.translate(r,0);
          c.fillStyle='#ffffbf';c.fill(star);c.translate(-r,0);
        }
        c.restore();
      }else{
        c.beginPath();c.arc(0,0,r*.87,0,TAU);
        c.fillStyle='#29113980';c.fill();
        ring(c,0,0,r*.88,3,'#ff4f25');ring(c,0,0,r*.83,1.4,'#fff0ab');
        ink(c,'M-21 -5V-16 A21 21 0 0 1 21 -16V-5 M-27 -5H27V31H-27Z','#64162b','#feecc5',5);
        ink(c,'M-21 -1H21V26H-21Z','#e73f20');
        ink(c,'M-4 12 A6 6 0 1 1 4 12 L6 21H-6Z',inkBlue);
      }
      if(hurt)flash(c,open?ice:red,0,0,150*hurt);
      for(let i=0;i<=a.i;i++){
        c.save();c.translate((i-a.i/2)*23,-r-18);c.rotate(PI/4);
        c.fillStyle=inkBlue;c.fillRect(-8,-8,16,16);
        c.fillStyle=i<b.health?'#ffdd62':'#544344';c.fillRect(-6,-6,12,12);c.restore();
      }
      c.restore();
    }
    front(c,g,cam,extra){
      const b=g.boss,t=g.time,{gold,ice,red}=this.fx;
      if(b.arena){
        this.ward(c,b,t);
        this.lightning(c,b,t,extra);
      }
      for(const w of b.waves){
        c.save();c.translate(w.x,w.y);
        const q=min(1,w.age*11),s=w.h/85;
        c.scale(s,s*q);
        flash(c,red,0,-24,155);
        c.drawImage(this.parts.flame,-85,-119,265,144+8*sin(t*35));
        for(let i=0;i<12;i++){
          const u=(t*1.85+i*.233)%1;
          const x=u*178+12*sin(i),y=-40-u*(65+i%4*21);
          flash(c,gold,x,y,15*(1-u));
        }
        c.restore();
      }
      for(const s of b.shots){
        c.save();c.translate(s.x,s.y);
        c.rotate(atan2(s.vy||0,s.vx));
        c.globalAlpha=sat((1.1-s.age)*5);
        if(s.splitter){
          c.drawImage(gold,-260,-150,371,300);
          for(const side of [-1,1]){
            c.save();c.scale(1.7,side*1.8);
            ink(c,feather,'#ffcf54',inkBlue,1.5);
            c.restore();
          }
          c.scale(1.86,1.94);
          ink(c,crescent,'#fff1a7','#c45d1d',3);c.translate(16,0);
        }else if(s.twin){
          c.drawImage(gold,-170,-60,240,120);
          ink(c,crescent,'#ffda57',inkBlue,3);c.translate(32,0);
        }else if(s.returned){
          c.drawImage(gold,-227,-104,325,208);
          c.fillStyle='#ffd041';c.fillRect(-190,-6,205,12);
          c.scale(1.4,1.46);
          if(s.parry){
            ink(c,guard,'#e75511','#fff78e',3);
            ink(c,star,'#fff9d8');c.translate(30,0);
          }
        }
        c.drawImage(ice,-159,-60,225,120);
        ink(c,crescent,'#33fcf7','#0f6578',2);c.translate(9,0);ink(c,crescent,'#faffff');
        c.fillStyle='#e0ffff';c.fillRect(-94,-2,102,4);
        c.restore();
      }
      if(b.arena&&g.training>0&&!g.dead)technique(c,g,this.fx);
      const reply=t-b.counterAt;
      if(t-b.parryAt<.5){
        parrySeal(c,this.fx,b.counterX,b.counterY,reply*2,extra);
      }else if(reply<.5){
        c.save();c.translate(b.counterX,b.counterY);
        const q=reply*2;
        c.globalAlpha=1-q;c.rotate(-.44);
        c.drawImage(ice,-520,-68,1060,136);
        c.fillStyle='#e5ffff';c.fillRect(-401,-3,925,6);
        ring(c,0,0,15+185*sqrt(q),7*(1-q),'#fff8ac');
        for(let i=0;i<13;i++){
          c.rotate(TAU/13);
          c.fillStyle=i%2?'#ffffff':'#66efff';
          c.fillRect(-1.5,32+q*(100+sin(i)*100),3,(1-q)*(60+sin(44*i)*73));
        }
        c.restore();
      }
      const age=t-b.broken;
      if(age<1.18){
        c.save();c.translate(b.wardX,b.wardY);
        const u=sat(age/1.18),d=1-(1-u)**3;
        c.globalAlpha=1-u;
        flash(c,gold,0,0,368*(1-u));
        c.drawImage(gold,-550,-64,1100,128);
        ring(c,0,0,d*290,10*(1-u),'#fff2af');
        ring(c,0,0,d*311,2,'#ffc73a');
        for(let i=0;i<24;i++){
          c.rotate(TAU/24);const r=(180+102*sin(i*33)+76)*d;
          c.fillStyle=i%2?'#ffdf66':'#fff4bc';
          c.fillRect(-2,r,4,45*(1-u));
          if(extra){c.translate(0,r+47);c.fill(star);c.translate(0,-r-47)}
        }
        c.restore();
      }
      const split=(t-b.splitHit)/.68;
      if(split<1)splitWard(c,this.fx,b,split,extra);
      if(extra||b.free>=0){
        c.save();
        const free=b.free>=0;
        for(let i=0;i<(free?55:23);i++){
          const x=cam+((i*383.4-cam*1.15+t*(free?166:-123))%1390+1390)%1390-54;
          const y=733-((i*287+t*(62+i%6*12))%780);
          c.globalAlpha=.64+.3*sin(i+t*3.5);
          if(i%4===0)flash(c,gold,x,y,17);
          c.fillStyle=i%3&&!free?'#ff8822':'#fff2a5';
          if(free&&i%4===0){c.translate(x,y);c.fill(star);c.translate(-x,-y)}
          else c.fillRect(x,y,2+i%3,5);
        }
        c.restore();
      }
    }
  }
  globalThis.KazeDragon=Guardian;
})();
