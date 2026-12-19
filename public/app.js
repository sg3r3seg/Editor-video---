(() => {
const M = window.Motion;
const $ = (s) => document.querySelector(s);
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') e.style.cssText = v; else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
}
async function api(url, opts = {}) {
  const o = { credentials: 'same-origin', ...opts };
  if (o.body && !(o.body instanceof FormData)) { o.headers = { 'Content-Type': 'application/json' }; o.body = JSON.stringify(o.body); }
  const r = await fetch(url, o); let j = {}; try { j = await r.json(); } catch {}
  if (r.status === 401 && !url.includes('/login') && !url.includes('/register')) { showAuth(); throw new Error('צריך להתחבר'); }
  if (!r.ok) throw new Error(j.error || 'שגיאה');
  return j;
}
const fmt = (t) => { t = Math.max(0, t || 0); const m = Math.floor(t / 60); return String(m).padStart(2, '0') + ':' + (t - m * 60).toFixed(1).padStart(4, '0'); };

/* ---------------- state ---------------- */
const S = { timelineTool: 'select', catalog: { fx: [], actions: { P: {}, M: {}, A: {} } }, actPlat: 'yt', me: null, plugins: [], projects: [], folders: [], invitations: [], activeFolder: 'all', project: null, plan: null, layout: null, outT: 0, playing: false, sel: null, tab: 'projects', undo: [], zoom: 1, busy: false };

const WORKSPACE_TAB = { projects:'projects', media:'projects', editing:'projects', speed:'speed', motion:'motion', captions:'subs', audio:'projects', color:'projects', graphics:'motion', ai:'plugins', export:'projects' };
const WORKSPACE_INFO = {
 media:['מדיה','ייבוא וניהול קובצי המדיה של הפרויקט. כרגע ניתן להעלות סרטוני MP4, MOV, M4V, WebM ו-MKV דרך פרויקטים.'],
 editing:['עריכה','סביבת העריכה כוללת כרגע תצוגה מקדימה, ניגון וציר זמן עם מסלולי וידאו, אנימציה, כתוביות ואודיו. כלים מתקדמים כמו חיתוך רב-מצלמתי ועריכת keyframes עדיין בפיתוח.'],
 audio:['Audio Studio','ניהול האודיו המתקדם, מיקסר, אפקטים וניקוי רעשים מתוכננים לשלב הבא.'],
 color:['Color Studio','כלי תיקון צבע, LUTs וגלגלי צבע מתוכננים לשלב הבא.'],
 graphics:['Graphics','כותרות ואנימציות בסיסיות זמינות דרך Motion Clips. מערכת שכבות גרפיקה מלאה נמצאת בתכנון.'],
 ai:['AI Studio','אפשר לשלוח הוראות עריכה ל-Claude בחלונית הימנית. זמינות Claude תלויה בהגדרת מפתח API בשרת.'],
 export:['Export','ייצוא MP4 זמין מהכפתור העליון לאחר פתיחת פרויקט. אפשרויות רזולוציה וקידוד מורחבות מתוכננות להמשך.']
};
function setWorkspace(id){
 document.querySelectorAll('[data-workspace]').forEach(b=>b.classList.toggle('on',b.dataset.workspace===id));
 const target=WORKSPACE_TAB[id]||'projects';
 if(id==='motion'&&!installed('motion-clips')){S.tab='plugins';renderLeft();if(matchMedia('(max-width:900px)').matches)setDock('tools');return;}
 if(id==='captions'&&!installed('subtitles-clips')){S.tab='plugins';renderLeft();if(matchMedia('(max-width:900px)').matches)setDock('tools');return;}
 S.tab=target;renderLeft();
 if(WORKSPACE_INFO[id]){
   const [title,desc]=WORKSPACE_INFO[id], body=$('#leftBody');
   body.replaceChildren(h('div',{class:'card workspace-info'},h('h4',{},title),h('p',{},desc),
     h('span',{class:'pill'},'סטטוס: בפיתוח הדרגתי')));
 }
 if(matchMedia('(max-width:900px)').matches)setDock('tools');
}
document.querySelectorAll('[data-workspace]').forEach(b=>b.addEventListener('click',()=>setWorkspace(b.dataset.workspace)));

const video = $('#video'), ovl = $('#ovl'), screen = $('#screen');
const ctx = ovl.getContext('2d');

/* ---------------- auth ---------------- */
let regMode = false;
function showAuth() { $('#app').classList.add('hidden'); $('#auth').classList.remove('hidden'); }
function setMode(reg) { regMode = reg; $('#tabLogin').classList.toggle('on', !reg); $('#tabReg').classList.toggle('on', reg); $('#authBtn').innerHTML = reg ? 'יצירת חשבון <span>←</span>' : 'התחבר לחשבון <span>←</span>'; $('#authPass').autocomplete = reg ? 'new-password' : 'current-password'; $('#authTitle').textContent = reg ? 'מצטרפים ויוצרים' : 'טוב שחזרת!'; $('#authSubtitle').textContent = reg ? 'פתח חשבון אישי ושמור את כל הפרויקטים שלך במקום אחד.' : 'התחבר לחשבון שלך והמשך ליצור.'; $('#authPass').placeholder = reg ? 'בחר סיסמה (לפחות 8 תווים)' : 'הסיסמה שלך'; $('#authErr').textContent = ''; }
$('#tabLogin').onclick = () => setMode(false); $('#tabReg').onclick = () => setMode(true);
$('#authForm').onsubmit = async (e) => {
  e.preventDefault(); $('#authErr').textContent = '';
  try { await api(regMode ? '/api/register' : '/api/login', { method: 'POST', body: { username: $('#authUser').value, password: $('#authPass').value } }); $('#authPass').value = ''; await boot(); }
  catch (er) {
    if (regMode && /כבר קיים חשבון/.test(er.message)) {
      setMode(false);
      $('#authErr').textContent = er.message;
    } else {
      $('#authErr').textContent = er.message;
    }
  }
};
$('#logoutBtn').onclick = async () => { await api('/api/logout', { method: 'POST' }).catch(() => {}); pause(); S.project = null; S.plan = null; location.reload(); };

/* ---------------- boot ---------------- */
async function boot() {
  try { S.me = await api('/api/me'); } catch { return showAuth(); }
  $('#auth').classList.add('hidden'); $('#app').classList.remove('hidden');
  $('#userName').textContent = S.me.username; $('#userAvatar').textContent = (S.me.username || 'U').trim().slice(0,1).toUpperCase();
  await document.fonts.load('900 40px "CS Heebo"').catch(() => {});
  await Promise.all([loadPlugins(), loadProjects(), loadFolders(), loadInvitations(), api('/api/catalog').then((c) => { S.catalog = c; })]);
  await document.fonts.load('900 40px Heebo').catch(() => {});
  renderLeft(); renderChips(); renderAll();
  if (!S.chatInit) { S.chatInit = true; say('ai', 'היי ' + S.me.username + '! פתח פרויקט (או העלה סרטון חדש) וכתוב לי מה לערוך. ' + (S.me.ai ? '' : '\n(בשרת הזה עוד לא הוגדר מפתח Claude, לכן אבין רק בקשות פשוטות.)')); }
  startProjectSync();
}
let projectSyncTimer = null;
function startProjectSync() {
  if (projectSyncTimer) return;
  setInterval(async () => {
    try {
      const before = JSON.stringify(S.invitations);
      await loadInvitations();
      if (before !== JSON.stringify(S.invitations) && S.tab === 'projects' && !S.project) renderLeft();
    } catch (e) { /* Retry on the next inbox refresh. */ }
  }, 15000);
  projectSyncTimer = setInterval(async () => {
    if (!S.project || document.hidden) return;
    const projectId = S.project.id;
    try {
      const remote = await api('/api/projects/' + projectId);
      if (!S.project || S.project.id !== projectId) return;
      const remoteUpdated = Number(remote.updated) || 0;
      if (remoteUpdated > (Number(S.project.updated) || 0) && Date.now() - (S.lastLocalEdit || 0) > 1500) {
        const localPlan = JSON.stringify(S.plan);
        const remotePlan = JSON.stringify(remote.plan);
        S.project.updated = remoteUpdated;
        if (remotePlan !== localPlan) {
          pause();
          S.project = remote;
          S.plan = remote.plan;
          S.undo = [];
          $('#undoBtn').disabled = true;
          relayout();
          renderLeft(true);
          say('note', 'התקבלו שינויים בפרויקט ממשתתף אחר.');
        }
      }
    } catch (e) { /* Retry on the next sync cycle. */ }
  }, 2500);
}
async function loadPlugins() { S.plugins = await api('/api/plugins'); }
async function loadProjects() { S.projects = await api('/api/projects'); }
async function loadFolders() { S.folders = await api('/api/project-folders'); }
async function loadInvitations() { S.invitations = await api('/api/invitations'); }
const installed = (id) => S.plugins.some((p) => p.id === id && p.installed);

/* ---------------- plan helpers ---------------- */
function snapshot() { S.undo.push(JSON.stringify(S.plan)); if (S.undo.length > 60) S.undo.shift(); $('#undoBtn').disabled = false; }
let saveT;
function persist() {
  S.lastLocalEdit = Date.now();
  clearTimeout(saveT);
  saveT = setTimeout(async () => {
    if (!S.project) return;
    const projectId = S.project.id;
    try {
      const result = await api(`/api/projects/${projectId}/plan`, { method: 'PUT', body: { plan: S.plan, expectedUpdated: S.project.updated } });
      if (S.project && S.project.id === projectId && result.updated) S.project.updated = result.updated;
    } catch (e) {
      console.warn('Project autosave failed:', e.message);
      if (S.project && S.project.id === projectId && /הפרויקט השתנה/.test(e.message)) say('note', e.message);
    }
  }, 500);
}
function mutate(fn, opts = {}) { if (!S.plan) return; if (!opts.nosnap) snapshot(); fn(S.plan); relayout(); persist(); }
function setPlan(plan) { S.plan = plan; relayout(); }
$('#undoBtn').onclick = undo;
function undo() { if (!S.undo.length) return; S.plan = JSON.parse(S.undo.pop()); $('#undoBtn').disabled = !S.undo.length; relayout(); persist(); }

function relayout() {
  if (!S.project) return;
  const m = S.project.meta; S.layout = M.computeLayout(S.plan, m.duration, m.width, m.height);
  sizeScreen(); renderTimeline(); renderLeft(true); $('#tcTotal').textContent = '/ ' + fmt(S.layout.tl.outDuration);
  video.playbackRate = S.layout.tl.speed; video.style.objectFit = S.plan.fit === 'blur' && S.plan.aspect !== 'original' ? 'contain' : 'cover';
  if (!S.playing) { const g = S.layout.tl.segs; const t = video.currentTime; if (!g.some((x) => t >= x.s - 0.05 && t <= x.e)) video.currentTime = g[0].s; }
  updateClock(); draw();
}

/* ---------------- left panel ---------------- */
function tabs() { const t = [['projects', 'פרויקטים'], ['plugins', 'פלאגינים'], ['speed', 'מהירות'], ['color', 'צבע'], ['audio', 'אודיו'], ['export', 'ייצוא']]; if (installed('motion-clips')) t.push(['motion', 'Motion Clips']); if (installed('subtitles-clips')) t.push(['subs', 'כתוביות-קליפס']); return t; }
function renderLeft(soft) {
  const tb = $('#leftTabs'); if (!tabs().some((t) => t[0] === S.tab)) S.tab = 'projects';
  if (soft && (S.tab === 'projects' || S.tab === 'plugins')) return;
  if (soft && document.activeElement && $('#leftBody').contains(document.activeElement) && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
  tb.replaceChildren(...tabs().map(([id, name]) => h('button', { class: S.tab === id ? 'on' : '', onclick: () => { S.tab = id; renderLeft(); } }, name)));
  const body = $('#leftBody'); body.replaceChildren(...({ projects: panelProjects, plugins: panelPlugins, motion: panelMotion, subs: panelSubs, color: panelColor, audio: panelAudio, export: panelExport, speed: panelSpeed }[S.tab])());
}

function panelProjects() {
  const file = h('input', { type: 'file', accept: 'video/*,.mkv', class: 'hidden', onchange: () => file.files[0] && newProject(file.files[0]) });
  let query = '';
  let sortMode = 'recent';
  const cardsWrap = h('div', { class: 'project-grid', id: 'projectGrid' });
  const folderRail = h('div', { class: 'project-folder-list' });
  const heading = h('div', { class: 'projects-heading projects-heading-wide' },
    h('div', {},
      h('span', { class: 'auth-kicker' }, 'סביבת העבודה האישית'),
      h('h3', {}, 'הפרויקטים שלכם'),
      h('p', {}, 'שלום ' + (S.me && S.me.username ? S.me.username : '') + ' — כל הפרויקטים, הסרטונים והתיקיות במקום אחד.')),
    h('span', { class: 'project-count' }, S.projects.length + ' פרויקטים'));
  const search = h('input', {
    class: 'project-search', type: 'search', placeholder: 'חיפוש לפי שם פרויקט…',
    'aria-label': 'חיפוש פרויקטים',
    oninput: (e) => { query = e.target.value.trim().toLocaleLowerCase('he'); renderCards(); }
  });
  const sort = h('select', {
    class: 'project-sort', 'aria-label': 'מיון פרויקטים',
    onchange: (e) => { sortMode = e.target.value; renderCards(); }
  }, h('option', { value: 'recent' }, 'עודכנו לאחרונה'), h('option', { value: 'name' }, 'שם הפרויקט'));
  const currentFolderName = () => {
    if (S.activeFolder === 'all') return 'כל הפרויקטים';
    if (S.activeFolder === 'uncategorized') return 'ללא תיקייה';
    const folder = S.folders.find((x) => x.id === S.activeFolder);
    return folder ? folder.name : 'כל הפרויקטים';
  };
  function renderFolders() {
    const makeFolderButton = (id, name, count, icon) => h('button', {
      type: 'button',
      class: 'project-folder-item' + (S.activeFolder === id ? ' active' : ''),
      onclick: () => { S.activeFolder = id; renderLeft(); }
    }, h('span', { class: 'project-folder-icon' }, icon), h('span', { class: 'project-folder-name' }, name), h('span', { class: 'project-folder-count' }, String(count)));
    const owned = S.projects.filter((p) => !p.shared);
    folderRail.replaceChildren(
      h('div', { class: 'project-folder-title' }, 'התיקיות שלי'),
      makeFolderButton('all', 'כל הפרויקטים', S.projects.length, '▦'),
      makeFolderButton('uncategorized', 'ללא תיקייה', S.projects.filter((p) => p.shared || !p.folderId).length, '▧'),
      ...S.folders.map((folder) => makeFolderButton(folder.id, folder.name, owned.filter((p) => p.folderId === folder.id).length, '📁')),
      h('button', { type: 'button', class: 'project-folder-create', onclick: createProjectFolder }, '+ יצירת תיקייה')
    );
  }
  async function createProjectFolder() {
    const name = prompt('איך לקרוא לתיקייה החדשה?');
    if (!name || !name.trim()) return;
    try {
      const folder = await api('/api/project-folders', { method: 'POST', body: { name: name.trim() } });
      await loadFolders();
      S.activeFolder = folder.id;
      renderLeft();
    } catch (e) { alert(e.message || 'לא ניתן ליצור תיקייה'); }
  }
  async function manageProjectFolder(folder) {
    const choice = prompt('תיקייה: ' + folder.name + '\nהקלד שם חדש לשינוי שם, או מחק כדי למחוק את התיקייה (הפרויקטים יועברו ל"ללא תיקייה").');
    if (!choice) return;
    if (choice.trim().toLowerCase() === 'מחק') {
      if (!confirm('למחוק את התיקייה "' + folder.name + '"? הפרויקטים עצמם לא יימחקו.')) return;
      try {
        await api('/api/project-folders/' + folder.id, { method: 'DELETE' });
        if (S.activeFolder === folder.id) S.activeFolder = 'all';
        await Promise.all([loadFolders(), loadProjects()]);
        renderLeft();
      } catch (e) { alert(e.message || 'לא ניתן למחוק תיקייה'); }
      return;
    }
    try {
      await api('/api/project-folders/' + folder.id, { method: 'PATCH', body: { name: choice.trim() } });
      await loadFolders(); renderLeft();
    } catch (e) { alert(e.message || 'לא ניתן לשנות את שם התיקייה'); }
  }
  async function moveProjectToFolder(project, folderId) {
    try {
      await api('/api/projects/' + project.id, { method: 'PATCH', body: { folderId: folderId || null } });
      await loadProjects();
      renderLeft();
    } catch (e) { alert(e.message || 'לא ניתן להעביר את הפרויקט'); }
  }
  function renderCards() {
    const filtered = S.projects.filter((p) => {
      const matchesQuery = String(p.name || '').toLocaleLowerCase('he').includes(query);
      const matchesFolder = S.activeFolder === 'all' ||
        (S.activeFolder === 'uncategorized' ? (p.shared || !p.folderId) : (!p.shared && p.folderId === S.activeFolder));
      return matchesQuery && matchesFolder;
    });
    filtered.sort((a,b) => sortMode === 'name'
      ? String(a.name || '').localeCompare(String(b.name || ''), 'he')
      : (b.updated || 0) - (a.updated || 0));
    const cards = filtered.map((p) => {
      const folderSelect = h('select', {
        class: 'project-card-folder',
        disabled: !!p.shared,
        title: p.shared ? 'תיקיות של פרויקטים משותפים מנוהלות אצל בעל הפרויקט' : 'העברה לתיקייה',
        onclick: (e) => e.stopPropagation(),
        onchange: (e) => { e.stopPropagation(); moveProjectToFolder(p, e.target.value); }
      },
        h('option', { value: '', selected: !p.folderId }, 'ללא תיקייה'),
        ...S.folders.map((folder) => h('option', { value: folder.id, selected: p.folderId === folder.id }, folder.name)));
      return h('article', { class: 'project-card' + (S.project && S.project.id === p.id ? ' active' : ''), onclick: () => openProject(p.id) },
        h('div', { class: 'project-card-thumb' }, h('span', {}, p.hasOutput ? '✓' : '▶'), h('small', {}, fmt(p.meta.duration))),
        h('div', { class: 'project-card-info' },
          h('b', { class: 'project-card-name', dir: 'auto', title: p.name }, p.name || 'פרויקט ללא שם'),
          h('small', {}, (p.shared ? 'פרויקט משותף · מאת ' + (p.ownerName || 'יוצר') : 'הפרויקט שלכם') + (p.hasOutput ? ' · סרטון מוכן להורדה' : ' · אפשר להמשיך לערוך')),
          h('small', {}, p.collaboratorCount ? '👥 ' + p.collaboratorCount + ' משתתפים' : (p.updated ? 'עודכן ' + new Date(p.updated).toLocaleDateString('he-IL') : 'פרויקט שמור'))),
        ...(!p.shared ? [folderSelect] : []),
        h('button', { class: 'project-continue', onclick: (e) => { e.stopPropagation(); openProject(p.id); } }, 'המשך עריכה ←'),
        ...(p.hasOutput ? [h('a', { class: 'project-download-link', href: '/api/projects/' + p.id + '/output.mp4?download=1', onclick: (e) => e.stopPropagation() }, 'הורדת הסרטון ↓')] : []),
        ...(!p.shared ? [h('button', { class: 'project-share ghost', title: 'הוספת אנשים לפרויקט', onclick: (e) => { e.stopPropagation(); manageCollaborators(p); } }, '👥 שיתוף')] : []),
        ...(!p.shared ? [h('button', { class: 'project-delete ghost danger', title: 'מחק פרויקט', onclick: (e) => { e.stopPropagation(); delProject(p); } }, '✕')] : []));
    });
    const folderHeading = h('div', { class: 'project-content-heading' },
      h('div', {}, h('span', { class: 'auth-kicker' }, 'ספריית פרויקטים'), h('h4', {}, currentFolderName())),
      h('span', { class: 'project-count' }, filtered.length + ' פרויקטים'));
    cardsWrap.replaceChildren(folderHeading, ...(cards.length ? cards : [h('div', { class: 'project-empty' },
      h('span', {}, '▧'),
      h('b', {}, query ? 'לא נמצאו פרויקטים מתאימים' : S.activeFolder === 'all' ? 'עדיין אין כאן פרויקטים' : 'התיקייה עדיין ריקה'),
      h('p', {}, query ? 'נסה מילות חיפוש אחרות.' : 'העלה סרטון חדש או העבר לכאן פרויקטים קיימים.'))]));
  }
  renderFolders();
  renderCards();
  const invitationsPanel = S.invitations.length ? h('section', { class: 'project-invitations' },
    h('div', { class: 'project-invitations-heading' }, h('b', {}, 'הזמנות שמחכות לך'), h('span', { class: 'project-count' }, S.invitations.length + ' ממתינות')),
    ...S.invitations.map((inv) => h('article', { class: 'invitation-card' },
      h('div', {}, h('strong', {}, inv.projectName), h('small', {}, 'הוזמנת על ידי ' + inv.ownerName)),
      h('div', { class: 'invitation-actions' },
        h('button', { class: 'primary', onclick: async (e) => { e.stopPropagation(); await answerInvitation(inv, true); } }, 'אישור והצטרפות'),
        h('button', { class: 'ghost', onclick: async (e) => { e.stopPropagation(); await answerInvitation(inv, false); } }, 'דחייה'))))) : null;
  const folderActions = S.folders.find((x) => x.id === S.activeFolder);
  const folderTools = folderActions ? h('div', { class: 'project-folder-actions' },
    h('button', { class: 'ghost', onclick: () => manageProjectFolder(folderActions) }, '⚙ ניהול תיקייה')) : null;
  const projectToolbar = h('div', { class: 'project-library-toolbar' },
    h('div', { class: 'project-library-tools' }, search, sort),
    h('button', { class: 'primary project-new', onclick: () => file.click() }, '+ פרויקט חדש · העלאת סרטון'));
  const projectContent = h('div', { class: 'project-library-main' }, projectToolbar, folderActions ? folderTools : null,
    h('div', { id: 'upStatus', class: 'muted small' }), cardsWrap);
  const libraryLayout = h('div', { class: 'project-library-layout' }, projectContent, folderRail);
  return [heading, invitationsPanel, file, libraryLayout,
    h('p', { class: 'muted small' }, 'הפרויקטים נשמרים בחשבון שלך, והתיקיות זמינות גם ממחשבים אחרים.')];
}
async function answerInvitation(inv, accept) {
  const action = accept ? 'accept' : 'decline';
  try {
    await api('/api/projects/' + inv.projectId + '/invitations/' + action, { method: 'POST' });
    await Promise.all([loadInvitations(), loadProjects()]);
    renderLeft();
    if (accept) say('note', 'הצטרפת לפרויקט ' + inv.projectName + '. עכשיו אפשר לפתוח ולהמשיך לערוך אותו.');
  } catch (e) { alert(e.message || 'לא ניתן לעדכן את ההזמנה'); }
}
async function manageCollaborators(p) {
  try {
    const data = await api('/api/projects/' + p.id + '/collaborators');
    if (!data.owner) { alert('רק בעל הפרויקט יכול לנהל משתתפים.'); return; }
    const existing = data.collaborators.map((x) => x.username);
    const pending = (data.pending || []).map((x) => x.username);
    const action = prompt('משתתפים מאושרים: ' + (existing.length ? existing.join(', ') : 'אין') +
      '\nממתינים לאישור: ' + (pending.length ? pending.join(', ') : 'אין') +
      '\n\nלהזמנה חדשה הקלד שם משתמש. להסרה או ביטול הזמנה הקלד מינוס ואז שם משתמש.');
    if (!action || !action.trim()) return;
    const value = action.trim();
    if (value.startsWith('-')) {
      const username = value.slice(1).trim();
      if (!username) return;
      await api('/api/projects/' + p.id + '/collaborators/' + encodeURIComponent(username), { method: 'DELETE' });
      alert('הגישה הוסרה או שההזמנה בוטלה.');
    } else {
      await api('/api/projects/' + p.id + '/collaborators', { method: 'POST', body: { username: value } });
      alert('נשלחה הזמנה בתוך CLIPS STUDIO. המשתמש יקבל גישה רק אחרי שילחץ על אישור.');
    }
    await loadProjects(); renderLeft();
  } catch (e) { alert(e.message || 'לא ניתן לנהל את שיתוף הפרויקט כרגע'); }
}
function newProject(f) {
  const st = $('#upStatus'); const fd = new FormData(); fd.append('video', f); fd.append('name', f.name);
  if (S.activeFolder && S.activeFolder !== 'all' && S.activeFolder !== 'uncategorized') fd.append('folderId', S.activeFolder);
  if (S.activeFolder && S.activeFolder !== 'all' && S.activeFolder !== 'uncategorized') fd.append('folderId', S.activeFolder);
  const x = new XMLHttpRequest(); x.open('POST', '/api/projects'); x.upload.onprogress = (e) => { if (st) st.textContent = 'מעלה… ' + Math.round((e.loaded / e.total) * 100) + '%'; };
  x.onload = async () => { let j = {}; try { j = JSON.parse(x.responseText); } catch {} if (x.status === 200) { await loadProjects(); await openProject(j.id); } else if (st) st.textContent = j.error || 'ההעלאה נכשלה'; };
  x.onerror = () => { if (st) st.textContent = 'ההעלאה נכשלה'; }; if (st) st.textContent = 'מעלה…'; x.send(fd);
}
async function delProject(p) { if (!confirm('למחוק את "' + p.name + '"? אי אפשר לשחזר.')) return; await api('/api/projects/' + p.id, { method: 'DELETE' }); if (S.project && S.project.id === p.id) closeProject(); await loadProjects(); renderLeft(); }
function closeProject() { pause(); S.project = null; S.plan = null; S.layout = null; video.removeAttribute('src'); video.load(); renderAll(); }

async function openProject(id) {
  pause(); const p = await api('/api/projects/' + id); S.project = p; S.plan = p.plan; S.undo = []; S.sel = null; $('#undoBtn').disabled = true;
  video.src = `/api/projects/${id}/video`; await new Promise((r) => { video.onloadedmetadata = r; video.load(); });
  S.outT = 0; renderAll(); relayout(); S.tab = 'projects'; renderLeft(); if (matchMedia('(max-width:900px)').matches) setDock('chat');
}

function panelPlugins() {
  const icons = { 'motion-clips': '✦', 'subtitles-clips': 'CC' };
  const tiles = S.plugins.map((p) => {
    const icon = icons[p.id] || (p.name || 'P').slice(0, 1).toUpperCase();
    const action = async () => {
      try {
        await api(`/api/plugins/${p.id}/${p.installed ? 'uninstall' : 'install'}`, { method: 'POST' });
        await loadPlugins();
        S.tab = p.installed ? 'plugins' : (p.id === 'motion-clips' ? 'motion' : (p.id === 'subtitles-clips' ? 'subs' : 'plugins'));
        renderLeft(); renderChips();
        if (S.project) { S.project.plan = S.plan; relayout(); }
      } catch (e) { alert(e.message || 'לא ניתן לעדכן את הפלאגין כרגע'); }
    };
    return h('article', { class: 'plugin-tile' },
      h('div', { class: 'plugin-tile-top' },
        h('span', { class: 'plugin-tile-icon' }, icon),
        h('span', { class: 'plugin-tile-status' + (p.installed ? ' installed' : '') }, p.installed ? 'מותקן' : 'זמין')),
      h('h4', { title: p.name }, p.name),
      h('p', { class: 'plugin-tile-description', title: p.description }, p.description),
      h('div', { class: 'plugin-tile-tags' }, (p.features || []).slice(0, 2).map((f) => h('span', {}, f))),
      h('button', { class: 'plugin-tile-action' + (p.installed ? '' : ' primary'), onclick: action }, p.installed ? 'הסר פלאגין' : 'התקן פלאגין'));
  });
  return [
    h('div', { class: 'plugin-library-heading' },
      h('div', {}, h('strong', {}, 'ספריית פלאגינים'), h('span', {}, S.plugins.length + ' פלאגינים')),
      h('p', {}, 'בחר פלאגין כדי להוסיף כלים לסביבת העריכה שלך.')),
    h('div', { class: 'plugin-tile-grid' }, tiles.length ? tiles : [h('p', { class: 'muted small' }, 'אין כרגע פלאגינים זמינים.')])
  ];
}


/* Native editing controls: color, audio and export */
function panelColor() {
  if (!S.project || !S.plan) return [h('p',{class:'muted'},'פתח פרויקט כדי לכוון צבע.')];
  const range=(label,key,min,max,step,fmtv)=>h('label',{class:'field'},label+' · '+fmtv(S.plan.color[key]),
    h('input',{type:'range',min,max,step,value:S.plan.color[key],oninput:(e)=>{const v=+e.target.value; const out=e.target.parentElement; out.firstChild.textContent=label+' · '+fmtv(v); mutate(p=>p.color[key]=v);}}));
  return [h('div',{class:'card'},h('h4',{},'Color Studio'),h('p',{},'התאמות צבע בסיסיות לפרויקט.'),
    range('בהירות','brightness',-0.5,0.5,0.01,v=>v.toFixed(2)),
    range('ניגודיות','contrast',0.5,2,0.01,v=>v.toFixed(2)),
    range('רוויה','saturation',0,3,0.05,v=>v.toFixed(2)),
    h('button',{onclick:()=>mutate(p=>p.color={brightness:0,contrast:1,saturation:1})},'איפוס צבע'))];
}
function panelAudio() {
  if (!S.project || !S.plan) return [h('p',{class:'muted'},'פתח פרויקט כדי לכוון אודיו.')];
  return [h('div',{class:'card'},h('h4',{},'Audio Studio'),h('p',{},'שליטה בעוצמת האודיו של הסרטון.'),
    h('label',{class:'field'},'עוצמת קול · '+Math.round(S.plan.volume*100)+'%',
      h('input',{type:'range',min:0,max:3,step:0.05,value:S.plan.volume,oninput:(e)=>{const v=+e.target.value;e.target.parentElement.firstChild.textContent='עוצמת קול · '+Math.round(v*100)+'%';mutate(p=>p.volume=v);}})),
    h('label',{class:'row'},h('input',{type:'checkbox',style:'width:auto;flex:0',checked:S.plan.sound,onchange:(e)=>mutate(p=>p.sound=e.target.checked)}),'השמע אודיו בייצוא'),
    h('label',{class:'row'},h('input',{type:'checkbox',style:'width:auto;flex:0',checked:S.plan.normalizeAudio,onchange:(e)=>mutate(p=>p.normalizeAudio=e.target.checked)}),'נרמול עוצמת קול'))];
}
function panelExport() {
  if (!S.project) return [h('p',{class:'muted'},'פתח פרויקט כדי לייצא.')];
  return [h('div',{class:'card'},h('h4',{},'ייצוא וידאו'),h('p',{},'הייצוא הנוכחי מפיק MP4. הגדרות הרזולוציה והפורמט המתקדמות עדיין בפיתוח.'),
    h('button',{class:'primary',onclick:()=>$('#exportBtn').click()},'ייצא MP4'),
    h('div',{class:'pill ok'},'MP4 · ייצוא קיים'))];
}

/* Speed controls — global project playback and export speed */
const SPEED_PRESETS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4];
function speedLabel(value) {
  return Number(value).toFixed(2).replace(/\\.?0+$/, '') + '×';
}
function panelSpeed() {
  if (!S.project || !S.plan) {
    return [h('div', { class: 'card' },
      h('h4', {}, 'Speed Studio'),
      h('p', {}, 'פתח פרויקט כדי לבחור הילוך איטי או מהיר.'))];
  }
  const current = Math.min(4, Math.max(0.25, Number(S.plan.speed) || 1));
  const speedInput = h('input', {
    type: 'range', min: 0.25, max: 4, step: 0.05, value: current,
    'aria-label': 'מהירות הסרטון',
    oninput: (e) => {
      const value = Number(e.target.value);
      const label = $('#speedValue');
      if (label) label.textContent = speedLabel(value);
    },
    onchange: (e) => {
      const value = Math.min(4, Math.max(0.25, Number(e.target.value) || 1));
      mutate((p) => { p.speed = value; });
    }
  });
  return [
    h('div', { class: 'card speed-card' },
      h('h4', {}, 'Speed Studio'),
      h('p', {}, 'בחר מהירות לסרטון. השינוי חל כרגע על כל הפרויקט, גם בתצוגה המקדימה וגם בייצוא MP4.'),
      h('div', { class: 'speed-current' },
        h('span', { class: 'muted' }, 'מהירות נוכחית'),
        h('strong', { id: 'speedValue' }, speedLabel(current))),
      speedInput,
      h('div', { class: 'speed-groups' },
        h('div', { class: 'muted small' }, 'הילוך איטי'),
        h('div', { class: 'presets speed-grid' }, ...SPEED_PRESETS.filter(v => v < 1).map(value =>
          h('button', {
            class: 'speed-choice' + (Math.abs(current - value) < 0.001 ? ' active' : ''),
            onclick: () => mutate((p) => { p.speed = value; })
          }, speedLabel(value)))),
        h('div', { class: 'muted small' }, 'רגיל ומהיר'),
        h('div', { class: 'presets speed-grid' }, ...SPEED_PRESETS.filter(v => v >= 1).map(value =>
          h('button', {
            class: 'speed-choice' + (Math.abs(current - value) < 0.001 ? ' active' : ''),
            onclick: () => mutate((p) => { p.speed = value; })
          }, speedLabel(value))))),
      h('div', { class: 'speed-duration' },
        h('span', { class: 'muted' }, 'משך משוער לאחר שינוי המהירות'),
        h('strong', {}, fmt(S.layout ? S.layout.tl.outDuration : S.project.meta.duration))),
      h('button', {
        onclick: () => mutate((p) => { p.speed = 1; })
      }, 'איפוס למהירות רגילה · 1×')),
    h('p', { class: 'muted small' }, 'אפשר לבחור בין 0.25× (איטי מאוד) ל־4× (מהיר פי ארבעה). שינוי מהירות לקטע בודד יתווסף בהמשך.')
  ];
}

/* Motion Clips panel */
const PRESETS = [
  ['הירשם · יוטיוב', { type: 'button', kind: 'subscribe', platform: 'youtube' }], ['עקוב · טיקטוק', { type: 'button', kind: 'follow', platform: 'tiktok' }],
  ['לייק · יוטיוב', { type: 'button', kind: 'like', platform: 'youtube' }], ['עקוב · אינסטגרם', { type: 'button', kind: 'follow', platform: 'instagram' }],
  ['הצטרפו · וואטסאפ', { type: 'button', kind: 'join', platform: 'whatsapp' }], ['שמור · אינסטגרם', { type: 'button', kind: 'save', platform: 'instagram' }],
  ['טקסט מוקלד', { type: 'typed', text: 'כתבו כאן טקסט', duration: 4, pos: 'top' }], ['כותרת', { type: 'title', text: 'כותרת', duration: 3, pos: 'top' }],
  ['בום', { type: 'boom', text: 'בום!', duration: 1.6, pos: 'center' }], ['מעבר OBS', { type: 'transition', text: '', duration: 1.6, pos: 'center', color: '#7c3aed' }],
];
function addClip(pre) {
  if (!S.project) return; const id = Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, '0')).join('');
  const c = { id, duration: 3, pos: 'bottom', platform: 'generic', kind: 'follow', text: '', color: '', ...pre, start: S.layout.tl.outToSrc(S.outT) };
  mutate((p) => p.overlays.push(c)); S.sel = id; renderLeft(); renderTimeline();
}
function panelMotion() {
  const sel = S.plan && S.plan.overlays.find((o) => o.id === S.sel);
  const out = [h('div', { class: 'card motion-drag-help' }, h('b', {}, 'הזזה ושינוי גודל על המסך'), h('p', { class: 'muted small' }, 'עצור את הסרטון בזמן שהאלמנט מופיע. לחץ עליו ישירות בחלון התצוגה: תופיע מסגרת כחולה. גרור את מרכז האלמנט כדי להזיז אותו, או גרור אחת מארבע הפינות כדי לשנות את הגודל. השינויים נשמרים בפרויקט ונכללים בייצוא MP4.')),
    h('div', { class: 'muted small' }, S.project ? 'מוסיף בנקודת ההשמעה הנוכחית:' : 'פתח פרויקט כדי להוסיף אנימציות.'),
    h('div', { class: 'presets' }, PRESETS.map(([n, pre]) => h('button', { disabled: !S.project, onclick: () => addClip(pre) }, n)))];
  out.push(h('div', { class: 'muted small' }, 'ספריית Motion Clips (' + S.catalog.fx.length + ')'),
    h('div', { class: 'presets' }, S.catalog.fx.map((f) => h('button', { disabled: !S.project, onclick: () => addClip({ type: 'fx', fx: f.id, duration: f.duration, params: {}, pos: 'center' }) }, f.name_he || f.name))));
  const AC = S.catalog.actions;
  out.push(h('div', { class: 'muted small' }, 'אנימציות פעולה (' + Object.values(AC.M).reduce((n, a) => n + a.filter((x) => x !== 'combo').length, 0) + ')'),
    h('div', { class: 'presets' }, Object.keys(AC.P).map((k) => h('button', { class: S.actPlat === k ? 'primary' : '', onclick: () => { S.actPlat = k; renderLeft(); } }, AC.P[k].n))),
    h('div', { class: 'presets' }, (AC.M[S.actPlat] || []).filter((a) => a !== 'combo').map((a) => h('button', { disabled: !S.project, onclick: () => addClip({ type: 'action', plat: S.actPlat, action: a, duration: 3.5, params: {}, pos: 'center' }) }, AC.A[a][0]))));
  if (sel) {
    const ch = (k, fn) => (e) => mutate((p) => { const o = p.overlays.find((x) => x.id === sel.id); if (o) o[k] = fn ? fn(e.target.value) : e.target.value; });
    const logoFile = h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', class: 'hidden', onchange: async () => {
      const file = logoFile.files && logoFile.files[0]; if (!file) return;
      try {
        const fd = new FormData(); fd.append('logo', file, file.name);
        const result = await api(`/api/projects/${S.project.id}/assets/logo`, { method: 'POST', body: fd });
        mutate((p) => { const o = p.overlays.find((x) => x.id === sel.id); if (o) { o.logoAsset = result.assetId; o.logoPosition = o.logoPosition || 'top-right'; o.logoScale = o.logoScale || 0.18; } });
        renderLeft(); draw(); say('note', 'הלוגו נוסף לאנימציה ונשמר בפרויקט.');
      } catch (e) { say('note', e.message || 'העלאת הלוגו נכשלה'); }
      logoFile.value = '';
    }});
    out.push(h('div', { class: 'card motion-logo-card' },
      h('h4', {}, 'לוגו אישי לאנימציה'),
      h('p', { class: 'muted small' }, 'העלה PNG שקוף, JPG או WebP. הלוגו יופיע בתצוגה המקדימה ובייצוא.'),
      h('button', { disabled: !S.project, class: 'primary', onclick: () => logoFile.click() }, sel.logoAsset ? 'החלף לוגו' : 'העלה לוגו'),
      logoFile,
      sel.logoAsset ? h('div', { class: 'motion-logo-current' }, '✓ לוגו נוסף לאנימציה') : null,
      h('p', { class: 'muted small motion-logo-hint' }, 'לחץ על הלוגו בחלון התצוגה וגרור אותו לכל מקום. גרור אחת מארבע הפינות כדי לשנות את גודלו.'),
      h('label', { class: 'field' }, 'מיקום התחלתי',
        h('select', { value: sel.logoPosition || 'top-right', onchange: (e) => mutate((p) => { const o = p.overlays.find((x) => x.id === sel.id); if (o) { o.logoPosition = e.target.value; o.logoX = null; o.logoY = null; } }) },
          [['top-right','ימין למעלה'],['top-left','שמאל למעלה'],['bottom-right','ימין למטה'],['bottom-left','שמאל למטה'],['center','במרכז']].map(([v,n]) => h('option', { value: v, selected: (sel.logoPosition || 'top-right') === v }, n)))),
      h('label', { class: 'field' }, 'גודל הלוגו',
        h('input', { type: 'range', min: 0.08, max: 0.4, step: 0.01, value: sel.logoScale || 0.18, oninput: (e) => { const label = $('#motionLogoSize'); if (label) label.textContent = Math.round(Number(e.target.value) * 100) + '%'; }, onchange: ch('logoScale', Number) })),
      h('span', { id: 'motionLogoSize', class: 'muted small' }, Math.round((sel.logoScale || 0.18) * 100) + '% מגודל אזור האנימציה'),
      sel.logoAsset ? h('div', { class: 'row' },
        h('button', { class: 'ghost', onclick: () => { mutate((p) => { const o = p.overlays.find((x) => x.id === sel.id); if (o) { o.logoX = null; o.logoY = null; o.logoPosition = 'top-right'; } }); draw(); } }, 'איפוס מיקום'),
        h('button', { class: 'ghost danger', onclick: () => { mutate((p) => { const o = p.overlays.find((x) => x.id === sel.id); if (o) { delete o.logoAsset; o.logoX = null; o.logoY = null; } }); renderLeft(); draw(); } }, 'הסר לוגו')) : null,
      h('button', { disabled: !S.project, onclick: () => downloadGreenScreen(sel.id) }, 'הורדת האנימציה על מסך ירוק')));
    out.push(h('div', { class: 'card' }, h('h4', {}, 'מאפייני האנימציה'),
      sel.type === 'button' ? h('label', { class: 'field' }, 'סוג', h('select', { onchange: ch('kind') }, Object.entries(M.KINDS).map(([k, v]) => h('option', { value: k, selected: sel.kind === k }, v.label)))) : null,
      sel.type === 'button' ? h('label', { class: 'field' }, 'פלטפורמה', h('select', { onchange: ch('platform') }, Object.keys(M.PLATFORM_COLORS).map((k) => h('option', { value: k, selected: sel.platform === k }, k)))) : null,
      h('label', { class: 'field' }, 'טקסט (ריק = ברירת מחדל)', h('input', { value: sel.text || '', maxlength: 80, dir: 'auto', onchange: ch('text') })),
      h('div', { class: 'row' }, h('label', { class: 'field' }, 'משך (שניות)', h('input', { type: 'number', min: 0.8, max: 12, step: 0.1, value: sel.duration, onchange: ch('duration', Number) })),
        h('label', { class: 'field' }, 'מיקום', h('select', { onchange: ch('pos') }, [['top', 'למעלה'], ['center', 'אמצע'], ['bottom', 'למטה']].map(([v, n]) => h('option', { value: v, selected: sel.pos === v }, n))))),
      h('label', { class: 'field' }, 'צבע', h('input', { type: 'color', value: sel.color || '#7c3aed', onchange: ch('color') })),
      ...extraFields(sel),
      h('button', { class: 'danger', onclick: delSel }, 'מחק אנימציה')));
  } else {
    out.push(h('div', { class: 'card' }, h('p', { class: 'muted small' }, S.project ? 'בחר אנימציה בציר הזמן כדי להוסיף לה לוגו או להוריד אותה על רקע ירוק.' : 'פתח פרויקט כדי לערוך אנימציות.')));
  }
  return out;
}
async function downloadGreenScreen(overlayId) {
  if (!S.project) return;
  try {
    say('note', 'מכין קובץ אנימציה על מסך ירוק…');
    const url = `/api/projects/${S.project.id}/overlays/${overlayId}/greenscreen.mp4`;
    const response = await fetch(url, { credentials: 'same-origin' });
    if (!response.ok) {
      let message = 'יצירת קובץ המסך הירוק נכשלה';
      try { const data = await response.json(); message = data.error || message; } catch {}
      throw new Error(message);
    }
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = objectUrl; a.download = 'motion-clips-green-screen.mp4';
    document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(objectUrl);
    say('note', 'הקובץ מוכן להורדה.');
  } catch (e) { say('note', e.message || 'ההורדה נכשלה'); }
}
function extraFields(sel) {
  const setP = (k) => (e) => mutate((p) => { const o = p.overlays.find((x) => x.id === sel.id); if (o) { o.params = { ...(o.params || {}), [k]: e.target.value }; } });
  if (sel.type === 'fx') { const f = S.catalog.fx.find((x) => x.id === sel.fx); if (!f) return []; return Object.entries(f.defaults).filter(([, v]) => typeof v === 'string').map(([k, v]) => h('label', { class: 'field' }, k, h('input', { type: /^#[0-9a-f]{6}$/i.test(v) ? 'color' : 'text', value: (sel.params && sel.params[k]) || v, dir: 'auto', maxlength: 60, onchange: setP(k) }))); }
  if (sel.type === 'action') return [['name', 'שם (ערוץ/משתמש)'], ['l1', 'כיתוב 1'], ['l2', 'כיתוב 2']].map(([k, n]) => h('label', { class: 'field' }, n, h('input', { value: (sel.params && sel.params[k]) || '', dir: 'auto', maxlength: 60, onchange: setP(k) })));
  return [];
}
function delSel() { if (!S.sel) return; mutate((p) => { p.overlays = p.overlays.filter((o) => o.id !== S.sel); }); S.sel = null; renderLeft(); }

/* Subtitles panel */
function panelSubs() {
  const sub = S.plan && S.plan.subtitles; if (!sub) return [h('p', { class: 'muted' }, 'פתח פרויקט כדי לערוך כתוביות.')];
  const set = (k, fn) => (e) => mutate((p) => { p.subtitles[k] = fn ? fn(e.target) : e.target.value; });
  const srt = h('input', { type: 'file', accept: '.srt', class: 'hidden', onchange: async () => { const t = await srt.files[0].text(); try { const r = await api(`/api/projects/${S.project.id}/srt`, { method: 'POST', body: { srt: t } }); snapshot(); setPlan(r.plan); persistNow(); renderLeft(); } catch (e) { say('note', e.message); } } });
  const caps = S.plan.captions;
  return [h('label', { class: 'row' }, h('input', { type: 'checkbox', checked: sub.enabled, style: 'width:auto;flex:0', onchange: set('enabled', (t) => t.checked) }), 'כתוביות פעילות'),
    h('div', { class: 'row' }, h('button', { class: 'primary', disabled: !S.project, onclick: transcribeNow }, 'תמלל אוטומטית'), h('button', { disabled: !S.project, onclick: () => srt.click() }, 'ייבוא SRT'), srt),
    S.me.stt ? null : h('p', { class: 'muted small' }, 'בשרת הזה אין עדיין מפתח תמלול (ELEVENLABS_API_KEY או OPENAI_API_KEY). אפשר לייבא SRT.'),
    h('div', { class: 'card' },
      h('label', { class: 'field' }, 'סגנון', h('select', { onchange: set('style') }, [['karaoke', 'קראוקי (מילה במילה)'], ['classic', 'קלאסי (רקע שחור)'], ['outline', 'קווי מתאר']].map(([v, n]) => h('option', { value: v, selected: sub.style === v }, n)))),
      h('div', { class: 'row' }, h('label', { class: 'field' }, 'צבע הדגשה', h('input', { type: 'color', value: sub.color, onchange: set('color') })), h('label', { class: 'field' }, 'מיקום', h('select', { onchange: set('pos') }, [['top', 'למעלה'], ['center', 'אמצע'], ['bottom', 'למטה']].map(([v, n]) => h('option', { value: v, selected: sub.pos === v }, n))))),
      h('label', { class: 'field' }, 'גודל', h('input', { type: 'range', min: 0.6, max: 1.8, step: 0.05, value: sub.size, onchange: set('size', (t) => +t.value) }))),
    h('div', { class: 'muted small' }, caps.length ? `${caps.length} שורות. לחיצה על שורה מקפיצה אליה:` : 'אין כתוביות עדיין.'),
    ...caps.slice(0, 250).map((c, i) => h('div', { class: 'row' }, h('button', { class: 'ghost', style: 'padding:2px 6px', onclick: () => seekSrc(c.start) }, fmt(c.start)),
      h('input', { value: c.text, dir: 'auto', onchange: (e) => mutate((p) => { p.captions[i].text = e.target.value; delete p.captions[i].words; }) })))];
}
function persistNow() {
  clearTimeout(saveT);
  if (!S.project) return;
  const projectId = S.project.id;
  api(`/api/projects/${projectId}/plan`, { method: 'PUT', body: { plan: S.plan, expectedUpdated: S.project.updated } })
    .then((r) => { if (S.project && S.project.id === projectId && r.updated) S.project.updated = r.updated; })
    .catch((e) => say('note', e.message || 'השמירה נכשלה'));
}
async function transcribeNow() {
  say('note', 'מתמלל…'); try { const r = await api(`/api/projects/${S.project.id}/transcribe`, { method: 'POST' }); snapshot(); setPlan(r.plan); say('note', `נוצרו ${r.plan.captions.length} שורות כתוביות`); renderLeft(); } catch (e) { say('note', e.message); }
}

/* ---------------- monitor / playback ---------------- */
function sizeScreen() {
  if (!S.layout) return; const box = $('#monitor').getBoundingClientRect(); const aw = box.width - 24, ah = box.height - 24; const r = S.layout.W / S.layout.H;
  let w = Math.min(aw, ah * r), hh = w / r; if (w < 10) return;
  screen.style.width = w + 'px'; screen.style.height = hh + 'px';
  const d = Math.min(2, window.devicePixelRatio || 1); ovl.width = Math.round(w * d); ovl.height = Math.round(hh * d);
}
window.addEventListener('resize', () => { sizeScreen(); draw(); renderTimeline(); });

const painters = new Map(); const logoImages = new Map(); let fxR = null;
let activeLogoDrag = null;
let activeOverlayDrag = null;
function logoCanvasPoint(e) {
  const r = ovl.getBoundingClientRect();
  if (!r.width || !r.height || !S.layout) return null;
  return { x: (e.clientX - r.left) * S.layout.W / r.width, y: (e.clientY - r.top) * S.layout.H / r.height };
}
function releaseCanvasPointer(e) {
  try { if (e && ovl.hasPointerCapture(e.pointerId)) ovl.releasePointerCapture(e.pointerId); } catch {}
}
function finishLogoDrag(e) {
  if (!activeLogoDrag) return;
  activeLogoDrag = null;
  releaseCanvasPointer(e);
  ovl.style.cursor = 'grab';
  persistNow();
  if (S.tab === 'motion') renderLeft();
  say('note', 'מיקום וגודל הלוגו נשמרו בפרויקט.');
  draw();
}
function finishOverlayDrag(e) {
  if (!activeOverlayDrag) return;
  activeOverlayDrag = null;
  releaseCanvasPointer(e);
  ovl.style.cursor = 'move';
  persistNow();
  if (S.tab === 'motion') renderLeft();
  say('note', 'המיקום והגודל של האלמנט נשמרו בפרויקט.');
  draw();
}
function visibleOverlayClips() {
  if (!S.layout) return [];
  // Select drawable objects, not full-frame FX layers or transitions.
  return S.layout.clips.filter((c) => c.type !== 'fx' && c.type !== 'transition' && S.outT >= c.o0 && S.outT <= c.o1);
}
function overlayCorners(box) {
  return [
    ['nw', box.x, box.y], ['ne', box.x + box.w, box.y],
    ['sw', box.x, box.y + box.h], ['se', box.x + box.w, box.y + box.h]
  ];
}
ovl.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !S.plan || !S.layout || S.playing) return;
  const point = logoCanvasPoint(e);
  if (!point) return;
  const cssScale = S.layout.W / Math.max(1, ovl.getBoundingClientRect().width);
  const handleRadius = 12 * cssScale;
  let logoHit = null;
  // Logos have their own independent position and size controls.
  for (const clip of [...S.layout.clips].reverse()) {
    if (!clip.logoAsset || S.outT < clip.o0 || S.outT > clip.o1) continue;
    const image = logoForClip(clip);
    if (!image) continue;
    const rect = M.logoRect({ w: S.layout.W, h: S.layout.H }, clip, image);
    if (!rect) continue;
    const x = point.x, y = point.y;
    const handle = overlayCorners(rect).find(([, hx, hy]) => Math.hypot(x - hx, y - hy) <= handleRadius);
    const inside = x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
    if (handle || inside) { logoHit = { clip, rect, x, y, handle: handle && handle[0] }; break; }
  }
  if (logoHit) {
    e.preventDefault();
    pause();
    S.sel = logoHit.clip.id;
    if (S.tab === 'motion') renderLeft();
    renderTimeline();
    snapshot();
    const centerX = logoHit.rect.x + logoHit.rect.w / 2, centerY = logoHit.rect.y + logoHit.rect.h / 2;
    const startDistance = Math.max(1, Math.hypot(logoHit.x - centerX, logoHit.y - centerY));
    activeLogoDrag = {
      id: logoHit.clip.id, pointerId: e.pointerId,
      mode: logoHit.handle ? 'resize' : 'move',
      offsetX: logoHit.x - logoHit.rect.x, offsetY: logoHit.y - logoHit.rect.y,
      centerX, centerY, startDistance,
      initialScale: Number(logoHit.clip.logoScale) || 0.18
    };
    try { ovl.setPointerCapture(e.pointerId); } catch {}
    ovl.style.cursor = logoHit.handle ? 'nwse-resize' : 'grabbing';
    draw();
    return;
  }

  // Select, move and resize normal Motion Clips elements directly on the preview.
  let overlayHit = null;
  for (const clip of [...visibleOverlayClips()].reverse()) {
    const box = clip.box, x = point.x, y = point.y;
    const handle = overlayCorners(box).find(([, hx, hy]) => Math.hypot(x - hx, y - hy) <= handleRadius);
    const inside = x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
    if (handle || inside) { overlayHit = { clip, box, x, y, handle: handle && handle[0] }; break; }
  }
  if (!overlayHit) return;
  e.preventDefault();
  pause();
  S.sel = overlayHit.clip.id;
  if (S.tab === 'motion') renderLeft();
  renderTimeline();
  snapshot();
  const centerX = overlayHit.box.x + overlayHit.box.w / 2;
  const centerY = overlayHit.box.y + overlayHit.box.h / 2;
  activeOverlayDrag = {
    id: overlayHit.clip.id, pointerId: e.pointerId,
    mode: overlayHit.handle ? 'resize' : 'move',
    startX: overlayHit.x, startY: overlayHit.y,
    centerX, centerY,
    startDistance: Math.max(1, Math.hypot(overlayHit.x - centerX, overlayHit.y - centerY)),
    initialScale: Number(overlayHit.clip.transformScale) || 1,
    W: S.layout.W, H: S.layout.H
  };
  try { ovl.setPointerCapture(e.pointerId); } catch {}
  ovl.style.cursor = overlayHit.handle ? 'nwse-resize' : 'grabbing';
  draw();
});
ovl.addEventListener('pointermove', (e) => {
  if (!S.layout || !S.plan) return;
  const point = logoCanvasPoint(e);
  if (!point) return;

  if (activeLogoDrag) {
    const layoutClip = S.layout.clips.find((x) => x.id === activeLogoDrag.id);
    const planClip = S.plan.overlays.find((x) => x.id === activeLogoDrag.id);
    if (!layoutClip || !planClip) return;
    const image = logoForClip(layoutClip);
    if (!image) return;
    const localX = point.x, localY = point.y;
    if (activeLogoDrag.mode === 'resize') {
      const distance = Math.max(1, Math.hypot(localX - activeLogoDrag.centerX, localY - activeLogoDrag.centerY));
      const scale = M.clamp(activeLogoDrag.initialScale * distance / activeLogoDrag.startDistance, 0.08, 0.4);
      planClip.logoScale = layoutClip.logoScale = scale;
      const resized = M.logoRect({ w: S.layout.W, h: S.layout.H }, layoutClip, image);
      if (resized) {
        const nx = resized.travelX > 0 ? M.clamp((activeLogoDrag.centerX - resized.w / 2 - resized.pad) / resized.travelX, 0, 1) : 0;
        const ny = resized.travelY > 0 ? M.clamp((activeLogoDrag.centerY - resized.h / 2 - resized.pad) / resized.travelY, 0, 1) : 0;
        planClip.logoX = layoutClip.logoX = nx;
        planClip.logoY = layoutClip.logoY = ny;
      }
    } else {
      const rect = M.logoRect({ w: layoutClip.box.w, h: layoutClip.box.h }, layoutClip, image);
      if (!rect) return;
      const topX = localX - activeLogoDrag.offsetX, topY = localY - activeLogoDrag.offsetY;
      const nx = rect.travelX > 0 ? M.clamp((topX - rect.pad) / rect.travelX, 0, 1) : 0;
      const ny = rect.travelY > 0 ? M.clamp((topY - rect.pad) / rect.travelY, 0, 1) : 0;
      planClip.logoX = layoutClip.logoX = nx;
      planClip.logoY = layoutClip.logoY = ny;
    }
    draw();
    return;
  }

  if (activeOverlayDrag) {
    const layoutClip = S.layout.clips.find((x) => x.id === activeOverlayDrag.id);
    const planClip = S.plan.overlays.find((x) => x.id === activeOverlayDrag.id);
    if (!layoutClip || !planClip) return;
    if (activeOverlayDrag.mode === 'resize') {
      const distance = Math.max(1, Math.hypot(point.x - activeOverlayDrag.centerX, point.y - activeOverlayDrag.centerY));
      planClip.transformScale = M.clamp(activeOverlayDrag.initialScale * distance / activeOverlayDrag.startDistance, 0.15, 2.5);
    } else {
      const centerX = activeOverlayDrag.centerX + point.x - activeOverlayDrag.startX;
      const centerY = activeOverlayDrag.centerY + point.y - activeOverlayDrag.startY;
      planClip.transformX = M.clamp(centerX / activeOverlayDrag.W, 0, 1);
      planClip.transformY = M.clamp(centerY / activeOverlayDrag.H, 0, 1);
    }
    layoutClip.box = M.clipBox(planClip, activeOverlayDrag.W, activeOverlayDrag.H);
    draw();
  }
});
ovl.addEventListener('pointerup', finishLogoDrag);
ovl.addEventListener('pointerup', finishOverlayDrag);
ovl.addEventListener('pointercancel', finishLogoDrag);
ovl.addEventListener('pointercancel', finishOverlayDrag);
function logoForClip(c) {
  if (!c.logoAsset || !S.project) return null;
  const key = S.project.id + ':' + c.logoAsset;
  if (!logoImages.has(key)) {
    const img = new Image();
    logoImages.set(key, img);
    img.onload = () => draw();
    img.onerror = () => { logoImages.delete(key); console.warn('Motion logo could not be loaded'); };
    img.src = `/api/projects/${S.project.id}/assets/${c.logoAsset}`;
  }
  const image = logoImages.get(key);
  return image && image.complete && image.naturalWidth ? image : null;
}
async function makeClientPainter(c) {
  const k = ovl.width / S.layout.W;
  if (c.type === 'fx') {
    const w = Math.max(2, Math.round(c.box.w * k)), hh = Math.max(2, Math.round(c.box.h * k)); const off = document.createElement('canvas'); off.width = w; off.height = hh; const o = off.getContext('2d');
    fxR = fxR || (await import('/fx/runtime.js')); const mod = (await import('/fx/templates/' + c.fx + '.js')).default;
    const inst = await mod.create({ ctx: o, W: w, H: hh, u: Math.min(w, hh) / 1080, D: c.duration, params: { ...mod.defaults, ...(c.params || {}) }, transparent: true }, fxR);
    return { draw(ctx, t) { o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.clearRect(0, 0, w, hh); o.save(); inst.draw(t); o.restore(); ctx.drawImage(off, 0, 0, c.box.w, c.box.h); } };
  }
  const off = document.createElement('canvas'); off.width = off.height = 720; const o = off.getContext('2d'); const pr = c.params || {};
  const vals = { font: 'Heebo', name: pr.name || 'BAGEL', l1: pr.l1 || '', l2: pr.l2 || '', cm: pr.cm || '' }; const Lb = window.ActionsLib(o, (id) => vals[id] || '');
  return { draw(ctx, t) { o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, 720, 720); Lb.draw(c.plat, c.action, t, { color: c.color || '', name: vals.name }); ctx.drawImage(off, 0, 0, c.box.w, c.box.h); } };
}
function painterFor(c) {
  const key = c.id + '|' + JSON.stringify([c.fx, c.plat, c.action, c.params, c.duration, c.color]) + '|' + ovl.width;
  if (!painters.has(key)) { painters.set(key, null); makeClientPainter(c).then((p) => { painters.set(key, p); draw(); }).catch((e) => console.warn('painter', e)); }
  return painters.get(key);
}
function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ovl.width, ovl.height);
  if (!S.layout) { ovl.classList.remove('logo-drag-enabled'); return; }
  const L = S.layout, k = ovl.width / L.W, t = S.outT; ctx.setTransform(k, 0, 0, k, 0, 0);
  for (const c of L.clips) {
    const lib = c.type === 'fx' || c.type === 'action'; const pb = lib ? painterFor(c) : null;
    if (t >= c.o0 && t <= c.o1) {
      ctx.save(); ctx.translate(c.box.x, c.box.y); ctx.beginPath(); ctx.rect(0, 0, c.box.w, c.box.h); ctx.clip();
      if (lib) { if (pb) pb.draw(ctx, t - c.o0); } else M.drawClip(ctx, c.box, c, t - c.o0);
      ctx.restore();
    }
  }
  // Brand logos live on the full video canvas, so they can be placed anywhere in the frame.
  for (const c of L.clips) {
    if (!c.logoAsset || t < c.o0 || t > c.o1) continue;
    const logo = logoForClip(c);
    if (!logo) continue;
    M.drawLogo(ctx, { x: 0, y: 0, w: L.W, h: L.H }, c, logo);
    if (c.id === S.sel) {
      const r = M.logoRect({ w: L.W, h: L.H }, c, logo);
      if (r) {
        const cssScale = L.W / Math.max(1, ovl.getBoundingClientRect().width);
        const handle = 12 * cssScale, half = handle / 2;
        ctx.save();
        ctx.strokeStyle = '#70d7ff'; ctx.lineWidth = 1.5 / cssScale; ctx.setLineDash([6 / cssScale, 4 / cssScale]);
        ctx.strokeRect(r.x - 3 / cssScale, r.y - 3 / cssScale, r.w + 6 / cssScale, r.h + 6 / cssScale);
        ctx.setLineDash([]);
        [[r.x,r.y],[r.x+r.w,r.y],[r.x,r.y+r.h],[r.x+r.w,r.y+r.h]].forEach(([hx,hy]) => {
          ctx.fillStyle = '#f4fbff'; ctx.strokeStyle = '#1889c9'; ctx.lineWidth = 1 / cssScale;
          ctx.fillRect(hx-half,hy-half,handle,handle); ctx.strokeRect(hx-half,hy-half,handle,handle);
        });
        ctx.restore();
      }
    }
  }
  const st = L.states.find((s) => t >= s.o0 && t < s.o1);
  if (st) { ctx.save(); ctx.translate(L.capBox.x, L.capBox.y); M.drawCaption(ctx, L.capBox, st, S.plan.subtitles, t); ctx.restore(); }
  const selected = L.clips.find((c) => c.id === S.sel && t >= c.o0 && t <= c.o1 && c.type !== 'fx' && c.type !== 'transition');
  if (selected) {
    const b = selected.box, cssScale = L.W / Math.max(1, ovl.getBoundingClientRect().width);
    const handle = 14 * cssScale, half = handle / 2;
    ctx.save();
    ctx.strokeStyle = '#65c7ff'; ctx.lineWidth = 2 / cssScale; ctx.setLineDash([7 / cssScale, 4 / cssScale]);
    ctx.strokeRect(b.x, b.y, b.w, b.h);
    ctx.setLineDash([]);
    overlayCorners(b).forEach(([, hx, hy]) => {
      ctx.fillStyle = '#f4fbff'; ctx.strokeStyle = '#087fc2'; ctx.lineWidth = 1.5 / cssScale;
      ctx.fillRect(hx - half, hy - half, handle, handle); ctx.strokeRect(hx - half, hy - half, handle, handle);
    });
    ctx.restore();
  }
  const hasVisibleLogo = L.clips.some((c) => c.logoAsset && S.outT >= c.o0 && S.outT <= c.o1 && !!logoForClip(c));
  const hasDraggableOverlay = visibleOverlayClips().length > 0;
  ovl.classList.toggle('logo-drag-enabled', hasVisibleLogo);
  ovl.classList.toggle('overlay-drag-enabled', hasDraggableOverlay);
  if (!activeLogoDrag && !activeOverlayDrag) ovl.style.cursor = hasVisibleLogo ? 'grab' : hasDraggableOverlay ? 'move' : 'default';
}
function updateClock() {
  const L = S.layout; if (!L) return; S.outT = Math.min(L.tl.outDuration, L.tl.srcToOut(video.currentTime));
  $('#tc').textContent = fmt(S.outT); $('#scrub').value = Math.round((S.outT / L.tl.outDuration) * 1000);
  const ph = $('#playhead'); if (ph) ph.style.left = S.outT * ppsNow() + 'px';
}
function tick() {
  if (!S.layout) return;
  if (S.playing) {
    const segs = S.layout.tl.segs, t = video.currentTime; const i = segs.findIndex((g) => t >= g.s - 0.03 && t < g.e);
    if (i < 0) { const nx = segs.find((g) => g.s > t); if (nx) video.currentTime = nx.s; else endPlay(); }
    else if (t >= segs[i].e - 0.05) { if (segs[i + 1]) video.currentTime = segs[i + 1].s; else endPlay(); }
    else if (video.ended) endPlay();
  }
  updateClock(); draw(); if (S.playing) requestAnimationFrame(tick);
}
function endPlay() { pause(); video.currentTime = S.layout.tl.segs[S.layout.tl.segs.length - 1].e; S.outT = S.layout.tl.outDuration; $('#scrub').value = 1000; }
function play() { if (!S.layout) return; if (S.outT >= S.layout.tl.outDuration - 0.05) seekOut(0); S.playing = true; video.playbackRate = S.layout.tl.speed; video.play().catch(() => { S.playing = false; }); $('#playBtn').textContent = '❚❚'; requestAnimationFrame(tick); }
function pause() { S.playing = false; video.pause(); $('#playBtn').textContent = '▶'; }
function seekOut(t) { if (!S.layout) return; const o = Math.max(0, Math.min(S.layout.tl.outDuration, t)); video.currentTime = S.layout.tl.outToSrc(o); S.outT = o; updateClock(); draw(); }
function seekSrc(t) { if (!S.layout) return; seekOut(S.layout.tl.srcToOut(t)); }
video.addEventListener('seeked', () => { if (!S.playing) { updateClock(); draw(); } });
$('#playBtn').onclick = () => (S.playing ? pause() : play());
$('#scrub').oninput = (e) => { pause(); seekOut((e.target.value / 1000) * S.layout.tl.outDuration); };
document.addEventListener('keydown', (e) => {
  const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);
  if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !typing) { e.preventDefault(); undo(); }
  if (typing || !S.project) return;
  if (e.code === 'Space') { e.preventDefault(); S.playing ? pause() : play(); }
  if (e.key === 'Delete' || e.key === 'Backspace') delSel();
  if (e.key === 'ArrowLeft') seekOut(S.outT - 1 / 30); if (e.key === 'ArrowRight') seekOut(S.outT + 1 / 30);
});

