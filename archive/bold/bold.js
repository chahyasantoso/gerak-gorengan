/* gorengan. motion. One authored moment: picking a piece from the pile. Two quiet supporting ones:
   the hero food lands on the paper, and the oil soaks in where the wrapper meets the cart photo.
   Plain Web Animations, transforms and opacity only (plus a drop-shadow on the one moving piece). */
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motion = root.classList.contains('motion');
  const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';      // confident arrival
  const EASE_BACK = 'cubic-bezier(0.5, 0, 0.2, 1)';   // quicker, settled exit
  window.boldReady = true;

  /* ---------- the hero food lands on the paper (once, on load) ---------- */
  const foods = [...document.querySelectorAll('.hero-bakwan, .hero-tempe')];
  foods.forEach((img, i) => {
    const go = () => {
      img.classList.add('in');
      if (!motion) return;
      img.animate([
        { opacity: 0, transform: 'translateY(-6%) scale(1.07) rotate(-2.5deg)', filter: 'drop-shadow(0 48px 34px rgba(51,25,22,0))' },
        { opacity: 1, offset: 0.3 },
        { opacity: 1, transform: 'translateY(0.5%) scale(0.996) rotate(0deg)', filter: 'drop-shadow(0 8px 10px rgba(51,25,22,0.24))', offset: 0.78 },
        { opacity: 1, transform: 'none', filter: 'drop-shadow(0 0 0 rgba(51,25,22,0))' },
      ], { duration: 720, delay: 140 + i * 140, easing: EASE, fill: 'backwards' });
    };
    (img.decode ? img.decode() : Promise.resolve()).then(go, go);
  });

  /* ---------- the oil soaks into the wrapper as the cart scrolls in (once) ---------- */
  const oil = document.querySelector('.oil');
  if (!motion) oil.classList.add('in');
  else new IntersectionObserver((entries, io) => {
    if (!entries[0].isIntersecting) return;
    io.disconnect();
    oil.classList.add('in');
    oil.animate([
      { opacity: 0, transform: 'rotate(-14deg) scale(0.4)' },
      { opacity: 1, transform: 'rotate(-14deg) scale(1)' },
    ], { duration: 1100, easing: 'cubic-bezier(0.25, 1, 0.5, 1)' });
  }, { threshold: 0.4 }).observe(oil);

  /* ---------- picking a piece from the pile ---------- */
  const menu = document.querySelector('.menu');
  const piles = [...menu.querySelectorAll('.pile')];
  const nameEl = menu.querySelector('.focus-name');
  const info = menu.querySelector('.focus-info');
  const priceEl = info.querySelector('.focus-price');
  const descEl = info.querySelector('.focus-desc');
  const addBtn = info.querySelector('.btn-add');
  const backBtn = info.querySelector('.btn-back');
  const bag = document.querySelector('.bag');
  const countEl = bag.querySelector('.bag-count');
  let open = null;      // { pile, fly, closing }
  let count = 0;
  let hideTimer = 0;

  const unit = () => menu.getBoundingClientRect().width / 1024;
  const rel = (el) => {
    const m = menu.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: r.left - m.left, y: r.top - m.top, w: r.width, h: r.height };
  };
  // where a picked piece rests: centred on the tray, about twice its size on the pile
  const restBox = (img) => {
    const k = unit(), s = Math.min((470 * k) / img.naturalWidth, (350 * k) / img.naturalHeight);
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    return { x: 512 * k - w / 2, y: 468 * k - h / 2, w, h };
  };
  const invert = (from, to, lift = 0, t = 1) =>
    `translate(${(from.x - to.x) * t}px, ${(from.y - to.y) * t - lift}px) scale(${1 + (from.w / to.w - 1) * t}, ${1 + (from.h / to.h - 1) * t})`;

  function showInfo(pile) {
    clearTimeout(hideTimer);
    nameEl.textContent = pile.dataset.name;
    priceEl.textContent = pile.dataset.price + ' / biji';
    descEl.textContent = pile.dataset.desc;
    info.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => info.classList.add('show')));
  }
  function hideInfo() {
    info.classList.remove('show');
    hideTimer = setTimeout(() => { if (!open) info.hidden = true; }, 300);
  }

  function openPile(pile) {
    if (open) return;
    const img = pile.querySelector('img');
    const from = rel(img), to = restBox(img);
    const fly = document.createElement('img');
    fly.src = img.currentSrc || img.src;
    fly.alt = '';
    fly.className = 'fly';
    Object.assign(fly.style, { left: to.x + 'px', top: to.y + 'px', width: to.w + 'px', height: to.h + 'px', transformOrigin: '0 0' });
    menu.appendChild(fly);
    pile.classList.add('out');
    menu.classList.add('is-focus');
    open = { pile, fly, closing: false };
    showInfo(pile);
    if (reduce) {
      fly.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'linear' });
    } else {
      const k = unit();
      fly.animate([
        { transform: invert(from, to), filter: 'drop-shadow(0 2px 3px rgba(51,25,22,0.12))' },
        { transform: invert(from, to, 46 * k, 0.45), filter: 'drop-shadow(0 30px 22px rgba(51,25,22,0.26))', offset: 0.4 },
        { transform: 'none', filter: 'drop-shadow(0 22px 18px rgba(51,25,22,0.3))' },
      ], { duration: 580, easing: EASE, fill: 'forwards' });
    }
    addBtn.focus({ preventScroll: true });
  }

  function closePile({ refocus = false } = {}) {
    if (!open || open.closing) return;
    open.closing = true;
    const { pile, fly } = open;
    const img = pile.querySelector('img');
    menu.classList.remove('is-focus');
    hideInfo();
    const done = () => {
      fly.remove();
      pile.classList.remove('out');
      open = null;
      if (refocus) pile.focus({ preventScroll: true });
    };
    if (reduce) {
      fly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'linear', fill: 'forwards' }).onfinish = done;
      return;
    }
    const to = { x: parseFloat(fly.style.left), y: parseFloat(fly.style.top), w: parseFloat(fly.style.width), h: parseFloat(fly.style.height) };
    fly.getAnimations().forEach((a) => a.cancel());
    fly.animate([
      { transform: 'none', filter: 'drop-shadow(0 22px 18px rgba(51,25,22,0.3))' },
      { transform: invert(rel(img), to), filter: 'drop-shadow(0 0 0 rgba(51,25,22,0))' },
    ], { duration: 340, easing: EASE_BACK, fill: 'forwards' }).onfinish = done;
  }

  function addToBag() {
    if (!open || open.closing) return;
    open.closing = true;
    const { pile, fly } = open;
    count += 1;
    bag.classList.add('on');
    const f = fly.getBoundingClientRect();
    const b = bag.querySelector('svg').getBoundingClientRect();
    const out = document.createElement('img');
    out.src = fly.src;
    out.alt = '';
    out.className = 'fly-out';
    Object.assign(out.style, { left: f.left + 'px', top: f.top + 'px', width: f.width + 'px', height: f.height + 'px', transformOrigin: '0 0' });
    document.body.appendChild(out);
    fly.remove();
    menu.classList.remove('is-focus');
    hideInfo();

    // the pile refills: the piece fades back onto its spot
    setTimeout(() => {
      pile.classList.remove('out');
      if (!reduce) pile.querySelector('img').animate([{ opacity: 0, transform: `translateY(${-10 * unit()}px)` }, { opacity: 1, transform: 'none' }], { duration: 360, easing: EASE });
      open = null;
    }, 260);

    const land = () => { out.remove(); tally(); };
    if (reduce) {
      out.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'linear', fill: 'forwards' }).onfinish = land;
      return;
    }
    const s = (b.width * 1.15) / f.width;
    const dx = b.left + b.width / 2 - (f.left + (f.width * s) / 2);
    const dy = b.top + b.height / 2 - (f.top + (f.height * s) / 2);
    out.animate([
      { transform: 'none', opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 90}px) scale(${0.45 + s * 0.5})`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0.35 },
    ], { duration: 640, easing: 'cubic-bezier(0.55, 0, 0.35, 1)', fill: 'forwards' }).onfinish = land;
  }

  function tally() {
    countEl.textContent = count;
    bag.setAttribute('aria-label', count + ' gorengan di kantong');
    bag.animate(reduce
      ? [{ opacity: 0.55 }, { opacity: 1 }]
      : [{ transform: 'scale(1)' }, { transform: 'scale(1.14)', offset: 0.35 }, { transform: 'scale(1)' }],
    { duration: reduce ? 200 : 320, easing: EASE });
  }

  piles.forEach((p) => p.addEventListener('click', () => openPile(p)));
  addBtn.addEventListener('click', addToBag);
  backBtn.addEventListener('click', () => closePile({ refocus: true }));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) closePile({ refocus: true }); });
  document.addEventListener('click', (e) => {
    if (open && !e.target.closest('.focus-info, .pile')) closePile();
  });
  // scrolling the tray away puts the piece back: once the picked piece's middle leaves the window
  addEventListener('scroll', () => {
    if (!open || open.closing) return;
    const r = open.fly.getBoundingClientRect(), mid = r.top + r.height / 2;
    if (mid < 0 || mid > innerHeight) closePile();
  }, { passive: true });
  addEventListener('resize', () => {
    if (!open) return;
    open.fly.getAnimations().forEach((a) => a.cancel());
    open.fly.remove();
    open.pile.classList.remove('out');
    menu.classList.remove('is-focus');
    hideInfo();
    open = null;
  });
})();
