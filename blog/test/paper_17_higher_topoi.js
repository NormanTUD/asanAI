(function(){
"use strict";
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
const P={violet:"#b7a4ff",cyan:"#6ee7f2",gold:"#ffd28a",rose:"#ff9ec7",text:"#e8eefc",muted:"#93a1c0",faint:"#64718f"};
const rgba=(hex,a)=>{const h=hex.replace("#","");const n=parseInt(h.length===3?h.split("").map(c=>c+c).join(""):h,16);return "rgba("+((n>>16)&255)+","+((n>>8)&255)+","+(n&255)+","+a+")"};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const light=()=>document.documentElement.classList.contains("light");
function stage(canvas){
  const g=canvas.getContext("2d");let w=1,h=1,dpr=1;
  function resize(){const r=canvas.getBoundingClientRect();dpr=Math.min(2,devicePixelRatio||1);w=Math.max(280,r.width||600);h=Math.max(200,r.height||360);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);g.setTransform(dpr,0,0,dpr,0,0)}
  resize();if(window.ResizeObserver)new ResizeObserver(resize).observe(canvas.parentElement||canvas);
  return {g,get w(){return w},get h(){return h}};
}
function line(g,x1,y1,x2,y2,c,w=1,a=1){g.globalAlpha=a;g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.globalAlpha=1}
function dot(g,x,y,r,c,a=1){g.globalAlpha=a;g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,6.2832);g.fill();g.globalAlpha=1}
function glow(g,x,y,r,c,a=1){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,rgba(c,Math.min(1,a)));q.addColorStop(1,rgba(c,0));g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}
function arrow(g,x1,y1,x2,y2,c,w=1.2,a=1){line(g,x1,y1,x2,y2,c,w,a);const ang=Math.atan2(y2-y1,x2-x1);const h=7;g.globalAlpha=a;g.fillStyle=c;g.beginPath();g.moveTo(x2,y2);g.lineTo(x2-h*Math.cos(ang-.45),y2-h*Math.sin(ang-.45));g.lineTo(x2-h*Math.cos(ang+.45),y2-h*Math.sin(ang+.45));g.closePath();g.fill();g.globalAlpha=1}

