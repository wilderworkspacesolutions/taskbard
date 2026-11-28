'use strict';
// Milestone checks and toast wording. Milestones come from data/milestones.json,
// measured from public-domain Project Gutenberg texts by tools/count_texts.py.

const fmt = (n) => Number(n).toLocaleString('en-US');

// A milestone unlocks when your words OR your letters reach the book's count,
// whichever comes first. Returns the newly unlocked milestones, in order.
function checkUnlocks(milestones, totals, unlocked, now = new Date()) {
  const fresh = [];
  for (const m of milestones) {
    if (unlocked[m.id]) continue;
    let by = null;
    if (totals.words >= m.words) by = 'words';
    else if (totals.letters >= m.letters) by = 'letters';
    if (!by) continue;
    unlocked[m.id] = { at: now.toISOString(), by };
    fresh.push({ ...m, by });
  }
  return fresh;
}

// The locked milestone you are closest to finishing.
function nextMilestone(milestones, totals, unlocked) {
  let best = null;
  for (const m of milestones) {
    if (unlocked[m.id]) continue;
    const progress = Math.min(1, Math.max(totals.words / m.words, totals.letters / m.letters));
    if (!best || progress > best.progress) best = { ...m, progress };
  }
  return best;
}

const CHEERS = [
  'Keep going!',
  'The muses are taking notes. Keep going!',
  'Somewhere a librarian just smiled. Keep going!',
  'Your keyboard deserves a laurel wreath. Keep going!',
  'Ink well spent. Keep going!',
  'Shelf space secured. Keep going!',
  'A fine chapter in your own story. Keep going!',
  'The bard tips his cap. Keep going!',
];

function cheerFor(m) {
  // stable per milestone, so the same book always gets the same line
  let h = 0;
  for (const ch of m.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return m.blurb ? `${m.blurb} Keep going!` : CHEERS[h % CHEERS.length];
}

function bookName(m) {
  const author = m.author.replace(/\s*\(.*\)\s*$/, '');
  if (m.shelf === 'Collected' || author === 'Various' || author.startsWith('Anonymous') || author.startsWith('The ') ||
      / and |,/.test(author)) return m.title;
  // "Homer's The Iliad" reads oddly, so drop a leading "The" after a possessive
  const title = m.title.replace(/^The /, '');
  const possessive = author.endsWith('s') ? `${author}'` : `${author}'s`;
  return `${possessive} ${title}`;
}

// title + body are the plain fallback; lines + footer feed the richer Windows layout.
function toastFor(m, shelf) {
  const what = m.by === 'letters' ? 'letters' : 'words';
  const title = `You've typed as many ${what} as ${bookName(m)}!`;
  const stats = `${fmt(m.letters)} letters / ${fmt(m.words)} words`;
  const cheer = cheerFor(m);
  const footer = shelf ? `${m.shelf} · ${shelf.have} of ${shelf.total} books on your shelf` : m.shelf;
  return { title, body: `(${stats}) ${cheer}`, lines: [stats, cheer], footer };
}

function summaryToast(list) {
  const names = list.slice(0, 3).map((m) => m.title).join(', ');
  const more = list.length > 3 ? ` and ${list.length - 3} more` : '';
  return {
    title: `${list.length} books matched at once!`,
    body: `${names}${more}. Your shelf is filling up. Keep going!`,
    lines: [`${names}${more}.`, 'Your shelf is filling up. Keep going!'],
  };
}

module.exports = { checkUnlocks, nextMilestone, toastFor, summaryToast, bookName, fmt };
