// Proto B · "Tilting wok · clean golden pour" (explore/proto-pour/). Desktop pass 1: 1440×900, clean from 1200 to 1920.
//
// The story, on one scroll value pPour (0..1, the scroll from the top to a little way into section 2's hold):
//   0.00–0.38  the wok (in the fixed #pourLayer, rising at 0.7× the scroll so it stays in the upper frame) tips
//              about its left lip, -28°, gliding left so the lip sits over the middle of the screen
//   0.22–0.85  a clean liquid-gold ribbon (WebGL: img/oil-pour-stream.webp, sampled mirrored so it flows without a
//              seam, with a moving specular shimmer) falls from the lip, straight down, onto section 2's raw piles
//   0.50–0.92  where it lands: img/oil-splash.webp, steam puffs and sparkles; the piles fry from the middle outward,
//              each with a level golden wipe from top to bottom (raw photo clipped off the cooked one, same box)
//   0.85–1.00  the stream drains from the top down, the wok eases back and leaves; the piles are dry and golden
// Then section 2 is held, and the rombong (ported from ../wok.js) takes it into the gerobak's glass.
// One rAF loop, asleep when nothing moves. Sound only after the visitor has pressed or typed something.
(()=>{
'use strict';
const $=id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches, fine=matchMedia('(pointer: fine)').matches;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), smooth=t=>t*t*(3-2*t), lerp=(a,b,t)=>a+(b-a)*t;
const seg=(v,a,b)=>clamp((v-a)/(b-a),0,1);
const io2=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2, io3=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const rp=n=>'Rp'+n.toLocaleString('id-ID');
const hhmm=d=>`${String(d.getHours()).padStart(2,'0')}.${String(d.getMinutes()).padStart(2,'0')}`;

// ---------- data ----------
const WA_NUMBER='';   // e.g. '6281234567890'; empty: WhatsApp asks who to send it to
const KINDS=['bakwan','tahu-isi','mendoan','pisang-goreng','cireng','risoles'];
const INFO={
  'bakwan':{name:'Bakwan',price:2000,tag:'Baru angkat'},
  'tahu-isi':{name:'Tahu isi',price:2000,tag:'Favorit'},
  'mendoan':{name:'Tempe mendoan',price:2000,tag:'Kriuk'},
  'pisang-goreng':{name:'Pisang goreng',price:2500,tag:'Favorit'},
  'cireng':{name:'Cireng',price:1500,tag:'Kriuk'},
  'risoles':{name:'Risoles',price:3000,tag:'Baru angkat'}};
const gimg=(k,v=1)=>`../img/g/${k}-${v}.webp`, rimg=k=>`img/raw-${k}.webp`;
const VARIANTS=3;
const SLIPS=[
  {who:'Dimas',ctx:'Pulang kerja',stamp:'Kriuk poll',no:'0417',time:'Kam · 17.42',items:[['bakwan',3],['tahu-isi',2]],
    quote:'Bakwannya kriuk sampai gigitan terakhir. Cabe rawitnya juga nggak pelit.'},
  {who:'Sari',ctx:'Langganan sore',stamp:'Baru angkat',no:'0421',time:'Kam · 16.05',items:[['mendoan',4],['pisang-goreng',1]],
    quote:'Mendoannya tipis dan masih panas waktu sampai rumah. Langganan tiap sore.'},
  {who:'Rizky',ctx:'Pesan WA',stamp:'Cepat siap',no:'0426',time:'Jum · 18.10',items:[['risoles',2],['bakwan',2],['cireng',2]],
    quote:'Pesan lewat WhatsApp, pas datang sudah dibungkus rapi. Cepat banget.'},
  {who:'Ayu',ctx:'Kantor sebelah',stamp:'Penuh sayur',no:'0430',time:'Jum · 15.38',items:[['tahu-isi',3],['risoles',2]],
    quote:'Tahu isinya penuh sayur, bukan cuma tepung. Ini yang dicari.'},
  {who:'Intan',ctx:'Beli sepuluh',stamp:'Minyak bersih',no:'0433',time:'Sab · 19.02',items:[['bakwan',4],['cireng',3],['tahu-isi',3]],
    quote:'Minyaknya bersih, nggak bikin eneg. Beli sepuluh, habis sendiri.'},
  {who:'Wulan',ctx:'Buat keluarga',stamp:'Favorit rumah',no:'0438',time:'Sab · 17.20',items:[['pisang-goreng',4],['mendoan',3]],
    quote:'Pisang gorengnya manis, kulitnya renyah. Paling enak dimakan langsung.'}];
const WORDS=['Kriuk','Minyak baru tiap sore','Panas','Digoreng sedikit-sedikit','Cabe rawit gratis'];

// ---------- elements ----------
const hero=$('hero'), heroCopy=$('heroCopy'), head=$('headline'), cue=$('cue');
const layer=$('pourLayer'), wokEl=$('wok'), wokFire=$('wokFire'), steamCv=$('steam'), streamCv=$('stream'), streamCss=$('streamCss'), lipEl=$('lip'), splashEl=$('splash'), trustEl=$('trust');
const pin2=$('pilih'), stage2=$('stage2'), sec2=$('sec2'), piles=$('piles'), track=$('track'), mHead=sec2.querySelector('.m-head'), fryGlow=$('fryGlow');
const bagEl=$('bag'), bagMain=$('bagMain'), bagIco=bagEl.querySelector('.ico'), sheet=$('sheet');

// ---------- sound: sreeng, kriuk, paper (Web Audio, made only after the visitor presses or types) ----------
let actx=null, master=null, noiseBuf=null;
function unlock(){
  if(actx){ if(actx.state==='suspended') actx.resume(); return; }
  try{ const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
    actx=new AC(); master=actx.createGain(); master.gain.value=.55; master.connect(actx.destination); }catch(e){ actx=null; }
}
['pointerdown','keydown','touchstart'].forEach(ev=>addEventListener(ev,unlock,{passive:true,capture:true}));
const ac=()=>actx&&actx.state!=='closed'?actx:null;
function noise(a){
  if(noiseBuf) return noiseBuf;
  noiseBuf=a.createBuffer(1,a.sampleRate*2,a.sampleRate); const d=noiseBuf.getChannelData(0);
  for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
  return noiseBuf;
}
// tiny pops, thinning out: the crackle of batter hitting hot oil
function crackle(a,dur,rate){
  const len=Math.ceil(a.sampleRate*dur), buf=a.createBuffer(1,len,a.sampleRate), d=buf.getChannelData(0), n=Math.round(dur*rate);
  for(let k=0;k<n;k++){ const at=Math.floor(Math.pow(Math.random(),1.6)*len), amp=(.35+Math.random()*.65)*(1-at/len), L=20+Math.floor(Math.random()*60);
    for(let i=0;i<L&&at+i<len;i++) d[at+i]+=(Math.random()*2-1)*amp*Math.exp(-i/(L*.3)); }
  return buf;
}
// "sreeng!": a bright hiss that settles, with crackle on top
function sreeng(amt=1){
  const a=ac(); if(!a) return;
  const t=a.currentTime+.01, dur=.55+.9*amt, out=a.createGain(); out.gain.value=.85*amt; out.connect(master);
  const n=a.createBufferSource(); n.buffer=noise(a); n.loop=true;
  const hp=a.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=2000;
  const bp=a.createBiquadFilter(); bp.type='bandpass'; bp.Q.value=.6; bp.frequency.setValueAtTime(7200,t); bp.frequency.exponentialRampToValueAtTime(3600,t+dur);
  const g=a.createGain(); g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(.55,t+.02); g.gain.exponentialRampToValueAtTime(.2,t+.22); g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  n.connect(hp).connect(bp).connect(g).connect(out); n.start(t,Math.random()); n.stop(t+dur+.05);
  const c=a.createBufferSource(); c.buffer=crackle(a,dur,320*amt+60);
  const cf=a.createBiquadFilter(); cf.type='bandpass'; cf.frequency.value=3000; cf.Q.value=.8;
  const cg=a.createGain(); cg.gain.setValueAtTime(1.1,t); cg.gain.exponentialRampToValueAtTime(.0001,t+dur);
  c.connect(cf).connect(cg).connect(out); c.start(t);
}
// "kriuk!": three or four dry, quick snaps and a soft low knock
function kriuk(){
  const a=ac(); if(!a) return;
  const t0=a.currentTime+.005, out=a.createGain(); out.gain.value=.8; out.connect(master);
  const n=3+Math.floor(Math.random()*2); let t=t0;
  for(let i=0;i<n;i++){
    const s=a.createBufferSource(); s.buffer=noise(a);
    const bp=a.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=1500+Math.random()*2600; bp.Q.value=1.3;
    const g=a.createGain(), pk=.95-i*.17, d=.035+Math.random()*.03;
    g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(pk,t+.003); g.gain.exponentialRampToValueAtTime(.0001,t+d);
    s.connect(bp).connect(g).connect(out); s.start(t,Math.random()*1.5); s.stop(t+d+.02);
    t+=.026+Math.random()*.032;
  }
  const o=a.createOscillator(), og=a.createGain(); o.type='sine'; o.frequency.setValueAtTime(190,t0); o.frequency.exponentialRampToValueAtTime(70,t0+.07);
  og.gain.setValueAtTime(.22,t0); og.gain.exponentialRampToValueAtTime(.0001,t0+.08); o.connect(og).connect(out); o.start(t0); o.stop(t0+.09);
}
// soft paper rustle when something goes into the bag
let lastRustle=0;
function rustle(){
  const a=ac(); if(!a) return; const now=performance.now(); if(now-lastRustle<140) return; lastRustle=now;
  const t=a.currentTime+.01, s=a.createBufferSource(); s.buffer=noise(a);
  const bp=a.createBiquadFilter(); bp.type='bandpass'; bp.frequency.value=2600; bp.Q.value=.5;
  const hp=a.createBiquadFilter(); hp.type='highpass'; hp.frequency.value=900;
  const g=a.createGain(); g.gain.setValueAtTime(0,t);
  for(let k=1;k<=12;k++) g.gain.linearRampToValueAtTime(Math.random()*.16*(1-k/14),t+k*.022);
  g.gain.linearRampToValueAtTime(0,t+.3);
  s.connect(bp).connect(hp).connect(g).connect(master); s.start(t,Math.random()); s.stop(t+.32);
}

// ---------- WebGL helpers ----------
const VS=`attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}`;
const GL_NOISE=`float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}`;
function glProgram(cv,FS){
  const gl=cv.getContext('webgl',{premultipliedAlpha:true,alpha:true,antialias:false});
  if(!gl) return null;
  const sh=(type,src)=>{ const o=gl.createShader(type); gl.shaderSource(o,src); gl.compileShader(o); if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)) throw new Error('shader'); return o; };
  const pr=gl.createProgram(); gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS)); gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS)) throw new Error('link');
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(pr,'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  const U=name=>gl.getUniformLocation(pr,name);
  const fit=(w,h)=>{ if(cv.width!==w||cv.height!==h){ cv.width=w; cv.height=h; gl.viewport(0,0,w,h); } };
  const draw=()=>{ gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP,0,4); };
  const clear=()=>{ gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); };
  return {gl,U,fit,draw,clear};
}

