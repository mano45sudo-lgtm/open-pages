// Checks catalog.txt: every line is well formed and listed once, and every new tool is a live, open source project.
// Also checks that every pick in underrated.js is a listed tool.
// Usage: node check.mjs   (also runs on every pull request)
import { readFileSync } from "node:fs";

const text = (file) => readFileSync(file, "utf8").split(/\r?\n/);
const known = new Set([...readFileSync("data.js", "utf8").matchAll(/"repo":"([^"]+)"/g)].map((m) => m[1].toLowerCase()));
const left = new Set(text("not-tools.txt").filter((l) => l && !l.startsWith("#")).map((l) => l.split("|")[0].toLowerCase()));
const licences = JSON.parse(readFileSync("licenses.json", "utf8"));
const problems = [], seen = new Map(), added = [];
let category;

text("catalog.txt").forEach((line, i) => {
  const at = `catalog.txt line ${i + 1}`;
  if (/^\[.+\]/.test(line)) return (category = line);
  if (/^== .+ ==$/.test(line)) return (category = null);
  if (!line.trim() || line.startsWith("#")) return;
  const parts = line.split("|"), [repo, name, about] = parts, key = repo.toLowerCase();
  if (parts.length !== 4) return problems.push(`${at}: needs four parts, owner/repo|Name|What it does.|Replaces (the last may be empty)`);
  if (!category) problems.push(`${at}: put it under a [category]`);
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return problems.push(`${at}: "${repo}" is not a GitHub owner/repo`);
  if (!name.trim()) problems.push(`${at}: the name is missing`);
  if (!about.endsWith(".")) problems.push(`${at}: end the description with a full stop`);
  if (about.length > 90) problems.push(`${at}: keep the description under 90 characters (it has ${about.length})`);
  if (seen.has(key)) problems.push(`${at}: ${repo} is already on line ${seen.get(key)}`);
  if (left.has(key)) problems.push(`${at}: ${repo} was reviewed before and left out, see not-tools.txt`);
  seen.set(key, i + 1);
  if (!known.has(key)) added.push([at, repo]);
});

globalThis.window = {};
(0, eval)(readFileSync("underrated.js", "utf8"));
const picks = window.UNDERRATED, repos = new Set(text("catalog.txt").map((l) => l.split("|")[0]));
picks.forEach((repo, i) => {
  if (!repos.has(repo)) problems.push(`underrated.js: "${repo}" is not in catalog.txt, check the spelling and capitals`);
  if (picks.indexOf(repo) !== i) problems.push(`underrated.js: ${repo} is there twice`);
});

const headers = { "user-agent": "open-pages-check", ...(process.env.GITHUB_TOKEN && { authorization: `Bearer ${process.env.GITHUB_TOKEN}` }) };
for (const [at, repo] of added.slice(0, 50)) {
  const res = await fetch(`https://api.github.com/repos/${repo}`, { headers });
  if (res.status === 404) { problems.push(`${at}: ${repo} was not found on GitHub`); continue; }
  if (!res.ok) { problems.push(`${at}: GitHub did not answer for ${repo} (${res.status}), try again later`); continue; }
  const r = await res.json();
  if (r.full_name.toLowerCase() !== repo.toLowerCase()) problems.push(`${at}: ${repo} is now ${r.full_name}`);
  if (r.archived) problems.push(`${at}: ${repo} is archived`);
  if (!r.license && !licences[repo]) problems.push(`${at}: ${repo} has no licence, so it is not open source`);
  else console.log(`New: ${r.full_name}, ${r.stargazers_count.toLocaleString("en")} stars, licence ${licences[repo] ?? r.license.spdx_id}${r.license?.spdx_id === "NOASSERTION" ? " (GitHub can't tell which, please read it)" : ""}`);
}

if (problems.length) { console.error(`\n${problems.length} to fix:\n  ${problems.join("\n  ")}`); process.exit(1); }
console.log(`${seen.size} tools, ${added.length} new, ${picks.length} on Underrated. All good.`);
