"use strict";
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const TAU=Math.PI*2;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const col=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
const C={
  cyan:[94,231,255],violet:[167,139,250],lime:[182,243,107],
  magenta:[255,110,199],amber:[255,196,107],red:[255,122,138],
  text:[244,241,232],muted:[168,179,201],faint:[92,106,133]
};
const state={gauge:.28,locality:.55,connection:.1,path:0,flux:.3,groupSmooth:0};
const target={gauge:.28,locality:.55,connection:.1,path:0,flux:.3,group:0};
const reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
let holoAuto=!reduce,holoHold=0,holoResume=0;

const canvases=$$("canvas[data-draw]").map(c=>({c,ctx:c.getContext("2d"),w:0,h:0,dpr:1,vis:false}));
function fit(){
  for(const o of canvases){
    const r=o.c.getBoundingClientRect();
    o.w=Math.max(1,r.width);o.h=Math.max(1,r.height);
    o.dpr=Math.min(2,devicePixelRatio||1);
    o.c.width=Math.round(o.w*o.dpr);o.c.height=Math.round(o.h*o.dpr);
    o.ctx.setTransform(o.dpr,0,0,o.dpr,0,0);
  }
}
addEventListener("resize",fit);

function arrow(ctx,x1,y1,x2,y2,c,w=2.2,a=1,glow=0){
  ctx.save();ctx.globalAlpha=a;ctx.strokeStyle=col(c,1);ctx.fillStyle=col(c,1);
  ctx.lineWidth=w;ctx.lineCap="round";
  if(glow){ctx.shadowColor=col(c,.9);ctx.shadowBlur=glow;}
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  const an=Math.atan2(y2-y1,x2-x1),s=4+w*1.7;
  ctx.beginPath();ctx.moveTo(x2,y2);
  ctx.lineTo(x2-Math.cos(an-.42)*s,y2-Math.sin(an-.42)*s);
  ctx.lineTo(x2-Math.cos(an+.42)*s,y2-Math.sin(an+.42)*s);
  ctx.closePath();ctx.fill();ctx.restore();
}
function dot(ctx,x,y,r,c,a=1,glow=0){
  ctx.save();ctx.globalAlpha=a;ctx.fillStyle=col(c,1);
  if(glow){ctx.shadowColor=col(c,.9);ctx.shadowBlur=glow;}
  ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.restore();
}
function text(ctx,s,x,y,c,a=.8,size=11,align="left",mono=true){
  ctx.save();ctx.globalAlpha=a;ctx.fillStyle=col(c,1);
  ctx.font=`${size}px ${mono?"ui-monospace,Menlo,Consolas,monospace":"ui-sans-serif,system-ui,sans-serif"}`;
  ctx.textAlign=align;ctx.textBaseline="middle";ctx.fillText(s,x,y);ctx.restore();
}
function sphereWire(ctx,w,h,t){
  const scale=Math.min(w,h)*.34,cx=w*.5,cy=h*.52,ay=t*.12,ax=.38;
  const rot=v=>{
    let [x,y,z]=v,c=Math.cos(ay),s=Math.sin(ay);
    let x1=c*x+s*z,z1=-s*x+c*z;
    c=Math.cos(ax);s=Math.sin(ax);
    return [x1,c*y-s*z1,s*y+c*z1];
  };
  const pr=v=>{const q=rot(v);return [cx+q[0]*scale,cy-q[1]*scale,q[2]];};
  for(let lat=-60;lat<=60;lat+=30){
    const y=Math.sin(lat*Math.PI/180),r=Math.cos(lat*Math.PI/180);
    ctx.beginPath();
    for(let i=0;i<=80;i++){
      const a=i/80*TAU;
      const p=pr([Math.cos(a)*r,y,Math.sin(a)*r]);
      if(i===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);
    }
    ctx.strokeStyle=col(C.violet,.10);ctx.lineWidth=1;ctx.stroke();
  }
  for(let lon=0;lon<180;lon+=30){
    const a=lon*Math.PI/180;
    ctx.beginPath();
    for(let i=0;i<=80;i++){
      const b=i/80*TAU;
      const p=pr([Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)]);
      if(i===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);
    }
    ctx.strokeStyle=col(C.violet,.08);ctx.lineWidth=1;ctx.stroke();
  }
  return {rot,pr,scale,cx,cy};
}
const V={
  add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],
  sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
  mul:(a,s)=>[a[0]*s,a[1]*s,a[2]*s],
  dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
  norm:a=>Math.hypot(a[0],a[1],a[2]),
  unit:a=>{const n=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/n,a[1]/n,a[2]/n];}
};
function slerp(a,b,t){
  const d=clamp(V.dot(a,b),-1,1),th=Math.acos(d);
  if(th<1e-6)return a.slice();
  const s=Math.sin(th);
  return V.unit(V.add(V.mul(a,Math.sin((1-t)*th)/s),V.mul(b,Math.sin(t*th)/s)));
}

