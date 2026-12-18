export default {
  name: 'Neon Effect', name_he: 'אפקט ניאון', duration: 4,
  defaults: { text: 'לייב עכשיו', sub: 'LIVE NOW', color: '#ff2bd6', color2: '#00e5ff' },
  create(env, R) {
    const { ctx, W, H, u, D, params: p } = env, rnd = R.rng(11);
    const flicker = Array.from({ length: 40 }, () => rnd() > .5);
    return { draw(t) {
      R.background(env, ['#1a0b24', '#05020a']);
      const on = t < 1 ? (flicker[Math.floor(t * 30)] ? 1 : .12) : (Math.abs(t - D * .62) < .05 ? .3 : 1);
      const out = 1 - R.prog(t, D - .4, .4), size = R.fitSize(ctx, p.text, W * .72, 170 * u);
      ctx.font = R.fontStr(size);
      const bw = ctx.measureText(p.text).width + 140 * u, bh = size * 2 + 60 * u;
      const tubes = g => {
        g.lineWidth = 8 * u; g.strokeStyle = p.color2; g.beginPath(); g.roundRect(W / 2 - bw / 2, H / 2 - bh / 2, bw, bh, 40 * u); g.stroke();
        R.text(g, p.text, W / 2, H / 2 - size * .25, { size, color: null, stroke: p.color, strokeW: 10 * u });
        if (p.sub) R.text(g, p.sub, W / 2, H / 2 + size * .6, { size: size * .36, weight: 700, color: p.color2, maxW: bw * .85 });
      };
      R.glow(ctx, W, H, tubes, 9, on * out);
      R.glow(ctx, W, H, tubes, 3, on * out);
      ctx.globalAlpha = on * out; tubes(ctx);
      R.text(ctx, p.text, W / 2, H / 2 - size * .25, { size, color: null, stroke: '#fff', strokeW: 2.5 * u });
    } };
  },
};
