const { TOOLS: tools, GROUPS: groups, CHECKED: checked } = window;
const $ = (id) => document.getElementById(id);
const page = $("page"), search = $("q");

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const fullDate = new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const plural = (n, word) => `${n.toLocaleString("en")} ${word}${n === 1 ? "" : "s"}`;

const categories = groups.flatMap((g) => g.categories);
const byStars = (a, b) => b.stars - a.stars;
const sorts = { stars: byStars, new: (a, b) => b.created.localeCompare(a.created), name: (a, b) => a.name.localeCompare(b.name) };
const topTen = tools.filter((t) => t.month).sort((a, b) => b.month - a.month).slice(0, 10);
// Picked by hand in underrated.js, and shown in that order.
const underrated = window.UNDERRATED.map((repo) => tools.find((t) => t.repo === repo)).filter(Boolean);
const searchWords = Object.fromEntries(categories.map((c) => [c.name, c.words]));
for (const t of tools) {
  t.main = `${t.name} ${t.about}`.toLowerCase();
  t.text = `${t.main} ${t.category} ${t.repo} ${searchWords[t.category]} ${t.alt.join(" ")}`.toLowerCase();
}

/* ---------- pieces ---------- */

const starIcon = `<svg class="star" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.2l2.1 4.3 4.7.7-3.4 3.3.8 4.7L8 12l-4.2 2.2.8-4.7L1.2 6.2l4.7-.7z"/></svg>`;
const arrow = `<svg class="arrow" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 11.5l7-7M5.5 4.5h6v6"/></svg>`;
const githubMark = `<svg class="mark" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/></svg>`;
const letter = (t) => `<span class="logo letter" aria-hidden="true">${esc(t.name.match(/[a-z0-9]/i)?.[0].toUpperCase() ?? "?")}</span>`;
const loaded = new Set(); // logos already fetched; the others wait as a grey square
const logo = (t) => (t.logo ? `<span class="logo${loaded.has(t.repo) ? "" : " wait"}"><img src="logos/${esc(encodeURIComponent(t.logo))}" alt="" loading="lazy" decoding="async" data-repo="${esc(t.repo)}"></span>` : letter(t));

const row = (t, month, proof) => `<li><a class="tool" href="?tool=${esc(t.repo)}">
  ${logo(t)}
  <span class="what"><strong>${esc(t.name)}</strong><span>${esc(t.about)}</span>${proof && t.proof ? `<span class="proof">${compact.format(t.proof.month)} downloads a month</span>` : ""}</span>
  <span class="stars">${starIcon}<span class="sr">Stars: </span>${compact.format(t.stars)}${month ? `<small>+${compact.format(t.month)}<span class="sr"> this month</span></small>` : ""}</span>
</a></li>`;

let shownRows = 60, listed = [];
function list(items) {
  listed = items;
  const more = items.length - shownRows;
  return `<ul class="tools">${items.slice(0, shownRows).map((t) => row(t)).join("")}</ul>
    ${more > 0 ? `<button class="button" type="button" id="more">Show ${Math.min(more, 60)} more</button>` : ""}`;
}
// Our own dropdown. The button keeps the focus and the arrow keys move through the list, as in a normal one.
const menu = (id, label, value, options) => `<div class="pick"><span id="${id}-label">${label}</span>
  <button id="${id}" type="button" role="combobox" value="${esc(value)}" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}-list" aria-labelledby="${id}-label"><span>${esc(options.find(([v]) => v === value)[1])}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4.5 6.25 3.5 3.5 3.5-3.5"/></svg></button>
  <ul id="${id}-list" role="listbox" aria-labelledby="${id}-label" hidden>${options.map(([v, name], i) => `<li id="${id}-${i}" role="option" data-value="${esc(v)}" aria-selected="${v === value}">${esc(name)}<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.5 3 3 6-7"/></svg></li>`).join("")}</ul></div>`;
const sortMenu = (sort) => menu("sort", "Sort by", sort, [["stars", "Most stars"], ["new", "Newest"], ["name", "Name"]]);
// Every title is the same size and falls into the same shade of dots (title.js).
const dots = '<canvas aria-hidden="true"></canvas>';
const heading = (title, note, extra = "") => `<div class="heading"><div><h1 class="dotted">${esc(title)}${dots}</h1>${note ? `<p>${esc(note)}</p>` : ""}</div>${extra && `<div class="menus">${extra}</div>`}</div>`;