function drawTitle(ctx,w,h,t){
  ctx.clearRect(0,0,w,h);
  const cols=Math.max(8,Math.round(w/72)),rows=Math.max(6,Math.round(h/72));
  for(let j=1;j<=rows;j++)for(let i=1;i<=cols;i++){
    const x=i*w/(cols+1),y=j*h/(rows+1);
    const a=.55*Math.sin(x*.013+t*.35)+.4*Math.cos(y*.016-t*.22);
    const len=9+6*Math.sin(i*.8+j*.5+t*.35);
    ctx.save();ctx.globalAlpha=.1+.13*Math.abs(Math.sin(a));
    ctx.strokeStyle=col(C.muted,1);ctx.lineWidth=1;ctx.lineCap="round";
    ctx.beginPath();ctx.moveTo(x-Math.cos(a)*len*.5,y-Math.sin(a)*len*.5);ctx.lineTo(x+Math.cos(a)*len*.5,y+Math.sin(a)*len*.5);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-Math.cos(a+Math.PI/2)*len*.5,y-Math.sin(a+Math.PI/2)*len*.5);ctx.lineTo(x+Math.cos(a+Math.PI/2)*len*.5,y+Math.sin(a+Math.PI/2)*len*.5);ctx.stroke();
    ctx.restore();
  }
  const cx=w*.56,cy=h*.5,r=Math.min(w,h)*.2;
  ctx.save();ctx.strokeStyle=col(C.cyan,.12);ctx.lineWidth=1;
  ctx.beginPath();ctx.arc(cx,cy,r,0,TAU);ctx.stroke();
  ctx.setLineDash([3,7]);ctx.strokeStyle=col(C.magenta,.18);
  ctx.beginPath();ctx.arc(cx,cy,r*.72,t*.15,t*.15+TAU);ctx.stroke();ctx.restore();
  const a=.7+.15*Math.sin(t*.4);
  arrow(ctx,cx,cy,cx+Math.cos(a)*r,cy-Math.sin(a)*r,C.cyan,2.8,.95,18);
  arrow(ctx,cx,cy,cx+Math.cos(a+.9)*r*.75,cy-Math.sin(a+.9)*r*.75,C.magenta,1.6,.5,10);
  dot(ctx,cx,cy,4,C.text,.9,8);
}

