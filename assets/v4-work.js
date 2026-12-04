// ephrat.ai v4: the work showcase (Showcase Builder). Drives #work from assets/v4-work.snippet.html.
//
// 1. Don Morley: a pinned stage. Scroll flies the browser frame in from deep space, moves a
//    camera over the live clip, then builds a wall of the site's ten looks.
// 2. Painters demo: a pinned depth corridor of the five templates. Each front card swings away
//    like a door to uncover the next. Touch screens, narrow screens and reduced motion get a
//    swipe deck with dots instead.
// 3. ONEx concept designs: built from the CONCEPTS list below (the only place they live). On a
//    mouse or trackpad they are a pinned cover flow with a depth camera; on touch screens a
//    swipe row.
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
    // Off screen, snap straight to the resting pose so a pin left mid-ease never keeps a stale frame.
    new IntersectionObserver(([e]) => { pin.on = e.isIntersecting; if (pin.on) wake(); else pin.frame(1); }, { rootMargin: '200px 0px' }).observe(node);
  };

  // Swipe rows (touch screens): cards turn a little as they slide past the middle. Scroll-linked,
  // one rAF per scroll burst, transforms only.
  const tilt = (scroller, items, on) => {
    let queued = false;
    const run = () => {
      queued = false;
      if (!on()) return;
      const sr = scroller.getBoundingClientRect();
      const mid = sr.left + sr.width / 2;
      items.forEach((c) => {
        const r = c.getBoundingClientRect();
        const off = clamp((r.left + r.width / 2 - mid) / sr.width, -1, 1);
        c.style.transform = `perspective(1200px) rotateY(${(off * -16).toFixed(2)}deg) scale(${(1 - Math.abs(off) * 0.07).toFixed(4)})`;
      });
    };
    scroller.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(run); } }, { passive: true });
    return run;
  };

  // ---- 1. Don Morley --------------------------------------------------------------------
  // Three acts on one pinned track, each a pure function of scroll position:
  //   0.00-0.20  the browser frame flies in from deep space and lands; the phone follows it in.
  //   0.20-0.62  the camera moves: the frame swings slowly across and the live clip inside it
  //              pushes in toward one spot, then drifts to another and pulls back out. The push
  //              is capped so the clip is never drawn wider than its real 1280 px.
  //   0.62-1.00  the frame swings flat, the clip dims, and the ten looks fly in from depth one
  //              by one, from the middle outwards, until they make a wall over the frame.
  const don = root.querySelector('[data-w4-pin="don"]');
  if (don) {
    const stage = don.querySelector('.w4-don-stage');
    const rig = don.querySelector('.w4-don-rig');
    const desk = don.querySelector('.w4-don-desk');
    const dvid = desk.querySelector('video');
    const phone = don.querySelector('.w4-don-phone');
    const tiles = [...don.querySelectorAll('.w4-looks li')];
    const beats = [...don.querySelectorAll('.w4-beat')];
    // The wall is 3-4-3 (see the CSS). Each tile's place: x in tile widths from the middle, y in rows.
    const AT = [[-1, -1], [0, -1], [1, -1], [-1.5, 0], [-0.5, 0], [0.5, 0], [1.5, 0], [-1, 1], [0, 1], [1, 1]];
    // Landing order: the middle first, then outwards.
    const slot = [];
    tiles.map((_, i) => i)
      .sort((a, b) => (Math.abs(AT[a][0]) + Math.abs(AT[a][1]) * 0.8) - (Math.abs(AT[b][0]) + Math.abs(AT[b][1]) * 0.8) || a - b)
      .forEach((t, r) => { slot[t] = r; });
    let shown = 0, beatOn = -1, zoomCap = 1.4;
    const setBeat = (b) => { if (b === beatOn) return; beatOn = b; beats.forEach((x, i) => x.classList.toggle('is-on', i === b)); };
    const clear = () => [rig, phone, dvid, ...tiles].forEach((x) => { x.style.transform = ''; x.style.opacity = ''; x.style.transformOrigin = ''; x.style.visibility = ''; });
    const layout = () => {
      const pin = !calm && window.innerHeight >= 520;
      don.classList.toggle('is-pinned', pin);
      // How far the clip may be pushed in: its frame's width times this stays under 1280 px.
      zoomCap = clamp((1280 / Math.max(1, desk.offsetWidth)) * 0.97, 1, 1.45);
      if (!pin) { clear(); setBeat(-1); beats.forEach((x) => x.classList.add('is-on')); }
    };
    layout();
    const f2 = (v) => v.toFixed(2);
    const pin = {
      on: false,
      frame(k) {
        if (!don.classList.contains('is-pinned')) return;
        const p = progressOf(don, stage);
        shown += (p - shown) * k;
        if (Math.abs(p - shown) < 0.0005) shown = p;
        const s = shown;
        const fly = smooth(s / 0.2), f = 1 - fly;
        const o = clamp((s - 0.2) / 0.42);       // camera act, 0..1
        const w = clamp((s - 0.62) / 0.38);      // wall act, 0..1
        const flat = 1 - smooth(w / 0.3);        // the swing settles to flat for the wall
        const swing = Math.sin(o * Math.PI);     // 0 -> 1 -> 0 across the camera act

        // The frame: deep and tumbled, then landed, then swinging, then flat.
        const ry = f * -34 + lerp(-8, 8, smooth(o)) * flat;
        const rx = f * 26 + 3 * swing * flat;
        rig.style.transform = `translate3d(0, ${f2(f * 10)}%, ${(-f * 1500 - 60 * swing).toFixed(1)}px) rotateX(${f2(rx)}deg) rotateY(${f2(ry)}deg) rotateZ(${f2(f * -5)}deg)`;
        rig.style.opacity = clamp(0.35 + fly * 2.5).toFixed(3);

        // The clip inside the frame: push in, drift, pull out. Then dim behind the wall.
        dvid.style.transformOrigin = `${f2(lerp(34, 66, o))}% ${f2(lerp(38, 60, o))}%`;
        dvid.style.transform = swing > 0.001 ? `scale(${(1 + (zoomCap - 1) * swing).toFixed(4)})` : '';
        dvid.style.opacity = w > 0 ? (1 - 0.7 * smooth(w / 0.35)).toFixed(3) : '';

        // The phone: follows the frame in from behind, drifts against the swing, drops away for the wall.
        const rise = smooth((s - 0.06) / 0.2), r = 1 - rise, out = smooth(w / 0.3);
        phone.style.transform = `translate3d(${f2(r * -70 + lerp(4, -8, o))}%, ${f2(r * 40 + out * 70 + swing * -4)}%, ${(-r * 900).toFixed(1)}px) rotateY(${f2(r * -40 + swing * 6)}deg) rotateZ(${f2(r * 14)}deg)`;
        phone.style.opacity = (clamp(rise * 2) * (1 - out)).toFixed(3);

        // The wall of looks.
        tiles.forEach((t, i) => {
          const [cx, cy] = AT[i] || [0, 0];
          const q = smooth((w - 0.04 - slot[i] * 0.04) / 0.28), g = 1 - q;
          if (q <= 0) { t.style.visibility = 'hidden'; t.style.opacity = '0'; t.style.transform = ''; return; }
          t.style.visibility = 'visible';
          t.style.transform = q >= 1 ? 'none' : `translate3d(${f2(cx * g * 90)}%, ${f2(cy * g * 110)}%, ${(-g * 1100).toFixed(1)}px) rotateX(${f2(g * (cy < 0 ? 55 : cy > 0 ? -55 : 25))}deg) rotateY(${f2(cx * g * -28)}deg)`;
          t.style.opacity = clamp(q * 3).toFixed(3);
        });

        setBeat(s < 0.41 ? 0 : s < 0.64 ? 1 : 2);
      },
    };
    watch(don, pin);
    window.addEventListener('resize', layout);
  }

  // ---- 2. Painters ----------------------------------------------------------------------
  // A depth corridor: the template in front, the next ones waiting further back (up and to the
  // right). Scrolling swings the front card away like a door on its left edge until it is
  // edge-on, uncovering the next one, which glides forward. The camera drifts sideways across
  // the whole stretch. Touch screens, narrow screens and reduced motion get a swipe deck.
  const pt = root.querySelector('[data-w4-pin="painters"]');
  if (pt) {
    const stage = pt.querySelector('.w4-pt-stage');
    const deck = pt.querySelector('.w4-pt-deck');
    const cards = [...pt.querySelectorAll('.w4-pt-card')];
    const btns = [...pt.querySelectorAll('.w4-pt-list button')];
    const dots = [...pt.querySelectorAll('.w4-dots span')];
    const n = cards.length;
    let mode = '', shown = 0, active = -1;
    // Place in the stack -> pose. 0 = front, 1..3 = waiting down the corridor, -1..0 = the door
    // swing. The swinging card stays fully solid and on top until it is edge-on (zero width), so
    // wherever scrolling stops, no page is ever seen through another.
    const place = (pos) => {
      if (pos < 0) {
        const d = clamp(-pos);
        return { t: `rotateY(${(d * 90).toFixed(2)}deg)`, o: d >= 0.999 ? 0 : 1, z: 30, b: 1 - 0.3 * d };
      }
      const q = Math.min(pos, 3.5);
      return {
        t: `translate3d(${(q * 5).toFixed(2)}%, ${(-q * 9).toFixed(2)}%, ${(-q * 380).toFixed(1)}px) rotateY(${(-q * 5).toFixed(2)}deg)`,
        // The last card in the stack only starts fading in once the one leaving is half gone.
        o: pos > 2 ? clamp((2.75 - pos) / 0.75) : 1,
        z: 20 - Math.round(pos * 4),
        b: 1 - 0.2 * Math.min(pos, 3),
      };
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
    const swipeTilt = tilt(deck, cards, () => !calm && mode === 'swipe');
    const layout = () => {
      const next = (!calm && !touch.matches && !narrow.matches && window.innerHeight >= 600) ? 'pin' : 'swipe';
      if (next === mode) return;
      mode = next;
      pt.classList.toggle('is-pinned', mode === 'pin');
      pt.classList.toggle('is-swipe', mode === 'swipe');
      deck.style.perspectiveOrigin = '';
      cards.forEach((c) => { c.style.transform = ''; c.style.opacity = ''; c.style.zIndex = ''; c.style.filter = ''; c.style.visibility = ''; c.style.pointerEvents = ''; c.removeAttribute('aria-hidden'); });
      active = -1; setActive(0);
      swipeTilt();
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
        const target = Math.min(n - 1, whole + smooth(clamp((part - 0.3) / 0.4)));
        shown += (target - shown) * k;
        if (Math.abs(target - shown) < 0.0005) shown = target;
        deck.style.perspectiveOrigin = `${lerp(24, 76, shown / (n - 1)).toFixed(1)}% 0%`;
        cards.forEach((c, i) => {
          const pos = i - shown;
          const { t, o, z, b } = place(pos);
          c.style.transform = t;
          c.style.opacity = o.toFixed(3);
          c.style.visibility = o <= 0 ? 'hidden' : '';
          c.style.zIndex = String(z);
          c.style.filter = b < 0.995 ? `brightness(${b.toFixed(3)})` : '';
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
        const dr = deck.getBoundingClientRect(), cr = cards[i].getBoundingClientRect();
        deck.scrollTo({ left: deck.scrollLeft + cr.left + cr.width / 2 - (dr.left + dr.width / 2), behavior: calm ? 'auto' : 'smooth' });
      }
    }));
    // Swipe deck: the dot follows the card nearest the middle.
    deck.addEventListener('scroll', () => {
      if (mode !== 'swipe') return;
      const dr = deck.getBoundingClientRect(), m = dr.left + dr.width / 2;
      let best = 0, bd = Infinity;
      cards.forEach((c, i) => { const r = c.getBoundingClientRect(); const d = Math.abs(r.left + r.width / 2 - m); if (d < bd) { bd = d; best = i; } });
      setActive(best);
    }, { passive: true });
    touch.addEventListener?.('change', layout);
    narrow.addEventListener?.('change', layout);
    window.addEventListener('resize', layout);
  }

  // ---- 3. ONEx concepts ------------------------------------------------------------------
  // On a mouse or trackpad: a cover flow with a real depth camera. The concept in front faces
  // you at full size; the others stand turned and set back on either side. Vertical scroll
  // moves the camera along the row, resting on each concept for most of its stretch. Clicking
  // a side card (or tabbing to its link) brings it to the front. Touch screens get a swipe row.
  if (onex && CONCEPTS.length) {
    const sticky = onex.querySelector('.w4-onex-sticky');
    const head = onex.querySelector('.w4-onex-head');
    const row = onex.querySelector('.w4-onex-row');
    const cards = [...row.children];
    const bodies = cards.map((c) => c.querySelector('.w4-card-body'));
    const dots = [...onex.querySelectorAll('.w4-dots span')];
    const count = onex.querySelector('.w4-count b');
    const n = cards.length;
    let mode = '', distance = 0, shown = 0, active = -1;
    const setActive = (i) => {
      if (i === active) return;
      active = i;
      dots.forEach((d, j) => d.classList.toggle('is-on', j === i));
      if (count) count.textContent = String(i + 1);
      // In the cover flow only the concept in front plays; the side ones show their poster.
      cards.forEach((c, j) => {
        if (mode === 'pin' && j !== i) c.setAttribute('data-w4-hold', ''); else c.removeAttribute('data-w4-hold');
        c.querySelectorAll('video').forEach(sync);
      });
    };
    const clearCards = () => cards.forEach((c, i) => { c.style.transform = ''; c.style.opacity = ''; c.style.zIndex = ''; c.style.visibility = ''; c.style.pointerEvents = ''; bodies[i].style.opacity = ''; });
    const measure = () => {
      if (mode !== 'pin') { onex.style.height = ''; row.style.height = ''; return; }
      row.style.height = `${Math.max(...cards.map((c) => c.offsetHeight))}px`;
      distance = (n - 1) * window.innerHeight * 0.6;
      onex.style.height = `${head.offsetHeight + sticky.offsetHeight + distance + parseFloat(getComputedStyle(onex).paddingBottom || 0)}px`;
    };
    const swipeTilt = tilt(row, cards, () => !calm && mode === 'swipe');
    const layout = () => {
      mode = (!calm && !touch.matches && window.innerHeight >= 600 && window.innerWidth > 700) ? 'pin' : 'swipe';
      onex.classList.toggle('is-pinned', mode === 'pin');
      onex.classList.toggle('is-swipe', mode === 'swipe');
      clearCards();
      measure();
      active = -1; setActive(0);
      swipeTilt();
    };
    layout();
    // Where the sticky block pins, in viewport px. (offsetTop of a stuck sticky element is its
    // stuck spot, so measure from the heading above it.)
    const pinAt = () => {
      const natural = head.offsetTop + head.offsetHeight + parseFloat(getComputedStyle(head).marginBottom || 0) + parseFloat(getComputedStyle(sticky).marginTop || 0);
      return onex.getBoundingClientRect().top + natural;
    };
    const progress = () => (distance < 1 ? 0 : clamp((headH() - pinAt()) / distance));
    const pin = {
      on: false,
      frame(k) {
        if (mode !== 'pin') return;
        const p = progress();
        const raw = p * (n - 1), whole = Math.floor(raw), part = raw - whole;
        const target = Math.min(n - 1, whole + smooth(clamp((part - 0.3) / 0.4)));
        shown += (target - shown) * k;
        if (Math.abs(target - shown) < 0.0005) shown = target;
        cards.forEach((c, i) => {
          const d = i - shown, a = Math.abs(d), side = clamp(d, -1, 1);
          const x = side * 56 + Math.sign(d) * Math.max(0, a - 1) * 20;           // % of card width
          const z = -Math.min(a, 1) * 380 - Math.max(0, a - 1) * 200;            // px, never toward you
          const o = a > 1.8 ? clamp((2.6 - a) / 0.8) : 1;
          c.style.transform = `translateX(-50%) translate3d(${x.toFixed(2)}%, 0, ${z.toFixed(1)}px) rotateY(${(side * -42).toFixed(2)}deg)`;
          c.style.opacity = o.toFixed(3);
          c.style.visibility = o <= 0 ? 'hidden' : '';
          c.style.zIndex = String(50 - Math.round(a * 10));
          bodies[i].style.opacity = clamp(1 - a * 2.2).toFixed(3);
          c.style.pointerEvents = o > 0 ? 'auto' : 'none';
        });
        setActive(Math.round(shown));
      },
    };
    watch(onex, pin);
    const bring = (i) => {
      if (mode !== 'pin' || i === active) return false;
      window.scrollTo({ top: window.scrollY + (pinAt() - headH()) + distance * (i / (n - 1)), behavior: calm ? 'auto' : 'smooth' });
      return true;
    };
    cards.forEach((c, i) => {
      c.addEventListener('click', (e) => { if (bring(i)) e.preventDefault(); });
      c.addEventListener('focusin', () => bring(i));
    });
    row.addEventListener('scroll', () => {
      if (mode !== 'swipe') return;
      const max = row.scrollWidth - row.clientWidth;
      setActive(max > 0 ? Math.round((row.scrollLeft / max) * (n - 1)) : 0);
    }, { passive: true });
    touch.addEventListener?.('change', layout);
    window.addEventListener('resize', layout);
    window.addEventListener('load', measure);
  }
})();
