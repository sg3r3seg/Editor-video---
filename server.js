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
function locateProject(id, userId) {
  if (!idOk(id)) return null;
  const personalDir = projDir({ id: userId }, id);
  if (fs.existsSync(path.join(personalDir, 'project.json'))) return personalDir;
  const usersRoot = path.join(auth.DATA, 'users');
  for (const ownerId of fs.readdirSync(usersRoot)) {
    if (!idOk(ownerId) || ownerId === userId) continue;
    const dir = path.join(usersRoot, ownerId, 'projects', id);
    try {
      const project = readJson(path.join(dir, 'project.json'));
      if (Array.isArray(project.collaborators) && project.collaborators.includes(userId)) return dir;
    } catch {}
  }
  return null;
}
function ownProject(req, res, next) {
  const id = req.params.id;
  const dir = locateProject(id, req.user.id);
  if (!dir) return res.status(404).json({ error: 'הפרויקט לא נמצא או שאין לך הרשאה אליו' });
  req.pdir = dir;
  req.project = readJson(path.join(dir, 'project.json'));
  req.project.ownerId = path.basename(path.dirname(path.dirname(dir)));
  req.isProjectOwner = req.project.ownerId === req.user.id;
  next();
}
function pendingInvitationProject(req, res, next) {
  const id = req.params.id;
  if (!idOk(id)) return res.status(404).json({ error: 'ההזמנה לא נמצאה' });
  const usersRoot = path.join(auth.DATA, 'users');
  for (const ownerId of fs.readdirSync(usersRoot)) {
    if (!idOk(ownerId)) continue;
    const dir = path.join(usersRoot, ownerId, 'projects', id);
    try {
      const project = readJson(path.join(dir, 'project.json'));
      const pending = (project.pendingInvitations || []).some((x) => x.userId === req.user.id);
      if (!pending) continue;
      req.pdir = dir;
      req.project = project;
      req.project.ownerId = ownerId;
      req.isProjectOwner = false;
      return next();
    } catch {}
  }
  return res.status(404).json({ error: 'ההזמנה לא נמצאה או שכבר טופלה' });
}
const savePlan = (req, plan) => { req.project.plan = plan; req.project.updated = Date.now(); writeJson(path.join(req.pdir, 'project.json'), req.project); };
const pub = (p, ownerId, ownerName, shared = false) => {
  const dir = path.join(auth.DATA, 'users', ownerId, 'projects', p.id);
  return { id: p.id, name: p.name, folderId: p.folderId || null, meta: { duration: p.meta.duration, width: p.meta.width, height: p.meta.height }, updated: p.updated, ownerId, ownerName, shared, collaboratorCount: (p.collaborators || []).length, hasOutput: fs.existsSync(path.join(dir, 'output.mp4')) };
};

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
  try {
    const u = auth.register(req.body.username, req.body.password);
    auth.setCookie(res, u.id);
    res.json({ username: u.username, plugins: u.plugins });
  } catch (e) {
    const storageFailure = e.code === 'AUTH_STORAGE_UNAVAILABLE' || ['EACCES', 'EROFS', 'ENOSPC', 'EIO'].includes(e.code);
    console.error('Registration failed:', e.message);
    res.status(storageFailure ? 503 : 400).json({
      error: storageFailure
        ? 'אחסון החשבונות אינו זמין כרגע. החשבונות הקיימים נשמרו; נסה שוב מאוחר יותר.'
        : e.message
    });
  }
});
app.post('/api/login', limit(15, 15 * 60e3), (req, res) => {
  try {
    const u = auth.login(req.body.username, req.body.password);
    auth.setCookie(res, u.id);
    res.json({ username: u.username, plugins: u.plugins });
  } catch (e) {
    const storageFailure = e.code === 'AUTH_STORAGE_UNAVAILABLE' || ['EACCES', 'EROFS', 'ENOSPC', 'EIO'].includes(e.code);
    console.error('Login failed:', e.message);
    res.status(storageFailure ? 503 : 401).json({
      error: storageFailure
        ? 'אחסון החשבונות אינו זמין כרגע. החשבונות לא אופסו; נסה שוב מאוחר יותר.'
        : 'שם משתמש או סיסמה שגויים'
    });
  }
});
app.post('/api/logout', (req, res) => { auth.clearCookie(res); res.json({ ok: true }); });
app.get('/api/me', auth.requireUser, (req, res) => res.json({ username: req.user.username, plugins: req.user.plugins, ai: !!process.env.ANTHROPIC_API_KEY, stt: sttConfigured() }));

