export default {
  name: 'Lucky Wheel', name_he: 'גלגל המזל', duration: 6,
  defaults: { text: 'גלגל המזל', sub: 'פרס,אתגר,שאלה,סיבוב נוסף,מתנה,עונש מצחיק', color: '#38f5d0' },
  create(env, R) {
    const { ctx, W, H, u, D, params: p } = env;
    const items = p.sub.split(',').map(s => s.trim()).filter(Boolean).slice(0, 12);
    const n = items.length, a = Math.PI * 2 / n, win = Math.floor(R.rng([...p.text + p.sub].reduce((s, c) => s + c.codePointAt(0), 0))() * n);
    const cols = ['#ff4d5e', '#ffd23a', '#38f5d0', '#7b61ff'];
    // the pointer is at the top; end with the middle of the winning slice under it
    const end = Math.PI * 2 * 5 - Math.PI / 2 - (win + .5) * a;
    return { draw(t) {
      R.background(env, ['#1f1d52', '#0a0926']);
      const r = Math.min(W, H) * .38, cy = H / 2 + 30 * u, out = 1 - R.prog(t, D - .3, .3);
      ctx.globalAlpha = out;
      R.text(ctx, p.text, W / 2, cy - r - 110 * u, { size: 90 * u, maxW: W * .86 });
      const s = R.back(R.prog(t, 0, .5)), spin = 1 - Math.pow(1 - R.prog(t, .6, 3.6), 4);
      ctx.save(); ctx.translate(W / 2, cy); ctx.scale(s, s); ctx.rotate(end * spin);
      items.forEach((it, i) => {
        ctx.fillStyle = cols[(i === n - 1 && n % 4 === 1) ? 2 : i % 4];
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, i * a, (i + 1) * a); ctx.fill();
        ctx.save(); ctx.rotate((i + .5) * a); R.text(ctx, it, r * .6, 0, { size: 44 * u, color: '#12113a', maxW: r * .62 }); ctx.restore();
      });
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 14 * u; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 46 * u, 0, 7); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(W / 2, cy - r + 50 * u); ctx.lineTo(W / 2 - 42 * u, cy - r - 36 * u); ctx.lineTo(W / 2 + 42 * u, cy - r - 36 * u); ctx.fill();
      if (t > 4.3) {
        const k = R.back(R.prog(t, 4.3, .45)), w = Math.min(W * .8, 800 * u);
        ctx.translate(W / 2, cy + r + 110 * u); ctx.scale(k, k);
        ctx.fillStyle = p.color; ctx.beginPath(); ctx.roundRect(-w / 2, -70 * u, w, 140 * u, 30 * u); ctx.fill();
        R.text(ctx, items[win], 0, 0, { size: 76 * u, color: '#12113a', maxW: w * .9 });
      }
    } };
  },
};
