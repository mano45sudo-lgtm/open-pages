# Contributing to Open Pages

Thank you for helping people find good open source tools. You don't need to code to take part.

## Suggest a tool

[Fill in the short form](https://github.com/mano45sudo-lgtm/open-pages/issues/new?template=tool.yml). We look at every suggestion.

## Add a tool yourself

You change one line in one file, and you can do it on GitHub without installing anything.

1. Open [`catalog.txt`](https://github.com/mano45sudo-lgtm/open-pages/edit/main/catalog.txt) and search it to make sure the tool is not there yet.
2. Find the `[category]` it belongs to and add a line under it:

   ```
   owner/repo|Name|What it does, in one short sentence.|Product it replaces, Another product
   ```

   For example:

   ```
   flawiddsouza/Restfox|Restfox|Simple API testing app that works offline.|Postman
   ```

   If it replaces nothing, leave the last part empty but keep the `|` before it.
3. Open a pull request. A check tells you within a minute if something needs fixing.

That's all. Leave `data.js` and `logos/` alone: we update stars, dates and logos after merging.

## What we list

- **Something you can use.** You can open it, run it or plug it in to get a job done. Frameworks, languages, code libraries and databases are left out, however popular they are.
- **Open source.** It has an open licence. "Free for personal use" does not count.
- **Alive.** It is not archived, and somebody still looks after it.
- **Useful to more than a few people.** Around 1,000 stars is a good sign, but tell us if a smaller tool deserves a place.

Your own tool is welcome. Just say that it is yours.

[`not-tools.txt`](not-tools.txt) lists projects we looked at and left out. If you disagree with one, open an issue.

## Write the description

- One plain sentence that somebody outside tech can follow, under 90 characters, with a full stop.
- Say what it does for the person using it, not how it is built.
- No "best", "powerful" or "blazing fast".

| Instead of | Write |
| --- | --- |
| A blazing fast, Rust-based terminal HTTP client. | Sends web requests with short, friendly commands. |

## The Underrated page

We pick these by hand: good tools that more people should know about. We look for ones with fewer stars that people really use and that are well looked after.

To propose one, add its `owner/repo` to [`underrated.js`](underrated.js) in a pull request and say why it deserves the place. It has to be in `catalog.txt` too. The maintainers decide what goes on the page.

## Change the site

You need [Node.js](https://nodejs.org) and nothing else.

```sh
git clone https://github.com/mano45sudo-lgtm/open-pages.git
cd open-pages
node serve.mjs
```

Open <http://localhost:4173>. The site is plain HTML, CSS and JavaScript, and we would like to keep it that way.

- Read [`DESIGN.md`](DESIGN.md) first. The look is minimal on purpose.
- For anything bigger than a small fix, open an issue before you start, so no work is wasted.
- Look at your change in light and dark mode, and at phone width.
- Keep a pull request to one thing.

## Licence

By contributing, you agree that your work is shared under the [MIT licence](LICENSE).