function drawGauge(ctx,w,h,t){
  ctx.clearRect(0,0,w,h);
  const g=state.gauge,cx=w*.5,cy=h*.52,r=Math.min(w,h)*.27;
  const cols=7,rows=5;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const x=w*(.12+.76*i/(cols-1)),y=h*(.14+.72*j/(rows-1));
    const a=g*TAU+.35*Math.sin(x*.011)+.25*Math.cos(y*.013);
    const l=9+3*Math.sin(i+j+t*.3);
    ctx.save();ctx.globalAlpha=.18+.16*Math.sin(i*.7+j*.5+g*6);
    ctx.strokeStyle=col(C.violet,1);ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(x-Math.cos(a)*l*.5,y-Math.sin(a)*l*.5);ctx.lineTo(x+Math.cos(a)*l*.5,y+Math.sin(a)*l*.5);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-Math.cos(a+Math.PI/2)*l*.5,y-Math.sin(a+Math.PI/2)*l*.5);ctx.lineTo(x+Math.cos(a+Math.PI/2)*l*.5,y+Math.sin(a+Math.PI/2)*l*.5);ctx.stroke();
    ctx.restore();
  }
  ctx.save();ctx.strokeStyle=col(C.cyan,.14);ctx.lineWidth=1;
  ctx.beginPath();ctx.arc(cx,cy,r+18,0,TAU);ctx.stroke();ctx.restore();
  const phys=.7;
  arrow(ctx,cx,cy,cx+Math.cos(phys)*r,cy-Math.sin(phys)*r,C.cyan,3.2,.95,22);
  const coord=phys-g*TAU;
  arrow(ctx,cx,cy,cx+Math.cos(coord)*r*.82,cy-Math.sin(coord)*r*.82,C.magenta,2,.85,14);
  dot(ctx,cx,cy,4,C.text,.9,8);
  text(ctx,"Physik",cx+Math.cos(phys)*r+10,cy-Math.sin(phys)*r,C.cyan,.8,10);
  text(ctx,"Koordinaten",cx+Math.cos(coord)*r*.82+10,cy-Math.sin(coord)*r*.82,C.magenta,.8,10);
}

function drawLocal(ctx,w,h,t){
  ctx.clearRect(0,0,w,h);
  const loc=state.locality,conn=state.connection;
  const y=h*.46,N=9,x0=w*.1,x1=w*.9;
  for(let i=0;i<N;i++){
    const x=x0+(x1-x0)*i/(N-1);
    const ph=loc*(i/(N-1))*TAU;
    const hot=i===0||i===N-1;
    const c=hot?C.cyan:C.muted;
    ctx.save();ctx.globalAlpha=hot?.9:.55;ctx.strokeStyle=col(c,1);ctx.lineWidth=hot?1.6:1;
    ctx.beginPath();ctx.arc(x,y,14,0,TAU);ctx.stroke();ctx.restore();
    arrow(ctx,x,y,x+Math.cos(-ph)*10,y+Math.sin(-ph)*10,c,1.5,hot?.9:.6,hot?8:0);
    dot(ctx,x,y,2.2,c,hot?.9:.55);
  }
  const xA=x0,xB=x1;
  const dphi=loc*TAU,cov=(loc-conn)*TAU;
  const linked=Math.abs(loc-conn)<.035;
  ctx.save();ctx.globalAlpha=linked?.9:.22;ctx.strokeStyle=col(linked?C.lime:C.amber,1);
  ctx.lineWidth=linked?2:1.2;ctx.shadowColor=col(linked?C.lime:C.amber,.8);ctx.shadowBlur=linked?16:0;
  ctx.beginPath();ctx.moveTo(xA,y+30);ctx.lineTo(xB,y+30);ctx.stroke();ctx.restore();
  text(ctx,"A",xA,y+46,C.cyan,.9,11);text(ctx,"B",xB,y+46,C.cyan,.9,11);
  if(linked)text(ctx,"verbunden",(xA+xB)/2,y+46,C.lime,.9,10,"center");
  const bx=w*.28,bw=w*.44,by=h*.68;
  const bars=[{k:"Δφ",v:Math.abs(dphi),c:C.magenta},{k:"Dφ",v:Math.abs(cov),c:linked?C.lime:C.cyan}];
  bars.forEach((b,i)=>{
    const yy=by+i*h*.1;
    text(ctx,b.k,bx-10,yy,C.text,.7,10,"right");
    ctx.save();ctx.fillStyle="rgba(255,255,255,.06)";ctx.beginPath();ctx.roundRect(bx,yy-4,bw,8,4);ctx.fill();ctx.restore();
    ctx.save();ctx.fillStyle=col(b.c,.8);ctx.beginPath();ctx.roundRect(bx,yy-4,bw*clamp(b.v/TAU,0,1),8,4);ctx.fill();ctx.restore();
    text(ctx,b.v.toFixed(2),bx+bw+8,yy,b.c,.9,10);
  });
  text(ctx,linked?"Die Verbindung passt. Der Vergleich ist null.":"Schieb das Eichfeld auf die Lokalität.",bx,h*.87,linked?C.lime:C.muted,.85,9);
}

