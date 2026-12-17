'use strict';

const STORAGE_KEY = 'personalMoodLog';
const LANG_KEY = 'pulseLang';
const THEME_KEY = 'pulseTheme';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const LANG_ORDER = ['ar', 'en', 'ru'];
const LANG_NAMES = {
  ar: { ar: 'العربية', en: 'الإنجليزية', ru: 'الروسية' },
  en: { ar: 'Arabic', en: 'English', ru: 'Russian' },
  ru: { ar: 'Арабский', en: 'Английский', ru: 'Русский' }
};

const T = {
  ar: {
    logTitle: '📝 تسجيل يوم', date: '📅 التاريخ', positive: '🙂 إيجابي', negative: '😔 سلبي',
    save: '💾 حفظ', saved: '✅ تم الحفظ', storageFull: '⚠️ مساحة التخزين ممتلئة',
    invalidDate: '⚠️ تاريخ غير صالح', futureDate: '⚠️ لا يمكن التسجيل لتاريخ مستقبلي',
    editing: '✏️ تعديل تسجيل سابق', newEntry: '➕ تسجيل جديد لهذا اليوم',
    statsTitle: '📊 الإحصائيات (مجموع الأيام)', colPeriod: 'الفترة', colPos: '🙂', colNeg: '😔', colBal: 'الرصيد',
    p7: 'آخر 7 أيام', p30: 'آخر 30 يوماً', p365: 'آخر 365 يوماً',
    chartTitle: '📈 الاتجاه', chart7: '7 أيام', chart30: '30 يوماً',
    legendPos: 'إيجابي', legendNeg: 'سلبي', noData: 'لا توجد بيانات في هذه الفترة',
    reset: '♻️ إعادة تعيين التطبيق', resetConfirm: '⚠️ اضغط مرة أخرى للتأكيد النهائي', resetDone: '🗑️ تمت إعادة التعيين'
  },
  en: {
    logTitle: '📝 Log a day', date: '📅 Date', positive: '🙂 Positive', negative: '😔 Negative',
    save: '💾 Save', saved: '✅ Saved', storageFull: '⚠️ Storage is full',
    invalidDate: '⚠️ Invalid date', futureDate: '⚠️ You cannot log a future date',
    editing: '✏️ Editing an earlier entry', newEntry: '➕ New entry for this day',
    statsTitle: '📊 Statistics (sum of days)', colPeriod: 'Period', colPos: '🙂', colNeg: '😔', colBal: 'Balance',
    p7: 'Last 7 days', p30: 'Last 30 days', p365: 'Last 365 days',
    chartTitle: '📈 Trend', chart7: '7 days', chart30: '30 days',
    legendPos: 'Positive', legendNeg: 'Negative', noData: 'No data in this period',
    reset: '♻️ Reset app', resetConfirm: '⚠️ Tap again to confirm', resetDone: '🗑️ App has been reset'
  },
  ru: {
    logTitle: '📝 Запись дня', date: '📅 Дата', positive: '🙂 Позитив', negative: '😔 Негатив',
    save: '💾 Сохранить', saved: '✅ Сохранено', storageFull: '⚠️ Память заполнена',
    invalidDate: '⚠️ Неверная дата', futureDate: '⚠️ Нельзя записать будущую дату',
    editing: '✏️ Редактирование прошлой записи', newEntry: '➕ Новая запись на этот день',
    statsTitle: '📊 Статистика (сумма дней)', colPeriod: 'Период', colPos: '🙂', colNeg: '😔', colBal: 'Баланс',
    p7: 'Последние 7 дней', p30: 'Последние 30 дней', p365: 'Последние 365 дней',
    chartTitle: '📈 Тренд', chart7: '7 дней', chart30: '30 дней',
    legendPos: 'Позитив', legendNeg: 'Негатив', noData: 'Нет данных за этот период',
    reset: '♻️ Сбросить приложение', resetConfirm: '⚠️ Нажмите ещё раз для подтверждения', resetDone: '🗑️ Приложение сброшено'
  }
};

const tg = window.Telegram && window.Telegram.WebApp;
if (tg) { tg.ready(); tg.expand(); }

let lang = 'ar';
let theme = 'light';
let chartDays = 7;
let resetStage = 0;
let data = {};

const $ = (id) => document.getElementById(id);

/* ---------- Dates ---------- */
function toKey(d) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}
function todayKey() { return toKey(new Date()); }
function parseKey(k) {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
}
function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}
function isValidKey(k) {
  if (typeof k !== 'string' || !DATE_RE.test(k)) return false;
  const d = parseKey(k);
  return toKey(d) === k;
}

