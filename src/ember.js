// Furnace Peak to Starfall. Only the course owns the release, catch and
// thaw times. Rebuild the flight from those times on every draw and retry.
(() => {
  'use strict';
  const {sin,cos,PI,max,min,round}=Math;
  const ink='#160f2d',brass='#ffb051',cream='#fff6af';
  const sat=x=>max(0,min(1,x));
  const mix=(a,b,u)=>a+(b-a)*u;
  function plate(w,h,paint){
    const img=KazeFilm.createCanvas(w*2,h*2);
    const c=img.getContext('2d',{willReadFrequently:true});
    c.scale(2,2);c.translate(w/2,h/2);
    c.lineJoin=c.lineCap='round';
    paint(c);
    return img;
  }
  function path(c,d,fill,border,w=1){
    const p=new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(border){c.lineWidth=w;c.strokeStyle=border;c.stroke(p)}
  }
  function glow(c,light,x,y,r){
    c.drawImage(light,x-r,y-r,2*r,2*r);
  }
  // Forged basin beside the last updraft. The bright core inside the
  // charcoal has the silhouette and colours of the coal in the crane film.
  let crucible,stone;
  function basin(c){
    c.translate(0,-110);
    const metal=c.createLinearGradient(-42,0,42,0);
    for(const [k,color] of [[0,'#3e1730'],[.13,'#b35530'],[.37,'#592d32'],[.68,'#251327'],[1,'#9a4221']])
      metal.addColorStop(k,color);
    path(c,'M-38 36H38L32 68L44 237H-44L-32 68Z',metal,ink,5);
    for(let x=-18;x<=18;x+=18){
      c.fillStyle=ink;c.fillRect(x-7,44,14,220);
      c.fillStyle='#e74515';c.fillRect(x-4,49,8,204);
      c.fillStyle=brass;c.fillRect(x-3,49,3,204);
    }
    for(let j=0;j<3;j++){
      c.save();c.translate(0,j*56);
      path(c,'M-46 57H46V67H-46ZM-41 67L0 93L41 67L42 80L0 108L-42 80Z','#64293a',ink,3);
      path(c,'M-43 59H43M-40 69L0 94L40 69',null,brass,2);c.restore();
    }
    path(c,'M-78 0Q-45 -16 0 -16T78 0L58 38L29 52H-29L-58 38Z',metal,ink,5);
    path(c,'M-75 0Q0 -24 75 0Q0 27 -75 0','#ff5412',brass,3);
    path(c,'M-77 7Q0 29 77 7L71 21Q0 41 -71 21Z','#832930',ink,3);
    path(c,'M-75 9Q0 31 75 9M-52 37Q0 56 52 37',null,brass,2.5);
    path(c,'M-19 22L0 11L19 22L0 48Z',ink,brass,2);
    path(c,'M-1 40Q-14 35 -8 23L-3 30Q2 24 1 17Q18 30 -1 40',brass);
  }
  function coal(c){
    const rock='M-24 9L-18 -13L7 -23L25 1L9 21L-12 18Z';
    path(c,rock,'#571420',ink,10);
    path(c,rock,'#ff5614','#fff7a7',5);
    path(c,'M-22 8L-17 -12L-1 -17L-7 0ZM7 -20L23 1L15 5L6 1ZM-18 12L-1 6L9 18L-11 16ZM21 4L11 18L6 8Z','#551126');
    path(c,'M-13 7Q-16 1 -10 -10Q-10 -5 -6 -4Q0 -10 -2 -20Q9 -14 8 -4L13 -9Q20 5 6 14Q-7 18 -13 7Z','#ff9c17','#911526',1.5);
    path(c,'M-9 5Q-10 1 -8 -3L-5 2Q2 -4 0 -14Q7 -7 5 4L11 -3Q13 10 2 13Q-5 14 -9 5Z','#fff7a7');
    path(c,'M-19 -8L-17 -11L-3 -17M19 4L10 16',null,'#ff9627',2);
  }
  function sun(c,x,y,t,size,red,gold){
    stone??=plate(68,68,coal);
    c.save();c.translate(x,y);c.scale(size,size);
    glow(c,red,0,0,107+5*sin(t*7));
    glow(c,gold,0,0,56+6*cos(t*10));
    c.rotate(.12*sin(t*4));
    c.drawImage(stone,-34,-34,68,68);
    c.restore();
  }
  function sparks(c,x,y,t,r,sideways){
    c.save();
    for(let j=0;j<12;j++){
      const u=(j*.618+t*1.48)%1;
      c.globalAlpha=sin(PI*u);c.fillStyle=j%2?cream:brass;
      const drift=r*.46*cos(9*j+3*u);
      if(sideways)c.fillRect(x-r*u,y+drift*u,3+6*u,2);
      else c.fillRect(x+drift,y-r*u,3,4+3*u);
    }
    c.restore();
  }
  // Follow the rising draught, then coast across the roofs to the dash.
  function rise(e,age){
    const u=sat(age/.98);
    return [mix(e.spring.x+150,e.x,u*u*(3-2*u)),
      e.y+(e.spring.y-20-e.y)*(1-u)**4-36*sin(PI*u)**2];
  }
  function furnace(c,g,cam,t,reduced,extra,red,gold){
    const e=g.level.ember,p=g.player;
    const x=e.spring.x+150,y=e.spring.y;
    if(e.caughtAt<0&&x>cam+1400)return;
    if(x>cam-136&&x<cam+1416){
      crucible??=plate(180,260,basin);
      c.drawImage(crucible,x-90,y-20,180,260);
      glow(c,red,x,y,92);
      if(extra)sparks(c,x,y,t,127,false);
    }
    if(e.caughtAt>=0){
      if(g.dead)return;
      // Let the catch settle just above Kaze's outstretched arm.
      const u=reduced||p.x<e.x-90?1:sat((g.time-e.caughtAt)/.19);
      const X=mix(e.x,p.x+38,u),Y=mix(e.y,p.y-51+3*sin(8*t),u)-33*sin(PI*u);
      c.beginPath();c.moveTo(p.x+8,p.y-32);
      c.quadraticCurveTo(p.x+39,p.y-14,X,Y);
      c.lineWidth=4;c.strokeStyle='#ff5c1f';c.stroke();
      c.lineWidth=2;c.strokeStyle=cream;c.stroke();
      if(extra)sparks(c,X,Y,t,74,true);
      sun(c,X,Y,t,1-.52*u,red,gold);
      return;
    }
    const age=e.releasedAt<0?0:reduced?1:g.time-e.releasedAt;
    const [X,Y]=rise(e,age);
    if(age>0&&age<1.3&&!reduced){
      for(let j=0;j<3;j++){
        c.beginPath();
        for(let i=0;i<=16;i++){
          const [a,b]=rise(e,age-i*.02);
          c.lineTo(a,b+sin(i*.47+j*2)*i*.72);
        }
        if(j){c.strokeStyle='#ffec94';c.lineWidth=2;c.stroke()}
        else{
          for(let i=16;i>=0;i--){
            const [a,b]=rise(e,age-i*.02);
            c.lineTo(a,b+sin(i*.47)*i*.72+(16-i)*.8);
          }
          c.fillStyle='#ff5a0c';c.fill();
        }
      }
    }
    if(extra)sparks(c,X,Y,t,79,false);
    sun(c,X,Y,t,age?1.06:.82,red,gold);
    if(age>=.84){
      // Two open arcs leave the line of motes and the dash lane clear.
      for(const dir of [0,PI]){
        c.beginPath();c.arc(e.x,e.y,e.r+2*sin(t*6),dir+.58,dir+PI-.58);
        c.lineWidth=8;c.strokeStyle=ink;c.stroke();
        c.lineWidth=4;c.strokeStyle='#b4ffff';c.stroke();
      }
    }
  }

  // Folded from the same model as Ren's letter. Cache wing poses at play
  // scale so the little depth buffer is never needed on a steady run.
  const poses=[];
  function paper(c,flap){
    const k=round((1+flap)*7);
    if(!poses[k]){
      const bird=plate(138,138,b=>KazePaper.draw(b,{x:0,y:0,span:114,yaw:.53,
        roll:.27,pitch:.03,flap:.26+(k-7)*.078,light:1}));
      // An ink edge keeps the tips legible against the bright band of stars.
      poses[k]=plate(146,146,b=>{
        for(let i=0;i<8;i++)b.drawImage(bird,-69+2.2*cos(i*PI/4),-69+2.2*sin(i*PI/4),138,138);
        b.globalCompositeOperation='source-in';
        b.fillStyle=ink;b.fillRect(-73,-73,146,146);
        b.globalCompositeOperation='source-over';
        b.drawImage(bird,-69,-69,138,138);
      });
    }
    c.drawImage(poses[k],-73,-73,146,146);
  }
  // A pulse leaves the bird at the dash, meets the upper left of the icy
  // rim at 130 ms, then curls back to the paper as it overtakes the ring.
  function thaw(c,x,y,r,age,reduced,red,gold){
    const u=age<.13?age/.13:1-(age-.13)/.36;
    const a=r.x-33,b=r.y-52;
    const h=min(110,min(y,b)-72);
    const m=(x+a)/2,n=(y+b)/2-(reduced?0:h);
    c.save();c.globalAlpha=reduced?.65:min(1,u*4);
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(m,n,a,b);
    c.strokeStyle='#fa510ddb';c.lineWidth=7;c.stroke();
    c.strokeStyle=cream;c.lineWidth=2;c.stroke();
    if(!reduced){
      const X=mix(x,a,u),Y=mix(y,b,u)-2*h*u*(1-u);
      glow(c,red,X,Y,46);glow(c,gold,X,Y,19);
      c.beginPath();c.arc(X,Y,6,0,2*PI);c.fillStyle=cream;c.fill();
    }
    c.restore();
  }
  function courier(c,g,t,reduced,extra,red,gold){
    if(g.dead)return;
    const p=g.player,r=g.level.rings[g.stars-1];
    // Draw closer on a high dash to stay clear of the notices on the
    // left. Keep the Beacon escort's own place by Kaze's shoulder.
    const close=g.path?.carry?0:sat((335-p.y)/64);
    const x=p.x-144+54*close+8*sin(3*t);
    const perch=1-sat((p.x-g.level.start.x)/200);
    const y=max(142,p.y-130+6*sin(5*t)-110*perch);
    const age=r?g.time-r.at:1;
    if(age<.49&&p.x>=r.x-100)thaw(c,x,y,r,age,reduced,red,gold);
    c.save();c.translate(x,y);
    c.rotate(reduced?0:.1*sin(4*t)+.12*sat(p.vy/480)-.1*sat(-p.vy/480));
    glow(c,red,0,0,58);
    if(extra)sparks(c,0,0,t,93,true);
    paper(c,reduced?.46:sin(10*t));
    sun(c,0,2,t,.34,red,gold);
    c.restore();
  }
  function draw(c,g,cam,reduced,extra,red,gold){
    const t=reduced?0:g.time;
    c.save();
    if(g.stage===5)furnace(c,g,cam,t,reduced,extra,red,gold);
    else courier(c,g,t,reduced,extra,red,gold);
    c.restore();
  }
  globalThis.KazeEmber={draw};
})();
