'use strict';
// Taskbard trailer. Everything on screen is a pure function of time: seek(t) draws frame t.
// trailer/render.js steps t at 30 fps, captures each frame, and renders the key sounds with
// the app's own synthesized typewriter sound (renderer/typewriter-sound.js).

const DUR = 49;
const $ = (id) => document.getElementById(id);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, u) => a + (b - a) * u;
const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const span = (t, a, b) => clamp((t - a) / (b - a));

function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}

// ---------------- what gets typed ----------------

const TODO = 'Saturday to-do\n\n[ ] email Sam the launch notes\n[ ] finish chapter 3 draft\n[ ] budget sheet for Q1\n[ ] groceries: eggs, coffee, bananas\n[ ] call Mom back';
const SUBJECT = 'Launch notes';
const MAIL = 'Hi Sam,\n\nThe build is done and the store page goes live tonight. Notes are attached. Thank you for testing everything twice!\n\nTalk soon';
const CELLS = [[1, 1, 'Q1 budget'], [2, 1, 'Rent'], [2, 2, '1,450'], [3, 1, 'Groceries'], [3, 2, '380'], [4, 1, 'Coffee'], [4, 2, '62'], [5, 1, 'Books'], [5, 2, '45'], [6, 1, 'Total'], [6, 2, '1,937']];
const SHEET_STREAM = CELLS.map((c) => c[2] + '\t').join('');
const CHAPTER = 'Chapter 3\n\nThe rain had not stopped for three days, and the lighthouse keeper had run out of excuses. He climbed the stairs one more time, counting each step out loud, as if the numbers alone could keep the dark away.';

const SEGMENTS = [
  { id: 'notes', text: TODO, a: 7.0, b: 13.4 },
  { id: 'subject', text: SUBJECT, a: 17.2, b: 17.9 },
  { id: 'mail', text: MAIL, a: 18.0, b: 21.6 },
  { id: 'sheet', text: SHEET_STREAM, a: 22.0, b: 25.2 },
  { id: 'write', text: CHAPTER, a: 25.6, b: 29.8 },
];

// every keystroke, with a little human timing jitter
const KEYS = [];
for (const [si, s] of SEGMENTS.entries()) {
  const r = rng(77 + si);
  const n = s.text.length;
  const step = (s.b - s.a) / n;
  for (let i = 0; i < n; i++) {
    const t = s.a + i * step + (r() - 0.5) * step * 0.5;
    KEYS.push({ t, ch: s.text[i], seg: s.id, i });
  }
}
KEYS.sort((x, y) => x.t - y.t);

function typedCount(seg, t) {
  let n = 0;
  for (const k of KEYS) { if (k.seg === seg && k.t <= t) n++; }
  return n;
}

// ---------------- clock and daylight ----------------

const TOD = [[0, 537], [14, 546], [17, 560], [30, 1125], [33, 1210], [39.5, 1420], [44, 1432], [DUR, 1434]];
function timeOfDay(t) {
  for (let i = 0; i < TOD.length - 1; i++) {
    const [t0, m0] = TOD[i], [t1, m1] = TOD[i + 1];
    if (t <= t1) {
      let u = span(t, t0, t1);
      if (t0 === 17) u = Math.pow(u, 2.2); // the day speeds up
      return lerp(m0, m1, u);
    }
  }
  return TOD[TOD.length - 1][1];
}
function clockText(min) {
  const h24 = Math.floor(min / 60) % 24, m = Math.floor(min % 60);
  const h = ((h24 + 11) % 12) + 1;
  return `${h}:${String(m).padStart(2, '0')} ${h24 < 12 ? 'AM' : 'PM'}`;
}
function daylight(min) {
  const dawn = 1 - span(min, 540, 600);            // a little warm before 10 AM
  const dusk = span(min, 990, 1110) * (1 - span(min, 1170, 1260)); // 4:30 PM to 9 PM glow
  const night = span(min, 1110, 1290);             // 6:30 PM to 9:30 PM gets dark
  return { dawn: dawn * 0.6, dusk, night };
}
function mix(c1, c2, u) {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const a = p(c1), b = p(c2);
  return '#' + a.map((v, i) => Math.round(lerp(v, b[i], u)).toString(16).padStart(2, '0')).join('');
}