function drawHolo(ctx,w,h,t){
  ctx.clearRect(0,0,w,h);
  const S=sphereWire(ctx,w,h,t);
  const A=V.unit([0,0,1]);
  const th=1.15;
  const B=V.unit([Math.sin(th),0,Math.cos(th)]);
  const D=V.unit([0,Math.sin(th),Math.cos(th)]);
  const omega=2*Math.atan2(Math.abs(V.dot(A,V.cross(B,D))),1+V.dot(A,B)+V.dot(B,D)+V.dot(D,A));
  const segs=[[A,B],[B,D],[D,A]];
  const u=clamp(state.path,0,1);
  ctx.save();
  for(const [a,b] of segs){
    ctx.beginPath();
    for(let i=0;i<=48;i++){
      const p=S.pr(slerp(a,b,i/48));
      if(i===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);
    }
    ctx.strokeStyle=col(C.amber,.55);ctx.lineWidth=1.6;ctx.shadowColor=col(C.amber,.5);ctx.shadowBlur=12;ctx.stroke();
  }
  ctx.restore();
  const seg=Math.min(2,Math.floor(u*3)),lt=u*3-seg;
  const cur=slerp(segs[seg][0],segs[seg][1],lt);
  const pp=S.pr(cur);
  let up=[0,1,0];
  if(Math.abs(V.dot(up,cur))>.94)up=[1,0,0];
  const e1=V.unit(V.cross(up,cur)),e2=V.cross(cur,e1);
  const va=-.55+omega*u;
  const vv=V.add(V.mul(e1,Math.cos(va)),V.mul(e2,Math.sin(va)));
  const tip=S.pr(V.add(cur,V.mul(vv,.42)));
  dot(ctx,pp[0],pp[1],5,C.text,.9,10);
  arrow(ctx,pp[0],pp[1],tip[0],tip[1],C.cyan,2.8,.95,18);
  const p0=S.pr(A);
  const v0=V.add(V.mul(e1,Math.cos(-.55)),V.mul(e2,Math.sin(-.55)));
  const t0=S.pr(V.add(A,V.mul(v0,.42)));
  ctx.save();ctx.setLineDash([4,5]);ctx.strokeStyle=col(C.muted,.6);ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(p0[0],p0[1]);ctx.lineTo(t0[0],t0[1]);ctx.stroke();ctx.restore();
  if(u>.985){
    const vf=V.add(V.mul(e1,Math.cos(-.55+omega)),V.mul(e2,Math.sin(-.55+omega)));
    const tf=S.pr(V.add(A,V.mul(vf,.42)));
    arrow(ctx,p0[0],p0[1],tf[0],tf[1],C.lime,2.6,.95,18);
  }
  text(ctx,"Holonomie",w*.73,h*.28,C.text,.75,10);
  text(ctx,(omega*u).toFixed(2)+" rad",w*.73,h*.36,C.amber,.95,20);
  text(ctx,"eingeschlossene Krümmung",w*.73,h*.43,C.muted,.7,9);
  text(ctx,u>.985?"Der Vektor ist nicht zurück.":"Einmal um das Dreieck.",w*.73,h*.5,C.cyan,.8,9);
}

