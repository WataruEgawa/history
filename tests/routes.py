"""Map chapters, playable flags and launch targets. Uses the atlas test server."""

import os
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import expect, sync_playwright

ROOT = os.environ.get("ATLAS_URL", "http://127.0.0.1:8000/").rstrip("/") + "/"
URL = ROOT + "assets/game/atlas.html"
BATTLES = [
    "gr-marathon",
    "tn-carthage",
    "fr-alesia",
    "gb-hastings",
    "iq-mongols",
    "jp-bunei",
    "tr-istanbul",
    "mx-fall",
    "in-panipat",
    "pe-cajamarca",
    "jp-honnoji",
    "et-adwa",
]


def opening(browser):
    """Advance the real opening timers without waiting for wall-clock delays."""
    page = browser.new_page(locale="ja-JP", viewport={"width": 1280, "height": 720})
    page.clock.install()
    try:
        page.goto(ROOT)
        expect(page.locator("#disclaimer")).to_be_visible()
        page.clock.fast_forward(5500)
        expect(page.locator("#credits")).to_be_visible()
        page.clock.fast_forward(3000)
        expect(page.locator("#start")).to_be_visible()
        page.clock.fast_forward(10000)
        expect(page).to_have_url(ROOT)
        expect(page.locator("#start")).to_be_visible()
        page.locator("#start").click()
        expect(page).to_have_url(URL)
        expect(page.locator("#detail")).to_be_hidden()
        expect(page.locator(".pin.current")).to_have_count(0)
        page.locator(".brand").click()
        expect(page).to_have_url(ROOT + "?title=1")
        expect(page.locator("#start")).to_be_visible()
        expect(page.locator("#disclaimer")).to_be_hidden()
    finally:
        page.close()


def read_without_playing(browser):
    """Reading from a map pin never requires starting WebGL or counting a play."""
    page = browser.new_page(locale="ja-JP", 
        viewport={"width": 390, "height": 844},
        has_touch=True,
        is_mobile=True,
        reduced_motion="reduce",
    )
    requested = []
    page.on("request", lambda r: requested.append(r.url))
    page.clock.install()
    try:
        page.goto(ROOT)
        page.clock.fast_forward(10000)
        expect(page.locator("#disclaimer")).to_be_visible()
        page.locator("#advance").tap()
        expect(page.locator("#credits")).to_be_visible()
        page.locator("#advance").tap()
        page.locator("#notes").tap()
        assert "undefined" not in page.locator("#editorial textarea").input_value()
        page.locator("#editorial header button").tap()
        page.locator("#replay").tap()
        expect(page.locator("#disclaimer")).to_be_visible()
        page.keyboard.press("Escape")
        page.keyboard.press("Enter")
        expect(page).to_have_url(URL)
        expect(page.locator("#detail")).to_be_hidden()
        page.locator('[data-pin="jp-honnoji"]').tap()
        if page.locator("#dialog").is_visible():
            page.locator('#dialog [data-event="jp-honnoji"]').tap()
        expect(page.locator("#detail")).to_contain_text("明智光秀")
        expect(page.locator("a.enlist")).to_be_visible()
        page.locator('[data-chapter="2"]').tap()
        expect(page.locator("a.enlist")).to_have_count(0)
        page.locator("#unselect").tap()
        expect(page.locator("#detail")).to_be_hidden()
        assert not any(
            url.endswith(("/three.js", "/engine.js", "/api/plays")) for url in requested
        )
    finally:
        page.close()