// ---------------- camera ----------------

const CAM = [
  [0, 2.7, 1850, 962], [3.8, 2.5, 1846, 956], [5.9, 2.4, 1846, 952], [7.6, 1.12, 1350, 620], [13.6, 1.08, 1320, 600],
  [14.4, 1.45, 1540, 880], [16.3, 1.45, 1540, 880], [17.4, 1.04, 960, 540], [29.6, 1.1, 960, 560],
  [30.4, 1.45, 1540, 880], [32.4, 1.45, 1540, 880], [33.4, 1.02, 960, 520], [39.2, 1.06, 960, 520],
  [40.0, 2.5, 1846, 956], [45, 2.8, 1850, 964], [DUR, 2.8, 1850, 964],
];
function camera(t) {
  let k = CAM[CAM.length - 1];
  for (let i = 0; i < CAM.length - 1; i++) {
    const a = CAM[i], b = CAM[i + 1];
    if (t <= b[0]) { const u = ease(span(t, a[0], b[0])); k = [t, lerp(a[1], b[1], u), lerp(a[2], b[2], u), lerp(a[3], b[3], u)]; break; }
  }
  const s = k[1];
  const cx = clamp(k[2], 960 / s, 1920 - 960 / s), cy = clamp(k[3], 540 / s, 1080 - 540 / s);
  $('camera').style.transform = `translate(${960 - cx * s}px, ${540 - cy * s}px) scale(${s})`;
}

// ---------------- the monkey ----------------

const BLINKS = [6.4, 9.5, 20.4, 27.1, 34.2, 36.8, 38.6];
function monkeyFrame(t) {
  if (t < 4.3) return Math.floor(t / 1.6) % 3 === 2 ? 'doze' : 'sleep';
  if (t < 4.45) return 'blink';
  if (t < 5.8) return 'space';                 // happy closed eyes after being petted
  for (const c of [14.0, 30.0]) {              // a book unlocked
    if (t >= c && t < c + 0.7) return 'cheer';
    if (t >= c + 0.7 && t < c + 1.9) return 'page';
    if (t >= c + 1.9 && t < c + 2.4) return 'cheer';
  }
  if (t >= 39.8) {                             // late night: pet, then he falls asleep
    if (t < 41.0) return 'space';
    if (t < 41.8) return 'idle';
    if (t < 41.95) return 'blink';
    if (t < 42.9) return 'doze';
    return 'sleep';
  }
  let last = null;
  for (const k of KEYS) { if (k.t <= t) last = k; else break; }
  if (last && t - last.t < 0.12) {
    if (last.ch === ' ' || last.ch === '\t') return 'space';
    if (last.ch === '\n') return t - last.t < 0.06 ? 'enter1' : 'enter2';
    return last.i % 2 ? 'typeL' : 'typeR';
  }
  for (const b of BLINKS) if (t >= b && t < b + 0.15) return 'blink';
  return 'idle';
}

// ---------------- hearts ----------------

