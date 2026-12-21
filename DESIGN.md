# Design

Direction chosen by the user: the cleanest, most minimal interface possible.

- **Colour:** white or near-black ground, one ink, one grey, one hairline. The only accent is the amber star. Logos bring the rest of the colour.
- **Type:** Hanken Grotesk only. Sizes: 2.25 to 4rem home title, 2rem tool title, 1.375rem headings, 1rem body, 0.9375rem secondary.
- **Layout:** 1080px page, two columns of rows, one on phones. No sidebar, cards or banners. Space separates things, not boxes.
- **Tool row:** logo, name, one plain sentence, stars. Everything else lives on the tool's page.
- **Motion:** the front page opens on a field of crisp round dots (hero.js) across the full width. Dots swell into an amber star, star-shaped ripples travel outward, and dots grow near the pointer. The field clears around the title and search. In the title, a small window shows three goat photos in turn (GOAT, greatest of all time). A robot, a prompt and a mug in dithered 3D (dither.js) mark the three groups and turn once on hover. The clicked logo grows into the tool's page. With reduced motion, everything stands still.
- **Theme:** light and dark, following the system until the visitor uses the button in the header. All colours are `light-dark()` pairs in style.css.
- **Choices:** never show the full category list at once. The front page offers three groups; the category menu lives inside them.
- **Words:** short sentences a non-developer understands.
