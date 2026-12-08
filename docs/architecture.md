# SAJJVA production architecture recommendation

## Repository/site discovery

The supplied workspace was empty, so there was no framework, routing, component library, database, authentication system, deployment setup or design system to preserve locally. The public site at `sajjva.in` currently has an 8-design landing collection and a multi-step order/customization flow. Its payment screen says online ordering is being connected. This proposal is therefore **an additive production direction**, not a claim about the deployed site's internals and not permission to replace it.

The runnable prototype in this workspace is deliberately dependency-free HTML/CSS/ES modules. It is useful for validating collection discovery, flagship openings and personalization before choosing a production migration path.

## Recommended production stack (subject to repository inspection)

- **Frontend / rendering:** Next.js App Router + TypeScript. Server-render public invitation routes for fast first paint, reliable Open Graph metadata and direct-link previews. Keep the collection and owner dashboard authenticated and data-fetching boundaries explicit.
- **UI:** React, a small token-based CSS system, and SVG/CSS choreography for most reveals. Use Framer Motion only if the existing app already uses it or it materially simplifies stateful choreography. GSAP/Three.js are not baseline dependencies.
- **Data / auth:** Supabase Postgres + Supabase Auth is a reasonable greenfield choice only if no compatible existing backend exists. Require Row Level Security on every customer-owned relation. No direct database write from a public guest browser.
- **Media:** private object-storage bucket for customer uploads, signed upload/download URLs, image normalization and a separate public delivery path for explicitly published invitation images.
- **Publishing:** immutable `template_version_id` plus a publication snapshot of invitation content. A template update never changes a published invitation until the owner chooses to apply it.
- **Motion:** SVG/CSS for doors, textile, leaves, water and geometry; precomputed, lightweight SVG paths; no WebGL dependency. Put every opening on an explicit 9-second timeline with skip/replay, reduced-motion and no-audio fallbacks.
- **Payments:** integrate the existing/order-approved provider only after inspecting the current production implementation. Payment status must be verified server-side by webhook; never mark an order paid from a client redirect.

## Product modules

1. **Template registry** — immutable template ID, version, region, community, occasion, supported languages, visual configuration, opening recipe, asset references and review status.
2. **Artwork package** — original SVG/bitmap layers with licence/creator, alt text, language/font requirements, accessibility poster and cultural review record.
3. **Invitation editor** — validated customer content; constrained text and image-crop controls; preview from the same rendering component used by guests.
4. **Invitation renderer** — public route `/i/{slug}` reading only the published snapshot; responsive, no owner controls and no private fields.
5. **Publishing service** — validates content, approval gates, media, slug uniqueness, template version and required venue/event fields; commits an immutable snapshot.
6. **Guest RSVP service** — public form posts to a server endpoint with rate limits and anti-abuse checks; reads are owner-authorized only.
7. **Owner dashboard** — invitation lifecycle, edits, guest list, analytics and export with authenticated server actions.
8. **Localization QA** — Unicode script rendering, locale/date formatting, RTL isolation, reviewed religious text and real-device line-wrap fixtures.

## Data model and version guarantees

The fuller reference DDL is in [`../db/schema.sql`](../db/schema.sql). Key rules:

- A template has stable IDs such as `ME01` and `MW07`; IDs are not recycled or renamed. Visual changes create a new template version.
- Each invitation references both `template_id` and `template_version_id`.
- A publish operation writes `content_snapshot`, `language`, selected media references and the template version into a publication record. Guest rendering reads that snapshot rather than the live editor or the latest template JSON.
- `customer_id` is derived from the authenticated session on the server; never trust a browser-submitted owner ID.
- Public slugs are random/unguessable enough to resist enumeration and are unique. A slug is a bearer link, not authorization to edit or enumerate guests.
- Guest-facing reads expose only the published invitation fields. Customer phone/email, private gallery assets, draft content, RSVP notes and internal analytics are not included in public payloads.

### Suggested publication lifecycle

`draft → validation → published → archived` (and optionally `expired`).

At publish time:

1. Verify user owns the invitation and selected template is available.
2. Validate all text lengths, dates, timezone, guest-facing event and venue fields.
3. Verify selected script and RTL layout; reject unresolved reviewer gates for Arabic/Urdu calligraphy, scripture, mantras and Dhamma text.
4. Verify customer media ownership, consent, image dimensions and alt text.
5. Create a publication snapshot and unique public slug in one transaction.
6. Revalidate the public route and set Open Graph title/description/image from the snapshot.
7. On future edits, create a new revision; do not mutate the prior published version until the owner republishes.

## Example route / API boundaries

| Route | Access | Purpose |
|---|---|---|
| `GET /api/templates` | Public | Published collection metadata and review-safe art directions |
| `POST /api/invitations` | Authenticated | Create a draft bound to the current user |
| `PATCH /api/invitations/:id` | Owner only | Validate and update draft content |
| `POST /api/invitations/:id/publish` | Owner only | Validate, snapshot and publish |
| `GET /i/:slug` | Public, published snapshot only | Render guest-facing invitation and OG metadata |
| `POST /api/public/:slug/rsvp` | Public, rate-limited | Add an RSVP through server-side validation |
| `GET /api/invitations/:id/rsvps` | Owner only | View/export replies; redact optional notes by policy |
| `POST /api/assets/sign-upload` | Owner only | Issue short-lived signed upload URL to private storage |
| `GET /api/invitations/:id/analytics` | Owner only | Aggregated views/RSVPs, never raw visitor data by default |

## Security and privacy controls

- Enable RLS for invitation, asset, guest-list, RSVP and analytics rows. Owner policies use `auth.uid()` and server-derived customer identity.
- Do not grant anonymous clients direct `SELECT` on RSVP/guest tables. Public RSVP writes go through a server endpoint or narrowly scoped RPC.
- Protect RSVP endpoint with per-IP and per-slug rate limits, input limits, duplicate handling, CSRF/origin checks where applicable, bot controls and an auditable deletion path.
- Use private object storage; signed URLs expire. Validate MIME type and actual file signature; resize/compress and strip EXIF location data. Do not place private photo URLs into analytics, QR services or third-party query strings.
- Store consent for guest list imports and customer media rights. Support deletion/export requests and retention settings.
- Escape customer text and sanitize any rich-text field. Keep invitation copy plain text unless there is a reviewed, strict allow-list renderer.
- Use short-lived server credentials only. Never bundle database service-role keys or payment secrets into browser code.
- A public invitation link is intentionally shareable; do not treat it as a private password-protected page. Offer an optional PIN or expiry mode if customers need access control.

## Performance, accessibility and QA

- Public invitation first paint should not wait for its opening animation, image upload or analytics. Render title, date and main event in the first response; all intro motion is skippable.
- Use responsive image variants, explicit aspect ratios, lazy gallery loading and locally hosted font subsets where licences permit. Avoid remote third-party fonts as a runtime requirement.
- Animate `transform` and `opacity`; keep the invitation scroll available during playback. Honor `prefers-reduced-motion`, sound-off by default, keyboard access, focus visibility and screen-reader state changes.
- Test Android Chrome at 360 px on a throttled connection; Safari iOS; low-memory devices; Urdu RTL/Nastaliq; Devanagari, Gujarati, Gurmukhi, Bengali, Assamese, Tamil, Telugu, Kannada and Malayalam; long names; long venue names; date/time boundaries; 200% zoom; link/QR; RSVP duplicate/rate-limit behavior; and template version stability.
- Before go-live, test actual payment success/failure/refund webhooks, authenticated ownership, malicious slugs, XSS, storage access, recovery, backup restore and Open Graph preview crawlers.

## Prototype mapping

The workspace prototype uses `src/templates.json` as a content catalogue and `localStorage` as a temporary stand-in for drafts/RSVPs. It does **not** implement the routes or access-control boundary above. The frontend data shape is intentionally close to the intended registry (`id`, `occasion`, `region`, `religion`, `palette`, `beats`, `schedule`, `languages`, `spec`) to make later migration straightforward.