const HEART_ROWS = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
function heartSvg() {
  let r = '';
  HEART_ROWS.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'X') r += `<rect x="${x}" y="${y}" width="1" height="1"/>`; }));
  return `<svg viewBox="0 0 7 6" width="28" height="24" shape-rendering="crispEdges" fill="#e2445c">${r}<rect x="1" y="1" width="1" height="1" fill="#ffd6dc"/></svg>`;
}
const PETS = [4.33, 39.83];
const HEARTS = [];
for (const p of PETS) for (let i = 0; i < 3; i++) HEARTS.push({ t0: p + i * 0.16, dx: [-6, 18, 4][i], dy: [0, 8, -4][i] });
function hearts(t) {
  const box = $('hearts');
  if (!box.children.length) HEARTS.forEach(() => { const h = document.createElement('span'); h.className = 'heart'; h.innerHTML = heartSvg(); box.appendChild(h); });
  HEARTS.forEach((h, i) => {
    const el = box.children[i];
    const u = (t - h.t0) / 1.5;
    if (u < 0 || u > 1) { el.style.opacity = 0; return; }
    const y = 916 + h.dy - 52 * (1 - Math.pow(1 - u, 2));
    el.style.left = `${1838 + h.dx}px`;
    el.style.top = `${y}px`;
    el.style.opacity = u < 0.12 ? u / 0.12 : 1 - span(u, 0.55, 1);
    el.style.transform = `scale(${u < 0.12 ? 0.6 + u * 3.3 : 1})`;
  });
}

// ---------------- cursor ----------------

let TRAY = { x: 1700, y: 1044 };
const PATH = [
  [2.0, 1640, 780, 0], [2.4, 1640, 780, 1], [4.2, 1852, 956, 1], [5.4, 1700, 880, 1], [6.0, 1700, 880, 0],
  [32.0, 1480, 820, 0], [32.3, 1480, 820, 1], [32.85, 0, 0, 1, 'tray'], [33.6, 1380, 700, 1], [34.0, 1380, 700, 0],
  [38.8, 1500, 800, 0], [39.1, 1500, 800, 1], [39.75, 1852, 956, 1], [41.4, 1852, 956, 1], [41.9, 1852, 956, 0],
];
const CLICKS = [4.3, 32.9, 33.05, 39.8];
function cursor(t) {
  const pts = PATH.map((p) => (p[4] === 'tray' ? [p[0], TRAY.x, TRAY.y, p[3]] : p));
  let x = pts[0][1], y = pts[0][2], o = 0;
  if (t >= pts[0][0] && t <= pts[pts.length - 1][0]) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      if (t >= a[0] && t <= b[0]) { const u = ease(span(t, a[0], b[0])); x = lerp(a[1], b[1], u); y = lerp(a[2], b[2], u); o = lerp(a[3], b[3], span(t, a[0], b[0])); break; }
    }
  }
  const c = $('cursor');
  c.style.opacity = o;
  c.style.transform = `translate(${x - 6}px, ${y - 4}px)`;
  const ring = $('click-ring');
  const ck = CLICKS.find((k) => t >= k && t < k + 0.4);
  if (ck !== undefined) {
    const u = (t - ck) / 0.4;
    ring.style.opacity = 1 - u;
    ring.style.transform = `translate(${x - 20}px, ${y - 20}px) scale(${0.4 + u * 1.2})`;
  } else ring.style.opacity = 0;
}

// ---------------- windows ----------------

const WINDOWS = { notes: [6.2, 16.9], mail: [16.8, 22.0], sheet: [21.8, 25.6], write: [25.4, 32.9], taskbard: [33.15, 39.4] };
function windows(t, dim) {
  for (const [id, [a, b]] of Object.entries(WINDOWS)) {
    const el = $(`w-${id}`);
    const inU = span(t, a, a + 0.35), outU = span(t, b - 0.3, b);
    const o = inU * (1 - outU);
    el.style.opacity = o;
    el.style.display = o <= 0 ? 'none' : 'block';
    el.style.transform = `scale(${lerp(0.94, 1, ease(inU))}) translateY(${lerp(18, 0, ease(inU))}px)`;
    el.style.filter = `brightness(${1 - dim * 0.14})`;
    const tb = $(`tb-${id}`);
    if (tb) { tb.classList.toggle('open', o > 0); tb.classList.toggle('active', o > 0.5); }
  }
}

function withCaret(el, text, showCaret) {
  el.textContent = text;
  if (showCaret) { const c = document.createElement('span'); c.className = 'caret'; el.appendChild(c); }
}

