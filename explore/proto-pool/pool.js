// Prototype A · "Wok Pool Party" — see the top of pool.css for the layer stack.
// One rAF loop (frame) runs while something moves: the pool party (jumpers, springboard, oil + steam shaders),
// the scroll bridge (Act 1 → 2 "vault out & shake dry"), pile physics and the rombong (Act 2 → 3).
// The lazy river (Act 4) has its own small loop that only runs while it is on screen.
'use strict';
const $=id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches, fine=matchMedia('(pointer: fine)').matches;
if(reduce) document.documentElement.classList.add('reduce');
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), smooth=t=>t*t*(3-2*t), lerp=(a,b,t)=>a+(b-a)*t;
const easeOut=t=>1-Math.pow(1-t,3), easeInOut=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const backOut=t=>1+2.2*Math.pow(t-1,3)+1.2*Math.pow(t-1,2);
const rp=n=>'Rp'+n.toLocaleString('id-ID');
const NS='http://www.w3.org/2000/svg';
const svgEl=(tag,attrs,parent)=>{ const e=document.createElementNS(NS,tag); for(const k in attrs) e.setAttribute(k,attrs[k]); if(parent) parent.appendChild(e); return e; };

// ---------- data ----------
const WA_NUMBER='';   // e.g. '6281234567890' — empty: WhatsApp asks who to send it to
const KINDS=["bakwan","tahu-isi","mendoan","pisang-goreng","cireng","risoles"];
const VARIANTS=3, gimg=(k,v=1)=>`../img/g/${k}-${v}.webp`;
// [name, price, texture badge, flag stripe]
const INFO={
  "bakwan":["Bakwan",2000,"Kriuk","#B4432A"],"tahu-isi":["Tahu isi",2000,"Penuh sayur","#6FB5BA"],"mendoan":["Mendoan",2000,"Lemes","#B4432A"],
  "pisang-goreng":["Pisang goreng",2500,"Manis","#6FB5BA"],"cireng":["Cireng",1500,"Kenyal","#B4432A"],"risoles":["Risoles",3000,"Lumer","#6FB5BA"]};
// the ink characters: 1600x400 strips, 4 cells of 400 (0,1 run · 2 leap · 3 tuck). s: balanced on-screen size;
// foot: where the feet are in a run cell (px); pitch: forward spin through the tuck (mendoan belly-flops flat)
const SPR={"bakwan":{s:1,foot:346,pitch:150},"tahu-isi":{s:1,foot:369,pitch:120},"mendoan":{s:1.04,foot:364,pitch:16},
  "pisang-goreng":{s:.96,foot:382,pitch:110},"cireng":{s:1.24,foot:340,pitch:160},"risoles":{s:1.02,foot:370,pitch:125}};
const STAMPS=['SREENG!','BYUR!','SREENG!','KRIUK!'];

// ---------- sound (Web Audio, synthesized; nothing is made before the first gesture) ----------
const sfx=(()=>{
  let ctx=null, master=null, nb=null, lastDive=0;
  const ok=()=>{ if(!ctx) return false; if(ctx.state==='suspended') ctx.resume(); return true; };
  function unlock(){
    removeEventListener('pointerdown',unlock,true); removeEventListener('keydown',unlock,true);
    try{ ctx=new (window.AudioContext||window.webkitAudioContext)(); master=ctx.createGain(); master.gain.value=.8; master.connect(ctx.destination); }catch(e){ ctx=null; }
  }
  addEventListener('pointerdown',unlock,true); addEventListener('keydown',unlock,true);
  function noise(){
    if(nb) return nb;
    nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate); const d=nb.getChannelData(0);
    for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    return nb;
  }
  // a filtered noise burst
  function burst(t,dur,f,q,gain,type='bandpass',attack=.004){
    const s=ctx.createBufferSource(), fl=ctx.createBiquadFilter(), g=ctx.createGain();
    s.buffer=noise(); fl.type=type; fl.frequency.value=f; fl.Q.value=q;
    g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(gain,t+attack); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    s.connect(fl); fl.connect(g); g.connect(master); s.start(t,Math.random()*.6); s.stop(t+dur+.05);
    return fl;
  }
  function tone(t,f0,f1,dur,gain,type='sine'){
    const o=ctx.createOscillator(), g=ctx.createGain(); o.type=type;
    o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+dur);
    g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(gain,t+.008); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+.02);
  }
  return {
    // crisp "kriuk": a few quick bright cracks and a soft bite
    kriuk(){ if(!ok()) return; const t=ctx.currentTime+.005;
      for(let i=0;i<5;i++) burst(t+i*.038+Math.random()*.012,.025+Math.random()*.03,1900+Math.random()*2800,1.3,.34*(1-i*.14));
      tone(t,150,60,.07,.10); },
    // kraft paper: soft crinkles
    rustle(){ if(!ok()) return; const t=ctx.currentTime+.01;
      for(let i=0;i<4;i++) burst(t+i*.055+Math.random()*.02,.07+Math.random()*.08,2400+Math.random()*2600,.9,.065,'bandpass',.012); },
    // a gentle oil plunge + "sreeng" sizzle with tiny crackles (throttled: the pool party loops)
    dive(level=1){ if(!ok()) return; const now=performance.now(); if(now-lastDive<900) return; lastDive=now;
      const t=ctx.currentTime+.01, v=.55*level;
      const lp=burst(t,.3,1300,.7,.2*v,'lowpass',.006); lp.frequency.exponentialRampToValueAtTime(260,t+.28);
      tone(t,240,85,.16,.09*v);
      burst(t+.05,1.05,5600,.6,.05*v,'bandpass',.06);
      for(let i=0;i<7;i++) burst(t+.08+Math.random()*.8,.01,3000+Math.random()*4500,2,.07*v); }
  };
})();

// ---------- elements ----------
const hero=$('hero'), hold1=$('hold1'), copyEl=$('copy'), head=$('headline'), heroCta=$('heroCta');
const pool=$('pool'), swim=$('swim'), oilCv=$('oil'), steamCv=$('steam'), boardSvg=$('board'), ladderSvg=$('ladder');
const umbEl=pool.querySelector('.umbrella'), flyLayer=$('flyLayer'), trailCv=$('trail'), tctx=trailCv.getContext('2d');
const sec2=$('sec2'), pin2=$('pilih'), piles=$('piles'), track=$('track');

// ---------- section 2: pile layout (gunungan maths from wok.js) ----------
const HEIGHTS=[9,8,6,5,4,3], SHORTER={mendoan:2};
function rowsFor(rows){ const base=Math.min(5,Math.ceil(rows/2)+1); return Array.from({length:rows},(_,row)=>Math.max(1,Math.round(base*(1-row/rows)+0.4))); }
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const SEED=Math.floor(Math.random()*1e9);
let G={};
function geometry(){
  const W=sec2.clientWidth, H=sec2.clientHeight;
  const uFit=Math.min(H/900,W/(KINDS.length*238*1.02)), fits=uFit>=.6;
  const u=fits?clamp(uFit,.5,1.35):clamp(Math.min(H/900,W/(2.2*238)),.5,1.1);
  const SLOT=238*u, tw=KINDS.length*SLOT;
  const per=fits?KINDS.length:Math.max(1,Math.floor(W/SLOT));
  const x0=fits?(W-tw)/2:(W-per*SLOT)/2, trackW=fits?W:tw+2*x0;
  const mh=sec2.querySelector('.m-head'), headBottom=mh.offsetTop+mh.offsetHeight;
  const maxRows=Math.max(3,Math.floor((H+5*u-190*u*.62-headBottom-16*u)/(62*u))+1);
  return {W,H,u,SLOT,per,SIZE:190*u,STEP_X:100*u,STEP_Y:62*u,FLOOR:H+5*u,trackW,x0,fits,maxRows,headBottom};
}
function layout(g){
  const r=rng(SEED), out=[]; let heights;
  do{ heights=[...HEIGHTS].sort(()=>r()-.5); }while(Math.abs(heights.indexOf(HEIGHTS[0])-heights.indexOf(HEIGHTS[1]))<2);
  KINDS.forEach((kind,k)=>addPile(g,out,r,kind,k,g.x0+g.SLOT/2+k*g.SLOT,Math.min(g.maxRows,Math.max(3,heights[k]-(SHORTER[kind]||0)))));
  if(g.fits){
    const rf=rng(SEED+7), n=Math.ceil(g.x0/g.SLOT)+1, last=KINDS.length-1;
    for(let j=1;j<=n;j++){
      addPile(g,out,rf,KINDS[0],-j,g.x0+g.SLOT/2-j*g.SLOT,3+Math.floor(rf()*3));
      addPile(g,out,rf,KINDS[last],last+j,g.x0+g.SLOT/2+(last+j)*g.SLOT,3+Math.floor(rf()*3));
    }
  }
  return out;
}
function addPile(g,out,r,kind,k,cx,rows){
  rowsFor(rows).forEach((n,row)=>{
    const layers=row<2?[["back",n-1],["front",n]]:[["front",n]];
    for(const [layer,count] of layers) for(let i=0;i<count;i++){
      const back=layer==="back", s=(back?0.86:1)*(0.92+r()*0.16), w=g.SIZE*s;
      const x=cx+(i-(count-1)/2)*g.STEP_X+(r()-.5)*22*g.u-w/2, y=g.FLOOR-w*0.62-row*g.STEP_Y-(back?28:0)*g.u+(r()-.5)*10*g.u;
      out.push({kind,k,cx,row,x,y,w,v:1+(out.length*7+row*5+i*3)%VARIANTS,rot:(r()-.5)*50,z:100-row*10+(back?0:5),dim:back?0.8:1});
    }
  });
}

