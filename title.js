// The "Top 10 this month" title. The words are ordinary text; this canvas lies over them and covers
// some of it with fine dots in the colour of the page. The words form out of dots when they are first
// seen, and after that a soft band of dots drifts through them now and then.
// Usage: <h2 class="topten">words<canvas></canvas></h2>, then window.drawTitle().
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)"), FORM = 1500, REST = 2600, DRIFT = 5200;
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
    cell = Math.max(1, Math.round((box.height > 70 ? 3 : 2) * dpr)); // whole device pixels keep the dots sharp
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
    const front = 1.35 * (1 - (1 - Math.min(1, age / FORM)) ** 3); // how far the words have formed
    const since = age - FORM - REST, band = since < 0 ? -1 : -0.35 + 1.7 * Math.min(1, (since % (DRIFT + REST)) / DRIFT);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const at = (x / cols + (0.12 * y) / rows) / 1.12, threshold = (bayer[y % 8][x % 8] + 0.5) / 64;
      let ink = 1;
      if (!still.matches) ink = Math.min((front - at) / 0.3, 1.1 - 0.85 * Math.exp(-(((at - band) / 0.13) ** 2)));
      image.data[(y * cols + x) * 4 + 3] = 255 * Math.min(1, Math.max(0, (threshold - ink) * 9));
    }
    sctx.putImageData(image, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, cols * cell, rows * cell);
  }
  function tick(now) {
    frame = 0;
    if (now - last > 30) { last = now; draw(now); }
    if (!still.matches) wake();
  }
  // Runs only while the title is on screen.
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
