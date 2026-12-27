/* =====================================================================
   مِداد — نظام إدارة مكتب محاماة يعمل على جهاز المستخدم وحده
   البيانات في IndexedDB داخل المتصفح. لا سيرفر، ولا حساب، ولا إرسال لأي بيانات.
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

/* أيقونات SVG بسيطة (بدون إيموجي) */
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
  back: '<path d="M15 18l-6-6 6-6"/>',
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.6v.2"/>'
};
function icon(name, cls) {
  return '<svg class="' + (cls || 'ico') + '" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
}

/* ============================ 2) التخزين ============================ */
const DB_NAME = 'medad-office';
const DB_VER = 1;
const STORES = { deadlines: 'id', cases: 'id', meta: 'key' };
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

/* حالة التطبيق في الذاكرة (تُحمَّل من IndexedDB عند الإقلاع) */
const S = { deadlines: [], cases: [], meta: {} };

/* ============================ 3) الإعدادات ============================ */
const SEED_HOLIDAYS = [
  { date: '2026-01-07', name: 'عيد الميلاد المجيد' },
  { date: '2026-01-25', name: 'ثورة 25 يناير' },
  { date: '2026-04-25', name: 'عيد تحرير سيناء' },
  { date: '2026-05-01', name: 'عيد العمال' },
  { date: '2026-06-30', name: 'ثورة 30 يونيو' },
  { date: '2026-07-23', name: 'ثورة 23 يوليو' },
  { date: '2026-10-06', name: 'عيد القوات المسلحة' },
  { date: '2027-01-07', name: 'عيد الميلاد المجيد' },
  { date: '2027-01-25', name: 'ثورة 25 يناير' },
  { date: '2027-04-25', name: 'عيد تحرير سيناء' },
  { date: '2027-05-01', name: 'عيد العمال' },
  { date: '2027-06-30', name: 'ثورة 30 يونيو' },
  { date: '2027-07-23', name: 'ثورة 23 يوليو' },
  { date: '2027-10-06', name: 'عيد القوات المسلحة' }
];
const DEFAULT_SETTINGS = {
  officeName: 'قانون لأعمال المحاماة والاستشارات القانونية',
  weekend: [5],            /* 5 = الجمعة. يمكن للمستخدم إضافة السبت */
  holidays: SEED_HOLIDAYS,
  createdAt: todayISO()
};
function settings() { return Object.assign({}, DEFAULT_SETTINGS, S.meta.settings || {}); }
async function saveSettings(patch) {
  const next = Object.assign(settings(), patch || {});
  S.meta.settings = next;
  await dbPut('meta', { key: 'settings', value: next });
  return next;
}

/* ============================ 4) الموديولات ============================ */
/* كل موديول كائن مستقل: له تخزينه وواجهته ودواله. إضافة موديول جديد = كائن واحد هنا. */
const MODULES = [];

/* ============================ 5) التوجيه والواجهة ============================ */
function navItems() {
  return MODULES.filter(m => !m.hidden).map(m => ({ path: m.path, title: m.title, icon: m.icon }));
}
function renderShell() {
  const items = navItems();
  const hash = location.hash || '#/dashboard';
  const active = items.find(i => hash.indexOf('#/' + i.path) === 0);
  $('#sidenav').innerHTML = items.map(i =>
    '<a href="#/' + i.path + '" class="' + (active && active.path === i.path ? 'active' : '') + '">' + icon(i.icon) + '<span>' + esc(i.title) + '</span></a>'
  ).join('');
  $('#tabbar').innerHTML = items.slice(0, 5).map(i =>
    '<a href="#/' + i.path + '" class="' + (active && active.path === i.path ? 'active' : '') + '">' + icon(i.icon) + '<span>' + esc(i.title) + '</span></a>'
  ).join('');
}