// steam over the oil (from ../wok.js), half resolution; it warms up as the wok tips
let steam=null, steamSize={w:1,h:1};
function makeSteam(){
  const G=glProgram(steamCv,`precision highp float;varying vec2 uv;uniform float t,heat,asp;${GL_NOISE}
    void main(){
      vec2 q=uv*vec2(asp,1.);
      float up=1.-uv.y;
      vec2 w=vec2(fbm(q*2.2+vec2(0.,t*.45)),fbm(q*2.2+vec2(4.1,t*.4)));
      float s=fbm(q*vec2(2.,1.4)+(w-.5)*2.+vec2(0.,t*.55));
      float width=.2+up*.24;
      float col=exp(-pow((uv.x-.5+(w.x-.5)*up*.3)/width,2.));
      float m=col*smoothstep(0.,.18,up)*(1.-smoothstep(.45,1.,up));
      float d=smoothstep(.35,.85,s)*m*(.5+heat*.7);
      float a=clamp(d*.62,0.,.8);
      gl_FragColor=vec4(vec3(1.,.985,.955)*a,a);
    }`);
  if(!G) return null;
  const uT=G.U('t'), uH=G.U('heat'), uA=G.U('asp');
  return (time,heat)=>{ const {w,h}=steamSize; G.fit(w,h); G.gl.uniform1f(uT,time); G.gl.uniform1f(uH,heat); G.gl.uniform1f(uA,w/h); G.draw(); };
}

// The oil ribbon. The canvas is a fixed strip (CW wide, the screen tall) whose middle is the pour column. In CSS px:
// lip (where the flare starts), head (the falling end, or where it lands), tail (its top while it drains), wk (width
// factor), tip (1 while falling: the end narrows to a drop). The texture is premultiplied; the top of the photo (its
// flare) stays fixed at the lip and the rest flows down, sampled mirrored between 25% and 100% of its height.
let stream=null, streamSize={w:1,h:1};
function makeStream(img){
  const G=glProgram(streamCv,`precision highp float;varying vec2 uv;
    uniform sampler2D tex;uniform vec2 res;uniform float lip,head,tail,wk,tw,t,tip,dpr;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    void main(){
      vec2 px=uv*res; float y=px.y, x=px.x-res.x*.5;
      if(y<tail-1.||y>head+1.){gl_FragColor=vec4(0.);return;}
      float d=max(0.,y-lip), th=tw*4.;
      float taper=mix(1.,.72,smoothstep(0.,th*.85,d));
      float drop=1.-.5*tip*smoothstep(head-70.,head,y);
      float sx=tw*wk*taper*drop;
      float u=.5+x/sx;
      if(u<=0.||u>=1.){gl_FragColor=vec4(0.);return;}
      vec4 a=texture2D(tex,vec2(u,clamp(d/th,0.,1.)));
      float f=(d-t*330.)/(th*.75), tri=1.-abs(fract(f*.5)*2.-1.);
      vec4 b=texture2D(tex,vec2(u,.25+.75*tri));
      vec4 c=mix(a,b,smoothstep(th*.05,th*.2,d));
      float al=c.a;
      // sunlit specular: two bands sliding down at different speeds, and a few glints riding the flow
      float s1=pow(max(0.,sin(y*.046-t*7.4+x*.09)),22.)*.55;
      float s2=pow(max(0.,sin(y*.012-t*2.6-x*.06)),34.)*.4;
      vec2 g=vec2(floor(x*.22),floor((y-t*330.)*.07));
      float gli=step(.985,h(g))*(.5+.5*sin(t*9.+h(g+3.)*6.28));
      vec3 col=c.rgb+vec3(1.,.97,.86)*(s1+s2+gli*.6)*al*smoothstep(.15,.6,al);
      // clean gold: warm and bright, never brown
      col=mix(col,col*vec3(1.05,1.,.84)+vec3(.05,.035,0.)*al,.55);
      // the top of the ribbon is a soft arch, not a level cut: the sides start a little lower than the middle, so the
      // oil curves into the wok's lip. The feather is ~9% of the ribbon (24-70 px); it also rounds the top as it drains.
      float fl=clamp((head-tail)*.09,24.,70.);
      float ax=min(1.,abs(x)/(sx*.5));
      float top=tail+fl*.8*ax*ax;
      float e=smoothstep(top,top+fl,y)*(1.-smoothstep(head-5.,head+1.,y));
      gl_FragColor=vec4(col*e,al*e);
    }`);
  if(!G) return null;
  const gl=G.gl, tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.uniform1i(G.U('tex'),0);
  const u={res:G.U('res'),lip:G.U('lip'),head:G.U('head'),tail:G.U('tail'),wk:G.U('wk'),tw:G.U('tw'),t:G.U('t'),tip:G.U('tip'),dpr:G.U('dpr')};
  let blank=true;
  return {
    draw(s){ G.fit(streamSize.w,streamSize.h);
      gl.uniform2f(u.res,CW,VH); gl.uniform1f(u.lip,s.lip); gl.uniform1f(u.head,s.head); gl.uniform1f(u.tail,s.tail);
      gl.uniform1f(u.wk,s.wk); gl.uniform1f(u.tw,TW); gl.uniform1f(u.t,s.t); gl.uniform1f(u.tip,s.tip); gl.uniform1f(u.dpr,DPR);
      G.draw(); blank=false; },
    clear(){ if(!blank){ G.fit(streamSize.w,streamSize.h); G.clear(); blank=true; } }
  };
}

