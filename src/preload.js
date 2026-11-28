'use strict';
// The only bridge between Taskbard's windows and the app. Windows get these
// few named actions and nothing else (no Node, no files, no network).
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('taskbard', {
  // main window
  getState: () => ipcRenderer.invoke('taskbard:state'),
  setSetting: (key, value) => ipcRenderer.invoke('taskbard:set-setting', key, value),
  exportStats: () => ipcRenderer.invoke('taskbard:export'),
  resetAll: () => ipcRenderer.invoke('taskbard:reset'),
  rewriteLibrary: () => ipcRenderer.invoke('taskbard:rewrite'),
  onUpdate: (cb) => ipcRenderer.on('taskbard:update', (_e, state) => cb(state)),
  // typewriter monkey (receives only "type", "space", "enter" or "success", never keys)
  onMonkeyEvent: (cb) => ipcRenderer.on('monkey:event', (_e, kind) => cb(kind)),
  onMonkeyState: (cb) => ipcRenderer.on('monkey:state', (_e, s) => cb(s)),
  monkeyClick: () => ipcRenderer.send('taskbard:monkey-click'),
  monkeyHover: (over) => ipcRenderer.send('taskbard:monkey-hover', !!over),
  // Taskbard toasts
  onToastShow: (cb) => ipcRenderer.on('toast:show', (_e, t) => cb(t)),
  onToastHide: (cb) => ipcRenderer.on('toast:hide', () => cb()),
  toastClick: () => ipcRenderer.send('taskbard:toast-click'),
});
