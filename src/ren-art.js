// A stern view of the paper crane's ship. Coordinates on deck are relative
// to the keel at the waterline. Only simulation time drives this drawing.
(() => {
  'use strict';
  const {sin,cos,abs,min,max,PI}=Math;
  const {ease,clamp,flecks}=KazeFilm;
  const {silk,red}=KazeSea;
  const night='#151526',gold='#ffd172',cream='#fff5c9',jade='#82ffdd';
  const blue=['#121730','#264281','#728ac0'];

  function paint(c,path,fill,edge,width=1) {
    const p=typeof path==='string'?new Path2D(path):path;
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke(p)}
    return p;
  }
  function stroke(c,x,y,X,Y,color,width) {
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function pool(c,x,y,w,h,color) {
    c.save();c.translate(x,y);c.scale(w,h);
    const light=c.createRadialGradient(0,0,0,0,0,1);
    light.addColorStop(0,color);light.addColorStop(1,color.slice(0,7)+'00');
    c.fillStyle=light;c.fillRect(-1,-1,2,2);c.restore();
  }
  function lamp(c,a,x,y,r,t) {
    pool(c,x,y,3.8*r,4*r,'#ff732cb5');
    c.drawImage(a.ship,1142,805,60,107,x-r,y-1.78*r,r*2,r*3.57);
    pool(c,x,y,r,r*1.35,'#fff27fbf');
    pool(c,x,y,(2+.28*sin(t*5))*r,2*r,'#ffb41e59');
  }

  // The port yard drops down the mast to reef. A short bulge remains
  // between the bamboo battens as the canvas gathers against the boom.
  function rig(c,a,g,t) {
    const h=127-103*g.trim, wind=sin(t*3.4)*(1-g.trim);
    const lean=6*wind-11*g.steer;
    c.save();
    c.transform(1,0,-lean/145,1,-lean*108/145,0);
    paint(c,'M-100 -54 L-32 -254 L91 -65 M-74 -70 L-32 -249 L55 -72',null,'#201c26',2);
    paint(c,'M-99 -54 L-31 -254 L92 -65',null,'#dac599',.9);
    stroke(c,-32,-75,-32,-257,night,10);
    stroke(c,-32,-75,-32,-257,'#8d4732',6);
    stroke(c,-34,-75,-34,-257,gold,1.8);
    for(const k of [-254,-249,-107,-104])stroke(c,-36,k,-28,k,gold,2);
    // Tell-tale follows the crosswind even under a shortened sail.
    const dir=Math.tanh(g.wind*.042);
    c.save();c.translate(-32,-250);
    // With no side wind it trails aft, still visible against the canvas.
    c.rotate(-PI*(dir+1)/2);
    silk(c,0,0,t,54+39*abs(dir),7,0,g.echo==='gale'?['#076a6b','#23c6aa',jade]:red);
    c.restore();
    c.translate(-32,-108);c.scale(1,h/127);
    const panel=paint(c,'M-87 -127 Q-99 -90 -99 -51 Q-99 -13 -111 12 Q-45 -4 28 1 Q31 -46 22 -103 Z',gold,night,4);
    c.save();c.clip(panel);
    c.drawImage(a.ship,333,268,412,459,-112,-129,146,145);
    const shade=c.createLinearGradient(-110,0,29,0);
    shade.addColorStop(0,'#54233183');shade.addColorStop(.58,'#ffd98826');shade.addColorStop(1,'#fff5bf70');
    c.fillStyle=shade;c.fillRect(-112,-129,146,145);c.restore();
    for(const f of [0,.22,.49,.75,1]){
      const x=-87-23*f, v=-127+139*f;
      const p=new Path2D();p.moveTo(x-4,v);
      p.quadraticCurveTo(-43,v+11-27*f,26+7*f,-103+104*f);
      paint(c,p,null,'#462131',4.5);paint(c,p,null,'#e9a452',1.4);
    }
    c.restore();
  }

  // Ren braces his feet, pivots at the waist and draws down the halyard
  // with his left hand. His right hand and the tiller share a moving pivot.
  function sailor(c,a,g,t) {
    const turn=g.steer, crouch=g.trim*14;
    const reach=ease(g.line,0,.4)*(g.rescued?1-ease(g.rescueTime,0,.48):1);
    const x=11+turn*12, y=-120+crouch+1.8*sin(2.7*t);
    const hand=65+20*turn,high=-81+turn*6;
    pool(c,10,-54,62,17,'#190c20eb');
    paint(c,'M-8 -98 L-23 -58 L-38 -54 L-39 -49 L-13 -49 L9 -78 L27 -53 L47 -53 L48 -58 L39 -61 L27 -97 Z',night,'#bd8151',1.8);
    paint(c,'M-17 -61 L-10 -85 L3 -83 M17 -73 L33 -62 L27 -82','#454368');
    stroke(c,93,-34,hand,high,'#351724',10);stroke(c,93,-34,hand,high,'#c47746',5);
    stroke(c,91,-34,hand-2,high,gold,1.5);
    const grip=-40+g.trim*10+turn*4, gy=-140+crouch*2;
    stroke(c,-32,-222,grip,gy,night,3);stroke(c,-31,-222,grip+1,gy,'#edc887',1.2);
    for(const side of [-1,1]) {
      const cast=side===Math.sign(g.boat.x-640)?reach:0;
      const X=(side<0?grip:hand)*(1-cast)+(x+side*67)*cast;
      const Y=(side<0?gy:high)*(1-cast)+(y-15)*cast;
      const elbow=x+side*(33+7*cast),ey=(side<0?y+7:y+18)-cast*16;
      stroke(c,elbow,ey,X,Y,night,13);stroke(c,elbow,ey,X,Y,'#b7613b',10);
      stroke(c,elbow,ey-3,X,Y-3,'#f6b56e',2.4);
      const dx=X-elbow,dy=Y-ey;
      stroke(c,X-.36*dx,Y-.36*dy,X-.2*dx,Y-.2*dy,'#213263',11);
      stroke(c,X,Y,X-3*side,Y+1,'#ffc185',9);
      c.save();c.translate(elbow,ey);
      c.rotate(Math.atan2(y-5-ey,x+side*17-elbow));
      const length=Math.hypot(y-5-ey,x+side*17-elbow);
      c.scale(length/24,1);
      paint(c,'M-7 -10 Q12 -13 25 -9 L26 9 L6 15 L-6 11Z','#282c4e',night,3);
      paint(c,'M-6 -9 L22 -9 L1 -4 L15 -1 L-6 6','#4c537b');
      paint(c,'M-6 -9 L-5 10 L4 12 M-3 -10 L-2 9 M5 -11 L23 -10',null,'#f3b66f',1.6);
      c.restore();
    }
    c.save();c.translate(x,y);c.rotate(turn*.13);
    const coat=paint(c,'M-7 -25 L-25 -14 L-21 17 L-33 43 L-6 50 L5 42 L27 47 L20 24 L26 -11 L9 -24 Z',night,'#edab56',2);
    c.save();c.clip(coat);
    c.drawImage(a.embrace,1006,551,666,390,-32,-24,66,76);
    paint(c,'M-28 -11 L-12 18 L-27 36 M22 -9 L6 19 L16 43 L33 44 L19 17','#090e2585');
    paint(c,'M-24 16 Q-3 23 25 15 L25 24 Q-7 32 -25 25Z','#981d24','#f8a155',1.5);
    c.restore();
    silk(c,0,22,t,57,4.8,-.39,red);
    // The nape, knot and wave-printed band come from the reunion painting.
    c.save();c.translate(4*turn,-23);c.rotate(.18*turn);
    paint(c,'M-16 -13 L-26 -18 Q-19 -24 -13 -22 L-18 -26 L-4 -25 L3 -30 L3 -26 Q16 -29 22 -20 L31 -20 L23 -15 L26 -7 L17 0 L-14 -1Z','#1e1420','#ffc676',1.5);
    const head=paint(c,'M-19 -20 Q-4 -24 17 -20 L21 -15 L20 -4 L13 6 L9 7 L9 12 L-8 13 L-11 5 L-15 2Z',night);
    c.save();c.clip(head);c.drawImage(a.embrace,905,0,633,490,-21,-21,44,35);c.restore();
    paint(c,'M-18 -17 Q0 -8 16 -9 M-17 -13 Q3 -4 15 -6',null,'#e59d56',1.25);
    silk(c,11,-7,t+.24,49,4.7,.2,blue);
    silk(c,11,-7,t,67,5.8,-.14,blue);c.restore();
    c.restore();
  }

  function wake(c,g,t,reduced) {
    const boost=clamp(g.boost*2),speed=g.speed;
    c.save();c.translate(g.x,g.y);
    pool(c,0,-5,144,44,'#031435de');
    pool(c,0,23,132,41,boost?'#3bffffa9':'#79bddd77');
    const d=reduced?0:g.distance;
    for(let i=0;i<(reduced?48:180);i++){
      const [u,v,p,k]=flecks[i],side=i%2?1:-1;
      const f=(p+d*.75)%1, x=side*(74+f*(124+104*v)-27*u)-g.vx*.32*f;
      const y=-21+f*(240*speed+11)-52*v*f;
      c.globalAlpha=(1-f)*(.4+u*.6);
      stroke(c,x,y,x+side*(3+16*f),y+2+f*10,boost?jade:'#d0f7ff',1+k*4);
    }
    c.globalAlpha=.76;
    for(const side of [-1,1]){
      for(let i=0;i<9;i++){
        const f=(i/9+3+t*.86)%1,w=(1-f)*(8+5*i);
        pool(c,92*side+6*sin(i+t*4),13+135*f,w,3,(g.echo==='gale'&&side>0)?'#58fed68c':'#ffad479b');
      }
    }
    c.restore();
  }

  function ship(c,a,g,t,reduced) {
    const hit=g.hit;
    const roll=reduced?0:.032*cos(3.1*t)+hit*.1*sin(19*t);
    c.save();c.translate(g.x,g.y+(reduced?0:4*sin(3.8*t)+12*hit*sin(14*t)));
    c.rotate(roll+.074*g.steer);
    const deck=paint(c,'M-99 -51 Q-64 -87 0 -104 Q65 -87 99 -51 L87 -28 L-87 -28Z','#562232',night,6);
    c.save();c.clip(deck);c.drawImage(a.rail,112,656,1500,282,-102,-105,204,79);
    for(let i=-4;i<=4;i++)stroke(c,9*i,-104,24*i,-26,'#4a2231',1.8);
    c.restore();
    paint(c,'M-98 -51 Q-61 -87 0 -104 Q61 -87 98 -51',null,'#ffa860',3);
    rig(c,a,g,t);
    sailor(c,a,g,t);
    const stern=paint(c,'M-106 -56 Q0 -32 106 -56 Q87 -7 49 0 Q0 9 -49 0 Q-87 -7 -106 -56Z','#291629',night,5);
    c.save();c.clip(stern);c.drawImage(a.ship,173,1008,630,149,-108,-55,216,64);
    paint(c,'M-110 -34 Q0 -9 110 -34 M-101 -18 Q0 3 101 -18',null,'#100e22a3',2.8);
    c.restore();
    paint(c,'M-105 -56 Q0 -32 105 -56',null,'#482133',9);
    paint(c,'M-105 -59 Q0 -35 105 -59 M-95 -46 Q0 -24 95 -46',null,gold,2);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      stroke(c,85,-46,85,-102,night,9);
      stroke(c,82,-46,82,-102,'#b8743a',2);
      stroke(c,80,-99,114,-100,night,6);
      stroke(c,80,-102,114,-103,gold,1.6);
      c.translate(105,-100);c.rotate(-roll-.12*g.steer+.09*sin(3*t));
      lamp(c,a,0,28,14,t);c.restore();
    }
    // The lamp or silk carries Kaze's echo on the stern.
    if(g.echo==='beacon')lamp(c,a,0,-26,17,t);
    else if(g.echo==='gale')silk(c,24,-39,t,102,8,-.3,['#094360','#177992',jade]);
    else paint(c,'M0 -43 L15 -30 L0 -17 L-15 -30Z','#a62a1f',gold,2);
    if(g.sheltered)paint(c,'M-95 -43 Q-86 13 0 13 Q86 13 95 -43',null,jade,4);
    c.restore();
    if(reduced)return;
    c.save();c.translate(g.x,g.y);
    for(let i=0;i<75;i++) {
      const [u,v,w,p]=flecks[301+i],f=(v+t*(1.6+u))%1;
      const x=(i%2?1:-1)*(77+53*f*w);
      const h=(26+86*hit)*p;
      const y=-17-4*h*f*(1-f)+31*f;
      c.globalAlpha=(1-f)*.95;
      stroke(c,x,y,x+(i%2?1:-1)*3,y+3,hit?'#ffb877':'#d1f7ff',1+3*u);
    }
    c.restore();
  }

  // The collision plane runs through the stern. Narrow the track toward
  // the vanishing point, projecting both limits from the actual clearance.
  function depth(d) {
    return d>=0?1/(1+.42*d):1-.56*d;
  }
  const project=(x,z)=>640+(x-640)*(.42+.58*z);

  function lane(c,g,item,d,z,t) {
    const {x,r,kind}=item,current=kind==='wind',boat=kind==='boat';
    const color=boat?(g.inReach?jade:'#ff9b64'):current?jade:gold;
    const y=214+320*z;
    const guide=c.createLinearGradient(0,y-30,0,620);
    guide.addColorStop(0,color+'33');guide.addColorStop(.7,color+'11');guide.addColorStop(1,color+'00');
    const lane=new Path2D();
    for(const side of [-1,1]){
      const X=x+r*side,A=project(X,z),B=project(X,1.25);
      if(side<0){lane.moveTo(B,614);lane.lineTo(A,y)}
      else {lane.lineTo(A,y);lane.lineTo(B,614)}
      stroke(c,A,y,B,614,color+'46',3);
      const n=7;
      for(let j=0;j<n;j++){
        const f=((j+t*1.25)%n)/n;
        const Z=z+(1.25-z)*f,X1=project(X,Z),Y1=214+320*Z;
        const h=(1-f)*8+5;
        stroke(c,X1,Y1,X1+side*h,Y1+2,color,3.5);
      }
    }
    paint(c,lane,guide);
    if(boat||d<.1)return;
    // V-shaped glints point into the passage, away from the camera.
    for(let k=0;k<(current?4:2);k++){
      const s=z+k*.056, X=project(x,s),Y=214+s*320+6*cos(t*4+k);
      c.save();c.translate(X,Y);c.scale(.6+s*.5,.6+s*.5);
      c.globalAlpha*=1-k*.16;
      const shape=paint(c,'M-36 10 L0 -7 L36 10 L0 3Z',cream,night,3);
      paint(c,shape,color);c.restore();
    }
  }

  function reef(c,a,g,item,z,t) {
    const y=214+320*z,s=.25+.75*z,active=g.next===item;
    for(const side of [-1,1]){
      const x=project(item.x+side*item.r,z);
      c.save();c.translate(x,y);c.scale(side*s,s);
      const bank=new Path2D();
      bank.moveTo(45,0);
      for(let k=0;k<12;k++) {
        const X=55+128*k,h=k===0?88:31+95*abs(sin(k*3.71+side*item.at));
        bank.lineTo(X+16,-h*.22);bank.lineTo(X+27,-h*.62);bank.lineTo(X+58,-h*.75);
        bank.lineTo(X+73,-h);bank.lineTo(X+111,-h*.84);bank.lineTo(X+127,-h*.35);
      }
      bank.lineTo(1620,11);bank.lineTo(60,8);bank.closePath();
      paint(c,bank,night,'#e79669',4);
      c.save();c.clip(bank);
      for(let i=0;i<3;i++)c.drawImage(a.cliff,25,183,1000,530,42+545*i,-142,548,156);
      const salt=c.createLinearGradient(0,-90,0,10);
      salt.addColorStop(0,'#2c435a33');salt.addColorStop(.8,'#1555828a');salt.addColorStop(1,'#cbfdffde');
      paint(c,bank,salt);
      c.restore();
      for(let k=0;k<69;k++) {
        const [p,w,h]=flecks[57+k],u=(p+.75*t)%1;
        const X=55+1440*w,Y=10+8*sin(t*3+w*46)-74*u*(1-u)*h;
        stroke(c,X,Y,X+13+47*h,Y-u*5,'#c2faffac',2+4*h);
      }
      // A pair of moored lanterns marks the safe gap, even in the fog.
      const Y=4*sin(3.2*t+side);
      pool(c,0,Y+19,48,38,'#ffad39b8');
      paint(c,'M-19 -4 L20 -4 L14 8 L-13 8Z',night,gold,2);
      stroke(c,0,Y,0,Y-117,night,9);stroke(c,-3,Y,-3,Y-115,gold,2);
      stroke(c,-18,Y-103,18,Y-103,night,7);
      lamp(c,a,0,Y-73,active?19:15,t);
      if(active){
        pool(c,0,Y-72,68,57,'#ffdb6269');
        silk(c,1,Y-114,t,68,9,.2,red);
      }
      c.restore();
    }
  }

  function current(c,g,item,z,t) {
    const x=project(item.x,z),y=214+320*z,w=(.42+.58*z)*item.r;
    const beacon=g.echo==='beacon';
    pool(c,x,y,w*1.4,98*z,beacon?'#ffb734c9':'#33ffd8ba');
    for(const side of [-1,1]){
      c.save();c.translate(x+side*w,y);c.scale(side*(.48+z*.52),.48+z*.52);
      const ribbon=paint(c,'M-75 22 Q49 -5 20 -48 C5 -72 -41 -45 -14 -27 Q-4 -22 0 -37 Q-5 -28 -11 -33 C-23 -42 -1 -60 10 -43 Q33 -13 -75 22Z',jade,'#042e4c',4);
      paint(c,ribbon,beacon?gold:jade);
      for(let i=0;i<20;i++){
        const [p,h]=flecks[115+i], f=(p+t*1.16)%1;
        const X=30*f-8-68*h,Y=-94*f+26*h;
        stroke(c,X,Y,X+3,Y-6,i%2?jade:cream,2+h*2);
      }
      c.restore();
    }
  }

  function squall(c,a,g,item,z,t) {
    const y=214+320*z,s=.23+.77*z;
    const swell=x=>y-s*(63+27*sin(.019*x+2.1*t)+14*sin(.036*x+2*t)+8*cos(.012*x+t));
    const crest=new Path2D();
    for(let x=-5;x<1292;x+=5)crest.lineTo(x,swell(x)+s*3*sin(x*.38+t));
    const wave=c.createLinearGradient(0,y-80*s,0,y+14*s);
    wave.addColorStop(0,'#87e2eb');wave.addColorStop(.4,'#1178a4');
    wave.addColorStop(.83,'#133a64');wave.addColorStop(1,'#192c5200');
    const base=new Path2D(crest);
    for(let x=1290;x>=-10;x-=10){
      base.lineTo(x,y+s*(6+9*cos(.025*x-3*t)+6*sin(x*.081+t)));
    }
    paint(c,base,wave);
    c.save();c.clip(base);c.globalAlpha*=.59;
    c.drawImage(a.tempest,0,722,1672,219,-81+75*sin(.65*t),y-119*s,1442,141*s);
    const trough=c.createLinearGradient(0,y-53*s,0,y+17*s);
    trough.addColorStop(0,'#11295100');trough.addColorStop(1,'#0a3057');
    paint(c,base,trough);
    c.restore();
    const ready=(item===g.next&&g.sheltered)||item.result==='pass';
    paint(c,crest,null,ready?'#6dffc9bd':'#ffae89ab',15*s);
    paint(c,crest,null,'#efffff',5*s);
    for(let j=0;j<171;j++){
      const [u,h,p,k]=flecks[470+j],v=(t*(.9+k)+p)%1;
      const x=u*1330-42*v*s,Y=swell(x)-v*(1-v)*h*s*129;
      stroke(c,x,Y,x+4*s,Y+7*s,'#f1fffdbe',1+4*h*s);
      if(j%2===0)stroke(c,x,y+5*s*sin(33*u+t),x+46*h,y+8*s*cos(24*u+t),'#c5e7f941',3*s);
    }
  }

  function boat(c,a,g,d,z,t) {
    const b=g.boat,s=.48+.52*z,side=b.x<640?-1:1;
    // Sail inside the fading ring. The cast travels out to the crew
    // on its seaward edge before it draws tight and lifts their bow.
    const x=project(b.x,z),y=214+320*z,w=(.42+.58*z)*b.r;
    // Keep a clear view outboard of the mainsail during the throw.
    // Once the rope is taut the boat falls in astern, following the helm.
    const near=1-ease(d,2.05,4.1),tow=ease(g.rescueTime,.13,1.98);
    const offshore=640+side*540;
    const X=(x+side*(w+47*s))*(1-near)+offshore*near+
      (max(103,min(1177,g.x+side*260))-offshore)*tow;
    const Y=min(614,y+(620-y)*tow)-4+6*cos(t*3);
    const light=g.inReach||g.rescued?jade:gold;
    if(b.result==='pending'){
      pool(c,x,y,w,55*s,g.inReach?'#53ffe8d1':'#ffc05485');
      c.beginPath();c.ellipse(x,y,w,46*s,0,0,2*PI);
      c.strokeStyle=light;c.lineWidth=5;c.stroke();
    }
    pool(c,X,Y,94*s,25*s,'#111834df');
    if(g.rescued){
      c.beginPath();c.ellipse(X,Y,s*(88+32*g.rescueTime),s*(14+21*g.rescueTime),0,0,2*PI);
      c.strokeStyle=jade;c.lineWidth=4;c.stroke();
    }
    c.save();c.translate(X,Y);c.scale(-side*s,s);c.rotate(.105*cos(t*2)+.13-.26*ease(g.rescueTime,0,.53));
    c.beginPath();c.rect(-210,-193,330,195);c.clip();
    c.drawImage(a.ship,-104,-175,201,197);
    pool(c,77,-78,36,34,g.rescued?'#70ffbe':'#ffaa28');
    if(g.world.signal||g.rescued)silk(c,0,-164,t,98,9,.1,g.rescued?red:blue);
    c.restore();
    if(g.line>0){
      const u=g.line,start=g.x+side*85,end=X-side*47*s,H=Y-55*s;
      const finish=start+u*(end-start),height=g.y-66+u*(H-g.y+66)-260*u*(1-u);
      const rope=new Path2D();rope.moveTo(start,g.y-66);
      rope.quadraticCurveTo((start+finish)/2,(g.y+height)/2+18-91*(1-u),finish,height);
      paint(c,rope,null,night,8);paint(c,rope,null,'#e99d36',5);paint(c,rope,null,cream,2);
      pool(c,finish,height,47,44,'#fff4a1');
    }
  }

  function crossing(c,a,g,t) {
    for(let i=g.course.length-1;i>=0;i--){
      const item=g.course[i],d=item.at-g.distance,z=depth(d);
      const tow=item===g.boat&&g.rescued;
      // The previous landmark may be at the stern on a short retry.
      // Keep the open approach clear, including in reduced motion.
      if(g.retryAt>=0&&item!==g.next&&item.result!=='pending'&&!tow)continue;
      if(d>7||(tow?g.rescueTime>2.8:d< -1.45))continue;
      c.save();
      const active=item===g.next||d<=0||tow;
      const fade=tow?1-ease(g.rescueTime,2,2.8):ease(d,-1.45,-.65);
      c.globalAlpha*=(active?1:.46)*(1-ease(d,5.5,7))*fade;
      if(item===g.next&&item.kind!=='squall'&&d>-.05)lane(c,g,item,d,z,t);
      switch(item.kind){
        case 'reef': reef(c,a,g,item,z,t);break;
        case 'boat': boat(c,a,g,d,min(1.25,z),t);break;
        case 'wind': current(c,g,item,z,t);break;
        case 'squall': squall(c,a,g,item,z,t);break;
      }
      c.restore();
    }
  }

  function draw(c,a,g,reduced=false) {
    c.save();c.lineCap='round';c.lineJoin='round';
    if(g.phase==='sail'){
      const t=reduced?0:g.time;
      KazeRenSea.draw(c,a,g,reduced);
      crossing(c,a,g,t);
      wake(c,g,t,reduced);
      ship(c,a,g,t,reduced);
      KazeRenSea.rain(c,a,g,reduced);
    }else KazeRenRail.draw(c,a,g,reduced);
    c.restore();
  }
  globalThis.KazeRenArt={draw};
})();