app.get('/api/invitations', auth.requireUser, (req, res) => {
  const usersRoot = path.join(auth.DATA, 'users');
  const invitations = [];
  for (const ownerId of fs.readdirSync(usersRoot)) {
    if (!idOk(ownerId)) continue;
    const dir = path.join(usersRoot, ownerId, 'projects');
    if (!fs.existsSync(dir)) continue;
    for (const id of fs.readdirSync(dir).filter(idOk)) {
      try {
        const project = readJson(path.join(dir, id, 'project.json'));
        const invitation = (project.pendingInvitations || []).find((x) => x.userId === req.user.id);
        if (!invitation) continue;
        const owner = auth.findUserById(ownerId);
        invitations.push({ projectId: id, projectName: project.name, ownerName: owner ? owner.username : 'יוצר', created: invitation.created });
      } catch {}
    }
  }
  res.json(invitations.sort((a, b) => b.created - a.created));
});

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
app.get('/api/project-folders', auth.requireUser, (req, res) => {
  const file = path.join(userDir(req.user), 'folders.json');
  let folders = []; try { folders = readJson(file); } catch {}
  res.json(Array.isArray(folders) ? folders : []);
});
app.post('/api/project-folders', auth.requireUser, (req, res) => {
  const name = String(req.body.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40);
  if (!name) return res.status(400).json({ error: 'צריך לתת שם לתיקייה' });
  const file = path.join(userDir(req.user), 'folders.json');
  let folders = []; try { folders = readJson(file); } catch {}
  if (folders.length >= 50) return res.status(400).json({ error: 'אפשר ליצור עד 50 תיקיות' });
  if (folders.some((x) => x.name.toLocaleLowerCase() === name.toLocaleLowerCase())) return res.status(409).json({ error: 'כבר קיימת תיקייה בשם הזה' });
  const folder = { id: crypto.randomBytes(6).toString('hex'), name, created: Date.now() };
  folders.push(folder); writeJson(file, folders); res.status(201).json(folder);
});
app.patch('/api/project-folders/:id', auth.requireUser, (req, res) => {
  const file = path.join(userDir(req.user), 'folders.json');
  let folders = []; try { folders = readJson(file); } catch {}
  const folder = folders.find((x) => x.id === req.params.id);
  if (!folder) return res.status(404).json({ error: 'התיקייה לא נמצאה' });
  const name = String(req.body.name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40);
  if (!name) return res.status(400).json({ error: 'צריך לתת שם לתיקייה' });
  if (folders.some((x) => x.id !== folder.id && x.name.toLocaleLowerCase() === name.toLocaleLowerCase())) return res.status(409).json({ error: 'כבר קיימת תיקייה בשם הזה' });
  folder.name = name; writeJson(file, folders); res.json(folder);
});
app.delete('/api/project-folders/:id', auth.requireUser, (req, res) => {
  const file = path.join(userDir(req.user), 'folders.json');
  let folders = []; try { folders = readJson(file); } catch {}
  if (!folders.some((x) => x.id === req.params.id)) return res.status(404).json({ error: 'התיקייה לא נמצאה' });
  folders = folders.filter((x) => x.id !== req.params.id); writeJson(file, folders);
  const dir = userDir(req.user);
  if (fs.existsSync(dir)) for (const id of fs.readdirSync(dir).filter(idOk)) {
    try { const pf = path.join(dir, id, 'project.json'); const p = readJson(pf); if (p.folderId === req.params.id) { p.folderId = null; writeJson(pf, p); } } catch {}
  }
  res.json({ ok: true });
});
app.get('/api/projects', auth.requireUser, (req, res) => {
  const usersRoot = path.join(auth.DATA, 'users');
  const list = [];
  for (const ownerId of fs.readdirSync(usersRoot)) {
    if (!idOk(ownerId)) continue;
    const dir = path.join(usersRoot, ownerId, 'projects');
    if (!fs.existsSync(dir)) continue;
    for (const id of fs.readdirSync(dir).filter(idOk)) {
      try {
        const project = readJson(path.join(dir, id, 'project.json'));
        const shared = ownerId !== req.user.id && Array.isArray(project.collaborators) && project.collaborators.includes(req.user.id);
        if (ownerId !== req.user.id && !shared) continue;
        const owner = auth.findUserById(ownerId);
        list.push(pub(project, ownerId, owner ? owner.username : 'יוצר', shared));
      } catch {}
    }
  }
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
  const foldersFile = path.join(userDir(req.user), 'folders.json');
  let folders = []; try { folders = readJson(foldersFile); } catch {}
  const requestedFolder = String(req.body.folderId || '');
  const folderId = folders.some((folder) => folder.id === requestedFolder) ? requestedFolder : null;
  const project = { id, ownerId: req.user.id, collaborators: [], pendingInvitations: [], folderId, name, ext, meta, plan: defaultPlan(), created: Date.now(), updated: Date.now() };
  writeJson(path.join(dir, 'project.json'), project);
  res.json(project);
}));