let pieces=[], flags={}, joys={}, crowns={}, hoverKind=null, landed=false;
function build(){
  G=geometry();
  piles.classList.toggle('scroll',!G.fits);
  track.style.width=G.trackW+'px';
  sec2.style.setProperty('--slot',G.SLOT+'px'); sec2.style.setProperty('--slot-x',((G.x0%G.SLOT)+G.SLOT)%G.SLOT+'px');
  track.replaceChildren(); pieces=[]; flags={}; joys={}; crowns={}; hoverKind=null;
  const L=layout(G);
  // each main pile is crowned by its carry-over swimmer: the top piece, the "-1" photo, nearly upright, centred
  KINDS.forEach((kind,k)=>{
    const top=L.filter(p=>p.k===k).reduce((a,b)=>b.y<a.y?b:a);
    Object.assign(top,{crown:true,v:1,dim:1,rot:(k%2?1:-1)*(5+(k*7)%7),x:top.cx-top.w/2,y:top.y-6*G.u});
    crowns[kind]=top;
  });
  // the towels under the six main piles
  KINDS.forEach((kind,k)=>{
    const t=document.createElement('i'); t.className='towel';
    const a=k%2?'var(--pool)':'var(--bata)', b=k%2?'var(--bata)':'var(--pool)';
    Object.assign(t.style,{left:(G.x0+G.SLOT/2+k*G.SLOT)+'px',width:(G.SLOT*.86)+'px'});
    t.style.setProperty('--t1',a); t.style.setProperty('--t2',b); t.style.setProperty('--u',G.u);
    track.appendChild(t);
  });
  for(const p of L){
    const el=document.createElement('div'); el.className='p'+(landed?'':' off'); el.dataset.kind=p.kind;
    Object.assign(el.style,{left:p.x+'px',top:p.y+'px',width:p.w+'px',zIndex:p.crown?p.z+6:p.z});
    const img=new Image(); img.src=gimg(p.kind,p.v); img.alt=INFO[p.kind][0]; img.draggable=false;
    img.style.transform=`rotate(${p.rot}deg)`; if(p.dim<1) img.style.filter=`brightness(${p.dim})`;
    el.appendChild(img); track.appendChild(el);
    Object.assign(p,{el,img,ox:0,oy:0,vx:0,vy:0,hop:-1,moving:false}); pieces.push(p);
  }
  // the price flags (always visible) and the joy lines (on hover)
  KINDS.forEach((kind,k)=>{
    const [nm,price,tx,fc]=INFO[kind], cx=G.x0+G.SLOT/2+k*G.SLOT;
    const f=document.createElement('div'); f.className='flag'+(landed?' up':'');
    f.style.left=cx+'px'; f.style.setProperty('--tilt',((k%2?1:-1)*(2+(k*5)%3))+'deg'); f.style.setProperty('--fd',(.15+k*.07)+'s'); f.style.setProperty('--fc',fc);
    f.innerHTML=`<i class="pin"></i><div class="card"><span class="nm">${nm}</span><span class="pr">${rp(price)}</span><span class="tx">${tx}</span></div>`;
    track.appendChild(f); flags[kind]=f;
    const c=crowns[kind], sz=c.w*1.9, j=svgEl('svg',{class:'joy',viewBox:'-100 -100 200 200',width:sz,height:sz},track);
    j.style.left=(c.x+c.w/2)+'px'; j.style.top=(c.y+c.w*.45)+'px';
    const g=svgEl('g',{},j);
    [-168,-140,-114,-90,-66,-40,-12].forEach((a,i)=>{
      const r0=58+(i%2)*6, r1=r0+16+(i%3)*4, t=a*Math.PI/180, bend=(i%2?5:-5);
      const x0=Math.cos(t)*r0, y0=Math.sin(t)*r0, x1=Math.cos(t)*r1, y1=Math.sin(t)*r1;
      svgEl('path',{d:`M${x0.toFixed(1)} ${y0.toFixed(1)} Q${((x0+x1)/2-Math.sin(t)*bend).toFixed(1)} ${((y0+y1)/2+Math.cos(t)*bend).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`},g);
    });
    const star=(x,y,s)=>`M${x} ${y-s} Q${x} ${y} ${x+s} ${y} Q${x} ${y} ${x} ${y+s} Q${x} ${y} ${x-s} ${y} Q${x} ${y} ${x} ${y-s}Z`;
    svgEl('path',{class:'spk',d:star(-74,-56,9)},g); svgEl('path',{class:'spk',d:star(80,-48,7)},g);
    joys[kind]=j;
  });
  if(!G.fits) for(let k=0;k<=KINDS.length-G.per;k++){
    const s=document.createElement('i'); s.className='snap'; s.style.left=(G.x0+G.SLOT*(k+G.per/2))+'px'; track.appendChild(s);
  }
  $('prev').hidden=$('next').hidden=G.fits;
  arrows();
  sizeFlies();
}

// ---------- section 1: the pool ----------
// The oil surface of wok-empty.webp (fractions of the 2000x972 box) and the six swimmer slots (one per kind, in
// pile order left to right, two staggered rows, all inside the ellipse and clear of the near lip).
const OIL={cx:.5063,cy:.4895,rx:.3563,ry:.3096}, WOK_AR=972/2000, SW_W=.155;
const SLOTS=[[.28,.60],[.375,.40],[.47,.60],[.565,.40],[.66,.60],[.745,.40]];
let WOK={left:0,top:0,w:0,h:0}, HH=0, VH=innerHeight, HOLD=1, H1TOP=0, P2TOP=0, steamSize={w:1,h:1}, oilSize={w:1,h:1}, OILBOX={l:0,t:0,w:1,h:1};
let BRD={}, JS=100, FLEX=20, BIG=200;
const waterY=s=>s.fy*WOK.h+(.72-.5)*SW_W*WOK.w;   // a slot's waterline, in pool px

function layoutHero(){
  const W=hero.clientWidth, H=hero.clientHeight; VH=innerHeight; HH=hero.offsetHeight;
  const cb=copyEl.offsetTop+copyEl.offsetHeight;
  const bottom=H-clamp(H*.012,6,16), top0=cb+clamp(H*.065,36,72);
  const w=Math.max(520,Math.min((bottom-top0)/WOK_AR,W*.68,980)), h=w*WOK_AR;
  const left=(W-w)/2+w*.04, top=bottom-h;
  WOK={left,top,w,h};
  Object.assign(pool.style,{left:left+'px',top:top+'px',width:w+'px',height:h+'px'});
  // the umbrella stands behind the right handle (mirrored: its pole foot is at 59% of the picture's width)
  const uw=w*.27; Object.assign(umbEl.style,{width:uw+'px',left:(w*.955-uw*.59)+'px',top:(h*.40-uw*.9)+'px'});
  // oil shimmer canvas: the oil ellipse's box
  OILBOX={l:(OIL.cx-OIL.rx)*w,t:(OIL.cy-OIL.ry)*h,w:2*OIL.rx*w,h:2*OIL.ry*h};
  Object.assign(oilCv.style,{left:OILBOX.l+'px',top:OILBOX.t+'px',width:OILBOX.w+'px',height:OILBOX.h+'px'});
  oilSize={w:Math.max(1,Math.round(OILBOX.w*.5)),h:Math.max(1,Math.round(OILBOX.h*.5))};
  // steam: rises from the oil, up over the wok
  const sw=Math.min(w*1.15,W), sh=Math.min(h*1.55,H*.9), ox=left+w*OIL.cx, oy=top+h*OIL.cy;
  Object.assign(steamCv.style,{left:(ox-sw/2)+'px',top:(oy-sh)+'px',width:sw+'px',height:sh+'px'});
  steamSize={w:Math.max(1,Math.round(sw*.5)),h:Math.max(1,Math.round(sh*.5))};
  // the jumpers' size and the springboard: it rests on the left handle and runs from a stand outside the wok
  JS=w*.125; FLEX=h*.05;
  const th=w*.016, byb=h*.205;
  BRD={x0:-w*.15,xf:w*.055,x1:w*.215,by:byb-th,th,floor:h*.985,w,h};
  drawLadder(); drawBoard(); updateBoard(true);
  // the hold: the hero stays on screen while the swimmers vault out
  HOLD=Math.round(VH*.65); hold1.style.height=(HH+HOLD)+'px'; H1TOP=hold1.offsetTop;
}

// the springboard: static stand + a plank redrawn as it flexes (flex>0: tip down)
const bd={};
function drawBoard(){
  boardSvg.replaceChildren();
  const {w,h,x0,xf,by,th,floor}=BRD, f=n=>n.toFixed(1);
  boardSvg.setAttribute('viewBox',`0 0 ${f(w)} ${f(h)}`);
  const g=svgEl('g',{},boardSvg);
  // stand: two splayed posts, a cross brace, a foot plate and a head block under the plank's back end
  const sx=x0+w*.035, top=by+th, pw=w*.012;
  svgEl('path',{class:'stand',d:`M${f(sx-w*.03)} ${f(top)} L${f(sx-w*.042)} ${f(floor)} L${f(sx-w*.042+pw)} ${f(floor)} L${f(sx-w*.03+pw)} ${f(top)}Z`},g);
  svgEl('path',{class:'stand',d:`M${f(sx+w*.03)} ${f(top)} L${f(sx+w*.042)} ${f(floor)} L${f(sx+w*.042-pw)} ${f(floor)} L${f(sx+w*.03-pw)} ${f(top)}Z`},g);
  const yA=top+(floor-top)*.28, yB=top+(floor-top)*.62;
  svgEl('path',{class:'post',d:`M${f(sx-w*.033)} ${f(yA)} L${f(sx+w*.038)} ${f(yB)} M${f(sx+w*.033)} ${f(yA)} L${f(sx-w*.038)} ${f(yB)}`},g);
  svgEl('rect',{class:'stand',x:f(sx-w*.058),y:f(floor-h*.02),width:f(w*.116),height:f(h*.022),rx:f(h*.008)},g);
  svgEl('rect',{class:'stand',x:f(x0+w*.005),y:f(top-1),width:f(w*.065),height:f(h*.045),rx:f(h*.008)},g);
  // the fulcrum block sitting on the wok's left handle
  svgEl('rect',{class:'stand',x:f(xf-w*.022),y:f(by+th-1),width:f(w*.044),height:f(h*.024),rx:f(h*.006)},g);
  // hit area, plank, stripe, grain, bolts, spring lines (shapes set in updateBoard)
  bd.hit=svgEl('path',{class:'hit'},g);
  bd.plank=svgEl('path',{class:'plank'},g); bd.stripe=svgEl('path',{class:'stripe'},g); bd.grain=svgEl('path',{class:'grain'},g);
  bd.b1=svgEl('circle',{class:'bolt',r:f(w*.0045),cx:f(x0+w*.03)},g); bd.b2=svgEl('circle',{class:'bolt',r:f(w*.0045),cx:f(xf)},g);
  bd.ink=svgEl('path',{class:'ink'},g);
  bd.last=NaN;
}
let flex=0, flexV=0;
const bend=x=>x>BRD.xf?Math.pow((x-BRD.xf)/(BRD.x1-BRD.xf),2):0;
const boardY=x=>BRD.by+bend(x)*flex;
function updateBoard(force){
  if(!bd.plank||(!force&&Math.abs(flex-bd.last)<.04)) return;
  bd.last=flex;
  const {x0,x1,th,w}=BRD, f=n=>n.toFixed(1), N=16, top=[], bot=[], str=[];
  for(let i=0;i<=N;i++){ const x=x0+(x1-x0)*i/N, y=boardY(x), t=Math.max(0,(x-BRD.xf)/(x1-BRD.xf)), tk=th*(1-.28*t);
    top.push([x,y]); bot.push([x,y+tk]); str.push([x,y+tk*.18]); }
  const tipR=th*.36, P=a=>a.map(p=>f(p[0])+' '+f(p[1])).join(' L');
  const tt=top[N], tb=bot[N];
  bd.plank.setAttribute('d',`M${P(top)} Q${f(tt[0]+tipR*2)} ${f((tt[1]+tb[1])/2)} ${f(tb[0])} ${f(tb[1])} L${P(bot.slice().reverse())}Z`);
  const s0=2, s1=N-1;
  bd.stripe.setAttribute('d',`M${P(top.slice(s0,s1))} L${P(str.slice(s0,s1).reverse())}Z`);
  const g1=top[6], g2=top[9], g3=top[12];
  bd.grain.setAttribute('d',`M${f(g1[0])} ${f(g1[1]+th*.62)} L${f(g2[0])} ${f(g2[1]+th*.58)} M${f(g2[0]+w*.01)} ${f(g3[1]+th*.66)} L${f(g3[0]+w*.018)} ${f(g3[1]+th*.6)}`);
  bd.hit.setAttribute('d',`M${f(x0-w*.01)} ${f(top[0][1]-w*.03)} L${f(x1+w*.02)} ${f(tt[1]-w*.03)} L${f(x1+w*.02)} ${f(tb[1]+w*.022)} L${f(x0-w*.01)} ${f(bot[0][1]+w*.022)}Z`);
  bd.b1.setAttribute('cy',f(boardY(x0+w*.03)+th*.5)); bd.b2.setAttribute('cy',f(boardY(BRD.xf)+th*.5));
  // little "boing" lines under the tip, shown by springLines()
  const bh=k=>BRD.h*k, ix=x1-w*.01, iy=tb[1]+bh(.025);
  bd.ink.setAttribute('d',`M${f(ix-w*.03)} ${f(iy)} q${f(w*.01)} ${f(bh(.03))} ${f(w*.004)} ${f(bh(.06))} M${f(ix)} ${f(iy+bh(.01))} q${f(w*.006)} ${f(bh(.03))} ${f(-w*.002)} ${f(bh(.06))} M${f(ix+w*.03)} ${f(iy)} q${f(-w*.004)} ${f(bh(.03))} ${f(-w*.012)} ${f(bh(.055))}`);
}
function springLines(){ if(reduce||!bd.ink) return; bd.ink.animate([{opacity:0,transform:'translateY(-6px)'},{opacity:1,offset:.2},{opacity:0,transform:'translateY(8px)'}],{duration:520,easing:'ease-out'}); }
// the board is a damped spring pulled down by whoever is standing on it
function stepBoard(dt){
  let target=0; for(const j of jumpers) target=Math.max(target,j.load||0);
  const n=Math.max(1,Math.min(4,Math.round(dt/16.7)));
  for(let i=0;i<n;i++){ flexV+=(target-flex)*.2; flexV*=.8; flex+=flexV; }
  if(Math.abs(flex)<.02&&Math.abs(flexV)<.02&&!target){ flex=0; flexV=0; }
  updateBoard(false);
  return flex!==0||flexV!==0;
}

