/* =====================================================================
   مِداد — نظام إدارة مكتب محاماة يعمل على جهاز المستخدم وحده
   البيانات في IndexedDB داخل المتصفح. لا سيرفر، لا حساب، لا إرسال لأي بيانات.
   ===================================================================== */
'use strict';

/* ============================ 1) أدوات عامة ============================ */
const AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const AR_DAYS = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const pad2 = n => String(n).padStart(2, '0');
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(36).slice(2, 9));
const toISO = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
const todayISO = () => toISO(new Date());
function parseISO(s) { const p = String(s || '').split('-').map(Number); return new Date(p[0], (p[1] || 1) - 1, p[2] || 1); }
function addDays(iso, n) { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d); }
function diffDays(a, b) { return Math.round((parseISO(a) - parseISO(b)) / 86400000); }
function fmtDate(iso) { if (!iso) return '—'; const d = parseISO(iso); return d.getDate() + ' ' + AR_MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
function fmtDateDay(iso) { if (!iso) return '—'; return fmtDate(iso) + ' — ' + AR_DAYS[parseISO(iso).getDay()]; }
function money(n) { return (Number(n) || 0).toLocaleString('en-US'); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function toast(msg) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2600);
}
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  scale: '<path d="M12 3v18"/><path d="M5 21h14"/><path d="M12 6 5 9l3.5 5a3.5 3.5 0 0 1-7 0z"/><path d="M12 6l7 3-3.5 5a3.5 3.5 0 0 0 7 0z"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 3 15H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 10 4.6V4a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 21 11h.1a2 2 0 1 1 0 4z"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  print: '<path d="M6 9V3h12v6"/><path d="M6 18H4a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6z"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 15h10l1-15"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  download: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 21h16"/>',
  upload: '<path d="M12 21V9"/><path d="M7 14l5-5 5 5"/><path d="M4 3h16"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M8 3v4"/><path d="M16 3v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  next: '<path d="M9 6l6 6-6 6"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.6v.2"/>',
  users: '<circle cx="9" cy="8" r="3.4"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M17 5.2a3.4 3.4 0 0 1 0 6.6"/><path d="M18 20a6.5 6.5 0 0 0-3-5.5"/>',
  task: '<path d="M9 6h11"/><path d="M9 12h11"/><path d="M9 18h11"/><path d="M4 6l1.2 1.2L7.5 4.8"/><path d="M4 12l1.2 1.2L7.5 10.8"/><path d="M4 18l1.2 1.2L7.5 16.8"/>',
  doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
  cash: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 12h.01"/><path d="M18 12h.01"/>',
  stamp: '<path d="M9 3h6v5a3 3 0 0 1-6 0z"/><path d="M7 21h10"/><path d="M6 17h12v4H6z"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1-2-2z"/><path d="M8 7h8"/><path d="M8 11h8"/>',
  chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>'
};
function icon(name, cls) {
  return '<svg class="' + (cls || 'ico') + '" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
}