// ---------- 1 · the wok and the pour ----------
// Fractions of the wok photo (../img/wok-empty.webp, 2000×972): the pivot (its left side), the lip the oil runs over,
// the middle of the oil.
const WOK_AR=972/2000, PIV={x:.14,y:.52}, LIP={x:.1,y:.484}, OILC={x:.51,y:.505}, TILT=-28;
// the ribbon starts a little above and inside the tilted lip, so the oil rolls over the iron instead of starting at its edge
const STREAM_UP=14, STREAM_IN=7;
let WOK={left:0,top:0,w:1,h:1}, VH=innerHeight, VW=innerWidth, DXF=0, TW=200, CW=240, DPR=1, SW=1, SH=1, SPW=360, PIN2TOP=1, RANGE=1;
let pS=0, heat=.3, contactSounded=false, layerShown=true, headK='';
function rotPt(fx,fy,rad){
  const px=WOK.left+PIV.x*WOK.w, py=WOK.top+PIV.y*WOK.h, x=WOK.left+fx*WOK.w-px, y=WOK.top+fy*WOK.h-py, c=Math.cos(rad), s=Math.sin(rad);
  return [px+x*c-y*s, py+x*s+y*c];
}
function layoutHero(){
  VW=innerWidth; VH=innerHeight;
  const H=hero.clientHeight||VH, W=VW;
  // big, right of the words and running a little off the right edge, its base on the warm glow
  const w=Math.min(H*.98,W*.58), h=w*WOK_AR;
  WOK={left:W-w*.9,top:H-h-H*.07,w,h};
  Object.assign(wokEl.style,{left:WOK.left+'px',top:WOK.top+'px',width:w+'px',height:h+'px'});
  // fully tipped, the lip should be over the middle of the screen (the middle of the six piles)
  DXF=W/2-rotPt(LIP.x,LIP.y,TILT*Math.PI/180)[0];
  SW=Math.min(w*1.05,W*.75); SH=Math.min(h*1.7,H*.95);
  Object.assign(steamCv.style,{width:SW+'px',height:SH+'px'}); steamSize={w:Math.max(1,Math.round(SW*.5)),h:Math.max(1,Math.round(SH*.5))};
  DPR=Math.min(devicePixelRatio||1,1.5); TW=w*.27; CW=Math.ceil(TW*1.25);
  Object.assign(streamCv.style,{width:CW+'px',height:VH+'px'}); streamSize={w:Math.round(CW*DPR),h:Math.round(VH*DPR)};
  const ci=streamCss.querySelector('img'); ci.style.width=TW+'px'; ci.style.left=((CW-TW)/2)+'px'; streamCss.style.width=CW+'px';
  SPW=clamp(w*.46,280,480); splashEl.style.width=SPW+'px';
  PIN2TOP=pin2.offsetTop; RANGE=PIN2TOP+VH*.15;
}
// draws the pour for the eased progress p; returns true while the layer is on screen (steam and oil keep moving)
function pourFrame(now,y){
  if(reduce){
    // no tilt, no pour: the wok simply belongs to the hero
    const on=y<PIN2TOP; if(on!==layerShown){ layerShown=on; layer.style.visibility=on?'':'hidden'; }
    if(on) wokEl.style.transform=`translate3d(0,${-y}px,0)`;
    return false;
  }
  const p=pS, on=p<.999;
  if(on!==layerShown){ layerShown=on; layer.style.visibility=on?'':'hidden'; layer.classList.toggle('paused',!on); if(!on&&stream) stream.clear(); }
  // section 2's headline waits out the pour (the ribbon runs straight through it), then comes up crisp as the oil drains
  const hd=on?smooth(seg(p,.2,.3))*(1-smooth(seg(p,.72,.95))):0, hk=hd.toFixed(3);
  if(hk!==headK){ headK=hk; mHead.style.opacity=hd?(1-.88*hd).toFixed(3):''; mHead.style.transform=hd?`translateY(${(14*hd).toFixed(1)}px)`:''; }
  // the copy drifts up a touch and dims as the wok tips; the scroll cue goes
  const tp=smooth(seg(p,0,.38));
  heroCopy.style.translate=`0 ${(-VH*.06*tp).toFixed(1)}px`; heroCopy.style.opacity=(1-.3*seg(p,.12,.38)).toFixed(3);
  cue.style.opacity=(1-seg(p,0,.05)).toFixed(3);
  if(!on) return false;
  const tilt=TILT*io2(seg(p,0,.38))-TILT*.7*smooth(seg(p,.84,1)), rad=tilt*Math.PI/180;
  // a little lower at full tilt, so the right handle clears the top-right appbar instead of tucking behind it
  const drop=clamp(VH*.034,24,30)*io2(seg(p,0,.38))*(1-smooth(seg(p,.84,1)));
  const gx=DXF*tp, gy=-.7*p*RANGE-VH*.34*smooth(seg(p,.84,1))+drop;
  wokEl.style.transform=`translate3d(${gx.toFixed(1)}px,${gy.toFixed(1)}px,0) rotate(${tilt.toFixed(2)}deg)`;
  wokFire.style.opacity=(1-smooth(seg(p,.02,.2))).toFixed(3);   // lifted off the fire
  let [lx,ly]=rotPt(LIP.x,LIP.y,rad); lx+=gx; ly+=gy;
  const [ox,oy]=rotPt(OILC.x,OILC.y,rad);
  steamCv.style.transform=`translate3d(${(ox+gx-SW/2).toFixed(1)}px,${(oy+gy-SH*.92).toFixed(1)}px,0)`;
  heat=lerp(.3,1.25,smooth(seg(p,.05,.4)))*(1-.6*seg(p,.8,1));
  if(steam) steam(now/1000,heat);
  // the oil: falls from the lip once the wok is tipped far enough, lands on the piles as they come up
  const s2Top=Math.max(0,PIN2TOP-y), pFry=seg(p,.5,.92);
  const impY=s2Top+lerp(G.impTop||VH,G.impBot||VH,smooth(seg(pFry,0,.75)));
  const fall=Math.pow(seg(p,.22,.4),1.7)*VH*1.5, reach=ly+fall, contact=p>.22&&reach>=impY;
  const headY=Math.min(reach,impY), drain=seg(p,.86,.985), lip=ly-8-STREAM_UP, sxp=lx+STREAM_IN;
  const tail=lip+(headY-lip)*Math.pow(drain,1.25);
  const wk=(.5+.5*smooth(seg(p,.22,.31)))*(1-.4*smooth(seg(p,.8,.95)));
  const pouring=p>.22&&drain<1&&headY>tail+2;
  if(pouring){
    streamCv.style.transform=`translate3d(${(sxp-CW/2).toFixed(1)}px,0,0)`;
    const st={lip,head:headY,tail,wk,t:now/1000,tip:contact?0:1};
    if(stream) stream.draw(st);
    else{ streamCss.style.display='block'; streamCss.style.transform=`translate3d(${(sxp-CW/2).toFixed(1)}px,${tail.toFixed(1)}px,0)`;
      streamCss.style.height=Math.max(0,headY-tail)+'px'; streamCss.firstElementChild.style.top=(lip-tail)+'px'; }
  }else{ if(stream) stream.clear(); streamCss.style.display='none'; }
  // oil on the lip
  // (the warm meniscus sits right on the join, rolled along the tilted rim)
  lipEl.style.transform=`translate3d(${(sxp-3).toFixed(1)}px,${(ly+2).toFixed(1)}px,0) rotate(${(tilt*.55).toFixed(1)}deg)`;
  lipEl.style.opacity=(seg(p,.2,.3)*(1-drain)).toFixed(3);
  // the splash where it lands, fading in as the stream meets the piles and out as it drains
  const sk=contact?smooth(seg(reach-impY,0,90))*(1-smooth(seg(drain,.55,1))):0;
  splashEl.style.opacity=sk.toFixed(3);
  if(sk>0) splashEl.style.transform=`translate3d(${(sxp-SPW/2).toFixed(1)}px,${(impY-SPW*.5625*.74).toFixed(1)}px,0) scale(${(.8+.2*sk).toFixed(3)})`;
  if(contact&&!contactSounded){ contactSounded=true; sreeng(1); }
  if(p<.3) contactSounded=false;
  // the trust pill beside the stream, at the fold
  const tk=seg(p,.27,.34)*(1-seg(p,.66,.74));
  trustEl.style.opacity=tk.toFixed(3);
  if(tk>0){ const ty=clamp(s2Top-64,VH*.18,VH*.72); trustEl.style.transform=`translate3d(${(sxp+TW*.34+14).toFixed(1)}px,${ty.toFixed(1)}px,0) translateY(${((1-tk)*12).toFixed(1)}px)`; }
  return true;
}

