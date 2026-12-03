(function(){
"use strict";

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const PALETTE = ["#5ee7ff","#a78bfa","#ff6ec7","#b6f36b","#ffc46b","#6ff0b0","#ff7a8a"];

const R = {
  clamp:(x,a,b)=>Math.min(b,Math.max(a,x)),
  lerp:(a,b,t)=>a+(b-a)*t,
  ease:t=>t*t*(3-2*t),
  smooth:(a,b,x)=>{const t=R.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);},
  rand:seed=>{
    let a=seed|0;
    return function(){
      a=a+0x6D2B79F5|0;
      let t=Math.imul(a^a>>>15,1|a);
      t=t+Math.imul(t^t>>>7,61|t)^t;
      return ((t^t>>>14)>>>0)/4294967296;
    };
  },
  pick:(r,arr)=>arr[Math.floor(r()*arr.length)],
  rgba:(hex,a)=>{
    const h=hex.replace("#","");
    const n=parseInt(h.length===3?h.split("").map(c=>c+c).join(""):h,16);
    return "rgba("+((n>>16)&255)+","+((n>>8)&255)+","+(n&255)+","+a+")";
  },
  isLight:()=>document.documentElement.classList.contains("light")
};

function fmt(x,d=2){return Number(x).toFixed(d).replace(".",",");}
function pct(x,d=0){return (x*100).toFixed(d).replace(".",",")+" %";}

class Stage{
  constructor(canvas){
    this.c=canvas;
    this.g=canvas.getContext("2d");
    this.w=1;this.h=1;this.dpr=1;
    this.resize();
    if(window.ResizeObserver){
      this.ro=new ResizeObserver(()=>this.resize());
      this.ro.observe(canvas.parentElement||canvas);
    }
  }
  resize(){
    const r=this.c.getBoundingClientRect();
    const d=Math.min(2,window.devicePixelRatio||1);
    const w=Math.max(300,r.width||600);
    const h=Math.max(220,r.height||400);
    this.c.width=Math.round(w*d);
    this.c.height=Math.round(h*d);
    this.g.setTransform(d,0,0,d,0,0);
    this.w=w;this.h=h;this.dpr=d;
  }
  clear(){
    this.g.clearRect(0,0,this.w,this.h);
  }
  dot(x,y,r,color,a=1){
    const g=this.g;
    g.globalAlpha=a;
    g.fillStyle=color;
    g.beginPath();
    g.arc(x,y,Math.max(.5,r),0,6.2832);
    g.fill();
    g.globalAlpha=1;
  }
  line(x1,y1,x2,y2,color,width=1,a=1){
    const g=this.g;
    g.globalAlpha=a;
    g.strokeStyle=color;
    g.lineWidth=width;
    g.beginPath();
    g.moveTo(x1,y1);
    g.lineTo(x2,y2);
    g.stroke();
    g.globalAlpha=1;
  }
  glow(x,y,r,color,a=1){
    const g=this.g;
    const q=g.createRadialGradient(x,y,0,x,y,r);
    q.addColorStop(0,R.rgba(color,Math.min(1,a)));
    q.addColorStop(1,R.rgba(color,0));
    g.fillStyle=q;
    g.fillRect(x-r,y-r,r*2,r*2);
  }
  text(txt,x,y,color,size=11,align="left",a=1){
    const g=this.g;
    g.globalAlpha=a;
    g.fillStyle=color;
    g.font=size+"px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace";
    g.textAlign=align;
    g.textBaseline="middle";
    g.fillText(txt,x,y);
    g.globalAlpha=1;
  }
  arrow(x1,y1,x2,y2,color,width=1.5,a=1){
    const g=this.g;
    const ang=Math.atan2(y2-y1,x2-x1);
    const head=Math.min(9,Math.hypot(x2-x1,y2-y1)*0.35);
    this.line(x1,y1,x2,y2,color,width,a);
    g.globalAlpha=a;
    g.fillStyle=color;
    g.beginPath();
    g.moveTo(x2,y2);
    g.lineTo(x2-head*Math.cos(ang-.45),y2-head*Math.sin(ang-.45));
    g.lineTo(x2-head*Math.cos(ang+.45),y2-head*Math.sin(ang+.45));
    g.closePath();
    g.fill();
    g.globalAlpha=1;
  }
  roundRect(x,y,w,h,rad,fill,stroke){
    const g=this.g;
    g.beginPath();
    g.moveTo(x+rad,y);
    g.arcTo(x+w,y,x+w,y+h,rad);
    g.arcTo(x+w,y+h,x,y+h,rad);
    g.arcTo(x,y+h,x,y,rad);
    g.arcTo(x,y,x+w,y,rad);
    g.closePath();
    if(fill){g.fillStyle=fill;g.fill();}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=1;g.stroke();}
  }
}

function mapper(stage,pad=0.1){
  const s=Math.min(stage.w,stage.h);
  const S=s*(0.5-pad);
  return {
    cx:stage.w/2, cy:stage.h/2, S,
    x:x=>stage.w/2+x*S,
    y:y=>stage.h/2-y*S
  };
}

function ctlNum(root,name,def){
  const el=root.querySelector('[data-ctl="'+name+'"]');
  return el?parseFloat(el.value):def;
}
function ctlSeg(root,name,def){
  const el=root.querySelector('[data-seg="'+name+'"].on');
  return el?el.dataset.val:def;
}

function bind(root,lab,refresh){
  const outputs=root.querySelectorAll("output[data-for]");
  function sync(){
    root.querySelectorAll('[data-ctl]').forEach(el=>{
      outputs.forEach(o=>{
        if(o.dataset.for===el.dataset.ctl){
          const suffix=el.dataset.suffix||"";
          o.textContent=(el.dataset.prefix||"")+el.value+suffix;
        }
      });
    });
  }
  root.querySelectorAll('[data-ctl]').forEach(el=>{
    el.addEventListener("input",()=>{
      sync();
      lab.onControl?.(el.dataset.ctl,el.value);
      lab.draw(0);
      refresh();
    });
  });
  root.querySelectorAll('[data-seg]').forEach(btn=>{
    btn.addEventListener("click",()=>{
      const g=btn.dataset.seg;
      root.querySelectorAll('[data-seg="'+g+'"]').forEach(b=>b.classList.toggle("on",b===btn));
      lab.onControl?.(g,btn.dataset.val);
      lab.draw(0);
      refresh();
    });
  });
  root.querySelectorAll("[data-action]").forEach(btn=>{
    btn.addEventListener("click",()=>{
      lab.action?.(btn.dataset.action);
      lab.draw(0);
      refresh();
    });
  });
  sync();
}