/* ---------- pages ---------- */

const doors = {
  "AI tools": ["robot", "Agents, skills and local models"],
  "Developer tools": ["prompt", "Everything for building software"],
  "Everyday apps": ["mug", "Notes, photos, files and more"],
};
const groupOf = (c) => groups.find((g) => g.categories.includes(c));
const categoryMenu = (group, current) => menu("category", "Show", current ? `?c=${slug(current.name)}` : `?g=${slug(group.name)}`,
  [[`?g=${slug(group.name)}`, `All ${group.name}`], ...group.categories.map((c) => [`?c=${slug(c.name)}`, c.name])]);

const questions = [
  ["What is Open Pages?", `A place to find good open source tools without digging through GitHub. It lists ${tools.length} of them, each explained in one plain sentence. It is free, and you don't need an account.`],
  ["How do tools get on Open Pages?", "Each one is checked by hand. It has to be open source, still looked after, and something you can use to get a job done, so frameworks and code libraries are left out."],
  ["Can I add a tool or help out?", "Yes, Open Pages is open source and anyone can take part. <a href=\"https://github.com/mano45sudo-lgtm/open-pages/issues/new/choose\">Suggest a tool or report a mistake</a> with a short form, no coding needed. If you know GitHub, you can <a href=\"https://github.com/mano45sudo-lgtm/open-pages/blob/main/CONTRIBUTING.md\">add it yourself</a> with one line."],
  ["How are the Underrated tools chosen?", "By hand. <a href=\"?view=underrated\">Underrated</a> is for tools that are really good but not well known yet. We look for ones that people use, that are kept up to date, and that deserve more attention than they get."],
  ["How is the top 10 decided?", "By the numbers. They are the ten tools on this site that gained the most GitHub stars in the last month, in no special order."],
  ["Can I replace an app I use?", "Yes. Open <a href=\"?view=alternatives\">Alternatives</a> and pick the app, such as Notion or Figma, or type its name in the search box."],
];

function home() {
  return `<section aria-labelledby="top"><h2 id="top" class="dotted">Top 10 this month${dots}</h2>
      <p class="note">The tools listed here that gained the most GitHub stars in the last month.</p>
      <ul class="tools">${topTen.map((t) => row(t, true)).join("")}</ul></section>
    <section aria-labelledby="browse"><h2 id="browse" class="sr">Browse</h2>
      <ul class="doors">${groups.map((g) => `<li><a href="?g=${slug(g.name)}"><canvas data-shape="${doors[g.name][0]}" data-cells="90" aria-hidden="true"></canvas>
        <span><strong>${esc(g.name)}</strong><span>${esc(doors[g.name][1])}</span></span></a></li>`).join("")}</ul></section>
    <section class="faq" aria-labelledby="faq"><h2 id="faq" class="dotted">FAQ${dots}</h2>
      <div>${questions.map(([q, a]) => `<details name="faq"><summary>${q}</summary><p>${a}</p></details>`).join("")}</div></section>`;
}

function results(q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  // Short words must start a word, so "rag" does not match "storage".
  const tests = words.map((w) => (/^[a-z0-9]{1,3}$/.test(w) ? new RegExp(`\\b${w}`) : { test: (text) => text.includes(w) }));
  const has = (text) => tests.every((t) => t.test(text));
  const start = q.trim().toLowerCase();
  const rank = (t) => (t.name.toLowerCase() === start ? 0 : t.name.toLowerCase().startsWith(start) ? 1 : t.alt.some((a) => a.toLowerCase().startsWith(start)) ? 2 : has(t.name.toLowerCase()) ? 3 : has(t.main) ? 4 : has(t.category.toLowerCase()) ? 5 : 6);
  const found = tools.filter((t) => has(t.text)).map((t) => [rank(t), t]).sort(([a, x], [b, y]) => a - b || byStars(x, y)).map(([, t]) => t);
  return found.length ? `<h1 class="count" role="status">${plural(found.length, "result")}</h1>${list(found)}`
    : `<div class="empty"><h1 role="status">Nothing found for “${esc(q)}”</h1><p>Try a simpler word, like “video”, “notes” or “database”, or <a href="./">browse all tools</a>.</p></div>`;
}

