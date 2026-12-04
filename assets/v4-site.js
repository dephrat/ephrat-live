// ephrat.ai v4: the page shell's motion (hero wall, lit statement, strip, header).
// Every scroll effect is worked out from the scroll position each frame, so
// scrolling back up plays it backwards exactly. Visitors who ask for reduced
// motion get a still page (the CSS drops the tall pin tracks too).
(() => {
  const root = document.documentElement;
  // If anything below throws, drop to the still page rather than leave things hidden.
  window.addEventListener('error', () => root.classList.add('reduced'));

  const calm = root.classList.contains('reduced');
  const V4 = window.V4 = window.V4 || { hero: 0 };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;

  // Progress through a pin: 0 when the track's top reaches the top of the
  // screen, 1 when its bottom reaches the bottom.
  const pinProgress = (track, pinned) => {
    const box = track.getBoundingClientRect();
    const run = box.height - pinned.offsetHeight;
    return run > 1 ? clamp(-box.top / run) : 0;
  };

  // Header turns solid once the hero has scrolled past.
  const head = document.getElementById('head');
  const solidHead = () => head && head.classList.toggle('is-solid', window.scrollY > window.innerHeight * 2.2 || (calm && window.scrollY > 40));
  window.addEventListener('scroll', solidHead, { passive: true });
  solidHead();

  // Kinds-of-business strip: drifts left, a finger or mouse can drag and fling it.
  // (Recipe from Marketing Warehouse: loop is half the row, measured outside the frame loop.)
  document.querySelectorAll('.s-row').forEach((row) => {
    const inner = row.querySelector('.s-row-in');
    if (!inner) return;
    inner.innerHTML += inner.innerHTML; // two copies make the loop
    inner.querySelectorAll('span').forEach((s, i) => { if (i >= inner.children.length / 2) s.setAttribute('aria-hidden', 'true'); });
    if (calm) return;
    const dir = Number(row.dataset.dir) || -1;
    let loop = inner.scrollWidth / 2;
    const measure = () => { loop = inner.scrollWidth / 2; };
    window.addEventListener('resize', measure);
    document.fonts && document.fonts.ready.then(measure);
    let x = 0, fling = 0, dragging = false, lastX = 0, lastT = 0, hover = false, onScreen = false, last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!dragging) {
        x += (hover ? 0 : dir * 28 * dt) + fling * dt;
        fling *= Math.pow(0.04, dt);
      }
      if (loop > 0) { x %= loop; if (x > 0) x -= loop; }
      inner.style.transform = `translate3d(${x}px,0,0)`;
      if (onScreen || dragging) requestAnimationFrame(tick);
    };
    new IntersectionObserver(([e]) => {
      const was = onScreen; onScreen = e.isIntersecting;
      if (onScreen && !was) { last = performance.now(); requestAnimationFrame(tick); }
    }).observe(row);
    row.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
    row.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hover = false; });
    row.addEventListener('pointerdown', (e) => {
      dragging = true; fling = 0; lastX = e.clientX; lastT = performance.now();
      row.classList.add('is-drag'); row.setPointerCapture(e.pointerId);
    });
    row.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const now = performance.now(), dx = e.clientX - lastX;
      x += dx; fling = clamp(dx / Math.max(0.008, (now - lastT) / 1000), -2500, 2500);
      lastX = e.clientX; lastT = now;
    });
    const end = () => { if (!dragging) return; dragging = false; row.classList.remove('is-drag'); last = performance.now(); requestAnimationFrame(tick); };
    row.addEventListener('pointerup', end);
    row.addEventListener('pointercancel', end);
  });

  if (calm) return;

  // ---- Hero: a tilted wall of real site screens. Scrolling flattens it and
  // zooms into Don Morley's site; scrolling up tilts it back. At rest the
  // columns bob gently; on phones a sideways drag pans the wall.
  const track = document.querySelector('.s-hero-track');
  const hero = document.querySelector('.s-hero');
  const plane = document.querySelector('.s-plane');
  if (track && hero && plane) {
    const cols = [...plane.querySelectorAll('.s-col')];
    const tiles = [...plane.querySelectorAll('.s-tile')];
    const main = plane.querySelector('.s-tile-main');
    const copy = hero.querySelector('.s-hero-copy');
    const scrim = hero.querySelector('.s-scrim');
    const endCap = hero.querySelector('.s-hero-end');
    const cue = hero.querySelector('.s-cue');
    const phone = window.matchMedia('(max-width: 760px)');
    const COL_START = [8, 0, -10];  // % of each column's height at the top
    let shown = 0, mx = 0, my = 0, tx = 0, ty = 0, pan = 0, panTarget = 0;
    let last = performance.now(), running = false;

    // Final size of Don's tile: as wide as fits, never wider than its file (1600px).
    const endScale = () => {
      const tw = main.offsetWidth || 1;
      const fit = Math.min(window.innerWidth * (phone.matches ? 0.9 : 0.8), (window.innerHeight - 160) * 1.6, 1600);
      return fit / tw;
    };

    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const p = pinProgress(track, hero);
      const k = 1 - Math.exp(-dt * 18);
      shown += (p - shown) * k;
      V4.hero = shown;
      mx += (tx - mx) * k; my += (ty - my) * k;
      panTarget *= Math.pow(0.25, dt);           // a dragged wall drifts back to centre
      pan += (panTarget - pan) * k;

      const e = smooth(0.12, 0.92, shown);       // flatten + zoom
      const rest = 1 - e;
      const bob = Math.sin(now / 1600);
      const [ox, oy] = phone.matches ? [6, -18] : [14, 4];
      const s = lerp(1.05, endScale(), e);
      plane.style.transform =
        `translate(-50%, -50%) translate3d(${ox * rest + pan * rest * 0.06}%, ${oy * rest}%, 0) ` +
        `rotateX(${48 * rest - my * 4 * rest}deg) rotateZ(${-24 * rest + mx * 3 * rest}deg) scale(${s})`;
      cols.forEach((c, i) => {
        const y = COL_START[i] * rest + (i === 1 ? 0 : bob * 1.6 * (i ? -1 : 1) * rest);
        c.style.transform = `translateY(${y}%)`;
      });
      tiles.forEach((t) => {
        t.style.opacity = t === main ? lerp(0.9, 1, e).toFixed(3) : (0.55 * (1 - smooth(0.5, 0.95, shown))).toFixed(3);
      });
      const out = smooth(0.08, 0.38, shown);     // the hook rises away
      copy.style.opacity = (1 - out).toFixed(3);
      copy.style.transform = `translateY(${-out * 60}px)`;
      copy.style.visibility = out > 0.98 ? 'hidden' : 'visible';
      scrim.style.opacity = (1 - smooth(0.2, 0.6, shown)).toFixed(3);
      endCap.style.opacity = smooth(0.82, 0.97, shown).toFixed(3);
      if (shown > 0.6) {
        const h = hero.offsetHeight, under = h / 2 + (main.offsetHeight * endScale()) / 2 + 14;
        endCap.style.bottom = 'auto';
        endCap.style.top = Math.min(under, h - endCap.offsetHeight - 16).toFixed(1) + 'px';
      }
      if (cue) cue.style.opacity = (1 - smooth(0, 0.06, shown)).toFixed(3);
      if (running) requestAnimationFrame(frame);
    };

    new IntersectionObserver(([entry]) => {
      const was = running; running = entry.isIntersecting;
      if (running && !was) { last = performance.now(); requestAnimationFrame(frame); }
    }).observe(track);

    hero.addEventListener('pointermove', (ev) => {
      if (ev.pointerType !== 'mouse') return;
      const b = hero.getBoundingClientRect();
      tx = (ev.clientX - b.left) / b.width - 0.5;
      ty = (ev.clientY - b.top) / b.height - 0.5;
    });
    // Phones: drag sideways to pan the wall (vertical stays a normal scroll).
    hero.style.touchAction = 'pan-y';
    let startX = null, startPan = 0;
    hero.addEventListener('pointerdown', (ev) => {
      if (ev.pointerType === 'mouse' || ev.target.closest('a')) return;
      startX = ev.clientX; startPan = panTarget;
    });
    hero.addEventListener('pointermove', (ev) => {
      if (startX === null) return;
      panTarget = clamp(startPan + (ev.clientX - startX) * 0.6, -220, 220);
    });
    const release = () => { startX = null; };
    hero.addEventListener('pointerup', release);
    hero.addEventListener('pointercancel', release);
  }

  // ---- Offer statement: words light up as you scroll through the pin, and
  // go dark again on the way back up.
  const sayTrack = document.querySelector('.s-say-track');
  const say = document.querySelector('.s-say');
  const text = document.querySelector('.s-say-text');
  if (sayTrack && say && text) {
    const HOT = /^(own|look,|phone,|tap)/;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            const w = document.createElement('span');
            w.className = 'w';
            if (HOT.test(part)) w.dataset.hot = '1';
            w.textContent = part;
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        }
      });
    };
    text.setAttribute('aria-label', text.textContent.replace(/\s+/g, ' ').trim());
    walk(text);
    const words = [...text.querySelectorAll('.w')];
    words.forEach((w) => w.setAttribute('aria-hidden', 'true'));
    let lit = -1;
    const update = () => {
      const p = pinProgress(sayTrack, say);
      const n = Math.round(smooth(0.05, 0.8, p) * words.length);
      if (n === lit) return;
      lit = n;
      words.forEach((w, i) => {
        const on = i < n;
        w.classList.toggle('on', on && !w.dataset.hot);
        w.classList.toggle('hot', on && !!w.dataset.hot);
      });
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  // ---- Offer statement lens: words near the mouse lift and grow.
  if (say && text) {
    const words = [...text.querySelectorAll('.w')];
    let raf = 0, px = -1e4, py = -1e4;
    const lens = () => {
      raf = 0;
      words.forEach((w) => {
        const b = w.getBoundingClientRect();
        const d = Math.hypot(b.left + b.width / 2 - px, b.top + b.height / 2 - py);
        const f = Math.max(0, 1 - d / 220);
        const e = f * f * (3 - 2 * f);
        w.style.setProperty('--lens', e.toFixed(3));
      });
    };
    say.addEventListener('pointermove', (ev) => {
      if (ev.pointerType !== 'mouse') return;
      px = ev.clientX; py = ev.clientY;
      if (!raf) raf = requestAnimationFrame(lens);
    });
    say.addEventListener('pointerleave', () => { px = py = -1e4; if (!raf) raf = requestAnimationFrame(lens); });
  }

  // ---- Offer cards: a pinned 3D fly-through. Scroll moves the camera down a
  // tunnel; each card holds at the front for a moment, then flies past.
  const flyTrack = document.querySelector('.s-fly-track');
  const fly = document.querySelector('.s-fly');
  const cards = [...document.querySelectorAll('.s-do-item')];
  const rings = [...document.querySelectorAll('.s-ring')];
  if (flyTrack && fly && cards.length) {
    flyTrack.classList.add('is-on');
    const n = cards.length;
    const narrow = window.matchMedia('(max-width: 760px)');
    let drawn = -1;
    const flyFrame = () => {
      const p = pinProgress(flyTrack, fly);
      if (Math.abs(p - drawn) < 1e-4) return;
      drawn = p;
      const D = narrow.matches ? 520 : 760;
      const x = lerp(-0.9, n - 0.05, p);
      const cam = Math.floor(x) + smooth(0.3, 1, x - Math.floor(x));
      cards.forEach((c, i) => {
        const z = (cam - i) * D;
        const side = (i % 2 ? 1 : -1) * (narrow.matches ? 3 : 16);
        const far = clamp(-z / (2 * D));
        const o = smooth(-2.4 * D, -0.7 * D, z) * (1 - smooth(30, 150, z));
        c.style.transform = `translate(-50%, -50%) translate3d(${(side * far).toFixed(2)}vw, ${(far * 6).toFixed(2)}vh, ${z.toFixed(1)}px) rotateY(${(-side * far * 1.4).toFixed(2)}deg)`;
        c.style.opacity = o.toFixed(3);
        c.style.visibility = o < 0.01 ? 'hidden' : 'visible';
        c.style.setProperty('--front', (1 - smooth(0, 0.6 * D, Math.abs(z))).toFixed(3));
      });
      rings.forEach((r, i) => {
        const gap = D * 0.5, span = gap * rings.length;
        let z = (((cam * D + i * gap) % span) + span) % span - span + gap * 0.6;
        const o = smooth(-span + gap, -span * 0.4, z) * (1 - smooth(-gap * 0.4, gap * 0.5, z));
        r.style.transform = `translate(-50%, -50%) translateZ(${z.toFixed(1)}px)`;
        r.style.opacity = (o * 0.9).toFixed(3);
      });
    };
    let flyOn = false;
    const flyLoop = () => { flyFrame(); if (flyOn) requestAnimationFrame(flyLoop); };
    new IntersectionObserver(([e]) => {
      const was = flyOn; flyOn = e.isIntersecting;
      if (flyOn && !was) requestAnimationFrame(flyLoop);
    }).observe(flyTrack);
    window.addEventListener('resize', () => { drawn = -1; flyFrame(); });
    flyFrame();
  }

  // ---- (No-fly fallback) offer cards rise in, tied to where they sit on screen (both ways).
  const rise = flyTrack ? [] : [...document.querySelectorAll('.s-do-item')];
  rise.forEach((el) => el.classList.add('s-rise'));
  const riseUpdate = () => {
    const h = window.innerHeight;
    rise.forEach((el) => {
      const top = el.getBoundingClientRect().top;
      el.style.setProperty('--r', smooth(h * 0.98, h * 0.72, top).toFixed(3));
    });
  };
  window.addEventListener('scroll', riseUpdate, { passive: true });
  window.addEventListener('resize', riseUpdate);
  riseUpdate();
})();

