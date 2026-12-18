export default {
  name: 'Kinetic Typography', name_he: 'טיפוגרפיה קינטית', duration: 5,
  defaults: { text: 'תחלום בגדול תעבוד קשה ואל תוותר אף פעם', color: '#ffe600', color2: '#ff2bd6' },
  create(env, R) {
    const { ctx, W, H, u, D, params: p } = env, { gsap } = window;
    const words = p.text.split(/\s+/).filter(Boolean), each = (D - .4) / words.length;
    const backs = ['#111018', p.color2, '#0b2a6b', '#101010'];
    // GSAP timeline, seeked per frame (deterministic)
    const states = words.map((_, i) => ({ s: 3, r: (i % 2 ? 1 : -1) * .2, a: 0 }));
    const tl = gsap.timeline({ paused: true });
    states.forEach((st, i) => tl.to(st, { s: 1, r: (i % 3 - 1) * .05, a: 1, duration: Math.min(.35, each * .7), ease: 'back.out(1.6)' }, i * each));
    return { draw(t) {
      tl.time(t);
      const i = Math.min(words.length - 1, Math.floor(t / each)), st = states[i], local = t - i * each;
      if (!env.transparent) { ctx.fillStyle = backs[i % backs.length]; ctx.fillRect(0, 0, W, H); }
      const shake = local < .18 ? (1 - local / .18) * 16 * u : 0;
      ctx.translate(W / 2 + Math.sin(t * 90) * shake, H / 2 + Math.cos(t * 70) * shake);
      ctx.globalAlpha = .12; ctx.fillStyle = '#fff';
      for (let k = -8; k < 8; k++) ctx.fillRect(k * 260 * u + (t * 220 * u) % (260 * u), -H, 60 * u, 2 * H);
      ctx.globalAlpha = Math.min(1, Math.max(0, st.a)) * (1 - R.prog(t, D - .3, .3));
      ctx.rotate(st.r); ctx.scale(st.s + local * .06, st.s + local * .06);
      const size = R.fitSize(ctx, words[i], W * .8, 320 * u, 900, 'Heebo');
      R.text(ctx, words[i], 10 * u, 12 * u, { size, color: 'rgba(0,0,0,.45)' });
      R.text(ctx, words[i], 0, 0, { size, color: i % 2 ? '#fff' : p.color });
    } };
  },
};
