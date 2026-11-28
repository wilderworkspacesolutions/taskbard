# Taskbard

**The bard in your taskbar.**

Taskbard is a tiny Windows companion that lives in your system tray. It counts the letters and words you type, in any app, and pops up a toast when your running total matches a classic book:

> You've typed as many words as Homer's Iliad!
> 633,833 letters / 152,757 words
> Shelf space secured. Keep going!

164 milestones, from the Gettysburg Address (268 words) to the complete works of Shakespeare (962,829 words), sorted into shelves: Speeches and Short Works, Poetry, Plays, Epics and Myth, Novels, Philosophy and Essays, Ancient and Sacred Texts, and Collected works.

A tiny pixel-art monkey sits at a typewriter just above your clock. He types along when you type, thumps the space bar, slaps the carriage return on Enter, cheers when you match a book, and dozes off when you stop. While he is on, milestone toasts slide in beside him. Turn him off from the tray menu or Settings and Taskbard uses normal Windows toasts instead.

Double-click the tray icon to open the Taskbard window: your shelves, a calendar heatmap of every day's typing, stats, streaks and settings. Match every book to Rewrite the Library and start a new Edition.

## Privacy: counts, never keys

People are rightly careful about anything that listens to the keyboard, so here is exactly what Taskbard does.

- **Every key press is reduced on the spot** to one of three things: "letter", "end of word" or "ignore". Only two running totals are kept, plus one yes/no flag for "the current word has a letter in it". See [src/counter.js](src/counter.js), the only code that sees key events.
- **Taskbard never stores which keys you press.** Not in memory, not on disk, not in logs.
- **No network code at all.** Taskbard works fully offline and never sends anything anywhere. The window runs with a strict content security policy that blocks all outside connections.
- **Shortcuts are not counted.** Anything typed with Ctrl, Alt or the Windows key held down is ignored.
- **Pause any time** from the tray menu, the Settings tab, or Ctrl+Alt+Shift+T.
- **Your save file** is `%APPDATA%\taskbard\taskbard-save.json`. It holds totals, per-day totals, the books you matched and your settings. Nothing else. Export it or erase it from Settings.

## How counting works

The same rules were used to measure the books and to count your typing:

- **letter:** an A to Z key (books: any alphabetic character)
- **word:** a run of characters between spaces, tabs or new lines that contains at least one letter. "don't", "well-known" and "word--word" each count as one word. A number on its own is not a word.

A book is yours when you match its words **or** its letters, whichever comes first.

## Where the book counts come from

Every count was measured by [tools/count_texts.py](tools/count_texts.py) from public-domain plain text at [Project Gutenberg](https://www.gutenberg.org/), with the Gutenberg header, footer and licence removed. Every work in the library was published in 1930 or earlier, so it is in the public domain in the United States, and every translation used is a public-domain edition. The texts themselves are not included with Taskbard, only the counts. The full table is in [MILESTONES.md](MILESTONES.md), with the Gutenberg ebook number for each work so anyone can check it.

## Build it yourself

Requires Node.js 20 or newer on Windows.

```
npm install
npm test          # counting rules and milestone checks
npm start         # run from source
npm run demo      # fake fast typing, to see toasts within seconds
npm run dist      # build the installer and portable zip into dist/ (zip only: npx electron-builder --win zip)
```

To recount the books: `python tools/count_texts.py resolve` then `python tools/count_texts.py count`.

## Unsigned build

Code signing certificates cost money, so Taskbard builds are not signed. Windows SmartScreen may say "Windows protected your PC" the first time. Click **More info**, then **Run anyway**. If you would rather not, build it from source with the steps above.

## Credits and licence

Taskbard is MIT licensed (see [LICENSE](LICENSE)). Third-party credits are in [CREDITS.md](CREDITS.md).

Made by Stripey Cat Games.