// the pool ladder: two cream-and-ink rails hooked over the back-right lip, rungs down the inner wall into the oil
function drawLadder(){
  ladderSvg.replaceChildren();
  const {w,h}=WOK, f=n=>n.toFixed(1); ladderSvg.setAttribute('viewBox',`0 0 ${f(w)} ${f(h)}`);
  const xs=[w*.672,w*.722], yTop=h*.045, yBot=h*.235, hook=w*.026;
  const g=svgEl('g',{},ladderSvg);
  const rail=x=>`M${f(x)} ${f(yBot)} L${f(x)} ${f(yTop+h*.03)} C${f(x)} ${f(yTop-h*.05)} ${f(x+hook)} ${f(yTop-h*.06)} ${f(x+hook)} ${f(yTop+h*.02)}`;
  for(let i=0;i<3;i++){ const y=lerp(yTop+h*.06,yBot-h*.02,i/2.2);
    svgEl('line',{class:'rung',x1:f(xs[0]),x2:f(xs[1]),y1:f(y),y2:f(y)},g); svgEl('line',{class:'rung-in',x1:f(xs[0]+3),x2:f(xs[1]-3),y1:f(y-.8),y2:f(y-.8)},g); }
  for(const x of xs){ svgEl('path',{class:'rail',d:rail(x)},g); svgEl('path',{class:'rail-in',d:rail(x)},g);
    svgEl('ellipse',{class:'rip',cx:f(x),cy:f(yBot+2),rx:f(w*.012),ry:f(h*.008)},g); }
}

// ---------- the swimmers: six slots inside the oil, one per kind ----------
let slots=[];
function makeSlots(){
  swim.replaceChildren(); flyLayer.querySelectorAll('.fly').forEach(e=>e.remove());
  const r=rng(SEED+3);
  slots=KINDS.map((kind,i)=>{
    const [fx,fy]=SLOTS[i], el=document.createElement('div'); el.className='slot';
    Object.assign(el.style,{left:fx*100+'%',top:fy*100+'%',width:SW_W*100+'%',zIndex:Math.round(fy*100)});
    el.style.setProperty('--bd',(2.3+r()*.8).toFixed(2)+'s'); el.style.setProperty('--bdl',(-r()*2).toFixed(2)+'s'); el.style.setProperty('--br',((r()<.5?-1:1)*(2+r()*2.5)).toFixed(1)+'deg');
    const rot=(r()-.5)*24;
    el.innerHTML=`<i class="shd"></i><div class="sw"><div class="bob"><img alt="" draggable="false"></div></div><i class="glint"></i>`;
    const img=el.querySelector('img'); img.src=gimg(kind,1); img.style.rotate=rot+'deg';
    swim.appendChild(el);
    const fly=document.createElement('div'), fin=document.createElement('div'), fi=new Image(); fly.className='fly'; fin.className='fin'; fi.src=gimg(kind,1); fi.alt='';
    fin.appendChild(fi); fly.appendChild(fin); flyLayer.appendChild(fly);
    return {kind,i,fx,fy,el,img,rot,on:false,fly,fin,v:0,a:i*.07,spin:(i%2?1:-1)*360,spin2:(i%2?-1:1)*360,popT:0};
  });
}
const slotOf=kind=>slots.find(s=>s.kind===kind);
function setOn(s){ s.on=true; s.el.classList.add('on'); }
function popSlot(s){
  setOn(s); if(reduce) return;
  s.img.getAnimations().forEach(a=>a.cancel());
  s.img.animate([
    {transform:'translateY(85%) rotate(-16deg) scale(.9)',opacity:0},
    {transform:'translateY(-16%) rotate(7deg) scale(1.05)',opacity:1,offset:.5},
    {transform:'translateY(5%) rotate(-3deg) scale(.98)',offset:.75},
    {transform:'none',opacity:1}],{duration:720,easing:'cubic-bezier(.2,.7,.3,1)'});
}
function dunk(s){ if(reduce||!s.on) return; s.img.getAnimations().forEach(a=>a.cancel());
  s.img.animate([{transform:'none'},{transform:'translateY(70%) rotate(10deg)',opacity:.4}],{duration:180,easing:'ease-in',fill:'forwards'}); }
function fillAll(){ for(const s of slots){ s.img.getAnimations().forEach(a=>a.cancel()); setOn(s); } }

