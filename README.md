# SAJJVA — Digital Atelier

The production-ready Vite build for SAJJVA's premium Indian wedding and engagement invitation collection. It turns the supplied atelier prototype into a deployable site for `sajjva.in`, with a Vercel build, production asset handling, SEO metadata and secure response headers.

## Integration boundary

- The site is intentionally self-contained: the 60-template catalogue and original vector artwork ship with the frontend, so the landing page does not depend on a runtime API.
- The editor, invitation preview, RSVP demo and “My studio” workspace still use browser `localStorage`. They are a functional product demo, not yet a customer account, hosted publishing or payment system.
- `db/schema.sql` remains a reviewed Supabase/Postgres reference. It is not executed automatically and no service-role key is included in the browser bundle.
- The existing order/payment backend must remain a separate integration gate until its repository and production API contracts are reviewed. This build does not claim payment confirmation or production customer-data persistence.
- Cultural, language, accessibility, security and payment review gates remain documented in `docs/cultural-review.md` and `docs/architecture.md`.

## Prototype contents

- **Exactly 60 retained template IDs and names:** 30 engagement and 30 wedding, across Maharashtra, Gujarat, North India and South India, covering Hindu, Buddhist, Muslim and Christian concepts. The generator asserts the full catalogue and featured set.
- **Four bespoke flagship scenes first:**
  - **ME01 Royal Sakharpuda** — Wada-inspired threshold, Paithani-inspired woven geometry, mango-leaf toran, mogra and original decorative sugar-bowl vector art; ceremony/gift wording stays family-led.
  - **GE02 Patola Royal Promise** — original double-ikat-inspired thread alignment, Gujarati toran and haveli-inspired frame.
  - **ME04 Lotus of Peace** — water, a lotus and correctly tapered Bodhi leaves; no default Hindu iconography.
  - **MW07 Royal Nikah** — restrained geometric art, arch and lantern; the typeset Urdu `نکاح` wordmark is opt-in, uses a local Nastaliq subset and is not generated calligraphy.
- **Collection:** filter/search by occasion, region, community and text; a featured-story rail; responsive landing page; original vector art directions for all 60 concepts.
- **Invitation editor/demo:** editable names, host line, date/time, venue/address/city, message, story, schedule and locale; up to three locally compressed photos with 5-position crop controls, reorder/remove actions and descriptions required before local publishing.
- **Guest utilities:** countdown, directions, `.ics` download, WhatsApp share link, QR SVG and preview SVG; RSVP form; local guest-response table/CSV export; local draft/published-preview, edit/duplicate/delete and local view/RSVP counts. The four flagships have a clear continue action, a distinct closing/replay treatment and a caption-aware photo lightbox with keyboard arrows and focus restoration.
- **Localization:** guest-facing invitation labels, RSVP, date/time and share/countdown controls have 12 requested locale options: English, Marathi, Gujarati, Hindi, Tamil, Telugu, Kannada, Malayalam, Punjabi, Urdu, Bengali and Assamese. Urdu invitations use RTL. Invitation/religious copy remains customer-supplied; localization is not a translation/cultural approval claim. Editor and marketing chrome remain English in this prototype.
- **Documentation:** 33-point generated spec for each template; cultural review protocol; production architecture/security recommendation; reference Postgres schema.

## Run locally

Node.js 20.19+ (or Node.js 22.12+) and npm are required for the Vite build. Install dependencies once, then start the development server:

```bash
npm install
npm run dev
```

Then open `http://localhost:4173`. For a production-equivalent local check:

```bash
npm run build
npm run preview
```

To regenerate the catalogue, browser registry and specs after changing the source:

```bash
npm run catalog:build
```

To run the collection/specification assertions:

```bash
npm run qa
```

## Deploy to sajjva.in

The repository is configured for Vercel:

- **Framework:** Vite
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Local development:** Vite listens on `0.0.0.0:4173`, including the preview host used by Arena
- **Caching/security:** `vercel.json` applies immutable caching to built assets and baseline browser security headers

Push the current branch to GitHub, then deploy it as a preview before promoting it to the `sajjva.in` production domain. The production deployment should be promoted only after reviewing the existing Sajjva order/payment flow and confirming the intended homepage replacement or route-level integration.

## Validation status

