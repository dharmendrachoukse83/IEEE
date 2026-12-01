# ETIESF-2027 conference website

Static website for the International Conference on Emerging Technologies and Innovations in Engineering
for a Sustainable Future (ETIESF-2027), 23–24 September 2027, SKITM Indore.
Technically Sponsored by IEEE Madhya Pradesh Section.

## Updating content: edit `assets/config.js`
Every date, deadline, fee, bank detail, contact email and link on all pages, and in the chat assistant,
comes from this one file:

| Setting | What it controls |
|---|---|
| `conferenceStart` / `conferenceEnd` | Countdown, dates everywhere. Add a time (`"2027-09-23T09:30"`) to show session timings. |
| `deadlines` | All deadline dates, the timeline, the "Next deadline" bar, FAQ and assistant answers. |
| `deadlineNote` | The "dates are tentative" note. Set to `""` when dates are final. |
| `fees`, `gstNote`, `extraPage`, `travelSupport` | Fee table, FAQ, assistant. |
| `bank` | Payment details (ICICI Bank account). Add `swift` for foreign payments. |
| `contactEmail` | Contact form, footer, assistant. Change to the official conference email when created. |
| `links.registration`, `links.submission` | "Register" and "Submit" buttons. Until set, they show a "opens soon" message. |
| `links.linkedin` etc. | Social buttons stay hidden until a link is added. |
| `formEndpoint` | Optional form service (e.g. Formspree). When empty, the contact form opens the visitor's email app. |
| `showPendingSpeakers` | `true` shows the invited speakers (keep `false` until they confirm). |
| `showDraftSchedule` | `true` shows the detailed programme from `schedule` (keep `false` until final). |
| `pdfExpressId` | IEEE PDF eXpress conference ID once IEEE provides it. |
| `highlightPlaceholders` | Yellow highlighting of any remaining `[BRACKETED]` text. Set `false` before going live. |

Other text (About, Call for Papers, committees, policies) is edited in `src/pages/` (see below).
The chat assistant's topics are in `assets/chatbot.js` (`TOPICS`).

## Editing pages: `src/` + `tools/build.py`
The parts shared by every page (head, logo band, menu, footer, scripts) live once, in `src/template.html`.
Each page's own content is in `src/pages/<page>.html` (its title and description are at the top).
After editing either, run from this folder:

    python3 tools/build.py

It rewrites the `.html` pages, `sitemap.xml` and `robots.txt`. Do not edit the top-level `.html` files by hand;
the next build overwrites them. Menu items and the site address (`SITE_URL`) are set at the top of `tools/build.py`.

## Before going live
1. Add `bank.swift` in config.js if you accept foreign payments (ask ICICI Bank, VCC Branch, for the SWIFT code).
2. Add registration and submission links when ready.
3. Set `SITE_URL` in `tools/build.py` to the site address and run `python3 tools/build.py`. This fills in
   sitemap.xml, robots.txt, canonical links and the social-sharing preview (`assets/img/og-image.jpg`), and makes
   the 404 page work at any address. If the site is in a sub-folder, include it (e.g. `https://www.skitm.in/etiesf2027`).
4. Have the Privacy Policy and Terms reviewed by the Institute; publish the refund policy (registration.html, "Refund and cancellation").
5. Add the Joint Secretary's name (Patrons, speakers.html) and confirmed speakers.
6. Set `highlightPlaceholders: false`.

## Hosting
Upload the contents of this folder (keep the structure) to any web host: college server/cPanel (`public_html`),
Netlify Drop, or GitHub Pages. No database is needed. Use HTTPS. The `src/` and `tools/` folders are only for editing
and need not be uploaded (robots.txt keeps search engines out of them if they are).
To show the custom "page not found" page: on Apache/cPanel add `ErrorDocument 404 /404.html` to `.htaccess`
(use the sub-folder path if there is one); Netlify and GitHub Pages use `404.html` automatically.

## Files
index, about, call-for-papers, program, speakers, registration, venue, faq, contact, privacy, terms, 404 (.html);
favicon.ico; assets/fonts/ (Inter, Manrope, IBM Plex Mono, self-hosted, OFL licence); src/ and tools/ (page generator,
`tools/make_images.py` for favicon.ico and the sharing image); assets/style.css, assets/main.js, assets/chatbot.js, assets/config.js, assets/motion.js, assets/bgfx.js, assets/home3d.js, assets/hero3d.js, assets/viz3d.js, assets/fx.js, assets/lottie/, assets/vendor/, assets/img/; sitemap.xml; robots.txt.

## 3D graphics and animation
| File | What it does |
|---|---|
| `assets/hero3d.js` | Home 3D scene (Three.js): particle globe that converges on load, wireframe spheres, holographic rings, network arcs, metallic shapes, glass cubes. Drag to spin, click to burst. |
| `assets/viz3d.js` | "Explore the technologies" section: particles morph between AI brain, neural network, circuit board and globe. |
| `assets/home3d.js` | Loads the 3D only on capable desktops, after the intro; runs the visualization tabs and the Swiper track carousel (both move only when the visitor chooses). |
| `assets/motion.js` | GSAP + ScrollTrigger + SplitText: preloader (with Lottie), page transitions, smooth scrolling, scroll reveals, text masking, image clipping, parallax, horizontal timeline, magnetic buttons, 3D card tilt. |
| `assets/bgfx.js` | Canvas backgrounds: circuit board with flowing electrons (timeline band), particle network (inner page headers). |
| `assets/fx.js` | Fallback animations if GSAP cannot run. |

**Performance tiers** (decided automatically in each page's `<head>`):
- **full**: desktop with a mouse, WebGL, at least 4 CPU cores and 4 GB memory → full 3D.
- **lite**: phones, tablets, low-power or no WebGL → animated SVG/CSS versions of the 3D graphics; Three.js is never downloaded.
- **static**: visitor has "reduce motion" turned on → no animation, all content shown immediately.
To preview a tier, add `?fx=full`, `?fx=lite` or `?fx=static` to the page address.

3D scenes pause when off-screen or in a background tab. The opening loader shows once per visit on desktop only
(at most about 1.5 s; the page heading is never hidden); phones go straight to the content. Later pages use a 0.3 s transition.

**Pause animations**: a button in the "Next deadline" bar, the mobile menu and the footer stops all moving graphics
(3D, backgrounds, looping CSS animations, page transitions, tilt effects) and is remembered on that browser.
This meets WCAG 2.2.2 (Pause, Stop, Hide). Fonts are served from this site; the site makes no requests to other servers.
Library licences: `assets/vendor/LICENSES.txt`.