// The "Tuang minyak" button: a slow, eased scroll right through the tilt, the pour and the fry. Any wheel, touch or
// key hands the scroll back.
let auto=null;
function autoPour(){
  if(reduce){ scrollTo({top:RANGE,behavior:'auto'}); return; }
  auto={t0:performance.now(),y0:scrollY,y1:RANGE+2,dur:4800}; kick();
}
function stepAuto(now){
  if(!auto) return;
  const k=clamp((now-auto.t0)/auto.dur,0,1), e=.5-.5*Math.cos(Math.PI*k);
  scrollTo({top:auto.y0+(auto.y1-auto.y0)*e,behavior:'instant'});
  if(k>=1) auto=null;
}
const cancelAuto=()=>{ auto=null; };
['wheel','touchstart','keydown'].forEach(ev=>addEventListener(ev,cancelAuto,{passive:true}));
addEventListener('pointerdown',e=>{ if(!e.target.closest('#ctaPour')) cancelAuto(); },{passive:true});

// ---------- 2 · the piles ----------
// Layout from ../wok.js (every pile as rows of overlapping pieces, standing on the stage's floor). Front pieces are
// mostly variant 1, which has a raw twin (img/raw-<kind>.webp, within 1 px of ../img/g/<kind>-1.webp); the raw
// photo sits exactly on the cooked one and is clipped away by the oil. Other pieces go from a pale raw-batter filter
// to full colour as the oil passes them.
const HEIGHTS=[9,8,6,5,4,3], SHORTER={mendoan:2};
function rowsFor(rows){ const base=Math.min(5,Math.ceil(rows/2)+1); return Array.from({length:rows},(_,row)=>Math.max(1,Math.round(base*(1-row/rows)+.4))); }
function rng(seed){ return()=>{ seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return((t^t>>>14)>>>0)/4294967296; }; }
const SEED=Math.floor(Math.random()*1e9);
let G={}, pileList=[], pieces=[];
function geometry(){
  const W=sec2.clientWidth, H=sec2.clientHeight;
  const u=clamp(Math.min(H/900,W/(KINDS.length*238*1.02)),.45,1.35);
  const SLOT=238*u, x0=(W-KINDS.length*SLOT)/2, SIZE=190*u, STEP_Y=62*u, FLOOR=H+5*u;
  const headBottom=mHead.offsetTop+mHead.offsetHeight;
  const maxRows=Math.max(3,Math.floor((FLOOR-SIZE*.62-headBottom-16*u)/STEP_Y)+1);
  return {W,H,u,SLOT,SIZE,STEP_X:100*u,STEP_Y,FLOOR,x0,maxRows,headBottom,fits:true};
}
function makePile(r,kind,k,cx,rows,main){
  const pile={kind,k,cx,main,pieces:[],f:-1,latch:0,anim:null,puffed:false};
  const counts=rowsFor(rows), topRow=counts.length-1;
  counts.forEach((cnt,row)=>{
    const layers=row<2?[['back',cnt-1],['front',cnt]]:[['front',cnt]];
    for(const [layer,count] of layers) for(let i=0;i<count;i++){
      const back=layer==='back', s=(back?.86:1)*(.92+r()*.16), w=G.SIZE*s;
      const x=cx+(i-(count-1)/2)*G.STEP_X+(r()-.5)*22*G.u-w/2, y=G.FLOOR-w*.62-row*G.STEP_Y-(back?28:0)*G.u+(r()-.5)*10*G.u;
      // front: variant 1 (raw twin stacked on it) except every third; the top of the pile always; back: variants 2/3
      const v=back?2+((i+row)%2):(row===topRow||(i+row+k+9)%3!==2)?1:2+((i+k+9)%2);
      pile.pieces.push({kind,k,pile,row,x,y,w,v,stacked:v===1,rot:(r()-.5)*50,z:100-row*10+(back?0:5),dim:back?.8:1});
    }
  });
  return pile;
}
function layoutPiles(){
  const r=rng(SEED), out=[]; let heights;
  do{ heights=[...HEIGHTS].sort(()=>r()-.5); }while(Math.abs(heights.indexOf(HEIGHTS[0])-heights.indexOf(HEIGHTS[1]))<2);
  KINDS.forEach((kind,k)=>out.push(makePile(r,kind,k,G.x0+G.SLOT/2+k*G.SLOT,Math.min(G.maxRows,Math.max(3,heights[k]-(SHORTER[kind]||0))),true)));
  // wide screens: more of the edge kinds past the edges, so there's never a gap
  const rf=rng(SEED+7), n=Math.ceil(G.x0/G.SLOT)+1, last=KINDS.length-1;
  for(let j=1;j<=n;j++){
    out.push(makePile(rf,KINDS[0],-j,G.x0+G.SLOT/2-j*G.SLOT,3+Math.floor(rf()*3),false));
    out.push(makePile(rf,KINDS[last],last+j,G.x0+G.SLOT/2+(last+j)*G.SLOT,3+Math.floor(rf()*3),false));
  }
  return out;
}
function build(){
  G=geometry();
  track.replaceChildren(); pieces=[]; track.style.setProperty('--u',G.u.toFixed(3));
  pileList=layoutPiles();
  const ix=G.W/2, maxD=Math.max(1,...pileList.filter(p=>p.main).map(p=>Math.abs(p.cx-ix)));
  let impTop=Infinity;
  for(const pile of pileList){
    pile.delay=Math.min(1,Math.abs(pile.cx-ix)/maxD);
    let top=Infinity, bot=-Infinity, l=Infinity, rr=-Infinity;
    for(const p of pile.pieces){
      const el=document.createElement('div'); el.className='p'; el.dataset.i=pieces.length;
      el.style.cssText=`left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px;width:${p.w.toFixed(1)}px;height:${p.w.toFixed(1)}px;z-index:${p.z}`;
      const rot=`rotate(${p.rot.toFixed(2)}deg)`;
      const ck=new Image(); ck.className='ck'; ck.src=gimg(p.kind,p.v); ck.alt=INFO[p.kind].name; ck.draggable=false; ck.decoding='async'; ck.style.transform=rot;
      el.appendChild(ck);
      if(p.stacked){ const rw=document.createElement('div'), ri=new Image(); rw.className='rw'; ri.src=rimg(p.kind); ri.alt=''; ri.draggable=false; ri.decoding='async'; ri.style.transform=rot;
        rw.appendChild(ri); el.appendChild(rw); p.rw=rw; }
      track.appendChild(el);
      Object.assign(p,{el,ck,ox:0,oy:0,vx:0,vy:0,hop:-1,hopK:'',moving:false,lc:null,lf:null});
      pieces.push(p);
      top=Math.min(top,p.y+p.w*.16); bot=Math.max(bot,p.y+p.w*.8); l=Math.min(l,p.x); rr=Math.max(rr,p.x+p.w);
      if(Math.abs(p.x+p.w/2-ix)<p.w*.42) impTop=Math.min(impTop,p.y+p.w*.24);
    }
    Object.assign(pile,{top,bot,l,r:rr});
    const sz=document.createElement('i'); sz.className='sz'; sz.style.left=l+'px'; sz.style.width=(rr-l)+'px'; track.appendChild(sz); pile.sz=sz;
    if(pile.main){
      const tg=document.createElement('button'), I=INFO[pile.kind]; tg.type='button'; tg.className='tag'; tg.dataset.kind=pile.kind;
      tg.style.left=pile.cx+'px'; tg.style.setProperty('--r',[-3.5,2.5,-2,3,-2.5,2][pile.k]+'deg');
      tg.setAttribute('aria-label',`Tambah 1 ${I.name} (${rp(I.price)}) ke kantong`);
      tg.innerHTML=`<b>${I.name}</b><span class="row"><span class="pr">${rp(I.price)}</span><em>${I.tag}</em></span>`;
      track.appendChild(tg); pile.tag=tg;
    }
    pile.f=-1;
  }
  G.ix=ix; G.impTop=isFinite(impTop)?impTop:G.FLOOR-G.SIZE*2; G.impBot=G.impTop+(G.FLOOR-G.impTop)*.42;
  fryUpdate(performance.now());
}