function drawAharonov(ctx,w,h,t){
  ctx.clearRect(0,0,w,h);
  const cx=w*.28,cy=h*.5,r=Math.min(w,h)*.26;
  ctx.save();ctx.fillStyle=col(C.violet,.05);ctx.beginPath();ctx.arc(cx,cy,r*.52,0,TAU);ctx.fill();
  ctx.strokeStyle=col(C.violet,.55);ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(cx,cy,r*.52,0,TAU);ctx.stroke();ctx.restore();
  for(let i=1;i<=3;i++){
    ctx.save();ctx.strokeStyle=col(C.violet,.12);ctx.lineWidth=1;ctx.beginPath();ctx.arc(cx,cy,r*.52*i*.55,0,TAU);ctx.stroke();ctx.restore();
  }
  text(ctx,"Solenoid",cx,cy+r*.52+18,C.violet,.75,9,"center");
  const arc=(rr,up,c)=>{
    ctx.save();ctx.strokeStyle=col(c,.8);ctx.lineWidth=2;ctx.shadowColor=col(c,.6);ctx.shadowBlur=10;
    ctx.beginPath();ctx.ellipse(cx,cy,rr,rr*.55,0,up?Math.PI:0,up?TAU:Math.PI);ctx.stroke();ctx.restore();
  };
  arc(r,true,C.cyan);arc(r,false,C.magenta);
  const aa=Math.PI+t*1.6;
  dot(ctx,cx+Math.cos(aa)*r,cy+Math.sin(aa)*r*.55,4,C.cyan,.95,10);
  const ab=Math.PI-t*1.6;
  dot(ctx,cx+Math.cos(ab)*r,cy+Math.sin(ab)*r*.55,4,C.magenta,.95,10);
  text(ctx,"zwei Wege",cx,cy-r-14,C.muted,.7,9,"center");
  const sx=w*.55,sw=w*.38,sy=h*.2,sh=h*.6;
  ctx.save();ctx.strokeStyle="rgba(255,255,255,.1)";ctx.lineWidth=1;ctx.strokeRect(sx,sy,sw,sh);ctx.restore();
  for(let x=0;x<=sw;x+=2.5){
    const v=.5+.5*Math.cos(x*.09+state.flux*TAU);
    ctx.save();ctx.globalAlpha=.06+.5*v;ctx.strokeStyle=col(C.cyan,1);ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(sx+x,sy);ctx.lineTo(sx+x,sy+sh);ctx.stroke();ctx.restore();
  }
  text(ctx,"Interferenzmuster",sx+sw/2,sy-14,C.muted,.8,9,"center");
  text(ctx,"Fluss "+state.flux.toFixed(2),sx,sy+sh+18,C.amber,.9,10);
  text(ctx,"Phase "+((state.flux*TAU).toFixed(2))+" rad",sx,sy+sh+34,C.cyan,.75,9);
}

function drawGroups(ctx,w,h,t){
  ctx.clearRect(0,0,w,h);
  const g=state.groupSmooth,cx=w*.5,cy=h*.46,r=Math.min(w,h)*.25;
  for(let i=0;i<3;i++){
    const a=clamp(1-Math.abs(g-i),0,1);
    if(a<.01)continue;
    ctx.save();ctx.globalAlpha=a;
    if(i===0){
      ctx.strokeStyle=col(C.cyan,.45);ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(cx,cy,r,0,TAU);ctx.stroke();
      const an=t*.7;
      dot(ctx,cx+Math.cos(an)*r,cy-Math.sin(an)*r,7,C.cyan,.95,14);
      arrow(ctx,cx,cy,cx+Math.cos(an)*r,cy-Math.sin(an)*r,C.cyan,1.8,.35);
      text(ctx,"U(1)",cx,cy+r+30,C.cyan,.95,20,"center",false);
      text(ctx,"Kreis · eine Phase",cx,cy+r+54,C.muted,.75,9,"center");
    }else if(i===1){
      for(let lat=-60;lat<=60;lat+=30){
        const yy=Math.sin(lat*Math.PI/180),rr=Math.cos(lat*Math.PI/180);
        ctx.strokeStyle=col(C.violet,.2);ctx.lineWidth=1;
        ctx.beginPath();ctx.ellipse(cx,cy,r*rr,r*Math.abs(yy)*.5,0,0,TAU);ctx.stroke();
      }
      ctx.strokeStyle=col(C.violet,.35);ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(cx,cy,r,0,TAU);ctx.stroke();
      const an=t*.6;
      arrow(ctx,cx,cy,cx+Math.cos(an)*r*.8,cy-Math.sin(an)*r*.8,C.violet,2.2,.9,12);
      text(ctx,"SU(2)",cx,cy+r+30,C.violet,.95,20,"center",false);
      text(ctx,"Sphäre · drei Bosonen",cx,cy+r+54,C.muted,.75,9,"center");
    }else{
      const pts=[-Math.PI/2,Math.PI/6,Math.PI*5/6].map(an=>({x:cx+Math.cos(an)*r,y:cy+Math.sin(an)*r}));
      const cs=[C.cyan,C.magenta,C.lime];
      for(let k=0;k<3;k++){
        const p=pts[k],q=pts[(k+1)%3];
        ctx.strokeStyle=col(cs[k],.55);ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
      }
      pts.forEach((p,k)=>dot(ctx,p.x,p.y,9,cs[k],.95,12));
      text(ctx,"SU(3)",cx,cy+r+30,C.lime,.95,20,"center",false);
      text(ctx,"Farbe · acht Gluonen",cx,cy+r+54,C.muted,.75,9,"center");
    }
    ctx.restore();
  }
  text(ctx,"Die Gruppe sagt, welche lokale Symmetrie erlaubt ist.",w*.5,h*.92,C.muted,.75,9,"center");
}

