// Both crossings use the same boat and red streamer. Dimensions in gate pixels.
(() => {
  'use strict';
  const {sin,cos,PI,exp,abs}=Math;
  const {plate,tint,curve,air,flecks,ease,clamp}=KazeFilm;
  function sky(c,art,zoom=1,x=.5,y=.5){
    c.drawImage(art,1672*(1-zoom)*x,941*(1-zoom)*y,1672*zoom,941*zoom);
  }
  function silk(c,x,y,t,length,width,angle,palette,phase=0){
    // Wind travels down an inextensible edge, then rolls the underside into view.
    c.save();c.translate(x,y);c.rotate(angle);c.lineJoin='round';
    const n=52,ds=length/n;
    let a=0,b=0;
    const top=[],bottom=[];
    for(let i=0;i<=n;i++){
      const u=i/n,phi=u*11-t*5.1+phase;
      const turn=(.35+.24*u)*sin(phi)+.17*cos(1.58*phi)-.09;
      const h=width*(.72+.28*cos(phi-.4))*(1-.82*u**4);
      top.push([a,b-h]);bottom.push([a,b+h]);
      a-=ds*cos(turn);b+=ds*sin(turn);
    }
    function ribbon(offset,fat,pigment){
      c.beginPath();for(let i=0;i<=n;i++)c.lineTo(top[i][0],top[i][1]+offset*(bottom[i][1]-top[i][1]));
      for(let i=n;i>=0;i--)c.lineTo(top[i][0],top[i][1]+(offset+fat)*(bottom[i][1]-top[i][1]));
      c.closePath();c.fillStyle=pigment;c.fill();
    }
    const g=c.createLinearGradient(0,0,-length,0);
    for(let k=0;k<=24;k++)g.addColorStop(k/24,palette[Math.round(1+sin(k*.44-5*t+phase))]);
    ribbon(0,1,g);ribbon(.08,.062,'#ffc96db2');ribbon(.87,.12,'#42101e93');
    c.restore();
  }
  const red=['#761421','#c62516','#ff6434'],indigo=['#0e1021','#24213c','#5e5171'];
  function ship(c,t,x,y,z,roll=0,near=true){
    c.save();c.translate(x,y);c.scale(z,z);c.rotate(roll);c.translate(-644,-1010);
    plate('ship',0,0,1,0);
    silk(c,660,71,t,near?696:449,29,.05,red);
    c.globalCompositeOperation='screen';
    for(const [i,j] of [[252,679],[1168,860],[107,871],[1108,662],[371,947]]){
      const r=82+14*sin(t*5+i);
      tint(i,j,r,r,'#ffa7378c');
    }
    c.restore();
  }
  function clouds(c,t,x,y,z,alpha=.7){
    c.save();c.globalAlpha*=alpha;
    plate('cloud',x,y+16*sin(.79*t+x*.001),z,.034*sin(.17*t),1086,362);
    c.restore();
  }
  function mist(c,t,speed,glint=false){
    c.save();c.globalCompositeOperation='screen';
    for(let i=0;i<118;i++){
      const [a,b,w,k]=flecks[i],z=.12+w;
      const x=(a*1900+19000-speed*z*t)%1900-100;
      const y=(1100*b+sin(t*1.3+6*k)*39+2200-32*t*z)%1100-54;
      const r=z*(glint?4:2);
      c.globalAlpha=(.45+.35*cos(7*k+t*2))*z*.85;
      c.fillStyle=glint?'#ffda82':'#fff6da';
      c.beginPath();c.arc(x,y,r,0,PI*2);c.fill();
      if(glint&&i%5===0)tint(x,y,3*r,3*r,'#ffa844c5');
    }
    c.restore();
  }
  function crane(c,t,x,y,span,yaw,pitch,roll,flap,light=1,weight=0){
    if(weight>0){
      c.save();c.globalAlpha=weight*.76;
      tint(x,y+span*.075,span*.241,span*.041,'#48121e');
      c.restore();
    }
    KazePaper.draw(c,{time:t,x,y,span,yaw,pitch,roll,flap,light});
  }
  // Small tapered strokes for stray strands, thread and eyelashes.
  function lock(c,p,color,w){
    let [x,y,a,b,d,e,u,v]=p,back=[];
    c.beginPath();
    for(let i=0;i<=28;i++){
      const t=i/28,s=1-t,h=.5*w*(1-t*t)*(.88+.12*cos(11*t));
      const xx=x*s*s*s+3*a*s*s*t+3*d*s*t*t+u*t*t*t;
      const yy=y*s*s*s+3*b*s*s*t+3*e*s*t*t+v*t*t*t;
      const dx=(a-x)*s*s+2*(d-a)*s*t+(u-d)*t*t,dy=(b-y)*s*s+2*(e-b)*s*t+(v-e)*t*t;
      const m=h/(Math.hypot(dx,dy)||1);
      c.lineTo(xx+dy*m,yy-dx*m);back.push([xx-dy*m,yy+dx*m]);
    }
    for(let i=28;i>=0;i--)c.lineTo(...back[i]);
    c.fillStyle=color;c.closePath();c.fill();
  }
  function driftHair(c,t,x,y,dx,dy,n){
    for(let i=0;i<n;i++){
      const p=t*2.77+i*2.3,offset=11*i,wind=sin(p)*19;
      const points=[x+14*sin(i*3.63),y+offset,x+dx*.4,y-43+offset+wind+41*cos(3.61*i),x+dx*.64,y+dy+offset-63+wind+34*sin(i*3.72),x+dx+37*sin(p*.87),y+dy+offset+46*cos(p)];
      lock(c,points,'#24171dcc',1.9+(i%3)*1.33);lock(c,points,'#fa995b82',.64);
    }
  }
  function final(c,t,reduced,keys){
    if(reduced){
      for(const [at,f] of keys)if(t<at)return f;
      return keys.at(-1)[1];
    }
    // Match the authored exposures when seeking from the gallery.
    return Math.min(1055,Math.floor(t*24+.0001))/24;
  }
  globalThis.KazeSea={sky,silk,ship,clouds,mist,crane,lock,driftHair,red,indigo,final};
})();
