# Design

Direction chosen by the user: the cleanest, most minimal interface possible.

- **Colour:** white or near-black ground, one ink, one grey, one hairline. The only accent is the amber star. Logos bring the rest of the colour.
- **Type:** Hanken Grotesk only. Sizes: 2.25 to 4rem home title, 3.5rem every other title (smaller on phones), 1.375rem small headings, 1rem body, 0.9375rem secondary.
- **Layout:** 1080px page, two columns of rows, one on phones. No sidebar, cards or banners. Space separates things, not boxes.
- **Tool row:** logo, name, one plain sentence, stars. Everything else lives on the tool's page.
- **Motion:** the front page opens with the title and search on the left and a flower made of tiny digits (media/bloom.mp4, supplied by the user) on the right. It rises out of the page, blooms once, then keeps opening and closing a little. Its black ground is blended away, so no video frame shows; it turns to ink on white. It sinks and fades as the page scrolls. A robot, a prompt and a mug in dithered 3D (dither.js) mark the three groups and turn once on hover. The clicked logo grows into the tool's page. With reduced motion, everything stands still.
- **Theme:** light and dark, following the system until the visitor uses the button in the header. All colours are `light-dark()` pairs in style.css.
- **Choices:** never show the full category list at once. The front page offers three groups; the category menu lives inside them.
- **Header:** a sheet of glass across the full window that stays on screen, blurs what passes under it and ends in a fine lit edge. Two pages, then the GitHub mark and the theme button as quiet icons.
- **Background:** plain, with one light from the top right corner drawn as a fine ordered dither (backdrop.js). Slow swells drift out from the corner and dots fade softly as they pass; it holds still for reduced motion and stops off screen. It dims as it thins out, never runs behind the lists, and scrolls away with the page. No grain, paper or fabric textures, no patches, no full-screen patterns.
- **Corners and buttons:** near-square (4px) for the search box, menus and buttons; no pills. The two main buttons on a tool's page are the exception: small (44px high, as wide as their label), 10px corners, black and white and never amber. The first is polished ink with a lit top edge, the second is the same shape in the colour of the page: label, then icon. They brighten on hover and sink when pressed. The plain "Show more" button fills with a dithered edge on hover (media/wipe.png).
- **Titles:** every title (the headline, Top 10, FAQ, Underrated, Alternatives, groups, categories, tool names) shares one still effect: solid at the top left, it falls into a shade of square dots towards its last word (title.js). The dots only dim the letters, so every word stays easy to read. Nothing in a title moves. The ten tools of the month carry no rank numbers.
- **Loading:** until the tools arrive, the page shows its own layout in grey (the script inside main in index.html, `.skeleton` in style.css), a different one for the front page, lists, a tool and search. A slow light passes through it, and it waits a moment so quick visits never see it. Logos wait as grey squares.
- **Dropdowns:** our own, never the browser's: a square button and a list that unrolls beneath it, a tick on the current choice. Full keyboard and touch support.
- **Alternatives:** twelve well-known products first, then one letter at a time. Never the full list at once.
- **Long pages:** Alternatives and Underrated open on a short first choice and show one group at a time through the same row of tabs. Group names say what the visitor wants to do, in everyday words, with one sentence of explanation. Underrated is picked by hand (underrated.js). Its rows carry one line of proof, the monthly downloads, when they are known; the rest of the evidence is on the tool's own page.
- **FAQ:** about Open Pages itself, not open source in general. Six questions at most, at the end of the front page, one open at a time, answers of two or three plain sentences.
- **Footer:** one line: the name on the left, back to top on the right. No columns, links, figures or artwork.
- **Bottom edge:** the page melts into a gradual blur at the bottom of the window (`.melt`). It is always on and never fades; the footer line stands in front of it.
- **Words:** short sentences a non-developer understands.
