const crypto = require('crypto');
const clamp = (v, a, b) => Math.min(b, Math.max(a, Number.isFinite(+v) ? +v : a));
const str = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').slice(0, n);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const hex = (v, d) => (/^#[0-9a-fA-F]{6}$/.test(v || '') ? v : d);
const rid = () => crypto.randomBytes(4).toString('hex');

const TYPES = ['button', 'typed', 'title', 'boom', 'transition', 'fx', 'action'];
const fxlib = require('./fxlib');
const PLATS = ['yt', 'tt', 'ig', 'jn', 'sp', 'fb', 'bb'];
const KINDS = ['follow', 'subscribe', 'like', 'join', 'save', 'share'];
const PLATFORMS = ['youtube', 'tiktok', 'instagram', 'whatsapp', 'discord', 'telegram', 'generic'];

function defaultPlan() {
  return { summary: '', trim: null, cuts: [], silenceCuts: [], removeSilence: false, speed: 1, aspect: 'original', fit: 'crop',
    color: { brightness: 0, contrast: 1, saturation: 1 }, volume: 1, normalizeAudio: false, sound: true,
    overlays: [], subtitles: { enabled: false, style: 'karaoke', color: '#ffd400', pos: 'bottom', size: 1, maxWords: 4 }, captions: [] };
}

// Cleans anything coming from the client or from the model. Values never reach ffmpeg unvalidated.
function sanitizePlan(p, ctx) {
  p = p || {}; const D = ctx.duration; const d = defaultPlan();
  const out = { ...d };
  out.summary = str(p.summary, 400);
  if (p.trim && typeof p.trim === 'object') {
    const s = clamp(p.trim.start, 0, D); const e = clamp(p.trim.end == null ? D : p.trim.end, 0, D);
    if (e - s > 0.3 && (s > 0.01 || e < D - 0.01)) out.trim = { start: s, end: e };
  }
  const cutList = (a) => (Array.isArray(a) ? a : []).slice(0, 400).map((c) => ({ start: clamp(c && c.start, 0, D), end: clamp(c && c.end, 0, D), reason: str(c && c.reason, 40) })).filter((c) => c.end - c.start > 0.05);
  out.cuts = cutList(p.cuts); out.silenceCuts = cutList(p.silenceCuts);
  out.removeSilence = !!p.removeSilence;
  out.speed = clamp(p.speed || 1, 0.25, 4);
  out.aspect = oneOf(p.aspect, ['9:16', '16:9', '1:1', 'original'], 'original');
  out.fit = oneOf(p.fit, ['crop', 'blur'], 'crop');
  const c = p.color || {};
  out.color = { brightness: clamp(c.brightness || 0, -0.5, 0.5), contrast: clamp(c.contrast || 1, 0.5, 2), saturation: clamp(c.saturation || 1, 0, 3) };
  out.volume = clamp(p.volume == null ? 1 : p.volume, 0, 3);
  out.normalizeAudio = !!p.normalizeAudio;
  out.sound = p.sound !== false;
  const fxIds = fxlib.getCatalog(); const act = fxlib.actionCatalog();
  const cleanParams = (o, keys) => { const r = {}; for (const k of keys) if (o && o[k] != null && o[k] !== '') r[k] = /^#[0-9a-fA-F]{6}$/.test(o[k]) ? o[k] : str(o[k], 60); return r; };
  out.overlays = (Array.isArray(p.overlays) ? p.overlays : []).slice(0, 60).map((o) => {
    o = o || {};
    const c = {
      id: /^[a-f0-9]{8}$/.test(o.id) ? o.id : rid(),
      type: oneOf(o.type, TYPES, 'button'), kind: oneOf(o.kind, KINDS, 'follow'), platform: oneOf(o.platform, PLATFORMS, 'generic'),
      text: str(o.text, 80), start: clamp(o.start, 0, Math.max(0, D - 0.3)), duration: clamp(o.duration || 3, 0.8, 12),
      pos: oneOf(o.pos, ['top', 'center', 'bottom'], 'bottom'), color: o.color ? hex(o.color, '') : '',
      logoAsset: /^[a-f0-9]{16}$/.test(o.logoAsset || '') ? o.logoAsset : '',
      logoPosition: oneOf(o.logoPosition, ['top-left', 'top-right', 'bottom-left', 'bottom-right', 'center'], 'top-right'),
      logoScale: clamp(o.logoScale == null ? 0.18 : o.logoScale, 0.08, 0.4),
      logoX: o.logoX == null || !Number.isFinite(Number(o.logoX)) ? null : clamp(o.logoX, 0, 1),
      logoY: o.logoY == null || !Number.isFinite(Number(o.logoY)) ? null : clamp(o.logoY, 0, 1),
      transformX: o.transformX == null || !Number.isFinite(Number(o.transformX)) ? null : clamp(o.transformX, 0, 1),
      transformY: o.transformY == null || !Number.isFinite(Number(o.transformY)) ? null : clamp(o.transformY, 0, 1),
      transformScale: clamp(o.transformScale == null ? 1 : o.transformScale, 0.15, 2.5),
    };
    if (c.type === 'fx') { const m = fxIds.find((x) => x.id === o.fx); if (!m) return null; c.fx = m.id; c.params = cleanParams(o.params, Object.keys(m.defaults)); }
    if (c.type === 'action') { c.plat = oneOf(o.plat, PLATS, 'yt'); c.action = act.M[c.plat].includes(o.action) && o.action !== 'combo' ? o.action : act.M[c.plat][0]; c.params = cleanParams(o.params, ['name', 'l1', 'l2', 'cm']); c.pos = oneOf(o.pos, ['top', 'center', 'bottom'], 'center'); }
    return c;
  }).filter(Boolean);
  const s = p.subtitles || {};
  out.subtitles = { enabled: !!s.enabled, style: oneOf(s.style, ['karaoke', 'classic', 'outline'], 'karaoke'), color: hex(s.color, '#ffd400'),
    pos: oneOf(s.pos, ['top', 'center', 'bottom'], 'bottom'), size: clamp(s.size || 1, 0.6, 1.8), maxWords: clamp(s.maxWords || 4, 2, 8) | 0 };
  out.captions = (Array.isArray(p.captions) ? p.captions : []).slice(0, 3000).map((c) => {
    const o = { start: clamp(c && c.start, 0, D), end: clamp(c && c.end, 0, D), text: str(c && c.text, 300) };
    if (c && Array.isArray(c.words)) o.words = c.words.slice(0, 60).map((w) => ({ w: str(w.w, 40), t0: clamp(w.t0, 0, D), t1: clamp(w.t1, 0, D) }));
    return o;
  }).filter((c) => c.end - c.start > 0.05 && c.text);
  // plugin gating: a feature that is not installed is not applied
  if (!ctx.plugins.includes('motion-clips')) out.overlays = [];
  if (!ctx.plugins.includes('subtitles-clips')) { out.subtitles.enabled = false; }
  return out;
}

module.exports = { defaultPlan, sanitizePlan, rid, TYPES, KINDS, PLATFORMS, PLATS };
