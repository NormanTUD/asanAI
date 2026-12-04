(function(){
"use strict";

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const PAL = {sand:"#e8c07a",coral:"#ff8a6b",teal:"#5ee7d0",ink:"#06080f",text:"#e8eefc",muted:"#93a1c0",faint:"#64718f"};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const light=()=>document.documentElement.classList.contains("light");

function stage(canvas){
  const g=canvas.getContext("2d");
  let w=1,h=1,dpr=1;
  function resize(){
    const r=canvas.getBoundingClientRect();
    dpr=Math.min(2,devicePixelRatio||1);
    w=Math.max(280,r.width||600);
    h=Math.max(220,r.height||400);
    canvas.width=Math.round(w*dpr);
    canvas.height=Math.round(h*dpr);
    g.setTransform(dpr,0,0,dpr,0,0);
  }
  resize();
  if(window.ResizeObserver)new ResizeObserver(resize).observe(canvas.parentElement||canvas);
  return {c:canvas,g,get w(){return w},get h(){return h},resize};
}

function dot(g,x,y,r,c,a=1){
  g.globalAlpha=a;g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,6.2832);g.fill();g.globalAlpha=1;
}
function line(g,x1,y1,x2,y2,c,w=1,a=1){
  g.globalAlpha=a;g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.globalAlpha=1;
}
function grid(s,pad=0.08){
  const S=Math.min(s.w,s.h)*(0.5-pad);
  return {cx:s.w/2,cy:s.h/2,S,x:x=>s.w/2+x*S,y:y=>s.h/2-y*S};
}
function glow(g,x,y,r,c,a=1){
  const q=g.createRadialGradient(x,y,0,x,y,r);
  q.addColorStop(0,rgba(c,Math.min(1,a)));
  q.addColorStop(1,rgba(c,0));
  g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);
}
function rgba(hex,a){
  const h=hex.replace("#","");
  const n=parseInt(h.length===3?h.split("").map(c=>c+c).join(""):h,16);
  return "rgba("+((n>>16)&255)+","+((n>>8)&255)+","+(n&255)+","+a+")";
}

/* hero */
(function(){
  const cv=document.getElementById("heroArena");
  if(!cv)return;
  const s=stage(cv);
  const rnd=(()=>{let a=7;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;}})();
  const fields=Array.from({length:8},(_,i)=>({x:(rnd()-.5)*1.45,y:(rnd()-.5)*1.25,r:.13+rnd()*.16,c:i}));
  const path=Array.from({length:140},(_,i)=>{const t=i/139*6.283;return {x:Math.sin(t*1.4)*.58+Math.sin(t*3.1)*.09,y:Math.cos(t*1.1)*.42+Math.sin(t*2.3)*.08}});
  function draw(t){
    s.g.clearRect(0,0,s.w,s.h);
    const m=grid(s,.1);
    const l=light();
    s.g.strokeStyle=l?"rgba(20,26,44,.10)":"rgba(255,255,255,.055)";s.g.lineWidth=1;
    for(let i=-4;i<=4;i++){
      line(s.g,m.x(i/4),m.y(-1.1),m.x(i/4),m.y(1.1),l?"rgba(20,26,44,.10)":"rgba(255,255,255,.055)");
      line(s.g,m.x(-1.1),m.y(i/4),m.x(1.1),m.y(i/4),l?"rgba(20,26,44,.10)":"rgba(255,255,255,.055)");
    }
    fields.forEach((f,i)=>{
      const x=m.x(f.x),y=m.y(f.y),rad=f.r*m.S;
      s.g.globalCompositeOperation="lighter";
      for(let k=0;k<3;k++){
        const q=s.g.createRadialGradient(x,y,0,x,y,rad*(1+k*.28));
        q.addColorStop(0,rgba(PAL.sand,.16/(k+1)));q.addColorStop(1,rgba(PAL.sand,0));
        s.g.fillStyle=q;s.g.fillRect(x-rad*2,y-rad*2,rad*4,rad*4);
      }
      s.g.globalCompositeOperation="source-over";
      dot(s.g,x,y,2.2,PAL.sand,.5);
    });
    s.g.beginPath();
    path.forEach((p,i)=>{const x=m.x(p.x),y=m.y(p.y);i?s.g.lineTo(x,y):s.g.moveTo(x,y)});
    s.g.strokeStyle=rgba(PAL.teal,.35);s.g.lineWidth=1.4;s.g.setLineDash([4,7]);s.g.stroke();s.g.setLineDash([]);
    const u=(t*.045)%1;
    const pi=Math.floor(u*(path.length-1));
    const p=path[pi];
    const rx=m.x(p.x),ry=m.y(p.y);
    glow(s.g,rx,ry,24,PAL.teal,.32);
    dot(s.g,rx,ry,4.6,PAL.teal,1);
    const a=Math.atan2(path[Math.min(path.length-1,pi+1)].y-p.y,path[Math.min(path.length-1,pi+1)].x-p.x);
    line(s.g,rx,ry,rx+Math.cos(a)*18,ry-Math.sin(a)*18,PAL.teal,1.5,.8);
  }
  if(reduced){draw(0);return;}
  const t0=performance.now();
  (function loop(now){if(!document.hidden&&cv.offsetParent)draw((now-t0)/1000);requestAnimationFrame(loop)})(t0);
})();