/* ============================ 2) التخزين ============================ */
const DB_NAME = 'medad-office';
const DB_VER = 3;
const STORES = { clients:'id', cases:'id', sessions:'id', tasks:'id', documents:'id', fees:'id', payments:'id', powers:'id', deadlines:'id', templates:'id', reports:'id', meta:'key' };
let _db = null;
function openDB() {
  return new Promise((res, rej) => {
    const req = indexedDB.open(DB_NAME, DB_VER);
    req.onupgradeneeded = () => {
      const db = req.result;
      Object.keys(STORES).forEach(name => {
        if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: STORES[name] });
      });
    };
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}
function idbReq(r) { return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
function store(name, mode) { return _db.transaction(name, mode).objectStore(name); }
const dbAll = name => idbReq(store(name, 'readonly').getAll());
const dbPut = (name, obj) => idbReq(store(name, 'readwrite').put(obj));
const dbDel = (name, key) => idbReq(store(name, 'readwrite').delete(key));
const dbClear = name => idbReq(store(name, 'readwrite').clear());

const S = { clients: [], cases: [], sessions: [], tasks: [], documents: [], fees: [], payments: [], powers: [], deadlines: [], templates: [], reports: [], meta: {} };

/* ============================ 3) الإعدادات ============================ */
const SEED_HOLIDAYS = [
  { date: '2026-01-07', name: 'عيد الميلاد المجيد' }, { date: '2026-01-25', name: 'ثورة 25 يناير' },
  { date: '2026-04-25', name: 'عيد تحرير سيناء' }, { date: '2026-05-01', name: 'عيد العمال' },
  { date: '2026-06-30', name: 'ثورة 30 يونيو' }, { date: '2026-07-23', name: 'ثورة 23 يوليو' },
  { date: '2026-10-06', name: 'عيد القوات المسلحة' },
  { date: '2027-01-07', name: 'عيد الميلاد المجيد' }, { date: '2027-01-25', name: 'ثورة 25 يناير' },
  { date: '2027-04-25', name: 'عيد تحرير سيناء' }, { date: '2027-05-01', name: 'عيد العمال' },
  { date: '2027-06-30', name: 'ثورة 30 يونيو' }, { date: '2027-07-23', name: 'ثورة 23 يوليو' },
  { date: '2027-10-06', name: 'عيد القوات المسلحة' }
];
const DEFAULT_SETTINGS = { officeName: 'قانون لأعمال المحاماة والاستشارات القانونية', weekend: [5], holidays: SEED_HOLIDAYS, createdAt: todayISO() };
function settings() { return Object.assign({}, DEFAULT_SETTINGS, S.meta.settings || {}); }
async function saveSettings(patch) {
  const next = Object.assign(settings(), patch || {});
  S.meta.settings = next;
  await dbPut('meta', { key: 'settings', value: next });
  return next;
}

/* ============================ 4) الموديولات ============================ */
const MODULES = [];

/* ============================ 5) التوجيه والواجهة ============================ */
function navItems() { return MODULES.filter(m => !m.hidden); }
function renderShell() {
  const items = navItems();
  const hash = location.hash || '#/dashboard';
  const active = items.find(i => hash.indexOf('#/' + i.path) === 0);
  $('#sidenav').innerHTML = items.map(i =>
    '<a href="#/' + i.path + '" class="' + (active && active.path === i.path ? 'active' : '') + '">' + icon(i.icon) + '<span>' + esc(i.title) + '</span></a>').join('');
  $('#tabbar').innerHTML = items.slice(0, 5).map(i =>
    '<a href="#/' + i.path + '" class="' + (active && active.path === i.path ? 'active' : '') + '">' + icon(i.icon) + '<span>' + esc(i.title) + '</span></a>').join('');
}
function route() {
  const hash = location.hash || '#/dashboard';
  const parts = hash.replace(/^#\//, '').split('/');
  const path = parts[0] || 'dashboard';
  renderShell();
  const view = $('#view');
  view.innerHTML = '';
  if (path === 'print') { renderPrint(parts); return; }
  if (path === 'printcase') { renderCasePrint(view, parts); return; }
  if (path === 'printtpl') { renderTemplatePrint(view, parts); return; }
  const mod = MODULES.find(m => m.path === path) || MODULES[0];
  document.title = (mod ? mod.title : 'مِداد') + ' — مِداد';
  try { mod.render(view, parts.slice(1)); }
  catch (e) { view.innerHTML = '<div class="card"><h2>حدث خطأ في العرض</h2><p class="muted">' + esc(e.message) + '</p></div>'; console.error(e); }
  const si = $('#searchInput'); if (si) si.value = '';
  window.scrollTo({ top: 0 });
}

/* ============================ 6) نافذة منبثقة ============================ */
function modal(opts) {
  const root = $('#modalRoot');
  const back = document.createElement('div');
  back.className = 'modal-back';
  back.innerHTML =
    '<div class="modal" role="dialog" aria-modal="true" aria-label="' + esc(opts.title || '') + '">' +
      '<header><h3>' + esc(opts.title || '') + '</h3><button type="button" data-close aria-label="إغلاق">✕</button></header>' +
      '<div class="body">' + (opts.body || '') + '</div>' +
      '<footer>' + (opts.onOk ? '<button class="btn gold" type="button" data-ok>' + esc(opts.okText || 'حفظ') + '</button>' : '') +
        '<button class="btn out" type="button" data-close>' + esc(opts.cancelText || 'إلغاء') + '</button></footer></div>';
  root.appendChild(back);
  const close = () => { back.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  back.addEventListener('click', e => {
    if (e.target === back || e.target.closest('[data-close]')) close();
    if (e.target.closest('[data-ok]')) {
      const body = $('.body', back);
      if (opts.onOk(body, close) !== false) close();
    }
  });
  const first = back.querySelector('input,select,textarea');
  if (first) setTimeout(() => first.focus(), 60);
  return { el: back, close };
}
function confirmDialog(text, onYes, okText) {
  modal({ title: 'تأكيد', body: '<p>' + esc(text) + '</p>', okText: okText || 'تأكيد', onOk: () => { onYes(); } });
}
function field(o) {
  const id = 'f_' + o.id;
  let control = '';
  if (o.type === 'textarea') control = '<textarea id="' + id + '" name="' + o.id + '" ' + (o.placeholder ? 'placeholder="' + esc(o.placeholder) + '"' : '') + '>' + esc(o.value || '') + '</textarea>';
  else if (o.type === 'select') control = '<select id="' + id + '" name="' + o.id + '">' + (o.options || []).map(op => '<option value="' + esc(op.value) + '"' + (String(op.value) === String(o.value == null ? '' : o.value) ? ' selected' : '') + '>' + esc(op.label) + '</option>').join('') + '</select>';
  else control = '<input id="' + id + '" name="' + o.id + '" type="' + (o.type || 'text') + '" value="' + esc(o.value == null ? '' : o.value) + '"' + (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') + (o.min ? ' min="' + esc(o.min) + '"' : '') + '>';
  return '<div class="field ' + (o.full ? 'full' : '') + '"><label for="' + id + '">' + esc(o.label) + '</label>' + control + (o.hint ? '<div class="hint">' + esc(o.hint) + '</div>' : '') + '</div>';
}
function formValues(root) {
  const out = {};
  $$('[name]', root).forEach(el => { out[el.name] = el.type === 'checkbox' ? el.checked : el.value.trim(); });
  return out;
}

/* ============================ 7) مساعدات البيانات ============================ */
const byId = (arr, id) => arr.find(x => x.id === id) || null;
const caseById = id => byId(S.cases, id);
const clientById = id => byId(S.clients, id);
function caseTitle(c) {
  if (!c) return '—';
  const bits = [];
  if (c.caseNo) bits.push('قضية ' + c.caseNo + (c.year ? ' لسنة ' + c.year : ''));
  const cl = c.clientId ? clientById(c.clientId) : null;
  const name = cl ? cl.name : (c.client || '');
  if (name) bits.push(name);
  return bits.join(' — ') || 'قضية بدون رقم';
}
function clientName(id) { const c = clientById(id); return c ? c.name : '—'; }
function caseSessions(caseId) { return S.sessions.filter(s => s.caseId === caseId).sort((a, b) => String(a.date).localeCompare(String(b.date))); }
function casePayments(caseId) { return S.payments.filter(p => p.caseId === caseId).sort((a, b) => String(a.date).localeCompare(String(b.date))); }
function feeOf(caseId) { return S.fees.find(f => f.caseId === caseId) || null; }
function paidOf(caseId) { return casePayments(caseId).reduce((n, p) => n + (Number(p.amount) || 0), 0); }
function feesOf(caseId) {
  const f = feeOf(caseId); const agreed = f ? Number(f.agreed) || 0 : 0;
  const paid = paidOf(caseId);
  return { agreed, paid, due: Math.max(agreed - paid, 0) };
}
function nextSessionOf(caseId) {
  const t = todayISO();
  return caseSessions(caseId).filter(s => diffDays(s.date, t) >= 0 && s.status !== 'canceled')[0] || null;
}
function eventMap() {
  const map = {};
  const push = (date, kind, title, id) => {
    if (!date) return;
    (map[date] = map[date] || []).push({ kind, title, id });
  };
  S.sessions.forEach(s => push(s.date, 'session', (caseById(s.caseId) ? caseTitle(caseById(s.caseId)) : 'جلسة') + (s.purpose ? ' — ' + s.purpose : ''), s.id));
  S.tasks.filter(t => !t.done).forEach(t => push(t.dueDate, 'task', t.title, t.id));
  S.deadlines.forEach(d => push(d.dueDate, 'deadline', d.label || 'موعد طعن', d.id));
  S.powers.forEach(p => push(p.expiry, 'power', 'انتهاء توكيل ' + (p.number || ''), p.id));
  return map;
}

/* ============================ 8) لوحة التحكم ============================ */
function renderDashboard(root) {
  const t = todayISO();
  const todaySessions = S.sessions.filter(s => s.date === t);
  const week = S.sessions.filter(s => { const d = diffDays(s.date, t); return d >= 0 && d <= 7; });
  const upcomingDl = S.deadlines.filter(d => diffDays(d.dueDate, t) >= 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const nearDl = upcomingDl.filter(d => diffDays(d.dueDate, t) <= 30);
  const openTasks = S.tasks.filter(x => !x.done);
  const overdueTasks = openTasks.filter(x => x.dueDate && diffDays(x.dueDate, t) < 0);
  const totalDue = S.cases.reduce((n, c) => n + feesOf(c.id).due, 0);
  const soon = openTasks.filter(x => x.dueDate).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 5);

  root.innerHTML =
    '<div class="sectionhead"><div><h1>لوحة التحكم</h1><p class="muted" style="margin:0">' + fmtDateDay(t) + '</p></div>' +
      '<button class="btn gold" id="quickCalc">' + icon('scale') + ' حاسبة موعد</button></div>' +
    '<div class="grid k4">' +
      '<div class="kpi' + (todaySessions.length ? ' alert' : '') + '"><b>' + todaySessions.length + '</b><span>جلسات النهاردة</span></div>' +
      '<div class="kpi"><b>' + week.length + '</b><span>جلسات الأسبوع</span></div>' +
      '<div class="kpi' + (overdueTasks.length ? ' warn' : '') + '"><b>' + openTasks.length + '</b><span>مهام مفتوحة</span></div>' +
      '<div class="kpi"><b>' + money(totalDue) + '</b><span>أتعاب متأخرة (ج.م)</span></div>' +
    '</div>' +
    '<div class="grid k4" style="margin-top:12px">' +
      '<div class="kpi' + (nearDl.length ? ' alert' : '') + '"><b>' + nearDl.length + '</b><span>مواعيد طعن خلال 30 يوم</span></div>' +
      '<div class="kpi"><b>' + S.cases.length + '</b><span>قضايا</span></div>' +
      '<div class="kpi"><b>' + S.clients.length + '</b><span>موكلين</span></div>' +
      '<div class="kpi"><b>' + S.documents.length + '</b><span>مستندات</span></div>' +
    '</div>' +
    '<div class="sectionhead"><h2>جلسات النهاردة</h2><a href="#/calendar" class="linklike">التقويم</a></div>' +
    (todaySessions.length ? '<div class="list">' + todaySessions.map(s => {
      const c = caseById(s.caseId);
      return '<a class="row" href="#/cases/' + (c ? c.id : '') + '"><div class="grow"><span class="t">' + esc(c ? caseTitle(c) : 'جلسة') + '</span>' +
        '<span class="s">' + esc([s.time, s.court, s.purpose].filter(Boolean).join(' · ')) + '</span></div><span class="badge gold">' + esc(s.time || '—') + '</span></a>';
    }).join('') + '</div>' : '<div class="empty">مفيش جلسات النهاردة.</div>') +
    '<div class="sectionhead"><h2>أقرب مواعيد الطعن</h2><a href="#/deadlines" class="linklike">كل المواعيد</a></div>' +
    (upcomingDl.length ? '<div class="list">' + upcomingDl.slice(0, 4).map(d => {
      const st = deadlineState(d.dueDate);
      return '<a class="row" href="#/deadlines"><div class="side"><b>' + parseISO(d.dueDate).getDate() + '</b>' + AR_MONTHS[parseISO(d.dueDate).getMonth()] + '</div>' +
        '<div class="grow"><span class="t">' + esc(d.label || '') + '</span><span class="s">' + AR_DAYS[parseISO(d.dueDate).getDay()] + '</span></div>' +
        '<span class="badge ' + st.cls + '">' + esc(st.label) + '</span></a>';
    }).join('') + '</div>' : '<div class="empty">مفيش مواعيد قادمة مسجلة.</div>') +
    '<div class="sectionhead"><h2>مهام مستحقة</h2><a href="#/tasks" class="linklike">كل المهام</a></div>' +
    (soon.length ? '<div class="list">' + soon.map(x => {
      const d = x.dueDate ? diffDays(x.dueDate, t) : null;
      const lbl = d == null ? 'بدون تاريخ' : d < 0 ? 'مستحقة منذ ' + Math.abs(d) + ' يوم' : d === 0 ? 'اليوم' : 'بعد ' + d + ' يوم';
      const cls = d != null && d < 0 ? 'bad' : d != null && d <= 2 ? 'warn' : '';
      return '<div class="row"><div class="grow"><span class="t">' + esc(x.title) + '</span><span class="s">' + esc(x.caseId && caseById(x.caseId) ? caseTitle(caseById(x.caseId)) : '') + '</span></div>' +
        '<span class="badge ' + cls + '">' + lbl + '</span></div>';
    }).join('') + '</div>' : '<div class="empty">مفيش مهام مفتوحة.</div>') +
    '<div class="notice blue" style="margin-top:16px"><b>بياناتك على جهازك.</b> كل ما تكتبه هنا محفوظ في متصفح هذا الجهاز فقط، ولا يُرسل إلى أي سيرفر. اعمل نسخة احتياطية من «الإعدادات» بانتظام.</div>';
  $('#quickCalc', root).addEventListener('click', () => { location.hash = '#/deadlines'; });
}

/* ============================ 9) التقويم ============================ */
let CAL_MONTH = null;
function renderCalendar(root) {
  const t = todayISO();
  if (!CAL_MONTH) CAL_MONTH = t.slice(0, 7);
  const [y, m] = CAL_MONTH.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const daysInMonth = new Date(y, m, 0).getDate();
  const startPad = first.getDay();
  const map = eventMap();
  let cells = '';
  for (let i = 0; i < startPad; i++) cells += '<div class="cal-cell empty-cell"></div>';
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = y + '-' + pad2(m) + '-' + pad2(d);
    const evs = map[iso] || [];
    const isToday = iso === t;
    cells += '<div class="cal-cell' + (isToday ? ' today' : '') + (evs.length ? ' has' : '') + '" data-day="' + iso + '">' +
      '<span class="d">' + d + '</span>' +
      '<span class="dots">' + evs.slice(0, 3).map(e => '<i class="dot ' + e.kind + '"></i>').join('') + (evs.length > 3 ? '<i class="more">+' + (evs.length - 3) + '</i>' : '') + '</span></div>';
  }
  const todayEvents = map[t] || [];
  root.innerHTML =
    '<div class="sectionhead"><div><h1>التقويم</h1><p class="muted" style="margin:0">جلسات ومواعيد ومهام في مكان واحد.</p></div>' +
      '<a class="btn gold" href="#/sessions">' + icon('plus') + ' جلسة جديدة</a></div>' +
    '<div class="card"><div class="cal-head"><button class="btn out sm" id="calPrev">' + icon('back') + '</button>' +
      '<h3 style="margin:0">' + AR_MONTHS[m - 1] + ' ' + y + '</h3>' +
      '<button class="btn out sm" id="calNext">' + icon('back', 'ico flip') + '</button></div>' +
      '<div class="cal-grid cal-dow">' + AR_DAYS.map(d => '<div>' + d + '</div>').join('') + '</div>' +
      '<div class="cal-grid" id="calGrid">' + cells + '</div>' +
      '<div class="cal-legend"><span><i class="dot session"></i> جلسة</span><span><i class="dot task"></i> مهمة</span><span><i class="dot deadline"></i> موعد طعن</span><span><i class="dot power"></i> توكيل</span></div></div>' +
    '<div id="dayEvents"></div>';

  const showDay = iso => {
    const evs = map[iso] || [];
    $('#dayEvents', root).innerHTML = '<div class="sectionhead"><h2>' + fmtDateDay(iso) + '</h2></div>' +
      (evs.length ? '<div class="list">' + evs.map(e => '<div class="row"><div class="grow"><span class="t">' + esc(e.title) + '</span>' +
        '<span class="s">' + ({ session: 'جلسة', task: 'مهمة', deadline: 'موعد طعن', power: 'توكيل' })[e.kind] + '</span></div></div>').join('') + '</div>'
        : '<div class="empty">لا توجد أحداث في هذا اليوم.</div>');
  };
  showDay(t);
  $$('#calGrid .cal-cell[data-day]', root).forEach(c => c.addEventListener('click', () => showDay(c.dataset.day)));
  $('#calPrev', root).addEventListener('click', () => { CAL_MONTH = (m === 1 ? (y - 1) + '-12' : y + '-' + pad2(m - 1)); renderCalendar(root); });
  $('#calNext', root).addEventListener('click', () => { CAL_MONTH = (m === 12 ? (y + 1) + '-01' : y + '-' + pad2(m + 1)); renderCalendar(root); });
}

/* ============================ 10) المواعيد القانونية ============================ */
const RULES = [
  {
    id: 'civil-appeal', group: 'مدني وتجاري',
    title: 'استئناف حكم مدني أو تجاري — حضوري', days: 40,
    article: 'المادة 227 من قانون المرافعات المدنية والتجارية 13/1968',
    basis: 'judgment', basisLabel: 'تاريخ صدور الحكم',
    note: 'ميعاد الاستئناف أربعون يومًا ما لم ينص القانون على غير ذلك (م. 227). ويبدأ من تاريخ صدور الحكم (م. 213)، ولا يُحسب يوم الصدور (م. 15).',
    extendHolidays: true
  },
  {
    id: 'civil-appeal-absent', group: 'مدني وتجاري',
    title: 'استئناف حكم مدني أو تجاري — غيابي', days: 40,
    article: 'المادة 227 مع المادة 213 من قانون المرافعات المدنية والتجارية 13/1968',
    basis: 'notice', basisLabel: 'تاريخ إعلان الحكم',
    note: 'يبدأ الميعاد من تاريخ إعلان الحكم إلى المحكوم عليه إذا تخلف عن الحضور في جميع الجلسات ولم يقدم مذكرة بدفاعه (م. 213). والإعلان يكون لشخص المحكوم عليه أو في موطنه الأصلي.',
    extendHolidays: true
  },
  {
    id: 'urgent-appeal', group: 'مدني وتجاري',
    title: 'استئناف في المواد المستعجلة', days: 15,
    article: 'المادة 227 (الفقرة الثانية) من قانون المرافعات المدنية والتجارية 13/1968',
    basis: 'judgment', basisLabel: 'تاريخ صدور الحكم',
    note: 'ويكون الميعاد خمسة عشر يومًا في المواد المستعجلة أيا كانت المحكمة التي أصدرت الحكم (م. 227/2).',
    extendHolidays: true
  },
  {
    id: 'cassation', group: 'مدني وتجاري',
    title: 'الطعن بالنقض', days: 60,
    article: 'المادة 252 من قانون المرافعات المدنية والتجارية 13/1968، والمادة 5 من القانون 57/1959 المعدَّلة بالقانون 106/1962',
    basis: 'judgment', basisLabel: 'تاريخ صدور الحكم',
    note: 'ميعاد الطعن بطريق النقض ستون يومًا (م. 252 مرافعات)، ولا يسري هذا الميعاد على الطعن الذي يرفعه النائب العام لمصلحة القانون.',
    extendHolidays: true
  },
  {
    id: 'reconsideration', group: 'مدني وتجاري',
    title: 'التماس إعادة النظر', days: 40,
    article: 'المادة 242 من قانون المرافعات المدنية والتجارية 13/1968',
    basis: 'judgment', basisLabel: 'تاريخ الحكم أو تاريخ ظهور السبب',
    note: 'ميعاد الالتماس أربعون يومًا (م. 242). وفي حالات الغش والتزوير وشهادة الزور والورقة المحتجزة (فقرات 1–4 من م. 241) يبدأ من اليوم الذي ظهر فيه السبب لا من تاريخ الحكم، فأدخل هنا التاريخ الذي بدأ منه الميعاد فعلًا.',
    extendHolidays: true
  },
  {
    id: 'criminal-opposition', group: 'جنائي',
    title: 'المعارضة في حكم غيابي (جنحة)', days: 10,
    article: 'المادة 398 من قانون الإجراءات الجنائية 150/1950',
    basis: 'notice', basisLabel: 'تاريخ إعلان الحكم الغيابي',
    note: 'تُقبل المعارضة في الأحكام الغيابية الصادرة في الجنح المعاقب عليها بعقوبة مقيدة للحرية، من المتهم أو المسئول عن الحقوق المدنية، خلال العشرة أيام التالية لإعلانه بالحكم الغيابي (م. 398).',
    caveat: 'قانون الإجراءات الجنائية 150/1950 نافذ حتى 30 سبتمبر 2027 ويحل محله القانون الجديد من 1 أكتوبر 2027 — راجع النص الساري وقت الاستخدام.',
    extendHolidays: false
  },
  {
    id: 'criminal-appeal', group: 'جنائي',
    title: 'استئناف حكم جنائي (جنحة أو مخالفة)', days: 10,
    article: 'المادة 406 من قانون الإجراءات الجنائية 150/1950',
    basis: 'judgment', basisLabel: 'تاريخ النطق بالحكم الحضوري',
    note: 'يحصل الاستئناف بتقرير في قلم كتاب المحكمة التي أصدرت الحكم في ظرف عشرة أيام من تاريخ النطق بالحكم الحضوري، أو الحكم الصادر في المعارضة، أو من تاريخ انقضاء الميعاد المقرر للمعارضة في الحكم الغيابي (م. 406). وللنائب العام ثلاثون يومًا.',
    caveat: 'قانون الإجراءات الجنائية 150/1950 نافذ حتى 30 سبتمبر 2027 ويحل محله القانون الجديد من 1 أكتوبر 2027 — راجع النص الساري وقت الاستخدام.',
    extendHolidays: false
  },
  {
    id: 'prosecutor-appeal', group: 'مدني وتجاري',
    title: 'استئناف النائب العام (مدني/تجاري)', days: 60,
    article: 'المادة 227 (الفقرة الثالثة) من قانون المرافعات المدنية والتجارية 13/1968',
    basis: 'judgment', basisLabel: 'تاريخ صدور الحكم',
    note: 'ويكون ميعاد الاستئناف ستين يومًا بالنسبة للنائب العام أو من يقوم مقامه (م. 227/3).',
    extendHolidays: true
  }
];
const ruleById = id => RULES.find(r => r.id === id) || null;

function holidayName(iso, st) {
  const h = (st.holidays || []).find(x => x.date === iso);
  return h ? h.name : '';
}
function isNonWorking(iso, st) {
  const wd = parseISO(iso).getDay();
  if ((st.weekend || []).indexOf(wd) !== -1) return true;
  return !!holidayName(iso, st);
}
function offReason(iso, st) {
  const wd = parseISO(iso).getDay();
  const h = holidayName(iso, st);
  if (h) return 'عطلة رسمية: ' + h;
  if ((st.weekend || []).indexOf(wd) !== -1) return 'عطلة أسبوعية (' + AR_DAYS[wd] + ')';
  return '';
}

/* حساب الميعاد مع إظهار خطوات الحساب */
function computeDeadline(ruleId, basisISO) {
  const rule = ruleById(ruleId);
  if (!rule) throw new Error('قاعدة غير معروفة');
  if (!basisISO) throw new Error('أدخل تاريخ الأساس');
  const st = settings();
  const steps = [];
  steps.push({ t: 'تاريخ الأساس (' + rule.basisLabel + '): ' + fmtDate(basisISO) + ' — ' + AR_DAYS[parseISO(basisISO).getDay()] });
  steps.push({ t: 'الميعاد المقرر: ' + rule.days + ' يومًا — ' + rule.article });
  const start = addDays(basisISO, 1);
  steps.push({ t: 'لا يُحسب يوم الأساس في الميعاد، فيبدأ السريان من ' + fmtDate(start) + ' (' + AR_DAYS[parseISO(start).getDay()] + ')' });
  let due = addDays(basisISO, rule.days);
  steps.push({ t: 'آخر يوم للميعاد: ' + fmtDate(due) + ' — ' + AR_DAYS[parseISO(due).getDay()] });
  const moved = [];
  if (rule.extendHolidays) {
    let guard = 0;
    while (isNonWorking(due, st) && guard < 40) {
      const why = offReason(due, st);
      steps.push({ t: 'آخر يوم وافق ' + why + '، فيُمَد الميعاد إلى أول يوم عمل بعده (م. 18 مرافعات)' });
      moved.push(due);
      due = addDays(due, 1);
      steps.push({ t: 'آخر يوم بعد المد: ' + fmtDate(due) + ' — ' + AR_DAYS[parseISO(due).getDay()] });
      guard++;
    }
  }
  return { rule, basisDate: basisISO, dueDate: due, steps, moved, extended: moved.length > 0 };
}

function deadlineState(dueISO) {
  const d = diffDays(dueISO, todayISO());
  if (d < 0) return { key: 'past', label: 'انقضى', cls: 'bad', days: d };
  if (d === 0) return { key: 'today', label: 'آخر يوم اليوم', cls: 'bad', days: 0 };
  if (d <= 7) return { key: 'soon', label: 'باقي ' + d + ' يوم', cls: 'warn', days: d };
  if (d <= 30) return { key: 'near', label: 'باقي ' + d + ' يومًا', cls: 'gold', days: d };
  return { key: 'ok', label: 'باقي ' + d + ' يومًا', cls: 'ok', days: d };
}

/* ---------------------------- واجهة المواعيد ---------------------------- */
let DL_FILTER = 'all';
function caseOptionsList() {
  return [{ value: '', label: '— بدون ربط بقضية —' }].concat(S.cases.map(c => ({ value: c.id, label: caseTitle(c) })));
}
function renderDeadlines(root) {
  const groups = [];
  RULES.forEach(r => { if (groups.indexOf(r.group) === -1) groups.push(r.group); });
  const optionsHtml = groups.map(g => '<optgroup label="' + esc(g) + '">' + RULES.filter(r => r.group === g).map(r =>
    '<option value="' + r.id + '">' + esc(r.title) + ' — ' + r.days + ' يومًا</option>').join('') + '</optgroup>').join('');
  root.innerHTML =
    '<div class="sectionhead"><div><h1>المواعيد القانونية</h1><p class="muted" style="margin:0">احسب آخر يوم للطعن أو الاستئناف من نص القانون، وشوف خطوات الحساب.</p></div></div>' +
    '<div class="card"><h3>' + icon('scale') + '<span>حاسبة الميعاد</span></h3>' +
      '<form id="calcForm" class="form" autocomplete="off">' +
        '<div class="field full"><label for="ruleId">نوع الطعن والميعاد</label><select id="ruleId" name="ruleId">' + optionsHtml + '</select><div class="hint" id="ruleHint"></div></div>' +
        '<div class="field"><label for="basisDate">تاريخ الأساس</label><input type="date" id="basisDate" name="basisDate"><div class="hint" id="basisHint"></div></div>' +
        '<div class="field"><label for="caseId">ربط بقضية (اختياري)</label><select id="caseId" name="caseId">' + caseOptionsList().map(o => '<option value="' + esc(o.value) + '">' + esc(o.label) + '</option>').join('') + '</select></div>' +
        '<div class="field full"><label for="label">وصف الموعد (اختياري)</label><input id="label" name="label" placeholder="مثال: استئناف حكم الدائرة 7 — قضية 1234 لسنة 2026"></div>' +
        '<div class="full btnrow"><button class="btn gold" type="submit">' + icon('check') + ' احسب الميعاد</button></div>' +
      '</form><div id="calcResult"></div></div>' +
    '<div class="sectionhead"><h2>المواعيد المحفوظة</h2><span class="chip">' + S.deadlines.length + ' موعد</span></div>' +
    '<div class="tabs" id="dlTabs">' + [['all', 'الكل'], ['upcoming', 'قادمة'], ['past', 'انقضت']].map(p =>
      '<a href="#" data-filter="' + p[0] + '" class="' + (DL_FILTER === p[0] ? 'active' : '') + '">' + p[1] + '</a>').join('') + '</div>' +
    '<div id="dlList"></div>';

  const ruleSel = $('#ruleId', root), hint = $('#ruleHint', root), basisHint = $('#basisHint', root);
  function syncRule() {
    const r = ruleById(ruleSel.value); if (!r) return;
    hint.innerHTML = '<span class="art">' + esc(r.article) + '</span><br>' + esc(r.note) + (r.caveat ? '<br><b>تنبيه:</b> ' + esc(r.caveat) : '');
    basisHint.textContent = r.basisLabel;
  }
  ruleSel.addEventListener('change', syncRule); syncRule();
  const bd = $('#basisDate', root);
  const echo = document.createElement('div'); echo.className = 'echo'; bd.parentNode.appendChild(echo);
  const syncEcho = () => { echo.textContent = bd.value ? '= ' + fmtDateDay(bd.value) : ''; };
  bd.addEventListener('change', syncEcho); bd.addEventListener('input', syncEcho); syncEcho();

  $('#calcForm', root).addEventListener('submit', e => {
    e.preventDefault();
    const ruleId = ruleSel.value, basisDate = bd.value, label = $('#label', root).value.trim(), caseId = $('#caseId', root).value;
    const box = $('#calcResult', root);
    if (!basisDate) { box.innerHTML = '<div class="notice red" style="margin-top:12px">أدخل تاريخ الأساس أولًا.</div>'; return; }
    try {
      const res = computeDeadline(ruleId, basisDate);
      const state = deadlineState(res.dueDate);
      box.innerHTML = '<div class="card" style="margin-top:14px;border-color:var(--gold);background:#FFFDF7">' +
        '<div class="inline" style="justify-content:space-between"><span class="badge ' + state.cls + '">' + esc(state.label) + '</span><span class="art">' + esc(res.rule.article) + '</span></div>' +
        '<h2 style="margin:10px 0 2px">آخر يوم: ' + fmtDate(res.dueDate) + '</h2>' +
        '<p class="muted" style="margin:0">' + AR_DAYS[parseISO(res.dueDate).getDay()] + ' — ' + esc(res.rule.title) + '</p><div class="hr"></div><h3>إزاي اتحسب؟</h3>' +
        '<ol class="steps">' + res.steps.map((s, i) => '<li><span class="n">' + (i + 1) + '</span><span>' + esc(s.t) + '</span></li>').join('') + '</ol>' +
        (res.rule.caveat ? '<div class="notice red" style="margin-top:10px"><b>تنبيه:</b> ' + esc(res.rule.caveat) + '</div>' : '') +
        '<div class="notice blue" style="margin-top:10px">الحساب استرشادي، مبني على النص المذكور وإعدادات العطلات. راجع ميعاد المسافة (م. 16 و17 مرافعات) وأي نص خاص قبل الإيداع.</div>' +
        '<div class="btnrow"><button class="btn gold" type="button" id="saveDeadline">' + icon('check') + ' حفظ كموعد</button>' +
        '<button class="btn out" type="button" id="printCalc">' + icon('print') + ' طباعة</button></div></div>';
      $('#saveDeadline', box).addEventListener('click', async () => {
        const rec = { id: uid(), ruleId, basisDate, dueDate: res.dueDate, label: label || res.rule.title, caseId, steps: res.steps.map(s => s.t), article: res.rule.article, createdAt: new Date().toISOString() };
        S.deadlines.push(rec); await dbPut('deadlines', rec);
        toast('تم حفظ الموعد: ' + fmtDate(rec.dueDate)); route();
      });
      $('#printCalc', box).addEventListener('click', () => {
        window.__print = { ruleId, basisDate, dueDate: res.dueDate, label: label || res.rule.title, steps: res.steps.map(s => s.t), article: res.rule.article };
        location.hash = '#/print/deadline';
      });
    } catch (err) { box.innerHTML = '<div class="notice red" style="margin-top:12px">' + esc(err.message) + '</div>'; }
  });
  renderDlList(root);
  $$('#dlTabs a', root).forEach(a => a.addEventListener('click', e => { e.preventDefault(); DL_FILTER = a.dataset.filter; renderDeadlines(root); }));
}
function renderDlList(root) {
  const box = $('#dlList', root); if (!box) return;
  let rows = S.deadlines.slice().sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));
  if (DL_FILTER === 'upcoming') rows = rows.filter(r => diffDays(r.dueDate, todayISO()) >= 0);
  if (DL_FILTER === 'past') rows = rows.filter(r => diffDays(r.dueDate, todayISO()) < 0);
  if (!rows.length) { box.innerHTML = '<div class="empty">لا توجد مواعيد محفوظة بعد. احسب موعدًا فوق واضغط «حفظ كموعد».</div>'; return; }
  box.innerHTML = '<div class="list">' + rows.map(r => {
    const stt = deadlineState(r.dueDate);
    const c = r.caseId ? caseById(r.caseId) : null;
    return '<div class="row"><div class="side"><b>' + parseISO(r.dueDate).getDate() + '</b>' + AR_MONTHS[parseISO(r.dueDate).getMonth()] + '</div>' +
      '<div class="grow"><span class="t">' + esc(r.label || '') + '</span><span class="s">' + AR_DAYS[parseISO(r.dueDate).getDay()] + ' · ' + parseISO(r.dueDate).getFullYear() + ((!reportId && c) ? ' · ' + esc(caseTitle(c)) : '') + '</span></div>' +
      '<div class="inline"><span class="badge ' + stt.cls + '">' + esc(stt.label) + '</span>' +
      '<button class="btn sm out" data-print="' + r.id + '">' + icon('print') + '</button>' +
      '<button class="btn sm danger" data-del="' + r.id + '">' + icon('trash') + '</button></div></div>';
  }).join('') + '</div>';
  $$('[data-print]', box).forEach(b => b.addEventListener('click', () => { const r = S.deadlines.find(x => x.id === b.dataset.print); if (r) { window.__print = r; location.hash = '#/print/deadline'; } }));
  $$('[data-del]', box).forEach(b => b.addEventListener('click', () => {
    const r = S.deadlines.find(x => x.id === b.dataset.del); if (!r) return;
    confirmDialog('حذف الموعد «' + (r.label || '') + '» نهائيًا؟', async () => {
      S.deadlines = S.deadlines.filter(x => x.id !== r.id); await dbDel('deadlines', r.id); toast('تم الحذف'); route();
    }, 'حذف');
  }));
}
function renderPrint(parts) {
  const rec = window.__print, st = settings(), view = $('#view');
  if (!rec) { view.innerHTML = '<div class="card">لا يوجد ما يُطبع.</div>'; return; }
  const rule = ruleById(rec.ruleId);
  view.innerHTML = '<div class="printhead"><h1>' + esc(st.officeName) + '</h1><div class="sub">مذكرة ميعاد طعن — ' + fmtDate(todayISO()) + '</div></div>' +
    '<div class="card"><h2 style="margin-top:0">' + esc(rec.label || (rule ? rule.title : '')) + '</h2><dl class="dl">' +
    '<dt>نوع الطعن</dt><dd>' + esc(rule ? rule.title : '—') + '</dd>' +
    '<dt>تاريخ الأساس</dt><dd>' + fmtDate(rec.basisDate) + ' — ' + AR_DAYS[parseISO(rec.basisDate).getDay()] + '</dd>' +
    '<dt>آخر يوم للميعاد</dt><dd><b>' + fmtDate(rec.dueDate) + ' — ' + AR_DAYS[parseISO(rec.dueDate).getDay()] + '</b></dd>' +
    '<dt>سند الميعاد</dt><dd>' + esc(rec.article || (rule ? rule.article : '')) + '</dd></dl>' +
    '<div class="hr"></div><h3>خطوات الحساب</h3><ol class="steps">' + (rec.steps || []).map((t, i) => '<li><span class="n">' + (i + 1) + '</span><span>' + esc(t) + '</span></li>').join('') + '</ol>' +
    '<div class="notice blue" style="margin-top:12px">حساب استرشادي مبني على نص المادة المذكورة. راجع ميعاد المسافة وأي نص خاص قبل الإيداع.</div>' +
    '<div class="btnrow no-print"><button class="btn gold" onclick="window.print()">' + icon('print') + ' طباعة / حفظ PDF</button><a class="btn out" href="#/deadlines">رجوع</a></div></div>';
  setTimeout(() => { try { window.print(); } catch (e) {} }, 300);
}

/* ============================ 11) الجلسات ============================ */
let SES_FILTER = 'upcoming';
function renderSessions(root) {
  const t = todayISO();
  root.innerHTML = '<div class="sectionhead"><div><h1>الجلسات</h1><p class="muted" style="margin:0">سجّل الجلسة وقرار التأجيل، والتطبيق يرحّل الجلسة لوحده.</p></div>' +
      '<button class="btn gold" id="addSession">' + icon('plus') + ' جلسة</button></div>' +
    '<div class="tabs" id="sesTabs">' + [['upcoming', 'القادمة'], ['past', 'اللي فاتت'], ['all', 'الكل']].map(p =>
      '<a href="#" data-filter="' + p[0] + '" class="' + (SES_FILTER === p[0] ? 'active' : '') + '">' + p[1] + '</a>').join('') + '</div>' +
    '<div id="sesList"></div>';
  const box = $('#sesList', root);
  let list = S.sessions.slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
  if (SES_FILTER === 'upcoming') list = list.filter(s => diffDays(s.date, t) >= 0 && s.status !== 'canceled');
  if (SES_FILTER === 'past') list = list.filter(s => diffDays(s.date, t) < 0 || s.status === 'postponed');
  if (!list.length) box.innerHTML = '<div class="empty">لا توجد جلسات في هذا القسم.</div>';
  else box.innerHTML = '<div class="list">' + list.map(s => {
    const c = caseById(s.caseId);
    const d = diffDays(s.date, t);
    const badge = s.status === 'postponed' ? '<span class="badge warn">مؤجلة</span>' : s.status === 'done' ? '<span class="badge ok">تمت</span>' : d < 0 ? '<span class="badge">فاتت</span>' : d === 0 ? '<span class="badge bad">اليوم</span>' : '<span class="badge gold">بعد ' + d + ' يوم</span>';
    return '<div class="row"><div class="side"><b>' + parseISO(s.date).getDate() + '</b>' + AR_MONTHS[parseISO(s.date).getMonth()] + '</div>' +
      '<div class="grow"><span class="t">' + esc(c ? caseTitle(c) : 'جلسة') + '</span>' +
      '<span class="s">' + esc([s.time, s.court, s.circuit, s.purpose].filter(Boolean).join(' · ')) + '</span></div>' +
      '<div class="inline">' + badge +
      '<button class="btn sm out" data-post="' + s.id + '">تأجيل</button>' +
      '<button class="btn sm out" data-edit="' + s.id + '">' + icon('edit') + '</button></div></div>';
  }).join('') + '</div>';
  $$('#sesTabs a', root).forEach(a => a.addEventListener('click', e => { e.preventDefault(); SES_FILTER = a.dataset.filter; renderSessions(root); }));
  $('#addSession', root).addEventListener('click', () => sessionForm(null));
  $$('[data-post]', box).forEach(b => b.addEventListener('click', () => postponeForm(S.sessions.find(x => x.id === b.dataset.post))));
  $$('[data-edit]', box).forEach(b => b.addEventListener('click', () => sessionForm(S.sessions.find(x => x.id === b.dataset.edit))));
}
function sessionForm(existing, presetCaseId) {
  const s = existing || { caseId: presetCaseId || '' };
  const c = s.caseId ? caseById(s.caseId) : null;
  const body = '<form class="form" id="sesForm">' +
    field({ id: 'caseId', label: 'القضية', type: 'select', value: s.caseId || '', options: [{ value: '', label: '— اختر القضية —' }].concat(S.cases.map(x => ({ value: x.id, label: caseTitle(x) }))), full: true }) +
    field({ id: 'date', label: 'تاريخ الجلسة', type: 'date', value: s.date || todayISO() }) +
    field({ id: 'time', label: 'الوقت', type: 'time', value: s.time || '' }) +
    field({ id: 'court', label: 'المحكمة', value: s.court || (c ? c.court : '') }) +
    field({ id: 'circuit', label: 'الدائرة', value: s.circuit || (c ? c.circuit : '') }) +
    field({ id: 'purpose', label: 'الغرض من الجلسة', value: s.purpose || '', full: true }) +
    field({ id: 'outcome', label: 'ما حدث فيها', type: 'textarea', value: s.outcome || '', full: true }) +
    field({ id: 'pending', label: 'اللي واقف عليه (المعلّق)', value: s.pending || '', placeholder: 'مثال: إعلان الشهود / مذكرة دفاع', full: true }) +
    field({ id: 'confirmedAt', label: 'تاريخ تأكيد القرار', type: 'date', value: s.confirmedAt || '' }) +
    field({ id: 'notes', label: 'ملاحظات', type: 'textarea', value: s.notes || '', full: true }) + '</form>';
  modal({
    title: existing ? 'تعديل جلسة' : 'جلسة جديدة', body, okText: 'حفظ',
    onOk: async r => {
      const v = formValues(r);
      if (!v.caseId) { toast('اختر القضية'); return false; }
      if (!v.date) { toast('أدخل التاريخ'); return false; }
      const rec = Object.assign({}, s, v, { id: s.id || uid(), status: s.status || 'scheduled', updatedAt: new Date().toISOString() });
      if (!rec.chainId) rec.chainId = rec.id;
      const i = S.sessions.findIndex(x => x.id === rec.id);
      if (i === -1) S.sessions.push(rec); else S.sessions[i] = rec;
      await dbPut('sessions', rec);
      toast('تم حفظ الجلسة'); route();
    }
  });
}
function postponeForm(session) {
  if (!session) return;
  const body = '<form class="form" id="postForm">' +
    '<div class="field full"><label>الجلسة</label><div class="notice">' + esc((caseById(session.caseId) ? caseTitle(caseById(session.caseId)) : '') + ' — ' + fmtDate(session.date) + (session.purpose ? ' — ' + session.purpose : '')) + '</div></div>' +
    field({ id: 'decision', label: 'قرار المحكمة في التأجيل', type: 'textarea', placeholder: 'مثال: تأجيل لجلسة 12 يناير لسماع الشهود', full: true }) +
    field({ id: 'pending', label: 'اللي واقف عليه (المعلّق)', value: session.pending || '', placeholder: 'مثال: إعلان الشهود / تقديم مذكرة', full: true }) +
    field({ id: 'confirmedAt', label: 'تاريخ تأكيد القرار', type: 'date', value: todayISO() }) +
    field({ id: 'newDate', label: 'تاريخ الجلسة الجديدة', type: 'date', value: addDays(session.date, 30) }) +
    field({ id: 'newTime', label: 'الوقت', type: 'time', value: session.time || '' }) +
    field({ id: 'newPurpose', label: 'الغرض من الجلسة الجديدة', value: '', full: true }) + '</form>';
  modal({
    title: 'تأجيل الجلسة', body, okText: 'تأجيل وترحيل',
    onOk: async r => {
      const v = formValues(r);
      if (!v.newDate) { toast('أدخل تاريخ الجلسة الجديدة'); return false; }
      const old = Object.assign({}, session, { status: 'postponed', decision: v.decision, outcome: v.decision || session.outcome || '', pending: v.pending || session.pending || '', confirmedAt: v.confirmedAt || todayISO(), postponedTo: v.newDate });
      const idx = S.sessions.findIndex(x => x.id === old.id); if (idx !== -1) S.sessions[idx] = old;
      await dbPut('sessions', old);
      const next = { id: uid(), caseId: session.caseId, date: v.newDate, time: v.newTime || session.time || '', court: session.court || '', circuit: session.circuit || '', purpose: v.newPurpose || '', pending: v.pending || session.pending || '', status: 'scheduled', chainId: session.chainId || session.id, prevId: session.id, createdAt: new Date().toISOString() };
      S.sessions.push(next); await dbPut('sessions', next);
      toast('تم ترحيل الجلسة إلى ' + fmtDate(v.newDate)); route();
    }
  });
}

/* ============================ 12) المهام ============================ */
let TASK_FILTER = 'open';
function renderTasks(root) {
  const t = todayISO();
  let rows = S.tasks.slice();
  if (TASK_FILTER === 'open') rows = rows.filter(x => !x.done);
  if (TASK_FILTER === 'done') rows = rows.filter(x => x.done);
  rows.sort((a, b) => String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999')));
  root.innerHTML = '<div class="sectionhead"><div><h1>المهام</h1><p class="muted" style="margin:0">تكليفات ومتابعات مربوطة بالقضايا والموكلين.</p></div>' +
      '<button class="btn gold" id="addTask">' + icon('plus') + ' مهمة</button></div>' +
    '<div class="tabs" id="taskTabs">' + [['open', 'مفتوحة'], ['done', 'منتهية'], ['all', 'الكل']].map(p =>
      '<a href="#" data-filter="' + p[0] + '" class="' + (TASK_FILTER === p[0] ? 'active' : '') + '">' + p[1] + '</a>').join('') + '</div>' +
    '<div id="taskList"></div>';
  const box = $('#taskList', root);
  if (!rows.length) box.innerHTML = '<div class="empty">لا توجد مهام هنا.</div>';
  else box.innerHTML = '<div class="list">' + rows.map(x => {
    const d = x.dueDate ? diffDays(x.dueDate, t) : null;
    const lbl = d == null ? 'بدون تاريخ' : d < 0 ? 'مستحقة منذ ' + Math.abs(d) + ' يوم' : d === 0 ? 'مستحقة اليوم' : 'بعد ' + d + ' يوم';
    const cls = x.done ? 'ok' : d != null && d < 0 ? 'bad' : d != null && d <= 2 ? 'warn' : '';
    const c = x.caseId ? caseById(x.caseId) : null;
    return '<div class="row"><button class="btn sm ' + (x.done ? 'gold' : 'out') + '" data-toggle="' + x.id + '">' + icon('check') + '</button>' +
      '<div class="grow"><span class="t" style="' + (x.done ? 'text-decoration:line-through;opacity:.6' : '') + '">' + esc(x.title) + '</span>' +
      '<span class="s">' + esc([c ? caseTitle(c) : '', x.clientId ? clientName(x.clientId) : ''].filter(Boolean).join(' · ')) + '</span></div>' +
      '<div class="inline"><span class="badge ' + cls + '">' + lbl + '</span><button class="btn sm out" data-edit="' + x.id + '">' + icon('edit') + '</button></div></div>';
  }).join('') + '</div>';
  $$('#taskTabs a', root).forEach(a => a.addEventListener('click', e => { e.preventDefault(); TASK_FILTER = a.dataset.filter; renderTasks(root); }));
  $('#addTask', root).addEventListener('click', () => taskForm(null));
  $$('[data-toggle]', box).forEach(b => b.addEventListener('click', async () => {
    const x = S.tasks.find(y => y.id === b.dataset.toggle); if (!x) return;
    x.done = !x.done; await dbPut('tasks', x); renderTasks(root);
  }));
  $$('[data-edit]', box).forEach(b => b.addEventListener('click', () => taskForm(S.tasks.find(y => y.id === b.dataset.edit))));
}
function taskForm(existing) {
  const x = existing || {};
  const body = '<form class="form" id="taskForm">' +
    field({ id: 'title', label: 'المهمة', value: x.title || '', full: true }) +
    field({ id: 'dueDate', label: 'تاريخ الاستحقاق', type: 'date', value: x.dueDate || '' }) +
    field({ id: 'priority', label: 'الأولوية', type: 'select', value: x.priority || 'عادية', options: ['عادية', 'مهمة', 'عاجلة'].map(v => ({ value: v, label: v })) }) +
    field({ id: 'caseId', label: 'القضية', type: 'select', value: x.caseId || '', options: [{ value: '', label: '— بدون —' }].concat(S.cases.map(c => ({ value: c.id, label: caseTitle(c) }))) }) +
    field({ id: 'clientId', label: 'الموكل', type: 'select', value: x.clientId || '', options: [{ value: '', label: '— بدون —' }].concat(S.clients.map(c => ({ value: c.id, label: c.name }))) }) +
    field({ id: 'notes', label: 'ملاحظات', type: 'textarea', value: x.notes || '', full: true }) + '</form>';
  modal({
    title: existing ? 'تعديل مهمة' : 'مهمة جديدة', body, okText: 'حفظ',
    onOk: async r => {
      const v = formValues(r);
      if (!v.title) { toast('أدخل عنوان المهمة'); return false; }
      const rec = Object.assign({}, x, v, { id: x.id || uid(), done: !!x.done, createdAt: x.createdAt || new Date().toISOString() });
      const i = S.tasks.findIndex(y => y.id === rec.id);
      if (i === -1) S.tasks.push(rec); else S.tasks[i] = rec;
      await dbPut('tasks', rec); toast('تم حفظ المهمة'); route();
    }
  });
}

/* ============================ 13) القضايا ============================ */
const CASE_TYPES = ['مدني', 'تجاري', 'جنائي', 'أسرة', 'عمالي', 'إداري', 'تنفيذ', 'عقاري', 'أخرى'];
const CASE_STATUS = ['متداولة', 'محجوزة للحكم', 'مؤجلة', 'منتهية'];
const CASE_DEGREES = ['جزئي', 'ابتدائي', 'استئناف', 'نقض', 'إدارية/مجلس الدولة', 'أخرى'];
const CASE_RESULTS = ['قيد النظر', 'حكم لصالح الموكل', 'حكم ضد الموكل', 'صلح', 'شطب', 'ترك الخصومة'];
const CLIENT_ROLES = ['مدعي', 'مدعى عليه', 'متهم', 'مجني عليه', 'مستأنف', 'مستأنف ضده', 'طاعن', 'مطعون ضده'];
let CASE_FILTER = { q: '', status: 'all' };

function renderCases(root, args) {
  if (args && args[0]) { renderCaseDetail(root, args[0], args[1] || 'info'); return; }
  let rows = S.cases.slice();
  if (CASE_FILTER.q) { const q = CASE_FILTER.q.toLowerCase(); rows = rows.filter(c => [c.caseNo, c.year, c.subject, c.court, c.opponent].some(v => String(v || '').toLowerCase().indexOf(q) !== -1)); }
  if (CASE_FILTER.status !== 'all') rows = rows.filter(c => (c.status || 'متداولة') === CASE_FILTER.status);
  rows.sort((a, b) => String(b.year || '').localeCompare(String(a.year || '')) || String(a.caseNo || '').localeCompare(String(b.caseNo || '')));
  root.innerHTML = '<div class="sectionhead"><div><h1>القضايا</h1><p class="muted" style="margin:0">' + S.cases.length + ' قضية مسجلة.</p></div>' +
      '<button class="btn gold" id="addCase">' + icon('plus') + ' قضية جديدة</button></div>' +
    '<div class="toolbar"><input type="search" id="caseQ" placeholder="ابحث برقم أو خصم أو محكمة" value="' + esc(CASE_FILTER.q) + '">' +
      '<select id="caseStatus">' + [['all', 'كل الحالات']].concat(CASE_STATUS.map(s => [s, s])).map(p =>
        '<option value="' + p[0] + '"' + (CASE_FILTER.status === p[0] ? ' selected' : '') + '>' + p[1] + '</option>').join('') + '</select>' +
      '<button class="btn out sm" id="expCases">' + icon('download') + ' CSV</button></div>' +
    '<div id="caseList"></div>';
  const box = $('#caseList', root);
  if (!rows.length) box.innerHTML = '<div class="empty">لا توجد قضايا مطابقة. اضغط «قضية جديدة» للبدء.</div>';
  else box.innerHTML = '<div class="list">' + rows.map(c => {
    const next = nextSessionOf(c.id);
    const fees = feesOf(c.id);
    const cls = c.status === 'منتهية' ? 'ok' : c.status === 'محجوزة للحكم' ? 'warn' : 'gold';
    return '<a class="row" href="#/cases/' + c.id + '"><div class="grow"><span class="t">' + esc(caseTitle(c)) + '</span>' +
      '<span class="s">' + esc([c.type, c.court, c.opponent ? 'ضد ' + c.opponent : ''].filter(Boolean).join(' · ')) + '</span></div>' +
      '<div class="inline"><span class="badge ' + cls + '">' + esc(c.status || 'متداولة') + '</span>' +
      (next ? '<span class="badge bad">جلسة ' + fmtDate(next.date) + '</span>' : '') +
      (fees.due ? '<span class="badge warn">متأخر ' + money(fees.due) + '</span>' : '') + '</div></a>';
  }).join('') + '</div>';
  $('#addCase', root).addEventListener('click', () => caseForm(null));
  $('#caseQ', root).addEventListener('input', e => { CASE_FILTER.q = e.target.value; renderCases(root); });
  $('#caseStatus', root).addEventListener('change', e => { CASE_FILTER.status = e.target.value; renderCases(root); });
  $('#expCases', root).addEventListener('click', () => exportCsv('cases'));
}

function caseForm(existing) {
  const c = existing || {};
  const body = '<form class="form" id="caseForm">' +
    field({ id: 'caseNo', label: 'رقم القضية', value: c.caseNo || '' }) +
    field({ id: 'year', label: 'السنة', value: c.year || '' }) +
    field({ id: 'caseDate', label: 'تاريخ القضية', type: 'date', value: c.caseDate || '' }) +
    field({ id: 'type', label: 'نوع القضية', type: 'select', value: c.type || 'مدني', options: CASE_TYPES.map(t => ({ value: t, label: t })) }) +
    field({ id: 'degree', label: 'درجة المحكمة', type: 'select', value: c.degree || 'ابتدائي', options: CASE_DEGREES.map(t => ({ value: t, label: t })) }) +
    field({ id: 'status', label: 'الحالة', type: 'select', value: c.status || 'متداولة', options: CASE_STATUS.map(t => ({ value: t, label: t })) }) +
    field({ id: 'clientId', label: 'الموكل', type: 'select', value: c.clientId || '', options: [{ value: '', label: '— اختر موكلًا —' }].concat(S.clients.map(x => ({ value: x.id, label: x.name }))) }) +
    field({ id: 'clientRole', label: 'صفة الموكل', type: 'select', value: c.clientRole || 'مدعي', options: CLIENT_ROLES.map(t => ({ value: t, label: t })) }) +
    field({ id: 'opponent', label: 'الخصم', value: c.opponent || '' }) +
    field({ id: 'court', label: 'المحكمة', value: c.court || '' }) +
    field({ id: 'circuit', label: 'الدائرة', value: c.circuit || '' }) +
    field({ id: 'lastUpdate', label: 'آخر تحديث', type: 'date', value: c.lastUpdate || todayISO() }) +
    field({ id: 'filingDate', label: 'تاريخ تقديم الدعوى', type: 'date', value: c.filingDate || '' }) +
    field({ id: 'judgmentDate', label: 'تاريخ الحكم', type: 'date', value: c.judgmentDate || '' }) +
    field({ id: 'result', label: 'نتيجة القضية', type: 'select', value: c.result || 'قيد النظر', options: CASE_RESULTS.map(t => ({ value: t, label: t })) }) +
    field({ id: 'defenseNotes', label: 'ملاحظات الدفاع', type: 'textarea', value: c.defenseNotes || '', full: true }) +
    field({ id: 'subject', label: 'موضوع القضية', type: 'textarea', value: c.subject || '', full: true }) +
    field({ id: 'notes', label: 'ملاحظات', type: 'textarea', value: c.notes || '', full: true }) + '</form>';
  modal({
    title: existing ? 'تعديل قضية' : 'قضية جديدة', body, okText: 'حفظ',
    onOk: async r => {
      const v = formValues(r);
      if (!v.caseNo && !v.clientId) { toast('أدخل رقم القضية أو الموكل'); return false; }
      const rec = Object.assign({}, c, v, { id: c.id || uid(), updatedAt: new Date().toISOString() });
      const i = S.cases.findIndex(x => x.id === rec.id);
      if (i === -1) S.cases.push(rec); else S.cases[i] = rec;
      await dbPut('cases', rec);
      toast(existing ? 'تم تعديل القضية' : 'تم حفظ القضية');
      if (existing) route(); else location.hash = '#/cases/' + rec.id;
    }
  });
}

function renderCaseDetail(root, id, tab) {
  const c = caseById(id);
  if (!c) { root.innerHTML = '<div class="card">القضية غير موجودة. <a href="#/cases">رجوع</a></div>'; return; }
  const cl = c.clientId ? clientById(c.clientId) : null;
  const fees = feesOf(c.id);
  const tabs = [['info', 'تفاصيل'], ['sessions', 'جلسات'], ['appeals', 'أحكام وطعون'], ['tasks', 'مهام'], ['docs', 'مستندات'], ['fees', 'أتعاب']];
  root.innerHTML = '<div class="sectionhead"><div><h1>' + esc(caseTitle(c)) + '</h1>' +
      '<p class="muted" style="margin:0">' + esc([c.type, c.degree, c.court].filter(Boolean).join(' · ')) + '</p></div>' +
      '<a class="btn out sm" href="#/cases">' + icon('back') + ' القضايا</a></div>' +
    '<div class="tabs">' + tabs.map(t => '<a href="#/cases/' + c.id + '/' + t[0] + '" class="' + (tab === t[0] ? 'active' : '') + '">' + t[1] + '</a>').join('') + '</div>' +
    '<div id="caseTab"></div>';
  const box = $('#caseTab', root);
  if (tab === 'info') {
    box.innerHTML = '<div class="card"><dl class="dl">' +
      '<dt>رقم القضية</dt><dd>' + esc(c.caseNo || '—') + (c.year ? ' لسنة ' + esc(c.year) : '') + '</dd>' +
      '<dt>تاريخ القضية</dt><dd>' + fmtDate(c.caseDate) + '</dd>' +
      '<dt>المحكمة</dt><dd>' + esc([c.court, c.circuit].filter(Boolean).join(' — ') || '—') + '</dd>' +
      '<dt>نوع القضية</dt><dd>' + esc([c.type, c.degree].filter(Boolean).join(' — ') || '—') + '</dd>' +
      '<dt>الموكل</dt><dd>' + (cl ? '<a href="#/clients/' + cl.id + '">' + esc(cl.name) + '</a>' : '—') + ' — ' + esc(c.clientRole || '') + '</dd>' +
      '<dt>الخصم</dt><dd>' + esc(c.opponent || '—') + '</dd>' +
      '<dt>الحالة</dt><dd>' + esc(c.status || '—') + '</dd>' +
      '<dt>تاريخ التقديم</dt><dd>' + fmtDate(c.filingDate) + '</dd>' +
      '<dt>آخر تحديث</dt><dd>' + fmtDate(c.lastUpdate) + '</dd>' +
      '<dt>الحكم</dt><dd>' + (c.judgmentDate ? fmtDate(c.judgmentDate) + ' — ' : '') + esc(c.result || 'قيد النظر') + '</dd>' +
      '<dt>ملاحظات الدفاع</dt><dd>' + esc(c.defenseNotes || '—') + '</dd>' +
      '<dt>الموضوع</dt><dd>' + esc(c.subject || '—') + '</dd>' +
      '<dt>ملاحظات</dt><dd>' + esc(c.notes || '—') + '</dd>' +
      '<dt>الأتعاب</dt><dd>المتفق ' + money(fees.agreed) + ' · المدفوع ' + money(fees.paid) + ' · المتأخر ' + money(fees.due) + '</dd>' +
      '</dl><div class="btnrow no-print">' +
        '<button class="btn gold" id="calcForCase">' + icon('scale') + ' موعد طعن</button>' +
        '<button class="btn out" id="editCase">' + icon('edit') + ' تعديل</button>' +
        '<button class="btn out" id="printCase">' + icon('print') + ' تقرير</button>' +
        '<button class="btn danger" id="delCase">' + icon('trash') + ' حذف</button></div></div>';
    $('#editCase', box).addEventListener('click', () => caseForm(c));
    $('#calcForCase', box).addEventListener('click', () => { location.hash = '#/deadlines'; setTimeout(() => { const s = $('#caseId'); if (s) s.value = c.id; const l = $('#label'); if (l && !l.value) l.value = caseTitle(c); }, 100); });
    $('#printCase', box).addEventListener('click', () => { location.hash = '#/printcase/' + c.id; });
    $('#delCase', box).addEventListener('click', () => confirmDialog('حذف القضية «' + caseTitle(c) + '»؟', async () => {
      S.cases = S.cases.filter(x => x.id !== c.id); await dbDel('cases', c.id); toast('تم الحذف'); location.hash = '#/cases';
    }, 'حذف'));
  } else if (tab === 'sessions') {
    const ses = caseSessions(c.id);
    const chains = {};
    ses.forEach(s => { const k = s.chainId || s.id; (chains[k] = chains[k] || []).push(s); });
    box.innerHTML = '<div class="btnrow no-print" style="margin-bottom:10px"><button class="btn gold" id="addSes">' + icon('plus') + ' جلسة لهذه القضية</button></div>' +
      (ses.length ? Object.keys(chains).map(k => {
        const chain = chains[k].sort((a, b) => String(a.date).localeCompare(String(b.date)));
        return '<div class="card"><h3>' + esc(chain[0].purpose || 'سلسلة جلسات') + '</h3><ol class="steps">' + chain.map((s, i) => {
          const isLast = i === chain.length - 1;
          return '<li><span class="n">' + (i + 1) + '</span><span><b>' + fmtDate(s.date) + '</b>' + (s.time ? ' — ' + esc(s.time) : '') +
            (s.status === 'postponed' ? ' <span class="badge warn">تأجيل</span>' : isLast ? ' <span class="badge gold">قادمة</span>' : '') +
            (s.decision ? '<br><span class="muted">القرار: ' + esc(s.decision) + '</span>' : '') +
            (s.confirmedAt ? '<br><span class="muted">تأكيد القرار: ' + fmtDate(s.confirmedAt) + '</span>' : '') +
            (s.pending ? '<br><span class="muted">المعلّق: ' + esc(s.pending) + '</span>' : '') +
            (s.outcome && s.outcome !== s.decision ? '<br><span class="muted">ما حدث: ' + esc(s.outcome) + '</span>' : '') + '</span></li>';
        }).join('') + '</ol></div>';
      }).join('') : '<div class="empty">لا توجد جلسات لهذه القضية.</div>');
    const addBtn = $('#addSes', box); if (addBtn) addBtn.addEventListener('click', () => sessionForm(null, c.id));
  } else if (tab === 'appeals') {
    const dls = S.deadlines.filter(d => d.caseId === c.id).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    box.innerHTML = '<div class="btnrow no-print" style="margin-bottom:10px"><button class="btn gold" id="addDl">' + icon('plus') + ' موعد طعن</button></div>' +
      (dls.length ? '<div class="list">' + dls.map(d => {
        const st = deadlineState(d.dueDate);
        return '<div class="row"><div class="grow"><span class="t">' + esc(d.label || '') + '</span><span class="s">' + fmtDate(d.dueDate) + ' — ' + esc(d.article || '') + '</span></div>' +
          '<span class="badge ' + st.cls + '">' + esc(st.label) + '</span></div>';
      }).join('') + '</div>' : '<div class="empty">لا توجد مواعيد طعن مسجلة لهذه القضية.</div>');
    const b = $('#addDl', box); if (b) b.addEventListener('click', () => { location.hash = '#/deadlines'; setTimeout(() => { const s = $('#caseId'); if (s) s.value = c.id; const l = $('#label'); if (l && !l.value) l.value = caseTitle(c); }, 100); });
  } else if (tab === 'tasks') {
    const ts = S.tasks.filter(x => x.caseId === c.id);
    box.innerHTML = '<div class="btnrow no-print" style="margin-bottom:10px"><button class="btn gold" id="addT">' + icon('plus') + ' مهمة</button></div>' +
      (ts.length ? '<div class="list">' + ts.map(x => '<div class="row"><div class="grow"><span class="t">' + esc(x.title) + '</span><span class="s">' + (x.dueDate ? fmtDate(x.dueDate) : 'بدون تاريخ') + '</span></div>' +
        '<span class="badge ' + (x.done ? 'ok' : 'warn') + '">' + (x.done ? 'منتهية' : 'مفتوحة') + '</span></div>').join('') + '</div>' : '<div class="empty">لا توجد مهام.</div>');
    const b = $('#addT', box); if (b) b.addEventListener('click', () => taskForm({ caseId: c.id, clientId: c.clientId }));
  } else if (tab === 'docs') {
    box.innerHTML = '<div class="btnrow no-print" style="margin-bottom:10px"><label class="btn gold" style="margin:0">' + icon('upload') + ' رفع مستند <input type="file" id="docInput" hidden></label></div><div id="docList"></div>';
    renderDocList($('#docList', box), c.id);
    $('#docInput', box).addEventListener('change', e => { const f = e.target.files[0]; if (f) saveDocument(f, c.id, () => { renderDocList($('#docList', box), c.id); }); e.target.value = ''; });
  } else if (tab === 'fees') {
    box.innerHTML = '<div class="card"><h3>اتفاق الأتعاب</h3><div class="grid k3">' +
      '<div class="kpi"><b>' + money(fees.agreed) + '</b><span>المتفق</span></div>' +
      '<div class="kpi"><b>' + money(fees.paid) + '</b><span>المدفوع</span></div>' +
      '<div class="kpi' + (fees.due ? ' warn' : '') + '"><b>' + money(fees.due) + '</b><span>المتأخر</span></div></div>' +
      '<div class="btnrow no-print"><button class="btn out" id="setFee">' + icon('edit') + ' تعديل المتفق</button>' +
      '<button class="btn gold" id="addPay">' + icon('plus') + ' تسجيل دفعة</button></div></div>' +
      '<div class="sectionhead"><h2>سجل الدفعات</h2></div><div id="payList"></div>';
    renderPayList($('#payList', box), c.id);
    $('#setFee', box).addEventListener('click', () => feeForm(c.id));
    $('#addPay', box).addEventListener('click', () => paymentForm(c.id));
  }
}

/* ============================ 14) الموكلين ============================ */
function renderClients(root, args) {
  if (args && args[0]) { renderClientDetail(root, args[0]); return; }
  const rows = S.clients.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), 'ar'));
  root.innerHTML = '<div class="sectionhead"><div><h1>الموكلين</h1><p class="muted" style="margin:0">' + S.clients.length + ' موكل.</p></div>' +
      '<button class="btn gold" id="addClient">' + icon('plus') + ' موكل جديد</button></div>' +
    '<div class="toolbar"><input type="search" id="clQ" placeholder="ابحث بالاسم أو الهاتف"><button class="btn out sm" id="expClients">' + icon('download') + ' CSV</button></div><div id="clList"></div>';
  const box = $('#clList', root);
  const paint = q => {
    let list = rows;
    if (q) { const s = q.toLowerCase(); list = rows.filter(c => [c.name, c.phone, c.nationalId, c.job].some(v => String(v || '').toLowerCase().indexOf(s) !== -1)); }
    box.innerHTML = list.length ? '<div class="list">' + list.map(c => {
      const cs = S.cases.filter(x => x.clientId === c.id);
      const due = cs.reduce((n, x) => n + feesOf(x.id).due, 0);
      return '<a class="row" href="#/clients/' + c.id + '"><div class="grow"><span class="t">' + esc(c.name) + '</span>' +
        '<span class="s">' + esc([c.phone, c.job, cs.length + ' قضية'].filter(Boolean).join(' · ')) + '</span></div>' +
        (due ? '<span class="badge warn">متأخر ' + money(due) + '</span>' : '<span class="badge ok">منتظم</span>') + '</a>';
    }).join('') + '</div>' : '<div class="empty">لا يوجد موكلون مطابقون.</div>';
  };
  paint('');
  $('#clQ', root).addEventListener('input', e => paint(e.target.value));
  $('#addClient', root).addEventListener('click', () => clientForm(null));
  $('#expClients', root).addEventListener('click', () => exportCsv('clients'));
}
function clientForm(existing) {
  const c = existing || {};
  const body = '<form class="form" id="clForm">' +
    field({ id: 'name', label: 'الاسم', value: c.name || '', full: true }) +
    field({ id: 'phone', label: 'الهاتف', type: 'tel', value: c.phone || '' }) +
    field({ id: 'nationalId', label: 'الرقم القومي', value: c.nationalId || '' }) +
    field({ id: 'job', label: 'المهنة', value: c.job || '' }) +
    field({ id: 'address', label: 'العنوان', value: c.address || '' }) +
    field({ id: 'email', label: 'البريد الإلكتروني', type: 'email', value: c.email || '' }) +
    field({ id: 'disputeType', label: 'نوع النزاع', value: c.disputeType || '' }) +
    field({ id: 'opponentName', label: 'اسم الخصم', value: c.opponentName || '' }) +
    field({ id: 'opponentPhone', label: 'هاتف الخصم', value: c.opponentPhone || '' }) +
    field({ id: 'opponentAddress', label: 'عنوان الخصم', value: c.opponentAddress || '', full: true }) +
    field({ id: 'notes', label: 'ملاحظات', type: 'textarea', value: c.notes || '', full: true }) + '</form>';
  modal({
    title: existing ? 'تعديل موكل' : 'موكل جديد', body, okText: 'حفظ',
    onOk: async r => {
      const v = formValues(r);
      if (!v.name) { toast('أدخل اسم الموكل'); return false; }
      const rec = Object.assign({}, c, v, { id: c.id || uid(), createdAt: c.createdAt || new Date().toISOString() });
      const i = S.clients.findIndex(x => x.id === rec.id);
      if (i === -1) S.clients.push(rec); else S.clients[i] = rec;
      await dbPut('clients', rec); toast('تم حفظ الموكل');
      if (existing) route(); else location.hash = '#/clients/' + rec.id;
    }
  });
}
function waPhone(phone) {
  let d = String(phone || '').replace(/[^0-9]/g, '');
  if (!d) return '';
  if (d.indexOf('00') === 0) d = d.slice(2);
  if (d.charAt(0) === '0') d = '20' + d.slice(1);
  return d;
}
function renderClientDetail(root, id) {
  const c = clientById(id);
  if (!c) { root.innerHTML = '<div class="card">الموكل غير موجود.</div>'; return; }
  const st = settings();
  const cs = S.cases.filter(x => x.clientId === c.id);
  const caseIds = cs.map(x => x.id);
  const powers = S.powers.filter(p => caseIds.indexOf(p.caseId) !== -1);
  const instr = S.tasks.filter(t => t.clientId === c.id && !t.caseId);
  const tot = cs.reduce((acc, x) => { const f = feesOf(x.id); acc.agreed += f.agreed; acc.paid += f.paid; acc.due += f.due; return acc; }, { agreed: 0, paid: 0, due: 0 });
  const pays = [];
  cs.forEach(x => casePayments(x.id).forEach(p => pays.push({ caseId: x.id, p: p })));
  pays.sort((a, b) => String(b.p.date).localeCompare(String(a.p.date)));
  const wa = waPhone(c.phone);
  const msgTxt = 'تحية طيبة أستاذ ' + (c.name || '') + '، معك مكتب ' + (st.officeName || 'المحاماة') + '.';
  root.innerHTML = '<div class="sectionhead"><div><h1>' + esc(c.name) + '</h1></div>' +
      '<a class="btn out sm" href="#/clients">' + icon('back') + ' الموكلين</a></div>' +
    '<div class="card"><dl class="dl">' +
      '<dt>الهاتف</dt><dd>' + (c.phone ? '<a href="tel:' + esc(c.phone) + '">' + esc(c.phone) + '</a>' : '—') + '</dd>' +
      '<dt>الرقم القومي</dt><dd>' + esc(c.nationalId || '—') + '</dd>' +
      '<dt>العنوان</dt><dd>' + esc(c.address || '—') + '</dd>' +
      '<dt>المهنة</dt><dd>' + esc(c.job || '—') + '</dd>' +
      '<dt>البريد</dt><dd>' + esc(c.email || '—') + '</dd>' +
      '<dt>نوع النزاع</dt><dd>' + esc(c.disputeType || '—') + '</dd>' +
      '<dt>الخصم</dt><dd>' + esc([c.opponentName, c.opponentPhone].filter(Boolean).join(' — ') || '—') + '</dd>' +
      '<dt>ملاحظات</dt><dd>' + esc(c.notes || '—') + '</dd></dl>' +
      '<div class="btnrow no-print"><button class="btn out" id="editClient">' + icon('edit') + ' تعديل</button>' +
      '<button class="btn gold" id="addCaseFor">' + icon('plus') + ' قضية للموكل</button></div></div>' +
    '<div class="grid k3" style="margin-top:12px">' +
      '<div class="kpi"><b>' + money(tot.agreed) + '</b><span>إجمالي المتفق</span></div>' +
      '<div class="kpi"><b>' + money(tot.paid) + '</b><span>المدفوع</span></div>' +
      '<div class="kpi' + (tot.due ? ' warn' : '') + '"><b>' + money(tot.due) + '</b><span>الفاضل</span></div></div>' +
    '<div class="sectionhead"><h2>مراسلة الموكل</h2></div>' +
    '<div class="card no-print"><div class="field full"><label>الرسالة</label><textarea id="msgBody" rows="3">' + esc(msgTxt) + '</textarea></div>' +
      '<div class="btnrow"><button class="btn gold" id="waSend">' + icon('info') + ' واتساب</button>' +
      '<button class="btn out" id="emSend">' + icon('doc') + ' إيميل</button>' +
      (c.phone ? '<a class="btn out" href="tel:' + esc(c.phone) + '">' + icon('info') + ' اتصال</a>' : '') + '</div></div>' +
    '<div class="sectionhead"><h2>القضايا</h2><span class="chip">' + cs.length + '</span></div>' +
    (cs.length ? '<div class="list">' + cs.map(x => '<a class="row" href="#/cases/' + x.id + '"><div class="grow"><span class="t">' + esc(caseTitle(x)) + '</span>' +
      '<span class="s">' + esc([x.type, x.court, x.result].filter(Boolean).join(' · ')) + '</span></div><span class="badge">' + esc(x.status || '') + '</span></a>').join('') + '</div>'
      : '<div class="empty">لا توجد قضايا لهذا الموكل.</div>') +
    '<div class="sectionhead"><h2>التوكيلات</h2><span class="chip">' + powers.length + '</span></div>' +
    (powers.length ? '<div class="list">' + powers.map(p => '<div class="row"><div class="grow"><span class="t">توكيل رقم ' + esc(p.number) + '</span>' +
      '<span class="s">' + esc([fmtDate(p.date), p.authority, p.scope].filter(Boolean).join(' · ')) + '</span></div>' +
      '<span class="badge ' + (p.expiry && diffDays(p.expiry, todayISO()) < 0 ? 'bad' : 'ok') + '">' + (p.expiry ? fmtDate(p.expiry) : 'بدون انتهاء') + '</span></div>').join('') + '</div>'
      : '<div class="empty">لا توجد توكيلات مرتبطة بقضايا هذا الموكل.</div>') +
    '<div class="sectionhead"><h2>أوامر وتكليفات الموكل</h2>' +
      '<button class="btn sm gold no-print" id="addInstr">' + icon('plus') + ' تكليف</button></div>' +
    (instr.length ? '<div class="list">' + instr.map(t => '<div class="row"><div class="grow"><span class="t">' + esc(t.title) + '</span>' +
      '<span class="s">' + (t.dueDate ? fmtDate(t.dueDate) : 'بدون تاريخ') + (t.notes ? ' · ' + esc(t.notes) : '') + '</span></div>' +
      '<span class="badge ' + (t.done ? 'ok' : 'warn') + '">' + (t.done ? 'منفذ' : 'قائم') + '</span></div>').join('') + '</div>'
      : '<div class="empty">لا توجد تكليفات مسجلة.</div>') +
    '<div class="sectionhead"><h2>آخر الدفعات</h2></div>' +
    (pays.length ? '<div class="list">' + pays.slice(0, 8).map(o => '<div class="row"><div class="grow"><span class="t">' + money(o.p.amount) + ' ج.م</span>' +
      '<span class="s">' + fmtDate(o.p.date) + ' — ' + esc(o.p.method || '') + (o.p.receipt ? ' · إيصال ' + esc(o.p.receipt) : '') + '</span></div>' +
      '<span class="badge">' + esc(caseById(o.caseId) ? caseTitle(caseById(o.caseId)) : '') + '</span></div>').join('') + '</div>'
      : '<div class="empty">لا توجد دفعات.</div>');
  $('#editClient', root).addEventListener('click', () => clientForm(c));
  $('#addCaseFor', root).addEventListener('click', () => caseForm({ clientId: c.id }));
  $('#addInstr', root).addEventListener('click', () => taskForm({ clientId: c.id }));
  $('#waSend', root).addEventListener('click', () => {
    if (!wa) { toast('لا يوجد رقم هاتف للموكل'); return; }
    const body = $('#msgBody', root).value || msgTxt;
    window.open('https://wa.me/' + wa + '?text=' + encodeURIComponent(body), '_blank');
  });
  $('#emSend', root).addEventListener('click', () => {
    if (!c.email) { toast('لا يوجد بريد إلكتروني للموكل — أضفه من تعديل'); return; }
    const body = $('#msgBody', root).value || msgTxt;
    location.href = 'mailto:' + c.email + '?subject=' + encodeURIComponent('مكتب ' + (st.officeName || '') ) + '&body=' + encodeURIComponent(body);
  });
}


