(function () {
  'use strict';

  const STORAGE_KEY = 'personalMoodLog';
  const LANG_KEY = 'pulseLang';
  const THEME_KEY = 'pulseTheme';
  const LANG_ORDER = ['ar', 'en', 'ru'];
  const LOCALES = { ar: 'ar', en: 'en-US', ru: 'ru-RU' };
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const PERIODS = [
    { key: 'week', days: 7 },
    { key: 'month', days: 30 },
    { key: 'year', days: 365 }
  ];

  const T = {
    ar: {
      appName: 'Pulse',
      langButton: 'English',
      today: 'تسجيل اليوم',
      date: 'التاريخ',
      positive: 'إيجابي',
      negative: 'سلبي',
      save: 'حفظ',
      saved: 'تم الحفظ',
      storageFull: 'مساحة التخزين ممتلئة، لم يتم الحفظ.',
      stats: 'الإحصائيات (مجموع الأيام)',
      period: 'الفترة',
      sumPos: 'إيجابي',
      sumNeg: 'سلبي',
      balance: 'الرصيد',
      week: 'آخر 7 أيام',
      month: 'آخر 30 يوماً',
      year: 'آخر 365 يوماً',
      reset: 'إعادة تعيين التطبيق',
      resetYes: 'نعم، احذف كل شيء',
      cancel: 'إلغاء'
    },
    en: {
      appName: 'Pulse',
      langButton: 'Русский',
      today: "Today's log",
      date: 'Date',
      positive: 'Positive',
      negative: 'Negative',
      save: 'Save',
      saved: 'Saved',
      storageFull: 'Storage is full. Entry not saved.',
      stats: 'Statistics (sum of days)',
      period: 'Period',
      sumPos: 'Positive',
      sumNeg: 'Negative',
      balance: 'Balance',
      week: 'Last 7 days',
      month: 'Last 30 days',
      year: 'Last 365 days',
      reset: 'Reset app',
      resetYes: 'Yes, delete everything',
      cancel: 'Cancel'
    },
    ru: {
      appName: 'Pulse',
      langButton: 'العربية',
      today: 'Запись за сегодня',
      date: 'Дата',
      positive: 'Позитив',
      negative: 'Негатив',
      save: 'Сохранить',
      saved: 'Сохранено',
      storageFull: 'Память заполнена. Запись не сохранена.',
      stats: 'Статистика (сумма дней)',
      period: 'Период',
      sumPos: 'Позитив',
      sumNeg: 'Негатив',
      balance: 'Баланс',
      week: 'Последние 7 дней',
      month: 'Последние 30 дней',
      year: 'Последние 365 дней',
      reset: 'Сбросить приложение',
      resetYes: 'Да, удалить всё',
      cancel: 'Отмена'
    }
  };

  let lang = 'en';
  let data = {};

  const $ = (id) => document.getElementById(id);
  const el = {
    title: $('appTitle'),
    langBtn: $('langBtn'),
    themeBtn: $('themeBtn'),
    todayLabel: $('todayLabel'),
    todayDate: $('todayDate'),
    posLabel: $('posLabel'),
    negLabel: $('negLabel'),
    pos: $('pos'),
    neg: $('neg'),
    posVal: $('posVal'),
    negVal: $('negVal'),
    saveBtn: $('saveBtn'),
    msg: $('msg'),
    statsTitle: $('statsTitle'),
    thPeriod: $('thPeriod'),
    thPos: $('thPos'),
    thNeg: $('thNeg'),
    thBal: $('thBal'),
    statsBody: $('statsBody'),
    resetBtn: $('resetBtn'),
    confirmBox: $('confirmBox'),
    resetYes: $('resetYes'),
    resetNo: $('resetNo')
  };

  // ---------- Date helpers (local time) ----------
  function dateKey(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function todayKey() {
    return dateKey(new Date());
  }

  function keyDaysAgo(n) {
    const d = new Date();
    d.setDate(d.getDate() - n);
    return dateKey(d);
  }

  // ---------- Storage ----------
  function isValidScore(v) {
    return Number.isInteger(v) && v >= 1 && v <= 10;
  }

  function loadData() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return {};
    }
    if (!raw) return {};

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      return {};
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};

    const clean = {};
    Object.keys(parsed).forEach((k) => {
      const entry = parsed[k];
      if (
        DATE_RE.test(k) &&
        entry &&
        typeof entry === 'object' &&
        isValidScore(entry.pos) &&
        isValidScore(entry.neg)
      ) {
        clean[k] = { pos: entry.pos, neg: entry.neg };
      }
    });
    return clean;
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  // ---------- Language ----------
  function getSavedLang() {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (LANG_ORDER.includes(saved)) return saved;
    } catch (e) { /* ignore */ }
    return 'en';
  }

  function setLang(newLang) {
    lang = newLang;
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignore */ }
    applyLang();
    renderStats();
  }

  function nextLang() {
    const i = LANG_ORDER.indexOf(lang);
    return LANG_ORDER[(i + 1) % LANG_ORDER.length];
  }

  function applyLang() {
    const t = T[lang];
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';

    el.title.textContent = t.appName;
    el.langBtn.textContent = T[nextLang()].langButton;
    el.todayLabel.textContent = t.today;
    el.todayDate.textContent = `${t.date}: ${todayKey()}`;
    el.posLabel.textContent = t.positive;
    el.negLabel.textContent = t.negative;
    el.saveBtn.textContent = t.save;
    el.statsTitle.textContent = t.stats;
    el.thPeriod.textContent = t.period;
    el.thPos.textContent = t.sumPos;
    el.thNeg.textContent = t.sumNeg;
    el.thBal.textContent = t.balance;
    el.resetBtn.textContent = t.reset;
    el.resetYes.textContent = t.resetYes;
    el.resetNo.textContent = t.cancel;
  }

  // ---------- Theme ----------
  function resolveTheme() {
    let saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) { /* ignore */ }
    if (saved === 'dark' || saved === 'light') return saved;

    const tg = window.Telegram && window.Telegram.WebApp;
    if (tg && (tg.colorScheme === 'dark' || tg.colorScheme === 'light')) {
      return tg.colorScheme;
    }

    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    el.themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
  }

  function toggleTheme() {
    const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* ignore */ }
    applyTheme(next);
  }

  // ---------- Entry form ----------
  function loadTodayIntoForm() {
    const entry = data[todayKey()];
    el.pos.value = entry ? entry.pos : 5;
    el.neg.value = entry ? entry.neg : 5;
    syncValueLabels();
  }

  function syncValueLabels() {
    el.posVal.textContent = el.pos.value;
    el.negVal.textContent = el.neg.value;
  }

  function showMsg(text, isError) {
    el.msg.textContent = text;
    el.msg.style.color = isError ? 'var(--neg)' : 'var(--muted)';
  }

  function onSave() {
    const pos = Number(el.pos.value);
    const neg = Number(el.neg.value);
    if (!isValidScore(pos) || !isValidScore(neg)) return;

    data[todayKey()] = { pos, neg };
    if (saveData()) {
      showMsg(T[lang].saved, false);
      renderStats();
    } else {
      delete data[todayKey()];
      showMsg(T[lang].storageFull, true);
    }
  }

  // ---------- Statistics (rolling windows) ----------
  function computePeriod(days) {
    let pos = 0;
    let neg = 0;
    for (let i = 0; i < days; i++) {
      const entry = data[keyDaysAgo(i)];
      if (entry) {
        pos += entry.pos;
        neg += entry.neg;
      }
    }
    return { pos, neg, balance: pos - neg };
  }

  function renderStats() {
    const t = T[lang];
    const locale = LOCALES[lang];
    el.statsBody.textContent = '';

    PERIODS.forEach((p) => {
      const s = computePeriod(p.days);
      const tr = document.createElement('tr');

      const tdName = document.createElement('td');
      tdName.textContent = t[p.key];

      const tdPos = document.createElement('td');
      tdPos.textContent = s.pos.toLocaleString(locale);

      const tdNeg = document.createElement('td');
      tdNeg.textContent = s.neg.toLocaleString(locale);

      const tdBal = document.createElement('td');
      const sign = s.balance > 0 ? '+' : '';
      tdBal.textContent = sign + s.balance.toLocaleString(locale);
      if (s.balance > 0) tdBal.className = 'bal-pos';
      else if (s.balance < 0) tdBal.className = 'bal-neg';

      tr.appendChild(tdName);
      tr.appendChild(tdPos);
      tr.appendChild(tdNeg);
      tr.appendChild(tdBal);
      el.statsBody.appendChild(tr);
    });
  }

  // ---------- Reset ----------
  function showResetConfirm(show) {
    el.confirmBox.classList.toggle('hidden', !show);
    el.resetBtn.classList.toggle('hidden', show);
  }

  function onResetConfirmed() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(LANG_KEY);
      localStorage.removeItem(THEME_KEY);
    } catch (e) { /* ignore */ }
    data = {};
    lang = 'en';
    showResetConfirm(false);
    applyLang();
    applyTheme(resolveTheme());
    loadTodayIntoForm();
    renderStats();
    showMsg('', false);
  }

  // ---------- Init ----------
  function init() {
    const tg = window.Telegram && window.Telegram.WebApp;
    if (tg) {
      try { tg.ready(); tg.expand(); } catch (e) { /* ignore */ }
    }

    lang = getSavedLang();
    data = loadData();

    applyTheme(resolveTheme());
    applyLang();
    loadTodayIntoForm();
    renderStats();

    el.pos.addEventListener('input', syncValueLabels);
    el.neg.addEventListener('input', syncValueLabels);
    el.saveBtn.addEventListener('click', onSave);
    el.langBtn.addEventListener('click', () => setLang(nextLang()));
    el.themeBtn.addEventListener('click', toggleTheme);
    el.resetBtn.addEventListener('click', () => showResetConfirm(true));
    el.resetNo.addEventListener('click', () => showResetConfirm(false));
    el.resetYes.addEventListener('click', onResetConfirmed);
  }

  init();
})();
