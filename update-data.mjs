// Reads catalog.txt, checks every repo on GitHub, writes data.js.
// Usage: node update-data.mjs   (needs the GitHub CLI, signed in)
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile);

// GitHub can't classify these licences itself; filled in by reading each repo's licence file.
const LICENSES = JSON.parse(readFileSync("licenses.json", "utf8"));

let group = "", category = "";
const groups = [], tools = [];
for (const line of readFileSync("catalog.txt", "utf8").split(/\r?\n/)) {
  const [, g] = line.match(/^== (.+) ==$/) ?? [];
  const [, c, words] = line.match(/^\[(.+?)\] ?(.*)$/) ?? [];
  if (g) groups.push((group = { name: g, categories: [] }));
  else if (c) group.categories.push({ name: (category = c), words });
  else if (line.trim() && !line.startsWith("#")) {
    const [repo, name, about, alt] = line.split("|");
    tools.push({ repo, name, about, category, alt: alt ? alt.split(", ") : [] });
  }
}

const brokenSites = /mcp\.apify\.com|cosyvoice3|crates\/zoxide|atac\.julien/; // dead when checked, so link to GitHub only
const problems = [], owners = {};
const batches = [];
for (let i = 0; i < tools.length; i += 40) batches.push(tools.slice(i, i + 40));
async function check(batch) {
  const query = `{${batch.map((t, n) => {
    const [owner, name] = t.repo.split("/");
    return `r${n}:repository(owner:"${owner}",name:"${name}"){nameWithOwner stargazerCount createdAt pushedAt isArchived homepageUrl owner{__typename avatarUrl(size:96)} licenseInfo{spdxId}}`;
  }).join(" ")}}`;
  let out;
  try { out = (await run("gh", ["api", "graphql", "-f", `query=${query}`])).stdout; }
  catch (e) { out = e.stdout; if (!out) throw e; } // missing repos still return partial data
  const { data } = JSON.parse(out);
  batch.forEach((t, n) => {
    const r = data?.[`r${n}`];
    if (!r) return problems.push(`${t.repo}: not found`);
    if (r.nameWithOwner !== t.repo) problems.push(`${t.repo}: now ${r.nameWithOwner}`);
    if (r.isArchived) problems.push(`${t.repo}: archived`);
    const spdx = r.licenseInfo?.spdxId;
    t.license = LICENSES[t.repo] ?? (spdx && spdx !== "NOASSERTION" ? spdx : null);
    if (!t.license) problems.push(`${t.repo}: licence unknown`);
    Object.assign(t, { repo: r.nameWithOwner, stars: r.stargazerCount, pushed: r.pushedAt.slice(0, 10), created: r.createdAt.slice(0, 10) });
    owners[r.nameWithOwner] = { org: r.owner.__typename === "Organization", avatar: r.owner.avatarUrl };
    // Skip homepages that are forums, chat invites, package listings or broken; the listing then links to GitHub.
    if (/^https?:\/\/(?!([^/]*\.)?(reddit|npmjs|prestd|discord)\.(com|gg))/.test(r.homepageUrl ?? "") && !brokenSites.test(r.homepageUrl)) t.site = r.homepageUrl.replace(/[?&]utm_.*$/, "");
  });
}

await Promise.all(Array.from({ length: 5 }, async () => { for (let b; (b = batches.shift()); ) await check(b); }));

// Stars gained in the last month, as published on GitHub's own trending pages.
const month = new Map();
const languages = ["", ..."python typescript javascript rust go c++ c c%23 java kotlin swift shell html vue svelte dart ruby php zig lua".split(" ")];
await Promise.all(languages.map(async (lang) => {
  const html = await fetch(`https://github.com/trending/${lang}?since=monthly`).then((r) => r.text()).catch(() => "");
  for (const row of html.split('<article class="Box-row">').slice(1)) {
    const repo = row.match(/<h2[\s\S]*?href="\/([^"]+)"/)?.[1], gained = row.match(/([\d,]+) stars this month/)?.[1];
    if (repo && gained) month.set(repo.toLowerCase(), { repo, gained: Number(gained.replace(/,/g, "")) });
  }
}));
for (const t of tools) if (month.has(t.repo.toLowerCase())) { t.month = month.get(t.repo.toLowerCase()).gained; month.delete(t.repo.toLowerCase()); }
const missing = [...month.values()].filter((m) => m.gained >= 5000).sort((a, b) => b.gained - a.gained);

