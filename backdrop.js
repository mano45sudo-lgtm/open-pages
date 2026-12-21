// The page's background: one light from the top right corner, drawn as a fine ordered dither.
// The dots thin out in the steps of an 8 by 8 Bayer matrix and dim as they go, so the light
// ends softly and the lists below sit on a plain ground. Drawn once per window size.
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
    const cell = Math.round(4 * dpr), dot = Math.max(1, Math.round(1.5 * dpr)), cols = Math.ceil(w / cell), rows = Math.ceil(h / cell);
    ctx.fillStyle = "#fff";
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const light = Math.max(0, 1 - Math.hypot((cols - x) / (cols * 0.62), y / (rows * 0.95))) ** 1.3;
      if (light * 0.85 <= (bayer[y % 8][x % 8] + 0.5) / 64) continue;
      ctx.globalAlpha = Math.min(1, light * 2.2);
      ctx.fillRect(x * cell, y * cell, dot, dot);
    }
  }
  draw();
  addEventListener("resize", draw);
})();
