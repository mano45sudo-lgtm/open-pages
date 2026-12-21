// Helps to choose tools for the Underrated page, which is picked by hand in underrated.js. This finds tools
// worth a look and writes their monthly downloads and other facts into data.js. It never changes the list.
// Usage: node find-underrated.mjs   (after update-data.mjs; needs the GitHub CLI, signed in)
//
// It suggests a tool with few stars that passes all three checks:
//   used    people download it, every month
//   loved   enough people like it to help build it
//   good    it has been around, it is looked after, and reported problems get solved
import { readFileSync, writeFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile), sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const MAX_STARS = 10000;
// Downloads a month that count as real use. Some places count machines as well as people, so their bar is higher.
const USED = { npm: 10000, PyPI: 5000, "Docker Hub": 5000, "crates.io": 1000, GitHub: 1000, Homebrew: 100 };
const LOVED = { people: 10 };
const GOOD = { months: 6, updatedDays: 60, solved: 0.6 };

globalThis.window = {};
(0, eval)(readFileSync("data.js", "utf8"));
(0, eval)(readFileSync("underrated.js", "utf8"));
const picked = new Set(window.UNDERRATED);
const { TOOLS: tools, GROUPS: groups, CHECKED: checked } = window;
const now = new Date(checked), days = (d) => (now - new Date(d)) / 864e5;
const few = tools.filter((t) => t.stars < MAX_STARS || picked.has(t.repo));
const failed = [];

async function json(url) {
  for (let tries = 0; tries < 4; tries++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": "open-source-directory" }, signal: AbortSignal.timeout(30000) });
      if (r.ok) return await r.json();
      if (r.status !== 429 && r.status < 500) return null; // it does not exist
    } catch {}
    await sleep(1500 * (tries + 1));
  }
  failed.push(url);
  return null;
}
async function gh(...args) {
  for (let tries = 0; tries < 3; tries++) {
    try { return (await run("gh", ["api", ...args], { maxBuffer: 5e7 })).stdout; } catch (e) { if (tries === 2) failed.push(args.at(-1).slice(0, 90)); }
    await sleep(1500);
  }
}

/* ---------- Homebrew lists everything at once ---------- */

