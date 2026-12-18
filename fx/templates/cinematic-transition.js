import { card } from './_card.js';
export default {
  name: 'Cinematic Transition', name_he: 'מעבר קולנועי', duration: 4,
  defaults: { text: 'פרק א׳', sub: 'פרק ב׳', color: '#c8702a', color2: '#1f6f8b', style: 'light-wipe' },
  create(env, R) {
    const { ctx, W, H, u, D, params: p } = env;
    const A = card(env, R, env.imageA, p.text, p.color, '#140a04'), B = card(env, R, env.imageB, p.sub, p.color2, '#04121a');
    return { draw(t) {
      const k = R.io3(R.prog(t, D / 2 - .8, 1.6)), za = 1 + .06 * t / D;
      const shot = (img, z, a = 1) => { ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.drawImage(img, -W / 2, -H / 2); ctx.restore(); };
      if (p.style === 'dip') { // dip to black
        k < .5 ? shot(A, za, 1 - k * 2) : shot(B, za, k * 2 - 1);
      } else {
        shot(A, za);
        const x = R.lerp(-.25, 1.25, k) * W, slant = H * .18;
        ctx.save(); ctx.beginPath(); ctx.moveTo(-W, 0); ctx.lineTo(x + slant, 0); ctx.lineTo(x - slant, H); ctx.lineTo(-W, H); ctx.clip(); shot(B, 1.08 - .06 * t / D); ctx.restore();
        if (k > 0 && k < 1) {
          ctx.globalCompositeOperation = 'lighter';
          for (const [w, a] of [[260, .12], [110, .25], [30, .8]]) { ctx.globalAlpha = a * Math.sin(Math.PI * k); ctx.strokeStyle = '#ffd9a0'; ctx.lineWidth = w * u; ctx.beginPath(); ctx.moveTo(x + slant * 1.2, -H * .1); ctx.lineTo(x - slant * 1.2, H * 1.1); ctx.stroke(); }
          ctx.globalCompositeOperation = 'source-over';
        }
      }
      if (!env.transparent) { ctx.globalAlpha = 1; ctx.fillStyle = '#000'; const bar = H * .08; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar); }
    } };
  },
};
