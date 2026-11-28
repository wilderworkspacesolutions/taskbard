'use strict';
// The Taskbard window. Reads state through window.taskbard (src/preload.js).

const SHELF_ORDER = [
  'Speeches and Short Works', 'Poetry', 'Plays', 'Epics and Myth', 'Novels',
  'Philosophy and Essays', 'Ancient and Sacred Texts', 'Collected',
];

const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('en-US');
const pct = (p) => `${Math.floor(p * 100)}%`;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function parseDay(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}
function dayKey(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
const longDate = (d) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const shortDate = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const shortAuthor = (a) => a.replace(/\s*\(.*\)\s*$/, '');

let state = null;
let filter = 'all';
let selectedDay = null;

// ---------- derived numbers ----------

function progressOf(m) {
  const t = state.editionTotals;
  return Math.min(1, Math.max(t.words / m.words, t.letters / m.letters));
}

function nextBook() {
  let best = null;
  for (const m of state.milestones) {
    if (state.unlocked[m.id]) continue;
    const p = progressOf(m);
    if (!best || p > best.p) best = { m, p };
  }
  return best;
}

function streaks() {
  const active = (k) => (state.days[k] && state.days[k].w > 0);
  const today = parseDay(state.today);
  let d = active(state.today) ? today : addDays(today, -1);
  let current = 0;
  while (active(dayKey(d))) { current++; d = addDays(d, -1); }
  let longest = 0, run = 0, prev = null;
  for (const k of Object.keys(state.days).filter(active).sort()) {
    const cur = parseDay(k);
    run = prev && dayKey(addDays(prev, 1)) === k ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = cur;
  }
  return { current, longest };
}

// ---------- overview ----------

function renderOverview() {
  const t = state.totals;
  const td = state.days[state.today] || { w: 0, l: 0 };
  const s = streaks();
  const have = Object.keys(state.unlocked).length;
  $('ov-life-words').textContent = fmt(t.words);
  $('ov-life-letters').textContent = fmt(t.letters);
  $('ov-today-words').textContent = fmt(td.w);
  $('ov-today-letters').textContent = fmt(td.l);
  $('ov-streak').textContent = fmt(s.current);
  $('ov-streak-sub').textContent = s.current === 1 ? 'day in a row' : 'days in a row';
  $('ov-shelf').textContent = fmt(have);
  $('ov-shelf-total').textContent = fmt(state.milestones.length);
  $('paused-banner').hidden = !state.settings.paused;

  const nb = nextBook();
  if (nb) {
    const { m, p } = nb;
    $('next-title').textContent = m.title;
    $('next-author').textContent = `${m.author} · ${m.shelf}`;
    $('next-bar').style.width = pct(p);
    $('next-bar-wrap').setAttribute('aria-valuenow', String(Math.floor(p * 100)));
    const wordsLeft = Math.max(0, m.words - state.editionTotals.words);
    const lettersLeft = Math.max(0, m.letters - state.editionTotals.letters);
    $('next-detail').textContent = `${pct(p)} written. ${fmt(wordsLeft)} more words or ${fmt(lettersLeft)} more letters to go.`;
  } else {
    $('next-title').textContent = 'Every book is on your shelf!';
    $('next-author').textContent = 'You can Rewrite the Library from Settings.';
    $('next-bar').style.width = '100%';
    $('next-detail').textContent = '';
  }

  const recent = $('recent');
  recent.replaceChildren();
  const byId = new Map(state.milestones.map((m) => [m.id, m]));
  const list = Object.entries(state.unlocked)
    .filter(([id]) => byId.has(id))
    .sort((a, b) => b[1].at.localeCompare(a[1].at))
    .slice(0, 5);
  if (!list.length) recent.append(el('li', 'muted', 'Nothing yet. Your first book is only a few hundred words away.'));
  for (const [id, u] of list) {
    const m = byId.get(id);
    const li = el('li');
    const left = el('span');
    left.append(el('strong', null, m.title), document.createTextNode(` matched by ${u.by}`));
    li.append(left, el('span', 'when', shortDate(new Date(u.at))));
    recent.append(li);
  }
}

// ---------- shelves ----------

function renderShelves() {
  const root = $('shelves');
  root.replaceChildren();
  const have = Object.keys(state.unlocked).length;
  $('shelf-summary').textContent = `${fmt(have)} of ${fmt(state.milestones.length)} books on your shelf`;
  for (const shelf of SHELF_ORDER) {
    const books = state.milestones.filter((m) => m.shelf === shelf).sort((a, b) => a.words - b.words);
    if (!books.length) continue;
    const shown = books.filter((m) => filter === 'all' || (filter === 'unlocked') === !!state.unlocked[m.id]);
    if (!shown.length) continue;
    const done = books.filter((m) => state.unlocked[m.id]).length;
    const sec = el('section', 'shelf');
    const head = el('div', 'shelf-head');
    head.append(el('h3', null, shelf), el('span', 'muted', `${done} of ${books.length}`));
    const grid = el('div', 'books');
    for (const m of shown) {
      const u = state.unlocked[m.id];
      const card = el('article', `book ${u ? 'unlocked' : 'locked'}`);
      card.append(el('div', 'title', m.title), el('div', 'author', `${shortAuthor(m.author)}, ${m.year}`));
      if (u) {
        card.append(el('div', 'status', `On your shelf · ${shortDate(new Date(u.at))}`));
      } else {
        const p = progressOf(m);
        card.append(el('div', 'status', `${pct(p)} written`));
        const mini = el('div', 'mini');
        const fill = el('i');
        fill.style.width = pct(p);
        mini.append(fill);
        card.append(mini);
      }
      card.append(el('div', 'counts', `${fmt(m.words)} words · ${fmt(m.letters)} letters`));
      grid.append(card);
    }
    sec.append(head, grid);
    root.append(sec);
  }
}

// ---------- calendar ----------

function level(w) {
  if (!w) return 0;
  if (w < 500) return 1;
  if (w < 2000) return 2;
  if (w < 5000) return 3;
  return 4;
}

function showDay(key) {
  selectedDay = key;
  const d = state.days[key] || { w: 0, l: 0 };
  $('day-detail').textContent = `${longDate(parseDay(key))}: ${fmt(d.w)} words, ${fmt(d.l)} letters`;
  document.querySelectorAll('.heatmap button.sel').forEach((b) => b.classList.remove('sel'));
  const btn = document.querySelector(`.heatmap button[data-day="${key}"]`);
  if (btn) btn.classList.add('sel');
}

function renderCalendar() {
  const today = parseDay(state.today);
  const start = addDays(today, -(52 * 7 + today.getDay())); // a Sunday, 53 columns ago
  const grid = $('heatmap');
  const months = $('heat-months');
  grid.replaceChildren();
  months.replaceChildren();
  let lastMonth = -1;
  let lastLabelCol = -9;
  for (let i = 0; i < 53 * 7; i++) {
    const d = addDays(start, i);
    const key = dayKey(d);
    const col = Math.floor(i / 7);
    // label the first column of each month, skipping labels that would collide
    const newMonth = d.getDay() === 0 && d.getMonth() !== lastMonth && d <= today;
    if (newMonth) lastMonth = d.getMonth();
    if (newMonth && col - lastLabelCol >= 3) {
      lastLabelCol = col;
      const lab = el('span', null, d.toLocaleDateString('en-GB', { month: 'short' }));
      lab.style.left = `${col * 14}px`;
      months.append(lab);
    }
    const b = el('button');
    b.type = 'button';
    if (d > today) { b.className = 'future'; b.tabIndex = -1; grid.append(b); continue; }
    const day = state.days[key];
    b.dataset.day = key;
    b.className = `l${level(day && day.w)}${key === state.today ? ' today' : ''}`;
    b.style.background = `var(--heat${level(day && day.w)})`;
    b.title = `${shortDate(d)}: ${fmt(day ? day.w : 0)} words`;
    b.setAttribute('aria-label', b.title);
    b.addEventListener('click', () => showDay(key));
    grid.append(b);
  }
  months.style.width = `${53 * 14}px`;
  if (selectedDay) showDay(selectedDay);

  const body = $('days-table');
  body.replaceChildren();
  for (let i = 0; i < 14; i++) {
    const d = addDays(today, -i);
    const v = state.days[dayKey(d)] || { w: 0, l: 0 };
    const tr = el('tr');
    tr.append(el('td', null, i === 0 ? 'Today' : longDate(d)), el('td', 'num', fmt(v.w)), el('td', 'num', fmt(v.l)));
    body.append(tr);
  }
}

// ---------- stats ----------

function statTile(label, big, sub) {
  const t = el('div', 'big-stat');
  t.append(el('span', 'label', label), el('span', 'big', big), el('span', 'sub', sub || ''));
  return t;
}

function renderStats() {
  const days = Object.entries(state.days).filter(([, v]) => v.w > 0);
  const best = days.reduce((a, b) => (!a || b[1].w > a[1].w ? b : a), null);
  const activeDays = days.length;
  const avg = activeDays ? state.totals.words / activeDays : 0;
  const lpw = state.totals.words ? state.totals.letters / state.totals.words : 0;
  const since = state.created ? new Date(state.created) : new Date();
  const ageDays = Math.max(1, Math.round((Date.now() - since) / 86400000));
  const booksEver = Object.keys(state.unlocked).length + (state.editions || []).length * state.milestones.length;
  const perMonth = booksEver / Math.max(1, ageDays / 30.44);
  const s = streaks();
  const grid = $('stat-grid');
  grid.replaceChildren(
    statTile('Best day', fmt(best ? best[1].w : 0), best ? `words on ${shortDate(parseDay(best[0]))}` : 'words'),
    statTile('Daily average', fmt(avg), 'words per active day'),
    statTile('Active days', fmt(activeDays), `since ${shortDate(since)}`),
    statTile('Longest streak', fmt(s.longest), s.longest === 1 ? 'day' : 'days'),
    statTile('Letters per word', lpw ? lpw.toFixed(2) : '0', 'books average about 4.3'),
    statTile('Books per month', perMonth.toFixed(1), 'matched'),
    statTile('Books matched', fmt(booksEver), 'across all Editions'),
    statTile('Edition', fmt(state.edition), state.edition === 1 ? 'first time through' : 'library rewrites'),
  );

  const bars = $('shelf-bars');
  bars.replaceChildren();
  for (const shelf of SHELF_ORDER) {
    const books = state.milestones.filter((m) => m.shelf === shelf);
    if (!books.length) continue;
    const done = books.filter((m) => state.unlocked[m.id]).length;
    const li = el('li');
    const bar = el('div', 'bar');
    const fill = el('div', 'bar-fill');
    fill.style.width = `${(done / books.length) * 100}%`;
    bar.append(fill);
    li.append(el('span', null, shelf), bar, el('span', 'num muted', `${done}/${books.length}`));
    bars.append(li);
  }

  const eds = state.editions || [];
  $('editions-card').hidden = !eds.length;
  const list = $('editions');
  list.replaceChildren();
  for (const e of eds) {
    const li = el('li');
    li.append(el('span', null, `Edition ${e.edition}: ${fmt(e.words)} words`), el('span', 'when', shortDate(new Date(e.completed))));
    list.append(li);
  }
}

// ---------- settings ----------

function renderSettings() {
  document.querySelectorAll('[data-setting]').forEach((box) => { box.checked = !!state.settings[box.dataset.setting]; });
  const vol = $('typing-volume');
  if (document.activeElement !== vol) vol.value = String(Math.round((state.settings.typingVolume ?? 0.35) * 100));
  vol.disabled = !state.settings.typingSound || state.settings.monkey === false;
  $('hotkey').textContent = state.hotkey;
  $('version').textContent = state.version ? `v${state.version}` : '';
  const have = Object.keys(state.unlocked).length;
  const all = state.milestones.length;
  $('rewrite').disabled = have < all;
  $('rewrite-text').textContent = have < all
    ? `Match every book on every shelf to unlock a new Edition (${fmt(have)} of ${fmt(all)} so far). The shelves start over, your lifetime totals stay, and the finished Edition earns a badge.`
    : 'Every book is on your shelf. Start a new Edition: the shelves start over, your lifetime totals stay, and this Edition earns a badge.';
}

// ---------- wiring ----------

function render() {
  if (!state) return;
  $('edition-badge').textContent = `Edition ${state.edition}`;
  renderOverview();
  renderShelves();
  renderCalendar();
  renderStats();
  renderSettings();
}

function selectTab(name) {
  document.querySelectorAll('.tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
  document.querySelectorAll('.panel').forEach((p) => { p.hidden = p.id !== `tab-${name}`; });
}

function wire() {
  document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => selectTab(b.dataset.tab)));
  document.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => {
    filter = b.dataset.filter;
    document.querySelectorAll('.seg button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    renderShelves();
  }));
  document.querySelectorAll('[data-setting]').forEach((box) => box.addEventListener('change', async () => {
    state = await window.taskbard.setSetting(box.dataset.setting, box.checked);
    render();
  }));
  $('typing-volume').addEventListener('change', async (e) => {
    state = await window.taskbard.setSetting('typingVolume', Number(e.target.value) / 100);
    render();
  });
  $('unpause').addEventListener('click', async () => { state = await window.taskbard.setSetting('paused', false); render(); });
  $('export').addEventListener('click', async () => {
    const r = await window.taskbard.exportStats();
    $('data-msg').textContent = r && r.ok ? `Saved to ${r.path}` : '';
  });
  $('reset').addEventListener('click', async () => {
    const s = await window.taskbard.resetAll();
    if (s) { state = s; selectedDay = null; render(); $('data-msg').textContent = 'All stats erased. A fresh shelf awaits.'; }
  });
  $('rewrite').addEventListener('click', async () => {
    const s = await window.taskbard.rewriteLibrary();
    if (s) { state = s; render(); selectTab('overview'); }
  });
  window.taskbard.onUpdate((s) => { state = s; render(); });
}

(async function main() {
  wire();
  state = await window.taskbard.getState();
  render();
})();
