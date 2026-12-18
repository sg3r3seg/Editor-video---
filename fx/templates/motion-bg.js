export default {
  name: 'Motion Background', name_he: 'רקע בתנועה', duration: 6,
  defaults: { text: '', color: '#5b2cff', color2: '#00d4ff' },
  create(env, R) {
    const { ctx, W, H, u, D, params: p } = env, rnd = R.rng(13);
    // All motion uses whole cycles over D, so the clip loops seamlessly.
    const blobs = Array.from({ length: 7 }, (_, i) => ({ x: rnd(), y: rnd(), r: .25 + rnd() * .3, ph: rnd() * 7, c: i % 2 ? p.color : p.color2 }));
    const stars = Array.from({ length: 80 }, () => [rnd() * W, rnd() * H, (rnd() * 3 + 1) * u, 1 + Math.floor(rnd() * 2), rnd() * 7]);
    return { draw(t) {
      const w = t / D * Math.PI * 2;
      if (!env.transparent) { ctx.fillStyle = '#070718'; ctx.fillRect(0, 0, W, H); }
      ctx.globalCompositeOperation = 'lighter';
      for (const b of blobs) {
        const x = (b.x + .18 * Math.sin(w + b.ph)) * W, y = (b.y + .18 * Math.cos(w + b.ph * 2)) * H, r = b.r * Math.max(W, H);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, b.c); g.addColorStop(1, 'transparent');
        ctx.globalAlpha = .38; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      ctx.fillStyle = '#fff';
      for (const [x, y, r, v, ph] of stars) { ctx.globalAlpha = .25 + .25 * Math.sin(w * 3 + ph); ctx.beginPath(); ctx.arc(x, (y - t / D * H * v + H * 2) % H, r, 0, 7); ctx.fill(); }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      if (p.text) R.text(ctx, p.text, W / 2, H / 2, { size: 130 * u, maxW: W * .85 });
    } };
  },
};
