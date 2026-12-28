/* Synchronos — message « de sable » au centre de l'écran : les grains arrivent, forment le texte, puis s'envolent. */
const Sand = (() => {
  const IN = 380, HOLD = 260, OUT = 360;            // 1 seconde au total (ms)
  const COLORS = ['#fff0c4', '#f3dc9a', '#e2b866', '#c9954a'];
  let cv = null, raf = 0;

  function stop() { cancelAnimationFrame(raf); cv?.remove(); cv = null; }

  function show(text) {
    stop();
    const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
    cv = document.createElement('canvas'); cv.className = 'sandMsg'; cv.setAttribute('role', 'status'); cv.setAttribute('aria-label', text);
    cv.width = W * dpr; cv.height = H * dpr;
    document.body.append(cv);
    const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);

    // le texte est d'abord dessiné hors écran, puis découpé en grains
    const size = Math.min(68, W * 0.14), off = document.createElement('canvas');
    off.width = W; off.height = Math.ceil(size * 2);
    const o = off.getContext('2d', { willReadFrequently: true });
    o.font = `700 ${size}px Georgia, serif`; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillStyle = '#fff';
    o.fillText(text, W / 2, off.height / 2);
    const px = o.getImageData(0, 0, off.width, off.height).data, top = H / 2 - off.height / 2, grains = [];
    for (let y = 0; y < off.height; y += 2)
      for (let x = 0; x < off.width; x += 2) {
        if (px[(y * off.width + x) * 4 + 3] < 128) continue;
        const ty = top + y;
        grains.push({
          x, y: ty,
          sx: x - W * (0.25 + Math.random() * 0.45), sy: ty + (Math.random() - 0.5) * 140,   // arrive poussé par le vent
          ex: x + W * (0.1 + Math.random() * 0.35), ey: ty + 40 + Math.random() * 170,         // repart et retombe
          d: (x / W) * 0.35 + Math.random() * 0.1,
          c: COLORS[(Math.random() * COLORS.length) | 0],
        });
      }

    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clamp = (v) => Math.max(0, Math.min(1, v));
    let t0 = null;
    const frame = (now) => {
      t0 ??= now;
      const t = now - t0;
      if (t >= IN + HOLD + OUT) return stop();
      ctx.clearRect(0, 0, W, H);
      const veil = Math.min(clamp(t / IN), clamp((IN + HOLD + OUT - t) / OUT));
      const g = ctx.createLinearGradient(0, top - 20, 0, top + off.height + 20);
      g.addColorStop(0, 'rgba(4,6,15,0)'); g.addColorStop(0.5, `rgba(4,6,15,${0.82 * veil})`); g.addColorStop(1, 'rgba(4,6,15,0)');
      ctx.fillStyle = g; ctx.fillRect(0, top - 20, W, off.height + 40);
      for (const p of grains) {
        let x = p.x, y = p.y, a = 1;
        if (calm) a = veil;
        else if (t < IN) {
          const k = clamp((t / IN - p.d) / (1 - p.d)), e = 1 - (1 - k) ** 3;
          x = p.sx + (p.x - p.sx) * e; y = p.sy + (p.y - p.sy) * e; a = k;
        } else if (t > IN + HOLD) {
          const k = clamp(((t - IN - HOLD) / OUT - p.d) / (1 - p.d)), e = k * k;
          x = p.x + (p.ex - p.x) * e; y = p.y + (p.ey - p.y) * e; a = 1 - k;
        }
        if (a <= 0) continue;
        ctx.globalAlpha = a; ctx.fillStyle = p.c; ctx.fillRect(x, y, 2.2, 2.2);
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }

  return { show, stop };
})();