// A row of choices that shows one small part of a long page at a time.
const tabs = (label, items) => `<nav class="abc" aria-label="${label}">${items.map(([name, url, current]) => `<a href="${url}"${current ? ' aria-current="page"' : ""}>${name}</a>`).join("")}</nav>`;

// The underrated tools, grouped by what someone wants to do. A category that is not named here
// goes to the first group that takes in the rest of its kind, so no tool is ever left out.
const purposes = [
  { name: "AI helpers", note: "Assistants, and add-ons that let them do more for you.", categories: ["Agent skills", "Coding agents", "MCP servers and tools"], rest: "AI tools" },
  { name: "AI memory and cost", note: "Help your AI remember things and use less of your limit.", categories: ["Memory and knowledge", "Token and context savers"] },
  { name: "AI safety", note: "Keep AI agents away from your files and passwords.", categories: ["Agent safety and sandboxes"] },
  { name: "Design and video", note: "Make pages, logos, pictures and videos look good.", categories: ["Design with AI", "Ready-made UI and icons", "Image, video and voice", "Photos, video and music", "Create and design"] },
  { name: "Terminal", note: "Do more by typing commands, and do it faster.", categories: ["Terminal and command line", "Package and version managers"] },
  { name: "Build and launch", note: "Test an app, put it online and keep it running.", categories: [], rest: "Developer tools" },
  { name: "Data", note: "Look through databases and see what the numbers say.", categories: ["Database apps", "Data and analytics"] },
  { name: "Everyday", note: "Handy apps for home, files and work.", categories: [], rest: "Everyday apps" },
];
const named = new Set(purposes.flatMap((p) => p.categories));
const purposeOf = (t) => purposes.find((p) => t.repo === "julyx10/lap" ? p.name === "Everyday" : p.categories.includes(t.category) || (!named.has(t.category) && p.rest === groupOf(categories.find((c) => c.name === t.category)).name));
function underratedPage(chosen) {
  const purpose = purposes.find((p) => slug(p.name) === chosen);
  // The page opens on the first pick of each group.
  const items = purpose ? underrated.filter((t) => purposeOf(t) === purpose) : purposes.map((p) => underrated.find((t) => purposeOf(t) === p)).filter(Boolean);
  return heading("Underrated", purpose?.note ?? "Good tools that more people should know about, picked by hand. Start with these, or pick what you need.") +
    tabs("Underrated tools by purpose", [["Start here", "?view=underrated", !purpose], ...purposes.filter((p) => underrated.some((t) => purposeOf(t) === p)).map((p) => [p.name, `?view=underrated&for=${slug(p.name)}`, p === purpose])]) +
    `<h2 class="sr">${purpose?.name ?? "Start here"}</h2>` + `<ul class="tools">${items.map((t) => row(t, false, true)).join("")}</ul>`;
}

// Two hundred names at once are too many, so the page opens on the best known and shows one letter at a time.
const wellKnown = ["ChatGPT", "Notion", "Slack", "Figma", "Cursor", "GitHub", "Google Photos", "Adobe Photoshop", "Zapier", "Postman", "Google Analytics", "Docker Desktop"];
const products = Map.groupBy(tools.flatMap((t) => t.alt.map((name) => ({ name, t }))), (x) => x.name);
const initial = (name) => (/[a-z]/i.test(name[0]) ? name[0].toUpperCase() : "0–9");
const byLetter = Map.groupBy([...products.keys()].sort((a, b) => a.localeCompare(b)), initial);
function alternatives(chosen) {
  const names = byLetter.get(chosen) ?? wellKnown.filter((n) => products.has(n));
  return heading("Alternatives", "Pick a product you use to see the open source tools that can replace it.") +
    tabs("Products by first letter", [["Popular", "?view=alternatives", !byLetter.has(chosen)], ...[...byLetter.keys()].map((l) => [l, `?view=alternatives&letter=${encodeURIComponent(l)}`, l === chosen])]) + `
    <h2 class="sr">${byLetter.has(chosen) ? chosen : "Popular"}</h2>
    <ul class="products">${names.map((n) => {
      const found = products.get(n).map((x) => x.t).sort(byStars);
      return `<li><a href="?alt=${encodeURIComponent(n)}"><strong>${esc(n)}</strong><span class="sr">${plural(found.length, "tool")}</span><span class="stack" aria-hidden="true">${found.slice(0, 3).map(logo).join("")}</span></a></li>`;
    }).join("")}</ul>`;
}