/* ============================ 23) المحاضر ============================ */
const REPORT_KINDS = ['محضر شرطة', 'محضر إداري', 'محضر جنائي', 'محضر إجراءات'];
const REPORT_STATUS = ['قيد الفحص', 'تحقيق', 'حفظ', 'إحالة للمحكمة', 'منتهي'];
function reportById(id) { return S.reports.find(r => r.id === id) || null; }
function reportTitle(r) { return (r.kind || 'محضر') + (r.number ? ' رقم ' + r.number : ''); }
function renderReports(root, args) {
  if (args && args[0]) { renderReportDetail(root, args[0]); return; }
  root.innerHTML = '<div class="sectionhead"><div><h1>المحاضر</h1><p class="muted" style="margin:0">' + S.reports.length + ' محضر — كل محضر بخط متابعة كامل.</p></div>' +
      '<button class="btn gold" id="addReport">' + icon('plus') + ' محضر</button></div>' +
    '<div class="toolbar"><input type="search" id="rpQ" placeholder="ابحث برقم المحضر أو الموضوع أو القسم"><select id="rpStatus"><option value="all">كل الحالات</option>' +
      REPORT_STATUS.map(x => '<option value="' + x + '">' + x + '</option>').join('') + '</select></div><div id="rpList"></div>';
  const box = $('#rpList', root);
  const paint = () => {
    const q = ($('#rpQ', root).value || '').toLowerCase();
    const st = $('#rpStatus', root).value;
    let list = S.reports.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    if (st !== 'all') list = list.filter(r => r.status === st);
    if (q) list = list.filter(r => [r.number, r.subject, r.place, r.officer, r.reporter, r.accused].some(v => String(v || '').toLowerCase().indexOf(q) !== -1));
    box.innerHTML = list.length ? '<div class="list">' + list.map(r => {
      const cs = r.caseId ? caseById(r.caseId) : null;
      const open = (r.steps || []).filter(x => x.pending).slice(-1)[0];
      return '<a class="row" href="#/reports/' + r.id + '"><div class="grow"><span class="t">' + esc(reportTitle(r)) + '</span>' +
        '<span class="s">' + esc([fmtDate(r.date), r.place, cs ? caseTitle(cs) : ''].filter(Boolean).join(' · ')) + '</span>' +
        (open ? '<span class="s muted">المعلّق: ' + esc(open.pending) + '</span>' : '') + '</div>' +
        '<span class="badge ' + (r.status === 'حفظ' ? 'bad' : r.status === 'منتهي' ? 'ok' : 'gold') + '">' + esc(r.status || '') + '</span></a>';
    }).join('') + '</div>' : '<div class="empty">لا توجد محاضر مسجلة.</div>';
  };
  paint();
  $('#rpQ', root).addEventListener('input', paint);
  $('#rpStatus', root).addEventListener('change', paint);
  $('#addReport', root).addEventListener('click', () => reportForm(null));
}
function reportForm(existing) {
  const r = existing || {};
  const body = '<form class="form" id="rpForm">' +
    field({ id: 'kind', label: 'نوع المحضر', type: 'select', value: r.kind || 'محضر شرطة', options: REPORT_KINDS.map(x => ({ value: x, label: x })) }) +
    field({ id: 'number', label: 'رقم المحضر', value: r.number || '' }) +
    field({ id: 'date', label: 'تاريخ المحضر', type: 'date', value: r.date || todayISO() }) +
    field({ id: 'status', label: 'الحالة', type: 'select', value: r.status || 'قيد الفحص', options: REPORT_STATUS.map(x => ({ value: x, label: x })) }) +
    field({ id: 'place', label: 'القسم أو المركز', value: r.place || '' }) +
    field({ id: 'officer', label: 'اسم المحرر', value: r.officer || '' }) +
    field({ id: 'reporter', label: 'المُبلّغ', value: r.reporter || '' }) +
    field({ id: 'accused', label: 'المشكو ضده', value: r.accused || '' }) +
    field({ id: 'clientId', label: 'الموكل', type: 'select', value: r.clientId || '', options: [{ value: '', label: '— بدون —' }].concat(S.clients.map(x => ({ value: x.id, label: x.name }))) }) +
    field({ id: 'caseId', label: 'القضية', type: 'select', value: r.caseId || '', options: [{ value: '', label: '— بدون —' }].concat(S.cases.map(x => ({ value: x.id, label: caseTitle(x) }))) }) +
    field({ id: 'subject', label: 'الموضوع', type: 'textarea', value: r.subject || '', full: true }) +
    field({ id: 'notes', label: 'ملاحظات', type: 'textarea', value: r.notes || '', full: true }) + '</form>';
  modal({
    title: existing ? 'تعديل محضر' : 'محضر جديد', body, okText: 'حفظ',
    onOk: async r2 => {
      const v = formValues(r2);
      if (!v.number) { toast('أدخل رقم المحضر'); return false; }
      const rec = Object.assign({}, r, v, { id: r.id || uid(), steps: r.steps || [], createdAt: r.createdAt || new Date().toISOString() });
      const i = S.reports.findIndex(x => x.id === rec.id);
      if (i === -1) S.reports.push(rec); else S.reports[i] = rec;
      await dbPut('reports', rec); toast('تم حفظ المحضر');
      if (existing) route(); else location.hash = '#/reports/' + rec.id;
    }
  });
}
function reportStepForm(r) {
  const body = '<form class="form" id="stForm">' +
    field({ id: 'date', label: 'تاريخ الخطوة', type: 'date', value: todayISO() }) +
    field({ id: 'confirmedAt', label: 'تاريخ التأكيد', type: 'date', value: todayISO() }) +
    field({ id: 'text', label: 'الخطوة اللي تمت', type: 'textarea', placeholder: 'مثال: تم استلام صورة رسمية من المحضر', full: true }) +
    field({ id: 'pending', label: 'اللي واقف عليه', value: '', placeholder: 'مثال: انتظار قرار النيابة', full: true }) + '</form>';
  modal({
    title: 'خطوة جديدة في المتابعة', body, okText: 'إضافة',
    onOk: async root => {
      const v = formValues(root);
      if (!v.text && !v.pending) { toast('اكتب الخطوة أو المعلّق'); return false; }
      r.steps = (r.steps || []).concat([{ id: uid(), date: v.date || todayISO(), text: v.text || '', pending: v.pending || '', confirmedAt: v.confirmedAt || '' }]);
      await dbPut('reports', r); toast('تمت إضافة الخطوة'); route();
    }
  });
}
function renderReportDetail(root, id) {
  const r = reportById(id);
  if (!r) { root.innerHTML = '<div class="card">المحضر غير موجود. <a href="#/reports">رجوع</a></div>'; return; }
  const cs = r.caseId ? caseById(r.caseId) : null;
  const cl = r.clientId ? clientById(r.clientId) : (cs && cs.clientId ? clientById(cs.clientId) : null);
  const steps = (r.steps || []).slice().sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const ses = cs ? caseSessions(cs.id).filter(x => diffDays(x.date, todayISO()) >= 0).slice(0, 3) : [];
  const tks = S.tasks.filter(x => (cs && x.caseId === cs.id) || (r.clientId && x.clientId === r.clientId)).filter(x => !x.done).slice(0, 5);
  root.innerHTML = '<div class="sectionhead"><div><h1>' + esc(reportTitle(r)) + '</h1>' +
      '<p class="muted" style="margin:0">' + esc([r.status, fmtDate(r.date), r.place].filter(Boolean).join(' · ')) + '</p></div>' +
      '<a class="btn out sm" href="#/reports">' + icon('back') + ' المحاضر</a></div>' +
    '<div class="card"><dl class="dl">' +
      '<dt>النوع</dt><dd>' + esc(r.kind || '—') + '</dd>' +
      '<dt>الرقم</dt><dd>' + esc(r.number || '—') + '</dd>' +
      '<dt>التاريخ</dt><dd>' + fmtDate(r.date) + '</dd>' +
      '<dt>القسم/المركز</dt><dd>' + esc(r.place || '—') + '</dd>' +
      '<dt>المحرر</dt><dd>' + esc(r.officer || '—') + '</dd>' +
      '<dt>المُبلّغ</dt><dd>' + esc(r.reporter || '—') + '</dd>' +
      '<dt>المشكو ضده</dt><dd>' + esc(r.accused || '—') + '</dd>' +
      '<dt>الموكل</dt><dd>' + (cl ? '<a href="#/clients/' + cl.id + '">' + esc(cl.name) + '</a>' : '—') + '</dd>' +
      '<dt>القضية</dt><dd>' + (cs ? '<a href="#/cases/' + cs.id + '">' + esc(caseTitle(cs)) + '</a>' : '—') + '</dd>' +
      '<dt>الموضوع</dt><dd>' + esc(r.subject || '—') + '</dd>' +
      '<dt>ملاحظات</dt><dd>' + esc(r.notes || '—') + '</dd></dl>' +
      '<div class="btnrow no-print"><button class="btn gold" id="editReport">' + icon('edit') + ' تعديل</button>' +
      '<button class="btn out" id="delReport">' + icon('trash') + ' حذف</button></div></div>' +
    '<div class="sectionhead"><h2>خط المتابعة</h2>' +
      '<button class="btn sm gold no-print" id="addStep">' + icon('plus') + ' خطوة</button></div>' +
    (steps.length ? '<div class="card"><ol class="steps">' + steps.map((x, i) => '<li><span class="n">' + (i + 1) + '</span><span><b>' + fmtDate(x.date) + '</b>' +
        (x.confirmedAt ? ' <span class="muted">· تأكيد ' + fmtDate(x.confirmedAt) + '</span>' : '') +
        (x.text ? '<br>' + esc(x.text) : '') +
        (x.pending ? '<br><span class="muted">المعلّق: ' + esc(x.pending) + '</span>' : '') + '</span></li>').join('') + '</ol></div>'
      : '<div class="empty">لا توجد خطوات متابعة بعد.</div>') +
    '<div class="sectionhead"><h2>المرفقات</h2></div>' +
    '<div class="card"><div class="btnrow no-print" style="margin-bottom:10px"><label class="btn gold" style="margin:0">' + icon('upload') + ' رفع مرفق <input type="file" id="rpDoc" hidden></label></div><div id="rpDocs"></div></div>' +
    '<div class="sectionhead"><h2>مرتبط</h2></div>' +
    ((ses.length || tks.length) ? '<div class="list">' +
        ses.map(x => '<a class="row" href="#/cases/' + cs.id + '/sessions"><div class="grow"><span class="t">جلسة ' + fmtDate(x.date) + '</span><span class="s">' + esc([x.purpose, x.court].filter(Boolean).join(' · ')) + '</span></div><span class="badge gold">قادمة</span></a>').join('') +
        tks.map(x => '<div class="row"><div class="grow"><span class="t">' + esc(x.title) + '</span><span class="s">' + (x.dueDate ? fmtDate(x.dueDate) : 'بدون تاريخ') + '</span></div><span class="badge warn">مهمة</span></div>').join('') +
      '</div>' : '<div class="empty">لا توجد جلسات أو مهام مرتبطة.</div>');
  renderDocList($('#rpDocs', root), r.caseId, r.id);
  $('#rpDoc', root).addEventListener('change', e => { const f = e.target.files[0]; if (f) saveDocument(f, r.caseId || '', () => renderDocList($('#rpDocs', root), r.caseId, r.id), r.id); e.target.value = ''; });
  $('#addStep', root).addEventListener('click', () => reportStepForm(r));
  $('#editReport', root).addEventListener('click', () => reportForm(r));
  $('#delReport', root).addEventListener('click', () => confirmDialog('حذف المحضر «' + reportTitle(r) + '»؟', async () => {
    S.reports = S.reports.filter(x => x.id !== r.id); await dbDel('reports', r.id); toast('تم الحذف'); location.hash = '#/reports';
  }, 'حذف'));
}

