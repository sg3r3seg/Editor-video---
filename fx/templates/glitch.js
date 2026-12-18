export default {
  name: 'Glitch Effect', name_he: 'אפקט גליץ׳', duration: 4,
  defaults: { text: 'שגיאת מערכת', sub: 'SYSTEM ERROR', color: '#00fff0', color2: '#ff0055' },
  create(env, R) {
    const { ctx, W, H, u, D, params: p } = env;
    const src = R.canvas(W, H), s = src.getContext('2d');
    const tint = color => { const c = R.canvas(W, H), g = c.getContext('2d'); return () => { g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, W, H); return c; }; };
    const size = R.text(s, p.text, W / 2, H / 2, { size: 170 * u, maxW: W * .84 });
    if (p.sub) R.text(s, p.sub, W / 2, H / 2 + size * .85, { size: 56 * u, weight: 700, maxW: W * .84 });
    const a = tint(p.color)(), b = tint(p.color2)();
    return { draw(t) {
      R.background(env, ['#10101c', '#020204']);
      const rnd = R.rng(100 + Math.floor(t * 14));
      const hit = rnd() < .35 || t % .9 < .28 || t > D - .5, k = hit ? (rnd() * 34 + 6) * u : 2 * u;
      ctx.globalAlpha = R.prog(t, 0, .2) * (1 - R.prog(t, D - .2, .2));
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(a, -k, 0); ctx.drawImage(b, k, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(src, 0, 0);
      if (hit) for (let i = 0; i < 9; i++) {
        const y = Math.floor(rnd() * H), h = Math.ceil(rnd() * 46 * u) + 2, dx = (rnd() - .5) * 180 * u;
        ctx.drawImage(src, 0, y, W, h, dx, y, W, h);
        if (rnd() < .4) { ctx.fillStyle = rnd() < .5 ? p.color : p.color2; ctx.fillRect(rnd() * W, y, rnd() * 260 * u, 4 * u); }
      }
      if (!env.transparent) { ctx.fillStyle = 'rgba(0,0,0,.28)'; for (let y = (t * 60 % 6); y < H; y += 6) ctx.fillRect(0, y, W, 2); }
    } };
  },
};
