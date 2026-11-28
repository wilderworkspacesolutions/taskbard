'use strict';
// The typewriter monkey. Gets only "type", "space", "enter" or "success"
// from the app (never which key), plus whether counting is paused.

const FRAMES = ['idle', 'blink', 'ear', 'typeL', 'typeR', 'space', 'enter1', 'enter2', 'cheer', 'page', 'doze', 'sleep'];
const DOZE_AFTER = 2 * 60 * 1000;  // no typing for 2 minutes: head droops
const SLEEP_AFTER = 5 * 60 * 1000; // 5 minutes: fast asleep

const img = document.getElementById('monkey');
const cache = {};
for (const f of FRAMES) { cache[f] = new Image(); cache[f].src = `monkey/${f}.png`; }

let current = 'idle';
let busyUntil = 0;        // a one-shot pose (enter, success) is playing until this time
let restTimer = null;
let lastInput = Date.now();
let paused = false;
let paw = false;
let soundOn = false;

function show(frame) {
  if (current === frame) return;
  current = frame;
  img.src = cache[frame].src;
}

function resting() {
  if (paused) return 'sleep';
  const quiet = Date.now() - lastInput;
  if (quiet > SLEEP_AFTER) return 'sleep';
  if (quiet > DOZE_AFTER) return 'doze';
  return 'idle';
}

function settle(after) {
  clearTimeout(restTimer);
  restTimer = setTimeout(() => { if (Date.now() >= busyUntil) show(resting()); }, after);
}

// play a list of [frame, ms] once, then rest
function play(steps) {
  clearTimeout(restTimer);
  let t = 0;
  for (const [frame, ms] of steps) {
    setTimeout(() => show(frame), t);
    t += ms;
  }
  busyUntil = Date.now() + t;
  settle(t);
}

function onEvent(kind) {
  if (paused) return;
  if (soundOn && kind !== 'success') TypewriterSound.play(kind);
  lastInput = Date.now();
  if (kind === 'success') { play([['cheer', 700], ['page', 1400], ['cheer', 600], ['idle', 10]]); return; }
  if (Date.now() < busyUntil && current !== 'typeL' && current !== 'typeR') return; // let one-shots finish
  if (kind === 'enter') { play([['enter1', 140], ['enter2', 220]]); return; }
  if (kind === 'space') { busyUntil = 0; show('space'); settle(450); return; }
  paw = !paw;
  busyUntil = 0;
  show(paw ? 'typeL' : 'typeR');
  settle(450);
}

// calm idle: a rare blink or ear twitch
function idleLife() {
  setTimeout(() => {
    if (current === 'idle' && Date.now() >= busyUntil && Date.now() - lastInput > 1500) {
      play(Math.random() < 0.7 ? [['blink', 160]] : [['ear', 260]]);
    }
    if (current === 'idle' || current === 'doze') show(resting());
    idleLife();
  }, 4000 + Math.random() * 6000);
}

window.taskbard.onMonkeyEvent(onEvent);
window.taskbard.onMonkeyState((s) => {
  paused = !!s.paused;
  if (s.sound) { soundOn = !!s.sound.on; TypewriterSound.setVolume(s.sound.volume); }
  show(resting());
});
// click to pet him (a happy face and a heart); double-click opens Taskbard
function pet() {
  lastInput = Date.now();
  play([['blink', 110], ['space', 900], ['idle', 10]]);
  const r = img.getBoundingClientRect();
  PetHeart.burst(document.getElementById('stage'), r.left + r.width / 2 - 6, r.top - 6);
}
img.addEventListener('click', pet);
img.addEventListener('dblclick', () => window.taskbard.monkeyClick());
// only the monkey himself catches the mouse; the empty space around him is click-through
img.addEventListener('mouseenter', () => window.taskbard.monkeyHover(true));
img.addEventListener('mouseleave', () => window.taskbard.monkeyHover(false));
setInterval(() => { if (Date.now() >= busyUntil && current !== 'typeL' && current !== 'typeR' && current !== 'space') show(resting()); }, 15000);
idleLife();