/* hero */
(function(){
  const cv=document.getElementById("heroWorlds"),mini=document.getElementById("worldMini"),cap=document.getElementById("worldCaption");
  if(!cv)return;
  const s=stage(cv),m=mini?stage(mini):null;
  let world="set",t0=performance.now();
  const nodes=[{x:-.52,y:-.22,l:"A"},{x:.48,y:-.30,l:"B"},{x:.22,y:.48,l:"C"},{x:-.38,y:.52,l:"D"}];
  function drawSet(g,w,h,tt){
    const cx=w/2,cy=h/2,R=Math.min(w,h)*.33;
    const pos=nodes.map(n=>({x:cx+n.x*R*1.9,y:cy+n.y*R*1.9,l:n.l}));
    pos.forEach((p,i)=>{
      glow(g,p.x,p.y,22,P.violet,.12+.03*Math.sin(tt+i));
      dot(g,p.x,p.y,7,P.violet,.92);
      g.fillStyle=light()?"#172033":P.text;g.font="10px ui-monospace,monospace";g.textAlign="center";g.fillText(p.l,p.x,p.y-14);
    });
    [[0,1],[1,2],[3,2],[0,3],[0,2]].forEach(([i,j],k)=>arrow(g,pos[i].x,pos[i].y,pos[j].x,pos[j].y,rgba(P.cyan,.55),1.1,.55));
    g.fillStyle=light()?"rgba(20,26,44,.45)":rgba(P.muted,.6);g.font="9px ui-monospace,monospace";g.textAlign="left";g.fillText("Objekte + Pfeile",12,h-12);
  }
  function drawSpace(g,w,h,tt){
    const cx=w/2,cy=h/2,R=Math.min(w,h)*.33;
    const pos=nodes.map(n=>({x:cx+n.x*R*1.9,y:cy+n.y*R*1.9,l:n.l}));
    pos.forEach((p,i)=>{
      glow(g,p.x,p.y,26,P.cyan,.14+.04*Math.sin(tt*1.2+i));
      dot(g,p.x,p.y,7,P.cyan,.92);
      g.fillStyle=light()?"#172033":P.text;g.font="10px ui-monospace,monospace";g.textAlign="center";g.fillText(p.l,p.x,p.y-14);
      g.strokeStyle=rgba(P.cyan,.35);g.lineWidth=1.2;
      g.beginPath();g.ellipse(p.x,p.y,13,7,.5+Math.sin(tt+i)*.12,0,6.2832);g.stroke();
    });
    [[0,1],[1,2],[3,2],[0,3]].forEach(([i,j],k)=>{
      const a=pos[i],b=pos[j];
      line(g,a.x,a.y,b.x,b.y,rgba(P.violet,.55),1.2,.55);
      const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
      g.strokeStyle=rgba(P.gold,.45);g.lineWidth=1;g.beginPath();g.ellipse(mx,my,12,5,Math.atan2(b.y-a.y,b.x-a.x),0,6.2832);g.stroke();
    });
    g.fillStyle=light()?"rgba(20,26,44,.45)":rgba(P.muted,.6);g.font="9px ui-monospace,monospace";g.textAlign="left";g.fillText("Räume + Wege + Homotopien",12,h-12);
  }
  function draw(tt){
    s.g.clearRect(0,0,s.w,s.h);
    const l=light();
    s.g.fillStyle=l?"rgba(255,255,255,.18)":"rgba(2,4,10,.18)";s.g.fillRect(0,0,s.w,s.h);
    const rnd=(i)=>{const x=Math.sin(i*12.9898+tt*.07)*43758.5453;return x-Math.floor(x)};
    for(let i=0;i<28;i++){
      const x=rnd(i)*s.w,y=rnd(i+40)*s.h,r=6+rnd(i+80)*26;
      s.g.strokeStyle=l?"rgba(20,26,44,.055)":"rgba(255,255,255,.035)";s.g.lineWidth=1;
      s.g.beginPath();s.g.arc(x,y,r,0,6.2832);s.g.stroke();
      if(i%4===0)dot(s.g,x,y,1.4,i%8===0?P.cyan:P.violet,.35);
    }
    if(world==="set")drawSet(s.g,s.w,s.h,tt);else drawSpace(s.g,s.w,s.h,tt);
    if(m){m.g.clearRect(0,0,m.w,m.h);if(world==="set")drawSet(m.g,m.w,m.h,tt);else drawSpace(m.g,m.w,m.h,tt)}
  }
  document.querySelectorAll("[data-world]").forEach(b=>b.addEventListener("click",()=>{
    document.querySelectorAll("[data-world]").forEach(x=>x.classList.toggle("on",x===b));
    world=b.dataset.world;
    if(cap)cap.innerHTML=world==="set"?"<b>Set:</b> Objekte sind Mengen. Zwischen zwei Mengen gibt es nur eine Menge von Pfeilen, ohne höhere Beziehungen.":"<b>Spaces:</b> Objekte sind Homotopietypen. Zwischen Punkten liegen Wege, zwischen Wegen Homotopien. Gleichheit ist selbst ein Raum.";
  }));
  if(reduced){draw(0);return}
  (function loop(now){const tt=(now-t0)/1000;if(!document.hidden)draw(tt);requestAnimationFrame(loop)})(t0);
})();

