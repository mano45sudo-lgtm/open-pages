// Local preview: node serve.mjs, then open http://localhost:4173
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const types = { html: "text/html; charset=utf-8", css: "text/css", js: "text/javascript", woff2: "font/woff2", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml", webp: "image/webp", mp4: "video/mp4", ico: "image/x-icon" };
const allowed = /^(index\.html|style\.css|app\.js|backdrop\.js|dither\.js|title\.js|hero\.js|data\.js|underrated\.js|fonts\/[\w-]+\.woff2|logos\/[\w.-]+|media\/[\w-]+\.(mp4|png))$/;
createServer(async (req, res) => {
  const name = decodeURIComponent(new URL(req.url, "http://x").pathname.slice(1)) || "index.html";
  const body = allowed.test(name) && (await readFile(new URL(name, import.meta.url)).catch(() => null));
  if (!body) return res.writeHead(404).end("Not found");
  // Browsers ask for films in parts.
  const part = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  if (part && Number(part[1]) < body.length) {
    const from = Number(part[1]), to = Math.min(part[2] ? Number(part[2]) : Infinity, body.length - 1);
    return res.writeHead(206, { "content-type": types[name.split(".").pop()], "accept-ranges": "bytes", "content-range": `bytes ${from}-${to}/${body.length}` }).end(body.subarray(from, to + 1));
  }
  res.writeHead(200, { "accept-ranges": "bytes", "content-type": types[name.split(".").pop()], "cache-control": /^(logos|fonts)\//.test(name) ? "max-age=86400" : "no-store" }).end(body);
}).listen(4173, "127.0.0.1");