function startLabs(){
  document.querySelectorAll("canvas[data-demo]").forEach(canvas=>{
    const name=canvas.dataset.demo;
    if(name==="aurora"){initAurora(canvas);return;}
    const factory=LABS[name];
    if(!factory) return;
    const root=canvas.closest(".lab")||document.body;
    const readout=root.querySelector("[data-readout]");
    const stage=new Stage(canvas);
    const lab=factory(stage,root);
    const refresh=()=>{ if(readout&&lab.readout) readout.innerHTML=lab.readout(); };
    bind(root,lab,refresh);
    refresh();
    if(reduced){ lab.draw(0); return; }
    let t0=performance.now();
    function loop(now){
      if(!document.hidden&&canvas.offsetParent!==null){
        lab.draw((now-t0)/1000);
      }
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  });
}

function initAurora(canvas){
  const stage=new Stage(canvas);
  const r=R.rand(19);
  const stars=Array.from({length:70},()=>({x:r(),y:r(),s:r()*1.4+.2,p:r()*6.28}));
  function draw(t){
    stage.clear();
    const light=R.isLight();
    const base=light?0.16:0.3;
    stage.g.globalCompositeOperation="lighter";
    const blobs=[
      {x:.18+.1*Math.sin(t*.13),y:.28+.08*Math.cos(t*.17),r:.5,c:PALETTE[0]},
      {x:.82+.08*Math.cos(t*.11),y:.22+.09*Math.sin(t*.15),r:.55,c:PALETTE[1]},
      {x:.58+.12*Math.sin(t*.09),y:.82+.07*Math.sin(t*.12),r:.6,c:PALETTE[2]},
      {x:.35+.09*Math.cos(t*.14),y:.72+.1*Math.cos(t*.1),r:.42,c:PALETTE[3]}
    ];
    blobs.forEach((b,i)=>{
      const x=b.x*stage.w,y=b.y*stage.h,rad=b.r*Math.min(stage.w,stage.h);
      stage.glow(x,y,rad,b.c,base*(.7+.3*Math.sin(t*.7+i)));
    });
    stage.g.globalCompositeOperation="source-over";
    stars.forEach(s=>{
      const a=(light?.18:.5)*(.55+.45*Math.sin(t*.8+s.p));
      stage.dot(s.x*stage.w,s.y*stage.h,s.s,light?"#3a4a66":"#dfe8ff",a);
    });
  }
  if(reduced){draw(0);return;}
  let t0=performance.now();
  function loop(now){
    if(!document.hidden&&canvas.offsetParent!==null) draw((now-t0)/1000);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

/* ---------------------------------------------------------------- topology */
function initTopology(stage,root){
  let seed=7, mode="rings", pts=[];
  function build(){
    const r=R.rand(seed);
    pts=[];
    if(mode==="rings"){
      for(let i=0;i<84;i++){
        const a=r()*Math.PI*2;
        pts.push({x:Math.cos(a)*.40+r()*.018,y:Math.sin(a)*.40+r()*.018,c:0,a});
        const b=r()*Math.PI*2;
        pts.push({x:Math.cos(b)*.80+r()*.018,y:Math.sin(b)*.80+r()*.018,c:1,a:b});
      }
    }else if(mode==="blobs"){
      for(let i=0;i<84;i++){
        pts.push({x:-.42+(r()-.5)*.50,y:(r()-.5)*.50,c:0,a:r()*6.28});
        pts.push({x:.42+(r()-.5)*.50,y:(r()-.5)*.50,c:1,a:r()*6.28});
      }
    }else{
      for(let i=0;i<150;i++){
        const t=i/150*4.4;
        const a=t*2.1;
        pts.push({x:Math.cos(a)*t*.22-.15,y:Math.sin(a)*t*.22-.05,c:0,a});
        pts.push({x:-Math.cos(a)*t*.22+.15,y:-Math.sin(a)*t*.22+.05,c:1,a});
      }
    }
  }
  build();
  let cachedDepth=-1,cachedMode="",order=[];
  function placed(d){
    const t=R.ease(R.clamp(d/6,0,1));
    return pts.map(p=>{
      if(mode==="rings"){
        const bx=p.c===0?-.52:.52, by=0;
        return {x:R.lerp(p.x,bx,t),y:R.lerp(p.y,by,t),c:p.c};
      }
      if(mode==="blobs"){
        return {x:R.lerp(p.x,p.c===0?-.5:.5,t*.25),y:R.lerp(p.y,0,t*.12),c:p.c};
      }
      return {x:R.lerp(p.x,p.c===0?-.5:.5,t),y:R.lerp(p.y,0,t),c:p.c};
    });
  }
  function betti(ps,eps){
    const n=ps.length;
    const par=Array.from({length:n},(_,i)=>i);
    const find=x=>{while(par[x]!==x){par[x]=par[par[x]];x=par[x];}return x;};
    let e=0;
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
      if(Math.hypot(ps[i].x-ps[j].x,ps[i].y-ps[j].y)<=eps){
        e++;
        const a=find(i),b=find(j);
        if(a!==b)par[a]=b;
      }
    }
    let c=0;
    for(let i=0;i<n;i++)if(find(i)===i)c++;
    return {b0:c,b1:e-n+c};
  }
  function perceptron(ps){
    let w=[0,0],b=0;
    const data=ps.map(p=>({x:[p.x,p.y],y:p.c===1?1:-1}));
    for(let ep=0;ep<70;ep++){
      let bad=0;
      for(const d of data){
        const s=w[0]*d.x[0]+w[1]*d.x[1]+b;
        if(s*d.y<=0){w[0]+=d.y*d.x[0]*.08;w[1]+=d.y*d.x[1]*.08;b+=d.y*.08;bad++;}
      }
      if(!bad)break;
    }
    let ok=0;
    for(const d of data){
      const s=w[0]*d.x[0]+w[1]*d.x[1]+b;
      if(s*d.y>0)ok++;
    }
    return {w,b,acc:ok/data.length};
  }
  function draw(t){
    stage.clear();
    const m=mapper(stage,.13);
    const d=ctlNum(root,"depth",0);
    const ps=placed(d);
    const a=ps.filter(p=>p.c===0),b=ps.filter(p=>p.c===1);
    const ba=betti(a,.082),bb=betti(b,.082);
    const pc=perceptron(ps);
    stage.g.strokeStyle=R.isLight()?"rgba(20,26,44,.09)":"rgba(255,255,255,.055)";
    stage.g.lineWidth=1;
    for(let i=-4;i<=4;i++){
      const gx=m.x(i/4),gy=m.y(i/4);
      stage.g.beginPath();stage.g.moveTo(gx,m.y(-1.05));stage.g.lineTo(gx,m.y(1.05));stage.g.stroke();
      stage.g.beginPath();stage.g.moveTo(m.x(-1.05),gy);stage.g.lineTo(m.x(1.05),gy);stage.g.stroke();
    }
    const pulse=.85+.15*Math.sin(t*1.4);
    ps.forEach(p=>{
      const x=m.x(p.x),y=m.y(p.y);
      const c=p.c===0?PALETTE[0]:PALETTE[2];
      stage.glow(x,y,12,c,.16*pulse);
      stage.dot(x,y,3.1,c,.92);
    });
    const n=Math.hypot(pc.w[0],pc.w[1])||1;
    const dx=pc.w[0]/n,dy=pc.w[1]/n;
    const off=-pc.b/n;
    const cx=m.x(dx*off),cy=m.y(dy*off);
    const L=2.2;
    const x1=m.x(dx*off-dy*L),y1=m.y(dy*off+dx*L);
    const x2=m.x(dx*off+dy*L),y2=m.y(dy*off-dx*L);
    stage.line(x1,y1,x2,y2,PALETTE[3],2,.55);
    stage.text("gelernte Trennlinie",Math.min(stage.w-10,Math.max(10,x2)),Math.max(18,Math.min(stage.h-14,y2-12)),PALETTE[3],10,"left",.8);
    stage.text("Schicht "+Math.round(d)+" / 6",18,22,R.isLight()?"#50607c":"#93a1c0",10,"left",.9);
    stage.text("β₀ "+ba.b0+"  ·  β₁ "+ba.b1,18,40,PALETTE[0],11,"left",.95);
    stage.text("β₀ "+bb.b0+"  ·  β₁ "+bb.b1,18,58,PALETTE[2],11,"left",.95);
    stage.text("Genauigkeit "+pct(pc.acc),stage.w-18,22,PALETTE[3],11,"right",.95);
    stage.text(mode==="rings"?"zwei Ringe":mode==="blobs"?"zwei Haufen":"zwei Spiralen",stage.w-18,40,R.isLight()?"#50607c":"#93a1c0",10,"right",.9);
    if(d>0){
      const w=stage.w*.34*(d/6);
      stage.roundRect(stage.w/2-w/2,stage.h-18,w,4,2,R.rgba(PALETTE[0],.18));
      stage.roundRect(stage.w/2-w/2,stage.h-18,w*(d/6),4,2,PALETTE[0]);
    }
  }
  return {
    draw,
    onControl:(k,v)=>{ if(k==="mode"){mode=v;build();} },
    action:(a)=>{ if(a==="shuffle"){seed=Math.floor(Math.random()*1e6);build();} },
    readout:()=>{
      const d=ctlNum(root,"depth",0);
      const ps=placed(d);
      const a=ps.filter(p=>p.c===0),b=ps.filter(p=>p.c===1);
      const ba=betti(a,.082),bb=betti(b,.082);
      const pc=perceptron(ps);
      return [
        ["Betty-Zahl β₀",ba.b0+" / "+bb.b0,"cyan"],
        ["Betty-Zahl β₁",ba.b1+" / "+bb.b1,"magenta"],
        ["Trennlinie",pct(pc.acc),"lime"],
        ["Tiefe",Math.round(d)+" von 6","amber"]
      ].map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* ------------------------------------------------------------ persistence */
function initPersistence(stage,root){
  let seed=31, nodes=[], edges=[];
  function build(){
    const r=R.rand(seed);
    nodes=[];
    const L=5,N=6;
    for(let l=0;l<L;l++)for(let i=0;i<N;i++){
      nodes.push({id:l*N+i,l,i,x:.12+.76*(l/(L-1)),y:.14+.72*(i/(N-1))});
    }
    edges=[];
    for(let l=0;l<L-1;l++)for(let i=0;i<N;i++)for(let j=0;j<N;j++){
      edges.push({a:l*N+i,b:(l+1)*N+j,w:Math.pow(r(),1.55)});
    }
  }
  build();
  function jitter(e){
    const x=Math.sin(e.a*12.9898+e.b*78.233+seed*3.17)*43758.5453;
    return x-Math.floor(x);
  }
  function effective(){
    const dropout=ctlNum(root,"dropout",0);
    const norm=ctlSeg(root,"bn","off");
    return edges.map(e=>{
      if(jitter(e)<dropout)return {...e,w:0,dead:true};
      let w=e.w;
      if(norm==="on")w=0.5+(w-0.5)*0.58;
      return {...e,w,dead:false};
    }).filter(e=>!e.dead);
  }
  function analyse(){
    const eff=effective().slice().sort((a,b)=>a.w-b.w);
    const par=nodes.map((_,i)=>i);
    const find=x=>{while(par[x]!==x){par[x]=par[par[x]];x=par[x];}return x;};
    const merges=[];
    for(const e of eff){
      const a=find(e.a),b=find(e.b);
      if(a!==b){par[a]=b;merges.push(e);}
    }
    return {eff,merges};
  }
  function compsAt(t,eff){
    const par=nodes.map((_,i)=>i);
    const find=x=>{while(par[x]!==x){par[x]=par[par[x]];x=par[x];}return x;};
    for(const e of eff){if(e.w<=t){const a=find(e.a),b=find(e.b);if(a!==b)par[a]=b;}}
    const map=new Map();
    for(let i=0;i<nodes.length;i++){const r=find(i);if(!map.has(r))map.set(r,map.size);}
    return nodes.map((_,i)=>map.get(find(i)));
  }
  function draw(t){
    stage.clear();
    const thr=ctlNum(root,"threshold",.35);
    const {eff,merges}=analyse();
    const comps=compsAt(thr,eff);
    const gw=stage.w*.64;
    const gx=.08,gw2=gw*.86,gy=.12,gh=stage.h*.74;
    stage.g.strokeStyle=R.isLight()?"rgba(20,26,44,.1)":"rgba(255,255,255,.07)";
    stage.g.lineWidth=1;
    stage.g.strokeRect(gx,gy,gw2,gh);
    const nx=id=>gx+nodes[id].x*gw2;
    const ny=id=>gy+nodes[id].y*gh;
    for(const e of eff){
      if(e.w>thr)continue;
      const a=nx(e.a),b=nx(e.b),c=ny(e.a),d=ny(e.b);
      const col=e.w>.66?PALETTE[0]:e.w>.33?PALETTE[1]:PALETTE[2];
      stage.line(a,c,b,d,R.rgba(col,.12+.55*e.w),.4+1.8*e.w,.9);
    }
    nodes.forEach(n=>{
      const comp=comps[n.id];
      const col=PALETTE[comp%PALETTE.length];
      const x=nx(n.id),y=ny(n.id);
      stage.glow(x,y,11,col,.18);
      stage.dot(x,y,4.4,col,.95);
      stage.dot(x,y,1.7,R.isLight()?"#fff":"#04060d",.75);
    });
    stage.text("Netzwerk als gewichteter Graph",gx,gy-12,R.isLight()?"#50607c":"#93a1c0",10,"left",.9);
    stage.text("Knoten "+nodes.length+" · Kanten "+eff.length,gx,gy+gh+16,R.isLight()?"#50607c":"#93a1c0",10,"left",.9);
    stage.text("bei t = "+fmt(thr,2)+"  ·  "+new Set(comps).size+" Komponenten",gx,gy+gh+32,PALETTE[3],10,"left",.95);
    const bx=stage.w*.72,bw=stage.w*.24,by=.18,bh=stage.h*.66;
    stage.g.strokeStyle=R.isLight()?"rgba(20,26,44,.1)":"rgba(255,255,255,.07)";
    stage.g.strokeRect(bx,by,bw,bh);
    stage.text("0-dim Barcode",bx,by-12,R.isLight()?"#50607c":"#93a1c0",10,"left",.9);
    const ms=merges.slice().sort((a,b)=>a.w-b.w);
    const show=ms.slice(0,26);
    show.forEach((m,i)=>{
      const y=by+8+(i/Math.max(1,show.length-1))*(bh-22);
      const x2=bx+8+m.w*(bw-18);
      const col=m.w>.66?PALETTE[0]:m.w>.33?PALETTE[1]:PALETTE[2];
      stage.line(bx+8,y,x2,y,col,2.2,.85);
      stage.dot(x2,y,1.8,col,.9);
    });
    stage.line(bx+8+thr*(bw-18),by+4,bx+8+thr*(bw-18),by+bh-4,PALETTE[3],1.2,.8);
    stage.text("Schwelle",bx+bw-6,by+bh+14,PALETTE[3],10,"right",.9);
    stage.text("t",bx+8+thr*(bw-18),by+bh+14,PALETTE[3],10,"center",.9);
  }
  return {
    draw,
    onControl:()=>{},
    action:a=>{if(a==="shuffle"){seed=Math.floor(Math.random()*1e6);build();}},
    readout:()=>{
      const thr=ctlNum(root,"threshold",.35);
      const {eff,merges}=analyse();
      const comps=compsAt(thr,eff);
      const p=ctlSeg(root,"norm","p2")==="p1"?1:2;
      const lifetimes=merges.map(m=>m.w);
      const np=Math.pow(lifetimes.reduce((s,l)=>s+Math.pow(l, p),0),1/p);
      return [
        ["Komponenten",String(new Set(comps).size),"cyan"],
        ["Kanten bei t",String(eff.filter(e=>e.w<=thr).length),"amber"],
        ["Verschmelzungen",String(merges.length),"lime"],
        ["NP (p="+p+")",fmt(np,2),"magenta"]
      ].map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* ------------------------------------------------------------------- gap */
function initGap(stage,root){
  let seed=71, models=[];
  function build(){
    const r=R.rand(seed);
    models=[];
    for(let i=0;i<46;i++){
      const x=r(), p=r(), noise=(r()-.5)*.018;
      models.push({
        x,p,
        gapTda:R.clamp(.015+.10*x+noise,.002,.16),
        gapParam:R.clamp(.058+noise,.002,.16),
        acc:.70+.26*r()
      });
    }
  }
  build();
  function fit(pts){
    const n=pts.length;
    let sx=0,sy=0,sxx=0,sxy=0;
    pts.forEach(o=>{sx+=o.x;sy+=o.y;sxx+=o.x*o.x;sxy+=o.x*o.y;});
    const a=(n*sxy-sx*sy)/(n*sxx-sx*sx||1);
    return {a,b:(sy-a*sx)/n};
  }
  function draw(t){
    stage.clear();
    const mode=ctlSeg(root,"signal","tda");
    const reg=ctlNum(root,"regularization",.5);
    const pts=models.map(m=>({x:mode==="tda"?m.x:m.p,y:mode==="tda"?m.gapTda:m.gapParam,acc:m.acc}));
    const {a,b}=fit(pts);
    const x0=stage.w*.13,x1=stage.w*.9,y0=stage.h*.14,y1=stage.h*.82;
    const X=x=>x0+x*(x1-x0);
    const Y=y=>y1-(y/.16)*(y1-y0);
    stage.g.strokeStyle=R.isLight()?"rgba(20,26,44,.13)":"rgba(255,255,255,.09)";
    stage.g.lineWidth=1;
    for(let i=0;i<=4;i++){
      const yy=Y(i*.04);
      stage.line(x0,yy,x1,yy,R.isLight()?"rgba(20,26,44,.09)":"rgba(255,255,255,.06)",1,1);
      stage.text((i*4)+" pp",x0-8,yy,R.isLight()?"#50607c":"#93a1c0",9,"right",.8);
    }
    stage.line(x0,y1,x1,y1,R.isLight()?"rgba(20,26,44,.25)":"rgba(255,255,255,.2)",1,1);
    stage.line(x0,y0,x0,y1,R.isLight()?"rgba(20,26,44,.25)":"rgba(255,255,255,.2)",1,1);
    stage.text(mode==="tda"?"TDA-Zusammenfassung der Aktivierungsgraphen":"Parameterzahl (normiert)",(x0+x1)/2,y1+20,R.isLight()?"#50607c":"#93a1c0",10,"center",.9);
    stage.text("Generalisierungslücke",x0,y0-10,R.isLight()?"#50607c":"#93a1c0",10,"left",.9);
    pts.forEach((p,i)=>{
      const x=X(p.x),y=Y(p.y);
      const col=p.acc>.86?PALETTE[0]:p.acc>.78?PALETTE[1]:PALETTE[2];
      stage.glow(x,y,8,col,.12);
      stage.dot(x,y,2.8,col,.72);
    });
    stage.line(X(0),Y(b),X(1),Y(b+a),PALETTE[3],2,.8);
    const hx=.1+.8*reg;
    const pred=b+a*hx;
    const actual=mode==="tda"?R.clamp(.015+.10*hx,.002,.16):.058;
    const px=X(hx),py=Y(pred);
    stage.glow(px,py,20,PALETTE[3],.25);
    stage.dot(px,py,5,PALETTE[3],1);
    if(ctlSeg(root,"truth","off")==="on"){
      const ay=Y(actual);
      stage.line(px,py,px,ay,PALETTE[2],1.2,.8);
      stage.dot(px,ay,4,PALETTE[2],1);
      stage.text("Ist",px+8,ay,PALETTE[2],10,"left",.9);
    }
    stage.text("Vorhersage",px+8,py,PALETTE[3],10,"left",.9);
    const bx=stage.w*.67,by=stage.h*.66,bw=stage.w*.26,bh=stage.h*.18;
    stage.roundRect(bx,by,bw,bh,8,R.isLight()?"rgba(255,255,255,.5)":"rgba(0,0,0,.18)",R.isLight()?"rgba(20,26,44,.12)":"rgba(255,255,255,.1)");
    stage.text("Persistenzdiagramm (schematisch)",bx+8,by+12,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    const r=R.rand(seed+9);
    for(let i=0;i<12;i++){
      const b0=r()*bw*.8,c0=b0+r()*bw*.18,byy=by+bh-8-r()*bh*.5;
      stage.line(bx+8+b0,byy,bx+8+c0,byy,PALETTE[i%3],1.4,.5);
    }
  }
  return {
    draw,
    onControl:()=>{},
    action:a=>{if(a==="shuffle"){seed=Math.floor(Math.random()*1e6);build();}},
    readout:()=>{
      const mode=ctlSeg(root,"signal","tda");
      const reg=ctlNum(root,"regularization",.5);
      const pts=models.map(m=>({x:mode==="tda"?m.x:m.p,y:mode==="tda"?m.gapTda:m.gapParam}));
      const {a,b}=fit(pts);
      const hx=.1+.8*reg, pred=b+a*hx;
      const actual=mode==="tda"?R.clamp(.015+.10*hx,.002,.16):.058;
      const show=ctlSeg(root,"truth","off")==="on";
      const rows=[
        ["Signal",mode==="tda"?"TDA":"Parameter","cyan"],
        ["Vorhersage",fmt(pred*100,1)+" pp","amber"],
        ["Ist-Wert",show?fmt(actual*100,1)+" pp":"aus","magenta"],
        ["Fehler",show?fmt(Math.abs(pred-actual)*100,1)+" pp":"aus","lime"]
      ];
      return rows.map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* ------------------------------------------------------------- induction */
function initInduction(stage,root){
  const seq=["winter","cold","summer","warm","autumn","wind","rain","winter"];
  const vocab=["cold","warm","wind","rain","summer"];
  const base=[1.15,.62,.55,.48,.35];
  function logits(){
    const noise=ctlNum(root,"noise",0);
    const head=ctlSeg(root,"head","on")==="on";
    const k=Math.round(ctlNum(root,"context",8));
    const firstVisible=seq.length-k;
    const canInduce=head && firstVisible<=0;
    return vocab.map((w,i)=>{
      let z=base[i]+noise*(Math.sin(i*7.3+1.7)+1)*.7;
      if(w==="cold")z+=canInduce?(1.75*(1-.75*noise)):0;
      return z;
    });
  }
  function probs(){
    const z=logits(),m=Math.max(...z);
    const e=z.map(v=>Math.exp(v-m)),s=e.reduce((a,b)=>a+b,0);
    return e.map(v=>v/s);
  }
  function icl(t){
    const model=ctlSeg(root,"model","two");
    if(model==="one")return .05;
    return .05+.35/(1+Math.exp(-(t-3.75)/.48));
  }
  function drawTokens(){
    const k=Math.round(ctlNum(root,"context",8));
    const vis=seq.slice(seq.length-k);
    const g=stage.g;
    g.font="11px ui-monospace,Menlo,Consolas,monospace";
    const pad=8;
    let widths=vis.map(w=>g.measureText(w).width+pad*2);
    let total=widths.reduce((a,b)=>a+b,0)+6*(vis.length-1);
    const avail=stage.w*.9;
    const sc=Math.min(1,avail/total);
    const fs=Math.max(7.5,11*sc);
    g.font=fs+"px ui-monospace,Menlo,Consolas,monospace";
    widths=vis.map(w=>g.measureText(w).width+pad*2*sc);
    total=widths.reduce((a,b)=>a+b,0)+6*(vis.length-1)*sc;
    let x=(stage.w-total)/2;
    const y=stage.h*.15;
    const h=fs*2.1;
    const centers=[];
    vis.forEach((w,i)=>{
      const col=i===vis.length-1?PALETTE[0]:PALETTE[1];
      stage.roundRect(x,y,widths[i],h,6,R.rgba(col,i===vis.length-1?.18:.08),R.rgba(col,.55));
      stage.text(w,x+widths[i]/2,y+h/2,i===vis.length-1?PALETTE[0]:R.isLight()?"#50607c":"#c7d2ea",fs,"center",.95);
      centers.push({x:x+widths[i]/2,y:y+h/2,w:widths[i],h});
      x+=widths[i]+6*sc;
    });
    const last=centers[centers.length-1];
    if(k>=seq.length && centers.length>1){
      const first=centers[0];
      const midX=(first.x+last.x)/2,midY=Math.min(first.y,last.y)-stage.h*.1;
      g.globalAlpha=.85;g.strokeStyle=PALETTE[3];g.lineWidth=1.6;
      g.beginPath();g.moveTo(last.x,last.y-h/2);g.quadraticCurveTo(midX,midY,first.x,first.y-h/2);g.stroke();
      g.globalAlpha=1;
      stage.text("Präfix-Match",midX,midY-4,PALETTE[3],9,"center",.9);
      if(centers.length>2){
        const b=centers[1];
        g.globalAlpha=.8;g.strokeStyle=PALETTE[2];g.lineWidth=1.6;
        g.beginPath();g.moveTo(first.x,first.y+h/2);g.quadraticCurveTo((first.x+b.x)/2,first.y+h*.55,b.x,b.y+h/2);g.stroke();
        g.globalAlpha=1;
        stage.text("Kopie",(first.x+b.x)/2,first.y+h*.6,PALETTE[2],9,"center",.85);
      }
    }
  }
  function drawBars(){
    const p=probs();
    const x0=stage.w*.2,x1=stage.w*.62;
    const y0=stage.h*.36;
    vocab.forEach((w,i)=>{
      const y=y0+i*Math.max(16,stage.h*.03);
      const col=w==="cold"?PALETTE[3]:PALETTE[1];
      stage.text(w,x0-8,y,col,10,"right",.95);
      stage.roundRect(x0,y-4,(x1-x0),8,4,R.isLight()?"rgba(20,26,44,.08)":"rgba(255,255,255,.07)");
      stage.roundRect(x0,y-4,(x1-x0)*p[i],8,4,R.rgba(col,.75));
      stage.text(pct(p[i]),x1+7,y,col,9,"left",.9);
    });
    const cur=probs()[0];
    stage.text("nächster Token",x0,y0-16,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    stage.text("P(cold) = "+pct(cur),x1+8,stage.h*.37,PALETTE[3],11,"left",1);
    stage.text("Kontext "+Math.round(ctlNum(root,"context",8))+" Token",x1+8,stage.h*.43,R.isLight()?"#50607c":"#93a1c0",9,"left",.9);
    stage.text("Kopf "+(ctlSeg(root,"head","on")==="on"?"an":"aus"),x1+8,stage.h*.48,R.isLight()?"#50607c":"#93a1c0",9,"left",.9);
  }
  function drawPhase(){
    const x0=stage.w*.1,x1=stage.w*.9,y0=stage.h*.7,y1=stage.h*.93;
    const X=t=>x0+(t/10)*(x1-x0);
    const Y=v=>y1-(v/.5)*(y1-y0);
    stage.line(x0,y1,x1,y1,R.isLight()?"rgba(20,26,44,.18)":"rgba(255,255,255,.15)",1,1);
    const winA=X(2.5),winB=X(5);
    stage.g.globalAlpha=.1;stage.g.fillStyle=PALETTE[3];
    stage.g.fillRect(winA,y0,winB-winA,y1-y0);stage.g.globalAlpha=1;
    stage.text("Phasenwechsel 2,5–5 Mrd. Token",(winA+winB)/2,y0-8,PALETTE[3],9,"center",.85);
    stage.g.beginPath();
    for(let i=0;i<=120;i++){
      const t=i/120*10;
      const x=X(t),y=Y(icl(t));
      if(i===0)stage.g.moveTo(x,y);else stage.g.lineTo(x,y);
    }
    stage.g.strokeStyle=ctlSeg(root,"model","two")==="two"?PALETTE[0]:PALETTE[2];
    stage.g.lineWidth=2;stage.g.stroke();
    const tr=ctlNum(root,"training",4);
    const mx=X(tr),my=Y(icl(tr));
    stage.dot(mx,my,5,PALETTE[3],1);
    stage.line(mx,y0,mx,y1,R.rgba(PALETTE[3],.35),1,.8);
    stage.text("ICL "+fmt(icl(tr),2)+" nats",x0,y0-24,R.isLight()?"#50607c":"#93a1c0",10,"left",.9);
    stage.text("Trainingsfortschritt",(x0+x1)/2,y1+13,R.isLight()?"#50607c":"#93a1c0",9,"center",.85);
    stage.text("0",x0,y1+13,R.isLight()?"#50607c":"#93a1c0",8,"center",.7);
    stage.text("10 Mrd.",x1,y1+13,R.isLight()?"#50607c":"#93a1c0",8,"center",.7);
    stage.text("0",x0-8,Y(0),R.isLight()?"#50607c":"#93a1c0",8,"right",.7);
    stage.text("0,5",x0-8,Y(.5),R.isLight()?"#50607c":"#93a1c0",8,"right",.7);
  }
  function draw(){
    stage.clear();
    drawTokens();
    drawBars();
    drawPhase();
  }
  return {
    draw,
    onControl:()=>{},
    readout:()=>{
      const p=probs();
      const tr=ctlNum(root,"training",4);
      const rows=[
        ["P(cold)",pct(p[0],1),"amber"],
        ["Kontext",Math.round(ctlNum(root,"context",8))+" Token","cyan"],
        ["Kopf",ctlSeg(root,"head","on")==="on"?"an":"aus","lime"],
        ["ICL",fmt(icl(tr),2)+" nats","magenta"]
      ];
      return rows.map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* --------------------------------------------------------------- othello */
function initOthello(stage,root){
  const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  let board,current,moveNo,lastMove,flash,lastT=0,over=false;
  function reset(){
    board=new Array(64).fill(0);
    board[3*8+3]=-1;board[4*8+4]=-1;
    board[3*8+4]=1;board[4*8+3]=1;
    current=1;moveNo=1;lastMove=null;flash=null;over=false;
  }
  reset();
  function legal(b,p){
    const out=[];
    for(let y=0;y<8;y++)for(let x=0;x<8;x++){
      if(b[y*8+x]!==0)continue;
      let ok=false;
      for(const [dx,dy] of dirs){
        let nx=x+dx,ny=y+dy,seen=false;
        while(nx>=0&&nx<8&&ny>=0&&ny<8){
          const v=b[ny*8+nx];
          if(v===0)break;
          if(v===p){if(seen)ok=true;break;}
          seen=true;nx+=dx;ny+=dy;
        }
        if(ok)break;
      }
      if(ok)out.push({x,y});
    }
    return out;
  }
  function place(b,p,x,y){
    b[y*8+x]=p;
    for(const [dx,dy] of dirs){
      let nx=x+dx,ny=y+dy,line=[];
      while(nx>=0&&nx<8&&ny>=0&&ny<8){
        const v=b[ny*8+nx];
        if(v===0)break;
        if(v===p){for(const [fx,fy] of line)b[fy*8+fx]=p;break;}
        line.push([nx,ny]);nx+=dx;ny+=dy;
      }
    }
  }
  function play(x,y){
    if(over)return;
    const list=legal(board,current);
    if(!list.some(m=>m.x===x&&m.y===y)){flash={x,y,until:lastT+.55};return;}
    place(board,current,x,y);
    lastMove={x,y};
    moveNo++;
    current=-current;
    if(!legal(board,current).length){
      current=-current;
      if(!legal(board,current).length)over=true;
    }
  }
  function cellGeom(){
    const cell=Math.min(stage.w,stage.h)*.088;
    const bx=(stage.w-8*cell)/2;
    const by=(stage.h-8*cell)/2+10;
    return {cell,bx,by};
  }
  stage.c.addEventListener("click",e=>{
    const r=stage.c.getBoundingClientRect();
    const px=e.clientX-r.left,py=e.clientY-r.top;
    const {cell,bx,by}=cellGeom();
    const x=Math.floor((px-bx)/cell),y=Math.floor((py-by)/cell);
    if(x>=0&&x<8&&y>=0&&y<8)play(x,y);
  });
  function draw(t){
    lastT=t;
    stage.clear();
    const view=ctlSeg(root,"view","bw");
    const showProbe=ctlSeg(root,"probe","off")==="on";
    const {cell,bx,by}=cellGeom();
    const legalMoves=legal(board,current);
    const my=view==="mt"?current:1;
    const colMy=PALETTE[0],colTheir=PALETTE[2];
    stage.text(over?"Partie beendet":"Zug "+moveNo+" · "+(current===1?"Schwarz":"Weiß")+" am Zug",bx,by-24,R.isLight()?"#50607c":"#93a1c0",10,"left",.95);
    stage.text(view==="mt"?"Sicht: meine / ihre":"Sicht: Schwarz / Weiß",bx+8*cell,by-24,PALETTE[3],10,"right",.95);
    stage.roundRect(bx-4,by-4,8*cell+8,8*cell+8,12,R.isLight()?"rgba(40,80,60,.20)":"rgba(20,80,70,.18)",R.isLight()?"rgba(20,26,44,.14)":"rgba(255,255,255,.1)");
    for(let y=0;y<8;y++)for(let x=0;x<8;x++){
      const cx=bx+x*cell,cy=by+y*cell;
      stage.roundRect(cx+2,cy+2,cell-4,cell-4,5,R.isLight()?"rgba(20,90,70,.10)":"rgba(10,40,45,.22)",R.isLight()?"rgba(20,26,44,.08)":"rgba(255,255,255,.045)");
      const v=board[y*8+x];
      const isLegal=legalMoves.some(m=>m.x===x&&m.y===y);
      if(v!==0){
        let fill,rim;
        if(view==="mt"){
          fill=v===current?colMy:colTheir;
          rim=v===current?R.rgba(colMy,.9):R.rgba(colTheir,.9);
        }else{
          fill=v===1?(R.isLight()?"#1b2436":"#26324a"):(R.isLight()?"#fffdf7":"#e8eefc");
          rim=v===1?"rgba(94,231,255,.35)":"rgba(167,139,250,.55)";
        }
        const g=stage.g;
        const rr=cell*.34;
        stage.glow(cx+cell/2,cy+cell/2,rr*2.1,fill,.22);
        const grd=g.createRadialGradient(cx+cell*.38,cy+cell*.36,rr*.15,cx+cell/2,cy+cell/2,rr);
        grd.addColorStop(0,R.isLight()?"#ffffff":R.rgba(fill,.95));
        grd.addColorStop(1,fill);
        g.fillStyle=grd;
        g.beginPath();g.arc(cx+cell/2,cy+cell/2,rr,0,6.2832);g.fill();
        g.strokeStyle=rim;g.lineWidth=1.2;g.stroke();
      }else if(isLegal){
        const pulse=.55+.45*Math.sin(t*3+x+y);
        stage.dot(cx+cell/2,cy+cell/2,cell*.09,PALETTE[3],.35+.4*pulse);
      }
      if(showProbe){
        const py=cy+cell-7;
        stage.line(cx+cell*.3,py,cx+cell*.7,py,R.isLight()?"rgba(20,26,44,.18)":"rgba(255,255,255,.14)",1,1);
        if(v!==0){
          const isMine=v===current;
          const x1=cx+cell*.5,x2=isMine?cx+cell*.72:cx+cell*.28;
          stage.line(x1,py,x2,py,isMine?colMy:colTheir,2.2,.9);
        }
      }
    }
    if(lastMove){
      const cx=bx+lastMove.x*cell,cy=by+lastMove.y*cell;
      stage.g.strokeStyle=PALETTE[3];stage.g.lineWidth=1.4;stage.g.globalAlpha=.8;
      stage.g.strokeRect(cx+2,cy+2,cell-4,cell-4);stage.g.globalAlpha=1;
    }
    if(flash&&t<flash.until){
      const cx=bx+flash.x*cell,cy=by+flash.y*cell;
      stage.g.strokeStyle=PALETTE[6];stage.g.lineWidth=2;stage.g.globalAlpha=.9;
      stage.g.strokeRect(cx+2,cy+2,cell-4,cell-4);stage.g.globalAlpha=1;
    }
    if(showProbe){
      stage.text("Probe: meine",bx,by+8*cell+18,colMy,9,"left",.9);
      stage.text("leer",bx+8*cell*.5,by+8*cell+18,R.isLight()?"#50607c":"#93a1c0",9,"center",.8);
      stage.text("ihre",bx+8*cell,by+8*cell+18,colTheir,9,"right",.9);
    }else{
      stage.text("Klick auf einen Punkt setzt einen legalen Zug.",bx,by+8*cell+18,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    }
    stage.text("Meine = eigene Farbe, ihre = Gegner, unabhängig von Schwarz und Weiß.",bx,by+8*cell+34,R.isLight()?"#50607c":"#93a1c0",9,"left",.7);
  }
  return {
    draw,
    onControl:()=>{},
    action:a=>{
      if(a==="reset")reset();
      if(a==="random"){
        const list=legal(board,current);
        if(list.length){const m=list[Math.floor(Math.random()*list.length)];play(m.x,m.y);}
      }
    },
    readout:()=>{
      const view=ctlSeg(root,"view","bw");
      const lm=legal(board,current).length;
      const mine=board.filter(v=>v===current).length;
      const theirs=board.filter(v=>v!==0&&v!==current).length;
      const rows=[
        ["Zug",String(moveNo),"cyan"],
        ["Legale Züge",String(lm),"amber"],
        ["Meine / ihre",mine+" / "+theirs,"lime"],
        ["Sicht",view==="mt"?"meine/ihre":"Schwarz/Weiß","magenta"]
      ];
      return rows.map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* ----------------------------------------------------------- dissonance */
function initDissonance(stage,root){
  let seed=113, items=[];
  function build(){
    const r=R.rand(seed);
    items=[];
    for(let i=0;i<220;i++){
      items.push({
        truth:r()<.5?0:1,
        zq:(r()-.5)*2,
        zp:(r()-.5)*2,
        uq:r(),
        up:r()
      });
    }
  }
  build();
  function scores(){
    const cal=ctlNum(root,"calibration",.35);
    const unc=ctlNum(root,"uncertainty",.5);
    const bias=(1-cal)*.9;
    const qn=.35+1.1*(1-cal)*unc;
    const pn=.35+.75*unc;
    return items.map(it=>{
      const t=it.truth?.5:-.5;
      const q=1/(1+Math.exp(-(2.6*t+bias+it.zq*qn)));
      const p=1/(1+Math.exp(-(2.6*t+it.zp*pn)));
      return {q,p,truth:it.truth,uq:it.uq,up:it.up};
    });
  }
  function acc(rows,key){
    let ok=0;
    rows.forEach(r=>{
      const pred=r[key]>.5?1:0;
      if(pred===r.truth)ok++;
    });
    return ok/rows.length;
  }
  function draw(){
    stage.clear();
    const rows=scores();
    const ens=ctlSeg(root,"ensemble","off")==="on";
    const x0=stage.w*.14,x1=stage.w*.88,y0=stage.h*.12,y1=stage.h*.84;
    const X=x=>x0+x*(x1-x0);
    const Y=y=>y1-y*(y1-y0);
    stage.g.strokeStyle=R.isLight()?"rgba(20,26,44,.1)":"rgba(255,255,255,.07)";
    stage.g.lineWidth=1;
    stage.g.strokeRect(x0,y0,x1-x0,y1-y0);
    stage.line(X(.5),y0,X(.5),y1,R.isLight()?"rgba(20,26,44,.2)":"rgba(255,255,255,.16)",1,1);
    stage.line(x0,Y(.5),x1,Y(.5),R.isLight()?"rgba(20,26,44,.2)":"rgba(255,255,255,.16)",1,1);
    stage.line(x0,Y(0),x1,Y(1),R.rgba(PALETTE[1],.35),1.2,.8);
    stage.text("Query",(x0+x1)/2,y1+20,R.isLight()?"#50607c":"#93a1c0",10,"center",.9);
    stage.text("Probe",x0-10,(y0+y1)/2,R.isLight()?"#50607c":"#93a1c0",10,"center",.9);
    stage.text("Konfabulation",x0+10,y0+14,PALETTE[3],9,"left",.75);
    stage.text("Täuschung",x1-10,y1-14,PALETTE[2],9,"right",.75);
    rows.forEach(r=>{
      const x=X(r.q),y=Y(r.p);
      const col=r.truth===1?PALETTE[0]:PALETTE[2];
      stage.dot(x,y,2.2,col,.35);
    });
    if(ens){
      const e=rows.map(r=>({q:(r.q+r.p)/2,truth:r.truth}));
      stage.text("Ensemble an: Mittelwert aus Query und Probe",x0,y0-12,PALETTE[3],9,"left",.85);
    }else{
      stage.text("Punkte: Aussagen, Farbe: Wahrheit",x0,y0-12,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    }
    stage.text("Konfidenz der Aussage",x0,y0-28,R.isLight()?"#50607c":"#93a1c0",9,"left",.75);
    stage.text("0",x0,y1+10,R.isLight()?"#50607c":"#93a1c0",8,"center",.7);
    stage.text("1",x1,y1+10,R.isLight()?"#50607c":"#93a1c0",8,"center",.7);
    stage.text("0",x0-8,y1,R.isLight()?"#50607c":"#93a1c0",8,"right",.7);
    stage.text("1",x0-8,y0,R.isLight()?"#50607c":"#93a1c0",8,"right",.7);
  }
  return {
    draw,
    onControl:()=>{},
    action:a=>{if(a==="shuffle"){seed=Math.floor(Math.random()*1e6);build();}},
    readout:()=>{
      const rows=scores();
      const ens=ctlSeg(root,"ensemble","off")==="on";
      const aq=acc(rows,"q"),ap=acc(rows,"p");
      const ae=rows.filter(r=>((r.q+r.p)/2>.5?1:0)===r.truth).length/rows.length;
      const dis=rows.filter(r=>(r.q>.5)!==(r.p>.5)).length/rows.length;
      const rows2=[
        ["Query",pct(aq,1),"cyan"],
        ["Probe",pct(ap,1),"magenta"],
        ["Ensemble",ens?pct(ae,1):"aus","lime"],
        ["Dissens",pct(dis,1),"amber"]
      ];
      return rows2.map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* --------------------------------------------------------------- linear */
function initLinear(stage,root){
  const tokens=["ja","nein","vielleicht"];
  function rep(z,mode){
    if(mode==="linear")return {x:z,y:0};
    return {x:z+.8*Math.sin(2.2*z),y:.55*Math.sin(2.2*z)};
  }
  function logits(z,mode){
    const nl=mode==="linear"?0:Math.sin(2.2*z);
    return [1.4*z+.2+.9*nl,-.9*z+.3-.7*nl,.4*z-.5+.5*nl];
  }
  function softmax(z){
    const l=logits(z),m=Math.max(...l);
    const e=l.map(v=>Math.exp(v-m)),s=e.reduce((a,b)=>a+b,0);
    return e.map(v=>v/s);
  }
  function draw(){
    stage.clear();
    const mode=ctlSeg(root,"mode","linear");
    const z=ctlNum(root,"concept",0);
    const noise=ctlNum(root,"noise",0);
    const showProbe=ctlSeg(root,"probe","on")==="on";
    const x0=stage.w*.1,x1=stage.w*.58,y0=stage.h*.12,y1=stage.h*.86;
    const X=x=>x0+(x+1)/2*(x1-x0);
    const Y=y=>y1-(y+1)/2*(y1-y0);
    stage.g.strokeStyle=R.isLight()?"rgba(20,26,44,.1)":"rgba(255,255,255,.07)";
    stage.g.lineWidth=1;
    stage.g.strokeRect(x0,y0,x1-x0,y1-y0);
    stage.line(X(-1),Y(0),X(1),Y(0),R.isLight()?"rgba(20,26,44,.22)":"rgba(255,255,255,.16)",1,1);
    stage.line(X(0),Y(-1),X(0),Y(1),R.isLight()?"rgba(20,26,44,.22)":"rgba(255,255,255,.16)",1,1);
    stage.text("z",X(1)+12,Y(0),R.isLight()?"#50607c":"#93a1c0",10,"center",.9);
    stage.text("Aktivierung",X(0),y0-12,R.isLight()?"#50607c":"#93a1c0",9,"left",.8);
    stage.text("Konzept z",(x0+x1)/2,y1+18,R.isLight()?"#50607c":"#93a1c0",9,"center",.85);
    stage.g.beginPath();
    for(let i=0;i<=100;i++){
      const zz=-1+2*i/100;
      const r=rep(zz,mode);
      const px=X(r.x),py=Y(r.y);
      if(i===0)stage.g.moveTo(px,py);else stage.g.lineTo(px,py);
    }
    stage.g.strokeStyle=mode==="linear"?PALETTE[0]:PALETTE[2];
    stage.g.lineWidth=2.4;stage.g.stroke();
    for(let i=0;i<=10;i++){
      const zz=-1+2*i/10;
      const r=rep(zz,mode);
      stage.dot(X(r.x),Y(r.y),2.6,mode==="linear"?PALETTE[0]:PALETTE[2],.45);
    }
    const r=rep(z,mode);
    const px=X(r.x),py=Y(r.y);
    stage.glow(px,py,22,PALETTE[3],.28);
    stage.dot(px,py,6,PALETTE[3],1);
    stage.text("r(z)",px+10,py-10,PALETTE[3],10,"left",.95);
    if(showProbe){
      stage.line(px,Y(0),px,py,R.rgba(PALETTE[1],.5),1,1);
      stage.line(X(-1),Y(0),X(1),Y(0),PALETTE[1],1.2,.5);
      stage.arrow(X(0),Y(-.85),X(1.15),Y(-.85),PALETTE[1],1.4,.9);
      stage.text("lineare Probe",X(.25),Y(-.92),PALETTE[1],9,"center",.85);
    }
    const p=softmax(z);
    const bx=stage.w*.70,bw=stage.w*.24;
    stage.text("P(next token)",bx,stage.h*.14,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    tokens.forEach((w,i)=>{
      const y=stage.h*.22+i*stage.h*.12;
      const col=i===0?PALETTE[0]:i===1?PALETTE[2]:PALETTE[1];
      stage.text(w,bx-8,y,col,11,"right",.95);
      stage.roundRect(bx,y-6,bw,12,6,R.isLight()?"rgba(20,26,44,.08)":"rgba(255,255,255,.07)");
      stage.roundRect(bx,y-6,bw*p[i],12,6,R.rgba(col,.8));
      stage.text(pct(p[i]),bx+bw+8,y,col,9,"left",.9);
    });
    stage.text("z = "+fmt(z,2),bx,stage.h*.72,PALETTE[3],11,"left",.95);
    stage.text("Probe-Schätzung = "+fmt(r.x+noise*.2*Math.sin(z*11),2),bx,stage.h*.78,PALETTE[1],10,"left",.9);
    stage.text(mode==="linear"?"lineare Repräsentation":"gekrümmte Repräsentation",bx,stage.h*.84,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
  }
  return {
    draw,
    onControl:()=>{},
    readout:()=>{
      const mode=ctlSeg(root,"mode","linear");
      const z=ctlNum(root,"concept",0);
      const noise=ctlNum(root,"noise",0);
      let mse=0;
      for(let i=0;i<=100;i++){
        const zz=-1+2*i/100;
        const est=rep(zz,mode).x+noise*.2*Math.sin(zz*11);
        mse+=(est-zz)*(est-zz);
      }
      mse/=101;
      const r2=R.clamp(1-mse/(1/3),0,1);
      const p=softmax(z);
      const top=tokens[p.indexOf(Math.max(...p))];
      const rows=[
        ["z",fmt(z,2),"cyan"],
        ["Probe-Fehler",fmt(Math.sqrt(mse),2),"amber"],
        ["R² der Probe",fmt(r2,2),"lime"],
        ["Top-Token",top+" ("+pct(Math.max(...p),0)+")","magenta"]
      ];
      return rows.map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* ---------------------------------------------------------------- fewshot */
function initFewshot(stage,root){
  const graphs=[
    [[0,1],[1,2],[2,3],[3,4],[4,5],[5,0]],
    [[0,1],[1,2],[2,3],[3,5],[5,4],[4,0]],
    [[0,2],[2,4],[4,1],[1,3],[3,5],[5,0]],
    [[0,1],[1,3],[3,5],[5,2],[2,4],[4,0]],
    [[0,3],[3,1],[1,4],[4,2],[2,5],[5,0]]
  ];
  const path=[0,1,2,3];
  function nodePos(i,cx,cy,r){const a=-Math.PI/2+i*Math.PI/3;return {x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r};}
  function drawMini(gx,gy,r,edges,active,idx){
    const cols=active?PALETTE[1]:R.isLight()?"#c7d0df":"#33405c";
    edges.forEach(([a,b])=>{
      const p=nodePos(a,gx,gy,r),q=nodePos(b,gx,gy,r);
      stage.line(p.x,p.y,q.x,q.y,R.rgba(cols,active?.6:.25),1,.9);
    });
    for(let i=0;i<6;i++){
      const p=nodePos(i,gx,gy,r);
      stage.dot(p.x,p.y,active?2.2:1.5,cols,active?.9:.45);
    }
  }
  function draw(){
    stage.clear();
    const demos=Math.round(ctlNum(root,"demos",0));
    const intervention=ctlSeg(root,"intervention","off")==="on";
    const angle=12+demos*14;
    const probeAcc=Math.min(.96,.52+.075*demos);
    const taskAcc=Math.min(.93,.48+.08*demos);
    const lw=stage.w*.56;
    const cx=lw*.5,cy=stage.h*.42,r=Math.min(lw,stage.h)*.27;
    stage.text("Graph-Tracking-Aufgabe",14,18,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    const edges=graphs[demos%graphs.length];
    edges.forEach(([a,b])=>{
      const p=nodePos(a,cx,cy,r),q=nodePos(b,cx,cy,r);
      const onPath=(path.indexOf(a)>=0&&path.indexOf(b)>=0&&Math.abs(path.indexOf(a)-path.indexOf(b))===1);
      stage.line(p.x,p.y,q.x,q.y,onPath?PALETTE[0]:R.isLight()?"rgba(20,26,44,.18)":"rgba(255,255,255,.16)",onPath?2:1,onPath?.85:.9);
    });
    for(let i=0;i<6;i++){
      const p=nodePos(i,cx,cy,r);
      const onPath=path.includes(i);
      stage.glow(p.x,p.y,onPath?16:8,onPath?PALETTE[0]:PALETTE[1],onPath?.25:.1);
      stage.dot(p.x,p.y,onPath?6:4,onPath?PALETTE[0]:PALETTE[1],.9);
      stage.text(String.fromCharCode(65+i),p.x,p.y,onPath?"#04060d":R.isLight()?"#fff":"#e8eefc",9,"center",.95);
    }
    stage.text("Pfad "+path.map(i=>String.fromCharCode(65+i)).join(" → "),cx,cy+r+22,PALETTE[0],9,"center",.9);
    for(let i=0;i<5;i++){
      const gx=20+i*(lw-30)/5,gy=stage.h*.83;
      drawMini(gx,gy,Math.min(20,stage.h*.045),graphs[i],i<demos,i);
    }
    stage.text("Welt 1 … 5",lw*.5,stage.h*.93,R.isLight()?"#50607c":"#93a1c0",9,"center",.8);
    const rx=stage.w*.75,ry=stage.h*.33,rr=Math.min(stage.w*.14,stage.h*.22);
    stage.g.strokeStyle=R.isLight()?"rgba(20,26,44,.12)":"rgba(255,255,255,.08)";
    stage.g.lineWidth=1;
    stage.g.beginPath();stage.g.arc(rx,ry,rr,0,6.2832);stage.g.stroke();
    const a0=-Math.PI/2, a1=a0-angle*Math.PI/180;
    stage.arrow(rx,ry,rx+Math.cos(a0)*rr,ry+Math.sin(a0)*rr,PALETTE[1],1.4,.6);
    stage.arrow(rx,ry,rx+Math.cos(a1)*rr,ry+Math.sin(a1)*rr,PALETTE[0],2,.95);
    stage.g.beginPath();stage.g.arc(rx,ry,rr*.35,a1,a0);stage.g.strokeStyle=PALETTE[3];stage.g.lineWidth=1.4;stage.g.stroke();
    stage.text("θ = "+Math.round(angle)+"°",rx+Math.cos((a0+a1)/2)*rr*.55,ry+Math.sin((a0+a1)/2)*rr*.55,PALETTE[3],10,"center",.95);
    stage.text("Repräsentation",rx,ry-rr-14,R.isLight()?"#50607c":"#93a1c0",9,"center",.85);
    stage.text("vorher",rx+Math.cos(a0)*(rr+14),ry+Math.sin(a0)*(rr+14),PALETTE[1],8,"center",.8);
    stage.text("jetzt",rx+Math.cos(a1)*(rr+16),ry+Math.sin(a1)*(rr+16),PALETTE[0],8,"center",.8);
    const bx=stage.w*.66,bw=stage.w*.26,by=stage.h*.68;
    const bars=[
      {k:"Probe",v:probeAcc,c:PALETTE[0],iv:Math.min(.28,.2+.015*demos)},
      {k:"Aufgabe",v:taskAcc,c:PALETTE[1],iv:.2}
    ];
    bars.forEach((b,i)=>{
      const y=by+i*stage.h*.1;
      stage.text(b.k,bx-8,y,PALETTE[3],9,"right",.9);
      stage.roundRect(bx,y-5,bw,10,5,R.isLight()?"rgba(20,26,44,.08)":"rgba(255,255,255,.07)");
      stage.roundRect(bx,y-5,bw*b.v,10,5,R.rgba(b.c,.8));
      stage.text(pct(b.v),bx+bw+7,y,b.c,9,"left",.9);
      if(intervention){
        stage.roundRect(bx,y+5,bw*b.iv,4,2,R.rgba(PALETTE[6],.85));
        stage.text("Intervention "+pct(b.iv),bx,y+16,PALETTE[6],8,"left",.8);
      }
    });
  }
  return {
    draw,
    onControl:()=>{},
    action:a=>{},
    readout:()=>{
      const demos=Math.round(ctlNum(root,"demos",0));
      const intervention=ctlSeg(root,"intervention","off")==="on";
      const probeAcc=Math.min(.96,.52+.075*demos);
      const taskAcc=Math.min(.93,.48+.08*demos);
      const rows=[
        ["Demos",String(demos),"cyan"],
        ["Probe",pct(probeAcc,1),"lime"],
        ["Aufgabe",pct(taskAcc,1),"amber"],
        ["Intervention",intervention?"an":"aus","magenta"]
      ];
      return rows.map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* ---------------------------------------------------------------- imagine */
function initImagine(stage,root){
  function signalAt(k,mode){
    if(mode==="jepa")return .96-.01*k;
    return Math.max(0,1-.2*k);
  }
  function r2At(k,mode){
    if(mode==="jepa")return .128;
    return .033+.0024*k;
  }
  function speedAt(k,mode){
    if(mode==="jepa")return 1059+(2314-1059)*(k/5);
    return 1;
  }
  function draw(){
    stage.clear();
    const k=Math.round(ctlNum(root,"horizon",5));
    const mode=ctlSeg(root,"model","jepa");
    const x0=stage.w*.1,x1=stage.w*.9,y0=stage.h*.1,y1=stage.h*.5;
    const X=t=>x0+(t/5)*(x1-x0);
    const Y=v=>y1-v*(y1-y0);
    stage.g.strokeStyle=R.isLight()?"rgba(20,26,44,.1)":"rgba(255,255,255,.07)";
    stage.g.lineWidth=1;
    stage.g.strokeRect(x0,y0,x1-x0,y1-y0);
    for(let t=1;t<=5;t++){
      stage.line(X(t),y0,X(t),y1,R.isLight()?"rgba(20,26,44,.06)":"rgba(255,255,255,.045)",1,1);
      stage.text(t+"",X(t),y1+12,R.isLight()?"#50607c":"#93a1c0",8,"center",.7);
    }
    const trueY=t=>.5+.3*Math.sin(t*1.25);
    const predY=t=>mode==="jepa"?trueY(t)+.015*Math.sin(t*3):.5+(trueY(t)-.5)*Math.max(0,1-.22*t);
    stage.g.beginPath();
    for(let i=0;i<=100;i++){
      const t=i/100*5;
      const x=X(t),y=Y(trueY(t));
      if(i===0)stage.g.moveTo(x,y);else stage.g.lineTo(x,y);
    }
    stage.g.strokeStyle=R.isLight()?"rgba(20,26,44,.25)":"rgba(255,255,255,.25)";
    stage.g.lineWidth=1.6;stage.g.setLineDash([5,5]);stage.g.stroke();stage.g.setLineDash([]);
    stage.g.beginPath();
    for(let i=0;i<=100;i++){
      const t=i/100*5;
      const x=X(t),y=Y(predY(t));
      if(i===0)stage.g.moveTo(x,y);else stage.g.lineTo(x,y);
    }
    stage.g.strokeStyle=mode==="jepa"?PALETTE[0]:PALETTE[2];
    stage.g.lineWidth=2.4;stage.g.stroke();
    stage.line(X(k),y0,X(k),y1,PALETTE[3],1.2,.7);
    stage.text("Horizont k = "+k,X(k),y0-8,PALETTE[3],9,"center",.9);
    stage.text("wahr",x0,y0-12,R.isLight()?"#50607c":"#93a1c0",9,"left",.7);
    stage.text("Vorhersage",x1,y0-12,mode==="jepa"?PALETTE[0]:PALETTE[2],9,"right",.9);
    stage.text("Interaktionsdynamik",x0,y1+30,R.isLight()?"#50607c":"#93a1c0",9,"left",.8);
    const sig=signalAt(k,mode),r2=r2At(k,mode),speed=speedAt(k,mode);
    const bx=stage.w*.32,bw=stage.w*.5,by=stage.h*.66;
    const rows=[
      {k:"Signal erhalten",v:sig,max:1,c:PALETTE[0],txt:pct(sig)},
      {k:"R²",v:r2,max:.15,c:PALETTE[1],txt:fmt(r2,3)},
      {k:"Tempo",v:Math.log10(Math.max(1,speed))/Math.log10(2314),max:1,c:PALETTE[3],txt:Math.round(speed).toLocaleString("de-DE")+"×"}
    ];
    rows.forEach((row,i)=>{
      const y=by+i*stage.h*.1;
      stage.text(row.k,bx-8,y,R.isLight()?"#50607c":"#93a1c0",9,"right",.85);
      stage.roundRect(bx,y-5,bw,10,5,R.isLight()?"rgba(20,26,44,.08)":"rgba(255,255,255,.07)");
      stage.roundRect(bx,y-5,bw*Math.min(1,row.v/row.max),10,5,R.rgba(row.c,.8));
      stage.text(row.txt,bx+bw+8,y,row.c,9,"left",.9);
    });
    stage.text(mode==="jepa"?"Social-JEPA · 125M, 500K trainierbar":"Generatives Text-Rendering · 124M–350M",bx,by-18,R.isLight()?"#50607c":"#93a1c0",9,"left",.8);
    stage.text("Bei k = 5 verliert Text-Rendering 89–100 % des Signals.",bx,stage.h*.92,R.isLight()?"#50607c":"#93a1c0",9,"left",.7);
  }
  return {
    draw,
    onControl:()=>{},
    readout:()=>{
      const k=Math.round(ctlNum(root,"horizon",5));
      const mode=ctlSeg(root,"model","jepa");
      const rows=[
        ["Horizont",String(k),"amber"],
        ["Signal",pct(signalAt(k,mode)),"cyan"],
        ["R²",fmt(r2At(k,mode),3),"lime"],
        ["Tempo",Math.round(speedAt(k,mode)).toLocaleString("de-DE")+"×","magenta"]
      ];
      return rows.map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* ----------------------------------------------------------------- floors */
function initFloors(stage,root){
  function scores(k,readout){
    const patch=readout==="patch";
    const copy=(patch?.78:.55)+(patch?.06:.035)*k;
    const model=copy+.12+.008*k;
    const ceiling=copy+.35;
    return {copy,model,ceiling,lift:(model-copy)/(ceiling-copy)};
  }
  function draw(){
    stage.clear();
    const k=Math.round(ctlNum(root,"horizon",5));
    const readout=ctlSeg(root,"readout","dim");
    const sc=scores(k,readout);
    const cols=8,rows=5,cw=stage.w*.06,ch=cw*.62;
    const gx=stage.w*.06,gy=stage.h*.12;
    stage.text("Copy-Last-Frame über 0,5",gx,gy-16,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    const passes=readout==="patch"?30:28;
    for(let i=0;i<38;i++){
      const x=gx+(i%cols)*cw,y=gy+Math.floor(i/cols)*(ch+4);
      const pass=i<passes;
      stage.roundRect(x,y,cw-4,ch,3,pass?R.rgba(PALETTE[0],.28):R.rgba(PALETTE[2],.18),pass?R.rgba(PALETTE[0],.55):R.rgba(PALETTE[2],.35));
      if(pass)stage.dot(x+(cw-4)/2,y+ch/2,2,PALETTE[0],.95);
    }
    stage.text(passes+" von 38 Zellen",gx+cols*cw+10,gy+ch*.5,PALETTE[0],10,"left",.9);
    stage.text("Absolute Scores",gx,gy+rows*(ch+4)+18,R.isLight()?"#50607c":"#93a1c0",9,"left",.8);
    const bx=stage.w*.17,bw=stage.w*.36,by=stage.h*.62;
    const max=2.0;
    const bars=[
      {k:"Copy (Floor)",v:sc.copy,c:PALETTE[2]},
      {k:"Modell",v:sc.model,c:PALETTE[0]},
      {k:"Ceiling",v:sc.ceiling,c:PALETTE[3]}
    ];
    stage.line(bx,by+3*stage.h*.075,bx+bw,by+3*stage.h*.075,R.isLight()?"rgba(20,26,44,.15)":"rgba(255,255,255,.12)",1,1);
    bars.forEach((b,i)=>{
      const y=by+i*stage.h*.075;
      stage.text(b.k,bx-8,y,b.c,9,"right",.9);
      stage.roundRect(bx,y-5,bw,10,5,R.isLight()?"rgba(20,26,44,.08)":"rgba(255,255,255,.07)");
      stage.roundRect(bx,y-5,bw*Math.min(1,b.v/max),10,5,R.rgba(b.c,.8));
      stage.text(fmt(b.v,2),bx+bw+7,y,b.c,9,"left",.9);
    });
    stage.line(bx+bw*(.5/max),by-8,bx+bw*(.5/max),by+3*stage.h*.075,R.rgba(PALETTE[1],.5),1,.8);
    stage.text("0,5",bx+bw*(.5/max),by+3*stage.h*.075+10,PALETTE[1],8,"center",.7);
    const liftX=stage.w*.7,liftY=stage.h*.62,liftW=stage.w*.22;
    stage.text("Lift",liftX,liftY-16,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    stage.roundRect(liftX,liftY,liftW,12,6,R.isLight()?"rgba(20,26,44,.08)":"rgba(255,255,255,.07)");
    stage.roundRect(liftX,liftY,liftW*sc.lift,12,6,PALETTE[1]);
    stage.text(fmt(sc.lift,2),liftX+liftW+8,liftY+6,PALETTE[1],10,"left",.9);
    stage.text("Lift = (Modell − Floor) / (Ceiling − Floor)",liftX,liftY+30,R.isLight()?"#50607c":"#93a1c0",8,"left",.7);
    stage.text("Lesart: "+(readout==="patch"?"pro Patch":"pro Dimension"),liftX,liftY+48,R.isLight()?"#50607c":"#93a1c0",8,"left",.7);
    stage.text("Horizont k = "+k,liftX,liftY+66,PALETTE[3],8,"left",.75);
  }
  return {
    draw,
    onControl:()=>{},
    readout:()=>{
      const k=Math.round(ctlNum(root,"horizon",5));
      const readout=ctlSeg(root,"readout","dim");
      const sc=scores(k,readout);
      const rows=[
        ["Floor",fmt(sc.copy,2),"magenta"],
        ["Modell",fmt(sc.model,2),"cyan"],
        ["Lift",fmt(sc.lift,2),"lime"],
        ["Zellen",(readout==="patch"?30:28)+" / 38","amber"]
      ];
      return rows.map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* ------------------------------------------------------------------ ngram */
function initNgram(stage,root){
  const corpus=["the","cat","sat","on","the","mat",".","the","cat","ate","the","fish",".","the","dog","sat","on","the","log",".","the","cat","sat","on","the","mat",".","the","dog","ate","the","fish","."];
  const vocab=[...new Set(corpus)];
  const seq=["the","cat","sat","on","the","cat"];
  function countsFor(n,ctx){
    const m=new Map();
    for(let i=n;i<corpus.length;i++){
      let ok=true;
      for(let j=0;j<n;j++)if(corpus[i-n+j]!==ctx[j]){ok=false;break;}
      if(ok){const w=corpus[i];m.set(w,(m.get(w)||0)+1);}
    }
    return m;
  }
  function unigram(){
    const m=new Map();
    corpus.forEach(w=>m.set(w,(m.get(w)||0)+1));
    return m;
  }
  function distribution(n,lambda,alpha){
    const ctx=seq.slice(seq.length-n);
    const cm=countsFor(n,ctx);
    const um=unigram();
    const ct=[...cm.values()].reduce((a,b)=>a+b,0);
    const ut=[...um.values()].reduce((a,b)=>a+b,0);
    return vocab.map(w=>{
      const c=cm.get(w)||0;
      const pc=(c+alpha/vocab.length)/(ct+alpha);
      const pu=(um.get(w)||0)/ut;
      return {w,p:lambda*pc+(1-lambda)*pu,pc,pu};
    });
  }
  function draw(){
    stage.clear();
    const n=Math.round(ctlNum(root,"order",2));
    const lambda=ctlNum(root,"lambda",.6);
    const alpha=ctlNum(root,"alpha",.2);
    const dist=distribution(n,lambda,alpha).sort((a,b)=>b.p-a.p);
    const top=dist.slice(0,6);
    const gw=stage.w*.9,gx=stage.w*.05;
    stage.text("Kontext: "+seq.slice(seq.length-n).join(" ")+"  →  ?",gx,stage.h*.08,R.isLight()?"#50607c":"#93a1c0",10,"left",.9);
    const g=stage.g;
    g.font="11px ui-monospace,Menlo,Consolas,monospace";
    const pad=8;
    const widths=seq.map(w=>g.measureText(w).width+pad*2);
    const total=widths.reduce((a,b)=>a+b,0)+6*(seq.length-1);
    let x=stage.w/2-total/2;
    const y=stage.h*.14,h=22;
    const centers=[];
    seq.forEach((w,i)=>{
      const isCtx=i>=seq.length-n;
      const col=isCtx?PALETTE[0]:PALETTE[1];
      stage.roundRect(x,y,widths[i],h,6,R.rgba(col,isCtx?.16:.06),R.rgba(col,isCtx?.5:.3));
      stage.text(w,x+widths[i]/2,y+h/2,isCtx?PALETTE[0]:R.isLight()?"#50607c":"#c7d2ea",11,"center",.95);
      centers.push({x:x+widths[i]/2,y:y+h/2});
      x+=widths[i]+6;
    });
    if(n>0){
      const ctx=seq.slice(seq.length-n).join(" ");
      let prev=-1;
      for(let i=0;i<=seq.length-n-1;i++){
        if(seq.slice(i,i+n).join(" ")===ctx){prev=i;break;}
      }
      if(prev>=0){
        const a=centers[centers.length-1],b=centers[prev+n-1];
        const mx=(a.x+b.x)/2,my=y-stage.h*.06;
        stage.g.globalAlpha=.75;stage.g.strokeStyle=PALETTE[3];stage.g.lineWidth=1.5;
        stage.g.beginPath();stage.g.moveTo(a.x,a.y-h/2);stage.g.quadraticCurveTo(mx,my,b.x,b.y-h/2);stage.g.stroke();
        stage.g.globalAlpha=1;
        stage.text("gleicher Kontext",mx,my-4,PALETTE[3],9,"center",.85);
        if(prev+n<seq.length)stage.text("→ "+seq[prev+n],centers[prev+n].x,centers[prev+n].y+h/2+12,PALETTE[2],9,"center",.85);
      }
    }
    const bx=stage.w*.26,bw=stage.w*.48,by=stage.h*.36;
    const max=Math.max(...top.map(t=>t.p),.01);
    top.forEach((t,i)=>{
      const yy=by+i*stage.h*.075;
      const col=t.w==="sat"?PALETTE[3]:PALETTE[1];
      stage.text(t.w,bx-8,yy,col,10,"right",.95);
      stage.roundRect(bx,yy-5,bw,10,5,R.isLight()?"rgba(20,26,44,.08)":"rgba(255,255,255,.07)");
      stage.roundRect(bx,yy-5,bw*(t.p/max),10,5,R.rgba(col,.8));
      stage.text(pct(t.p,1),bx+bw+8,yy,col,9,"left",.9);
    });
    stage.text("interpoliert: λ · Kontext + (1−λ) · Unigramm",bx,by-16,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    stage.text("λ = "+fmt(lambda,2)+" · α = "+fmt(alpha,2)+" · n = "+n,bx,stage.h*.9,PALETTE[0],9,"left",.85);
    stage.text("Je größer α, desto stärker zieht der BOS-Pseudo-Zähler die Kontextverteilung zur Uniform.",bx,stage.h*.95,R.isLight()?"#50607c":"#93a1c0",8,"left",.7);
  }
  return {
    draw,
    onControl:()=>{},
    readout:()=>{
      const n=Math.round(ctlNum(root,"order",2));
      const lambda=ctlNum(root,"lambda",.6);
      const alpha=ctlNum(root,"alpha",.2);
      const d=distribution(n,lambda,alpha).sort((a,b)=>b.p-a.p);
      const rows=[
        ["Kontext",n+" Token","cyan"],
        ["λ",fmt(lambda,2),"amber"],
        ["α",fmt(alpha,2),"magenta"],
        ["Top",d[0].w+" ("+pct(d[0].p,0)+")","lime"]
      ];
      return rows.map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* --------------------------------------------------------------- ballbox */
function initBallBox(stage,root){
  function build(d){
    const r=R.rand(1000+d*17);
    const dirs=[];
    for(let i=0;i<d;i++){
      const a=r()*Math.PI*2;
      dirs.push({a,x:Math.cos(a),y:Math.sin(a)});
    }
    return dirs;
  }
  function evaluate(d,theta,gate,geom){
    const dirs=build(d);
    const r=R.rand(7000+d*13);
    const N=430;
    let err=0;
    const pts=[];
    for(let n=0;n<N;n++){
      let x;
      if(gate==="and"&&r()<.25)x=Array(d).fill(1);
      else if(gate==="or"&&r()<.25)x=Array(d).fill(0);
      else x=Array.from({length:d},()=>r()<.5?1:0);
      let sx=0,sy=0,ones=0;
      for(let i=0;i<d;i++)if(x[i]){sx+=dirs[i].x;sy+=dirs[i].y;ones++;}
      const score=(geom==="ball"?Math.hypot(sx,sy):Math.max(Math.abs(sx),Math.abs(sy)))/Math.sqrt(d);
      const pred=score>theta?1:0;
      const truth=gate==="and"?(ones===d?1:0):gate==="or"?(ones>0?1:0):(ones>d/2?1:0);
      if(pred!==truth)err++;
      pts.push({x:sx/Math.sqrt(d),y:sy/Math.sqrt(d),truth,pred});
    }
    return {err:err/N,pts,dirs};
  }
  function draw(){
    stage.clear();
    const d=Math.round(ctlNum(root,"features",12));
    const theta=ctlNum(root,"threshold",.8);
    const gate=ctlSeg(root,"gate","and");
    const geom=ctlSeg(root,"geom","ball");
    const res=evaluate(d,theta,gate,geom);
    const other=evaluate(d,theta,gate,geom==="ball"?"box":"ball");
    const gw=stage.w*.56;
    const cx=gw*.5,cy=stage.h*.5,rr=Math.min(gw,stage.h)*.38;
    const X=x=>cx+x*rr/1.45;
    const Y=y=>cy-y*rr/1.45;
    stage.text((geom==="ball"?"Ball-Geometrie":"Box-Geometrie")+" · "+gate.toUpperCase(),14,18,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    res.dirs.forEach(v=>{
      stage.line(cx,cy,X(v.x),Y(v.y),R.rgba(PALETTE[1],.18),1,1);
      stage.dot(X(v.x),Y(v.y),1.8,PALETTE[1],.45);
    });
    stage.g.strokeStyle=R.rgba(PALETTE[1],.7);stage.g.lineWidth=1.2;
    if(geom==="ball"){
      stage.g.beginPath();stage.g.arc(cx,cy,theta*rr/1.45,0,6.2832);stage.g.stroke();
    }else{
      const w=theta*rr/1.45;
      stage.g.strokeRect(cx-w,cy-w,w*2,w*2);
    }
    res.pts.forEach(p=>{
      const x=X(p.x),y=Y(p.y);
      const col=p.truth===1?PALETTE[0]:PALETTE[2];
      stage.dot(x,y,2,col,.34);
      if(p.pred!==p.truth)stage.dot(x,y,3.6,PALETTE[3],.9);
    });
    stage.text("Summen der aktiven Features",cx,cy+rr+20,R.isLight()?"#50607c":"#93a1c0",9,"center",.85);
    stage.text("gelb: Fehler",14,stage.h-14,PALETTE[3],9,"left",.8);
    const bx=stage.w*.66,bw=stage.w*.26,by=stage.h*.28;
    const bars=[
      {k:geom==="ball"?"Ball":"Box",v:res.err,c:PALETTE[0]},
      {k:geom==="ball"?"Box":"Ball",v:other.err,c:PALETTE[2]}
    ];
    stage.text("Fehlerquote",bx,by-18,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    bars.forEach((b,i)=>{
      const y=by+i*stage.h*.14;
      stage.text(b.k,bx-8,y,PALETTE[3],9,"right",.9);
      stage.roundRect(bx,y-7,bw,14,7,R.isLight()?"rgba(20,26,44,.08)":"rgba(255,255,255,.07)");
      stage.roundRect(bx,y-7,bw*b.v,14,7,R.rgba(b.c,.8));
      stage.text(pct(b.v,1),bx+bw+8,y,b.c,9,"left",.9);
    });
    stage.text("θ = "+fmt(theta,2),bx,stage.h*.62,PALETTE[3],10,"left",.9);
    stage.text("d = "+d+" Features",bx,stage.h*.68,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    stage.text("Ball: ‖s‖₂ · Box: ‖s‖∞",bx,stage.h*.74,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    stage.text("Je nach Gate und Geometrie liegt die Schwelle woanders.",bx,stage.h*.8,R.isLight()?"#50607c":"#93a1c0",8,"left",.7);
  }
  return {
    draw,
    onControl:()=>{},
    readout:()=>{
      const d=Math.round(ctlNum(root,"features",12));
      const theta=ctlNum(root,"threshold",.8);
      const gate=ctlSeg(root,"gate","and");
      const geom=ctlSeg(root,"geom","ball");
      const res=evaluate(d,theta,gate,geom);
      const other=evaluate(d,theta,gate,geom==="ball"?"box":"ball");
      const rows=[
        ["Fehler",pct(res.err,1),"amber"],
        ["Ball",pct(geom==="ball"?res.err:other.err,1),"cyan"],
        ["Box",pct(geom==="box"?res.err:other.err,1),"magenta"],
        ["Features",String(d),"lime"]
      ];
      return rows.map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* ------------------------------------------------------------ resolution */
function initResolution(stage,root){
  function f(x){return .5+.26*Math.sin(x*6.2)+.15*Math.sin(x*17.3+1.2)+.07*Math.sin(x*41.7);}
  function draw(){
    stage.clear();
    const res=Math.round(ctlNum(root,"resolution",16));
    const question=ctlSeg(root,"question","trend");
    const x0=stage.w*.08,x1=stage.w*.62,y0=stage.h*.12,y1=stage.h*.86;
    const X=x=>x0+x*(x1-x0);
    const Y=v=>y1-v*(y1-y0);
    stage.g.strokeStyle=R.isLight()?"rgba(20,26,44,.1)":"rgba(255,255,255,.07)";
    stage.g.lineWidth=1;
    stage.g.strokeRect(x0,y0,x1-x0,y1-y0);
    stage.g.beginPath();
    for(let i=0;i<=300;i++){
      const x=i/300;
      const px=X(x),py=Y(f(x));
      if(i===0)stage.g.moveTo(px,py);else stage.g.lineTo(px,py);
    }
    stage.g.strokeStyle=R.rgba(PALETTE[1],.45);stage.g.lineWidth=1.4;stage.g.setLineDash([4,4]);stage.g.stroke();stage.g.setLineDash([]);
    const approx=x=>{
      const b=Math.min(res-1,Math.floor(x*res));
      return f((b+.5)/res);
    };
    stage.g.beginPath();
    for(let i=0;i<=300;i++){
      const x=i/300;
      const px=X(x),py=Y(approx(x));
      if(i===0)stage.g.moveTo(px,py);else stage.g.lineTo(px,py);
    }
    stage.g.strokeStyle=PALETTE[0];stage.g.lineWidth=2.4;stage.g.stroke();
    const errX0=stage.w*.7,bw=stage.w*.22;
    const metrics=[];
    let pe=0;
    for(let i=0;i<=200;i++){const x=i/200;pe+=(f(x)-approx(x))**2;}
    pe=Math.sqrt(pe/201);
    for(const w of [3,8,16]){
      let e=0,n=0;
      for(let i=0;i<=100;i++){
        const x=i/100;
        let a=0,b=0,c=0;
        for(let j=0;j<w;j++){
          const xx=R.clamp(x+(j/w-1)*.08,0,1);
          a+=f(xx);b+=approx(xx);c++;
        }
        e+=Math.abs(a/c-b/c);n++;
      }
      metrics.push({w,e:e/n});
    }
    const trend=metrics[0].e;
    stage.text("Auflösung "+res,x0,y0-12,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    stage.text("wahr",x0,y1+16,R.isLight()?"#50607c":"#93a1c0",8,"left",.6);
    stage.text("Modell",x1,y1+16,PALETTE[0],8,"right",.85);
    stage.text("Fehler",errX0,stage.h*.18,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    const rows=[
      {k:"Detail",v:pe,c:PALETTE[2]},
      {k:"Trend",v:trend,c:PALETTE[3]}
    ];
    rows.forEach((r,i)=>{
      const y=stage.h*.28+i*stage.h*.16;
      stage.text(r.k,errX0-8,y,PALETTE[3],9,"right",.9);
      stage.roundRect(errX0,y-6,bw,12,6,R.isLight()?"rgba(20,26,44,.08)":"rgba(255,255,255,.07)");
      stage.roundRect(errX0,y-6,bw*Math.min(1,r.v*4),12,6,R.rgba(r.c,.8));
      stage.text(fmt(r.v,3),errX0+bw+7,y,r.c,9,"left",.9);
    });
    stage.text(question==="trend"?"Die Frage entscheidet, welche Auflösung zählt.":"Details brauchen mehr Auflösung als der Trend.",errX0,stage.h*.62,PALETTE[0],9,"left",.85);
    stage.text("Ein Modell ist eine Grobkorung der Welt.",errX0,stage.h*.68,R.isLight()?"#50607c":"#93a1c0",9,"left",.75);
  }
  return {
    draw,
    onControl:()=>{},
    readout:()=>{
      const res=Math.round(ctlNum(root,"resolution",16));
      const question=ctlSeg(root,"question","trend");
      let pe=0;
      for(let i=0;i<=200;i++){
        const x=i/200;
        const b=Math.min(res-1,Math.floor(x*res));
        pe+=(f(x)-f((b+.5)/res))**2;
      }
      pe=Math.sqrt(pe/201);
      let e=0,n=0;
      for(let i=0;i<=100;i++){
        const x=i/100;
        let a=0,b=0,c=0;
        for(let j=0;j<3;j++){
          const xx=R.clamp(x+(j/3-1)*.08,0,1);
          const bin=Math.min(res-1,Math.floor(xx*res));
          a+=f(xx);b+=f((bin+.5)/res);c++;
        }
        e+=Math.abs(a/c-b/c);n++;
      }
      const trend=e/n;
      const rows=[
        ["Auflösung",String(res),"cyan"],
        ["Detail",fmt(pe,3),"magenta"],
        ["Trend",fmt(trend,3),"amber"],
        ["Frage",question==="trend"?"Trend":"Detail","lime"]
      ];
      return rows.map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* ------------------------------------------------------------------ gauge */
function initGauge(stage,root){
  const phi=(1+Math.sqrt(5))/2;
  const raw=[[-1,phi,0],[1,phi,0],[-1,-phi,0],[1,-phi,0],[0,-1,phi],[0,1,phi],[0,-1,-phi],[0,1,-phi],[phi,0,-1],[phi,0,1],[-phi,0,-1],[-phi,0,1]];
  const verts=raw.map(v=>{const n=Math.hypot(...v);return v.map(x=>x/n);});
  const edges=[];
  for(let i=0;i<verts.length;i++)for(let j=i+1;j<verts.length;j++){
    const d=Math.hypot(verts[i][0]-verts[j][0],verts[i][1]-verts[j][1],verts[i][2]-verts[j][2]);
    if(d<1.2)edges.push([i,j]);
  }
  function rot(v,ay,ax){
    let [x,y,z]=v;
    let c=Math.cos(ay),s=Math.sin(ay);
    let x1=c*x+s*z,z1=-s*x+c*z;
    c=Math.cos(ax);s=Math.sin(ax);
    let y1=c*y-s*z1,z2=s*y+c*z1;
    return [x1,y1,z2];
  }
  function draw(t){
    stage.clear();
    const g=ctlNum(root,"gauge",0);
    const equiv=ctlSeg(root,"equiv","on")==="on";
    const cx=stage.w*.36,cy=stage.h*.5,scale=Math.min(stage.w,stage.h)*.3;
    const ay=t*.18,ax=.35;
    const p=verts.map(v=>rot(v,ay,ax));
    const px=v=>cx+v[0]*scale,py=v=>cy-v[1]*scale;
    edges.forEach(([i,j])=>{
      const za=(p[i][2]+p[j][2])/2;
      stage.line(px(p[i]),py(p[i]),px(p[j]),py(p[j]),R.rgba(PALETTE[1],.18+.22*(za+1)/2),1+.4*(za+1)/2,.9);
    });
    p.forEach((v,i)=>{
      stage.dot(px(v),py(v),2.2,PALETTE[1],.5);
    });
    const hi=0;
    const n=p[hi];
    let up=[0,1,0];
    if(Math.abs(n[1])>.95)up=[1,0,0];
    let t1=[n[1]*up[2]-n[2]*up[1],n[2]*up[0]-n[0]*up[2],n[0]*up[1]-n[1]*up[0]];
    const tn=Math.hypot(...t1);t1=t1.map(x=>x/tn);
    const t2=[n[1]*t1[2]-n[2]*t1[1],n[2]*t1[0]-n[0]*t1[2],n[0]*t1[1]-n[1]*t1[0]];
    const sigA=.55;
    const sdir=t1.map((x,k)=>x*Math.cos(sigA)+t2[k]*Math.sin(sigA));
    const fA=equiv?sigA:g;
    const fdir=t1.map((x,k)=>x*Math.cos(fA)+t2[k]*Math.sin(fA));
    const hx=px(n),hy=py(n);
    const proj=v=>{const q=[n[0]+v[0]*.55,n[1]+v[1]*.55,n[2]+v[2]*.55];return {x:px(q),y:py(q)};};
    const ps=proj(sdir),pf=proj(fdir);
    stage.arrow(hx,hy,ps.x,ps.y,PALETTE[0],2.4,.95);
    stage.arrow(hx,hy,pf.x,pf.y,PALETTE[3],2.4,.95);
    stage.text("Signal",ps.x+8,ps.y,PALETTE[0],9,"left",.9);
    stage.text("Filter",pf.x+8,pf.y,PALETTE[3],9,"left",.9);
    const response=Math.abs(Math.cos(sigA-fA));
    const bx=stage.w*.7,bw=stage.w*.22,by=stage.h*.28;
    stage.text("Antwort",bx,by-16,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    stage.roundRect(bx,by,bw,12,6,R.isLight()?"rgba(20,26,44,.08)":"rgba(255,255,255,.07)");
    stage.roundRect(bx,by,bw*response,12,6,equiv?PALETTE[0]:PALETTE[2]);
    stage.text(pct(response),bx+bw+8,by+6,equiv?PALETTE[0]:PALETTE[2],10,"left",.9);
    stage.text("Gauge "+fmt(g,2),bx,by+32,PALETTE[3],9,"left",.9);
    stage.text(equiv?"Filter dreht mit dem Gauge":"Filter bleibt im festen Gauge",bx,by+48,R.isLight()?"#50607c":"#93a1c0",8,"left",.75);
    stage.text("Ikosaeder als Annäherung an die Sphäre",14,18,R.isLight()?"#50607c":"#93a1c0",9,"left",.8);
  }
  return {
    draw,
    onControl:()=>{},
    readout:()=>{
      const g=ctlNum(root,"gauge",0);
      const equiv=ctlSeg(root,"equiv","on")==="on";
      const response=equiv?1:Math.abs(Math.cos(.55-g));
      const rows=[
        ["Gauge",fmt(g,2),"amber"],
        ["Antwort",pct(response,1),"cyan"],
        ["Modus",equiv?"äquivariant":"fest","lime"],
        ["Fläche","12 Ecken","magenta"]
      ];
      return rows.map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* -------------------------------------------------------------------- gdl */
function initGdl(stage,root){
  const N=7;
  function pattern(){
    const p=Array.from({length:N},()=>Array(N).fill(0));
    for(let y=2;y<=4;y++)for(let x=2;x<=4;x++)p[y][x]=1;
    p[2][3]=.7;p[3][2]=.7;p[4][3]=.7;
    return p;
  }
  function transform(p,domain,u){
    if(domain==="grid"){
      const s=Math.round(u*3);
      return p.map(r=>r.map((_,x)=>r[Math.min(N-1,Math.max(0,x-s))]||0));
    }
    if(domain==="group"){
      const k=Math.round(u*3)%4;
      let a=p;
      for(let r=0;r<k;r++){
        const b=Array.from({length:N},()=>Array(N).fill(0));
        for(let y=0;y<N;y++)for(let x=0;x<N;x++)b[x][N-1-y]=a[y][x];
        a=b;
      }
      return a;
    }
    if(domain==="graph"){
      const r=R.rand(17+Math.floor(u*4));
      const perm=[...Array(N).keys()].sort(()=>r()-.5);
      const b=Array.from({length:N},()=>Array(N).fill(0));
      for(let y=0;y<N;y++)for(let x=0;x<N;x++)b[perm[y]][perm[x]]=p[y][x];
      return b;
    }
    const k=Math.round(u*3)%4;
    let a=p;
    for(let r=0;r<k;r++){
      const b=Array.from({length:N},()=>Array(N).fill(0));
      for(let y=0;y<N;y++)for(let x=0;x<N;x++)b[x][N-1-y]=a[y][x];
      a=b;
    }
    return a;
  }
  function drawGrid(p,cx,cy,cell,alpha=1){
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const v=p[y][x];
      stage.roundRect(cx+x*cell,cy+y*cell,cell-2,cell-2,3,R.rgba(v>0?PALETTE[0]:R.isLight()?"#172033":"#ffffff",v>0?.18*alpha+v*.35*alpha:.04*alpha),R.isLight()?"rgba(20,26,44,.08)":"rgba(255,255,255,.05)");
    }
  }
  function draw(){
    stage.clear();
    const domain=ctlSeg(root,"domain","grid");
    const u=ctlNum(root,"transform",0);
    const equiv=ctlSeg(root,"equiv","on")==="on";
    const p=pattern();
    const q=transform(p,domain,u);
    const cell=Math.min(stage.w*.34,stage.h*.08);
    const ax=stage.w*.1,ay=stage.h*.2;
    const bx=stage.w*.56,by=stage.h*.2;
    stage.text("Eingabe",ax,ay-12,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    stage.text(equiv?"äquivariante Antwort":"feste Antwort",bx,by-12,equiv?PALETTE[0]:PALETTE[2],9,"left",.9);
    drawGrid(p,ax,ay,cell);
    drawGrid(q,bx,by,cell);
    let sw=0,sx=0,sy=0;
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){sw+=q[y][x];sx+=q[y][x]*x;sy+=q[y][x]*y;}
    const ccx=Math.min(N-2,Math.max(1,Math.round(sw?sx/sw:3)));
    const ccy=Math.min(N-2,Math.max(1,Math.round(sw?sy/sw:3)));
    const wx=equiv?ccx:3,wy=equiv?ccy:3;
    const rw=3*cell;
    const rx=bx+(wx-1)*cell;
    const ry=by+(wy-1)*cell;
    stage.g.strokeStyle=equiv?PALETTE[0]:PALETTE[2];
    stage.g.lineWidth=1.6;stage.g.globalAlpha=.85;
    stage.g.strokeRect(rx,ry,rw,rw);stage.g.globalAlpha=1;
    stage.text("Fenster",rx+rw/2,ry-6,equiv?PALETTE[0]:PALETTE[2],8,"center",.8);
    const label=domain==="grid"?"Translation":domain==="group"?"Rotation":domain==="graph"?"Permutation":"Gauge";
    stage.text(label+" · u = "+fmt(u,2),(ax+bx+rw)/2,ay+7*cell+22,PALETTE[3],9,"center",.9);
    stage.text("Die Antwort sitzt auf demselben Muster, egal wie es verschoben wird.",stage.w*.5,stage.h*.92,R.isLight()?"#50607c":"#93a1c0",8,"center",.72);
  }
  return {
    draw,
    onControl:()=>{},
    readout:()=>{
      const domain=ctlSeg(root,"domain","grid");
      const u=ctlNum(root,"transform",0);
      const equiv=ctlSeg(root,"equiv","on")==="on";
      const rows=[
        ["Domäne",domain==="grid"?"Grid":domain==="group"?"Gruppe":domain==="graph"?"Graph":"Gauge","cyan"],
        ["Transformation",fmt(u,2),"amber"],
        ["Modus",equiv?"äquivariant":"fest","lime"],
        ["Antwort","3×3","magenta"]
      ];
      return rows.map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* ------------------------------------------------------------ gauge intro */
function initGaugeIntro(stage,root){
  function draw(){
    stage.clear();
    const g=ctlNum(root,"gauge",0);
    const cx=stage.w*.22,cy=stage.h*.52,r=Math.min(stage.w,stage.h)*.2;
    stage.text("Physik",cx,cy-r-20,R.isLight()?"#50607c":"#93a1c0",9,"center",.85);
    stage.g.strokeStyle=R.rgba(PALETTE[0],.2);stage.g.lineWidth=1;
    stage.g.beginPath();stage.g.arc(cx,cy,r+24,0,6.2832);stage.g.stroke();
    stage.arrow(cx,cy,cx+Math.cos(.7)*r,cy-Math.sin(.7)*r,PALETTE[0],3.2,.95);
    stage.text("unverändert",cx,cy+r+34,R.isLight()?"#50607c":"#93a1c0",9,"center",.75);
    const bx=stage.w*.66,by=stage.h*.5;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const x=bx+i*72,y=by+j*62;
      const a=g*(.45*i+.22*j);
      stage.line(x,y,x+Math.cos(a)*17,y-Math.sin(a)*17,PALETTE[1],1.2,.45);
      stage.line(x,y,x+Math.cos(a+Math.PI/2)*17,y-Math.sin(a+Math.PI/2)*17,PALETTE[1],1.2,.45);
    }
    const la=.7-g;
    stage.arrow(bx,by,bx+Math.cos(la)*r,by-Math.sin(la)*r,PALETTE[3],3.2,.95);
    stage.text("Koordinaten",bx,by-r-20,R.isLight()?"#50607c":"#93a1c0",9,"center",.85);
    stage.text("ändern sich",bx,by+r+34,R.isLight()?"#50607c":"#93a1c0",9,"center",.75);
    stage.text("Die Eichwahl ist die Freiheit, an jedem Punkt eine andere Basis zu wählen.",stage.w*.5,stage.h*.92,R.isLight()?"#50607c":"#93a1c0",9,"center",.8);
  }
  return {
    draw,onControl:()=>{},
    readout:()=>{
      const g=ctlNum(root,"gauge",0);
      const rows=[
        ["Eichwahl",fmt(g,2),"amber"],
        ["Physik","0,70","cyan"],
        ["Koordinaten",fmt(.7-g,2),"magenta"],
        ["Freiheit","1 Winkel","lime"]
      ];
      return rows.map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* ------------------------------------------------------------ local phase */
function initLocalPhase(stage,root){
  function draw(){
    stage.clear();
    const local=ctlSeg(root,"mode","local")==="local";
    const k=ctlNum(root,"gradient",.5);
    const A=ctlNum(root,"connection",.5);
    const x0=stage.w*.08,x1=stage.w*.92,y=stage.h*.4,N=9;
    for(let i=0;i<N;i++){
      const x=x0+(x1-x0)*i/(N-1);
      const phase=local?k*(i/(N-1))*6.2832:0;
      const hot=i===3||i===6;
      const col=hot?PALETTE[0]:PALETTE[1];
      stage.dot(x,y,hot?4:2.4,col,hot?.9:.55);
      stage.arrow(x,y,x+Math.cos(-phase)*15,y+Math.sin(-phase)*15,col,1.5,hot?.9:.6);
    }
    const xA=x0+(x1-x0)*3/(N-1),xB=x0+(x1-x0)*6/(N-1);
    stage.line(xA,y+28,xB,y+28,PALETTE[3],1.2,.7);
    stage.text("A",xA,y+42,PALETTE[0],9,"center",.9);
    stage.text("B",xB,y+42,PALETTE[0],9,"center",.9);
    const dx=(xB-xA)/(x1-x0);
    const dphi=local?k*dx*6.2832:0;
    const cov=dphi-A*dx*6.2832;
    stage.text("Phase bei A und B vergleichen",stage.w*.5,stage.h*.1,R.isLight()?"#50607c":"#93a1c0",9,"center",.85);
    const bx=stage.w*.32,bw=stage.w*.36,by=stage.h*.62;
    const rows=[
      {k:"Δφ",v:dphi,c:PALETTE[2]},
      {k:"Dφ = Δφ − A",v:Math.abs(cov),c:PALETTE[0]}
    ];
    rows.forEach((r,i)=>{
      const yy=by+i*stage.h*.1;
      stage.text(r.k,bx-8,yy,PALETTE[3],9,"right",.9);
      stage.roundRect(bx,yy-5,bw,10,5,R.isLight()?"rgba(20,26,44,.08)":"rgba(255,255,255,.07)");
      stage.roundRect(bx,yy-5,bw*Math.min(1,r.v/2),10,5,R.rgba(r.c,.8));
      stage.text(fmt(r.v,2),bx+bw+8,yy,r.c,9,"left",.9);
    });
    stage.text(local?"lokal: Die Phase hängt vom Ort ab.":"global: Überall dieselbe Phase.",bx,stage.h*.86,PALETTE[0],9,"left",.85);
    stage.text("Die Verbindung A sagt, wie man Phasen an verschiedenen Punkten vergleicht.",bx,stage.h*.91,R.isLight()?"#50607c":"#93a1c0",8,"left",.75);
  }
  return {
    draw,onControl:()=>{},
    readout:()=>{
      const local=ctlSeg(root,"mode","local")==="local";
      const k=ctlNum(root,"gradient",.5);
      const A=ctlNum(root,"connection",.5);
      const dx=.375;
      const dphi=local?k*dx*6.2832:0;
      const cov=dphi-A*dx*6.2832;
      const rows=[
        ["Modus",local?"lokal":"global","cyan"],
        ["Δφ",fmt(dphi,2),"magenta"],
        ["A",fmt(A,2),"amber"],
        ["Dφ",fmt(Math.abs(cov),2),"lime"]
      ];
      return rows.map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* --------------------------------------------------------------- holonomy */
function initHolonomy(stage,root){
  function draw(){
    stage.clear();
    const flux=ctlNum(root,"curvature",.5);
    const t=ctlNum(root,"path",0);
    const cx=stage.w*.36,cy=stage.h*.5,r=Math.min(stage.w,stage.h)*.26;
    stage.g.fillStyle=R.rgba(PALETTE[1],.04);stage.g.beginPath();stage.g.arc(cx,cy,r,0,6.2832);stage.g.fill();
    stage.g.strokeStyle=R.rgba(PALETTE[1],.35);stage.g.lineWidth=1.2;stage.g.beginPath();stage.g.arc(cx,cy,r,0,6.2832);stage.g.stroke();
    const a=-Math.PI/2+t*6.2832;
    const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;
    const sx=cx,sy=cy-r;
    stage.g.setLineDash([5,5]);stage.g.strokeStyle=R.rgba(PALETTE[1],.5);stage.g.lineWidth=1.6;
    stage.g.beginPath();stage.g.moveTo(sx,sy);stage.g.lineTo(sx+Math.cos(-.5)*32,sy+Math.sin(-.5)*32);stage.g.stroke();stage.g.setLineDash([]);
    const va=-.5+flux*t*6.2832;
    stage.arrow(x,y,x+Math.cos(va)*34,y+Math.sin(va)*34,PALETTE[0],2.6,.95);
    stage.dot(x,y,5,PALETTE[3],.9);
    stage.text("Start",sx,sy-12,PALETTE[1],9,"center",.8);
    stage.text("Holonomie",stage.w*.72,stage.h*.32,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    const total=flux*6.2832;
    stage.text("nach vollem Umlauf",stage.w*.72,stage.h*.42,R.isLight()?"#50607c":"#93a1c0",9,"left",.75);
    stage.text(fmt(total,2)+" rad",stage.w*.72,stage.h*.5,PALETTE[3],16,"left",.95);
    stage.text("Der Vektor kommt gedreht zurück. Die Drehung ist die eingeschlossene Krümmung.",stage.w*.72,stage.h*.58,R.isLight()?"#50607c":"#93a1c0",9,"left",.75);
    stage.text("Weg "+pct(t,0)+" · Krümmung "+fmt(flux,2),stage.w*.72,stage.h*.66,R.isLight()?"#50607c":"#93a1c0",9,"left",.75);
  }
  return {
    draw,onControl:()=>{},
    readout:()=>{
      const flux=ctlNum(root,"curvature",.5);
      const t=ctlNum(root,"path",0);
      const rows=[
        ["Weg",pct(t,0),"cyan"],
        ["Krümmung",fmt(flux,2),"magenta"],
        ["Winkel",fmt(flux*t*6.2832,2),"amber"],
        ["Umlauf",t>=1?"voll":"offen","lime"]
      ];
      return rows.map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* -------------------------------------------------------------- covariant */
function initCovariant(stage,root){
  function draw(){
    stage.clear();
    const slope=ctlNum(root,"slope",.6);
    const A=ctlNum(root,"connection",.6);
    const x0=stage.w*.1,x1=stage.w*.62,y0=stage.h*.16,y1=stage.h*.8;
    const X=x=>x0+x*(x1-x0);
    const Y=v=>y1-v*.55*(y1-y0);
    stage.g.strokeStyle=R.isLight()?"rgba(20,26,44,.1)":"rgba(255,255,255,.07)";
    stage.g.strokeRect(x0,y0,x1-x0,y1-y0);
    stage.g.beginPath();stage.g.moveTo(X(0),Y(0));stage.g.lineTo(X(1),Y(slope));stage.g.strokeStyle=PALETTE[1];stage.g.lineWidth=2.2;stage.g.stroke();
    const tx=.55,ty=slope*tx;
    stage.dot(X(tx),Y(ty),5,PALETTE[3],.9);
    stage.line(X(tx)-40,Y(ty)-slope*40*.55*(y1-y0)/(x1-x0)*1,X(tx)+40,Y(ty)+slope*40*.55*(y1-y0)/(x1-x0),PALETTE[3],1.4,.8);
    stage.text("φ(x)",X(1)-2,Y(slope)-12,PALETTE[1],9,"right",.8);
    stage.text("x",X(1)+8,y1,R.isLight()?"#50607c":"#93a1c0",9,"left",.8);
    const bx=stage.w*.7,bw=stage.w*.22,by=stage.h*.3;
    const rows=[
      {k:"∂φ",v:slope,c:PALETTE[2]},
      {k:"Dφ",v:Math.abs(slope-A),c:PALETTE[0]}
    ];
    stage.text("Ableitung",bx,by-18,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    rows.forEach((r,i)=>{
      const yy=by+i*stage.h*.12;
      stage.text(r.k,bx-8,yy,PALETTE[3],9,"right",.9);
      stage.roundRect(bx,yy-6,bw,12,6,R.isLight()?"rgba(20,26,44,.08)":"rgba(255,255,255,.07)");
      stage.roundRect(bx,yy-6,bw*Math.min(1,r.v),12,6,R.rgba(r.c,.8));
      stage.text(fmt(r.v,2),bx+bw+8,yy,r.c,9,"left",.9);
    });
    stage.text("A = "+fmt(A,2),bx,stage.h*.58,PALETTE[3],9,"left",.9);
    stage.text("Dφ = ∂φ − A",bx,stage.h*.64,R.isLight()?"#50607c":"#93a1c0",9,"left",.85);
    stage.text("Die kovariante Ableitung vergleicht Nachbarpunkte mit der Verbindung.",bx,stage.h*.7,R.isLight()?"#50607c":"#93a1c0",8,"left",.72);
    stage.text("Die Verbindung ist das Eichfeld.",bx,stage.h*.75,PALETTE[0],9,"left",.85);
  }
  return {
    draw,onControl:()=>{},
    readout:()=>{
      const slope=ctlNum(root,"slope",.6);
      const A=ctlNum(root,"connection",.6);
      const rows=[
        ["∂φ",fmt(slope,2),"magenta"],
        ["A",fmt(A,2),"amber"],
        ["Dφ",fmt(Math.abs(slope-A),2),"cyan"],
        ["Invariant",Math.abs(slope-A)<.01?"ja":"nein","lime"]
      ];
      return rows.map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* --------------------------------------------------------------- aharonov */
function initAharonov(stage,root){
  function draw(){
    stage.clear();
    const flux=ctlNum(root,"flux",.4);
    const cx=stage.w*.26,cy=stage.h*.5,r=Math.min(stage.w,stage.h)*.2;
    stage.g.fillStyle=R.rgba(PALETTE[1],.05);stage.g.beginPath();stage.g.arc(cx,cy,r*.55,0,6.2832);stage.g.fill();
    stage.g.strokeStyle=R.rgba(PALETTE[1],.5);stage.g.lineWidth=1.4;stage.g.beginPath();stage.g.arc(cx,cy,r*.55,0,6.2832);stage.g.stroke();
    stage.text("Solenoid",cx,cy+r*.55+16,PALETTE[1],9,"center",.8);
    const path=(rr,up)=>{
      stage.g.beginPath();
      for(let i=0;i<=60;i++){
        const a=Math.PI*(i/60);
        const x=cx+Math.cos(a)*rr,y=cy+(up?-1:1)*Math.sin(a)*rr*.55;
        if(i===0)stage.g.moveTo(x,y);else stage.g.lineTo(x,y);
      }
      stage.g.strokeStyle=up?PALETTE[0]:PALETTE[2];stage.g.lineWidth=2;stage.g.stroke();
    };
    path(r,true);path(r,false);
    stage.text("zwei Wege",cx,cy-r-14,R.isLight()?"#50607c":"#93a1c0",9,"center",.8);
    const sx=stage.w*.55,sw=stage.w*.38,sy=stage.h*.22,sh=stage.h*.56;
    stage.g.strokeStyle=R.isLight()?"rgba(20,26,44,.12)":"rgba(255,255,255,.1)";
    stage.g.strokeRect(sx,sy,sw,sh);
    for(let x=0;x<=sw;x+=3){
      const v=.5+.5*Math.cos(x*.085+flux*6.2832);
      stage.line(sx+x,sy,sx+x,sy+sh,R.rgba(PALETTE[0],.08+.45*v),2,1);
    }
    stage.text("Interferenzmuster",sx+sw/2,sy-14,R.isLight()?"#50607c":"#93a1c0",9,"center",.85);
    stage.text("Fluss "+fmt(flux,2)+" · Phase "+fmt(flux*6.2832,2),sx,stage.h*.88,PALETTE[3],9,"left",.9);
    stage.text("Das Muster verschiebt sich, obwohl das Feld außerhalb des Solenoids null ist.",sx,stage.h*.93,R.isLight()?"#50607c":"#93a1c0",8,"left",.72);
  }
  return {
    draw,onControl:()=>{},
    readout:()=>{
      const flux=ctlNum(root,"flux",.4);
      const rows=[
        ["Fluss",fmt(flux,2),"amber"],
        ["Phase",fmt(flux*6.2832,2),"cyan"],
        ["Muster","verschoben","magenta"],
        ["Feld außen","0","lime"]
      ];
      return rows.map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

/* --------------------------------------------------------------- standard */
function initStandard(stage,root){
  function draw(t){
    stage.clear();
    const g=ctlSeg(root,"group","u1");
    const cx=stage.w*.36,cy=stage.h*.5;
    if(g==="u1"){
      const r=Math.min(stage.w,stage.h)*.22;
      stage.g.strokeStyle=R.rgba(PALETTE[0],.3);stage.g.lineWidth=1.2;stage.g.beginPath();stage.g.arc(cx,cy,r,0,6.2832);stage.g.stroke();
      const a=t*.7;
      stage.dot(cx+Math.cos(a)*r,cy-Math.sin(a)*r,6,PALETTE[0],.95);
      stage.arrow(cx,cy,cx+Math.cos(a)*r,cy-Math.sin(a)*r,PALETTE[0],1.6,.35);
      stage.text("U(1)",cx,cy+r+26,PALETTE[0],18,"center",.95);
      stage.text("Kreis · eine Phase",cx,cy+r+50,R.isLight()?"#50607c":"#93a1c0",9,"center",.8);
    }else if(g==="su2"){
      const r=Math.min(stage.w,stage.h)*.22;
      stage.g.strokeStyle=R.rgba(PALETTE[1],.3);stage.g.lineWidth=1;stage.g.beginPath();stage.g.arc(cx,cy,r,0,6.2832);stage.g.stroke();
      for(let i=-2;i<=2;i++){
        stage.g.beginPath();stage.g.ellipse(cx,cy,r,Math.abs(i)*r*.2,0,0,6.2832);stage.g.strokeStyle=R.rgba(PALETTE[1],.12);stage.g.stroke();
      }
      const a=t*.7;
      stage.arrow(cx,cy,cx+Math.cos(a)*r*.8,cy-Math.sin(a)*r*.8,PALETTE[1],2.2,.9);
      stage.text("SU(2)",cx,cy+r+26,PALETTE[1],18,"center",.95);
      stage.text("Sphäre · drei Bosonen",cx,cy+r+50,R.isLight()?"#50607c":"#93a1c0",9,"center",.8);
    }else{
      const r=Math.min(stage.w,stage.h)*.24;
      const pts=[-Math.PI/2,Math.PI/6,Math.PI*5/6].map(a=>({x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r}));
      stage.line(pts[0].x,pts[0].y,pts[1].x,pts[1].y,R.rgba(PALETTE[2],.6),1.6,.9);
      stage.line(pts[1].x,pts[1].y,pts[2].x,pts[2].y,R.rgba(PALETTE[1],.6),1.6,.9);
      stage.line(pts[2].x,pts[2].y,pts[0].x,pts[0].y,R.rgba(PALETTE[0],.6),1.6,.9);
      pts.forEach((p,i)=>stage.dot(p.x,p.y,9,[PALETTE[0],PALETTE[1],PALETTE[2]][i],.9));
      stage.text("SU(3)",cx,cy+r+26,PALETTE[2],18,"center",.95);
      stage.text("Farbe · acht Gluonen",cx,cy+r+50,R.isLight()?"#50607c":"#93a1c0",9,"center",.8);
    }
    stage.text("Die Gruppe sagt, welche lokale Symmetrie erlaubt ist.",stage.w*.5,stage.h*.9,R.isLight()?"#50607c":"#93a1c0",9,"center",.8);
  }
  return {
    draw,onControl:()=>{},
    readout:()=>{
      const g=ctlSeg(root,"group","u1");
      const rows=[
        ["Gruppe",g==="u1"?"U(1)":g==="su2"?"SU(2)":"SU(3)","cyan"],
        ["Kraft",g==="u1"?"elektromagnetisch":g==="su2"?"schwach":"stark","amber"],
        ["Bosonen",g==="u1"?"1 (Photon)":g==="su2"?"3 (W, Z)":"8 (Gluonen)","lime"],
        ["Raum",g==="u1"?"Kreis":g==="su2"?"Sphäre":"Farbe","magenta"]
      ];
      return rows.map(s=>'<div class="stat"><span class="k">'+s[0]+'</span><span class="v '+s[2]+'">'+s[1]+'</span></div>').join("");
    }
  };
}

const LABS={
  topology:initTopology,
  persistence:initPersistence,
  gap:initGap,
  induction:initInduction,
  othello:initOthello,
  dissonance:initDissonance,
  linear:initLinear,
  fewshot:initFewshot,
  imagine:initImagine,
  floors:initFloors,
  ngram:initNgram,
  ballbox:initBallBox,
  resolution:initResolution,
  gauge:initGauge,
  gdl:initGdl,
  gaugeintro:initGaugeIntro,
  localphase:initLocalPhase,
  holonomy:initHolonomy
};

function boot(){
  const saved=localStorage.getItem("paperlab-theme");
  if(saved==="light")document.documentElement.classList.add("light");
  const btn=document.getElementById("themeBtn");
  if(btn){
    const label=()=>{btn.textContent=R.isLight()?"☾":"☀";btn.setAttribute("aria-label",R.isLight()?"Dunkles Design":"Helles Design");};
    label();
    btn.addEventListener("click",()=>{
      document.documentElement.classList.toggle("light");
      localStorage.setItem("paperlab-theme",R.isLight()?"light":"dark");
      label();
    });
  }
  const bar=document.getElementById("progress");
  if(bar){
    const upd=()=>{
      const h=document.documentElement;
      const max=h.scrollHeight-h.clientHeight;
      bar.style.width=(max>0?(h.scrollTop/max)*100:0)+"%";
    };
    addEventListener("scroll",upd,{passive:true});
    addEventListener("resize",upd);
    upd();
  }
  if("IntersectionObserver" in window){
    const io=new IntersectionObserver(es=>{
      es.forEach(e=>{if(e.isIntersecting)e.target.classList.add("in");});
    },{rootMargin:"0px 0px -12% 0px",threshold:.08});
    document.querySelectorAll(".reveal").forEach(el=>io.observe(el));
    const links=[...document.querySelectorAll(".rail a")];
    const secs=links.map(a=>document.querySelector(a.getAttribute("href"))).filter(Boolean);
    const so=new IntersectionObserver(es=>{
      es.forEach(e=>{
        if(!e.isIntersecting)return;
        const id="#"+e.target.id;
        links.forEach(a=>a.classList.toggle("active",a.getAttribute("href")===id));
      });
    },{rootMargin:"-35% 0px -55% 0px"});
    secs.forEach(s=>so.observe(s));
  }else{
    document.querySelectorAll(".reveal").forEach(el=>el.classList.add("in"));
  }
  startLabs();
}

if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);
else boot();

})();
