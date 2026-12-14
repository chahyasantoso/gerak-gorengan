// Proto C · Wok Orbit — Agrumea Farm monumental orbit × Poco a Poco street-food craft
'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rp = n => 'Rp' + n.toLocaleString('id-ID');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (window.self !== window.top) document.documentElement.classList.add('in-compare');

  // ---------- Brand & Menu Data ----------
  const WA_NUMBER = '';
  const ITEMS = [
    {
      kind: 'bakwan',
      name: 'Bakwan Sayur',
      short: 'Bakwan',
      price: 2000,
      badge: 'KRIUK',
      desc: 'Kol, wortel & pinggiran kriuk',
      accent: '#F64926',
      fg: '#FFE56E'
    },
    {
      kind: 'tahu-isi',
      name: 'Tahu Isi',
      short: 'Tahu Isi',
      price: 2000,
      badge: 'PENUH SAYUR',
      desc: 'Tahu pong penuh toge & wortel',
      accent: '#2FB27C',
      fg: '#FFF7F5'
    },
    {
      kind: 'mendoan',
      name: 'Tempe Mendoan',
      short: 'Mendoan',
      price: 2000,
      badge: 'LEMBUT',
      desc: 'Tipis, lembut & harum daun bawang',
      accent: '#FFE56E',
      fg: '#491212'
    },
    {
      kind: 'pisang-goreng',
      name: 'Pisang Goreng',
      short: 'Pisang',
      price: 2500,
      badge: 'MANIS RENYAH',
      desc: 'Kipas manis, kulit renyah keemasan',
      accent: '#F64926',
      fg: '#FFE56E'
    },
    {
      kind: 'cireng',
      name: 'Cireng',
      short: 'Cireng',
      price: 1500,
      badge: 'KENYAL',
      desc: 'Garing di luar, kenyal di dalam',
      accent: '#3080C4',
      fg: '#FFE56E'
    },
    {
      kind: 'risoles',
      name: 'Risoles Ragout',
      short: 'Risoles',
      price: 3000,
      badge: 'LUMER',
      desc: 'Kulit panir renyah, isian lumer',
      accent: '#491212',
      fg: '#FFE56E'
    }
  ];
  const ITEM_BY_KIND = Object.fromEntries(ITEMS.map(it => [it.kind, it]));
  const N = ITEMS.length;
  const gimg = (kind, v = 1) => `../img/g/${kind}-${v}.webp`;

  // Smooth 10-point scalloped starburst SVG path (directly inspired by brand palette seal)
  function scallopPath(points = 10, rOuter = 47, rInner = 37.5, cx = 50, cy = 50) {
    const total = points * 2;
    const pts = [];
    for (let i = 0; i < total; i++) {
      const ang = (i / total) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? rOuter : rInner;
      pts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]);
    }
    let d = '';
    for (let i = 0; i < total; i++) {
      const p0 = pts[(i - 1 + total) % total];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % total];
      const m1x = (p0[0] + p1[0]) / 2, m1y = (p0[1] + p1[1]) / 2;
      const m2x = (p1[0] + p2[0]) / 2, m2y = (p1[1] + p2[1]) / 2;
      if (i === 0) d += `M ${m1x.toFixed(2)} ${m1y.toFixed(2)} `;
      d += `Q ${p1[0].toFixed(2)} ${p1[1].toFixed(2)} ${m2x.toFixed(2)} ${m2y.toFixed(2)} `;
    }
    return d + 'Z';
  }
  const SEAL_D = scallopPath(10, 47.5, 37.8);

  // ---------- Synthesized Web Audio SFX ----------
  const sfx = (() => {
    let ctx = null, master = null, noiseBuf = null, muted = false;
    function ensure() {
      if (muted) return false;
      if (!ctx) {
        try {
          ctx = new (window.AudioContext || window.webkitAudioContext)();
          master = ctx.createGain();
          master.gain.value = 0.72;
          master.connect(ctx.destination);
        } catch (e) {
          ctx = null;
          return false;
        }
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    function getNoise() {
      if (noiseBuf) return noiseBuf;
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      return noiseBuf;
    }
    function burst(t, dur, freq, q, gain, type = 'bandpass', attack = 0.004) {
      const src = ctx.createBufferSource();
      const flt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      src.buffer = getNoise();
      flt.type = type;
      flt.frequency.setValueAtTime(freq, t);
      flt.Q.value = q;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(flt); flt.connect(g); g.connect(master);
      src.start(t, Math.random() * 0.5);
      src.stop(t + dur + 0.04);
      return flt;
    }
    function tone(t, f0, f1, dur, gain, type = 'sine') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, t);
      osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g); g.connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    }
    return {
      isMuted: () => muted,
      toggle() {
        muted = !muted;
        if (!muted) this.tick();
        return muted;
      },
      // Soft woody tick when rotating the orbit wheel
      tick() {
        if (!ensure()) return;
        const t = ctx.currentTime + 0.003;
        tone(t, 440, 290, 0.045, 0.07, 'triangle');
      },
      // Launch whoosh when clicking an orbiting gorengan
      launch() {
        if (!ensure()) return;
        const t = ctx.currentTime + 0.003;
        tone(t, 380, 175, 0.14, 0.08, 'sine');
      },
      // Warm oil plop + crisp energetic "sreeng!" sizzle on oil impact
      plunge() {
        if (!ensure()) return;
        const t = ctx.currentTime + 0.005;
        // Liquid plop bubble pitch-up
        tone(t, 165, 340, 0.09, 0.15, 'sine');
        tone(t + 0.02, 230, 95, 0.16, 0.11, 'triangle');
        // Low splash thump
        const lp = burst(t, 0.24, 1400, 0.8, 0.22, 'lowpass', 0.005);
        lp.frequency.exponentialRampToValueAtTime(320, t + 0.22);
        // Bright crisp "sreeng!" oil sizzle + crackles
        burst(t + 0.035, 0.88, 5400, 0.65, 0.085, 'bandpass', 0.04);
        for (let i = 0; i < 8; i++) {
          burst(t + 0.06 + Math.random() * 0.62, 0.014, 2800 + Math.random() * 4400, 2.2, 0.09);
        }
      },
      // Crisp pop when lifting/removing a piece from the wok
      popOut() {
        if (!ensure()) return;
        const t = ctx.currentTime + 0.004;
        tone(t, 280, 560, 0.085, 0.11, 'sine');
        burst(t + 0.01, 0.08, 3600, 1.4, 0.05);
      },
      // Authentic warm draining oil sizzle + delicate metallic strainer lift shimmer
      serokLift() {
        if (!ensure()) return;
        const t = ctx.currentTime + 0.01;
        // Soft metallic wire-mesh strainer dip & lift harmonics
        tone(t + 0.22, 1180, 1420, 0.26, 0.032, 'sine');
        tone(t + 0.34, 1760, 1620, 0.34, 0.024, 'triangle');
        // Warm oil drain & rising steam whisper
        const drain = burst(t + 0.36, 1.12, 4200, 0.75, 0.068, 'bandpass', 0.14);
        drain.frequency.exponentialRampToValueAtTime(6400, t + 1.38);
        // Delicate dripping oil crackles as the mound rises above the wok rim
        for (let i = 0; i < 10; i++) {
          burst(t + 0.48 + i * 0.085 + Math.random() * 0.04, 0.016, 3000 + Math.random() * 3800, 2.4, 0.052);
        }
      },
      // Soft reverse dip cue when lowering back into the top-down wok
      serokLower() {
        if (!ensure()) return;
        const t = ctx.currentTime + 0.006;
        tone(t, 420, 195, 0.22, 0.065, 'sine');
        const sw = burst(t + 0.04, 0.42, 3200, 0.9, 0.048, 'lowpass', 0.04);
        sw.frequency.exponentialRampToValueAtTime(900, t + 0.42);
      }
    };
  })();

  // ---------- DOM Elements ----------
  const stage = $('stage');
  const statusPill = $('statusPill');
  const soundBtn = $('soundBtn');
  const wordmark = $('wordmark');
  const menuBtn = $('menuBtn');
  const basketBtn = $('basketBtn');
  const basketBadge = $('basketBadge');

  const indexPill = $('indexPill');
  const itemTitle = $('itemTitle');
  const itemDesc = $('itemDesc');

  const wokStage = $('wokStage');
  const oilWell = $('oilWell');
  const oilCanvas = $('oilFx');
  const oilCtx = oilCanvas.getContext('2d');
  const wokBatch = $('wokBatch');

  const orbitTrack = $('orbitTrack');
  const prevBtn = $('prevBtn');
  const nextBtn = $('nextBtn');
  const dotNav = $('dotNav');
  const dropLayer = $('dropLayer');

  const batchBar = $('batchBar');
  const batchCountText = $('batchCountText');
  const batchTotalText = $('batchTotalText');
  const resetBatchBtn = $('resetBatchBtn');
  const openSheetBtn = $('openSheetBtn');

  const scrim = $('scrim');
  const sheet = $('sheet');
  const sheetClose = $('sheetClose');
  const sheetList = $('sheetList');
  const budgetChips = $('budgetChips');
  const budgetNote = $('budgetNote');
  const budgetTrack = $('budgetTrack');
  const budgetFill = $('budgetFill');
  const pickupChips = $('pickupChips');
  const chiliToggle = $('chiliToggle');
  const sheetQtyNote = $('sheetQtyNote');
  const sheetTotal = $('sheetTotal');
  const waSendBtn = $('waSendBtn');

  const serokStage = $('serokStage');
  const serokCanvas = $('serokCanvas');
  const serokCtx = serokCanvas.getContext('2d');
  const serokHud = $('serokHud');
  const serokReplayBtn = $('serokReplayBtn');
  const serokProgressFill = $('serokProgressFill');

  const menuOverlay = $('menuOverlay');
  const menuClose = $('menuClose');
  const menuList = $('menuList');
  const menuStatus = $('menuStatus');
  const menuWaBtn = $('menuWaBtn');

  // ---------- State ----------
  let pos = 0;
  let targetPos = 0;
  let activeIdx = 0;

  let fryIdSeq = 1;
  const fryPieces = []; // Live pieces visibly bobbing inside the top-down wok
  const ripples = [];   // Expanding concentric golden ripples on oilFx
  const droplets = [];  // Radial golden oil splash droplets on oilFx
  const steams = [];    // Expanding translucent white steam rings on oilFx
  const bubbles = [];   // Tiny rising sizzle micro-bubbles around frying pieces
  const activeDrops = []; // Pieces currently plummeting from orbit -> wok

  let budget = 0;
  let pickupTime = 'Sekarang';
  let withChili = true;
  let sheetOpen = false;
  let menuOpen = false;
  let variantCursor = 0;

  // Helpers
  const modN = x => ((x % N) + N) % N;
  function wrapDiff(i, p) {
    let d = (i - p) % N;
    if (d > N / 2) d -= N;
    if (d < -N / 2) d += N;
    return d;
  }

  // ---------- Build Orbit Items & Dot Nav & Yellow Menu Sheet ----------
  const orbitEls = ITEMS.map((it, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'orbit-item';
    btn.dataset.idx = idx;
    btn.dataset.kind = it.kind;
    btn.setAttribute('aria-label', `${it.name}, ${rp(it.price)} — klik untuk cemplungkan ke wajan`);
    btn.innerHTML = `
      <div class="orbit-body">
        <img class="orbit-img" src="${gimg(it.kind, 1)}" alt="${it.name}" draggable="false">
        <div class="star-seal" style="color:${it.fg}">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path d="${SEAL_D}" fill="${it.accent}"/>
          </svg>
          <span class="seal-copy">
            <strong>${rp(it.price)}</strong>
            <small>per biji</small>
          </span>
        </div>
        <span class="orbit-flank-tag">${it.short} · ${rp(it.price)}</span>
      </div>`;
    orbitTrack.appendChild(btn);
    return {
      idx,
      item: it,
      el: btn,
      seal: btn.querySelector('.star-seal'),
      img: btn.querySelector('.orbit-img')
    };
  });

  const dotBtns = ITEMS.map((it, idx) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'dot-btn';
    b.textContent = String(idx + 1);
    b.title = `${it.name} (${rp(it.price)})`;
    b.style.setProperty('--dot-bg', it.accent);
    b.style.setProperty('--dot-fg', it.fg);
    b.addEventListener('click', () => goToIndex(idx));
    dotNav.appendChild(b);
    return b;
  });

  function buildMenuSheet() {
    menuList.innerHTML = ITEMS.map(it => `
      <div class="ys-row">
        <img src="${gimg(it.kind, 1)}" alt="" draggable="false">
        <div class="ys-name">
          <strong>${it.name}</strong>
          <small>${it.desc}</small>
        </div>
        <span class="ys-price">${rp(it.price)}</span>
        <button type="button" class="ys-add" data-add="${it.kind}">+1 ke Wajan</button>
      </div>
    `).join('');
  }
  buildMenuSheet();

  // ---------- Active Header & Dot Nav Sync ----------
  function syncActiveHeader(idx, force = false) {
    if (!force && idx === activeIdx) return;
    activeIdx = idx;
    const it = ITEMS[idx];
    const num = String(idx + 1).padStart(2, '0');
    indexPill.textContent = `${num} / 0${N} · ${it.badge}`;
    indexPill.style.background = it.accent;
    indexPill.style.color = it.fg;
    itemTitle.textContent = it.name.toUpperCase();
    itemDesc.textContent = it.desc;

    dotBtns.forEach((b, i) => b.setAttribute('aria-current', i === idx ? 'true' : 'false'));
  }
  syncActiveHeader(0, true);

  function goToIndex(idx) {
    const d = wrapDiff(idx, targetPos);
    targetPos += d;
    sfx.tick();
  }
  function stepOrbit(dir) {
    targetPos = Math.round(targetPos) + dir;
    sfx.tick();
  }

  // ---------- Open/Closed Store Status ----------
  function openState(now = new Date()) {
    const wk = now.getDay() === 0 || now.getDay() === 6;
    const openH = wk ? 14 : 15;
    const closeH = wk ? 22 : 21;
    const h = now.getHours() + now.getMinutes() / 60;
    if (h >= openH && h < closeH) {
      return { open: true, text: `Buka · sampai ${closeH}.00` };
    }
    const tmrw = new Date(now);
    tmrw.setDate(now.getDate() + (h >= closeH ? 1 : 0));
    const tw = tmrw.getDay() === 0 || tmrw.getDay() === 6;
    return { open: false, text: `Tutup · buka lagi ${h >= closeH ? 'besok ' : ''}${tw ? 14 : 15}.00` };
  }
  function paintStoreStatus() {
    const st = openState();
    statusPill.querySelector('span').textContent = st.text;
    statusPill.classList.toggle('closed', !st.open);
    menuStatus.innerHTML = `<i></i>${st.text}`;
    menuStatus.classList.toggle('closed', !st.open);
  }
  paintStoreStatus();
  setInterval(paintStoreStatus, 60000);

  // ---------- Oil Well Geometry & Visible Target Bounds ----------
  let oilW = 500, oilH = 500, oilDpr = 1;
  function sizeOilCanvas() {
    const r = oilWell.getBoundingClientRect();
    oilW = Math.max(100, r.width);
    oilH = Math.max(100, r.height);
    oilDpr = Math.min(2, window.devicePixelRatio || 1);
    oilCanvas.width = Math.round(oilW * oilDpr);
    oilCanvas.height = Math.round(oilH * oilDpr);
    oilCtx.setTransform(oilDpr, 0, 0, oilDpr, 0, 0);

    // Proportional frying piece size (~22.8% of oil diameter -> ~110px at 1440x900)
    const piecePx = clamp(Math.round(oilW * 0.228), 88, 122);
    wokBatch.style.setProperty('--fry-sz', `${piecePx}px`);
  }

  // Normalized Y limit so frying pieces NEVER drift below the visible viewport or behind compare.html's pill
  function getVisibleNormYMax() {
    const r = oilWell.getBoundingClientRect();
    const cy = r.top + r.height / 2;
    const rad = r.height / 2;
    // Keep pieces safely above bottom-center compare pill (~78px clearance from bottom)
    const safeBottomPx = window.innerHeight - 86;
    const normMax = (safeBottomPx - cy) / Math.max(1, rad);
    return clamp(normMax, -0.1, 0.56);
  }

  function pickOpenOilSpot() {
    const yMax = getVisibleNormYMax();
    const yMin = -0.68;
    let best = { nx: (Math.random() - 0.5) * 0.5, ny: lerp(yMin, yMax, 0.45), score: -1 };
    const candidates = 28;
    for (let i = 0; i < candidates; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.sqrt(Math.random()) * 0.72;
      const nx = Math.cos(ang) * rad;
      let ny = Math.sin(ang) * rad;
      if (ny > yMax - 0.08) ny = lerp(yMin + 0.06, yMax - 0.08, Math.random());
      if (ny < yMin) ny = yMin + Math.random() * 0.14;
      // Ensure strictly inside circular radius <= 0.72
      const dist0 = Math.hypot(nx, ny);
      let cx = nx, cy = ny;
      if (dist0 > 0.71) {
        cx = (nx / dist0) * 0.71;
        cy = (ny / dist0) * 0.71;
      }
      let minDist = 2.0;
      for (const fp of fryPieces) {
        if (fp.removing) continue;
        const d = Math.hypot(cx - fp.nx, cy - fp.ny);
        if (d < minDist) minDist = d;
      }
      // Also space away from pieces currently mid-flight
      for (const dr of activeDrops) {
        const d = Math.hypot(cx - dr.nx, cy - dr.ny);
        if (d < minDist) minDist = d;
      }
      // Gently prefer center-upper visual zone when wok is empty
      const centerBonus = fryPieces.length === 0 ? (0.35 - Math.hypot(cx, cy + 0.22) * 0.35) : 0;
      const score = minDist + centerBonus;
      if (score > best.score) best = { nx: cx, ny: cy, score };
    }
    return { nx: best.nx, ny: best.ny };
  }

  // ---------- Spawn Oil Impact FX ----------
  function triggerSplash(nx, ny, strong = true) {
    const x = (nx * 0.5 + 0.5) * oilW;
    const y = (ny * 0.5 + 0.5) * oilH;
    const now = performance.now();

    // 3 staggered concentric golden ripple rings
    const ringCount = strong ? 3 : 2;
    for (let i = 0; i < ringCount; i++) {
      ripples.push({
        x, y,
        t0: now + i * 95,
        dur: strong ? 1150 + i * 160 : 750 + i * 120,
        r0: strong ? 18 : 14,
        r1: (strong ? 0.36 : 0.22) * oilW + i * 24,
        alpha: strong ? 0.88 - i * 0.18 : 0.55 - i * 0.15
      });
    }

    // Radial golden oil splash droplets
    if (strong) {
      const dropCount = 14;
      for (let i = 0; i < dropCount; i++) {
        const ang = (i / dropCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const spd = 85 + Math.random() * 145;
        droplets.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 2.5 + Math.random() * 4.2,
          t0: now,
          dur: 420 + Math.random() * 240
        });
      }
      // Rising translucent white steam ring expanding toward camera
      steams.push({
        x, y,
        t0: now,
        dur: 980,
        r0: 16,
        r1: 0.24 * oilW
      });
    }
  }

  // ---------- Live Wok Frying Batch Management ----------
  function addFryPiece(kind, nx, ny, variant = null, animateIn = true) {
    const it = ITEM_BY_KIND[kind];
    if (!it) return null;
    const v = variant || ((variantCursor++ % 3) + 1);
    const id = fryIdSeq++;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fry-piece';
    btn.dataset.id = id;
    btn.dataset.kind = kind;
    btn.setAttribute('aria-label', `${it.name} di wajan — klik untuk keluarkan`);
    btn.innerHTML = `<img src="${gimg(kind, v)}" alt="" draggable="false"><span class="pop-tag">× Keluarkan</span>`;
    wokBatch.appendChild(btn);

    const fp = {
      id,
      kind,
      variant: v,
      el: btn,
      nx,
      ny,
      vx: (Math.random() - 0.5) * 0.08,
      vy: (Math.random() - 0.5) * 0.08,
      rot: (Math.random() - 0.5) * 44,
      vrot: (Math.random() - 0.5) * 8,
      phase: Math.random() * Math.PI * 2,
      bornAt: performance.now(),
      animateIn,
      removing: false
    };
    fryPieces.push(fp);
    syncOrderUI(true);
    return fp;
  }

  function removeFryPiece(fp, withSound = true) {
    if (!fp || fp.removing) return;
    fp.removing = true;
    triggerSplash(fp.nx, fp.ny, false);
    if (withSound) sfx.popOut();

    const el = fp.el;
    el.style.pointerEvents = 'none';
    if (!reduce && el.animate) {
      const xPx = (fp.nx * 0.5 + 0.5) * oilW;
      const yPx = (fp.ny * 0.5 + 0.5) * oilH;
      el.animate([
        { transform: `translate3d(${xPx.toFixed(1)}px,${yPx.toFixed(1)}px,0) rotate(${fp.rot.toFixed(1)}deg) scale(1)`, opacity: 1 },
        { transform: `translate3d(${xPx.toFixed(1)}px,${(yPx - 46).toFixed(1)}px,0) rotate(${(fp.rot + 24).toFixed(1)}deg) scale(1.22)`, opacity: 0.9, offset: 0.45 },
        { transform: `translate3d(${xPx.toFixed(1)}px,${(yPx - 92).toFixed(1)}px,0) rotate(${(fp.rot + 48).toFixed(1)}deg) scale(0.4)`, opacity: 0 }
      ], { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }).onfinish = () => {
        el.remove();
        const idx = fryPieces.indexOf(fp);
        if (idx >= 0) fryPieces.splice(idx, 1);
      };
    } else {
      el.remove();
      const idx = fryPieces.indexOf(fp);
      if (idx >= 0) fryPieces.splice(idx, 1);
    }
    syncOrderUI(false);
  }

  function removeOneByKind(kind) {
    for (let i = fryPieces.length - 1; i >= 0; i--) {
      if (!fryPieces[i].removing && fryPieces[i].kind === kind) {
        removeFryPiece(fryPieces[i], true);
        return true;
      }
    }
    return false;
  }

  function clearWokBatch() {
    const live = fryPieces.filter(fp => !fp.removing);
    if (!live.length) return;
    sfx.popOut();
    live.forEach(fp => removeFryPiece(fp, false));
  }

  // Clicking a bobbing piece inside the top-down wok pops it back out!
  wokBatch.addEventListener('click', e => {
    const btn = e.target.closest('.fry-piece');
    if (!btn) return;
    e.stopPropagation();
    const id = Number(btn.dataset.id);
    const fp = fryPieces.find(p => p.id === id);
    if (fp) removeFryPiece(fp, true);
  });

  // ---------- Gravity Plunge From Orbit Slot -> Top-Down Wok ----------
  function launchDrop(kind, sourceImgEl = null) {
    const spot = pickOpenOilSpot();
    const variant = ((variantCursor++ % 3) + 1);
    const oilRect = oilWell.getBoundingClientRect();
    const targetX = oilRect.left + (spot.nx * 0.5 + 0.5) * oilRect.width;
    const targetY = oilRect.top + (spot.ny * 0.5 + 0.5) * oilRect.height;

    if (reduce || !sourceImgEl) {
      triggerSplash(spot.nx, spot.ny, true);
      sfx.plunge();
      addFryPiece(kind, spot.nx, spot.ny, variant, true);
      return;
    }

    sfx.launch();
    const fromRect = sourceImgEl.getBoundingClientRect();
    const startW = Math.max(140, fromRect.width);
    const startX = fromRect.left + fromRect.width / 2;
    const startY = fromRect.top + fromRect.height / 2;
    const piecePx = clamp(oilW * 0.228, 88, 122);
    const endScale = piecePx / startW;

    const shadowEl = document.createElement('div');
    shadowEl.className = 'drop-shadow';
    shadowEl.style.width = `${startW * 0.64}px`;
    shadowEl.style.height = `${startW * 0.64}px`;
    shadowEl.style.marginLeft = `${-startW * 0.32}px`;
    shadowEl.style.marginTop = `${-startW * 0.32}px`;

    const cloneEl = document.createElement('img');
    cloneEl.className = 'drop-clone';
    cloneEl.src = gimg(kind, variant);
    cloneEl.alt = '';
    cloneEl.style.width = `${startW}px`;
    cloneEl.style.height = `${startW}px`;
    cloneEl.style.marginLeft = `${-startW / 2}px`;
    cloneEl.style.marginTop = `${-startW / 2}px`;

    dropLayer.appendChild(shadowEl);
    dropLayer.appendChild(cloneEl);

    activeDrops.push({
      kind,
      variant,
      nx: spot.nx,
      ny: spot.ny,
      startX,
      startY,
      targetX,
      targetY,
      endScale,
      spin: (Math.random() < 0.5 ? -1 : 1) * (32 + Math.random() * 26),
      t0: performance.now(),
      dur: 560,
      cloneEl,
      shadowEl
    });
  }

  // ---------- Order Tally & Synced UI (Batch Bar, Top Basket, Drawer) ----------
  function getCounts() {
    const map = {};
    let totalQty = 0;
    let totalRp = 0;
    for (const fp of fryPieces) {
      if (fp.removing) continue;
      map[fp.kind] = (map[fp.kind] || 0) + 1;
      totalQty++;
      totalRp += ITEM_BY_KIND[fp.kind].price;
    }
    return { map, totalQty, totalRp };
  }

  function buildWhatsAppUrl() {
    const { map, totalQty, totalRp } = getCounts();
    if (!totalQty) {
      return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent('Halo Gorengan! Hari ini ada gorengan apa aja yang baru naik dari wajan?')}`;
    }
    const lines = ITEMS.filter(it => map[it.kind]).map(it => `- ${map[it.kind]} ${it.name} (${rp(map[it.kind] * it.price)})`);
    const chiliLine = withChili ? 'Cabe rawit hijau: Ya (gratis)' : 'Cabe rawit hijau: Tidak perlu';
    const msg = `Halo Gorengan! Saya mau angkat pesanan dari wajan:\n${lines.join('\n')}\n\nTotal: ${rp(totalRp)} (${totalQty} biji)\nDiambil: ${pickupTime}\n${chiliLine}`;
    return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
  }

  function syncOrderUI(withBump = false) {
    const { map, totalQty, totalRp } = getCounts();

    // Top-right vermilion basket badge
    basketBadge.textContent = String(totalQty);
    basketBadge.hidden = totalQty === 0;
    if (withBump && totalQty > 0) {
      basketBtn.classList.remove('bump');
      void basketBtn.offsetWidth;
      basketBtn.classList.add('bump');
      batchBar.classList.remove('pulse');
      void batchBar.offsetWidth;
      batchBar.classList.add('pulse');
    }

    // Bottom-right espresso batch bar
    batchBar.classList.toggle('empty', totalQty === 0);
    batchCountText.textContent = `${totalQty} di wajan`;
    batchTotalText.textContent = rp(totalRp);

    // Drawer contents
    if (!totalQty) {
      sheetList.innerHTML = `<div class="sheet-empty">Wajan masih kosong. Klik gorengan yang mengorbit untuk langsung cemplungkan ke minyak panas!</div>`;
    } else {
      sheetList.innerHTML = ITEMS.filter(it => map[it.kind]).map(it => {
        const q = map[it.kind];
        return `
          <div class="s-row">
            <img src="${gimg(it.kind, 1)}" alt="" draggable="false">
            <div class="s-info">
              <strong>${it.name}</strong>
              <small>${rp(it.price)} × ${q} = ${rp(q * it.price)}</small>
            </div>
            <div class="qty-ctrl">
              <button type="button" data-step="-1" data-kind="${it.kind}" aria-label="Kurangi ${it.name}">−</button>
              <span>${q}</span>
              <button type="button" data-step="1" data-kind="${it.kind}" aria-label="Tambah ${it.name}">+</button>
            </div>
          </div>`;
      }).join('');
    }

    sheetQtyNote.textContent = `(${totalQty} biji)`;
    sheetTotal.textContent = rp(totalRp);

    // Budget progress & playful nudge
    if (budget > 0) {
      budgetTrack.hidden = false;
      const pct = clamp((totalRp / budget) * 100, 0, 100);
      budgetFill.style.width = `${pct.toFixed(1)}%`;
      budgetFill.classList.toggle('over', totalRp > budget);
      budgetFill.classList.toggle('exact', totalRp === budget);
      const diff = budget - totalRp;
      if (diff > 0) {
        const more = Math.floor(diff / 2000);
        budgetNote.textContent = more > 0
          ? `Sisa ${rp(diff)} — muat ${more} gorengan lagi!`
          : `Sisa ${rp(diff)} lagi (pas buat 1 cireng!)`;
      } else if (diff === 0) {
        budgetNote.textContent = 'Pas banget sama uang jajan!';
      } else {
        budgetNote.textContent = `Lewat ${rp(-diff)} dari target — tetap gas?`;
      }
    } else {
      budgetTrack.hidden = true;
      budgetNote.textContent = totalQty ? 'Bebas pilih sepuasnya' : 'Atur target biar pas di kantong';
    }

    const waUrl = buildWhatsAppUrl();
    waSendBtn.href = waUrl;
    menuWaBtn.href = waUrl;
  }
  syncOrderUI(false);

  // ---------- Serok Lift 72-Frame Image-Scrub Engine ----------
  const SEROK_COUNT = 72;
  const SEROK_W = 1280;
  const SEROK_H = 720;
  const SEROK_BG = '#F9E6E2';
  // Measured wok geometry on Frame 1 (f001.webp) & live img/wok-topdown.webp for seamless handoff
  const SEROK_F001_WOK = { cx: 0.5, cy: 0.6354, w: 0.5234, h: 0.7264 };
  const LIVE_WOK_OPAQUE = { w: 0.8994, h: 0.7314 };

  const serokFrames = new Array(SEROK_COUNT).fill(null);
  let serokLoadedCount = 0;
  let serokPreloadStarted = false;

  // State machine: 'idle' | 'handoff' | 'lifting' | 'open' | 'lowering'
  let serokState = 'idle';
  let serokProgress = 0;
  let serokTarget = 0;
  let serokAnim = null;
  let serokReplayAnim = null;
  let serokHandoffTimer = 0;
  let serokFinishTimer = 0;
  let serokCanvasW = 1440;
  let serokCanvasH = 900;
  let serokDpr = 1;
  let sheetViaSerok = false;

  function serokFrameUrl(idx) {
    const n = String(clamp(idx, 0, SEROK_COUNT - 1) + 1).padStart(3, '0');
    return `serok-seq/frames/f${n}.webp`;
  }

  function loadSerokFrame(idx) {
    if (serokFrames[idx]) return Promise.resolve(serokFrames[idx]);
    return new Promise(resolve => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        serokFrames[idx] = img;
        serokLoadedCount++;
        resolve(img);
      };
      img.onerror = () => resolve(null);
      img.src = serokFrameUrl(idx);
    });
  }

  async function startSerokPreload() {
    if (serokPreloadStarted) return;
    serokPreloadStarted = true;
    // Prioritize start, end, and key milestone frames first so fast clicks look instant
    const priority = [0, SEROK_COUNT - 1, 35, 18, 53, 9, 26, 62];
    const seen = new Set(priority);
    const rest = [];
    for (let i = 0; i < SEROK_COUNT; i++) {
      if (!seen.has(i)) rest.push(i);
    }
    const order = [...priority, ...rest];
    const BATCH = 8;
    for (let i = 0; i < order.length; i += BATCH) {
      const slice = order.slice(i, i + BATCH);
      await Promise.all(slice.map(loadSerokFrame));
    }
  }

  function getBestLoadedFrame(targetIdx) {
    const idx = clamp(Math.round(targetIdx), 0, SEROK_COUNT - 1);
    if (serokFrames[idx]) return serokFrames[idx];
    for (let d = 1; d < SEROK_COUNT; d++) {
      if (idx - d >= 0 && serokFrames[idx - d]) return serokFrames[idx - d];
      if (idx + d < SEROK_COUNT && serokFrames[idx + d]) return serokFrames[idx + d];
    }
    return null;
  }

  function getSerokLayout() {
    const vw = serokCanvasW;
    const vh = serokCanvasH;
    const imgRatio = SEROK_W / SEROK_H;
    const vpRatio = vw / Math.max(1, vh);
    let drawW, drawH, dx, dy;
    if (vpRatio <= imgRatio) {
      // Desktop 16:10 (1440x900) & 3:2 (1200x800): fit width & bottom-anchor so Frame 0 wok rim never clips
      drawW = vw;
      drawH = vw / imgRatio;
      dx = 0;
      dy = vh - drawH;
    } else {
      // 16:9 (1920x1080) & ultrawide: fit height & left-anchor so serok wooden handle stays anchored to left edge
      drawH = vh;
      drawW = vh * imgRatio;
      dx = 0;
      dy = 0;
    }
    return { vw, vh, drawW, drawH, dx, dy };
  }

  function sizeSerokCanvas() {
    serokCanvasW = Math.max(320, window.innerWidth);
    serokCanvasH = Math.max(240, window.innerHeight);
    serokDpr = Math.min(2, window.devicePixelRatio || 1);
    serokCanvas.width = Math.round(serokCanvasW * serokDpr);
    serokCanvas.height = Math.round(serokCanvasH * serokDpr);
    serokCtx.setTransform(serokDpr, 0, 0, serokDpr, 0, 0);
    if (!serokStage.hidden) {
      drawSerokFrame(serokProgress);
    }
  }

  function drawSerokFrame(progress) {
    const p = clamp(progress, 0, 1);
    const frameIdx = Math.round(p * (SEROK_COUNT - 1));
    const img = getBestLoadedFrame(frameIdx);
    const { vw, vh, drawW, drawH, dx, dy } = getSerokLayout();

    serokCtx.fillStyle = SEROK_BG;
    serokCtx.fillRect(0, 0, vw, vh);

    if (img) {
      serokCtx.imageSmoothingEnabled = true;
      serokCtx.imageSmoothingQuality = 'high';
      serokCtx.drawImage(img, dx, dy, drawW, drawH);

      // Soft invisible edge feather wherever the 16:9 image meets the #F9E6E2 studio surround
      if (dy > 1) {
        const feather = Math.min(64, drawH * 0.09);
        const topGrad = serokCtx.createLinearGradient(0, dy, 0, dy + feather);
        topGrad.addColorStop(0, 'rgba(249, 230, 226, 1)');
        topGrad.addColorStop(0.35, 'rgba(249, 230, 226, 0.65)');
        topGrad.addColorStop(1, 'rgba(249, 230, 226, 0)');
        serokCtx.fillStyle = topGrad;
        serokCtx.fillRect(dx, dy - 1, drawW, feather + 2);
      }
      if (dx + drawW < vw - 1) {
        const rightX = dx + drawW;
        const feather = Math.min(84, drawW * 0.06);
        const rGrad = serokCtx.createLinearGradient(rightX - feather, 0, rightX, 0);
        rGrad.addColorStop(0, 'rgba(249, 230, 226, 0)');
        rGrad.addColorStop(0.65, 'rgba(249, 230, 226, 0.65)');
        rGrad.addColorStop(1, 'rgba(249, 230, 226, 1)');
        serokCtx.fillStyle = rGrad;
        serokCtx.fillRect(rightX - feather, dy, feather + 2, drawH);
      }
    }

    if (serokProgressFill) {
      serokProgressFill.style.transform = `scaleX(${clamp(p, 0.04, 1).toFixed(3)})`;
    }
  }

  function applyWokHandoffTransform(alignToFrame0) {
    wokStage.classList.add('handoff-glide');
    if (!alignToFrame0) {
      wokStage.style.transform = '';
      return;
    }
    const { drawW, drawH, dx, dy } = getSerokLayout();
    const baseSize = wokStage.offsetWidth || 828;
    const restCx = window.innerWidth * 0.5;
    const restCy = window.innerHeight * 0.885;
    const targetCx = dx + SEROK_F001_WOK.cx * drawW;
    const targetCy = dy + SEROK_F001_WOK.cy * drawH;
    const scaleX = (SEROK_F001_WOK.w * drawW) / (LIVE_WOK_OPAQUE.w * baseSize);
    const scaleY = (SEROK_F001_WOK.h * drawH) / (LIVE_WOK_OPAQUE.h * baseSize);
    const targetScale = clamp((scaleX + scaleY) * 0.5, 0.55, 1.35);
    const shiftX = targetCx - restCx;
    const shiftY = targetCy - restCy;
    wokStage.style.transform = `translate(calc(-50% + ${shiftX.toFixed(1)}px), calc(-50% + ${shiftY.toFixed(1)}px)) scale(${targetScale.toFixed(4)})`;
  }

  function easeSerokForward(u) {
    // Smooth cinematic ease-in-out with gentle rock-steady landing on Frame 72
    const c = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    const out = 1 - Math.pow(1 - u, 3);
    return lerp(c, out, 0.28);
  }

  function showSerokHud(show) {
    if (show) {
      serokHud.hidden = false;
      requestAnimationFrame(() => {
        if (serokState === 'open') serokHud.classList.add('open');
      });
    } else {
      serokHud.classList.remove('open');
      setTimeout(() => {
        if (serokState !== 'open') serokHud.hidden = true;
      }, 280);
    }
  }

  function showSheetPanel(open, clearBackdrop = false) {
    sheetOpen = open;
    if (open) {
      scrim.classList.toggle('serok-clear', clearBackdrop);
      scrim.hidden = false;
      sheet.hidden = false;
      requestAnimationFrame(() => {
        scrim.classList.add('open');
        sheet.classList.add('open');
      });
    } else {
      scrim.classList.remove('open');
      sheet.classList.remove('open');
      setTimeout(() => {
        if (!sheetOpen) {
          scrim.hidden = true;
          scrim.classList.remove('serok-clear');
          sheet.hidden = true;
        }
      }, 340);
    }
  }

  function openSerokCheckout() {
    const { totalQty } = getCounts();
    // If wok is empty, open checkout drawer directly without serok lift
    if (totalQty === 0) {
      sheetViaSerok = false;
      if (menuOpen) setMenu(false);
      showSheetPanel(true, false);
      return;
    }

    if (serokState === 'handoff' || serokState === 'lifting' || serokState === 'open') return;
    if (menuOpen) setMenu(false);

    clearTimeout(serokHandoffTimer);
    clearTimeout(serokFinishTimer);
    serokReplayAnim = null;
    sheetViaSerok = true;

    // Reduced motion: jump cleanly to settled Frame 72 alongside checkout drawer
    if (reduce) {
      document.body.classList.add('serok-active');
      serokState = 'open';
      serokProgress = 1;
      serokTarget = 1;
      serokStage.hidden = false;
      serokStage.classList.add('visible');
      Promise.resolve(serokFrames[SEROK_COUNT - 1] || loadSerokFrame(SEROK_COUNT - 1)).then(() => {
        drawSerokFrame(1);
      });
      drawSerokFrame(1);
      showSheetPanel(true, true);
      showSerokHud(true);
      return;
    }

    // If interrupting a reverse scrub, smoothly lift back up from current frame!
    if (serokState === 'lowering') {
      serokState = 'lifting';
      serokStage.hidden = false;
      serokStage.classList.add('visible');
      const rem = Math.max(0.25, 1 - serokProgress);
      serokAnim = {
        from: serokProgress,
        to: 1,
        t0: performance.now(),
        dur: Math.round(1600 * rem),
        drawerTriggered: false
      };
      sfx.serokLift();
      return;
    }

    // Phase 1: Handoff (0..220ms) — fade orbit controls & glide live wok to Frame 0 position
    serokState = 'handoff';
    serokProgress = 0;
    serokTarget = 0;
    document.body.classList.add('serok-active');
    applyWokHandoffTransform(true);

    // Ensure Frame 0 & Frame 71 are requested immediately if preload hasn't finished
    const readyGate = Promise.race([
      Promise.all([loadSerokFrame(0), loadSerokFrame(SEROK_COUNT - 1)]),
      new Promise(r => setTimeout(r, 380))
    ]);

    serokHandoffTimer = setTimeout(() => {
      if (serokState !== 'handoff') return;
      readyGate.then(() => {
        if (serokState !== 'handoff') return;
        serokState = 'lifting';
        serokStage.hidden = false;
        drawSerokFrame(0);
        requestAnimationFrame(() => {
          if (serokState === 'lifting') serokStage.classList.add('visible');
        });
        serokAnim = {
          from: 0,
          to: 1,
          t0: performance.now(),
          dur: 1600,
          drawerTriggered: false
        };
        sfx.serokLift();
      });
    }, 220);
  }

  function closeSerokCheckout(immediate = false) {
    clearTimeout(serokHandoffTimer);
    clearTimeout(serokFinishTimer);
    serokReplayAnim = null;

    if (!sheetViaSerok && serokState === 'idle') {
      showSheetPanel(false, false);
      return;
    }

    showSerokHud(false);
    showSheetPanel(false, true);

    if (immediate || reduce || serokState === 'handoff') {
      serokState = 'idle';
      serokAnim = null;
      serokProgress = 0;
      serokTarget = 0;
      sheetViaSerok = false;
      serokStage.classList.remove('visible');
      serokStage.hidden = true;
      document.body.classList.remove('serok-active');
      applyWokHandoffTransform(false);
      setTimeout(() => wokStage.classList.remove('handoff-glide'), 280);
      return;
    }

    if (serokState === 'lowering' || serokState === 'idle') return;

    // Silky reverse scrub from current frame back down to Frame 0 (~950ms)
    serokState = 'lowering';
    const startP = clamp(serokProgress, 0, 1);
    const dur = Math.round(clamp(950 * Math.max(0.32, startP), 280, 950));
    serokAnim = {
      from: startP,
      to: 0,
      t0: performance.now(),
      dur
    };
    sfx.serokLower();
  }

  function replaySerokLift() {
    if (serokState !== 'open') return;
    if (reduce) {
      drawSerokFrame(1);
      return;
    }
    serokProgress = 0;
    serokTarget = 1;
    drawSerokFrame(0);
    serokReplayAnim = {
      from: 0,
      to: 1,
      t0: performance.now(),
      dur: 1500
    };
    sfx.serokLift();
  }

  function stepSerok(now, dt) {
    if (serokState === 'lifting' && serokAnim) {
      const u = clamp((now - serokAnim.t0) / serokAnim.dur, 0, 1);
      const eased = easeSerokForward(u);
      serokProgress = lerp(serokAnim.from, serokAnim.to, eased);
      drawSerokFrame(serokProgress);

      // Begin sliding the Espresso-Burgundy drawer in at ~75% of forward scrub
      if (!serokAnim.drawerTriggered && serokProgress >= 0.74) {
        serokAnim.drawerTriggered = true;
        showSheetPanel(true, true);
      }

      if (u >= 1) {
        serokProgress = 1;
        serokTarget = 1;
        serokAnim = null;
        serokState = 'open';
        drawSerokFrame(1);
        showSerokHud(true);
      }
      return;
    }

    if (serokState === 'open') {
      if (serokReplayAnim) {
        const u = clamp((now - serokReplayAnim.t0) / serokReplayAnim.dur, 0, 1);
        serokProgress = lerp(serokReplayAnim.from, serokReplayAnim.to, easeSerokForward(u));
        drawSerokFrame(serokProgress);
        if (u >= 1) {
          serokProgress = 1;
          serokTarget = 1;
          serokReplayAnim = null;
        }
      } else if (Math.abs(serokTarget - serokProgress) > 0.0004) {
        const damp = reduce ? 1 : (1 - Math.pow(0.76, dt / 16.7));
        serokProgress += (serokTarget - serokProgress) * damp;
        if (Math.abs(serokTarget - serokProgress) < 0.0005) serokProgress = serokTarget;
        drawSerokFrame(serokProgress);
      }
      return;
    }

    if (serokState === 'lowering' && serokAnim) {
      const u = clamp((now - serokAnim.t0) / serokAnim.dur, 0, 1);
      const eased = 1 - Math.pow(1 - u, 2.5);
      serokProgress = lerp(serokAnim.from, 0, eased);
      drawSerokFrame(serokProgress);

      if (u >= 1) {
        serokProgress = 0;
        serokTarget = 0;
        serokAnim = null;
        drawSerokFrame(0);
        // Cross-fade serok stage out, revealing the aligned live top-down wok underneath
        serokStage.classList.remove('visible');
        serokFinishTimer = setTimeout(() => {
          if (serokState !== 'lowering') return;
          serokStage.hidden = true;
          document.body.classList.remove('serok-active');
          applyWokHandoffTransform(false);
          sheetViaSerok = false;
          serokState = 'idle';
          setTimeout(() => {
            if (serokState === 'idle') wokStage.classList.remove('handoff-glide');
          }, 280);
        }, 145);
      }
    }
  }

  // ---------- Drawer & Yellow Menu Overlay Controls ----------
  function setSheet(open) {
    if (open) {
      openSerokCheckout();
    } else {
      closeSerokCheckout(false);
    }
  }

  function setMenu(open) {
    menuOpen = open;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.textContent = open ? 'TUTUP' : 'MENU';
    if (open) {
      if (sheetOpen || serokState !== 'idle') closeSerokCheckout(true);
      menuOverlay.hidden = false;
      requestAnimationFrame(() => menuOverlay.classList.add('open'));
    } else {
      menuOverlay.classList.remove('open');
      setTimeout(() => {
        if (!menuOpen) menuOverlay.hidden = true;
      }, 280);
    }
  }

  // ---------- Event Listeners ----------
  soundBtn.addEventListener('click', () => {
    const isMuted = sfx.toggle();
    soundBtn.classList.toggle('muted', isMuted);
    soundBtn.setAttribute('aria-pressed', isMuted ? 'false' : 'true');
    soundBtn.setAttribute('aria-label', isMuted ? 'Suara dibisukan' : 'Suara gorengan aktif');
  });

  wordmark.addEventListener('click', e => {
    e.preventDefault();
    goToIndex(0);
  });

  menuBtn.addEventListener('click', () => setMenu(!menuOpen));
  menuClose.addEventListener('click', () => setMenu(false));
  menuOverlay.addEventListener('click', e => {
    if (e.target === menuOverlay) setMenu(false);
  });

  menuList.addEventListener('click', e => {
    const btn = e.target.closest('button[data-add]');
    if (!btn) return;
    const kind = btn.dataset.add;
    const spot = pickOpenOilSpot();
    triggerSplash(spot.nx, spot.ny, true);
    sfx.plunge();
    addFryPiece(kind, spot.nx, spot.ny, null, true);

    btn.classList.add('ok');
    btn.textContent = '✓ Masuk Wajan';
    clearTimeout(btn._t);
    btn._t = setTimeout(() => {
      btn.classList.remove('ok');
      btn.textContent = '+1 ke Wajan';
    }, 1100);
  });

  basketBtn.addEventListener('click', () => {
    if (sheetOpen || serokState === 'handoff' || serokState === 'lifting' || serokState === 'open') {
      closeSerokCheckout(false);
    } else {
      openSerokCheckout();
    }
  });
  openSheetBtn.addEventListener('click', () => openSerokCheckout());
  resetBatchBtn.addEventListener('click', clearWokBatch);
  sheetClose.addEventListener('click', () => closeSerokCheckout(false));
  scrim.addEventListener('click', () => closeSerokCheckout(false));
  serokReplayBtn.addEventListener('click', e => {
    e.stopPropagation();
    replaySerokLift();
  });

  // Interactive mouse-wheel scrubbing across all 72 frames while hovering left serok side
  function onSerokWheel(e) {
    if (serokState !== 'open') return;
    if (e.target && e.target.closest && e.target.closest('#sheet')) return;
    e.preventDefault();
    serokReplayAnim = null;
    const raw = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    // Scroll down dips toward oil (1 -> 0); scroll up lifts the serok back out (0 -> 1)
    serokTarget = clamp(serokTarget - clamp(raw, -160, 160) * 0.0014, 0, 1);
  }
  scrim.addEventListener('wheel', onSerokWheel, { passive: false });
  serokHud.addEventListener('wheel', onSerokWheel, { passive: false });

  sheetList.addEventListener('click', e => {
    const btn = e.target.closest('button[data-step]');
    if (!btn) return;
    const kind = btn.dataset.kind;
    const step = Number(btn.dataset.step);
    if (step > 0) {
      const spot = pickOpenOilSpot();
      triggerSplash(spot.nx, spot.ny, true);
      sfx.plunge();
      addFryPiece(kind, spot.nx, spot.ny, null, true);
    } else {
      removeOneByKind(kind);
    }
  });

  budgetChips.addEventListener('click', e => {
    const b = e.target.closest('button[data-budget]');
    if (!b) return;
    budget = Number(b.dataset.budget);
    budgetChips.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b));
    syncOrderUI(false);
  });

  pickupChips.addEventListener('click', e => {
    const b = e.target.closest('button[data-pickup]');
    if (!b) return;
    pickupTime = b.dataset.pickup;
    pickupChips.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b));
    syncOrderUI(false);
  });

  chiliToggle.addEventListener('change', () => {
    withChili = chiliToggle.checked;
    syncOrderUI(false);
  });

  prevBtn.addEventListener('click', () => stepOrbit(-1));
  nextBtn.addEventListener('click', () => stepOrbit(1));

  // Click any orbiting gorengan -> recoil + launch straight down into top-down wok!
  let suppressOrbitClick = false;
  orbitTrack.addEventListener('click', e => {
    if (suppressOrbitClick) {
      suppressOrbitClick = false;
      return;
    }
    const btn = e.target.closest('.orbit-item');
    if (!btn) return;
    const idx = Number(btn.dataset.idx);
    const kind = btn.dataset.kind;
    const slot = orbitEls[idx];

    // Tactile recoil bounce
    btn.classList.remove('recoil');
    void btn.offsetWidth;
    btn.classList.add('recoil');

    // If a flanking piece was clicked, also glide that variety to center!
    const dist = wrapDiff(idx, targetPos);
    if (Math.abs(dist) > 0.25) {
      targetPos += dist;
    }

    launchDrop(kind, slot.img);
  });

  // Smooth mouse-wheel orbit rotation + settle snap
  let wheelSnapTimer = 0;
  stage.addEventListener('wheel', e => {
    if (sheetOpen || menuOpen || serokState !== 'idle') return;
    e.preventDefault();
    const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const delta = clamp(raw, -140, 140) * 0.0052;
    targetPos += delta;
    clearTimeout(wheelSnapTimer);
    wheelSnapTimer = setTimeout(() => {
      targetPos = Math.round(targetPos);
    }, 170);
  }, { passive: false });

  // Pointer drag sideways across the stage to spin the orbit wheel
  let drag = null;
  stage.addEventListener('pointerdown', e => {
    if (sheetOpen || menuOpen || serokState !== 'idle' || e.button !== 0) return;
    if (e.target.closest('.fry-piece, .batch-bar, .corner-left, .orbit-nav, .topbar')) return;
    drag = { id: e.pointerId, x0: e.clientX, p0: targetPos, moved: false };
  });
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    if (!drag.moved && Math.abs(dx) > 7) {
      drag.moved = true;
      clearTimeout(wheelSnapTimer);
    }
    if (drag.moved) {
      targetPos = drag.p0 - dx / 250;
    }
  });
  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    if (drag.moved) {
      suppressOrbitClick = true;
      targetPos = Math.round(targetPos);
      setTimeout(() => { suppressOrbitClick = false; }, 60);
    }
    drag = null;
  }
  addEventListener('pointerup', endDrag);
  addEventListener('pointercancel', endDrag);

  // Keyboard shortcuts
  addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (menuOpen) setMenu(false);
      if (sheetOpen || serokState !== 'idle') closeSerokCheckout(false);
      return;
    }
    if (sheetOpen || menuOpen || serokState !== 'idle') return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepOrbit(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepOrbit(-1);
    } else if ((e.key === 'Enter' || e.key === ' ') && e.target === document.body) {
      e.preventDefault();
      const activeSlot = orbitEls[activeIdx];
      launchDrop(activeSlot.item.kind, activeSlot.img);
    }
  });

  // ---------- Main Animation Loop (Orbit + Drops + Live Oil FX + Batch Physics) ----------
  let lastT = performance.now();
  let bubbleAccum = 0;

  function renderOrbit(now, dt) {
    const damp = reduce ? 1 : (1 - Math.pow(0.905, dt / 16.7));
    pos += (targetPos - pos) * damp;
    if (Math.abs(targetPos - pos) < 0.0004) pos = targetPos;

    const nearest = modN(Math.round(pos));
    syncActiveHeader(nearest);

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const arcRx = clamp(vw * 0.395, 430, 650);
    const arcRy = clamp(vh * 0.21, 150, 230);

    for (const slot of orbitEls) {
      const d = wrapDiff(slot.idx, pos);
      const absD = Math.abs(d);
      const theta = d * 0.58;

      const x = Math.sin(theta) * arcRx;
      let y = (1 - Math.cos(theta)) * arcRy;

      // Gentle vertical float exclusively on the focused hero piece
      const focusWeight = clamp(1 - absD * 2.2, 0, 1);
      if (!reduce && focusWeight > 0) {
        y += Math.sin(now * 0.0022 + slot.idx) * 6.5 * focusWeight;
      }

      // Scale hierarchy: center 1.0, flanking ±1 ~0.72, outer ±2 ~0.48
      let scale;
      if (absD <= 1) scale = lerp(1.0, 0.72, absD);
      else if (absD <= 2) scale = lerp(0.72, 0.48, absD - 1);
      else scale = lerp(0.48, 0.32, clamp(absD - 2, 0, 1));

      const rot = d * 14.5;

      // Agrumea depth-of-field blur: center razor-sharp (0px), ±1 soft (1.8px), ±2 dreamy (4.4px)
      const blur = absD < 0.18 ? 0 : clamp((absD - 0.18) * 2.3, 0, 5.2);

      // Opacity fade around the back of the orbit so seamless wrap is invisible
      let alpha;
      if (absD <= 1) alpha = lerp(1.0, 0.92, absD);
      else if (absD <= 2) alpha = lerp(0.92, 0.62, absD - 1);
      else alpha = lerp(0.62, 0, clamp((absD - 2) / 0.65, 0, 1));

      const z = Math.round(30 - absD * 10);
      const isActive = absD < 0.34;

      slot.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${rot.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      slot.el.style.opacity = alpha.toFixed(3);
      slot.el.style.filter = blur > 0.08 ? `blur(${blur.toFixed(2)}px)` : 'none';
      slot.el.style.zIndex = String(z);
      slot.el.style.pointerEvents = alpha > 0.25 ? 'auto' : 'none';
      slot.el.classList.toggle('is-active', isActive);

      // Scalloped starburst price seal shows cleanly on active center hero
      const sealOp = clamp(1 - absD * 2.6, 0, 1);
      slot.seal.style.opacity = sealOp.toFixed(3);
      slot.seal.style.transform = `rotate(${(9 + d * 10).toFixed(1)}deg) scale(${lerp(0.72, 1, sealOp).toFixed(3)})`;
    }
  }

  function stepDrops(now) {
    for (let i = activeDrops.length - 1; i >= 0; i--) {
      const dr = activeDrops[i];
      const u = clamp((now - dr.t0) / dr.dur, 0, 1);

      // Phase 1 (0..0.15): anticipation micro-lift (-18px, scale 1.0 -> 1.07)
      // Phase 2 (0.15..1.0): perspective gravity fall straight into top-down wok!
      let x, y, sc, rot;
      if (u < 0.15) {
        const k = u / 0.15;
        const easeLift = 1 - Math.pow(1 - k, 2);
        x = dr.startX;
        y = dr.startY - 18 * easeLift;
        sc = lerp(1.0, 1.07, easeLift);
        rot = dr.spin * 0.08 * easeLift;
      } else {
        const k = (u - 0.15) / 0.85;
        const grav = Math.pow(k, 2.05);
        const horiz = 1 - Math.pow(1 - k, 2.2);
        x = lerp(dr.startX, dr.targetX, horiz);
        y = lerp(dr.startY - 18, dr.targetY, grav);
        sc = lerp(1.07, dr.endScale, Math.pow(k, 1.45));
        rot = dr.spin * (0.08 + 0.92 * k);
      }

      dr.cloneEl.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${rot.toFixed(1)}deg) scale(${sc.toFixed(3)})`;

      // Tightening shadow cast onto the oil surface directly below the falling gorengan
      const shK = clamp((u - 0.12) / 0.88, 0, 1);
      const shScale = lerp(0.9, dr.endScale * 1.15, shK);
      const shY = lerp(dr.targetY + 10, dr.targetY + 4, shK);
      dr.shadowEl.style.transform = `translate3d(${lerp(dr.startX, dr.targetX, shK).toFixed(1)}px,${shY.toFixed(1)}px,0) scale(${shScale.toFixed(3)})`;
      dr.shadowEl.style.opacity = (0.14 + 0.56 * shK).toFixed(3);

      if (u >= 1) {
        dr.cloneEl.remove();
        dr.shadowEl.remove();
        activeDrops.splice(i, 1);

        triggerSplash(dr.nx, dr.ny, true);
        sfx.plunge();
        addFryPiece(dr.kind, dr.nx, dr.ny, dr.variant, true);
      }
    }
  }

  function stepFryBatch(now, dt) {
    const dtSec = dt / 1000;
    const yMax = getVisibleNormYMax();
    const minSep = 0.34; // Circle-packing separation in normalized oil radius units

    for (let i = 0; i < fryPieces.length; i++) {
      const a = fryPieces[i];
      if (a.removing) continue;

      // Gentle circle-packing repulsion between live frying pieces
      for (let j = i + 1; j < fryPieces.length; j++) {
        const b = fryPieces[j];
        if (b.removing) continue;
        let dx = b.nx - a.nx;
        let dy = b.ny - a.ny;
        let dist = Math.hypot(dx, dy);
        if (dist < 0.001) { dx = 0.01; dy = 0; dist = 0.01; }
        if (dist < minSep) {
          const push = (minSep - dist) * 2.4 * dtSec;
          const ux = dx / dist, uy = dy / dist;
          a.vx -= ux * push; a.vy -= uy * push;
          b.vx += ux * push; b.vy += uy * push;
        }
      }

      // Soft convection swirl + viscous oil drag
      a.vx += Math.sin(now * 0.0011 + a.phase) * 0.025 * dtSec;
      a.vy += Math.cos(now * 0.0013 + a.phase * 1.4) * 0.02 * dtSec;
      const dragK = Math.pow(0.88, dt / 16.7);
      a.vx *= dragK;
      a.vy *= dragK;

      a.nx += a.vx * dtSec;
      a.ny += a.vy * dtSec;
      a.rot += a.vrot * dtSec * 0.4;

      // Keep inside visible upper oil zone & strictly within circular oil radius <= 0.72
      if (a.ny > yMax - 0.06) {
        a.ny = lerp(a.ny, yMax - 0.06, 0.12);
        a.vy -= 0.14 * dtSec;
      }
      if (a.ny < -0.70) {
        a.ny = -0.70;
        a.vy += 0.14 * dtSec;
      }
      const r = Math.hypot(a.nx, a.ny);
      if (r > 0.72) {
        a.nx = (a.nx / r) * 0.72;
        a.ny = (a.ny / r) * 0.72;
        a.vx *= -0.4;
        a.vy *= -0.4;
      }

      // Buoyant plunge-dip bounce right after landing (0.82 -> 1.07 -> 1.0)
      const age = (now - a.bornAt) / 1000;
      let sc = 1;
      if (a.animateIn && age < 0.42) {
        const k = age / 0.42;
        if (k < 0.35) sc = lerp(0.76, 1.09, k / 0.35);
        else sc = lerp(1.09, 1.0, (k - 0.35) / 0.65);
      } else if (!reduce) {
        sc = 1 + Math.sin(now * 0.0038 + a.phase) * 0.022;
      }

      const xPx = (a.nx * 0.5 + 0.5) * oilW;
      const yPx = (a.ny * 0.5 + 0.5) * oilH + (reduce ? 0 : Math.sin(now * 0.003 + a.phase) * 2.2);
      a.el.style.transform = `translate3d(${xPx.toFixed(1)}px,${yPx.toFixed(1)}px,0) rotate(${a.rot.toFixed(1)}deg) scale(${sc.toFixed(3)})`;
    }

    // Spawn delicate fizzing sizzle micro-bubbles around frying pieces
    if (!reduce) {
      bubbleAccum += dt;
      const liveCount = fryPieces.filter(p => !p.removing).length;
      const interval = liveCount > 0 ? clamp(160 / liveCount, 42, 140) : 260;
      if (bubbleAccum >= interval) {
        bubbleAccum = 0;
        if (liveCount > 0) {
          const live = fryPieces.filter(p => !p.removing);
          const pick = live[Math.floor(Math.random() * live.length)];
          const ang = Math.random() * Math.PI * 2;
          const dist = 0.09 + Math.random() * 0.08;
          bubbles.push({
            x: ((pick.nx + Math.cos(ang) * dist) * 0.5 + 0.5) * oilW,
            y: ((pick.ny + Math.sin(ang) * dist) * 0.5 + 0.5) * oilH,
            r: 1.8 + Math.random() * 2.8,
            t0: now,
            dur: 560 + Math.random() * 420
          });
        } else {
          // Subtle ambient hot-oil shimmer micro-bubble when wok is empty
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.sqrt(Math.random()) * 0.68;
          const ny = Math.sin(ang) * rad;
          if (ny < yMax) {
            bubbles.push({
              x: ((Math.cos(ang) * rad) * 0.5 + 0.5) * oilW,
              y: (ny * 0.5 + 0.5) * oilH,
              r: 1.4 + Math.random() * 2.0,
              t0: now,
              dur: 720 + Math.random() * 480
            });
          }
        }
      }
    }
  }

  function renderOilFx(now, dt) {
    oilCtx.clearRect(0, 0, oilW, oilH);
    const cx = oilW / 2, cy = oilH / 2;

    // 1. Subtle animated sunlit golden caustic sheen arcs inside the honey-gold oil
    if (!reduce) {
      const t = now * 0.00055;
      oilCtx.save();
      oilCtx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 3; i++) {
        const a0 = t * (i % 2 === 0 ? 1 : -0.75) + i * 2.1;
        const rad = oilW * (0.19 + i * 0.115) + Math.sin(t * 2 + i) * 6;
        oilCtx.beginPath();
        oilCtx.arc(cx, cy, rad, a0, a0 + 1.05);
        oilCtx.strokeStyle = `rgba(255, 229, 110, ${(0.18 - i * 0.04).toFixed(3)})`;
        oilCtx.lineWidth = 2.6 - i * 0.5;
        oilCtx.lineCap = 'round';
        oilCtx.stroke();
      }
      oilCtx.restore();
    }

    // 2. Tiny fizzing sizzle micro-bubbles
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      const u = (now - b.t0) / b.dur;
      if (u >= 1) { bubbles.splice(i, 1); continue; }
      const alpha = Math.sin(u * Math.PI) * 0.72;
      const rr = b.r * (0.65 + u * 0.55);
      oilCtx.beginPath();
      oilCtx.arc(b.x, b.y - u * 4, rr, 0, Math.PI * 2);
      oilCtx.fillStyle = `rgba(255, 245, 200, ${(alpha * 0.45).toFixed(3)})`;
      oilCtx.fill();
      oilCtx.strokeStyle = `rgba(255, 229, 110, ${alpha.toFixed(3)})`;
      oilCtx.lineWidth = 1.1;
      oilCtx.stroke();
    }

    // 3. Expanding concentric golden ripple rings from plunge impacts
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rpObj = ripples[i];
      if (now < rpObj.t0) continue;
      const u = (now - rpObj.t0) / rpObj.dur;
      if (u >= 1) { ripples.splice(i, 1); continue; }
      const ease = 1 - Math.pow(1 - u, 2.4);
      const radius = lerp(rpObj.r0, rpObj.r1, ease);
      const alpha = rpObj.alpha * Math.pow(1 - u, 1.35);

      // Outer golden butter highlight ring
      oilCtx.beginPath();
      oilCtx.arc(rpObj.x, rpObj.y, radius, 0, Math.PI * 2);
      oilCtx.strokeStyle = `rgba(255, 229, 110, ${alpha.toFixed(3)})`;
      oilCtx.lineWidth = lerp(4.2, 1.0, ease);
      oilCtx.stroke();

      // Subtle inner amber shadow contour for realistic liquid depth
      oilCtx.beginPath();
      oilCtx.arc(rpObj.x, rpObj.y, Math.max(2, radius - 3), 0, Math.PI * 2);
      oilCtx.strokeStyle = `rgba(180, 92, 14, ${(alpha * 0.35).toFixed(3)})`;
      oilCtx.lineWidth = 1.5;
      oilCtx.stroke();
    }

    // 4. Radial golden splash droplets
    const dtSec = dt / 1000;
    for (let i = droplets.length - 1; i >= 0; i--) {
      const d = droplets[i];
      const u = (now - d.t0) / d.dur;
      if (u >= 1) { droplets.splice(i, 1); continue; }
      d.x += d.vx * dtSec;
      d.y += d.vy * dtSec;
      d.vx *= 0.93;
      d.vy *= 0.93;
      const r = d.r * (1 - u * 0.65);
      const alpha = (1 - u) * 0.92;
      oilCtx.beginPath();
      oilCtx.arc(d.x, d.y, r, 0, Math.PI * 2);
      oilCtx.fillStyle = `rgba(255, 229, 110, ${alpha.toFixed(3)})`;
      oilCtx.fill();
    }

    // 5. Rising translucent white steam rings expanding toward camera
    for (let i = steams.length - 1; i >= 0; i--) {
      const st = steams[i];
      const u = (now - st.t0) / st.dur;
      if (u >= 1) { steams.splice(i, 1); continue; }
      const ease = 1 - Math.pow(1 - u, 2.0);
      const r = lerp(st.r0, st.r1, ease);
      const alpha = Math.sin(u * Math.PI) * 0.36;
      const grad = oilCtx.createRadialGradient(st.x, st.y, r * 0.45, st.x, st.y, r);
      grad.addColorStop(0, 'rgba(255, 247, 245, 0)');
      grad.addColorStop(0.68, `rgba(255, 247, 245, ${alpha.toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255, 247, 245, 0)');
      oilCtx.fillStyle = grad;
      oilCtx.beginPath();
      oilCtx.arc(st.x, st.y, r, 0, Math.PI * 2);
      oilCtx.fill();
    }
  }

  function tick(now) {
    const dt = clamp(now - lastT, 1, 50);
    lastT = now;

    if (serokState === 'idle' || serokState === 'handoff' || serokState === 'lowering') {
      renderOrbit(now, dt);
      stepDrops(now);
      stepFryBatch(now, dt);
      renderOilFx(now, dt);
    }
    if (serokState !== 'idle') {
      stepSerok(now, dt);
    }

    requestAnimationFrame(tick);
  }

  // Expose lightweight read-only status & scrub helper for QA inspection
  window.__serok = {
    get state() { return serokState; },
    get progress() { return serokProgress; },
    get loadedCount() { return serokLoadedCount; },
    get totalFrames() { return SEROK_COUNT; },
    scrubTo(p) {
      if (serokState === 'open' || serokState === 'lifting' || serokState === 'lowering') {
        serokReplayAnim = null;
        serokProgress = clamp(p, 0, 1);
        serokTarget = serokProgress;
        drawSerokFrame(serokProgress);
      }
    }
  };

  // ---------- Init & Resize ----------
  addEventListener('resize', () => {
    sizeOilCanvas();
    sizeSerokCanvas();
  });
  sizeOilCanvas();
  sizeSerokCanvas();
  setTimeout(startSerokPreload, 350);
  requestAnimationFrame(tick);
})();
