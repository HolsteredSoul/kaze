// The opening storm, seen from Ren's deck. The vanishing point stays at (640,214).
(() => {
  'use strict';
  const {sin,cos,min,max,abs,PI}=Math;
  const horizon=214;
  const clear=g=>min(1,max(0,1-(g.length-g.distance)/4));
  function storm(g){
    for(const item of g.course){
      if(item.kind!=='squall')continue;
      const d=item.at-g.distance;
      if(d>=-1&&d<=2.5)return .5+.5*cos(PI*d/(d>0?2.5:1));
    }
    return 0;
  }
  let seed=207;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const flecks=Array.from({length:216},()=>[rand(),rand(),rand(),rand()]);

  // Foam silhouettes in the 1672 × 941 storm plate, sampled every 32 px.
  const left=[553,567,578,594,643,689,708,718,739,747,762,769,797,815,830,845,855,869,893,910,940];
  const right=[940,915,893,866,852,838,826,805,794,784,761,746,733,722,714,717,728,750,764,775,787,794,791,782,773];
  function breaker(c,plate,t,port){
    c.save();
    const lip=port?left:right,start=port?120:736;
    const lift=sin(t*2.1+(port?0:1.7));
    if(port)c.translate(-129+22*cos(1.4*t),-175+20*lift);
    else c.translate(61+23*cos(1.7*t),-82+22*lift);
    c.scale(port?.72:.86,port?1.02:.88);
    const crest=u=>{
      const i=Math.floor(u);
      return lip[i]+(lip[i+1]-lip[i])*(u-i)+4*sin(2*u-t*3);
    };
    c.beginPath();
    c.moveTo(start,941);
    for(let i=0;i<(lip.length-1)*6;i++){
      c.lineTo(start+i*32/6,crest(i/6)+flecks[i][0]*7);
    }
    c.lineTo(start+(lip.length-1)*32,941);
    c.closePath();c.save();c.clip();c.drawImage(plate,0,0);c.restore();
    // Spume blows back from the crest and falls under its own weight.
    c.beginPath();
    for(const [u,v,w,k] of flecks){
      const i=(lip.length-1)*u,p=(t*(1+.47*k)+v)%1;
      const x=start+32*i-53*w*p,y=crest(i)+5-p*(1-p)*(36+180*w*w),r=(1-p)*(.8+3*k);
      c.moveTo(x+r,y);c.arc(x,y,r,0,2*PI);
    }
    c.fillStyle='#ffedd88a';c.fill();c.restore();
  }
  function ripples(c,t,d,sun){
    // Perspective accelerates the whitecaps past the hull. Their positions
    // follow headway, while wind keeps the crests moving during a stall.
    for(const [u,v,w,k] of flecks){
      const p=(v+d*.135+t*.019)%1,z=p*p;
      const x=640+(u-.5)*(720+1720*z)+22*sin(2*t+k*43);
      if(x< -120||x>1400)continue;
      const y=horizon+21+509*z+5*w*sin(t*3+41*u);
      const s=(.16+z)*(.45+w),a=(25+74*k)*s,h=(2+7*p)*s;
      const swell=sin(t*(2+w)+51*k);
      c.fillStyle=abs(x-sun)<82+23*swell?'#ffe0ac88':w>.56?'#b1edf947':'#021a414f';
      c.beginPath();c.moveTo(x-a,y+h);
      c.bezierCurveTo(x-.18*a,y,x-.37*a,y-h*swell,x+a,y);
      c.quadraticCurveTo(x,y+h*(.7-swell),x-a,y+h);c.fill();
    }
  }
  function draw(c,a,g,reduced){
    const t=reduced?0:g.time,drift=reduced?0:(640-g.x)*.04+11*sin(.43*t);
    const light=clear(g),squall=storm(g),sun=356+drift;
    c.save();
    const opacity=c.globalAlpha;
    c.drawImage(a.tide,192,525,1450,317,-42+drift,218,1364,526);
    c.save();c.beginPath();c.moveTo(0,0);
    for(let x=0;x<=1280;x+=10)c.lineTo(x,236+4*sin(x*.043+t)+2*cos(x*.071-t*2));
    c.lineTo(1280,0);c.clip();
    c.drawImage(a.tempest,-87+drift,-231+2*cos(t*1.4),1390,640);c.restore();
    const wash=c.createLinearGradient(0,0,0,720);
    wash.addColorStop(0,'#10163438');
    wash.addColorStop(.23,'#14183526');
    wash.addColorStop(.291,'#ffa27622');
    wash.addColorStop(.326,'#504f70cf');
    wash.addColorStop(.53,'#0e2b50a8');
    wash.addColorStop(1,'#0c163a6f');
    c.fillStyle=wash;c.fillRect(0,0,1280,720);
    c.globalAlpha=opacity*(.8-.54*light);
    ripples(c,t,reduced?0:g.distance,sun);
    c.globalAlpha=opacity*(.68-.57*light);
    breaker(c,a.tempest,t,true);
    breaker(c,a.tempest,t,false);
    if(squall){
      c.globalAlpha=opacity*.28*squall;
      c.fillStyle='#0f163f';c.fillRect(0,0,1280,720);
    }
    c.globalAlpha=opacity*(.23+.51*light-.21*squall);
    const glow=c.createRadialGradient(sun,202,0,sun,202,285+light*390);
    glow.addColorStop(0,'#fff4bc');glow.addColorStop(.36,'#ff9c5085');glow.addColorStop(1,'#ffbc7800');
    c.fillStyle=glow;c.fillRect(0,0,1280,720);
    c.restore();
  }
  function rain(c,a,g,reduced){
    if(reduced||clear(g)===1)return;
    const t=g.time,squall=storm(g),slant=g.wind*.0009;
    c.save();c.globalAlpha*=1-clear(g);
    c.strokeStyle='#d7ecff35';
    for(let layer=0;layer<3;layer++){
      c.lineWidth=.7+layer*.32+squall*.36;c.beginPath();
      for(let i=layer;i<flecks.length;i+=3){
        const [u,v,w,k]=flecks[i],z=.52+.34*layer+.26*w;
        const y=(v*820+t*812*z)%820-50;
        const x=(u*1420+1420-(t*326*z)%1420)%1420-70+(y-360)*slant;
        const h=(8+17*k+14*squall)*z;
        c.moveTo(x,y);c.lineTo(x-h*(.4-slant),y+h);
      }
      c.stroke();
    }
    c.restore();
  }
  globalThis.KazeRenSea={draw,rain};
})();
