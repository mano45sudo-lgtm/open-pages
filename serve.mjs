// Local preview: node serve.mjs, then open http://localhost:4173
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const types = { html: "text/html; charset=utf-8", css: "text/css", js: "text/javascript", woff2: "font/woff2", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml", webp: "image/webp", ico: "image/x-icon" };
const allowed = /^(index\.html|style\.css|app\.js|dither\.js|hero\.js|data\.js|fonts\/[\w-]+\.woff2|logos\/[\w.-]+)$/;
createServer(async (req, res) => {
  const name = decodeURIComponent(new URL(req.url, "http://x").pathname.slice(1)) || "index.html";
  const body = allowed.test(name) && (await readFile(new URL(name, import.meta.url)).catch(() => null));
  if (!body) return res.writeHead(404).end("Not found");
  res.writeHead(200, { "content-type": types[name.split(".").pop()], "cache-control": /^(logos|fonts)\//.test(name) ? "max-age=86400" : "no-store" }).end(body);
}).listen(4173, "127.0.0.1");
