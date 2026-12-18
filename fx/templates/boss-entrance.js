export default {
  name: 'Boss Entrance', name_he: 'כניסת בוס', duration: 5,
  defaults: { text: 'הבוס הגדול', sub: 'אזהרה', color: '#ff1f3d', color2: '#ffd23a' },
  create(env, R) {
    const { ctx, W, H, u, D, params: p } = env;
    return { draw(t) {
      R.background(env, ['#2a0610', '#050002']);
      const out = 1 - R.prog(t, D - .35, .35), hit = R.prog(t, 1.4, .5);
      const rnd = R.rng(7 + Math.floor(t * 30)), sh = t > 1.55 ? (1 - R.prog(t, 1.55, .6)) * 34 * u : 0;
      ctx.translate((rnd() - .5) * sh, (rnd() - .5) * sh);
      ctx.globalAlpha = out;
      // warning tapes slide in from both sides
      for (const [y, dir] of [[H * .2, 1], [H * .8, -1]]) {
        const x = (1 - R.out3(R.prog(t, .1, .5))) * W * dir, h = 110 * u;
        ctx.save(); ctx.translate(x, y - h / 2); ctx.beginPath(); ctx.rect(-50 * u, 0, W + 100 * u, h); ctx.clip();
        ctx.fillStyle = p.color2; ctx.fillRect(-50 * u, 0, W + 100 * u, h);
        ctx.fillStyle = '#14040a';
        for (let sx = -300 * u + (t * 160 * u * dir) % (100 * u); sx < W + 200 * u; sx += 100 * u) { ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx + 45 * u, 0); ctx.lineTo(sx + 5 * u, h); ctx.lineTo(sx - 40 * u, h); ctx.fill(); }
        ctx.restore();
      }
      if (t > .5) { ctx.globalAlpha = out * (Math.sin(t * 14) > -.4 ? 1 : .25); R.text(ctx, '⚠ ' + p.sub + ' ⚠', W / 2, H * .34, { size: 78 * u, color: p.color, maxW: W * .85 }); }
      if (t > 1.4) {
        const k = R.lerp(3.2, 1, R.out3(hit));
        ctx.save(); ctx.globalAlpha = out * hit; ctx.translate(W / 2, H / 2); ctx.scale(k, k);
        ctx.shadowColor = p.color; ctx.shadowBlur = 50 * u;
        R.text(ctx, p.text, 0, 0, { size: 170 * u, maxW: W * .86, stroke: p.color, strokeW: 16 * u });
        ctx.restore();
        const bw = W * .72, fill = R.io3(R.prog(t, 2.1, 1.3));
        ctx.globalAlpha = out * R.prog(t, 1.9, .3);
        ctx.fillStyle = '#330a12'; ctx.fillRect((W - bw) / 2, H * .63, bw, 40 * u);
        ctx.fillStyle = p.color; ctx.fillRect((W - bw) / 2 + bw * (1 - fill), H * .63, bw * fill, 40 * u);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 4 * u; ctx.strokeRect((W - bw) / 2, H * .63, bw, 40 * u);
      }
    } };
  },
};
