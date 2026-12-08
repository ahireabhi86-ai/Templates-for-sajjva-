#!/usr/bin/env python3
"""Time full-motion flagship openings at natural speed in Chromium."""
from __future__ import annotations
import json
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE_URL = "http://127.0.0.1:4173/"
FLAGSHIPS = ("ME01", "GE02", "ME04", "MW07")
ROOT = Path(__file__).resolve().parents[1]


def main():
    rows = []
    errors: list[str] = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 1365, "height": 900}, reduced_motion="no-preference")
        page = context.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        response = page.goto(BASE_URL, wait_until="networkidle")
        if response is None or response.status != 200:
            raise AssertionError("Landing page did not return HTTP 200")
        if page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches"):
            raise AssertionError("The full-motion context unexpectedly prefers reduced motion")

        for template_id in FLAGSHIPS:
            page.locator(f'.template-card[data-id="{template_id}"] [data-action="open-template"]').click()
            button = page.locator('[data-action="stage-primary"]')
            stage = page.locator("[data-stage]")
            button.click()
            page.wait_for_function("document.querySelector('[data-stage]')?.classList.contains('is-playing')")
            start = time.monotonic()
            initial = page.evaluate("""() => {
              const stage=document.querySelector('[data-stage]');
              const title=stage.querySelector('.stage-title');
              const date=stage.querySelector('.stage-date');
              const progress=stage.querySelector('.stage-progress span');
              return {
                state:stage.className,
                duration: getComputedStyle(title).animationDuration,
                cssDuration: getComputedStyle(stage).getPropertyValue('--stage-duration').trim(),
                titleOpacity:getComputedStyle(title).opacity,
                dateOpacity:getComputedStyle(date).opacity,
                progressWidth:progress.getBoundingClientRect().width,
                motion:matchMedia('(prefers-reduced-motion: reduce)').matches
              };
            }""")
            if "is-playing" not in initial["state"]:
                raise AssertionError(f"{template_id} did not enter the playing state: {initial}")
            if initial["cssDuration"] != "9s" or initial["duration"] != "9s":
                raise AssertionError(f"{template_id} did not use the required 9s opening duration: {initial}")
            page.wait_for_function("document.querySelector('[data-stage]')?.classList.contains('is-open')", timeout=12000)
            elapsed = time.monotonic() - start
            page.wait_for_function("getComputedStyle(document.querySelector('.stage-title')).opacity === '1' && getComputedStyle(document.querySelector('.stage-date')).opacity === '1'")
            final = page.evaluate("""() => {
              const stage=document.querySelector('[data-stage]');
              return {
                state:stage.className,
                titleOpacity:getComputedStyle(stage.querySelector('.stage-title')).opacity,
                dateOpacity:getComputedStyle(stage.querySelector('.stage-date')).opacity,
                progressWidth:stage.querySelector('.stage-progress span').getBoundingClientRect().width,
                progressTrackWidth:stage.querySelector('.stage-progress').getBoundingClientRect().width,
                names:stage.querySelector('[data-preview="stageNames"]').textContent
              };
            }""")
            if not 8.5 <= elapsed <= 10.5:
                raise AssertionError(f"{template_id} finished outside the 9s tolerance ({elapsed:.3f}s)")
            if final["titleOpacity"] != "1" or final["dateOpacity"] != "1":
                raise AssertionError(f"{template_id} did not finish with visible names/date: {final}")
            if final["progressTrackWidth"] and final["progressWidth"] < final["progressTrackWidth"] - 2:
                raise AssertionError(f"{template_id} progress bar did not complete: {final}")
            rows.append({"template": template_id, "elapsedSeconds": round(elapsed, 3), "initial": initial, "final": final})
            page.locator('[data-action="close-dialog"]').click()
            page.wait_for_function("!document.querySelector('#template-dialog').open")

        # Check the full-motion skip/replay control path without waiting through a second full sequence.
        page.locator('.template-card[data-id="GE02"] [data-action="open-template"]').click()
        page.locator('[data-action="stage-primary"]').click()
        page.wait_for_function("document.querySelector('[data-stage]')?.classList.contains('is-playing')")
        page.locator('[data-action="stage-primary"]').click()
        page.wait_for_function("document.querySelector('[data-stage]')?.classList.contains('is-open')")
        page.locator('[data-action="stage-primary"]').click()
        page.wait_for_function("document.querySelector('[data-stage]')?.classList.contains('is-playing')")
        page.locator('[data-action="stage-primary"]').click()
        page.wait_for_function("document.querySelector('[data-stage]')?.classList.contains('is-open')")
        skip_replay = True
        if errors:
            raise AssertionError("Browser errors: " + json.dumps(errors, ensure_ascii=False))
        browser.close()

    output = {"mode": "no-preference", "durationSeconds": 9.0, "flagships": rows, "skipReplayPath": skip_replay, "errors": errors}
    out_path = ROOT / "audit-assets" / "full-motion-metrics.json"
    out_path.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"measuredSeconds": {row["template"]: row["elapsedSeconds"] for row in rows}, "skipReplayPath": skip_replay, "metrics": str(out_path.relative_to(ROOT))}, indent=2))

if __name__ == "__main__":
    main()