const brew = {};
{
  const [formulas, casks, a, b] = await Promise.all(["formula", "cask", "analytics/install/30d", "analytics/cask-install/30d"].map((p) => json(`https://formulae.brew.sh/api/${p}.json`)));
  const installs = {}, count = (key, n) => { installs[key] = (installs[key] ?? 0) + Number(n.replace(/,/g, "")); };
  for (const x of a?.items ?? []) count("f " + x.formula.split(" ")[0], x.count);
  for (const x of b?.items ?? []) count("c " + x.cask, x.count);
  const add = (key, ...urls) => {
    const repos = new Set(urls.map((u) => u?.match(/github\.com\/([\w.-]+\/[\w.-]+?)(?:\.git)?(?:[/#?]|$)/i)?.[1].toLowerCase()).filter(Boolean));
    for (const repo of repos) brew[repo] = (brew[repo] ?? 0) + (installs[key] ?? 0);
  };
  for (const f of formulas ?? []) add("f " + f.name, f.homepage, f.urls?.stable?.url);
  for (const c of casks ?? []) add("c " + c.token, c.homepage, c.url);
}

/* ---------- one tool at a time ---------- */

async function look(t) {
  const [owner, name] = t.repo.split("/"), lower = t.repo.toLowerCase();
  const file = (path) => `object(expression:"HEAD:${path}"){...on Blob{text}}`;
  const [reply, headers] = await Promise.all([
    gh("graphql", "-f", `query={repository(owner:"${owner}",name:"${name}"){open:issues(states:OPEN){totalCount} closed:issues(states:CLOSED){totalCount} releases(first:20,orderBy:{field:CREATED_AT,direction:DESC}){nodes{publishedAt releaseAssets(first:30){nodes{downloadCount}}}} npm:${file("package.json")} py:${file("pyproject.toml")} rs:${file("Cargo.toml")}}}`),
    gh("-i", `repos/${t.repo}/contributors?per_page=1`),
  ]);
  if (!reply || !headers) return null;
  const d = JSON.parse(reply).data.repository;
  const people = Number(headers.match(/[?&]page=(\d+)>; rel="last"/)?.[1] ?? 1);
  // A package only counts if it names this project as its home.
  const own = (...where) => new RegExp(`github\\.com[/:]${lower.replace(/[.]/g, "\\.")}(?![\\w-])`).test(JSON.stringify(where).toLowerCase());
  const use = {};
  const releases = d.releases.nodes.filter((r) => r.publishedAt);
  if (releases.length) {
    const total = releases.reduce((s, r) => s + r.releaseAssets.nodes.reduce((n, a) => n + a.downloadCount, 0), 0);
    use.GitHub = (total / Math.max(30, days(releases.at(-1).publishedAt))) * 30;
  }
  if (brew[lower]) use.Homebrew = brew[lower];
  let pkg;
  try { pkg = JSON.parse(d.npm?.text ?? "null"); } catch {}
  const names = new Set([pkg?.name, name.toLowerCase(), `@${owner.toLowerCase()}/${name.toLowerCase()}`].filter(Boolean));
  const py = d.py?.text?.match(/^\s*name\s*=\s*["']([^"']+)["']/m)?.[1] ?? name.toLowerCase();
  const rs = d.rs?.text?.match(/\[package\][^[]*?^name\s*=\s*"([^"]+)"/m)?.[1] ?? name.toLowerCase();
  await Promise.all([
    ...[...names].map(async (n) => {
      const p = await json(`https://registry.npmjs.org/${n.replace("/", "%2f")}/latest`);
      if (own(p?.repository, p?.homepage)) use.npm = Math.max(use.npm ?? 0, (await json(`https://api.npmjs.org/downloads/point/last-month/${n}`))?.downloads ?? 0);
    }),
    (async () => {
      const p = await json(`https://pypi.org/pypi/${py}/json`);
      if (own(p?.info?.project_urls, p?.info?.home_page)) use.PyPI = (await json(`https://pypistats.org/api/packages/${py.toLowerCase().replace(/[._]+/g, "-")}/recent`))?.data?.last_month ?? 0;
    })(),
    (async () => {
      const c = (await json(`https://crates.io/api/v1/crates/${rs}`))?.crate;
      if (own(c?.repository)) use["crates.io"] = c.recent_downloads / 3;
    })(),
  ]);
  // Docker Hub limits how often it may be asked, so it only decides what the others leave open.
  if (!Object.entries(use).some(([via, n]) => n >= USED[via])) await Promise.all([...new Set([lower, `${name}/${name}`.toLowerCase()])].map(async (n) => {
    const i = await json(`https://hub.docker.com/v2/repositories/${n}/`);
    if (i && (n === lower || own(i.full_description, i.description))) use["Docker Hub"] = Math.max(use["Docker Hub"] ?? 0, (i.pull_count / Math.max(30, days(i.date_registered ?? t.created))) * 30);
  }));
  const issues = d.open.totalCount + d.closed.totalCount;
  return { use, people, solved: issues ? d.closed.totalCount / issues : 0, issues };
}

const facts = new Map(), queue = [...few];
await Promise.all(Array.from({ length: 8 }, async () => { for (let t; (t = queue.shift()); ) facts.set(t, await look(t)); }));

/* ---------- the three checks ---------- */

for (const t of tools) if (facts.get(t) !== null) delete t.proof; // no answer: keep the last one
const table = [];
for (const [t, f] of facts) {
  if (!f) continue;
  // The place where it clears its bar by the most speaks for the tool.
  const [via, month] = Object.entries(f.use).sort(([a, x], [b, y]) => y / USED[b] - x / USED[a])[0] ?? ["", 0];
  const used = month >= USED[via], loved = f.people >= LOVED.people;
  const good = days(t.created) >= GOOD.months * 30 && days(t.pushed) <= GOOD.updatedDays && f.issues >= 10 && f.solved >= GOOD.solved;
  // Each check adds up to one point, so a huge number in one cannot make up for the others.
  const part = (value, bar) => Math.min(1, Math.log10(Math.max(1, value / bar)) / 2);
  const score = used && loved && good ? part(month, USED[via]) + part(f.people, LOVED.people) + (f.solved - GOOD.solved) / (1 - GOOD.solved) : 0;
  if (score || (picked.has(t.repo) && month >= 1)) t.proof = { month: Math.round(month), via, people: f.people, solved: Math.floor(f.solved * 100), score: Number(score.toFixed(2)) };
  table.push({ t, f, via, month, used, loved, good, score });
}
table.sort((a, b) => b.score - a.score || b.t.stars - a.t.stars);
if (process.argv.includes("--table")) for (const r of table) console.log([r.score.toFixed(2), r.t.name, r.t.stars, `${Math.round(r.month)} ${r.via}`, `${r.f.people} people`, `${Math.round(r.f.solved * 100)}% of ${r.f.issues}`, `${Math.round(days(r.t.created))}d`, ["used", "loved", "good"].filter((k) => !r[k]).map((k) => "not " + k).join(", ")].join(" | "));

const list = table.filter((r) => r.score && !picked.has(r.t.repo)).map((r) => r.t.repo);
if (failed.length > few.length / 10) { console.error(`Too many answers are missing (${failed.length}), so nothing was written:\n  ` + failed.slice(0, 10).join("\n  ")); process.exit(1); }
writeFileSync("data.js", `window.CHECKED = "${checked}";\nwindow.GROUPS = ${JSON.stringify(groups)};\nwindow.TOOLS = ${JSON.stringify(tools).replaceAll("},{", "},\n{")};\n`);
console.log(`${few.length} tools looked at. ${list.length} pass all three checks and are not on the Underrated page${list.length ? ":\n  " + list.join("\n  ") : "."}`);
if (failed.length) console.log("No answer from:\n  " + failed.join("\n  "));