function detail(t) {
  const similar = tools.filter((o) => o !== t && o.category === t.category).sort((a, b) => b.alt.filter((x) => t.alt.includes(x)).length - a.alt.filter((x) => t.alt.includes(x)).length || byStars(a, b)).slice(0, 6);
  const github = `https://github.com/${t.repo}`;
  const facts = [
    ["Stars", t.stars.toLocaleString("en") + (t.month ? ` (+${t.month.toLocaleString("en")} this month)` : "")],
    ["Downloads", t.proof && `About ${compact.format(t.proof.month)} a month from ${esc(t.proof.via)}`],
    ["Built by", t.proof && plural(t.proof.people, "person").replace("persons", "people")],
    ["Issues closed", t.proof && `${t.proof.solved}%`],
    ["Replaces", t.alt.map((a) => `<a href="?alt=${encodeURIComponent(a)}">${esc(a)}</a>`).join(", ")],
    ["Licence", esc(t.license ?? "See GitHub")],
    ["Last updated", fullDate.format(new Date(t.pushed))],
    ["Started", new Date(t.created).getUTCFullYear()],
  ].filter(([, v]) => v);
  return `<article class="detail">${logo(t)}<h1 class="dotted">${esc(t.name)}${dots}</h1><p class="about">${esc(t.about)}</p>
      <p class="actions">${t.site ? `<a class="cta" href="${esc(t.site)}"><span>Visit website</span>${arrow}</a>` : ""}<a class="cta${t.site ? " second" : ""}" href="${esc(github)}"><span>View on GitHub</span>${githubMark}</a></p>
      <dl>${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl></article>
    <section aria-labelledby="similar"><h2 id="similar">More in <a href="?c=${slug(t.category)}">${esc(t.category)}</a></h2><ul class="tools">${similar.map((s) => row(s)).join("")}</ul></section>`;
}

/* ---------- routing: the URL holds all state, so every page can be shared ---------- */

// Logos arriving in the middle of a scroll make it stutter, so once the page has settled
// the ones further down are fetched too.
let settling;
function loadAhead() {
  clearTimeout(settling);
  settling = setTimeout(() => { for (const img of page.querySelectorAll("img[loading=lazy]")) img.loading = "eager"; }, 250);
}

