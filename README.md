# Gold Coast Motors — homepage prototype

Static prototype of the Gold Coast Motors homepage (Naperville, IL), direction E.

- `index.html` — the homepage (HTML, CSS and JS inline; GSAP 3.12.5 + ScrollTrigger, Lenis and MapLibre load from CDNs).
- `inventory.html` — inventory (SRP): grid view by default with a list/grid switch, dropdown filters on top; the first 12 of 73 cars, filters run on those 12, pagination is static.
- `vehicle.html` — vehicle page (VDP) for the 2015 Porsche 911 Carrera GTS; every card links here. Photos load from the dealer's photo CDN.
- `financing.html` — finance application (long form with a standing summary panel; `?stock=ID` preselects the car). The form sends nothing yet; the SSN field needs secure handling on the backend.
- `sell.html` — sell your car (four steps and the offer form; takes year, make, model and mileage from the homepage form).
- `services.html` — services. The four photographs in `assets/services/svc-*.webp` are the dealer's own, from its Facebook page; they show cars in the showroom, not the service work.
- `about.html`, `contact.html` — about and contact (address, open-now status, hours, map, message form).
- `privacy.html`, `terms.html` — the dealer's own legal text, word for word from gcmchicago.com (dated February 20, 2026). It still names the old Naperville address: the dealer has to confirm or update it.
- `sitemap.html` — site map.
- `assets/inner.css`, `assets/inner.js` — styles and behaviour of the inner pages (the first block of the CSS is the homepage stylesheet, unchanged).
- `assets/` — optimised images used by the page.

Open `index.html` through any static server, e.g. `python -m http.server`.

Premier listing details and the reviews are sample content for the layout; they are marked as such on the page.