/* unit grid */
const KINDS = (()=>{
  const spatial=[3,11,19,28,36,45,54,67];
  const sensory=spatial.slice(0,5);
  const silent=[7,22,40,59,72];
  const kind=new Array(76).fill("other");
  spatial.forEach(i=>kind[i]="spatial");
  sensory.forEach(i=>kind[i]="sensory");
  silent.forEach(i=>kind[i]="silent");
  return {kind,spatial,sensory,silent};
})();

(function(){
  const gridEl=document.getElementById("unitGrid");
  if(!gridEl)return;
  const hero=document.getElementById("heroUnits");
  for(let i=0;i<76;i++){
    const b=document.createElement("button");
    b.type="button";
    b.setAttribute("aria-label","Einheit "+(i+1));
    b.dataset.kind=KINDS.kind[i];
    b.dataset.idx=i;
    gridEl.appendChild(b);
    if(hero){const x=document.createElement("i");if(KINDS.kind[i]==="spatial"||KINDS.kind[i]==="sensory")x.className="on";hero.appendChild(x);}
  }
  const title=document.getElementById("unitTitle");
  const text=document.getElementById("unitText");
  const count=document.getElementById("unitCount");
  const kicker=document.getElementById("unitKicker");
  const note=document.getElementById("unitNote");
  const detail=document.getElementById("unitDetail");
  const detailTitle=document.getElementById("unitDetailTitle");
  const detailText=document.getElementById("unitDetailText");
  const detailIdx=document.getElementById("unitIndex");
  const copy={
    all:["Alle Einheiten",76,"Die Einheiten wurden nach ihrem Verhalten klassifiziert. Die räumlichen Zellen sind farbig markiert.","Klick auf eine Klasse, um das Raster zu filtern."],
    spatial:["Räumliche Einheiten",8,"Acht Einheiten feuerten ausschließlich oder maximal an einem bestimmten Ort und in einer bestimmten Richtung.","Fünf davon brauchten zusätzlich einen passenden sensorischen Reiz. Drei hatten eine spontane Rate mit einem Maximum am Ort."],
    sensory:["Reiz nötig",5,"Diese fünf räumlichen Einheiten brauchten Ort, Richtung und einen taktilen oder visuellen Reiz.","Bei der klarsten Einheit aus Fig. 1 verschwand die Antwort, als das Licht ausgeschaltet wurde."],
    silent:["Stille Einheiten",5,"Diese Einheiten feuerten fast nicht, außer bei mittlerer Erregung und am richtigen Ort.","Sie zeigen, dass der Ort allein nicht genügt: Der Erregungszustand gehört zur Bedingung."],
    other:["Andere Einheiten",63,"Bewegung, Erregung, Erwartung oder unklare Antworten. Der Hippocampus war 1971 kein reiner Ortscomputer.","Die räumlichen Zellen sind ein kleiner, aber sauberer Anteil im gemischten Signal."]
  };
  function filter(name){
    gridEl.classList.toggle("dim",name!=="all");
    gridEl.querySelectorAll("button").forEach(b=>{
      const k=b.dataset.kind;
      const lit=name==="all"||(name==="spatial"&&(k==="spatial"||k==="sensory"))||k===name;
      b.classList.toggle("lit",lit);
      b.tabIndex=lit?0:-1;
    });
    const d=copy[name]||copy.all;
    kicker.textContent="Auswahl";count.textContent=d[1];
    title.textContent=d[0];text.textContent=d[2];note.textContent=d[3];
    detail.hidden=true;
  }
  document.querySelectorAll(".unit-filter").forEach(btn=>{
    btn.addEventListener("click",()=>{
      document.querySelectorAll(".unit-filter").forEach(b=>b.classList.remove("on"));
      btn.classList.add("on");filter(btn.dataset.filter);
    });
  });
  gridEl.addEventListener("click",e=>{
    const b=e.target.closest("button");if(!b)return;
    const k=b.dataset.kind;const i=+b.dataset.idx;
    detail.hidden=false;detailIdx.textContent="E"+String(i+1).padStart(2,"0");
    if(k==="sensory"){detailTitle.textContent="Räumlich + Reiz";detailText.textContent="Diese Einheit feuerte nur, wenn Ort, Richtung und ein passender sensorischer Reiz zusammenkamen. Die klarste Einheit lag in CA1.";}
    else if(k==="spatial"){detailTitle.textContent="Räumlich";detailText.textContent="Diese Einheit hatte eine spontane Feuerrate, die an einer bestimmten Stelle der Arena maximal war.";}
    else if(k==="silent"){detailTitle.textContent="Still";detailText.textContent="Diese Einheit war meist still und brauchte mittlere Erregung plus den richtigen Ort.";}
    else{detailTitle.textContent="Andere";detailText.textContent="Die Antwort passte nicht sauber zu Ort und Richtung. Sie konnte mit Bewegung, Erregung oder Erwartung zusammenhängen.";}
  });
  filter("all");
})();