function drawWhy(ctx,w,h,t){
  ctx.clearRect(0,0,w,h);
  const labels=["global","lokal","Verbindung","Krümmung","Kraft"];
  const subs=["überall gleich","darf variieren","vergleicht","dreht","wirkt"];
  const cols=[C.cyan,C.cyan,C.amber,C.magenta,C.lime];
  const x0=w*.1,x1=w*.9,y=h*.46;
  const pos=labels.map((_,i)=>({x:x0+(x1-x0)*i/(labels.length-1),y}));
  ctx.save();ctx.strokeStyle=col(C.muted,.22);ctx.lineWidth=1.2;
  ctx.beginPath();ctx.moveTo(pos[0].x,pos[0].y);ctx.lineTo(pos[4].x,pos[4].y);ctx.stroke();ctx.restore();
  pos.forEach((p,i)=>{
    ctx.save();ctx.strokeStyle=col(cols[i],.65);ctx.lineWidth=1.5;ctx.shadowColor=col(cols[i],.5);ctx.shadowBlur=12;
    ctx.beginPath();ctx.arc(p.x,p.y,8,0,TAU);ctx.stroke();ctx.restore();
    dot(ctx,p.x,p.y,3,cols[i],.95,8);
    text(ctx,labels[i],p.x,p.y-24,C.text,.9,10,"center");
    text(ctx,subs[i],p.x,p.y+24,C.muted,.7,9,"center");
  });
  const u=(t*.1)%1,seg=Math.min(3,Math.floor(u*4)),lt=u*4-seg;
  const px=lerp(pos[seg].x,pos[seg+1].x,lt),py=lerp(pos[seg].y,pos[seg+1].y,lt);
  dot(ctx,px,py,4,C.text,.95,14);
  text(ctx,"Die Kette ist die Theorie.",w*.5,h*.84,C.muted,.7,9,"center");
}

const DRAWS={title:drawTitle,gauge:drawGauge,local:drawLocal,holo:drawHolo,aharonov:drawAharonov,groups:drawGroups,why:drawWhy};