/* ladder */
(function(){
  const cv=document.getElementById("ladderCanvas");if(!cv)return;
  const s=stage(cv);
  const range=document.getElementById("levelRange"),out=document.getElementById("levelOut");
  const hud=document.getElementById("ladderLevel"),name=document.getElementById("ladderName");
  const copy=document.getElementById("levelCopy"),facts=document.getElementById("levelFacts");
  const levels=[
    {n:"0",name:"Fast Räume",copy:"<b>n = 0:</b> Ein 0-Topos ist fast dasselbe wie ein topologischer Raum. Es gibt kaum höhere Struktur, nur Punkte und Mengen von Punkten.",facts:[["Objekte","Punkte"],["Morphismen","Mengen"],["Homotopie","kaum"]]},
    {n:"1",name:"Grothendieck-Topos",copy:"<b>n = 1:</b> Der klassische Fall. Ein 1-Topos ist ein Grothendieck-Topos: eine Kategorie von Garben von Mengen. Das ist die Welt der gewöhnlichen Topologie und Kohomologie.",facts:[["Objekte","Garben"],["Morphismen","natürliche Abb."],["Homotopie","nur 1-Ebene"]]},
    {n:"2",name:"2-Topos",copy:"<b>n = 2:</b> Jetzt gibt es 2-Morphismen. Beziehungen zwischen Beziehungen werden sichtbar. Der 2-Topos ist die nächste Stufe über Garben von Kategorien.",facts:[["Objekte","Garben"],["Morphismen","Funktoren"],["2-Morphismen","Transformationen"]]},
    {n:"∞",name:"∞-Topos",copy:"<b>n = ∞:</b> Alle homotopietheoretischen Ebenen bleiben. Ein ∞-Topos ist eine Welt, in der man Homotopietheorie treiben kann. Das ist Luries Hauptgegenstand.",facts:[["Objekte","Räume"],["Morphismen","Abbildungen"],["hierarchie","alle Ebenen"]]}
  ];
  function draw(){
    const idx=+range.value;
    s.g.clearRect(0,0,s.w,s.h);
    const l=light();
    s.g.fillStyle=l?"rgba(255,255,255,.18)":"rgba(2,4,10,.18)";s.g.fillRect(0,0,s.w,s.h);
    const x0=s.w*.14,x1=s.w*.86,y0=s.h*.78,y1=s.h*.18;
    for(let i=0;i<levels.length;i++){
      const y=y0+(y1-y0)*(i/(levels.length-1));
      const on=i===idx;
      line(s.g,x0,y,x1,y,on?rgba(P.cyan,.55):(l?"rgba(20,26,44,.10)":"rgba(255,255,255,.06)"),on?2:1,1);
      if(on){for(let k=0;k<4;k++)dot(s.g,x0+((k+1)/5)*(x1-x0),y,4,P.cyan,.8)}
      else{for(let k=0;k<20;k++)dot(s.g,x0+((k+1)/21)*(x1-x0),y,1.6,l?"rgba(20,26,44,.18)":"rgba(255,255,255,.16)",.5)}
      gLabel(s.g,levels[i].n,x0-24,y,on?P.cyan:(l?"#50607c":P.faint),on?12:10);
    }
    const y=y0+(y1-y0)*(idx/(levels.length-1));
    glow(s.g,s.w*.5,y,80,P.violet,.10);
    gLabel(s.g,levels[idx].name,x1,y-13,onColor(),10,"right");
    function onColor(){return P.gold}
  }
  function gLabel(g,text,x,y,c,size=11,align="left"){g.fillStyle=c;g.font=size+"px ui-monospace,monospace";g.textAlign=align;g.textBaseline="middle";g.fillText(text,x,y)}
  function update(){
    const i=+range.value,d=levels[i];
    out.textContent=d.n;hud.textContent="n = "+d.n;name.textContent=d.name;
    copy.innerHTML=d.copy;
    facts.innerHTML=d.facts.map(f=>"<div>"+f[0]+"<b>"+f[1]+"</b></div>").join("");
    draw();
  }
  range.addEventListener("input",update);update();
})();

