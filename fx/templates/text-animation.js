export default {
  name: 'Text Animation', name_he: 'אנימציית טקסט', duration: 4,
  defaults: { text: 'ברוכים הבאים', sub: 'Welcome to the channel', color: '#00e5ff' },
  create(env, R) {
    const { ctx, W, H, u, D, params: p } = env;
    const size = R.fitSize(ctx, p.text, W * .86, 160 * u);
    const letters = R.layoutLetters(ctx, p.text, W / 2, size);
    const step = Math.min(.07, 1.4 / letters.length);
    return { draw(t) {
      R.background(env);
      for (const c of letters) {
        const a = R.prog(t, .2 + c.order * step, .5), out = R.prog(t, D - .8 + c.order * step * .3, .35);
        if (!a) continue;
        ctx.save(); ctx.globalAlpha = Math.min(1, a * 1.6) * (1 - out);
        ctx.translate(c.x, H / 2 + (1 - R.back(a)) * 90 * u - out * 60 * u);
        ctx.rotate((1 - R.out3(a)) * .35);
        R.text(ctx, c.ch, 0, 0, { size });
        ctx.restore();
      }
      const out = 1 - R.prog(t, D - .5, .5), w = Math.min(W * .5, 600 * u) * R.io3(R.prog(t, 1.2, .8));
      ctx.globalAlpha = out; ctx.fillStyle = p.color; ctx.fillRect(W / 2 - w / 2, H / 2 + size * .7, w, 8 * u);
      ctx.globalAlpha = R.prog(t, 1.6, .7) * out;
      if (p.sub) R.text(ctx, p.sub, W / 2, H / 2 + size * .7 + 70 * u, { size: 52 * u, weight: 400, maxW: W * .85, color: p.color });
    } };
  },
};