/* cell lab */
(function(){
  const cv=document.getElementById("cellCanvas");
  if(!cv)return;
  const s=stage(cv);
  const spikeCv=document.getElementById("spikeCanvas");
  const spikeS=spikeCv?stage(spikeCv):null;
  const condSeg=document.getElementById("condSeg");
  const condOut=document.getElementById("condOut");
  const rat=document.getElementById("ratX");
  const heading=document.getElementById("heading");
  const touch=document.getElementById("touchToggle");
  const badge=document.getElementById("cellBadge");
  const hint=document.getElementById("cellHint");
  const readout=document.getElementById("cellReadout");
  const spikeLabel=document.getElementById("spikeLabel");
  const posOut=document.getElementById("posOut");
  const headOut=document.getElementById("headOut");
  let cond="place",touchOn=false,spikes=[],last=0,firing=false;
  const field={x:.62,y:.52,r:.17};
  const targetA=-0.55;
  function setCond(c){
    cond=c;
    condSeg.querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.cond===c));
    condOut.textContent=c==="place"?"Ort":c==="direction"?"Ort + Richtung":"Ort + Richtung + Reiz";
  }
  condSeg.addEventListener("click",e=>{const b=e.target.closest("button");if(b)setCond(b.dataset.cond)});
  touch.addEventListener("click",()=>{touchOn=!touchOn;touch.setAttribute("aria-checked",String(touchOn));touch.querySelector("span").textContent=touchOn?"an":"aus"});
  function state(){
    const x=+rat.value/100,y=.52+Math.sin(x*6.1)*.07;
    const h=lerp(-1.2,1.2,+heading.value/100);
    const inPlace=Math.hypot(x-field.x,y-field.y)<field.r;
    const dirOk=Math.abs(Math.atan2(Math.sin(h-targetA),Math.cos(h-targetA)))<.28;
    const touchOk=touchOn;
    const fires=inPlace&&(cond==="place"||(dirOk&&(cond==="direction"||touchOk)));
    return {x,y,h,inPlace,dirOk,touchOk,fires};
  }
  function draw(t){
    const st=state();
    s.g.clearRect(0,0,s.w,s.h);
    const m=grid(s,.12);
    const l=light();
    s.g.strokeStyle=l?"rgba(20,26,44,.12)":"rgba(255,255,255,.06)";s.g.lineWidth=1;
    for(let i=-5;i<=5;i++){
      line(s.g,m.x(i/5),m.y(-1),m.x(i/5),m.y(1),l?"rgba(20,26,44,.12)":"rgba(255,255,255,.06)");
      line(s.g,m.x(-1),m.y(i/5),m.x(1),m.y(i/5),l?"rgba(20,26,44,.12)":"rgba(255,255,255,.06)");
    }
    const fx=m.x(field.x),fy=m.y(field.y),fr=field.r*m.S;
    s.g.globalCompositeOperation="lighter";
    const q=s.g.createRadialGradient(fx,fy,0,fx,fy,fr);
    q.addColorStop(0,rgba(PAL.sand,.25));q.addColorStop(.62,rgba(PAL.sand,.10));q.addColorStop(1,rgba(PAL.sand,0));
    s.g.fillStyle=q;s.g.fillRect(fx-fr,fy-fr,fr*2,fr*2);
    s.g.globalCompositeOperation="source-over";
    s.g.strokeStyle=rgba(PAL.sand,.26);s.g.lineWidth=1;s.g.setLineDash([4,6]);
    s.g.beginPath();s.g.arc(fx,fy,fr,0,6.2832);s.g.stroke();s.g.setLineDash([]);
    const rx=m.x(st.x),ry=m.y(st.y);
    if(st.dirOk)line(s.g,rx,ry,rx+Math.cos(st.h)*34,ry-Math.sin(st.h)*34,PAL.teal,2,.9);
    else line(s.g,rx,ry,rx+Math.cos(st.h)*34,ry-Math.sin(st.h)*34,l?"#50607c":PAL.muted,2,.55);
    glow(s.g,rx,ry,st.fires?26:12,st.fires?PAL.coral:PAL.teal,st.fires?.55:.16);
    dot(s.g,rx,ry,5,st.fires?PAL.coral:PAL.teal,1);
    s.g.save();s.g.translate(rx,ry);s.g.rotate(-st.h);s.g.fillStyle=l?"#172033":PAL.text;s.g.globalAlpha=.9;
    s.g.beginPath();s.g.ellipse(0,0,11,6,0,0,6.2832);s.g.fill();s.g.restore();
    if(st.inPlace){s.g.strokeStyle=rgba(PAL.sand,.5);s.g.lineWidth=1.5;s.g.beginPath();s.g.arc(rx,ry,13,0,6.2832);s.g.stroke();}
    badge.textContent=spikes.length+" Spikes";
    hint.textContent=st.fires?"Die Zelle feuert.":!st.inPlace?"Außerhalb des Ortsfelds.":cond==="place"?"Ort passt. Richtung und Reiz sind egal.":!st.dirOk?"Ort passt, Richtung nicht.":"Ort und Richtung passen, aber der Reiz fehlt.";
    readout.innerHTML=[
      ["Ort",st.inPlace?"✓":"✗",st.inPlace?"lime":"magenta"],
      ["Richtung",st.dirOk?"✓":"✗",st.dirOk?"lime":"magenta"],
      ["Reiz",touchOn?"✓":"✗",touchOn?"lime":"magenta"],
      ["Feuer",st.fires?"1":"0",st.fires?"amber":"muted"]
    ].map(a=>'<div class="stat"><span class="k">'+a[0]+'</span><span class="v '+a[2]+'">'+a[1]+'</span></div>').join("");
    posOut.textContent=(+rat.value/100).toFixed(2).replace(".",",");
    headOut.textContent=st.h>0?"A":"B";
    if(st.fires&&t-last>.18&&!reduced){spikes.push(t);last=t;if(spikes.length>44)spikes.shift();}
    if(!st.fires&&spikes.length&&t-spikes[spikes.length-1]>1.2&&!reduced){spikes=spikes.slice(-18);}
    spikeLabel.textContent=st.fires?"Aktivität":spikes.length?"Nachhall":"keine Aktivität";
    drawSpikes(t);
  }
  function drawSpikes(t){
    if(!spikeS)return;
    const g=spikeS.g;g.clearRect(0,0,spikeS.w,spikeS.h);
    g.strokeStyle=light()?"rgba(20,26,44,.12)":"rgba(255,255,255,.07)";g.lineWidth=1;
    for(let i=0;i<8;i++)line(g,0,8+i*7,spikeS.w,8+i*7,light()?"rgba(20,26,44,.08)":"rgba(255,255,255,.055)");
    const now=spikes.length?spikes[spikes.length-1]:0;
    spikes.forEach((sp,i)=>{
      const x=(i/Math.max(1,spikes.length-1))*spikeS.w;
      const y=10+(i%6)*9;
      line(g,x,y-4,x,y+4,PAL.coral,1.2,.9);
    });
    if(spikes.length)line(g,spikeS.w-1,0,spikeS.w-1,spikeS.h,PAL.coral,1,.4);
  }
  [rat,heading].forEach(el=>el.addEventListener("input",()=>draw(performance.now()/1000)));
  setCond("place");
  const t0=performance.now();
  (function loop(now){const t=(now-t0)/1000;if(!document.hidden)draw(t);requestAnimationFrame(loop)})(t0);
})();