function route() {
  const hash = location.hash || '#/dashboard';
  const parts = hash.replace(/^#\//, '').split('/');
  const path = parts[0] || 'dashboard';
  renderShell();
  const view = $('#view');
  view.innerHTML = '';
  if (path === 'print') { renderPrint(parts); return; }
  const mod = MODULES.find(m => m.path === path) || MODULES[0];
  document.title = (mod ? mod.title : 'مِداد') + ' — مِداد';
  try {
    mod.render(view, parts.slice(1));
  } catch (e) {
    view.innerHTML = '<div class="card"><h2>حدث خطأ في العرض</h2><p class="muted">' + esc(e.message) + '</p></div>';
    console.error(e);
  }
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
      '<footer>' +
        (opts.onOk ? '<button class="btn gold" type="button" data-ok>' + esc(opts.okText || 'حفظ') + '</button>' : '') +
        '<button class="btn out" type="button" data-close>' + esc(opts.cancelText || 'إلغاء') + '</button>' +
      '</footer>' +
    '</div>';
  root.appendChild(back);
  const close = () => { back.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  back.addEventListener('click', e => {
    if (e.target === back || e.target.closest('[data-close]')) close();
    if (e.target.closest('[data-ok]')) {
      const body = $('.body', back);
      const ok = opts.onOk(body, close);
      if (ok !== false) close();
    }
  });
  const first = back.querySelector('input,select,textarea');
  if (first) setTimeout(() => first.focus(), 60);
  return { el: back, close };
}
function confirmDialog(text, onYes, okText) {
  modal({ title: 'تأكيد', body: '<p>' + esc(text) + '</p>', okText: okText || 'تأكيد', onOk: () => { onYes(); } });
}

/* ============================ 7) عناصر نماذج ============================ */
function field(o) {
  const id = 'f_' + o.id;
  let control = '';
  if (o.type === 'textarea') {
    control = '<textarea id="' + id + '" name="' + o.id + '" ' + (o.placeholder ? 'placeholder="' + esc(o.placeholder) + '"' : '') + '>' + esc(o.value || '') + '</textarea>';
  } else if (o.type === 'select') {
    control = '<select id="' + id + '" name="' + o.id + '">' +
      (o.options || []).map(op => '<option value="' + esc(op.value) + '"' + (String(op.value) === String(o.value == null ? '' : o.value) ? ' selected' : '') + '>' + esc(op.label) + '</option>').join('') +
      '</select>';
  } else {
    control = '<input id="' + id + '" name="' + o.id + '" type="' + (o.type || 'text') + '" value="' + esc(o.value == null ? '' : o.value) + '"' +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') + (o.min ? ' min="' + esc(o.min) + '"' : '') + (o.step ? ' step="' + esc(o.step) + '"' : '') + '>';
  }
  return '<div class="field ' + (o.full ? 'full' : '') + '"><label for="' + id + '">' + esc(o.label) + '</label>' + control +
    (o.hint ? '<div class="hint">' + esc(o.hint) + '</div>' : '') + '</div>';
}
function formValues(root) {
  const out = {};
  $$('[name]', root).forEach(el => { out[el.name] = el.type === 'checkbox' ? el.checked : el.value.trim(); });
  return out;
}

/* ============================ 8) المواعيد القانونية ============================ */
/* كل مدة هنا مأخوذة من نص القانون نفسه، ومذكور معها رقم المادة.
   القاعدة: لا تُضاف مدة غير متحقَّق من نصها. */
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
function caseLabel(c) {
  if (!c) return '';
  const bits = [];
  if (c.caseNo) bits.push('قضية ' + c.caseNo + (c.year ? ' لسنة ' + c.year : ''));
  if (c.client) bits.push(c.client);
  return bits.join(' — ') || 'قضية بدون رقم';
}

/* ---------------------------- واجهة المواعيد ---------------------------- */
let CALC = null;
let DL_FILTER = 'all';

function renderDeadlines(root) {
  const cases = S.cases.slice();
  const groups = [];
  RULES.forEach(r => { if (groups.indexOf(r.group) === -1) groups.push(r.group); });
  const optionsHtml = groups.map(g =>
    '<optgroup label="' + esc(g) + '">' + RULES.filter(r => r.group === g).map(r =>
      '<option value="' + r.id + '">' + esc(r.title) + ' — ' + r.days + ' يومًا</option>').join('') + '</optgroup>'
  ).join('');
  const caseOptions = [{ value: '', label: '— بدون ربط بقضية —' }].concat(cases.map(c => ({ value: c.id, label: caseLabel(c) })));

  root.innerHTML =
    '<div class="sectionhead"><div><h1>المواعيد القانونية</h1>' +
      '<p class="muted" style="margin:0">احسب آخر يوم للطعن أو الاستئناف من نص القانون، وشوف خطوات الحساب.</p></div></div>' +
    '<div class="card">' +
      '<h3>' + icon('scale') + '<span>حاسبة الميعاد</span></h3>' +
      '<form id="calcForm" class="form" autocomplete="off">' +
        '<div class="field full"><label for="ruleId">نوع الطعن والميعاد</label>' +
          '<select id="ruleId" name="ruleId">' + optionsHtml + '</select>' +
          '<div class="hint" id="ruleHint"></div></div>' +
        '<div class="field"><label for="basisDate">تاريخ الأساس</label><input type="date" id="basisDate" name="basisDate"><div class="hint" id="basisHint"></div></div>' +
        '<div class="field"><label for="caseId">ربط بقضية (اختياري)</label><select id="caseId" name="caseId">' +
          caseOptions.map(o => '<option value="' + esc(o.value) + '">' + esc(o.label) + '</option>').join('') + '</select></div>' +
        '<div class="field full"><label for="label">وصف الموعد (اختياري)</label>' +
          '<input id="label" name="label" placeholder="مثال: استئناف حكم الدائرة 7 — قضية 1234 لسنة 2026"></div>' +
        '<div class="full btnrow"><button class="btn gold" type="submit">' + icon('check') + ' احسب الميعاد</button></div>' +
      '</form>' +
      '<div id="calcResult"></div>' +
    '</div>' +
    '<div class="sectionhead"><h2>المواعيد المحفوظة</h2><span class="chip">' + S.deadlines.length + ' موعد</span></div>' +
    '<div class="tabs" id="dlTabs">' +
      [['all', 'الكل'], ['upcoming', 'قادمة'], ['past', 'انقضت']].map(p =>
        '<a href="#" data-filter="' + p[0] + '" class="' + (DL_FILTER === p[0] ? 'active' : '') + '">' + p[1] + '</a>').join('') +
    '</div>' +
    '<div id="dlList"></div>';

  const ruleSel = $('#ruleId', root);
  const hint = $('#ruleHint', root);
  const basisHint = $('#basisHint', root);
  function syncRule() {
    const r = ruleById(ruleSel.value);
    if (!r) return;
    hint.innerHTML = '<span class="art">' + esc(r.article) + '</span><br>' + esc(r.note) +
      (r.caveat ? '<br><b>تنبيه:</b> ' + esc(r.caveat) : '');
    basisHint.textContent = r.basisLabel;
  }
  ruleSel.addEventListener('change', syncRule);
  syncRule();
  const bd = $('#basisDate', root);
  const echo = document.createElement('div');
  echo.className = 'echo';
  bd.parentNode.appendChild(echo);
  const syncEcho = () => { echo.textContent = bd.value ? '= ' + fmtDateDay(bd.value) : ''; };
  bd.addEventListener('change', syncEcho);
  bd.addEventListener('input', syncEcho);
  syncEcho();

  $('#calcForm', root).addEventListener('submit', e => {
    e.preventDefault();
    const ruleId = ruleSel.value;
    const basisDate = $('#basisDate', root).value;
    const label = $('#label', root).value.trim();
    const caseId = $('#caseId', root).value;
    const box = $('#calcResult', root);
    if (!basisDate) { box.innerHTML = '<div class="notice red" style="margin-top:12px">أدخل تاريخ الأساس أولًا.</div>'; return; }
    try {
      const res = computeDeadline(ruleId, basisDate);
      CALC = Object.assign({}, res, { label, caseId });
      const state = deadlineState(res.dueDate);
      box.innerHTML =
        '<div class="card" style="margin-top:14px;border-color:var(--gold);background:#FFFDF7">' +
          '<div class="inline" style="justify-content:space-between"><span class="badge ' + state.cls + '">' + esc(state.label) + '</span>' +
            '<span class="art">' + esc(res.rule.article) + '</span></div>' +
          '<h2 style="margin:10px 0 2px">آخر يوم: ' + fmtDate(res.dueDate) + '</h2>' +
          '<p class="muted" style="margin:0">' + AR_DAYS[parseISO(res.dueDate).getDay()] + ' — ' + esc(res.rule.title) + '</p>' +
          '<div class="hr"></div><h3>إزاي اتحسب؟</h3>' +
          '<ol class="steps">' + res.steps.map((s, i) => '<li><span class="n">' + (i + 1) + '</span><span>' + esc(s.t) + '</span></li>').join('') + '</ol>' +
          (res.rule.caveat ? '<div class="notice red" style="margin-top:10px"><b>تنبيه:</b> ' + esc(res.rule.caveat) + '</div>' : '') +
          '<div class="notice blue" style="margin-top:10px">الحساب استرشادي، مبني على النص المذكور وإعدادات العطلات. راجع ميعاد المسافة (م. 16 و17 مرافعات) وأي نص خاص قبل الإيداع.</div>' +
          '<div class="btnrow"><button class="btn gold" type="button" id="saveDeadline">' + icon('check') + ' حفظ كموعد</button>' +
          '<button class="btn out" type="button" id="printCalc">' + icon('print') + ' طباعة</button></div>' +
        '</div>';
      $('#saveDeadline', box).addEventListener('click', async () => {
        const rec = {
          id: uid(), ruleId, basisDate, dueDate: res.dueDate,
          label: label || res.rule.title, caseId,
          steps: res.steps.map(s => s.t), article: res.rule.article,
          createdAt: new Date().toISOString()
        };
        S.deadlines.push(rec);
        await dbPut('deadlines', rec);
        toast('تم حفظ الموعد: ' + fmtDate(rec.dueDate));
        CALC = null;
        route();
      });
      $('#printCalc', box).addEventListener('click', () => {
        window.__print = { ruleId, basisDate, dueDate: res.dueDate, label: label || res.rule.title, steps: res.steps.map(s => s.t), article: res.rule.article };
        location.hash = '#/print/deadline';
      });
    } catch (err) {
      box.innerHTML = '<div class="notice red" style="margin-top:12px">' + esc(err.message) + '</div>';
    }
  });

  renderDlList(root);
  $$('#dlTabs a', root).forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); DL_FILTER = a.dataset.filter; renderDeadlines(root);
  }));
}