/* ---------- Storage ---------- */
function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const clean = {};
    for (const key of Object.keys(parsed)) {
      const e = parsed[key];
      if (isValidKey(key) && e &&
          Number.isInteger(e.p) && e.p >= 1 && e.p <= 10 &&
          Number.isInteger(e.n) && e.n >= 1 && e.n <= 10) {
        clean[key] = { p: e.p, n: e.n };
      }
    }
    return clean;
  } catch (_) {
    return {};
  }
}
function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (_) {
    return false;
  }
}

/* ---------- Stats ---------- */
function totals(days) {
  let p = 0, n = 0;
  const end = new Date();
  for (let i = 0; i < days; i++) {
    const e = data[toKey(addDays(end, -i))];
    if (e) { p += e.p; n += e.n; }
  }
  return { p, n, balance: p - n };
}

function renderStats() {
  const body = $('statsBody');
  body.replaceChildren();
  const rows = [
    { label: T[lang].p7, days: 7 },
    { label: T[lang].p30, days: 30 },
    { label: T[lang].p365, days: 365 }
  ];
  for (const r of rows) {
    const t = totals(r.days);
    const tr = document.createElement('tr');
    const cells = [
      { text: r.label },
      { text: String(t.p) },
      { text: String(t.n) },
      { text: (t.balance > 0 ? '+' : '') + t.balance,
        cls: t.balance >= 0 ? 'bal-pos' : 'bal-neg' }
    ];
    for (const c of cells) {
      const td = document.createElement('td');
      td.textContent = c.text;
      if (c.cls) td.className = c.cls;
      tr.appendChild(td);
    }
    body.appendChild(tr);
  }
}

/* ---------- Chart (SVG, built with DOM APIs) ---------- */
const SVG_NS = 'http://www.w3.org/2000/svg';
function svgEl(name, attrs) {
  const el = document.createElementNS(SVG_NS, name);
  for (const k of Object.keys(attrs)) el.setAttribute(k, attrs[k]);
  return el;
}

function renderChart() {
  const box = $('chartBox');
  box.replaceChildren();
  const N = chartDays;
  const W = 320, H = 180, padX = 20, padY = 16;
  const end = new Date();
  const keys = [];
  for (let i = N - 1; i >= 0; i--) keys.push(toKey(addDays(end, -i)));

  const hasAny = keys.some((k) => data[k]);
  if (!hasAny) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = T[lang].noData;
    box.appendChild(p);
    return;
  }

  const x = (i) => N === 1 ? W / 2 : padX + i * (W - 2 * padX) / (N - 1);
  const y = (v) => H - padY - (v - 1) * (H - 2 * padY) / 9;

  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img' });

  for (const v of [1, 5, 10]) {
    svg.appendChild(svgEl('line', { x1: padX, x2: W - padX, y1: y(v), y2: y(v), class: 'grid' }));
    const t = svgEl('text', { x: 2, y: y(v) + 4, class: 'axis' });
    t.textContent = String(v);
    svg.appendChild(t);
  }

  const drawSeries = (field, color) => {
    let segment = [];
    const flush = () => {
      if (segment.length > 1) {
        svg.appendChild(svgEl('polyline', {
          points: segment.map((pt) => pt.join(',')).join(' '),
          fill: 'none', stroke: color, 'stroke-width': 2.5,
          'stroke-linejoin': 'round', 'stroke-linecap': 'round'
        }));
      }
      segment = [];
    };
    keys.forEach((k, i) => {
      const e = data[k];
      if (e) {
        const pt = [x(i), y(e[field])];
        segment.push(pt);
        svg.appendChild(svgEl('circle', { cx: pt[0], cy: pt[1], r: 3.5, fill: color }));
      } else {
        flush();
      }
    });
    flush();
  };
  drawSeries('p', getComputedStyle(document.documentElement).getPropertyValue('--pos').trim());
  drawSeries('n', getComputedStyle(document.documentElement).getPropertyValue('--neg').trim());

  const first = parseKey(keys[0]);
  const last = parseKey(keys[N - 1]);
  const fmt = (d) => `${d.getDate()}/${d.getMonth() + 1}`;
  const l1 = svgEl('text', { x: padX, y: H - 2, class: 'axis' });
  l1.textContent = fmt(first);
  const l2 = svgEl('text', { x: W - padX, y: H - 2, class: 'axis', 'text-anchor': 'end' });
  l2.textContent = fmt(last);
  svg.appendChild(l1);
  svg.appendChild(l2);

  box.appendChild(svg);
}