- Passed: exactly 60 unique IDs, 30/30 occasions, all four regions and all four featured IDs; generator, Python compilation, JavaScript syntax and catalog QA pass.
- Passed: all 60 templates carry every initial locale in `supportedLanguages`; detailed regional language guidance remains separately recorded.
- Passed: Chromium smoke covers filters/search, open/skip/replay/hotspot/continue flows, personalization, locale switching, couple-story editing, photo upload/crop/reorder/alt-text gate, captioned lightbox/keyboard navigation/focus return, closing names and replay, local draft/RSVP/dashboard, local hash route, Urdu RTL, reduced motion and responsive layouts at 320/360/390/412 px. It also verifies the bespoke ME01 family-led sugar-bowl note, GE02 three mirror-detail targets and visible selected-detail highlight, ME04 lotus/Bodhi family-note states without supplied religious quotations, and MW07 lantern/geometry controls. Maximum-length names were checked in both the opening stage and invitation body at 320/390 px; the body names stay compact, within bounds and clear of the event line/divider. No page or console errors were observed.
- Passed: refreshed reduced-motion captures for all four flagships at desktop and 390 px mobile, plus 320 px maximum-name captures. At 320 px, stage names are 20 px and invitation-body names 22 px; no horizontal overflow, name/content overlap or scene-note overlap was detected.
- Passed: the four flagship openings follow the master brief's 9-second timelines; the latest full-motion Chromium run measured 8.97–9.06 seconds. Skip/replay and reduced-motion openings work.
- Passed: local Chromium keyboard smoke for open/Tab/focus-visible, scene-note toggle, Escape close and focus restore; visible interactive controls in each flagship's accessibility tree had names. An invisible scene hotspot was found and is now disabled until the opening is complete.
- Indicative only: the latest local audit reported about 233 ms DOMContentLoaded, 399 KB of resource bodies including the opt-in Urdu font, zero observed long tasks/layout shifts. These are sandbox measurements, not production or low-end-device benchmarks.
- **Creative review is pending:** the previously referenced ten-category scorecard/report is not present, and no numeric creative-quality scores have been assigned. Automated checks are not a substitute for human creative review; user review of the four flagships is pending.
- **Still not performed:** physical Android/iOS, low-end-device, real screen-reader/user, formal WCAG 2.2 AA/contrast, production security, payment and end-to-end testing. Cultural reviewers have not signed off any template; see `docs/cultural-review.md`. Cultural approval remains separate from creative and technical checks.

Start the app first. If Python Playwright/Chromium are not already installed, run `python3 -m pip install playwright` and `python3 -m playwright install chromium`. Then run `python3 scripts/browser_smoke.py`, `python3 scripts/capture_final_audit.py`, `python3 scripts/full_motion_audit.py` or `python3 scripts/a11y_perf_audit.py` as needed.

## Project map

- `index.html`, `src/app.js`, `src/styles.css`, `src/locales.js` — Vite-powered atelier frontend.
- `src/catalog.json` — compact client-loadable registry; excludes long per-template specifications.
- `src/templates.json` — complete generated catalogue, including each 27-field specification object.
- `scripts/build_catalog.py` — source-of-truth IDs, content and spec generator.
- `scripts/qa_catalog.py` — exact-ID, distribution, language and spec integrity assertions.
- `scripts/browser_smoke.py` — repeatable Playwright/Chromium product smoke test.
- `scripts/capture_final_audit.py`, `scripts/full_motion_audit.py`, `scripts/a11y_perf_audit.py` — reduced-motion visual capture/geometry checks, full-duration timing and pragmatic keyboard/accessibility/performance checks.
- `audit-assets/` — before/after desktop and mobile screenshots, note/wordmark states and machine-readable test metrics.
- Human creative scorecards for the four flagships have **not** been completed; no report file or numeric scores exist yet. Cultural review remains a separate gate.
- `docs/template-specifications.md` — full, human-readable 33-point specification for all 60 templates.
- `docs/reference-experience-review.md` — side-by-side public-site findings and original style concepts mapped to Sajjva's exact E01–E04/W01–W04 names; live Sajjva remains unmodified.
- `docs/cultural-review.md` — source notes, limitations and required human approvals.
- `docs/architecture.md` — production module, route, privacy and performance recommendation.
- `db/schema.sql` — reference PostgreSQL/Supabase schema and RLS policies; **not executed**.

## Prototype and production boundaries

Drafts, photos, RSVP replies, demo links, view counts and share state use this browser's `localStorage`. The “published” state is local only; it does not create a public invitation on `sajjva.in`, and the URL is not a production invitation URL. There is no account system, server database, real customer isolation, hosted storage, production analytics, payment service, invitation delivery or live deployment.

The four flagship openings have bespoke scenes. The other 56 have distinct registry-level concepts, regional notes, palettes, motifs and storyboards, plus procedural cover art; they are **not yet 56 finished, bespoke, launch-ready invitation pages**. The specifications keep this boundary explicit.

## Cultural, language and launch review gates

Research notes are starting points, not cultural certification. All templates need reviewers knowledgeable in the exact community/locality and language—and, for Christian templates, denomination; Buddhist practice is not universal; Muslim family ceremony and script choices are customer-led. Do not publish fabricated calligraphy or unreviewed sacred/religious copy. The Urdu word in MW07 is Unicode typesetting, not calligraphy. Patola, Paithani, Phulkari, Kanjeevaram and Kasavu art is labelled as inspired digital illustration, not authentic handwoven cloth. See [`docs/cultural-review.md`](docs/cultural-review.md).

Before expanding the integration, inspect the actual existing Sajjva source repository and preserve its order, account and payment features. Before a full customer launch, complete knowledgeable cultural and script review, real browser/mobile/accessibility tests, security and privacy review, payment verification and production deployment work. See [`docs/architecture.md`](docs/architecture.md) and [`db/schema.sql`](db/schema.sql).
