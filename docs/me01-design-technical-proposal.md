# ME01 — Royal Sakharpuda
## Design and technical implementation proposal

**Status:** This ME01 proposal is paired with a local-only prototype refinement in the workspace; the live Sajjva site and any production repository remain untouched.  
**Scope:** ME01 guest experience first; this is not approval to build the dashboard, backend, publishing platform, or the remaining catalogue.

## Inspection snapshot and boundaries

I inspected the uploaded standalone prototype in the workspace, including `README.md`, `package.json`, `src/app.js`, `src/styles.css`, `src/catalog.json`, `src/templates.json`, `scripts/build_catalog.py`, the ME01 specification, and the cultural-review and architecture documents.

- The workspace contains a dependency-free HTML/CSS/ES-module prototype served by Python (`package.json` runs `python3 -m http.server`). It has no `.git` directory and no React or Next.js application.
- GitHub access is not available through the connector in this conversation, and no repository URL or source archive was provided. I therefore could **not** inspect Sajjva’s production repository, framework, routes, design system, backend, or deployment configuration. The proposal below is grounded in the uploaded prototype only; it must be reconciled with the actual repository before production implementation.
- The local ME01 registry entry already defines the Royal Sakharpuda concept, a purple/green/gold/ivory palette, Wada-inspired doors, a Paithani-inspired weave, toran, mogra, a decorative sugar-bowl motif, editable copy and a family-led ceremony caveat. The current inline SVG is original concept artwork, not a claim of authentic Wada architecture or Paithani textile.
- `src/app.js` currently renders the ME01 SVG, invitation body and local editor. `src/styles.css` provides the opening animation. The local opening has tap/skip/replay, a family-note hotspot and reduced-motion handling; sound is opt-in/off by default. The invitation body includes a story field, a simple schedule, gallery, venue, countdown and RSVP form.
- Current limitations matter: the prototype is not a public invitation service. Demo drafts and RSVP responses use browser `localStorage`; there is no production URL, secure RSVP persistence, per-invitation Open Graph rendering or server-generated social image. Events are currently simple schedule strings rather than full event records, and the content model has no event timezone.
- The updated local Chromium checks exercise responsive layouts and 32-character names, including ME01 at 320 px; the latest retimed 9-second ME01 run measured about 8.97 seconds in the sandbox. These are local prototype checks—not production, real-device, formal WCAG, screen-reader or cultural-approval evidence.

## 1. Complete guest journey

1. **Invitation is shared.** A host shares a published ME01 URL through WhatsApp. The link preview shows the couple’s names, “Royal Sakharpuda,” the main date and a ME01 cover composed from the actual invitation data and approved template artwork.
2. **Guest lands without an account.** The first viewport clearly identifies the invitation and offers “Tap to open” plus “Skip intro.” No app installation, login, autoplay audio or mandatory animation wait.
3. **Guest opens the scene.** A tap/keyboard activation opens the Wada-inspired doors. The opening is replayable, skippable and replaced by a static finished composition when reduced motion is preferred.
4. **Names and personal message appear.** Names remain readable with long-name wrapping; supplied couple photography is optional and never replaced with stock imagery. A “Continue to invitation” action is visible while the rest of the page remains scrollable.
5. **Guest reads the invitation.** Family-host line, family-approved wording, main occasion, date/time and the first event are easy to find. No ritual sequence is assumed from the template name.
6. **Guest explores the day.** The event itinerary, optional couple story and gallery, venue directions and countdown are available in a clear scroll order. Guests can skip sections without losing the main invitation details.
7. **Guest replies.** The RSVP form asks only for enabled fields, confirms submission and gives a useful error/retry state. Production responses are saved server-side and are not readable by other guests.
8. **Guest reaches a considered close.** A quiet final ME01 frame thanks the guest, repeats the couple’s names and offers share/replay actions without trapping the guest in a loop.

## 2. Screen-by-screen design

