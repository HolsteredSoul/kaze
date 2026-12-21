// On the pier. The camera, both bodies and the little pendant move on separate arcs.
(() => {
  'use strict';
  const {sin,cos,exp,PI,max}=Math;
  const {camera,tint,air,drift,ease,lerp}=KazeFilm;
  const {lock}=KazeSea;
  const pulse=(t,at,width)=>exp(-(((t-at)/width)**2));
  const coat='M397 973 Q479 875 541 827 Q585 784 624 766 C708 727 770 722 835 703 L920 672 L948 661 Q970 643 977 608 Q983 591 1014 568 L1034 552 C1048 512 1063 461 1051 393 Q1049 352 1024 335 L997 325 Q1007 292 980 250 L958 205 L944 174 L941 132 Q934 120 936 103 L941 82 L947 21 L936 -24 L1760 -24 L1760 973 Z';
  let outline;
  function disk(c,x,y,r,col){
    c.beginPath();c.arc(x,y,r,0,PI*2);c.fillStyle=col;c.fill();
  }
  function arc(p,u){
    const v=1-u;
    return [0,1].map(i=>p[i]*v*v*v+3*p[i+2]*v*v*u+3*p[i+4]*v*u*u+p[i+6]*u*u*u);
  }
  function ribbon(c,p,q,col){
    c.beginPath();c.moveTo(p[0],p[1]);c.bezierCurveTo(...p.slice(2));
    c.lineTo(q[6],q[7]);c.bezierCurveTo(q[4],q[5],q[2],q[3],q[0],q[1]);
    c.closePath();c.fillStyle=col;c.fill();
  }
  // In local lid coordinates the two corners are fixed on the tilted cheek.
  // Hand the closed lash line back to the original brushwork at contact.
  function lid(c,t,far){
    const open=(.72+.066*pulse(t,.39,.21))*(1-ease(t,.7+(far?.025:0),1.39));
    if(open<.001)return;
    c.save();
    if(far){c.translate(951,555);c.rotate(.594);c.scale(.52,.546)}
    else {c.translate(820,467);c.rotate(.512)}
    c.globalAlpha*=ease(open,0,.21);
    const low=[0,0,21,7,65,11,93,2];
    const line=[0,0,24,8-34*open,67,10-33*open,93,2];
    const skin=c.createLinearGradient(0,-15,4,23);
    skin.addColorStop(0,far?'#ad5c29':'#fcad64');
    skin.addColorStop(.80,far?'#8f461e':'#e98a4b');
    skin.addColorStop(1,far?'#8c421d':'#eb884000');
    const corner=far?76:105;
    ribbon(c,[-1,-2,10,-7,corner-29,-7,corner,-4],[-1,0,26,31,corner-16,27,corner,6],skin);
    c.save();
    const white=c.createLinearGradient(0,-8,0,10);
    white.addColorStop(0,far?'#ad6938':'#d69461');
    white.addColorStop(1,far?'#da975a':'#ffdaa6');
    ribbon(c,line,low,white);c.clip();
    const gaze=lerp(53,59,ease(t,.23,.39));
    disk(c,gaze,-.5,17.7,'#371808');
    disk(c,gaze,-.5,15.2,'#844014');
    disk(c,gaze,1,11.7,'#a3622a');
    disk(c,gaze,-3,12.2,'#170e09');
    disk(c,gaze-8,-3,2.31,'#fff9cf');
    disk(c,gaze-5,.5,1,'#fff7d5');
    disk(c,gaze+8,5,1.4,'#ffd977');
    c.restore();
    lock(c,[3,2,28,8,69,13,94,2],'#893d20',2.5);
    lock(c,[15,5.7,38,10,52,12,68,7.9],'#ffd992',1.12);
    for(let i=0;i<7;i++){
      const [x,y]=arc(low,.16+.092*i);
      lock(c,[x,y,x,y+1,x+2,y+2,x+1+sin(3*i),y+3+sin(5*i)],'#4f1c16a8',1.26);
    }
    const thick=[1,1,26,line[3]+6,66,line[5]+7,95,2];
    ribbon(c,line,thick,'#160d0a');
    lock(c,[4,-6,25,line[3]-7,71,line[5]-5,91,-3],'#883615b8',1.35);
    for(let i=0;i<17;i++){
      const u=.09+i*.053,[x,y]=arc(line,u);
      const h=(i%4===1?10:7)-11*open,xf=18*(u-.46);
      lock(c,[x,y+1,x+xf*.4,y+h,x+.83*xf,y+h+2,x+xf,y+h-.6],'#210e0a',2.86);
    }
    for(let i=0;i<3;i++){
      const [x,y]=arc(line,.79+i*.056);
      lock(c,[x,y+1,x+10,y+5,x+20,y+2,x+21,y-2-i*3],'#140b09',4-i*.7);
    }
    c.restore();
  }

  function jewel(c,t){
    const decay=exp(-max(0,t-.65)*1.55);
    const a=.35+.074*sin(3.21*t)+.149*decay*sin(t*5.7-2.2);
    c.save();c.translate(625,251);c.rotate(a);
    lock(c,[0,0,2,39,-2,78,1,129],'#38150d',2.6);
    lock(c,[0,0,2,39,-2,78,1,129],'#ffa81d',1.46);
    for(let j=1;j<16;j++){
      const [x,y]=arc([0,0,2,39,-2,78,1,129],j/16);
      disk(c,x,y,1.8,'#893708');disk(c,x-.67,y-.7,1.06,'#ffe897');
    }
    c.translate(1,130);c.scale(.82,1.14);
    const gold=c.createRadialGradient(-3,-4,.4,0,0,9);
    ['#ffffd4','#ffca40','#893109','#f6a322','#441403'].forEach((k,i)=>gold.addColorStop(i/4,k));
    disk(c,0,0,8.2,gold);disk(c,2,3,1.65,'#fff7d7');
    c.restore();
    c.save();c.globalCompositeOperation='screen';
    for(const [i,j,k] of [[631,201,1.94],[653,224,2.32],[682,212,2.68],[523,349,3.74],[577,357,4.35]]){
      const q=pulse(t,k,.22);
      if(q<.005)continue;
      c.globalAlpha=.88*q;tint(i,j,27,27,'#ffaf23');
      tint(i,j,18,2,'#fffad4');tint(i,j,1.6,13,'#fff8c5');
    }
    c.restore();
  }
  function hair(c,p,w,glow=false){
    lock(c,p,glow?'#943611af':'#190f10c2',w);
    const g=c.createLinearGradient(p[0],p[1],p[6],p[7]);
    g.addColorStop(0,'#95401800');g.addColorStop(.41,glow?'#ffec8e':'#c0552750');
    g.addColorStop(.49,'#ce5a1a33');g.addColorStop(.6,glow?'#ffc648':'#983d1b70');
    g.addColorStop(1,'#84431600');
    lock(c,p,g,w*.24);
  }
  function kaze(c,t){
    const a=sin(2.25*t),b=sin(3.1*t+.9),d=cos(2.93*t);
    for(let i=0;i<5;i++){
      const h=23*i,r=sin(t*2.81+i*.42);
      hair(c,[519+23*i,108+h,426-18*i,14+h+34*r,315+35*r,164+h,167+47*d,227+h+66*r],2.4+i*.4,i<2);
      hair(c,[379-7*i,336+h,217,465+h+47*r,137,455+h+45*b,21+15*b,562+h+40*r],3.6+i*.92,i===1);
    }
    // Fine locks crossing the temple and the lit outer sweep of the ponytail.
    hair(c,[827,302,752,370,771,426,664,458+7*b],3.6);
    hair(c,[755,420,706,491,781+9*d,565,708+12*a,620+5*b],3.5);
    hair(c,[651,475,586,535,576+18*d,565,617+13*a,580],1.8);
    hair(c,[454,94,339,96+31*b,246,258,126+38*a,296+34*b],2.5,true);
    const p=[590,230,477,275+7*d,429,500+19*b,208,437+41*a];
    const q=[584,235,464,289+7*d,437,518+19*b,208,437+41*a];
    const silk=c.createLinearGradient(580,220,210,451);
    for(const [i,color] of ['#650907','#ac1711','#75101b','#d01308','#991014','#f54909','#760601'].entries())silk.addColorStop(i/6,color);
    ribbon(c,p,q,silk);
    lock(c,p,'#fb6827a0',1.75);lock(c,q,'#5f0b0b',1.54);
    for(let j=2;j<36;j++){
      const [x,y]=arc(p,j/36),[u,v]=arc(q,(j-.68)/36);
      const len=.53+.36*sin(23*j);
      lock(c,[x,y,x+1,y+1,u+1,v-4,x+(u-x)*len,y+(v-y)*len],'#ffb347d9',1.61+.78*cos(5*j));
    }
    jewel(c,t);
    lid(c,t,true);lid(c,t,false);
    // A thin wet highlight catches the western light, then falls into shadow.
    c.save();c.globalCompositeOperation='screen';
    c.globalAlpha=.64*pulse(t,1.86,.51);
    lock(c,[846,493,854,500,866,505,877,512],'#ffc662',1.42);
    tint(855,500,3,2,'#ffdf95');c.restore();
  }
  function ren(c,t){
    const w=sin(3.06*t),r=cos(2.8*t-.5);
    for(let i=0;i<4;i++){
      const q=sin(2.61*t+i*.95),h=i*19;
      hair(c,[1244+71*i,46+h,1380,36+h+42*q,1514,201+h,1597+9*w,98+h+37*q],4+.68*i);
      hair(c,[1156+16*i,245+h,1242,259+h+18*q,1232,318+h,1365+11*w,275+h+31*q],2.8+.36*i);
    }
    hair(c,[1065,296,1123,339,1074+4*w,381,1105+6*r,404+6*w],2.4);
    hair(c,[1014,324,1053,317,1076,375,1041+2*w,416+7*r],3.6);
    const p=[1389,247,1450,263,1483+11*w,449,1661,441+38*r];
    const q=[1382,251,1464,281,1473+11*w,482,1661,441+38*r];
    ribbon(c,p,q,'#161533af');
    lock(c,p,'#c7907970',1.6);lock(c,q,'#090714aa',2);
  }
  function draw(c,art,t){
    const lean=ease(t,.12,1.86),release=ease(t,2.02,3.76);
    const inhale=pulse(t,1.81,.9),after=pulse(t,4.95,.84);
    const closer=ease(t,.04,4.91);
    camera(824+36*closer,466+39*closer,1.184+.232*closer,.008*sin(t*.99));
    const paper=art.embrace;
    // She lowers her cheek as the fabric rises. Both settle on the exhale.
    c.save();
    c.translate(745+8*lean-3*release,518+15*lean-4*release-2*after);
    c.rotate(.023*lean-.009*release);c.translate(-745,-518);
    c.drawImage(paper,0,0);
    kaze(c,t);
    c.restore();
    c.save();
    c.translate(1110-4*lean+2*release,610-8*inhale+2*release-3*after);
    c.rotate(-.012*lean+.006*release);c.translate(-1110,-610);
    if(!outline)outline=new Path2D(coat);
    c.save();c.clip(outline);c.drawImage(paper,0,0);c.restore();
    ren(c,t);c.restore();
    c.save();c.globalCompositeOperation='screen';
    c.globalAlpha=.19+.23*pulse(t,3.56,1.48);
    tint(271,138,671,559,'#ff9b27');tint(477,196,234,339,'#ff942085');
    c.restore();
    air(t+17,.64);
    drift(t,[[766,-174,-197,212,19,3,0],[303,-326,-66,147,9,5,0],
      [2144,-309,-135,164,23,14,0],[1414,-1047,-341,231,16,4,0]]);
    c.restore();
  }
  globalThis.KazeEmbrace={draw};
})();