function renderDlList(root) {
  const box = $('#dlList', root);
  if (!box) return;
  let rows = S.deadlines.slice().sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));
  if (DL_FILTER === 'upcoming') rows = rows.filter(r => diffDays(r.dueDate, todayISO()) >= 0);
  if (DL_FILTER === 'past') rows = rows.filter(r => diffDays(r.dueDate, todayISO()) < 0);
  if (!rows.length) {
    box.innerHTML = '<div class="empty">لا توجد مواعيد محفوظة بعد. احسب موعدًا من الحاسبة فوق، واضغط «حفظ كموعد».</div>';
    return;
  }
  box.innerHTML = '<div class="list">' + rows.map(r => {
    const stt = deadlineState(r.dueDate);
    const c = r.caseId ? S.cases.find(x => x.id === r.caseId) : null;
    return '<div class="row">' +
      '<div class="side"><b>' + parseISO(r.dueDate).getDate() + '</b>' + AR_MONTHS[parseISO(r.dueDate).getMonth()] + '</div>' +
      '<div class="grow"><span class="t">' + esc(r.label || '') + '</span>' +
        '<span class="s">' + AR_DAYS[parseISO(r.dueDate).getDay()] + ' · ' + parseISO(r.dueDate).getFullYear() + (c ? ' · ' + esc(caseLabel(c)) : '') + '</span></div>' +
      '<div class="inline"><span class="badge ' + stt.cls + '">' + esc(stt.label) + '</span>' +
        '<button class="btn sm out" data-print="' + r.id + '" aria-label="طباعة">' + icon('print') + '</button>' +
        '<button class="btn sm danger" data-del="' + r.id + '" aria-label="حذف">' + icon('trash') + '</button></div>' +
    '</div>';
  }).join('') + '</div>';

  $$('[data-print]', box).forEach(b => b.addEventListener('click', () => {
    const r = S.deadlines.find(x => x.id === b.dataset.print);
    if (!r) return;
    window.__print = r;
    location.hash = '#/print/deadline';
  }));
  $$('[data-del]', box).forEach(b => b.addEventListener('click', () => {
    const r = S.deadlines.find(x => x.id === b.dataset.del);
    if (!r) return;
    confirmDialog('حذف الموعد «' + (r.label || '') + '» نهائيًا؟', async () => {
      S.deadlines = S.deadlines.filter(x => x.id !== r.id);
      await dbDel('deadlines', r.id);
      toast('تم حذف الموعد');
      route();
    }, 'حذف');
  }));
}

