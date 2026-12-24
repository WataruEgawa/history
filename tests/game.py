"""Playwright smoke test for the WebGL game. Run against the local static server."""

import os
from urllib.parse import urljoin

from playwright.sync_api import expect, sync_playwright

URL = (
    os.environ.get(
        "GAME_URL", os.environ.get("ATLAS_URL", "http://127.0.0.1:8000/")
    ).rstrip("/")
    + "/"
)
MAP = urljoin(URL, "assets/game/atlas.html")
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
        timeout=150000,
    )


def launch(page, stage_id, title, phone):
    def press(selector):
        target = page.locator(selector)
        target.tap() if phone else target.click()

    page.goto(URL)
    # A tap on either of the opening screens advances only one step.
    in_view(page, "#disclaimer")
    press("#advance")
    in_view(page, "#credits")
    expect(page.locator("#start")).to_be_hidden()
    press("#advance")
    in_view(page, "#start")
    expect(page.locator("#start")).to_contain_text("TAP TO START")
    press("#start")
    expect(page).to_have_url(MAP)
    expect(page.locator("#detail")).to_be_hidden()
    press("#campaigns")
    expect(page.locator("#directory [data-battle]")).to_have_count(72)
    entry = f'#directory [data-battle="{stage_id}"]'
    expect(page.locator(entry)).to_contain_text(title)
    press(entry)
    expect(page.locator('.steps [data-chapter="0"]')).to_have_attribute(
        "aria-pressed", "true"
    )
    expect(page.locator("a.enlist")).to_have_count(0)
    press("button.enlist")
    expect(page).to_have_url(MAP + "#" + stage_id)
    expect(page.locator('.steps [data-chapter="1"]')).to_have_attribute(
        "aria-pressed", "true"
    )
    assert (
        page.locator("a.enlist").evaluate("el => el.href")
        == URL + "?stage=" + stage_id + "&join=1"
    )
    press("a.enlist")
    expect(page.locator("#cinema")).to_be_visible()
    expect(page).to_have_url(URL + "?stage=" + stage_id)
    press("#holdCaption")
    expect(page.locator("#holdCaption")).to_have_text("字幕を再開")
    expect(page.locator("#caption")).to_have_css("opacity", "1")
    press("#holdCaption")
    expect(page.locator("#holdCaption")).to_have_text("字幕を止める")
    press("#skip")
    fighting(page)


def desktop(page):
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
    page.locator("#confirmExit").click()
    fighting(page)
    expect(page.locator("#kills")).to_have_text("0")
    page.locator("#pause").click()
    page.locator("#back").click()
    page.locator("#confirmExit").click()


def mobile(page):
    # Dispatch real simultaneous fingers rather than two sequential taps.
    pad = in_view(page, "#pad")
    attack = in_view(page, "#attack")
    in_view(page, "#dash")
    in_view(page, "#burst")
    in_view(page, "#skill")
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
    page.locator("#confirmExit").tap()


def check(browser, width, height, stage):
    phone = stage != 0
    page = browser.new_page(locale="ja-JP", 
        viewport={"width": width, "height": height}, is_mobile=phone, has_touch=phone
    )
    page.set_default_timeout(90000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on(
        "console", lambda msg: errors.append(msg.text) if msg.type == "error" else None
    )
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    try:
        stage_id, title = STAGES[stage]
        launch(page, stage_id, title, phone)
        if phone:
            mobile(page)
        else:
            desktop(page)
        # Leaving a paused battle restores its map record, not a stage picker.
        expect(page).to_have_url(MAP + "#" + stage_id)
        expect(page.locator("#play")).to_be_hidden()
        expect(page.locator('.steps [data-chapter="1"]')).to_have_attribute(
            "aria-pressed", "true"
        )
        expect(page.locator(".pin.current.battle-pin")).to_have_attribute(
            "data-pin", stage_id
        )
        expect(page.locator("a.enlist")).to_be_visible()
        assert not errors, errors
        print(f"{width}x{height} {STAGES[stage][1]} OK")
    finally:
        if errors:
            print("Browser errors:", errors)
        page.close()


if __name__ == "__main__":
    expect.set_options(timeout=90000)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("CHROMIUM"),
            args=[
                "--disable-gpu-compositing",
                "--disable-gpu-rasterization",
                "--enable-unsafe-swiftshader",
                "--use-gl=angle",
                "--use-angle=swiftshader",
            ],
        )
        for i, (width, height) in enumerate([(1280, 720), (390, 844), (844, 390)]):
            check(browser, width, height, i)
        browser.close()
