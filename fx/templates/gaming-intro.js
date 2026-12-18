export default {
  name: 'Gaming Intro', name_he: 'פתיח גיימינג', duration: 5,
  defaults: { text: 'SHAYGAMER', sub: 'מתחילים לשחק!', color: '#39ff14', color2: '#8a2bff' },
  create(env, R) {
    const { ctx, W, H, u, D, params: p } = env, rnd = R.rng(21);
    const bits = Array.from({ length: 70 }, () => [rnd() * W, rnd(), (rnd() * 14 + 4) * u, rnd() * 400 * u + 120 * u]);
    return { draw(t) {
      R.background(env, ['#1b0b45', '#04020c']);
      const out = 1 - R.prog(t, D - .4, .4), hz = H * .62;
      ctx.globalAlpha = out;
      if (!env.transparent) { // synthwave floor
        ctx.strokeStyle = p.color2; ctx.lineWidth = 3 * u;
        for (let i = 0; i < 16; i++) { const k = ((i + t * 3) % 16) / 16, y = hz + (H - hz) * k * k; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        for (let i = -12; i <= 12; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 40 * u, hz); ctx.lineTo(W / 2 + i * 380 * u, H); ctx.stroke(); }
      }
      ctx.fillStyle = p.color;
      for (const [x, ph, s, v] of bits) { ctx.globalAlpha = .5 * out; ctx.fillRect(x, (ph * H + t * v) % H, s, s); }
      // 3-2-1 countdown, then slam
      if (t < 1.5) {
        const n = 3 - Math.floor(t / .5), k = (t % .5) / .5;
        ctx.globalAlpha = 1 - k * .6;
        R.text(ctx, String(n), W / 2, H * .44, { size: (420 - 160 * R.out3(k)) * u, color: p.color, stroke: '#000', strokeW: 14 * u });
        return;
      }
      const a = R.prog(t, 1.5, .35), shake = (1 - R.prog(t, 1.82, .5)) * (t > 1.82 ? 22 * u : 0);
      ctx.save(); ctx.translate(W / 2 + Math.sin(t * 80) * shake, H * .44 + Math.cos(t * 95) * shake);
      ctx.scale(R.lerp(4, 1, a * a), R.lerp(4, 1, a * a));
      ctx.globalAlpha = a * out;
      const size = R.fitSize(ctx, p.text, W * .84, 200 * u);
      for (let i = 10; i > 0; i--) R.text(ctx, p.text, i * 1.6 * u, i * 1.6 * u, { size, color: p.color2 });
      R.text(ctx, p.text, 0, 0, { size, stroke: '#000', strokeW: 16 * u, color: p.color });
      ctx.restore();
      const b = R.back(R.prog(t, 2.4, .5));
      if (t > 2.4) { ctx.globalAlpha = out; ctx.translate(W / 2, H * .44 + size * .95); ctx.scale(b, b);
        R.text(ctx, p.sub, 0, 0, { size: 76 * u, maxW: W * .8, stroke: '#000', strokeW: 10 * u }); }
      const flash = 1 - R.prog(t, 1.82, .25);
      if (t > 1.82 && flash > 0) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = flash * .7; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); }
    } };
  },
};
