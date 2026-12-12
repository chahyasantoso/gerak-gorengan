  // Shared by the wok pages hero-wok-c.html and hero-wok-d.html; see the top of wok.css.
  const $=id=>document.getElementById(id);
  const hero=$('hero'), sec2=$('sec2'), pin2=$('pilih'), piles=$('piles'), track=$('track'), head=$('headline'), copyEl=hero.querySelector('.copy'), heroCta=$('heroCta');
  const wokEl=$('wok'), wps=$('wps'), steamCv=$('steam'), flyLayer=$('flyLayer'), edgeEl=$('edge');
  // which version this page is: the hero composition and the line between sections 1 and 2 (set on <html>)
  const COMP=document.documentElement.dataset.c||'a', EDGE=document.documentElement.dataset.edge||'blur';
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches, fine=matchMedia('(pointer: fine)').matches;
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), smooth=t=>t*t*(3-2*t);
  const rp=n=>'Rp'+n.toLocaleString('id-ID');

  // ---------- data ----------
  const WA_NUMBER='';   // e.g. '6281234567890' — empty: WhatsApp asks who to send it to
  const KINDS=["bakwan","tahu-isi","mendoan","pisang-goreng","cireng","risoles"];
  const VARIANTS=3, gimg=(k,v=1)=>`img/g/${k}-${v}.webp`;   // all 512x512, so a piece is as tall as it is wide
  const INFO={ // [name, placeholder price]
    "bakwan":["Bakwan",2000],"tahu-isi":["Tahu isi",2000],"mendoan":["Tempe mendoan",2000],
    "pisang-goreng":["Pisang goreng",2500],"cireng":["Cireng",1500],"risoles":["Risoles",3000]};
  // rows per pile (shuffled); each is capped so the pile stops just under the heading of section 2
  const HEIGHTS=[9,8,6,5,4,3], SHORTER={mendoan:2};
  function rowsFor(rows){ const base=Math.min(5,Math.ceil(rows/2)+1); return Array.from({length:rows},(_,row)=>Math.max(1,Math.round(base*(1-row/rows)+0.4))); }
  function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
  const shuffle=(a,r)=>{ for(let i=a.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
  const SEED=Math.floor(Math.random()*1e9);

  // ---------- section 2: pile layout ----------
  // Wide screens fit all six piles. Narrow ones get a sideways scroller (snapping a pile at a time) with two piles in view.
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
    if(g.fits){   // very wide screens: more of the edge kinds past the edges, so there's never a gap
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

  let pieces=[], labels={}, hoverKind=null, targets=[];
  let rained=false, refilled=false;
  function build(){
    G=geometry();
    piles.classList.toggle('scroll',!G.fits);
    track.style.width=G.trackW+'px';
    track.replaceChildren(); pieces=[]; labels={}; hoverKind=null;
    for(const p of layout(G)){
      const el=document.createElement('div'); el.className='p'; el.dataset.kind=p.kind;
      Object.assign(el.style,{left:p.x+'px',top:p.y+'px',width:p.w+'px',zIndex:p.z,visibility:rained?'visible':'hidden'});
      const img=new Image(); img.src=gimg(p.kind,p.v); img.alt=INFO[p.kind][0]; img.draggable=false;
      img.style.transform=`rotate(${p.rot}deg)`; if(p.dim<1) img.style.filter=`brightness(${p.dim})`;
      el.appendChild(img); track.appendChild(el);
      Object.assign(p,{el,img,ox:0,oy:0,vx:0,vy:0,hop:-1,moving:false}); pieces.push(p);
    }
    KINDS.forEach((kind,k)=>{
      const lb=document.createElement('div'); lb.className='label'; lb.style.left=(G.x0+G.SLOT/2+k*G.SLOT)+'px';
      lb.innerHTML=`<div>${INFO[kind][0]}<small>${rp(INFO[kind][1])}</small></div>`;
      track.appendChild(lb); labels[kind]=lb;
    });
    if(!G.fits) for(let k=0;k<=KINDS.length-G.per;k++){
      const s=document.createElement('i'); s.className='snap'; s.style.left=(G.x0+G.SLOT*(k+G.per/2))+'px'; track.appendChild(s);
    }
    $('prev').hidden=$('next').hidden=G.fits;
    // the base pieces of the piles in view are the ones that fly in from the wok
    const sl=piles.scrollLeft;
    const vis=KINDS.map((kind,k)=>({k,cx:G.x0+G.SLOT/2+k*G.SLOT})).filter(o=>o.cx-sl>0&&o.cx-sl<G.W);
    const per=vis.length>=4?1:2;
    targets=[];
    for(const o of vis) targets.push(...pieces.filter(p=>p.k===o.k&&p.row===0&&p.dim===1)
      .sort((a,b)=>Math.abs(a.x+a.w/2-o.cx)-Math.abs(b.x+b.w/2-o.cx)).slice(0,per));
    targets=targets.slice(0,6);
    arrows();
  }

  // ---------- section 1: the wok ----------
  // The oil surface in the wok photo, as fractions of the wok box (an ellipse, measured on a grid).
  // DROP_Y: the band of the oil the dropped pieces land in (top and bottom of a piece's centre), so they never touch
  // the front lip. PIECE_W: a dropped piece's box, as a share of the wok's width, matching the pieces in the photo.
  const OIL={cx:.51,cy:.505,rx:.355,ry:.295}, DROP_Y=[.33,.58], PIECE_W=.19, WOK_AR=972/2000;
  let WOK={left:0,top:0,w:0,h:0}, HH=0, VH=innerHeight, steamSize={w:1,h:1}, edgeH=0;
  // Where the wok goes in each composition. a (page C): under the words, standing in the edge. b (page D): right of
  // the words, running off the right edge.
  function placeWok(W,H,phone){
    const hr=hero.getBoundingClientRect(), hb=head.getBoundingClientRect();
    let w,left,top;
    if(COMP==='b'){
      if(phone){ w=Math.min(W*1.9,H*.95); left=W*.04; top=H-w*WOK_AR*.9; }
      else{
        // large, right of the words (its left handle may tuck under them a little), running off the right edge;
        // its base stands in the edge, like C
        const right=hb.right-hr.left+16;
        w=Math.min(H*1.25,W*.72); left=Math.max(W-w*.82,right-w*.04); top=H-edgeSeat-w*WOK_AR;
      }
    }else{
      // The wok's base (the photo's flames) stands a little way into the edge (edgeSeat), so it goes behind
      // section 2's paper. It is as big as fits under the button (its far rim may tuck under it a little); phones:
      // about the screen's width, handles showing.
      // Height left over (tall phones): the words sit in the middle of the space between the app bar and the wok.
      copyEl.style.top='';
      const c0=copyEl.offsetTop, btnB=c0+heroCta.offsetTop+heroCta.offsetHeight+(phone?20:10);
      const bottom=H-edgeSeat, room=(bottom-btnB)/.96;
      w=Math.min(phone?W*.98:W*.8,H*1.12,room/WOK_AR); left=(W-w)/2; top=bottom-w*WOK_AR;
      const barB=document.querySelector('.appbar').getBoundingClientRect().bottom+8, wokT=top+w*WOK_AR*.04;
      const c1=barB+(wokT-barB-(btnB-c0))/2;
      if(c1>c0+8) copyEl.style.top=c1+'px';
    }
    return {left,top,w,h:w*WOK_AR};
  }
  // The line between sections 1 and 2 (EDGE). edgeSize(): the size of its box, and seat: how far above the hero's
  // bottom the wok's base stands. The shapes hide the base a little way below their line (sink), so the photo's
  // flames go behind the paper.
  let edgeSeat=0, arcEl=null, arcF=-1;
  function edgeSize(W,H){
    const sink=clamp(H*.045,26,48);
    switch(EDGE){
      case 'wave':{ const h=Math.round(clamp(H*.11,60,110));
        return {h,A:clamp(W*.011,7,15),lam:Math.round(clamp(W*.42,240,600)),yF:h*.42,seat:Math.max(4,h*.58-sink)}; }
      case 'arc':{ const rise=clamp(W*.075,34,120), pad=24, h=Math.round(pad+rise+clamp(H*.03,18,28));
        return {h,rise,pad,seat:h-pad-sink}; }
      case 'sheet':{ const r=clamp(W*.03,22,44), sh=Math.round(r+clamp(H*.02,12,22));
        return {h:sh+40,r,sh,seat:sh-sink}; }
      case 'zigzag':{ const p=clamp(W*.021,16,30), t=p*.62, s=clamp(H*.025,14,24), pad=4;
        return {h:Math.ceil(pad+t+s),p,t,pad,seat:s-sink}; }
      case 'ribbon': case 'ribbon-twist':{
        // heights of the band's middle line above the hero's bottom: at the left end, the crest, the dip in front
        // of the wok's base, and the right end
        const fs=clamp(W*.017,15,26), bh=fs*2.4, dipUp=bh/2+12, crestUp=bh/2+clamp(W*.105,40,160);
        return {h:Math.ceil(crestUp+bh/2+24),fs,bh,dipUp,crestUp,leftUp:bh/2+clamp(W*.035,16,50),rightUp:bh/2+clamp(W*.05,20,70),
          seat:dipUp-bh*.15}; }
      default:{ const h=Math.round(clamp(H*.08,40,90)); return {h,seat:h*.4}; }   // blur
    }
  }
  // drawEdge(): builds the shape for this size; wx is the middle of the wok, as a share of the width
  function drawEdge(W,E,wx){
    edgeEl.replaceChildren(); arcEl=null; arcF=-1; rib=null;
    edgeEl.style.height=E.h+'px';
    const h=E.h, f=n=>n.toFixed(1), NS='http://www.w3.org/2000/svg';
    const svg=(w,d,cls)=>{ const s=document.createElementNS(NS,'svg'), p=document.createElementNS(NS,'path');
      s.setAttribute('width',w); s.setAttribute('height',h); s.setAttribute('viewBox',`0 0 ${w} ${h}`); if(cls) s.setAttribute('class',cls);
      p.setAttribute('d',d); s.appendChild(p); return s; };
    if(EDGE==='wave'){
      // a sine-like wave made of quadratic halves, one period longer than the screen, so it can drift one period
      // and loop; the back wave is longer, lower and higher up
      const wave=(lam,y,A)=>{ const n=Math.ceil((W+lam)/(lam/2))+1;
        let d=`M0 ${f(y)} Q${f(lam/4)} ${f(y-2*A)} ${f(lam/2)} ${f(y)}`; for(let i=2;i<=n;i++) d+=` T${f(i*lam/2)} ${f(y)}`;
        return {d:d+` V${h} H0 Z`,w:Math.ceil(n*lam/2)}; };
      [[E.lam*1.35,E.yF-E.A*1.7,E.A*.8,'wv back',26],[E.lam,E.yF,E.A,'wv',17]].forEach(([lam,y,A,cls,dur])=>{
        const {d,w}=wave(lam,y,A), s=svg(w,d,cls); s.style.setProperty('--lam',lam+'px'); s.style.setProperty('--d',dur+'s'); edgeEl.appendChild(s); });
    }else if(EDGE==='arc'){
      // two quadratic halves meeting flat at the crown, under the wok; the corners dip by rise
      const cx=clamp(wx,.2,.8)*W, y0=E.pad, y1=E.pad+E.rise;
      arcEl=document.createElement('div'); arcEl.className='arcw';
      arcEl.appendChild(svg(W,`M0 ${f(y1)} Q${f(cx*.45)} ${y0} ${f(cx)} ${y0} Q${f(cx+(W-cx)*.55)} ${y0} ${W} ${f(y1)} V${h} H0 Z`));
      edgeEl.appendChild(arcEl);
    }else if(EDGE==='sheet'){
      const s=document.createElement('div'); s.className='sheet'; s.style.height=E.sh+'px'; s.style.setProperty('--r',E.r+'px'); edgeEl.appendChild(s);
    }else if(EDGE==='zigzag'){
      // teeth pointing up: tips on y=pad, valleys on y=pad+t
      const n=Math.ceil(W/E.p), v=f(E.pad+E.t); let d=`M0 ${h} V${v}`;
      for(let i=0;i<n;i++) d+=` L${f((i+.5)*E.p)} ${E.pad} L${f((i+1)*E.p)} ${v}`;
      edgeEl.appendChild(svg(Math.ceil(n*E.p),d+` V${h} Z`,'zig'));
    }else if(EDGE==='ribbon'||EDGE==='ribbon-twist'){
      rib=makeRibbon(W,E,wx);
    }
  }

  // ---------- the ribbon edge ----------
  // A yellow band along one smooth curve: low at the left, a crest on the open side, a dip in front of the wok's
  // base, up again at the far end. Section 2's paper fills under its middle line. The ticker's words run along it
  // (an SVG textPath, moved by the page's loop), with a chili between them, placed along the curve.
  // ribbon-twist: one full twist on the open side: the band pinches, shows its darker back, pinches again; the
  // words go into the fold and come out the other side (they are clipped to the band's front).
  let rib=null;
  const RIB_SPEED=42;   // px a second
  // Catmull-Rom through the points P (ends doubled), sampled about every step px
  function curvePts(P,step){
    const Q=[P[0],...P,P[P.length-1]], out=[];
    for(let i=1;i<Q.length-2;i++){
      const p0=Q[i-1],p1=Q[i],p2=Q[i+1],p3=Q[i+2], n=Math.max(2,Math.ceil(Math.hypot(p2[0]-p1[0],p2[1]-p1[1])/step));
      for(let k=0;k<n;k++){ const t=k/n,t2=t*t,t3=t2*t;
        out.push([0,1].map(j=>.5*(2*p1[j]+(p2[j]-p0[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(3*p1[j]-p0[j]-3*p2[j]+p3[j])*t3))); }
    }
    out.push(P[P.length-1]); return out;
  }
  function makeRibbon(W,E,wx){
    const h=E.h, bh=E.bh, fs=E.fs, NS='http://www.w3.org/2000/svg', f=n=>n.toFixed(1), Y=up=>h-up;
    const el=(tag,attrs,parent)=>{ const e=document.createElementNS(NS,tag); for(const k in attrs) e.setAttribute(k,attrs[k]); if(parent) parent.appendChild(e); return e; };
    // the middle line: the crest on the side away from the wok
    const dx=clamp(wx,.15,.85)*W, right=wx>=.5, cx=right?dx*.45:dx+(W-dx)*.55;
    const P=right?[[-.08*W,Y(E.leftUp)],[cx,Y(E.crestUp)],[dx,Y(E.dipUp)],[1.08*W,Y(E.rightUp)]]
                 :[[-.08*W,Y(E.rightUp)],[dx,Y(E.dipUp)],[cx,Y(E.crestUp)],[1.08*W,Y(E.leftUp)]];
    const pts=curvePts(P,6), cum=[0];
    for(let i=1;i<pts.length;i++) cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
    const len=cum[cum.length-1];
    const nrm=pts.map((p,i)=>{ const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1; return [-(b[1]-a[1])/l,(b[0]-a[0])/l]; });
    const idx=s=>{ let lo=0,hi=cum.length-1; while(hi-lo>1){ const m=(lo+hi)>>1; if(cum[m]<=s) lo=m; else hi=m; } return lo; };
    const at=s=>{ const i=idx(s), j=Math.min(i+1,pts.length-1), a=pts[i], b=pts[j], t=clamp((s-cum[i])/((cum[j]-cum[i])||1),0,1);
      return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI]; };
    // the twist: on the open side, between the screen's edge and the crest
    let sT=-1;
    if(EDGE==='ribbon-twist'){
      const xT=right?Math.max(.12*W,cx*.5):Math.min(.88*W,cx+(W-cx)*.5);
      let iT=0; pts.forEach((p,i)=>{ if(Math.abs(p[0]-xT)<Math.abs(pts[iT][0]-xT)) iT=i; }); sT=cum[iT];
    }
    const L=bh*1.4, D=bh*2.6, s1=sT-D/2, s2=sT+D/2;
    const width=s=>{ if(sT<0) return 1;
      if(s>s1&&s<s2) return Math.sin(Math.PI*(s-s1)/D);
      const d=s<=s1?s1-s:s-s2; return d<L?Math.sin(Math.PI/2*d/L):1; };
    const poly=(i0,i1)=>{ const a=[],b=[];
      for(let i=i0;i<=i1;i++){ const w=bh/2*width(cum[i]); a.push(f(pts[i][0]+nrm[i][0]*w)+' '+f(pts[i][1]+nrm[i][1]*w)); b.push(f(pts[i][0]-nrm[i][0]*w)+' '+f(pts[i][1]-nrm[i][1]*w)); }
      return 'M'+a.join(' L')+' L'+b.reverse().join(' L')+' Z'; };
    const last=pts.length-1, i1=sT<0?last:idx(s1), i2=sT<0?last:idx(s2)+1;
    const fronts=sT<0?[poly(0,last)]:[poly(0,i1),poly(Math.min(i2,last),last)];
    const line='M'+pts.map(p=>f(p[0])+' '+f(p[1])).join(' L');
    // 1 · still: the paper, then the band (with its shadow)
    const base=el('svg',{width:W,height:h,viewBox:`0 0 ${W} ${h}`});
    el('path',{d:`${line} L${f(pts[last][0])} ${h} L${f(pts[0][0])} ${h} Z`},base);
    const band=el('g',{class:'rib-band'},base);
    if(sT>=0){
      const g=el('linearGradient',{id:'ribBack',gradientUnits:'userSpaceOnUse',x1:f(at(s1)[0]),y1:0,x2:f(at(s2)[0]),y2:0},el('defs',{},base));
      [['0','#B48E3C'],['.5','#DDBE6E'],['1','#B48E3C']].forEach(([o,c])=>el('stop',{offset:o,'stop-color':c},g));
      el('path',{d:poly(i1,Math.min(i2,last)),fill:'url(#ribBack)'},band);
    }
    fronts.forEach(d=>el('path',{d,class:'front'},band));
    // 2 · moving: the words and the chilies, clipped to the band's front
    const top=el('svg',{width:W,height:h,viewBox:`0 0 ${W} ${h}`});
    const defs=el('defs',{},top);
    el('path',{id:'ribLine',d:line},defs);
    const clip=el('clipPath',{id:'ribClip'},defs); fronts.forEach(d=>el('path',{d},clip));
    const words=el('g',{class:'rib-words','clip-path':'url(#ribClip)'},top);
    const text=el('text',{'font-size':fs,'letter-spacing':f(fs*.01),'dominant-baseline':'central'},words);
    const tp=el('textPath',{href:'#ribLine'},text);
    const chilies=el('g',{},words), pool=[], cw=fs*1.35, ch=cw*94/480;
    // one set of words, each followed by a gap for a chili; measured on a plain (hidden) text with the same font
    const SEP='   ', set=WORDS.map(w=>w.toUpperCase()+SEP).join('');
    const probe=el('text',{'font-size':fs,'letter-spacing':f(fs*.01),visibility:'hidden'},words);
    edgeEl.append(base,top);
    let period=0, gaps=[];
    const measure=()=>{
      probe.textContent=set; period=probe.getComputedTextLength(); gaps=[]; let i=0;
      for(const w of WORDS){ i+=w.length; gaps.push(probe.getSubStringLength(0,i)+probe.getSubStringLength(i,SEP.length)/2); i+=SEP.length; }
      tp.textContent=period>0?set.repeat(Math.ceil(len/period)+2):'';
    };
    measure();
    document.fonts.ready.then(()=>{ if(rib===R){ measure(); R.draw(performance.now(),true); } });
    let lastO=NaN;
    const R={draw(now,force){
      if(!(period>0)) return;
      const o=-((reduce?0:now/1000*RIB_SPEED)%period);
      if(!force&&Math.abs(o-lastO)<.25) return; lastO=o;
      tp.setAttribute('startOffset',f(o));
      let k=0;
      for(let c=0;o+c*period<len;c++) for(const g of gaps){
        const s=o+c*period+g; if(s<-cw||s>len+cw) continue;
        let im=pool[k]; if(!im){ im=el('image',{href:'img/chili-1.webp',x:f(-cw/2),y:f(-ch/2),width:f(cw),height:f(ch)},chilies); pool.push(im); }
        const [x,y,a]=at(clamp(s,0,len)); im.setAttribute('transform',`translate(${f(x)} ${f(y)}) rotate(${f(a-25)})`); im.style.display=''; k++;
      }
      for(;k<pool.length;k++) pool[k].style.display='none';
    }};
    R.draw(performance.now(),true);
    return R;
  }
  // the moving edges pause while the hero is off screen
  new IntersectionObserver(([e])=>edgeEl.classList.toggle('off',!e.isIntersecting)).observe(hero);
  function layoutHero(){
    const W=hero.clientWidth, H=hero.clientHeight, phone=W<700; HH=hero.offsetHeight; VH=innerHeight;
    const E=edgeSize(W,H); edgeH=E.h; edgeSeat=E.seat;
    WOK=placeWok(W,H,phone);
    drawEdge(W,E,(WOK.left+WOK.w*OIL.cx)/W);
    const {left,top,w,h}=WOK;
    Object.assign(wokEl.style,{left:left+'px',top:top+'px',width:w+'px',height:h+'px'});
    // steam: rises from the middle of the oil, up over the headline (capped, so the close-up doesn't cost more)
    const sw=Math.min(w*1.3,W*1.2), sh=Math.min(h*1.7,H*1.05), ox=left+w*OIL.cx, oy=top+h*OIL.cy;
    Object.assign(steamCv.style,{left:(ox-sw/2)+'px',top:(oy-sh)+'px',width:sw+'px',height:sh+'px'});
    steamSize={w:Math.max(1,Math.round(sw*.5)),h:Math.max(1,Math.round(sh*.5))};
    // the toss layer sticks once section 2 is pinned (see #flyLayer)
    flyLayer.style.top=(-HH)+'px';
  }

  // The wok photo already has gorengan frying in it. On load a few more (the same size as the ones in the photo) drop
  // into the oil; they are the ones tossed to the piles in section 2. Nothing in the wok can be tapped.
  let wok=[], heat=.25;
  function makeWok(){
    const r=rng(SEED+11), W=hero.clientWidth, H=hero.clientHeight, n=W<700?2:3;
    // the part of the wok that is on screen (phones and some compositions cut it off; the edge is behind it)
    const v0=clamp(-WOK.left/WOK.w,0,1), v1=clamp((W-WOK.left)/WOK.w,0,1);
    const vt=clamp(-WOK.top/WOK.h,0,1), vb=clamp((H-WOK.top)/WOK.h,0,1);
    const inView=(fx,fy,fw)=>{ const hw=fw*.35, hh=fw*.3/WOK_AR; return fx-hw>=v0&&fx+hw<=v1&&fy-hh>=vt&&fy+hh<=vb; };
    // spread across the middle and back of the oil; they may overlap a little, like the pieces in the photo
    const spots=[];
    for(let tries=0;spots.length<n&&tries<6000;tries++){
      const a=r()*Math.PI*2, d=Math.sqrt(r())*(tries<3000?.7:.85);
      const fx=OIL.cx+Math.cos(a)*d*OIL.rx, fy=OIL.cy+Math.sin(a)*d*OIL.ry, fw=PIECE_W*(.94+r()*.12);
      if(fy<DROP_Y[0]||fy>DROP_Y[1]) continue;
      if(inView(fx,fy,fw)&&spots.every(s=>Math.hypot(s.fx-fx,(s.fy-fy)*WOK_AR)>(s.fw+fw)*(tries<3000?.4:.3))) spots.push({fx,fy,fw});
    }
    wps.replaceChildren(); flyLayer.replaceChildren(); wok=[];
    spots.forEach((s,li)=>{
      const kind=KINDS[Math.floor(r()*KINDS.length)], v=1+Math.floor(r()*VARIANTS);
      const el=document.createElement('div'); el.className='wp';
      el.style.cssText=`left:${s.fx*100}%;top:${s.fy*100}%;width:${s.fw*100}%;z-index:${Math.round(s.fy*100)};visibility:hidden`;
      const wd=document.createElement('div'), img=new Image(), rot=(r()-.5)*70;
      img.src=gimg(kind,v); img.alt=''; img.draggable=false; img.style.rotate=rot+'deg';
      wd.appendChild(img); el.appendChild(wd); wps.appendChild(el);
      const f=document.createElement('div'), fi=new Image(); f.className='fly'; fi.alt=''; f.appendChild(fi); flyLayer.appendChild(f);
      // toss: out of the wok between scroll a and b (0..1, staggered), up to a spot in the air above its pile
      // (hv: height on screen, as a share of the window), where it hangs until the rain starts
      wok.push({el,wd,img,kind,v,rot,fx:s.fx,fy:s.fy,fw:s.fw,li,target:null,k:-1,flown:false,fly:f,flyImg:fi,
        a:.04+li*.07,b:.04+li*.07+.42+(li%3)*.06,hv:.44+r()*.12,r0:rot,spin:(r()<.5?-1:1)*(300+Math.round(r()*120))});
    });
    link();
  }
  // pair the dropped pieces with targets (again after a resize: the piles are rebuilt, so the targets are new pieces)
  function link(){
    for(const w of wok){
      const t=!rained&&w.li<targets.length?targets[w.li]:null;
      w.target=t; w.k=-1;
      if(!t) continue;
      if(w.kind!==t.kind||w.v!==t.v){ w.kind=t.kind; w.v=t.v; w.img.src=gimg(t.kind,t.v); }
      w.flyImg.src=w.img.src; w.fly.style.width=t.w+'px';
    }
  }

  // drop one piece into the oil: falls from above the screen, sinks a little (smaller, as if partly under the oil),
  // bobs back up and settles, rocking slightly; the steam puffs up
  const drops=new Set(); let dropsDone=false;
  function dropWok(w,delay){
    w.el.style.visibility='visible';
    if(reduce) return;
    w.wd.getAnimations().forEach(a=>a.cancel());
    const fall=WOK.top+w.fy*WOK.h+w.fw*WOK.w+80, spin=(Math.random()-.5)*240, px=w.fw*WOK.w, D=1150, LAND=.5;
    const rock=spin>0?2.5:-2.5;
    const a=w.wd.animate([
      {transform:`translateY(${-fall}px) rotate(${spin}deg)`,easing:'cubic-bezier(.5,0,1,.6)'},
      {transform:'translateY(0) rotate(0deg)',offset:LAND,easing:'cubic-bezier(.2,.7,.4,1)'},
      {transform:`translateY(${px*.08}px) scale(.95) rotate(${rock}deg)`,offset:.64,easing:'cubic-bezier(.4,0,.5,1)'},
      {transform:`translateY(${-px*.025}px) scale(1.005) rotate(${-rock*.6}deg)`,offset:.8,easing:'ease-in-out'},
      {transform:`translateY(${px*.01}px) rotate(${rock*.25}deg)`,offset:.91,easing:'ease-in-out'},
      {transform:'none'}],{duration:D,delay,fill:'backwards'});
    drops.add(a); a.onfinish=a.oncancel=()=>drops.delete(a);
    setTimeout(()=>{ if(drops.has(a)){ heat=Math.min(1.6,heat+.45); kick(); } },delay+D*LAND);
  }
  function finishDrops(){ dropsDone=true; for(const a of [...drops]) a.finish(); }

  // ---------- steam over the wok (WebGL, half resolution) ----------
  // one full-canvas shader, drawn at the size held in size() (half the CSS size); returns draw(time, heat)
  const GL_NOISE=`float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}`;
  function glLayer(cv,FS,size){
    const gl=cv.getContext('webgl',{premultipliedAlpha:true,alpha:true,antialias:false});
    if(!gl) return null;
    const VS=`attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}`;
    const sh=(type,src)=>{const o=gl.createShader(type);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw gl.getShaderInfoLog(o);return o;};
    const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
    const uT=gl.getUniformLocation(pr,'t'),uH=gl.getUniformLocation(pr,'heat'),uA=gl.getUniformLocation(pr,'asp');
    return (time,heat)=>{
      const {w,h}=size();
      if(cv.width!==w||cv.height!==h){ cv.width=w; cv.height=h; gl.viewport(0,0,w,h); }
      gl.uniform1f(uT,time);gl.uniform1f(uH,heat);gl.uniform1f(uA,w/h);
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    };
  }

  // ---------- steam over the wok (WebGL, half resolution) ----------
  let steam=null;
  function makeSteam(){
    return glLayer(steamCv,`precision highp float;varying vec2 uv;uniform float t,heat,asp;${GL_NOISE}
      void main(){
        vec2 q=uv*vec2(asp,1.);
        float up=1.-uv.y;                                   // 0 at the oil, 1 at the top
        vec2 w=vec2(fbm(q*2.2+vec2(0.,t*.45)),fbm(q*2.2+vec2(4.1,t*.4)));
        float s=fbm(q*vec2(2.,1.4)+(w-.5)*2.+vec2(0.,t*.55));
        float width=.2+up*.24;
        float col=exp(-pow((uv.x-.5+(w.x-.5)*up*.3)/width,2.));
        float m=col*smoothstep(0.,.18,up)*(1.-smoothstep(.45,1.,up));
        float d=smoothstep(.35,.85,s)*m*(.5+heat*.7);
        float a=clamp(d*.62,0.,.8);
        gl_FragColor=vec4(vec3(1.,.985,.955)*a,a);
      }`,()=>steamSize);
  }

  // ---------- scroll: the paired pieces are tossed out of the wok ----------
  // Each toss runs over its own stretch of the scroll from the hero to section 2 (a..b, 0..1): out of the wok, a
  // little higher than needed, then settling on a spot in the air above its pile, where it hangs (fixed on screen,
  // floating a little) while section 2 slides in under it. The path is set in screen terms and turned into page
  // coordinates, so at k=0 it sits exactly on the wok piece and scrolling back puts it back on the pile.
  let pS=0;
  const backOut=t=>1+2.2*Math.pow(t-1,3)+1.2*Math.pow(t-1,2);
  function fly(sl,now){
    for(const w of wok){
      const t=w.target; if(!t) continue;
      const k=clamp((pS-w.a)/(w.b-w.a),0,1), out=k>0;
      if(k===w.k&&!out) continue;
      w.k=k;
      w.el.style.visibility=out?'hidden':'visible';
      w.fly.classList.toggle('on',out);
      if(!out) continue;
      const tw=t.w, sw=w.fw*WOK.w;
      const sx=WOK.left+w.fx*WOK.w, sy=WOK.top+w.fy*WOK.h, tx=t.x+tw/2-sl;
      // hang below the heading as it sits when the rain starts (scroll .96)
      const Ss=sy-w.a*HH, Hs=Math.max(VH*w.hv,G.headBottom+.04*HH+tw*.55+8), e=backOut(k);
      const bob=reduce?0:Math.sin(now/650+w.li*1.7)*6*k;
      const cy=Ss+(Hs-Ss)*e+bob+pS*HH, cx=sx+(tx-sx)*smooth(k);
      const sc=sw/tw+(1-sw/tw)*smooth(k);
      w.r0=w.rot+w.spin*(1-Math.pow(1-k,2))+(reduce?0:Math.sin(now/900+w.li)*4*k);
      w.fly.style.transform=`translate(${(cx-tw/2).toFixed(1)}px,${(cy-tw/2).toFixed(1)}px) rotate(${w.r0.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
    }
  }
  // the rain starts: a tossed piece drops from where it hangs onto its spot at the bottom of the pile
  const lands=new Set();
  function finishLandings(){ for(const a of [...lands]) a.finish(); }
  function land(w,t,delay){
    t.byFlyer=true;
    const sl=piles.scrollLeft, x=(t.x-sl).toFixed(1), y=HH+t.y;
    const end=t.rot+360*Math.round((w.r0-t.rot)/360);
    const to=`translate(${x}px,${y.toFixed(1)}px) rotate(${end}deg) scale(1)`;
    const a=w.fly.animate([
      {transform:w.fly.style.transform,easing:'cubic-bezier(.55,0,1,.45)'},
      {transform:to,offset:.78,easing:'cubic-bezier(.2,.7,.3,1)'},
      {transform:`translate(${x}px,${(y-14*G.u).toFixed(1)}px) rotate(${end-4}deg) scale(1)`,offset:.89,easing:'cubic-bezier(.5,0,.8,.3)'},
      {transform:to}],{duration:600,delay,fill:'both'});
    lands.add(a);
    a.onfinish=()=>{ lands.delete(a); t.el.style.visibility='visible'; w.fly.classList.remove('on'); a.cancel(); };
  }

  // ---------- the rain: section 2 fully in view, the rest of the piles fall in ----------
  function rain(instant){
    if(rained) return; rained=true;
    let j=0;
    for(const w of wok){
      const t=w.target; w.target=null;
      if(!t) continue;
      w.el.style.visibility='hidden'; w.flown=true;
      if(instant||reduce||!w.fly.classList.contains('on')){ w.fly.classList.remove('on'); t.el.style.visibility='visible'; continue; }
      land(w,t,j++*110);
    }
    const sl=piles.scrollLeft;
    for(const p of pieces){
      if(p.el.style.visibility==='visible'||p.byFlyer) continue;
      p.el.style.visibility='visible';
      if(instant||reduce) continue;
      const sx=p.x+p.w/2-sl; if(sx<-G.SLOT||sx>G.W+G.SLOT) continue;   // off to the side (phones): just there
      const fall=p.y+p.w+140, rest=`rotate(${p.rot}deg)`, delay=420+p.row*150+Math.random()*450+(p.dim<1?0:80);
      p.img.animate([
        {transform:`translateY(${-fall}px) rotate(${p.rot+70}deg)`,easing:'cubic-bezier(.55,0,1,.45)'},
        {transform:`translateY(0) ${rest}`,offset:.72,easing:'cubic-bezier(.2,.7,.3,1)'},
        {transform:`translateY(${-14*G.u}px) rotate(${p.rot-4}deg)`,offset:.86,easing:'cubic-bezier(.5,0,.8,.3)'},
        {transform:`translateY(0) ${rest}`}
      ],{duration:720,delay,fill:'backwards'});
    }
  }
  // back up at the wok after the rain: new pieces drop onto the pile where the flown ones were
  function refill(){
    refilled=true; let i=0;
    for(const w of wok) if(w.flown){
      w.flown=false;
      const kind=KINDS[Math.floor(Math.random()*KINDS.length)], v=1+Math.floor(Math.random()*VARIANTS);
      w.kind=kind; w.v=v; w.img.src=gimg(kind,v);
      dropWok(w,300+i++*240);
    }
  }

  // ---------- pile pieces: hop on tap, the wave, and (mouse) nudged out of the pointer's way ----------
  const mouse={x:-9999,y:-9999,in:false};
  function physics(now,sl){
    if(!rained) return false;
    let busy=false; const mx=mouse.x+sl, R=150*G.u;
    for(const p of pieces){
      let tx=0,ty=0;
      if(fine&&!reduce&&mouse.in&&!zooming){ const dx=p.x+p.w/2-mx, dy=p.y+p.w/2-mouse.y, d=Math.hypot(dx,dy);
        if(d<R&&d>0){ const k=(1-d/R)*38*G.u; tx=dx/d*k; ty=dy/d*k; } }
      if(!p.moving&&!tx&&!ty&&p.hop<0) continue;
      p.vx=(p.vx+(tx-p.ox)*.18)*.72; p.vy=(p.vy+(ty-p.oy)*.18)*.72; p.ox+=p.vx; p.oy+=p.vy;
      let hy=0,hr=0,sc=1;
      if(p.hop>0&&now>=p.hop){
        const tap=p.hopK==='tap', k=(now-p.hop)/(tap?380:620), b=Math.sin(Math.PI*k);
        if(k<1&&!reduce){ hy=-b*(tap?10:30)*G.u; hr=b*(tap?6:5); if(tap) sc=1+b*.1; } else p.hop=-1;
      }
      busy=true;
      if(p.hop<0&&!tx&&!ty&&Math.abs(p.ox)+Math.abs(p.oy)+Math.abs(p.vx)+Math.abs(p.vy)<.05){
        p.ox=p.oy=p.vx=p.vy=0; p.moving=false; p.el.style.transform=''; continue; }
      p.moving=true;
      p.el.style.transform=`translate(${p.ox.toFixed(2)}px,${(p.oy+hy).toFixed(2)}px) rotate(${hr.toFixed(2)}deg)${sc!==1?` scale(${sc.toFixed(3)})`:''}`;
    }
    return busy;
  }

  // ---------- 2 → 3 · the rombong (ported from hero-menu version B) ----------
  // Section 2 is held on screen (#pilih is tall, its stage sticky). After a short hold the camera pulls back until
  // section 2 is the glass of the gerobak, then the cart is pushed off to the left and section 3 shows behind it.
  // The cart never changes shape; section 2 is cropped and nudged with transforms, never rebuilt.
  // Wide screens: the cart parks in the right third. Narrow: in the middle; the grid then scrolls up if it is taller.
  const stage2=$('stage2'), scene=$('scene'), view=$('view'), cartEl=$('cart'), groundEl=$('cartGround'), cartBack=$('cartBack');
  const s3bg=$('s3bg'), s3mask=$('s3mask'), s3inner=$('s3inner'), s3g=$('s3g'), gH=s3g.querySelector('.g-h');
  const s3layers=[...s3bg.querySelectorAll('[data-d]')].map(el=>({el,d:+el.dataset.d})), mHead=sec2.querySelector('.m-head'), anchor3=$('lokasi');
  // matches the cart photo: window 480x360.6 at (60,214.83), body right edge 591, wheels r 76, ground 912
  const ART={w:600,h:916,gx:60,gy:214.83,gw:480,gh:360.6,bodyR:591,wheelR:76,ground:912,handle:95};
  let B={W:0}, zS=0, zLast=-1, sLast=-1, zooming=false, zoomSL=0;
  const io3=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2, io2=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
  function bLayout(){
    const W=stage2.clientWidth, H=stage2.clientHeight, wide=W>=900&&W/H>=1.1, top=96, bot=40, avail=H-top-bot;
    const k=Math.min(wide?W/3/ART.w:(W-40)/ART.w, avail/ART.h), ay=top+(avail-ART.h*k)/2;
    // where the pull-back lands (right third / middle) and where the push ends: off the left edge
    const xS=wide?W-Math.max(W/6,ART.w*k/2+32)-ART.handle*k:W/2, xE=-(ART.w/2+ART.handle+40)*k-20;
    B={W,H,k,gw:ART.gw*k,gh:ART.gh*k,cx:xE,cy:ay+(ART.gy+ART.gh/2)*k,cu:240*k,travel:xS-xE,zoomPx:H*2.4,holdPx:H*.35,wide,pileH:null,over:0};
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
    zLast=-1; rombong(zS,Math.max(0,scrollY-pin2.offsetTop));
  }
  const sv0=()=>Math.min(B.gw/B.W,B.gh/B.H);   // section 2's scale while it still has the screen's shape
  // z: 0 = section 2 fills the screen, 1 = camera fully pulled back. dx: how far right of its final spot the cart is.
  function camera(z,dx,bob){
    const W=B.W, H=B.H, gw=B.gw, gh=B.gh, gcx=B.cx+dx, gcy=B.cy+bob;
    const c=Math.exp(Math.log(1/sv0())*(1-z));
    const tx=(W/2+(gcx-W/2)*z)-c*gcx, ty=(H/2+(gcy-H/2)*z)-c*gcy;
    scene.style.transform=`translate(${tx}px,${ty}px) scale(${c})`; B.camTx=tx; B.camC=c;
    // the window (section 2's shape, in scene px) always covers every part of the glass that is on screen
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
    // the heading moves down into the window; the row of piles shrinks to fit the window, standing on its bottom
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
  // the grid shows only where the cart has already rolled past, fading in over a soft edge at the cart's side
  function slideBg(t){ s3mask.style.transform=`translate3d(${t}px,0,0)`; s3inner.style.transform=`translate3d(${-t}px,0,0)`; }
  function revealGrid(edge,m){
    s3g.style.pointerEvents=m<.6?'none':'';
    if(m>=1){ s3g.style.maskImage=s3g.style.webkitMaskImage=''; slideBg(-B.bgF-B.bgA-10); return; }
    const F=(90*B.k+40)*Math.min(1,(1-m)*4);
    const start=B.cx+B.travel+(ART.bodyR-ART.w/2)*B.k, far=B.x0+s3g.offsetWidth+F;
    const e=edge+Math.max(0,far-start)*(1-clamp(m*6,0,1))-B.x0;
    s3g.style.maskImage=s3g.style.webkitMaskImage=`linear-gradient(90deg,transparent ${e-F*.25}px,#000 ${e+F*.75}px)`;
    slideBg(B.camTx+B.camC*(e+B.x0)-B.bgF*.25-B.bgA);
  }
  // section 2 stops reacting while it is in the glass; on narrow screens its scroller is unrolled so all six
  // piles can shrink into the window together
  function setZoom(on){
    if(on===zooming) return; zooming=on;
    view.classList.toggle('zooming',on); scene.classList.toggle('still',!on); setHover(null);
    if(on){
      finishLandings();
      if(!G.fits){ zoomSL=piles.scrollLeft; piles.classList.remove('scroll'); track.style.transform=`translateX(${-zoomSL}px)`; }
    }else{
      piles.style.transform=''; mHead.style.translate=''; sec2.style.clipPath='';
      if(!G.fits){ track.style.transform=''; piles.classList.add('scroll'); piles.scrollLeft=zoomSL; }
    }
  }
  // zp: 0..1 over the pull-back and push; s: how far into the pin the page is scrolled (px)
  function rombong(zp,s){
    // shrink over the first 55%; the push starts at 30%, so for a while both happen at once
    const z=reduce?(zp>.3?1:0):io3(clamp(zp/.55,0,1));
    const m=reduce?(zp>.3?1:0):io2(clamp((zp-.3)/.7,0,1));
    const dx=B.travel*(1-m), rolling=m>0&&m<1;
    const bob=rolling&&!reduce?Math.abs(Math.sin(dx/(B.cu*.11)))*-B.cu*.012:0;
    setZoom(zp>.002);
    camera(z,dx,bob);
    revealGrid(B.cx+dx+(ART.bodyR-ART.w/2)*B.k,m);
    groundEl.style.opacity=1-m;
    const over=B.over?clamp(s-B.holdPx-B.zoomPx,0,B.over):0;
    // parallax: each backdrop layer drifts after the cart (deeper = slower) and rises a little as the camera pulls back
    if(!reduce) for(const l of s3layers) l.el.style.translate=`${(dx*l.d).toFixed(1)}px ${((1-z)*B.H*.25*l.d-over*l.d).toFixed(1)}px`;
    s3g.style.transform=over?`translateY(${-over}px)`:'';
  }

  // ---------- the one loop: runs only while something moves ----------
  let raf=0, lastNow=0;
  function kick(){ if(!raf) raf=requestAnimationFrame(frame); }
  function frame(now){
    raf=0;
    const dt=Math.min(50,now-(lastNow||now)); lastNow=now;
    const y=scrollY, sl=piles.scrollLeft; let busy=false;
    if(!rained){
      const pr=clamp(y/HH,0,1);
      pS+=(pr-pS)*(reduce?1:1-Math.pow(.8,dt/16.7)); if(Math.abs(pr-pS)<.0005) pS=pr; else busy=true;
      if(pS>.003&&!dropsDone) finishDrops();
      if(!reduce) fly(sl,now);
      // past the hold already (a jump down the page): the piles are just there
      if(pS>=.96) rain(y-pin2.offsetTop>B.holdPx*.5);
    }
    if(rained&&!refilled&&y<HH*.5) refill();
    // the rombong: eased towards the scroll position, so a mouse wheel's steps don't jerk the camera
    if(B.W){
      const s=y-pin2.offsetTop, zt=clamp((s-B.holdPx)/B.zoomPx,0,1);
      zS+=(zt-zS)*(reduce?1:1-Math.pow(.78,dt/16.7)); if(Math.abs(zt-zS)<.0003) zS=zt; else busy=true;
      if(zS!==zLast||(zS>=1&&B.over&&s!==sLast)){ zLast=zS; sLast=s; rombong(zS,s); }
    }
    // the arc flattens as the hero scrolls away and section 2 comes up
    if(arcEl){ const fl=clamp(y/HH,0,1); if(fl!==arcF){ arcF=fl; arcEl.style.transform=fl?`scaleY(${(1-.7*smooth(fl)).toFixed(4)})`:''; } }
    if(y<HH){
      heat=.25+(heat-.25)*Math.pow(.97,dt/16.7);
      if(steam){ steam(now/1000,heat); busy=true; }
      if(rib&&!reduce){ rib.draw(now); busy=true; }   // the ribbon's words crawl while the hero is on screen
    }
    if(physics(now,sl)) busy=true;
    if(busy) kick();
  }
  addEventListener('scroll',kick,{passive:true});
  piles.addEventListener('scroll',()=>{ arrows(); kick(); },{passive:true});

  // ---------- section 2 controls ----------
  const prev=$('prev'), next=$('next');
  function arrows(){ if(G.fits) return; const sl=piles.scrollLeft; prev.disabled=sl<4; next.disabled=sl>piles.scrollWidth-piles.clientWidth-4; }
  prev.onclick=()=>piles.scrollBy({left:-G.SLOT,behavior:reduce?'auto':'smooth'});
  next.onclick=()=>piles.scrollBy({left:G.SLOT,behavior:reduce?'auto':'smooth'});
  function setHover(kind){
    if(kind===hoverKind) return;
    if(hoverKind&&labels[hoverKind]) labels[hoverKind].classList.remove('on');
    hoverKind=kind; if(kind&&labels[kind]) labels[kind].classList.add('on');
  }
  sec2.addEventListener('pointermove',e=>{
    const b=sec2.getBoundingClientRect(); mouse.x=e.clientX-b.left; mouse.y=e.clientY-b.top; mouse.in=true;
    if(e.pointerType==='mouse'){ const el=e.target.closest&&e.target.closest('.p'); setHover(el?el.dataset.kind:null); }
    if(fine&&rained) kick();
  });
  sec2.addEventListener('pointerleave',()=>{ mouse.in=false; setHover(null); kick(); });
  track.addEventListener('click',e=>{
    const el=e.target.closest('.p'); if(!el){ setHover(null); return; }
    const p=pieces.find(q=>q.el===el); if(!p) return;
    p.hop=performance.now(); p.hopK='tap'; setHover(p.kind); flyToBag(p); goal(); kick();
    e.stopPropagation();
  });
  // the stadium wave: every piece in view hops, left to right, with a crowd "huuuu"
  function wave(){
    if(!rained) return;
    const now=performance.now(), sl=piles.scrollLeft;
    pieces.forEach(p=>{ const sx=p.x+p.w/2-sl; if(sx>-p.w&&sx<G.W+p.w){ p.hop=now+sx*0.6; p.hopK='wave'; } });
    crowd(G.W*0.6/1000+0.5); kick();
  }
  $('waveBtn').addEventListener('click',e=>{ e.stopPropagation(); wave(); });
  heroCta.addEventListener('click',e=>{ e.preventDefault(); scrollTo({top:pin2.offsetTop,behavior:reduce?'auto':'smooth'}); });

  // ---------- ticker ----------
  const WORDS=['Kriuk','Panas','Murah','Digoreng tiap hari','Cabe rawit gratis'];
  $('run').innerHTML=WORDS.map(w=>`<span>${w}<img src="img/chili-1.webp" alt=""></span>`).join('').repeat(8);

  // ---------- bag ----------
  const bag={}; const bagEl=$('bag'), sheet=$('sheet');
  const count=()=>Object.values(bag).reduce((a,b)=>a+b,0), total=()=>Object.entries(bag).reduce((a,[k,n])=>a+n*INFO[k][1],0);
  function waLink(){
    const lines=KINDS.filter(k=>bag[k]).map(k=>`- ${bag[k]} ${INFO[k][0]} (${rp(bag[k]*INFO[k][1])})`);
    const msg=`Halo Gorengan! Saya mau pesan:\n${lines.join('\n')}\n\nTotal: ${rp(total())}\n\nDiambil jam berapa ya?`;
    return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
  }
  function renderBag(){
    const n=count();
    $('bagN').textContent=n;
    $('bagSum').innerHTML=n?`${n} gorengan · ${rp(total())}<small>Klik buat lihat kantong</small>`:`Chat lewat WhatsApp`;
    bagEl.classList.toggle('empty',!n); bagEl.setAttribute('aria-label',n?'Lihat kantong':'Pesan lewat WhatsApp');
    if(!n) sheet.classList.remove('open');
    let i=0;
    sheet.innerHTML=`<h3 style="--i:${i++}">Kantong kamu</h3>`+KINDS.filter(k=>bag[k]).map(k=>`
      <div class="row" style="--i:${i++}"><img src="${gimg(k)}" alt=""><div class="nm">${INFO[k][0]}<small>${rp(INFO[k][1])} / pcs</small></div>
      <div class="qty"><button data-k="${k}" data-d="-1" aria-label="Kurangi">−</button>${bag[k]}<button data-k="${k}" data-d="1" aria-label="Tambah">+</button></div></div>`).join('')+
      `<div class="bfoot" style="--i:${i++}"><div class="tot"><span>Total</span><span>${rp(total())}</span></div>
      <a class="btn send" href="${waLink()}" target="_blank" rel="noopener">Kirim pesanan lewat WhatsApp</a>
      <p class="note">Pesanannya langsung jadi pesan WhatsApp, tinggal kirim.</p></div>`;
  }
  function add(kind,d){ bag[kind]=Math.max(0,(bag[kind]||0)+d); if(!bag[kind]) delete bag[kind]; renderBag(); }
  sheet.addEventListener('click',e=>{const b=e.target.closest('button[data-k]'); if(b){ add(b.dataset.k,+b.dataset.d); e.stopPropagation(); }});
  bagEl.addEventListener('click',e=>{
    if(!count()){ peek(); wave(); return; }
    if(e.target.closest('#bagGo')){ window.open(waLink(),'_blank','noopener'); return; }
    sheet.classList.toggle('open');
  });
  let peekT=0; function peek(){ bagEl.classList.add('open'); clearTimeout(peekT); peekT=setTimeout(()=>bagEl.classList.remove('open'),1800); }
  document.addEventListener('click',e=>{ if(!e.target.closest('#sheet,#bag')) sheet.classList.remove('open'); });

  function flyToBag(p){
    const from=p.img.getBoundingClientRect();
    const to=bagEl.querySelector('.ico').getBoundingClientRect();
    const f=new Image(); f.src=p.img.src; f.className='flyer'; f.style.width=from.width+'px'; document.body.appendChild(f);
    const x0=from.left, y0=from.top, x1=to.left+to.width/2-from.width/2, y1=to.top+to.height/2-from.width/2;
    const lift=Math.max(10,Math.min(y0,y1)-160);
    if(reduce){ f.remove(); add(p.kind,1); peek(); return; }
    f.animate([
      {transform:`translate(${x0}px,${y0}px) rotate(${p.rot}deg) scale(1)`},
      {transform:`translate(${(x0+x1)/2}px,${lift}px) rotate(${p.rot+200}deg) scale(.8)`,offset:.45},
      {transform:`translate(${x1}px,${y1}px) rotate(${p.rot+380}deg) scale(.22)`}
    ],{duration:700,easing:'cubic-bezier(.4,0,.6,1)'}).onfinish=()=>{
      f.remove(); add(p.kind,1);
      bagEl.classList.remove('bump'); void bagEl.offsetWidth; bagEl.classList.add('bump'); peek();
    };
  }

  // ---------- sound: the crowd and the commentator ----------
  let actx=null, goalUntil=0, noiseBuf=null;
  function ac(){ try{ actx=actx||new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ return null; } if(actx.state==='suspended') actx.resume(); return actx; }
  function noise(a){
    if(noiseBuf) return noiseBuf;
    noiseBuf=a.createBuffer(2,a.sampleRate*3,a.sampleRate);
    for(let ch=0;ch<2;ch++){ const d=noiseBuf.getChannelData(ch); let b0=0,b1=0,b2=0;
      for(let i=0;i<d.length;i++){ const w=Math.random()*2-1; b0=.99765*b0+w*.099; b1=.963*b1+w*.2965; b2=.57*b2+w*1.0526; d[i]=(b0+b1+b2+w*.1848)*.2; } }
    return noiseBuf;
  }
  // click on a piece: the crowd erupts and (if nobody's already shouting) the commentator goes "GOOOAAAL"
  function goal(){
    if(reduce) return; const a=ac(); if(!a) return;
    const t=a.currentTime+0.01, shout=performance.now()>=goalUntil;
    const out=a.createGain(); out.gain.value=0.5; out.connect(a.destination);
    const n=a.createBufferSource(); n.buffer=noise(a); n.loop=true;
    const bp=a.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=650; bp.Q.value=0.7;
    const ng=a.createGain(), hold=shout?1.5:0.4, peak=shout?0.7:0.35;
    ng.gain.setValueAtTime(0.0001,t); ng.gain.exponentialRampToValueAtTime(peak,t+0.2); ng.gain.setValueAtTime(peak,t+hold); ng.gain.exponentialRampToValueAtTime(0.0001,t+hold+1.2);
    n.connect(bp); bp.connect(ng); ng.connect(out); n.start(t,Math.random()*1.5); n.stop(t+hold+1.3);
    if(!shout) return;
    goalUntil=performance.now()+1800;
    const o=a.createOscillator(); o.type='sawtooth'; const f=o.frequency;
    f.setValueAtTime(150,t); f.linearRampToValueAtTime(215,t+0.18); f.linearRampToValueAtTime(240,t+0.4); f.setValueAtTime(240,t+1.2); f.linearRampToValueAtTime(170,t+1.6);
    const lfo=a.createOscillator(), lg=a.createGain(); lfo.frequency.value=5.5; lg.gain.setValueAtTime(0,t); lg.gain.linearRampToValueAtTime(7,t+0.6); lfo.connect(lg); lg.connect(f);
    const ws=a.createWaveShaper(), cv=new Float32Array(256); for(let i=0;i<256;i++){ const x=i/128-1; cv[i]=Math.tanh(x*2.5); } ws.curve=cv;
    const vg=a.createGain(); vg.gain.setValueAtTime(0,t); vg.gain.linearRampToValueAtTime(0.9,t+0.06); vg.gain.setValueAtTime(0.9,t+1.45); vg.gain.linearRampToValueAtTime(0,t+1.75);
    o.connect(ws); ws.connect(vg);
    [[[380,450,780,780,400],6,3.2],[[750,850,1220,1220,1000],9,2.2],[[2600,2600,2600,2600,2600],10,0.8]].forEach(([fs,q,gain])=>{
      const b=a.createBiquadFilter(); b.type='bandpass'; b.Q.value=q;
      [0,0.15,0.35,1.4,1.62].forEach((tt,i)=>b.frequency.linearRampToValueAtTime(fs[i],t+tt));
      const gg=a.createGain(); gg.gain.value=gain; vg.connect(b); b.connect(gg); gg.connect(out);
    });
    const gb=a.createBufferSource(); gb.buffer=noise(a); const glp=a.createBiquadFilter(); glp.type='lowpass'; glp.frequency.value=1400;
    const gg=a.createGain(); gg.gain.setValueAtTime(0.9,t); gg.gain.exponentialRampToValueAtTime(0.0001,t+0.05);
    gb.connect(glp); glp.connect(gg); gg.connect(out); gb.start(t); gb.stop(t+0.06);
    o.start(t); lfo.start(t); o.stop(t+1.8); lfo.stop(t+1.8);
  }
  function crowd(dur){
    if(reduce) return;
    const a=ac(); if(!a) return;
    const t=a.currentTime+0.02, len=dur+1.6;
    const buf=a.createBuffer(2,Math.ceil(a.sampleRate*len),a.sampleRate);
    for(let ch=0;ch<2;ch++){ const d=buf.getChannelData(ch); let b0=0,b1=0,b2=0;
      for(let i=0;i<d.length;i++){ const w=Math.random()*2-1; b0=.99765*b0+w*.099; b1=.963*b1+w*.2965; b2=.57*b2+w*1.0526; d[i]=(b0+b1+b2+w*.1848)*.2; } }
    const out=a.createGain(); out.gain.value=0.55; out.connect(a.destination);
    const pan=a.createStereoPanner?a.createStereoPanner():null;
    if(pan){ pan.pan.setValueAtTime(-0.8,t); pan.pan.linearRampToValueAtTime(0.8,t+dur); pan.connect(out); }
    const bus=pan||out;
    const env=a.createGain(); env.connect(bus);
    env.gain.setValueAtTime(0.0001,t);
    env.gain.exponentialRampToValueAtTime(0.5,t+0.35);
    env.gain.setValueAtTime(0.5,t+dur*0.55);
    env.gain.exponentialRampToValueAtTime(1,t+dur);
    env.gain.exponentialRampToValueAtTime(0.0001,t+dur+1.4);
    const src=a.createBufferSource(); src.buffer=buf;
    [[420,700,6],[850,1150,7],[2500,2600,5]].forEach(([f0,f1,q],i)=>{
      const bp=a.createBiquadFilter(); bp.type='bandpass'; bp.Q.value=q;
      bp.frequency.setValueAtTime(f0,t); bp.frequency.linearRampToValueAtTime(f1,t+dur);
      const g=a.createGain(); g.gain.value=[1.6,1.1,0.35][i];
      src.connect(bp); bp.connect(g); g.connect(env);
    });
    for(let i=0;i<14;i++){
      const o=a.createOscillator(); o.type='sawtooth';
      const f=170+Math.random()*120, vib=a.createOscillator(), vg=a.createGain();
      vib.frequency.value=4+Math.random()*2; vg.gain.value=f*0.012; vib.connect(vg); vg.connect(o.frequency);
      o.frequency.setValueAtTime(f,t); o.frequency.linearRampToValueAtTime(f*1.18,t+dur); o.frequency.linearRampToValueAtTime(f*0.9,t+dur+1.4);
      const lp=a.createBiquadFilter(); lp.type='bandpass'; lp.frequency.value=650; lp.Q.value=1.4;
      const g=a.createGain(); g.gain.value=0.018;
      o.connect(lp); lp.connect(g); g.connect(env);
      o.start(t+Math.random()*0.25); vib.start(t); o.stop(t+len); vib.stop(t+len);
    }
    src.start(t); src.stop(t+len);
  }

  // ---------- resize ----------
  let rt=0, lastW=0, lastH=0;
  addEventListener('resize',()=>{ clearTimeout(rt); rt=setTimeout(()=>{
    if(hero.clientWidth===lastW&&Math.abs(hero.clientHeight-lastH)<80) return;
    lastW=hero.clientWidth; lastH=hero.clientHeight;
    setZoom(false); layoutHero(); build(); link(); bLayout(); kick();
  },150); });

  // ---------- reveals ----------
  const io=new IntersectionObserver(es=>es.forEach(x=>{ if(x.isIntersecting){ x.target.classList.add('in'); io.unobserve(x.target); } }),{threshold:.15});
  document.querySelectorAll('.reveal').forEach(el=>{ if(reduce) el.classList.add('in'); else io.observe(el); });
  // split text into its rendered lines; each line sits in a clipping mask
  function splitLines(el){
    if(!el.dataset.src) el.dataset.src=el.innerHTML;
    const src=el.dataset.src;
    if(/<(?!br)/i.test(src)){ el.innerHTML=`<span class="lm"><span class="ln">${src}</span></span>`; }
    else{
      el.innerHTML=src.split(/<br\s*\/?>/i).map(part=>part.trim().split(/\s+/).map(w=>`<span class="w">${w}</span>`).join(' ')).join('<br>');
      const lines=[]; let top=null;
      el.querySelectorAll('.w').forEach(w=>{ if(top===null||Math.abs(w.offsetTop-top)>2){ lines.push([]); top=w.offsetTop; } lines[lines.length-1].push(w.textContent); });
      el.innerHTML=lines.map(l=>`<span class="lm"><span class="ln">${l.join(' ')}</span></span>`).join('');
    }
    el.querySelectorAll('.ln').forEach((ln,i)=>ln.style.transitionDelay=(i*90)+'ms');
  }
  const splits=[...document.querySelectorAll('.split')];
  document.fonts.ready.then(()=>{ splits.forEach(splitLines); splits.forEach(el=>{ if(reduce) el.classList.add('in'); else io.observe(el); }); });
  let st=0; addEventListener('resize',()=>{ clearTimeout(st); st=setTimeout(()=>splits.forEach(splitLines),200); });

  // ---------- open / closed (placeholder hours: Mon–Fri 15–21, Sat–Sun 14–22) ----------
  function openState(d=new Date()){
    const wk=d.getDay()===0||d.getDay()===6, o=wk?14:15, c=wk?22:21, h=d.getHours()+d.getMinutes()/60;
    if(h>=o&&h<c) return {open:true,text:`Buka · sampai ${c}.00`};
    const tomorrow=new Date(d); tomorrow.setDate(d.getDate()+(h>=c?1:0)); const tw=tomorrow.getDay()===0||tomorrow.getDay()===6;
    return {open:false,text:`Tutup · buka lagi ${h>=c?'besok ':''}${tw?14:15}.00`};
  }
  function paintState(){ const st=openState();
    for(const el of [$('statusB'),$('navStatus'),$('panelStatus')]){ el.innerHTML=`<i></i>${st.text}`; el.classList.toggle('closed',!st.open); } }
  paintState(); setInterval(paintState,60000);

  // ---------- section 4: scattered reviews ----------
  // Cards sit at fixed spots (wide) or in an overlapping stack (narrow). Clicking one brings it to the middle of
  // what you see and the others make way. The loop runs only while a card is moving.
  const rvStage=$('rvStage'), rvCards=[...rvStage.querySelectorAll('.rv-card')].map((el,i)=>({el,i,x:0,y:60,s:1,fx:0,fy:60,fs:1,t0:0,tx:0,ty:0,ts:1,tr:0}));
  const RV_SPOTS=[[.30,.12,-2],[.72,.14,2],[.20,.36,1.5],[.55,.33,-1.5],[.84,.45,1.5],[.36,.56,-1],[.13,.70,2],[.60,.68,1],[.84,.82,-2],[.36,.88,1.5]];
  let rvW=0, rvWide=true, rvFocus=null, rvOn=false, rvRunning=false;
  function rvLayout(){
    const W=rvStage.clientWidth; rvWide=W>=860; rvW=W;
    const cw=rvWide?clamp(W*0.3,300,440):Math.min(W*0.9,420);
    rvStage.style.setProperty('--cw',cw+'px');
    rvCards.forEach(c=>{ c.w=c.el.offsetWidth; c.h=c.el.offsetHeight; });
    if(rvWide){
      const H=clamp(W*0.5,560,720); rvStage.style.height=H+'px';
      rvCards.forEach((c,i)=>{ const [fx,fy]=RV_SPOTS[i%RV_SPOTS.length]; c.hx=clamp(fx*W,c.w/2,W-c.w/2); c.hy=clamp(fy*H,c.h/2,H-c.h/2); c.rot=0; });
    }else{
      let y=0; rvCards.forEach((c,i)=>{ c.hx=W/2+(i%2?1:-1)*W*0.04; c.hy=y+c.h/2; c.rot=0; y+=c.h*0.86; });
      rvStage.style.height=(y+rvCards[rvCards.length-1].h*0.3+10)+'px';
    }
    rvAim();
  }
  function rvAim(){
    const f=rvFocus;
    rvStage.classList.toggle('focus',!!f);
    rvCards.forEach(c=>{ c.el.classList.toggle('on',c===f); c.el.style.zIndex=c===f?50:c.i+1; c.tx=0; c.ty=0; c.ts=1; c.tr=c.rot; });
    if(f) rvAimFocus(f);
    const now=performance.now();
    rvCards.forEach(c=>{ c.fx=c.x; c.fy=c.y; c.fs=c.s; c.t0=now; });
    rvKick();
  }
  function rvAimFocus(f){
    const sr=rvStage.getBoundingClientRect(), H=rvStage.offsetHeight, S=1.12;
    const cx=rvW/2, cy=clamp(innerHeight/2-sr.top,f.h*S/2,H-f.h*S/2);
    f.tx=cx-f.hx; f.ty=cy-f.hy; f.ts=S; f.tr=0;
    const FW=f.w*S/2+20, FH=f.h*S/2+20, H2=rvStage.offsetHeight;
    if(!rvWide){
      let up=0, down=0;
      for(const c of rvCards){ if(c===f) continue; const dy=c.hy-cy, o=FH+c.h/2-Math.abs(dy);
        if(o>0){ if(dy<0) up=Math.max(up,o); else down=Math.max(down,o); } }
      for(const c of rvCards){ if(c===f) continue; c.tx=0; c.ty=c.hy<cy?-up:down; }
      return;
    }
    for(const c of rvCards){
      if(c===f) continue;
      let dx=c.hx-cx, dy=c.hy-cy;
      if(Math.abs(dx)<1&&Math.abs(dy)<1) dx=c.i%2?1:-1;
      const ex=FW+c.w/2, ey=FH+c.h/2, dn=Math.hypot(dx/ex,dy/ey);
      const g=dn+1.1*Math.exp(-dn*dn/1.2);
      let nx=cx+dx*g/dn, ny=cy+dy*g/dn;
      nx=clamp(nx,c.w*0.2,rvW-c.w*0.2); ny=clamp(ny,-c.h*0.3,H2+c.h*0.3);
      c.tx=nx-c.hx; c.ty=ny-c.hy;
    }
  }
  const RV_DUR=1100, rvEase=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  function rvKick(){ if(rvOn&&!rvRunning){ rvRunning=true; requestAnimationFrame(rvTick); } }
  function rvTick(){
    if(!rvOn){ rvRunning=false; return; }
    const now=performance.now(); let moving=false;
    for(const c of rvCards){
      const raw=(now-(c.t0||0))/RV_DUR; if(raw<1) moving=true;
      const k=reduce?1:rvEase(clamp(raw,0,1));
      c.x=c.fx+(c.tx-c.fx)*k; c.y=c.fy+(c.ty-c.fy)*k; c.s=c.fs+(c.ts-c.fs)*k;
      c.el.style.transform=`translate(${c.hx-c.w/2+c.x}px,${c.hy-c.h/2+c.y}px) scale(${c.s})`;
    }
    if(moving) requestAnimationFrame(rvTick); else rvRunning=false;
  }
  function rvPick(c){ rvFocus=(!c||c===rvFocus)?null:c; rvAim(); }
  rvStage.addEventListener('click',e=>{ const el=e.target.closest('.rv-card'); rvPick(el&&rvCards.find(q=>q.el===el)); });
  rvStage.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ const c=rvCards.find(q=>q.el===e.target); if(c){ e.preventDefault(); rvPick(c); } } });
  addEventListener('keydown',e=>{ if(e.key==='Escape'&&rvFocus) rvPick(null); });
  let rvShown=false;
  new IntersectionObserver(es=>es.forEach(x=>{
    rvOn=x.isIntersecting;
    if(rvOn){ rvAim();
      if(!rvShown){ rvShown=true; rvCards.forEach((c,i)=>setTimeout(()=>c.el.classList.add('in'),reduce?0:i*70)); } }
    else if(rvFocus){ rvFocus=null; rvAim(); }
  }),{threshold:0}).observe(rvStage);
  document.fonts.ready.then(rvLayout);
  let rvRt=0; addEventListener('resize',()=>{ clearTimeout(rvRt); rvRt=setTimeout(rvLayout,150); });

  // ---------- app bar menu ----------
  const menuBtn=$('menuBtn');
  function setMenu(open){ document.body.classList.toggle('menu-open',open); menuBtn.setAttribute('aria-expanded',open); menuBtn.querySelector('.t').textContent=open?'Tutup':'Menu'; if(open) sheet.classList.remove('open'); }
  menuBtn.addEventListener('click',e=>{ e.stopPropagation(); setMenu(!document.body.classList.contains('menu-open')); });
  document.querySelectorAll('#menuPanel a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
  $('menuWa').addEventListener('click',e=>{ e.preventDefault(); window.open(`https://wa.me/${WA_NUMBER}`,'_blank','noopener'); });
  addEventListener('keydown',e=>{ if(e.key==='Escape'){ setMenu(false); sheet.classList.remove('open'); } });
  document.addEventListener('click',e=>{ if(!e.target.closest('#menuPanel,#menuBtn')) setMenu(false); });

  // ---------- start ----------
  const load=src=>new Promise(res=>{ const i=new Image(); i.onload=i.onerror=res; i.src=src; });
  (async()=>{
    layoutHero(); build(); makeWok(); bLayout();
    // wait for the wok and the pieces that drop into it (the pile images keep loading in the background)
    await Promise.race([Promise.all([wokEl.querySelector('.back').src,...wok.map(w=>w.img.src)].map(load).concat(document.fonts.ready)),
      new Promise(r=>setTimeout(r,4000))]);
    lastW=hero.clientWidth; lastH=hero.clientHeight;
    // the only fire is the photo's own; where shaders work, steam rises from the oil
    if(!reduce){ try{ steam=makeSteam(); }catch(err){ console.error(err); } }
    if(reduce) head.classList.add('in'); else setTimeout(()=>head.classList.add('in'),200);
    renderBag();
    // opened part-way down the page (reload): no drop, and the piles are already full if section 2 was reached
    pS=clamp(scrollY/HH,0,1);
    if(reduce||pS>=.96){ rain(true); wok.forEach(w=>{ if(!w.flown) w.el.style.visibility='visible'; }); dropsDone=true; }
    else if(pS>.003){ wok.forEach(w=>w.el.style.visibility='visible'); dropsDone=true; }
    else{
      // a few more drop into the oil, one by one, once the headline is up
      wok.forEach((w,i)=>dropWok(w,900+i*420+Math.random()*80));
      Promise.all(wok.map(w=>new Promise(res=>{ const a=w.wd.getAnimations()[0]; if(!a) return res(); a.finished.then(res,res); }))).then(()=>{ dropsDone=true; });
    }
    kick();
  })();