const GRID_COLS = 6, GRID_ROWS = 12;
function sheet(t) {
  const grid = $('sheet-grid');
  if (!grid.children.length) {
    for (let r = 0; r <= GRID_ROWS; r++) for (let c = 0; c < GRID_COLS; c++) {
      const d = document.createElement('div');
      if (r === 0) { d.className = 'hd'; d.textContent = c ? 'ABCDE'[c - 1] : ''; }
      else if (c === 0) { d.className = 'hd'; d.textContent = String(r); }
      grid.appendChild(d);
    }
  }
  let n = typedCount('sheet', t);
  let active = null, formula = '';
  CELLS.forEach(([r, c, text]) => {
    const cell = grid.children[r * GRID_COLS + c];
    const take = Math.min(text.length, n);
    n -= take;
    const done = n > 0 ? (n--, true) : false; // the tab after the text
    cell.textContent = text.slice(0, take);
    cell.classList.toggle('num', c === 2);
    if (take > 0 && !done && !active) { active = cell; formula = text.slice(0, take); }
    if (take === 0 && !active && t >= 22.0) { active = cell; }
  });
  [...grid.children].forEach((d) => d.classList.remove('active'));
  if (active) active.classList.add('active');
  $('sheet-formula').textContent = formula;
}

// ---------------- toasts and the Taskbard window ----------------

const TOASTS = [
  { a: 14.0, b: 17.6, title: "You've typed as many words as Abraham Lincoln's Gettysburg Address!", l1: '1,152 letters / 268 words', l2: 'Your keyboard deserves a laurel wreath. Keep going!', foot: 'Speeches and Short Works · 1 of 164 books on your shelf' },
  { a: 30.0, b: 33.4, title: "You've typed as many words as Homer's Odyssey!", l1: '526,017 letters / 129,019 words', l2: 'Shelf space secured. Keep going!', foot: 'Epics and Myth · 115 of 164 books on your shelf' },
];
function toast(t) {
  const el = $('toast');
  const T = TOASTS.find((x) => t >= x.a && t < x.b);
  if (!T) { el.style.opacity = 0; return; }
  $('t-title').textContent = T.title; $('t-line1').textContent = T.l1; $('t-line2').textContent = T.l2; $('t-foot').textContent = T.foot;
  const inU = ease(span(t, T.a, T.a + 0.4)), outU = span(t, T.b - 0.35, T.b);
  const h = el.offsetHeight || 190;
  el.style.left = `${1792 - 590 + (1 - inU) * 140}px`;
  el.style.top = `${1008 - h - 14}px`;
  el.style.opacity = inU * (1 - outU);
}

const SHOTS = [['overview', 33.15, 35.0], ['shelves', 35.0, 36.6], ['calendar', 36.6, 38.0], ['stats', 38.0, 39.6]];
function shots(t) {
  SHOTS.forEach(([id, a, b]) => {
    const o = span(t, a, a + 0.25) * (1 - span(t, b, b + 0.25));
    $(`shot-${id}`).style.opacity = id === 'overview' ? (t < b ? 1 : 1 - span(t, b, b + 0.25)) : o;
  });
}

// ---------------- frame ----------------

