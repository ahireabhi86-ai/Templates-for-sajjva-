# Cultural research and review protocol

## Status

This is a **research-informed prototype, not a culturally validated collection**. Public sources are starting points; they cannot certify the correct use of a living craft, ceremony, religious text or family custom. The four flagship scenes are deliberately labelled as contemporary interpretations. Every public template requires reviewers who know the relevant region, community, language and, where applicable, denomination or school before production launch.

The site must never use a green approval badge to imply that a design is universally authentic. Track review by exact template version, reviewer expertise, date, scope and changes requested.

## Research notes used in the first pass

### Textiles and regional craft

- **Patan Patola:** the Ministry of Textiles' GI list identifies Patan Patola as a place-specific handloom product; the Ministry of Culture's *Woven Narratives* discusses double-ikat Patola from Patan and the broader specificity of ikat practice. `GE02` and `GW01` therefore use original double-ikat-inspired geometry, not a copied Salvi-family pattern and not a claim that an SVG is authentic Patola. Commissioning or licensing any real textile image is a separate rights decision. [GI registered handloom products](https://handlooms.gov.in/assets/img/information_handlooms/GI%20registered%20Handloom%20Products%20under%20GI%20ACT.pdf) · [Woven Narratives](https://www.indiaculture.gov.in/sites/default/files/pdf/Woven_Narratives_16012024.pdf)
- **Paithani / Maharashtra:** the same handloom references support treating Paithani as a living material tradition rather than a generic gold border. `ME01`, `MW02` and related directions use “Paithani-inspired” and require craft review; no artisan design is traced.
- **Phulkari / Punjab:** the Philadelphia Museum of Art and Incredible India describe Phulkari as a regionally rooted embroidery practice, including counted-thread and ceremonial contexts. `NE02` and `NW02` use new linework, not collection photography or copied Chope designs. [Philadelphia Museum of Art](https://www.philamuseum.org/publications/pub-phulkari-the-embroidered-textiles-of-punjab) · [Incredible India](https://www.incredibleindia.gov.in/en/punjab/phulkari)
- **South Indian handlooms:** the Ministry of Textiles' *Sustainability in the Handloom Traditions of India* and Incredible India's Kanchipuram pages help distinguish Kancheepuram silk, Kerala Kasavu and other named traditions. The registry assigns those cues to state-specific designs, not a single “South Indian” visual kit. [Handloom traditions](https://handlooms.gov.in/assets/img/EBOOK/Sustainability%20in%20the%20Handloom%20Traditions%20of%20India.pdf) · [Kanchipuram](https://www.incredibleindia.gov.in/en/tamil-nadu/kanchipuram)

### Ceremony and community

- **Sakharpuda:** an initial secondary-source check describes the Marathi engagement as a family promise/gift exchange around sugar, while noting that exact sequence varies and ring exchange is optional. The interface therefore does not make rings mandatory. ME01 uses the requested original decorative sugar-bowl illustration as an art motif; ceremony wording and actual gift details remain family-selected. A Marathi reviewer and the couple must confirm the final wording and event details for each use. [WeddingWire India](https://www.weddingwire.in/wedding-tips/marathi-sakharpuda--c972)
- **Navayana / Ambedkarite Buddhist context:** reported accounts of Maharashtra weddings describe particular practices and an emphasis on equality; these reports are not universal Buddhist instructions. Buddhist templates exclude Hindu puja, havan, saptapadi and Hindu deity imagery by default. Bodhi leaves, lotus, water, portraits, Dhamma copy and event order are optional and require the family's and an appropriate community reviewer's approval. [The Print report](https://theprint.in/ground-reports/made-in-heaven-made-india-curious-about-dalit-buddhist-weddings-this-is-how-they-happen/1754900/) · [Mid-day report](https://www.mid-day.com/sunday-mid-day/article/social-media-buzz-over-buddhist-wedding-in-made-in-heaven-highlights-shift-from-traditional-rituals-23304544)
- **Muslim invitations:** the reference is used narrowly for the distinction between optional wording and event information such as Nikah/Walima, and the need to proof religious text. It is not treated as a source for Maharashtra or Gujarati regional conventions. The product requires the family to select event terminology and script; no Arabic is generated as decorative calligraphy. [Zola Expert Advice](https://www.zola.com/expert-advice/the-traditional-muslim-wedding-invitation)
- **Christian invitations:** a broad secondary overview is only a reminder that church services, receptions and rites vary. The family supplies the denomination, exact parish name, service title, host order and any scripture; cross, Mass and white-gown conventions are not preselected. [Cultural India](https://www.culturalindia.net/weddings/regional-weddings/christian-wedding.html)
- **North India:** templates name a subregion or contemporary family context (Rajasthan, Punjab, Awadh/Lucknow, Kashmir, Delhi/urban) rather than representing “North Indian” as a single culture. Distinct local reviewers still need to be commissioned.
- **Gujarati / South Indian practice:** the catalogue avoids claiming that Gujarati, Tamil, Telugu, Kannada, Kerala, Muslim, Buddhist or Christian ceremonies follow one sequence. Terms such as Nischayathartham, Thalikettu, Jeelakarra Bellam, Talambralu, Saat Phera, Walima and Nuptial Mass are conditional editable fields, not universal defaults.

## Arabic, Urdu, scripture and sacred copy

- Never ask a generative model to invent calligraphy, Quranic text, scripture, mantra, Dhamma passage or prayer.
- In `MW07`, `نکاح` is a typeset Unicode Urdu word, not calligraphy. The prototype now keeps it hidden by default and exposes an explicit opt-in; the switch is not a cultural or language approval. The exact demo word uses a locally bundled, character-subsetted Noto Nastaliq Urdu font under the included SIL Open Font License. A fluent Urdu reader must still check the spelling and presentation before sharing. If a family wants custom calligraphy or a religious invocation, require an approved asset/text, provenance, reviewer and approval timestamp before publish.
- Urdu uses a true RTL container and bidi isolation. Font availability and Nastaliq shaping must be tested on Android, iOS and desktop; if correct shaping cannot be guaranteed, fall back to proofed image/vector artwork with alt text and an accessible text transcript.
- Do not machine-translate religious language. Nonreligious interface labels may be localized, while invitation wording remains customer-editable and reviewable.

## Required human sign-off before launch

Each template version must pass these checks:

1. **Community reviewer:** reviewer knows the named locality, religion/community and relevant ceremony. For Christian templates, identify denomination; for Buddhist templates, ask whether the family identifies with a specific school/community; for Muslim templates, ask which language and local tradition the family uses.
2. **Craft reviewer:** where a living textile or craft is named, verify geography, visual treatment, attribution and image/design rights. Do not imply artisan collaboration without a contract.
3. **Language reviewer:** proof spelling, script, transliteration, honorifics, line breaks, date/number formatting and RTL behavior.
4. **Family verification:** confirm host names/order, ceremony labels, number/order of rituals, optional symbols, event details, venue instructions, guest attire note, translation and RSVP deadline.
5. **Rights and accessibility:** verify artwork licence, image consent, alt text, contrast, keyboard/focus order, motion reduction, sound-off flow, static poster and text equivalent.
6. **Version record:** store reviewer name/role or approved pseudonym, version ID, review date, changes, approval scope and the final asset hash.

### Do not publish when

- A religious text or calligraphy asset has no human proof record.
- A motif is labelled “authentic” without a source/community review and rights clearance.
- The template mixes Hindu, Buddhist, Muslim or Christian symbols by default.
- A ceremony name or sequence was inferred from the regional template name rather than verified with the family.
- A regional script does not render correctly or no text equivalent exists for image-rendered copy.
- A supplied family photo, church mark, sacred image or artisan artwork lacks permission.

## Review status of the prototype collection

- **Research notes:** present as first-pass guidance in the registry/specification.
- **Reviewer sign-offs:** not collected.
- **Licensed craft assets:** none; all artwork is original vector concept art.
- **Approved religious copy/calligraphy:** none; religious text slots remain blank or explicitly marked for review.
- **Launch approval:** none. Do not treat this prototype as a culturally approved commercial catalogue.
