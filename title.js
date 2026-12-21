// The titles. The words are ordinary text; a canvas lies over them and covers some of it with fine dots
// in the colour of the page. One wave of dots travels through every title from left to right: the letters
// thin out little by little, then close up again behind it. Sizes and speed are measured in letter heights,
// so it looks and moves the same in all of them.
// The headline on the front page (.title) gets more: it first comes out of the dots under a slanted light,
// while the flower opens, and then its wave is slanted, wider and deeper, and crosses both lines as one.
// Usage: <h1 class="wave">words<canvas></canvas></h1>, then window.drawTitles().
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  // Letter heights a second; then letter heights: from one wave to the next, the thinning, the closing up, and how
  // far each line trails the one above; then the ink left at the thinnest; then the seconds it takes to appear.
  const PLAIN = { speed: 1.3, every: 10.5, thin: 3.4, close: 1.4, slant: 0, least: 0.38, opening: 0 };
  const HEADLINE = { speed: 1.7, every: 17, thin: 5.4, close: 2.2, slant: 1.1, least: 0.2, opening: 2.6 };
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
    s.born ??= performance.now();
    draw(canvas, performance.now());
    canvas.parentNode.classList.add("ready");
  }

  // How much ink is left at a distance behind the front of the wave.
  function inkAt({ close, thin, least }, behind) {
    if (behind < 0) return 1.02;
    if (behind < close) { const k = behind / close; return 1.02 - (1.02 - least) * k * k * (3 - 2 * k); }
    return behind < close + thin ? least + ((1.02 - least) * (behind - close)) / thin : 1.02;
  }

  function draw(canvas, now) {
    const s = items.get(canvas);
    if (!s?.image) return;
    const { width: cols, height: rows } = s.small, data = s.image.data, { speed, every, slant, close, opening } = s.look;
    // Standing still, the last letters are the thin ones.
    const front = still.matches ? cols / s.size + close : (opening ? (now - s.born) / 1000 - opening : now / 1000) * speed;
    // The opening: how far the light has come, quick at first, then slower. It is five letter heights deep.
    const t = Math.min(1, (now - s.born) / 1000 / opening), light = opening && !still.matches && t < 1 ? (1 - (1 - t) ** 1.8) * (cols / s.size + (rows / s.size) * slant + 5) : Infinity;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const at = x / s.size + (still.matches ? 0 : (y / s.size) * slant), gap = front - at;
      const ink = Math.min((light - at) / 5, inkAt(s.look, gap < 0 && opening ? gap : still.matches ? gap : gap % every));
      data[(y * cols + x) * 4 + 3] = 255 * Math.min(1, Math.max(0, ((bayer[y % 8][x % 8] + 0.5) / 64 - ink) * 24));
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
    for (const c of document.querySelectorAll(".wave canvas, .title canvas")) {
      if (items.has(c)) continue;
      const small = document.createElement("canvas");
      items.set(c, { ctx: c.getContext("2d"), small, sctx: small.getContext("2d"), look: c.parentNode.matches(".title") ? HEADLINE : PLAIN });
      watcher.observe(c);
      resized.observe(c);
    }
  };
  const refit = () => { for (const c of items.keys()) fit(c); run(); };
  still.addEventListener("change", refit);
  new MutationObserver(refit).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  window.drawTitles();
})();