/* ---------------------------- ورقة الطباعة ---------------------------- */
function renderPrint(parts) {
  const rec = window.__print;
  const st = settings();
  const view = $('#view');
  if (!rec) { view.innerHTML = '<div class="card">لا يوجد ما يُطبع.</div>'; return; }
  const rule = ruleById(rec.ruleId);
  view.innerHTML =
    '<div class="printhead"><h1>' + esc(st.officeName) + '</h1><div class="sub">مذكرة ميعاد طعن — ' + fmtDate(todayISO()) + '</div></div>' +
    '<div class="card">' +
      '<h2 style="margin-top:0">' + esc(rec.label || (rule ? rule.title : '')) + '</h2>' +
      '<dl class="dl">' +
        '<dt>نوع الطعن</dt><dd>' + esc(rule ? rule.title : '—') + '</dd>' +
        '<dt>تاريخ الأساس</dt><dd>' + fmtDate(rec.basisDate) + ' — ' + AR_DAYS[parseISO(rec.basisDate).getDay()] + '</dd>' +
        '<dt>آخر يوم للميعاد</dt><dd><b>' + fmtDate(rec.dueDate) + ' — ' + AR_DAYS[parseISO(rec.dueDate).getDay()] + '</b></dd>' +
        '<dt>سند الميعاد</dt><dd>' + esc(rec.article || (rule ? rule.article : '')) + '</dd>' +
      '</dl>' +
      '<div class="hr"></div><h3>خطوات الحساب</h3>' +
      '<ol class="steps">' + (rec.steps || []).map((t, i) => '<li><span class="n">' + (i + 1) + '</span><span>' + esc(t) + '</span></li>').join('') + '</ol>' +
      '<div class="notice blue" style="margin-top:12px">حساب استرشادي مبني على نص المادة المذكورة. راجع ميعاد المسافة وأي نص خاص قبل الإيداع.</div>' +
      '<div class="btnrow no-print"><button class="btn gold" onclick="window.print()">' + icon('print') + ' طباعة / حفظ PDF</button>' +
        '<a class="btn out" href="#/deadlines">رجوع</a></div>' +
    '</div>';
  setTimeout(() => { try { window.print(); } catch (e) {} }, 300);
}

/* ============================ 9) موديول القضايا ============================ */
const CASE_TYPES = ['مدني', 'تجاري', 'جنائي', 'أسرة', 'عمالي', 'إداري', 'تنفيذ', 'عقاري', 'أخرى'];
const CASE_STATUS = ['متداولة', 'محجوزة للحكم', 'منتهية'];

