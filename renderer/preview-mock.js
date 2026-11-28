'use strict';
// Only used when the window is opened in a normal browser for design work.
// Inside the app, src/preload.js provides window.taskbard and this does nothing.
(function () {
  if (window.taskbard) return;
  const listeners = [];
  let state = null;
  const p = (n) => String(n).padStart(2, '0');
  const key = (d) => `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;

  async function build() {
    const data = await (await fetch('../data/milestones.json')).json();
    const milestones = data.milestones.slice().sort((a, b) => a.words - b.words);
    const days = {};
    let words = 0;
    const today = new Date();
    let seed = 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    for (let i = 160; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      if (rnd() < 0.25) continue;
      const w = Math.round(rnd() * rnd() * 7000) + 50;
      days[key(d)] = { w, l: Math.round(w * 4.4) };
      words += w;
    }
    const totals = { words, letters: Math.round(words * 4.4) };
    const unlocked = {};
    let t = new Date(today);
    t.setDate(t.getDate() - 150);
    for (const m of milestones) {
      if (totals.words >= m.words) {
        t = new Date(t.getTime() + 86400000 * 1.5);
        unlocked[m.id] = { at: (t > today ? today : t).toISOString(), by: rnd() < 0.8 ? 'words' : 'letters' };
      }
    }
    const created = new Date(today);
    created.setDate(created.getDate() - 160);
    state = {
      version: '0.1.0 (preview)', today: key(today), created: created.toISOString(), edition: 1, editions: [],
      totals, editionTotals: totals, days, unlocked,
      settings: { paused: false, sound: true, toasts: true, monkey: true, typingSound: false, typingVolume: 0.35, startWithWindows: false },
      hotkey: 'Ctrl+Alt+Shift+T', milestones,
    };
    return state;
  }

  const ready = build();
  window.taskbard = {
    getState: () => ready,
    setSetting: async (k, v) => { state.settings[k] = v; return state; },
    exportStats: async () => ({ ok: true, path: 'C:\\Users\\you\\Documents\\taskbard-stats.json' }),
    resetAll: async () => null,
    rewriteLibrary: async () => null,
    onUpdate: (cb) => listeners.push(cb),
  };
})();