/* ============================ 21) الأجندة القضائية ============================ */
let AG_VIEW = 'week';
let AG_ANCHOR = null;
function agRange(view, anchor) {
  const d = parseISO(anchor);
  if (view === 'day') return [anchor, anchor];
  if (view === 'week') { const start = addDays(anchor, -((d.getDay() + 1) % 7)); return [start, addDays(start, 6)]; }
  return [toISO(new Date(d.getFullYear(), d.getMonth(), 1)), toISO(new Date(d.getFullYear(), d.getMonth() + 1, 0))];
}
function agShift(view, anchor, dir) {
  const d = parseISO(anchor);
  if (view === 'day') return addDays(anchor, dir);
  if (view === 'week') return addDays(anchor, 7 * dir);
  return toISO(new Date(d.getFullYear(), d.getMonth() + dir, 1));
}
function agLabel(view, from, to) {
  if (view === 'day') return fmtDateDay(from);
  if (view === 'week') return fmtDate(from) + ' — ' + fmtDate(to);
  return AR_MONTHS[parseISO(from).getMonth()] + ' ' + parseISO(from).getFullYear();
}
function renderAgenda(root) {
  if (!AG_ANCHOR) AG_ANCHOR = todayISO();
  const t = todayISO();
  const r = agRange(AG_VIEW, AG_ANCHOR);
  const from = r[0], to = r[1];
  const items = [];
  S.sessions.forEach(s => { if (s.date >= from && s.date <= to && s.status !== 'canceled') items.push({ date: s.date, type: 'session', rec: s }); });
  S.deadlines.forEach(d => { if (d.dueDate >= from && d.dueDate <= to) items.push({ date: d.dueDate, type: 'deadline', rec: d }); });
  items.sort((a, b) => a.date.localeCompare(b.date) || String(a.rec.time || '').localeCompare(String(b.rec.time || '')));
  const days = {};
  items.forEach(i => { (days[i.date] = days[i.date] || []).push(i); });
  const keys = Object.keys(days).sort();
  root.innerHTML =
    '<div class="sectionhead"><div><h1>الأجندة القضائية</h1><p class="muted" style="margin:0">كل جلسات المكتب ومواعيد الطعن في شاشة واحدة.</p></div>' +
      '<button class="btn gold no-print" id="agNew">' + icon('plus') + ' جلسة</button></div>' +
    '<div class="tabs" id="agTabs">' + [['day', 'يومي'], ['week', 'أسبوعي'], ['month', 'شهري']].map(p =>
      '<a href="#" data-view="' + p[0] + '" class="' + (AG_VIEW === p[0] ? 'active' : '') + '">' + p[1] + '</a>').join('') + '</div>' +
    '<div class="card" style="display:flex;align-items:center;gap:10px;justify-content:space-between">' +
      '<button class="btn sm out no-print" id="agPrev" aria-label="السابق">' + icon('next') + '</button>' +
      '<div style="text-align:center;flex:1"><b>' + esc(agLabel(AG_VIEW, from, to)) + '</b>' +
      '<div style="margin-top:6px"><button class="btn sm out no-print" id="agToday">اليوم</button></div></div>' +
      '<button class="btn sm out no-print" id="agNext" aria-label="التالي">' + icon('back') + '</button></div>' +
    '<div id="agList"></div>';
  const box = $('#agList', root);
  if (!keys.length) box.innerHTML = '<div class="empty">لا توجد جلسات أو مواعيد في هذه الفترة.</div>';
  else box.innerHTML = keys.map(k => {
    const rows = days[k];
    return '<div class="sectionhead" style="margin-top:14px"><h2 style="font-size:16px">' + esc(fmtDateDay(k)) + '</h2>' +
      (k === t ? '<span class="badge bad">اليوم</span>' : '<span class="chip">' + rows.length + '</span>') + '</div>' +
      '<div class="list">' + rows.map(i => {
        if (i.type === 'session') {
          const s = i.rec; const cs = caseById(s.caseId); const cl = cs && cs.clientId ? clientById(cs.clientId) : null;
          return '<a class="row" href="#/cases/' + (cs ? cs.id : '') + '/sessions"><div class="grow"><span class="t">' + esc(cs ? caseTitle(cs) : 'جلسة') + '</span>' +
            '<span class="s">' + esc([s.time, s.court || (cs ? cs.court : ''), cl ? cl.name : ''].filter(Boolean).join(' · ')) + '</span>' +
            (s.pending ? '<span class="s muted">المعلّق: ' + esc(s.pending) + '</span>' : '') + '</div>' +
            '<span class="badge ' + (s.status === 'postponed' ? 'warn' : 'gold') + '">' + (s.status === 'postponed' ? 'مؤجلة' : 'جلسة') + '</span></a>';
        }
        const d = i.rec; const cs = caseById(d.caseId);
        return '<a class="row" href="#/cases/' + (d.caseId || '') + '/appeals"><div class="grow"><span class="t">' + esc(d.label || 'موعد طعن') + '</span>' +
          '<span class="s">' + esc([cs ? caseTitle(cs) : '', d.article].filter(Boolean).join(' · ')) + '</span></div>' +
          '<span class="badge warn">طعن</span></a>';
      }).join('') + '</div>';
  }).join('');
  $$('#agTabs a', root).forEach(a => a.addEventListener('click', e => { e.preventDefault(); AG_VIEW = a.dataset.view; renderAgenda(root); }));
  $('#agPrev', root).addEventListener('click', () => { AG_ANCHOR = agShift(AG_VIEW, AG_ANCHOR, -1); renderAgenda(root); });
  $('#agNext', root).addEventListener('click', () => { AG_ANCHOR = agShift(AG_VIEW, AG_ANCHOR, 1); renderAgenda(root); });
  $('#agToday', root).addEventListener('click', () => { AG_ANCHOR = todayISO(); renderAgenda(root); });
  $('#agNew', root).addEventListener('click', () => sessionForm(null));
}