// Logos: the organisation's picture, or the icon from the tool's own website. Personal profile photos are never used.
mkdirSync("logos", { recursive: true });
const saved = Object.fromEntries(readdirSync("logos").map((f) => [f.replace(/\.\w+$/, ""), f]));
const perOwner = tools.reduce((m, t) => ((m[t.repo.split("/")[0]] = (m[t.repo.split("/")[0]] ?? 0) + 1), m), {});
const types = { "image/png": "png", "image/svg+xml": "svg", "image/jpeg": "jpg", "image/webp": "webp", "image/x-icon": "ico", "image/vnd.microsoft.icon": "ico" };
const get = (url) => fetch(url, { signal: AbortSignal.timeout(9000), headers: { "user-agent": "Mozilla/5.0" } });
async function save(t, url) {
  const res = await get(url), type = types[res.headers.get("content-type")?.split(";")[0]];
  const bytes = Buffer.from(await res.arrayBuffer());
  if (!res.ok || !type || bytes.length < 100 || bytes.length > 60000) return false;
  if (type === "png" && bytes.readUInt32BE(16) < 32) return false; // too small to look sharp
  if (type === "svg" && !/<svg[^>]*xmlns=/.test(bytes)) return false; // would not display
  t.logo = `${t.repo.replace("/", "--")}.${type}`;
  writeFileSync(`logos/${t.logo}`, bytes);
  return true;
}
async function siteIcon(t) {
  if (!t.site || /github\.com/.test(t.site)) return false;
  const res = await get(t.site), html = (await res.text()).slice(0, 200000);
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map(([l]) => ({ rel: l.match(/\brel=["']?([^"'>]+)/i)?.[1]?.toLowerCase() ?? "", href: l.match(/\bhref=(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i)?.slice(1).find(Boolean), size: Number(l.match(/sizes=["']?(\d+)/i)?.[1] ?? 0) }))
    .filter((l) => l.href && !l.href.startsWith("data:") && /(^| )(icon|apple-touch-icon)/.test(l.rel));
  const score = (l) => (l.rel.includes("apple") ? 300 : /\.svg/.test(l.href) ? 200 : Math.min(l.size, 190));
  for (const l of links.sort((a, b) => score(b) - score(a)).slice(0, 3)) if (await save(t, new URL(l.href.replace(/&amp;/g, "&"), res.url)).catch(() => false)) return true;
  return false;
}
const blank = /^openinterpreter\/openinterpreter$/; // its icon is an empty white square
const queue = tools.filter((t) => owners[t.repo] && !blank.test(t.repo));
await Promise.all(Array.from({ length: 40 }, async () => {
  for (let t; (t = queue.shift()); ) {
    const key = t.repo.replace("/", "--"), { org, avatar } = owners[t.repo];
    if (saved[key]) { t.logo = saved[key]; continue; }
    const steps = [() => siteIcon(t), async () => org && save(t, avatar)];
    if (org && perOwner[t.repo.split("/")[0]] === 1) steps.reverse();
    for (const step of steps) if (await step().catch(() => false)) break;
  }
}));

const good = tools.filter((t) => t.stars !== undefined);
// Keep what find-underrated.mjs found last time until it runs again.
const proofs = new Map([...readFileSync("data.js", "utf8").matchAll(/"repo":"([^"]+)".*?"proof":(\{[^}]*\})/g)].map(([, repo, proof]) => [repo, JSON.parse(proof)]));
for (const t of good) if (proofs.has(t.repo)) t.proof = proofs.get(t.repo);
const checked = new Date().toISOString().slice(0, 10);
writeFileSync("data.js", `window.CHECKED = "${checked}";\nwindow.GROUPS = ${JSON.stringify(groups)};\nwindow.TOOLS = ${JSON.stringify(good, null, 0).replaceAll('},{', '},\n{')};\n`);
console.log(`${good.length} tools written, ${good.filter((t) => t.logo).length} with a logo.`);
if (missing.length) console.log("Growing fast on GitHub but not in the catalogue:\n  " + missing.map((m) => `${m.repo} +${m.gained}`).join("\n  "));
if (problems.length) console.log("Needs a look:\n  " + problems.join("\n  "));