/* map */
(function(){
  const cv=document.getElementById("mapCanvas");
  if(!cv)return;
  const s=stage(cv);
  const slider=document.getElementById("mapX");
  const out=document.getElementById("mapOut");
  const pos=document.getElementById("mapPos");
  const activeEl=document.getElementById("mapActive");
  const list=document.getElementById("cellList");
  const code=document.getElementById("codeRow");
  const centers=[
    {x:.14,y:.34,r:.12},{x:.30,y:.68,r:.14},{x:.43,y:.36,r:.11},{x:.55,y:.64,r:.13},
    {x:.66,y:.32,r:.12},{x:.76,y:.58,r:.15},{x:.86,y:.30,r:.11},{x:.48,y:.82,r:.10}
  ];
  const names=["C1","C2","C3","C4","C5","C6","C7","C8"];
  centers.forEach((c,i)=>{
    const d=document.createElement("div");d.dataset.i=i;d.innerHTML="<i></i>"+names[i];list.appendChild(d);
  });
  function posAt(u){return {x:.10+u*.82,y:.48+Math.sin(u*6.1)*.16}}
  function draw(){
    const u=+slider.value/100;
    const p=posAt(u);
    s.g.clearRect(0,0,s.w,s.h);
    const l=light();
    s.g.fillStyle=l?"rgba(255,255,255,.35)":"rgba(3,6,12,.28)";
    s.g.fillRect(0,0,s.w,s.h);
    s.g.strokeStyle=l?"rgba(20,26,44,.10)":"rgba(255,255,255,.055)";s.g.lineWidth=1;
    for(let i=0;i<=10;i++){line(s.g,i/10*s.w,0,i/10*s.w,s.h,l?"rgba(20,26,44,.08)":"rgba(255,255,255,.045)");line(s.g,0,i/10*s.h,s.w,i/10*s.h,l?"rgba(20,26,44,.08)":"rgba(255,255,255,.045)");}
    const active=[];
    centers.forEach((c,i)=>{
      const x=c.x*s.w,y=(1-c.y)*s.h,r=c.r*Math.min(s.w,s.h);
      const on=Math.hypot(p.x-c.x,(1-p.y)-(1-c.y))<c.r;
      if(on)active.push(i);
      s.g.globalCompositeOperation="lighter";
      const q=s.g.createRadialGradient(x,y,0,x,y,r);
      q.addColorStop(0,rgba(on?PAL.coral:PAL.sand,.22));q.addColorStop(1,rgba(on?PAL.coral:PAL.sand,0));
      s.g.fillStyle=q;s.g.fillRect(x-r,y-r,r*2,r*2);
      s.g.globalCompositeOperation="source-over";
      s.g.strokeStyle=rgba(on?PAL.coral:PAL.sand,.28);s.g.setLineDash([3,5]);s.g.beginPath();s.g.arc(x,y,r,0,6.2832);s.g.stroke();s.g.setLineDash([]);
      s.g.fillStyle=on?PAL.coral:rgba(PAL.sand,.7);s.g.font="10px ui-monospace,monospace";s.g.textAlign="center";s.g.fillText(names[i],x,y+r+13);
    });
    const rx=p.x*s.w,ry=(1-p.y)*s.h;
    glow(s.g,rx,ry,22,PAL.teal,.35);
    dot(s.g,rx,ry,5,PAL.teal,1);
    s.g.fillStyle=l?"#172033":PAL.text;s.g.font="9px ui-monospace,monospace";s.g.textAlign="center";s.g.fillText("Ratte",rx,ry-12);
    out.textContent=u.toFixed(2).replace(".",",");
    pos.textContent="Position "+u.toFixed(2).replace(".",",");
    activeEl.textContent=active.length+" Zellen aktiv";
    list.querySelectorAll("div").forEach((d,i)=>d.classList.toggle("on",active.includes(i)));
    code.innerHTML=active.length?active.map(i=>"<b>"+names[i]+"</b>").join(""):"<b>—</b>";
  }
  slider.addEventListener("input",draw);
  draw();
})();

