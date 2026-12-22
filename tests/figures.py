"""Check the public gallery, all individual portraits, and the selection links."""

import os

from playwright.sync_api import expect, sync_playwright

URL = os.environ.get("ATLAS_URL", "http://127.0.0.1:8000/").rstrip("/") + "/"

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
    for w, h in [(320, 568), (390, 844), (844, 390), (1280, 720)]:
        page = browser.new_page(viewport={"width": w, "height": h}, has_touch=True)
        page.set_default_timeout(30000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.goto(URL)
        page.locator("#info").tap()
        expect(page.locator(".portrait")).to_have_count(3)
        page.locator("#openCast").tap()
        expect(page.locator(".fromCast")).to_have_count(25)
        assert page.locator("#modal").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
        assert page.locator(".fromCast").evaluate_all(
            "els=>els.every(el=>el.scrollWidth<=el.clientWidth+1)"
        )
        page.locator(".fromCast").filter(has_text="カエサル").tap()
        assert page.url.endswith("?stage=fr-alesia")
        expect(page.locator("#heading")).to_contain_text("カエサル")
        expect(page.locator("#fromBiography")).to_be_visible()
        page.locator("#returnCast").tap()
        page.locator(".fromCast").filter(has_text="竹崎季長").tap()
        assert page.url.endswith("?stage=jp-bunei")
        page.locator("#close").tap()
        expect(page.locator("#place")).to_have_text("文永の役")
        page.locator("#choose").tap()
        page.locator("#openCast").tap()
        page.locator(".fromCast").filter(has_text="明智光秀").tap()
        assert page.url.endswith("?stage=jp-honnoji")
        assert not errors, errors
        print(w, h, "gallery OK", flush=True)
        page.close()
    browser.close()
