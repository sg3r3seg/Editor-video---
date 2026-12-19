const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const auth = require('./lib/auth');
const media = require('./lib/media');
const { sanitizePlan, defaultPlan } = require('./lib/plan');
const { planWithClaude, planHeuristic } = require('./lib/planner');
const { transcribe, configured: sttConfigured, parseSrt } = require('./lib/transcribe');
const { render, renderGreenScreen, ensureFonts } = require('./lib/render');
const fxlib = require('./lib/fxlib');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3000;
const MAX_MB = +process.env.MAX_UPLOAD_MB || 500;
const MAX_PROJECTS = +process.env.MAX_PROJECTS || 15;
ensureFonts();

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});
app.use(express.json({ limit: '2mb' }));
app.get('/healthz', (req, res) => res.type('text').send('ok'));

// ---- plugins registry
const PLUGINS = fs.readdirSync(path.join(__dirname, 'plugins')).map((d) => JSON.parse(fs.readFileSync(path.join(__dirname, 'plugins', d, 'manifest.json'), 'utf8')));

// ---- helpers
const idOk = (s) => /^[a-f0-9]{16}$/.test(s);
const userDir = (u) => path.join(auth.DATA, 'users', u.id, 'projects');
const projDir = (u, id) => path.join(userDir(u), id);
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const writeJson = (f, o) => { const t = f + '.tmp'; fs.writeFileSync(t, JSON.stringify(o)); fs.renameSync(t, f); };
const ah = (fn) => (req, res) => Promise.resolve(fn(req, res)).catch((e) => { console.error(e.message); res.status(500).json({ error: 'שגיאה בשרת' }); });

// every project route goes through here: the project must live inside the logged-in user's own folder
function ownProject(req, res, next) {
  const id = req.params.id;
  if (!idOk(id)) return res.status(404).json({ error: 'לא נמצא' });
  const dir = projDir(req.user, id);
  if (!fs.existsSync(path.join(dir, 'project.json'))) return res.status(404).json({ error: 'לא נמצא' });
  req.pdir = dir; req.project = readJson(path.join(dir, 'project.json')); next();
}
const savePlan = (req, plan) => { req.project.plan = plan; req.project.updated = Date.now(); writeJson(path.join(req.pdir, 'project.json'), req.project); };
const pub = (p) => ({ id: p.id, name: p.name, meta: { duration: p.meta.duration, width: p.meta.width, height: p.meta.height }, updated: p.updated });

// ---- simple rate limit for login/register
const hits = new Map();
function limit(max, ms) {
  return (req, res, next) => {
    const k = req.ip + req.path; const now = Date.now(); const a = (hits.get(k) || []).filter((t) => now - t < ms);
    if (a.length >= max) return res.status(429).json({ error: 'יותר מדי ניסיונות, נסה שוב בעוד כמה דקות' });
    a.push(now); hits.set(k, a); next();
  };
}
setInterval(() => hits.clear(), 3600e3).unref();