/* timeline */
(function(){
  const stops=[...document.querySelectorAll(".tl-stop")];
  const text=document.getElementById("tlText");
  if(!stops.length||!text)return;
  const data=[
    ["1948 · Tolman:","Tolman schlägt vor, dass Tiere beim Lernen eine kartenartige Repräsentation ihrer Umgebung aufbauen, die Routen und Beziehungen zwischen Orten festhält."],
    ["1971 · O'Keefe & Dostrovsky:","Acht von 76 Einheiten reagieren auf Ort, Richtung und oft einen Reiz. Die Autoren schlagen eine räumliche Referenzkarte im Hippocampus vor."],
    ["1976 · Place Units:","O'Keefe beschreibt die Eigenschaften der Ortszellen ausführlicher. Der Begriff „Place Cell“ wird zum Standard."],
    ["2005 · Grid Cells:","May-Britt und Edvard Moser finden im entorhinalen Kortex ein hexagonales Gitter, das wie ein inneres Koordinatensystem wirkt."],
    ["2014 · Nobelpreis:","O'Keefe und die Mosers erhalten den Nobelpreis für Physiologie oder Medizin für die Entdeckung des positionierenden Systems im Gehirn."]
  ];
  stops.forEach((b,i)=>b.addEventListener("click",()=>{
    stops.forEach(x=>x.classList.remove("on"));b.classList.add("on");
    text.innerHTML="<b>"+data[i][0]+"</b> "+data[i][1];
  }));
})();

})();
