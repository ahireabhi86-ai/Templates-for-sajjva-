#!/usr/bin/env python3
"""Capture and measure the four SAJJVA flagships in reduced-motion Chromium.

Run after starting `npm run dev`. This writes final desktop/mobile screenshots,
scene-note screenshots, and a small JSON metrics file under audit-assets/.
"""
from __future__ import annotations

import json
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE_URL = "http://127.0.0.1:4173/"
FLAGSHIPS = ("ME01", "GE02", "ME04", "MW07")
ROOT = Path(__file__).resolve().parents[1]


def measure(page):
    return page.evaluate("""() => {
      const stage = document.querySelector('[data-stage]');
      const hotspot = document.querySelector('.scene-hotspot');
      const detail = document.querySelector('.scene-detail');
      const title = document.querySelector('.stage-title');
      const date = document.querySelector('.stage-date');
      const kicker = document.querySelector('.stage-kicker');
      const actions = document.querySelector('.stage-actions');
      const sound = document.querySelector('.stage-sound');
      const rect = el => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return {left:r.left, top:r.top, right:r.right, bottom:r.bottom, width:r.width, height:r.height};
      };
      const intersection = (a,b) => a && b && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      return {
        viewport: {width: innerWidth, height: innerHeight},
        documentWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        stage: rect(stage), hotspot: rect(hotspot), detail: rect(detail), title: rect(title), date: rect(date), kicker: rect(kicker), actions: rect(actions), sound: rect(sound),
        detailHidden: detail?.hidden ?? null,
        detailOverlapsKicker: !detail?.hidden && intersection(rect(detail), rect(kicker)),
        detailOverlapsTitle: !detail?.hidden && intersection(rect(detail), rect(title)),
        detailOverlapsDate: !detail?.hidden && intersection(rect(detail), rect(date)),
        detailOverlapsActions: !detail?.hidden && intersection(rect(detail), rect(actions)),
        hotspotOverlapsSound: intersection(rect(hotspot), rect(sound)),
        detailKickerGap: !detail?.hidden && kicker && detail ? rect(kicker).top - rect(detail).bottom : null,
        titleOpacity: title ? getComputedStyle(title).opacity : null,
        dateOpacity: date ? getComputedStyle(date).opacity : null,
        stageState: stage?.className || null,
        names: document.querySelector('[data-preview="stageNames"]')?.textContent || null,
        pageErrors: []
      };
    }""")


