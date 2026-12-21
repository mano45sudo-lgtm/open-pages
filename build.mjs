// Copies only what visitors need into dist/, which is what goes online: node build.mjs, then npx wrangler deploy
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
for (const name of ["index.html", "style.css", "app.js", "backdrop.js", "dither.js", "title.js", "hero.js", "data.js", "underrated.js", "fonts", "logos", "media"]) cpSync(name, `dist/${name}`, { recursive: true });
// Each file's address carries a short code made from its contents, so nobody is left with an old copy after a change.
const page = readFileSync("index.html", "utf8").replace(/(href|src)="([\w-]+\.(?:css|js))"/g, (_, attr, file) => `${attr}="${file}?v=${createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 8)}"`);
writeFileSync("dist/index.html", page);
writeFileSync("dist/_headers", `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: SAMEORIGIN
  Referrer-Policy: strict-origin-when-cross-origin
/fonts/*
  Cache-Control: public, max-age=31536000, immutable
/logos/*
  Cache-Control: public, max-age=86400
/media/*
  Cache-Control: public, max-age=86400
`);
