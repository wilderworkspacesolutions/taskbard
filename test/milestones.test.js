'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { checkUnlocks, nextMilestone, toastFor, summaryToast } = require('../src/milestones');

const data = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'milestones.json'), 'utf8'));
const ms = data.milestones.slice().sort((a, b) => a.words - b.words);

// data sanity
assert(ms.length >= 100, 'at least 100 milestones');
assert.strictEqual(new Set(ms.map((m) => m.id)).size, ms.length, 'ids are unique');
for (const m of ms) {
  assert(m.words > 0 && m.letters > m.words, `${m.title} has sane counts`);
  assert(m.year <= 1930, `${m.title} is public domain in the US`);
}

// unlocking
const unlocked = {};
assert.deepStrictEqual(checkUnlocks(ms, { words: 100, letters: 400 }, unlocked), []);
const first = checkUnlocks(ms, { words: 300, letters: 1300 }, unlocked);
assert.deepStrictEqual(first.map((m) => m.title), ['The Gettysburg Address']);
assert.strictEqual(first[0].by, 'words');
assert.deepStrictEqual(checkUnlocks(ms, { words: 300, letters: 1300 }, unlocked), [], 'no repeat unlocks');

// letters can unlock before words
const byLetters = checkUnlocks(ms, { words: 900, letters: 4900 }, unlocked);
assert.strictEqual(byLetters[0].title, 'The Raven');
assert.strictEqual(byLetters[0].by, 'letters');

const next = nextMilestone(ms, { words: 900, letters: 4900 }, unlocked);
assert.strictEqual(next.title, 'The Declaration of Independence');

// toast wording: no em or en dashes anywhere, ever
const all = checkUnlocks(ms, { words: 1e9, letters: 1e10 }, {});
const texts = all.map(toastFor).concat([summaryToast(all)]);
for (const t of texts) {
  assert(!/[–—]/.test(t.title + t.body), `no dashes: ${t.title}`);
  assert(t.title.length < 120, `title fits a toast: ${t.title}`);
}
const iliad = toastFor({ ...ms.find((m) => m.id === 'the-iliad'), by: 'words' });
assert.strictEqual(iliad.title, "You've typed as many words as Homer's Iliad!");

console.log('milestone tests passed');
console.log('sample:', iliad.title, iliad.body);
