'use strict';

const STORE_KEY = 'habit-tracker-v1';
const THEME_KEY = 'habit-tracker-theme';
const ICONS = ['🌱', '📚', '🏃', '🧘', '💧', '✍️', '🎸', '💻', '🥗', '😴'];
const COLORS = ['#c4531d', '#d99a2b', '#5f7a4e', '#8a4b6e', '#33658a', '#a63d40'];
const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

let selectedIcon = ICONS[0];
let selectedColor = COLORS[0];
let filter = 'all';

const $ = (id) => document.getElementById(id);
const els = {
  todayLabel: $('todayLabel'), themeBtn: $('themeBtn'),
  doneCount: $('doneCount'), totalCount: $('totalCount'), heroNote: $('heroNote'),
  bestStreak: $('bestStreak'), totalCheckins: $('totalCheckins'), weekPct: $('weekPct'),
  ringFg: $('ringFg'), ringPct: $('ringPct'),
  habitList: $('habitList'), emptyState: $('emptyState'),
  form: $('habitForm'), nameInput: $('nameInput'), goalInput: $('goalInput'),
  iconPicker: $('iconPicker'), colorPicker: $('colorPicker'),
  weekChart: $('weekChart'), weekRange: $('weekRange'), toast: $('toast'),
};

function dateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function addDays(d, n) {
  const c = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  c.setDate(c.getDate() + n);
  return c;
}
const today = () => new Date();
const todayKey = () => dateKey(today());

function seed() {
  const t = today();
  const past = (offsets) => offsets.map((o) => dateKey(addDays(t, -o)));
  return [
    { id: 'h1', name: 'Morning walk', icon: '🏃', color: COLORS[0], goal: 5, checks: past([1, 2, 3, 5, 6]) },
    { id: 'h2', name: 'Read 10 pages', icon: '📚', color: COLORS[4], goal: 5, checks: past([1, 2, 4]) },
    { id: 'h3', name: 'Drink 2L water', icon: '💧', color: COLORS[2], goal: 7, checks: past([1, 2, 3, 4, 5, 6]) },
    { id: 'h4', name: 'Code for 1 hour', icon: '💻', color: COLORS[3], goal: 5, checks: past([2, 3]) },
  ];
}

function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return seed();
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : seed();
  } catch { return seed(); }
}
let habits = load();
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(habits)); } catch { /* storage unavailable */ }
}

function streakOf(habit) {
  const set = new Set(habit.checks);
  let streak = 0;
  let cursor = today();
  if (!set.has(dateKey(cursor))) cursor = addDays(cursor, -1); // today not done yet: streak still alive
  while (set.has(dateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}
function last7Days() {
  const t = today();
  return Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
}
function weekDoneCount(habit, days) {
  const set = new Set(habit.checks);
  return days.filter((d) => set.has(dateKey(d))).length;
}

let toastTimer;
function toast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2400);
}

