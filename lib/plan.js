const crypto = require('crypto');
const clamp = (v, a, b) => Math.min(b, Math.max(a, Number.isFinite(+v) ? +v : a));
const str = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, ' ').slice(0, n);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const hex = (v, d) => (/^#[0-9a-fA-F]{6}$/.test(v || '') ? v : d);
const rid = () => crypto.randomBytes(4).toString('hex');

const TYPES = ['button', 'typed', 'title', 'boom', 'transition'];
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
  out.overlays = (Array.isArray(p.overlays) ? p.overlays : []).slice(0, 60).map((o) => ({
    id: /^[a-f0-9]{8}$/.test(o && o.id) ? o.id : rid(),
    type: oneOf(o && o.type, TYPES, 'button'), kind: oneOf(o && o.kind, KINDS, 'follow'), platform: oneOf(o && o.platform, PLATFORMS, 'generic'),
    text: str(o && o.text, 80), start: clamp(o && o.start, 0, Math.max(0, D - 0.3)), duration: clamp((o && o.duration) || 3, 0.8, 12),
    pos: oneOf(o && o.pos, ['top', 'center', 'bottom'], 'bottom'), color: o && o.color ? hex(o.color, '') : '',
  }));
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

module.exports = { defaultPlan, sanitizePlan, rid, TYPES, KINDS, PLATFORMS };
