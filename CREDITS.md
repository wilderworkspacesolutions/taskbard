# Credits

## Book data

- **Project Gutenberg** (https://www.gutenberg.org/). Letter and word counts were measured from Project Gutenberg plain-text ebooks of public-domain works, with the Gutenberg header, footer and licence removed. No Gutenberg text is included in Taskbard, only counts, which are facts. Project Gutenberg is a registered trademark of the Project Gutenberg Literary Archive Foundation; Taskbard is not affiliated with or endorsed by it. The ebook number for every work is listed in MILESTONES.md.
- All works were first published in 1930 or earlier and all translations used are public-domain editions (see MILESTONES.md for each translator and year).

## Software

| Component | Licence | Use |
|---|---|---|
| [Electron](https://www.electronjs.org/) | MIT | App shell, tray, notifications, window |
| [uiohook-napi](https://github.com/SnosMe/uiohook-napi) | MIT | Global key-down events (counted, never stored) |
| [libuiohook](https://github.com/kwhat/libuiohook) (inside uiohook-napi) | LGPL-3.0 or later | Low-level keyboard hook. It ships as a separate, replaceable native module file (`uiohook_napi.node`, unpacked next to the app); its source is at the link. |
| [electron-builder](https://www.electron.build/) | MIT | Building the installer (build tool only) |

## Art

- Taskbard wordmark and tray icon: created for Stripey Cat Games with ChatGPT image generation, then cleaned up (transparent background, icon sizes) in house.
- Typewriter monkey sprites: an original character created for Stripey Cat Games with ChatGPT image generation as one sprite sheet, then sliced and cleaned up in house (tools/slice_monkey.py).
- Interface fonts are the fonts already installed with Windows (Segoe UI, Georgia). No font files are bundled.
- Toast sounds are the standard Windows notification sounds. No sound files are bundled.
