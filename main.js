/* ==========================================================================
   Eugenia — main logic
   Text comes from content.js (window.CONTENT). Nothing to edit here for copy.
   ========================================================================== */
(() => {
  'use strict';

  const C = window.CONTENT;
  const $ = (sel, root = document) => root.querySelector(sel);
  const rand = (a, b) => a + Math.random() * (b - a);
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // one knob to compress every duration when the user prefers less motion
  const T = (s) => (reduceMotion ? Math.min(s, 0.4) : s);

  /* ------------------------------------------------------------------------
     Fill text from content.js
     ------------------------------------------------------------------------ */
  const lookup = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), C);
  document.querySelectorAll('[data-text]').forEach((el) => {
    const v = lookup(el.dataset.text);
    if (typeof v === 'string') el.textContent = v;
  });
  document.title = C.meta.title;

  /* ------------------------------------------------------------------------
     Sky: a blue dusk over a still pool. A waterfall pours into it, soft lights
     and a few hearts drift up, and the water mirrors all of it.
     ------------------------------------------------------------------------ */
  const Sky = (() => {
    const canvas = $('#sky');
    const ctx = canvas.getContext('2d');
    const PINK = '247,168,200';
    const ROSE = '244,143,177';
    const BLUE = '126,200,242';
    const MIST = '232,244,255';

    let w = 0, h = 0, dpr = 1, horizon = 0;
    let ripples = [], rings = [], orbs = [], hearts = [], streaks = [], foam = [], puffs = [];
    let rockets = [], sparks = [], blooms = [];
    let skyGrad, seaGrad, lineGrad, hills, body;
    let backdrop = null, backdropWarm = -1;   // the still scenery, painted once
    const fall = { cx: 0, wt: 0, wb: 0 };
    let lastArea = 0;
    let last = performance.now();
    let time = 0;
    let nextRing = 0;

    const par = { x: 0, y: 0, tx: 0, ty: 0 };   // pointer / tilt parallax
    const cam = { y: 0 };                       // how far the story has gone (tweened by scenes)
    let hasOrientation = false;

    // the further into the story, the warmer the light
    const warmth = () => 0.4 + 0.6 * Math.min(1, Math.max(0, cam.y / 300));

    /* ---- the waterfall's shape: narrow at the top, spreading as it falls ---- */
    const widthAt = (t) => fall.wt + (fall.wb - fall.wt) * Math.pow(t, 1.3);
    const fallX = (u, y) => fall.cx + (u - 0.5) * widthAt(Math.max(0, Math.min(1, y / horizon)));

    function layoutFall() {
      const wide = w >= 768;
      fall.cx = w * (wide ? 0.85 : 0.76);
      fall.wt = w * (wide ? 0.05 : 0.12);
      fall.wb = w * (wide ? 0.1 : 0.22);
    }

    // the body of the falling water, painted once per size: vertical ribbons, softer at the edges
    function buildFall() {
      const pad = 8;
      const W = Math.ceil(fall.wb + pad * 2);
      const c = document.createElement('canvas');
      c.width = W;
      c.height = Math.max(1, horizon);
      const g = c.getContext('2d');
      const ox = fall.cx - W / 2;
      const R = 24;
      for (let k = 0; k < R; k++) {
        const u0 = k / R;
        const u1 = (k + 1) / R;
        const side = Math.sin(Math.PI * (u0 + u1) / 2);
        const a = (0.05 + Math.random() * 0.13) * (0.3 + 0.7 * side);
        const grd = g.createLinearGradient(0, 0, 0, horizon);
        grd.addColorStop(0, `rgba(${MIST},0)`);
        grd.addColorStop(0.14, `rgba(${MIST},${a * 0.75})`);
        grd.addColorStop(0.75, `rgba(${MIST},${a})`);
        grd.addColorStop(1, `rgba(${MIST},${Math.min(0.5, a * 1.6)})`);
        g.fillStyle = grd;
        g.beginPath();
        const steps = 20;
        for (let s = 0; s <= steps; s++) { const y = (s / steps) * horizon; g.lineTo(fallX(u0, y) - ox, y); }
        for (let s = steps; s >= 0; s--) { const y = (s / steps) * horizon; g.lineTo(fallX(u1, y) - ox + 0.5, y); }
        g.closePath();
        g.fill();
      }
      body = { c, ox, W };
    }

    /* ---- things that move ---- */
    function makeStreak(anywhere) {
      return {
        u: Math.random(),
        y: anywhere ? rand(0, horizon) : rand(-140, -10),
        len: rand(26, 110) * (h / 800),
        v: rand(0.42, 0.75) * h,
        b: (Math.random() * 3) | 0            // brightness bucket, so they draw in three strokes
      };
    }
    function makeOrb(anywhere) {
      const z = rand(0.35, 1);
      const tints = [PINK, PINK, BLUE, BLUE, MIST];
      return {
        x: rand(0, w), y: anywhere ? rand(horizon * 0.05, horizon) : horizon + 40,
        z, r: rand(22, 80) * z, tint: tints[(Math.random() * tints.length) | 0],
        a: rand(0.06, 0.17), vy: -rand(3, 8) * z, ph: rand(0, 6.28), sw: rand(6, 22)
      };
    }
    function makeHeart(anywhere) {
      return {
        x: rand(0.04, 0.96) * w, y: anywhere ? rand(horizon * 0.3, horizon) : horizon - 6,
        s: rand(8, 17), vy: -rand(9, 17), ph: rand(0, 6.28), a: rand(0.28, 0.6)
      };
    }
    function makeFoam() {
      return { x: fall.cx + rand(-0.5, 0.5) * fall.wb, y: horizon, vx: rand(-30, 30), vy: -rand(50, 170), r: rand(0.8, 2) };
    }
    function makePuff(anywhere) {
      return {
        x: fall.cx + rand(-0.6, 0.6) * fall.wb, y: horizon - (anywhere ? rand(0, 60) : rand(0, 10)),
        s: rand(70, 150) * (w < 768 ? 0.8 : 1.2), vy: -rand(5, 12), t: anywhere ? rand(0, 6) : 0, max: rand(5, 8)
      };
    }

    function seed() {
      const area = w * h;
      if (lastArea && Math.abs(area - lastArea) / lastArea < 0.25) return;   // mobile URL bar: keep everything
      lastArea = area;
      const small = w < 768;
      streaks = Array.from({ length: Math.min(150, Math.round(fall.wb / 1.6)) }, () => makeStreak(true));
      orbs = Array.from({ length: small ? 10 : 16 }, () => makeOrb(true));
      hearts = Array.from({ length: small ? 6 : 9 }, () => makeHeart(true));
      foam = Array.from({ length: small ? 26 : 40 }, makeFoam);
      puffs = Array.from({ length: 7 }, () => makePuff(true));
      ripples = Array.from({ length: Math.round(w / 22) }, () => ({
        x: Math.random() * w,
        d: Math.pow(Math.random(), 1.4),   // 0 = at the shore line, 1 = near the viewer
        len: rand(14, 70),
        ph: Math.random() * Math.PI * 2,
        sp: rand(0.2, 0.6),
        pink: Math.random() < 0.35
      }));
    }

    function buildScenery() {
      skyGrad = ctx.createLinearGradient(0, 0, 0, horizon);
      skyGrad.addColorStop(0, '#0B1F42');
      skyGrad.addColorStop(0.5, '#15376A');
      skyGrad.addColorStop(1, '#2A5A8F');

      seaGrad = ctx.createLinearGradient(0, horizon, 0, h);
      seaGrad.addColorStop(0, '#1A4677');
      seaGrad.addColorStop(1, '#0A1E3C');

      lineGrad = ctx.createLinearGradient(0, 0, w, 0);
      lineGrad.addColorStop(0, 'rgba(232,244,255,0)');
      lineGrad.addColorStop(0.5, 'rgba(232,244,255,0.35)');
      lineGrad.addColorStop(1, 'rgba(232,244,255,0)');

      // soft hills on the far shore, so this is a place and not open space
      hills = new Path2D();
      hills.moveTo(0, horizon + 1);
      for (let x = 0; x <= w + 8; x += 8) {
        const y = horizon - h * (0.024
          + 0.02 * (0.5 + 0.5 * Math.sin(x * 0.0055 + 1.2))
          + 0.01 * Math.sin(x * 0.017 + 0.4)
          + 0.004 * Math.sin(x * 0.06));
        hills.lineTo(x, y);
      }
      hills.lineTo(w + 8, horizon + 1);
      hills.closePath();
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);   // the scenery is soft; this saves a lot of work on phones
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      horizon = Math.round(h * (w < 768 ? 0.8 : 0.78));
      // let the layout know where the water starts (the letters float on it)
      document.documentElement.style.setProperty('--horizon', `${horizon}px`);
      layoutFall();
      buildScenery();
      buildFall();
      backdropWarm = -1;
      seed();
    }

    // pre-rendered soft glow per tint (a radial falloff, not a hard disc)
    const halos = {};
    function halo(tint) {
      if (halos[tint]) return halos[tint];
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d');
      const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grd.addColorStop(0, `rgba(${tint},0.55)`);
      grd.addColorStop(0.25, `rgba(${tint},0.18)`);
      grd.addColorStop(1, `rgba(${tint},0)`);
      g.fillStyle = grd;
      g.fillRect(0, 0, 64, 64);
      return (halos[tint] = c);
    }

    // sky, hills, the body of the waterfall and the pool: they only change when the light warms
    function paintBackdrop(warm) {
      backdrop = backdrop || document.createElement('canvas');
      backdrop.width = canvas.width;
      backdrop.height = canvas.height;
      backdropWarm = warm;
      const g = backdrop.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const put = (img, x, y, s, a, op) => {
        g.globalCompositeOperation = op || 'source-over';
        g.globalAlpha = a;
        g.drawImage(img, x - s / 2, y - s / 2, s, s);
      };
      const glow = Math.max(w, h) * 1.5;
      const seaDepth = h - horizon;
      const reset = () => { g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };

      // a rose glow rising from where the water falls
      g.fillStyle = skyGrad;
      g.fillRect(0, 0, w, horizon);
      put(halo(ROSE), fall.cx - w * 0.08, horizon, glow, 0.5 * warm);
      put(halo(BLUE), w * 0.2, horizon * 0.15, glow * 0.8, 0.22);
      reset();
      g.fillStyle = 'rgba(14,38,72,0.92)';
      g.fill(hills);
      g.drawImage(body.c, body.ox, 0);
      put(halo(MIST), fall.cx, horizon * 0.04, fall.wt * 4, 0.35, 'lighter');

      // the pool, with the far shore mirrored and squashed in it
      reset();
      g.fillStyle = seaGrad;
      g.fillRect(0, horizon, w, seaDepth);
      g.save();
      g.setTransform(dpr, 0, 0, -0.55 * dpr, 0, 1.55 * horizon * dpr);
      g.fillStyle = 'rgba(10,30,58,0.6)';
      g.fill(hills);
      g.restore();
      put(halo(ROSE), fall.cx - w * 0.08, horizon + seaDepth * 0.2, glow * 0.6, 0.28 * warm);
      put(halo(MIST), fall.cx, horizon, fall.wb * 2.6, 0.55, 'lighter');
      reset();
    }

    // a small glowing heart, drawn once
    const heartImg = (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d');
      g.translate(32, 36);
      g.shadowColor = `rgba(${ROSE},0.95)`;
      g.shadowBlur = 12;
      g.fillStyle = 'rgba(255,205,224,0.95)';
      g.beginPath();
      g.moveTo(0, 12);
      g.bezierCurveTo(-4, 8, -18, 0, -18, -8);
      g.bezierCurveTo(-18, -16, -8, -20, 0, -12);
      g.bezierCurveTo(8, -20, 18, -16, 18, -8);
      g.bezierCurveTo(18, 0, 4, 8, 0, 12);
      g.fill();
      return c;
    })();

    const sprite = (img, x, y, s, a) => {
      if (a <= 0.003) return;
      ctx.globalAlpha = a;
      ctx.drawImage(img, x - s / 2, y - s / 2, s, s);
    };

    function frame(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      time += dt;
      const move = reduceMotion ? 0 : dt;

      // ease parallax toward its target
      if (!reduceMotion) {
        if (!hasOrientation && matchMedia('(hover: none)').matches) {
          // phones without orientation data: a very slow sway
          par.tx = Math.sin(time * 0.11) * 8;
          par.ty = Math.cos(time * 0.08) * 5;
        }
        const k = Math.min(1, dt * 1.4);
        par.x += (par.tx - par.x) * k;
        par.y += (par.ty - par.y) * k;
      }
      const seaDepth = h - horizon;
      const warm = warmth();
      if (!backdrop || Math.abs(warm - backdropWarm) > 0.03) paintBackdrop(warm);
      ctx.globalAlpha = 1;
      ctx.drawImage(backdrop, 0, 0, w, h);

      // water running down the fall, faster as it drops
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let i = 0; i < streaks.length; i++) {
        const s = streaks[i];
        s.y += s.v * (0.55 + 0.6 * Math.max(0, s.y / horizon)) * move;
        if (s.y > horizon) streaks[i] = makeStreak(false);
      }
      const shade = [0.16, 0.28, 0.45];
      const width = [0.9, 1.3, 1.8];
      for (let b = 0; b < 3; b++) {
        ctx.strokeStyle = `rgba(${MIST},${shade[b]})`;
        ctx.lineWidth = width[b];
        ctx.beginPath();
        for (let i = 0; i < streaks.length; i++) {
          const s = streaks[i];
          if (s.b !== b) continue;
          const y1 = Math.max(s.y, horizon * 0.04);
          const y2 = Math.min(s.y + s.len, horizon);
          if (y2 > y1) {
            ctx.moveTo(fallX(s.u, y1), y1);
            ctx.lineTo(fallX(s.u, y2), y2);
          }
        }
        ctx.stroke();
      }

      // mist rising where it lands, and spray jumping off the surface
      puffs.forEach((p, i) => {
        p.t += move;
        p.y += p.vy * move;
        const k = p.t / p.max;
        if (k >= 1) { puffs[i] = makePuff(false); return; }
        sprite(halo(MIST), p.x, p.y, p.s * (0.7 + k * 0.6), 0.32 * Math.sin(Math.PI * k));
      });
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(${MIST},0.55)`;
      foam.forEach((p, i) => {
        p.vy += 320 * move;
        p.x += p.vx * move;
        p.y += p.vy * move;
        if (p.y > horizon) { foam[i] = makeFoam(); return; }
        ctx.fillRect(p.x, p.y, p.r, p.r);
      });
      ctx.restore();

      // the falling water, mirrored and broken up by the surface
      const slices = 26;
      const srcStep = (horizon * 0.5) / slices;
      for (let i = 0; i < slices; i++) {
        const d = i / slices;
        const wob = reduceMotion ? 0 : Math.sin(time * 1.4 + i * 0.9) * (1 + d * 6);
        ctx.globalAlpha = 0.5 * (1 - d);
        ctx.drawImage(body.c, 0, horizon - (i + 1) * srcStep, body.W, srcStep,
          body.ox + wob, horizon + (i * seaDepth) / slices, body.W, seaDepth / slices + 1);
      }
      ctx.globalAlpha = 1;

      // light catching on the water
      for (let i = 0; i < ripples.length; i++) {
        const r = ripples[i];
        const y = horizon + 4 + r.d * (seaDepth - 8);
        const a = 0.08 * (0.5 + 0.5 * Math.sin(time * r.sp + r.ph)) * (0.4 + r.d * 0.6);
        r.x -= (2 + r.d * 4) * move;
        if (r.x < -r.len) r.x += w + r.len;
        ctx.fillStyle = r.pink ? `rgba(${PINK},${a})` : `rgba(${MIST},${a})`;
        ctx.fillRect(r.x, y, r.len * (0.4 + r.d), 1);
      }

      // the falling water keeps the pool moving
      if (!reduceMotion) {
        nextRing -= dt;
        if (nextRing <= 0) {
          nextRing = rand(0.35, 0.8);
          rings.push({ x: fall.cx + rand(-0.45, 0.45) * fall.wb, y: horizon + rand(4, 14), t: 0, max: 3.4, size: rand(50, 110) });
        }
      }

      // rings left on the water
      for (let i = rings.length - 1; i >= 0; i--) {
        const g = rings[i];
        g.t += dt;
        if (g.t < 0) continue;            // a delayed second ring
        const p = g.t / g.max;
        if (p >= 1) { rings.splice(i, 1); continue; }
        const rx = 6 + p * g.size;
        ctx.strokeStyle = `rgba(${MIST},${0.42 * (1 - p) * (1 - p)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(g.x, g.y, rx, rx * 0.16, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // soft lights drifting up, out of focus
      orbs.forEach((o, i) => {
        o.y += o.vy * move;
        if (o.y < -o.r) { orbs[i] = makeOrb(false); return; }
        const x = o.x + Math.sin(time * 0.2 + o.ph) * o.sw + par.x * o.z;
        const y = o.y + par.y * o.z - cam.y * 0.04 * o.z;
        const fade = Math.min(1, (horizon - y) / 80) * Math.min(1, y / 80);
        if (fade > 0) sprite(halo(o.tint), x, y, o.r * 2, o.a * fade);
      });

      // and a few hearts, rising slowly from the water
      hearts.forEach((m, i) => {
        m.y += m.vy * move;
        const k = (horizon - m.y) / (horizon * 0.85);
        if (k >= 1) { hearts[i] = makeHeart(false); return; }
        const x = m.x + Math.sin(time * 0.5 + m.ph) * 14 + par.x * 0.6;
        const a = m.a * Math.sin(Math.PI * Math.max(0, k));
        if (a <= 0.01) return;
        ctx.save();
        ctx.globalAlpha = a;
        ctx.translate(x, m.y + par.y * 0.6);
        ctx.rotate(Math.sin(time * 0.7 + m.ph) * 0.22);
        ctx.drawImage(heartImg, -m.s, -m.s, m.s * 2, m.s * 2);
        ctx.restore();
      });
      ctx.globalAlpha = 1;

      drawFireworks(dt);

      // the shore line itself
      ctx.fillStyle = lineGrad;
      ctx.fillRect(0, horizon, w, 1);

      requestAnimationFrame(frame);
    }

    function bindParallax() {
      if (reduceMotion) return;
      window.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        par.tx = (e.clientX / w - 0.5) * -26;
        par.ty = (e.clientY / h - 0.5) * -16;
      }, { passive: true });

      // Android + desktop browsers deliver this without asking.
      // (iOS needs a permission prompt; we skip it on purpose: no pop-ups in a gift.)
      window.addEventListener('deviceorientation', (e) => {
        if (e.gamma == null || e.beta == null) return;
        hasOrientation = true;
        const clamp = (v) => Math.max(-1, Math.min(1, v));
        par.tx = clamp(e.gamma / 30) * -18;
        par.ty = clamp((e.beta - 45) / 30) * -12;
      }, { passive: true });
    }

    function init() {
      resize();
      let rt;
      window.addEventListener('resize', () => {
        clearTimeout(rt);
        rt = setTimeout(resize, 120);
      });
      bindParallax();
      requestAnimationFrame((t) => { last = t; frame(t); });
    }

    /** Move the story along: the light warms and the lights drift a little. */
    function pan(y, duration = 4) {
      return gsap.to(cam, { y, duration: T(duration), ease: 'sine.inOut' });
    }

    /** A soft ring spreading on the water at (x, y), viewport pixels. */
    function splash(x, y, size = 46) {
      if (reduceMotion) return;
      rings.push({ x, y: Math.max(y, horizon + 3), t: 0, max: 2.6, size });
      rings.push({ x, y: Math.max(y, horizon + 3), t: -0.45, max: 2.6, size: size * 0.7 });
    }

    /* ---- fireworks, mirrored in the water ---- */
    const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',');

    /** Send one up from the waterline to burst at (x, y), viewport pixels. */
    function firework(x, y, colors) {
      if (reduceMotion || rockets.length > 6) return;
      rockets.push({
        x0: x + rand(-40, 40), x, y: Math.min(y, horizon - 60), t: 0, max: rand(0.8, 1.15),
        colors: colors.map(rgb)
      });
    }

    function burst(r) {
      const reach = Math.min(w, h) * rand(0.42, 0.62);
      const count = w < 768 ? 64 : 96;
      const ring = Math.random() < 0.3;
      blooms.push({ x: r.x, y: r.y, t: 0, tint: r.colors[0], size: reach * 1.5 });
      for (let i = 0; i < count && sparks.length < 900; i++) {
        const a = (i / count) * Math.PI * 2 + rand(-0.05, 0.05);
        const v = reach * (ring ? rand(0.94, 1.04) : Math.sqrt(Math.random()) * 1.1);
        sparks.push({
          x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          t: 0, max: rand(1.5, 2.7), r: rand(0.9, 2), tint: r.colors[i % r.colors.length]
        });
      }
    }

    function drawFireworks(dt) {
      if (!rockets.length && !sparks.length && !blooms.length) return;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';

      // a soft bloom of colour in the sky and on the water
      blooms = blooms.filter((b) => (b.t += dt) < 1.6);
      blooms.forEach((b) => {
        const p = b.t / 1.6;
        const a = Math.min(1, p * 6) * (1 - p) * (1 - p);
        ctx.globalAlpha = a * 0.5;
        ctx.drawImage(halo(b.tint), b.x - b.size / 2, b.y - b.size / 2, b.size, b.size);
        ctx.globalAlpha = a * 0.35;
        ctx.drawImage(halo(b.tint), b.x - b.size / 2, horizon, b.size, h - horizon);
      });
      ctx.globalAlpha = 1;

      rockets = rockets.filter((r) => {
        r.t += dt;
        const p = Math.min(1, r.t / r.max);
        const e = 1 - (1 - p) * (1 - p);
        const x = r.x0 + (r.x - r.x0) * e;
        const y = horizon + (r.y - horizon) * e;
        ctx.strokeStyle = `rgba(${r.colors[0]},${0.75 * (1 - p * 0.6)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - (r.x - r.x0) * 0.05, Math.min(horizon, y + 34 * (1 - p) + 4));
        ctx.stroke();
        if (p < 1) return true;
        burst(r);
        return false;
      });

      const drag = Math.exp(-1.7 * dt);
      sparks = sparks.filter((s) => (s.t += dt) < s.max);
      sparks.forEach((s) => {
        s.vx *= drag;
        s.vy = s.vy * drag + 46 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.y > horizon) return;
        const p = s.t / s.max;
        const a = (1 - p * p) * (p > 0.6 ? 0.65 + 0.35 * Math.sin(s.t * 22 + s.x) : 1);
        ctx.strokeStyle = `rgba(${s.tint},${a})`;
        ctx.lineWidth = s.r * (1 - p * 0.4);
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 0.06 - 0.1, s.y - s.vy * 0.06);
        ctx.stroke();
        // the sea is shallow on screen, so reflections are squeezed toward the horizon
        ctx.fillStyle = `rgba(${s.tint},${a * 0.3})`;
        ctx.fillRect(s.x + Math.sin(time * 2 + s.y * 0.1) * 2, horizon + (horizon - s.y) * 0.26, 1.6, 4);
      });
      ctx.restore();
    }

    return { init, pan, splash, firework };
  })();

  /* ------------------------------------------------------------------------
     Garden: hand-drawn blue hydrangeas and pink blossoms around the pool,
     a flowering branch over the waterfall, and petals falling onto the water
     ------------------------------------------------------------------------ */
  const Garden = (() => {
    const root = $('.garden');
    const PINKS = ['#F7A8C8', '#F48FB1', '#FFC4DB', '#F9B7D0'];
    const BLUES = ['#7EC8F2', '#5AA9E6', '#A9DBFA', '#8FB8F0'];
    const LEAVES = ['#1A4656', '#215467', '#173D4C', '#245A68'];

    // seeded randomness: the same arrangement on every visit, like a real drawing
    let s0 = 1;
    const rnd = () => { s0 = (s0 * 16807) % 2147483647; return (s0 - 1) / 2147483646; };
    const rr = (a, b) => a + rnd() * (b - a);
    const pick = (arr) => arr[(rnd() * arr.length) | 0];
    const f = (n) => n.toFixed(1);

    function blossom(x, y, r, color, rot) {
      let s = `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})">`;
      for (let k = 0; k < 5; k++) {
        // a petal with the little notch at its tip
        s += `<path transform="rotate(${k * 72})" fill="${color}" d="M0 0C${f(-r * 0.62)} ${f(-r * 0.3)} ${f(-r * 0.55)} ${f(-r)} ${f(-r * 0.16)} ${f(-r * 1.02)}L0 ${f(-r * 0.86)}L${f(r * 0.16)} ${f(-r * 1.02)}C${f(r * 0.55)} ${f(-r)} ${f(r * 0.62)} ${f(-r * 0.3)} 0 0Z"/>`;
      }
      s += `<circle r="${f(r * 0.5)}" fill="#fff" opacity=".25"/>`;
      for (let k = 0; k < 5; k++) {
        const a = ((k * 72 + 36) * Math.PI) / 180;
        s += `<circle cx="${f(Math.sin(a) * r * 0.32)}" cy="${f(-Math.cos(a) * r * 0.32)}" r="${f(r * 0.08)}" fill="#D9578E"/>`;
      }
      return `${s}<circle r="${f(r * 0.15)}" fill="#FFE3EE"/></g>`;
    }

    function floret(x, y, r, color, rot) {
      let s = `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})">`;
      for (let k = 0; k < 4; k++) {
        s += `<ellipse transform="rotate(${k * 90})" cy="${f(-r * 0.5)}" rx="${f(r * 0.42)}" ry="${f(r * 0.55)}" fill="${color}"/>`;
      }
      return `${s}<circle r="${f(r * 0.17)}" fill="#EAF6FF"/></g>`;
    }

    function hydrangea(x, y, r) {
      let s = '';
      const n = Math.round(r * 1.05);
      for (let k = 0; k < n; k++) {
        const a = rr(0, Math.PI * 2);
        const d = Math.sqrt(rnd()) * r * 0.82;
        s += floret(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.82, rr(r * 0.27, r * 0.38), pick(BLUES), rr(0, 90));
      }
      return s;
    }

    function leaf(x, y, len, ang, color) {
      const wd = len * 0.26;
      return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(ang)})">`
        + `<path fill="${color}" d="M0 0Q${f(len * 0.45)} ${f(-wd)} ${f(len)} 0Q${f(len * 0.45)} ${f(wd)} 0 0Z"/>`
        + `<path class="vein" d="M${f(len * 0.06)} 0L${f(len * 0.88)} 0"/></g>`;
    }

    const stem = (x1, y1, cx, cy, x2, y2) =>
      `<path class="stem" d="M${f(x1)} ${f(y1)}Q${f(cx)} ${f(cy)} ${f(x2)} ${f(y2)}"/>`;

    // a bed of flowers in a 300 × 200 box, growing up from the bottom edge, tallest at the left
    function bed(seed) {
      s0 = seed;
      const plants = [];
      const n = 11;
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const bx = 6 + t * 255 + rr(-8, 8);
        const top = 200 - (178 - t * 118) * rr(0.82, 1.04);
        const hx = bx + rr(-16, 16);
        let p = `<g class="plant" data-o="${f(bx)} 200">`;
        p += stem(bx, 200, bx + rr(-8, 8), (200 + top) / 2, hx, top);
        const ly = top + (200 - top) * rr(0.45, 0.7);
        const lx = bx + (hx - bx) * ((200 - ly) / (200 - top));
        p += leaf(lx, ly, rr(20, 34), rr(-160, -125), pick(LEAVES));
        p += leaf(lx, ly + rr(6, 16), rr(18, 30), rr(-55, -20), pick(LEAVES));
        const kind = i % 3;
        const big = 1 - t * 0.35;
        if (kind === 0) {
          p += hydrangea(hx, top, rr(17, 24) * big);
        } else if (kind === 1) {
          p += stem(hx, top + 4, hx - 8, top + 6, hx - 16, top + 14) + stem(hx, top + 6, hx + 8, top + 10, hx + 13, top + 18);
          p += blossom(hx - 16, top + 14, rr(7, 9) * big, pick(PINKS), rr(0, 72));
          p += blossom(hx + 13, top + 18, rr(6, 8) * big, pick(PINKS), rr(0, 72));
          p += blossom(hx, top, rr(10, 13) * big, pick(PINKS), rr(0, 72));
        } else {
          for (let k = 0; k < 4; k++) {
            const a = rr(0, Math.PI * 2);
            p += blossom(hx + Math.cos(a) * 9, top + Math.sin(a) * 7, rr(4.5, 6.5) * big,
              k % 2 ? pick(BLUES) : pick(PINKS), rr(0, 72));
          }
        }
        plants.push(`${p}</g>`);
      }
      // foreground leaves covering where the stems meet the ground
      let front = '';
      for (let k = 0; k < 10; k++) {
        front += leaf(rr(0, 280), 202, rr(36, 66), rr(-168, -12), pick(LEAVES));
      }
      return plants.reverse().join('') + front;
    }

    // a flowering branch reaching in from the top right, with wisteria hanging from it
    function branch() {
      s0 = 97;
      const P = (t) => {
        const a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
        return { x: a * 322 + b * 200 + c * 34, y: a * 6 + b * 2 + c * 62 };
      };
      let s = '<path class="bough" d="M322 6Q200 2 34 62"/>';
      s += '<path class="bough bough--twig" d="M200 18Q170 40 150 46"/><path class="bough bough--twig" d="M110 34Q96 20 80 16"/>';
      // wisteria: chains of tiny florets, blue at the top and blushing pink at the tip
      [0.18, 0.36, 0.55, 0.74].forEach((t, k) => {
        const o = P(t);
        const len = rr(70, 118);
        let g = `<g class="strand" data-o="${f(o.x)} ${f(o.y)}">`;
        const n = Math.round(len / 7);
        for (let i = 0; i < n; i++) {
          const q = i / n;
          const c = q < 0.55 ? pick(BLUES) : (q < 0.75 ? pick([...BLUES, ...PINKS]) : pick(PINKS));
          const r = 5.6 * (1 - q * 0.6);
          g += floret(o.x + Math.sin(i * 1.7 + k) * 4 * (1 - q), o.y + 6 + q * len, r, c, rr(0, 90));
        }
        s += `${g}</g>`;
      });
      for (let k = 0; k < 9; k++) {
        const o = P(rr(0.08, 0.98));
        s += leaf(o.x, o.y, rr(14, 22), rr(-30, 210), pick(LEAVES));
      }
      for (let k = 0; k < 10; k++) {
        const o = P(k / 10 + rr(0, 0.08));
        s += blossom(o.x + rr(-6, 6), o.y + rr(-8, 4), rr(6, 11), pick(PINKS), rr(0, 72));
      }
      s += blossom(150, 46, 8, pick(PINKS), 20) + blossom(80, 16, 7, pick(PINKS), 50);
      return s;
    }

    const svg = (cls, vb, fit, inner) =>
      `<svg class="${cls}" viewBox="${vb}" preserveAspectRatio="${fit}" aria-hidden="true" focusable="false">${inner}</svg>`;
    const mirrored = (inner) => `<g transform="translate(300 0) scale(-1 1)">${inner}</g>`;

    root.innerHTML =
      svg('garden__branch', '0 0 320 190', 'xMaxYMin meet', `<g class="bough-all" data-o="322 6">${branch()}</g>`)
      + svg('garden__shore', '0 0 300 200', 'xMaxYMax meet', mirrored(bed(41)))
      + svg('garden__bed garden__bed--left', '0 0 300 200', 'xMinYMax meet', bed(11))
      + svg('garden__bed garden__bed--right', '0 0 300 200', 'xMaxYMax meet', mirrored(bed(23)));
    const petals = make('div', 'petals');
    root.appendChild(petals);

    /* ---- a breeze ----
       Whole beds lean and the branch rocks. Moving a finished picture is nearly
       free for the browser; swaying every stem would repaint the drawing every frame. */
    function breeze(el, from, to, origin) {
      const dur = rand(4, 6.5);
      gsap.set(el, { transformOrigin: origin });
      gsap.fromTo(el, from, { ...to, duration: dur, ease: 'sine.inOut', yoyo: true, repeat: -1 }).totalTime(rand(0, dur * 2));
    }
    if (!reduceMotion) {
      breeze(root.querySelector('.garden__bed--left'), { skewX: -2 }, { skewX: 2.4 }, '0% 100%');
      breeze(root.querySelector('.garden__bed--right'), { skewX: 2 }, { skewX: -2.4 }, '100% 100%');
      breeze(root.querySelector('.garden__shore'), { skewX: 1.8 }, { skewX: -2 }, '100% 100%');
      breeze(root.querySelector('.garden__branch'), { rotation: -1.1 }, { rotation: 1.1 }, '100% 0%');
    }

    /* ---- petals ---- */
    const PETAL = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1C15.5 5 16 12.5 10 19C4 12.5 4.5 5 10 1Z"/></svg>';
    const TONES = ['#F7A8C8', '#FFC4DB', '#F48FB1', '#A9DBFA', '#FFD6E7'];
    const shore = () =>
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--horizon')) || window.innerHeight * 0.8;

    function petal(fast, delay = 0) {
      const el = make('span', 'petal');
      el.innerHTML = PETAL;
      el.style.color = TONES[(Math.random() * TONES.length) | 0];
      petals.appendChild(el);
      const size = rand(9, 16);
      const hz = shore();
      const dur = fast ? rand(4.5, 7.5) : rand(12, 19);
      const flip = rand(0.9, 1.7);
      gsap.set(el, { x: rand(-0.05, 1.02) * window.innerWidth, y: -30, width: size, height: size, rotation: rand(0, 360), opacity: 0 });
      const tl = gsap.timeline({ delay, onComplete: () => { el.remove(); if (!fast) petal(false, rand(0, 4)); } });
      tl.to(el, { opacity: rand(0.65, 0.95), duration: 1.2 }, 0);
      tl.to(el, { y: hz - size * 0.6, duration: dur, ease: 'none' }, 0);
      tl.to(el, { x: `+=${rand(-140, 140)}`, duration: dur, ease: 'sine.inOut' }, 0);
      tl.to(el, { rotation: `+=${rand(-300, 300)}`, duration: dur, ease: 'none' }, 0);
      tl.to(el, { scaleX: 0.25, duration: flip, ease: 'sine.inOut', yoyo: true, repeat: Math.max(1, Math.floor(dur / flip) - 1) }, 0);
      // it lands on the water, floats a moment, and is gone
      tl.call(() => Sky.splash(gsap.getProperty(el, 'x') + size / 2, hz + 4, 16), null, dur);
      tl.to(el, { opacity: 0, y: `+=${size * 0.5}`, scaleX: 1, duration: 2, ease: 'sine.in' }, dur);
    }

    if (!reduceMotion) {
      const n = window.innerWidth < 768 ? 9 : 14;
      for (let k = 0; k < n; k++) petal(false, rand(0, 14));
    }

    /** A shower of petals, for the moment it all comes together. */
    function shower(count = 34) {
      if (reduceMotion) return;
      for (let k = 0; k < count; k++) petal(true, rand(0, 3.5));
    }

    return { shower };
  })();


  /* ------------------------------------------------------------------------
     Star-letters: split text so each character can glow and drift
     ------------------------------------------------------------------------ */
  function starify(el) {
    const text = el.textContent.trim();
    el.textContent = '';
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = text;
    el.appendChild(sr);

    const chars = [];
    text.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(' ')); return; }
      const word = document.createElement('span');
      word.className = 'w';
      word.setAttribute('aria-hidden', 'true');
      for (const c of part) {
        const ch = document.createElement('span');
        ch.className = 'ch';
        ch.textContent = c;
        word.appendChild(ch);
        chars.push(ch);
      }
      el.appendChild(word);
    });
    return chars;
  }

  /** Gentle, endless drift for a settled letter, like a star seen through air. */
  function drift(ch) {
    if (reduceMotion) return;
    gsap.to(ch, {
      y: rand(-2.4, 2.4),
      x: rand(-1, 1),
      opacity: rand(0.78, 1),
      duration: rand(3.2, 6.5),
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1
    });
  }

  /** Letters gather out of the dark, unevenly, then keep breathing. */
  function starsIn(chars, { duration = 2.6, each = 0.055 } = {}) {
    if (reduceMotion) {
      return gsap.fromTo(chars, { opacity: 0 }, { opacity: 1, duration: 0.4 });
    }
    return gsap.fromTo(chars,
      {
        opacity: 0,
        x: () => rand(-16, 16),
        y: () => rand(-22, 10),
        filter: 'blur(6px)'
      },
      {
        opacity: 1,
        x: 0,
        y: 0,
        filter: 'blur(0px)',
        duration,
        ease: 'power2.out',
        stagger: {
          each,
          from: 'random',
          onComplete() { drift(this.targets()[0]); }
        }
      });
  }

  /** Letters loosen and float off, upward, like stars dispersing. */
  function starsOut(chars, { duration = 1.8 } = {}) {
    gsap.killTweensOf(chars);
    if (reduceMotion) return gsap.to(chars, { opacity: 0, duration: 0.3 });
    return gsap.to(chars, {
      opacity: 0,
      y: () => rand(-60, -24),
      x: () => rand(-10, 10),
      filter: 'blur(5px)',
      duration,
      ease: 'power1.in',
      stagger: { each: 0.025, from: 'random' }
    });
  }

  /* ------------------------------------------------------------------------
     Winking face: hand-drawn line art, not a system emoji
     ------------------------------------------------------------------------ */
  function makeWink() {
    const el = document.createElement('span');
    el.className = 'wink';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `
      <svg viewBox="0 0 48 48">
        <circle class="wink__face" cx="24" cy="24" r="19"/>
        <ellipse class="wink__eye" cx="17" cy="20" rx="1.9" ry="2.5"/>
        <ellipse class="wink__eye wink__eye--r" cx="31" cy="20" rx="1.9" ry="2.5"/>
        <path class="wink__lid" d="M27.4 19.6 q3.6 3 7.2 0"/>
        <path class="wink__smile" d="M15.5 28.5 q9 8 17.5 -1.5"/>
      </svg>`;
    return el;
  }

  function animateWink(el) {
    const eye = $('.wink__eye--r', el);
    const lid = $('.wink__lid', el);
    const smile = $('.wink__smile', el);
    const len = smile.getTotalLength();
    gsap.set(smile, { strokeDasharray: len, strokeDashoffset: len });
    gsap.set(lid, { opacity: 0 });

    const tl = gsap.timeline();
    tl.fromTo(el,
      { opacity: 0, y: 6, rotate: -12 },
      { opacity: 1, y: 0, rotate: 0, duration: T(1.4), ease: 'power2.out' });
    tl.to(smile, { strokeDashoffset: 0, duration: T(0.9), ease: 'power1.inOut' }, '-=0.7');
    if (reduceMotion) return tl;

    // the wink: right eye closes, head tips a little, holds, opens again
    const loop = gsap.timeline({ repeat: -1, repeatDelay: 3.4 });
    loop
      .to(eye, { scaleY: 0.1, transformOrigin: '50% 50%', duration: 0.12, ease: 'power1.in' })
      .set(eye, { opacity: 0 })
      .set(lid, { opacity: 1 })
      .to(el, { rotate: 9, duration: 0.35, ease: 'sine.out' }, '<')
      .to({}, { duration: 0.6 })
      .set(lid, { opacity: 0 })
      .set(eye, { opacity: 1 })
      .to(eye, { scaleY: 1, duration: 0.16, ease: 'power1.out' })
      .to(el, { rotate: 0, duration: 0.7, ease: 'sine.inOut' }, '<');
    tl.add(loop, '+=0.5');
    return tl;
  }

  /* ------------------------------------------------------------------------
     Scenes
     ------------------------------------------------------------------------ */
  const scenes = {};
  document.querySelectorAll('.scene').forEach((el) => { scenes[el.dataset.scene] = el; });
  let current = 'intro';
  const enter = {};   // scene name -> function run after it fades in

  function goTo(name) {
    const from = scenes[current];
    const to = scenes[name];
    if (!to || name === current) return;
    current = name;
    gsap.to(from, {
      opacity: 0,
      duration: T(0.9),
      ease: 'sine.in',
      onComplete: () => {
        from.hidden = true;
        from.classList.remove('is-active');
        to.hidden = false;
        to.classList.add('is-active');
        gsap.fromTo(to, { opacity: 0 }, { opacity: 1, duration: T(1.4), ease: 'sine.out' });
        if (enter[name]) enter[name](to);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Audio (starts on first tap, small mute toggle)
     ------------------------------------------------------------------------ */
  const Music = (() => {
    const el = $('#song');
    const btn = $('.sound');
    let started = false;

    function label() {
      btn.setAttribute('aria-label', el.muted ? C.audio.unmuteLabel : C.audio.muteLabel);
      btn.setAttribute('aria-pressed', String(el.muted));
    }

    function start() {
      if (started || !C.audio.src) return;
      started = true;
      el.src = C.audio.src;
      el.volume = 0;
      const p = el.play();
      if (!p) return;
      p.then(() => {
        // (iOS ignores volume and plays at full level; that's fine)
        gsap.to(el, { volume: C.audio.volume, duration: 5, ease: 'sine.inOut' });
        label();
        btn.hidden = false;
        gsap.fromTo(btn, { opacity: 0 }, { opacity: 1, duration: 1.5, delay: 1 });
      }).catch(() => { /* no file, or blocked: stay silent, keep the toggle hidden */ });
    }

    btn.addEventListener('click', () => {
      el.muted = !el.muted;
      label();
    });

    return { start };
  })();

  /* ------------------------------------------------------------------------
     Scene 1 · Intro
     ------------------------------------------------------------------------ */
  function runIntro() {
    const I = C.intro;
    const root = scenes.intro;
    const loader = $('.loader', root);
    const num = $('.loader__num', root);
    const fill = $('.loader__fill', root);
    const head = $('.loader__head', root);
    const status = $('.loader__status', root);
    const err = $('.loader__error', root);
    const errTitle = $('.loader__error-title', root);
    const errDetail = $('.loader__error-detail', root);
    const invite = $('.invite', root);
    const inviteLine = $('.invite__line', root);
    const tapHint = $('.invite__tap', root);
    const catcher = $('.tap-catcher', root);

    const prog = { v: 0 };
    const render = () => {
      const v = Math.round(prog.v);
      num.textContent = v;
      fill.style.transform = `scaleX(${prog.v / 100})`;
      head.style.left = `${prog.v}%`;
    };
    render();

    // swap the little status line with a soft cross-fade
    const say = (text) => gsap.timeline()
      .to(status, { opacity: 0, y: -4, duration: T(0.35), ease: 'sine.in' })
      .call(() => { status.textContent = text; })
      .fromTo(status, { opacity: 0, y: 4 }, { opacity: 1, y: 0, duration: T(0.5), ease: 'sine.out' });

    const tl = gsap.timeline({ delay: 0.6 });

    // 1 · arrive
    tl.from(loader.children, {
      opacity: 0, y: 10, duration: T(1.4), ease: 'power2.out', stagger: 0.12
    });

    // 2 · count up, unevenly, the way real loaders lie
    const legs = [
      [23, 1.5, 'power1.out', 0.3],
      [58, 1.8, 'power1.inOut', 0.15],
      [81, 1.3, 'power2.out', 0.5],
      [96, 1.6, 'power1.inOut', 0.2],
      [99, 1.4, 'power3.out', 0]
    ];
    const lines = I.statusLines.slice();
    legs.forEach(([to, dur, ease, pause], i) => {
      if (lines[i]) tl.add(say(lines[i]), '<');
      tl.to(prog, { v: to, duration: T(dur), ease, onUpdate: render });
      if (pause) tl.to({}, { duration: T(pause) });
    });

    // 3 · stall at 99, unconvincingly patient
    I.stallLines.forEach((line) => {
      tl.add(say(line));
      tl.to({}, { duration: T(1.1) });
    });
    if (!reduceMotion) {
      tl.to(head, { scale: 1.8, duration: 0.6, ease: 'sine.inOut', yoyo: true, repeat: 3 }, '<-2.4');
    }

    // 4 · overload: the number runs away from itself
    const runaway = ['100', '101', '104', '117', '163', '288', '512', '999', '∞'];
    tl.call(() => loader.classList.add('is-glitching'));
    tl.to(status, { opacity: 0, duration: T(0.3) }, '<');
    runaway.forEach((n, i) => {
      tl.call(() => {
        num.textContent = n;
        if (!reduceMotion) gsap.set(num, { x: rand(-2, 2) });
      }, null, `+=${i < 3 ? 0.22 : 0.09}`);
    });
    tl.set(num, { x: 0 });
    tl.to(fill, { opacity: 1, background: 'rgba(79,195,247,0.9)', duration: T(0.4) }, '<');
    tl.to(head, { left: '100%', duration: T(0.3) }, '<');

    // 5 · the error, typed out
    tl.call(() => {
      status.hidden = true;
      err.hidden = false;
      errTitle.textContent = '';
      errDetail.textContent = I.errorDetail;
      gsap.set(errDetail, { opacity: 0 });
    }, null, '+=0.3');
    const typer = { n: 0 };
    tl.to(typer, {
      n: I.errorTitle.length,
      duration: T(I.errorTitle.length * 0.04),
      ease: 'none',
      onUpdate: () => { errTitle.textContent = I.errorTitle.slice(0, Math.round(typer.n)); }
    });
    tl.to(errDetail, { opacity: 1, duration: T(0.9), ease: 'sine.out' }, '+=0.5');

    // 6 · let it sit, then the loader dissolves upward
    tl.to(loader, {
      opacity: 0, y: -28, filter: reduceMotion ? 'none' : 'blur(4px)',
      duration: T(1.6), ease: 'power1.in'
    }, '+=2.6');
    tl.add(Sky.pan(36, 5), '<');

    // 7 · the invitation gathers like stars
    tl.call(() => {
      loader.hidden = true;
      invite.hidden = false;
      const chars = starify(inviteLine);
      starsIn(chars, { duration: 2.8, each: 0.05 });
      root._inviteChars = chars;
      if (I.wink && chars.length) {
        const wink = makeWink();
        // live inside the last word so it never wraps onto a line by itself
        chars[chars.length - 1].parentNode.appendChild(wink);
        gsap.set(wink, { opacity: 0 });
        root._wink = { el: wink, tl: null };
        gsap.delayedCall(T(2.6), () => { root._wink.tl = animateWink(wink); });
      }
    }, null, '+=0.4');

    const hasHint = Boolean(I.tap && I.tap.trim());
    if (!hasHint) tapHint.hidden = true;
    if (hasHint) tl.to(tapHint, { opacity: 1, duration: T(1.6), ease: 'sine.out' }, '+=2.4');
    else tl.to({}, { duration: T(2.4) });
    tl.call(() => {
      catcher.hidden = false;
      catcher.setAttribute('aria-label', `${I.invite} ${I.tapAria}`);
      if (hasHint && !reduceMotion) {
        gsap.to(tapHint, { opacity: 0.5, duration: 2.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
      }
    });

    catcher.addEventListener('click', () => {
      catcher.disabled = true;
      Music.start();                       // must happen inside the tap
      gsap.killTweensOf(tapHint);
      gsap.to(tapHint, { opacity: 0, y: -6, duration: T(0.8), ease: 'sine.in' });
      const leaving = (root._inviteChars || []).slice();
      if (root._wink) {
        if (root._wink.tl) root._wink.tl.kill();
        leaving.push(root._wink.el);
      }
      starsOut(leaving);
      Sky.pan(110, 6);
      gsap.delayedCall(T(1.9), () => goTo('things'));
    }, { once: true });
  }

  /* ------------------------------------------------------------------------
     Small DOM helpers
     ------------------------------------------------------------------------ */
  function make(tag, cls, attrs) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (attrs) Object.keys(attrs).forEach((k) => e.setAttribute(k, attrs[k]));
    return e;
  }
  function makeSvg(tag, attrs) {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) Object.keys(attrs).forEach((k) => e.setAttribute(k, attrs[k]));
    return e;
  }
  function centerOf(e) {
    const r = e.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  const breathe = (el) => {
    if (!reduceMotion) gsap.to(el, { opacity: 0.5, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  };

  /* ------------------------------------------------------------------------
     The letters of her name, collected on the water
     ------------------------------------------------------------------------ */
  const Tray = (() => {
    const tray = $('.tray');
    let slots = [];

    function build(word, found = 0) {
      tray.innerHTML = '';
      slots = word.toUpperCase().split('').map((l, i) => {
        const s = make('span', 'slot');
        s.dataset.l = l;
        s.textContent = l;
        if (i < found) s.classList.add('is-found');
        tray.appendChild(s);
        return s;
      });
      tray.hidden = false;
    }

    // a letter blooms at `from`, then sails down and settles on the water
    function send(i, from) {
      const slot = slots[i];
      if (!slot) return;
      const fly = make('span', 'flying', { 'aria-hidden': 'true' });
      fly.textContent = slot.dataset.l;
      document.body.appendChild(fly);
      const to = centerOf(slot);
      const k = parseFloat(getComputedStyle(slot).fontSize) / parseFloat(getComputedStyle(fly).fontSize);
      gsap.set(fly, { left: from.x, top: from.y, xPercent: -50, yPercent: -50 });
      gsap.timeline()
        .fromTo(fly, { opacity: 0, scale: 0.5, filter: 'blur(8px)' },
          { opacity: 1, scale: 1, filter: 'blur(0px)', duration: T(0.9), ease: 'power2.out' })
        // x and y on different curves, so the path arcs
        .to(fly, { x: to.x - from.x, duration: T(1.4), ease: 'power1.inOut' }, '+=0.15')
        .to(fly, { y: to.y - from.y, scale: k, duration: T(1.4), ease: 'power2.in' }, '<')
        .call(() => {
          fly.remove();
          slot.classList.add('is-found');
          Sky.splash(to.x, to.y + slot.offsetHeight * 0.45);
        });
    }

    // a page with no letter drops a small light into the sea instead
    function spark(from) {
      const dot = make('span', 'spark', { 'aria-hidden': 'true' });
      document.body.appendChild(dot);
      const r = tray.getBoundingClientRect();
      const to = { x: r.left + r.width * rand(0.2, 0.8), y: r.top + r.height * 0.5 };
      gsap.set(dot, { left: from.x, top: from.y });
      gsap.timeline()
        .fromTo(dot, { opacity: 0, scale: 0.3 }, { opacity: 1, scale: 1.6, duration: T(0.6), ease: 'power2.out' })
        .to(dot, { x: to.x - from.x, duration: T(1.4), ease: 'power1.inOut' }, '+=0.1')
        .to(dot, { y: to.y - from.y, scale: 0.8, duration: T(1.4), ease: 'power2.in' }, '<')
        .call(() => {
          dot.remove();
          Sky.splash(to.x, to.y + 6, 30);
        });
    }

    return { build, send, spark, el: tray, slots: () => slots };
  })();

  /* ------------------------------------------------------------------------
     Section titles: arrive, hold, leave, then the section begins
     ------------------------------------------------------------------------ */
  function chapter(root, ch, then) {
    if (!ch || !ch.title) { then(); return; }
    const box = make('div', 'chapter');
    const eyebrow = make('p', 'chapter__eyebrow');
    eyebrow.textContent = ch.eyebrow || '';
    const title = make('h2', 'chapter__title starry');
    title.textContent = ch.title;
    const rule = make('span', 'chapter__rule', { 'aria-hidden': 'true' });
    box.append(eyebrow, title, rule);
    root.appendChild(box);
    const chars = starify(title);
    gsap.set(chars, { opacity: 0 });

    const tl = gsap.timeline({ delay: T(0.3) });
    tl.fromTo(eyebrow, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: T(1), ease: 'power2.out' });
    tl.add(starsIn(chars, { duration: 2.2, each: 0.04 }), '<0.3');
    tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: T(1.6), ease: 'power2.inOut' }, '-=1.4');
    tl.call(() => {
      starsOut(chars, { duration: 1.3 });
      gsap.to([eyebrow, rule], { opacity: 0, y: -10, duration: T(1), ease: 'sine.in' });
    }, null, reduceMotion ? '+=1.6' : '+=2');
    tl.call(() => { box.remove(); then(); }, null, `+=${T(1.7)}`);
  }

  /* ------------------------------------------------------------------------
     Scene 2 · Seven things, one page each
     ------------------------------------------------------------------------ */
  // constellations on a 100 × 100 grid: each inner list is one continuous line
  const DRAWINGS = {
    smile: [[[31, 30]], [[69, 30]], [[14, 52], [27, 70], [50, 79], [73, 70], [86, 52]]],
    heart: [[[50, 88], [22, 61], [12, 36], [28, 17], [50, 31], [72, 17], [88, 36], [78, 61], [50, 88]]],
    eye: [[[5, 50], [26, 31], [50, 24], [74, 31], [95, 50], [74, 69], [50, 76], [26, 69], [5, 50]],
      [[50, 38], [62, 50], [50, 62], [38, 50], [50, 38]]],
    lighthouse: [[[34, 92], [42, 38], [58, 38], [66, 92], [34, 92]], [[42, 38], [42, 25], [50, 14], [58, 25], [58, 38]],
      [[66, 28], [96, 17]], [[66, 34], [96, 45]], [[34, 28], [4, 17]], [[34, 34], [4, 45]]],
    sun: [[[50, 30], [64, 36], [70, 50], [64, 64], [50, 70], [36, 64], [30, 50], [36, 36], [50, 30]],
      [[50, 18], [50, 5]], [[73, 27], [82, 18]], [[82, 50], [95, 50]], [[73, 73], [82, 82]],
      [[50, 82], [50, 95]], [[27, 73], [18, 82]], [[18, 50], [5, 50]], [[27, 27], [18, 18]]],
    boat: [[[8, 68], [24, 87], [74, 87], [92, 68], [8, 68]], [[52, 68], [52, 10], [84, 58], [52, 58]],
      [[44, 58], [18, 58], [44, 22], [44, 58]]],
    birds: [[[4, 50], [24, 38], [42, 52], [47, 60], [54, 50], [74, 30], [96, 34]],
      [[56, 16], [65, 11], [72, 18], [80, 9], [90, 10]], [[14, 82], [22, 77], [28, 83], [35, 75], [43, 76]]]
  };

  function makeDrawing(name) {
    const svg = makeSvg('svg', { viewBox: '0 0 100 100', class: 'thing__drawing', 'aria-hidden': 'true' });
    const lines = [];
    const dots = [];
    const seen = new Set();
    (DRAWINGS[name] || DRAWINGS.heart).forEach((path) => path.forEach(([x, y], i) => {
      if (i) {
        lines.push(svg.appendChild(makeSvg('line', { x1: path[i - 1][0], y1: path[i - 1][1], x2: x, y2: y, pathLength: 1 })));
      }
      if (seen.has(`${x},${y}`)) return;
      seen.add(`${x},${y}`);
      const bud = makeSvg('g', { class: 'bud', transform: `translate(${x} ${y})` });
      const r = rand(1.7, 2.5);
      const tone = dots.length % 3 === 2 ? '#8FD0F5' : '#F7A8C8';
      for (let k = 0; k < 5; k++) {
        bud.appendChild(makeSvg('ellipse', { cy: (-r * 0.55).toFixed(2), rx: (r * 0.38).toFixed(2), ry: (r * 0.55).toFixed(2), transform: `rotate(${k * 72})`, fill: tone }));
      }
      bud.appendChild(makeSvg('circle', { r: (r * 0.22).toFixed(2), fill: '#FFF3D6' }));
      dots.push(bud);
    }));
    dots.forEach((d) => svg.appendChild(d));
    return { svg, lines, dots };
  }

  enter.things = (root) => {
    const F = C.things;
    const holder = $('.things__page', root);
    const hint = $('.things__hint', root);
    const catcher = $('.tap-catcher', root);
    const total = F.items.length;
    const asked = jump === 'things' ? parseInt(params.get('page'), 10) : NaN;
    let i = asked >= 1 && asked <= total ? asked - 1 : 0;
    const word = (F.word || C.name).toUpperCase();
    // which page leaves which letter: spread over the pages, the last page gets the last letter
    const letterOn = {};
    for (let k = 0; k < word.length; k++) letterOn[Math.round(((k + 1) * total) / word.length) - 1] = k;
    let ready = false;
    let page = null;
    let drawing = null;

    function show() {
      const item = F.items[i];
      holder.innerHTML = '';
      page = make('article', `thing${i % 2 ? ' thing--flip' : ''}`);
      const count = make('p', 'thing__count');
      count.textContent = `${i + 1} ${F.of} ${total}`;
      const sky = make('div', 'thing__sky');
      drawing = makeDrawing(item.drawing);
      sky.appendChild(drawing.svg);
      const line = make('h2', 'thing__line starry');
      line.textContent = item.line;
      const aside = make('p', 'thing__aside');
      aside.textContent = item.aside || '';
      page.append(count, sky, line, aside);
      holder.appendChild(page);

      const chars = starify(line);
      gsap.set([...chars, aside], { opacity: 0 });
      hint.textContent = i === total - 1 ? F.lastHint : F.hint;
      const { dots, lines } = drawing;
      gsap.timeline()
        .fromTo(count, { opacity: 0 }, { opacity: 1, duration: T(0.8) })
        .fromTo(dots, { opacity: 0 }, { opacity: 1, duration: T(0.6), stagger: T(0.9) / dots.length }, '<')
        .fromTo(lines, { strokeDashoffset: 1 },
          { strokeDashoffset: 0, duration: T(0.5), ease: 'sine.inOut', stagger: T(1.2) / lines.length }, T(0.5))
        .call(() => starsIn(chars, { duration: 1.5, each: 0.022 }), null, T(0.8))
        .fromTo(aside, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: T(1), ease: 'power2.out' }, T(2.5))
        .call(() => {
          ready = true;
          gsap.to(hint, { opacity: 1, duration: T(0.8), onComplete: () => breathe(hint) });
        }, null, '-=0.2');
    }

    function advance() {
      if (!ready) return;                  // a double tap can't skip a page
      ready = false;
      gsap.killTweensOf(hint);
      gsap.to(hint, { opacity: 0, duration: T(0.4) });
      gsap.to(page, { opacity: 0, y: -20, duration: T(0.9), ease: 'sine.in' });
      if (i in letterOn) Tray.send(letterOn[i], centerOf(drawing.svg));
      else Tray.spark(centerOf(drawing.svg));
      Sky.pan(110 + (i + 1) * 14, 3);
      i++;
      if (i < total) { gsap.delayedCall(T(1.7), show); return; }
      catcher.hidden = true;
      gsap.delayedCall(T(2.8), revealMeaning);
    }

    // the word is complete: it glows on the water, and the page says what it means
    function revealMeaning() {
      const box = $('.things__meaning', root);
      const aside = $('.things__meaning-aside', root);
      if (!reduceMotion) {
        gsap.to(Tray.slots(), {
          textShadow: '0 0 30px rgba(79,195,247,0.95), 0 0 6px rgba(245,249,255,0.9)',
          duration: 0.9, stagger: 0.12, yoyo: true, repeat: 1, ease: 'sine.inOut'
        });
      }
      if (!F.meaning) { gsap.delayedCall(T(2), () => goTo('thanks')); return; }
      box.hidden = false;
      const chars = starify($('.things__meaning-line', root));
      starsIn(chars, { duration: 2.2, each: 0.045 });
      gsap.to(aside, { opacity: 1, duration: T(1.2), delay: T(2.4), ease: 'sine.out' });
      gsap.delayedCall(reduceMotion ? 4 : 6.8, () => {
        starsOut(chars, { duration: 1.3 });
        gsap.to(aside, { opacity: 0, duration: T(1) });
        gsap.delayedCall(T(1.7), () => goTo('thanks'));
      });
    }
    catcher.addEventListener('click', advance);

    Tray.build(word, Object.keys(letterOn).filter((p) => p < i).length);
    gsap.from(Tray.slots(), { opacity: 0, duration: T(1.2), stagger: 0.1, delay: 0.3 });
    const start = () => {
      catcher.hidden = false;
      catcher.setAttribute('aria-label', F.nextAria);
      catcher.focus({ preventScroll: true });
      show();
    };
    if (i > 0) { start(); return; }       // jumped to a page (testing)
    chapter(root, F.chapter, start);
  };

  /* ------------------------------------------------------------------------
     Scene 3 · Thank you: written out slowly, a tap hurries it along
     ------------------------------------------------------------------------ */
  enter.thanks = (root) => {
    const G = C.thanks;
    const holder = $('.thanks__lines', root);
    const hint = $('.hint', root);
    const catcher = $('.tap-catcher', root);
    const head = starify($('.thanks__heading', root));
    const last = starify($('.thanks__last', root));

    const paragraphs = G.lines.map((text) => {
      const p = make('p');
      const words = text.split(/\s+/).map((t, k) => {
        const s = make('span', 'word');
        s.textContent = t;
        if (k) p.append(' ');
        p.appendChild(s);
        return s;
      });
      holder.appendChild(p);
      gsap.set(words, { opacity: 0 });
      return words;
    });

    let done = false;
    const box = $('.thanks', root);
    gsap.set(box, { autoAlpha: 0 });
    const tl = gsap.timeline({ paused: true, delay: T(0.3) });
    chapter(root, G.chapter, () => { gsap.set(box, { autoAlpha: 1 }); tl.play(); });
    tl.add(starsIn(head, { duration: 2, each: 0.03 }));
    paragraphs.forEach((words) => {
      tl.fromTo(words, { opacity: 0, y: 5 },
        { opacity: 1, y: 0, duration: T(0.7), ease: 'sine.out', stagger: reduceMotion ? 0 : 0.14 },
        reduceMotion ? '+=1.2' : '+=0.7');
    });
    tl.add(starsIn(last, { duration: 2.4, each: 0.05 }), '+=0.9');
    tl.call(() => {
      done = true;
      gsap.to(hint, { opacity: 1, duration: T(1), onComplete: () => breathe(hint) });
    });

    catcher.setAttribute('aria-label', G.nextAria);
    catcher.focus({ preventScroll: true });
    catcher.addEventListener('click', () => {
      if (!done) { tl.timeScale(4); return; }
      catcher.hidden = true;
      Sky.pan(250, 5);
      goTo('question');
    });
  };

  /* ------------------------------------------------------------------------
     Scene 4 · The question
     ------------------------------------------------------------------------ */
  enter.question = (root) => {
    const Q = C.question;
    const prompt = starify($('.question__prompt', root));
    const list = $('.options', root);
    const reply = $('.question__reply', root);
    const say = (text) => {
      reply.textContent = text || '';
      gsap.fromTo(reply, { opacity: 0, y: 5 }, { opacity: 1, y: 0, duration: T(0.7), ease: 'sine.out' });
    };

    const buttons = Q.options.map((opt, i) => {
      const b = make('button', 'option', { type: 'button' });
      b.textContent = opt.text;
      b.addEventListener('click', () => {
        if (typeof Q.answer === 'number' && Q.answer !== i) {
          gsap.killTweensOf(b);
          gsap.set(b, { clearProps: 'opacity,transform' });   // let .is-wrong dim it
          b.classList.add('is-wrong');
          b.disabled = true;
          say(Q.wrong);
          return;
        }
        b.classList.add('is-right');
        buttons.forEach((o) => { o.disabled = true; });
        gsap.to(buttons.filter((o) => o !== b), { opacity: 0.2, duration: T(0.6), overwrite: true });
        say(opt.reply);
        gsap.delayedCall(reduceMotion ? 1.6 : 2.2, () => goTo('finale'));
      });
      list.appendChild(b);
      return b;
    });

    const box = $('.question', root);
    const eyebrow = $('.question__eyebrow', root);
    gsap.set(prompt, { opacity: 0 });
    gsap.set(buttons, { opacity: 0 });
    gsap.set(box, { autoAlpha: 0 });
    chapter(root, Q.chapter, () => {
      gsap.set(box, { autoAlpha: 1 });
      gsap.fromTo(eyebrow, { opacity: 0 }, { opacity: 1, duration: T(1) });
      starsIn(prompt, { duration: 1.8, each: 0.035 });
      gsap.fromTo(buttons, { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: T(0.9), ease: 'power2.out', stagger: 0.18, delay: T(2) });
    });
  };

  /* ------------------------------------------------------------------------
     Laughing face: drawn and animated by hand, like the wink, but in full colour
     ------------------------------------------------------------------------ */
  function makeLaugh(el) {
    el.innerHTML = `
      <svg viewBox="0 0 120 120">
        <defs>
          <radialGradient id="lf" cx=".38" cy=".3" r=".8">
            <stop offset="0" stop-color="#FFE9A8"/><stop offset=".55" stop-color="#FFC95C"/><stop offset="1" stop-color="#F59A3C"/>
          </radialGradient>
          <clipPath id="lm"><path d="M30 63 Q60 70 90 63 Q88 98 60 98 Q32 98 30 63Z"/></clipPath>
        </defs>
        <g class="l-head">
          <circle cx="60" cy="60" r="50" fill="url(#lf)"/>
          <ellipse cx="25" cy="66" rx="9" ry="6" fill="#FF7A6B" opacity=".45"/>
          <ellipse cx="95" cy="66" rx="9" ry="6" fill="#FF7A6B" opacity=".45"/>
          <g class="l-eyes" fill="none" stroke="#4A2417" stroke-width="5" stroke-linecap="round">
            <path d="M27 51 Q37 34 48 50"/><path d="M72 50 Q83 34 93 51"/>
          </g>
          <g class="l-mouth"><g clip-path="url(#lm)">
            <rect x="26" y="58" width="68" height="44" fill="#5A1E2C"/>
            <path d="M26 58H94V70Q60 78 26 70Z" fill="#FFF9F0"/>
            <ellipse cx="60" cy="98" rx="20" ry="14" fill="#FF7A6B"/>
          </g></g>
        </g>
        <path class="l-tear" d="M20 52 Q6 60 9 68 Q13 75 19 69 Q23 63 20 52Z" fill="#4FC3F7"/>
        <path class="l-tear" d="M100 52 Q114 60 111 68 Q107 75 101 69 Q97 63 100 52Z" fill="#4FC3F7"/>
      </svg>`;
  }

  function animateLaugh(el) {
    const head = $('.l-head', el);
    const mouth = $('.l-mouth', el);
    const eyes = $('.l-eyes', el);
    const tears = el.querySelectorAll('.l-tear');
    gsap.fromTo(el, { opacity: 1, scale: 0.8 }, { opacity: 1, scale: 1, duration: T(0.8), ease: 'power3.out' });
    if (reduceMotion) return;

    gsap.set(mouth, { svgOrigin: '60 63' });
    gsap.set(eyes, { svgOrigin: '60 50' });
    const loop = gsap.timeline({ repeat: -1, delay: 0.5 });
    // a run of "ha"s while the head rolls from side to side...
    loop.to(mouth, { scaleY: 0.62, duration: 0.14, ease: 'sine.inOut', yoyo: true, repeat: 15 }, 0);
    loop.to(head, { y: -4, duration: 0.14, ease: 'sine.inOut', yoyo: true, repeat: 15 }, 0);
    loop.to(eyes, { scaleY: 0.8, duration: 0.28, ease: 'sine.inOut', yoyo: true, repeat: 7 }, 0);
    loop.to(el, { keyframes: { rotation: [0, -13, 11, -9, 0] }, duration: 2.24, ease: 'sine.inOut' }, 0);
    // ...tears fly off...
    [0, 0.75, 1.5].forEach((at) => tears.forEach((t, k) => {
      loop.fromTo(t, { x: 0, y: 0, opacity: 1, scale: 0.5, transformOrigin: '50% 0%' },
        { x: k ? 20 : -20, y: 26, opacity: 0, scale: 1.05, duration: 0.7, ease: 'power1.in', immediateRender: false }, at);
    }));
    // ...and a breath before it starts again
    loop.to(mouth, { scaleY: 0.8, duration: 0.5, ease: 'sine.inOut' }, 2.3);
    loop.to(mouth, { scaleY: 1, duration: 0.35, ease: 'sine.in' }, 3);
  }

  /* ------------------------------------------------------------------------
     Scene 5 · Happy birthday: the letters rise, and the night fills with colour
     ------------------------------------------------------------------------ */
  const PARTY = ['#FF7A6B', '#FFC95C', '#6EE7B7', '#4FC3F7', '#FF9CCB'];
  const pickColors = () => {
    const k = (Math.random() * PARTY.length) | 0;
    return [PARTY[k], PARTY[(k + 1 + ((Math.random() * 3) | 0)) % PARTY.length], '#F5F9FF'];
  };

  const horizonY = () =>
    parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--horizon')) || window.innerHeight * 0.8;

  // drops thrown up where something breaks the surface, falling straight back
  function spray(cx, width, count = 16) {
    if (reduceMotion) return;
    const hz = horizonY();
    for (let k = 0; k < count; k++) {
      const d = make('span', 'drip', { 'aria-hidden': 'true' });
      document.body.appendChild(d);
      const x = cx + rand(-width / 2, width / 2);
      const up = rand(30, 120);
      const t = rand(0.45, 0.75);
      gsap.set(d, { left: x, top: hz, scale: rand(0.6, 1.2) });
      gsap.timeline({ delay: rand(0, 0.25), onComplete: () => d.remove() })
        .to(d, { x: rand(-24, 24), duration: t * 2, ease: 'none' }, 0)
        .to(d, { y: -up, duration: t, ease: 'power2.out' }, 0)
        .to(d, { y: 0, duration: t, ease: 'power2.in' }, t)
        .to(d, { opacity: 0, duration: 0.1 }, t * 2 - 0.1);
    }
  }

  // water running off something that has just come up, a few drops at a time
  function drips(el, count) {
    if (reduceMotion) return;
    for (let k = 0; k < count; k++) {
      gsap.delayedCall(rand(0.2, 3.2), () => {
        const r = el.getBoundingClientRect();
        const hz = horizonY();
        const x = r.left + r.width * rand(0.06, 0.9);
        const y = r.bottom - r.height * rand(0.12, 0.3);
        if (y >= hz - 4) return;
        const d = make('span', 'drip', { 'aria-hidden': 'true' });
        document.body.appendChild(d);
        gsap.set(d, { left: x, top: y });
        gsap.timeline({ onComplete: () => { d.remove(); Sky.splash(x, hz + 3, rand(10, 20)); } })
          .fromTo(d, { scaleY: 0.3, opacity: 0 }, { scaleY: 1, opacity: 1, duration: 0.35, ease: 'sine.out' })
          .to(d, { y: hz - y, scaleY: 1.5, duration: 0.25 + Math.sqrt((hz - y) / 1400), ease: 'power2.in' }, '+=0.15');
      });
    }
  }

  enter.finale = (root) => {
    const Fz = C.finale;
    const blurNode = document.getElementById('goo-blur');
    const gooBox = $('.age__goo', root);
    const nums = $('.age__nums', root);
    const from = $('.age__num--from', root);
    const to = $('.age__num--to', root);
    const years = $('.age__years', root);
    const sr = $('.age__sr', root);
    const rows = [$('.liquid--title', root), $('.liquid--name', root), $('.welcome', root)];
    const texts = [rows[0], rows[1], $('.liquid--welcome', root)];
    const laugh = $('.laugh', root);
    const after = $('.after', root);
    const slots = Tray.slots();

    // the scene itself shows at once; everything inside arrives on its own
    gsap.killTweensOf(root);
    gsap.set(root, { opacity: 1 });
    from.textContent = Fz.from;
    to.textContent = Fz.to;
    years.textContent = Fz.years;
    makeLaugh(laugh);
    gsap.set(rows, { autoAlpha: 0 });

    // one rippling-water filter per line of text, so each can settle on its own
    const defs = $('.fx defs', root);
    const fx = texts.map((el, i) => {
      const f = makeSvg('filter', { id: `liquid-${i}`, x: '-8%', y: '-40%', width: '116%', height: '180%' });
      const turb = makeSvg('feTurbulence', {
        type: 'fractalNoise', baseFrequency: '0.011 0.045', numOctaves: 2, seed: i * 7 + 3, result: 'n'
      });
      const disp = makeSvg('feDisplacementMap', {
        in: 'SourceGraphic', in2: 'n', scale: reduceMotion ? 3 : 46, xChannelSelector: 'R', yChannelSelector: 'G'
      });
      f.append(turb, disp);
      defs.appendChild(f);
      el.style.filter = `url(#liquid-${i}) drop-shadow(0 0 16px rgba(79,195,247,0.55))`;
      return { turb, disp };
    });

    // how liquid the numbers are: low = crisp, high = melting
    const goo = { v: 1.5 };
    const setGoo = () => blurNode.setAttribute('stdDeviation', goo.v.toFixed(2));
    setGoo();

    // the word on the water gets copies inside the liquid layer, so it can melt into the numbers
    const size = (el) => parseFloat(getComputedStyle(el).fontSize);
    const letterSize = size(from) * 0.4;
    const r17 = nums.getBoundingClientRect();               // where the numbers live, before any movement
    const home = { x: r17.left + r17.width / 2, y: r17.top + r17.height / 2 };
    const gapX = letterSize * 0.8;
    const wordW = (slots.length - 1) * gapX + letterSize;
    const margin = Math.min(48, window.innerWidth * 0.06);
    const wordX = Math.min(Math.max(home.x, margin + wordW / 2), window.innerWidth - margin - wordW / 2);
    const word = slots.map((s) => s.dataset.l).join('');
    const letters = slots.map((s, i) => {
      const c = centerOf(s);
      const e = make('span', 'age__letter');
      e.textContent = s.dataset.l;
      e.style.fontSize = `${letterSize}px`;
      gooBox.appendChild(e);
      // its place in the word, up in the sky
      const tx = wordX + (i - (slots.length - 1) / 2) * gapX;
      gsap.set(e, { left: tx, top: home.y, xPercent: -50, yPercent: -50, x: c.x - tx, y: c.y - home.y, scale: size(s) / letterSize });
      return { e, s, c, tx };
    });

    const tl = gsap.timeline({ delay: T(0.5) });

    // 1 · the word on the water brightens, then rises out of it, letter by letter
    tl.to(slots, {
      textShadow: '0 0 30px rgba(79,195,247,0.95), 0 0 6px rgba(245,249,255,0.95)',
      duration: T(0.9), ease: 'sine.inOut', stagger: 0.06
    });
    tl.addLabel('lift', '+=0.1');
    const rise = T(2.4);
    letters.forEach(({ e, s, c }, i) => {
      const at = `lift+=${i * T(0.2)}`;
      tl.call(() => {
        gsap.set(e, { opacity: 1 });          // still under the surface: the waterline hides it
        gsap.set(s, { opacity: 0 });
        Sky.splash(c.x, c.y + s.offsetHeight * 0.45, 34);
      }, null, at);
      tl.to(e, { y: 0, duration: rise, ease: 'power2.out' }, at);
      tl.to(e, { x: 0, duration: rise, ease: 'sine.inOut' }, at);
      tl.to(e, { scale: 1, duration: rise, ease: 'power1.inOut' }, at);
      tl.call(() => drips(e, 3), null, `${at}+=${T(0.9)}`);
    });
    tl.call(() => { Tray.el.hidden = true; sr.textContent = word; });

    // 2 · the word melts together and becomes 17
    tl.addLabel('to17', '+=0.9');
    // (not too liquid: thin letters would dissolve before they meet)
    tl.to(goo, { v: reduceMotion ? 4 : 8, duration: T(1.2), ease: 'sine.in', onUpdate: setGoo }, 'to17');
    letters.forEach(({ e, tx }) => {
      tl.to(e, { x: home.x - tx, scale: 1.25, duration: T(1.3), ease: 'power2.inOut' }, 'to17+=0.1');
      tl.to(e, { opacity: 0, duration: T(0.7), ease: 'sine.in' }, 'to17+=1');
    });
    tl.fromTo(from, { opacity: 0, scale: 0.8, transformOrigin: '50% 50%' },
      { opacity: 1, scale: 1, duration: T(1.1), ease: 'sine.out' }, 'to17+=0.6');
    tl.call(() => { sr.textContent = `${Fz.from} ${Fz.years}`; }, null, 'to17+=1');
    tl.to(goo, { v: 2.5, duration: T(1.4), ease: 'sine.out', onUpdate: setGoo }, 'to17+=1.3');
    tl.fromTo(years, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: T(1), ease: 'power2.out' }, 'to17+=1.8');

    // 3 · 17 drops into the water
    tl.addLabel('drop', '+=1.8');
    tl.to(years, { opacity: 0, y: 12, duration: T(0.6), ease: 'sine.in' }, 'drop');
    tl.to(nums, { y: () => horizonY() - r17.top + 12, scaleY: 1.18, duration: T(1.3), ease: 'power2.in' }, 'drop');
    tl.to(goo, { v: 7, duration: T(1.3), ease: 'power1.in', onUpdate: setGoo }, 'drop');
    tl.call(() => {
      const hz = horizonY();
      for (let k = 0; k < 4; k++) Sky.splash(r17.left + r17.width * (0.1 + k * 0.27), hz + 6, rand(60, 100));
      spray(home.x, r17.width, 22);
    }, null, `drop+=${T(0.95)}`);

    // 4 · 18 comes up out of the water, from deep and far away, towards her.
    //     It surfaces where her name is about to be.
    tl.addLabel('surface', '+=1.3');
    const nameBox = rows[1].getBoundingClientRect();
    const dx = nameBox.left + nameBox.width / 2 - home.x;
    const dy = Math.min(nameBox.top + nameBox.height / 2 - home.y, horizonY() - r17.bottom - 12);
    tl.call(() => {
      gsap.set(from, { opacity: 0 });
      gsap.set(to, { opacity: 1 });
      gsap.set(nums, {
        x: dx, y: horizonY() - r17.top + 8, scaleY: 1,
        z: reduceMotion ? 0 : -1600, rotationX: reduceMotion ? 0 : 62,
        transformPerspective: 900, transformOrigin: '50% 100%'
      });
      sr.textContent = `${Fz.to} ${Fz.years}`;
    }, null, 'surface');
    tl.to(nums, { y: dy, duration: T(2.8), ease: 'power3.out' }, 'surface+=0.05');
    tl.to(nums, { z: 0, duration: T(3.4), ease: 'power2.out' }, 'surface+=0.05');
    tl.to(nums, { rotationX: 0, duration: T(3), ease: 'power2.out' }, 'surface+=0.05');
    tl.to(goo, { v: 2.5, duration: T(3), ease: 'sine.out', onUpdate: setGoo }, 'surface');
    tl.call(() => {
      const hz = horizonY();
      const cx = home.x + dx;
      for (let k = 0; k < 3; k++) Sky.splash(cx + rand(-0.4, 0.4) * r17.width, hz + 5, rand(50, 90));
      spray(cx, r17.width * 0.8, 24);
    }, null, `surface+=${T(0.25)}`);
    tl.call(() => drips(nums, 16), null, `surface+=${T(0.9)}`);
    tl.fromTo(years, { opacity: 0, x: dx, y: dy + 8 }, { opacity: 1, y: dy, duration: T(1), ease: 'power2.out' }, `surface+=${T(2.4)}`);

    // 5 · and 18 melts into the birthday wish, spreading out from her name
    function pour(row, f) {
      if (row.contains(laugh)) gsap.set(laugh, { opacity: 1 });
      gsap.fromTo(row, { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: T(1.6), ease: 'power2.out' });
      gsap.fromTo(f.disp, { attr: { scale: reduceMotion ? 3 : 70 } },
        { attr: { scale: 4 }, duration: T(3), ease: 'power2.out' });
      if (!reduceMotion) {
        drips(row, 8);
        // it never quite stops moving, like water
        gsap.to(f.turb, { attr: { baseFrequency: '0.016 0.06' }, duration: 5, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 3 });
      }
    }
    tl.addLabel('wish', '+=0.9');
    tl.to(years, { opacity: 0, duration: T(0.6) }, 'wish');
    tl.to(goo, { v: reduceMotion ? 4 : 16, duration: T(1.3), ease: 'sine.in', onUpdate: setGoo }, 'wish');
    tl.set(nums, { transformOrigin: '50% 50%' }, 'wish');
    tl.to(nums, { scale: 1.3, opacity: 0, duration: T(1.4), ease: 'power1.in' }, 'wish+=0.3');
    [1, 0, 2].forEach((k, n) => tl.call(() => pour(rows[k], fx[k]), null, `wish+=${T(0.7 + n * 0.4)}`));
    tl.call(() => Garden.shower(), null, `wish+=${T(1.2)}`);
    tl.call(fireworkShow, null, `wish+=${T(2.2)}`);
    tl.call(celebrate, null, `wish+=${T(3)}`);
    tl.call(() => animateLaugh(laugh), null, `wish+=${T(3.4)}`);

    // 6 · she can keep the party going, or start over
    tl.to(after, { autoAlpha: 1, duration: T(1.2) }, `wish+=${T(5.6)}`);
    if (reduceMotion) $('.after__hint', root).textContent = '';

    root.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('button')) Sky.firework(e.clientX, e.clientY, pickColors());
    });
    $('.after__replay', root).addEventListener('click', () => {
      location.href = location.href.split(/[?#]/)[0];
    });
  };

  // busy at first, then settles into one every few seconds
  function fireworkShow() {
    if (reduceMotion) return;
    let shot = 0;
    const fire = () => {
      const w = window.innerWidth;
      // on wide screens most of them open beside the words, not behind them
      const x = w >= 900 && Math.random() < 0.75 ? rand(0.6, 0.94) : rand(0.12, 0.88);
      if (!document.hidden) Sky.firework(x * w, rand(0.1, 0.5) * window.innerHeight, pickColors());
      shot++;
      gsap.delayedCall(shot < 14 ? rand(0.45, 1) : rand(2, 3.8), fire);
    };
    fire();
  }

  // one burst of confetti from each side of the waterline
  function celebrate() {
    if (typeof window.confetti !== 'function' || reduceMotion) return;
    const horizonY = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--horizon')) || window.innerHeight * 0.8;
    const wide = window.innerWidth >= 768;
    const base = {
      colors: [...PARTY, '#F5F9FF'],
      shapes: ['star', 'circle', 'square'],
      particleCount: wide ? 90 : 55,
      spread: 50,
      startVelocity: wide ? 58 : 46,
      gravity: 0.7,
      decay: 0.92,
      ticks: 260,
      scalar: 0.8,
      disableForReducedMotion: true
    };
    const y = horizonY / window.innerHeight;
    confetti({ ...base, angle: 64, origin: { x: 0, y } });
    confetti({ ...base, angle: 116, origin: { x: 1, y } });
  }

  /* ------------------------------------------------------------------------
     Go
     ------------------------------------------------------------------------ */
  Sky.init();

  // Testing shortcut: add ?scene=things, thanks, question or finale to the
  // address to skip ahead (and ?scene=things&page=4 for one page).
  const params = new URLSearchParams(location.search);
  const jump = params.get('scene');

  // wait for fonts so the split letters measure correctly
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    if (jump && jump !== 'intro' && scenes[jump]) {
      scenes.intro.hidden = true;
      scenes.intro.classList.remove('is-active');
      current = jump;
      scenes[jump].hidden = false;
      scenes[jump].classList.add('is-active');
      Sky.pan(110, 0.01);
      if (jump !== 'things') Tray.build(C.things.word || C.name, 99);   // later scenes expect the word on the water
      enter[jump](scenes[jump]);
    } else {
      runIntro();
    }
  });
})();