// Colour switcher: swaps the palette by setting data-palette on <html>.
// The head script applies a saved choice before first paint; storage may be blocked.
(() => {
  const root = document.documentElement;
  const btn = document.querySelector('.s-pal-btn');
  const menu = document.getElementById('pal');
  if (!btn || !menu) return;
  const tones = { ember: '#0f0e0c', paper: '#f6f2ea', moss: '#0c120f', harbour: '#0b0f18' };
  const meta = document.querySelector('meta[name=theme-color]');
  const radios = [...menu.querySelectorAll('input')];
  const now = root.getAttribute('data-palette') || 'ember';
  radios.forEach((r) => { r.checked = r.value === now; });

  const calm = root.classList.contains('reduced');
  const cur = () => root.getAttribute('data-palette') || 'ember';
  const set = (k) => {
    if (k === 'ember') root.removeAttribute('data-palette'); else root.setAttribute('data-palette', k);
    if (meta) meta.setAttribute('content', tones[k]);
  };
  // An ink blot: a wobbly circle as a clip-path polygon (same point count every frame, so it tweens).
  const blot = (cx, cy, r, seed) => {
    const pts = [];
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const w = 1 + 0.11 * Math.sin(a * 5 + seed) + 0.06 * Math.sin(a * 9 - seed * 1.7) + 0.035 * Math.sin(a * 17 + seed * 2.9);
      pts.push(`${(cx + Math.cos(a) * r * w).toFixed(1)}px ${(cy + Math.sin(a) * r * w).toFixed(1)}px`);
    }
    return `polygon(${pts.join(',')})`;
  };
  const flood = (cx, cy) => {
    const far = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)) * 1.3;
    const frames = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      frames.push({ clipPath: blot(cx, cy, Math.max(1, far * e), t * 5), offset: t });
    }
    return frames;
  };
  let vt = null, pending = null;
  const apply = (k) => {
    // Starting a transition while one runs crashes Chrome, so a pick made during the
    // flood waits and is applied instantly when it ends.
    if (vt) { pending = k; try { localStorage.setItem('ephrat-palette', k); } catch (e) {} return; }
    const from = cur();
    if (k === from) return;
    try { localStorage.setItem('ephrat-palette', k); } catch (e) {}
    const b = btn.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    const tell = () => document.dispatchEvent(new CustomEvent('ephrat:palette', { detail: { palette: k, from, x, y } }));
    if (calm) { set(k); tell(); return; }
    if (document.startViewTransition) {
      vt = document.startViewTransition(() => { set(k); tell(); });
      vt.ready.then(() => {
        const o = { duration: 950, easing: 'linear', fill: 'both' };
        root.animate(flood(x, y), { ...o, pseudoElement: '::view-transition-new(root)' });
        root.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(.93)', opacity: 0.35 }],
          { ...o, easing: 'cubic-bezier(.7,0,.2,1)', pseudoElement: '::view-transition-old(root)' });
      }).catch(() => {});
      vt.finished.finally(() => {
        vt = null;
        const p = pending; pending = null;
        if (p && p !== cur()) {
          const was = cur();
          set(p);
          document.dispatchEvent(new CustomEvent('ephrat:palette', { detail: { palette: p, from: was, x, y } }));
        }
      });
      return;
    }
    // No View Transitions: an overlay in the new background floods out, then the page swaps under it.
    const ink = document.createElement('div');
    ink.className = 's-ink';
    ink.style.background = tones[k];
    document.body.appendChild(ink);
    const a = ink.animate(flood(x, y), { duration: 700, easing: 'linear', fill: 'both' });
    a.finished.then(() => {
      set(k); tell();
      return ink.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'both' }).finished;
    }).catch(() => set(k)).finally(() => ink.remove());
  };
  const open = (yes) => {
    menu.hidden = !yes;
    btn.setAttribute('aria-expanded', String(yes));
    if (yes) (radios.find((r) => r.checked) || radios[0]).focus();
  };
  btn.addEventListener('click', () => open(menu.hidden));
  radios.forEach((r) => r.addEventListener('change', () => apply(r.value)));
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); open(false); btn.focus(); }
  });
  document.addEventListener('click', (e) => { if (!menu.hidden && !e.target.closest('.s-pal')) open(false); });
  document.addEventListener('focusin', (e) => { if (!menu.hidden && !e.target.closest('.s-pal')) open(false); });
  // Safari's Tab skips links, so focus can land on the body with no focusin.
  // A press inside the menu can also blur with no target in Safari, so skip those.
  const box = btn.closest('.s-pal');
  let pressed = false;
  box.addEventListener('pointerdown', () => { pressed = true; });
  document.addEventListener('pointerup', () => setTimeout(() => { pressed = false; }, 0));
  box.addEventListener('focusout', (e) => {
    if (menu.hidden || pressed || (e.relatedTarget && box.contains(e.relatedTarget))) return;
    setTimeout(() => { if (!menu.hidden && !pressed && !box.contains(document.activeElement)) open(false); }, 0);
  });
})();