app.get('/api/projects/:id', auth.requireUser, ownProject, (req, res) => {
  const { pendingInvitations, ...visible } = req.project;
  res.json({ ...visible, shared: !req.isProjectOwner });
});
app.get('/api/projects/:id/collaborators', auth.requireUser, ownProject, (req, res) => {
  const collaborators = (req.project.collaborators || []).map((id) => {
    const user = auth.findUserById(id);
    return user ? { username: user.username } : null;
  }).filter(Boolean);
  const pending = (req.project.pendingInvitations || []).map((item) => {
    const user = auth.findUserById(item.userId);
    return user ? { username: user.username, created: item.created } : null;
  }).filter(Boolean);
  res.json({ owner: req.isProjectOwner, collaborators, pending });
});
app.post('/api/projects/:id/collaborators', auth.requireUser, ownProject, (req, res) => {
  if (!req.isProjectOwner) return res.status(403).json({ error: 'רק בעל הפרויקט יכול להזמין אנשים' });
  const username = String(req.body.username || '').trim();
  const invited = auth.findUserByUsername(username);
  if (!invited) return res.status(404).json({ error: 'לא נמצא חשבון כזה. האדם צריך להירשם ל־CLIPS STUDIO קודם.' });
  if (invited.id === req.user.id) return res.status(400).json({ error: 'אי אפשר להזמין את עצמך' });
  const current = req.project.collaborators || [];
  const pending = req.project.pendingInvitations || [];
  if (current.includes(invited.id)) return res.status(409).json({ error: 'המשתמש כבר משתתף בפרויקט' });
  if (pending.some((x) => x.userId === invited.id)) return res.status(409).json({ error: 'כבר נשלחה למשתמש הזה הזמנה שממתינה לאישור' });
  if (current.length + pending.length >= 20) return res.status(400).json({ error: 'אפשר להזמין עד 20 משתתפים לפרויקט' });
  req.project.pendingInvitations = [...pending, { userId: invited.id, username: invited.username, created: Date.now() }];
  req.project.updated = Date.now();
  writeJson(path.join(req.pdir, 'project.json'), req.project);
  res.status(202).json({ ok: true, username: invited.username, pending: true });
});
app.delete('/api/projects/:id/collaborators/:username', auth.requireUser, ownProject, (req, res) => {
  if (!req.isProjectOwner) return res.status(403).json({ error: 'רק בעל הפרויקט יכול להסיר משתתפים' });
  const invited = auth.findUserByUsername(req.params.username);
  if (!invited) return res.status(404).json({ error: 'המשתמש לא נמצא' });
  req.project.collaborators = (req.project.collaborators || []).filter((id) => id !== invited.id);
  req.project.pendingInvitations = (req.project.pendingInvitations || []).filter((x) => x.userId !== invited.id);
  req.project.updated = Date.now();
  writeJson(path.join(req.pdir, 'project.json'), req.project);
  res.json({ ok: true });
});
app.post('/api/projects/:id/invitations/accept', auth.requireUser, pendingInvitationProject, (req, res) => {
  req.project.pendingInvitations = (req.project.pendingInvitations || []).filter((x) => x.userId !== req.user.id);
  req.project.collaborators = [...new Set([...(req.project.collaborators || []), req.user.id])];
  req.project.updated = Date.now();
  writeJson(path.join(req.pdir, 'project.json'), req.project);
  res.json({ ok: true, projectId: req.project.id });
});
app.post('/api/projects/:id/invitations/decline', auth.requireUser, pendingInvitationProject, (req, res) => {
  req.project.pendingInvitations = (req.project.pendingInvitations || []).filter((x) => x.userId !== req.user.id);
  req.project.updated = Date.now();
  writeJson(path.join(req.pdir, 'project.json'), req.project);
  res.json({ ok: true });
});
app.delete('/api/projects/:id', auth.requireUser, ownProject, (req, res) => {
  if (!req.isProjectOwner) return res.status(403).json({ error: 'רק בעל הפרויקט יכול למחוק אותו' });
  fs.rmSync(req.pdir, { recursive: true, force: true });
  res.json({ ok: true });
});
app.patch('/api/projects/:id', auth.requireUser, ownProject, (req, res) => {
  if (req.body.name != null) req.project.name = String(req.body.name || req.project.name).replace(/[\u0000-\u001f<>]/g, '').slice(0, 60);
  if (req.body.folderId !== undefined) {
    if (!req.isProjectOwner) return res.status(403).json({ error: 'רק בעל הפרויקט יכול להעביר אותו לתיקייה' });
    const foldersFile = path.join(userDir(req.user), 'folders.json');
    let folders = []; try { folders = readJson(foldersFile); } catch {}
    const folderId = req.body.folderId || null;
    if (folderId && !folders.some((x) => x.id === folderId)) return res.status(400).json({ error: 'התיקייה לא נמצאה' });
    req.project.folderId = folderId;
  }
  req.project.updated = Date.now();
  writeJson(path.join(req.pdir, 'project.json'), req.project);
  const owner = auth.findUserById(req.project.ownerId);
  res.json(pub(req.project, req.project.ownerId, owner ? owner.username : 'יוצר', !req.isProjectOwner));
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
  if (req.body.expectedUpdated != null && Number(req.body.expectedUpdated) !== Number(req.project.updated)) {
    return res.status(409).json({ error: 'הפרויקט השתנה על ידי משתתף אחר. השינויים החדשים נטענים עכשיו.' });
  }
  const plan = sanitizePlan(req.body.plan, ctxOf(req)); savePlan(req, plan); res.json({ plan, updated: req.project.updated });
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
  await media.extractAudio(path.join(req.pdir, 'source' + req.project.ext), audio);
  plan.captions = (await transcribe(audio)).map((c) => ({ ...c })); fs.rmSync(audio, { force: true });
  return 'ok';
}

app.post('/api/projects/:id/plan', auth.requireUser, ownProject, limit(60, 3600e3), ah(async (req, res) => {
  if (req.body.expectedUpdated != null && Number(req.body.expectedUpdated) !== Number(req.project.updated)) {
    return res.status(409).json({ error: 'הפרויקט השתנה על ידי משתתף אחר. טען את העדכון החדש לפני שליחת הוראה נוספת.' });
  }
  const prompt = String(req.body.prompt || '').slice(0, 2000).trim(); if (!prompt) return res.status(400).json({ error: 'כתוב מה לערוך' });
  const ctx = ctxOf(req); const current = sanitizePlan(req.body.plan || req.project.plan, ctx);
  let r; let usedAI = true;
  try { r = process.env.ANTHROPIC_API_KEY ? await planWithClaude({ prompt, plan: current, meta: req.project.meta, plugins: req.user.plugins }) : (usedAI = false, planHeuristic({ prompt, plan: current, meta: req.project.meta, plugins: req.user.plugins })); }
  catch (e) { console.error('planner', e.message); usedAI = false; r = planHeuristic({ prompt, plan: current, meta: req.project.meta, plugins: req.user.plugins }); r.reply = 'Claude לא זמין כרגע, אז ניסיתי הבנה בסיסית. ' + r.reply; }
  const plan = sanitizePlan(r.plan, ctx); const notes = [];
  await fillSilence(req, plan);
  try { const st = await ensureCaptions(req, plan); if (st === 'no-key') notes.push('כדי לתמלל אוטומטית צריך מפתח תמלול בשרת. אפשר לייבא קובץ SRT בלשונית כתוביות-קליפס.'); if (st === 'no-audio') notes.push('בסרטון אין אודיו לתמלול.'); }
  catch (e) { console.error('stt', e.message); notes.push('התמלול נכשל. אפשר לייבא SRT.'); }
  const latestProject = readJson(path.join(req.pdir, 'project.json'));
  if (req.body.expectedUpdated != null && Number(req.body.expectedUpdated) !== Number(latestProject.updated)) {
    return res.status(409).json({ error: 'הפרויקט השתנה על ידי משתתף אחר בזמן עיבוד ההוראה. טען את העדכון החדש ונסה שוב.' });
  }
  req.project = latestProject;
  req.project.ownerId = path.basename(path.dirname(path.dirname(req.pdir)));
  savePlan(req, plan);
  res.json({ plan, reply: r.reply, notes, usedAI, updated: req.project.updated });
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

// ---- export history: keep the latest finished MP4 files with each project
function readExportHistory(projectDir) {
  try {
    const items = readJson(path.join(projectDir, 'exports', 'index.json'));
    return Array.isArray(items) ? items : [];
  } catch { return []; }
}
app.get('/api/projects/:id/exports', auth.requireUser, ownProject, (req, res) => {
  res.json(readExportHistory(req.pdir).map(({ id, created, duration, width, height, size }) => ({ id, created, duration, width, height, size })));
});
app.get('/api/projects/:id/exports/:exportId.mp4', auth.requireUser, ownProject, (req, res) => {
  const id = req.params.exportId;
  if (!/^[a-f0-9]{16}$/.test(id)) return res.status(404).json({ error: 'הייצוא לא נמצא' });
  const item = readExportHistory(req.pdir).find((x) => x.id === id);
  if (!item) return res.status(404).json({ error: 'הייצוא לא נמצא' });
  const file = path.join(req.pdir, 'exports', id + '.mp4');
  if (!fs.existsSync(file)) return res.status(404).json({ error: 'קובץ הייצוא לא נמצא' });
  res.download(file, `clip-${req.project.id.slice(0, 6)}-${id.slice(0, 6)}.mp4`);
});

// ---- render jobs (kept in memory, files on the user's disk)
const jobs = new Map();
app.post('/api/projects/:id/render', auth.requireUser, ownProject, ah(async (req, res) => {
  const busy = [...jobs.values()].filter((j) => j.status === 'running');
  if (busy.some((j) => j.pid === req.project.id)) return res.status(409).json({ error: 'כבר מתבצע ייצוא לפרויקט הזה' });
  if (busy.some((j) => j.uid === req.user.id)) return res.status(409).json({ error: 'כבר רץ ייצוא אחד בחשבון שלך' });
  if (busy.length >= (+process.env.MAX_PARALLEL_RENDERS || 2)) return res.status(503).json({ error: 'השרת עסוק, נסה שוב עוד רגע' });
  const plan = sanitizePlan(req.body.plan || req.project.plan, ctxOf(req)); await fillSilence(req, plan); savePlan(req, plan);
  const jid = crypto.randomBytes(8).toString('hex'); const job = { uid: req.user.id, pid: req.project.id, status: 'running', pct: 0 }; jobs.set(jid, job);
  const out = path.join(req.pdir, 'output.mp4'); const tmpOut = path.join(req.pdir, 'output.tmp.mp4');
  render({ src: path.join(req.pdir, 'source' + req.project.ext), meta: req.project.meta, plan, assetDir: path.join(req.pdir, 'assets'), workDir: path.join(req.pdir, 'work'), outFile: tmpOut, onPct: (p) => { job.pct = p; } })
    .then((r) => {
      const exportId = crypto.randomBytes(8).toString('hex');
      const exportDir = path.join(req.pdir, 'exports');
      fs.mkdirSync(exportDir, { recursive: true });
      const archiveFile = path.join(exportDir, exportId + '.mp4');
      fs.copyFileSync(tmpOut, archiveFile);
      const entry = { id: exportId, created: Date.now(), duration: r.duration, width: r.width, height: r.height, size: fs.statSync(archiveFile).size };
      const history = [entry, ...readExportHistory(req.pdir)];
      for (const old of history.slice(25)) fs.rmSync(path.join(exportDir, old.id + '.mp4'), { force: true });
      writeJson(path.join(exportDir, 'index.json'), history.slice(0, 25));
      fs.renameSync(tmpOut, out);
      Object.assign(job, { status: 'done', pct: 100, exportId, ...r });
    })
    .catch((e) => { console.error('render', e.message); fs.rmSync(tmpOut, { force: true }); Object.assign(job, { status: 'error', error: 'הייצוא נכשל' }); });
  res.json({ job: jid });
}));
app.get('/api/projects/:id/jobs/:jid', auth.requireUser, ownProject, (req, res) => {
  const j = jobs.get(req.params.jid); if (!j || j.uid !== req.user.id || j.pid !== req.project.id) return res.status(404).json({ error: 'לא נמצא' });
  res.json({ status: j.status, pct: j.pct, error: j.error });
});
app.get('/api/projects/:id/overlays/:overlayId/greenscreen.mp4', auth.requireUser, ownProject, ah(async (req, res) => {
  if (!req.user.plugins.includes('motion-clips')) return res.status(403).json({ error: 'צריך להתקין את Motion Clips' });
  if (!/^[a-f0-9]{8}$/.test(req.params.overlayId || '')) return res.status(404).json({ error: 'האנימציה לא נמצאה' });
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