| Screen / section | ME01 treatment | Guest action |
|---|---|---|
| WhatsApp preview | Template-specific Wada/Paithani-inspired cover; couple names, title and main date; discreet SAJJVA mark. Use a generated image derived from the published invitation snapshot, not a generic collection image. | Tap the shared link. |
| Opening idle state | Deep-plum silk-like ground, closed paired doors, quiet gold glint and a plainly visible “Tap to open” button. “Skip intro” is also visible before animation begins. | Open, skip, or scroll to the invitation. |
| Opening reveal | Doors part onto a peacock-green courtyard; a woven panel sweeps across; mogra and a decorative sugar bowl settle; names resolve into a legible title frame. | Replay or open the family-note marker. |
| Couple introduction | Names first, optional couple portrait with supplied alt text, then a short customer-authored message. Keep the `&` decorative and the names as readable text. | Continue reading or scroll. |
| Main invitation | Host line, invitation copy, “Sakharpuda / engagement” heading, date and time. Family-selected wording and honorifics remain editable. | Add to calendar or continue. |
| Event itinerary | Vertical “A day with us” timeline on phones; editorial event cards or a balanced two-column layout on wider screens. Show each event’s own time and venue when supplied. | Expand an event or open its directions. |
| Story and gallery | Optional story card with a subtle woven-edge motif; responsive photo composition with captions, accessible full-screen viewer and an intentional no-photo state. | Read, view and close photos. |
| Venue and countdown | Clear venue/address and one-tap directions. Countdown uses the event’s explicit timezone and is not required to understand the date. | Open map or calendar. |
| RSVP | Calm, high-contrast form with labels, clear optional fields, validation and confirmation. | Submit or revise a reply where policy permits. |
| Closing | Ivory-to-plum finish with names, thank-you copy and restrained gold detail. No required “replay” before leaving. | Share or replay. |

The exact order is configurable per template, while the primary event/date and RSVP remain easy to locate. ME01 should feel like one invitation, not a marketing page followed by a card.

## 3. Opening animation storyboard

The initial frame is immediately usable: purple ground and closed doors are already visible, with accessible open/skip controls. The guest’s tap starts the sequence; no long prelude plays automatically.

| Time after tap | Visual beat | Motion / sound |
|---|---|---|
| 0–1.5 s | Dark purple silk-like ground; warm gold light appears and catches the door edge. | A restrained glow and line highlight; no particle field. |
| 1.5–3.5 s | Paired Wada-inspired doors open to the peacock-green courtyard. | Transform-based hinged pivot with measured easing; no costly 3D. |
| 3.5–5 s | Original Paithani-inspired fabric sweeps across and resolves as a woven border. | One controlled mask/translate pass; preserve a clear text-safe area. |
| 5–7 s | Mogra, mango-leaf toran and the decorative sugar bowl settle into view. | Short stagger; the bowl remains decorative and does not prescribe a gift or ritual. |
| 7–9 s | Couple names and family-selected language resolve; “Continue to invitation” is ready. | Fade/translate to a legible final state; details remain reachable by skip at any time. |

**Controls and state rules:**

- Before opening: semantic buttons for “Tap to open” and “Skip intro.” Keyboard Enter/Space activates the same state as touch.
- During opening: an always-visible “Skip to invitation” control resolves the scene immediately; animation cannot block page scroll or RSVP access.
- After opening: “Replay opening” and a separate, labelled family-note button are available. The note is optional and does not obscure names or controls.
- `prefers-reduced-motion: reduce`: show the finished composition without the sequence, preserve all labels and interactions, and do not require a tap to reveal critical details.
- Sound remains off by default and is not needed to understand the choreography. If a sound asset is approved later, expose a clearly labelled opt-in control and never autoplay it.
- The master brief specifies a 9-second ME01 sequence; the updated local timeline follows its 0–1.5, 1.5–3.5, 3.5–5, 5–7 and 7–9 second beats. Test on low-powered Android before setting a production target. Use transform/opacity, one active scene and a static poster/fallback.

## 4. Interaction details

- The scene’s primary instruction is text, not an unexplained hotspot. The entire primary button has an adequate touch target; artwork regions are not the only way to activate it.
- A post-opening “family note” marker can reveal a short, customer-editable line. It is not presented as a universal account of Sakharpuda customs.
- “Skip,” “Replay,” sharing and RSVP remain independently operable; closing/reopening a browser tab does not require replaying an intro to read the invitation.
- Give focus a visible indicator, announce state changes without noisy live updates, restore focus after any modal/lightbox closes, and provide a close button with a clear accessible name.
- For image viewing, support Escape, close button, keyboard next/previous where applicable, and meaningful alt text/captions. Do not put essential invitation copy only inside artwork.

