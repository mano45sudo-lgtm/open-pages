// The titles. The words are ordinary text; a canvas lies over them and covers some of it with fine dots
// in the colour of the page. One wave of dots travels through every title from left to right: the letters
// thin out little by little, then close up again behind it. Sizes and speed are measured in letter heights,
// so it looks and moves the same in all of them.
// Usage: <h1 class="wave">words<canvas></canvas></h1>, then window.drawTitles().
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const SPEED = 1.3, EVERY = 10.5, THIN = 3.4, CLOSE = 1.4, LEAST = 0.38; // letter heights a second, then letter heights, then ink left at the thinnest
  let bayer = [[0]];
  for (let n = 1; n < 8; n *= 2) bayer = Array.from({ length: n * 2 }, (_, y) => Array.from({ length: n * 2 }, (_, x) => 4 * bayer[y % n][x % n] + [[0, 2], [3, 1]][+(y >= n)][+(x >= n)]));
  const items = new Map(), visible = new Set();
  let scrolling = false, timer = 0, rest = 0;

  function fit(canvas) {
    const s = items.get(canvas), dpr = Math.min(devicePixelRatio || 1, 2), box = canvas.getBoundingClientRect();
    if (!s || !box.width || !box.height) return;
    canvas.width = Math.round(box.width * dpr);
    canvas.height = Math.round(box.height * dpr);
    s.cell = Math.max(1, Math.round(1.5 * dpr)); // whole device pixels keep the dots sharp
    s.small.width = Math.ceil(canvas.width / s.cell);
    s.small.height = Math.ceil(canvas.height / s.cell);
    s.size = (parseFloat(getComputedStyle(canvas.parentNode).fontSize) * dpr) / s.cell; // a letter height, in dots
    s.image = s.sctx.createImageData(s.small.width, s.small.height);
    const ground = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).slice(0, 3).map(Number);
    for (let i = 0; i < s.image.data.length; i += 4) s.image.data.set(ground, i);
    draw(canvas, performance.now());
  }

  // How much ink is left at a distance behind the front of the wave.
  function inkAt(behind) {
    if (behind < CLOSE) { const k = behind / CLOSE; return 1.02 - (1.02 - LEAST) * k * k * (3 - 2 * k); }
    return behind < CLOSE + THIN ? LEAST + ((1.02 - LEAST) * (behind - CLOSE)) / THIN : 1.02;
  }

  function draw(canvas, now) {
    const s = items.get(canvas);
    if (!s?.image) return;
    const { width: cols, height: rows } = s.small, data = s.image.data;
    // Standing still, the last letters are the thin ones.
    const front = still.matches ? cols / s.size + CLOSE : (now / 1000) * SPEED;
    for (let x = 0; x < cols; x++) {
      const gap = front - x / s.size, ink = inkAt(still.matches ? gap : ((gap % EVERY) + EVERY) % EVERY);
      for (let y = 0; y < rows; y++) data[(y * cols + x) * 4 + 3] = 255 * Math.min(1, Math.max(0, ((bayer[y % 8][x % 8] + 0.5) / 64 - ink) * 24));
    }
    s.sctx.putImageData(s.image, 0, 0);
    s.ctx.clearRect(0, 0, canvas.width, canvas.height);
    s.ctx.imageSmoothingEnabled = false;
    s.ctx.drawImage(s.small, 0, 0, cols * s.cell, rows * s.cell);
  }

  // Twenty frames a second, only for titles on screen, and none while the page is being scrolled.
  function run() {
    clearTimeout(timer);
    if (visible.size && !scrolling && !still.matches) timer = setTimeout(() => requestAnimationFrame((now) => { for (const c of visible) draw(c, now); run(); }), 34);
  }
  addEventListener("scroll", () => {
    scrolling = true;
    clearTimeout(timer);
    clearTimeout(rest);
    rest = setTimeout(() => { scrolling = false; run(); }, 160);
  }, { passive: true });

  const watcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) isIntersecting && items.has(target) ? visible.add(target) : visible.delete(target);
    run();
  });
  const resized = new ResizeObserver((entries) => { for (const { target } of entries) fit(target); });

  window.drawTitles = () => {
    for (const c of items.keys()) if (!c.isConnected) { watcher.unobserve(c); resized.unobserve(c); visible.delete(c); items.delete(c); }
    for (const c of document.querySelectorAll(".wave canvas")) {
      if (items.has(c)) continue;
      const small = document.createElement("canvas");
      items.set(c, { ctx: c.getContext("2d"), small, sctx: small.getContext("2d") });
      watcher.observe(c);
      resized.observe(c);
    }
  };
  const refit = () => { for (const c of items.keys()) fit(c); run(); };
  still.addEventListener("change", refit);
  new MutationObserver(refit).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  window.drawTitles();
})();