function renderCases(root, args) {
  if (args && args[0]) { renderCaseDetail(root, args[0]); return; }
  const rows = S.cases.slice().sort((a, b) => String(b.year || '').localeCompare(String(a.year || '')) || String(a.caseNo || '').localeCompare(String(b.caseNo || '')));
  root.innerHTML =
    '<div class="sectionhead"><div><h1>القضايا</h1><p class="muted" style="margin:0">سجل القضايا، وهو الأساس اللي بتربط بيه المواعيد.</p></div>' +
      '<button class="btn gold" id="addCase">' + icon('plus') + ' قضية جديدة</button></div>' +
    (rows.length ? '<div class="list">' + rows.map(c => {
      const dls = S.deadlines.filter(d => d.caseId === c.id);
      const next = dls.filter(d => diffDays(d.dueDate, todayISO()) >= 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
      const cls = c.status === 'منتهية' ? 'ok' : c.status === 'محجوزة للحكم' ? 'warn' : 'gold';
      return '<a class="row" href="#/cases/' + c.id + '">' +
        '<div class="grow"><span class="t">' + esc(caseLabel(c)) + '</span>' +
          '<span class="s">' + esc([c.opponent ? 'ضد ' + c.opponent : '', c.subject || ''].filter(Boolean).join(' · ') || '—') + '</span></div>' +
        '<div class="inline"><span class="badge ' + cls + '">' + esc(c.status || 'متداولة') + '</span>' +
          (next ? '<span class="badge bad">موعد ' + fmtDate(next.dueDate) + '</span>' : '') + '</div>' +
      '</a>';
    }).join('') + '</div>'
      : '<div class="empty">لا توجد قضايا مسجلة. اضغط «قضية جديدة».</div>');
  $('#addCase', root).addEventListener('click', () => caseForm(null));
}

function caseForm(existing, after) {
  const c = existing || {};
  const body = '<form class="form" id="caseForm">' +
    field({ id: 'caseNo', label: 'رقم القضية', value: c.caseNo || '', placeholder: 'مثال: 1234' }) +
    field({ id: 'year', label: 'السنة', value: c.year || '', placeholder: '2026' }) +
    field({ id: 'court', label: 'المحكمة', value: c.court || '', placeholder: 'محكمة جنوب الجيزة الابتدائية' }) +
    field({ id: 'circuit', label: 'الدائرة', value: c.circuit || '' }) +
    field({ id: 'hall', label: 'القاعة', value: c.hall || '' }) +
    field({ id: 'type', label: 'نوع القضية', type: 'select', value: c.type || 'مدني', options: CASE_TYPES.map(t => ({ value: t, label: t })) }) +
    field({ id: 'client', label: 'الموكل', value: c.client || '' }) +
    field({ id: 'opponent', label: 'الخصم', value: c.opponent || '' }) +
    field({ id: 'status', label: 'الحالة', type: 'select', value: c.status || 'متداولة', options: CASE_STATUS.map(t => ({ value: t, label: t })) }) +
    field({ id: 'subject', label: 'موضوع النزاع', type: 'textarea', value: c.subject || '', full: true }) +
    field({ id: 'notes', label: 'ملاحظات', type: 'textarea', value: c.notes || '', full: true }) +
  '</form>';
  modal({
    title: existing ? 'تعديل قضية' : 'قضية جديدة',
    body: body,
    okText: 'حفظ',
    onOk: async root => {
      const v = formValues(root);
      if (!v.caseNo && !v.client) { toast('أدخل رقم القضية أو اسم الموكل على الأقل'); return false; }
      const rec = Object.assign({}, c, v, { id: c.id || uid(), updatedAt: new Date().toISOString() });
      const i = S.cases.findIndex(x => x.id === rec.id);
      if (i === -1) S.cases.push(rec); else S.cases[i] = rec;
      await dbPut('cases', rec);
      toast(existing ? 'تم تعديل القضية' : 'تم حفظ القضية');
      if (after) after(rec); else route();
    }
  });
}

function renderCaseDetail(root, id) {
  const c = S.cases.find(x => x.id === id);
  if (!c) { root.innerHTML = '<div class="card">القضية غير موجودة. <a href="#/cases">رجوع</a></div>'; return; }
  const dls = S.deadlines.filter(d => d.caseId === c.id).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  root.innerHTML =
    '<div class="sectionhead"><div><h1>' + esc(caseLabel(c)) + '</h1>' +
      '<p class="muted" style="margin:0">' + esc(c.type || '') + (c.court ? ' · ' + esc(c.court) : '') + '</p></div>' +
      '<a class="btn out sm" href="#/cases">' + icon('back') + ' القضايا</a></div>' +
    '<div class="card"><dl class="dl">' +
      '<dt>رقم القضية</dt><dd>' + esc(c.caseNo || '—') + (c.year ? ' لسنة ' + esc(c.year) : '') + '</dd>' +
      '<dt>المحكمة</dt><dd>' + esc(c.court || '—') + (c.circuit ? ' — ' + esc(c.circuit) : '') + '</dd>' +
      '<dt>القاعة</dt><dd>' + esc(c.hall || '—') + '</dd>' +
      '<dt>الموكل</dt><dd>' + esc(c.client || '—') + '</dd>' +
      '<dt>الخصم</dt><dd>' + esc(c.opponent || '—') + '</dd>' +
      '<dt>الحالة</dt><dd>' + esc(c.status || '—') + '</dd>' +
      '<dt>الموضوع</dt><dd>' + esc(c.subject || '—') + '</dd>' +
      '<dt>ملاحظات</dt><dd>' + esc(c.notes || '—') + '</dd>' +
    '</dl>' +
    '<div class="btnrow no-print">' +
      '<button class="btn gold" id="calcForCase">' + icon('scale') + ' احسب موعد طعن لهذه القضية</button>' +
      '<button class="btn out" id="editCase">' + icon('edit') + ' تعديل</button>' +
      '<button class="btn out" id="printCase">' + icon('print') + ' طباعة تقرير</button>' +
      '<button class="btn danger" id="delCase">' + icon('trash') + ' حذف</button>' +
    '</div></div>' +
    '<div class="sectionhead"><h2>مواعيد هذه القضية</h2><span class="chip">' + dls.length + '</span></div>' +
    (dls.length ? '<div class="list">' + dls.map(d => {
      const stt = deadlineState(d.dueDate);
      return '<div class="row"><div class="grow"><span class="t">' + esc(d.label || '') + '</span>' +
        '<span class="s">' + fmtDate(d.dueDate) + ' — ' + AR_DAYS[parseISO(d.dueDate).getDay()] + '</span></div>' +
        '<span class="badge ' + stt.cls + '">' + esc(stt.label) + '</span></div>';
    }).join('') + '</div>'
      : '<div class="empty">لا توجد مواعيد مرتبطة بالقضية. اضغط «احسب موعد طعن لهذه القضية».</div>');

  $('#editCase', root).addEventListener('click', () => caseForm(c));
  $('#calcForCase', root).addEventListener('click', () => { location.hash = '#/deadlines'; setTimeout(() => { const s = $('#caseId'); if (s) s.value = c.id; const l = $('#label'); if (l && !l.value) l.value = caseLabel(c); }, 80); });
  $('#printCase', root).addEventListener('click', () => { location.hash = '#/printcase/' + c.id; });
  $('#delCase', root).addEventListener('click', () => {
    confirmDialog('حذف القضية «' + caseLabel(c) + '»؟ المواعيد المرتبطة بها هتفضل محفوظة لكن بدون ربط.', async () => {
      S.cases = S.cases.filter(x => x.id !== c.id);
      await dbDel('cases', c.id);
      toast('تم حذف القضية');
      location.hash = '#/cases';
      route();
    }, 'حذف');
  });
}

function renderCasePrint(root, args) {
  const c = S.cases.find(x => x.id === (args && args[0]));
  const st = settings();
  if (!c) { root.innerHTML = '<div class="card">القضية غير موجودة.</div>'; return; }
  const dls = S.deadlines.filter(d => d.caseId === c.id).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  root.innerHTML =
    '<div class="printhead"><h1>' + esc(st.officeName) + '</h1><div class="sub">تقرير قضية — ' + fmtDate(todayISO()) + '</div></div>' +
    '<div class="card"><h2 style="margin-top:0">' + esc(caseLabel(c)) + '</h2><dl class="dl">' +
      '<dt>المحكمة والدائرة</dt><dd>' + esc([c.court, c.circuit, c.hall].filter(Boolean).join(' — ') || '—') + '</dd>' +
      '<dt>نوع القضية</dt><dd>' + esc(c.type || '—') + '</dd>' +
      '<dt>الموكل</dt><dd>' + esc(c.client || '—') + '</dd>' +
      '<dt>الخصم</dt><dd>' + esc(c.opponent || '—') + '</dd>' +
      '<dt>الحالة</dt><dd>' + esc(c.status || '—') + '</dd>' +
      '<dt>الموضوع</dt><dd>' + esc(c.subject || '—') + '</dd>' +
      '<dt>ملاحظات</dt><dd>' + esc(c.notes || '—') + '</dd>' +
    '</dl>' +
    '<div class="hr"></div><h3>المواعيد القانونية</h3>' +
    (dls.length ? '<ol class="steps">' + dls.map(d => '<li><span class="n">•</span><span>' + esc(d.label || '') + ' — آخر يوم: ' + fmtDate(d.dueDate) + ' (' + esc(d.article || '') + ')</span></li>').join('') + '</ol>' : '<p class="muted">لا توجد مواعيد مرتبطة.</p>') +
    '<div class="btnrow no-print"><button class="btn gold" onclick="window.print()">' + icon('print') + ' طباعة / حفظ PDF</button>' +
      '<a class="btn out" href="#/cases/' + c.id + '">رجوع</a></div></div>';
  setTimeout(() => { try { window.print(); } catch (e) {} }, 300);
}

/* ============================ 10) لوحة التحكم ============================ */
function renderDashboard(root) {
  const t = todayISO();
  const upcoming = S.deadlines.filter(d => diffDays(d.dueDate, t) >= 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const week = upcoming.filter(d => diffDays(d.dueDate, t) <= 7);
  const month = upcoming.filter(d => diffDays(d.dueDate, t) <= 30);
  const past = S.deadlines.filter(d => diffDays(d.dueDate, t) < 0);
  root.innerHTML =
    '<div class="sectionhead"><div><h1>لوحة التحكم</h1><p class="muted" style="margin:0">' + fmtDateDay(t) + '</p></div>' +
      '<button class="btn gold" id="quickCalc">' + icon('scale') + ' حاسبة موعد</button></div>' +
    '<div class="grid k4">' +
      '<div class="kpi' + (week.length ? ' alert' : '') + '"><b>' + week.length + '</b><span>مواعيد خلال 7 أيام</span></div>' +
      '<div class="kpi"><b>' + month.length + '</b><span>مواعيد خلال 30 يوم</span></div>' +
      '<div class="kpi"><b>' + S.cases.length + '</b><span>قضايا مسجلة</span></div>' +
      '<div class="kpi' + (past.length ? ' warn' : '') + '"><b>' + past.length + '</b><span>مواعيد انقضت</span></div>' +
    '</div>' +
    '<div class="sectionhead"><h2>أقرب المواعيد</h2><a href="#/deadlines" class="linklike">كل المواعيد</a></div>' +
    (upcoming.length ? '<div class="list">' + upcoming.slice(0, 6).map(d => {
      const stt = deadlineState(d.dueDate);
      const c = d.caseId ? S.cases.find(x => x.id === d.caseId) : null;
      return '<a class="row" href="#/deadlines"><div class="side"><b>' + parseISO(d.dueDate).getDate() + '</b>' + AR_MONTHS[parseISO(d.dueDate).getMonth()] + '</div>' +
        '<div class="grow"><span class="t">' + esc(d.label || '') + '</span><span class="s">' + AR_DAYS[parseISO(d.dueDate).getDay()] + ' · ' + parseISO(d.dueDate).getFullYear() + (c ? ' · ' + esc(caseLabel(c)) : '') + '</span></div>' +
        '<span class="badge ' + stt.cls + '">' + esc(stt.label) + '</span></a>';
    }).join('') + '</div>' : '<div class="empty">مفيش مواعيد قادمة مسجلة. ابدأ بحاسبة المواعيد.</div>') +
    '<div class="sectionhead"><h2>آخر القضايا</h2><a href="#/cases" class="linklike">كل القضايا</a></div>' +
    (S.cases.length ? '<div class="list">' + S.cases.slice(-4).reverse().map(c =>
      '<a class="row" href="#/cases/' + c.id + '"><div class="grow"><span class="t">' + esc(caseLabel(c)) + '</span>' +
      '<span class="s">' + esc([c.type, c.court].filter(Boolean).join(' · ')) + '</span></div>' +
      '<span class="badge">' + esc(c.status || '') + '</span></a>').join('') + '</div>'
      : '<div class="empty">لا توجد قضايا بعد.</div>') +
    '<div class="notice blue" style="margin-top:16px"><b>بياناتك على جهازك.</b> كل ما تكتبه هنا محفوظ في متصفح هذا الجهاز فقط، ولا يُرسل إلى أي سيرفر. اعمل نسخة احتياطية من «الإعدادات» بانتظام، وخصوصًا قبل حذف بيانات المتصفح.</div>';

  $('#quickCalc', root).addEventListener('click', () => { location.hash = '#/deadlines'; });
}

/* ============================ 11) النسخ الاحتياطي والإعدادات ============================ */
function renderSettings(root) {
  const st = settings();
  const weekdays = [[5, 'الجمعة'], [6, 'السبت'], [0, 'الأحد'], [1, 'الاثنين'], [2, 'الثلاثاء'], [3, 'الأربعاء'], [4, 'الخميس']];
  root.innerHTML =
    '<div class="sectionhead"><div><h1>الإعدادات والنسخ الاحتياطي</h1><p class="muted" style="margin:0">إعدادات الحساب القانوني، العطلات، والنسخ الاحتياطي.</p></div></div>' +
    '<div class="card"><h3>' + icon('gear') + '<span>بيانات المكتب</span></h3>' +
      '<form class="form" id="settingsForm">' +
        field({ id: 'officeName', label: 'اسم المكتب (يظهر في رأس التقارير المطبوعة)', value: st.officeName, full: true }) +
        '<div class="field full"><label>أيام العطلة الأسبوعية</label><div class="wdgrid">' +
          weekdays.map(w => '<label class="inline" style="gap:6px"><input type="checkbox" name="wd" value="' + w[0] + '"' + ((st.weekend || []).indexOf(w[0]) !== -1 ? ' checked' : '') + '> ' + w[1] + '</label>').join('') +
        '</div><div class="hint">المعتمد افتراضيًا الجمعة فقط. لو السبت عطلة في دائرتك فعّله، وساعتها أي ميعاد يقع يوم عطلة يُمَد لليوم التالي (م. 18 مرافعات).</div></div>' +
        '<div class="full btnrow"><button class="btn gold" type="submit">' + icon('check') + ' حفظ الإعدادات</button></div>' +
      '</form></div>' +
    '<div class="card"><h3>' + icon('calendar') + '<span>العطلات الرسمية</span></h3>' +
      '<p class="muted" style="margin-top:0">العطلات الثابتة مضافة لسنتي 2026 و2027. أضف بنفسك الأعياد المتحركة (الفطر، الأضحى، المولد، رأس السنة الهجرية، شم النسيم، عيد الفصح) لأن مواعيدها تتغير كل سنة.</p>' +
      '<div id="holidayList" class="list"></div>' +
      '<form class="form" id="holidayForm" style="margin-top:12px">' +
        field({ id: 'hDate', label: 'التاريخ', type: 'date' }) +
        field({ id: 'hName', label: 'المناسبة', placeholder: 'عيد الفطر' }) +
        '<div class="full btnrow"><button class="btn out" type="submit">' + icon('plus') + ' إضافة عطلة</button></div>' +
      '</form></div>' +
    '<div class="card"><h3>' + icon('download') + '<span>نسخة احتياطية</span></h3>' +
      '<p class="muted" style="margin-top:0">صدّر ملف JSON فيه كل القضايا والمواعيد والإعدادات، واحفظه في مكان آمن. استيراده بيرجّع كل حاجة زي ما كانت.</p>' +
      '<div class="btnrow">' +
        '<button class="btn gold" id="exportBtn">' + icon('download') + ' تصدير نسخة</button>' +
        '<label class="btn out" style="margin:0">' + icon('upload') + ' استيراد <input type="file" id="importInput" accept="application/json,.json" hidden></label>' +
      '</div></div>' +
    '<div class="card"><h3>' + icon('info') + '<span>عن التطبيق والخصوصية</span></h3>' +
      '<p>مِداد تطبيق ويب مثبَّت على الجهاز (PWA). كل البيانات — القضايا، المواعيد، الإعدادات — محفوظة في قاعدة بيانات المتصفح (IndexedDB) على هذا الجهاز وحده. مفيش سيرفر، مفيش حساب، مفيش تسجيل دخول، ومفيش أي بيانات بتخرج من الجهاز.</p>' +
      '<p class="muted">مهم: مسح بيانات المتصفح أو مسح بيانات الموقع بيمسح كل حاجة. اعمل نسخة احتياطية بانتظام. لو الملف مهم جدًا، خزّن النسخة على جهاز تاني.</p>' +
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
    const date = $('#hDate', root).value;
    const name = $('#hName', root).value.trim();
    if (!date || !name) { toast('أدخل التاريخ واسم المناسبة'); return; }
    const st2 = settings();
    const list = (st2.holidays || []).filter(h => h.date !== date).concat([{ date, name }]);
    list.sort((a, b) => a.date.localeCompare(b.date));
    await saveSettings({ holidays: list });
    toast('تمت إضافة العطلة');
    renderSettings(root);
  });

  $('#exportBtn', root).addEventListener('click', exportBackup);
  $('#importInput', root).addEventListener('change', e => {
    const f = e.target.files && e.target.files[0];
    if (f) importBackup(f, root);
    e.target.value = '';
  });
  $('#wipeBtn', root).addEventListener('click', () => {
    confirmDialog('مسح كل البيانات نهائيًا من هذا الجهاز؟ مفيش رجوع إلا من نسخة احتياطية.', async () => {
      await dbClear('cases'); await dbClear('deadlines'); await dbClear('meta');
      S.cases = []; S.deadlines = []; S.meta = {};
      toast('تم مسح كل البيانات');
      route();
    }, 'مسح نهائي');
  });
}