function countUp(el, target, suffix = '') {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || target === 0) { el.textContent = `${target}${suffix}`; return; }
  const start = performance.now();
  const dur = 750;
  const tick = (now) => {
    const p = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = `${Math.round(target * eased)}${suffix}`;
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function burst(x, y) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const marks = ['✦', '✓', '•', '✧'];
  for (let i = 0; i < 10; i += 1) {
    const s = document.createElement('span');
    s.className = 'burst';
    s.textContent = marks[i % marks.length];
    s.style.left = `${x}px`;
    s.style.top = `${y}px`;
    s.style.color = COLORS[i % COLORS.length];
    const angle = (i / 10) * Math.PI * 2;
    const dist = 55 + Math.random() * 45;
    s.style.setProperty('--bx', `${Math.cos(angle) * dist}px`);
    s.style.setProperty('--by', `${Math.sin(angle) * dist - 30}px`);
    s.style.setProperty('--br', `${(Math.random() * 160 - 80).toFixed(0)}deg`);
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 1050);
  }
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function render() {
  const tKey = todayKey();
  const days = last7Days();
  const doneToday = habits.filter((h) => h.checks.includes(tKey)).length;
  const total = habits.length;
  const pct = total ? Math.round((doneToday / total) * 100) : 0;

  els.todayLabel.textContent = today().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long',
  });
  countUp(els.doneCount, doneToday);
  els.totalCount.textContent = total;
  countUp(els.ringPct, pct, '%');
  const circumference = 326.7;
  requestAnimationFrame(() => {
    els.ringFg.style.strokeDashoffset = String(circumference * (1 - pct / 100));
  });
  els.heroNote.textContent = total === 0
    ? 'Add your first habit below.'
    : pct === 100 ? 'All done. Today is yours. 🎉'
      : pct >= 50 ? 'More than halfway — keep rolling.'
        : doneToday > 0 ? 'Good start. One more?'
          : 'One small tick at a time.';

  const best = habits.reduce((m, h) => Math.max(m, streakOf(h)), 0);
  countUp(els.bestStreak, best, best === 1 ? ' day' : ' days');
  countUp(els.totalCheckins, habits.reduce((sum, h) => sum + h.checks.length, 0));
  const weekPossible = total * 7;
  const weekDone = habits.reduce((sum, h) => sum + weekDoneCount(h, days), 0);
  countUp(els.weekPct, weekPossible ? Math.round((weekDone / weekPossible) * 100) : 0, '%');

  const visible = habits.filter((h) => {
    const done = h.checks.includes(tKey);
    return filter === 'all' || (filter === 'done' ? done : !done);
  });
  els.emptyState.hidden = visible.length > 0;
  els.emptyState.textContent = total === 0
    ? 'No habits here yet. Add your first one below 👇'
    : filter === 'done' ? 'Nothing ticked off yet today — you got this.'
      : 'All done for today. 🎉';

  els.habitList.innerHTML = visible.map((h, i) => {
    const done = h.checks.includes(tKey);
    const streak = streakOf(h);
    const weekCount = weekDoneCount(h, days);
    const goalPct = Math.min(100, Math.round((weekCount / h.goal) * 100));
    const dots = days.map((d) => {
      const key = dateKey(d);
      const filled = h.checks.includes(key);
      const isToday = key === tKey;
      return `<button type="button" class="dot-day${filled ? ' filled' : ''}${isToday ? ' today' : ''}"
        data-toggle-day="${h.id}" data-day="${key}"
        aria-label="Toggle ${escapeHtml(h.name)} on ${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}"
        aria-pressed="${filled}">${DAY_LETTERS[d.getDay()]}</button>`;
    }).join('');
    return `<article class="habit${done ? ' done' : ''}" style="--hc:${h.color};animation-delay:${i * 70}ms">
      <div class="habit-icon" aria-hidden="true">${h.icon}</div>
      <div class="habit-main">
        <strong>${escapeHtml(h.name)}</strong>
        <div class="habit-meta">
          <span class="streak">🔥 ${streak} day${streak === 1 ? '' : 's'}</span>
          <span>${weekCount}/${h.goal} this week</span>
        </div>
        <div class="week-dots">${dots}</div>
        <div class="goal-bar" aria-hidden="true"><i data-w="${goalPct}"></i></div>
      </div>
      <button type="button" class="check-btn" data-toggle="${h.id}"
        aria-label="Mark ${escapeHtml(h.name)} ${done ? 'not done' : 'done'} today"
        aria-pressed="${done}">✓</button>
      <button type="button" class="del" data-delete="${h.id}"
        aria-label="Delete ${escapeHtml(h.name)}">✕</button>
    </article>`;
  }).join('');

  requestAnimationFrame(() => {
    document.querySelectorAll('.goal-bar i').forEach((bar) => {
      bar.style.width = `${bar.dataset.w}%`;
    });
  });

  els.weekRange.textContent = `${days[0].toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – ${days[6].toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
  els.weekChart.innerHTML = days.map((d) => {
    const key = dateKey(d);
    const count = habits.filter((h) => h.checks.includes(key)).length;
    const hPct = total ? Math.round((count / total) * 100) : 0;
    const isToday = key === tKey;
    return `<div class="day-col${isToday ? ' today' : ''}">
      <b>${count}</b>
      <div class="day-bar-track"><div class="day-bar" data-h="${hPct}"></div></div>
      <small>${isToday ? 'Today' : d.toLocaleDateString('en-IN', { weekday: 'short' })}</small>
    </div>`;
  }).join('');
  requestAnimationFrame(() => {
    document.querySelectorAll('.day-bar').forEach((bar) => {
      bar.style.height = `${bar.dataset.h}%`;
    });
  });
}

function toggleDay(id, key, event) {
  const habit = habits.find((h) => h.id === id);
  if (!habit) return;
  const idx = habit.checks.indexOf(key);
  if (idx >= 0) {
    habit.checks.splice(idx, 1);
  } else {
    habit.checks.push(key);
    if (key === todayKey() && event) burst(event.clientX, event.clientY);
    const allDone = habits.every((h) => h.checks.includes(todayKey()));
    toast(allDone && key === todayKey()
      ? 'All habits done today! 🎉'
      : `${habit.icon} ${habit.name} — done! 🔥 ${streakOf(habit)} day streak`);
  }
  save();
  render();
}

els.habitList.addEventListener('click', (e) => {
  const toggle = e.target.closest('[data-toggle]');
  if (toggle) { toggleDay(toggle.dataset.toggle, todayKey(), e); return; }
  const dayBtn = e.target.closest('[data-toggle-day]');
  if (dayBtn) { toggleDay(dayBtn.dataset.toggleDay, dayBtn.dataset.day, e); return; }
  const del = e.target.closest('[data-delete]');
  if (del) {
    const habit = habits.find((h) => h.id === del.dataset.delete);
    habits = habits.filter((h) => h.id !== del.dataset.delete);
    save();
    render();
    toast(habit ? `Removed “${habit.name}”` : 'Habit removed');
  }
});

document.querySelectorAll('.seg').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.seg').forEach((b) => {
      b.classList.toggle('active', b === btn);
      b.setAttribute('aria-pressed', String(b === btn));
    });
    filter = btn.dataset.filter;
    render();
  });
});

function renderPickers() {
  els.iconPicker.innerHTML = ICONS.map((icon) => (
    `<button type="button" class="pick${icon === selectedIcon ? ' selected' : ''}" data-icon="${icon}" aria-label="Icon ${icon}" aria-pressed="${icon === selectedIcon}">${icon}</button>`
  )).join('');
  els.colorPicker.innerHTML = COLORS.map((color) => (
    `<button type="button" class="swatch${color === selectedColor ? ' selected' : ''}" style="--sc:${color}" data-color="${color}" aria-label="Colour ${color}" aria-pressed="${color === selectedColor}"></button>`
  )).join('');
}
els.iconPicker.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-icon]');
  if (btn) { selectedIcon = btn.dataset.icon; renderPickers(); }
});
els.colorPicker.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-color]');
  if (btn) { selectedColor = btn.dataset.color; renderPickers(); }
});

els.form.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = els.nameInput.value.trim();
  if (!name) return;
  habits.unshift({
    id: `h${Date.now().toString(36)}`,
    name,
    icon: selectedIcon,
    color: selectedColor,
    goal: Number(els.goalInput.value) || 5,
    checks: [],
  });
  els.nameInput.value = '';
  save();
  render();
  toast(`${selectedIcon} “${name}” added — day 1 starts now`);
});

function applyTheme(dark) {
  document.body.classList.toggle('dark', dark);
  els.themeBtn.textContent = dark ? '☀️' : '🌙';
  try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch { /* ignore */ }
}
els.themeBtn.addEventListener('click', () => {
  applyTheme(!document.body.classList.contains('dark'));
});
try {
  applyTheme(localStorage.getItem(THEME_KEY) === 'dark');
} catch { applyTheme(false); }

renderPickers();
render();