/* ============================ 15) المستندات ============================ */
function saveDocument(file, caseId, done, reportId) {
  const reader = new FileReader();
  reader.onload = async () => {
    const rec = { id: uid(), caseId: caseId || '', reportId: reportId || '', name: file.name, type: file.type || 'application/octet-stream', size: file.size, blob: new Blob([reader.result], { type: file.type }), createdAt: new Date().toISOString() };
    S.documents.push(rec);
    await dbPut('documents', rec);
    toast('تم حفظ المستند على الجهاز'); if (done) done();
  };
  reader.readAsArrayBuffer(file);
}
function renderDocList(box, caseId, reportId) {
  if (!box) return;
  let rows = S.documents.slice();
  if (reportId) rows = rows.filter(d => d.reportId === reportId);
  else if (caseId) rows = rows.filter(d => d.caseId === caseId);
  rows.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  if (!rows.length) { box.innerHTML = '<div class="empty">لا توجد مستندات.</div>'; return; }
  box.innerHTML = '<div class="list">' + rows.map(d => {
    const c = d.caseId ? caseById(d.caseId) : null;
    const ext = (d.name.split('.').pop() || '').toUpperCase().slice(0, 4);
    return '<div class="doc-item"><span class="ext">' + esc(ext) + '</span>' +
      '<div class="grow" style="flex:1;min-width:0"><b style="font-weight:500;display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(d.name) + '</b>' +
      '<span class="s muted">' + Math.round((d.size || 0) / 1024) + ' كيلوبايت' + (c ? ' · ' + esc(caseTitle(c)) : '') + '</span></div>' +
      '<button class="btn sm out" data-view="' + d.id + '">معاينة</button>' +
      '<button class="btn sm out" data-dl="' + d.id + '">' + icon('download') + '</button>' +
      '<button class="btn sm danger" data-del="' + d.id + '">' + icon('trash') + '</button></div>';
  }).join('') + '</div>';
  $$('[data-view]', box).forEach(b => b.addEventListener('click', () => previewDoc(b.dataset.view)));
  $$('[data-dl]', box).forEach(b => b.addEventListener('click', () => downloadDoc(b.dataset.dl)));
  $$('[data-del]', box).forEach(b => b.addEventListener('click', () => {
    const d = S.documents.find(x => x.id === b.dataset.del); if (!d) return;
    confirmDialog('حذف المستند «' + d.name + '» نهائيًا؟', async () => {
      S.documents = S.documents.filter(x => x.id !== d.id); await dbDel('documents', d.id); toast('تم الحذف'); route();
    }, 'حذف');
  }));
}
function previewDoc(id) {
  const d = S.documents.find(x => x.id === id); if (!d) return;
  const url = URL.createObjectURL(d.blob);
  const isImg = /^image\//.test(d.type), isPdf = /pdf/.test(d.type);
  modal({
    title: d.name, okText: '',
    body: isImg ? '<img src="' + url + '" alt="" style="max-width:100%;border-radius:10px">'
      : isPdf ? '<iframe src="' + url + '" style="width:100%;height:65vh;border:0;border-radius:10px"></iframe>'
      : '<p class="muted">لا يمكن معاينة هذا النوع داخل التطبيق. استخدم زر التحميل.</p>' +
        '<div class="btnrow"><a class="btn gold" href="' + url + '" download="' + esc(d.name) + '">تحميل الملف</a></div>'
  });
}
function downloadDoc(id) {
  const d = S.documents.find(x => x.id === id); if (!d) return;
  const url = URL.createObjectURL(d.blob);
  const a = document.createElement('a'); a.href = url; a.download = d.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
function renderDocuments(root) {
  root.innerHTML = '<div class="sectionhead"><div><h1>المستندات</h1><p class="muted" style="margin:0">ملفات محفوظة على جهازك، ومربوطة بالقضايا.</p></div>' +
      '<label class="btn gold" style="margin:0">' + icon('upload') + ' رفع مستند <input type="file" id="docInput" hidden></label></div>' +
    '<div class="card"><form class="form" id="docForm">' +
      field({ id: 'caseId', label: 'ربط بقضية', type: 'select', value: '', options: [{ value: '', label: '— بدون ربط —' }].concat(S.cases.map(c => ({ value: c.id, label: caseTitle(c) }))), full: true }) +
    '</form><p class="muted" style="margin:8px 0 0">اختار القضية الأول لو الملف تابع لقضية، وبعدين اضغط «رفع مستند».</p></div>' +
    '<div id="docList" style="margin-top:12px"></div>';
  renderDocList($('#docList', root), '');
  $('#docInput', root).addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return;
    const caseId = $('#caseId', root).value;
    saveDocument(f, caseId, () => renderDocList($('#docList', root), ''));
    e.target.value = '';
  });
}

