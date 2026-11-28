'use strict';
// Taskbard's own toast, shown to the left of the typewriter monkey.
const box = document.getElementById('toast');
const $ = (id) => document.getElementById(id);
// The standard Windows notification sound, played from the user's own Windows folder (not bundled).
const DING = 'file:///C:/Windows/Media/Windows%20Notify%20System%20Generic.wav';

window.taskbard.onToastShow((t) => {
  $('t-title').textContent = t.title;
  $('t-line1').textContent = t.lines[0] || '';
  $('t-line2').textContent = t.lines[1] || '';
  $('t-foot').textContent = t.footer || '';
  box.classList.remove('in');
  // a short timeout (not requestAnimationFrame) so the slide-in also starts while the window is still appearing
  setTimeout(() => box.classList.add('in'), 40);
  if (t.sound) { const a = new Audio(DING); a.volume = 0.6; a.play().catch(() => {}); }
});
window.taskbard.onToastHide(() => box.classList.remove('in'));
box.addEventListener('click', () => window.taskbard.toastClick());
