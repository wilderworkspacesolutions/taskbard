'use strict';
// Renders the trailer: electron trailer/render.js [--frames=a,b,c] [--fps=30]
// Writes trailer/out/frames/f00000.png ... and trailer/out/keys.wav. Then encode with ffmpeg.
const path = require('path');
const fs = require('fs');
const { app, BrowserWindow } = require('electron');

const OUT = path.join(__dirname, 'out');
const FRAMES = path.join(OUT, 'frames');
const arg = (k) => (process.argv.find((a) => a.startsWith(`--${k}=`)) || '').split('=')[1];
const FPS = Number(arg('fps') || 30);
const only = arg('frames') ? arg('frames').split(',').map(Number) : null; // seconds, for test stills

app.disableHardwareAcceleration(); // deterministic software rendering for frame capture
app.commandLine.appendSwitch('force-device-scale-factor', '1'); // exact 1920 x 1080 frames
app.whenReady().then(async () => {
  fs.mkdirSync(FRAMES, { recursive: true });
  const win = new BrowserWindow({
    width: 1920, height: 1080, show: false, useContentSize: true,
    webPreferences: { offscreen: true, backgroundThrottling: false },
  });
  win.webContents.setFrameRate(60);
  await win.loadFile(path.join(__dirname, 'scene.html'));
  for (let i = 0; i < 100; i++) {
    if (await win.webContents.executeJavaScript('!!window.__ready')) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  const DUR = await win.webContents.executeJavaScript('window.DUR');
  const from = Number(arg('from') || 0); // re-render only frames from this second on
  const times = only || Array.from({ length: Math.round(DUR * FPS) }, (_, i) => i / FPS);
  const t0 = Date.now();
  const settle = async (t) => {
    await win.webContents.executeJavaScript(`seek(${t}); new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 45))))`);
    win.webContents.invalidate();
    await new Promise((r) => setTimeout(r, 25));
  };
  await settle(0); // warm-up: the very first capture is otherwise blank
  await win.webContents.capturePage();
  for (let i = 0; i < times.length; i++) {
    const t = times[i];
    if (!only && t < from) continue;
    await settle(t);
    const img = await win.webContents.capturePage({ x: 0, y: 0, width: 1920, height: 1080 });
    const name = only ? `still-${String(t).replace('.', '_')}.png` : `f${String(i).padStart(5, '0')}.png`;
    fs.writeFileSync(path.join(only ? OUT : FRAMES, name), img.toPNG());
    if (!only && i % 150 === 0) console.log(`frame ${i}/${times.length} (${Math.round((Date.now() - t0) / 1000)}s)`);
  }
  if (!only && !from) {
    const b64 = await win.webContents.executeJavaScript('renderAudio()');
    fs.writeFileSync(path.join(OUT, 'keys.wav'), Buffer.from(b64, 'base64'));
    console.log('audio written');
  }
  app.quit();
});