// ---- auth
app.post('/api/register', limit(10, 3600e3), (req, res) => {
  try { const u = auth.register(req.body.username, req.body.password); auth.setCookie(res, u.id); res.json({ username: u.username, plugins: u.plugins }); }
  catch (e) { res.status(400).json({ error: e.message }); }
});
app.post('/api/login', limit(15, 15 * 60e3), (req, res) => {
  try { const u = auth.login(req.body.username, req.body.password); auth.setCookie(res, u.id); res.json({ username: u.username, plugins: u.plugins }); }
  catch (e) { res.status(401).json({ error: e.message }); }
});
app.post('/api/logout', (req, res) => { auth.clearCookie(res); res.json({ ok: true }); });
// ---- Google sign-in (needs GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET in Render env)
const googleRedirect = (req) => process.env.GOOGLE_REDIRECT_URI || `${req.protocol}://${req.get('host')}/auth/google/callback`;
app.get('/auth/google', (req, res) => {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) return res.redirect('/editor?auth=google-not-configured');
  const state = crypto.randomBytes(16).toString('hex');
  res.setHeader('Set-Cookie', `cs_oauth_state=${state}; HttpOnly; SameSite=Lax; Path=/auth; Max-Age=600${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
  const q = new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID, redirect_uri: googleRedirect(req), response_type: 'code', scope: 'openid email profile', state, prompt: 'select_account' });
  res.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + q);
});
app.get('/auth/google/callback', ah(async (req, res) => {
  const state = (req.headers.cookie || '').split(';').map((s) => s.trim()).find((s) => s.startsWith('cs_oauth_state='))?.slice(15);
  if (!req.query.code || !state || state !== req.query.state) return res.redirect('/editor?auth=google-failed');
  const tok = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code: req.query.code, client_id: process.env.GOOGLE_CLIENT_ID, client_secret: process.env.GOOGLE_CLIENT_SECRET, redirect_uri: googleRedirect(req), grant_type: 'authorization_code' }) }).then((r) => r.json());
  if (!tok.access_token) return res.redirect('/editor?auth=google-failed');
  const info = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: 'Bearer ' + tok.access_token } }).then((r) => r.json());
  if (!info.sub || info.email_verified === false) return res.redirect('/editor?auth=google-failed');
  const u = auth.googleUser({ sub: info.sub, email: info.email, name: info.name });
  auth.setCookie(res, u.id); res.redirect('/editor');
}));
app.get('/api/me', auth.requireUser, (req, res) => res.json({ username: req.user.username, plugins: req.user.plugins, ai: !!process.env.ANTHROPIC_API_KEY, stt: sttConfigured() }));

// ---- plugins (installed per user)
app.get('/api/plugins', auth.requireUser, (req, res) => res.json(PLUGINS.map((p) => ({ ...p, installed: req.user.plugins.includes(p.id) }))));
app.post('/api/plugins/:pid/:action', auth.requireUser, (req, res) => {
  const p = PLUGINS.find((x) => x.id === req.params.pid); if (!p) return res.status(404).json({ error: 'פלאגין לא קיים' });
  const on = req.params.action === 'install';
  if (!on && req.params.action !== 'uninstall') return res.status(400).json({ error: 'bad action' });
  const u = auth.updateUser(req.user.id, (x) => { x.plugins = on ? [...new Set([...x.plugins, p.id])] : x.plugins.filter((i) => i !== p.id); });
  res.json({ plugins: u.plugins });
});

// ---- projects
const upload = multer({ dest: path.join(auth.DATA, 'tmp'), limits: { fileSize: MAX_MB * 1024 * 1024, files: 1 } });
const logoUpload = multer({ dest: path.join(auth.DATA, 'tmp'), limits: { fileSize: 8 * 1024 * 1024, files: 1 } });
const receiveLogo = (req, res, next) => logoUpload.single('logo')(req, res, (err) => {
  if (err) return res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ error: 'הלוגו לא התקבל. אפשר להעלות PNG, JPG או WebP עד 8MB.' });
  next();
});
const findLogoFile = (dir, id) => {
  if (!/^[a-f0-9]{16}$/.test(id || '')) return null;
  for (const ext of ['.png', '.jpg', '.jpeg', '.webp']) {
    const file = path.join(dir, id + ext);
    if (fs.existsSync(file)) return file;
  }
  return null;
};
app.get('/api/projects', auth.requireUser, (req, res) => {
  const dir = userDir(req.user); fs.mkdirSync(dir, { recursive: true });
  const list = fs.readdirSync(dir).filter(idOk).map((id) => { try { return pub(readJson(path.join(dir, id, 'project.json'))); } catch { return null; } }).filter(Boolean);
  res.json(list.sort((a, b) => b.updated - a.updated));
});

app.post('/api/projects', auth.requireUser, upload.single('video'), ah(async (req, res) => {
  const f = req.file; if (!f) return res.status(400).json({ error: 'לא נשלח קובץ' });
  const drop = () => fs.rmSync(f.path, { force: true });
  const ext = path.extname(f.originalname || '').toLowerCase();
  if (!['.mp4', '.mov', '.m4v', '.webm', '.mkv'].includes(ext)) { drop(); return res.status(400).json({ error: 'סוג קובץ לא נתמך (mp4, mov, webm, mkv)' }); }
  fs.mkdirSync(userDir(req.user), { recursive: true });
  if (fs.readdirSync(userDir(req.user)).filter(idOk).length >= MAX_PROJECTS) { drop(); return res.status(400).json({ error: `אפשר עד ${MAX_PROJECTS} פרויקטים, מחק ישן כדי להוסיף` }); }
  let meta;
  try { meta = await media.probe(f.path); } catch { drop(); return res.status(400).json({ error: 'לא הצלחתי לקרוא את הסרטון' }); }
  if (meta.duration > 30 * 60) { drop(); return res.status(400).json({ error: 'אורך מקסימלי 30 דקות' }); }
  const id = crypto.randomBytes(8).toString('hex'); const dir = projDir(req.user, id); fs.mkdirSync(dir, { recursive: true });
  const src = path.join(dir, 'source' + ext); fs.renameSync(f.path, src);
  try { meta.peaks = meta.hasAudio ? await media.peaks(src, meta.duration) : []; } catch { meta.peaks = []; }
  try { await media.strip(src, meta.duration, path.join(dir, 'strip.jpg')); meta.strip = true; } catch { meta.strip = false; }
  const name = String(req.body.name || f.originalname || 'פרויקט').replace(/\.[^.]+$/, '').replace(/[\u0000-\u001f<>]/g, '').slice(0, 60) || 'פרויקט';
  const project = { id, name, ext, meta, plan: defaultPlan(), created: Date.now(), updated: Date.now() };
  writeJson(path.join(dir, 'project.json'), project);
  res.json(project);
}));

app.get('/api/projects/:id', auth.requireUser, ownProject, (req, res) => res.json(req.project));
app.delete('/api/projects/:id', auth.requireUser, ownProject, (req, res) => { fs.rmSync(req.pdir, { recursive: true, force: true }); res.json({ ok: true }); });
app.patch('/api/projects/:id', auth.requireUser, ownProject, (req, res) => {
  req.project.name = String(req.body.name || req.project.name).replace(/[\u0000-\u001f<>]/g, '').slice(0, 60); req.project.updated = Date.now();
  writeJson(path.join(req.pdir, 'project.json'), req.project); res.json(pub(req.project));
});
app.post('/api/projects/:id/assets/logo', auth.requireUser, ownProject, (req, res, next) => {
  if (!req.user.plugins.includes('motion-clips')) return res.status(403).json({ error: 'צריך להתקין את Motion Clips כדי להעלות לוגו' });
  next();
}, receiveLogo, (req, res) => {
  const file = req.file;
  if (!file) return res.status(400).json({ error: 'בחר קובץ לוגו' });
  const header = fs.readFileSync(file.path).subarray(0, 12);
  let ext = '';
  if (header.length >= 8 && header[0] === 0x89 && header.toString('ascii', 1, 4) === 'PNG') ext = '.png';
  else if (header.length >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) ext = '.jpg';
  else if (header.length >= 12 && header.toString('ascii', 0, 4) === 'RIFF' && header.toString('ascii', 8, 12) === 'WEBP') ext = '.webp';
  if (!ext) { fs.rmSync(file.path, { force: true }); return res.status(415).json({ error: 'פורמט לא נתמך. השתמש ב-PNG, JPG או WebP.' }); }
  const id = crypto.randomBytes(8).toString('hex');
  const dir = path.join(req.pdir, 'assets'); fs.mkdirSync(dir, { recursive: true });
  fs.renameSync(file.path, path.join(dir, id + ext));
  res.status(201).json({ assetId: id });
});
app.get('/api/projects/:id/assets/:assetId', auth.requireUser, ownProject, (req, res) => {
  const file = findLogoFile(path.join(req.pdir, 'assets'), req.params.assetId);
  if (!file) return res.status(404).json({ error: 'קובץ הלוגו לא נמצא' });
  res.setHeader('Cache-Control', 'private, max-age=3600');
  res.sendFile(file);
});
app.get('/api/projects/:id/video', auth.requireUser, ownProject, (req, res) => res.sendFile(path.join(req.pdir, 'source' + req.project.ext)));
app.get('/api/projects/:id/strip.jpg', auth.requireUser, ownProject, (req, res) => res.sendFile(path.join(req.pdir, 'strip.jpg')));

const ctxOf = (req) => ({ duration: req.project.meta.duration, plugins: req.user.plugins });

app.put('/api/projects/:id/plan', auth.requireUser, ownProject, (req, res) => {
  const plan = sanitizePlan(req.body.plan, ctxOf(req)); savePlan(req, plan); res.json({ plan });
});

async function fillSilence(req, plan) {
  if (!plan.removeSilence) { plan.silenceCuts = []; return; }
  if (!req.project.meta.hasAudio) { plan.silenceCuts = []; return; }
  const cache = path.join(req.pdir, 'silence.json');
  let s; try { s = readJson(cache); } catch { s = await media.silences(path.join(req.pdir, 'source' + req.project.ext)); writeJson(cache, s); }
  plan.silenceCuts = s;
}

async function ensureCaptions(req, plan) {
  if (!plan.subtitles.enabled || plan.captions.length) return null;
  if (!sttConfigured()) return 'no-key';
  if (!req.project.meta.hasAudio) return 'no-audio';
  const audio = path.join(req.pdir, 'audio.mp3');
  try {
    await media.extractAudio(path.join(req.pdir, 'source' + req.project.ext), audio);
    plan.captions = (await transcribe(audio)).map((c) => ({ ...c }));
  } finally { fs.rmSync(audio, { force: true }); }
  return 'ok';
}

app.post('/api/projects/:id/plan', auth.requireUser, ownProject, limit(60, 3600e3), ah(async (req, res) => {
  const prompt = String(req.body.prompt || '').slice(0, 2000).trim(); if (!prompt) return res.status(400).json({ error: 'כתוב מה לערוך' });
  const ctx = ctxOf(req); const current = sanitizePlan(req.body.plan || req.project.plan, ctx);
  let r; let usedAI = true;
  try { r = process.env.ANTHROPIC_API_KEY ? await planWithClaude({ prompt, plan: current, meta: req.project.meta, plugins: req.user.plugins }) : (usedAI = false, planHeuristic({ prompt, plan: current, meta: req.project.meta, plugins: req.user.plugins })); }
  catch (e) { console.error('planner', e.message); usedAI = false; r = planHeuristic({ prompt, plan: current, meta: req.project.meta, plugins: req.user.plugins }); r.reply = 'Claude לא זמין כרגע, אז ניסיתי הבנה בסיסית. ' + r.reply; }
  const plan = sanitizePlan(r.plan, ctx); const notes = [];
  await fillSilence(req, plan);
  try { const st = await ensureCaptions(req, plan); if (st === 'no-key') notes.push('כדי לתמלל אוטומטית צריך מפתח תמלול בשרת. אפשר לייבא קובץ SRT בלשונית כתוביות-קליפס.'); if (st === 'no-audio') notes.push('בסרטון אין אודיו לתמלול.'); }
  catch (e) { console.error('stt', e.message); notes.push('התמלול נכשל. אפשר לייבא SRT.'); }
  savePlan(req, plan);
  res.json({ plan, reply: r.reply, notes, usedAI });
}));

app.post('/api/projects/:id/transcribe', auth.requireUser, ownProject, limit(20, 3600e3), ah(async (req, res) => {
  if (!req.user.plugins.includes('subtitles-clips')) return res.status(403).json({ error: 'צריך להתקין את כתוביות-קליפס' });
  if (!sttConfigured()) return res.status(501).json({ error: 'אין מפתח תמלול בשרת. אפשר לייבא SRT.' });
  const plan = sanitizePlan(req.project.plan, ctxOf(req)); plan.captions = []; plan.subtitles.enabled = true;
  try { await ensureCaptions(req, plan); } catch (e) { console.error('stt', e.message); return res.status(502).json({ error: 'התמלול נכשל' }); }
  savePlan(req, plan); res.json({ plan });
}));

app.post('/api/projects/:id/srt', auth.requireUser, ownProject, (req, res) => {
  if (!req.user.plugins.includes('subtitles-clips')) return res.status(403).json({ error: 'צריך להתקין את כתוביות-קליפס' });
  const caps = parseSrt(String(req.body.srt || '').slice(0, 500000)); if (!caps.length) return res.status(400).json({ error: 'לא נמצאו כתוביות בקובץ' });
  const plan = sanitizePlan({ ...req.project.plan, captions: caps, subtitles: { ...req.project.plan.subtitles, enabled: true } }, ctxOf(req)); savePlan(req, plan); res.json({ plan });
});

// ---- render jobs (kept in memory, files on the user's disk)
const jobs = new Map();
app.post('/api/projects/:id/render', auth.requireUser, ownProject, ah(async (req, res) => {
  const busy = [...jobs.values()].filter((j) => j.status === 'running');
  if (busy.some((j) => j.uid === req.user.id)) return res.status(409).json({ error: 'כבר רץ ייצוא אחד' });
  if (busy.length >= (+process.env.MAX_PARALLEL_RENDERS || 1)) return res.status(503).json({ error: 'השרת עסוק, נסה שוב עוד רגע' });
  const plan = sanitizePlan(req.body.plan || req.project.plan, ctxOf(req)); await fillSilence(req, plan); savePlan(req, plan);
  const jid = crypto.randomBytes(8).toString('hex'); const job = { uid: req.user.id, pid: req.project.id, status: 'running', pct: 0 }; jobs.set(jid, job);
  const out = path.join(req.pdir, 'output.mp4'); const tmpOut = path.join(req.pdir, 'output.tmp.mp4');
  render({ src: path.join(req.pdir, 'source' + req.project.ext), meta: req.project.meta, plan, assetDir: path.join(req.pdir, 'assets'), workDir: path.join(req.pdir, 'work'), outFile: tmpOut, onPct: (p) => { job.pct = p; } })
    .then((r) => { fs.renameSync(tmpOut, out); Object.assign(job, { status: 'done', pct: 100, ...r }); })
    .catch((e) => { console.error('render', e.message); fs.rmSync(tmpOut, { force: true }); fs.rmSync(path.join(req.pdir, 'work'), { recursive: true, force: true }); Object.assign(job, { status: 'error', error: 'הייצוא נכשל' }); })
    .finally(() => setTimeout(() => jobs.delete(jid), 3600e3).unref());
  res.json({ job: jid });
}));
app.get('/api/projects/:id/jobs/:jid', auth.requireUser, ownProject, (req, res) => {
  const j = jobs.get(req.params.jid); if (!j || j.uid !== req.user.id || j.pid !== req.project.id) return res.status(404).json({ error: 'לא נמצא' });
  res.json({ status: j.status, pct: j.pct, error: j.error });
});
app.get('/api/projects/:id/overlays/:overlayId/greenscreen.mp4', auth.requireUser, ownProject, ah(async (req, res) => {
  if (!req.user.plugins.includes('motion-clips')) return res.status(403).json({ error: 'צריך להתקין את Motion Clips' });
  if (!/^[a-f0-9]{8}$/.test(req.params.overlayId || '')) return res.status(404).json({ error: 'האנימציה לא נמצאה' });
  if ([...jobs.values()].some((j) => j.status === 'running')) return res.status(503).json({ error: 'השרת עסוק בייצוא, נסה שוב עוד רגע' });
  const plan = sanitizePlan(req.project.plan, ctxOf(req));
  const tempDir = fs.mkdtempSync(path.join(req.pdir, 'greenscreen-'));
  const outFile = path.join(tempDir, 'motion-clips-green-screen.mp4');
  try {
    await renderGreenScreen({ projectDir: req.pdir, meta: req.project.meta, plan, overlayId: req.params.overlayId, outFile });
    res.download(outFile, 'motion-clips-green-screen.mp4', () => fs.rmSync(tempDir, { recursive: true, force: true }));
  } catch (e) {
    fs.rmSync(tempDir, { recursive: true, force: true });
    console.error('green screen export', e.message);
    res.status(500).json({ error: e.message || 'יצירת מסך ירוק נכשלה' });
  }
}));

app.get('/api/projects/:id/output.mp4', auth.requireUser, ownProject, (req, res) => {
  const f = path.join(req.pdir, 'output.mp4'); if (!fs.existsSync(f)) return res.status(404).json({ error: 'עוד לא יוצא' });
  const dl = req.query.download ? { headers: { 'Content-Disposition': `attachment; filename="clip-${req.project.id.slice(0, 6)}.mp4"` } } : {};
  res.sendFile(f, dl);
});

// ---- animation catalog (Motion Clips library + action animations)
app.get('/api/catalog', auth.requireUser, (req, res) => res.json({ fx: fxlib.getCatalog(), actions: fxlib.actionCatalog() }));

// ---- public homepage and editor entry points
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'home.html')));
app.get('/editor', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/editor/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

// ---- static
app.use('/fx', express.static(path.join(__dirname, 'fx'), { index: false }));
app.get('/vendor/gsap.js', (req, res) => res.sendFile(path.join(__dirname, 'node_modules', 'gsap', 'dist', 'gsap.min.js')));
app.use('/shared', express.static(path.join(__dirname, 'shared')));
app.use('/fonts', express.static(path.join(__dirname, 'node_modules', '@expo-google-fonts', 'heebo', '900Black'), { index: false, setHeaders: (r) => r.setHeader('Cache-Control', 'public, max-age=604800') }));
app.use(express.static(path.join(__dirname, 'public')));
app.use((err, req, res, next) => { if (err && err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: `הקובץ גדול מדי (עד ${MAX_MB}MB)` }); console.error(err.message); res.status(500).json({ error: 'שגיאה' }); });

fs.rmSync(path.join(auth.DATA, 'tmp'), { recursive: true, force: true }); fs.mkdirSync(path.join(auth.DATA, 'tmp'), { recursive: true });
fxlib.init().then(() => app.listen(PORT, () => console.log('Clips Studio on :' + PORT))).catch((e) => { console.error('init failed', e); process.exit(1); });
