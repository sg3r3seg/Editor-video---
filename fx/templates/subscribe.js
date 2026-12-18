export default {
  name: 'Subscribe Animation', name_he: 'אנימציית הרשמה לערוץ', duration: 5,
  defaults: { text: 'SHAYGAMER 2', sub: '', button: 'הרשמה', done: 'נרשמת', color: '#ff0033' },
  create(env, R) {
    const { ctx, W, H, u, D, params: p } = env;
    return { draw(t) {
      R.background(env);
      const inK = R.back(R.prog(t, .1, .6)), out = R.prog(t, D - .5, .5);
      const w = Math.min(960 * u, W * .92), h = 200 * u, k = w / (960 * u);
      ctx.translate(W / 2, H * (H > W ? .7 : .76) + (1 - inK) * H * .4 + out * H * .4);
      ctx.scale(k, k); ctx.globalAlpha = 1 - out;
      const card = 960 * u, clicked = t > 2.2, rtl = R.isRTL(p.button);
      ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 30 * u;
      ctx.beginPath(); ctx.roundRect(-card / 2, -h / 2, card, h, h / 2); ctx.fill(); ctx.shadowBlur = 0;
      const side = rtl ? 1 : -1; // avatar sits on the reading-start side
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(side * (card / 2 - 100 * u), 0, 70 * u, 0, 7); ctx.fill();
      R.text(ctx, [...p.text][0] || '', side * (card / 2 - 100 * u), 0, { size: 76 * u });
      R.text(ctx, p.text, side * 110 * u, 0, { size: 52 * u, color: '#111', maxW: 370 * u });
      const bx = -side * (card / 2 - 210 * u), press = 1 - .12 * Math.sin(Math.PI * R.prog(t, 2.05, .3));
      ctx.save(); ctx.translate(bx, 0); ctx.scale(press, press);
      ctx.fillStyle = clicked ? '#d9d9d9' : p.color;
      ctx.beginPath(); ctx.roundRect(-160 * u, -56 * u, 320 * u, 112 * u, 56 * u); ctx.fill();
      R.text(ctx, clicked ? p.done : p.button, 0, 0, { size: 54 * u, color: clicked ? '#333' : '#fff', maxW: 270 * u });
      ctx.restore();
      // bell rings after the click
      if (clicked) {
        const b = R.back(R.prog(t, 2.7, .45)), ring = Math.sin(t * 28) * .4 * (1 - R.prog(t, 3.1, 1));
        ctx.save(); ctx.translate(bx, -190 * u); ctx.scale(b, b); ctx.rotate(t > 3.1 ? ring : 0);
        ctx.fillStyle = '#ffc400';
        ctx.beginPath(); ctx.moveTo(-55 * u, 35 * u); ctx.quadraticCurveTo(-38 * u, 20 * u, -38 * u, -10 * u); ctx.arc(0, -10 * u, 38 * u, Math.PI, 0); ctx.quadraticCurveTo(38 * u, 20 * u, 55 * u, 35 * u); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.arc(0, 45 * u, 13 * u, 0, Math.PI); ctx.fill();
        ctx.beginPath(); ctx.arc(0, -52 * u, 9 * u, 0, 7); ctx.fill();
        ctx.restore();
      }
      // cursor
      const m = R.io3(R.prog(t, 1, 1)), leave = R.io3(R.prog(t, 2.6, .8));
      if (t > 1 && leave < 1) {
        ctx.translate(R.lerp(bx + side * 260 * u, bx, m), R.lerp(320 * u, 10 * u, m) + leave * 340 * u);
        ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.lineWidth = 5 * u; ctx.beginPath();
        [[0, 0], [0, 92], [24, 70], [42, 108], [60, 99], [42, 63], [72, 60]].forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x * u, y * u));
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    } };
  },
};
