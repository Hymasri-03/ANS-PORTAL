/* Drifting dots joined by lines. Returns a function that stops it. */
export function createPlexus(cv) {
  const ctx = cv.getContext('2d');
  let W,
    H,
    pts = [],
    raf = 0;
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const size = () => {
    const r = cv.getBoundingClientRect(),
      pr = Math.min(devicePixelRatio || 1, 2);
    W = r.width;
    H = r.height;
    cv.width = W * pr;
    cv.height = H * pr;
    ctx.setTransform(pr, 0, 0, pr, 0, 0);
    const n = Math.round(Math.min(70, (W * H) / 14000));
    pts = Array.from({ length: n }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
    }));
  };
  let last = performance.now();
  const fr = (t) => {
    if (!cv.isConnected) return;
    const k = Math.min(3, (t - last) / 16.67);
    last = t;
    ctx.clearRect(0, 0, W, H);
    for (const p of pts) {
      p.x += p.vx * k;
      p.y += p.vy * k;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
    }
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      for (let j = i + 1; j < pts.length; j++) {
        const b = pts[j],
          d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 120) {
          ctx.strokeStyle = `rgba(110,170,255,${(1 - d / 120) * 0.35})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      ctx.fillStyle = 'rgba(150,195,255,.8)';
      ctx.beginPath();
      ctx.arc(a.x, a.y, 1.6, 0, 6.28);
      ctx.fill();
    }
    if (!RM) raf = requestAnimationFrame(fr);
  };
  size();
  const observer = new ResizeObserver(size);
  observer.observe(cv);
  raf = requestAnimationFrame(fr);
  return () => {
    cancelAnimationFrame(raf);
    observer.disconnect();
  };
}
