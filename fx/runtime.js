// Runs inside the headless browser. Every frame is a pure function of t.

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const prog = (t, start, dur) => clamp((t - start) / dur);
export const lerp = (a, b, p) => a + (b - a) * p;
export const out3 = p => 1 - Math.pow(1 - p, 3);
export const io3 = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
export const back = p => 1 + 2.70158 * Math.pow(p - 1, 3) + 1.70158 * Math.pow(p - 1, 2);

export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x ^= x + Math.imul(x ^ (x >>> 7), 61 | x); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

// ---------- Bidi (simplified Unicode algorithm: Hebrew + English + numbers) ----------
const RTL = /[֐-׿יִ-ﭏ؀-ۿ]/, LTR = /[A-Za-z0-9À-ɏ]/;
export const isRTL = s => { for (const ch of String(s)) { if (RTL.test(ch)) return true; if (/[A-Za-z]/.test(ch)) return false; } return false; };

// Graphemes in VISUAL left-to-right order: [{ch, rtl}]
export function visualChars(str) {
  const g = [...new Intl.Segmenter('he', { granularity: 'grapheme' }).segment(String(str))].map(s => s.segment);
  const base = isRTL(str) ? 'R' : 'L';
  const type = g.map(c => RTL.test(c) ? 'R' : LTR.test(c) ? 'L' : 'N');
  for (let i = 0; i < type.length; i++) {
    if (type[i] !== 'N') continue;
    let j = i; while (j < type.length && type[j] === 'N') j++;
    const prev = i ? type[i - 1] : base, next = j < type.length ? type[j] : base;
    const fill = prev === next ? prev : base;
    for (let k = i; k < j; k++) type[k] = fill;
    i = j - 1;
  }
  const runs = [];
  g.forEach((ch, i) => { const last = runs.at(-1); if (last && last.t === type[i]) last.c.push(ch); else runs.push({ t: type[i], c: [ch] }); });
  if (base === 'R') runs.reverse();
  return runs.flatMap(r => (r.t === 'R' ? [...r.c].reverse() : r.c).map(ch => ({ ch, rtl: r.t === 'R' })));
}

export const fontStr = (size, weight = 900, family = 'Heebo') => `${weight} ${size}px "${family}", Heebo, sans-serif`;

export function fitSize(ctx, str, maxW, size, weight = 900, family = 'Heebo') {
  ctx.font = fontStr(size, weight, family);
  const w = ctx.measureText(str).width;
  return w > maxW ? size * maxW / w : size;
}

// Text with correct direction. Returns the size used.
export function text(ctx, str, x, y, { size = 80, weight = 900, family = 'Heebo', color = '#fff', align = 'center', stroke, strokeW = 0, maxW } = {}) {
  ctx.save();
  if (maxW) size = fitSize(ctx, str, maxW, size, weight, family);
  ctx.font = fontStr(size, weight, family);
  ctx.direction = isRTL(str) ? 'rtl' : 'ltr';
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = strokeW; ctx.strokeStyle = stroke; ctx.strokeText(str, x, y); }
  if (color) { ctx.fillStyle = color; ctx.fillText(str, x, y); }
  ctx.restore();
  return size;
}

// Per-letter layout for animation. Each: {ch, rtl, x (center), w, order (reading order)}
export function layoutLetters(ctx, str, cx, size, weight = 900, family = 'Heebo') {
  ctx.save(); ctx.font = fontStr(size, weight, family);
  const chars = visualChars(str).map(c => ({ ...c, w: ctx.measureText(c.ch).width }));
  ctx.restore();
  let x = cx - chars.reduce((s, c) => s + c.w, 0) / 2;
  chars.forEach(c => { c.x = x + c.w / 2; x += c.w; });
  const rtl = isRTL(str);
  chars.forEach((c, i) => c.order = rtl ? chars.length - 1 - i : i);
  return chars;
}

// Cheap glow: draw at quarter size, blur there, add back.
export function glow(ctx, W, H, draw, blur = 6, alpha = 1) {
  const s = .25, w = Math.round(W * s), h = Math.round(H * s);
  const c = glow.a ||= canvas(w, h), d = glow.b ||= canvas(w, h);
  for (const k of [c, d]) if (k.width !== w || k.height !== h) { k.width = w; k.height = h; }
  const g = c.getContext('2d'), e = d.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(s, 0, 0, s, 0, 0); draw(g);
  e.clearRect(0, 0, w, h); e.filter = `blur(${blur}px)`; e.drawImage(c, 0, 0); e.filter = 'none';
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha; ctx.drawImage(d, 0, 0, W, H); ctx.restore();
}

export function background({ ctx, W, H, transparent }, colors = ['#0b1026', '#05060d']) {
  if (transparent) return;
  const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.hypot(W, H) / 1.6);
  g.addColorStop(0, colors[0]); g.addColorStop(1, colors[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
export function cover(ctx, img, W, H, zoom = 1) {
  const k = Math.max(W / img.width, H / img.height) * zoom;
  ctx.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
}
