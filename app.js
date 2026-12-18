(function () {
  'use strict';

  // ---------- Constants ----------
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const LANG_ORDER = ['ar', 'en', 'ru'];
  const KEY_DATA = 'personalMoodLog';
  const KEY_LANG = 'pulseLang';
  const KEY_THEME = 'pulseTheme';
  const APP_NAME = 'pulse';
  const DATA_VERSION = 1;
  const MAX_NOTE = 200;

  // ---------- Translations (textContent only) ----------
  const I18N = {
    ar: {
      dir: 'rtl', title: 'Fox 🦊 Pulse', entryTitle: 'الإدخال اليومي', date: 'التاريخ',
      pos: 'إيجابي', neg: 'سلبي', posLabel: '😊 إيجابي', negLabel: '😔 سلبي',
      note: 'ملاحظة', save: '💾 حفظ', clear: 'مسح',
      saved: 'تم الحفظ', invalidDate: 'تاريخ غير صالح', statsTitle: 'إحصاءات متحركة',
      s7: 'آخر 7 أيام', s30: 'آخر 30 يومًا', s365: 'آخر 365 يومًا', streak: 'سلسلة التسجيل',
      days: 'يوم', monthTitle: 'ملخص الشهر', totalPos: 'مجموع الإيجابي', totalNeg: 'مجموع السلبي',
      avg: 'المتوسط', count: 'أيام مسجلة', trendTitle: 'الاتجاه', legPos: 'إيجابي', legNeg: 'سلبي',
      legAvg: 'المتوسط المتحرك (7 أيام)', patternTitle: 'النمط الأسبوعي', day: 'اليوم',
      avgPos: 'متوسط الإيجابي', avgNeg: 'متوسط السلبي', entriesTitle: 'المدخلات',
      noEntries: 'لا توجد مدخلات بعد', dataTitle: 'البيانات', export: 'تصدير JSON',
      import: 'استيراد JSON', importOk: 'تم الاستيراد بنجاح', importErr: 'ملف غير صالح',
      reset: '♻️ إعادة ضبط التطبيق', confirmReset: 'تأكيد الإعادة', cancel: 'إلغاء',
      resetDone: 'تمت إعادة الضبط', chartDesc: 'درجات إيجابية وسلبية عبر الزمن مع متوسط متحرك لسبعة أيام.',
      days7: ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'],
      theme: 'الوضع الداكن', langBtn: 'AR / EN / RU'
    },
    en: {
      dir: 'ltr', title: 'Fox 🦊 Pulse', entryTitle: 'Daily entry', date: 'Date',
      pos: 'Positive', neg: 'Negative', posLabel: '😊 Positive', negLabel: '😔 Negative',
      note: 'Note', save: '💾 Save', clear: 'Clear',
      saved: 'Saved', invalidDate: 'Invalid date', statsTitle: 'Rolling statistics',
      s7: 'Last 7 days', s30: 'Last 30 days', s365: 'Last 365 days', streak: 'Recording streak',
      days: 'days', monthTitle: 'Monthly summary', totalPos: 'Total positive', totalNeg: 'Total negative',
      avg: 'Average', count: 'Logged days', trendTitle: 'Trend', legPos: 'Positive', legNeg: 'Negative',
      legAvg: '7-day average', patternTitle: 'Weekly pattern', day: 'Day',
      avgPos: 'Avg positive', avgNeg: 'Avg negative', entriesTitle: 'Entries',
      noEntries: 'No entries yet', dataTitle: 'Data', export: 'Export JSON',
      import: 'Import JSON', importOk: 'Imported successfully', importErr: 'Invalid file',
      reset: '♻️ Reset App', confirmReset: 'Confirm reset', cancel: 'Cancel',
      resetDone: 'App reset', chartDesc: 'Positive and negative scores over time, with a 7-day moving average.',
      days7: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      theme: 'Dark mode', langBtn: 'AR / EN / RU'
    },
    ru: {
      dir: 'ltr', title: 'Fox 🦊 Pulse', entryTitle: 'Ежедневная запись', date: 'Дата',
      pos: 'Позитив', neg: 'Негатив', posLabel: '😊 Позитив', negLabel: '😔 Негатив',
      note: 'Заметка', save: '💾 Сохранить', clear: 'Очистить',
      saved: 'Сохранено', invalidDate: 'Неверная дата', statsTitle: 'Скользящая статистика',
      s7: 'Последние 7 дней', s30: 'Последние 30 дней', s365: 'Последние 365 дней', streak: 'Серия записей',
      days: 'дн.', monthTitle: 'Сводка за месяц', totalPos: 'Сумма позитива', totalNeg: 'Сумма негатива',
      avg: 'Среднее', count: 'Дней с записями', trendTitle: 'Тренд', legPos: 'Позитив', legNeg: 'Негатив',
      legAvg: 'Среднее за 7 дней', patternTitle: 'Недельная закономерность', day: 'День',
      avgPos: 'Средний позитив', avgNeg: 'Средний негатив', entriesTitle: 'Записи',
      noEntries: 'Записей пока нет', dataTitle: 'Данные', export: 'Экспорт JSON',
      import: 'Импорт JSON', importOk: 'Импорт выполнен', importErr: 'Неверный файл',
      reset: '♻️ Сбросить приложение', confirmReset: 'Подтвердить сброс', cancel: 'Отмена',
      resetDone: 'Приложение сброшено', chartDesc: 'Позитивные и негативные оценки во времени со скользящим средним за 7 дней.',
      days7: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
      theme: 'Тёмная тема', langBtn: 'AR / EN / RU'
    }
  };

  // ---------- State ----------
  let lang = 'en';
  let theme = 'light';
  let data = { appName: APP_NAME, version: DATA_VERSION, entries: {} };

  // ---------- DOM helpers ----------
  const $ = (id) => document.getElementById(id);

  // ---------- Date helpers ----------
  function isValidDate(str) {
    if (typeof str !== 'string' || !DATE_RE.test(str)) return false;
    const [y, m, d] = str.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }

  function toKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseKey(key) {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function addDays(key, n) {
    const dt = parseKey(key);
    dt.setDate(dt.getDate() + n);
    return toKey(dt);
  }

  function todayKey() {
    return toKey(new Date());
  }

  // ---------- Validation / storage ----------
  function isValidScore(v) {
    return Number.isInteger(v) && v >= 0 && v <= 10;
  }

  function sanitizeEntries(raw) {
    const clean = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return clean;
    for (const key of Object.keys(raw)) {
      const e = raw[key];
      if (!isValidDate(key) || !e || typeof e !== 'object') continue;
      if (!isValidScore(e.pos) || !isValidScore(e.neg)) continue;
      const note = typeof e.note === 'string' ? e.note.slice(0, MAX_NOTE) : '';
      clean[key] = { pos: e.pos, neg: e.neg, note };
    }
    return clean;
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(KEY_DATA);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.appName === APP_NAME && parsed.version === DATA_VERSION) {
        data.entries = sanitizeEntries(parsed.entries);
      }
    } catch (_) {
      data.entries = {};
    }
  }

  function saveData() {
    try {
      localStorage.setItem(KEY_DATA, JSON.stringify(data));
      return true;
    } catch (_) {
      return false;
    }
  }

  // ---------- Language ----------
  function t(key) {
    return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  }

  function applyLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = t('dir');
    document.documentElement.dataset.lang = lang;

    const set = (id, key) => { $(id).textContent = t(key); };
    set('appTitle', 'title');
    set('entryTitle', 'entryTitle');
    set('dateLabel', 'date');
    set('posLabel', 'posLabel');
    set('negLabel', 'negLabel');
    set('noteLabel', 'note');
    set('saveBtn', 'save');
    set('clearEntryBtn', 'clear');
    set('statsTitle', 'statsTitle');
    set('stat7Label', 's7');
    set('stat30Label', 's30');
    set('stat365Label', 's365');
    set('streakLabel', 'streak');
    set('monthTitle', 'monthTitle');
    set('mTotalPosLabel', 'totalPos');
    set('mTotalNegLabel', 'totalNeg');
    set('mAvgLabel', 'avg');
    set('mCountLabel', 'count');
    set('trendTitle', 'trendTitle');
    set('legPos', 'legPos');
    set('legNeg', 'legNeg');
    set('legAvg', 'legAvg');
    set('patternTitle', 'patternTitle');
    set('thDay', 'day');
    set('thAvgPos', 'avgPos');
    set('thAvgNeg', 'avgNeg');
    set('historyTitle', 'entriesTitle');
    set('dataTitle', 'dataTitle');
    set('exportBtn', 'export');
    set('importLabel', 'import');
    set('resetBtn', 'reset');
    set('resetConfirmBtn', 'confirmReset');
    set('resetCancelBtn', 'cancel');
    set('chartDesc', 'chartDesc');
    $('langBtn').textContent = t('langBtn');
    $('themeBtn').setAttribute('aria-label', t('theme'));

    $('entryDate').setAttribute('aria-label', t('date'));
    $('positiveSlider').setAttribute('aria-label', `${t('pos')} 0-10`);
    $('negativeSlider').setAttribute('aria-label', `${t('neg')} 0-10`);
    $('noteInput').setAttribute('aria-label', t('note'));

    renderAll();
  }

  function nextLang() {
    const i = LANG_ORDER.indexOf(lang);
    lang = LANG_ORDER[(i + 1) % LANG_ORDER.length];
    try { localStorage.setItem(KEY_LANG, lang); } catch (_) { /* ignore */ }
    applyLang();
  }

  function loadLang() {
    let saved = null;
    try { saved = localStorage.getItem(KEY_LANG); } catch (_) { /* ignore */ }
    lang = LANG_ORDER.includes(saved) ? saved : 'en';
  }

  // ---------- Theme ----------
  function resolveTheme() {
    let saved = null;
    try { saved = localStorage.getItem(KEY_THEME); } catch (_) { /* ignore */ }
    if (saved === 'dark' || saved === 'light') return saved;
    const tg = window.Telegram && window.Telegram.WebApp;
    if (tg && (tg.colorScheme === 'dark' || tg.colorScheme === 'light')) return tg.colorScheme;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function applyTheme(value) {
    theme = value;
    document.documentElement.dataset.theme = value;
  }

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(KEY_THEME, next); } catch (_) { /* ignore */ }
    applyTheme(next);
    renderChart();
  }

  // ---------- Form ----------
  function setScoreOutputs() {
    $('positiveOut').textContent = $('positiveSlider').value;
    $('negativeOut').textContent = $('negativeSlider').value;
  }

  function updateNoteCounter() {
    const len = $('noteInput').value.length;
    $('noteCounter').textContent = `${len}/${MAX_NOTE}`;
  }

  function loadEntryIntoForm(key) {
    const e = data.entries[key];
    $('positiveSlider').value = e ? e.pos : 5;
    $('negativeSlider').value = e ? e.neg : 5;
    $('noteInput').value = e ? e.note : '';
    setScoreOutputs();
    updateNoteCounter();
  }

  function onDateChange() {
    const key = $('entryDate').value;
    if (!isValidDate(key)) {
      $('dateError').textContent = t('invalidDate');
      return;
    }
    $('dateError').textContent = '';
    loadEntryIntoForm(key);
  }

  function saveEntry() {
    const key = $('entryDate').value;
    if (!isValidDate(key)) {
      $('dateError').textContent = t('invalidDate');
      $('entryDate').focus();
      return;
    }
    $('dateError').textContent = '';
    const note = $('noteInput').value.slice(0, MAX_NOTE);
    data.entries[key] = {
      pos: Number($('positiveSlider').value),
      neg: Number($('negativeSlider').value),
      note
    };
    const ok = saveData();
    $('saveStatus').textContent = ok ? t('saved') : '';
    renderAll();
  }

  function clearEntry() {
    const key = $('entryDate').value;
    if (!isValidDate(key)) return;
    delete data.entries[key];
    saveData();
    loadEntryIntoForm(key);
    renderAll();
  }

  // ---------- Statistics ----------
  function sumWindow(days) {
    const today = todayKey();
    let pos = 0;
    let neg = 0;
    for (let i = 0; i < days; i++) {
      const e = data.entries[addDays(today, -i)];
      if (e) { pos += e.pos; neg += e.neg; }
    }
    return { pos, neg };
  }

  function renderRolling() {
    const w7 = sumWindow(7);
    const w30 = sumWindow(30);
    const w365 = sumWindow(365);
    $('pos7').textContent = w7.pos;   $('neg7').textContent = w7.neg;
    $('pos30').textContent = w30.pos; $('neg30').textContent = w30.neg;
    $('pos365').textContent = w365.pos; $('neg365').textContent = w365.neg;
  }

  function computeStreak() {
    let cursor = todayKey();
    // If today is not logged yet, the streak may still continue from yesterday.
    if (!data.entries[cursor]) cursor = addDays(cursor, -1);
    let streak = 0;
    while (data.entries[cursor]) {
      streak++;
      cursor = addDays(cursor, -1);
    }
    return streak;
  }

  function renderStreak() {
    $('streakValue').textContent = `${computeStreak()} ${t('days')}`;
  }

  function renderMonthly() {
    const now = new Date();
    const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-`;
    let pos = 0;
    let neg = 0;
    let count = 0;
    for (const key of Object.keys(data.entries)) {
      if (key.startsWith(prefix)) {
        pos += data.entries[key].pos;
        neg += data.entries[key].neg;
        count++;
      }
    }
    const avg = count ? ((pos + neg) / (2 * count)).toFixed(1) : '0';
    $('mTotalPos').textContent = pos;
    $('mTotalNeg').textContent = neg;
    $('mAvg').textContent = avg;
    $('mCount').textContent = count;
  }

  // ---------- History list (textContent only) ----------
  function renderHistory() {
    const list = $('historyList');
    list.textContent = '';
    const keys = Object.keys(data.entries).sort().reverse().slice(0, 10);
    if (keys.length === 0) {
      const p = document.createElement('p');
      p.className = 'hint';
      p.textContent = t('noEntries');
      list.appendChild(p);
      return;
    }
    for (const key of keys) {
      const e = data.entries[key];
      const card = document.createElement('div');
      card.className = 'stat';
      card.style.marginBottom = '8px';
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `${key}: ${t('pos')} ${e.pos}, ${t('neg')} ${e.neg}`);

      const head = document.createElement('div');
      head.className = 'value';
      head.textContent = key;

      const scores = document.createElement('div');
      scores.textContent = `${t('pos')}: ${e.pos} · ${t('neg')}: ${e.neg}`;

      card.appendChild(head);
      card.appendChild(scores);
      if (e.note) {
        const note = document.createElement('div');
        note.className = 'hint';
        note.textContent = e.note;
        card.appendChild(note);
      }

      const open = () => {
        $('entryDate').value = key;
        loadEntryIntoForm(key);
        $('entryDate').focus();
      };
      card.addEventListener('click', open);
      card.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          open();
        }
      });
      list.appendChild(card);
    }
  }

  // ---------- Render orchestration ----------
  function renderAll() {
    renderRolling();
    renderStreak();
    renderMonthly();
    renderHistory();
    if (typeof window.__pulseRenderExtras === 'function') {
      window.__pulseRenderExtras();
    }
  }

  // ---------- Init ----------
  function init() {
    if (window.Telegram && window.Telegram.WebApp) {
      try { window.Telegram.WebApp.ready(); window.Telegram.WebApp.expand(); } catch (_) { /* ignore */ }
    }

    loadData();
    loadLang();
    applyTheme(resolveTheme());

    $('entryDate').max = todayKey();
    $('entryDate').value = todayKey();
    loadEntryIntoForm(todayKey());

    $('positiveSlider').addEventListener('input', setScoreOutputs);
    $('negativeSlider').addEventListener('input', setScoreOutputs);
    $('noteInput').addEventListener('input', updateNoteCounter);
    $('entryDate').addEventListener('change', onDateChange);
    $('saveBtn').addEventListener('click', saveEntry);
    $('clearEntryBtn').addEventListener('click', clearEntry);
    $('langBtn').addEventListener('click', nextLang);
    $('themeBtn').addEventListener('click', toggleTheme);

    applyLang();
  }
    // ---------- Chart ----------
  const W = 600;
  const H = 260;
  const PAD = { l: 36, r: 16, t: 16, b: 36 };
  const plotW = W - PAD.l - PAD.r;
  const plotH = H - PAD.t - PAD.b;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  let chartHits = [];
  let activeIdx = 0;
  let chartN = 7;

  function svgEl(name, attrs) {
    const el = document.createElementNS(SVG_NS, name);
    for (const k of Object.keys(attrs)) el.setAttribute(k, String(attrs[k]));
    return el;
  }

  function dayKeys(n) {
    const today = todayKey();
    const out = [];
    for (let i = n - 1; i >= 0; i--) out.push(addDays(today, -i));
    return out;
  }

  // Range adapts to the recorded data: from the first entry to today, between 7 and 90 days.
  function chartKeys() {
    const today = todayKey();
    const first = Object.keys(data.entries).sort()[0];
    let n = 7;
    if (first) {
      const span = Math.round((parseKey(today) - parseKey(first)) / 86400000) + 1;
      n = Math.min(Math.max(span, 7), 90);
    }
    return dayKeys(n);
  }

  function xFor(i, n) {
    return PAD.l + (n <= 1 ? plotW / 2 : (plotW * i) / (n - 1));
  }

  function yFor(v) {
    return PAD.t + plotH * (1 - v / 10);
  }

  function fmtDM(key) {
    return `${key.slice(8, 10)}/${key.slice(5, 7)}`;
  }

  // Start/end alignment near the edges prevents clipping; middle elsewhere.
  function alignFor(frac) {
    if (frac < 0.1) return 'start';
    if (frac > 0.9) return 'end';
    return 'middle';
  }

  function buildPath(points) {
    let d = '';
    let pen = false;
    for (const p of points) {
      if (!p) { pen = false; continue; }
      d += `${pen ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)} `;
      pen = true;
    }
    return d.trim();
  }

  function renderChart() {
    const grid = $('gridLayer');
    const lines = $('lineLayer');
    const pts = $('pointLayer');
    const labels = $('labelLayer');
    [grid, lines, pts, labels].forEach((g) => { g.textContent = ''; });

    const keys = chartKeys();
    chartN = keys.length;
    const n = chartN;

    // Grid lines at 0, 5, 10
    [0, 5, 10].forEach((v) => {
      const y = yFor(v);
      const ln = svgEl('line', { x1: PAD.l, y1: y, x2: W - PAD.r, y2: y });
      ln.style.stroke = 'var(--grid)';
      grid.appendChild(ln);
      const tx = svgEl('text', { x: PAD.l - 6, y: y + 4, 'text-anchor': 'end' });
      tx.style.fill = 'var(--muted)';
      tx.style.fontSize = '11px';
      tx.textContent = String(v);
      grid.appendChild(tx);
    });

    chartHits = [];
    const posPts = [];
    const negPts = [];
    const avgPts = [];

    keys.forEach((key, i) => {
      const x = xFor(i, n);
      const e = data.entries[key];
      if (e) {
        const hit = { i, key, x, pos: e.pos, neg: e.neg, yPos: yFor(e.pos), yNeg: yFor(e.neg) };
        chartHits.push(hit);
        posPts.push({ x, y: hit.yPos });
        negPts.push({ x, y: hit.yNeg });
      } else {
        posPts.push(null);
        negPts.push(null);
      }

      // 7-day moving average over the daily mean of pos and neg, looking back across all data.
      let sum = 0;
      let count = 0;
      for (let k = 0; k < 7; k++) {
        const ek = data.entries[addDays(key, -k)];
        if (ek) { sum += (ek.pos + ek.neg) / 2; count++; }
      }
      avgPts.push(count ? { x, y: yFor(sum / count) } : null);
    });

    const addPath = (points, color, dashed) => {
      const attrs = { d: buildPath(points), fill: 'none', 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
      if (dashed) attrs['stroke-dasharray'] = '6 4';
      const p = svgEl('path', attrs);
      p.style.stroke = color;
      lines.appendChild(p);
    };
    addPath(avgPts, 'var(--avg)', true);
    addPath(posPts, 'var(--pos)', false);
    addPath(negPts, 'var(--neg)', false);

    chartHits.forEach((h) => {
      pts.appendChild(svgEl('circle', { cx: h.x, cy: h.yPos, r: 3.5 })).style.fill = 'var(--pos)';
      pts.appendChild(svgEl('circle', { cx: h.x, cy: h.yNeg, r: 3.5 })).style.fill = 'var(--neg)';
    });

    keys.forEach((key, i) => {
      if (i % 5 !== 0 && i !== n - 1) return;
      const tx = svgEl('text', { x: xFor(i, n), y: H - PAD.b + 18, 'text-anchor': alignFor(i / (n - 1)) });
      tx.style.fill = 'var(--muted)';
      tx.style.fontSize = '11px';
      tx.textContent = fmtDM(key);
      labels.appendChild(tx);
    });

    activeIdx = Math.min(activeIdx, Math.max(chartHits.length - 1, 0));
    hideTooltip();
  }

  function showTooltip(idx) {
    if (!chartHits.length) { hideTooltip(); return; }
    activeIdx = (idx + chartHits.length) % chartHits.length;
    const h = chartHits[activeIdx];
    const svg = $('trendChart');
    const box = $('chartBox');
    const sr = svg.getBoundingClientRect();
    const br = box.getBoundingClientRect();
    const s = sr.width / W;

    const topValue = Math.max(h.pos, h.neg);
    const px = (sr.left - br.left) + h.x * s;
    const py = (sr.top - br.top) + yFor(topValue) * s;

    const tip = $('tooltip');
    tip.textContent = `${fmtDM(h.key)} · ${t('pos')} ${h.pos} · ${t('neg')} ${h.neg}`;

    const align = alignFor(h.i / (chartN - 1));
    const tx = align === 'start' ? '0' : align === 'end' ? '-100%' : '-50%';
    // At the top of the scale (value 10), the bubble moves below the point to avoid clipping.
    const below = topValue === 10;
    const ty = below ? '12px' : 'calc(-100% - 10px)';

    tip.style.left = `${px}px`;
    tip.style.top = `${py}px`;
    tip.style.transform = `translate(${tx}, ${ty})`;
    tip.style.display = 'block';
  }

  function hideTooltip() {
    $('tooltip').style.display = 'none';
  }

  // ---------- Weekly pattern ----------
  function renderPattern() {
    const sums = Array.from({ length: 7 }, () => ({ pos: 0, neg: 0, count: 0 }));
    for (const key of Object.keys(data.entries)) {
      const dow = parseKey(key).getDay();
      sums[dow].pos += data.entries[key].pos;
      sums[dow].neg += data.entries[key].neg;
      sums[dow].count++;
    }
    const body = $('patternBody');
    body.textContent = '';
    const names = I18N[lang].days7;
    sums.forEach((s, dow) => {
      const tr = document.createElement('tr');
      const cells = [
        names[dow],
        s.count ? (s.pos / s.count).toFixed(1) : '—',
        s.count ? (s.neg / s.count).toFixed(1) : '—'
      ];
      cells.forEach((text) => {
        const td = document.createElement('td');
        td.textContent = text;
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
  }

  function renderExtras() {
    renderChart();
    renderPattern();
  }
  window.__pulseRenderExtras = renderExtras;

  // ---------- Export / import ----------
  const MAX_IMPORT_BYTES = 1000000;

  function exportData() {
    const payload = { appName: APP_NAME, version: DATA_VERSION, entries: data.entries };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fox-pulse-${todayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  function importFile(ev) {
    const input = ev.target;
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    const status = $('importStatus');
    status.textContent = '';
    if (file.size > MAX_IMPORT_BYTES) {
      status.textContent = t('importErr');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== 'object' ||
            parsed.appName !== APP_NAME || parsed.version !== DATA_VERSION) {
          status.textContent = t('importErr');
          return;
        }
        const clean = sanitizeEntries(parsed.entries);
        Object.assign(data.entries, clean);
        saveData();
        renderAll();
        status.style.color = 'var(--pos)';
        status.textContent = `${t('importOk')} (${Object.keys(clean).length})`;
      } catch (_) {
        status.style.color = '';
        status.textContent = t('importErr');
      }
    };
    reader.onerror = () => { status.textContent = t('importErr'); };
    reader.readAsText(file);
  }

  // ---------- Two-step reset ----------
  function showResetConfirm(show) {
    $('resetBtn').hidden = show;
    $('resetConfirmBtn').hidden = !show;
    $('resetCancelBtn').hidden = !show;
    if (show) $('resetConfirmBtn').focus();
  }

  function confirmReset() {
    data.entries = {};
    try { localStorage.removeItem(KEY_DATA); } catch (_) { /* ignore */ }
    showResetConfirm(false);
    loadEntryIntoForm(todayKey());
    renderAll();
    $('saveStatus').textContent = t('resetDone');
  }

  // ---------- Extra listeners ----------
  function initExtras() {
    const svg = $('trendChart');

    svg.addEventListener('pointermove', (e) => {
      if (!chartHits.length) return;
      const sr = svg.getBoundingClientRect();
      const x = (e.clientX - sr.left) * (W / sr.width);
      let best = 0;
      let bestDist = Infinity;
      chartHits.forEach((h, k) => {
        const d = Math.abs(h.x - x);
        if (d < bestDist) { bestDist = d; best = k; }
      });
      if (bestDist < 30) showTooltip(best); else hideTooltip();
    });
    svg.addEventListener('pointerleave', hideTooltip);

    svg.addEventListener('focus', () => {
      if (chartHits.length) showTooltip(activeIdx);
    });
    svg.addEventListener('blur', hideTooltip);
    svg.addEventListener('keydown', (e) => {
      if (!chartHits.length) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        showTooltip(activeIdx + (e.key === 'ArrowRight' ? 1 : -1));
      } else if (e.key === 'Home') {
        e.preventDefault();
        showTooltip(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        showTooltip(chartHits.length - 1);
      } else if (e.key === 'Escape') {
        hideTooltip();
      }
    });

    $('exportBtn').addEventListener('click', exportData);
    $('importFile').addEventListener('change', importFile);
    $('resetBtn').addEventListener('click', () => showResetConfirm(true));
    $('resetConfirmBtn').addEventListener('click', confirmReset);
    $('resetCancelBtn').addEventListener('click', () => showResetConfirm(false));
  }

  // Exposed for debugging and tests.
  window.__pulse = { t, data: () => data, saveData, todayKey, addDays, isValidDate, sanitizeEntries, APP_NAME, DATA_VERSION, getLang: () => lang, getTheme: () => theme };

  function boot() {
    init();
    initExtras();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
