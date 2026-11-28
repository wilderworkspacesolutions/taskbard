'use strict';
// The save file: totals, per-day totals, unlocked milestones and settings.
// Nothing here ever holds key data, only counts.
const fs = require('fs');
const path = require('path');

const SAVE_VERSION = 1;

function today(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function fresh() {
  return {
    version: SAVE_VERSION,
    created: new Date().toISOString(),
    edition: 1,
    totals: { letters: 0, words: 0 },        // lifetime, never reset
    edition_totals: { letters: 0, words: 0 }, // this Edition (prestige resets these)
    days: {},                                 // "YYYY-MM-DD": { l, w }
    unlocked: {},                             // milestone id: { at, by: "words" | "letters" }
    editions: [],                             // finished Editions: { edition, completed, words, letters }
    settings: { paused: false, sound: true, toasts: true, monkey: true, typingSound: false, typingVolume: 0.35, startWithWindows: false },
  };
}

class Store {
  constructor(file) {
    this.file = file;
    this.data = fresh();
    this.dirty = false;
  }

  load() {
    try {
      const raw = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      const base = fresh();
      this.data = { ...base, ...raw, settings: { ...base.settings, ...(raw.settings || {}) } };
    } catch (err) {
      if (err.code !== 'ENOENT') {
        // keep a copy of an unreadable save rather than overwrite it silently
        try { fs.copyFileSync(this.file, this.file + '.broken-' + Date.now()); } catch (_) { /* ignore */ }
      }
      this.data = fresh();
    }
    return this.data;
  }

  add(letters, words, when = new Date()) {
    if (!letters && !words) return;
    const d = this.data;
    d.totals.letters += letters;
    d.totals.words += words;
    d.edition_totals.letters += letters;
    d.edition_totals.words += words;
    const key = today(when);
    const day = d.days[key] || (d.days[key] = { l: 0, w: 0 });
    day.l += letters;
    day.w += words;
    this.dirty = true;
  }

  save() {
    if (!this.dirty) return;
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.data));
    fs.renameSync(tmp, this.file);
    this.dirty = false;
  }
}

module.exports = { Store, today, fresh };