// ---------- the sizzle wipe ----------
// f: 0 raw .. 1 fried, per pile. The wipe line runs from the pile's top to its bottom; a stacked piece's raw photo
// is clipped off above the line (in the piece's unrotated box, so the line is level), others lose their raw filter
// as the line passes; a warm sheen peaks where the line is.
function rawFilter(rk,sh,dim){
  if(rk<.002&&sh<.002&&dim===1) return '';
  return `saturate(${(1-.68*rk).toFixed(3)}) brightness(${(dim*(1+.24*rk+sh)).toFixed(3)}) contrast(${(1-.16*rk).toFixed(3)}) sepia(${(.18*rk).toFixed(3)})`;
}
function applyFry(pile,f){
  if(reduce){   // no wipe: a plain cross-fade (only ever seen on "Ulangi goreng")
    const rk=1-f;
    for(const p of pile.pieces){
      if(p.stacked){ const o=rk.toFixed(2); if(o!==p.lc){ p.lc=o; p.rw.style.opacity=o; p.rw.style.visibility=rk>0?'':'hidden'; } }
      const fs=p.stacked?rawFilter(0,0,p.dim):rawFilter(rk,0,p.dim); if(fs!==p.lf){ p.lf=fs; p.ck.style.filter=fs; }
    }
    return;
  }
  const yw=lerp(pile.top-8,pile.bot+8,f);
  for(const p of pile.pieces){
    const loc=f>=1?1:f<=0?0:clamp((yw-(p.y+p.w*.14))/(p.w*.62),0,1), sh=Math.sin(Math.PI*loc)*.18;
    if(p.stacked){
      const c=f>=1?Math.ceil(p.w):f<=0?0:Math.round(clamp(yw-p.y,0,p.w));
      if(c!==p.lc){ p.lc=c; const gone=c>=p.w-.5;
        p.rw.style.visibility=gone?'hidden':''; p.rw.style.clipPath=c<=0||gone?'':`inset(${c}px 0 0 0)`; }
    }
    const fs=rawFilter(p.stacked?0:1-smooth(loc),sh,p.dim);
    if(fs!==p.lf){ p.lf=fs; p.ck.style.filter=fs; }
  }
  const so=f>0&&f<1?Math.sin(Math.PI*f):0;
  pile.sz.style.opacity=so.toFixed(3);
  if(so>0) pile.sz.style.transform=`translateY(${yw.toFixed(1)}px)`;
}
function animVal(pile,now){
  const a=pile.anim, t=now-a.t0;
  if(a.type==='snap'){ const k=clamp(t/a.dur,0,1); if(k>=1) a.done=true; return lerp(a.from,1,1-Math.pow(1-k,2)); }
  // replay: back to raw (a quick rewind), wait for the wave to reach this pile, then fry
  if(t<a.back) return a.from*(1-smooth(t/a.back));
  const k=clamp((t-a.back-a.wait)/a.dur,0,1); if(k>=1) a.done=true; return smooth(k);
}
function fryUpdate(now){
  let busy=false, wave=0, reach=0;
  const pFry=reduce?1:seg(pS,.5,.92);
  if(!reduce&&pS<.02) for(const pl of pileList) if(!pl.anim) pl.latch=0;   // back at the top: raw again, ready to pour
  for(const pl of pileList){
    const sf=reduce?1:clamp((pFry-.3*pl.delay)/.7,0,1);
    if(sf>=.98) pl.latch=1;
    let f;
    if(pl.anim){ f=animVal(pl,now); if(pl.anim.done){ pl.anim=null; pl.latch=1; f=1; } else busy=true; }
    else f=Math.max(sf,pl.latch);
    if(f!==pl.f){
      const prev=pl.f; pl.f=f; applyFry(pl,f);
      if(f>=.92&&!pl.puffed&&prev>=0){ pl.puffed=true; if(!reduce){ puff(pl); pop(pl,now); } if(pl.main&&pl!==lastSnap) sizzleTick(); }
      if(f<.05) pl.puffed=false;
    }
    if(pl.main){ wave=Math.max(wave,f>0&&f<1?Math.sin(Math.PI*f):0); if(f>.02) reach=Math.max(reach,pl.delay); }
  }
  if(!reduce){ fryGlow.style.opacity=(wave*.9).toFixed(3); fryGlow.style.transform=`scaleX(${(.25+.75*reach).toFixed(3)})`; }
  return busy;
}
let sizzleT=0, lastSnap=null;
function sizzleTick(){ const now=performance.now(); if(now-sizzleT<260) return; sizzleT=now; sreeng(.28); }
// a white puff of steam off a pile the moment it turns golden
function puff(pile){
  const n=3;
  for(let i=0;i<n;i++){
    const el=document.createElement('i'); el.className='puffx';
    el.style.left=(pile.cx+(i-1)*G.STEP_X*.7+(Math.random()-.5)*20)+'px'; el.style.top=(pile.top+20*G.u)+'px';
    track.appendChild(el);
    el.animate([{transform:'translateY(0) scale(.4)',opacity:0},{opacity:.85,offset:.25},{transform:`translateY(${-150*G.u}px) scale(1.7)`,opacity:0}],
      {duration:1300+Math.random()*400,delay:i*90,easing:'cubic-bezier(.2,.6,.3,1)',fill:'both'}).onfinish=()=>el.remove();
  }
}
// the pile settles once it's fried: a small, crisp hop through all its pieces
function pop(pile,now){ for(const p of pile.pieces){ p.hop=now+Math.random()*140; p.hopK='pop'; } kick(); }

// "Ulangi goreng ↺": every pile rewinds to raw, then the golden wave goes out from the middle again
function replay(){
  const now=performance.now();
  for(const pl of pileList) pl.anim={type:'replay',t0:now,from:Math.max(0,pl.f),back:reduce?1:300,wait:reduce?0:120+pl.delay*780,dur:reduce?600:640};
  setTimeout(()=>sreeng(1),reduce?0:400);
  if(!reduce) setTimeout(()=>{ const sp=new Image(); sp.className='rsplash'; sp.src='img/oil-splash.webp'; sp.alt='';
    sp.style.left=G.ix+'px'; sp.style.top=(G.impTop-340*G.u*.5625*.74)+'px'; track.appendChild(sp);
    sp.animate([{transform:'scale(.5)',opacity:0},{transform:'scale(1)',opacity:1,offset:.25},{transform:'scale(1.1)',opacity:0}],
      {duration:1100,easing:'ease-out',fill:'both'}).onfinish=()=>sp.remove(); },380);
  kick();
}
$('replayBtn').addEventListener('click',e=>{ e.stopPropagation(); replay(); });

