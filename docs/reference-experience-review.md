# Reference experience review — Kreativ Studio vs Sajjva

**Reviewed:** 7 Dec 2026, Asia/Kolkata.  
**Scope:** public web pages and available invitation previews only. No production source code was accessed or modified.

## Access and boundaries

- Reference: [Kreativ Studio invitation site](https://invites.kreativstudio.in/). Its collection lists 19 live-demo designs. I loaded all 19 public previews at a mobile viewport and reviewed the initial screen and rendered page content; automated post-opening captures were obtained for 17. Two generic opening-control scans missed their cue, so I do not claim every opening interaction was verified. This is interaction research, not permission to reuse artwork, names, copy, layout, code or brand.
- Sajjva: [sajjva.in](https://www.sajjva.in/). The public homepage exposes eight live-preview cards; all eight initial preview states were rendered. Automated attempts to activate a control inside the previews timed out, so post-click opening behavior was not verified. Its separate `/order/?t=E01` path showed a sign-in gate, so I did not enter or bypass an account. The order page’s public copy also says online ordering is being connected.
- The local uploaded project is a standalone prototype with 60 catalogue concepts and four bespoke flagships. It has no `.git` history and is not the live Sajjva repository. Nothing in this review should be read as a production-site change.

## What the reference does well

1. **Fast proof of experience:** template cards show a sample scene, and the live demo opens inside a phone-shaped frame. The visitor can see that each invitation is a long, scrollable microsite rather than just a poster.
2. **A legible opening cue:** most demos name the action on the artwork (book, palace doors, box, bell, or seal). A visible opening control lets the guest understand what to do.
3. **One-link completeness:** demos include a date/countdown, multiple events, a story, a gallery, venue directions, RSVP, calendar/share actions and a closing. Wedding previews commonly include attire/guest notes and family copy.
4. **Visual variety in the collection:** the 19 designs span painted/heritage, textile-inspired, floral/pastel, minimal and modern-luxe art directions.
5. **A consistent product path:** browse → preview → choose/order is easy to understand, with a stated price and delivery promise on the reference marketing page.

### All 19 reference preview designs reviewed

| # | Reference design | Publicly described visual/interaction direction |
|---:|---|---|
| 1 | Padharo Mhare Des | Painted Jaipur-street/heritage setting; event-led premium preview. |
| 2 | Shubh Vivah Ayodhya | Temple-door/Ayodhya story-led premium preview. |
| 3 | Wine & Blush | Wine/blush book, roses and an unrolling date treatment. |
| 4 | Rajasthani Palace | Palace-door/courtyard and lantern framing. |
| 5 | Mughal Emerald | Emerald geometric box/jaali reveal. |
| 6 | South Indian Temple | Bell and gopuram-led reveal. |
| 7 | Pastel Floral | Sage and blush book/floral direction. |
| 8 | Celestial Night | Midnight sky and illuminated stars. |
| 9 | Pichwai Lotus | Lotus/pond and Pichwai-referenced art direction. |
| 10 | Henna Art | Mehendi/paisley line-drawing direction. |
| 11 | Marigold Sunshine | Marigold/haldi palette and floral motifs. |
| 12 | Ivory Pearl | Minimal ivory and pearl details. |
| 13 | Madhubani | Mithila-referenced painted pattern direction. |
| 14 | Art Deco Noir | Black/champagne geometric and fan motifs. |
| 15 | Lavender Watercolour | Lavender wash and botanical illustration. |
| 16 | Bandhani Mirror | Bandhani/mirror-work-referenced color and tassel direction. |
| 17 | Peacock Royale | Peacock teal and opening-tail concept. |
| 18 | Vintage Wax Seal | Aged-paper book/seal reveal. |
| 19 | Tropical Beach | Rattan, palm and beach palette. |

**Preview observations:** the two higher-priced, event-led concepts have especially distinct story environments. Many of the other demos use a common long-page invitation shell and a recurring book/tassel pattern, with theme-specific artwork and colors. This is a useful reminder for Sajjva: keep shared utility components, but make each flagship’s choreography and section treatment recognizably its own.

## Sajjva public site comparison

Sajjva’s public homepage currently advertises **eight** atelier designs:

- **Engagement:** E01 The Royal Garden Romance; E02 The Ruby Royal Affair; E03 The Minimalist Love Story; E04 The Celestial Celebration.
- **Wedding:** W01 The Royal Indian Wedding; W02 The Floral Fairytale; W03 The Ivory Elegance; W04 The Midnight Maharaja.

All eight public live-preview frames loaded at mobile size. The first E01 initial frame shows an envelope/seal opening cue; the rendered page content includes a date/countdown, venue, gallery, story chapters, itinerary, family copy, RSVP, directions, sharing and a thank-you close. Other previews vary opening photography, palette and story treatment; wedding demos expose “tap to enlarge” gallery moments. The order flow is advertised as an eight-step customize/preview process, with family and event fields, photos, language and RSVP choices. **The automated opening-control click timed out for all eight**, so the post-click reveal and functioning RSVP/share backend were not verified.

**Important live-site caveats:** current public copy displays `₹1` on Sajjva’s homepage/order summary; its order-page payment step says online ordering is being connected, while the public `/order/?t=E01` route showed a sign-in gate. The homepage describes a private RSVP dashboard, while the FAQ says replies go to WhatsApp. Treat price/payment/RSVP copy as something to verify with the site owner; this review validates none of those account, payment, dashboard or backend capabilities.

Kreativ Studio’s homepage describes WhatsApp-managed fulfilment and a “ready within 12 hours” target. It lists ₹599 for most designs and ₹1,499 for Padharo Mhare Des and Shubh Vivah Ayodhya, while also using “Any template ₹599”; this is a public-copy inconsistency, not a verified checkout price.

## Original style concepts mapped to Sajjva's exact public IDs

The cues below are **principles translated into original directions**, not replicas of a Kreativ Studio design. Sajjva's live IDs and names are kept exactly as shown on its public catalogue. Priority is the four engagement experiences E01–E04; wedding directions are a short backlog, not a commitment to build eight in this pass.

| Priority | Existing Sajjva ID and name | Reference cue to adapt | Original Sajjva direction (not a copied composition) |
|---|---|---|---|
| 1 | **E01 — The Royal Garden Romance** | Floral/pastel botanical atmosphere and a strong first-frame invitation cue (Pastel Floral / Lavender Watercolour). | Keep the romantic garden character; create original garden-gate line art, a soft rose/green paper palette and a text-first opening. Use a different opening device from the current envelope preview; retain a calm, readable long-page story. |
| 2 | **E02 — The Ruby Royal Affair** | Place-led heritage framing and event-led storytelling (Rajasthani Palace / Padharo Mhare Des / Wine & Blush). | Build an original ruby-and-antique-brass courtyard frame with layered but light architecture, then use distinct event cards for each family-selected function. No copied palace, carving, book, or demo photography. |
| 3 | **E03 — The Minimalist Love Story** | Negative space and clear hierarchy (Ivory Pearl / Art Deco Noir). | Use warm ivory, a restrained ink accent, fine rules and editorial type; put names/date first and reduce decorative motion. Any geometry is redrawn and sparse, not lifted from the Art Deco demo. |
| 4 | **E04 — The Celestial Celebration** | Night-sky ambience and a recognisable opening cue (Celestial Night). | Create an original indigo-to-dusk sky with a small, abstract star-map drawn for this template; prioritize date, venue and contrast. Keep the reveal short, skippable and reduced-motion ready; do not add sacred constellations or reference artwork. |
| Backlog | **W01 — The Royal Indian Wedding** | Rich heritage atmosphere and a complete event programme. | Custom family/venue-led architecture and an editable multi-event timeline; avoid generic “royal India” symbols and do not infer a ritual order. |
| Backlog | **W02 — The Floral Fairytale** | Botanical framing and a soft, photo-led story. | Original local florals, captioned gallery and a light editorial timeline; customer wording/photos remain primary. |
| Backlog | **W03 — The Ivory Elegance** | Clean ivory stationery, high whitespace and fine detail. | Warm ivory, accessible dark text, sparing metallic accents and a clear ceremony/event layout; no reference stationery copied. |
| Backlog | **W04 — The Midnight Maharaja** | Jewel-toned night setting and warm points of light. | Original deep-green/ink scene with small lantern-like lighting and a guest-first itinerary, deliberately distinct from E04's sky treatment. |

### Scope note on IDs

The standalone workspace prototype has its own four current flagship IDs—**ME01 Royal Sakharpuda, GE02 Patola Royal Promise, ME04 Lotus of Peace, and MW07 Royal Nikah**. These are not the same IDs or titles as Sajjva's live E01–E04/W01–W04 catalogue, and the prototypes are not production migrations or one-to-one replacements. The local refinements in this review stay confined to those four existing prototype flagships. The table above is the exact-ID creative handoff for the live Sajjva catalogue; production implementation requires its source repository and approval.

## Comparison with the uploaded local prototype

| Area | Reference site | Sajjva public site | Local prototype reviewed |
|---|---|---|---|
| Catalogue surface | 19 listed live-demo concepts, category filters and phone preview | 8 atelier designs, split 4 engagement / 4 wedding | Exactly 60 registry concepts, 4 bespoke flagships, 56 concepts not claimed as finished flagship websites |
| Opening | Object-specific visual instruction and themed opening | Envelope/seal opening cue is visible in initial previews; after-click state not verified | Four original SVG choreography concepts; clear open/skip/replay, a post-open “Continue” action, reduced-motion and optional sound |
| Invitation sections | Timeline, story/gallery, maps, countdown, RSVP and close appear across demos | Rich page content includes gallery/story/events/families/venue/RSVP/close; backend behavior not verified | Shared editor preview includes schedule, story, interactive captioned photo viewer, venue, countdown, local RSVP, sharing and a closing/replay panel; four flagships now have distinct palettes and section accents |
| Customization/publishing | Marketing describes a WhatsApp order and template delivery process | Homepage advertises editing/order flow; order page is sign-in-gated | Browser-only concept; localStorage only; no production invitation URL, storage or publishing |
| Access/validation | No cultural approval inferred from visual examples | Live page is inspected; no production repository accessed | No GitHub source, repository history, or cultural/community sign-off supplied |

## Direction applied to the local template work

The valuable pattern to adapt is **“show the guest experience, not only the artwork”:** a clear, skip-ready opening; a coherent vertical invitation; event/story/gallery/map/RSVP/closing pieces; and a mobile preview that can be explored. I applied those principles only to the prototype’s existing first four flagships—**ME01, GE02, ME04 and MW07**—by adding template-specific invitation styling, a post-opening continue action, caption-aware photo viewing with keyboard navigation/focus return, and a names/host-line closing with replay. ME01's original SVG now includes the requested decorative sugar bowl. These are local prototype edits, not changes to Sajjva's public E/W catalogue. I did not copy the reference’s envelope/book compositions, photographs, exact layouts, text, branding, price structure or code.

Cultural review remains separate. The reference's demo copy or sacred/region-specific imagery is not treated as proof of authenticity or as a pattern to import. ME01's sugar bowl is decorative; family-selected Sakharpuda wording and actual gift details remain editable. GE02's weave stays labelled inspired digital art; ME04 retains its Buddhist-specific no-default-Hindu-symbols direction; and MW07 uses no generated sacred script/calligraphy and keeps the optional Urdu wordmark opt-in.

## Reviewed source URLs

- Reference landing and collection: https://invites.kreativstudio.in/
- Sajjva live homepage: https://www.sajjva.in/
- Sajjva public order flow examined without signing in: https://www.sajjva.in/order/?t=E01
