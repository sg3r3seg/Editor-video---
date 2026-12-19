const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DATA = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(path.join(DATA, 'users'), { recursive: true });
const USERS_FILE = path.join(DATA, 'users.json');
const SECRET_FILE = path.join(DATA, 'secret.key');

let SECRET = process.env.SESSION_SECRET;
if (!SECRET) {
  if (!fs.existsSync(SECRET_FILE)) fs.writeFileSync(SECRET_FILE, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
  SECRET = fs.readFileSync(SECRET_FILE, 'utf8');
}

function load() { try { return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')); } catch { return { users: [] }; } }
function save(db) { const t = USERS_FILE + '.tmp'; fs.writeFileSync(t, JSON.stringify(db)); fs.renameSync(t, USERS_FILE); }

const hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 64).toString('hex');
const norm = (u) => String(u || '').trim().toLowerCase();

function register(username, password) {
  username = String(username || '').trim();
  if (!/^[\w.@+\-\u0590-\u05FF]{3,60}$/.test(username)) throw new Error('שם משתמש או אימייל: 3-60 תווים');
  if (String(password || '').length < 8 || password.length > 200) throw new Error('הסיסמה חייבת להיות באורך 8 תווים לפחות');
  const db = load();
  if (db.users.some((u) => norm(u.username) === norm(username))) throw new Error('שם המשתמש כבר תפוס');
  const salt = crypto.randomBytes(16).toString('hex');
  const user = { id: crypto.randomBytes(8).toString('hex'), username, salt, hash: hashPw(password, salt), plugins: [], created: Date.now() };
  db.users.push(user); save(db);
  fs.mkdirSync(path.join(DATA, 'users', user.id, 'projects'), { recursive: true });
  return user;
}

function login(username, password) {
  const u = load().users.find((x) => norm(x.username) === norm(username));
  const salt = u && u.salt ? u.salt : 'x'.repeat(32); const h = hashPw(String(password || ''), salt);
  if (!u || !u.hash || !crypto.timingSafeEqual(Buffer.from(h), Buffer.from(u.hash))) throw new Error('שם משתמש או סיסמה שגויים');
  return u;
}

function googleUser({ sub, email, name }) {
  const db = load();
  let u = db.users.find((x) => x.googleSub === sub) || db.users.find((x) => email && norm(x.username) === norm(email));
  if (u) { if (!u.googleSub) { u.googleSub = sub; save(db); } return u; }
  let username = String(name || (email || '').split('@')[0] || 'user').trim().slice(0, 50) || 'user';
  if (db.users.some((x) => norm(x.username) === norm(username))) username = (username + '-' + sub.slice(-4)).slice(0, 60);
  u = { id: crypto.randomBytes(8).toString('hex'), username, email: email || '', googleSub: sub, plugins: [], created: Date.now() };
  db.users.push(u); save(db);
  fs.mkdirSync(path.join(DATA, 'users', u.id, 'projects'), { recursive: true });
  return u;
}

const sign = (s) => crypto.createHmac('sha256', SECRET).update(s).digest('hex');
function makeToken(uid) { const body = uid + '.' + (Date.now() + 30 * 86400e3); return body + '.' + sign(body); }
function readToken(tok) {
  const m = String(tok || '').match(/^([a-f0-9]{16})\.(\d+)\.([a-f0-9]{64})$/); if (!m) return null;
  const body = m[1] + '.' + m[2];
  if (!crypto.timingSafeEqual(Buffer.from(sign(body)), Buffer.from(m[3]))) return null;
  if (Date.now() > +m[2]) return null;
  return load().users.find((u) => u.id === m[1]) || null;
}
function cookies(req) { const o = {}; (req.headers.cookie || '').split(';').forEach((p) => { const i = p.indexOf('='); if (i > 0) o[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); }); return o; }

function setCookie(res, uid) { res.setHeader('Set-Cookie', `cs_session=${makeToken(uid)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${30 * 86400}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`); }
function clearCookie(res) { res.setHeader('Set-Cookie', 'cs_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'); }

function requireUser(req, res, next) {
  const u = readToken(cookies(req).cs_session);
  if (!u) return res.status(401).json({ error: 'צריך להתחבר' });
  req.user = u; next();
}
function updateUser(id, fn) { const db = load(); const u = db.users.find((x) => x.id === id); if (u) { fn(u); save(db); } return u; }

module.exports = { DATA, register, login, googleUser, setCookie, clearCookie, requireUser, updateUser };