function renderHolidays(root) {
  const box = $('#holidayList', root);
  const list = (settings().holidays || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  if (!list.length) { box.innerHTML = '<div class="empty">لا توجد عطلات مسجلة.</div>'; return; }
  box.innerHTML = list.map(h =>
    '<div class="doc-item"><span class="ext">' + h.date.slice(5) + '</span>' +
      '<div class="grow" style="flex:1"><b style="font-weight:500">' + esc(h.name) + '</b>' +
      '<div class="s muted">' + fmtDate(h.date) + ' — ' + AR_DAYS[parseISO(h.date).getDay()] + '</div></div>' +
      '<button class="btn sm danger" data-hdel="' + h.date + '">' + icon('trash') + '</button></div>').join('');
  $$('[data-hdel]', box).forEach(b => b.addEventListener('click', async () => {
    const list2 = (settings().holidays || []).filter(h => h.date !== b.dataset.hdel);
    await saveSettings({ holidays: list2 });
    renderSettings(root);
  }));
}

async function exportBackup() {
  const st = settings();
  const payload = {
    app: 'medad', version: 1, exportedAt: new Date().toISOString(),
    settings: st, cases: S.cases, deadlines: S.deadlines
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'medad-backup-' + todayISO() + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast('تم تصدير النسخة الاحتياطية');
}

function importBackup(file, root) {
  const reader = new FileReader();
  reader.onload = () => {
    let data;
    try { data = JSON.parse(String(reader.result)); } catch (e) { toast('الملف غير صالح'); return; }
    if (!data || data.app !== 'medad' || !Array.isArray(data.cases) || !Array.isArray(data.deadlines)) {
      toast('الملف ليس نسخة احتياطية من مِداد'); return;
    }
    confirmDialog('الاستيراد هيستبدل كل البيانات الحالية بـ ' + data.cases.length + ' قضية و' + data.deadlines.length + ' موعد. تكمل؟', async () => {
      await dbClear('cases'); await dbClear('deadlines');
      S.cases = data.cases; S.deadlines = data.deadlines;
      for (const c of S.cases) await dbPut('cases', c);
      for (const d of S.deadlines) await dbPut('deadlines', d);
      if (data.settings) await saveSettings(data.settings);
      toast('تم استيراد النسخة');
      route();
    }, 'استيراد');
  };
  reader.readAsText(file);
}

/* ============================ 12) البحث ============================ */
function renderSearch(root, args) {
  const q = decodeURIComponent((args && args[0]) || '').trim();
  root.innerHTML = '<div class="sectionhead"><div><h1>نتائج البحث</h1><p class="muted" style="margin:0">' + (q ? '«' + esc(q) + '»' : 'اكتب كلمة في شريط البحث') + '</p></div></div><div id="srBox"></div>';
  const box = $('#srBox', root);
  if (!q) { box.innerHTML = '<div class="empty">ابحث برقم القضية، اسم الموكل، الخصم، المحكمة، أو وصف الموعد.</div>'; return; }
  const t = q.toLowerCase();
  const hit = s => String(s == null ? '' : s).toLowerCase().indexOf(t) !== -1;
  const cases = S.cases.filter(c => [c.caseNo, c.year, c.client, c.opponent, c.court, c.circuit, c.subject, c.notes, c.type, c.status].some(hit));
  const dls = S.deadlines.filter(d => [d.label, d.article].some(hit) || (d.caseId && cases.some(c => c.id === d.caseId)));
  box.innerHTML =
    '<h2>القضايا (' + cases.length + ')</h2>' +
    (cases.length ? '<div class="list">' + cases.map(c => '<a class="row" href="#/cases/' + c.id + '"><div class="grow"><span class="t">' + esc(caseLabel(c)) + '</span><span class="s">' + esc(c.subject || '') + '</span></div></a>').join('') + '</div>' : '<div class="empty">لا نتائج</div>') +
    '<h2 style="margin-top:18px">المواعيد (' + dls.length + ')</h2>' +
    (dls.length ? '<div class="list">' + dls.map(d => {
      const stt = deadlineState(d.dueDate);
      return '<div class="row"><div class="grow"><span class="t">' + esc(d.label || '') + '</span><span class="s">' + fmtDate(d.dueDate) + ' — ' + esc(d.article || '') + '</span></div><span class="badge ' + stt.cls + '">' + esc(stt.label) + '</span></div>';
    }).join('') + '</div>' : '<div class="empty">لا نتائج</div>');
}

/* ============================ 13) التسجيل والإقلاع ============================ */
MODULES.push(
  { id: 'dashboard', path: 'dashboard', title: 'لوحة التحكم', icon: 'home', render: renderDashboard },
  { id: 'deadlines', path: 'deadlines', title: 'المواعيد', icon: 'scale', render: renderDeadlines },
  { id: 'cases', path: 'cases', title: 'القضايا', icon: 'folder', render: renderCases },
  { id: 'settings', path: 'settings', title: 'الإعدادات', icon: 'gear', render: renderSettings },
  { id: 'search', path: 'search', title: 'البحث', icon: 'search', hidden: true, render: renderSearch },
  { id: 'printcase', path: 'printcase', title: 'طباعة', icon: 'print', hidden: true, render: renderCasePrint }
);

function wireGlobal() {
  $('#searchForm').addEventListener('submit', e => {
    e.preventDefault();
    const q = $('#searchInput').value.trim();
    if (q) location.hash = '#/search/' + encodeURIComponent(q);
  });
  window.addEventListener('hashchange', route);
}

let deferredPrompt = null;
function wireInstall() {
  const btn = $('#installBtn');
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); deferredPrompt = e; btn.hidden = false;
  });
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
    S.cases = await dbAll('cases');
    S.deadlines = await dbAll('deadlines');
    const metaRows = await dbAll('meta');
    metaRows.forEach(r => { S.meta[r.key] = r.value; });
    if (!S.meta.settings) await saveSettings({});
  } catch (e) {
    document.body.innerHTML = '<div style="padding:24px;font-family:sans-serif">تعذر فتح قاعدة البيانات المحلية على هذا المتصفح. جرّب متصفحًا آخر (Chrome أو Safari حديث) أو اخرج من وضع التصفح الخاص.</div>';
    console.error(e);
    return;
  }
  wireGlobal();
  wireInstall();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  route();
}

document.addEventListener('DOMContentLoaded', boot);
