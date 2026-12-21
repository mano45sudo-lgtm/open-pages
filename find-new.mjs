// Lists popular GitHub projects that are not in catalog.txt yet, for a person to review.
// Usage: node find-new.mjs [minimum stars, default 6000]
import { readFileSync, writeFileSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const run = promisify(execFile);
const min = Number(process.argv[2] ?? 6000);
const topics = `claude-code agent-skills mcp mcp-server ai-agents llm rag prompt-engineering coding-agent chatgpt local-llm inference fine-tuning speech-recognition text-to-speech image-generation video-generation stable-diffusion ocr computer-vision machine-learning
cli terminal tui shell command-line-tool productivity developer-tools devtools editor ide neovim vscode-extension git github-actions ci-cd linter formatter static-analysis testing e2e-testing debugging profiling package-manager build-tool bundler compiler
api graphql rest-api openapi grpc http-client database sql postgresql mysql sqlite redis nosql orm vector-database search-engine time-series data-engineering etl big-data message-queue streaming cache
framework web-framework react vue svelte angular nextjs css tailwindcss ui-components design-system icons animation charts data-visualization 3d threejs webgl electron desktop-app cross-platform mobile flutter react-native
backend authentication sso serverless paas docker kubernetes containers devops infrastructure-as-code monitoring observability logging metrics tracing proxy reverse-proxy load-balancer vpn dns networking firewall
security penetration-testing vulnerability-scanner encryption password-manager privacy secrets-management
self-hosted homelab cms blog static-site-generator documentation wiki note-taking markdown knowledge-base project-management kanban crm erp ecommerce invoicing analytics business-intelligence dashboard low-code no-code workflow automation workflow-automation scraping crawler browser-automation
media-server music video ffmpeg photos photo-editor screen-recorder screenshot file-sharing file-manager backup sync cloud-storage torrent downloader email chat video-conferencing calendar rss home-automation iot game-engine game-development pdf office whiteboard diagram drawing image-processing audio remote-desktop windows macos android linux clipboard launcher window-manager`.split(/\s+/);
const have = new Set((readFileSync("catalog.txt", "utf8") + "\n" + readFileSync("not-tools.txt", "utf8")).split(/\r?\n/).map((l) => l.split("|")[0].toLowerCase()));
const since = new Date(Date.now() - 240 * 864e5).toISOString().slice(0, 10);
const found = new Map();
const batches = [];
for (let i = 0; i < topics.length; i += 4) batches.push(topics.slice(i, i + 4));
async function worker() {
  for (let b; (b = batches.shift()); ) {
    const q = `{${b.map((t, n) => `s${n}:search(type:REPOSITORY,first:100,query:"topic:${t} stars:>=${min} archived:false pushed:>${since} sort:stars"){nodes{...on Repository{nameWithOwner stargazerCount description createdAt licenseInfo{spdxId}}}}`).join(" ")}}`;
    for (let tries = 0; tries < 3; tries++) {
      try {
        const { data } = JSON.parse((await run("gh", ["api", "graphql", "-f", `query=${q}`], { maxBuffer: 5e7 })).stdout);
        b.forEach((t, n) => data[`s${n}`].nodes.forEach((r) => {
          if (!found.has(r.nameWithOwner)) found.set(r.nameWithOwner, { ...r, topics: [] });
          found.get(r.nameWithOwner).topics.push(t);
        }));
        break;
      } catch (e) { if (tries === 2) console.error("failed:", b.join(" "), String(e.stderr ?? e).slice(0, 120)); else await new Promise((r) => setTimeout(r, 4000)); }
    }
  }
}
await Promise.all([worker(), worker(), worker(), worker()]);
const notTools = /awesome|tutorial|course|roadmap|interview|cheat-?sheet|curated|collection of|book\b|learn|examples?\b|curriculum|handbook|papers|leetcode|algorithms|dataset|list of|dotfiles|教程|面试/i;
const rows = [...found.values()].filter((r) => !have.has(r.nameWithOwner.toLowerCase()) && !notTools.test(`${r.nameWithOwner} ${r.description}`) && r.licenseInfo)
  .sort((a, b) => b.stargazerCount - a.stargazerCount);
writeFileSync("candidates.txt", rows.map((r) => `${r.nameWithOwner}|${Math.round(r.stargazerCount / 1000)}k${r.licenseInfo.spdxId === "NOASSERTION" ? "?" : ""}|${(r.description ?? "").replace(/\s+/g, " ").slice(0, 85)}|${r.topics[0]}`).join("\n"));
console.log(`${topics.length} topics, ${found.size} projects found, ${rows.length} to review in candidates.txt`);
