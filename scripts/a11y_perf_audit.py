#!/usr/bin/env python3
"""Pragmatic Chromium accessibility and frontend performance checks.

This is not a WCAG certification or a production/device benchmark. It checks
keyboard/focus behavior, accessible names and selected responsive/performance
signals in the local prototype.
"""
from __future__ import annotations
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE_URL = "http://127.0.0.1:4173/"
FLAGSHIPS = ("ME01", "GE02", "ME04", "MW07")
ROOT = Path(__file__).resolve().parents[1]
CONTROL_ROLES = {"button", "link", "textbox", "combobox", "checkbox", "spinbutton", "dialog", "tab"}


def visible_ax_controls(session):
    nodes = session.send("Accessibility.getFullAXTree")["nodes"]
    controls = []
    for node in nodes:
        role = node.get("role", {}).get("value")
        if role not in CONTROL_ROLES or node.get("ignored", False):
            continue
        controls.append({
            "role": role,
            "name": node.get("name", {}).get("value", ""),
            "disabled": node.get("disabled", {}).get("value", False),
        })
    return controls


def main():
    result = {"scope": "local Chromium prototype; not a WCAG or physical-device certification", "flagships": {}, "keyboard": {}, "performance": {}}
    errors: list[str] = []
    external_requests: list[str] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce", device_scale_factor=1)
        page = context.new_page()
        page.add_init_script("""() => {
          window.__sajjvaAudit = {longTasks: [], layoutShifts: []};
          try { new PerformanceObserver(list => window.__sajjvaAudit.longTasks.push(...list.getEntries().map(e => ({duration:e.duration,startTime:e.startTime}))))
            .observe({type:'longtask', buffered:true}); } catch(e) {}
          try { new PerformanceObserver(list => window.__sajjvaAudit.layoutShifts.push(...list.getEntries().filter(e => !e.hadRecentInput).map(e => ({value:e.value,startTime:e.startTime}))))
            .observe({type:'layout-shift', buffered:true}); } catch(e) {}
        }""")
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
        page.on("request", lambda request: external_requests.append(request.url) if not request.url.startswith(BASE_URL) else None)
        response = page.goto(BASE_URL, wait_until="networkidle")
        if response is None or response.status != 200:
            raise AssertionError("Landing page did not return HTTP 200")
        page.wait_for_function("document.querySelectorAll('.template-card').length === 60")

        # Keyboard-open a dialog; ensure the not-yet-visible scene hotspot is not tabbable.
        opener = page.locator('.template-card[data-id="ME01"] [data-action="open-template"]')
        opener.focus()
        page.keyboard.press("Enter")
        page.wait_for_function("document.querySelector('#template-dialog').open")
        page.wait_for_function("document.activeElement?.dataset?.action === 'close-dialog'")
        focus_path = ["Close invitation preview"]
        for _ in range(2):
            page.keyboard.press("Tab")
            focus_path.append(page.evaluate("""() => {
              const e=document.activeElement;
              return e.getAttribute('aria-label') || (e.innerText || e.id || e.tagName).trim().replace(/\\s+/g,' ').slice(0,64);
            }"""))
        hidden_hotspot = page.locator(".scene-hotspot")
        if not hidden_hotspot.is_disabled():
            raise AssertionError("ME01 scene hotspot should be disabled before the opening is complete")
        if page.evaluate("document.activeElement.dataset.action === 'scene-detail'"):
            raise AssertionError("Invisible scene hotspot entered the tab sequence")
        if page.evaluate("document.activeElement.dataset.action !== 'stage-primary'"):
            raise AssertionError(f"Unexpected keyboard order before opening: {focus_path}")
        page.keyboard.press("Enter")
        page.wait_for_function("document.querySelector('[data-stage]')?.classList.contains('is-open')")
        page.wait_for_function("getComputedStyle(document.querySelector('.stage-title')).opacity === '1' && getComputedStyle(document.querySelector('.stage-date')).opacity === '1'")
        if hidden_hotspot.is_disabled():
            raise AssertionError("Scene hotspot did not enable in the open state")
        focus_style = page.evaluate("""() => {
          const e=document.activeElement, s=getComputedStyle(e);
          return {action:e.dataset.action, focusVisible:e.matches(':focus-visible'), outlineStyle:s.outlineStyle, outlineWidth:s.outlineWidth, outlineColor:s.outlineColor};
        }""")
        if focus_style["action"] != "stage-primary":
            raise AssertionError(f"Enter did not activate the focused stage button: {focus_style}")

        sound = page.locator(".stage-sound")
        sound.focus()
        page.keyboard.press("Enter")
        sound_focus_on = page.evaluate("""() => ({action:document.activeElement.dataset.action,pressed:document.activeElement.getAttribute('aria-pressed')})""")
        if sound_focus_on != {"action": "toggle-sound", "pressed": "true"}:
            raise AssertionError(f"Sound toggle lost keyboard focus or state after rerender: {sound_focus_on}")
        page.keyboard.press("Enter")
        sound_focus_off = page.evaluate("""() => ({action:document.activeElement.dataset.action,pressed:document.activeElement.getAttribute('aria-pressed')})""")
        if sound_focus_off != {"action": "toggle-sound", "pressed": "false"}:
            raise AssertionError(f"Sound toggle did not return to off with focus retained: {sound_focus_off}")

        customize_mode = page.locator('.side-panel-tabs [data-action="side-mode"][data-mode="customize"]')
        customize_mode.focus()
        page.keyboard.press("Enter")
        customize_focus = page.evaluate("""() => ({mode:document.activeElement.dataset.mode,pressed:document.activeElement.getAttribute('aria-pressed'),inside:document.querySelector('#template-dialog').contains(document.activeElement)})""")
        if customize_focus != {"mode": "customize", "pressed": "true", "inside": True}:
            raise AssertionError(f"Customize mode lost focus/state after rerender: {customize_focus}")
        page.keyboard.press("Shift+Tab")
        page.keyboard.press("Enter")
        notes_focus = page.evaluate("""() => ({mode:document.activeElement.dataset.mode,pressed:document.activeElement.getAttribute('aria-pressed')})""")
        if notes_focus != {"mode": "notes", "pressed": "true"}:
            raise AssertionError(f"Design notes mode lost focus/state after rerender: {notes_focus}")
        page.locator('[data-action="stage-primary"]').focus()
        page.keyboard.press("Shift+Tab")
        page.keyboard.press("Shift+Tab")
        hotspot_focus = page.evaluate("""() => ({action:document.activeElement.dataset.action, focusVisible:document.activeElement.matches(':focus-visible')})""")
        if hotspot_focus["action"] != "scene-detail" or not hotspot_focus["focusVisible"]:
            raise AssertionError(f"Open-state scene hotspot is not keyboard reachable with a focus indicator: {hotspot_focus}")
        page.keyboard.press("Enter")
        page.wait_for_function("!document.querySelector('.scene-detail').hidden")
        if page.locator(".scene-hotspot").get_attribute("aria-pressed") != "true":
            raise AssertionError("Scene note button aria-pressed did not update")
        if not page.locator(".scene-detail").get_attribute("aria-live"):
            raise AssertionError("Scene note is missing its live-region announcement")
        ax = visible_ax_controls(context.new_cdp_session(page))
        unnamed = [item for item in ax if not item["name"]]
        if unnamed:
            raise AssertionError("Unnamed interactive controls in ME01 AX tree: " + json.dumps(unnamed, ensure_ascii=False))
        if not any(item["role"] == "dialog" and item["name"] for item in ax):
            raise AssertionError("Invitation dialog is missing an accessible name")
        page.keyboard.press("Escape")
        page.wait_for_function("!document.querySelector('#template-dialog').open")
        restored = page.locator('.template-card[data-id="ME01"] [data-action="open-template"]').evaluate("element => element === document.activeElement")
        if not restored:
            raise AssertionError("Closing the dialog did not restore focus to its opener")
        result["keyboard"] = {"openByEnter": True, "initialFocus": "close button", "tabOrder": focus_path, "hiddenHotspotSkipped": True, "openByEnterReducedMotion": True, "noteKeyboardToggle": True, "hotspotTabFocus": hotspot_focus, "soundFocusRestored": sound_focus_off, "sideModeFocusRestored": {"customize": customize_focus, "notes": notes_focus}, "escapeCloses": True, "focusRestored": True, "activeButtonFocusStyle": focus_style, "unnamedControls": 0}

        # Audit accessible names and open-state behavior for each flagship.
        for template_id in FLAGSHIPS:
            if template_id == "ME01":
                page.locator('.template-card[data-id="ME01"] [data-action="open-template"]').click()
            else:
                page.locator(f'.template-card[data-id="{template_id}"] [data-action="open-template"]').click()
            page.locator('[data-action="stage-primary"]').click()
            page.wait_for_function("document.querySelector('[data-stage]')?.classList.contains('is-open')")
            page.wait_for_function("getComputedStyle(document.querySelector('.stage-title')).opacity === '1' && getComputedStyle(document.querySelector('.stage-date')).opacity === '1'")
            state = page.evaluate("""() => ({
              reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,
              stage:document.querySelector('[data-stage]').className,
              title:document.querySelector('.stage-title').textContent.trim(),
              titleVisible:getComputedStyle(document.querySelector('.stage-title')).opacity === '1',
              dateVisible:getComputedStyle(document.querySelector('.stage-date')).opacity === '1',
              hotspotEnabled:!document.querySelector('.scene-hotspot').disabled,
              overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
              imageLabel:document.querySelector('.stage-art svg')?.getAttribute('aria-label') || ''
            })""")
            if not state["reducedMotion"] or not state["titleVisible"] or not state["dateVisible"] or not state["hotspotEnabled"] or state["overflow"] != 0 or not state["imageLabel"]:
                raise AssertionError(f"Flagship a11y/layout state failed for {template_id}: {state}")
            controls = visible_ax_controls(context.new_cdp_session(page))
            missing = [item for item in controls if not item["name"]]
            if missing:
                raise AssertionError(f"Unnamed controls for {template_id}: {json.dumps(missing, ensure_ascii=False)}")
            result["flagships"][template_id] = {**state, "accessibleControls": len(controls), "unnamedControls": len(missing)}

            if template_id == "MW07":
                page.locator('.side-panel-tabs [data-action="side-mode"][data-mode="customize"]').click()
                checkbox = page.locator("#edit-urdu-wordmark")
                if checkbox.is_checked():
                    raise AssertionError("MW07 Urdu wordmark must default off")
                checkbox.check()
                if page.locator(".approved-urdu").inner_text() != "نکاح":
                    raise AssertionError("MW07 Urdu wordmark opt-in text did not appear")
                font_loaded = page.evaluate("""async () => {
                  await document.fonts.load('32px "SAJJVA Noto Nastaliq Urdu"', 'نکاح');
                  return document.fonts.check('32px "SAJJVA Noto Nastaliq Urdu"', 'نکاح');
                }""")
                if not font_loaded:
                    raise AssertionError("MW07 Nastaliq subset did not load")
                if page.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth") != 0:
                    raise AssertionError("MW07 Urdu opt-in causes horizontal overflow at 390px")
                result["flagships"][template_id]["urduOptIn"] = {"defaultOff": True, "fontLoaded": True, "mobileOverflow": 0}
                checkbox.uncheck()
            page.locator('[data-action="close-dialog"]').click()
            page.wait_for_function("!document.querySelector('#template-dialog').open")

        # Capture browser-only performance signals after page load and interactions.
        result["performance"] = page.evaluate("""() => {
          const nav=performance.getEntriesByType('navigation')[0];
          const paint=performance.getEntriesByType('paint');
          const resources=performance.getEntriesByType('resource').map(r=>({
            name:new URL(r.name).pathname, durationMs:+r.duration.toFixed(1), encodedBytes:r.encodedBodySize||0,
            transferBytes:r.transferSize||0, initiatorType:r.initiatorType
          }));
          return {
            viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},
            navigation:nav?{ttfbMs:+nav.responseStart.toFixed(1),domContentLoadedMs:+nav.domContentLoadedEventEnd.toFixed(1),loadMs:+nav.loadEventEnd.toFixed(1)}:null,
            paint:Object.fromEntries(paint.map(x=>[x.name,+x.startTime.toFixed(1)])),
            resources,
            resourceBytes:resources.reduce((sum,r)=>sum+r.encodedBytes,0),
            longTasks:window.__sajjvaAudit?.longTasks||[],
            layoutShifts:window.__sajjvaAudit?.layoutShifts||[],
            memory:performance.memory?{usedJSHeapSize:performance.memory.usedJSHeapSize,totalJSHeapSize:performance.memory.totalJSHeapSize}:null
          };
        }""")
        if errors:
            raise AssertionError("Browser errors: " + json.dumps(errors, ensure_ascii=False))
        if external_requests:
            raise AssertionError("Unexpected external requests in prototype: " + json.dumps(external_requests))
        result["errors"] = errors
        result["externalRequests"] = external_requests
        browser.close()

    out_path = ROOT / "audit-assets" / "a11y-performance-metrics.json"
    out_path.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({
        "keyboard": result["keyboard"],
        "flagships": {key: {"titleVisible": value["titleVisible"], "unnamedControls": value["unnamedControls"], "overflow": value["overflow"]} for key,value in result["flagships"].items()},
        "performance": {"navigation": result["performance"]["navigation"], "resourceBytes": result["performance"]["resourceBytes"], "longTaskCount": len(result["performance"]["longTasks"]), "layoutShiftCount": len(result["performance"]["layoutShifts"]), "resourcePaths": [r["name"] for r in result["performance"]["resources"]]},
        "metrics": str(out_path.relative_to(ROOT))
    }, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
