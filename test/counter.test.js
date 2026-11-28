'use strict';
const assert = require('assert');
const { UiohookKey } = require('uiohook-napi');
const { Counter, buildKeyKinds } = require('../src/counter');

// Simulate typing a string the way a keyboard would send it.
const KEY = { ' ': 'Space', '\n': 'Enter', '\t': 'Tab', "'": 'Quote', '-': 'Minus', '.': 'Period', ',': 'Comma', '1': '1', '2': '2' };
function type(counter, text, mods = {}) {
  let letters = 0, words = 0;
  for (const ch of text) {
    const name = /[a-z]/i.test(ch) ? ch.toUpperCase() : KEY[ch];
    const r = counter.onKeyDown({ keycode: UiohookKey[name], ...mods });
    letters += r.letters; words += r.words;
  }
  return { letters, words };
}

const kinds = buildKeyKinds(UiohookKey);

// Same rules as tools/count_texts.py: whitespace ends a word that has a letter.
let c = new Counter(kinds);
assert.deepStrictEqual(type(c, 'Sing, O goddess, the anger of Achilles '), { letters: 30, words: 7 });

c = new Counter(kinds);
assert.deepStrictEqual(type(c, "don't well-known 12 21. a\n"), { letters: 14, words: 3 }, 'numbers alone are not words; apostrophes and hyphens stay inside a word');

c = new Counter(kinds);
assert.deepStrictEqual(type(c, '   \n\t'), { letters: 0, words: 0 }, 'blank breaks do not count');

c = new Counter(kinds);
assert.deepStrictEqual(type(c, 'word'), { letters: 4, words: 0 }, 'a word counts when it ends');
assert.deepStrictEqual(type(c, ' '), { letters: 0, words: 1 });

c = new Counter(kinds);
assert.deepStrictEqual(type(c, 'cv ', { ctrlKey: true }), { letters: 0, words: 0 }, 'Ctrl shortcuts are ignored');

// The counter keeps no record of keys: only one boolean of state.
assert.deepStrictEqual(Object.keys(new Counter(kinds)).sort(), ['keyKinds', 'wordHasLetter']);

console.log('counter tests passed');