// ---------- the divers ----------
const RUN=920, CROUCH=210, AIR=1000;
let jumpers=[], nextSpawn=Infinity, manualQ=0, manualAt=0, lastRun=-1e9, cycle=0, partyOn=false, pops=[];
function nextKind(){
  const busy=new Set(jumpers.map(j=>j.kind));
  const empty=slots.find(s=>!s.on&&!busy.has(s.kind)); if(empty) return empty.kind;
  for(let i=0;i<KINDS.length;i++){ const k=KINDS[(cycle+i)%KINDS.length]; if(!busy.has(k)){ cycle=(cycle+i+1)%KINDS.length; return k; } }
  return null;
}
function launch(now){
  const kind=nextKind(); if(!kind) return false;
  const S=JS*SPR[kind].s, el=document.createElement('div'), jin=document.createElement('div');
  el.className='jumper'; jin.className='jin'; jin.style.backgroundImage=`url(img/sprite-${kind}.webp)`;
  el.style.width=el.style.height=S+'px'; el.appendChild(jin); pool.appendChild(el);
  const s=slotOf(kind);
  jumpers.push({kind,s,el,jin,S,t0:now,f:-1,z:-1,clip:'',lx:0,ly:0,launched:false,splashed:false,load:0,apex:WOK.h*(.24+Math.random()*.04)-clamp(WOK.h*.07,20,36)});   // a lower peak: the divers stay clear of the hero CTA at every viewport
  lastRun=now; return true;
}
function stepJumper(j,now){
  const t=now-j.t0, S=j.S, cfg=SPR[j.kind], foot=(cfg.foot-200)/400*S;
  const xs=BRD.x0+S*.32, xt=BRD.x1-S*.24;
  let x,y,f,rot=0,sx=1,sy=1,z=8;
  if(t<RUN){
    const u=t/RUN; x=lerp(xs,xt,u*(.75+.25*u)); f=Math.floor(t/115)%2;
    j.load=FLEX*.32*bend(x);
    y=boardY(x)-foot-Math.abs(Math.sin(t/115*Math.PI))*S*.05; rot=-3;
  }else if(t<RUN+CROUCH){
    const u=(t-RUN)/CROUCH, sq=Math.sin(u*Math.PI);
    x=xt; f=0; sy=1-.12*sq; sx=1+.06*sq; j.load=FLEX*(.32+.68*Math.sin(Math.min(1,u*1.5)*Math.PI/2));
    y=boardY(x)-foot*sy; rot=4*sq;
  }else{
    if(!j.launched){ j.launched=true; j.load=0; flexV-=FLEX*.42; j.lx=xt; j.ly=boardY(xt)-foot; springLines(); }
    const k=(t-RUN-CROUCH)/AIR, tx=j.s.fx*WOK.w, ty=waterY(j.s)+S*.12;
    x=lerp(j.lx,tx,k); y=lerp(j.ly,ty,k)-j.apex*4*k*(1-k);
    if(k<.48){ f=2; rot=lerp(-12,4,k/.48); sx=sy=1+.04*Math.sin(k/.48*Math.PI); }
    else{ f=3; rot=4+(k-.48)/.52*cfg.pitch; }
    z=k<.55?8:5;
    const wy=waterY(j.s);
    if(!j.splashed&&y+S*.26>=wy){ j.splashed=true; splash(j.s,now); }
    if(k>.6){ const B=(y+S/2)-wy; const c=B>0?`inset(-60% -60% ${B.toFixed(1)}px -60%)`:'none'; if(c!==j.clip){ j.clip=c; j.el.style.clipPath=c; } }
    if(k>1.32||y-S/2>wy){ j.done=true; return; }
  }
  if(f!==j.f){ j.f=f; j.jin.style.backgroundPosition=`${(f*100/3).toFixed(3)}% 0`; }
  if(z!==j.z){ j.z=z; j.el.style.zIndex=z; }
  j.el.style.transform=`translate(${(x-S/2).toFixed(1)}px,${(y-S/2).toFixed(1)}px)`;
  j.jin.style.transform=`rotate(${rot.toFixed(1)}deg) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
}
function stepParty(now){
  if(now>=nextSpawn){ if(launch(now)) nextSpawn=now+2200; else nextSpawn=now+400; }
  if(manualQ>0&&now>=manualAt&&now-lastRun>380){ if(launch(now)){ manualQ--; nextSpawn=Math.max(nextSpawn,now+1500); } manualAt=now+380; }
  for(const j of jumpers) stepJumper(j,now);
  if(jumpers.some(j=>j.done)){ jumpers=jumpers.filter(j=>{ if(j.done){ j.el.remove(); return false; } return true; }); }
  for(let i=pops.length-1;i>=0;i--) if(now>=pops[i].at){ popSlot(pops[i].s); pops.splice(i,1); }
}
function manualLaunch(){
  if(reduce){ return; }
  if(!partyOn){ document.getElementById('top').scrollIntoView({behavior:'smooth'}); return; }
  if(manualQ<3) manualQ++;
  flexV+=FLEX*.12; kick();
}
function setParty(on,now){
  partyOn=on;
  if(on){ nextSpawn=now+350; manualQ=0; }
  else{
    for(const j of jumpers){ const el=j.el; el.animate([{opacity:1},{opacity:0}],{duration:160}).onfinish=()=>el.remove(); }
    jumpers=[]; pops=[]; nextSpawn=Infinity; fillAll();
  }
}

// a plunge: the golden crown splash, a comic stamp, ripples, a steam spike, the sound; the photo pops up 200ms later
const splashImg=new Image(); splashImg.src='img/splash-gold.webp';
let ripples=[], heat=.25, stampI=0;
function splash(s,now){
  const cx=s.fx*WOK.w, wy=waterY(s), sw=WOK.w*.24, sh=sw*540/960;
  const im=new Image(); im.src=splashImg.src; im.className='splash'; im.alt='';
  Object.assign(im.style,{left:(cx-sw*.49)+'px',top:(wy-sh*.78)+'px',width:sw+'px'});
  pool.appendChild(im);
  im.animate([{transform:'scale(.35,.28)',opacity:0},{transform:'scale(.82,.9)',opacity:1,offset:.22},{transform:'scale(1.08)',opacity:.95,offset:.58},{transform:'scale(1.12,1.02)',opacity:0}],
    {duration:480,easing:'cubic-bezier(.2,.7,.3,1)'}).onfinish=()=>im.remove();
  stamp(cx,wy,s.i);
  ripples.push({u:(cx-OILBOX.l)/OILBOX.w,v:(wy-OILBOX.t)/OILBOX.h,t0:(now-T0)/1000}); if(ripples.length>4) ripples.shift();
  heat=Math.min(1.7,heat+.55);
  if(s.on) dunk(s);
  pops.push({s,at:now+200});
  if(heroVis&&document.visibilityState==='visible') sfx.dive(.8);
}
function stamp(cx,wy,i){
  const word=STAMPS[stampI++%STAMPS.length], side=(stampI%2?1:-1), el=document.createElement('div'); el.className='stamp';
  const pts=[]; for(let k=0;k<18;k++){ const a=k/18*Math.PI*2, r=(k%2?.78:1)*(1+(Math.random()-.5)*.12); pts.push(`${(Math.cos(a)*76*r).toFixed(1)},${(Math.sin(a)*52*r).toFixed(1)}`); }
  el.innerHTML=`<svg viewBox="-80 -58 160 116"><polygon class="burst" points="${pts.join(' ')}"/><text x="0" y="8" text-anchor="middle">${word}</text></svg>`;
  pool.appendChild(el);
  const w=el.offsetWidth||110, x=clamp(cx+side*WOK.w*.1-w/2,-w*.2,WOK.w-w*.8), y=wy-WOK.h*.34;
  Object.assign(el.style,{left:x+'px',top:y+'px'});
  const r0=side*-8;
  el.animate([{transform:`scale(0) rotate(${r0*3}deg)`,opacity:0},{transform:`scale(1.18) rotate(${r0}deg)`,opacity:1,offset:.2},{transform:`scale(1) rotate(${r0*.8}deg)`,opacity:1,offset:.36},
    {transform:`scale(1) rotate(${r0*.8}deg)`,opacity:1,offset:.76},{transform:`translateY(-12px) scale(.94) rotate(${r0*.5}deg)`,opacity:0}],{duration:950,easing:'ease-out'}).onfinish=()=>el.remove();
}

// ---------- WebGL: oil shimmer + ripples, and steam (half resolution) ----------
const GL_NOISE=`float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}`;
function glProgram(cv,FS){
  const gl=cv.getContext('webgl',{premultipliedAlpha:true,alpha:true,antialias:false});
  if(!gl) return null;
  const VS=`attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}`;
  const sh=(type,src)=>{const o=gl.createShader(type);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o;};
  const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  return {gl,u:name=>gl.getUniformLocation(pr,name),
    draw(w,h){ if(cv.width!==w||cv.height!==h){ cv.width=w; cv.height=h; gl.viewport(0,0,w,h); } gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLE_STRIP,0,4); }};
}
let oilGL=null, steamGL=null;
function makeOil(){
  const P=glProgram(oilCv,`precision highp float;varying vec2 uv;uniform float t,heat;uniform vec4 rp[4];${GL_NOISE}
    void main(){
      vec2 p=uv*2.-1.; float r=length(p);
      float m=1.-smoothstep(.8,1.,r);
      vec2 q=uv*vec2(4.2,2.);
      float n1=fbm(q*1.3+vec2(t*.10,t*.04));
      float n2=fbm(q*2.6+vec2(-t*.07,t*.09)+n1*1.6);
      float glint=smoothstep(.6,.8,n2)*.5+smoothstep(.72,.86,n1)*.25;
      float ring=0.;
      for(int i=0;i<4;i++){ vec4 R=rp[i]; float age=t-R.z;
        if(age>0.&&age<2.4){ float d=length(uv-R.xy); float w=age*.34+.012;
          ring+=R.w*(exp(-pow((d-w)*34.,2.))+.55*exp(-pow((d-w*.6)*42.,2.)))*exp(-age*1.7); } }
      float glow=heat*.1*(1.-r*r);
      float a=clamp((glint*(.5+heat*.25)+ring*.9+glow)*m,0.,.72);
      vec3 col=mix(vec3(1.,.84,.5),vec3(1.,.97,.86),clamp(ring+glint*.5,0.,1.));
      gl_FragColor=vec4(col*a,a);
    }`);
  if(!P) return null;
  const uT=P.u('t'), uH=P.u('heat'), uR=P.u('rp'), buf=new Float32Array(16);
  return (time,heat)=>{
    buf.fill(0); ripples.forEach((r,i)=>{ buf[i*4]=r.u; buf[i*4+1]=r.v; buf[i*4+2]=r.t0; buf[i*4+3]=1; });
    for(let i=ripples.length;i<4;i++) buf[i*4+2]=-99;
    P.gl.uniform1f(uT,time); P.gl.uniform1f(uH,heat); P.gl.uniform4fv(uR,buf); P.draw(oilSize.w,oilSize.h);
  };
}
function makeSteam(){
  const P=glProgram(steamCv,`precision highp float;varying vec2 uv;uniform float t,heat,asp;${GL_NOISE}
    void main(){
      vec2 q=uv*vec2(asp,1.);
      float up=1.-uv.y;
      vec2 w=vec2(fbm(q*2.2+vec2(0.,t*.45)),fbm(q*2.2+vec2(4.1,t*.4)));
      float s=fbm(q*vec2(2.,1.4)+(w-.5)*2.+vec2(0.,t*.55));
      float width=.2+up*.24;
      float col=exp(-pow((uv.x-.5+(w.x-.5)*up*.3)/width,2.));
      float m=col*smoothstep(0.,.18,up)*(1.-smoothstep(.45,1.,up));
      float d=smoothstep(.35,.85,s)*m*(.42+heat*.62);
      float a=clamp(d*.55,0.,.72);
      gl_FragColor=vec4(vec3(1.,.985,.955)*a,a);
    }`);
  if(!P) return null;
  const uT=P.u('t'), uH=P.u('heat'), uA=P.u('asp');
  return (time,heat)=>{ P.gl.uniform1f(uT,time); P.gl.uniform1f(uH,heat); P.gl.uniform1f(uA,steamSize.w/steamSize.h); P.draw(steamSize.w,steamSize.h); };
}

// ---------- the bridge: Act 1 → 2, "vault out & shake dry" ----------
// pH: 0..1 through the hold (the hero is held): the six swimmers spring up out of the oil in a staggered arc, trailing
// ink motion lines and golden drops. pT: 0..1 as the deck comes up: they are carried on the fixed #flyLayer straight
// to the crowning spot of their own pile (reached at LAND_AT, when the piles are in view), where they land with a flop
// and a shake, and become the pile's real, clickable top piece while the rest of the pile tumbles in behind them.
let pH=0, pT=0, flyOn=false, trailDirty=false;
const LAND_AT=.86, VAULT_LEN=.58, CARRY_LIFT=90;
function sizeFlies(){
  BIG=Math.max(...KINDS.map(k=>crowns[k]?crowns[k].w:100));
  for(const s of slots){ s.fly.style.width=s.fly.style.height=BIG+'px'; }
  const dpr=Math.min(2,devicePixelRatio||1); trailCv.width=Math.round(innerWidth*dpr); trailCv.height=Math.round(innerHeight*dpr);
  trailCv.style.width=innerWidth+'px'; trailCv.style.height=innerHeight+'px'; tctx.setTransform(dpr,0,0,dpr,0,0); trailDirty=true;
}
// the vault path (heroY = 0: the hero is held while it happens)
function apexOf(s){
  const c=crowns[s.kind], sx=WOK.left+s.fx*WOK.w, cx=c.x+c.w/2-piles.scrollLeft;
  return [sx+(cx-sx)*.38, Math.max(VH*.2,WOK.top-WOK.h*(.02+.08*((s.i*2)%3)))];
}
function vpos(s,v){
  const sx=WOK.left+s.fx*WOK.w, sy=WOK.top+s.fy*WOK.h, [ax,ay]=apexOf(s);
  return [sx+(ax-sx)*smooth(v), sy+(ay-sy)*backOut(v)];
}
function bridge(now){
  if(reduce) return false; // reduced motion: swimmers stay put in the wok, the piles are simply there
  const y1=scrollY-H1TOP, heroY=y1<0?-y1:-Math.max(0,y1-HOLD);
  const out=pH>0||pT>0;
  if(!out){
    if(flyOn){ flyOn=false; for(const s of slots){ s.fly.classList.remove('on'); s.el.classList.remove('out'); } clearTrail(); }
    return false;
  }
  flyOn=true;
  if(pT>=LAND_AT) land(false); else if(landed&&pT<LAND_AT-.07) unland();
  if(landed){ for(const s of slots){ s.fly.classList.remove('on'); s.el.classList.add('out'); } clearTrail(); return false; }
  const s2top=Math.max(0,P2TOP-scrollY), sl=piles.scrollLeft, c=smooth(clamp(pT/LAND_AT,0,1));
  let moving=false;
  for(const s of slots){
    const v=clamp((pH-s.a)/VAULT_LEN,0,1); s.v=v;
    if(v<=0&&pT<=0){ s.fly.classList.remove('on'); s.el.classList.remove('out'); continue; }
    s.el.classList.add('out'); s.fly.classList.add('on'); moving=true;
    const crown=crowns[s.kind], sw0=SW_W*WOK.w;
    const S0x=WOK.left+s.fx*WOK.w, S0y=heroY+WOK.top+s.fy*WOK.h, [ax,ay]=apexOf(s);
    const Cx=crown.x+crown.w/2-sl, Cy=s2top+crown.y+crown.w/2;
    const bob=reduce?0:Math.sin(now/620+s.i*1.7)*6*v*(1-c);
    let x=S0x+(ax-S0x)*smooth(v), y=S0y+(ay-S0y)*backOut(v)+bob;
    const mid=lerp(sw0,crown.w,.55); let size=lerp(sw0,mid,smooth(v));
    const R1=s.rot+s.spin; let rot=s.rot+s.spin*easeOut(v)+(reduce?0:Math.sin(now/900+s.i)*4*v*(1-c));
    if(c>0){
      x=ax+(Cx-ax)*c; y=(ay+bob)+(Cy-ay-bob)*c-CARRY_LIFT*Math.sin(Math.PI*c);
      size=lerp(mid,crown.w,c);
      const R2=crown.rot+360*Math.round((R1-crown.rot)/360)+s.spin2;
      rot=lerp(R1,R2,easeInOut(c));
    }
    s.fly.style.transform=`translate(${(x-BIG/2).toFixed(1)}px,${(y-BIG/2).toFixed(1)}px)`;
    s.fin.style.transform=`rotate(${rot.toFixed(1)}deg) scale(${(size/BIG).toFixed(4)})`;
    // rising out of the oil: clipped at the waterline for the first part of the vault
    const wl=S0y+(.72-.5)*sw0, B=(y+BIG/2)-wl;
    const clip=v<.5&&pT<=0&&B>0?`inset(-60% -60% ${B.toFixed(1)}px -60%)`:'none';
    if(clip!==s.clip){ s.clip=clip; s.fly.style.clipPath=clip; }
  }
  drawTrail(c);
  return moving;
}
function clearTrail(){ if(trailDirty){ tctx.clearRect(0,0,innerWidth,innerHeight); trailDirty=false; } }
// ink motion lines behind each vaulting swimmer + golden drops falling off it (all from the path, so it reverses)
function drawTrail(c){
  clearTrail(); if(reduce||c>=.3) return;
  const fade=1-c/.3; let any=false;
  tctx.lineCap='round'; tctx.lineJoin='round';
  for(const s of slots){
    const v=s.v; if(v<=.02||v>=1) continue;
    // short curved speed strokes on either side of the piece, starting a little behind it
    const pts=[]; for(let j=0;j<6;j++){ const vv=v-(.05+j*.014); if(vv<=0) break; pts.push(vpos(s,vv)); }
    if(pts.length>2&&v<.92){
      const [x0,y0]=pts[0], [x1,y1]=pts[pts.length-1], dl=Math.hypot(x1-x0,y1-y0);
      if(dl>8){
        const nx=-(y1-y0)/dl, ny=(x1-x0)/dl, sz=lerp(SW_W*WOK.w,BIG,.3);
        tctx.strokeStyle='#3B2A20';
        [[-.34,2.6,1],[.3,2.2,.8],[-.12,1.6,.55]].forEach(([off,lw,len])=>{
          const n=Math.max(2,Math.round(pts.length*len)); tctx.beginPath();
          for(let k=0;k<n;k++){ const [px,py]=pts[k], o=off*sz*(1-k/n*.25); k?tctx.lineTo(px+nx*o,py+ny*o):tctx.moveTo(px+nx*o,py+ny*o); }
          tctx.globalAlpha=.75*fade*Math.sin(Math.PI*Math.min(1,v/.92)); tctx.lineWidth=lw; tctx.stroke();
        });
        any=true;
      }
    }
    for(const [d,dir] of [[.1,-1],[.2,1],[.32,-1],[.46,1]]){
      const age=v-d; if(age<=0||age>=.38) continue;
      const [px,py]=vpos(s,d), x=px+dir*age*150*(1+d), y=py+age*age*1700-age*90, r=4.2*(1-age*1.4);
      const gr=tctx.createRadialGradient(x-r*.35,y-r*.4,0,x,y,r);
      gr.addColorStop(0,'#FFF3C4'); gr.addColorStop(.45,'#F2B640'); gr.addColorStop(1,'#C9821E');
      tctx.globalAlpha=fade*(1-age/.38); tctx.fillStyle=gr; tctx.beginPath(); tctx.ellipse(x,y,r*.85,r,0,0,Math.PI*2); tctx.fill(); any=true;
    }
  }
  tctx.globalAlpha=1; trailDirty=any;
}
// the landing: each swimmer becomes its pile's crowning piece; the rest of the pile tumbles in behind it
function land(instant){
  if(landed) return; landed=true;
  if(!reduce) for(const s of slots){ s.fly.classList.remove('on'); s.el.classList.add('out'); }
  clearTrail();
  for(const p of pieces){ p.el.classList.remove('off'); }
  KINDS.forEach(k=>flags[k].classList.add('up'));
  if(instant||reduce) return;
  const u=G.u;
  KINDS.forEach(kind=>{
    const c=crowns[kind], r=c.rot;
    c.img.style.transformOrigin='50% 68%';
    c.img.animate([
      {transform:`translateY(${-14*u}px) rotate(${r}deg)`},
      {transform:`translateY(${5*u}px) rotate(${r}deg) scale(1.14,.8)`,offset:.15},
      {transform:`translateY(${-7*u}px) rotate(${r}deg) scale(.95,1.07)`,offset:.3},
      {transform:`rotate(${r-10}deg)`,offset:.43},{transform:`rotate(${r+10}deg)`,offset:.54},{transform:`rotate(${r-7}deg)`,offset:.65},
      {transform:`rotate(${r+5}deg)`,offset:.76},{transform:`rotate(${r-2}deg)`,offset:.88},{transform:`rotate(${r}deg)`}],{duration:1050,easing:'ease-out'});
    // three golden drops shaken off
    [-1,1,.3].forEach((d,i)=>{
      const e=document.createElement('i'); e.className='drop';
      e.style.left=(c.x+c.w*.5)+'px'; e.style.top=(c.y+c.w*.32)+'px'; track.appendChild(e);
      e.animate([{transform:'translate(0,0) scale(.6)',opacity:0},{opacity:1,offset:.1},
        {transform:`translate(${d*(30+i*8)*u}px,${-34*u}px) scale(1)`,offset:.45},{transform:`translate(${d*(52+i*10)*u}px,${30*u}px) scale(.7)`,opacity:0}],
        {duration:640,delay:430+i*70,easing:'cubic-bezier(.3,.6,.5,1)',fill:'backwards'}).onfinish=()=>e.remove();
    });
  });
  for(const p of pieces){
    if(p.crown) continue;
    const c=crowns[p.kind], main=p.k>=0&&p.k<KINDS.length;
    const dx=main?(c.x+c.w/2)-(p.x+p.w/2):0, dy=main?(c.y+c.w/2)-(p.y+p.w/2):-p.w;
    const rest=`rotate(${p.rot}deg)`, delay=main?90+Math.hypot(dx,dy)*.55+Math.random()*120:Math.random()*240;
    p.img.animate([
      {transform:`translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) rotate(${(p.rot-50).toFixed(1)}deg) scale(.35)`,opacity:0},
      {opacity:1,offset:.2},
      {transform:`translateY(${(-12*u).toFixed(1)}px) rotate(${(p.rot+6).toFixed(1)}deg)`,offset:.72},
      {transform:rest}],{duration:560,delay,easing:'cubic-bezier(.2,.7,.3,1)',fill:'backwards'});
  }
}
function unland(){
  if(!landed) return; landed=false; setHover(null);
  for(const p of pieces){ p.img.getAnimations().forEach(a=>a.cancel()); p.el.classList.add('off'); p.ox=p.oy=p.vx=p.vy=0; p.hop=-1; p.moving=false; p.el.style.transform=''; }
  track.querySelectorAll('.drop').forEach(e=>e.remove());
  KINDS.forEach(k=>flags[k].classList.remove('up','lift'));
}

// ---------- pile pieces: hop on tap and (mouse) nudged out of the pointer's way ----------
const mouse={x:-9999,y:-9999,in:false};
function physics(now,sl){
  if(!landed) return false;
  let busy=false; const mx=mouse.x+sl, R=150*G.u;
  for(const p of pieces){
    let tx=0,ty=0;
    if(fine&&!reduce&&mouse.in&&!zooming){ const dx=p.x+p.w/2-mx, dy=p.y+p.w/2-mouse.y, d=Math.hypot(dx,dy);
      if(d<R&&d>0){ const k=(1-d/R)*38*G.u; tx=dx/d*k; ty=dy/d*k; } }
    if(!p.moving&&!tx&&!ty&&p.hop<0) continue;
    p.vx=(p.vx+(tx-p.ox)*.18)*.72; p.vy=(p.vy+(ty-p.oy)*.18)*.72; p.ox+=p.vx; p.oy+=p.vy;
    let hy=0,hr=0,sc=1;
    if(p.hop>0&&now>=p.hop){
      const k=(now-p.hop)/380, b=Math.sin(Math.PI*k);
      if(k<1&&!reduce){ hy=-b*10*G.u; hr=b*6; sc=1+b*.1; } else p.hop=-1;
    }
    busy=true;
    if(p.hop<0&&!tx&&!ty&&Math.abs(p.ox)+Math.abs(p.oy)+Math.abs(p.vx)+Math.abs(p.vy)<.05){
      p.ox=p.oy=p.vx=p.vy=0; p.moving=false; p.el.style.transform=''; continue; }
    p.moving=true;
    p.el.style.transform=`translate(${p.ox.toFixed(2)}px,${(p.oy+hy).toFixed(2)}px) rotate(${hr.toFixed(2)}deg)${sc!==1?` scale(${sc.toFixed(3)})`:''}`;
  }
  return busy;
}

// ---------- 2 → 3 · the rombong (ported from wok.js, tightened: zoom 1.55 H, hold .25 H) ----------
const stage2=$('stage2'), scene=$('scene'), view=$('view'), cartEl=$('cart'), groundEl=$('cartGround'), cartBack=$('cartBack');
const s3bg=$('s3bg'), s3mask=$('s3mask'), s3inner=$('s3inner'), s3g=$('s3g'), gH=s3g.querySelector('.g-h');
const s3layers=[...s3bg.querySelectorAll('[data-d]')].map(el=>({el,d:+el.dataset.d})), mHead=sec2.querySelector('.m-head'), anchor3=$('lokasi');
const ART={w:600,h:916,gx:60,gy:214.83,gw:480,gh:360.6,bodyR:591,wheelR:76,ground:912,handle:95};
let B={W:0}, zS=0, zLast=-1, sLast=-1, zooming=false, zoomSL=0;
const io2=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
function bLayout(){
  const W=stage2.clientWidth, H=stage2.clientHeight, wide=W>=900&&W/H>=1.1, top=96, bot=40, avail=H-top-bot;
  const k=Math.min(wide?W/3/ART.w:(W-40)/ART.w, avail/ART.h), ay=top+(avail-ART.h*k)/2;
  const xS=wide?W-Math.max(W/6,ART.w*k/2+32)-ART.handle*k:W/2, xE=-(ART.w/2+ART.handle+40)*k-20;
  B={W,H,k,gw:ART.gw*k,gh:ART.gh*k,cx:xE,cy:ay+(ART.gy+ART.gh/2)*k,cu:240*k,travel:xS-xE,zoomPx:H*1.55,holdPx:H*.25,wide,pileH:null,over:0};
  groundEl.style.top=(ay+ART.ground*k)+'px';
  Object.assign(cartBack.style,{width:B.gw+'px',height:B.gh+'px'});
  s3g.classList.toggle('narrow',!wide);
  const gwid=wide?Math.min(W-96,1040):W-40, x0=(W-gwid)/2;
  gH.style.fontSize=(wide?clamp(gwid*.06,36,80):clamp(gwid*.1,30,48))+'px';
  Object.assign(s3g.style,{left:x0+'px',width:gwid+'px',top:'0px',transform:''});
  const gh=s3g.offsetHeight;
  B.over=Math.max(0,gh-avail); s3g.style.top=(top+Math.max(0,(avail-gh)/2))+'px';
  B.x0=x0; B.bgF=90*k+40; B.bgA=W;
  s3mask.style.width=(B.bgA+B.bgF+2*W)+'px';
  s3mask.style.maskImage=s3mask.style.webkitMaskImage=`linear-gradient(90deg,transparent ${B.bgA}px,#000 ${B.bgA+B.bgF}px)`;
  s3inner.style.width=W+'px';
  const pad=parseFloat(getComputedStyle(mHead).paddingTop)||0;
  B.headTop=mHead.offsetTop+pad; B.headH=mHead.offsetHeight-pad;
  pin2.style.height=(H+B.holdPx+B.zoomPx+B.over)+'px';
  anchor3.style.top=(B.holdPx+B.zoomPx)+'px';
  P2TOP=pin2.offsetTop;
  zLast=-1; rombong(zS,Math.max(0,scrollY-P2TOP));
}
const sv0=()=>Math.min(B.gw/B.W,B.gh/B.H);
function camera(z,dx,bob){
  const W=B.W, H=B.H, gw=B.gw, gh=B.gh, gcx=B.cx+dx, gcy=B.cy+bob;
  const c=Math.exp(Math.log(1/sv0())*(1-z));
  const tx=(W/2+(gcx-W/2)*z)-c*gcx, ty=(H/2+(gcy-H/2)*z)-c*gcy;
  scene.style.transform=`translate(${tx}px,${ty}px) scale(${c})`; B.camTx=tx; B.camC=c;
  const offX=Math.abs((gcx-W/2)*z)/c, offY=Math.abs((gcy-H/2)*z)/c;
  const rw=Math.min(gw,W/c+2*offX), rh=Math.min(gh,H/c+2*offY);
  const a0=Math.min(gw,gh*W/H)/Math.min(gh,gw*H/W), a1=gw/gh, an=rw/rh;
  const q=Math.abs(a1-a0)<1e-3?z:clamp((an-a0)/(a1-a0),0,1);
  const sv=Math.max(rw/W,rh/H), winW=rw/sv, winH=rh/sv, cX=(W-winW)/2, cY=(H-winH)/2;
  cartEl.style.transform=`translate(${gcx-ART.w/2*B.k}px,${gcy-(ART.gy+ART.gh/2)*B.k}px) scale(${B.k})`;
  cartEl.style.setProperty('--spin',(dx/(ART.wheelR*B.k))*57.3+'deg'); cartEl.style.setProperty('--glare',z);
  cartBack.style.transform=`translate(${gcx-gw/2}px,${gcy-gh/2}px)`;
  view.style.transform=`translate(${gcx-sv*W/2}px,${gcy-sv*H/2}px) scale(${sv})`;
  sec2.style.clipPath=z>0?`inset(${cY}px ${cX}px)`:'';
  const lift=cY?Math.max(0,cY+winH*.06-B.headTop):0;
  mHead.style.translate=lift?`0 ${lift}px`:'';
  if(B.pileH==null&&pieces.length) B.pileH=G.FLOOR-Math.min(...pieces.filter(p=>p.k>=0&&p.k<KINDS.length).map(p=>p.y));
  if(q>0&&B.pileH){
    const headBot=B.headTop+lift+B.headH+winH*.03, room=Math.max(winH*.35,cY+winH-headBot);
    const kT=Math.min(1,room/B.pileH,(winW*.97)/(KINDS.length*G.SLOT)), kq=1+(kT-1)*q;
    const mid=G.x0+KINDS.length*G.SLOT/2-(G.fits?0:zoomSL), sx=-kq*(mid-W/2)*q;
    piles.style.transformOrigin='50% 100%';
    piles.style.transform=`translate(${sx}px,${-cY}px) scale(${kq})`;
  }else piles.style.transform='';
}
function slideBg(t){ s3mask.style.transform=`translate3d(${t}px,0,0)`; s3inner.style.transform=`translate3d(${-t}px,0,0)`; }
function revealGrid(edge,m){
  s3g.style.pointerEvents=m<.6?'none':'';
  s3g.classList.toggle('inked',m>.92);
  if(m>=1){ s3g.style.maskImage=s3g.style.webkitMaskImage=''; slideBg(-B.bgF-B.bgA-10); return; }
  const F=(90*B.k+40)*Math.min(1,(1-m)*4);
  const start=B.cx+B.travel+(ART.bodyR-ART.w/2)*B.k, far=B.x0+s3g.offsetWidth+F;
  const e=edge+Math.max(0,far-start)*(1-clamp(m*6,0,1))-B.x0;
  s3g.style.maskImage=s3g.style.webkitMaskImage=`linear-gradient(90deg,transparent ${e-F*.25}px,#000 ${e+F*.75}px)`;
  slideBg(B.camTx+B.camC*(e+B.x0)-B.bgF*.25-B.bgA);
}
function setZoom(on){
  if(on===zooming) return; zooming=on;
  view.classList.toggle('zooming',on); scene.classList.toggle('still',!on); setHover(null);
  if(on){
    if(!landed) land(true);
    pieces.forEach(p=>p.img.getAnimations().forEach(a=>a.finish()));
    if(!G.fits){ zoomSL=piles.scrollLeft; piles.classList.remove('scroll'); track.style.transform=`translateX(${-zoomSL}px)`; }
  }else{
    piles.style.transform=''; mHead.style.translate=''; sec2.style.clipPath='';
    if(!G.fits){ track.style.transform=''; piles.classList.add('scroll'); piles.scrollLeft=zoomSL; }
  }
}
function rombong(zp,s){
  const z=reduce?(zp>.3?1:0):easeInOut(clamp(zp/.55,0,1));
  const m=reduce?(zp>.3?1:0):io2(clamp((zp-.3)/.7,0,1));
  const dx=B.travel*(1-m), rolling=m>0&&m<1;
  const bob=rolling&&!reduce?Math.abs(Math.sin(dx/(B.cu*.11)))*-B.cu*.012:0;
  setZoom(zp>.002);
  camera(z,dx,bob);
  revealGrid(B.cx+dx+(ART.bodyR-ART.w/2)*B.k,m);
  groundEl.style.opacity=1-m;
  const over=B.over?clamp(s-B.holdPx-B.zoomPx,0,B.over):0;
  if(!reduce) for(const l of s3layers) l.el.style.translate=`${(dx*l.d).toFixed(1)}px ${((1-z)*B.H*.25*l.d-over*l.d).toFixed(1)}px`;
  s3g.style.transform=over?`translateY(${-over}px)`:'';
}

