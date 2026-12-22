"""Map chapters, playable flags and launch targets. Uses the atlas test server."""
import os
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import sync_playwright

URL = os.environ.get("ATLAS_URL", "http://127.0.0.1:8000/").rstrip("/") + "/assets/game/atlas.html"
BATTLES = [
    "gr-marathon", "tn-carthage", "fr-alesia", "gb-hastings",
    "iq-mongols", "jp-bunei", "tr-istanbul", "mx-fall",
    "in-panipat", "pe-cajamarca", "jp-honnoji", "et-adwa",
]


def verify(browser, width, height):
    mobile = width < 950
    page = browser.new_page(
        viewport={"width": width, "height": height},
        is_mobile=mobile,
        has_touch=mobile,
    )
    page.set_default_timeout(6000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)

    def press(selector):
        target = page.locator(selector).first
        target.tap() if mobile else target.click()

    def assert_join(stage):
        link = page.locator("a.enlist")
        assert link.is_visible()
        target = urlparse(link.evaluate("a=>a.href"))
        assert target.path == "/"
        assert parse_qs(target.query) == {"stage": [stage], "join": ["1"]}
        assert page.locator(".pin.current.battle-pin").get_attribute("data-pin") == stage
        assert page.evaluate("document.body.scrollWidth <= innerWidth")
        for el in (link, page.locator(".steps")):
            rect = el.bounding_box()
            assert rect["x"] >= -1 and rect["x"] + rect["width"] <= width + 1

    def current_text(step):
        assert page.locator(f'.steps [data-chapter="{step}"]').get_attribute("aria-pressed") == "true"
        return page.locator(".reading p").first.inner_text()

    try:
        page.goto(URL + "?route=1#jp-honnoji")
        assert page.url.endswith("#jp-heian")
        current_text(0)
        press("button.enlist")
        assert_join("jp-honnoji")
        press("#campaigns")
        assert page.locator("#directory [data-battle]").evaluate_all(
            "buttons => buttons.map(button=>button.dataset.battle)"
        ) == BATTLES
        press("#close")

        # The desktop run visits every chapter. Smaller screens cover regions,
        # dense groups of overlapping pins, and differing title lengths.
        for stage in BATTLES if not mobile else ["gr-marathon", "tr-istanbul", "jp-bunei"]:
            press("#campaigns")
            press(f'#directory [data-battle="{stage}"]')
            assert_join(stage)
            middle = current_text(1)
            press('.steps [data-chapter="2"]')
            ending = current_text(2)
            assert parse_qs(urlparse(page.url).query)["route"] == ["after"]
            assert_join(stage)
            press('.steps [data-chapter="0"]')
            beginning = current_text(0)
            assert len(set([beginning, middle, ending])) == 3
            press("button.enlist")
            assert_join(stage)
            assert current_text(1) == middle

        page.goto(URL + "?route=after#mx-fall")
        current_text(2)
        assert_join("mx-fall")
        press(".reading .source")
        assert page.locator('#content a[href^="https://"]').count() >= 1
        press("#close")
        press(".pin.current.battle-pin")
        if page.locator("#dialog").is_visible():
            press('#dialog [data-event="mx-fall"]')
        assert_join("mx-fall")
        press("#era")
        press('[data-era="15"]')
        assert page.locator(".no-battles").is_visible()
        press("#campaigns")
        press('#directory [data-battle="et-adwa"]')
        assert_join("et-adwa")
        press("footer [data-history-note]")
        press("#editorial details summary")
        note = page.locator("#editorial textarea")
        assert "#et-adwa" in note.input_value()
        note.fill("地図からのメモ")
        if not page.evaluate("Boolean(navigator.share)"):
            assert not page.locator("#shareNote").is_visible()
        press("#editorial header button")
        assert not page.locator("#editorial").is_visible()
        assert not errors, errors
        print(f"historical route {width}x{height} OK", flush=True)
    finally:
        if errors:
            print(errors)
        page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("CHROMIUM"), args=["--disable-gpu"]
        )
        for size in [(1280, 800), (390, 844), (844, 390), (320, 667)]:
            verify(browser, *size)
        browser.close()
