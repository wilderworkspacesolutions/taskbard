'use strict';
// Taskbard: the bard in your taskbar.
// Lives only in the system tray. Counts letters and words you type and shows a
// toast when your totals match a classic public-domain book.
//
// PRIVACY: no network code anywhere in this app. Key events go straight into
// src/counter.js, which keeps only counts. The save file holds counts, dates,
// unlocked books and settings, nothing else.

const path = require('path');
const fs = require('fs');
const { app, Tray, Menu, Notification, globalShortcut, nativeImage, shell, BrowserWindow, ipcMain, dialog, nativeTheme } = require('electron');
const { uIOhook, UiohookKey } = require('uiohook-napi');
const { Counter, buildKeyKinds } = require('./counter');
const { Store, today, fresh: freshSave } = require('./store');
const { createOverlays } = require('./overlays');
const { checkUnlocks, nextMilestone, toastFor, summaryToast, fmt } = require('./milestones');

const APP_ID = 'com.stripeycatgames.taskbard';
const PAUSE_HOTKEY = 'CommandOrControl+Alt+Shift+T';
const ROOT = path.join(__dirname, '..');
// Windows (toasts, shortcuts) cannot read files inside app.asar, so the
// packaged build unpacks assets/ next to it and we point there.
const ASSETS = path.join(ROOT, 'assets').replace(`app.asar${path.sep}`, `app.asar.unpacked${path.sep}`);
const ICON_ICO = path.join(ASSETS, 'taskbard.ico');
const ICON_TOAST = path.join(ASSETS, 'icon-256.png');
const DEMO = process.argv.includes('--demo');

// the typewriter sounds play from a window nobody clicks, so allow audio without a click first
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.setAppUserModelId(APP_ID);
  app.on('window-all-closed', (e) => e.preventDefault()); // tray app: never quit on window close
  app.whenReady().then(start);
}

let tray = null;
let store = null;
let milestones = [];
let changed = false;
const toastQueue = [];
let toastBusy = false;
let currentToast = null; // keep a reference so it is not garbage collected while showing
let win = null;
let overlays = null;

function loadMilestones() {
  const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'milestones.json'), 'utf8'));
  return raw.milestones.slice().sort((a, b) => a.words - b.words);
}

function start() {
  ensureStartMenuShortcut();
  milestones = loadMilestones();
  // dev only: --sample loads the save made by tools/make_sample_save.py (for store screenshots)
  const SAMPLE = !app.isPackaged && process.argv.includes('--sample');
  const saveName = SAMPLE ? 'taskbard-sample-save.json' : DEMO ? 'taskbard-demo-save.json' : 'taskbard-save.json';
  const saveFile = path.join(app.getPath('userData'), saveName);
  store = new Store(saveFile);
  if (DEMO) { try { fs.unlinkSync(saveFile); } catch (_) { /* first demo run */ } }
  const firstRun = !fs.existsSync(saveFile);
  store.load();

  tray = new Tray(nativeImage.createFromPath(ICON_ICO));
  tray.on('right-click', () => tray.popUpContextMenu(buildMenu()));
  tray.on('click', () => tray.popUpContextMenu(buildMenu()));
  tray.on('double-click', openWindow);
  registerIpc();
  updateTooltip();

  overlays = createOverlays({ root: ROOT, preload: path.join(__dirname, 'preload.js'), onOpenWindow: openWindow });
  if (store.data.settings.monkey !== false) overlays.showMonkey();
  overlays.setPaused(store.data.settings.paused);
  overlays.setSound(store.data.settings.typingSound, store.data.settings.typingVolume);

  globalShortcut.register(PAUSE_HOTKEY, togglePause);

  const counter = new Counter(buildKeyKinds(UiohookKey));
  uIOhook.on('keydown', (e) => {
    if (store.data.settings.paused) return;
    const { letters, words } = counter.onKeyDown(e);
    // the monkey only hears "type", "space" or "enter", never which key
    if (overlays && overlays.isMonkeyShown() && !(e.ctrlKey || e.altKey || e.metaKey)) {
      const k = e.keycode;
      overlays.monkeyEvent(k === UiohookKey.Space ? 'space' : (k === UiohookKey.Enter || k === UiohookKey.NumpadEnter) ? 'enter' : 'type');
    }
    if (letters || words) {
      store.add(letters, words);
      changed = true;
    }
  });
  uIOhook.start();

  setInterval(tick, 1000);
  setInterval(() => store.save(), 15000);
  app.on('before-quit', () => {
    try { uIOhook.stop(); } catch (_) { /* already stopped */ }
    store.save();
  });

  if (firstRun) {
    queueToast({
      title: 'Taskbard is listening for words, not secrets',
      body: 'It only counts letters and words, never which keys. Nothing leaves your PC. Type away and see which classic you match first!',
      lines: ['It only counts letters and words, never which keys.', 'Nothing leaves your PC. Type away!'],
      footer: 'Double-click the tray icon to see your shelf',
    });
    store.dirty = true;
    store.save();
  }
  if (DEMO) runDemo();
  if (process.argv.includes('--open')) openWindow();
  // dev only: --screens=<folder> saves a picture of every tab of the window, then quits
  const screens = !app.isPackaged && process.argv.find((a) => a.startsWith('--screens='));
  if (screens) captureScreens(screens.slice(10));
}

