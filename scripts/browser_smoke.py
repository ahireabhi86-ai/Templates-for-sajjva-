#!/usr/bin/env python3
"""Optional Chromium smoke test for the local SAJJVA prototype.

Requires the separately installed Python package `playwright` and its Chromium
browser. Start the static server first (`npm run dev`), then run this script.
No production backend is contacted; each test uses an isolated browser context.
"""
from __future__ import annotations

import argparse
import json
import struct
import sys
import zlib
from playwright.sync_api import sync_playwright

FLAGSHIPS = ("ME01", "GE02", "ME04", "MW07")
STORE_KEY = "sajjva.atelier.demo.v1"


def require(condition: bool, message: str) -> None:
    if not condition:
        raise AssertionError(message)


def test_png(red: int, green: int, blue: int) -> bytes:
    """Build a tiny valid RGBA PNG without external fixture files."""
    width, height = 16, 12
    rows = b"".join(bytes([0]) + bytes([red, green, blue, 255]) * width for _ in range(height))

    def chunk(kind: bytes, data: bytes) -> bytes:
        body = kind + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)

    return (bytes.fromhex("89504e470d0a1a0a")
            + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(rows))
            + chunk(b"IEND", b""))


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:4173/", help="Prototype base URL")
    args = parser.parse_args()
    errors: list[str] = []

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1365, "height": 900})
        page = context.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)

        response = page.goto(args.url, wait_until="networkidle")
        require(response is not None and response.status == 200, "Landing page did not return HTTP 200")
        require(page.locator(".template-card").count() == 60, "Expected all 60 templates")
        require(page.locator(".flagship-tile").count() == 4, "Expected four flagship tiles")

        # Collection filtering and search.
        page.locator('.filter-pill[data-occasion="Wedding"]').click()
        require(page.locator(".template-card").count() == 30, "Wedding filter should return 30 designs")
        page.locator('.filter-pill[data-occasion="all"]').click()
        page.locator("#region-filter").select_option(label="Gujarat")
        page.locator("#religion-filter").select_option(label="Muslim")
        require(page.locator(".template-card").count() == 4, "Gujarat + Muslim filters should return four concepts")
        page.locator("#region-filter").select_option("all")
        page.locator("#religion-filter").select_option("all")
        page.locator("#template-search").fill("Royal Nikah")
        require(page.locator(".template-card").count() == 3, "Royal Nikah search should return three matching concepts")
        page.locator("#template-search").fill("")

        # Every bespoke flagship must open, skip, replay and expose its note.
        for template_id in FLAGSHIPS:
            page.locator(f'.template-card[data-id="{template_id}"] [data-action="open-template"]').click()
            dialog = page.locator("#template-dialog")
            require(dialog.evaluate("element => element.open"), f"{template_id} dialog did not open")
            stage = page.locator("[data-stage]")
            require(stage.get_attribute("data-sequence-duration") == "9000", f"{template_id} opening should use the brief's 9-second timeline")
            require(stage.evaluate("element => getComputedStyle(element).getPropertyValue('--stage-duration').trim()") == "9s", f"{template_id} CSS motion duration should be 9s")
            hotspot = page.locator(".scene-hotspot")
            require(hotspot.is_disabled(), f"{template_id} hidden scene hotspot should be disabled before opening")
            for control in page.locator("[data-motif-control]").all():
                require(control.get_attribute("aria-disabled") == "true" and control.get_attribute("tabindex") == "-1", f"{template_id} motif control must stay disabled before opening")
            page.locator('[data-action="stage-primary"]').click()
            page.wait_for_function("document.querySelector('[data-stage]')?.classList.contains('is-playing')")
            require(hotspot.is_disabled(), f"{template_id} scene hotspot should remain disabled during motion")
            page.locator('[data-action="stage-primary"]').click()
            require("is-open" in page.locator("[data-stage]").get_attribute("class"), f"{template_id} skip did not open the invitation")
            require(not hotspot.is_disabled(), f"{template_id} scene hotspot should enable only after opening")
            for control in page.locator("[data-motif-control]").all():
                require(control.get_attribute("aria-disabled") == "false" and control.get_attribute("tabindex") == "0", f"{template_id} motif control should become keyboard-operable after opening")
            page.locator('[data-action="stage-primary"]').click()
            page.wait_for_function("document.querySelector('[data-stage]')?.classList.contains('is-playing')")
            require(hotspot.is_disabled(), f"{template_id} replay should disable the scene hotspot during motion")
            page.locator('[data-action="stage-primary"]').click()
            require("is-open" in page.locator("[data-stage]").get_attribute("class"), f"{template_id} replay could not be skipped")
            require(not hotspot.is_disabled(), f"{template_id} replay did not re-enable the scene hotspot")
            continue_button = page.locator('[data-action="continue-invitation"]')
            require(continue_button.is_visible(), f"{template_id} should offer a clear continue action after opening")
            continue_button.click()
            page.wait_for_function("document.activeElement?.classList.contains('invite-names')")
            require(page.locator(".invite-names").is_visible(), f"{template_id} continue action did not bring invitation names into view")
            require(page.locator('[data-preview="closingNames"]').inner_text().strip() == page.locator('[data-preview="stageNames"]').inner_text().strip(), f"{template_id} closing names should match the couple")
            if template_id == "ME01":
                require(page.locator(".art-me01 .sugar-bowl").count() == 1, "ME01 should contain original decorative sugar-bowl artwork")
                require("decorative sugar bowl" in page.locator(".art-me01 .stage-art svg").get_attribute("aria-label").lower(), "ME01 art description should name the decorative sugar bowl")
            if template_id == "MW07":
                require(page.locator('[data-preview="stageNames"]').inner_text() == "Amina & Zayd", "MW07 should use its community-specific demo names")
                require(page.locator(".approved-urdu").count() == 0, "MW07 Urdu wordmark should be opt-in, not automatic")
                page.locator('.side-panel-tabs [data-action="side-mode"][data-mode="customize"]').click()
                checkbox = page.locator("#edit-urdu-wordmark")
                require(checkbox.count() == 1 and not checkbox.is_checked(), "MW07 wordmark opt-in should start unchecked")
                checkbox.check()
                require(page.locator(".approved-urdu").inner_text() == "نکاح", "Opt-in Urdu wordmark did not update the preview")
                font_loaded = page.evaluate("""async () => { await document.fonts.load('32px \"SAJJVA Noto Nastaliq Urdu\"', 'نکاح'); return document.fonts.check('32px \"SAJJVA Noto Nastaliq Urdu\"', 'نکاح') }""")
                require(font_loaded, "MW07 Nastaliq subset did not load")
                checkbox.uncheck()
                require(page.locator(".approved-urdu").count() == 0, "Unchecking the wordmark should remove it from the preview")
                page.locator('.side-panel-tabs [data-action="side-mode"][data-mode="notes"]').click()
            if template_id == "ME01":
                bowl = page.locator(".art-me01 .sugar-bowl")
                bowl.focus()
                bowl.press("Enter")
                require(not page.locator("#scene-detail-note").evaluate("element => element.hidden"), "ME01 sugar bowl should reveal its family-led note")
                require("family-selected" in page.locator("#scene-detail-note").inner_text().lower(), "ME01 note should preserve family choice")
                page.locator('[data-action="scene-detail"]').click()
            elif template_id == "GE02":
                mirrors = page.locator(".art-ge02 .mirror-hotspot")
                require(mirrors.count() == 3, "GE02 should expose three original mirrorwork detail targets")
                mirrors.nth(1).focus()
                mirrors.nth(1).press("Enter")
                require("Detail 2 of 3" in page.locator("#scene-detail-note").inner_text(), "GE02 mirror target should announce its unique detail")
                require(mirrors.nth(1).get_attribute("aria-pressed") == "true", "GE02 selected mirror should expose its pressed state")
                require("is-selected" in mirrors.nth(1).get_attribute("class"), "GE02 selected Patola geometry should receive a visible highlight")
                highlight_stroke = mirrors.nth(1).evaluate("element => getComputedStyle(element.querySelector('.mirror-focus-ring')).stroke")
                require(highlight_stroke == "rgb(255, 240, 189)", f"GE02 selected geometry highlight should be visible, got {highlight_stroke}")
                page.locator('.scene-hotspot[data-action="mirror-cycle"]').click()
                require("Detail 3 of 3" in page.locator("#scene-detail-note").inner_text(), "GE02 detail cycle should move to the next mirror detail")
                require("is-selected" in mirrors.nth(2).get_attribute("class"), "GE02 cycle should highlight the next Patola detail")
                require(page.locator('.scene-hotspot[data-action="mirror-cycle"]').get_attribute("aria-pressed") == "true", "GE02 detail cycle should expose its active state")
                page.locator('.side-panel-tabs [data-action="side-mode"][data-mode="customize"]').click()
                page.locator("#edit-language").select_option("gu")
                require(page.locator(".invite-content").get_attribute("lang") == "gu", "GE02 should switch to Gujarati script/locale")
                page.locator("#edit-language").select_option("en")
                page.locator('.side-panel-tabs [data-action="side-mode"][data-mode="notes"]').click()
            elif template_id == "ME04":
                lotus = page.locator(".art-me04 .lotus-bloom")
                lotus.focus()
                lotus.press("Enter")
                require("Add a family-authored message" in page.locator("#scene-detail-note").inner_text(), "ME04 lotus should not invent a sacred quote")
                leaves = page.locator(".art-me04 .bodhi-leaf")
                require(leaves.count() == 2, "ME04 should expose both Bodhi-leaf interactions")
                leaves.nth(0).focus()
                leaves.nth(0).press("Enter")
                require("Bodhi leaf 1" in page.locator("#scene-detail-note").inner_text(), "ME04 leaf interaction should reveal its note")
            elif template_id == "MW07":
                stage = page.locator("[data-stage]")
                lantern = page.locator(".art-mw07 .lantern-art")
                require("lantern-lit" in stage.get_attribute("class"), "MW07 lantern should finish the 9-second opening illuminated")
                lantern.focus()
                lantern.press("Enter")
                require("lantern-lit" not in stage.get_attribute("class"), "MW07 lantern control should dim the lantern")
                require(lantern.get_attribute("aria-pressed") == "false", "MW07 lantern pressed state should reflect dimmed state")
                lantern.press("Enter")
                require("lantern-lit" in stage.get_attribute("class"), "MW07 lantern control should illuminate the lantern again")
                arch_control = page.locator('.scene-hotspot[data-action="geometry-toggle"]')
                arch_control.click()
                require("geometry-highlighted" in stage.get_attribute("class"), "MW07 geometric arch should have an independent highlight interaction")
                require("non-sacred geometric" in page.locator("#scene-detail-note").inner_text(), "MW07 geometry note should be culturally clear")
            duplicate_ids = page.evaluate("""() => {const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return [...new Set(ids.filter((id,i)=>ids.indexOf(id)!==i))]}""")
            require(not duplicate_ids, f"Duplicate DOM ids for {template_id}: {duplicate_ids}")
            page.locator('[data-action="close-dialog"]').click()
            page.wait_for_function("!document.querySelector('#template-dialog').open")

        # Draft, localized editing, couple-story interaction and RSVP.
        page.locator('.template-card[data-id="ME04"] [data-action="customize-template"]').click()
        page.locator("#edit-first").fill("Maitri")
        page.locator("#edit-second").fill("Kiran")
        page.locator("#edit-language").select_option("mr")
        page.locator("#gallery-upload").set_input_files([
            {"name": "blue-sky.png", "mimeType": "image/png", "buffer": test_png(36, 104, 168)},
            {"name": "warm-family.png", "mimeType": "image/png", "buffer": test_png(190, 114, 68)},
        ])
        page.wait_for_function("document.querySelectorAll('.upload-thumb').length === 2")
        require(page.locator(".upload-thumb").count() == 2, "Two local photos should appear in the gallery editor")
        page.locator('[data-action="publish-preview"]').click()
        require("description" in page.locator("#toast-region").inner_text().lower(), "Publish should require photo descriptions")
        page.locator("#photo-alt-0").fill("Blue sky over the couple's garden")
        page.locator("#photo-alt-1").fill("Family gathered in warm afternoon light")
        page.locator("#photo-crop-0").select_option("top")
        page.locator("#photo-crop-1").select_option("bottom")
        source_before_move = page.locator(".invite-gallery img").nth(1).get_attribute("src")
        page.locator('[data-action="move-upload"][data-index="1"][data-direction="up"]').click()
        require(page.locator(".invite-gallery img").nth(0).get_attribute("src") == source_before_move, "Photo reorder did not update the invitation preview")
        require(page.locator("#photo-alt-0").input_value() == "Family gathered in warm afternoon light", "Alt text did not move with its photo")
        require(page.locator("#photo-crop-0").input_value() == "bottom", "Crop setting did not move with its photo")
        gallery_triggers = page.locator(".invite-gallery .gallery-tile.is-interactive")
        require(gallery_triggers.count() == 2, "Uploaded flagship photos should be available in the interactive gallery")
        first_gallery_trigger = gallery_triggers.nth(0)
        first_gallery_trigger.click()
        viewer = page.locator("#gallery-viewer")
        require(viewer.evaluate("element => element.open"), "Gallery lightbox did not open")
        require(page.locator("#gallery-viewer-image").get_attribute("alt") == "Family gathered in warm afternoon light", "Gallery lightbox should expose photo alt text")
        page.locator('[data-action="gallery-next"]').click()
        require(page.locator("#gallery-viewer-count").inner_text() == "2 / 2", "Gallery next action did not update the counter")
        page.keyboard.press("ArrowLeft")
        require(page.locator("#gallery-viewer-count").inner_text() == "1 / 2", "Gallery keyboard navigation did not move to the previous image")
        page.keyboard.press("Escape")
        page.wait_for_function("!document.querySelector('#gallery-viewer').open")
        require(page.evaluate("document.activeElement?.matches('.gallery-tile.is-interactive')"), "Closing gallery should restore focus to the opened photo")
        page.locator(".invite-closing").scroll_into_view_if_needed()
        require(page.locator('[data-preview="closingNames"]').inner_text() == "Maitri & Kiran", "Closing names should follow edited couple names")
        require(page.locator('[data-preview="closingFamily"]').inner_text() == page.locator('[data-preview="familyLine"]').inner_text(), "Closing host line should follow edited host line")
        page.locator('[data-action="replay-invitation"]').click()
        page.wait_for_function("document.querySelector('[data-stage]')?.classList.contains('is-playing')")
        page.locator('[data-action="stage-primary"]').click()
        require("is-open" in page.locator("[data-stage]").get_attribute("class"), "Closing replay action should return to the opening sequence")
        page.locator("#edit-story").fill("We met through friends and built a life around books, tea and long walks.")
        page.locator('[data-action="toggle-story"]').click()
        require(page.locator('[data-action="toggle-story"]').get_attribute("aria-expanded") == "true", "Couple story should expand after editing")
        page.locator('[data-action="save-draft"]').click()
        saved = page.evaluate(f"JSON.parse(localStorage.getItem('{STORE_KEY}'))")
        require(saved and saved["invitations"][0]["content"]["firstName"] == "Maitri", "Draft did not retain edited name")
        require(saved["invitations"][0]["language"] == "mr", "Draft did not retain locale")
        require(len(saved["invitations"][0]["content"]["gallery"]) == 2, "Draft did not retain the photo gallery")

        page.locator("#guest-name").fill("Smoke-test guest")
        page.locator("#guest-response").select_option("yes")
        page.locator("#guest-count").fill("2")
        page.locator("#guest-note").fill("Looking forward to celebrating")
        page.locator('#rsvp-form button[type="submit"]').click()
        require(page.locator(".rsvp-confirmation").count() == 1, "RSVP confirmation was not displayed")
        saved = page.evaluate(f"JSON.parse(localStorage.getItem('{STORE_KEY}'))")
        require(len(saved["guestResponses"]) == 1, "RSVP was not recorded in local demo storage")

        # Local-only publishing and public hash route in the same browser profile.
        page.locator('[data-action="side-mode"][data-mode="notes"]').click()
        page.locator('[data-action="publish-preview"]').click()
        saved = page.evaluate(f"JSON.parse(localStorage.getItem('{STORE_KEY}'))")
        slug = saved["invitations"][0]["slug"]
        require(saved["invitations"][0]["status"] == "published", "Local preview publishing failed")
        public_page = context.new_page()
        public_page.on("pageerror", lambda error: errors.append(str(error)))
        public_page.goto(args.url.split("#", 1)[0] + "#/i/" + slug, wait_until="networkidle")
        require(public_page.locator("#template-dialog").evaluate("element => element.open"), "Published local hash route did not reopen")
        require(public_page.locator('[data-action="copy-link"]').count() > 0, "Public preview actions were not rendered")

        # Mobile width and RTL check; reduced motion should open immediately.
        mobile_context = browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
        mobile = mobile_context.new_page()
        mobile.on("pageerror", lambda error: errors.append(str(error)))
        mobile.goto(args.url, wait_until="networkidle")
        mobile.locator('.template-card[data-id="MW07"] [data-action="customize-template"]').click()
        mobile.locator("#edit-first").fill("A long invitation name held to the layout limit")
        require(len(mobile.locator("#edit-first").input_value()) <= 32, "Name length was not constrained")
        mobile.locator("#edit-language").select_option("ur")
        require(mobile.locator(".invite-content").get_attribute("dir") == "rtl", "Urdu invitation did not use RTL direction")
        mobile.locator('[data-action="stage-primary"]').click()
        require("is-open" in mobile.locator("[data-stage]").get_attribute("class"), "Reduced-motion opening did not resolve immediately")
        mobile.locator("#gallery-upload").set_input_files({"name": "mobile-photo.png", "mimeType": "image/png", "buffer": test_png(112, 98, 72)})
        mobile.wait_for_function("document.querySelectorAll('.upload-thumb').length === 1")
        overflow = mobile.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")
        require(overflow == 0, f"Horizontal overflow on 390 px mobile viewport: {overflow} px")

        # Recheck every flagship at small phone widths; titles must remain inside the stage.
        for width in (320, 360, 390, 412):
            responsive_context = browser.new_context(viewport={"width": width, "height": 844}, reduced_motion="reduce")
            responsive = responsive_context.new_page()
            responsive.on("pageerror", lambda error: errors.append(str(error)))
            responsive.goto(args.url, wait_until="networkidle")
            for template_id in FLAGSHIPS:
                responsive.locator(f'.template-card[data-id="{template_id}"] [data-action="open-template"]').click()
                responsive.locator('[data-action="stage-primary"]').click()
                metrics = responsive.evaluate("""() => { const stage=document.querySelector('[data-stage]'), title=stage.querySelector('.stage-title').getBoundingClientRect(), box=stage.getBoundingClientRect(); return {overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,titleInside:title.left>=box.left-1&&title.right<=box.right+1} }""")
                require(metrics["overflow"] == 0, f"Horizontal overflow at {width} px for {template_id}: {metrics['overflow']} px")
                require(metrics["titleInside"], f"{template_id} title escapes the stage at {width} px")
                responsive.locator('[data-action="close-dialog"]').click()
                responsive.wait_for_function("!document.querySelector('#template-dialog').open")
            responsive_context.close()

        # Maximum editor-length names should scale down gracefully instead of covering art or controls.
        long_first = "Alexandria-Catherine-Montgomery"[:32]
        long_second = "Benjamin-Bartholomew-Somersworth"[:32]
        for width in (320, 390):
            long_context = browser.new_context(viewport={"width": width, "height": 844}, reduced_motion="reduce")
            long_page = long_context.new_page()
            long_page.on("pageerror", lambda error: errors.append(str(error)))
            long_page.goto(args.url, wait_until="networkidle")
            for template_id in FLAGSHIPS:
                long_page.locator(f'.template-card[data-id="{template_id}"] [data-action="customize-template"]').click()
                long_page.locator("#edit-first").fill(long_first)
                long_page.locator("#edit-second").fill(long_second)
                long_page.locator('[data-action="stage-primary"]').click()
                long_page.wait_for_function("document.querySelector('[data-stage]')?.classList.contains('is-open')")
                long_page.wait_for_function("getComputedStyle(document.querySelector('.stage-title')).opacity === '1' && getComputedStyle(document.querySelector('.stage-date')).opacity === '1'")
                metrics = long_page.evaluate("""() => {
                  const stage=document.querySelector('[data-stage]');
                  const rect=element=>{const r=element.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom}};
                  const title=stage.querySelector('.stage-title'), kicker=stage.querySelector('.stage-kicker'), date=stage.querySelector('.stage-date'), actions=stage.querySelector('.stage-actions'), note=stage.querySelector('.stage-note'), sound=stage.querySelector('.stage-sound'), box=rect(stage);
                  const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
                  const titleBox=rect(title), kickerBox=rect(kicker), dateBox=rect(date), actionBox=rect(actions), noteBox=rect(note), soundBox=rect(sound);
                  const invite=document.querySelector('.invite-content'), inviteNames=invite.querySelector('.invite-names'), inviteEvent=invite.querySelector('.invite-eventline'), inviteDivider=invite.querySelector('.invite-divider');
                  const inviteBox=rect(invite), inviteNameBox=rect(inviteNames), inviteEventBox=rect(inviteEvent), inviteDividerBox=rect(inviteDivider);
                  return {overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,longNames:stage.classList.contains('has-long-names'),titleInside:titleBox.left>=box.left&&titleBox.right<=box.right&&titleBox.top>=box.top&&titleBox.bottom<=box.bottom,overlapKicker:overlap(titleBox,kickerBox),overlapDate:overlap(titleBox,dateBox),overlapActions:overlap(titleBox,actionBox),overlapStageId:overlap(titleBox,noteBox),overlapSound:overlap(titleBox,soundBox),invitationLongNames:invite.classList.contains('has-long-names'),invitationNamesFont:parseFloat(getComputedStyle(inviteNames).fontSize),invitationNamesInside:inviteNameBox.left>=inviteBox.left&&inviteNameBox.right<=inviteBox.right&&inviteNameBox.top>=inviteBox.top&&inviteNameBox.bottom<=inviteBox.bottom,invitationNameOverlapsEvent:overlap(inviteNameBox,inviteEventBox),invitationNameOverlapsDivider:overlap(inviteNameBox,inviteDividerBox)};
                }""")
                require(metrics["overflow"] == 0, f"Long names overflow at {width}px for {template_id}: {metrics}")
                require(metrics["longNames"] and metrics["titleInside"], f"Long-name scaling or stage bounds failed at {width}px for {template_id}: {metrics}")
                require(not any(metrics[key] for key in ("overlapKicker", "overlapDate", "overlapActions", "overlapStageId", "overlapSound", "invitationNameOverlapsEvent", "invitationNameOverlapsDivider")), f"Long names overlap scene or invitation content at {width}px for {template_id}: {metrics}")
                require(metrics["invitationLongNames"] and metrics["invitationNamesInside"], f"Long invitation names escape the invitation content at {width}px for {template_id}: {metrics}")
                require(22 <= metrics["invitationNamesFont"] <= 26, f"Long invitation names are not using the compact responsive size at {width}px for {template_id}: {metrics}")
                long_page.locator('[data-action="close-dialog"]').click()
                long_page.wait_for_function("!document.querySelector('#template-dialog').open")
            long_context.close()

        require(not errors, "Browser errors: " + json.dumps(errors, ensure_ascii=False))
        print("Chromium smoke test passed: filters, four flagship openings, personalization, language, story, RSVP, dashboard route, reduced motion and responsive/default/maximum-name layout.")
        browser.close()
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(f"Browser smoke test failed: {error}", file=sys.stderr)
        raise