let drawn;
function render() {
  drawn = location.search;
  const p = new URLSearchParams(location.search);
  const q = p.get("q") ?? "", alt = p.get("alt"), view = p.get("view"), sort = sorts[p.get("sort")] ? p.get("sort") : "stars";
  const category = categories.find((c) => slug(c.name) === p.get("c"));
  const tool = tools.find((t) => t.repo === p.get("tool"));
  const group = groups.find((g) => slug(g.name) === p.get("g"));
  const listing = (title, note, items, menu = "") => [title, heading(title, note, menu + sortMenu(sort)) + list([...items].sort(sorts[sort]))];
  let title = "", html;
  if (q.trim()) [title, html] = [`${q} – search`, results(q)];
  else if (tool) [title, html] = [tool.name, detail(tool)];
  else if (category) {
    const items = tools.filter((t) => t.category === category.name);
    [title, html] = listing(category.name, plural(items.length, "tool"), items, categoryMenu(groupOf(category), category));
  } else if (group) {
    const items = tools.filter((t) => group.categories.some((c) => c.name === t.category));
    [title, html] = listing(group.name, plural(items.length, "tool"), items, categoryMenu(group));
  } else if (alt && tools.some((t) => t.alt.includes(alt))) {
    const items = tools.filter((t) => t.alt.includes(alt));
    [title, html] = listing(`Alternatives to ${alt}`, `${plural(items.length, "open source tool")} with a similar purpose`, items);
  } else if (view === "underrated") [title, html] = ["Underrated", underratedPage(p.get("for"))];
  else if (view === "alternatives") [title, html] = ["Alternatives", alternatives(p.get("letter"))];
  else html = home();

  document.title = title ? `${title} · Open Pages` : "Open Pages: the best open source tools";
  document.body.classList.toggle("home", !title);
  if (search.value !== q) search.value = q;
  for (const a of document.querySelectorAll("header nav a")) {
    if (a.search === `?view=${view}` && !q) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
  page.innerHTML = html;
  window.dither?.(); // dither.js loads last and draws the first page itself
  window.drawTitles?.();
  loadAhead();
  const letters = page.querySelector(".abc"), chosen = letters?.querySelector("[aria-current]");
  if (chosen) letters.scrollLeft = chosen.offsetLeft - letters.offsetLeft - letters.clientWidth / 2 + chosen.offsetWidth / 2; // on phones the row scrolls sideways
}

function go(url, from) {
  const update = () => { history.pushState(null, "", url); shownRows = 60; render(); scrollTo(0, 0); page.focus({ preventScroll: true }); };
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return update();
  // The clicked logo grows into the one on the tool's page.
  const old = page.querySelector(".detail .logo"), clicked = from?.querySelector(".logo");
  if (clicked) { if (old) old.style.viewTransitionName = "none"; clicked.style.viewTransitionName = "logo"; }
  document.startViewTransition(update);
}

document.addEventListener("click", (e) => {
  if (e.target.id === "more") {
    // Add the new rows only, so the ones on screen are left alone.
    const first = shownRows, rows = e.target.previousElementSibling;
    shownRows += 60;
    rows.insertAdjacentHTML("beforeend", listed.slice(first, shownRows).map((t) => row(t)).join(""));
    loadAhead();
    const more = listed.length - shownRows;
    if (more > 0) e.target.textContent = `Show ${Math.min(more, 60)} more`;
    else e.target.remove();
    return rows.children[first]?.firstElementChild.focus({ preventScroll: true });
  }
  const a = e.target.closest("a");
  if (!a || e.ctrlKey || e.metaKey || e.shiftKey || a.origin !== location.origin || a.pathname !== location.pathname || a.hash) return;
  e.preventDefault();
  go(a.href, a);
});
page.addEventListener("load", ({ target }) => {
  if (!target.dataset?.repo) return;
  loaded.add(target.dataset.repo);
  target.parentNode.classList.remove("wait");
}, true);
/* ---------- dropdowns ---------- */

let opened = null, typed = "", typedAt = 0; // the button of the open menu
const optionsOf = (button) => [...$(button.getAttribute("aria-controls")).children];
function mark(option) {
  for (const o of option.parentElement.children) o.classList.toggle("active", o === option);
  opened.setAttribute("aria-activedescendant", option.id);
}
function closeMenu() {
  if (!opened) return;
  $(opened.getAttribute("aria-controls")).hidden = true;
  opened.setAttribute("aria-expanded", "false");
  opened.removeAttribute("aria-activedescendant");
  opened = null;
}
function openMenu(button) {
  closeMenu();
  opened = button;
  const list = $(button.getAttribute("aria-controls")), options = optionsOf(button), chosen = options.find((o) => o.dataset.value === button.value);
  list.style.maxHeight = `${Math.max(180, innerHeight - button.getBoundingClientRect().bottom - 24)}px`;
  list.style.setProperty("--from", `${button.offsetLeft}px`);
  list.hidden = false;
  button.setAttribute("aria-expanded", "true");
  mark(chosen);
  chosen.scrollIntoView({ block: "nearest" });
}
function pick(option) {
  const { id, value: before } = opened, value = option.dataset.value;
  closeMenu();
  if (value !== before) choose(id, value);
}
document.addEventListener("pointerdown", (e) => { if (opened && !e.target.closest(".pick")?.contains(opened)) closeMenu(); });
document.addEventListener("focusout", (e) => { if (e.target === opened) closeMenu(); });
document.addEventListener("mousedown", (e) => { if (e.target.closest("[role=listbox]")) e.preventDefault(); }); // the button keeps the focus
document.addEventListener("pointermove", (e) => { const o = opened && e.target.closest?.("[role=option]"); if (o && !o.classList.contains("active")) mark(o); });
document.addEventListener("click", (e) => {
  const button = e.target.closest("[role=combobox]"), option = e.target.closest("[role=option]");
  if (option && opened) pick(option);
  else if (button) button === opened ? closeMenu() : openMenu(button);
});
document.addEventListener("keydown", (e) => {
  const button = e.target.closest?.("[role=combobox]");
  if (!button || e.ctrlKey || e.metaKey) return;
  const open = button === opened, options = optionsOf(button), at = options.findIndex((o) => o.classList.contains("active"));
  const move = (i) => { if (!open) openMenu(button); const o = options[Math.max(0, Math.min(options.length - 1, i))]; mark(o); o.scrollIntoView({ block: "nearest" }); };
  const now = Date.now(), searching = now - typedAt < 600 && typed;
  if (e.key === "ArrowDown") open && !e.altKey ? move(at + 1) : openMenu(button);
  else if (e.key === "ArrowUp") open ? (e.altKey ? pick(options[at]) : move(at - 1)) : openMenu(button);
  else if (e.key === "Home") move(0);
  else if (e.key === "End") move(options.length - 1);
  else if (open && e.key === "PageDown") move(at + 8);
  else if (open && e.key === "PageUp") move(at - 8);
  else if (open && (e.key === "Enter" || (e.key === " " && !searching))) pick(options[at]);
  else if (open && e.key === "Escape") closeMenu();
  else if (/^[a-z0-9 ]$/i.test(e.key) && (e.key !== " " || searching)) {
    typed = (searching || "") + e.key.toLowerCase();
    typedAt = now;
    const found = options.findIndex((o) => o.textContent.toLowerCase().startsWith(typed));
    if (found >= 0) move(found);
  } else return;
  e.preventDefault();
});
function choose(id, value) {
  const url = new URL(id === "category" ? value : location.href, location.href), sort = id === "sort" ? value : $("sort").value;
  if (sort === "stars") url.searchParams.delete("sort");
  else url.searchParams.set("sort", sort);
  history[id === "sort" ? "replaceState" : "pushState"](null, "", url);
  shownRows = 60;
  render();
  $(id).focus({ preventScroll: true });
}
search.addEventListener("input", () => {
  const searching = new URLSearchParams(location.search).has("q");
  const url = search.value.trim() ? `?q=${encodeURIComponent(search.value)}` : location.pathname;
  history[searching ? "replaceState" : "pushState"](null, "", url);
  shownRows = 60;
  render();
});
$("form").addEventListener("submit", (e) => { e.preventDefault(); search.blur(); });
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.target.matches("input, textarea")) { e.preventDefault(); search.focus(); }
});
// A logo that fails to load becomes a letter.
document.addEventListener("error", (e) => {
  const t = e.target.dataset?.repo && tools.find((x) => x.repo === e.target.dataset.repo);
  if (t) e.target.parentElement.outerHTML = letter(t);
}, true);
// Links to a part of the same page change the address too, but there is nothing new to draw.
addEventListener("popstate", () => { if (location.search !== drawn) { shownRows = 60; render(); } });
$("up").addEventListener("click", () => {
  scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  document.querySelector(".brand").focus({ preventScroll: true });
});

// The header gains a line once the page moves.
const header = document.querySelector("header");
const onScroll = () => header.classList.toggle("scrolled", scrollY > 8);
onScroll();
addEventListener("scroll", onScroll, { passive: true });

/* ---------- light and dark ---------- */

const root = document.documentElement, systemDark = matchMedia("(prefers-color-scheme: dark)");
function setTheme(theme) {
  root.dataset.theme = theme;
  $("theme").setAttribute("aria-pressed", theme === "dark");
  document.querySelector("meta[name=theme-color]").content = getComputedStyle(document.body).backgroundColor;
}
$("theme").addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  try { localStorage.theme = next; } catch {}
  if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(() => setTheme(next));
  else setTheme(next);
});
systemDark.addEventListener("change", () => {
  let chosen;
  try { chosen = localStorage.theme; } catch {}
  if (!chosen) setTheme(systemDark.matches ? "dark" : "light");
});
setTheme(root.dataset.theme);

render();
