export default {
  name: 'Lower Third', name_he: 'כותרת תחתונה', duration: 5,
  defaults: { text: 'שי כהן', sub: 'יוצר תוכן | Content Creator', color: '#00e5ff' },
  create(env, R) {
    const { ctx, W, H, u, D, params: p } = env, { gsap } = window;
    const rtl = R.isRTL(p.text), s = { bar: 0, box: 0, t1: 0, t2: 0 };
    const k = Math.min(1, D / 4); // compress for short clips
    const tl = gsap.timeline({ paused: true })
      .to(s, { bar: 1, duration: .35, ease: 'power3.out' }, .3)
      .to(s, { box: 1, duration: .6, ease: 'expo.out' }, .55)
      .to(s, { t1: 1, duration: .5, ease: 'power2.out' }, .8)
      .to(s, { t2: 1, duration: .5, ease: 'power2.out' }, 1)
      .to(s, { t1: 0, t2: 0, duration: .3 }, D / k - .9)
      .to(s, { box: 0, duration: .4, ease: 'expo.in' }, D / k - .7)
      .to(s, { bar: 0, duration: .25 }, D / k - .3);
    return { draw(t) {
      tl.time(t / k);
      R.background(env, ['#23304a', '#0b0f1a']);
      const w = Math.min(900 * u, W * .86), h = 210 * u, m = 80 * u, y = H * (H > W ? .7 : .74);
      // mirrored layout for Hebrew: anchored on the right
      if (rtl) { ctx.translate(W, 0); ctx.scale(-1, 1); }
      ctx.fillStyle = p.color; ctx.fillRect(m, y + h / 2 * (1 - s.bar), 16 * u, h * s.bar);
      ctx.save(); ctx.beginPath(); ctx.rect(m + 16 * u, y, w * s.box, h); ctx.clip();
      ctx.fillStyle = 'rgba(12,16,28,.92)'; ctx.fillRect(m + 16 * u, y, w, h);
      if (rtl) { ctx.translate(W, 0); ctx.scale(-1, 1); } // text must not be mirrored
      const edge = rtl ? W - m - 56 * u : m + 56 * u, align = rtl ? 'right' : 'left', dir = rtl ? 1 : -1;
      ctx.globalAlpha = s.t1; R.text(ctx, p.text, edge + dir * (1 - s.t1) * 60 * u, y + h * .36, { size: 76 * u, align, maxW: w - 90 * u });
      ctx.globalAlpha = s.t2; R.text(ctx, p.sub, edge + dir * (1 - s.t2) * 60 * u, y + h * .74, { size: 42 * u, weight: 400, align, maxW: w - 90 * u, color: p.color });
      ctx.restore();
    } };
  },
};
