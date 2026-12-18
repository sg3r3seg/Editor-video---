// Server side loader for the Motion Clips template library (fx/templates) and the action animations (shared/actions.js).
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
const createActions = require('../shared/actions.js');

const FX_DIR = path.join(__dirname, '..', 'fx');
const HEEBO = path.join(__dirname, '..', 'node_modules', '@expo-google-fonts', 'heebo');
let R = null; const mods = {}; let catalog = [];

async function init() {
  for (const [w, d] of [[400, '400Regular'], [700, '700Bold'], [900, '900Black']]) { try { GlobalFonts.registerFromPath(path.join(HEEBO, d, `Heebo_${d.replace(/^\d+/, (n) => n + '')}.ttf`), 'Heebo'); } catch {} }
  globalThis.document = { createElement: () => createCanvas(2, 2) };
  const { gsap } = require('gsap'); globalThis.window = { gsap };
  R = await import(pathToFileURL(path.join(FX_DIR, 'runtime.js')).href);
  for (const f of fs.readdirSync(path.join(FX_DIR, 'templates')).filter((x) => x.endsWith('.js') && !x.startsWith('_'))) {
    const id = f.replace(/\.js$/, ''); mods[id] = (await import(pathToFileURL(path.join(FX_DIR, 'templates', f)).href)).default;
  }
  catalog = Object.entries(mods).map(([id, m]) => ({ id, name: m.name, name_he: m.name_he, duration: m.duration, defaults: m.defaults }));
}
const getCatalog = () => catalog;

// A painter draws one clip at local time t onto ctx, in box-local coordinates (0..box.w, 0..box.h).
async function makePainter(clip, box, rs) {
  if (clip.type === 'fx') {
    const mod = mods[clip.fx]; if (!mod) return null;
    const w = Math.max(2, Math.round(box.w * rs)), h = Math.max(2, Math.round(box.h * rs));
    const off = createCanvas(w, h); const octx = off.getContext('2d');
    const env = { ctx: octx, W: w, H: h, u: Math.min(w, h) / 1080, D: clip.duration, params: { ...mod.defaults, ...(clip.params || {}) }, transparent: true };
    const inst = await mod.create(env, R);
    return { draw(ctx, t) { octx.setTransform(1, 0, 0, 1, 0, 0); octx.globalAlpha = 1; octx.globalCompositeOperation = 'source-over'; octx.clearRect(0, 0, w, h); octx.save(); inst.draw(t); octx.restore(); ctx.drawImage(off, 0, 0, box.w, box.h); } };
  }
  if (clip.type === 'action') {
    const off = createCanvas(720, 720); const octx = off.getContext('2d');
    const vals = { font: 'Heebo', name: clip.params && clip.params.name || 'BAGEL', l1: clip.params && clip.params.l1 || '', l2: clip.params && clip.params.l2 || '', cm: clip.params && clip.params.cm || '', mems: '', subs: '', sa: '', sb: '', ta: '', tb: '' };
    const L = createActions(octx, (id) => vals[id] || '');
    return { draw(ctx, t) { octx.clearRect(0, 0, 720, 720); L.draw(clip.platform, clip.action, t, { color: clip.color || '', name: vals.name }); ctx.drawImage(off, 0, 0, box.w, box.h); } };
  }
  return null;
}
const actionCatalog = () => { const L = createActions(createCanvas(2, 2).getContext('2d'), () => ''); return { P: L.P, M: L.M, A: L.A }; };

module.exports = { init, getCatalog, makePainter, actionCatalog };