function captureScreens(dir) {
  const theme = process.argv.find((a) => a.startsWith('--theme='));
  if (theme) nativeTheme.themeSource = theme.slice(8);
  openWindow();
  win.webContents.setBackgroundThrottling(false);
  win.setAlwaysOnTop(true);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  win.webContents.once('did-finish-load', async () => {
    fs.mkdirSync(dir, { recursive: true });
    await win.webContents.executeJavaScript("document.documentElement.classList.add('capture')");
    await wait(1500);
    for (const tab of ['overview', 'shelves', 'calendar', 'stats', 'settings']) {
      await win.webContents.executeJavaScript(`document.querySelector('[data-tab=${tab}]').click();` +
        (tab === 'calendar' ? `document.querySelector('.heatmap button.today').click();` : ''));
      await win.webContents.executeJavaScript('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))');
      win.webContents.invalidate();
      await wait(1500);
      // page capture can't see the Mica backdrop, so paint the matching solid Windows colour for the shot
      await win.webContents.executeJavaScript("document.documentElement.classList.add('capture')");
      const img = await win.webContents.capturePage();
      fs.writeFileSync(path.join(dir, `window-${tab}.png`), img.toPNG());
    }
    app.quit();
  });
}

function tick() {
  if (!changed) return;
  changed = false;
  const fresh = checkUnlocks(milestones, store.data.edition_totals, store.data.unlocked);
  const shelf = { have: Object.keys(store.data.unlocked).length, total: milestones.length };
  if (fresh.length > 3) queueToast(summaryToast(fresh));
  else fresh.forEach((m) => queueToast(toastFor(m, shelf)));
  if (fresh.length) {
    store.dirty = true;
    if (overlays) overlays.monkeyEvent('success');
  }
  updateTooltip();
  pushState();
}

function queueToast(t) {
  if (store.data.settings.toasts === false) return;
  toastQueue.push(t);
  pumpToasts();
}

function pumpToasts() {
  if (toastBusy || !toastQueue.length) return;
  toastBusy = true;
  const t = toastQueue.shift();
  if (overlays && overlays.isMonkeyShown()) {
    // Windows will not let apps move its toasts, so beside the monkey we draw our own
    overlays.showToast(t, store.data.settings.sound);
  } else if (Notification.isSupported()) {
    const opts = { title: t.title, body: t.body, icon: ICON_TOAST, silent: !store.data.settings.sound };
    if (process.platform === 'win32') opts.toastXml = toastXml(t, opts.silent);
    currentToast = new Notification(opts);
    currentToast.on('click', () => tray.popUpContextMenu(buildMenu()));
    currentToast.show();
  }
  setTimeout(() => { toastBusy = false; pumpToasts(); }, 7000);
}

const xmlEscape = (s) => String(s).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));

// Windows toast layout: bold title (up to 2 lines), two body lines, a small
// footer line, and the Taskbard icon. The header line above it shows the app
// name from the Start Menu shortcut ("Taskbard").
function toastXml(t, silent) {
  const lines = (t.lines || [t.body]).slice(0, 2).map((l) => `<text>${xmlEscape(l)}</text>`).join('');
  const footer = t.footer ? `<text placement="attribution">${xmlEscape(t.footer)}</text>` : '';
  const logo = `<image placement="appLogoOverride" src="${xmlEscape('file:///' + ICON_TOAST.replace(/\\/g, '/'))}"/>`;
  return `<toast><visual><binding template="ToastGeneric">` +
    `<text hint-maxLines="2">${xmlEscape(t.title)}</text>${lines}${footer}${logo}` +
    `</binding></visual><audio src="ms-winsoundevent:Notification.Reminder"${silent ? ' silent="true"' : ''}/></toast>`;
}

// Windows names toasts after the Start Menu shortcut that carries our app id.
// The installer makes one; this covers dev runs and the portable build.
function ensureStartMenuShortcut() {
  if (process.platform !== 'win32') return;
  const lnk = path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Taskbard.lnk');
  const args = app.isPackaged ? '' : `"${ROOT}"`;
  const details = { target: process.execPath, args, appUserModelId: APP_ID, icon: ICON_ICO, iconIndex: 0, description: 'Taskbard: the bard in your taskbar' };
  try {
    const current = fs.existsSync(lnk) ? shell.readShortcutLink(lnk) : null;
    if (!current || current.target !== details.target || current.args !== details.args || current.appUserModelId !== APP_ID) {
      shell.writeShortcutLink(lnk, current ? 'replace' : 'create', details);
    }
  } catch (_) { /* toasts still work, just with the raw app id as the header */ }
}

