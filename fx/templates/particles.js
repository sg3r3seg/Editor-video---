export default {
  name: 'Particle Effect', name_he: 'אפקט חלקיקים', duration: 5,
  defaults: { text: 'קסם', color: '#ffd166', color2: '#00e5ff' },
  create(env, R) {
    const { ctx, W, H, u, D, params: p } = env, rnd = R.rng(5);
    const c = R.canvas(W, H), g = c.getContext('2d', { willReadFrequently: true });
    R.text(g, p.text, W / 2, H / 2, { size: 360 * u, maxW: W * .84 });
    const data = g.getImageData(0, 0, W, H).data, step = Math.max(4, Math.round(7 * u)), pts = [];
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (data[(y * W + x) * 4 + 3] > 128)
      pts.push({ x, y, a: rnd() * 7, d: (.3 + rnd() * .9) * Math.max(W, H) * .6, delay: rnd() * .7, c: rnd() < .7 });
    return { draw(t) {
      R.background(env);
      const leave = R.prog(t, D - 1.1, 1.1);
      ctx.globalCompositeOperation = 'lighter';
      for (const q of pts) {
        const k = 1 - R.out3(R.prog(t, q.delay, 1.6)) + leave * leave;
        const wob = 1.6 * u * Math.sin(t * 5 + q.a * 3);
        ctx.globalAlpha = 1 - leave;
        ctx.fillStyle = q.c ? p.color : p.color2;
        ctx.fillRect(q.x + Math.cos(q.a + k * 2) * q.d * k + wob, q.y + Math.sin(q.a + k * 2) * q.d * k + wob, step * .72, step * .72);
      }
    } };
  },
};
