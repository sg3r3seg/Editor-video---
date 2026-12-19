const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Render mounts its persistent disk at /data. Local development uses ./data.
const DATA = process.env.DATA_DIR || (process.env.NODE_ENV === 'production'
  ? '/data'
  : path.join(__dirname, '..', 'data'));
fs.mkdirSync(path.join(DATA, 'users'), { recursive: true });

const USERS_FILE = path.join(DATA, 'users.json');
const USERS_BACKUP_FILE = path.join(DATA, 'users.json.bak');
const SECRET_FILE = path.join(DATA, 'secret.key');

let SECRET = process.env.SESSION_SECRET;
if (!SECRET) {
  if (!fs.existsSync(SECRET_FILE)) {
    const temporarySecret = SECRET_FILE + '.tmp';
    fs.writeFileSync(temporarySecret, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
    try { fs.renameSync(temporarySecret, SECRET_FILE); }
    catch (e) { fs.rmSync(temporarySecret, { force: true }); if (!fs.existsSync(SECRET_FILE)) throw e; }
  }
  SECRET = fs.readFileSync(SECRET_FILE, 'utf8').trim();
}
if (!SECRET || SECRET.length < 32) throw new Error('SESSION_SECRET must contain at least 32 characters');

function parseDatabase(file) {
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.users)) {
    throw new Error('Invalid user database structure');
  }
  for (const user of parsed.users) {
    if (!user || typeof user.id !== 'string' || typeof user.username !== 'string' ||
        typeof user.salt !== 'string' || typeof user.hash !== 'string') {
      throw new Error('Invalid user record in database');
    }
  }
  return parsed;
}

// Never interpret a broken or unreadable database as an empty account list.
// Doing so could overwrite all accounts during the next registration.
function storageError(message) {
  const error = new Error(message);
  error.code = 'AUTH_STORAGE_UNAVAILABLE';
  return error;
}

function load() {
  if (!fs.existsSync(USERS_FILE)) {
    if (fs.existsSync(USERS_BACKUP_FILE)) {
      const backup = parseDatabase(USERS_BACKUP_FILE);
      const restoreTmp = USERS_FILE + '.restore.tmp';
      fs.writeFileSync(restoreTmp, JSON.stringify(backup), { mode: 0o600 });
      fs.renameSync(restoreTmp, USERS_FILE);
      return backup;
    }
    return { users: [] };
  }
  try {
    return parseDatabase(USERS_FILE);
  } catch (primaryError) {
    if (fs.existsSync(USERS_BACKUP_FILE)) {
      try {
        const backup = parseDatabase(USERS_BACKUP_FILE);
        const restoreTmp = USERS_FILE + '.restore.tmp';
        fs.writeFileSync(restoreTmp, JSON.stringify(backup), { mode: 0o600 });
        fs.renameSync(restoreTmp, USERS_FILE);
        console.error('User database restored from backup:', primaryError.message);
        return backup;
      } catch (backupError) {
        throw storageError('User database and backup are unreadable; refusing to reset accounts. ' + backupError.message);
      }
    }
    throw storageError('User database is unreadable; refusing to reset accounts. ' + primaryError.message);
  }
}

function save(db) {
  if (!db || !Array.isArray(db.users)) throw new Error('Refusing to save invalid user database');
  const temp = USERS_FILE + '.tmp';
  const serialized = JSON.stringify(db);
  const fd = fs.openSync(temp, 'w', 0o600);
  try {
    fs.writeFileSync(fd, serialized, 'utf8');
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  if (fs.existsSync(USERS_FILE)) {
    // Keep the last known-good database before replacing it.
    parseDatabase(USERS_FILE);
    fs.copyFileSync(USERS_FILE, USERS_BACKUP_FILE);
  }
  fs.renameSync(temp, USERS_FILE);
  // Keep a current backup as well, including after the very first registration.
  const backupTemp = USERS_BACKUP_FILE + '.tmp';
  fs.copyFileSync(USERS_FILE, backupTemp);
  fs.renameSync(backupTemp, USERS_BACKUP_FILE);
}

const hashPw = (pw, salt) => crypto.scryptSync(pw, salt, 64).toString('hex');
const norm = (u) => String(u || '').trim().toLowerCase();

function register(username, password) {
  username = String(username || '').trim();
  if (!/^[\\w.@+\\-\\u0590-\\u05FF]{3,60}$/.test(username)) throw new Error('שם משתמש או אימייל: 3-60 תווים');
  if (String(password || '').length < 8 || password.length > 200) throw new Error('הסיסמה חייבת להיות באורך 8 תווים לפחות');
  const db = load();
  if (db.users.some((u) => norm(u.username) === norm(username))) throw new Error('כבר קיים חשבון בשם הזה. התחבר לחשבון הקיים במקום להירשם מחדש.');
  const salt = crypto.randomBytes(16).toString('hex');
  const user = { id: crypto.randomBytes(8).toString('hex'), username, salt, hash: hashPw(password, salt), plugins: [], created: Date.now() };
  db.users.push(user);
  save(db);
  fs.mkdirSync(path.join(DATA, 'users', user.id, 'projects'), { recursive: true });
  return user;
}

function login(username, password) {
  const u = load().users.find((x) => norm(x.username) === norm(username));
  const salt = u ? u.salt : 'x'.repeat(32);
  const h = hashPw(String(password || ''), salt);
  if (!u || !crypto.timingSafeEqual(Buffer.from(h), Buffer.from(u.hash))) throw new Error('שם משתמש או סיסמה שגויים');
  return u;
}

const sign = (s) => crypto.createHmac('sha256', SECRET).update(s).digest('hex');
function makeToken(uid) { const body = uid + '.' + (Date.now() + 30 * 86400e3); return body + '.' + sign(body); }
function readToken(tok) {
  const m = String(tok || '').match(/^([a-f0-9]{16})\\.(\\d+)\\.([a-f0-9]{64})$/);
  if (!m) return null;
  const body = m[1] + '.' + m[2];
  if (!crypto.timingSafeEqual(Buffer.from(sign(body)), Buffer.from(m[3]))) return null;
  if (Date.now() > +m[2]) return null;
  return load().users.find((u) => u.id === m[1]) || null;
}
function cookies(req) {
  const o = {};
  (req.headers.cookie || '').split(';').forEach((p) => {
    const i = p.indexOf('=');
    if (i > 0) o[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return o;
}

function setCookie(res, uid) {
  res.setHeader('Set-Cookie', `cs_session=${makeToken(uid)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${30 * 86400}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
}
function clearCookie(res) { res.setHeader('Set-Cookie', 'cs_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0'); }

function requireUser(req, res, next) {
  let u;
  try { u = readToken(cookies(req).cs_session); }
  catch (e) { console.error('Authentication database read failed:', e.message); return res.status(503).json({ error: 'מסד המשתמשים אינו זמין כרגע. החשבונות לא אופסו, נסה שוב מאוחר יותר.' }); }
  if (!u) return res.status(401).json({ error: 'צריך להתחבר' });
  req.user = u;
  next();
}
function findUserByUsername(username) { return load().users.find((u) => norm(u.username) === norm(username)) || null; }
function findUserById(id) { return load().users.find((u) => u.id === id) || null; }
function updateUser(id, fn) {
  const db = load();
  const u = db.users.find((x) => x.id === id);
  if (u) { fn(u); save(db); }
  return u;
}

module.exports = { DATA, register, login, setCookie, clearCookie, requireUser, updateUser, findUserByUsername, findUserById };
