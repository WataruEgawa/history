"""Verify manual orders across touch and keyboard, pause, and restart."""

import os
import re
from urllib.parse import urlencode

from playwright.sync_api import expect, sync_playwright

ROOT = os.environ.get("GAME_URL", os.environ.get("ATLAS_URL", "http://127.0.0.1:8000/"))
ROOT = ROOT.rstrip("/") + "/"


def check_layout(page):
    boxes = page.evaluate("""() => Object.fromEntries(
        ['orderButton', 'mission', 'pad', 'heroName', 'hpNum'].map(id => [
            id, document.getElementById(id).getBoundingClientRect().toJSON()
        ]))""")
    button = boxes["orderButton"]
    assert min(button["width"], button["height"]) >= 44, button
    for axis, end in [("width", "right"), ("height", "bottom")]:
        assert button[axis] <= button[end] <= page.viewport_size[axis], button
    for one, two in [
        ("orderButton", "mission"),
        ("orderButton", "pad"),
        ("heroName", "hpNum"),
    ]:
        a, b = boxes[one], boxes[two]
        assert (
            min(a["right"], b["right"]) <= max(a["left"], b["left"])
            or min(a["bottom"], b["bottom"]) <= max(a["top"], b["top"])
        ), (one, a, two, b)


def verify(browser, width, height, stage):
    mobile = width < 900
    melee = stage == "jp-honnoji"
    name = "森蘭丸" if melee else "周瑜"
    page = browser.new_page(locale="ja-JP", 
        viewport={"width": width, "height": height},
        has_touch=mobile,
        is_mobile=mobile,
        reduced_motion="reduce",
    )
    page.set_default_timeout(30000)
    page.add_init_script(
        "localStorage.setItem('echoes:mute','1');"
        "localStorage.setItem('echoes:quality','light')"
    )
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    find = page.locator

    def press(selector):
        if mobile:
            find(selector).tap()
        else:
            find(selector).click()

    try:
        params = {"stage": stage, "join": 1}
        if melee:
            params["leader"] = name
        page.goto(ROOT + "?" + urlencode(params))
        press("#skip" if melee else "#sortie")
        expect(find("#hud")).to_be_visible()
        expect(find("#heroName")).to_have_text(name)
        if melee:
            expect(find("#bossTitle")).to_have_text("明智光秀")
            expect(find("#wardCount")).to_have_text(re.compile(r"^\d+$"))
        order = find("#orderButton")
        expect(order).to_be_visible()
        expect(order).to_be_enabled()
        expect(order).to_have_accessible_name(re.compile(name))
        check_layout(page)

        press("#pause")
        expect(find("#resume")).to_be_visible()
        page.keyboard.press("q")
        press("#resume")
        expect(find("#hud")).to_be_visible()
        expect(order).to_be_enabled()
        if melee:
            expect(find("#wardCount")).to_have_text(re.compile(r"^\d+$"))

        if mobile:
            # Record even temporary displacement between touchstart and touchend.
            page.evaluate("""() => {
                window.stickChanges = [];
                const nub = document.getElementById('nub');
                new MutationObserver(records => {
                    for (const r of records) stickChanges.push(r.oldValue, nub.style.cssText);
                }).observe(nub, {attributes: true, attributeFilter: ['style'], attributeOldValue: true});
            }""")
            press("#orderButton")
        else:
            page.keyboard.press("q")
        expect(order).to_be_disabled()
        expect(order).to_contain_text("発動済")
        if melee:
            expect(find("#wardCount")).to_have_text(re.compile(r"^[1-8]s$"))
        else:
            expect(find("#phase")).to_contain_text(name)
        if mobile:
            changes = page.evaluate("stickChanges")
            assert len(set(changes)) <= 1, changes

        press("#pause")
        press("#resume")
        expect(order).to_be_disabled()
        press("#pause")
        press("#retry")
        press("#confirmExit")
        expect(find("#hud")).to_be_visible()
        expect(order).to_be_enabled()
        expect(order).to_contain_text("号令")
        expect(find("#heroName")).to_have_text(name)
        if melee:
            expect(find("#wardCount")).to_have_text(re.compile(r"^\d+$"))
        assert not errors, errors
        print(stage, width, height, "OK")
    finally:
        page.close()


if __name__ == "__main__":
    expect.set_options(timeout=30000)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("CHROMIUM"),
            args=[
                "--enable-unsafe-swiftshader",
                "--use-gl=angle",
                "--use-angle=swiftshader",
            ],
        )
        for width, height in [(390, 844), (844, 390), (1280, 720)]:
            for stage in ["jp-honnoji", "cn-chibi"]:
                verify(browser, width, height, stage)
        browser.close()
