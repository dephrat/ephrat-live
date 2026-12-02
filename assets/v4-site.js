// ephrat.ai v4: the page shell's motion (hero wall, lit statement, strip, header).
// Every scroll effect is worked out from the scroll position each frame, so
// scrolling back up plays it backwards exactly. Visitors who ask for reduced
// motion get a still page (the CSS drops the tall pin tracks too).
(() => {
  const root = document.documentElement;
  // If anything below throws, drop to the still page rather than leave things hidden.
  window.addEventListener('error', () => root.classList.add('reduced'));

  const calm = root.classList.contains('reduced');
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

  // ---- Offer cards rise in, tied to where they sit on screen (both ways).
  const rise = [...document.querySelectorAll('.s-do-item')];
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
