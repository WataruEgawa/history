"""Atlas gallery, portraits, chapter references and map hand-off."""

import os

from playwright.sync_api import expect, sync_playwright

ROOT = os.environ.get("ATLAS_URL", "http://127.0.0.1:8000/").rstrip("/") + "/"
URL = ROOT + "assets/game/atlas.html"


def verify(browser, w, h):
    mobile = w < 950
    page = browser.new_page(
        viewport={"width": w, "height": h}, is_mobile=mobile, has_touch=mobile
    )
    page.set_default_timeout(12000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)

    def press(selector):
        target = page.locator(selector)
        target.tap() if mobile else target.click()

    def check_layout():
        assert page.locator("#dialog, #content, .fromCast").evaluate_all(
            "els=>els.every(el=>el.scrollWidth<=el.clientWidth+1)"
        )
        expect(page.locator('#dialog a[href*="join="]')).to_have_count(0)

    try:
        page.goto(URL)
        press("#people")
        tiles = page.locator(".fromCast")
        expect(tiles).to_have_count(25)
        assert tiles.locator("img").evaluate_all(
            """async imgs => {
                for (const img of imgs) img.loading = 'eager';
                await Promise.all(imgs.map(img => img.decode()));
                return new Set(imgs.map(img => img.src)).size === 25;
            }"""
        )
        check_layout()
        search = page.get_by_role("searchbox", name="人物を検索")
        search.fill("1582")
        expect(page.locator(".fromCast:visible")).to_have_count(3)
        search.fill("かえさる")
        expect(page.locator(".fromCast:visible")).to_have_count(1)
        press(".fromCast:visible")
        expect(page.locator("#dialog-title")).to_contain_text("カエサル")
        expect(page.locator(".person-bio a")).to_have_attribute("target", "_blank")
        expect(page).to_have_url(URL)
        check_layout()
        press("#returnCast")
        expect(search).to_have_value("かえさる")
        search.fill("")
        press('.fromCast:has-text("竹崎季長")')
        expect(page.locator("#fromBiography")).to_have_text("地図で歴史をたどる")
        press("#fromBiography")
        expect(page.locator("#dialog")).to_be_hidden()
        expect(page).to_have_url(URL + "#jp-kamakura")
        expect(page.locator('.steps [data-chapter="0"]')).to_have_attribute(
            "aria-pressed", "true"
        )
        expect(page.locator("a.enlist")).to_have_count(0)
        press("button.enlist")
        expect(page).to_have_url(URL + "#jp-bunei")
        press("#chapterPeople")
        expect(page.locator(".person-profile")).to_have_count(5)
        expect(page.locator("#content")).to_contain_text("博多の御家人")
        expect(page.locator("#content")).to_contain_text("菊池武房")
        assert page.locator('.people-sources a[href^="https://"]').count() >= 3
        check_layout()
        press("#openCast")
        press('.fromCast:has-text("明智光秀")')
        press("#returnCast")
        expect(tiles.filter(has_text="明智光秀")).to_be_focused()
        press('.fromCast:has-text("明智光秀")')
        press("#fromBiography")
        expect(page).to_have_url(URL + "#jp-heian")
        press("button.enlist")
        press("#chapterPeople")
        expect(page.locator(".person-profile")).to_have_count(6)
        expect(page.locator("#content")).to_contain_text("森蘭丸")
        press("#close")
        expect(page).to_have_url(URL + "#jp-honnoji")
        assert not errors, errors
        print(w, h, "gallery OK", flush=True)
    finally:
        page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
        for size in [(320, 568), (390, 844), (844, 390), (768, 1024), (1280, 720)]:
            verify(browser, *size)
        browser.close()
