// Vertical-video style transitions between two screens (images or titled colour cards).
import { card } from './_card.js';
export default {
  name: 'TikTok Transitions', name_he: 'מעברי טיקטוק', duration: 3,
  defaults: { text: 'לפני', sub: 'אחרי', color: '#ff0050', color2: '#00f2ea', style: 'whip' },
  create(env, R) {
    const { ctx, W, H, D, params: p } = env;
    const A = card(env, R, env.imageA, p.text, p.color, '#3a0014'), B = card(env, R, env.imageB, p.sub, p.color2, '#002b2a');
    return { draw(t) {
      const k = R.io3(R.prog(t, D / 2 - .35, .7)), amp = Math.sin(Math.PI * k);
      const shot = (img, ox, oy, s = 1, rot = 0, a = 1) => { ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2 + ox, H / 2 + oy); ctx.rotate(rot); ctx.scale(s, s); ctx.drawImage(img, -W / 2, -H / 2); ctx.restore(); };
      if (p.style === 'spin') { k < .5 ? shot(A, 0, 0, 1 + amp, k * 5) : shot(B, 0, 0, 1 + amp, (k - 1) * 5); }
      else if (p.style === 'zoom') { shot(A, 0, 0, 1 + k * 3, 0, 1); if (k > .35) shot(B, 0, 0, .4 + .6 * R.prog(k, .35, .65), 0, R.prog(k, .35, .4)); }
      else { // whip: swipe up with motion blur
        for (let i = 8; i >= 0; i--) { const o = i * amp * H * .025, a = i ? .18 : 1; shot(A, 0, -k * H + o, 1, 0, a); shot(B, 0, (1 - k) * H + o, 1, 0, a); }
      }
      if (amp > .5) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (amp - .5) * .5; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); }
    } };
  },
};