/* ============================ 16) الأتعاب ============================ */
function feeForm(caseId) {
  const f = feeOf(caseId) || {};
  const c = caseById(caseId);
  modal({
    title: 'اتفاق الأتعاب — ' + (c ? caseTitle(c) : ''), okText: 'حفظ',
    body: '<form class="form" id="feeForm">' +
      field({ id: 'agreed', label: 'المبلغ المتفق عليه (ج.م)', type: 'number', value: f.agreed || 0 }) +
      field({ id: 'dueDate', label: 'تاريخ استحقاق الدفعة', type: 'date', value: f.dueDate || '' }) +
      field({ id: 'notes', label: 'ملاحظات', type: 'textarea', value: f.notes || '', full: true }) + '</form>',
    onOk: async r => {
      const v = formValues(r);
      const rec = Object.assign({}, f, v, { id: f.id || uid(), caseId, agreed: Number(v.agreed) || 0 });
      const i = S.fees.findIndex(x => x.id === rec.id);
      if (i === -1) S.fees.push(rec); else S.fees[i] = rec;
      await dbPut('fees', rec); toast('تم حفظ اتفاق الأتعاب'); route();
    }
  });
}
function paymentForm(caseId) {
  const c = caseById(caseId);
  modal({
    title: 'تسجيل دفعة — ' + (c ? caseTitle(c) : ''), okText: 'تسجيل',
    body: '<form class="form" id="payForm">' +
      field({ id: 'amount', label: 'المبلغ (ج.م)', type: 'number', value: '' }) +
      field({ id: 'date', label: 'تاريخ الدفعة', type: 'date', value: todayISO() }) +
      field({ id: 'method', label: 'طريقة الدفع', type: 'select', value: 'نقدي', options: ['نقدي', 'تحويل بنكي', 'محفظة إلكترونية', 'شيك', 'أخرى'].map(x => ({ value: x, label: x })) }) +
      field({ id: 'receipt', label: 'رقم الإيصال', value: '' }) +
      field({ id: 'note', label: 'ملاحظات', value: '' }) + '</form>',
    onOk: async r => {
      const v = formValues(r);
      const amount = Number(v.amount);
      if (!amount || amount <= 0) { toast('أدخل مبلغًا صحيحًا'); return false; }
      const rec = { id: uid(), caseId, amount, date: v.date || todayISO(), method: v.method, receipt: v.receipt || '', note: v.note, createdAt: new Date().toISOString() };
      S.payments.push(rec); await dbPut('payments', rec); toast('تم تسجيل الدفعة'); route();
    }
  });
}
function renderPayList(box, caseId) {
  if (!box) return;
  const rows = casePayments(caseId).slice().reverse();
  if (!rows.length) { box.innerHTML = '<div class="empty">لا توجد دفعات مسجلة.</div>'; return; }
  box.innerHTML = '<div class="list">' + rows.map(p => '<div class="row"><div class="grow"><span class="t">' + money(p.amount) + ' ج.م</span>' +
    '<span class="s">' + fmtDate(p.date) + ' — ' + esc(p.method || '') + (p.receipt ? ' · إيصال ' + esc(p.receipt) : '') + (p.note ? ' · ' + esc(p.note) : '') + '</span></div>' +
    '<button class="btn sm danger" data-delpay="' + p.id + '">' + icon('trash') + '</button></div>').join('') + '</div>';
  $$('[data-delpay]', box).forEach(b => b.addEventListener('click', () => {
    const p = S.payments.find(x => x.id === b.dataset.delpay); if (!p) return;
    confirmDialog('حذف الدفعة؟', async () => { S.payments = S.payments.filter(x => x.id !== p.id); await dbDel('payments', p.id); route(); }, 'حذف');
  }));
}
function renderFees(root) {
  const rows = S.cases.map(c => ({ c, f: feesOf(c.id) })).sort((a, b) => b.f.due - a.f.due);
  const tot = rows.reduce((acc, r) => { acc.agreed += r.f.agreed; acc.paid += r.f.paid; acc.due += r.f.due; return acc; }, { agreed: 0, paid: 0, due: 0 });
  root.innerHTML = '<div class="sectionhead"><div><h1>الأتعاب</h1><p class="muted" style="margin:0">المتفق والمدفوع والمتأخر لكل قضية.</p></div>' +
      '<button class="btn out" id="expFees">' + icon('download') + ' CSV</button></div>' +
    '<div class="grid k3">' +
      '<div class="kpi"><b>' + money(tot.agreed) + '</b><span>إجمالي المتفق</span></div>' +
      '<div class="kpi"><b>' + money(tot.paid) + '</b><span>إجمالي المدفوع</span></div>' +
      '<div class="kpi' + (tot.due ? ' warn' : '') + '"><b>' + money(tot.due) + '</b><span>إجمالي المتأخر</span></div></div>' +
    '<div class="sectionhead"><h2>حسب القضية</h2></div><div id="feeList"></div>';
  const box = $('#feeList', root);
  $('#expFees', root).addEventListener('click', () => exportCsv('fees'));
  if (!rows.length) { box.innerHTML = '<div class="empty">لا توجد قضايا بعد.</div>'; return; }
  box.innerHTML = '<div class="list">' + rows.map(r => {
    const pct = r.f.agreed ? Math.min(100, Math.round(r.f.paid / r.f.agreed * 100)) : 0;
    return '<div class="row"><div class="grow"><span class="t">' + esc(caseTitle(r.c)) + '</span>' +
      '<span class="s">متفق ' + money(r.f.agreed) + ' · مدفوع ' + money(r.f.paid) + ' · متأخر ' + money(r.f.due) + '</span>' +
      '<div class="progress" style="margin-top:6px"><i style="width:' + pct + '%"></i></div></div>' +
      '<a class="btn sm out" href="#/cases/' + r.c.id + '/fees">إدارة</a></div>';
  }).join('') + '</div>';
  $('#expFees', root).addEventListener('click', () => exportCsv('fees'));
}

/* ============================ 17) التوكيلات ============================ */
function renderPowers(root) {
  const rows = S.powers.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  root.innerHTML = '<div class="sectionhead"><div><h1>التوكيلات</h1><p class="muted" style="margin:0">رقم التوكيل ونطاقه وتاريخ الانتهاء والتجديد.</p></div>' +
      '<button class="btn gold" id="addPower">' + icon('plus') + ' توكيل</button></div><div id="pwList"></div>';
  const box = $('#pwList', root);
  $('#addPower', root).addEventListener('click', () => powerForm(null));
  if (!rows.length) { box.innerHTML = '<div class="empty">لا توجد توكيلات مسجلة.</div>'; return; }
  box.innerHTML = '<div class="list">' + rows.map(p => {
    const c = p.caseId ? caseById(p.caseId) : null;
    const d = p.expiry ? diffDays(p.expiry, todayISO()) : null;
    const cls = d == null ? '' : d < 0 ? 'bad' : d <= 30 ? 'warn' : 'ok';
    const lbl = d == null ? 'بدون انتهاء' : d < 0 ? 'منتهي منذ ' + Math.abs(d) + ' يوم' : 'ينتهي بعد ' + d + ' يوم';
    return '<div class="row"><div class="grow"><span class="t">توكيل رقم ' + esc(p.number || '—') + (p.authority ? ' — ' + esc(p.authority) : '') + '</span>' +
      '<span class="s">' + esc([p.date ? fmtDate(p.date) : '', p.scope || '', c ? caseTitle(c) : ''].filter(Boolean).join(' · ')) + '</span></div>' +
      '<div class="inline"><span class="badge ' + cls + '">' + lbl + '</span><button class="btn sm out" data-edit="' + p.id + '">' + icon('edit') + '</button></div></div>';
  }).join('') + '</div>';
  $('#addPower', root).addEventListener('click', () => powerForm(null));
  $$('[data-edit]', box).forEach(b => b.addEventListener('click', () => powerForm(S.powers.find(x => x.id === b.dataset.edit))));
}
function powerForm(existing) {
  const p = existing || {};
  modal({
    title: existing ? 'تعديل توكيل' : 'توكيل جديد', okText: 'حفظ',
    body: '<form class="form" id="pwForm">' +
      field({ id: 'number', label: 'رقم التوكيل', value: p.number || '' }) +
      field({ id: 'date', label: 'تاريخ التوكيل', type: 'date', value: p.date || '' }) +
      field({ id: 'authority', label: 'جهة التوثيق', value: p.authority || '', placeholder: 'مكتب توثيق / الشهر العقاري' }) +
      field({ id: 'scope', label: 'نطاق الصلاحية', value: p.scope || '' }) +
      field({ id: 'expiry', label: 'تاريخ الانتهاء', type: 'date', value: p.expiry || '' }) +
      field({ id: 'renewalDate', label: 'تاريخ التجديد', type: 'date', value: p.renewalDate || '' }) +
      field({ id: 'caseId', label: 'القضية', type: 'select', value: p.caseId || '', options: [{ value: '', label: '— بدون —' }].concat(S.cases.map(c => ({ value: c.id, label: caseTitle(c) }))) }) +
      field({ id: 'notes', label: 'ملاحظات', type: 'textarea', value: p.notes || '', full: true }) + '</form>',
    onOk: async r => {
      const v = formValues(r);
      if (!v.number) { toast('أدخل رقم التوكيل'); return false; }
      const rec = Object.assign({}, p, v, { id: p.id || uid(), createdAt: p.createdAt || new Date().toISOString() });
      const i = S.powers.findIndex(x => x.id === rec.id);
      if (i === -1) S.powers.push(rec); else S.powers[i] = rec;
      await dbPut('powers', rec); toast('تم حفظ التوكيل'); route();
    }
  });
}
function renderCasePrint(root, parts) {
  const c = caseById(parts && parts[0]); const st = settings();
  if (!c) { root.innerHTML = '<div class="card">القضية غير موجودة.</div>'; return; }
  const cl = c.clientId ? clientById(c.clientId) : null;
  const ses = caseSessions(c.id);
  const dls = S.deadlines.filter(d => d.caseId === c.id);
  const f = feesOf(c.id);
  root.innerHTML = '<div class="printhead"><h1>' + esc(st.officeName) + '</h1><div class="sub">تقرير قضية — ' + fmtDate(todayISO()) + '</div></div>' +
    '<div class="card"><h2 style="margin-top:0">' + esc(caseTitle(c)) + '</h2><dl class="dl">' +
    '<dt>المحكمة</dt><dd>' + esc([c.court, c.circuit].filter(Boolean).join(' — ') || '—') + '</dd>' +
    '<dt>نوع ودرجة</dt><dd>' + esc([c.type, c.degree].filter(Boolean).join(' — ') || '—') + '</dd>' +
    '<dt>الموكل</dt><dd>' + esc(cl ? cl.name : '—') + ' — ' + esc(c.clientRole || '') + '</dd>' +
    '<dt>الخصم</dt><dd>' + esc(c.opponent || '—') + '</dd>' +
    '<dt>الحالة</dt><dd>' + esc(c.status || '—') + '</dd>' +
    '<dt>الموضوع</dt><dd>' + esc(c.subject || '—') + '</dd>' +
    '<dt>الأتعاب</dt><dd>متفق ' + money(f.agreed) + ' · مدفوع ' + money(f.paid) + ' · متأخر ' + money(f.due) + '</dd></dl>' +
    '<div class="hr"></div><h3>الجلسات</h3>' + (ses.length ? '<ol class="steps">' + ses.map(s => '<li><span class="n">•</span><span>' + fmtDate(s.date) + (s.purpose ? ' — ' + esc(s.purpose) : '') + (s.decision ? ' — ' + esc(s.decision) : '') + '</span></li>').join('') + '</ol>' : '<p class="muted">لا توجد جلسات.</p>') +
    '<h3>مواعيد الطعن</h3>' + (dls.length ? '<ol class="steps">' + dls.map(d => '<li><span class="n">•</span><span>' + esc(d.label || '') + ' — آخر يوم: ' + fmtDate(d.dueDate) + '</span></li>').join('') + '</ol>' : '<p class="muted">لا توجد.</p>') +
    '<div class="btnrow no-print"><button class="btn gold" onclick="window.print()">' + icon('print') + ' طباعة / PDF</button><a class="btn out" href="#/cases/' + c.id + '">رجوع</a></div></div>';
  setTimeout(() => { try { window.print(); } catch (e) {} }, 300);
}

