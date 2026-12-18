export default {
  name: 'HUD Graphics', name_he: 'גרפיקת HUD', duration: 5,
  defaults: { text: 'מטרה אותרה', sub: 'TARGET LOCKED', color: '#00ffc6', color2: '#ff3b3b' },
  create(env, R) {
    const { ctx, W, H, u, D, params: p } = env;
    return { draw(t) {
      R.background(env, ['#062019', '#010605']);
      const a = R.out3(R.prog(t, 0, 1)), out = 1 - R.prog(t, D - .4, .4), lock = t > D * .5, col = lock ? p.color2 : p.color;
      const cx = W / 2, cy = H / 2, r = 300 * u;
      ctx.globalAlpha = a * out; ctx.strokeStyle = col; ctx.fillStyle = col;
      const m = 50 * u, L = 130 * u * a; ctx.lineWidth = 6 * u;
      for (const [x, y, sx, sy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) { ctx.beginPath(); ctx.moveTo(x + sx * L, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * L); ctx.stroke(); }
      for (const [rad, speed, len, lw] of [[r, .8, 1.6, 8], [r * .82, -1.4, .7, 3], [r * 1.18, .4, .35, 14]]) {
        ctx.lineWidth = lw * u;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(cx, cy, rad * (.6 + .4 * a), t * speed + i * 2.094, t * speed + i * 2.094 + len); ctx.stroke(); }
      }
      ctx.lineWidth = 2 * u;
      for (let i = 0; i < 60; i++) { const g = i / 60 * Math.PI * 2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(g) * r * .66, cy + Math.sin(g) * r * .66); ctx.lineTo(cx + Math.cos(g) * r * (i % 5 ? .69 : .73), cy + Math.sin(g) * r * (i % 5 ? .69 : .73)); ctx.stroke(); }
      if (!lock) { ctx.save(); ctx.globalAlpha *= .35; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r * .65, t * 3, t * 3 + .7); ctx.fill(); ctx.restore(); }
      const num = n => String(Math.floor(n)).padStart(3, '0');
      for (let i = 0; i < 4; i++) {
        const y = m + 60 * u + i * 44 * u, v = (Math.sin(t * (i + 2) + i) * .4 + .6) * a;
        ctx.fillRect(m + 30 * u, y, 220 * u * v, 14 * u);
        R.text(ctx, num(v * 999), m + 270 * u, y + 7 * u, { size: 24 * u, weight: 400, align: 'left', color: col });
      }
      R.text(ctx, `X ${num(cx + Math.sin(t * 2) * 80)}  Y ${num(cy + Math.cos(t * 3) * 60)}`, W - m - 30 * u, H - m - 40 * u, { size: 28 * u, weight: 400, align: 'right', color: col });
      const blink = lock && Math.floor(t * 8) % 2 ? .45 : 1;
      ctx.globalAlpha = a * out * blink;
      R.text(ctx, p.text, cx, cy - 30 * u, { size: 76 * u, maxW: r * 1.15 });
      R.text(ctx, p.sub, cx, cy + 55 * u, { size: 34 * u, weight: 700, maxW: r * 1.1, color: col });
    } };
  },
};
