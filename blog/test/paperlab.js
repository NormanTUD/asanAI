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
    stage.text("P(cold) = "+pct(cur),stage.w*.76,stage.h*.37,PALETTE[3],12,"left",1);
    stage.text("Kontext "+Math.round(ctlNum(root,"context",8))+" Token",stage.w*.76,stage.h*.43,R.isLight()?"#50607c":"#93a1c0",10,"left",.9);
    stage.text("Induktionskopf "+(ctlSeg(root,"head","on")==="on"?"an":"aus"),stage.w*.76,stage.h*.48,R.isLight()?"#50607c":"#93a1c0",10,"left",.9);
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

const LABS={
  topology:initTopology,
  persistence:initPersistence,
  gap:initGap,
  induction:initInduction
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
