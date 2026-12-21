// The page's background: light from two corners, drawn as an ordered dither. Every dot sits on
// one grid, and the light thins out in the steps of an 8 by 8 Bayer matrix. Drawn once per window size.
(() => {
  const canvas = document.getElementById("backdrop"), ctx = canvas.getContext("2d");
  let bayer = [[0]];
  for (let n = 1; n < 8; n *= 2) bayer = Array.from({ length: n * 2 }, (_, y) => Array.from({ length: n * 2 }, (_, x) => 4 * bayer[y % n][x % n] + [[0, 2], [3, 1]][+(y >= n)][+(x >= n)]));
  function draw() {
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width === w && canvas.height === h) return;
    canvas.width = w;
    canvas.height = h;
    // Whole device pixels keep every dot sharp.
    const cell = Math.round(5 * dpr), dot = Math.max(1, Math.round(2 * dpr)), cols = Math.ceil(w / cell), rows = Math.ceil(h / cell);
    const reach = Math.max(cols * 0.5, rows * 0.7), glow = (x, y, size) => Math.max(0, 1 - Math.hypot(x, y) / (reach * size)) ** 1.6;
    ctx.fillStyle = "#fff";
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const light = 0.8 * glow(cols - x, y, 1.15) + 0.6 * glow(x, rows - y, 0.85);
      if (light > (bayer[y % 8][x % 8] + 0.5) / 64) ctx.fillRect(x * cell, y * cell, dot, dot);
    }
  }
  draw();
  addEventListener("resize", draw);
})();
