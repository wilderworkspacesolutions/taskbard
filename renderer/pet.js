'use strict';
// Petting the monkey: a little pixel heart floats up from his head.
// Shared by the taskbar monkey and the monkey in the Taskbard window.

const PetHeart = (() => {
  // 7 x 6 pixel heart, drawn as SVG rects so it stays crisp at any size
  const ROWS = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  function svg() {
    let rects = '';
    ROWS.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === 'X') rects += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }));
    // highlight pixel
    rects += '<rect x="1" y="1" width="1" height="1" fill="#ffd6dc"/>';
    return `<svg viewBox="0 0 7 6" width="14" height="12" shape-rendering="crispEdges" fill="#e2445c">${rects}</svg>`;
  }

  // spawn one or two hearts inside `host` (position: relative), near (x, y) in px
  function burst(host, x, y) {
    const count = Math.random() < 0.5 ? 1 : 2;
    for (let i = 0; i < count; i++) {
      const h = document.createElement('span');
      h.className = 'pet-heart';
      h.innerHTML = svg();
      h.style.left = `${x + (i ? 10 : -4) + Math.round(Math.random() * 6)}px`;
      h.style.top = `${y + (i ? 6 : 0)}px`;
      h.style.animationDelay = `${i * 140}ms`;
      host.appendChild(h);
      setTimeout(() => h.remove(), 1600 + i * 140);
    }
  }

  return { burst };
})();
