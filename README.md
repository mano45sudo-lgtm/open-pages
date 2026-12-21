<div align="center">

# Open Pages

**Find a good open source tool.**

636 useful tools, sorted by category and explained in plain words, for developers and everyone else.

[![Live site](https://img.shields.io/badge/live-open--pages-e8a200?style=flat-square)](https://open-pages.lockdd.workers.dev)
[![Tools: 636](https://img.shields.io/badge/tools-636-111111?style=flat-square)](catalog.txt)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-111111?style=flat-square)](LICENSE)
[![Hosted on Cloudflare](https://img.shields.io/badge/hosted_on-Cloudflare-f38020?style=flat-square&logo=cloudflare&logoColor=white)](#deployment)
[![Dependencies: none](https://img.shields.io/badge/dependencies-none-111111?style=flat-square)](#getting-started)
[![Contributions welcome](https://img.shields.io/badge/contributions-welcome-2ea44f?style=flat-square)](#contributing)

[**Visit the site**](https://open-pages.lockdd.workers.dev) · [Suggest a tool](https://github.com/mano45sudo-lgtm/open-pages/issues/new?template=tool.yml) · [Contribute](CONTRIBUTING.md)

<a href="https://open-pages.lockdd.workers.dev">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/dark.webp">
    <img src="docs/light.webp" alt="The Open Pages front page: a search box beside a flower made of tiny digits">
  </picture>
</a>

</div>

## Contents

- [Features](#features)
- [What counts as a tool](#what-counts-as-a-tool)
- [Getting started](#getting-started)
- [Contributing](#contributing)
- [Updating the data](#updating-the-data)
- [Deployment](#deployment)
- [Project structure](#project-structure)
- [Licence and credits](#licence-and-credits)

## Features

| Feature | What you get |
| --- | --- |
| **Top 10 this month** | The listed tools that gained the most GitHub stars in the last month |
| **Three groups** | AI tools (232), developer tools (223) and everyday apps (181), in 37 categories |
| **Alternatives** | Pick a product such as Notion or Figma and see what can replace it. 197 products so far |
| **Underrated** | Good tools that more people should know about, picked by hand and grouped by what you want to do |
| **Search** | By name, task or product. Press <kbd>/</kbd> to jump to it |
| **Links for everything** | Every page, search and filter has its own address to share |
| **Light and dark mode** | Follows your system until you choose |

## What counts as a tool

Something you can open, run or plug in to get a job done: apps, command-line tools, agents, skills and services you host yourself.

Languages, frameworks, code libraries and databases are left out on purpose, however popular they are. [`not-tools.txt`](not-tools.txt) lists what was reviewed and left out.

## Getting started

You need [Node.js](https://nodejs.org). There is nothing else to install.

```sh
git clone https://github.com/mano45sudo-lgtm/open-pages.git
cd open-pages
node serve.mjs
```

Then open <http://localhost:4173>.

The site is plain HTML, CSS and JavaScript, with no framework and no packages.

## Contributing

Open Pages is built in the open, and everyone is welcome. You don't need to code to help.

| You want to | Do this |
| --- | --- |
| **Suggest a tool** | [Fill in the short form](https://github.com/mano45sudo-lgtm/open-pages/issues/new?template=tool.yml) |
| **Report a mistake** | [Tell us what is wrong](https://github.com/mano45sudo-lgtm/open-pages/issues/new?template=problem.yml) |
| **Ask or share an idea** | [Start a discussion](https://github.com/mano45sudo-lgtm/open-pages/discussions) |
| **Add a tool yourself** | Add one line to [`catalog.txt`](catalog.txt) and open a pull request |

[**CONTRIBUTING.md**](CONTRIBUTING.md) explains each step. Please be kind: we follow a short [code of conduct](CODE_OF_CONDUCT.md).

## Updating the data

The maintainers do this after new tools are merged, so contributors don't have to. It needs the [GitHub CLI](https://cli.github.com), signed in, and Python with [Pillow](https://python-pillow.github.io) for the logos.

| Command | What it does |
| --- | --- |
| `node update-data.mjs` | Checks every project on GitHub and writes `data.js`: stars, licence, dates, the monthly top 10 and any missing logos. Reports projects that have moved, been archived or have no clear licence |
| `python shrink-logos.py` | Makes new logos smaller, and gives pale ones a dark background so they show |
| `node find-underrated.mjs` | Run after `update-data.mjs`. Helps to choose tools for the Underrated page and changes nothing on it. Looks up monthly downloads (npm, PyPI, crates.io, Homebrew, Docker Hub, GitHub), contributors and closed issues, and names good candidates that are not on the page yet. Add `--table` to see every result |
| `node check.mjs` | Checks that `catalog.txt` and `underrated.js` are well formed and that new tools are live and open source. Runs on every pull request |
| `node find-new.mjs` | Looks for popular projects that are not listed yet and writes them to `candidates.txt` for review. Adds nothing by itself |

## Deployment

The live site runs on [Cloudflare Workers](https://developers.cloudflare.com/workers/static-assets/) as static files. Sign in once with `npx wrangler login`, then:

```sh
node build.mjs
npx wrangler deploy
```

The first command copies only the files visitors need into `dist/`; the second puts them online. Any other static host can serve `dist/` too.

## Project structure

| File | What it does |
| --- | --- |
| `catalog.txt` | The list of tools, edited by hand |
| `underrated.js` | The Underrated page, picked by hand |
| `not-tools.txt` | Projects reviewed and left out |
| `licenses.json` | Licences GitHub can't identify by itself |
| `data.js` | Made by `update-data.mjs` and `find-underrated.mjs` |
| `index.html`, `style.css`, `app.js` | The site |
| `hero.js` | The flower on the front page |
| `backdrop.js` | The slowly drifting dithered light behind the page |
| `dither.js` | The dithered robot, prompt and mug |
| `title.js` | The dots in the titles: a moving wave, and a still fade in the front-page headline |
| `serve.mjs` | The local preview server |
| `build.mjs`, `wrangler.jsonc` | Hosting on Cloudflare |
| `PRODUCT.md`, `DESIGN.md` | Who the site is for, and the design rules |

## Licence and credits

The code is under the [MIT licence](LICENSE). It does not cover the tool logos, the flower video (`media/bloom.mp4`, also seen in the screenshots) or the typeface, [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk), which has its own [open licence](fonts/OFL.txt).

Tool names and logos belong to their owners. Star counts and dates come from GitHub.