def verify(browser, width, height):
    mobile = width < 950
    page = browser.new_page(locale="ja-JP", 
        viewport={"width": width, "height": height},
        is_mobile=mobile,
        has_touch=mobile,
    )
    page.set_default_timeout(12000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)

    def press(selector):
        target = page.locator(selector).first
        target.tap() if mobile else target.click()

    def assert_join(stage):
        link = page.locator("a.enlist")
        expect(link).to_be_visible()
        assert urlparse(page.url).fragment == stage
        assert not urlparse(page.url).query
        expect(page.locator("button.enlist")).to_have_count(0)
        target = urlparse(link.evaluate("a=>a.href"))
        assert target.path == "/"
        assert parse_qs(target.query) == {"stage": [stage], "join": ["1"]}
        assert (
            page.locator(".pin.current.battle-pin").get_attribute("data-pin") == stage
        )
        assert page.evaluate("document.body.scrollWidth <= innerWidth")
        for el in (link, page.locator(".steps")):
            rect = el.bounding_box()
            assert rect["x"] >= -1 and rect["x"] + rect["width"] <= width + 1

    def current_text(step):
        expect(page.locator(f'.steps [data-chapter="{step}"]')).to_have_attribute(
            "aria-pressed", "true"
        )
        if step != 1:
            expect(page.locator("a.enlist")).to_have_count(0)
            expect(page.locator("button.enlist")).to_be_visible()
        return page.locator(".reading p").first.inner_text()

    try:
        page.goto(URL)
        expect(page.locator("#detail")).to_be_hidden()
        expect(page.locator(".pin.current")).to_have_count(0)
        expect(page.locator("#routes, #no-battles, .no-battles")).to_have_count(0)
        campaigns = page.locator("#campaigns")
        expect(campaigns).to_contain_text("歴史の旅")
        viewport = page.locator("#viewport").bounding_box()
        assert campaigns.bounding_box()["y"] >= viewport["y"] + viewport["height"] - 1

        # Old links still reach the lead-in. A direct map event is a battle chapter.
        page.goto(ROOT + "?stage=jp-honnoji")
        current_text(0)
        assert page.url.endswith("#jp-takamatsu")
        page.goto(URL + "?route=1#jp-honnoji")
        current_text(0)
        assert page.url.endswith("#jp-takamatsu")
        press("button.enlist")
        assert_join("jp-honnoji")
        press("#unselect")
        expect(page.locator("#detail")).to_be_hidden()
        expect(page.locator(".pin.current")).to_have_count(0)
        page.goto(URL + "#jp-honnoji")
        current_text(1)
        assert_join("jp-honnoji")
        press("#campaigns")
        directory = page.locator("#directory [data-battle]").evaluate_all(
            "buttons => buttons.map(button=>button.dataset.battle)"
        )
        assert len(directory) == len(set(directory)) == 72
        assert [s for s in directory if s in BATTLES] == BATTLES
        press("#close")

        # The desktop run visits every chapter. Smaller screens cover regions,
        # dense groups of overlapping pins, and differing title lengths.
        for stage in (
            BATTLES if not mobile else ["gr-marathon", "tr-istanbul", "jp-bunei"]
        ):
            press("#campaigns")
            press(f'#directory [data-battle="{stage}"]')
            beginning = current_text(0)
            press("button.enlist")
            middle = current_text(1)
            assert_join(stage)
            press('.steps [data-chapter="2"]')
            ending = current_text(2)
            assert parse_qs(urlparse(page.url).query)["route"] == ["after"]
            assert len({beginning, middle, ending}) == 3
            press("button.enlist")
            assert current_text(1) == middle
            assert_join(stage)
            press('.steps [data-chapter="0"]')
            assert current_text(0) == beginning
            press("button.enlist")
            assert_join(stage)
            assert current_text(1) == middle

        page.goto(URL + "?route=after#mx-fall")
        current_text(2)
        expect(page.locator(".pin.current.battle-pin")).to_have_attribute(
            "data-pin", "mx-fall"
        )
        press(".reading .source")
        assert page.locator('#content a[href^="https://"]').count() >= 1
        press("#close")
        press(".pin.current.battle-pin")
        if page.locator("#dialog").is_visible():
            press('#dialog [data-event="mx-fall"]')
        assert_join("mx-fall")
        press("#era")
        press('[data-era="15"]')
        expect(page.locator("#detail")).to_be_hidden()
        expect(page.locator(".pin.current, .pin.battle-pin")).to_have_count(0)
        expect(page.locator("#routes, #no-battles, .no-battles")).to_have_count(0)
        expect(page).to_have_url(URL + "?era=15")
        page.reload()
        expect(page.locator("#slider")).to_have_value("15")
        expect(page.locator("#detail")).to_be_hidden()
        press("#campaigns")
        press('#directory [data-battle="et-adwa"]')
        current_text(0)
        press("button.enlist")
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
        opening(browser)
        read_without_playing(browser)
        for size in [(1280, 800), (390, 844), (844, 390), (320, 667)]:
            verify(browser, *size)
        browser.close()