// ---------- the one loop: runs only while something moves ----------
let raf=0, lastNow=0, heroVis=true, copyP=0;
const T0=performance.now();   // shader clock origin (keeps float time small)
function kick(){ if(!raf) raf=requestAnimationFrame(frame); }
function frame(now){
  raf=0;
  let dt=now-(lastNow||now);
  if(dt>250){ const gap=dt-16.7; jumpers.forEach(j=>j.t0+=gap); pops.forEach(p=>p.at+=gap); if(nextSpawn!==Infinity) nextSpawn+=gap; dt=16.7; }
  lastNow=now; dt=Math.min(50,dt);
  const y=scrollY, y1=y-H1TOP, sl=piles.scrollLeft; let busy=false;
  if(!reduce){
    const ph=clamp(y1/HOLD,0,1), pt=clamp((y1-HOLD)/HH,0,1), e=1-Math.pow(.8,dt/16.7);
    pH+=(ph-pH)*e; if(Math.abs(ph-pH)<.0005) pH=ph; else busy=true;
    pT+=(pt-pT)*e; if(Math.abs(pt-pT)<.0005) pT=pt; else busy=true;
    if(bridge(now)) busy=true;
    // the hero copy steps back (lifts, softens) while the swimmers vault over it
    if(pH!==copyP){ copyP=pH; const k=smooth(pH); copyEl.style.opacity=pH?(1-.6*k).toFixed(3):''; copyEl.style.transform=pH?`translateY(${(-28*k).toFixed(1)}px)`:''; }
    const party=heroVis&&pH===0&&pT===0;
    if(party!==partyOn) setParty(party,now);
    if(partyOn){ stepParty(now); busy=true; }
    if(stepBoard(dt)) busy=true;
  }
  // the rombong: eased towards the scroll position, so a mouse wheel's steps don't jerk the camera
  if(B.W){
    const s=y-P2TOP, zt=clamp((s-B.holdPx)/B.zoomPx,0,1);
    zS+=(zt-zS)*(reduce?1:1-Math.pow(.78,dt/16.7)); if(Math.abs(zt-zS)<.0003) zS=zt; else busy=true;
    if(zS!==zLast||(zS>=1&&B.over&&s!==sLast)){ zLast=zS; sLast=s; rombong(zS,s); }
  }
  if(heroVis&&!reduce){
    heat=.25+(heat-.25)*Math.pow(.97,dt/16.7);
    const t=(now-T0)/1000;
    if(oilGL) oilGL(t,heat); if(steamGL) steamGL(t,heat);
    busy=true;
  }
  if(physics(now,sl)) busy=true;
  if(busy) kick();
}
addEventListener('scroll',kick,{passive:true});
new IntersectionObserver(([e])=>{ heroVis=e.isIntersecting; hero.classList.toggle('off',!heroVis); kick(); }).observe(hero);

