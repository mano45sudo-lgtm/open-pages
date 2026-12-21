// The titles. The words are ordinary text; a canvas lies over them and dims some of it with square dots in the
// colour of the page. Every title is lit from the top left and falls into shade towards its last word: first a
// few dots, then more, until only a grid of ink is left. The dots dim the letters without erasing them, so each
// word keeps its shape and stays easy to read. Nothing moves; it is drawn once, and again when the size or theme changes.
// Usage: <h1 class="dotted">words<canvas></canvas></h1>, then window.drawTitles().
(() => {
  const LEAST = 0.25, COVER = 0.7; // the share of full ink at the darkest end, and how strongly a dot dims the rest
  let bayer = [[0]];
  for (let n = 1; n < 8; n *= 2) bayer = Array.from({ length: n * 2 }, (_, y) => Array.from({ length: n * 2 }, (_, x) => 4 * bayer[y % n][x % n] + [[0, 2], [3, 1]][+(y >= n)][+(x >= n)]));
  // How much full ink is left at a place across and down the title, both 0 to 1.
  const inkAt = (across, down) => 1.02 - (1.02 - LEAST) * Math.min(1, Math.max(0, (across * 0.75 + down * 0.45 - 0.3) / 0.7));

  function draw(canvas) {
    const dpr = Math.min(devicePixelRatio || 1, 3), { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const cell = Math.max(1, Math.round((parseFloat(getComputedStyle(canvas.parentNode).fontSize) / 30) * dpr)); // about 2px; whole device pixels keep the dots sharp
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = getComputedStyle(document.body).backgroundColor;
    ctx.globalAlpha = COVER;
    for (let y = 0; y < canvas.height; y += cell) for (let x = 0; x < canvas.width; x += cell) {
      if ((bayer[(y / cell) % 8][(x / cell) % 8] + 0.5) / 64 > inkAt(x / canvas.width, y / canvas.height)) ctx.fillRect(x, y, cell, cell);
    }
    canvas.parentNode.classList.add("ready");
  }

  const seen = new Set(), resized = new ResizeObserver((entries) => { for (const { target } of entries) draw(target); });
  window.drawTitles = () => {
    for (const c of seen) if (!c.isConnected) { resized.unobserve(c); seen.delete(c); }
    for (const c of document.querySelectorAll(".dotted canvas, .title canvas")) if (!seen.has(c)) { seen.add(c); resized.observe(c); }
  };
  new MutationObserver(() => seen.forEach(draw)).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  window.drawTitles();
})();
