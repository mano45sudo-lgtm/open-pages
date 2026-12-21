# Design

Direction chosen by the user: the cleanest, most minimal interface possible.

- **Colour:** white or near-black ground, one ink, one grey, one hairline. The only accent is the amber star. Logos bring the rest of the colour.
- **Type:** Hanken Grotesk only. Sizes: 2.25 to 4rem home title, 2rem tool title, 1.375rem headings, 1rem body, 0.9375rem secondary.
- **Layout:** 1080px page, two columns of rows, one on phones. No sidebar, cards or banners. Space separates things, not boxes.
- **Tool row:** logo, name, one plain sentence, stars. Everything else lives on the tool's page.
- **Motion:** 3D shapes drawn in dithered dots (dither.js) are the site's signature. On the front page a large amber star comes in from the right edge of the window through blur, seen through a close, wide lens: near points are sharp, far points fade and blur, with one small star behind it and one out of focus in front. Layers shift with the pointer. It never runs behind the title, search or menu. A robot, a prompt and a mug mark the three groups and turn once on hover. The clicked logo grows into the tool's page. With reduced motion, everything stands still.
- **Theme:** light and dark, following the system until the visitor uses the button in the header. All colours are `light-dark()` pairs in style.css.
- **Choices:** never show the full category list at once. The front page offers three groups; the category menu lives inside them.
- **Words:** short sentences a non-developer understands.