// ---------- section 2 controls ----------
const prev=$('prev'), next=$('next');
function arrows(){ if(G.fits) return; const sl=piles.scrollLeft; prev.disabled=sl<4; next.disabled=sl>piles.scrollWidth-piles.clientWidth-4; }
prev.onclick=()=>piles.scrollBy({left:-G.SLOT,behavior:reduce?'auto':'smooth'});
next.onclick=()=>piles.scrollBy({left:G.SLOT,behavior:reduce?'auto':'smooth'});
piles.addEventListener('scroll',()=>{ arrows(); kick(); },{passive:true});
function setHover(kind){
  if(kind===hoverKind) return;
  if(hoverKind){ flags[hoverKind]&&flags[hoverKind].classList.remove('lift'); joys[hoverKind]&&joys[hoverKind].classList.remove('on'); }
  hoverKind=landed&&!zooming?kind:null;
  if(hoverKind){ flags[hoverKind].classList.add('lift'); joys[hoverKind].classList.add('on'); }
}
sec2.addEventListener('pointermove',e=>{
  const b=sec2.getBoundingClientRect(); mouse.x=e.clientX-b.left; mouse.y=e.clientY-b.top; mouse.in=true;
  if(e.pointerType==='mouse'){ const el=e.target.closest&&e.target.closest('.p'); setHover(el?el.dataset.kind:null); }
  if(fine&&landed) kick();
});
sec2.addEventListener('pointerleave',()=>{ mouse.in=false; setHover(null); kick(); });
track.addEventListener('click',e=>{
  const el=e.target.closest('.p'); if(!el){ setHover(null); return; }
  const p=pieces.find(q=>q.el===el); if(!p||!landed) return;
  p.hop=performance.now(); setHover(p.kind); flyToBag(p.kind,p.img,p.rot); kick();
  e.stopPropagation();
});
function goPilih(e){ e.preventDefault(); scrollTo({top:P2TOP,behavior:reduce?'auto':'smooth'}); }
heroCta.addEventListener('click',goPilih); $('footCta').addEventListener('click',goPilih);

