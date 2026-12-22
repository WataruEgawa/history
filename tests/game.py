"""Playwright smoke test for the WebGL game. Run against the local static server."""

import os

from playwright.sync_api import expect, sync_playwright

URL = os.environ.get("GAME_URL", os.environ.get("ATLAS_URL", "http://127.0.0.1:8000/"))
STAGES = [
    ("jp-honnoji", "本能寺の変"),
    ("gr-marathon", "マラトンの戦い"),
    ("mx-fall", "テノチティトランの戦い"),
]


def in_view(page, selector):
    el = page.locator(selector)
    expect(el).to_be_visible()
    box = el.bounding_box()
    size = page.viewport_size
    for pos, length in [("x", "width"), ("y", "height")]:
        assert box[pos] >= -1 and box[pos] + box[length] <= size[length] + 1, (
            selector,
            box,
            size,
        )
    return box


def fighting(page):
    expect(page.locator("#modal")).to_be_hidden()
    expect(page.locator("#hud")).to_be_visible()
    expect(page.locator("#cinema")).to_be_hidden()
    expect(page.locator("#loading")).to_be_hidden()
    in_view(page, "#pause")
    page.wait_for_function("""() => {
          const canvas = document.querySelector('#game');
          return canvas.width > 0 && canvas.height > 0 &&
            document.querySelector('#heroName').textContent.trim() &&
            document.querySelector('#target').textContent.trim();
        }""")
    assert page.locator("#game").evaluate(
        "canvas => !canvas.getContext('webgl2').isContextLost()"
    )


def defeated_enemy(page):
    page.wait_for_function(
        "() => parseInt(document.querySelector('#kills').textContent, 10) > 0",
        timeout=30000,
    )


def desktop(page):
    page.locator("#story").click()
    expect(page.locator("#cinema")).to_be_visible()
    page.locator("#skip").click()
    fighting(page)
    page.keyboard.down("j")
    try:
        defeated_enemy(page)
    finally:
        page.keyboard.up("j")

    page.keyboard.press("Escape")
    expect(page.locator("#heading")).to_have_text("一時停止")
    page.locator("#resume").click()
    fighting(page)
    page.locator("#pause").click()
    page.locator("#retry").click()
    fighting(page)
    expect(page.locator("#kills")).to_have_text("0")
    page.locator("#pause").click()
    page.locator("#back").click()


def mobile(page, stage_id, title):
    page.locator("#choose").tap()
    rows = page.locator("#modal .stage-row")
    expect(rows).to_have_count(len(STAGES))
    rows.filter(has_text=title).tap()
    expect(page.locator("#place")).to_have_text(title)
    assert page.url.endswith("?stage=" + stage_id)
    page.locator("#info").tap()
    expect(page.locator("#panel .outline")).to_have_attribute(
        "href", "./assets/game/atlas.html#" + stage_id
    )
    page.locator("#close").tap()
    page.locator("#start").tap()
    page.locator("#skip").tap()
    fighting(page)

    # Dispatch real simultaneous fingers rather than two sequential taps.
    pad = in_view(page, "#pad")
    attack = in_view(page, "#attack")
    in_view(page, "#dash")
    in_view(page, "#burst")
    cdp = page.context.new_cdp_session(page)

    def touch(kind, *points):
        cdp.send(
            "Input.dispatchTouchEvent", {"type": kind, "touchPoints": list(points)}
        )

    def center(rect, finger):
        return {
            "x": rect["x"] + rect["width"] / 2,
            "y": rect["y"] + rect["height"] / 2,
            "id": finger,
        }

    initial_y = page.locator("#nub").bounding_box()["y"]
    stick, button = center(pad, 1), center(attack, 2)
    touch("touchStart", stick)
    try:
        stick["y"] -= pad["height"] * 0.32
        touch("touchMove", stick)
        touch("touchStart", stick, button)
        page.wait_for_function(
            "y => document.querySelector('#nub').getBoundingClientRect().y < y - 3",
            arg=initial_y,
        )
        defeated_enemy(page)
    finally:
        touch("touchEnd")
        cdp.detach()
    page.wait_for_function(
        "y => Math.abs(document.querySelector('#nub').getBoundingClientRect().y - y) < 2",
        arg=initial_y,
    )
    page.locator("#dash").tap()
    page.locator("#pause").tap()
    page.locator("#resume").tap()
    fighting(page)
    page.locator("#pause").tap()
    page.locator("#back").tap()


def check(browser, width, height, stage):
    phone = stage != 0
    page = browser.new_page(
        viewport={"width": width, "height": height}, is_mobile=phone, has_touch=phone
    )
    page.set_default_timeout(20000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on(
        "console", lambda msg: errors.append(msg.text) if msg.type == "error" else None
    )
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    try:
        page.goto(URL)
        in_view(page, "#start")
        expect(page.locator("#place")).to_have_text(STAGES[0][1])
        if phone:
            mobile(page, *STAGES[stage])
        else:
            desktop(page)
        in_view(page, "#start")
        expect(page.locator("#play")).to_be_hidden()
        expect(page.locator("#place")).to_have_text(STAGES[stage][1])
        assert not errors, errors
        print(f"{width}x{height} {STAGES[stage][1]} OK")
    finally:
        if errors:
            print("Browser errors:", errors)
        page.close()


if __name__ == "__main__":
    expect.set_options(timeout=20000)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("CHROMIUM"),
            args=[
                "--enable-unsafe-swiftshader",
                "--use-gl=angle",
                "--use-angle=swiftshader",
            ],
        )
        for i, (width, height) in enumerate([(1280, 720), (390, 844), (844, 390)]):
            check(browser, width, height, i)
        browser.close()
