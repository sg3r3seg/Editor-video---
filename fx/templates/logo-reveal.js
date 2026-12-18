export default {
  name: 'Logo Reveal', name_he: 'חשיפת לוגו', duration: 4,
  defaults: { text: 'BAGEL', sub: '', color: '#00e5ff', color2: '#ff2bd6' },
  create(env, R) {
    const { ctx, W, H, u, D, params: p, logo } = env, rnd = R.rng(3);
    const sparks = Array.from({ length: 90 }, () => [rnd() * 7, 250 + rnd() * 500, rnd() * 5 + 2, rnd() < .5]);
    const r = 250 * u;
    return { draw(t) {
      R.background(env);
      const out = 1 - R.prog(t, D - .5, .5), cx = W / 2, cy = H / 2 - (logo ? 60 * u : 0);
      const ring = R.io3(R.prog(t, .1, 1.1));
      const arcs = g => { g.lineCap = 'round'; g.lineWidth = 12 * u;
        g.strokeStyle = p.color; g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * ring); g.stroke();
        g.strokeStyle = p.color2; g.beginPath(); g.arc(cx, cy, r, Math.PI / 2, Math.PI / 2 + Math.PI * ring); g.stroke(); };
      ctx.globalAlpha = out; if (ring > 0) { R.glow(ctx, W, H, arcs, 8, out); ctx.globalAlpha = out; arcs(ctx); }
      const burst = R.prog(t, 1.15, 1.2);
      if (burst > 0 && burst < 1) for (const [a, dist, s, c] of sparks) {
        const d = r + dist * u * R.out3(burst);
        ctx.globalAlpha = (1 - burst) * out; ctx.fillStyle = c ? p.color : p.color2;
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, s * u, 0, 7); ctx.fill();
      }
      const pop = R.prog(t, .9, .6), k = pop ? .4 + .6 * R.back(pop) : 0;
      if (k > 0) {
        ctx.save(); ctx.globalAlpha = Math.min(1, pop * 2) * out; ctx.translate(cx, cy); ctx.scale(k, k);
        if (logo) { const s = r * 1.4 / Math.max(logo.width, logo.height); ctx.drawImage(logo, -logo.width * s / 2, -logo.height * s / 2, logo.width * s, logo.height * s); }
        else R.text(ctx, p.text, 0, 0, { size: 120 * u, maxW: r * 1.6 });
        ctx.restore();
      }
      const a = R.out3(R.prog(t, 1.5, .7));
      ctx.globalAlpha = a * out;
      const y = cy + r + 90 * u + (1 - a) * 30 * u;
      if (logo) R.text(ctx, p.text, cx, y, { size: 90 * u, maxW: W * .85 });
      if (p.sub) R.text(ctx, p.sub, cx, y + (logo ? 90 * u : 0), { size: 48 * u, weight: 400, maxW: W * .85, color: p.color });
    } };
  },
};