// the springboard and the chip launch an extra diver
boardSvg.addEventListener('click',e=>{ e.stopPropagation(); manualLaunch(); });
boardSvg.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); manualLaunch(); } });
boardSvg.addEventListener('pointerover',e=>{ if(e.target.closest('.hit,.plank,.stand')) boardSvg.classList.add('hover'); });
boardSvg.addEventListener('pointerout',()=>boardSvg.classList.remove('hover'));
$('boardChip').addEventListener('click',manualLaunch);

// ---------- ticker ----------
const WORDS=['Kriuk','Panas','Baru nyemplung','Digoreng tiap hari','Cabe rawit gratis'];
$('run').innerHTML=WORDS.map(w=>`<span>${w}<img src="../img/chili-1.webp" alt=""></span>`).join('').repeat(8);

// ---------- bag ----------
const bag={}; const bagEl=$('bag'), sheet=$('sheet');
const count=()=>Object.values(bag).reduce((a,b)=>a+b,0), total=()=>Object.entries(bag).reduce((a,[k,n])=>a+n*INFO[k][1],0);
function waLink(){
  const lines=KINDS.filter(k=>bag[k]).map(k=>`- ${bag[k]} ${INFO[k][0]} (${rp(bag[k]*INFO[k][1])})`);
  const msg=lines.length?`Halo Gorengan! Saya mau pesan:\n${lines.join('\n')}\n\nTotal: ${rp(total())}\n\nDiambil jam berapa ya?`:'Halo Gorengan! Hari ini ada gorengan apa aja?';
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
}
function renderBag(){
  const n=count();
  $('bagN').textContent=n;
  $('bagSum').innerHTML=n?`${n} gorengan · ${rp(total())}<small>Klik buat lihat kantong</small>`:`Kantong masih kosong<small>Chat lewat WhatsApp</small>`;
  bagEl.classList.toggle('empty',!n); bagEl.setAttribute('aria-label',n?`Kantong: ${n} gorengan, ${rp(total())}`:'Kantong kosong — chat lewat WhatsApp');
  if(!n) sheet.classList.remove('open');
  let i=0;
  sheet.innerHTML=`<h3 style="--i:${i++}">Kantong kamu</h3>`+(n?KINDS.filter(k=>bag[k]).map(k=>`
    <div class="row" style="--i:${i++}"><img src="${gimg(k)}" alt=""><div class="nm">${INFO[k][0]}<small>${rp(INFO[k][1])} / biji</small></div>
    <div class="qty"><button data-k="${k}" data-d="-1" aria-label="Kurangi ${INFO[k][0]}">−</button>${bag[k]}<button data-k="${k}" data-d="1" aria-label="Tambah ${INFO[k][0]}">+</button></div></div>`).join(''):`<p class="empty-note" style="--i:${i++}">Belum ada isinya. Klik gorengan di kolam atau di tumpukan.</p>`)+
    `<div class="bfoot" style="--i:${i++}"><div class="tot"><span>Total</span><span>${rp(total())}</span></div>
    <a class="btn send" href="${waLink()}" target="_blank" rel="noopener">Kirim pesanan lewat WhatsApp</a>
    <p class="note">Pesanannya langsung jadi pesan WhatsApp, tinggal kirim.</p></div>`;
}
function add(kind,d){ bag[kind]=Math.max(0,(bag[kind]||0)+d); if(!bag[kind]) delete bag[kind]; renderBag(); }
sheet.addEventListener('click',e=>{const b=e.target.closest('button[data-k]'); if(b){ add(b.dataset.k,+b.dataset.d); if(+b.dataset.d>0) sfx.kriuk(); e.stopPropagation(); }});
function openBag(e){
  if(e&&e.target.closest('#bagGo')){ window.open(waLink(),'_blank','noopener'); return; }
  if(!count()){ peek(); return; }
  setMenu(false); sheet.classList.toggle('open');
}
bagEl.addEventListener('click',openBag);
bagEl.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); openBag(null); } });
let peekT=0; function peek(){ bagEl.classList.add('open'); clearTimeout(peekT); peekT=setTimeout(()=>bagEl.classList.remove('open'),1900); }
document.addEventListener('click',e=>{ if(!e.target.closest('#sheet,#bag')) sheet.classList.remove('open'); });
function bump(){ bagEl.classList.remove('bump'); void bagEl.offsetWidth; bagEl.classList.add('bump'); peek(); }
// a copy of the piece arcs into the kraft bag; crunch on the click, paper rustle as it lands
function flyToBag(kind,fromEl,rot=0){
  sfx.kriuk();
  if(reduce){ add(kind,1); bump(); sfx.rustle(); return; }
  const from=fromEl.getBoundingClientRect(), to=bagEl.querySelector('.ico').getBoundingClientRect();
  const w=Math.min(from.width,200), f=new Image(); f.src=gimg(kind); f.className='flyer'; f.alt=''; f.style.width=w+'px'; document.body.appendChild(f);
  const x0=from.left+from.width/2-w/2, y0=from.top+from.height/2-w/2, x1=to.left+to.width/2-w/2, y1=to.top+to.height/2-w/2;
  const lift=Math.max(10,Math.min(y0,y1)-160);
  f.animate([
    {transform:`translate(${x0}px,${y0}px) rotate(${rot}deg) scale(1)`},
    {transform:`translate(${(x0+x1)/2}px,${lift}px) rotate(${rot+200}deg) scale(.8)`,offset:.45},
    {transform:`translate(${x1}px,${y1}px) rotate(${rot+380}deg) scale(.2)`}
  ],{duration:700,easing:'cubic-bezier(.4,0,.6,1)'}).onfinish=()=>{ f.remove(); add(kind,1); bump(); sfx.rustle(); };
}

// ---------- 4 · the lazy river ----------
const REVIEWS=[
  {n:'Dimas',k:'bakwan',q:'Bakwannya kriuk sampai gigitan terakhir. Cabe rawitnya juga nggak pelit.',d:'kriuk sampai habis!'},
  {n:'Sari',k:'mendoan',q:'Mendoannya tipis dan masih panas waktu sampai rumah. Langganan tiap sore.',d:'tipis & panas!'},
  {n:'Rizky',k:'risoles',q:'Pesan lewat WhatsApp, pas datang risolesnya sudah dibungkus. Cepat banget.',d:'tinggal ambil!'},
  {n:'Ayu',k:'tahu-isi',q:'Tahu isinya penuh sayur, bukan cuma tepung. Ini yang dicari.',d:'penuh sayur!'},
  {n:'Budi',k:'cireng',q:'Cirengnya kenyal, harganya masuk akal. Anak-anak sampai rebutan.',d:'kenyal pol!'},
  {n:'Wulan',k:'pisang-goreng',q:'Pisang gorengnya manis, kulitnya renyah. Paling enak dimakan langsung.',d:'manis legit!'},
  {n:'Fajar',k:'risoles',q:'Risolesnya lumer. Gerobak paling ramai di jalan ini, dan memang pantas.',d:'lumer!'},
  {n:'Intan',k:'tahu-isi',q:'Minyaknya bersih, nggak bikin eneg. Beli sepuluh, habis sendiri.',d:'nggak bikin eneg!'},
  {n:'Tono',k:'mendoan',q:'Tiap pulang kerja mampir. Belum pernah kecewa sama mendoannya.',d:'langganan!'},
  {n:'Lestari',k:'bakwan',q:'Pertama coba langsung jadi favorit. Bakwan sama mendoannya juara.',d:'juara!'}];
function postcard(r,i){
  const [nm,price]=INFO[r.k], tilt=((i*37)%9-4)*.5;
  return `<article class="pc" style="--t:${tilt}deg">
    <img class="cut" src="${gimg(r.k)}" alt="" draggable="false">
    <div class="l"><div class="lbl">Kartu pos · ${nm}</div><q>${r.q}</q><div class="who">— ${r.n}</div></div>
    <i class="div" aria-hidden="true"></i>
    <div class="r">
      <svg class="pm" viewBox="0 0 152 120" aria-hidden="true"><circle cx="60" cy="60" r="53" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="60" cy="60" r="31" fill="none" stroke="currentColor" stroke-width="1.4"/>
        <text><textPath href="#pmArc" textLength="252" lengthAdjust="spacing">GORENGAN POST · BARU ANGKAT ·</textPath></text><text class="mid" x="60" y="57" text-anchor="middle">SORE</text><text class="mid" x="60" y="71" text-anchor="middle">INI</text>
        <path class="wav" d="M120 46 q6 -5 12 0 t12 0 M121 60 q6 -5 12 0 t12 0 M120 74 q6 -5 12 0 t12 0"/></svg>
      <div class="doodle" aria-hidden="true">${r.d}<svg viewBox="0 0 58 44"><path d="M6 40 C14 24 30 14 50 8"/><path d="M39 4 L51 7.5 L45 18"/></svg></div>
      <div class="addr">Untuk: kamu yang lapar</div>
      <button class="plus" type="button" data-kind="${r.k}" data-label="+1 ${nm} · ${rp(price)}">+1 ${nm} · ${rp(price)}</button>
    </div></article>`;
}
function floatItem(k,extra,dur){
  const [nm,price]=INFO[k];
  return `<div class="float" style="--fd:${dur}s"><span class="wake"></span><span class="wake"></span><div class="fb">
    ${extra==='umb'?'<img class="umb" src="img/pool-umbrella.webp" alt="" draggable="false">':''}
    <img class="ring" src="img/float-ring.webp" alt="" draggable="false">
    <img class="food" src="${gimg(k)}" alt="${nm} di pelampung — klik buat tambah satu" data-kind="${k}" role="button" tabindex="0" draggable="false">
    <img class="ring front" src="img/float-ring.webp" alt="" draggable="false">
    ${extra==='chili'?'<img class="chili" src="../img/chili-1.webp" alt="" draggable="false">':''}
  </div><span class="tag">+1 ${nm} · ${rp(price)}</span></div>`;
}
const LANE_ITEMS=[
  [['pc',0],['pc',1],['fl','bakwan','chili',4.2],['pc',2],['pc',3],['pc',4]],
  [['pc',5],['pc',6],['fl','pisang-goreng','umb',4.8],['pc',7],['pc',8],['fl','tahu-isi','chili',3.9],['pc',9]]];
