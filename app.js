'use strict';

/* ---------- Constants ---------- */
const STORAGE_KEY = 'personalMoodLog';
const LANG_KEY = 'pulseLang';
const THEME_KEY = 'pulseTheme';
const LANG_ORDER = ['ar', 'en', 'ru'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SVG_NS = 'http://www.w3.org/2000/svg';

const W = 320;
const H = 200;
const PAD = { l: 30, r: 14, t: 12, b: 28 };

/* Name of the NEXT language, written in the CURRENT language */
const LANG_NAMES = {
  ar: { en: 'الإنجليزية', ru: 'الروسية' },
  en: { ar: 'Arabic', ru: 'Russian' },
  ru: { ar: 'Арабский', en: 'Английский' }
};

const T = {
  ar: {
    entryTitle: '📝 إدخال اليوم', dateLabel: 'التاريخ', posLabel: 'إيجابي', negLabel: 'سلبي',
    save: '💾 حفظ', saved: '✅ تم الحفظ', errStorage: '⚠️ مساحة التخزين ممتلئة',
    errFuture: '⚠️ لا يمكن تسجيل تاريخ في المستقبل', errDate: '⚠️ تاريخ غير صالح',
    statsTitle: '📊 الإحصائيات', s7: 'آخر 7 أيام', s30: 'آخر 30 يوماً', s365: 'آخر 365 يوماً',
    chartTitle: '📈 الاتجاه', reset: '♻️ إعادة ضبط التطبيق',
    resetWarn: 'سيتم حذف جميع السجلات. هل أنت متأكد؟', resetYes: 'نعم، احذف كل شيء', cancel: 'إلغاء',
    resetDone: '✅ تمت إعادة الضبط', legPos: 'إيجابي', legNeg: 'سلبي', empty: '—'
  },
  en: {
    entryTitle: "📝 Today's entry", dateLabel: 'Date', posLabel: 'Positive', negLabel: 'Negative',
    save: '💾 Save', saved: '✅ Saved', errStorage: '⚠️ Storage is full',
    errFuture: '⚠️ Future dates are not allowed', errDate: '⚠️ Invalid date',
    statsTitle: '📊 Statistics', s7: 'Last 7 days', s30: 'Last 30 days', s365: 'Last 365 days',
    chartTitle: '📈 Trend', reset: '♻️ Reset App',
    resetWarn: 'This will delete all entries. Are you sure?', resetYes: 'Yes, delete everything', cancel: 'Cancel',
    resetDone: '✅ App has been reset', legPos: 'Positive', legNeg: 'Negative', empty: '—'
  },
  ru: {
    entryTitle: '📝 Запись за день', dateLabel: 'Дата', posLabel: 'Позитив', negLabel: 'Негатив',
    save: '💾 Сохранить', saved: '✅ Сохранено', errStorage: '⚠️ Память переполнена',
    errFuture: '⚠️ Нельзя указать будущую дату', errDate: '⚠️ Некорректная дата',
    statsTitle: '📊 Статистика', s7: 'Последние 7 дней', s30: 'Последние 30 дней', s365: 'Последние 365 дней',
    chartTitle: '📈 Тренд', reset: '♻️ Сбросить приложение',
    resetWarn: 'Все записи будут удалены. Вы уверены?', resetYes: 'Да, удалить всё', cancel: 'Отмена',
    resetDone: '✅ Приложение сброшено', legPos: 'Позитив', legNeg: 'Негатив', empty: '—'
  }
};

/* ---------- Helpers ---------- */
const $ = (id) => document.getElementById(id);

function svgEl(tag, attrs = {}, cls) {
  const el = document.createElementNS(SVG_NS, tag);
  Object.keys(attrs).forEach((k) => el.setAttribute(k, String(attrs[k])));
  if (cls) el.setAttribute('class', cls);
  return el;
}

function formatDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function todayStr() {
  return formatDate(new Date());
}

function shortDate(key) {
  return `${key.slice(8, 10)}/${key.slice(5, 7)}`;
}

/* Returns an array of date keys, newest first, ending today */
function rangeDays(n) {
  const days = [];
  const d = new Date();
  for (let i = 0; i < n; i++) {
    days.push(formatDate(d));
    d.setDate(d.getDate() - 1);
  }
  return days;
}

function isValidScore(v) {
  return Number.isInteger(v) && v >= 1 && v <= 10;
}

/* ---------- Storage ---------- */
function loadData() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const clean = {};
    Object.keys(raw).forEach((key) => {
      const e = raw[key];
      if (DATE_RE.test(key) && e && isValidScore(e.p) && isValidScore(e.n)) {
        clean[key] = { p: e.p, n: e.n };
      }
    });
    return clean;
  } catch (err) {
    return {};
  }
}

function persistData(next) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return true;
  } catch (err) {
    return false;
  }
}

let data = loadData();

/* ---------- Telegram ---------- */
const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
if (tg) {
  tg.ready();
  tg.expand();
}

/* ---------- State ---------- */
let lang = LANG_ORDER.includes(localStorage.getItem(LANG_KEY)) ? localStorage.getItem(LANG_KEY) : 'en';
let chartRange = 7;

