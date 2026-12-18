export default {
  name: 'Cinematic Intro', name_he: 'פתיח קולנועי', duration: 5,
  defaults: { text: 'הסיפור מתחיל', sub: 'A MOTION CLIPS FILM', color: '#ffb347' },
  create(env, R) {
    const { ctx, W, H, u, D, params: p } = env, rnd = R.rng(7);
    const dust = Array.from({ length: 140 }, () => [rnd() * W, rnd() * H, rnd() * 2.5 * u + .5, rnd() * 30 * u + 8, rnd()]);
    return { draw(t) {
      R.background(env, ['#1c1420', '#030305']);
      const zoom = 1 + .08 * t / D, appear = R.out3(R.prog(t, .5, 1.6)), out = 1 - R.prog(t, D - .7, .7);
      ctx.globalAlpha = out;
      ctx.fillStyle = p.color;
      for (const [x, y, r, v, ph] of dust) { ctx.globalAlpha = out * (.25 + .25 * Math.sin(t * 2 + ph * 9)); ctx.beginPath(); ctx.arc((x + t * v * .4) % W, (y - t * v + H * 9) % H, r, 0, 7); ctx.fill(); }
      // anamorphic light streak
      const sx = R.lerp(-.3, 1.3, R.io3(R.prog(t, .2, 2.6))) * W;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, W * .45);
      g.addColorStop(0, p.color); g.addColorStop(1, 'transparent');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = .75 * out * Math.sin(Math.PI * R.prog(t, .2, 2.6)); ctx.translate(sx, H / 2); ctx.scale(1, .035); ctx.fillStyle = g; ctx.fillRect(-W, -W, 2 * W, 2 * W); ctx.restore();
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.globalAlpha = appear * out;
      let size;
      R.glow(ctx, W, H, g2 => { g2.translate(W / 2, H / 2); R.text(g2, p.text, 0, 0, { size: 150 * u, maxW: W * .84, color: p.color }); }, 7, .7 * appear * out);
      size = R.text(ctx, p.text, 0, (1 - appear) * 40 * u, { size: 150 * u, maxW: W * .84, color: '#fff7ea' });
      const lw = W * .28 * R.io3(R.prog(t, 1.4, 1));
      ctx.fillStyle = p.color; ctx.fillRect(-lw / 2, size * .7, lw, 3 * u);
      ctx.globalAlpha = R.prog(t, 1.9, .8) * out;
      R.text(ctx, p.sub, 0, size * .7 + 55 * u, { size: 38 * u, weight: 400, maxW: W * .8, color: '#d8cbb8' });
      ctx.restore();
      if (!env.transparent) { // letterbox bars
        const bar = H * .09 * R.out3(R.prog(t, 0, 1));
        ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
      }
    } };
  },
};
