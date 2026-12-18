export default {
  name: 'Live Poll', name_he: 'סקר חי', duration: 6,
  // sub: "option:percent,option:percent" (2-4 options)
  defaults: { text: 'מה משחקים עכשיו?', sub: 'מיינקראפט:46,פורטנייט:31,רובלוקס:23', color: '#38f5d0', color2: '#7b61ff' },
  create(env, R) {
    const { ctx, W, H, u, D, params: p } = env;
    const opts = p.sub.split(',').map(s => { const [name, v] = s.split(':'); return { name: name.trim(), v: R.clamp(Number(v) || 0, 0, 100) }; }).slice(0, 4);
    const max = Math.max(...opts.map(o => o.v));
    return { draw(t) {
      R.background(env, ['#1f1d52', '#0a0926']);
      const w = Math.min(920 * u, W * .9), row = 140 * u, h = 250 * u + opts.length * row, x = -w / 2, out = R.prog(t, D - .4, .4);
      ctx.translate(W / 2, H / 2 + out * H); ctx.globalAlpha = 1 - out;
      const s = R.back(R.prog(t, 0, .5)); ctx.scale(s, s);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.roundRect(x, -h / 2, w, h, 40 * u); ctx.fill();
      ctx.fillStyle = '#ff4d5e'; ctx.beginPath(); ctx.arc(0, -h / 2 + 46 * u, (13 + 3 * Math.sin(t * 6)) * u, 0, 7); ctx.fill();
      R.text(ctx, p.text, 0, -h / 2 + 125 * u, { size: 66 * u, color: '#12113a', maxW: w * .88 });
      opts.forEach((o, i) => {
        const y = -h / 2 + 215 * u + i * row, k = R.io3(R.prog(t, .8 + i * .15, 2.4)), bw = w - 80 * u, rtl = R.isRTL(o.name);
        const fw = bw * o.v / 100 * k;
        ctx.fillStyle = '#ecebff'; ctx.beginPath(); ctx.roundRect(x + 40 * u, y, bw, 108 * u, 22 * u); ctx.fill();
        ctx.save(); ctx.clip(); ctx.fillStyle = t > 3.8 && o.v === max ? p.color : '#c9c2ff'; ctx.fillRect(rtl ? x + 40 * u + bw - fw : x + 40 * u, y, fw, 108 * u); ctx.restore();
        const side = rtl ? 1 : -1;
        R.text(ctx, o.name, side * (w / 2 - 75 * u), y + 54 * u, { size: 48 * u, color: '#12113a', align: rtl ? 'right' : 'left', maxW: bw * .65 });
        R.text(ctx, Math.round(o.v * k) + '%', -side * (w / 2 - 75 * u), y + 54 * u, { size: 48 * u, color: '#12113a', align: rtl ? 'left' : 'right' });
      });
    } };
  },
};
