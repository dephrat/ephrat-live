// ephrat.ai v4: the work showcase (Showcase Builder). Drives #work from assets/v4-work.snippet.html.
//
// 1. Don Morley: a pinned stage. Scroll position opens the tilted browser frame flat, raises the
//    phone, and steps through three lines about what the site does.
// 2. Painters demo: a pinned stack of the five templates. Scroll position deals them one by one.
//    Touch screens, narrow screens and reduced motion get a swipe deck with dots instead.
// 3. ONEx concept designs: built from the CONCEPTS list below (the only place they live). On a
//    mouse or trackpad the row is pinned and vertical scroll slides it sideways; on touch screens
//    it is a swipe row.
//
// Every pin is worked out from scroll position on every frame (eased toward it), so scrolling
// back up plays exactly what scrolling down did, backwards. Nothing is a one-shot trigger.
// Recordings load only when near the screen and play only while visible.
(() => {
  // ONEx concept designs. Each line says only what that site shows. To take them all off the
  // page, empty this list (or delete it): the block and its heading disappear.
  // Clips: assets/v4-work-<slug>.{webm,mp4,webp}, recorded at 1280x800 from the live page
  // (recipes in ephrat-next/rec/v4/<slug>.json). build.py --live copies files it finds named in
  // this file, so every clip is listed here in full:
  // v4-work-remedy.webp v4-work-remedy.webm v4-work-remedy.mp4 v4-work-a1.webp v4-work-a1.webm
  // v4-work-a1.mp4 v4-work-meeple.webp v4-work-meeple.webm v4-work-meeple.mp4 v4-work-mw.webp
  // v4-work-mw.webm v4-work-mw.mp4 v4-work-linearossa.webp v4-work-linearossa.webm v4-work-linearossa.mp4
  const CONCEPTS = [
    {
      slug: 'remedy', name: 'Remedy Beauty + Co.', tag: 'Hair salon · West Rouge, Toronto', url: 'https://remedy.onenewerax.com/',
      text: 'Three looks for the salon: a magazine layout with big serif type, a calm centred one with an arched portrait, and an image-first one with a photo grid. The clip is the magazine look, where the photos drift at different depths as you scroll.',
    },
    {
      slug: 'a1', name: 'A-1 Pavement Marking', tag: 'Line painting · Oakville', url: 'https://a1pavement.onenewerax.com/',
      text: 'Three looks made from the company\'s business card. In the clip, a parking lot is chalked out and painted as you scroll, then cars pull in. Another look has a striping cart paint a lot at night in 3D.',
    },
    {
      slug: 'meeple', name: 'Meeple Mart', tag: 'Game store · Toronto', url: 'https://meeplemart.onenewerax.com/',
      text: 'A concept online store with a search box and twelve product categories. Scrolling the first screen flips through a stack of boxed games.',
    },
    {
      slug: 'mw', name: 'Marketing Warehouse', tag: 'Promotional products · Bolton', url: 'https://marketingwarehouse.onenewerax.com/',
      text: 'A six-page site with the company\'s past projects and a quote request form. Scrolling the first screen deals a stack of those projects, like ketchup-bottle pool floats.',
    },
    {
      slug: 'linearossa', name: 'Linea Rossa Auto', tag: 'Paint protection and wraps · Woodbridge', url: 'https://linearossa.onenewerax.com/',
      text: 'Three looks. In the clip, the photo of one car breaks into pixels as you scroll, and they land as the next car. Another look scrolls from the storefront into the shop. In the third, honeycomb lights switch on cell by cell.',
    },
  ];

  const root = document.getElementById('work');
  if (!root || !root.classList.contains('w4')) return;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = window.matchMedia('(hover: none) and (pointer: coarse)');
  const narrow = window.matchMedia('(max-width: 900px)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const headH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--head-h')) || 64;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  // If anything here throws, drop every pin so the section reads as a plain page.
  const unpin = () => root.querySelectorAll('.is-pinned').forEach((n) => { n.classList.remove('is-pinned'); n.style.height = ''; });
  window.addEventListener('error', unpin);

  // ---- ONEx block, built from the list --------------------------------------------------
  const onex = root.querySelector('[data-w4-onex]');
  if (onex && CONCEPTS.length) {
    const head = el('div', 'w4-onex-head');
    const h = el('h3', 'w4-name', 'Concept designs made with ONEx'); h.id = 'w4-onex-h';
    head.append(el('p', 'w4-tag', 'More work'), h,
      el('p', 'w4-text', 'These use real Ontario businesses. None of them is that business\'s own website.'));
    const sticky = el('div', 'w4-onex-sticky');
    const row = el('div', 'w4-onex-row'); row.setAttribute('role', 'list'); row.setAttribute('aria-labelledby', 'w4-onex-h');
    CONCEPTS.forEach((c) => {
      const card = el('article', 'w4-card'); card.setAttribute('role', 'listitem');
      const frame = el('figure', 'w4-browser');
      const bar = el('div', 'w4-bar'); bar.setAttribute('aria-hidden', 'true');
      bar.append(el('i'), el('i'), el('i'), el('span', '', c.url.replace(/^https?:\/\//, '').replace(/\/$/, '')));
      const v = el('video', 'w4-vid');
      Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none', width: 1280, height: 800 });
      v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
      v.poster = `../assets/v4-work-${c.slug}.webp`; v.dataset.webm = `../assets/v4-work-${c.slug}.webm`; v.dataset.mp4 = `../assets/v4-work-${c.slug}.mp4`;
      v.setAttribute('aria-label', `Recording of the ${c.name} concept design`);
      frame.append(bar, v);
      const body = el('div', 'w4-card-body');
      const a = el('a', 'w4-open w4-open-ghost', 'Open the site');
      a.href = c.url; a.target = '_blank'; a.rel = 'noopener'; a.dataset.track = 'open-concept';
      a.setAttribute('aria-label', `Open the ${c.name} concept design`);
      body.append(el('p', 'w4-tag', `Concept design made with ONEx · ${c.tag}`), el('h4', '', c.name), el('p', 'w4-card-text', c.text), a);
      card.append(frame, body);
      row.append(card);
    });
    const foot = el('div', 'w4-onex-foot'); foot.setAttribute('aria-hidden', 'true');
    const dots = el('div', 'w4-dots'); CONCEPTS.forEach(() => dots.append(el('span')));
    const count = el('p', 'w4-count'); count.innerHTML = `<b>1</b> / ${CONCEPTS.length}`;
    foot.append(dots, count);
    sticky.append(row, foot);
    onex.append(head, sticky);
    onex.hidden = false;
  }

  // ---- Recordings: load when near, play while visible -----------------------------------
  const vids = [...root.querySelectorAll('video.w4-vid')];
  const load = (v) => {
    if (v.dataset.loaded) return;
    v.dataset.loaded = '1';
    const webm = el('source'); webm.src = v.dataset.webm; webm.type = 'video/webm';
    const mp4 = el('source'); mp4.src = v.dataset.mp4; mp4.type = 'video/mp4';
    v.append(webm, mp4);
    v.load();
  };
  const visible = new Set();
  const wanted = (v) => !v.closest('[data-w4-hold]'); // a stacked card behind the front one waits
  const sync = (v) => {
    if (calm) return;
    if (visible.has(v) && wanted(v)) { load(v); const p = v.play(); if (p && p.catch) p.catch(() => {}); }
    else if (!v.paused) v.pause();
  };
  if (calm) vids.forEach((v) => { v.controls = true; v.removeAttribute('autoplay'); });
  const near = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { load(e.target); near.unobserve(e.target); } }), { rootMargin: '600px 0px' });
  const seen = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) visible.add(e.target); else visible.delete(e.target);
    sync(e.target);
  }), { threshold: 0.2 });
  vids.forEach((v) => { near.observe(v); seen.observe(v); });
  document.addEventListener('visibilitychange', () => vids.forEach((v) => (document.hidden ? v.pause() : sync(v))));

  // ---- Scroll-position helpers ------------------------------------------------------------
  // Progress 0..1 of a pinned track: how far it has scrolled past the pin point.
  const progressOf = (track, stage) => {
    const scrollable = track.offsetHeight - stage.offsetHeight;
    if (scrollable < 40) return 0;
    return clamp((headH() - track.getBoundingClientRect().top) / scrollable);
  };
  // One loop drives every pin while any of them is on screen.
  const pins = [];
  let running = false, last = 0;
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    const k = 1 - Math.exp(-dt * 18);
    let any = false;
    pins.forEach((p) => { if (p.on) { any = true; p.frame(k); } });
    running = any;
    if (running) requestAnimationFrame(tick);
  };
  const wake = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } };
  const watch = (node, pin) => {
    pins.push(pin);
    new IntersectionObserver(([e]) => { pin.on = e.isIntersecting; if (pin.on) wake(); }, { rootMargin: '200px 0px' }).observe(node);
  };

  // ---- 1. Don Morley --------------------------------------------------------------------
  const don = root.querySelector('[data-w4-pin="don"]');
  if (don) {
    const stage = don.querySelector('.w4-don-stage');
    const beats = [...don.querySelectorAll('.w4-beat')];
    let shown = 0, beatOn = -1;
    const setBeat = (b) => { if (b === beatOn) return; beatOn = b; beats.forEach((x, i) => x.classList.toggle('is-on', i === b)); };
    const layout = () => {
      const pin = !calm && window.innerHeight >= 520;
      don.classList.toggle('is-pinned', pin);
      if (!pin) { don.style.removeProperty('--w4-open'); don.style.removeProperty('--w4-rise'); setBeat(-1); beats.forEach((x) => x.classList.add('is-on')); }
    };
    layout();
    const pin = {
      on: false,
      frame(k) {
        if (!don.classList.contains('is-pinned')) return;
        const p = progressOf(don, stage);
        shown += (p - shown) * k;
        if (Math.abs(p - shown) < 0.0005) shown = p;
        don.style.setProperty('--w4-open', (1 - smooth(shown / 0.3)).toFixed(4));
        don.style.setProperty('--w4-rise', (1 - smooth((shown - 0.12) / 0.3)).toFixed(4));
        setBeat(p < 0.42 ? 0 : p < 0.7 ? 1 : 2);
      },
    };
    watch(don, pin);
    window.addEventListener('resize', layout);
  }

  // ---- 2. Painters ----------------------------------------------------------------------
  const pt = root.querySelector('[data-w4-pin="painters"]');
  if (pt) {
    const stage = pt.querySelector('.w4-pt-stage');
    const deck = pt.querySelector('.w4-pt-deck');
    const cards = [...pt.querySelectorAll('.w4-pt-card')];
    const btns = [...pt.querySelectorAll('.w4-pt-list button')];
    const dots = [...pt.querySelectorAll('.w4-dots span')];
    const n = cards.length;
    let mode = '', shown = 0, active = -1;
    // Pose by place in the stack: x %, y %, scale, opacity. -1 = leaving (slides left and
    // fades), 0 = front, 1..3 = waiting behind, peeking above.
    const POSE = [[-14, 4, 0.94, 0], [0, 0, 1, 1], [6, -7, 0.92, 1], [12, -13, 0.84, 1], [18, -19, 0.76, 0]];
    const pose = (pos) => {
      const kf = clamp(pos, -1, 3) + 1;
      const lo = Math.floor(kf), hi = Math.min(lo + 1, POSE.length - 1), t = kf - lo;
      return POSE[lo].map((v, j) => lerp(v, POSE[hi][j], t));
    };
    const setActive = (i) => {
      if (i === active) return;
      active = i;
      btns.forEach((b, j) => b.setAttribute('aria-current', j === i ? 'true' : 'false'));
      dots.forEach((d, j) => d.classList.toggle('is-on', j === i));
      cards.forEach((c, j) => {
        if (mode === 'pin' && j !== i) c.setAttribute('data-w4-hold', ''); else c.removeAttribute('data-w4-hold');
        c.querySelectorAll('video').forEach(sync);
      });
    };
    const layout = () => {
      const next = (!calm && !touch.matches && !narrow.matches && window.innerHeight >= 600) ? 'pin' : 'swipe';
      if (next === mode) return;
      mode = next;
      pt.classList.toggle('is-pinned', mode === 'pin');
      pt.classList.toggle('is-swipe', mode === 'swipe');
      cards.forEach((c) => { c.style.transform = ''; c.style.opacity = ''; c.style.zIndex = ''; c.style.filter = ''; c.removeAttribute('aria-hidden'); });
      active = -1; setActive(0);
    };
    layout();
    const pin = {
      on: false,
      frame(k) {
        if (mode !== 'pin') return;
        const p = progressOf(pt, stage);
        // Each template rests alone in front for most of its stretch and hands over in the
        // middle 40% (MW's rule), so wherever scrolling stops it lands on one clean card.
        const raw = p * (n - 1), whole = Math.floor(raw), part = raw - whole;
        const hnd = clamp((part - 0.3) / 0.4);
        const target = Math.min(n - 1, whole + smooth(hnd));
        shown += (target - shown) * k;
        if (Math.abs(target - shown) < 0.0005) shown = target;
        cards.forEach((c, i) => {
          const pos = i - shown;
          const [x, y, s, o] = pose(pos);
          c.style.transform = `translate3d(${x.toFixed(2)}%, ${y.toFixed(2)}%, 0) scale(${s.toFixed(4)})`;
          // The card leaving drops UNDER every other card and is gone by pos -0.25; the
          // incoming card is solid on top. So wherever scrolling stops, no page is ever
          // seen through another: only solid edges of the card behind peek out.
          // The last card in the stack only starts fading in once the leaving one is gone.
          c.style.opacity = (pos < 0 ? clamp(1 + pos * 4) : pos > 2 ? clamp((2.75 - pos) / 0.75) : o).toFixed(3);
          c.style.zIndex = String(pos < 0 ? 5 : 20 - Math.round(pos * 4));
          const back = Math.min(Math.abs(pos), 3);
          c.style.filter = back > 0.01 ? `brightness(${(1 - 0.22 * back).toFixed(3)})` : '';
          c.style.pointerEvents = Math.abs(pos) < 0.5 ? 'auto' : 'none';
          if (Math.abs(pos) < 0.5) c.removeAttribute('aria-hidden'); else c.setAttribute('aria-hidden', 'true');
        });
        setActive(Math.round(shown));
      },
    };
    watch(pt, pin);
    // A template name jumps the scroll to where that card is in front.
    btns.forEach((b, i) => b.addEventListener('click', () => {
      if (mode === 'pin') {
        const scrollable = pt.offsetHeight - stage.offsetHeight;
        const top = pt.getBoundingClientRect().top + window.scrollY - headH();
        window.scrollTo({ top: top + scrollable * (i / (n - 1)), behavior: calm ? 'auto' : 'smooth' });
      } else {
        deck.scrollTo({ left: cards[i].offsetLeft - deck.offsetLeft - (deck.clientWidth - cards[i].offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
      }
    }));
    // Swipe deck: the dot follows the card nearest the middle.
    deck.addEventListener('scroll', () => {
      if (mode !== 'swipe') return;
      const mid = deck.scrollLeft + deck.clientWidth / 2;
      let best = 0, bd = Infinity;
      cards.forEach((c, i) => { const d = Math.abs(c.offsetLeft - deck.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
      setActive(best);
    }, { passive: true });
    touch.addEventListener?.('change', layout);
    narrow.addEventListener?.('change', layout);
    window.addEventListener('resize', layout);
  }

  // ---- 3. ONEx row -------------------------------------------------------------------------
  if (onex && CONCEPTS.length) {
    const sticky = onex.querySelector('.w4-onex-sticky');
    const row = onex.querySelector('.w4-onex-row');
    const cards = [...row.children];
    const dots = [...onex.querySelectorAll('.w4-dots span')];
    const count = onex.querySelector('.w4-count b');
    let mode = '', distance = 0, shown = 0, active = -1;
    const setActive = (i) => {
      if (i === active) return;
      active = i;
      dots.forEach((d, j) => d.classList.toggle('is-on', j === i));
      if (count) count.textContent = String(i + 1);
    };
    const measure = () => {
      if (mode !== 'pin') { onex.style.height = ''; row.style.transform = ''; return; }
      const lastCard = cards[cards.length - 1];
      const pad = parseFloat(getComputedStyle(row).paddingLeft) || 0;
      distance = Math.max(0, lastCard.offsetLeft + lastCard.offsetWidth + pad - row.clientWidth);
      const headBlock = onex.querySelector('.w4-onex-head');
      onex.style.height = `${headBlock.offsetHeight + sticky.offsetHeight + distance + parseFloat(getComputedStyle(onex).paddingBottom || 0)}px`;
    };
    const layout = () => {
      mode = (!calm && !touch.matches && window.innerHeight >= 600 && window.innerWidth > 700) ? 'pin' : 'swipe';
      onex.classList.toggle('is-pinned', mode === 'pin');
      onex.classList.toggle('is-swipe', mode === 'swipe');
      measure();
      setActive(0);
    };
    layout();
    const progress = () => {
      // The sticky row pins when its natural top (section top + heading) reaches the header.
      if (distance < 1) return 0;
      // (offsetTop of a stuck sticky element is its stuck spot, so measure from the heading.)
      const head = onex.querySelector('.w4-onex-head');
      const natural = head.offsetTop + head.offsetHeight + parseFloat(getComputedStyle(head).marginBottom || 0) + parseFloat(getComputedStyle(sticky).marginTop || 0);
      const pinAt = onex.getBoundingClientRect().top + natural;
      return clamp((headH() - pinAt) / distance);
    };
    const pin = {
      on: false,
      frame(k) {
        if (mode !== 'pin') return;
        const p = progress();
        shown += (p - shown) * k;
        if (Math.abs(p - shown) < 0.0005) shown = p;
        row.style.transform = `translate3d(${(-shown * distance).toFixed(1)}px, 0, 0)`;
        setActive(Math.round(shown * (cards.length - 1)));
      },
    };
    watch(onex, pin);
    row.addEventListener('scroll', () => {
      if (mode !== 'swipe') return;
      const max = row.scrollWidth - row.clientWidth;
      setActive(max > 0 ? Math.round((row.scrollLeft / max) * (cards.length - 1)) : 0);
    }, { passive: true });
    touch.addEventListener?.('change', layout);
    window.addEventListener('resize', layout);
    window.addEventListener('load', measure);
  }
})();
