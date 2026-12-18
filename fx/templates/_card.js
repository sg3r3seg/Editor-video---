// One screen for transition effects: the user's image, or a titled colour card.
export function card({ W, H, u }, R, img, title, c1, c2) {
  const c = R.canvas(W, H), g = c.getContext('2d');
  if (img) { R.cover(g, img, W, H); return c; }
  const grad = g.createLinearGradient(0, 0, W, H); grad.addColorStop(0, c1); grad.addColorStop(1, c2);
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 40 * u;
  for (let i = 1; i < 6; i++) { g.beginPath(); g.arc(W * .8, H * .25, i * 130 * u, 0, 7); g.stroke(); }
  R.text(g, title, W / 2, H / 2, { size: 220 * u, maxW: W * .82 });
  return c;
}
