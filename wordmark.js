// The name at the foot of the page, drawn in the same square dither dots as the light behind it. It rises
// out of the bottom edge each time it comes into view and stays cut off by it: solid at the edge, thinning
// upwards. Slow swells pass through it, and the dots gather under the pointer.
// Worked out at one pixel per dot, then scaled up and cut into dots.
(() => {
  const canvas = document.getElementById("wordmark"), ctx = canvas.getContext("2d"), WORD = "Open Pages";
  const small = document.createElement("canvas"), sctx = small.getContext("2d", { willReadFrequently: true });
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let cell, image, dots, lit = [], visible = false, seen = 0, frame = 0, last = 0, px = -1e4, py = -1e4, pull = 0, over = false;

  function measure() {
    const dpr = Math.min(devicePixelRatio || 1, 2), wide = canvas.clientWidth, w = Math.round(wide * dpr);
    if (!w || (image && canvas.width === w)) return;
    cell = Math.max(2, Math.round((wide < 600 ? 2 : 3) * dpr));
    // The word is set to fill the width, then sampled once per dot.
    const cols = Math.ceil(w / cell), font = (size) => {
      sctx.font = `750 ${size}px "Hanken Grotesk", sans-serif`;
      sctx.letterSpacing = `${-0.035 * size}px`;
      sctx.wordSpacing = `${-0.06 * size}px`;
    };
    font(100);
    let box = sctx.measureText(WORD);
    const size = (100 * cols) / (box.actualBoundingBoxLeft + box.actualBoundingBoxRight);
    font(size);
    box = sctx.measureText(WORD);
    const rows = Math.ceil(box.actualBoundingBoxAscent * 1.07); // the page edge cuts through the tails; any higher and the p reads as an n
    small.width = cols;
    small.height = rows;
    font(size); // setting a canvas's size resets its font
    sctx.fillText(WORD, box.actualBoundingBoxLeft, box.actualBoundingBoxAscent);
    const ink = sctx.getImageData(0, 0, cols, rows).data;
    image = sctx.createImageData(cols, rows);
    image.data.fill(255);
    lit = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4 + 3;
      image.data[i] = 0;
      if (ink[i] < 110) continue;
      lit.push({ i, x, y, threshold: (bayer[y % 8][x % 8] + 0.5) / 64, light: 0.34 + 0.72 * (y / rows) });
    }
    canvas.width = w;
    canvas.height = rows * cell;
    const tile = document.createElement("canvas"), dot = Math.max(1, Math.round(cell * 0.7));
    tile.width = tile.height = cell;
    tile.getContext("2d").fillRect(0, 0, dot, dot);
    dots = ctx.createPattern(tile, "repeat");
    draw(performance.now());
  }

  function draw(now) {
    const t = now / 1000, data = image.data, reach = small.width * 0.11;
    const risen = still.matches ? 1 : seen ? 1 - (1 - Math.min(1, (now - seen) / 2400)) ** 3 : 0;
    pull += ((over ? 1 : 0) - pull) * 0.15;
    for (const d of lit) {
      let light = d.light + 0.16 * Math.sin(d.x * 0.034 - t * 0.6 + d.y * 0.022) + 0.08 * Math.sin(d.x * 0.016 + t * 0.4);
      if (pull > 0.01) light += pull * 0.7 * Math.max(0, 1 - Math.hypot(d.x - px, d.y - py) / reach);
      light *= risen;
      data[d.i] = 255 * Math.min(1, Math.max(0, (light - d.threshold) * 14));
    }
    sctx.putImageData(image, 0, 0);
    ctx.globalCompositeOperation = "copy";
    ctx.imageSmoothingEnabled = false;
    // It climbs in whole dots, so it stays on the grid.
    ctx.drawImage(small, 0, Math.round((1 - risen) * small.height) * cell, small.width * cell, small.height * cell);
    ctx.globalCompositeOperation = "destination-in";
    ctx.fillStyle = dots;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - last < 32) return;
    last = now;
    draw(now);
  }
  function run() {
    cancelAnimationFrame(frame);
    if (!image) return;
    if (visible && !still.matches) { seen ||= performance.now(); frame = requestAnimationFrame(tick); } else { seen = 0; draw(performance.now()); }
  }

  canvas.addEventListener("pointermove", (e) => {
    const box = canvas.getBoundingClientRect(), scale = small.width / box.width;
    px = (e.clientX - box.left) * scale;
    py = (e.clientY - box.top) * scale;
    over = true;
  });
  canvas.addEventListener("pointerleave", () => { over = false; });
  still.addEventListener("change", run);
  document.fonts.load('750 100px "Hanken Grotesk"').catch(() => {}).then(() => {
    new ResizeObserver(measure).observe(canvas);
    new IntersectionObserver(([entry]) => { measure(); visible = entry.isIntersecting; run(); }, { threshold: 0.15 }).observe(canvas);
  });
})();
