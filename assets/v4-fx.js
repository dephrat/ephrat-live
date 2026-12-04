// ephrat.ai v4: the WebGL layer.
//  1. Hero: the headline drawn as a few thousand particles. They push away from the
//     mouse or a finger, and scrolling blows them out into depth (tied to scroll
//     position, so scrolling back up puts the headline back together exactly).
//  2. Contact: Call, Text and Email start as one molten blob and split into three
//     cards as the section arrives; a small blob follows the mouse and merges in.
// Both re-colour in a wave from the switcher when the palette changes.
// Reduced motion, no WebGL or a lost context: the plain page stays as it is.
(() => {
  const root = document.documentElement;
  if (root.classList.contains('reduced')) return;
  const V4 = window.V4 = window.V4 || { hero: 0 };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const lerp = (a, b, t) => a + (b - a) * t;
  const phone = window.matchMedia('(max-width: 760px)');
  const dprCap = () => Math.min(window.devicePixelRatio || 1, phone.matches ? 1.5 : 2);

  // ---- Palette, read from the CSS variables; the switcher's event starts a wave.
  const probe = document.createElement('i');
  probe.style.display = 'none';
  document.body.appendChild(probe);
  const col = (name) => {
    probe.style.color = getComputedStyle(root).getPropertyValue(name).trim() || '#fff';
    const m = getComputedStyle(probe).color.match(/[\d.]+/g) || [255, 255, 255];
    return [m[0] / 255, m[1] / 255, m[2] / 255];
  };
  const readPal = () => ({ ink: col('--ink'), acc: col('--accent'), bg: col('--bg') });
  const pal = { now: readPal(), old: null, x: 0, y: 0, t0: -1e9 };
  const WAVE_MS = 1100;
  // WebKit can run this before the stylesheet applies; read again once it has.
  const reread = () => { if (performance.now() - pal.t0 > WAVE_MS) pal.now = readPal(); };
  if (document.readyState !== 'complete') window.addEventListener('load', reread, { once: true });
  document.fonts && document.fonts.ready.then(reread);
  const users = [];
  document.addEventListener('ephrat:palette', (e) => {
    pal.old = pal.now; pal.now = readPal();
    pal.x = e.detail.x; pal.y = e.detail.y; pal.t0 = performance.now();
    users.forEach((u) => u());
  });
  // Wave uniform for a canvas whose top-left sits at (ox, oy) in the viewport: x, y, radius (or -1 when idle).
  const wave = (now, ox, oy) => {
    const t = (now - pal.t0) / WAVE_MS;
    if (!pal.old || t >= 1) return [0, 0, -1];
    const far = Math.hypot(innerWidth, innerHeight);
    return [pal.x - ox, pal.y - oy, far * (1 - Math.pow(1 - t, 3))];
  };
  const old = () => pal.old || pal.now;

  const compile = (gl, vs, fs) => {
    const mk = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      return sh;
    };
    const pr = gl.createProgram();
    gl.attachShader(pr, mk(gl.VERTEX_SHADER, vs));
    gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    const u = {};
    const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(pr, i); u[a.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(pr, a.name); }
    return { pr, u };
  };
  const context = (cv) => {
    try {
      return cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    } catch (e) { return null; }
  };

  // ======================= 1. Hero particle headline =======================
  (() => {
    const hero = document.querySelector('.s-hero');
    const track = document.querySelector('.s-hero-track');
    const h1 = document.getElementById('hero-title');
    const copy = hero && hero.querySelector('.s-hero-copy');
    if (!hero || !h1 || !copy || !track) return;
    const cv = document.createElement('canvas');
    cv.className = 's-gl s-gl-hero';
    cv.setAttribute('aria-hidden', 'true');
    hero.insertBefore(cv, copy);
    const gl = context(cv);
    if (!gl) { cv.remove(); return; }

    const VS = `
attribute vec2 aHome; attribute vec4 aR;
uniform vec2 uRes; uniform float uDpr, uS, uT, uPt, uPR; uniform vec2 uPtr;
uniform vec3 uInk, uAcc, uInkO, uAccO, uWave;
varying vec3 vCol; varying float vA;
void main() {
  vec2 p = aHome;
  vec2 d = p - uPtr; float dl = length(d) + .001;
  float f = max(0., 1. - dl / max(uPR, 1.));
  p += d / dl * f * f * uPR * .6;
  p += vec2(sin(uT * 1.7 + aR.x * 31.), cos(uT * 1.3 + aR.y * 29.)) * .45;
  float s = clamp((uS - aR.z * .35) / .65, 0., 1.); s = s * s * (3. - 2. * s);
  vec3 P = vec3(p, 0.) + vec3(aR.x * uRes.x * .75, aR.y * uRes.y * .75 - 60., 220. + aR.z * 640.) * s;
  vec2 c = uRes * .5; vec2 q = P.xy - c;
  float an = s * aR.x * 2.2; q = mat2(cos(an), -sin(an), sin(an), cos(an)) * q;
  float k = 900. / (900. - min(P.z, 860.));
  vec2 sp = c + q * k;
  gl_Position = vec4(sp / uRes * 2. - 1., 0., 1.); gl_Position.y = -gl_Position.y;
  gl_PointSize = uPt * uDpr * k;
  vA = 1. - smoothstep(.5, 1., s);
  float dw = length(sp - uWave.xy);
  float w = uWave.z < 0. ? 1. : step(dw, uWave.z);
  vCol = mix(mix(uInkO, uAccO, aR.w), mix(uInk, uAcc, aR.w), w);
  float ring = uWave.z < 0. ? 0. : exp(-abs(dw - uWave.z) / 26.);
  vCol = mix(vCol, uAcc, clamp(ring + f * .75 * (1. - aR.w) + s * .5, 0., 1.));
}`;
    const FS = `
precision mediump float;
varying vec3 vCol; varying float vA;
void main() {
  float r = length(gl_PointCoord - .5);
  float a = smoothstep(.5, .36, r) * vA;
  gl_FragColor = vec4(vCol * a, a);
}`;
    let prog;
    try { prog = compile(gl, VS, FS); } catch (e) { cv.remove(); return; }
    const { pr, u } = prog;
    const buf = gl.createBuffer();
    const aHome = gl.getAttribLocation(pr, 'aHome'), aR = gl.getAttribLocation(pr, 'aR');
    let count = 0, pt = 3, W = 0, H = 0, ready = false, lost = false;

    // Draw each character of the real h1 where the browser laid it out, then sample the pixels.
    const sample = () => {
      const keep = copy.style.transform;
      copy.style.transform = 'none';
      const hb = hero.getBoundingClientRect();
      W = Math.ceil(hb.width); H = Math.ceil(hb.height);
      const cs = getComputedStyle(h1);
      const fs = parseFloat(cs.fontSize);
      const off = document.createElement('canvas');
      off.width = W; off.height = H;
      const c = off.getContext('2d', { willReadFrequently: true });
      c.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
      c.textBaseline = 'alphabetic';
      const m = c.measureText('Hg');
      const asc = m.fontBoundingBoxAscent || fs * 0.92;
      const range = document.createRange();
      const walk = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walk.nextNode())) {
        c.fillStyle = n.parentElement.closest('.s-h1-acc') ? '#f00' : '#fff';
        for (let i = 0; i < n.data.length; i++) {
          const ch = n.data[i];
          if (/\s/.test(ch)) continue;
          range.setStart(n, i); range.setEnd(n, i + 1);
          const r = range.getClientRects()[0];
          if (r) c.fillText(ch, r.left - hb.left, r.top - hb.top + asc);
        }
      }
      copy.style.transform = keep;
      const g = Math.max(2, Math.round(fs / 30));
      pt = g * 1.18;
      const px = c.getImageData(0, 0, W, H).data;
      const out = [];
      for (let y = g / 2 | 0; y < H; y += g) {
        for (let x = g / 2 | 0; x < W; x += g) {
          const o = (y * W + x) * 4;
          if (px[o + 3] < 110) continue;
          out.push(x, y, Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random(), px[o + 1] < 128 ? 1 : 0);
        }
      }
      count = out.length / 6;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
      size();
    };
    const size = () => {
      const d = dprCap();
      cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    };

    let ptrX = -1e4, ptrY = -1e4, pr0 = 0, prT = 0, last = performance.now(), running = false, waveOn = false;
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (lost || !count) { if (running) requestAnimationFrame(frame); return; }
      pr0 += (prT - pr0) * (1 - Math.exp(-dt * 10));
      const s = clamp((V4.hero || 0) / 0.45);
      const wv = wave(now, 0, hero.getBoundingClientRect().top);
      waveOn = wv[2] >= 0;
      gl.viewport(0, 0, cv.width, cv.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (s < 1) {
        gl.useProgram(pr);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(aHome); gl.vertexAttribPointer(aHome, 2, gl.FLOAT, false, 24, 0);
        gl.enableVertexAttribArray(aR); gl.vertexAttribPointer(aR, 4, gl.FLOAT, false, 24, 8);
        gl.uniform2f(u.uRes, W, H);
        gl.uniform1f(u.uDpr, cv.width / W);
        gl.uniform1f(u.uS, s);
        gl.uniform1f(u.uT, now / 1000);
        gl.uniform1f(u.uPt, pt);
        gl.uniform1f(u.uPR, pr0);
        gl.uniform2f(u.uPtr, ptrX, ptrY);
        const o = old();
        gl.uniform3fv(u.uInk, pal.now.ink); gl.uniform3fv(u.uAcc, pal.now.acc);
        gl.uniform3fv(u.uInkO, o.ink); gl.uniform3fv(u.uAccO, o.acc);
        gl.uniform3fv(u.uWave, wv);
        gl.drawArrays(gl.POINTS, 0, count);
      }
      if (!ready) { ready = true; root.classList.add('gl-hero'); }
      if (running) requestAnimationFrame(frame);
    };
    new IntersectionObserver(([e]) => {
      const was = running; running = e.isIntersecting;
      if (running && !was) { last = performance.now(); requestAnimationFrame(frame); }
    }).observe(track);

    const local = (ev) => { const b = hero.getBoundingClientRect(); ptrX = ev.clientX - b.left; ptrY = ev.clientY - b.top; };
    hero.addEventListener('pointermove', (ev) => { local(ev); prT = ev.pointerType === 'mouse' ? 120 : 90; });
    hero.addEventListener('pointerdown', (ev) => { local(ev); prT = 90; });
    const away = () => { prT = 0; };
    hero.addEventListener('pointerleave', away);
    hero.addEventListener('pointerup', (ev) => { if (ev.pointerType !== 'mouse') away(); });
    hero.addEventListener('pointercancel', away);

    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; root.classList.remove('gl-hero'); });
    cv.addEventListener('webglcontextrestored', () => { location.reload(); });

    let t = 0, lastW = innerWidth;
    window.addEventListener('resize', () => {
      clearTimeout(t);
      // Phone address bars change the height while scrolling; only rebuild on a real width change.
      t = setTimeout(() => { if (innerWidth !== lastW || !phone.matches) { lastW = innerWidth; sample(); } else { const hb = hero.getBoundingClientRect(); H = Math.ceil(hb.height); size(); } }, 150);
    });
    const go = () => { try { sample(); } catch (e) { cv.remove(); root.classList.remove('gl-hero'); } };
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(go);
    users.push(() => { if (!running) requestAnimationFrame(frame); });
  })();

  // ======================= 2. Contact: molten ways =======================
  (() => {
    const sec = document.querySelector('.s-contact');
    const ways = sec && sec.querySelector('.s-ways');
    const cards = ways ? [...ways.querySelectorAll('.s-way')] : [];
    if (cards.length !== 3) return;
    const cv = document.createElement('canvas');
    cv.className = 's-gl s-gl-ways';
    cv.setAttribute('aria-hidden', 'true');
    sec.insertBefore(cv, sec.firstChild);
    const gl = context(cv);
    if (!gl) { cv.remove(); return; }
    const VS = 'attribute vec2 aP; void main(){ gl_Position = vec4(aP, 0., 1.); }';
    const FS = `
precision highp float;
uniform vec2 uRes; uniform float uDpr, uK, uGlow;
uniform vec4 uB[3]; uniform float uR[3];
uniform vec4 uD[6];
uniform vec3 uAcc, uInk, uAccO, uInkO, uWave;
float box(vec2 p, vec2 c, vec2 h, float r) { vec2 q = abs(p - c) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  float d = 1e5, wa = 0., ws = 0.;
  for (int i = 0; i < 3; i++) {
    float di = box(p, uB[i].xy, uB[i].zw, uR[i]);
    float h = clamp(.5 + .5 * (d - di) / uK, 0., 1.);
    d = mix(d, di, h) - uK * h * (1. - h);
    float w = exp(-max(di, 0.) * 3. / uK);
    ws += w; if (i == 0) wa += w;
  }
  for (int i = 0; i < 6; i++) {
    if (uD[i].z <= .5) continue;
    float di = length(p - uD[i].xy) - uD[i].z;
    float h = clamp(.5 + .5 * (d - di) / 26., 0., 1.);
    d = mix(d, di, h) - 26. * h * (1. - h);
    float w = exp(-max(di, 0.) * 3. / 26.) * .6;
    ws += w; wa += w * uD[i].w;
  }
  float t = wa / max(ws, 1e-4);
  float dw = length(p - uWave.xy);
  float nw = uWave.z < 0. ? 1. : step(dw, uWave.z);
  vec3 acc = mix(uAccO, uAcc, nw), ink = mix(uInkO, uInk, nw);
  vec3 c = mix(ink, acc, smoothstep(.35, .65, t));
  float a = clamp(.5 - d, 0., 1.);
  float glow = exp(-max(d, 0.) / 34.) * uGlow * (1. - a);
  float ring = uWave.z < 0. ? 0. : exp(-abs(dw - uWave.z) / 22.) * .9;
  vec3 col = c * a + acc * (glow + ring * (1. - a) * .5);
  float al = a + glow + ring * (1. - a) * .5;
  gl_FragColor = vec4(col, clamp(al, 0., 1.));
}`;
    let prog;
    try { prog = compile(gl, VS, FS); } catch (e) { cv.remove(); return; }
    const { pr, u } = prog;
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aP = gl.getAttribLocation(pr, 'aP');

    let final = [], W = 0, H = 0, M = [0, 0], lost = false, ready = false;
    const measure = () => {
      cards.forEach((c) => { c.style.transform = 'none'; });
      const sb = sec.getBoundingClientRect();
      W = Math.ceil(sb.width); H = Math.ceil(sb.height);
      const d = dprCap();
      cv.width = Math.round(W * d); cv.height = Math.round(H * d);
      final = cards.map((c) => {
        const b = c.getBoundingClientRect();
        return { x: b.left - sb.left + b.width / 2, y: b.top - sb.top + b.height / 2, hx: b.width / 2, hy: b.height / 2 };
      });
      const wb = ways.getBoundingClientRect();
      wH = wb.height;
      M = [wb.left - sb.left + Math.min(wb.width, 420) * 0.5, wb.top - sb.top + wb.height * 0.45];
      // Arrival finishes by the time the section sits under the header (where the Contact link lands).
      const headH = parseFloat(getComputedStyle(root).getPropertyValue('--head-h')) || 64;
      endAt = Math.max(innerHeight * 0.45, headH + (wb.top - sb.top) + 2);
      lastQ = -1;
    };
    let endAt = 400, lastQ = -1, wH = 0;
    const hov = [0, 0, 0], hovT = [0, 0, 0];
    cards.forEach((c, i) => {
      c.addEventListener('pointerenter', () => { hovT[i] = 1; kick(); });
      c.addEventListener('pointerleave', () => { hovT[i] = 0; kick(); });
      c.addEventListener('focus', () => { hovT[i] = 1; kick(); });
      c.addEventListener('blur', () => { hovT[i] = 0; kick(); });
    });
    let mx = -1e4, my = -1e4, mIn = 0, mInT = 0, lx = 0, ly = 0;
    sec.addEventListener('pointermove', (ev) => {
      if (ev.pointerType !== 'mouse') return;
      const b = sec.getBoundingClientRect();
      mx = ev.clientX - b.left; my = ev.clientY - b.top; mInT = 1; kick();
    });
    sec.addEventListener('pointerleave', () => { mInT = 0; kick(); });

    const B = new Float32Array(12), R = new Float32Array(3), Dr = new Float32Array(24);
    let running = false, visible = false, last = performance.now();
    const frame = (now) => {
      running = false;
      if (lost || !final.length) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const k = 1 - Math.exp(-dt * 12);
      const sb = sec.getBoundingClientRect();
      const top = ways.getBoundingClientRect().top;
      // The mass stays where the cards will be (never over the cream heading text, which would
      // vanish against it). It starts to split once it is fully on screen.
      const small0 = Math.min(...final.map((f) => Math.min(f.hx, f.hy)));
      const q = Math.max(smooth(Math.max(innerHeight - wH * 0.45 - small0 * 1.4, endAt + 180), endAt, top),
        scrollY >= document.documentElement.scrollHeight - innerHeight - 2 ? 1 : 0);
      let busy = false;
      for (let i = 0; i < 3; i++) { hov[i] += (hovT[i] - hov[i]) * k; if (Math.abs(hovT[i] - hov[i]) > 0.002) busy = true; }
      mIn += (mInT - mIn) * k; if (Math.abs(mInT - mIn) > 0.002) busy = true;
      lx += (mx - lx) * (1 - Math.exp(-dt * 9)); ly += (my - ly) * (1 - Math.exp(-dt * 9));
      if (Math.hypot(mx - lx, my - ly) > 0.5) busy = true;
      const small = Math.min(...final.map((f) => Math.min(f.hx, f.hy)));
      const lean = [clamp((lx - M[0]) * 0.03, -18, 18) * mIn * (1 - q * 0.6), clamp((ly - M[1]) * 0.03, -18, 18) * mIn * (1 - q * 0.6)];
      final.forEach((f, i) => {
        const e = smooth(0.08 + i * 0.12, 0.7 + i * 0.1, q);
        const grow = hov[i] * 6;
        const cx = lerp(M[0] + (i - 1) * 14, f.x, e) + lean[0], cy = lerp(M[1] + (i - 1) * 10, f.y, e) + lean[1];
        const hx = lerp(small * 0.9, f.hx, e) + grow, hy = lerp(small * 0.9, f.hy, e) + grow;
        B.set([cx, cy, hx, hy], i * 4);
        R[i] = lerp(small * 0.9, 22, e) + grow * 0.5;
        if (q !== lastQ) {
          cards[i].style.transform = `translate(${(cx - f.x - lean[0]).toFixed(1)}px, ${(cy - f.y - lean[1]).toFixed(1)}px) scale(${(hx / (f.hx + grow)).toFixed(3)}, ${(hy / (f.hy + grow)).toFixed(3)})`;
          cards[i].style.setProperty('--q', smooth(0.7, 1, e).toFixed(3));
        }
      });
      lastQ = q;
      // Droplets orbit the mass while it is molten, then drain away; one follows the mouse.
      const t = now / 1000, molten = 1 - smooth(0.55, 0.95, q);
      for (let i = 0; i < 5; i++) {
        const a = t * (0.5 + i * 0.17) + i * 1.9, rr = (60 + i * 26) * (0.4 + q);
        Dr.set([M[0] + Math.cos(a) * rr * 1.6, M[1] + Math.abs(Math.sin(a * 1.3)) * rr * 0.45, (10 + i * 4) * molten, i % 2], i * 4);
      }
      Dr.set([lx, ly, 16 * mIn * (phone.matches ? 0 : 1), 1], 20);
      if (molten > 0.001) busy = true;
      const wv = wave(now, sb.left, sb.top);
      if (wv[2] >= 0) busy = true;

      gl.viewport(0, 0, cv.width, cv.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(pr);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(u.uRes, W, H);
      gl.uniform1f(u.uDpr, cv.width / W);
      gl.uniform1f(u.uK, lerp(46, 3, smooth(0.3, 1, q)));
      gl.uniform1f(u.uGlow, 0.35);
      gl.uniform4fv(u.uB, B); gl.uniform1fv(u.uR, R); gl.uniform4fv(u.uD, Dr);
      const o = old();
      gl.uniform3fv(u.uAcc, pal.now.acc); gl.uniform3fv(u.uInk, pal.now.ink);
      gl.uniform3fv(u.uAccO, o.acc); gl.uniform3fv(u.uInkO, o.ink);
      gl.uniform3fv(u.uWave, wv);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!ready) { ready = true; root.classList.add('gl-ways'); }
      if (busy && visible) kick();
    };
    const kick = () => { if (!running && visible) { running = true; requestAnimationFrame(frame); } };
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) { last = performance.now(); kick(); }
    }, { rootMargin: '200px 0px' }).observe(sec);
    window.addEventListener('scroll', kick, { passive: true });
    let rt = 0;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { measure(); kick(); }, 150); });
    cv.addEventListener('webglcontextlost', (e) => {
      e.preventDefault(); lost = true; root.classList.remove('gl-ways');
      cards.forEach((c) => { c.style.transform = ''; c.style.removeProperty('--q'); });
    });
    users.push(kick);
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => {
      try { measure(); kick(); } catch (e) { cv.remove(); }
    });
  })();
})();
