// The "Top 10 this month" title. The words are ordinary text; this canvas lies over them and covers
// some of it with fine dots in the colour of the page, so that the last word dissolves.
// They form once, from the left, when they are first seen. After that nothing is drawn again.
// Usage: <h2 class="topten">words<canvas></canvas></h2>, then window.drawTitle().
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)"), FORM = 1500, LAST = 0.64; // where the last word starts, across the title
  let bayer = [[0]];
  for (let n = 1; n < 8; n *= 2) bayer = Array.from({ length: n * 2 }, (_, y) => Array.from({ length: n * 2 }, (_, x) => 4 * bayer[y % n][x % n] + [[0, 2], [3, 1]][+(y >= n)][+(x >= n)]));
  const small = document.createElement("canvas"), sctx = small.getContext("2d");
  let canvas, ctx, image, cell, visible = false, born = 0, frame = 0, last = 0;

  function fit() {
    if (!canvas?.isConnected) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), box = canvas.getBoundingClientRect();
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    if (!canvas.width || !canvas.height) return;
    cell = Math.max(1, Math.round(1.5 * dpr)); // whole device pixels keep the dots sharp
    small.width = Math.ceil(canvas.width / cell);
    small.height = Math.ceil(canvas.height / cell);
    image = sctx.createImageData(small.width, small.height);
    const ground = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).slice(0, 3).map(Number);
    for (let i = 0; i < image.data.length; i += 4) image.data.set(ground, i);
    draw(performance.now());
  }

  function draw(now) {
    if (!image) return;
    const { width: cols, height: rows } = small, age = born ? now - born : 0;
    const front = still.matches ? 9 : 1.6 * (1 - (1 - Math.min(1, age / FORM)) ** 3); // how far the words have formed
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const at = x / cols, threshold = (bayer[y % 8][x % 8] + 0.5) / 64;
      const ink = Math.min((front - at) / 0.4, at < LAST ? 1.1 : 1 - 1.85 * (at - LAST)); // only the last word thins out
      image.data[(y * cols + x) * 4 + 3] = 255 * Math.min(1, Math.max(0, (threshold - ink) * 64));
    }
    sctx.putImageData(image, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, cols * cell, rows * cell);
  }
  function tick(now) {
    frame = 0;
    if (now - last > 30) { last = now; draw(now); }
    if (!still.matches && now - born <= FORM + 60) wake();
  }
  // Runs only until the words have formed.
  function wake() { if (!frame && visible && canvas.isConnected) frame = requestAnimationFrame(tick); }

  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) born ||= performance.now();
    wake();
  }, { threshold: 0.6 });
  const resized = new ResizeObserver(fit);

  window.drawTitle = () => {
    const found = document.querySelector(".topten canvas");
    if (!found || found === canvas) return;
    watcher.disconnect();
    resized.disconnect();
    canvas = found;
    ctx = canvas.getContext("2d");
    born = 0;
    watcher.observe(canvas);
    resized.observe(canvas);
  };
  still.addEventListener("change", () => { last = 0; wake(); });
  new MutationObserver(fit).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  window.drawTitle();
})();
