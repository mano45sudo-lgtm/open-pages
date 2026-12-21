// The page's background: one light from the top right corner, drawn as a fine ordered dither.
// The canvas covers only the part of the page the light can reach. Slow swells travel out from the corner and dots fade in and out as they pass. Each frame is worked
// out at one pixel per dot, scaled up, then cut into dots, so it costs next to nothing.
(() => {
  const canvas = document.getElementById("backdrop"), ctx = canvas.getContext("2d");
  const small = document.createElement("canvas"), sctx = small.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let bayer = [[0]];
  for (let n = 1; n < 8; n *= 2) bayer = Array.from({ length: n * 2 }, (_, y) => Array.from({ length: n * 2 }, (_, x) => 4 * bayer[y % n][x % n] + [[0, 2], [3, 1]][+(y >= n)][+(x >= n)]));
  let cell, image, dots, lit = [], visible = true, scrolling = false, timer = 0, last = 0;

  function measure() {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (!w || !h || (canvas.width === w && canvas.height === h)) return;
    canvas.width = w;
    canvas.height = h;
    // Whole device pixels keep every dot sharp.
    cell = Math.round(4 * dpr);
    const dot = Math.max(1, Math.round(1.5 * dpr)), cols = Math.ceil(w / cell), rows = Math.ceil(h / cell);
    small.width = cols;
    small.height = rows;
    image = sctx.createImageData(cols, rows);
    image.data.fill(255);
    for (let i = 3; i < image.data.length; i += 4) image.data[i] = 0;
    const tile = document.createElement("canvas");
    tile.width = tile.height = cell;
    tile.getContext("2d").fillRect(0, 0, dot, dot);
    dots = ctx.createPattern(tile, "repeat");
    // The light is laid out over the whole width and 38rem of height, whatever part of it is on show.
    const wide = cols / 0.62, high = 38 * 16 * dpr / cell;
    // Only the dots the light can ever reach are worked on.
    lit = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const light = Math.max(0, 1 - Math.hypot((cols - x) / (wide * 0.62), y / (high * 0.95))) ** 1.3, threshold = (bayer[y % 8][x % 8] + 0.5) / 64;
      if (light * 1.25 <= threshold) continue;
      const far = Math.hypot(cols - x, y), angle = Math.atan2(y, cols - x);
      lit.push({ i: (y * cols + x) * 4 + 3, light, threshold, a: far * 0.055 + angle * 1.6, b: far * 0.03 - angle * 2.6 });
    }
    draw(last);
  }

  function draw(now) {
    const t = now / 1000, data = image.data;
    for (const d of lit) {
      const light = d.light * (0.85 + 0.24 * Math.sin(d.a - t * 0.55) + 0.14 * Math.sin(d.b - t * 0.34));
      const on = (light - d.threshold) * 14;
      data[d.i] = on <= 0 ? 0 : 255 * Math.min(1, on) * Math.min(1, d.light * 2.2);
    }
    sctx.putImageData(image, 0, 0);
    ctx.globalCompositeOperation = "copy";
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, small.width * cell, small.height * cell);
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = dots;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Every redraw makes the glass header and the blur at the bottom redraw too, so there are only as many
  // as movement this slow needs, and none while the page is being scrolled.
  function tick(now) {
    last = now;
    draw(now);
    run();
  }
  function run() {
    clearTimeout(timer);
    if (visible && !scrolling && !still.matches) timer = setTimeout(() => requestAnimationFrame(tick), 80);
  }

  measure();
  new ResizeObserver(measure).observe(canvas);
  let rest = 0;
  addEventListener("scroll", () => {
    scrolling = true;
    clearTimeout(timer);
    clearTimeout(rest);
    rest = setTimeout(() => { scrolling = false; run(); }, 160);
  }, { passive: true });
  still.addEventListener("change", run);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }).observe(canvas);
})();