/* ---------------- timeline ---------------- */
const HEADS = [['V3', 'כתוביות'], ['V2', 'Motion'], ['V1', 'וידאו'], ['A1', 'אודיו']];
function ppsNow() { if (!S.layout) return 50; const w = Math.max(300, $('#tlScroll').clientWidth - 40); const fit = w / Math.max(1, S.layout.tl.outDuration); return Math.min(fit * S.zoom, 14000 / Math.max(1, S.layout.tl.outDuration)); }
$('#zoom').oninput = (e) => { S.zoom = +e.target.value; renderTimeline(); };
$('#tlHeads').replaceChildren(...HEADS.map(([a, b], i) => h('div', { class: i === 3 ? 'a' : '' }, a + ' · ' + b)));
const TIMELINE_TOOLS = [
  { id:'select', icon:'↖', label:'בחירה', hint:'בחירת קטעים וגרירה שלהם בציר הזמן' },
  { id:'track-select', icon:'⇢', label:'בחירת מסלול', hint:'כלי בחירת מסלול — בתהליך פיתוח' },
  { id:'ripple', icon:'↔', label:'הזזה רציפה', hint:'כלי הזזה רציפה — בתהליך פיתוח' },
  { id:'razor', icon:'✂', label:'חיתוך', hint:'כלי חיתוך — בתהליך פיתוח' },
  { id:'slip', icon:'⇥', label:'החלקה', hint:'כלי החלקה — בתהליך פיתוח' },
  { id:'pen', icon:'⌁', label:'עט ואנימציה', hint:'כלי נקודות ואנימציה — בתהליך פיתוח' },
  { id:'rectangle', icon:'▢', label:'צורה', hint:'יצירת צורות — בתהליך פיתוח' },
  { id:'hand', icon:'✋', label:'ניווט', hint:'ניווט בציר הזמן' },
  { id:'text', icon:'T', label:'טקסט', hint:'הוספת כותרת — בתהליך פיתוח' }
];
function setTimelineTool(id) {
  S.timelineTool = id;
  const rail = $('#timelineTools'); if (!rail) return;
  rail.querySelectorAll('button').forEach((b) => {
    const active = b.dataset.tool === id;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
}
function renderTimelineTools() {
  const rail = $('#timelineTools'); if (!rail) return;
  rail.replaceChildren(...TIMELINE_TOOLS.map((tool) => h('button', {
    type:'button', class:'timeline-tool' + (S.timelineTool === tool.id ? ' active' : ''),
    'data-tool':tool.id, title:tool.hint, 'aria-label':tool.label, 'aria-pressed':String(S.timelineTool === tool.id),
    onclick:() => { setTimelineTool(tool.id); if (tool.id === 'select') say('note','כלי בחירה פעיל. אפשר לבחור קטעים ולגרור אותם בציר הזמן.'); else if (tool.id === 'hand') say('note','כלי ניווט פעיל. אפשר לגלול בציר הזמן.'); else say('note',tool.hint); }
  }, h('span',{class:'timeline-tool-icon','aria-hidden':'true'},tool.icon), h('span',{class:'timeline-tool-label'},tool.label))));
}
function renderTimeline() {
  const inner = $('#tlInner'); if (!S.layout) { inner.replaceChildren(); return; }
  const L = S.layout, pps = ppsNow(), W = Math.ceil(L.tl.outDuration * pps) + 20; inner.style.width = W + 'px';
  const ruler = h('div', { class: 'ruler' }); const step = [0.5, 1, 2, 5, 10, 15, 30, 60, 120].find((s) => s * pps >= 70) || 300;
  for (let t = 0; t <= L.tl.outDuration + 0.01; t += step) ruler.append(h('i', { style: `left:${t * pps}px` }, fmt(t).replace(/\.0$/, '')));
  const onRuler = (e) => { const r = ruler.getBoundingClientRect(); pause(); seekOut((e.clientX - r.left) / pps); };
  ruler.onpointerdown = (e) => { onRuler(e); const mv = (ev) => onRuler(ev); const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); };
  // V3
  const seen = new Set(); const v3 = h('div', { class: 'track' });
  for (const s of L.states) { if (seen.has(s.chunk)) continue; seen.add(s.chunk); const a = L.tl.srcToOut(s.chunk.start), b = L.tl.srcToOut(s.chunk.end); v3.append(h('div', { class: 'blk v3', dir: 'auto', style: `left:${a * pps}px;width:${Math.max(4, (b - a) * pps)}px` }, s.chunk.text)); }
  // V2
  const v2 = h('div', { class: 'track' });
  for (const c of L.clips) { const el = h('div', { class: 'blk v2' + (S.sel === c.id ? ' sel' : ''), style: `left:${c.o0 * pps}px;width:${Math.max(10, (c.o1 - c.o0) * pps)}px`, title: 'גרור להזזה' }, labelOf(c), h('span', { class: 'h' })); dragClip(el, c, pps); v2.append(el); }
  // V1
  const v1 = h('div', { class: 'track' }); const sw = (S.project.meta.duration / L.tl.speed) * pps;
  for (const g of L.tl.segs) v1.append(h('div', { class: 'blk v1', style: `left:${g.o * pps}px;width:${((g.e - g.s) / L.tl.speed) * pps}px;` + (S.project.meta.strip ? `background-image:url(/api/projects/${S.project.id}/strip.jpg);background-size:${sw}px 100%;background-position:${-(g.s / L.tl.speed) * pps}px 0` : '') }));
  // A1
  const a1 = h('div', { class: 'track a' }); const cv = h('canvas'); cv.width = Math.min(W, 16000); cv.height = 56; a1.append(cv); drawWave(cv, pps);
  inner.replaceChildren(ruler, v3, v2, v1, a1, h('div', { class: 'playhead', id: 'playhead', style: `left:${S.outT * pps}px` }));
}
function labelOf(c) {
  if (c.type === 'fx') { const f = S.catalog.fx.find((x) => x.id === c.fx); return '✦ ' + (f ? f.name_he || f.name : c.fx); }
  if (c.type === 'action') { const a = S.catalog.actions.A[c.action]; return '★ ' + (a ? a[0] : c.action); } const k = c.type === 'button' ? (c.text || (M.KINDS[c.kind] || {}).label || '') : c.text || ''; return ({ button: '▣ ', typed: '⌨ ', title: 'T ', boom: '✸ ', transition: '▤ ' }[c.type] || '') + k; }
function dragClip(el, c, pps) {
  el.onpointerdown = (e) => {
    e.preventDefault(); S.sel = c.id; $('#tlInner').querySelectorAll('.v2').forEach((x) => x.classList.toggle('sel', x === el)); if (S.tab === 'motion') renderLeft();
    const resize = e.target.classList.contains('h'); const x0 = e.clientX, o0 = c.o0, d0 = c.o1 - c.o0; let moved = false;
    const mv = (ev) => { moved = true; const dx = (ev.clientX - x0) / pps; if (resize) el.style.width = Math.max(10, Math.max(0.8, d0 + dx) * pps) + 'px'; else el.style.left = Math.max(0, o0 + dx) * pps + 'px'; el._dx = dx; };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (!moved) { if (S.tab === 'motion') renderLeft(); return; } const dx = el._dx || 0;
      mutate((p) => { const o = p.overlays.find((x) => x.id === c.id); if (!o) return; if (resize) o.duration = Math.min(12, Math.max(0.8, d0 + dx)); else o.start = S.layout.tl.outToSrc(Math.max(0, o0 + dx)); }); if (S.tab === 'motion') renderLeft(); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };
}
function drawWave(cv, pps) {
  const g = cv.getContext('2d'), pk = S.project.meta.peaks || [], L = S.layout, D = S.project.meta.duration; g.clearRect(0, 0, cv.width, cv.height);
  if (!pk.length) { g.fillStyle = '#6b6b78'; g.font = '12px sans-serif'; g.fillText('אין אודיו', 8, 30); return; }
  g.fillStyle = '#3fbf94'; const sc = cv.width / (L.tl.outDuration * pps);
  for (let x = 0; x < cv.width; x++) { const ot = x / sc / pps; const st = L.tl.outToSrc(ot); const i = Math.min(pk.length - 1, Math.floor((st / D) * pk.length)); const v = Math.max(1, pk[i] * 26); g.fillRect(x, 28 - v, 1, v * 2); }
}

/* ---------------- chat ---------------- */
function say(who, text) { const c = $('#chat'); c.append(h('div', { class: 'msg ' + who, dir: 'auto' }, text)); c.scrollTop = c.scrollHeight; }
function renderChips() {
  const ex = ['תהפוך ל-9:16', 'תחתוך שקטים']; if (installed('subtitles-clips')) ex.push('תוסיף כתוביות'); if (installed('motion-clips')) ex.push('תוסיף כפתור הירשם', 'תוסיף בום באמצע');
  $('#chips').replaceChildren(...ex.map((t) => h('button', { type: 'button', onclick: () => { $('#prompt').value = t; $('#prompt').focus(); } }, t)));
}
$('#promptForm').onsubmit = async (e) => {
  e.preventDefault(); const pr = $('#prompt').value.trim(); if (!pr || !S.project || S.busy) return;
  S.busy = true; $('#sendBtn').disabled = true; say('me', pr); $('#prompt').value = ''; const wait = h('div', { class: 'msg note' }, 'Claude חושב…'); $('#chat').append(wait);
  try {
    const r = await api(`/api/projects/${S.project.id}/plan`, { method: 'POST', body: { prompt: pr, plan: S.plan, expectedUpdated: S.project.updated } });
    wait.remove(); if (r.updated) S.project.updated = r.updated; snapshot(); setPlan(r.plan); say('ai', r.reply || 'בוצע'); (r.notes || []).forEach((n) => say('note', n)); renderLeft(); seekOut(S.outT);
  } catch (er) { wait.remove(); say('note', er.message); }
  S.busy = false; $('#sendBtn').disabled = false;
};
$('#prompt').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#promptForm').requestSubmit(); } });

/* ---------------- export ---------------- */
$('#exportBtn').onclick = async () => {
  if (!S.project) return; pause(); const card = $('#modalCard'); $('#modal').classList.remove('hidden');
  const bar = h('i'); card.replaceChildren(h('h3', { style: 'margin:0' }, 'מייצא את הסרטון…'), h('div', { class: 'bar' }, bar), h('div', { class: 'muted small', id: 'expMsg' }, 'זה יכול לקחת כמה דקות, אפשר להשאיר את החלון פתוח.'));
  try {
    const { job } = await api(`/api/projects/${S.project.id}/render`, { method: 'POST', body: { plan: S.plan } });
    for (;;) { await new Promise((r) => setTimeout(r, 1000)); const j = await api(`/api/projects/${S.project.id}/jobs/${job}`); bar.style.width = j.pct + '%'; if (j.status === 'error') throw new Error(j.error); if (j.status === 'done') break; }
    const url = `/api/projects/${S.project.id}/output.mp4`;
    card.replaceChildren(h('h3', { style: 'margin:0' }, 'הסרטון מוכן'), h('video', { src: url + '?t=' + Date.now(), controls: true, playsinline: true }),
      h('div', { class: 'row' }, h('a', { href: url + '?download=1', style: 'text-decoration:none;flex:1' }, h('button', { class: 'primary', style: 'width:100%' }, 'הורד MP4')), h('button', { onclick: closeModal }, 'סגור')));
  } catch (e) { card.replaceChildren(h('h3', { style: 'margin:0' }, 'הייצוא נכשל'), h('p', { class: 'err' }, e.message), h('button', { onclick: closeModal }, 'סגור')); }
};
function closeModal() { $('#modal').classList.add('hidden'); $('#modalCard').replaceChildren(); }

/* ---------------- misc ---------------- */
function renderAll() {
  const on = !!S.project; $('#projName').textContent = on ? S.project.name : 'אין פרויקט פתוח';
  for (const id of ['#playBtn', '#scrub', '#exportBtn', '#prompt', '#sendBtn']) $(id).disabled = !on;
  $('#emptyMsg').classList.toggle('hidden', on); if (!on) { renderTimeline(); ctx.clearRect(0, 0, ovl.width, ovl.height); screen.style.width = '320px'; screen.style.height = '200px'; }
  renderLeft();
}
document.querySelectorAll('#mnav button').forEach((b) => b.onclick = () => setDock(b.dataset.m));
function setDock(m) { document.body.dataset.m = m; document.querySelectorAll('#mnav button').forEach((x) => x.classList.toggle('on', x.dataset.m === m)); if (m === 'tl') requestAnimationFrame(() => { renderTimeline(); updateClock(); }); if (m === 'tools') renderLeft(); requestAnimationFrame(() => { sizeScreen(); draw(); }); }
setDock('chat'); window.addEventListener('orientationchange', () => setTimeout(() => { sizeScreen(); draw(); renderTimeline(); }, 300));
setMode(false); boot();
})();