function todayTotals() {
  return store.data.days[today()] || { l: 0, w: 0 };
}

function updateTooltip() {
  const t = store.data.totals;
  const next = nextMilestone(milestones, store.data.edition_totals, store.data.unlocked);
  const paused = store.data.settings.paused ? ' (paused)' : '';
  let tip = `Taskbard${paused}\n${fmt(t.words)} words, ${fmt(t.letters)} letters`;
  if (next) tip += `\nNext: ${next.title} ${Math.floor(next.progress * 100)}%`;
  tray.setToolTip(tip.length > 127 ? tip.slice(0, 124) + '...' : tip);
}

function showStatsToast() {
  const d = todayTotals();
  const t = store.data.totals;
  const next = nextMilestone(milestones, store.data.edition_totals, store.data.unlocked);
  const shelf = Object.keys(store.data.unlocked).length;
  queueToast({
    title: `Today: ${fmt(d.w)} words, ${fmt(d.l)} letters`,
    body: `Lifetime ${fmt(t.words)} words. ${shelf} of ${milestones.length} books on your shelf.` +
      (next ? ` Next up: ${next.title} (${Math.floor(next.progress * 100)}%).` : ' Every book matched!'),
  });
}

function setMonkey(on) {
  store.data.settings.monkey = !!on;
  if (!overlays) return;
  if (on) {
    overlays.showMonkey();
    overlays.setPaused(store.data.settings.paused);
    overlays.setSound(store.data.settings.typingSound, store.data.settings.typingVolume);
  } else overlays.hideMonkey();
}

function togglePause() {
  store.data.settings.paused = !store.data.settings.paused;
  store.dirty = true;
  store.save();
  if (overlays) overlays.setPaused(store.data.settings.paused);
  updateTooltip();
  pushState();
}

// ---------- the Taskbard window (double-click the tray icon) ----------

function openWindow() {
  if (win && !win.isDestroyed()) {
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
    return;
  }
  // Windows 11 22H2+ gets the Mica backdrop; older Windows gets a matching solid colour
  const build = Number((require('os').release().split('.')[2]) || 0);
  const mica = process.platform === 'win32' && build >= 22621;
  const dark = nativeTheme.shouldUseDarkColors;
  win = new BrowserWindow({
    width: 980,
    height: 700,
    minWidth: 760,
    minHeight: 560,
    show: false,
    title: 'Taskbard',
    icon: ICON_ICO,
    backgroundColor: mica ? '#00000000' : (dark ? '#202020' : '#f3f3f3'),
    ...(mica ? { backgroundMaterial: 'mica' } : {}),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  win.removeMenu();
  // nothing in the window may navigate away or open other pages
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.once('ready-to-show', () => win.show());
  win.on('closed', () => { win = null; });
  win.loadFile(path.join(ROOT, 'renderer', 'index.html'));
}

function stateForWindow() {
  const d = store.data;
  return {
    version: app.getVersion(),
    today: today(),
    created: d.created,
    edition: d.edition,
    editions: d.editions || [],
    totals: d.totals,
    editionTotals: d.edition_totals,
    days: d.days,
    unlocked: d.unlocked,
    settings: d.settings,
    hotkey: 'Ctrl+Alt+Shift+T',
    milestones,
  };
}

function pushState() {
  if (win && !win.isDestroyed()) win.webContents.send('taskbard:update', stateForWindow());
}

function registerIpc() {
  ipcMain.handle('taskbard:state', () => stateForWindow());

  ipcMain.handle('taskbard:set-setting', (_e, key, value) => {
    const s = store.data.settings;
    if (!['paused', 'sound', 'toasts', 'monkey', 'typingSound', 'typingVolume', 'startWithWindows'].includes(key)) return stateForWindow();
    s[key] = key === 'typingVolume' ? Math.max(0, Math.min(1, Number(value) || 0)) : !!value;
    if ((key === 'typingSound' || key === 'typingVolume') && overlays) overlays.setSound(s.typingSound, s.typingVolume);
    if (key === 'paused' && overlays) overlays.setPaused(s.paused);
    if (key === 'monkey') setMonkey(s.monkey);
    if (key === 'startWithWindows') app.setLoginItemSettings({ openAtLogin: s.startWithWindows });
    store.dirty = true;
    store.save();
    updateTooltip();
    return stateForWindow();
  });

  ipcMain.handle('taskbard:export', async () => {
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: 'Export your Taskbard stats',
      defaultPath: path.join(app.getPath('documents'), `taskbard-stats-${today()}.json`),
      filters: [{ name: 'JSON', extensions: ['json'] }],
    });
    if (canceled || !filePath) return { ok: false };
    const d = store.data;
    const out = {
      exported: new Date().toISOString(),
      note: 'Counts only. Taskbard never records which keys you press.',
      edition: d.edition, totals: d.totals, edition_totals: d.edition_totals,
      days: d.days, unlocked: d.unlocked, editions: d.editions,
    };
    fs.writeFileSync(filePath, JSON.stringify(out, null, 2));
    return { ok: true, path: filePath };
  });

  ipcMain.handle('taskbard:reset', async () => {
    const { response } = await dialog.showMessageBox(win, {
      type: 'warning',
      buttons: ['Keep my stats', 'Erase everything'],
      defaultId: 0,
      cancelId: 0,
      title: 'Erase all Taskbard stats?',
      message: 'Erase all Taskbard stats?',
      detail: 'This clears every count, day and book on your shelf. Your settings stay. This cannot be undone.',
    });
    if (response !== 1) return null;
    const settings = store.data.settings;
    store.data = { ...freshSave(), settings };
    store.dirty = true;
    store.save();
    updateTooltip();
    return stateForWindow();
  });

  ipcMain.handle('taskbard:rewrite', async () => {
    const d = store.data;
    if (Object.keys(d.unlocked).length < milestones.length) return null;
    const { response } = await dialog.showMessageBox(win, {
      type: 'question',
      buttons: ['Not yet', 'Rewrite the Library'],
      defaultId: 1,
      cancelId: 0,
      title: 'Rewrite the Library?',
      message: `Start Edition ${d.edition + 1}?`,
      detail: 'Every book goes back on the shelf to be matched again. Your lifetime totals and daily history stay, and this Edition earns a badge.',
    });
    if (response !== 1) return null;
    d.editions = d.editions || [];
    d.editions.push({ edition: d.edition, completed: new Date().toISOString(), words: d.edition_totals.words, letters: d.edition_totals.letters });
    d.edition += 1;
    d.edition_totals = { letters: 0, words: 0 };
    d.unlocked = {};
    store.dirty = true;
    store.save();
    updateTooltip();
    queueToast({ title: `Edition ${d.edition} begins!`, body: 'The library is yours to write again. Keep going!', lines: ['The library is yours to write again.', 'Keep going!'] });
    return stateForWindow();
  });
}