/* ============================ 18) مكتبة الصيغ ============================ */
const SEED_TEMPLATES = [
  { id: 'tpl-1', category: 'مدني', title: 'صحيفة دعوى مطالبة مالية', builtin: true, body:
`أنه في يوم {{التاريخ}} الموافق ………، أمام محكمة {{المحكمة}}،
أقام المدعي {{اسم المدعي}}، المقيم {{عنوان المدعي}}،
ضد المدعى عليه {{اسم المدعى عليه}}، المقيم {{عنوان المدعى عليه}}،
الدعوى رقم {{رقم القضية}} لسنة {{السنة}}.

الوقائع:
{{الوقائع}}

الأساس القانوني: أحكام القانون المدني والقانون التجاري بشأن الالتزامات والعقود.

الطلبات:
١) إلزام المدعى عليه بأن يؤدي للمدعي مبلغًا مقداره {{المبلغ}} جنيهًا مصريًا.
٢) إلزام المدعى عليه بالمصروفات ومقابل أتعاب المحاماة.
٣) أي طلبات أخرى تراها المحكمة.

وكيل المدعي: المحامي / محمد هيكل` },
  { id: 'tpl-2', category: 'مدني', title: 'طلب تأجيل الجلسة لسماع الشهود', builtin: true, body:
`إلى محكمة {{المحكمة}} — الدائرة {{الدائرة}}
في القضية رقم {{رقم القضية}} لسنة {{السنة}}

مقدمة من: {{اسم مقدم الطلب}} — وكيل {{صفة مقدم الطلب}}

الطلب:
يلتمس مقدم الطلب تأجيل نظر الدعوى لجلسة تالية لسماع شهود الواقعة، وهم: {{أسماء الشهود}}، وذلك لتعذر حضورهم في جلسة اليوم.

مع كامل الاحترام والتقدير.
{{التاريخ}}
الوكيل: المحامي / محمد هيكل` },
  { id: 'tpl-3', category: 'جنائي', title: 'شكوى إلى قسم الشرطة', builtin: true, body:
`إلى السيد مأمور قسم {{القسم}}
تحية طيبة وبعد،

أتقدم أنا/ {{اسم المشتكي}}، المقيم {{عنوان المشتكي}}، حامل الرقم القومي {{الرقم القومي}}،
بشكوى ضد {{اسم المشكو في حقه}}، المقيم {{عنوان المشكو في حقه}}،

موضوع الشكوى:
{{موضوع الشكوى}}

وذلك على النحو المبين بالأوراق والمستندات المرفقة.

وعليه، ألتمس اتخاذ الإجراءات القانونية اللازمة، وتحرير محضر بالواقعة.

مقدم الشكوى: {{اسم المشتكي}}
{{التاريخ}}` },
  { id: 'tpl-4', category: 'نيابة', title: 'مذكرة إلى النيابة العامة', builtin: true, body:
`إلى السيد المحامي العام / رئيس النيابة الكلية
مكتب النيابة العامة بـ {{الجهة}}

الموضوع: {{موضوع المذكرة}}
المتهم: {{اسم المتهم}}
القضية رقم {{رقم القضية}} لسنة {{السنة}}

الوقائع:
{{الوقائع}}

الدفاع:
{{الدفاع}}

الطلبات:
{{الطلبات}}

وتفضلوا بقبول فائق الاحترام.
المحامي / محمد هيكل
{{التاريخ}}` },
  { id: 'tpl-5', category: 'مدني', title: 'إنذار رسمي على يد محضر', builtin: true, body:
`إنذار رسمي على يد محضر

المنذِر: {{اسم المنذر}}، المقيم {{عنوان المنذر}}.
المنذَر إليه: {{اسم المنذر إليه}}، المقيم {{عنوان المنذر إليه}}.

الموضوع: {{موضوع الإنذار}}

ننذركم بموجب هذا الإنذار بـ {{مضمون الإنذار}}، وذلك خلال مدة {{المدة}} من تاريخ استلامكم هذا الإنذار، وإلا اضطررنا لاتخاذ كافة الإجراءات القانونية قبل تاريخ {{التاريخ}}.

المنذِر: {{اسم المنذر}}` },
  { id: 'tpl-6', category: 'أسرة', title: 'دعوى نفقة', builtin: true, body:
`أنه في يوم {{التاريخ}}، أمام محكمة الأسرة بـ {{المحكمة}}،
أقامت المدعية {{اسم المدعية}}، المقيمة {{عنوان المدعية}}،
ضد المدعى عليه {{اسم المدعى عليه}}، المقيم {{عنوان المدعى عليه}}،
الدعوى رقم {{رقم القضية}} لسنة {{السنة}}.

الوقائع:
{{الوقائع}}

الطلبات:
١) الحكم بفرض نفقة شهرية للمدعية والصغار مقدارها {{المبلغ}} جنيهًا شهريًا.
٢) إلزام المدعى عليه بالمصروفات ومقابل أتعاب المحاماة.

الوكيل: المحامي / محمد هيكل` }
];

function renderTemplates(root) {
  const cats = [];
  S.templates.forEach(t => { if (cats.indexOf(t.category) === -1) cats.push(t.category); });
  root.innerHTML = '<div class="sectionhead"><div><h1>مكتبة الصيغ</h1><p class="muted" style="margin:0">طلبات ودعاوى جاهزة — تعبّي الحقول وتطبع على ورقة A4 بشعار المكتب.</p></div>' +
      '<button class="btn gold" id="addTpl">' + icon('plus') + ' صيغة</button></div>' +
    (cats.length ? cats.map(cat => '<div class="sectionhead"><h2>' + esc(cat) + '</h2><span class="chip">' + S.templates.filter(t => t.category === cat).length + '</span></div>' +
      '<div class="list">' + S.templates.filter(t => t.category === cat).map(t => '<div class="row"><div class="grow"><span class="t">' + esc(t.title) + '</span>' +
        '<span class="s">' + (t.builtin ? 'صيغة جاهزة' : 'صيغة مخصصة') + '</span></div>' +
        '<div class="inline"><button class="btn sm gold" data-fill="' + t.id + '">تعبئة</button>' +
        '<button class="btn sm out" data-edit="' + t.id + '">' + icon('edit') + '</button></div></div>').join('') + '</div>').join('')
      : '<div class="empty">لا توجد صيغ. اضغط «صيغة» لإضافة واحدة.</div>');
  $('#addTpl', root).addEventListener('click', () => templateForm(null));
  $$('[data-fill]', root).forEach(b => b.addEventListener('click', () => fillTemplate(S.templates.find(t => t.id === b.dataset.fill))));
  $$('[data-edit]', root).forEach(b => b.addEventListener('click', () => templateForm(S.templates.find(t => t.id === b.dataset.edit))));
}
function placeholdersOf(body) {
  const out = [];
  String(body || '').replace(/\{\{([^}]+)\}\}/g, (m, p) => { const k = p.trim(); if (out.indexOf(k) === -1) out.push(k); return m; });
  return out;
}
function fillTemplate(t) {
  if (!t) return;
  const keys = placeholdersOf(t.body);
  const body = '<form class="form" id="fillForm">' + keys.map((k, i) =>
    field({ id: 'ph' + i, label: k, value: '', full: k.length > 16 })).join('') + '</form>';
  modal({
    title: 'تعبئة: ' + t.title, body, okText: 'معاينة وطبع',
    onOk: r => {
      let text = t.body;
      keys.forEach((k, i) => {
        const el = $('#f_ph' + i, r);
        const v = (el && el.value) || '…………';
        text = text.split('{{' + k + '}}').join(v);
      });
      window.__tpl = { title: t.title, body: text };
      location.hash = '#/printtpl/' + t.id;
    }
  });
}
function templateForm(existing) {
  const t = existing || { category: 'مدني' };
  modal({
    title: existing ? 'تعديل صيغة' : 'صيغة جديدة', okText: 'حفظ',
    body: '<form class="form" id="tplForm">' +
      field({ id: 'title', label: 'عنوان الصيغة', value: t.title || '', full: true }) +
      field({ id: 'category', label: 'التصنيف', value: t.category || 'مدني' }) +
      field({ id: 'body', label: 'نص الصيغة (استخدم {{الحقل}} للحقول اللي تتعبأ)', type: 'textarea', value: t.body || '', full: true }) + '</form>',
    onOk: async r => {
      const v = formValues(r);
      if (!v.title || !v.body) { toast('أدخل العنوان والنص'); return false; }
      const rec = { id: t.id || uid(), title: v.title, category: v.category || 'مدني', body: v.body, builtin: !!t.builtin, createdAt: t.createdAt || new Date().toISOString() };
      const i = S.templates.findIndex(x => x.id === rec.id);
      if (i === -1) S.templates.push(rec); else S.templates[i] = rec;
      await dbPut('templates', rec); toast('تم حفظ الصيغة'); route();
    }
  });
}
function renderTemplatePrint(root) {
  const st = settings(), tpl = window.__tpl;
  if (!tpl) { root.innerHTML = '<div class="card">لا توجد صيغة للطبع.</div>'; return; }
  root.innerHTML = '<div class="a4"><div class="a4-head"><div class="a4-office"><h1>' + esc(st.officeName) + '</h1>' +
    '<div class="sub">محامٍ بالاستئناف — محمد هيكل</div></div><img src="logo.webp" alt=""></div>' +
    '<h2 class="a4-title">' + esc(tpl.title) + '</h2>' +
    '<div class="a4-body">' + esc(tpl.body).replace(/\n/g, '<br>') + '</div>' +
    '<div class="a4-sign">توقيع المحامي<br><span></span></div></div>' +
    '<div class="btnrow no-print" style="margin-top:12px"><button class="btn gold" onclick="window.print()">' + icon('print') + ' طباعة / PDF</button>' +
    '<a class="btn out" href="#/templates">رجوع</a></div>';
  setTimeout(() => { try { window.print(); } catch (e) {} }, 300);
}

