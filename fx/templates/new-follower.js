export default {
  name: 'New Follower Alert', name_he: 'התראת עוקב חדש', duration: 4,
  defaults: { text: 'נועה', sub: 'עוקב חדש!', color: '#ff4d5e' },
  create(env, R) {
    const { ctx, W, H, u, D, params: p } = env;
    return { draw(t) {
      R.background(env, ['#1f1d52', '#0a0926']);
      const out = R.io3(R.prog(t, D - .5, .5)), pop = R.back(R.prog(t, .15, .55));
      const w = Math.min(900 * u, W * .9), h = 240 * u;
      ctx.translate(W / 2, H / 2 - out * H * .7); ctx.globalAlpha = 1 - out;
      // confetti burst behind the card
      const rnd = R.rng(11), age = Math.max(0, t - .4);
      for (let i = 0; i < 70; i++) {
        const an = rnd() * Math.PI * 2, v = (250 + rnd() * 550) * u, c = ['#ffd23a', '#38f5d0', '#7b61ff', p.color][i % 4];
        if (!age) continue;
        const d = v * R.out3(R.clamp(age / 1.2));
        ctx.save(); ctx.globalAlpha = (1 - out) * (1 - R.prog(age, 1, 1.2));
        ctx.translate(Math.cos(an) * d, Math.sin(an) * d + 180 * u * age * age); ctx.rotate(an + age * 6);
        ctx.fillStyle = c; ctx.fillRect(-10 * u, -5 * u, 22 * u, 11 * u); ctx.restore();
      }
      ctx.scale(pop, pop);
      ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = 36 * u;
      ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.fill(); ctx.shadowBlur = 0;
      const side = R.isRTL(p.sub) ? 1 : -1, ax = side * (w / 2 - 120 * u);
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(ax, 0, 86 * u, 0, 7); ctx.fill();
      R.text(ctx, [...p.text][0] || '', ax, 0, { size: 90 * u });
      R.text(ctx, p.text, -side * 90 * u, -34 * u, { size: 74 * u, color: '#12113a', maxW: w - 340 * u });
      R.text(ctx, p.sub, -side * 90 * u, 50 * u, { size: 46 * u, weight: 700, color: p.color, maxW: w - 340 * u });
    } };
  },
};