/* ---------- Entry form ---------- */
function setSliderLabels() {
  $('posVal').textContent = $('posSlider').value;
  $('negVal').textContent = $('negSlider').value;
}

function loadFormForDate(key) {
  const e = data[key];
  $('posSlider').value = e ? e.p : 5;
  $('negSlider').value = e ? e.n : 5;
  setSliderLabels();
  $('entryHint').textContent = e ? T[lang].editing : T[lang].newEntry;
}

function showMsg(text) { $('msg').textContent = text; }

function onSave() {
  const key = $('dateInput').value;
  if (!isValidKey(key)) { showMsg(T[lang].invalidDate); return; }
  if (key > todayKey()) { showMsg(T[lang].futureDate); return; }
  data[key] = { p: Number($('posSlider').value), n: Number($('negSlider').value) };
  if (!saveData()) {
    delete data[key];
    showMsg(T[lang].storageFull);
    return;
  }
  loadFormForDate(key);
  showMsg(T[lang].saved);
  renderAll();
}

function onReset() {
  if (resetStage === 0) {
    resetStage = 1;
    $('resetBtn').textContent = T[lang].resetConfirm;
    return;
  }
  localStorage.removeItem(STORAGE_KEY);
  data = {};
  resetStage = 0;
  $('resetBtn').textContent = T[lang].reset;
  $('dateInput').value = todayKey();
  loadFormForDate(todayKey());
  showMsg('');
  $('resetHint').textContent = T[lang].resetDone;
  renderAll();
}

/* ---------- Language & theme ---------- */
function applyLang(newLang) {
  lang = newLang;
  localStorage.setItem(LANG_KEY, lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (T[lang][key] !== undefined) el.textContent = T[lang][key];
  });

  const next = LANG_ORDER[(LANG_ORDER.indexOf(lang) + 1) % LANG_ORDER.length];
  $('langBtn').textContent = LANG_NAMES[lang][next];

  resetStage = 0;
  $('resetBtn').textContent = T[lang].reset;
  $('resetHint').textContent = '';
  $('dateInput').value = $('dateInput').value || todayKey();
  loadFormForDate($('dateInput').value);
  renderAll();
  setChartButtons();
}

function applyTheme(newTheme) {
  theme = newTheme;
  localStorage.setItem(THEME_KEY, theme);
  document.documentElement.dataset.theme = theme;
  $('themeBtn').textContent = theme === 'dark' ? '☀️' : '🌙';
  renderChart();
}

function resolveTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  if (tg && (tg.colorScheme === 'dark' || tg.colorScheme === 'light')) return tg.colorScheme;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function resolveLang() {
  const saved = localStorage.getItem(LANG_KEY);
  return LANG_ORDER.includes(saved) ? saved : 'ar';
}

function setChartButtons() {
  $('chart7').classList.toggle('active', chartDays === 7);
  $('chart30').classList.toggle('active', chartDays === 30);
}

function renderAll() {
  renderStats();
  renderChart();
}

/* ---------- Init ---------- */
function init() {
  data = loadData();

  $('dateInput').max = todayKey();
  $('dateInput').value = todayKey();
  $('dateInput').addEventListener('change', () => {
    const k = $('dateInput').value;
    if (!isValidKey(k) || k > todayKey()) {
      $('dateInput').value = todayKey();
    }
    showMsg('');
    loadFormForDate($('dateInput').value);
  });

  $('posSlider').addEventListener('input', setSliderLabels);
  $('negSlider').addEventListener('input', setSliderLabels);
  $('saveBtn').addEventListener('click', onSave);
  $('resetBtn').addEventListener('click', onReset);

  $('chart7').addEventListener('click', () => { chartDays = 7; setChartButtons(); renderChart(); });
  $('chart30').addEventListener('click', () => { chartDays = 30; setChartButtons(); renderChart(); });

  $('langBtn').addEventListener('click', () => {
    const next = LANG_ORDER[(LANG_ORDER.indexOf(lang) + 1) % LANG_ORDER.length];
    applyLang(next);
  });
  $('themeBtn').addEventListener('click', () => applyTheme(theme === 'dark' ? 'light' : 'dark'));

  applyTheme(resolveTheme());
  applyLang(resolveLang());
  setChartButtons();
}

init();
