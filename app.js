(function () {
  'use strict';

  const STORAGE_KEY = 'personalMoodLog';
  const LANG_KEY = 'pulseLang';
  const THEME_KEY = 'pulseTheme';
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const LANG_ORDER = ['ar', 'en', 'ru'];

  const T = {
    ar: {
      title: 'Pulse', dir: 'rtl', btn: 'English',
      today: 'تقييم اليوم', pos: 'إيجابي', neg: 'سلبي', save: 'حفظ اليوم',
      saved: 'تم حفظ تقييم اليوم ✓', storageFull: 'مساحة التخزين ممتلئة، لم يتم الحفظ.',
      stats: 'الإحصائيات', week: 'آخر 7 أيام', month: 'آخر 30 يوماً', year: 'آخر 365 يوماً',
      sumPos: 'مجموع الإيجابي', sumNeg: 'مجموع السلبي', balance: 'الرصيد', noData: 'لا توجد بيانات بعد',
      reset: 'إعادة تعيين التطبيق', resetC1: 'سيتم حذف كل البيانات المحفوظة. هل تريد المتابعة؟',
      resetC2: 'تأكيد أخير: لا يمكن التراجع عن الحذف. متأكد؟', resetDone: 'تمت إعادة التعيين.'
    },
    en: {
      title: 'Pulse', dir: 'ltr', btn: 'Русский',
      today: "Today's check-in", pos: 'Positive', neg: 'Negative', save: 'Save today',
      saved: "Today's entry saved ✓", storageFull: 'Storage is full, nothing was saved.',
      stats: 'Statistics', week: 'Last 7 days', month: 'Last 30 days', year: 'Last 365 days',
      sumPos: 'Positive total', sumNeg: 'Negative total', balance: 'Balance', noData: 'No data yet',
      reset: 'Reset app', resetC1: 'All saved data will be deleted. Do you want to continue?',
      resetC2: 'Final confirmation: this cannot be undone. Are you sure?', resetDone: 'App has been reset.'
    },
    ru: {
      title: 'Pulse', dir: 'ltr', btn: 'عربي',
      today: 'Оценка за сегодня', pos: 'Позитив', neg: 'Негатив', save: 'Сохранить день',
      saved: 'Запись за сегодня сохранена ✓', storageFull: 'Память заполнена, ничего не сохранено.',
      stats: 'Статистика', week: 'Последние 7 дней', month: 'Последние 30 дней', year: 'Последние 365 дней',
      sumPos: 'Сумма позитива', sumNeg: 'Сумма негатива', balance: 'Баланс', noData: 'Данных пока нет',
      reset: 'Сбросить приложение', resetC1: 'Все сохранённые данные будут удалены. Продолжить?',
      resetC2: 'Последнее подтверждение: это нельзя отменить. Вы уверены?', resetDone: 'Приложение сброшено.'
    }
  };

  let lang = LANG_ORDER.includes(localStorage.getItem(LANG_KEY)) ? localStorage.getItem(LANG_KEY) : 'ar';
  let data = loadData();

  const $ = (id) => document.getElementById(id);
  const el = {
    html: document.documentElement,
    appTitle: $('appTitle'), langBtn: $('langBtn'), themeBtn: $('themeBtn'),
    todayTitle: $('todayTitle'), posLabel: $('posLabel'), negLabel: $('negLabel'),
    pos: $('pos'), neg: $('neg'), posVal: $('posVal'), negVal: $('negVal'),
    saveBtn: $('saveBtn'), msg: $('msg'), statsTitle: $('statsTitle'),
    statsContainer: $('statsContainer'), resetBtn: $('resetBtn')
  };

  function isValidScore(v) {
    return Number.isInteger(v) && v >= 1 && v <= 10;
  }

  function loadData() {
    let raw;
    try {
      raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    } catch (e) {
      return {};
    }
    const clean = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return clean;
    for (const key of Object.keys(raw)) {
      const entry = raw[key];
      if (DATE_RE.test(key) && entry && isValidScore(entry.p) && isValidScore(entry.n)) {
        clean[key] = { p: entry.p, n: entry.n };
      }
    }
    return clean;
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      showMsg(T[lang].storageFull, true);
      return false;
    }
  }

  function dateKey(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function sumRange(days) {
    let sp = 0, sn = 0, count = 0;
    const now = new Date();
    for (let i = 0; i < days; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const entry = data[dateKey(d)];
      if (entry) { sp += entry.p; sn += entry.n; count++; }
    }
    return { sp, sn, count };
  }

  function showMsg(text, isError) {
    el.msg.textContent = text;
    el.msg.style.color = isError ? 'var(--neg)' : '';
    if (!isError) setTimeout(() => { if (el.msg.textContent === text) el.msg.textContent = ''; }, 2000);
  }

  function renderStats() {
    const t = T[lang];
    el.statsContainer.textContent = '';
    const periods = [[t.week, 7], [t.month, 30], [t.year, 365]];
    for (const [label, days] of periods) {
      const { sp, sn, count } = sumRange(days);
      const card = document.createElement('div');

      const head = document.createElement('div');
      head.className = 'stat';
      const h = document.createElement('strong');
      h.textContent = label;
      head.appendChild(h);
      card.appendChild(head);

      if (count === 0) {
        const p = document.createElement('p');
        p.className = 'muted';
        p.textContent = t.noData;
        card.appendChild(p);
      } else {
        const rows = [
          [t.sumPos, String(sp)],
          [t.sumNeg, String(sn)],
          [t.balance, (sp - sn > 0 ? '+' : '') + String(sp - sn)]
        ];
        for (const [name, value] of rows) {
          const r = document.createElement('div');
          r.className = 'stat';
          const a = document.createElement('span');
          a.textContent = name;
          const b = document.createElement('span');
          b.textContent = value;
          if (name === t.balance) b.className = 'balance';
          r.appendChild(a);
          r.appendChild(b);
          card.appendChild(r);
        }
      }
      el.statsContainer.appendChild(card);
    }
  }

  function applyLanguage() {
    const t = T[lang];
    el.html.lang = lang;
    el.html.dir = t.dir;
    document.title = t.title;
    el.appTitle.textContent = t.title;
    el.langBtn.textContent = t.btn;
    el.todayTitle.textContent = t.today;
    el.posLabel.textContent = t.pos;
    el.negLabel.textContent = t.neg;
    el.saveBtn.textContent = t.save;
    el.statsTitle.textContent = t.stats;
    el.resetBtn.textContent = t.reset;
    renderStats();
  }

  function applyTheme(theme) {
    el.html.setAttribute('data-theme', theme);
    el.themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
  }

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    const tg = window.Telegram && window.Telegram.WebApp;
    if (tg && (tg.colorScheme === 'dark' || tg.colorScheme === 'light')) return tg.colorScheme;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function syncSliderLabels() {
    el.posVal.textContent = el.pos.value;
    el.negVal.textContent = el.neg.value;
  }

  function loadToday() {
    const entry = data[dateKey(new Date())];
    el.pos.value = entry ? entry.p : 5;
    el.neg.value = entry ? entry.n : 5;
    syncSliderLabels();
  }

  el.pos.addEventListener('input', syncSliderLabels);
  el.neg.addEventListener('input', syncSliderLabels);

  el.saveBtn.addEventListener('click', () => {
    const p = parseInt(el.pos.value, 10);
    const n = parseInt(el.neg.value, 10);
    if (!isValidScore(p) || !isValidScore(n)) return;
    data[dateKey(new Date())] = { p, n };
    if (saveData()) {
      showMsg(T[lang].saved, false);
      renderStats();
    }
  });

  el.langBtn.addEventListener('click', () => {
    lang = LANG_ORDER[(LANG_ORDER.indexOf(lang) + 1) % LANG_ORDER.length];
    localStorage.setItem(LANG_KEY, lang);
    applyLanguage();
  });

  el.themeBtn.addEventListener('click', () => {
    const next = el.html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next);
  });

  el.resetBtn.addEventListener('click', () => {
    const t = T[lang];
    if (!window.confirm(t.resetC1)) return;
    if (!window.confirm(t.resetC2)) return;
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    data = {};
    loadToday();
    renderStats();
    showMsg(t.resetDone, false);
  });

  if (window.Telegram && window.Telegram.WebApp) {
    try { window.Telegram.WebApp.ready(); window.Telegram.WebApp.expand(); } catch (e) {}
  }

  applyTheme(initTheme());
  applyLanguage();
  loadToday();
})();