/* ============================ 19) CSV ============================ */
function csvEscape(v) { const s = String(v == null ? '' : v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
function exportCsv(kind) {
  const maps = {
    cases: { rows: S.cases.map(c => Object.assign({}, c, { client: c.clientId ? clientName(c.clientId) : '' })), cols: [['caseNo', 'رقم القضية'], ['year', 'السنة'], ['caseDate', 'تاريخ القضية'], ['type', 'النوع'], ['degree', 'الدرجة'], ['court', 'المحكمة'], ['circuit', 'الدائرة'], ['client', 'الموكل'], ['clientRole', 'صفة الموكل'], ['opponent', 'الخصم'], ['status', 'الحالة'], ['subject', 'الموضوع'], ['notes', 'ملاحظات']] },
    clients: { rows: S.clients, cols: [['name', 'الاسم'], ['phone', 'الهاتف'], ['nationalId', 'الرقم القومي'], ['job', 'المهنة'], ['address', 'العنوان'], ['opponentName', 'اسم الخصم'], ['opponentPhone', 'هاتف الخصم'], ['notes', 'ملاحظات']] },
    fees: { rows: S.cases.map(c => { const f = feesOf(c.id); return { t: caseTitle(c), agreed: f.agreed, paid: f.paid, due: f.due }; }), cols: [['t', 'القضية'], ['agreed', 'المتفق'], ['paid', 'المدفوع'], ['due', 'المتأخر']] },
    sessions: { rows: S.sessions, cols: [['date', 'التاريخ'], ['time', 'الوقت'], ['court', 'المحكمة'], ['circuit', 'الدائرة'], ['purpose', 'الغرض'], ['decision', 'القرار'], ['status', 'الحالة']] },
    tasks: { rows: S.tasks, cols: [['title', 'المهمة'], ['dueDate', 'الاستحقاق'], ['priority', 'الأولوية'], ['done', 'منتهية']] },
    payments: { rows: S.payments, cols: [['date', 'التاريخ'], ['amount', 'المبلغ'], ['method', 'الطريقة'], ['note', 'ملاحظات']] },
    powers: { rows: S.powers, cols: [['number', 'الرقم'], ['date', 'التاريخ'], ['authority', 'الجهة'], ['scope', 'النطاق'], ['expiry', 'الانتهاء']] },
    deadlines: { rows: S.deadlines, cols: [['label', 'الوصف'], ['basisDate', 'تاريخ الأساس'], ['dueDate', 'آخر يوم'], ['article', 'السند']] }
  };
  const m = maps[kind]; if (!m) return;
  const head = m.cols.map(c => csvEscape(c[1])).join(',');
  const lines = m.rows.map(r => m.cols.map(c => csvEscape(r[c[0]])).join(','));
  const csv = '\ufeff' + [head].concat(lines).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'medad-' + kind + '-' + todayISO() + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
  toast('تم تصدير ' + m.rows.length + ' صف');
}
function parseCsv(text) {
  const rows = []; let cur = '', row = [], q = false;
  text = text.replace(/^\ufeff/, '');
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (ch !== '\r') cur += ch;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(r => r.some(c => String(c).trim() !== ''));
}
function importCsv(kind, file, after) {
  const reader = new FileReader();
  reader.onload = async () => {
    const rows = parseCsv(String(reader.result));
    if (rows.length < 2) { toast('الملف فاضي أو غير صالح'); return; }
    const head = rows[0].map(h => String(h).trim());
    const maps = {
      clients: { name: ['الاسم', 'name'], phone: ['الهاتف', 'phone'], nationalId: ['الرقم القومي', 'nationalId'], job: ['المهنة', 'job'], address: ['العنوان', 'address'], opponentName: ['اسم الخصم', 'opponentName'], opponentPhone: ['هاتف الخصم', 'opponentPhone'], notes: ['ملاحظات', 'notes'] },
      cases: { caseNo: ['رقم القضية', 'caseNo'], year: ['السنة', 'year'], caseDate: ['تاريخ القضية', 'caseDate'], type: ['النوع', 'type'], degree: ['الدرجة', 'degree'], court: ['المحكمة', 'court'], circuit: ['الدائرة', 'circuit'], opponent: ['الخصم', 'opponent'], status: ['الحالة', 'status'], subject: ['الموضوع', 'subject'], notes: ['ملاحظات', 'notes'] }
    };
    const map = maps[kind];
    let added = 0;
    for (const r of rows.slice(1)) {
      const rec = { id: uid(), createdAt: new Date().toISOString() };
      Object.keys(map).forEach(k => {
        const idx = head.findIndex(h => map[k].indexOf(h) !== -1);
        if (idx !== -1) rec[k] = r[idx];
      });
      if (kind === 'clients' && !rec.name) continue;
      if (kind === 'cases' && !rec.caseNo) continue;
      S[kind].push(rec); await dbPut(kind, rec); added++;
    }
    toast('تم استيراد ' + added + ' صف');
    if (after) after(); else route();
  };
  reader.readAsText(file, 'utf-8');
}

/* ============================ 20) البحث ============================ */
function renderSearch(root, args) {
  const q = decodeURIComponent((args && args[0]) || '').trim();
  root.innerHTML = '<div class="sectionhead"><div><h1>نتائج البحث</h1><p class="muted" style="margin:0">' + (q ? '«' + esc(q) + '»' : 'اكتب كلمة في شريط البحث') + '</p></div></div><div id="srBox"></div>';
  const box = $('#srBox', root);
  if (!q) { box.innerHTML = '<div class="empty">ابحث في القضايا، الموكلين، الجلسات، المهام، المستندات، التوكيلات، المحاضر، والمواعيد.</div>'; return; }
  const t = q.toLowerCase();
  const hit = v => String(v == null ? '' : v).toLowerCase().indexOf(t) !== -1;
  const cs = S.cases.filter(c => [c.caseNo, c.year, c.subject, c.court, c.opponent, c.notes].some(hit) || (c.clientId && clientById(c.clientId) && hit(clientById(c.clientId).name)));
  const cls = S.clients.filter(c => [c.name, c.phone, c.nationalId, c.job, c.address, c.opponentName].some(hit));
  const ses = S.sessions.filter(s => [s.purpose, s.outcome, s.decision, s.court].some(hit));
  const tks = S.tasks.filter(x => hit(x.title) || hit(x.notes));
  const dcs = S.documents.filter(d => hit(d.name));
  const pws = S.powers.filter(p => [p.number, p.authority, p.scope].some(hit));
  const dls = S.deadlines.filter(d => hit(d.label) || hit(d.article));
  const rps = S.reports.filter(r => [r.number, r.subject, r.place, r.officer, r.reporter, r.accused, r.notes, r.kind, r.status].some(hit));
  const sec = (title, arr, render) => '<h2 style="margin-top:16px">' + title + ' (' + arr.length + ')</h2>' +
    (arr.length ? '<div class="list">' + arr.slice(0, 20).map(render).join('') + '</div>' : '<div class="empty">لا نتائج</div>');
  box.innerHTML =
    sec('القضايا', cs, c => '<a class="row" href="#/cases/' + c.id + '"><div class="grow"><span class="t">' + esc(caseTitle(c)) + '</span><span class="s">' + esc(c.subject || '') + '</span></div></a>') +
    sec('الموكلين', cls, c => '<a class="row" href="#/clients/' + c.id + '"><div class="grow"><span class="t">' + esc(c.name) + '</span><span class="s">' + esc(c.phone || '') + '</span></div></a>') +
    sec('الجلسات', ses, s => '<div class="row"><div class="grow"><span class="t">' + fmtDate(s.date) + ' — ' + esc(s.purpose || '') + '</span><span class="s">' + esc(s.court || '') + '</span></div></div>') +
    sec('المهام', tks, x => '<div class="row"><div class="grow"><span class="t">' + esc(x.title) + '</span></div></div>') +
    sec('المستندات', dcs, d => '<div class="row"><div class="grow"><span class="t">' + esc(d.name) + '</span></div></div>') +
    sec('التوكيلات', pws, p => '<div class="row"><div class="grow"><span class="t">توكيل ' + esc(p.number || '') + '</span><span class="s">' + esc(p.authority || '') + '</span></div></div>') +
    sec('المحاضر', rps, r => '<a class="row" href="#/reports/' + r.id + '"><div class="grow"><span class="t">' + esc(r.kind || 'محضر') + ' رقم ' + esc(r.number || '') + '</span><span class="s">' + esc([fmtDate(r.date), r.place, r.status].filter(Boolean).join(' · ')) + '</span></div></a>') +
    sec('المواعيد', dls, d => '<div class="row"><div class="grow"><span class="t">' + esc(d.label || '') + '</span><span class="s">' + fmtDate(d.dueDate) + '</span></div></div>');
}

/* ============================ 21) الإعدادات والنسخ ============================ */
function renderSettings(root) {
  const st = settings();
  const weekdays = [[5, 'الجمعة'], [6, 'السبت'], [0, 'الأحد'], [1, 'الاثنين'], [2, 'الثلاثاء'], [3, 'الأربعاء'], [4, 'الخميس']];
  root.innerHTML = '<div class="sectionhead"><div><h1>الإعدادات والنسخ الاحتياطي</h1><p class="muted" style="margin:0">إعدادات المكتب، العطلات، النسخ الاحتياطي، ونقل البيانات.</p></div></div>' +
    '<div class="card"><h3>' + icon('gear') + '<span>بيانات المكتب</span></h3><form class="form" id="settingsForm">' +
      field({ id: 'officeName', label: 'اسم المكتب (يظهر في رأس التقارير المطبوعة)', value: st.officeName, full: true }) +
      '<div class="field full"><label>أيام العطلة الأسبوعية</label><div class="wdgrid">' +
        weekdays.map(w => '<label><input type="checkbox" name="wd" value="' + w[0] + '"' + ((st.weekend || []).indexOf(w[0]) !== -1 ? ' checked' : '') + '> ' + w[1] + '</label>').join('') +
      '</div><div class="hint">المعتمد افتراضيًا الجمعة فقط. لو السبت عطلة في دائرتك فعّله، وساعتها أي ميعاد يقع يوم عطلة يُمَد لليوم التالي (م. 18 مرافعات).</div></div>' +
      '<div class="full btnrow"><button class="btn gold" type="submit">' + icon('check') + ' حفظ الإعدادات</button></div></form></div>' +
    '<div class="card"><h3>' + icon('calendar') + '<span>العطلات الرسمية</span></h3>' +
      '<p class="muted" style="margin-top:0">العطلات الثابتة مضافة لسنتي 2026 و2027. أضف بنفسك الأعياد المتحركة (الفطر، الأضحى، المولد، رأس السنة الهجرية، شم النسيم، عيد الفصح).</p>' +
      '<div id="holidayList" class="list"></div><form class="form" id="holidayForm" style="margin-top:12px">' +
      field({ id: 'hDate', label: 'التاريخ', type: 'date' }) + field({ id: 'hName', label: 'المناسبة', placeholder: 'عيد الفطر' }) +
      '<div class="full btnrow"><button class="btn out" type="submit">' + icon('plus') + ' إضافة عطلة</button></div></form></div>' +
    '<div class="card"><h3>' + icon('download') + '<span>نسخة احتياطية كاملة (ZIP بالملفات)</span></h3>' +
      '<p class="muted" style="margin-top:0">ملف ZIP واحد فيه كل البيانات + ملفات المستندات نفسها (PDF، صور، أي ملف رفعته). ضغطة واحدة تحفظ كل حاجة، والاستيراد بيرجّعها زي ما كانت بالملفات.</p>' +
      '<div class="btnrow"><button class="btn gold" id="exportBtn">' + icon('download') + ' تصدير نسخة</button>' +
      '<label class="btn out" style="margin:0">' + icon('upload') + ' استيراد نسخة <input type="file" id="importInput" accept="application/zip,.zip,application/json,.json" hidden></label></div></div>' +
    '<div class="card"><h3>' + icon('chart') + '<span>نقل البيانات من برنامج تاني (CSV / Excel)</span></h3>' +
      '<p class="muted" style="margin-top:0">صدّر من أي برنامج جدول CSV، أو نزّل قالب مِداد، واملا الصفوف، واستوردها هنا. الأعمدة بالعربي أو بالإنجليزي.</p>' +
      '<div class="btnrow">' +
        '<button class="btn out sm" id="tplClients">' + icon('download') + ' قالب الموكلين</button>' +
        '<label class="btn out sm" style="margin:0">' + icon('upload') + ' استيراد موكلين <input type="file" id="impClients" accept=".csv,text/csv" hidden></label>' +
        '<button class="btn out sm" id="tplCases">' + icon('download') + ' قالب القضايا</button>' +
        '<label class="btn out sm" style="margin:0">' + icon('upload') + ' استيراد قضايا <input type="file" id="impCases" accept=".csv,text/csv" hidden></label>' +
      '</div></div>' +
    '<div class="card"><h3>' + icon('info') + '<span>عن التطبيق والخصوصية</span></h3>' +
      '<p>مِداد تطبيق ويب مثبَّت على الجهاز (PWA). كل البيانات محفوظة في قاعدة بيانات المتصفح (IndexedDB) على هذا الجهاز وحده. مفيش سيرفر، مفيش حساب، ومفيش أي بيانات بتخرج من الجهاز. ومفيش أي مساعد ذكاء اصطناعي ولا أي إرسال لأي خدمة خارجية.</p>' +
      '<p class="muted">مسح بيانات المتصفح بيمسح كل حاجة — اعمل نسخة احتياطية بانتظام.</p>' +
      '<div class="btnrow"><button class="btn danger" id="wipeBtn">' + icon('trash') + ' مسح كل البيانات</button></div></div>';

  renderHolidays(root);
  $('#settingsForm', root).addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('#officeName', root).value.trim() || DEFAULT_SETTINGS.officeName;
    const wd = $$('input[name=wd]', root).filter(x => x.checked).map(x => Number(x.value));
    await saveSettings({ officeName: name, weekend: wd.length ? wd : [5] });
    toast('تم حفظ الإعدادات');
  });
  $('#holidayForm', root).addEventListener('submit', async e => {
    e.preventDefault();
    const date = $('#hDate', root).value, name = $('#hName', root).value.trim();
    if (!date || !name) { toast('أدخل التاريخ واسم المناسبة'); return; }
    const list = (settings().holidays || []).filter(h => h.date !== date).concat([{ date, name }]).sort((a, b) => a.date.localeCompare(b.date));
    await saveSettings({ holidays: list }); toast('تمت الإضافة'); renderSettings(root);
  });
  $('#exportBtn', root).addEventListener('click', exportBackup);
  $('#importInput', root).addEventListener('change', e => { const f = e.target.files[0]; if (f) importBackup(f); e.target.value = ''; });
  $('#tplClients', root).addEventListener('click', () => exportCsv('clients'));
  $('#tplCases', root).addEventListener('click', () => exportCsv('cases'));
  $('#impClients', root).addEventListener('change', e => { const f = e.target.files[0]; if (f) importCsv('clients', f); e.target.value = ''; });
  $('#impCases', root).addEventListener('change', e => { const f = e.target.files[0]; if (f) importCsv('cases', f); e.target.value = ''; });
  $('#wipeBtn', root).addEventListener('click', () => confirmDialog('مسح كل البيانات نهائيًا من هذا الجهاز؟', async () => {
    for (const k of Object.keys(STORES)) { if (k !== 'meta') { await dbClear(k); S[k] = []; } }
    S.meta = {}; await dbClear('meta'); await saveSettings({}); await seedTemplates();
    toast('تم مسح كل البيانات'); route();
  }, 'مسح نهائي'));
}
function renderHolidays(root) {
  const box = $('#holidayList', root);
  const list = (settings().holidays || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  if (!list.length) { box.innerHTML = '<div class="empty">لا توجد عطلات مسجلة.</div>'; return; }
  box.innerHTML = list.map(h => '<div class="doc-item"><span class="ext">' + h.date.slice(5) + '</span>' +
    '<div class="grow" style="flex:1"><b style="font-weight:500">' + esc(h.name) + '</b><div class="s muted">' + fmtDate(h.date) + ' — ' + AR_DAYS[parseISO(h.date).getDay()] + '</div></div>' +
    '<button class="btn sm danger" data-hdel="' + h.date + '">' + icon('trash') + '</button></div>').join('');
  $$('[data-hdel]', box).forEach(b => b.addEventListener('click', async () => {
    await saveSettings({ holidays: (settings().holidays || []).filter(h => h.date !== b.dataset.hdel) });
    renderSettings(root);
  }));
}

/* ============================ ZIP (بدون مكتبات) ============================ */
const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipBuild(entries) {
  const enc = new TextEncoder();
  const parts = [], central = [];
  let offset = 0;
  const now = new Date();
  const dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() / 2)) & 0xFFFF;
  const dosDate = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;
  entries.forEach(e => {
    const name = enc.encode(e.name);
    const data = e.data instanceof Uint8Array ? e.data : new Uint8Array(e.data);
    const crc = crc32(data);
    const lh = new Uint8Array(30 + name.length);
    const dv = new DataView(lh.buffer);
    dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 0x0800, true); dv.setUint16(8, 0, true);
    dv.setUint16(10, dosTime, true); dv.setUint16(12, dosDate, true); dv.setUint32(14, crc, true);
    dv.setUint32(18, data.length, true); dv.setUint32(22, data.length, true);
    dv.setUint16(26, name.length, true); dv.setUint16(28, 0, true);
    lh.set(name, 30);
    parts.push(lh, data);
    const ch = new Uint8Array(46 + name.length);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true); cv.setUint16(12, dosTime, true); cv.setUint16(14, dosDate, true);
    cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true);
    cv.setUint16(28, name.length, true); cv.setUint16(30, 0, true); cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true); cv.setUint16(36, 0, true); cv.setUint32(38, 0, true); cv.setUint32(42, offset, true);
    ch.set(name, 46);
    central.push(ch);
    offset += lh.length + data.length;
  });
  const cdSize = central.reduce((n, c) => n + c.length, 0);
  const eocd = new Uint8Array(22); const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, entries.length, true); ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true); ev.setUint32(16, offset, true);
  return new Blob(parts.concat(central, [eocd]), { type: 'application/zip' });
}
async function zipRead(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const dv = new DataView(buf.buffer);
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0 && i > buf.length - 70000; i--) { if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
  if (eocd < 0) throw new Error('ملف ZIP غير صالح');
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const out = [];
  const dec = new TextDecoder();
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const nameLen = dv.getUint16(p + 28, true), extraLen = dv.getUint16(p + 30, true), cmtLen = dv.getUint16(p + 32, true);
    const lho = dv.getUint32(p + 42, true);
    const size = dv.getUint32(p + 24, true);
    const name = dec.decode(buf.subarray(p + 46, p + 46 + nameLen));
    const lnLen = dv.getUint16(lho + 26, true), leLen = dv.getUint16(lho + 28, true);
    const start = lho + 30 + lnLen + leLen;
    out.push({ name, data: buf.slice(start, start + size) });
    p += 46 + nameLen + extraLen + cmtLen;
  }
  return out;
}

/* ============================ النسخ الاحتياطي (ZIP) ============================ */
async function exportBackup() {
  const payload = { app: 'medad', version: 2, exportedAt: new Date().toISOString(), settings: settings() };
  Object.keys(STORES).forEach(k => {
    if (k === 'meta') return;
    payload[k] = S[k].map(row => {
      if (k !== 'documents') return row;
      const copy = Object.assign({}, row); delete copy.blob; return copy;
    });
  });
  const enc = new TextEncoder();
  const entries = [{ name: 'data.json', data: enc.encode(JSON.stringify(payload, null, 2)) }];
  for (const d of S.documents) {
    if (!d.blob) continue;
    const bytes = new Uint8Array(await d.blob.arrayBuffer());
    const safe = String(d.name || 'file').replace(/[\\/:*?"<>|]/g, '_');
    entries.push({ name: 'documents/' + d.id + '__' + safe, data: bytes });
  }
  const blob = zipBuild(entries);
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'medad-backup-' + todayISO() + '.zip';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 6000);
  toast('تم تصدير النسخة: ' + S.documents.length + ' مستند + كل البيانات');
}
function importBackup(file) {
  const isZip = /\.zip$/i.test(file.name) || file.type.indexOf('zip') !== -1;
  if (isZip) {
    zipRead(file).then(async entries => {
      const dataEntry = entries.find(e => e.name === 'data.json');
      if (!dataEntry) { toast('ملف ZIP لا يحتوي على data.json'); return; }
      const data = JSON.parse(new TextDecoder().decode(dataEntry.data));
      if (!data || data.app !== 'medad') { toast('الملف ليس نسخة احتياطية من مِداد'); return; }
      const files = entries.filter(e => e.name.indexOf('documents/') === 0);
      confirmDialog('الاستيراد هيستبدل كل البيانات الحالية بـ ' + (data.cases || []).length + ' قضية و' + files.length + ' مستند. تكمل؟', async () => {
        for (const k of Object.keys(STORES)) {
          if (k === 'meta') continue;
          await dbClear(k); S[k] = Array.isArray(data[k]) ? data[k] : [];
        }
        const byId2 = {};
        files.forEach(f => {
          const base = f.name.replace(/^documents\//, '');
          const id = base.split('__')[0];
          const nm = base.indexOf('__') !== -1 ? base.slice(base.indexOf('__') + 2) : base;
          byId2[id] = { name: nm, data: f.data };
        });
        S.documents.forEach(d => {
          const f = byId2[d.id];
          if (f) d.blob = new Blob([f.data], { type: d.type || 'application/octet-stream' });
        });
        for (const k of Object.keys(STORES)) { if (k === 'meta') continue; for (const row of S[k]) await dbPut(k, row); }
        if (data.settings) await saveSettings(data.settings);
        toast('تم استيراد النسخة بالملفات'); route();
      }, 'استيراد');
    }).catch(e => toast('تعذر قراءة الملف: ' + e.message));
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    let data;
    try { data = JSON.parse(String(reader.result)); } catch (e) { toast('الملف غير صالح'); return; }
    if (!data || data.app !== 'medad') { toast('الملف ليس نسخة احتياطية من مِداد'); return; }
    confirmDialog('الاستيراد هيستبدل كل البيانات الحالية. تكمل؟', async () => {
      for (const k of Object.keys(STORES)) {
        if (k === 'meta') continue;
        await dbClear(k); S[k] = Array.isArray(data[k]) ? data[k] : [];
        for (const row of S[k]) await dbPut(k, row);
      }
      if (data.settings) await saveSettings(data.settings);
      toast('تم استيراد النسخة'); route();
    }, 'استيراد');
  };
  reader.readAsText(file);
}

async function seedTemplates() {
  if (S.templates.length) return;
  for (const t of SEED_TEMPLATES) { S.templates.push(t); await dbPut('templates', t); }
}

/* ============================ 22) التسجيل والإقلاع ============================ */
MODULES.push(
  { id: 'dashboard', path: 'dashboard', title: 'لوحة التحكم', icon: 'home', render: renderDashboard },
  { id: 'cases', path: 'cases', title: 'القضايا', icon: 'folder', render: renderCases },
  { id: 'clients', path: 'clients', title: 'الموكلين', icon: 'users', render: renderClients },
  { id: 'sessions', path: 'sessions', title: 'الجلسات', icon: 'calendar', render: renderSessions },
  { id: 'agenda', path: 'agenda', title: 'الأجندة', icon: 'clock', render: renderAgenda },
  { id: 'calendar', path: 'calendar', title: 'التقويم', icon: 'clock', render: renderCalendar },
  { id: 'deadlines', path: 'deadlines', title: 'المواعيد', icon: 'scale', render: renderDeadlines },
  { id: 'tasks', path: 'tasks', title: 'المهام', icon: 'task', render: renderTasks },
  { id: 'documents', path: 'documents', title: 'المستندات', icon: 'doc', render: renderDocuments },
  { id: 'fees', path: 'fees', title: 'الأتعاب', icon: 'cash', render: renderFees },
  { id: 'powers', path: 'powers', title: 'التوكيلات', icon: 'stamp', render: renderPowers },
  { id: 'reports', path: 'reports', title: 'المحاضر', icon: 'doc', render: renderReports },
  { id: 'templates', path: 'templates', title: 'الصيغ', icon: 'book', render: renderTemplates },
  { id: 'settings', path: 'settings', title: 'الإعدادات', icon: 'gear', render: renderSettings },
  { id: 'search', path: 'search', title: 'البحث', icon: 'search', hidden: true, render: renderSearch }
);
function wireGlobal() {
  $('#searchForm').addEventListener('submit', e => {
    e.preventDefault();
    const q = $('#searchInput').value.trim();
    if (q) location.hash = '#/search/' + encodeURIComponent(q);
  });
  const si = $('#searchInput'); if (si) si.placeholder = 'ابحث في القضايا والموكلين والمحاضر…';
  window.addEventListener('hashchange', route);
}
let deferredPrompt = null;
function wireInstall() {
  const btn = $('#installBtn');
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; btn.hidden = false; });
  btn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const res = await deferredPrompt.userChoice;
    if (res && res.outcome === 'accepted') toast('تم تثبيت التطبيق');
    deferredPrompt = null; btn.hidden = true;
  });
  window.addEventListener('appinstalled', () => { btn.hidden = true; });
}
async function boot() {
  try {
    _db = await openDB();
    for (const k of Object.keys(STORES)) {
      if (k === 'meta') continue;
      S[k] = await dbAll(k);
    }
    const metaRows = await dbAll('meta');
    metaRows.forEach(r => { S.meta[r.key] = r.value; });
    if (!S.meta.settings) await saveSettings({});
    await seedTemplates();
  } catch (e) {
    document.body.innerHTML = '<div style="padding:24px;font-family:sans-serif">تعذر فتح قاعدة البيانات المحلية. جرّب متصفحًا آخر (Chrome أو Safari حديث) أو اخرج من وضع التصفح الخاص.</div>';
    console.error(e); return;
  }
  wireGlobal(); wireInstall();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  route();
}
document.addEventListener('DOMContentLoaded', boot);