/* ---------- Theme ---------- */
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $('themeToggle').textContent = theme === 'dark' ? '☀️' : '🌙';
}

function resolveTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  if (tg && (tg.colorScheme === 'light' || tg.colorScheme === 'dark')) return tg.colorScheme;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function initTheme() {
  applyTheme(resolveTheme());
  if (tg && typeof tg.onEvent === 'function' && !localStorage.getItem(THEME_KEY)) {
    tg.onEvent('themeChanged', () => applyTheme(resolveTheme()));
  }
}

function toggleTheme() {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem(THEME_KEY, next);
  applyTheme(next);
}

/* ---------- Language ---------- */
function applyLang() {
  const strings = T[lang];
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';

  $('entryTitle').textContent = strings.entryTitle;
  $('dateLabel').textContent = strings.dateLabel;
  $('posLabel').textContent = strings.posLabel;
  $('negLabel').textContent = strings.negLabel;
  $('saveBtn').textContent = strings.save;
  $('statsTitle').textContent = strings.statsTitle;
  $('stat7Title').textContent = strings.s7;
  $('stat30Title').textContent = strings.s30;
  $('stat365Title').textContent = strings.s365;
  $('chartTitle').textContent = strings.chartTitle;
  $('resetBtn').textContent = strings.reset;
  $('resetWarning').textContent = strings.resetWarn;
  $('resetConfirmBtn').textContent = strings.resetYes;
  $('resetCancelBtn').textContent = strings.cancel;

  const idx = LANG_ORDER.indexOf(lang);
  const next = LANG_ORDER[(idx + 1) % LANG_ORDER.length];
  $('langToggle').textContent = LANG_NAMES[lang][next];

  renderStats();
  renderChart();
}

function toggleLang() {
  const idx = LANG_ORDER.indexOf(lang);
  lang = LANG_ORDER[(idx + 1) % LANG_ORDER.length];
  localStorage.setItem(LANG_KEY, lang);
  applyLang();
}

/* ---------- Messages ---------- */
function showMessage(text, isError) {
  const el = $('entryMessage');
  el.textContent = text;
  el.classList.toggle('error', Boolean(isError));
}

/* ---------- Entry form ---------- */
function setOutputs() {
  $('posValue').textContent = $('posSlider').value;
  $('negValue').textContent = $('negSlider').value;
}

function fillFormForDate(key) {
  const entry = data[key];
  $('posSlider').value = entry ? entry.p : 5;
  $('negSlider').value = entry ? entry.n : 5;
  setOutputs();
}

function saveEntry() {
  const key = $('entryDate').value;
  const today = todayStr();

  if (!DATE_RE.test(key)) return showMessage(T[lang].errDate, true);
  if (key > today) return showMessage(T[lang].errFuture, true);

  const prev = data[key];
  const nextData = { ...data, [key]: { p: Number($('posSlider').value), n: Number($('negSlider').value) } };

  if (!persistData(nextData)) {
    return showMessage(T[lang].errStorage, true);
  }

  data = nextData;
  showMessage(T[lang].saved, false);
  renderStats();
  renderChart();
  return prev;
}

/* ---------- Statistics ---------- */
function sumRange(n) {
  let p = 0;
  let neg = 0;
  let count = 0;
  rangeDays(n).forEach((day) => {
    const e = data[day];
    if (e) {
      p += e.p;
      neg += e.n;
      count++;
    }
  });
  return { p, n: neg, count };
}

function renderStats() {
  [[7, 'stat7'], [30, 'stat30'], [365, 'stat365']].forEach(([n, id]) => {
    const el = $(id);
    const s = sumRange(n);
    el.textContent = '';
    if (s.count === 0) {
      el.textContent = T[lang].empty;
      return;
    }
    const pos = document.createElement('span');
    pos.className = 'p';
    pos.textContent = String(s.p);

    const neg = document.createElement('span');
    neg.className = 'n';
    neg.textContent = String(s.n);

    el.appendChild(pos);
    el.appendChild(document.createTextNode(' / '));
    el.appendChild(neg);
  });
}