def capture_viewport(browser, width: int, height: int, folder: str, suffix: str, metrics: dict):
    context = browser.new_context(viewport={"width": width, "height": height}, reduced_motion="reduce", device_scale_factor=1)
    page = context.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    response = page.goto(BASE_URL, wait_until="networkidle")
    if response is None or response.status != 200:
        raise RuntimeError(f"Landing page returned {response.status if response else 'no response'}")

    for template_id in FLAGSHIPS:
        selector = f'.template-card[data-id="{template_id}"] [data-action="open-template"]'
        page.locator(selector).click()
        page.locator('[data-action="stage-primary"]').click()
        page.wait_for_function("document.querySelector('[data-stage]')?.classList.contains('is-open')")
        page.wait_for_function("getComputedStyle(document.querySelector('.stage-title')).opacity === '1' && getComputedStyle(document.querySelector('.stage-date')).opacity === '1'")
        page.evaluate("() => document.fonts.ready")
        stage = page.locator("[data-stage]")
        # Preserve full-screen context in the conventional after-capture filenames.
        page.screenshot(path=str(ROOT / folder / f"{template_id}-{suffix}.png"))
        stage.screenshot(path=str(ROOT / folder / f"{template_id}-stage-{suffix}.png"))
        item = measure(page)
        item["errors"] = list(errors)
        item["reducedMotion"] = page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
        if item["titleOpacity"] != "1" or item["dateOpacity"] != "1":
            raise AssertionError(f"{template_id} overlay text did not settle visibly at {width}px: {item}")
        if item["documentWidth"] != item["clientWidth"]:
            raise AssertionError(f"Horizontal overflow at {width}px for {template_id}: {item}")
        if item["errors"]:
            raise AssertionError(f"Browser errors for {template_id}: {item['errors']}")
        metrics.setdefault(suffix, {})[template_id] = item

        page.locator(".scene-hotspot").click()
        page.wait_for_function("document.querySelector('.scene-detail') && !document.querySelector('.scene-detail').hidden")
        page.locator("[data-stage]").screenshot(path=str(ROOT / "audit-assets" / ("after-notes" if width > 500 else "after-notes-mobile") / f"{template_id}-note-{suffix}.png"))
        note_item = measure(page)
        note_item["errors"] = list(errors)
        detail_rect, stage_rect = note_item["detail"], note_item["stage"]
        if any(note_item[key] for key in ("detailOverlapsKicker", "detailOverlapsTitle", "detailOverlapsDate", "detailOverlapsActions", "hotspotOverlapsSound")):
            raise AssertionError(f"{template_id} note or hotspot occludes stage content at {width}px: {note_item}")
        if note_item["detailKickerGap"] < 6:
            raise AssertionError(f"{template_id} note has insufficient breathing room above the stage kicker at {width}px: {note_item}")
        if not (detail_rect["left"] >= stage_rect["left"] and detail_rect["right"] <= stage_rect["right"] and detail_rect["top"] >= stage_rect["top"] and detail_rect["bottom"] <= stage_rect["bottom"]):
            raise AssertionError(f"{template_id} note escapes the stage at {width}px: {note_item}")
        if note_item["errors"]:
            raise AssertionError(f"Browser errors for {template_id} note: {note_item['errors']}")
        metrics.setdefault(f"{suffix}Notes", {})[template_id] = note_item

        page.locator('[data-action="close-dialog"]').click()
        page.wait_for_function("!document.querySelector('#template-dialog').open")
    context.close()