## 5. Mobile layout

- Design first for 320–390 px widths, then verify 412 px and tablet widths. Use safe-area insets for controls and never pin an action over text or RSVP fields.
- Keep the opening stage tall enough to read as a scene but short enough that the title and “Continue” affordance are discoverable without a long forced scroll. Maintain a deliberate focal crop of the door/arch artwork at narrow widths.
- Use one-column invitation sections, a vertical itinerary and full-width RSVP fields. Let names wrap naturally; use responsive type rather than clipping, horizontal scrolling or shrinking below a readable floor.
- Use a minimum 44 CSS-pixel target for primary scene actions and comfortable spacing for secondary controls. Do not place multiple controls on top of the names.
- Verify portrait/landscape, 200% zoom, on-screen keyboard, reduced motion, low bandwidth and real iOS Safari/Android Chrome. The current workspace checks are Chromium emulation only.

## 6. Desktop layout

- Center the opening scene in a generous editorial canvas with the complete door composition visible; keep interaction instructions close to the scene, not in a distant page header.
- After opening, use a readable text column with a wider image/event region where appropriate. Do not make guests scan a cramped two-column editor-style interface; the public invitation should contain no customize controls.
- Keep the max text measure comfortable, use whitespace rather than decorative clutter, and let the itinerary/gallery move into a deliberate two-column arrangement only when the viewport allows it.
- Test keyboard order, browser zoom and wide desktop breakpoints; ensure the mobile scene’s key details remain present in desktop artwork rather than using a separate generic cover.

## 7. Artwork requirements

**Already present as a starting point:** an inline ME01 SVG in `src/app.js` contains a plum background, Wada-inspired arch/door panels, a peacock-green courtyard, a geometric weave, toran leaves, mogra and a decorative sugar-bowl motif. The existing artwork can be refined rather than discarded.

**Needed for a polished release:**

- Break the illustration into named, independently animatable layers: ground, outer arch, left/right doors, courtyard, inner arch, woven band, toran, mogra, decorative sugar bowl, title-safe area and frame.
- Draw an original, reviewable Wada-inspired elevation and textile-inspired border. Keep the craft description “Paithani-inspired digital artwork”; do not imply authentic cloth, artisan collaboration or a documented historic reconstruction.
- Create a dedicated social/cover composition and static reduced-motion poster from the same approved source layers, with safe crops for 1200×630-style social previews and portrait mobile screens.
- Provide vector source, color variants only where the ME01 art direction permits them, alt text, creator/licence record, version/hash, contrast review and a clean no-photo state.
- Keep the requested sugar bowl as a decorative visual motif. Do not encode it as a required gift or imply a universal exchange; actual gift details and ceremony wording remain customer-editable and family-reviewed.

No couple photographs, licensed stock, Sajjva brand asset kit, final logo lockup or final ME01 static poster were supplied in the inspected prototype. The current vector artwork is original prototype art but has not received craft/community sign-off.

## 8. Typography and color system

**Palette starting point from the ME01 registry:** deep plum `#291536`, peacock green `#146A60`, antique gold `#C6A35E`, warm ivory `#F2E9D8`, plus a darker readable ink color. Use gold as an accent, not as small body text on ivory. Confirm contrast for every interactive state.

**Typography proposal:** pair a restrained editorial serif for couple names/section titles with a highly readable sans for event facts, instructions and forms. For Marathi/Devanagari, choose and license a font with tested shaping and line breaks; the inspected workspace contains an Urdu Nastaliq subset but no dedicated Devanagari font. Keep names and ceremony copy as real text, not baked into artwork. Proof Marathi, Hindi and English strings with a fluent reviewer before publication.

Use a small set of roles—display, section heading, body, metadata and form label—with fluid sizing and generous line height. Do not use letter spacing that damages Devanagari shaping or Urdu/RTL behavior.

## 9. Invitation section layout

Recommended ME01 order:

