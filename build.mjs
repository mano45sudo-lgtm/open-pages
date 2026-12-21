// Copies only what visitors need into dist/, which is what goes online: node build.mjs, then npx wrangler deploy
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
rmSync("dist", { recursive: true, force: true });
mkdirSync("dist");
for (const name of ["index.html", "style.css", "app.js", "backdrop.js", "dither.js", "hero.js", "wordmark.js", "data.js", "fonts", "logos", "media"]) cpSync(name, `dist/${name}`, { recursive: true });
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
