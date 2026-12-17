(function () {
  'use strict';

  const STORAGE_KEY = 'personalMoodLog';
  const LANG_KEY = 'pulseLang';
  const THEME_KEY = 'pulseTheme';
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const LANG_ORDER = ['ar', 'en', 'ru'];
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const I18N = {
    ar: {
      title: '❤️ Pulse', logTitle: '📝 تسجيل اليوم', pos: '😊 إيجابي', neg: '😔 سلبي',
      save: '💾 حفظ', saved: 'تم الحفظ ✨', storageFull: 'مساحة التخزين ممتلئة',
      invalid: 'بيانات غير صالحة', future: 'لا يمكن تسجيل تاريخ مستقبلي',
      statsTitle: '📊 الإحصائيات', period: 'الفترة', balance: 'الرصيد',
      p7: 'آخر 7 أيام', p30: 'آخر 30 يوم', p365: 'آخر 365 يوم',
      chartTitle: '📈 الاتجاه', legPos: 'إيجابي', legNeg: 'سلبي',
      tapHint: 'اضغط على نقطة لعرض قيمتها', reset: '♻️ إعادة ضبط التطبيق',
      resetConfirm: '⚠️ اضغط مرة أخرى للتأكيد', resetDone: 'تمت إعادة الضبط',
      noData: 'لا توجد بيانات بعد'
    },
    en: {
      title: '❤️ Pulse', logTitle: '📝 Log today', pos: '😊 Positive', neg: '😔 Negative',
      save: '💾 Save', saved: 'Saved ✨', storageFull: 'Storage is full',
      invalid: 'Invalid data', future: 'Future dates are not allowed',
      statsTitle: '📊 Statistics', period: 'Period', balance: 'Balance',
      p7: 'Last 7 days', p30: 'Last 30 days', p365: 'Last 365 days',
      chartTitle: '📈 Trend', legPos: 'Positive', legNeg: 'Negative',
      tapHint: 'Tap a point to see its value', reset: '♻️ Reset app',
      resetConfirm: '⚠️ Tap again to confirm', resetDone: 'App has been reset',
      noData: 'No data yet'
    },
    ru: {
      title: '❤️ Pulse', logTitle: '📝 Запись за день', pos: '😊 Позитив', neg: '😔 Негатив',
      save: '💾 Сохранить', saved: 'Сохранено ✨', storageFull: 'Память заполнена',
      invalid: 'Некорректные данные', future: 'Будущие даты недоступны',
      statsTitle: '📊 Статистика', period: 'Период', balance: 'Баланс',
      p7: 'Последние 7 дней', p30: 'Последние 30 дней', p365: 'Последние 365 дней',
      chartTitle: '📈 Тренд', legPos: 'Позитив', legNeg: 'Негатив',
      tapHint: 'Нажмите на точку, чтобы увидеть значение', reset: '♻️ Сбросить приложение',
      resetConfirm: '⚠️ Нажмите ещё раз для подтверждения', resetDone: 'Приложение сброшено',
      noData: 'Данных пока нет'
    }
  };

  const LANG_NAMES = {
    ar: { ar: 'العربية', en: 'الإنجليزية', ru: 'الروسية' },
    en: { ar: 'Arabic', en: 'English', ru: 'Russian' },
    ru: { ar: 'Арабский', en: 'Английский', ru: 'Русский' }
  };

  let lang = 'ar';
  let data = {};
  let chartRange = 7;
  let resetArmed = false;
  let resetTimer = null;

  const $ = (id) => document.getElementById(id);
  const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;

  // ---------- Dates ----------
  function formatDate(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function todayStr() { return formatDate(new Date()); }
  function parseDate(str) {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  function addDays(str, n) {
    const d = parseDate(str);
    d.setDate(d.getDate() + n);
    return formatDate(d);
  }

  // ---------- Storage ----------
  function isValidScore(v) {
    return Number.isInteger(v) && v >= 1 && v <= 10;
  }

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
      const clean = {};
      for (const key of Object.keys(parsed)) {
        const entry = parsed[key];
        if (DATE_RE.test(key) && entry && isValidScore(entry.p) && isValidScore(entry.n)) {
          clean[key] = { p: entry.p, n: entry.n };
        }
      }
      return clean;
    } catch (e) {
      return {};
    }
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      showMsg($('msg'), t('storageFull'), true);
      return false;
    }
  }

  // ---------- Helpers ----------
  function t(key) { return I18N[lang][key]; }

  function showMsg(el, text, isError) {
    el.textContent = text;
    el.style.color = isError ? 'var(--neg)' : 'var(--muted)';
  }

  function applyLanguage(newLang) {
    lang = I18N[newLang] ? newLang : 'ar';
    localStorage.setItem(LANG_KEY, lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';

    const set = (id, key) => { $(id).textContent = t(key); };
    set('title', 'title'); set('logTitle', 'logTitle'); set('posLabel', 'pos');
    set('negLabel', 'neg'); set('saveBtn', 'save'); set('statsTitle', 'statsTitle');
    set('thPeriod', 'period'); set('thBalance', 'balance'); set('chartTitle', 'chartTitle');
    set('legPos', 'legPos'); set('legNeg', 'legNeg'); set('tapHint', 'tapHint');
    set('resetBtn', 'reset');
    if (resetArmed) $('resetBtn').textContent = t('resetConfirm');

    const next = LANG_ORDER[(LANG_ORDER.indexOf(lang) + 1) % LANG_ORDER.length];
    $('langBtn').textContent = LANG_NAMES[lang][next];

    renderStats();
    renderChart();
  }

  function nextLanguage() {
    const idx = LANG_ORDER.indexOf(lang);
    applyLanguage(LANG_ORDER[(idx + 1) % LANG_ORDER.length]);
  }

  // ---------- Theme ----------
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    $('themeBtn').textContent = theme === 'dark' ? '☀️' : '🌙';
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return applyTheme(saved);
    if (tg && (tg.colorScheme === 'dark' || tg.colorScheme === 'light')) return applyTheme(tg.colorScheme);
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(prefersDark ? 'dark' : 'light');
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  }

  // ---------- Log entry ----------
  function loadEntryIntoForm(dateStr) {
    const entry = data[dateStr];
    $('posSlider').value = entry ? entry.p : 5;
    $('negSlider').value = entry ? entry.n : 5;
    $('posVal').textContent = $('posSlider').value;
    $('negVal').textContent = $('negSlider').value;
  }

  function initLogDate() {
    const input = $('logDate');
    input.max = todayStr();
    input.value = todayStr();
    loadEntryIntoForm(input.value);
  }

  function onDateChange() {
    const value = $('logDate').value;
    if (!DATE_RE.test(value)) return;
    if (value > todayStr()) {
      showMsg($('dateMsg'), t('future'), true);
      $('logDate').value = todayStr();
      return loadEntryIntoForm(todayStr());
    }
    showMsg($('dateMsg'), '', false);
    loadEntryIntoForm(value);
  }

  function onSave() {
    const date = $('logDate').value;
    const p = Number($('posSlider').value);
    const n = Number($('negSlider').value);
    if (!DATE_RE.test(date) || date > todayStr() || !isValidScore(p) || !isValidScore(n)) {
      return showMsg($('msg'), t('invalid'), true);
    }
    data[date] = { p, n };
    if (saveData()) {
      showMsg($('msg'), t('saved'), false);
      renderStats();
      renderChart();
    }
  }

  function onSliderInput() {
    $('posVal').textContent = $('posSlider').value;
    $('negVal').textContent = $('negSlider').value;
  }

  // ---------- Statistics ----------
  function sumRange(days) {
    const end = todayStr();
    const start = addDays(end, -(days - 1));
    let p = 0, n = 0, count = 0;
    for (const key of Object.keys(data)) {
      if (key >= start && key <= end) {
        p += data[key].p;
        n += data[key].n;
        count++;
      }
    }
    return { p, n, count };
  }

  function renderStats() {
    const body = $('statsBody');
    body.textContent = '';
    const periods = [['p7', 7], ['p30', 30], ['p365', 365]];
    for (const [labelKey, days] of periods) {
      const { p, n, count } = sumRange(days);
      const tr = document.createElement('tr');
      const cells = [t(labelKey), String(p), String(n), (p - n >= 0 ? '+' : '') + (p - n)];
      cells.forEach((text, i) => {
        const td = document.createElement('td');
        td.textContent = text;
        if (i === 3) td.style.color = p - n >= 0 ? 'var(--pos)' : 'var(--neg)';
        tr.appendChild(td);
      });
      body.appendChild(tr);
    }
  }

  // ---------- Chart ----------
  function svgEl(tag, attrs, cls) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const k of Object.keys(attrs || {})) el.setAttribute(k, attrs[k]);
    if (cls) el.setAttribute('class', cls);
    return el;
  }

  function shortDate(str) {
    const d = parseDate(str);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function renderChart() {
    const box = $('chartBox');
    box.textContent = '';

    const W = 320, H = 180, padL = 30, padR = 14, padT = 16, padB = 26;
    const N = chartRange;
    const end = todayStr();
    const days = [];
    for (let i = N - 1; i >= 0; i--) days.push(addDays(end, -i));

    const xAt = (i) => padL + (N === 1 ? 0 : i * (W - padL - padR) / (N - 1));
    const yAt = (v) => padT + ((10 - v) / 9) * (H - padT - padB);

    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img' });

    // Grid and axis labels
    [1, 5, 10].forEach((v) => {
      svg.appendChild(svgEl('line', { x1: padL, x2: W - padR, y1: yAt(v), y2: yAt(v) }, 'grid'));
      const label = svgEl('text', { x: 4, y: yAt(v) + 4 }, 'axis');
      label.textContent = String(v);
      svg.appendChild(label);
    });

    // Date labels (first and last)
    const first = svgEl('text', { x: padL, y: H - 6 }, 'axis');
    first.textContent = shortDate(days[0]);
    const last = svgEl('text', { x: W - padR, y: H - 6, 'text-anchor': 'end' }, 'axis');
    last.textContent = shortDate(days[N - 1]);
    svg.appendChild(first);
    svg.appendChild(last);

    // Lines (break where data is missing)
    const series = [
      { key: 'p', line: 'line-pos', dot: 'dot-pos', label: 'label-pos' },
      { key: 'n', line: 'line-neg', dot: 'dot-neg', label: 'label-neg' }
    ];

    const hasNoData = days.every((d) => !data[d]);
    if (hasNoData) {
      const msg = svgEl('text', { x: W / 2, y: H / 2, 'text-anchor': 'middle' }, 'axis');
      msg.textContent = t('noData');
      svg.appendChild(msg);
    }

    series.forEach((s) => {
      let d = '';
      days.forEach((day, i) => {
        if (!data[day]) return;
        const cmd = d === '' || !data[days[i - 1]] ? 'M' : 'L';
        d += `${cmd}${xAt(i)},${yAt(data[day][s.key])} `;
      });
      if (d) svg.appendChild(svgEl('path', { d: d.trim() }, s.line));
    });

    // Points with tap-to-show bubble (date + value)
    const bubbleLayer = svgEl('g', {});
    svg.appendChild(bubbleLayer);

    const clearBubble = () => { bubbleLayer.textContent = ''; };

    const showBubble = (day, cx, cy, value, colorClass) => {
      clearBubble();
      const text = `${shortDate(day)} · ${value}`;
      const bubbleW = text.length * 7 + 16;
      const bubbleH = 22;

      // Keep the bubble inside the chart horizontally
      let bx = cx - bubbleW / 2;
      bx = Math.max(2, Math.min(bx, W - bubbleW - 2));

      // Place above the point, or below it if there is no room
      let by = cy - bubbleH - 10;
      if (by < 2) by = cy + 10;

      const group = svgEl('g', {}, 'bubble');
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

    series.forEach((s) => {
      days.forEach((day, i) => {
        if (!data[day]) return;
        const value = data[day][s.key];
        const cx = xAt(i), cy = yAt(value);
        const dot = svgEl('circle', { cx, cy, r: 5, tabindex: 0 }, `dot ${s.dot}`);

        const title = svgEl('title', {});
        title.textContent = `${shortDate(day)} · ${t(s.key === 'p' ? 'legPos' : 'legNeg')}: ${value}`;
        dot.appendChild(title);

        const open = (e) => {
          e.stopPropagation();
          showBubble(day, cx, cy, value, s.label);
        };
        dot.addEventListener('click', open);
        dot.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') open(e);
        });
        svg.appendChild(dot);
      });
    });

    // Tapping anywhere else on the chart closes the bubble
    svg.addEventListener('click', clearBubble);

  // ---------- Reset ----------
  function onReset() {
    const btn = $('resetBtn');
    if (!resetArmed) {
      resetArmed = true;
      btn.textContent = t('resetConfirm');
      resetTimer = setTimeout(() => {
        resetArmed = false;
        btn.textContent = t('reset');
      }, 4000);
      return;
    }
    clearTimeout(resetTimer);
    resetArmed = false;
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
    data = {};
    btn.textContent = t('reset');
    initLogDate();
    renderStats();
    renderChart();
    showMsg($('msg'), t('resetDone'), false);
  }

  // ---------- Init ----------
  function init() {
    if (tg && typeof tg.ready === 'function') { tg.ready(); tg.expand(); }

    data = loadData();
    initTheme();

    const savedLang = localStorage.getItem(LANG_KEY);
    lang = I18N[savedLang] ? savedLang : 'ar';

    $('themeBtn').addEventListener('click', toggleTheme);
    $('langBtn').addEventListener('click', nextLanguage);
    $('logDate').addEventListener('change', onDateChange);
    $('posSlider').addEventListener('input', onSliderInput);
    $('negSlider').addEventListener('input', onSliderInput);
    $('saveBtn').addEventListener('click', onSave);
    $('range7').addEventListener('click', () => setChartRange(7));
    $('range30').addEventListener('click', () => setChartRange(30));
    $('resetBtn').addEventListener('click', onReset);

    initLogDate();
    applyLanguage(lang);
  }

  init();
})();
