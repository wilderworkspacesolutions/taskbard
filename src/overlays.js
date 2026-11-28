'use strict';
// The typewriter monkey (a tiny always-on-top window perched on the taskbar,
// just above the clock) and Taskbard's own toasts, which slide in to the left
// of the monkey. Windows does not let apps move its own toasts, so while the
// monkey is on we draw ours; with the monkey off, main.js uses Windows toasts.

const path = require('path');
const { BrowserWindow, screen, ipcMain } = require('electron');

const MONKEY_W = 60;
const MONKEY_H = 80; // extra room above his head for petting hearts
const TOAST_W = 392;
const TOAST_H = 150;
const GAP = 6;

function createOverlays({ root, preload, onOpenWindow }) {
  let monkey = null;
  let toast = null;
  let toastTimer = null;
  let hideTimer = null;
  let paused = false;
  let sound = { on: false, volume: 0.35 };

  const baseWebPrefs = { preload, contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false, backgroundThrottling: false };

  function overlayWindow(width, height) {
    const w = new BrowserWindow({
      width, height,
      show: false,
      frame: false,
      transparent: true,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      focusable: false,
      alwaysOnTop: true,
      hasShadow: false,
      webPreferences: baseWebPrefs,
    });
    w.setAlwaysOnTop(true, 'pop-up-menu');
    w.webContents.on('will-navigate', (e) => e.preventDefault());
    w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    return w;
  }

  // Bottom-right of the work area = on top of the taskbar's top edge, at the far right.
  function anchor() {
    const wa = screen.getPrimaryDisplay().workArea;
    const monkeyX = wa.x + wa.width - MONKEY_W - GAP;
    const bottom = wa.y + wa.height;
    return {
      monkey: { x: monkeyX, y: bottom - MONKEY_H, width: MONKEY_W, height: MONKEY_H },
      toast: { x: monkeyX - TOAST_W - GAP, y: bottom - TOAST_H - GAP, width: TOAST_W, height: TOAST_H },
    };
  }

  function place() {
    const a = anchor();
    if (monkey && !monkey.isDestroyed()) monkey.setBounds(a.monkey);
    if (toast && !toast.isDestroyed()) toast.setBounds(a.toast);
  }

  function showMonkey() {
    if (monkey && !monkey.isDestroyed()) { monkey.showInactive(); return; }
    monkey = overlayWindow(MONKEY_W, MONKEY_H);
    monkey.setBounds(anchor().monkey);
    monkey.setIgnoreMouseEvents(true, { forward: true });
    monkey.loadFile(path.join(root, 'renderer', 'monkey.html'));
    if (process.env.TASKBARD_DEBUG) {
      monkey.webContents.on('did-finish-load', () => console.log('[dbg] monkey loaded', JSON.stringify(monkey.getBounds())));
      monkey.webContents.on('did-fail-load', (_e, c, d) => console.log('[dbg] monkey fail', c, d));
      monkey.webContents.on('console-message', (_e, l, m) => console.log('[dbg] monkey console', m));
      setTimeout(() => console.log('[dbg] visible', monkey && monkey.isVisible(), JSON.stringify(monkey && monkey.getBounds())), 4000);
    }
    monkey.once('ready-to-show', () => {
      monkey.showInactive();
      send('monkey:state', { paused, sound });
    });
    monkey.on('closed', () => { monkey = null; });
  }

  function hideMonkey() {
    if (monkey && !monkey.isDestroyed()) monkey.destroy();
    monkey = null;
    if (toast && !toast.isDestroyed()) toast.destroy();
    toast = null;
  }

  function send(channel, payload) {
    if (monkey && !monkey.isDestroyed()) monkey.webContents.send(channel, payload);
  }

  // kind: 'type' | 'space' | 'enter' | 'success'
  function monkeyEvent(kind) { send('monkey:event', kind); }

  function setPaused(p) {
    paused = !!p;
    send('monkey:state', { paused, sound });
  }

  function setSound(on, volume) {
    sound = { on: !!on, volume: typeof volume === 'number' ? volume : sound.volume };
    send('monkey:state', { paused, sound });
  }

  function ensureToast() {
    if (toast && !toast.isDestroyed()) return Promise.resolve(toast);
    toast = overlayWindow(TOAST_W, TOAST_H);
    toast.setBounds(anchor().toast);
    toast.on('closed', () => { toast = null; });
    return toast.loadFile(path.join(root, 'renderer', 'toast.html')).then(() => toast);
  }

  // t: { title, lines, footer }, shown for about 6.5 seconds
  async function showToast(t, sound) {
    const w = await ensureToast();
    place();
    w.webContents.send('toast:show', { title: t.title, lines: t.lines || [t.body], footer: t.footer || '', sound: !!sound });
    w.showInactive();
    // cancel any pending slide-out or hide from the previous toast, or it would hide this one
    clearTimeout(toastTimer);
    clearTimeout(hideTimer);
    toastTimer = setTimeout(() => {
      if (!w.isDestroyed()) w.webContents.send('toast:hide');
      hideTimer = setTimeout(() => { if (!w.isDestroyed()) w.hide(); }, 400);
    }, 6500);
  }

  ipcMain.on('taskbard:monkey-click', () => onOpenWindow());
  ipcMain.on('taskbard:monkey-hover', (_e, over) => {
    if (monkey && !monkey.isDestroyed()) monkey.setIgnoreMouseEvents(!over, { forward: true });
  });
  ipcMain.on('taskbard:toast-click', () => {
    if (toast && !toast.isDestroyed()) toast.hide();
    onOpenWindow();
  });
  screen.on('display-metrics-changed', place);
  screen.on('display-added', place);
  screen.on('display-removed', place);

  return {
    showMonkey, hideMonkey, monkeyEvent, setPaused, setSound, showToast,
    isMonkeyShown: () => !!(monkey && !monkey.isDestroyed()),
  };
}

module.exports = { createOverlays };