/* Giraud */
(function(){
  const cv=document.getElementById("gateCanvas");if(!cv)return;
  const s=stage(cv);
  const list=document.getElementById("gateList");
  const status=document.getElementById("gateStatus");
  const result=document.getElementById("gateResult");
  const title=document.getElementById("gateResultTitle");
  const text=document.getElementById("gateResultText");
  const reset=document.getElementById("gateReset");
  const gates=[
    {k:"Präsentierbar",d:"Die ∞-Kategorie hat kleine Kolimites und wird von einer kleinen Menge erzeugt."},
    {k:"Universelle Kolimites",d:"Kolimites bleiben Kolimites, wenn man sie entlang einer Abbildung zurückzieht."},
    {k:"Disjunkte Koprodukte",d:"Die Teile eines Koprodukts überschneiden sich nicht; ihr Durchschnitt ist das Initialobjekt."},
    {k:"Effektive Gruppoidobjekte",d:"Jedes Gruppoidobjekt entsteht als Faserprodukt aus seiner eigenen Quotientenbildung."}
  ];
  const state=gates.map(()=>false);
  gates.forEach((g,i)=>{
    const b=document.createElement("button");b.type="button";b.className="gate";b.dataset.i=i;
    b.innerHTML='<span class="box"></span><span><b>'+g.k+'</b><small>'+g.d+'</small></span>';
    b.addEventListener("click",()=>{state[i]=!state[i];sync()});
    list.appendChild(b);
  });
  function sync(){
    list.querySelectorAll(".gate").forEach((b,i)=>{
      b.classList.toggle("on",state[i]);
      b.querySelector(".box").textContent=state[i]?"✓":"";
    });
    const n=state.filter(Boolean).length;
    status.textContent=n+" / 4 Tore offen";
    const good=n===4;
    result.classList.toggle("good",good);result.classList.toggle("bad",!good);
    title.textContent=good?"∞-Topos":"Noch kein ∞-Topos";
    text.textContent=good?"Alle vier Giraud-Axiome sind erfüllt. Nach Theorem 6.1.0.6 ist X ein ∞-Topos.":"Öffne alle vier Tore. Erst dann erfüllt die Kategorie die Giraud-Axiome.";
    draw();
  }
  function draw(){
    s.g.clearRect(0,0,s.w,s.h);
    const l=light();
    s.g.fillStyle=l?"rgba(255,255,255,.18)":"rgba(2,4,10,.20)";s.g.fillRect(0,0,s.w,s.h);
    const n=state.filter(Boolean).length;
    const cx=s.w/2,cy=s.h/2,R=Math.min(s.w,s.h)*.31;
    const pts=[[-.62,-.62],[.62,-.62],[.62,.62],[-.62,.62]];
    pts.forEach((p,i)=>{
      const x=cx+p[0]*R,y=cy+p[1]*R,on=state[i];
      glow(s.g,x,y,34,on?P.cyan:P.rose,on?.16:.05);
      s.g.strokeStyle=on?rgba(P.cyan,.6):rgba(P.rose,.22);s.g.lineWidth=1.4;
      s.g.beginPath();s.g.arc(x,y,20,0,6.2832);s.g.stroke();
      if(on){s.g.beginPath();s.g.arc(x,y,12,0,6.2832);s.g.stroke()}
      dot(s.g,x,y,3,on?P.cyan:P.rose,.8);
      s.g.fillStyle=l?"#172033":P.text;s.g.font="9px ui-monospace,monospace";s.g.textAlign="center";s.g.fillText(String(i+1),x,y-29);
    });
    s.g.strokeStyle=rgba(P.violet,.25);s.g.lineWidth=1;s.g.setLineDash([3,6]);
    s.g.beginPath();s.g.arc(cx,cy,R*.62,0,6.2832);s.g.stroke();s.g.setLineDash([]);
    glow(s.g,cx,cy,64,n===4?P.cyan:P.violet,n===4?.18:.06);
    s.g.strokeStyle=n===4?rgba(P.cyan,.8):rgba(P.violet,.25);s.g.lineWidth=1.4;
    s.g.beginPath();s.g.arc(cx,cy,30,0,6.2832);s.g.stroke();
    s.g.fillStyle=n===4?P.cyan:(l?"#50607c":P.faint);s.g.font="10px ui-monospace,monospace";s.g.textAlign="center";s.g.textBaseline="middle";
    s.g.fillText(n===4?"∞-Topos":"?",cx,cy+1);
    s.g.fillStyle=l?"rgba(20,26,44,.45)":rgba(P.muted,.55);s.g.font="8px ui-monospace,monospace";s.g.fillText(n+" / 4",cx,cy+42);
  }
  reset.addEventListener("click",()=>{state.fill(false);sync()});
  sync();
})();

/* theorem map */
(function(){
  const nodes=[...document.querySelectorAll(".theorem-node")];
  const copy=document.getElementById("theoremCopy");if(!nodes.length||!copy)return;
  const data={
    extrinsic:['1 · Extrinsisch','Eine zugängliche links-exakte Lokalisierung.','Es gibt eine kleine ∞-Kategorie C und einen zugänglichen, links-exakten Lokalisierungsfunktor von den Prägarben P(C) auf X. Kurz: X entsteht aus einer Welt von Prägarben, indem man gewisse Objekte zu Äquivalenzen macht.'],
    rezk:['2 · Rezk','Präsentierbar plus Descent.','X ist präsentierbar, und eine natürliche Transformation zwischen Diagrammen ist genau dann ein Kolimes, wenn ihre Restriktion auf K kartesisch ist. Diese Charakterisierung geht auf Charles Rezk zurück.'],
    giraud:['3 · Giraud','Die vier ∞-kategorischen Axiome.','X ist präsentierbar, hat universelle Kolimites, disjunkte Koprodukte und jedes Gruppoidobjekt ist effektiv. Das ist die intrinsische Seite von Theorem 6.1.0.6.']
  };
  nodes.forEach(b=>b.addEventListener("click",()=>{
    nodes.forEach(x=>x.classList.toggle("on",x===b));
    const d=data[b.dataset.node];
    copy.innerHTML='<span class="tag">'+d[0]+'</span><h3>'+d[1]+'</h3><p>'+d[2]+'</p>';
  }));
})();

})();