let last=performance.now();
function loop(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  const t=now/1000;
  state.gauge=lerp(state.gauge,target.gauge,.09);
  state.locality=lerp(state.locality,target.locality,.09);
  state.connection=lerp(state.connection,target.connection,.09);
  state.flux=lerp(state.flux,target.flux,.09);
  state.groupSmooth=lerp(state.groupSmooth,target.group,.08);
  if(!holoAuto&&holoResume>0){
    holoResume-=dt;
    if(holoResume<=0)holoAuto=true;
  }
  if(holoAuto&&!reduce){
    target.path+=dt*.085;
    if(target.path>=1){target.path=1;holoHold+=dt;if(holoHold>1.4){target.path=0;holoHold=0;}}
    else holoHold=0;
    const pi=$('input[data-ctl="path"]'),po=$('[data-val="path"]');
    if(pi)pi.value=target.path;
    if(po)po.textContent=fmt(target.path);
  }
  state.path=lerp(state.path,target.path,.14);
  if(Math.abs(state.path-target.path)<.001)state.path=target.path;
  for(const o of canvases){
    const r=o.c.getBoundingClientRect();
    o.vis=r.bottom>-80&&r.top<innerHeight+80;
    if(!o.vis)continue;
    const fn=DRAWS[o.c.dataset.draw];
    if(fn)fn(o.ctx,o.w,o.h,t);
  }
  requestAnimationFrame(loop);
}

const scenes=$$(".scene");
const dots=$$(".dots button");
const pbar=$("#pbar span");
let current=0;
const io=new IntersectionObserver(es=>{
  for(const e of es){
    if(e.isIntersecting&&e.intersectionRatio>.35){
      e.target.classList.add("active");
      current=+e.target.dataset.scene;
      dots.forEach((d,i)=>d.classList.toggle("on",i===current));
    }else if(e.intersectionRatio<.15){
      e.target.classList.remove("active");
    }
  }
},{threshold:[0,.15,.35,.6,.9]});
scenes.forEach(s=>io.observe(s));
let scrollAnim=0;
function goTo(i){
  const el=scenes[clamp(i,0,scenes.length-1)];
  const doc=document.documentElement;
  const start=doc.scrollTop;
  const end=el.offsetTop;
  if(reduce){doc.scrollTop=end;return;}
  cancelAnimationFrame(scrollAnim);
  const t0=performance.now(),dur=850;
  const step=now=>{
    const t=clamp((now-t0)/dur,0,1);
    const e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
    doc.scrollTop=lerp(start,end,e);
    if(t<1)scrollAnim=requestAnimationFrame(step);
    else doc.scrollTop=end;
  };
  scrollAnim=requestAnimationFrame(step);
}
dots.forEach((d,i)=>d.addEventListener("click",()=>goTo(i)));
$$('a[href^="#"]').forEach(a=>a.addEventListener("click",e=>{
  const id=a.getAttribute("href").slice(1);
  const i=scenes.findIndex(s=>s.id===id);
  if(i>=0){e.preventDefault();goTo(i);}
}));
addEventListener("scroll",()=>{
  const max=document.documentElement.scrollHeight-innerHeight;
  pbar.style.width=(max>0?clamp(scrollY/max,0,1):0)*100+"%";
},{passive:true});
addEventListener("keydown",e=>{
  if(e.target.matches("input,button,textarea,select"))return;
  if(["ArrowDown","ArrowRight","PageDown"," "].includes(e.key)){e.preventDefault();goTo(current+1);}
  else if(["ArrowUp","ArrowLeft","PageUp"].includes(e.key)){e.preventDefault();goTo(current-1);}
  else if(e.key==="Home"){e.preventDefault();goTo(0);}
  else if(e.key==="End"){e.preventDefault();goTo(scenes.length-1);}
});

const fmt=v=>String(v.toFixed(2)).replace(".",",");
$$("input[data-ctl]").forEach(inp=>{
  const k=inp.dataset.ctl;
  const out=$(`[data-val="${k}"]`);
  const upd=()=>{target[k]=parseFloat(inp.value);if(out)out.textContent=fmt(target[k]);};
  inp.addEventListener("input",()=>{upd();if(k==="path"){holoAuto=false;holoResume=3;}});
  upd();
});
$$("[data-group]").forEach(b=>b.addEventListener("click",()=>{
  target.group=+b.dataset.group;
  $$("[data-group]").forEach(x=>x.classList.toggle("on",x===b));
  const out=$('[data-val="group"]');
  if(out)out.textContent=["U(1)","SU(2)","SU(3)"][target.group];
}));

fit();
scenes[0].classList.add("active");
dots[0].classList.add("on");
requestAnimationFrame(loop);
