// The number in "Top 10 this month", drawn in dots. It counts up to 10 the first time it is seen,
// then follows the list: point at the third tool and the dots rearrange into a 3.
// Usage: <canvas id="count">, then window.drawCount().
(() => {
  const COLS = 54, ROWS = 38, still = matchMedia("(prefers-reduced-motion: reduce)");
  let bayer = [[0]];
  for (let n = 1; n < 8; n *= 2) bayer = Array.from({ length: n * 2 }, (_, y) => Array.from({ length: n * 2 }, (_, x) => 4 * bayer[y % n][x % n] + [[0, 2], [3, 1]][+(y >= n)][+(x >= n)]));

  // How much of each dot a number covers.
  const shapes = new Map();
  function shape(number) {
    if (shapes.has(number)) return shapes.get(number);
    const c = Object.assign(document.createElement("canvas"), { width: COLS, height: ROWS }), x = c.getContext("2d", { willReadFrequently: true });
    x.font = `700 ${ROWS * 1.4}px "Hanken Grotesk"`;
    const m = x.measureText("0"), own = x.measureText(number), left = (COLS - own.actualBoundingBoxRight + own.actualBoundingBoxLeft) / 2;
    const tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    x.fillText(number, left, (ROWS - tall) / 2 + m.actualBoundingBoxAscent);
    const alpha = x.getImageData(0, 0, COLS, ROWS).data, cover = Float32Array.from({ length: COLS * ROWS }, (_, i) => alpha[i * 4 + 3] / 255);
    shapes.set(number, cover);
    return cover;
  }

  let canvas, ctx, now = new Float32Array(COLS * ROWS), target, visible = false, counted = false, timer = 0, frame = 0, last = 0;
  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !counted) start();
    wake();
  }, { threshold: 0.5 });

  const show = (number) => { target = shape(String(number)); wake(); };
  function start() {
    counted = true;
    if (still.matches) return show(10);
    let n = 1;
    const step = () => { show(n); if (n++ < 10) timer = setTimeout(step, 60 + n * 14); };
    step();
  }

  function draw(time) {
    const cell = canvas.width / COLS, dot = Math.max(1, Math.round(cell * 0.78)), t = time / 1000;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = getComputedStyle(canvas).color;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x, threshold = (bayer[y % 8][x % 8] + 0.5) / 64;
      // Every dot changes at its own pace, so one number dissolves into the next.
      now[i] = still.matches ? target[i] : now[i] + (target[i] - now[i]) * (0.14 + threshold * 0.3);
      if (now[i] < 0.03) continue;
      // Solid at the top, thinning towards the foot, with a slow swell passing through.
      const swell = still.matches ? 0 : 0.13 * Math.sin(x * 0.11 + y * 0.16 - t * 0.9), light = 1.28 - (y / ROWS) * 0.86 + swell;
      const on = Math.min(1, Math.max(0, (now[i] * light - threshold) * 7));
      if (!on) continue;
      ctx.globalAlpha = on;
      ctx.fillRect(Math.round(x * cell), Math.round(y * cell), dot, dot);
    }
  }
  function tick(time) {
    frame = 0;
    if (time - last > 30) { last = time; draw(time); }
    if (!still.matches) wake();
  }
  // Runs only while the number is on screen.
  function wake() { if (!frame && visible && target && canvas.isConnected) frame = requestAnimationFrame(tick); }

  function fit() {
    if (!canvas?.isConnected) return;
    // Whole device pixels keep every dot sharp.
    canvas.width = COLS * Math.max(1, Math.round((canvas.clientWidth * Math.min(devicePixelRatio || 1, 2)) / COLS));
    canvas.height = (canvas.width / COLS) * ROWS;
    last = 0;
    wake();
  }

  window.drawCount = async () => {
    const found = document.getElementById("count");
    if (!found || found === canvas) return;
    clearTimeout(timer);
    watcher.disconnect();
    canvas = found;
    ctx = canvas.getContext("2d");
    now.fill(0);
    target = null;
    counted = false;
    await document.fonts.load('700 40px "Hanken Grotesk"').catch(() => {});
    if (canvas !== found) return;
    fit();
    watcher.observe(canvas);
    const list = canvas.closest("section").querySelector("ol"), rank = (e) => {
      const row = e.target.closest("li");
      if (row) { counted = true; clearTimeout(timer); show([...list.children].indexOf(row) + 1); }
    };
    list.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") rank(e); });
    list.addEventListener("focusin", rank);
    list.addEventListener("pointerleave", () => counted && show(10));
    list.addEventListener("focusout", () => show(10));
  };
  addEventListener("resize", fit);
  still.addEventListener("change", () => { last = 0; wake(); });
  new MutationObserver(() => { last = 0; wake(); }).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  window.drawCount();
})();