1. Couple names and optional portrait/story hook.
2. Family/host line and the main invitation message.
3. Main Sakharpuda date/time, with ceremony wording selected by the host.
4. Event itinerary, each event as a separate record.
5. Optional couple story and photo gallery.
6. Venue, full address and directions.
7. Main-event countdown, if enabled.
8. RSVP with enabled questions and confirmation.
9. Thank-you/share close.

The user can change section order only among supported, designed layouts. An omitted story/gallery/countdown should collapse cleanly rather than leave empty placeholders. Family copy is editable and is not machine-translated into ceremonial language.

## 10. Customer editing fields

For ME01, expose ordinary host-facing fields—not developer settings:

- Couple names/order, optional couple portrait(s), alt text, family/host line and invitation message.
- Main event title, date, start time and explicit event timezone; optional RSVP deadline.
- Repeatable event records: event name, date, start/end time, venue, address, directions URL, optional description, dress code and optional event image/caption. Allow add/remove/reorder and validate required fields.
- Couple story, gallery images, captions, alt text and crop positions.
- Invitation language, with a clear note that customer-supplied ceremonial wording is not automatically translated.
- Optional countdown toggle, RSVP enable/disable, attendance choice, party size, event attendance, optional dietary preferences, optional note and customer-defined questions.
- Optional share title/description; preview generated from the actual published names/date/artwork, with controls for privacy-safe text.
- Permitted ME01 display choices only (for example, choose from approved layout variants); the sugar bowl remains a decorative part of this requested art direction, not a required real-world gift. Avoid arbitrary color controls that break the design.

The existing prototype has name, family line, message, date/time, single venue/address/city, a simple text schedule, story, up to three photos and basic RSVP fields. It does **not** yet model per-event end times, venues, event-level maps/dress codes, guest event selection, dietary preferences or customer-defined RSVP questions.

## 11. Component and template architecture

Keep template art, choreography, content and publishing data separate. A future implementation can express the following boundaries without assuming a new framework:

- **ME01 template configuration:** stable ID `ME01`, immutable version, metadata, tokens, supported layout variants, section order, asset references, opening state definitions and review status.
- **ME01 scene module:** only ME01 art layers and choreography; receives names/short line as text slots and emits semantic state callbacks. It does not own RSVP persistence or global navigation.
- **Shared invitation renderer:** accessible section components for invitation facts, event timeline, gallery, venue, countdown, RSVP and closing. Each template supplies layout/tokens rather than copying unrelated data logic.
- **Invitation content schema:** couple, host copy, events, media, locale/timezone and RSVP settings. Validate at editor save and publish boundaries.
- **Editor preview adapter:** customer edits update a preview using the same renderer and versioned template configuration as the guest page.
- **Published snapshot:** invitation content plus `templateId`/`templateVersion`, media references and locale. A template update must not silently change a published invitation.
- **Metadata/image renderer:** a server/edge route generates Open Graph title, description and template-specific image from the published snapshot; it never exposes draft data or RSVP information.

In the current prototype, SVG and template-specific logic sit inside the large `src/app.js`, and the registry lives in generated JSON. For the standalone prototype, a cautious ME01 refactor can remain in its existing vanilla ES-module stack. React/Next.js should only be chosen after access to the actual repository confirms that stack or an approved migration decision is made.

## 12. Technical implementation plan

1. **Repository gate:** obtain the actual Sajjva repository URL or source archive, branch and permission to inspect. Record framework, routes, design tokens, existing invitation flow, storage, auth and deployment. Do not replace files before this audit.
2. **ME01 design sign-off:** agree the guest flow, mobile/desktop wireframes, section order, copy slots, open/skip/replay behavior, asset list and review gates. Keep the current four-flagship scope decision intact.
3. **Asset preparation:** refine the existing ME01 SVG into documented layers; prepare cover/poster crops and alt text; obtain logo/font licences and community/craft review before any authenticity language.
4. **Content contract:** define validated invitation/event/timezone/RSVP schemas and allowed text limits. Preserve family-supplied copy and optional ceremony choices.
5. **ME01 renderer:** implement the template-scoped scene and shared section layouts in the confirmed stack. Verify long names, missing-photo and missing-story states, reduced motion and no-audio operation.
6. **Editor integration:** wire only host-visible ME01 fields to the same preview renderer; add event add/remove/reorder and RSVP configuration only when included in the approved scope.
7. **Production publishing later:** server-render the public invitation and per-invitation Open Graph image from a published snapshot; add secured media and server-side RSVP only after backend/auth/storage design and security review. These services are not present in the inspected prototype and are not part of this first proposal implementation.
8. **Release gate:** complete functional, accessibility, performance, device, privacy and cultural checks before any production rollout. No deployment or push is authorized by this proposal.