/* ---------- Chart ---------- */
function renderChart() {
  const box = $('chartBox');
  box.textContent = '';

  const days = rangeDays(chartRange).reverse(); // oldest first
  const N = days.length;
  const plotW = W - PAD.l - PAD.r;
  const plotH = H - PAD.t - PAD.b;

  const xAt = (i) => PAD.l + (N === 1 ? plotW / 2 : (i * plotW) / (N - 1));
  const yAt = (v) => PAD.t + ((10 - v) / 9) * plotH;

  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img' });

  // Horizontal grid lines and Y-axis labels (1, 5, 10)
  [1, 5, 10].forEach((v) => {
    const y = yAt(v);
    svg.appendChild(svgEl('line', { x1: PAD.l, x2: W - PAD.r, y1: y, y2: y }, 'grid-line'));
    const label = svgEl('text', { x: PAD.l - 6, y: y + 4, 'text-anchor': 'end' }, 'axis-text');
    label.textContent = String(v);
    svg.appendChild(label);
  });

  // X-axis labels: first, middle, last
  const labelIdx = new Set([0, Math.floor((N - 1) / 2), N - 1]);
  labelIdx.forEach((i) => {
    const anchor = i === 0 ? 'start' : i === N - 1 ? 'end' : 'middle';
    const label = svgEl('text', { x: xAt(i), y: H - 8, 'text-anchor': anchor }, 'axis-text');
    label.textContent = shortDate(days[i]);
    svg.appendChild(label);
  });

  // Lines: a gap in data breaks the line
  const series = [
    { key: 'p', line: 'line-pos', dot: 'dot-pos', label: 'label-pos', legend: 'legPos' },
    { key: 'n', line: 'line-neg', dot: 'dot-neg', label: 'label-neg', legend: 'legNeg' }
  ];

  series.forEach((s) => {
    let d = '';
    let pen = false;
    days.forEach((day, i) => {
      const e = data[day];
      if (!e) {
        pen = false;
        return;
      }
      d += `${pen ? 'L' : 'M'}${xAt(i)} ${yAt(e[s.key])} `;
      pen = true;
    });
    if (d) svg.appendChild(svgEl('path', { d: d.trim() }, s.line));
  });

  // Data points
  series.forEach((s) => {
    days.forEach((day, i) => {
      const e = data[day];
      if (!e) return;
      const value = e[s.key];
      const cx = xAt(i);
      const cy = yAt(value);
      const dot = svgEl('circle', { cx, cy, r: 5, tabindex: 0 }, `dot ${s.dot}`);

      const title = svgEl('title', {});
      title.textContent = `${shortDate(day)} · ${T[lang][s.legend]}: ${value}`;
      dot.appendChild(title);

      const open = (ev) => {
        ev.stopPropagation();
        showBubble(day, cx, cy, value, s.label);
      };
      dot.addEventListener('click', open);
      dot.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') open(ev);
      });
      svg.appendChild(dot);
    });
  });

  // Bubble layer sits on top of everything
  const bubbleLayer = svgEl('g', {});
  svg.appendChild(bubbleLayer);

  const clearBubble = () => {
    bubbleLayer.textContent = '';
  };

  const showBubble = (day, cx, cy, value, colorClass) => {
    clearBubble();
    const text = `${shortDate(day)} · ${value}`;
    const bubbleW = text.length * 7 + 16;
    const bubbleH = 22;

    let bx = cx - bubbleW / 2;
    bx = Math.max(2, Math.min(bx, W - bubbleW - 2));

    let by = cy - bubbleH - 10;
    if (by < 2) by = cy + 10;

    const group = svgEl('g', {});
    group.appendChild(svgEl('rect', {
      x: bx, y: by, width: bubbleW, height: bubbleH, rx: 8, ry: 8
    }, `bubble-bg ${colorClass}`));

    const label = svgEl('text', {
      x: bx + bubbleW / 2, y: by + bubbleH / 2 + 4, 'text-anchor': 'middle'
    }, 'bubble-text');
    label.textContent = text;
    group.appendChild(label);

    bubbleLayer.appendChild(group);
  };

  svg.addEventListener('click', clearBubble);

  box.appendChild(svg);
}

function setChartRange(n) {
  chartRange = n;
  $('chart7Btn').classList.toggle('active', n === 7);
  $('chart30Btn').classList.toggle('active', n === 30);
  renderChart();
}

/* ---------- Reset ---------- */
function showResetConfirm(show) {
  $('resetBtn').classList.toggle('hidden', show);
  $('resetConfirm').classList.toggle('hidden', !show);
}

function resetApp() {
  localStorage.removeItem(STORAGE_KEY);
  data = {};
  $('entryDate').value = todayStr();
  fillFormForDate($('entryDate').value);
  showResetConfirm(false);
  showMessage(T[lang].resetDone, false);
  renderStats();
  renderChart();
}

/* ---------- Init ---------- */
function init() {
  const today = todayStr();
  $('entryDate').max = today;
  $('entryDate').value = today;

  initTheme();
  fillFormForDate(today);
  applyLang();

  $('posSlider').addEventListener('input', setOutputs);
  $('negSlider').addEventListener('input', setOutputs);

  $('entryDate').addEventListener('change', () => {
    const key = $('entryDate').value;
    if (!DATE_RE.test(key)) return showMessage(T[lang].errDate, true);
    if (key > todayStr()) {
      $('entryDate').value = todayStr();
      return showMessage(T[lang].errFuture, true);
    }
    showMessage('', false);
    fillFormForDate(key);
  });

  $('saveBtn').addEventListener('click', saveEntry);
  $('langToggle').addEventListener('click', toggleLang);
  $('themeToggle').addEventListener('click', toggleTheme);
  $('chart7Btn').addEventListener('click', () => setChartRange(7));
  $('chart30Btn').addEventListener('click', () => setChartRange(30));

  $('resetBtn').addEventListener('click', () => showResetConfirm(true));
  $('resetCancelBtn').addEventListener('click', () => showResetConfirm(false));
  $('resetConfirmBtn').addEventListener('click', resetApp);
}

init();
