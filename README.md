# Open Pages

Find a good open source tool. 596 useful tools, sorted by category and explained in plain words, for developers and everyone else.

**Live site: https://open-pages.lockdd.workers.dev**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/dark.webp">
  <img src="docs/light.webp" alt="The Open Pages front page: a search box beside a flower made of tiny digits">
</picture>

## What's inside

- **Top 10 this month:** the listed tools that gained the most GitHub stars in the last month.
- **Three groups:** AI tools (222), developer tools (212) and everyday apps (162), split into 37 categories.
- **Alternatives:** pick a product such as Notion or Figma and see what can replace it. 197 products so far.
- **Underrated:** good tools with under 10,000 stars, all updated in the 90 days before the last check.
- **Search:** by name, task or product. Press `/` to jump to it.
- Light and dark mode, and a link for every page, search and filter.

## Run it

You need [Node.js](https://nodejs.org). There is nothing to install.

```
node serve.mjs
```

Then open http://localhost:4173.

The site is plain HTML, CSS and JavaScript, so any static host can serve it.

## Put it online

The live site runs on Cloudflare. After a change, sign in once with `npx wrangler login`, then:

```
node build.mjs
npx wrangler deploy
```

The first command copies only the files visitors need into `dist/`; the second puts them online.

## What counts as a tool

Something you can open, run or plug in to get a job done: apps, command-line tools, agents, skills and services you host yourself. Languages, frameworks, code libraries and databases are left out on purpose, however popular they are. `not-tools.txt` lists what was reviewed and left out.

## Add a tool

Add one line to `catalog.txt`, under the right `[category]`:

```
owner/repo|Name|What it does, in one short sentence.|Product it replaces, Another product
```

Leave the last part empty if it replaces nothing, but keep the `|` before it. Then update the data.

## Update the data

This needs the [GitHub CLI](https://cli.github.com), signed in, and Python with [Pillow](https://python-pillow.github.io) for the logos.

```
node update-data.mjs
python shrink-logos.py
```

The first command checks every project on GitHub and writes `data.js`: stars, licence, dates, the monthly top 10 and any missing logos. It also reports projects that have moved, been archived or have no clear licence. The second makes new logos smaller.

To look for popular projects that are not listed yet:

```
node find-new.mjs
```

It writes its suggestions to `candidates.txt` for you to review. Nothing is added by itself.

## Files

| File | What it does |
| --- | --- |
| `catalog.txt` | The list of tools, edited by hand |
| `not-tools.txt` | Projects reviewed and left out |
| `licenses.json` | Licences GitHub can't identify by itself |
| `data.js` | Made by `update-data.mjs`; don't edit it |
| `index.html`, `style.css`, `app.js` | The site |
| `hero.js` | The flower on the front page |
| `backdrop.js` | The slowly drifting dithered light behind the page |
| `dither.js` | The dithered robot, prompt and mug |
| `serve.mjs` | The local preview server |
| `build.mjs`, `wrangler.jsonc` | Hosting on Cloudflare |
| `PRODUCT.md`, `DESIGN.md` | Who the site is for, and the design rules |

## Credits

Tool names and logos belong to their owners. Star counts and dates come from GitHub. The typeface is [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk).

## Licence

The code is under the [MIT licence](LICENSE). It does not cover the tool logos, the flower video (`media/bloom.mp4`, also seen in the screenshots) or the typeface, which has its own [open licence](fonts/OFL.txt).