## 13. Testing plan

### Guest-flow and content

- Open ME01 by touch, keyboard and direct link; test opening, skip from idle/during animation, replay, family-note toggle and back/close behavior.
- Verify that names, host line, message, dates and all event fields update from the editor and render safely in the guest view.
- Test minimum/maximum names, long family copy, long venue/address, empty optional sections, zero/one/multiple events and no-photo/photo-present states.
- Verify repeatable event reorder, event-specific maps, calendar export and RSVP answers for enabled events/questions.
- Confirm duplicate RSVP handling, confirmation, server validation, privacy boundaries and authorized owner visibility in a production environment; localStorage testing is not proof of secure persistence.

### Layout, motion and accessibility

- Viewport matrix: 320, 360, 390, 412, tablet and desktop; portrait/landscape and 200% zoom.
- Reduced-motion state, screen-reader reading order, keyboard-only flow, visible focus, modal/lightbox restoration, form errors and contrast.
- Check real iPhone Safari and Android Chrome, plus a lower-powered Android device; record frame drops and asset transfer sizes. Current Chromium sandbox metrics are not a 60-fps/device guarantee.
- Verify Marathi/Devanagari and any other enabled script with licensed fonts and a fluent proofreader; test line wrapping, punctuation, RTL isolation where relevant and date/time formatting.

### Sharing and production boundaries

- Test real WhatsApp/iMessage/social unfurlers against a published ME01 URL. Verify the preview image includes the correct couple names/title/date and is not a generic placeholder.
- Ensure no draft, private photo URL, guest list or RSVP data leaks through HTML metadata, image URLs, caching or public APIs.
- Test IANA timezone handling across a guest device set to a different timezone, daylight-saving boundaries where applicable, and date-only events.
- Run accessibility and performance audits on the actual production build after repository integration. Do not treat the current local audit as production sign-off.

## Missing assets and requirements before implementation

1. **Actual repository access:** provide the Sajjva GitHub URL or upload a source archive and identify the approved branch. GitHub integration is unavailable in this chat; the local folder has no Git history.
2. **Wishlys reference:** provide the exact URL or screenshots if you want a specific experience review. The prompt’s principles are enough for this proposal, but no reference page/artifact was present to inspect.
3. **Brand kit:** approved SAJJVA logo/wordmark, usage rules, brand typography and any licensed font files. The prototype’s “S” mark is not a supplied production logo.
4. **ME01 content:** actual couple names/order, family/host line, approved invitation wording, date/time/timezone, event list, addresses, RSVP deadline and customer questions. Demo values in the prototype are placeholders.
5. **Original assets and rights:** final ME01 artwork approval, any couple photographs and consent, static share cover/poster, creator/asset licence records and alt text. Current inline SVG is concept art, not cultural or craft approval.
6. **Reviewers:** a Maharashtra/Marathi Sakharpuda-informed reviewer, language proofreader and—if the named textile/craft treatment remains—an appropriate craft reviewer. Confirm family-approved ritual wording, gift details and appropriateness of the decorative bowl artwork.
7. **Production requirements:** hosting/runtime and publishing route, approved backend/auth/media storage, RSVP retention/privacy policy and who can access responses. These cannot be inferred from this prototype.
8. **Timezone rule:** decide whether event timezone is selected by the host or derived from the venue, and how it is displayed to guests. The current content model does not store one.

## Recommendation / decision requested

Approve or revise the ME01 guest flow, visual direction and section order first. Before production implementation, provide repository access and the missing brand/content/review inputs above. Until then, keep this as a proposal based on the standalone prototype; do not infer production architecture, cultural approval or launch readiness from it.
