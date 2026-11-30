# Gold Coast Motors — homepage prototype

Static prototype of the Gold Coast Motors homepage (Naperville, IL), direction E.

- `index.html` — the homepage (HTML, CSS and JS inline; GSAP 3.12.5 + ScrollTrigger, Lenis and MapLibre load from CDNs).
- `inventory.html` — inventory (SRP): list view by default with a list/grid switch, dropdown filters on top; the first 12 of 73 cars, filters run on those 12, pagination is static.
- `vehicle.html` — vehicle page (VDP) for the 2015 Porsche 911 Carrera GTS; every card links here. Photos load from the dealer's photo CDN.
- `assets/inner.css`, `assets/inner.js` — styles and behaviour of the two inner pages (the first block of the CSS is the homepage stylesheet, unchanged).
- `assets/` — optimised images used by the page.

Open `index.html` through any static server, e.g. `python -m http.server`.

Premier listing details and the reviews are sample content for the layout; they are marked as such on the page.