const lanes=[...document.querySelectorAll('.lane')].map((el,li)=>{
  const belt=el.querySelector('.belt');
  const html=LANE_ITEMS[li].map(it=>it[0]==='pc'?postcard(REVIEWS[it[1]],it[1]):floatItem(it[1],it[2],it[3])).join('');
  belt.innerHTML=html+html;
  // the second copy is only for the seamless loop: keep it out of the tab order and away from screen readers
  [...belt.children].slice(belt.children.length/2).forEach(n=>{ n.setAttribute('aria-hidden','true'); n.querySelectorAll('button,[tabindex]').forEach(b=>b.tabIndex=-1); });
  return {el,belt,dir:+el.dataset.dir,speed:+el.dataset.speed,x:0,v:0,w:1,hover:false,drag:null,suppress:false};
});
function laneMeasure(){ for(const L of lanes){ L.w=L.belt.scrollWidth/2||1; if(!L.x) L.x=L.dir>0?-L.w*.5:0; wrapLane(L); L.belt.style.transform=reduce?'':`translate3d(${L.x.toFixed(1)}px,0,0)`; } }
function wrapLane(L){ while(L.x<=-L.w) L.x+=L.w; while(L.x>0) L.x-=L.w; }
let riverOn=false, rRaf=0, rLast=0;
function riverTick(now){
  rRaf=0; const dt=Math.min(50,now-(rLast||now)); rLast=now;
  if(!riverOn){ rLast=0; return; }
  for(const L of lanes){
    const target=(L.hover||L.drag)?0:L.speed*L.dir;
    L.v+=(target-L.v)*(1-Math.pow(.9,dt/16.7));
    if(!L.drag) L.x+=L.v*dt/1000;
    wrapLane(L); L.belt.style.transform=`translate3d(${L.x.toFixed(1)}px,0,0)`;
  }
  rRaf=requestAnimationFrame(riverTick);
}
if(!reduce){
  new IntersectionObserver(([e])=>{ riverOn=e.isIntersecting; if(riverOn&&!rRaf) rRaf=requestAnimationFrame(riverTick); }).observe($('ulasan'));
  for(const L of lanes){
    L.el.addEventListener('pointerenter',e=>{ if(e.pointerType==='mouse') L.hover=true; });
    L.el.addEventListener('pointerleave',()=>{ L.hover=false; });
    L.el.addEventListener('pointerdown',e=>{ if(e.button!==0) return; L.drag={x0:e.clientX,lx:L.x,id:e.pointerId,moved:false}; });
    L.el.addEventListener('pointermove',e=>{
      const d=L.drag; if(!d||e.pointerId!==d.id) return;
      const dx=e.clientX-d.x0;
      if(!d.moved&&Math.abs(dx)>6){ d.moved=true; L.el.classList.add('drag'); try{ L.el.setPointerCapture(d.id); }catch(err){} }
      if(d.moved){ L.x=d.lx+dx; wrapLane(L); }
    });
    const end=e=>{ const d=L.drag; if(!d||(e&&e.pointerId!==d.id)) return; if(d.moved) L.suppress=true; L.drag=null; L.el.classList.remove('drag'); };
    L.el.addEventListener('pointerup',end); L.el.addEventListener('pointercancel',end); L.el.addEventListener('lostpointercapture',end);
    L.el.addEventListener('click',e=>{ if(L.suppress){ L.suppress=false; e.stopPropagation(); e.preventDefault(); } },true);
  }
}
// +1 on a postcard, or a click on a float's gorengan, puts one in the bag
$('ulasan').addEventListener('click',e=>{
  const b=e.target.closest('.plus');
  if(b){ const card=b.closest('.pc'); flyToBag(b.dataset.kind,card.querySelector('.cut'),14);
    b.classList.add('ok'); b.textContent='Masuk kantong ✓'; clearTimeout(b._t); b._t=setTimeout(()=>{ b.classList.remove('ok'); b.textContent=b.dataset.label; },1400); return; }
  const f=e.target.closest('.float .food'); if(f) flyToBag(f.dataset.kind,f,0);
});
$('ulasan').addEventListener('keydown',e=>{ const f=e.target.closest&&e.target.closest('.float .food'); if(f&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); flyToBag(f.dataset.kind,f,0); } });
// the caustic tile: a tileable Worley (F2 − F1) web of sunlit lines, drawn once
function causticTile(){
  const S=256, N=16, r=rng(77), pts=Array.from({length:N},()=>[r()*S,r()*S]);
  const cv=document.createElement('canvas'); cv.width=cv.height=S; const c=cv.getContext('2d'), im=c.createImageData(S,S), d=im.data;
  for(let y=0;y<S;y++) for(let x=0;x<S;x++){
    let f1=1e9,f2=1e9;
    for(const [px,py] of pts){ let dx=Math.abs(x-px), dy=Math.abs(y-py); dx=Math.min(dx,S-dx); dy=Math.min(dy,S-dy); const q=dx*dx+dy*dy; if(q<f1){ f2=f1; f1=q; } else if(q<f2) f2=q; }
    const e=Math.sqrt(f2)-Math.sqrt(f1), a=Math.pow(1-smooth(clamp(e/9,0,1)),2.2), i=(y*S+x)*4;
    d[i]=255; d[i+1]=236; d[i+2]=190; d[i+3]=Math.round(a*230);
  }
  c.putImageData(im,0,0);
  $('ulasan').style.setProperty('--caustic',`url(${cv.toDataURL()})`);
}

// ---------- open / closed (placeholder hours: Mon–Fri 15–21, Sat–Sun 14–22) ----------
function openState(d=new Date()){
  const wk=d.getDay()===0||d.getDay()===6, o=wk?14:15, c=wk?22:21, h=d.getHours()+d.getMinutes()/60;
  if(h>=o&&h<c) return {open:true,c,text:`Buka · sampai ${c}.00`};
  const tomorrow=new Date(d); tomorrow.setDate(d.getDate()+(h>=c?1:0)); const tw=tomorrow.getDay()===0||tomorrow.getDay()===6;
  return {open:false,c,text:`Tutup · buka lagi ${h>=c?'besok ':''}${tw?14:15}.00`};
}
function paintState(){
  const st=openState();
  for(const el of [$('statusB'),$('navStatus'),$('panelStatus')]){ el.innerHTML=`<i></i>${st.text}`; el.classList.toggle('closed',!st.open); }
  const hs=$('heroStatus');
  hs.innerHTML=`<i></i>${st.open?`Buka sampai ${st.c}.00`:st.text} · digoreng tiap ada yang pesan`; hs.classList.toggle('closed',!st.open);
}

// ---------- reveals ----------
const io=new IntersectionObserver(es=>es.forEach(x=>{ if(x.isIntersecting){ x.target.classList.add('in'); io.unobserve(x.target); } }),{threshold:.15});
document.querySelectorAll('.reveal').forEach(el=>{ if(reduce) el.classList.add('in'); else io.observe(el); });
function splitLines(el){
  if(!el.dataset.src) el.dataset.src=el.innerHTML;
  const words=el.dataset.src.trim().split(/\s+/);
  el.innerHTML=words.map(w=>`<span class="w">${w}</span>`).join(' ');
  const lines=[]; let top=null;
  el.querySelectorAll('.w').forEach(w=>{ if(top===null||Math.abs(w.offsetTop-top)>2){ lines.push([]); top=w.offsetTop; } lines[lines.length-1].push(w.textContent); });
  el.innerHTML=lines.map(l=>`<span class="lm"><span class="ln">${l.join(' ')}</span></span>`).join('');
  el.querySelectorAll('.ln').forEach((ln,i)=>ln.style.transitionDelay=(i*90)+'ms');
}
const splits=[...document.querySelectorAll('.split')];

// ---------- app bar menu ----------
const menuBtn=$('menuBtn');
function setMenu(open){ document.body.classList.toggle('menu-open',open); menuBtn.setAttribute('aria-expanded',open); menuBtn.querySelector('.t').textContent=open?'Tutup':'Menu'; if(open) sheet.classList.remove('open'); }
menuBtn.addEventListener('click',e=>{ e.stopPropagation(); setMenu(!document.body.classList.contains('menu-open')); });
document.querySelectorAll('#menuPanel a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
$('menuWa').addEventListener('click',e=>{ e.preventDefault(); window.open(`https://wa.me/${WA_NUMBER}`,'_blank','noopener'); });
addEventListener('keydown',e=>{ if(e.key==='Escape'){ setMenu(false); sheet.classList.remove('open'); } });
document.addEventListener('click',e=>{ if(!e.target.closest('#menuPanel,#menuBtn')) setMenu(false); });

// ---------- resize ----------
let rt=0, lastW=0, lastH=0;
function layoutAll(){ setZoom(false); layoutHero(); build(); bLayout(); laneMeasure(); kick(); }
addEventListener('resize',()=>{ clearTimeout(rt); rt=setTimeout(()=>{
  if(hero.clientWidth===lastW&&Math.abs(hero.clientHeight-lastH)<80){ sizeFlies(); return; }
  lastW=hero.clientWidth; lastH=hero.clientHeight; layoutAll(); splits.forEach(splitLines);
},150); });

// ---------- start ----------
const load=src=>new Promise(res=>{ const i=new Image(); i.onload=i.onerror=res; i.src=src; });
(async()=>{
  makeSlots(); layoutHero(); build(); bLayout(); renderBag(); paintState(); setInterval(paintState,60000);
  causticTile(); laneMeasure();
  // wait (briefly) for the wok, the sprites and the swimmers
  await Promise.race([Promise.all(['../img/wok-empty.webp','../img/wok-front.webp','img/splash-gold.webp',...KINDS.map(k=>`img/sprite-${k}.webp`),...KINDS.map(k=>gimg(k))].map(load)),
    new Promise(r=>setTimeout(r,3500))]);
  await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,1500))]);
  // the fonts changed the copy's height: place the wok again
  layoutHero(); build(); bLayout(); laneMeasure();
  lastW=hero.clientWidth; lastH=hero.clientHeight;
  splits.forEach(splitLines); splits.forEach(el=>{ if(reduce) el.classList.add('in'); else io.observe(el); });
  if(!reduce){ try{ oilGL=makeOil(); }catch(err){ console.warn('oil shader off:',err.message); } try{ steamGL=makeSteam(); }catch(err){ console.warn('steam shader off:',err.message); } }
  if(reduce) head.classList.add('in'); else setTimeout(()=>head.classList.add('in'),150);
  const y1=scrollY-H1TOP; pH=clamp(y1/HOLD,0,1); pT=clamp((y1-HOLD)/HH,0,1);
  if(reduce){ fillAll(); land(true); }
  else if(pT>=LAND_AT){ fillAll(); land(true); }
  else if(pH>0){ fillAll(); }
  else{
    // three swimmers already bobbing; the first diver goes within 0.4 s
    [2,4,1].forEach(i=>setOn(slots[i]));
  }
  kick();
})();