// ---------- pile pieces: hop on tap, pop when fried, nudged out of the mouse's way (from ../wok.js) ----------
const mouse={x:-9999,y:-9999,in:false};
function physics(now){
  let busy=false; const R=150*G.u;
  for(const p of pieces){
    let tx=0,ty=0;
    if(fine&&!reduce&&mouse.in&&!zooming){ const dx=p.x+p.w/2-mouse.x, dy=p.y+p.w/2-mouse.y, d=Math.hypot(dx,dy);
      if(d<R&&d>0){ const k=(1-d/R)*38*G.u; tx=dx/d*k; ty=dy/d*k; } }
    if(!p.moving&&!tx&&!ty&&p.hop<0) continue;
    p.vx=(p.vx+(tx-p.ox)*.18)*.72; p.vy=(p.vy+(ty-p.oy)*.18)*.72; p.ox+=p.vx; p.oy+=p.vy;
    let hy=0,hr=0,sc=1;
    if(p.hop>0){
      if(now>=p.hop){
        const tap=p.hopK==='tap', dur=tap?380:460, k=(now-p.hop)/dur, b=Math.sin(Math.PI*k);
        if(k<1&&!reduce){ hy=-b*(tap?10:14)*G.u; hr=b*(tap?6:3); if(tap) sc=1+b*.1; } else p.hop=-1;
      }
    }
    busy=true;
    if(p.hop<0&&!tx&&!ty&&Math.abs(p.ox)+Math.abs(p.oy)+Math.abs(p.vx)+Math.abs(p.vy)<.05){
      p.ox=p.oy=p.vx=p.vy=0; p.moving=false; p.el.style.transform=''; continue; }
    p.moving=true;
    p.el.style.transform=`translate(${p.ox.toFixed(2)}px,${(p.oy+hy).toFixed(2)}px) rotate(${hr.toFixed(2)}deg)${sc!==1?` scale(${sc.toFixed(3)})`:''}`;
  }
  return busy;
}
let hotTag=null;
function setHot(kind){
  const tg=kind?pileList.find(q=>q.main&&q.kind===kind)?.tag:null;
  if(tg===hotTag) return; if(hotTag) hotTag.classList.remove('hot'); hotTag=tg||null; if(hotTag) hotTag.classList.add('hot');
}
sec2.addEventListener('pointermove',e=>{
  const b=sec2.getBoundingClientRect(); mouse.x=e.clientX-b.left; mouse.y=e.clientY-b.top; mouse.in=true;
  if(e.pointerType==='mouse'&&!zooming){ const el=e.target.closest&&e.target.closest('.p'); setHot(el?pieces[+el.dataset.i].kind:null); }
  if(fine) kick();
});
sec2.addEventListener('pointerleave',()=>{ mouse.in=false; setHot(null); kick(); });
// a piece (or its price card): into the bag. Still raw? It fries on the spot first, so ordering never waits.
function pick(pile,p){
  const now=performance.now();
  if(pile.f<.95&&!pile.anim){ pile.anim={type:'snap',t0:now,dur:reduce?1:380,from:Math.max(0,pile.f)}; lastSnap=pile; sreeng(.7); }
  p.hop=now; p.hopK='tap'; kriuk();
  flyToBag(p.ck.getBoundingClientRect(),p.ck.src,p.rot,0,()=>add(p.kind,1));
  kick();
}
track.addEventListener('click',e=>{
  if(zooming) return;
  const tg=e.target.closest('.tag');
  if(tg){ const pl=pileList.find(q=>q.main&&q.kind===tg.dataset.kind); if(!pl) return;
    const top=pl.pieces.filter(q=>q.stacked).sort((a,b)=>a.y-b.y)[0]||pl.pieces[0]; pick(pl,top); e.stopPropagation(); return; }
  const el=e.target.closest('.p'); if(!el) return;
  const p=pieces[+el.dataset.i]; if(p){ pick(p.pile,p); e.stopPropagation(); }
});