function buildMenu() {
  const s = store.data.settings;
  const d = todayTotals();
  const t = store.data.totals;
  const next = nextMilestone(milestones, store.data.edition_totals, store.data.unlocked);
  const shelf = Object.keys(store.data.unlocked).length;
  return Menu.buildFromTemplate([
    { label: 'Open Taskbard', click: openWindow },
    { type: 'separator' },
    { label: `Today: ${fmt(d.w)} words, ${fmt(d.l)} letters`, enabled: false },
    { label: `Lifetime: ${fmt(t.words)} words, ${fmt(t.letters)} letters`, enabled: false },
    { label: `Shelf: ${shelf} of ${milestones.length} books`, enabled: false },
    { label: next ? `Next: ${next.title} (${Math.floor(next.progress * 100)}%)` : 'Every book matched!', enabled: false },
    { type: 'separator' },
    { label: 'Pause counting', type: 'checkbox', checked: s.paused, accelerator: PAUSE_HOTKEY, click: togglePause },
    { label: 'Typewriter monkey', type: 'checkbox', checked: s.monkey !== false, click: () => { setMonkey(s.monkey === false); store.dirty = true; store.save(); pushState(); } },
    {
      label: 'Typewriter sounds', type: 'checkbox', checked: !!s.typingSound, enabled: s.monkey !== false,
      click: () => { s.typingSound = !s.typingSound; overlays.setSound(s.typingSound, s.typingVolume); store.dirty = true; store.save(); pushState(); },
    },
    { label: 'Toast sound', type: 'checkbox', checked: s.sound, click: () => { s.sound = !s.sound; store.dirty = true; store.save(); pushState(); } },
    {
      label: 'Start with Windows', type: 'checkbox', checked: s.startWithWindows,
      click: () => {
        s.startWithWindows = !s.startWithWindows;
        app.setLoginItemSettings({ openAtLogin: s.startWithWindows });
        store.dirty = true; store.save();
      },
    },
    { type: 'separator' },
    { label: 'Quit Taskbard', click: () => app.quit() },
  ]);
}

// --demo: pretend to type fast so the first few toasts show up within seconds.
function runDemo() {
  let n = 0;
  const timer = setInterval(() => {
    store.add(4 * 60, 60); // 60 words a tick
    changed = true;
    if (++n >= 40) clearInterval(timer);
  }, 1000);
}