def capture_long_names(browser, metrics):
    folder = ROOT / "audit-assets" / "after-long-names"
    folder.mkdir(parents=True, exist_ok=True)
    first = "Alexandria-Catherine-Montgomery"[:32]
    second = "Benjamin-Bartholomew-Somersworth"[:32]
    context = browser.new_context(viewport={"width": 320, "height": 844}, reduced_motion="reduce", device_scale_factor=1)
    page = context.new_page()
    errors: list[str] = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(BASE_URL, wait_until="networkidle")
    metrics["maximumNameInputs"] = {"first": len(first), "second": len(second), "editorLimit": 32}
    metrics["longNames320"] = {}
    for template_id in FLAGSHIPS:
        page.locator(f'.template-card[data-id="{template_id}"] [data-action="customize-template"]').click()
        page.locator("#edit-first").fill(first)
        page.locator("#edit-second").fill(second)
        page.locator('[data-action="stage-primary"]').click()
        page.wait_for_function("document.querySelector('[data-stage]')?.classList.contains('is-open')")
        page.wait_for_function("getComputedStyle(document.querySelector('.stage-title')).opacity === '1' && getComputedStyle(document.querySelector('.stage-date')).opacity === '1'")
        page.screenshot(path=str(folder / f"{template_id}-long-names-320.png"))
        page.locator(".invite-content").screenshot(path=str(folder / f"{template_id}-invitation-body-long-names-320.png"))
        values = page.evaluate("""() => {
          const stage=document.querySelector('[data-stage]');
          const invite=document.querySelector('.invite-content');
          const inviteNames=invite.querySelector('.invite-names'), inviteEvent=invite.querySelector('.invite-eventline'), inviteDivider=invite.querySelector('.invite-divider');
          const rect=element=>{const r=element.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};
          const title=stage.querySelector('.stage-title'), kicker=stage.querySelector('.stage-kicker'), date=stage.querySelector('.stage-date'), actions=stage.querySelector('.stage-actions'), note=stage.querySelector('.stage-note'), sound=stage.querySelector('.stage-sound'), box=rect(stage);
          const t=rect(title), k=rect(kicker), d=rect(date), a=rect(actions), n=rect(note), s=rect(sound);
          const inviteBox=rect(invite), inviteNameBox=rect(inviteNames), inviteEventBox=rect(inviteEvent), inviteDividerBox=rect(inviteDivider);
          const overlap=(x,y)=>x.left<y.right&&x.right>y.left&&x.top<y.bottom&&x.bottom>y.top;
          return {stage:box,title:t,titleFontSize:getComputedStyle(title).fontSize,longNameClass:stage.classList.contains('has-long-names'),overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,titleInside:t.left>=box.left&&t.right<=box.right&&t.top>=box.top&&t.bottom<=box.bottom,overlapsKicker:overlap(t,k),overlapsDate:overlap(t,d),overlapsActions:overlap(t,a),overlapsStageId:overlap(t,n),overlapsSound:overlap(t,s),invitationLongNameClass:invite.classList.contains('has-long-names'),invitationNamesFontSize:getComputedStyle(inviteNames).fontSize,invitationNamesRect:inviteNameBox,invitationNamesInside:inviteNameBox.left>=inviteBox.left&&inviteNameBox.right<=inviteBox.right&&inviteNameBox.top>=inviteBox.top&&inviteNameBox.bottom<=inviteBox.bottom,invitationNamesOverlapEvent:overlap(inviteNameBox,inviteEventBox),invitationNamesOverlapDivider:overlap(inviteNameBox,inviteDividerBox)};
        }""")
        if not values["longNameClass"] or values["overflow"] or not values["titleInside"] or any(values[key] for key in ("overlapsKicker", "overlapsDate", "overlapsActions", "overlapsStageId", "overlapsSound")):
            raise AssertionError(f"Maximum-name stage layout failed for {template_id}: {values}")
        invitation_name_font = float(values["invitationNamesFontSize"].removesuffix("px"))
        if not values["invitationLongNameClass"] or not 22 <= invitation_name_font <= 26 or not values["invitationNamesInside"] or values["invitationNamesOverlapEvent"] or values["invitationNamesOverlapDivider"]:
            raise AssertionError(f"Maximum-name invitation-body layout failed for {template_id}: {values}")
        metrics["longNames320"][template_id] = values
        page.locator('[data-action="close-dialog"]').click()
        page.wait_for_function("!document.querySelector('#template-dialog').open")
    if errors:
        raise AssertionError("Browser errors during maximum-name capture: " + json.dumps(errors, ensure_ascii=False))
    context.close()


def main():
    for name in ("after", "after-mobile", "after-notes", "after-notes-mobile", "after-long-names"):
        (ROOT / "audit-assets" / name).mkdir(parents=True, exist_ok=True)
    metrics = {}
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        capture_viewport(browser, 1365, 900, "audit-assets/after", "after", metrics)
        capture_viewport(browser, 390, 844, "audit-assets/after-mobile", "after-mobile", metrics)
        capture_long_names(browser, metrics)
        browser.close()
    out = ROOT / "audit-assets" / "final-capture-metrics.json"
    out.write_text(json.dumps(metrics, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({
        "desktop": list(metrics.get("after", {})),
        "mobile": list(metrics.get("after-mobile", {})),
        "desktop_note_overlaps": {key: {"title": value["detailOverlapsTitle"], "date": value["detailOverlapsDate"]} for key, value in metrics.get("afterNotes", {}).items()},
        "mobile_note_overlaps": {key: {"title": value["detailOverlapsTitle"], "date": value["detailOverlapsDate"]} for key, value in metrics.get("after-mobileNotes", {}).items()},
        "long_name_font_sizes_at_320": {key: value["titleFontSize"] for key, value in metrics.get("longNames320", {}).items()},
        "metrics": str(out.relative_to(ROOT))
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