// ---------- 2 → 3 · the rombong (ported from ../wok.js; tighter: zoom 1.55 screens, hold 0.25) ----------
const scene=$('scene'), view=$('view'), cartEl=$('cart'), groundEl=$('cartGround'), cartBack=$('cartBack');
const s3bg=$('s3bg'), s3mask=$('s3mask'), s3inner=$('s3inner'), s3g=$('s3g'), gH=s3g.querySelector('.g-h');
const s3layers=[...s3bg.querySelectorAll('[data-d]')].map(el=>({el,d:+el.dataset.d})), anchor3=$('lokasi');
const ART={w:600,h:916,gx:60,gy:214.83,gw:480,gh:360.6,bodyR:591,wheelR:76,ground:912,handle:95};
let B={W:0}, zS=0, zLast=-1, sLast=-1, zooming=false;
function bLayout(){
  const W=stage2.clientWidth, H=stage2.clientHeight, wide=W>=900&&W/H>=1.1, top=96, bot=40, avail=H-top-bot;
  const k=Math.min(wide?W/3/ART.w:(W-40)/ART.w,avail/ART.h), ay=top+(avail-ART.h*k)/2;
  const xS=wide?W-Math.max(W/6,ART.w*k/2+32)-ART.handle*k:W/2, xE=-(ART.w/2+ART.handle+40)*k-20;
  B={W,H,k,gw:ART.gw*k,gh:ART.gh*k,cx:xE,cy:ay+(ART.gy+ART.gh/2)*k,cu:240*k,travel:xS-xE,zoomPx:H*1.55,holdPx:H*.25,wide,pileH:null,over:0};
  groundEl.style.top=(ay+ART.ground*k)+'px';
  Object.assign(cartBack.style,{width:B.gw+'px',height:B.gh+'px'});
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
    const mid=G.x0+KINDS.length*G.SLOT/2, sx=-kq*(mid-W/2)*q;
    piles.style.transformOrigin='50% 100%';
    piles.style.transform=`translate(${sx}px,${-cY}px) scale(${kq})`;
  }else piles.style.transform='';
}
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
function setZoom(on){
  if(on===zooming) return; zooming=on;
  view.classList.toggle('zooming',on); scene.classList.toggle('still',!on); setHot(null);
  if(!on){ piles.style.transform=''; mHead.style.translate=''; sec2.style.clipPath=''; }
}
function rombong(zp,s){
  const z=reduce?(zp>.3?1:0):io3(clamp(zp/.55,0,1));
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
let raf=0, lastNow=0, lastR2=-1;
function kick(){ if(!raf) raf=requestAnimationFrame(frame); }
function frame(now){
  raf=0;
  const dt=Math.min(50,now-(lastNow||now)); lastNow=now;
  stepAuto(now);
  const y=scrollY; let busy=!!auto;
  // the pour, eased towards the scroll position so a mouse wheel's steps don't jerk the wok
  const pt=clamp(y/RANGE,0,1);
  pS+=(pt-pS)*(reduce?1:1-Math.pow(.8,dt/16.7)); if(Math.abs(pt-pS)<.0004) pS=pt; else busy=true;
  if(pourFrame(now,y)) busy=true;
  if(fryUpdate(now)) busy=true;
  // section 2 comes up as a sheet with rounded top corners, square once it's held
  const r2=Math.round(clamp((PIN2TOP-y)/160,0,1)*36);
  if(r2!==lastR2){ lastR2=r2; stage2.style.borderRadius=r2?`${r2}px ${r2}px 0 0`:''; }
  if(B.W){
    const s=y-pin2.offsetTop, zt=clamp((s-B.holdPx)/B.zoomPx,0,1);
    zS+=(zt-zS)*(reduce?1:1-Math.pow(.78,dt/16.7)); if(Math.abs(zt-zS)<.0003) zS=zt; else busy=true;
    if(zS!==zLast||(zS>=1&&B.over&&s!==sLast)){ zLast=zS; sLast=s; rombong(zS,s); }
  }
  if(physics(now)) busy=true;
  if(busy) kick();
}
addEventListener('scroll',kick,{passive:true});

// ---------- bag + drawer ----------
const bag={};
let budget=0, pickup='now', cabe='banyak';
const BUDGETS=[[0,'Bebas'],[10000,'Rp10.000'],[15000,'Rp15.000'],[20000,'Rp20.000']];
const PICKUPS=[['now','Langsung (+10 mnt)'],['30','+30 menit'],['17','Jam 17.00'],['19','Jam 19.00']];
const CABES=[['banyak','Cabe banyak'],['sedang','Sedang'],['tidak','Nggak usah']];
const count=()=>Object.values(bag).reduce((a,b)=>a+b,0), total=()=>Object.entries(bag).reduce((a,[k,n])=>a+n*INFO[k].price,0);
const lc=k=>INFO[k].name.toLowerCase();
function pickupText(){
  const d=new Date();
  if(pickup==='now'){ d.setMinutes(d.getMinutes()+10); return `langsung, sekitar 10 menit lagi (±${hhmm(d)})`; }
  if(pickup==='30'){ d.setMinutes(d.getMinutes()+30); return `30 menit lagi (±${hhmm(d)})`; }
  return `jam ${pickup}.00`;
}
function waText(){
  const lines=KINDS.filter(k=>bag[k]).map(k=>`• ${bag[k]}× ${INFO[k].name} — ${rp(bag[k]*INFO[k].price)}`);
  const cb={banyak:'yang banyak ya 🌶️',sedang:'secukupnya aja',tidak:'nggak usah, makasih'}[cabe];
  return `Halo Gorengan! 👋 Mau pesan ya:\n\n${lines.join('\n')}\n\nTotal: ${rp(total())} (${count()} biji)\nAmbil: ${pickupText()}\nCabe rawit: ${cb}\n\nMakasih! 🙏`;
}
const waLink=()=>count()?`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(waText())}`:`https://wa.me/${WA_NUMBER}`;
// a friendly line under the budget bar: what's left fits exactly, it's spot on, or it's over
function fitText(rem){
  const order=[...KINDS].sort((a,b)=>(bag[b]?1:0)-(bag[a]?1:0));
  for(const k of order){ const pr=INFO[k].price; if(rem%pr===0&&rem/pr<=8) return `${rem/pr} ${lc(k)}`; }
  for(const a of order) for(const b of order){ if(a===b) continue;
    for(let na=1;na<=3;na++){ const left=rem-na*INFO[a].price; if(left>0&&left%INFO[b].price===0&&left/INFO[b].price<=3) return `${na} ${lc(a)} + ${left/INFO[b].price} ${lc(b)}`; } }
  return '';
}
function nudge(T){
  if(!budget) return {cls:'',txt:'Pilih uang jajan, nanti kami bantu hitung sisanya.'};
  if(T===budget) return {cls:'ok',txt:'Pas banget sesuai uang jajan! ✓'};
  if(T>budget){ const over=T-budget, k=KINDS.filter(q=>bag[q]&&INFO[q].price>=over).sort((a,b)=>INFO[a].price-INFO[b].price)[0];
    return {cls:'over',txt:`Lewat ${rp(over)} dari uang jajan${k?` — kurangi 1 ${lc(k)}?`:'.'}`}; }
  const rem=budget-T, fit=fitText(rem);
  if(!T) return {cls:'',txt:`${rp(budget)} pas buat ${fitText(budget)||'5 bakwan'} — atau campur sesukamu.`};
  if(fit) return {cls:'',txt:`Sisa ${rp(rem)} — pas buat ${fit} lagi!`};
  return {cls:'',txt:`Sisa ${rp(rem)} — simpan buat besok 😉`};
}
const pills=(list,cur,attr)=>list.map(([v,l])=>`<button type="button" class="chip" data-${attr}="${v}" aria-pressed="${String(v)===String(cur)}">${l}</button>`).join('');
const WA_SVG=document.querySelector('#bagWa svg').outerHTML;
function renderBag(){
  const n=count(), T=total();
  $('bagN').textContent=n; bagEl.classList.toggle('empty',!n);
  const pl=PICKUPS.find(q=>q[0]===pickup)[1];
  $('bagSum').innerHTML=n?`${n} gorengan · ${rp(T)}<small>${budget?`Uang jajan ${rp(budget)}`:`Ambil: ${pl.toLowerCase()}`}</small>`:`Kantong kosong<small>Lihat daftar harga</small>`;
  bagMain.setAttribute('aria-label',n?`Kantong: ${n} gorengan, ${rp(T)}`:'Buka kantong dan daftar harga');
  $('bagWa').href=waLink();
  // the drawer
  const focusKey=document.activeElement&&sheet.contains(document.activeElement)?document.activeElement.dataset.fk:null;
  const nd=nudge(T), pct=budget?Math.min(100,T/budget*100):0;
  let i=0;
  sheet.innerHTML=`<h3 style="--i:${i++}">Kantong kamu</h3>
    <div class="items" style="--i:${i++}">${n?KINDS.filter(k=>bag[k]).map(k=>`
      <div class="row"><img src="${gimg(k)}" alt=""><div class="nm">${INFO[k].name}<small>${rp(INFO[k].price)} / biji · ${rp(bag[k]*INFO[k].price)}</small></div>
      <div class="qty"><button type="button" data-k="${k}" data-d="-1" data-fk="m${k}" aria-label="Kurangi ${INFO[k].name}">−</button>${bag[k]}<button type="button" data-k="${k}" data-d="1" data-fk="p${k}" aria-label="Tambah ${INFO[k].name}">+</button></div></div>`).join('')
      :`<p class="empty-msg">Kantongnya masih kosong. Klik gorengan di gunungan, atau tambah langsung dari daftar harga di bawah.</p>`}</div>
    <section class="blk" style="--i:${i++}"><div class="lbl">Uang jajan${budget?`<small>${rp(T)} / ${rp(budget)}</small>`:''}</div>
      <div class="chips">${pills(BUDGETS,budget,'budget').replace(/data-budget="(\d+)"/g,'data-budget="$1" data-fk="b$1"')}</div>
      ${budget?`<div class="bar${T>budget?' over':T===budget?' full':''}"><i style="width:${pct.toFixed(1)}%"></i></div>
      <div class="used"><span>Terpakai ${rp(T)} dari ${rp(budget)}</span><span>${T<=budget?`sisa ${rp(budget-T)}`:`lewat ${rp(T-budget)}`}</span></div>`:''}
      <p class="nudge ${nd.cls}">${nd.txt}</p></section>
    <section class="blk" style="--i:${i++}"><div class="lbl">Daftar harga<small>tap + buat tambah</small></div>
      <div class="qgrid">${KINDS.map(k=>`<button type="button" class="q" data-k="${k}" data-d="1" data-quick="1" data-fk="q${k}" aria-label="Tambah 1 ${INFO[k].name}, ${rp(INFO[k].price)}">
        <img src="${gimg(k)}" alt="">${bag[k]?`<em>${bag[k]}</em>`:''}<span>${INFO[k].name}<small>${rp(INFO[k].price)}</small></span><b>+</b></button>`).join('')}</div></section>
    <section class="blk" style="--i:${i++}"><div class="lbl">Ambil jam berapa?</div><div class="chips">${pills(PICKUPS,pickup,'pickup')}</div></section>
    <section class="blk" style="--i:${i++}"><div class="lbl">Gratis cabe rawit</div><div class="chips">${pills(CABES,cabe,'cabe')}</div></section>
    <div class="bfoot" style="--i:${i++}"><div class="tot"><span>Total</span><span>${rp(T)}${n?` <small>· ${n} biji</small>`:''}</span></div>
      <a class="btn send${n?'':' off'}" href="${waLink()}" target="_blank" rel="noopener"${n?'':' aria-disabled="true" tabindex="-1"'}>${WA_SVG}${n?'Kirim pesanan lewat WhatsApp':'Pilih gorengan dulu'}</a>
      <p class="note">Pesanannya langsung jadi pesan WhatsApp lengkap dengan jam ambil dan cabe rawit, tinggal kirim.</p></div>`;
  if(focusKey){ const f=sheet.querySelector(`[data-fk="${focusKey}"]`); if(f) f.focus({preventScroll:true}); }
}
function add(kind,d){
  bag[kind]=Math.max(0,(bag[kind]||0)+d); if(!bag[kind]) delete bag[kind];
  if(d>0){ rustle(); bagEl.classList.remove('bump'); void bagEl.offsetWidth; bagEl.classList.add('bump'); }
  renderBag();
}
function setSheet(open){
  sheet.classList.toggle('open',open); bagMain.setAttribute('aria-expanded',open);
  if(open) setMenu(false);
}
sheet.addEventListener('click',e=>{
  e.stopPropagation();   // the drawer is re-drawn on every change: the clicked button is gone before the page's click runs
  const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.k){
    if(b.dataset.quick){ kriuk(); const img=b.querySelector('img'); flyToBag(img.getBoundingClientRect(),img.src,0,0,()=>add(b.dataset.k,1)); }
    else add(b.dataset.k,+b.dataset.d);
  }
  else if(b.dataset.budget!=null){ budget=+b.dataset.budget; renderBag(); }
  else if(b.dataset.pickup){ pickup=b.dataset.pickup; renderBag(); }
  else if(b.dataset.cabe){ cabe=b.dataset.cabe; renderBag(); }
});
bagMain.addEventListener('click',e=>{ e.stopPropagation(); setSheet(!sheet.classList.contains('open')); });
$('bagWa').addEventListener('click',e=>{ e.stopPropagation(); $('bagWa').href=waLink(); });
document.addEventListener('click',e=>{ if(!e.target.closest('#sheet,#bag')) setSheet(false); });

// fly a photo from a spot on screen into the bag, in an arc; onLand when it's in
function flyToBag(from,src,rot,delay,onLand){
  const to=bagIco.getBoundingClientRect(), s=Math.max(30,Math.min(from.width,240));
  if(reduce){ setTimeout(onLand,delay); return; }
  const f=new Image(); f.src=src; f.alt=''; f.className='flyer'; f.style.width=s+'px'; document.body.appendChild(f);
  const x0=from.left+from.width/2-s/2, y0=from.top+from.height/2-s/2, x1=to.left+to.width/2-s/2, y1=to.top+to.height/2-s/2;
  const lift=Math.max(10,Math.min(y0,y1)-160);
  const a=f.animate([
    {transform:`translate(${x0}px,${y0}px) rotate(${rot}deg) scale(1)`},
    {transform:`translate(${(x0+x1)/2}px,${lift}px) rotate(${rot+200}deg) scale(.8)`,offset:.45},
    {transform:`translate(${x1}px,${y1}px) rotate(${rot+380}deg) scale(${(24/s).toFixed(3)})`}
  ],{duration:700,delay,easing:'cubic-bezier(.4,0,.6,1)',fill:'backwards'});
  a.onfinish=()=>{ f.remove(); onLand(); };
}