function seek(t) {
  camera(t);
  const min = timeOfDay(t);
  const d = daylight(min);
  $('clock-time').textContent = clockText(min);
  // wallpaper: a soft bloom that moves from morning blue to dusk to night
  const top = mix(mix('#5d8ff0', '#e58a5a', d.dusk * 0.85), '#070c22', d.night);
  const mid = mix(mix('#a9c6ff', '#f2b27a', d.dusk * 0.8), '#14214a', d.night);
  const glow = mix(mix('#fff1d6', '#ffcf8a', d.dusk), '#2a3a78', d.night);
  $('wallpaper').style.background =
    `radial-gradient(ellipse 70% 60% at 62% 58%, ${glow} 0%, transparent 60%),` +
    `radial-gradient(ellipse 90% 80% at 30% 30%, ${mid} 0%, transparent 70%), linear-gradient(160deg, ${top}, ${mid})`;
  $('sky-tint').style.background = `rgba(255, 196, 140, ${d.dawn * 0.18})`;
  $('night-light').style.background = `rgba(255, 196, 150, ${d.night * 0.16 + d.dusk * 0.06})`;

  // typed text
  withCaret($('notes-text'), TODO.slice(0, typedCount('notes', t)), t > 6.6 && t < 16.9);
  withCaret($('mail-subject'), SUBJECT.slice(0, typedCount('subject', t)), t > 17.0 && t < 17.95);
  withCaret($('mail-body'), MAIL.slice(0, typedCount('mail', t)), t >= 17.95 && t < 22);
  sheet(t);
  withCaret($('write-text'), CHAPTER.slice(0, typedCount('write', t)), t > 25.5 && t < 33);

  windows(t, d.night);
  shots(t);
  toast(t);
  const f = monkeyFrame(t);
  for (const img of $('monkey-box').children) img.style.display = img.dataset.f === f ? 'block' : 'none';
  hearts(t);
  cursor(t);

  // opening fade in, closing fade to the end card
  $('fade').style.opacity = t < 1 ? 1 - span(t, 0, 1) : span(t, 44.2, 45.4); // stays black under the end card
  $('endcard').style.opacity = span(t, 45.4, 46.6);
  $('vignette').style.opacity = 1 - span(t, 45.2, 45.6);
}

// ---------------- audio: the app's typewriter sound, rendered offline ----------------

async function renderAudio() {
  const SR = 48000;
  const off = new OfflineAudioContext(1, SR * DUR, SR);
  window.AudioContext = function () { return off; }; // typewriter-sound.js creates its context lazily
  TypewriterSound.setVolume(0.6);
  let last = -1;
  const used = new Set();
  const events = KEYS.map((k) => ({ t: k.t, kind: k.ch === ' ' || k.ch === '\t' || k.ch === '\n' ? 'space' : 'type' }))
    .concat(CLICKS.map((c) => ({ t: c, kind: 'type', click: true })))
    .sort((a, b) => a.t - b.t);
  for (const e of events) {
    if (e.t - last < 0.03) continue; // very fast bursts would just buzz
    const q = Math.round((e.t * SR) / 128) * 128 / SR;
    if (used.has(q)) continue;
    used.add(q);
    last = e.t;
    if (q === 0) { TypewriterSound.play(e.kind); continue; }
    off.suspend(q).then(() => {
      TypewriterSound.setVolume(e.click ? 0.3 : lerp(0.55, 0.42, span(e.t, 17, 30)));
      TypewriterSound.play(e.kind);
      off.resume();
    });
  }
  // make sure the context exists even if the first event was skipped
  TypewriterSound.play('type');
  const buf = await off.startRendering();
  const data = buf.getChannelData(0), n = data.length;
  const ab = new ArrayBuffer(44 + n * 2), v = new DataView(ab);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, clamp(data[i], -1, 1) * 32767, true);
  let bin = '';
  const bytes = new Uint8Array(ab);
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

// measure the tray icon once, with the camera at rest
const FRAMES = ['idle', 'blink', 'ear', 'typeL', 'typeR', 'space', 'enter1', 'enter2', 'cheer', 'page', 'doze', 'sleep'];
function buildMonkey() {
  const box = $('monkey-box');
  box.replaceChildren();
  for (const f of FRAMES) {
    const img = document.createElement('img');
    img.src = `../renderer/monkey/${f}.png`;
    img.dataset.f = f;
    img.className = 'mk';
    box.appendChild(img);
  }
  return Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
}
window.addEventListener('load', async () => {
  await buildMonkey();
  $('camera').style.transform = 'none';
  const r = $('tray-taskbard').getBoundingClientRect();
  TRAY = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  seek(0);
  window.__ready = true;
});
window.seek = seek;
window.renderAudio = renderAudio;
window.DUR = DUR;
