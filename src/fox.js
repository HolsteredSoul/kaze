// A mote-chain familiar. All distances relative to its feet, facing right.
(() => {
  'use strict';
  const { sin, cos, max, min, PI } = Math;
  const ink='#13344a', fur='#fffdf1', frost='#9befe7', red='#ec321d', aqua='#2ccfcf';
  const sheet = typeof OffscreenCanvas === 'function'
    ? new OffscreenCanvas(768,192) : document.createElement('canvas');
  sheet.width=768; sheet.height=192;
  const b=sheet.getContext('2d',{willReadFrequently:true});
  b.scale(3,3);
  b.lineJoin='round';
  function brush(fill,d,edge,width=1) {
    const path=new Path2D(d);
    b.fillStyle=fill;
    b.fill(path);
    if(edge) { b.strokeStyle=edge; b.lineWidth=width; b.stroke(path); }
  }

  // The limbs, pelt, flame plumes and halo share one small CPU-backed image.
  let cursor=0;
  function piece(x,y,w,h,paint) {
    const left=cursor;
    cursor+=w;
    b.save();
    b.translate(left-x,-y);
    paint();
    b.restore();
    return c=>c.drawImage(sheet,left*3,0,w*3,h*3,x,y,w,h);
  }
  const halo=piece(-32,-32,64,64,()=>{
    const g=b.createRadialGradient(0,0,0,0,0,32);
    g.addColorStop(0,'#acffffe8');
    g.addColorStop(.36,'#70fffba6');
    g.addColorStop(.71,'#22deff30');
    g.addColorStop(1,'#18dbff00');
    b.fillStyle=g;b.fillRect(-32,-32,64,64);
  });
  const plume=piece(-52,-21,57,31,()=>{
    brush('#6efcf2','M1 4 Q-13 12 -26 1 Q-35 -8 -43 -1 L-41 -6 Q-50 -7 -50 -18 Q-43 -11 -36 -15 L-38 -18 Q-27 -17 -20 -10 L-22 -14 Q-13 -11 -9 -5 L-6 -8 L3 -3 Z',ink,1.2);
    brush(fur,'M1 4 Q-11 9 -21 .5 Q-32 -10 -44 -6 Q-38 -12 -35 -11 Q-23 -13 -13 -5 L-16 -9 L0 -4 Z');
    brush('#f02b18','M-20 -1 Q-30 -10 -41 -5 L-38 -8 Q-47 -9 -49 -16 Q-43 -11 -35 -14 Q-28 -15 -24 -10 L-25 -12 L-17 -7 Q-33 -11 -20 -1 Z');
    brush('#ffae42','M-45 -13 Q-40 -10 -35 -12 Q-31 -13 -27 -11 Q-34 -11 -39 -9 Z');
    brush('#19aebc','M-17 3 L-8 3 L-11 1 L0 2 L1 5 Q-11 7 -17 3 Z');
    brush('#fffdf6','M-32 -9 L-20 -12 L-22 -10 L-9 -5 L-23 -8 Z');
  });
  const body=piece(-26,-15,50,26,()=>{
    brush(fur,'M-23 3 Q-24 -8 -15 -8 Q-5 -7 4 -9 L11 -13 L9 -10 L18 -14 L21 -4 L17 4 L18 8 L11 5 L9 8 L4 5 Q-6 3 -14 7 L-13 4 Q-17 8 -23 3 Z',ink,1.3);
    brush(frost,'M-22 2 Q-18 -1 -12 1 Q5 7 9 -5 L10 -1 L17 -6 L15 .4 L18 7 L11 3 L10 6 Q7 2 1 3 L-13 5 L-11 2 L-18 4 Z');
    brush(aqua,'M-21 1 Q-15 -2 -11 1 L-16 1 L-14 3 L-19 3 Z M9 1 L12 -1 L13 3 Z');
    brush(red,'M-20 -5 Q-12 -7 -4 -4 Q-10 -4 -14 -3 L-11 -.7 Q-16 -1 -20 -5 Z M-3 -6 L5 -8 L9 -11 Q6 -6 -3 -6');
  });
  const face=piece(-11,-21,36,35,()=>{
    brush(fur,'M1 -10 L6 -18 L10 -8 Z',ink,1.2);
    brush(red,'M5 -9 L6 -15 L8 -9 Z');
    brush(fur,'M-8 -18 Q-3 -17 3 -11 Q12 -12 15 -4 L22 -.6 Q19 5 11 5 L6 8 L4 12 L-2 6 L-6 8 L-3 2 L-9 2 L-5 -3 L-9 -5 L-5 -8 Z',ink,1.3);
    brush(frost,'M-8 -4 L3 -5 L-2 -2 L4 1 L-.4 3 L3 6 L6 5 L4 11 L-2 5 L-5 6 L-1 1 L-8 1 L-4 -3 Z');
    brush(red,'M-6.5 -16 Q0 -12 1 -8 L-4 -7 Z M-4 -5 Q1 -5 4 -2 L-5 -2 L0 -3 Z M-2 0 L8 -.3 Q6 2 1 2 L4 1 Z M8 -10 Q13 -8 14 -5 L11 -7 Z');
    brush(ink,'M2 -7 Q5 -5 10 -5 L14 -1 Q8 1 2 -7 Z M19 -.8 L23 -.5 L20 2 Z M13 3 Q16 3 19 1 Q18 4 13 3 Z');
    brush('#ffcd50','M8 -4 L11 -4 L11 -2 L9 -2 Z');
    brush('#f44a24','M-3 3 Q3 10 11 5 L8 8 Q1 10 -4 5 Z', '#7b1f1c',.75);
    brush('#ffdc67','M5 9 L7 7 L9 9 L7 12 Z',ink,.7);
  });
  const thigh=piece(-6,-5,12,18,()=>{
    brush(fur,'M-4 -2 Q0 -5 4 -2 L2 10 Q0 13 -2 10 Z',ink,1);
    brush(frost,'M-3 0 L0 7 L2 2 L1 10 L-2 10 Z');
  });
  const shin=piece(-4,-3,8,16,()=>{
    brush(fur,'M-2 -1 L2 -1 L1.7 10 L-1.9 10 Z',ink,1);
    brush(aqua,'M-2 3 L1.8 5 L1.5 9 L-1.6 8 Z');
    brush(red,'M-2 5 L2 6 L2 7 L-2 6 Z');
  });
  const paw=piece(-3,-3,11,7,()=>{
    brush(fur,'M-2 -1 L1 -2 L5 0 L5 2 L-2 2 Z',ink,1);
  });

  function bone(c,paint,x,y,dx,dy) {
    c.save();
    c.translate(x,y);
    c.rotate(Math.atan2(-dx,dy));
    c.scale(1,Math.sqrt(dx*dx+dy*dy)/10);
    paint(c);
    c.restore();
  }
  function leg(c,front,far,phase,speed,air,bob) {
    const side=front?1:-1;
    const x=front?11:-16, y=-17+bob;
    const t=phase+(front?0:PI)+(far?1.18:0);
    const lift=max(0,-sin(t))*speed;
    const dx=air?side*(far?7:18):side*(far?5:-2)+13*cos(t)*speed;
    const dy=(air?(far?-6:-3):-2.4-9*lift)-y;
    const bend=(front?3.1:5.1)*(air ? .65 : 1)+lift*4;
    const kx=dx*.5-side*bend,ky=dy*.51+side*bend*dx/19;
    bone(c,shin,x+kx,y+ky,dx-kx,dy-ky);
    bone(c,thigh,x,y,kx,ky);
    c.save();c.translate(x+dx,y+dy);c.rotate(lift*.87+(air&&!front?1:0));paw(c);c.restore();
  }

  function draw(c,t,speed,tails,air) {
    speed=min(1,max(0,speed));
    const phase=t*22, wave=sin(t*3.4);
    const bob=air ? .75*wave : wave*.46*(1-speed)+sin(phase*2)*speed*1.8;
    c.save();
    c.save();c.translate(-9,-22+bob);c.scale(1.66,1.14);halo(c);c.restore();
    for(let i=tails-1;i>=0;i--){
      const spread=i?(i%2?1:-1)*Math.ceil(i/2):0;
      const flow=.095*sin(t*4.7)+.023*sin(t*7+i*1.21);
      const size=i?1-.065*i:1;
      c.save();c.translate(-19,-19+bob);
      c.rotate(.15+spread*(tails===3 ? .44 : .33)+flow-.085*speed);
      c.scale(size,(i ? .61 : .83)*(1+.13*sin(t*7+i)));
      plume(c);c.restore();
    }
    c.save();c.globalAlpha*=.82;
    leg(c,false,true,phase,speed,air,bob);leg(c,true,true,phase,speed,air,bob);
    c.restore();
    leg(c,false,false,phase,speed,air,bob);leg(c,true,false,phase,speed,air,bob);
    c.save();c.translate(0,-18+bob);c.rotate(.035*cos(phase)*speed);body(c);c.restore();
    c.save();c.translate(14,-24+bob*.76);c.rotate(-.05+.1*speed+.045*wave);face(c);c.restore();
    c.restore();
  }
  globalThis.KazeFox={draw};
})();