// ---------- 4 · struk tetangga ----------
const slipsEl=$('slips');
function slipHTML(s,i){
  const T=s.items.reduce((a,[k,n])=>a+n*INFO[k].price,0), N=s.items.reduce((a,[,n])=>a+n,0);
  return `<div class="slip-w reveal" style="--rot:${[-1.4,1.1,-.6,1.5,-1.2,.8][i]}deg;--d:${(i%3)*110}ms"><article class="slip">
    <span class="tape" aria-hidden="true"></span>
    <header class="sl-top"><span class="brand">gorengan<b>.</b></span><span>No. ${s.no} · ${s.time}</span></header>
    <div class="sl-who"><b>${s.who}</b><span>${s.ctx}</span></div>
    <span class="stamp">${s.stamp}</span>
    <ul class="sl-items">${s.items.map(([k,n])=>`<li><img src="${gimg(k)}" alt=""><span class="q">${n}×</span><span class="nm">${INFO[k].name}</span><span class="pr">${rp(n*INFO[k].price)}</span></li>`).join('')}</ul>
    <div class="sl-sum"><span>Total · ${N} biji</span><b>${rp(T)}</b></div>
    <div class="tear" aria-hidden="true"></div>
    <blockquote>“${s.quote}”</blockquote>
    <button class="same" type="button" data-i="${i}" aria-label="Pesan samaan dengan ${s.who}: ${s.items.map(([k,n])=>`${n} ${INFO[k].name}`).join(', ')}, ${rp(T)}">Pesan samaan <span>→</span></button>
  </article></div>`;
}
function renderSlips(){
  slipsEl.innerHTML=[SLIPS.slice(0,3),SLIPS.slice(3)].map((row,ri)=>
    `<div class="rail-row"><div class="rail" aria-hidden="true"><i></i><i></i></div><div class="slips">${row.map((s,j)=>slipHTML(s,ri*3+j)).join('')}</div></div>`).join('');
}
slipsEl.addEventListener('click',e=>{
  const b=e.target.closest('.same'); if(!b||b.classList.contains('done')) return;
  const s=SLIPS[+b.dataset.i], imgs=[...b.closest('.slip').querySelectorAll('.sl-items img')];
  kriuk();
  let d=0;
  s.items.forEach(([k,n],j)=>{ const r=imgs[j].getBoundingClientRect();
    for(let m=0;m<n;m++){ flyToBag(r,imgs[j].src,(Math.random()-.5)*40,d,()=>add(k,1)); d+=reduce?0:70; } });
  b.classList.add('done'); b.textContent='Masuk kantong! ✓';
  setTimeout(()=>{ b.classList.remove('done'); b.innerHTML='Pesan samaan <span>→</span>'; },1900);
});

// ---------- ticker, reveals, open/closed ----------
$('run').innerHTML=WORDS.map(w=>`<span>${w}<img src="../img/chili-1.webp" alt=""></span>`).join('').repeat(8);
const io=new IntersectionObserver(es=>es.forEach(x=>{ if(x.isIntersecting){ const t=x.target; t.classList.add('in'); io.unobserve(t);
  if(t.classList.contains('slip-w')) setTimeout(()=>t.style.setProperty('--d','0s'),1300); } }),{threshold:.15});
function watchReveals(){ document.querySelectorAll('.reveal:not(.in)').forEach(el=>{ if(reduce){ el.classList.add('in'); el.style.setProperty('--d','0s'); } else io.observe(el); }); }
// placeholder hours: Mon–Fri 15–21, Sat–Sun 14–22
function openState(d=new Date()){
  const wk=d.getDay()===0||d.getDay()===6, o=wk?14:15, c=wk?22:21, h=d.getHours()+d.getMinutes()/60;
  if(h>=o&&h<c) return {open:true,text:`Buka · sampai ${c}.00`,close:c};
  const tomorrow=new Date(d); tomorrow.setDate(d.getDate()+(h>=c?1:0)); const tw=tomorrow.getDay()===0||tomorrow.getDay()===6;
  return {open:false,text:`Tutup · buka lagi ${h>=c?'besok ':''}${tw?14:15}.00`,next:`${h>=c?'besok ':''}${tw?14:15}.00`};
}
function paintState(){
  const st=openState(), d=new Date();
  for(const el of [$('statusB'),$('navStatus'),$('panelStatus')]){ el.innerHTML=`<i></i>${st.text}`; el.classList.toggle('closed',!st.open); }
  // the hero's freshness line: a batch comes out of the oil every ten minutes or so
  const mins=d.getHours()*60+d.getMinutes(), batch=['bakwan','tempe mendoan','tahu isi','pisang goreng','cireng','risoles'][Math.floor(mins/10)%6];
  $('freshTxt').textContent=st.open?`Buka sampai ${st.close}.00 · ${batch} baru diangkat ${2+mins%9} mnt lalu`:`Tutup · buka lagi ${st.next} · minyak baru tiap sore`;
  $('fresh').classList.toggle('closed',!st.open);
}

// ---------- app bar menu, CTAs ----------
const menuBtn=$('menuBtn');
function setMenu(open){
  document.body.classList.toggle('menu-open',open); menuBtn.setAttribute('aria-expanded',open); menuBtn.querySelector('.t').textContent=open?'Tutup':'Menu';
  if(open) setSheet(false);
}
menuBtn.addEventListener('click',e=>{ e.stopPropagation(); setMenu(!document.body.classList.contains('menu-open')); });
document.querySelectorAll('#menuPanel a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
$('menuWa').addEventListener('click',e=>{ e.preventDefault(); window.open(waLink(),'_blank','noopener'); });
addEventListener('keydown',e=>{ if(e.key==='Escape'){ setMenu(false); setSheet(false); } });
document.addEventListener('click',e=>{ if(!e.target.closest('#menuPanel,#menuBtn')) setMenu(false); });
// "Pesan sekarang", "Pilih gorengan", menu → section 2: to the end of the pour, the piles fried and held on screen
const toMenu=e=>{ e.preventDefault(); scrollTo({top:RANGE+2,behavior:reduce?'auto':'smooth'}); };
[$('ctaOrder'),$('footCta'),$('menuPilih')].forEach(a=>a.addEventListener('click',toMenu));
$('ctaPour').addEventListener('click',e=>{ e.preventDefault(); autoPour(); });

// ---------- resize ----------
let rt=0, lastW=innerWidth, lastH=innerHeight;
addEventListener('resize',()=>{ clearTimeout(rt); rt=setTimeout(()=>{
  if(innerWidth===lastW&&Math.abs(innerHeight-lastH)<60) return;
  lastW=innerWidth; lastH=innerHeight;
  setZoom(false); layoutHero(); build(); bLayout(); pS=clamp(scrollY/RANGE,0,1); kick();
},150); });

// ---------- start ----------
const load=src=>new Promise(res=>{ const i=new Image(); i.onload=()=>res(i); i.onerror=()=>res(null); i.src=src; });
(async()=>{
  paintState(); setInterval(paintState,30000);
  renderSlips(); renderBag(); watchReveals();
  layoutHero(); build(); bLayout();
  pS=clamp(scrollY/RANGE,0,1); kick();
  const [, streamImg]=await Promise.race([
    Promise.all([load('../img/wok-empty.webp'),load('img/oil-pour-stream.webp'),document.fonts.ready]),
    new Promise(r=>setTimeout(()=>r([null,null]),4000))]);
  // the fonts change section 2's heading height: lay the piles out again
  layoutHero(); build(); bLayout();
  if(!reduce){
    try{ steam=makeSteam(); }catch(err){ steam=null; }
    try{ stream=streamImg?makeStream(streamImg):null; }catch(err){ stream=null; }
    if(!stream) streamCv.style.display='none';
  }
  head.classList.add('in'); hero.classList.add('ready');
  kick();
})();
})();
