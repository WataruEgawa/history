"""Check every chapter's leaders and exercise the four playable modes in WebGL."""

import os
from urllib.parse import urlencode

from playwright.sync_api import expect, sync_playwright

ROOT = os.environ.get("GAME_URL", os.environ.get("ATLAS_URL", "http://127.0.0.1:8000/"))
ROOT = ROOT.rstrip("/") + "/"
SIZES = [(320, 568), (390, 844), (844, 390), (667, 375), (1060, 680)]
SAMPLES = {"gr-salamis", "fr-arras-air", "gr-thermopylae", "jp-goryokaku"}


def brief(page, row):
    panel = page.locator("#cinema .briefing")
    expect(panel.locator("h2")).to_have_text(row["title"])
    expect(panel.locator(".briefing-goal h3")).to_have_text(row["objective"])
    expect(panel.locator(".briefing-goal")).to_be_in_viewport()
    expect(panel.locator(".briefing-body > p").first).to_be_in_viewport()
    for selector in ["#sortie", "#cinema a"]:
        expect(page.locator(selector)).to_be_in_viewport(ratio=1)
    armies = panel.locator(".armies summary")
    for name in [row["ally"], row["enemy"]]:
        expect(armies).to_contain_text(name)
    armies.click()
    expect(panel.locator(".armies p")).to_be_visible()
    expect(panel.locator(".armies p")).to_have_text(row["context"])
    orders = panel.locator(".briefing-orders summary")
    orders.press("Enter")
    expect(panel.locator(".briefing-orders p").first).to_be_visible()
    orders.press("Space")
    expect(panel.locator(".briefing-orders p").first).to_be_hidden()
    expect(page.locator("#sortie")).to_be_in_viewport(ratio=1)
    assert page.locator("#cinema, .briefing, .briefing-body, .briefing-actions").evaluate_all(
        "els => els.every(el => el.scrollWidth <= el.clientWidth + 1)"
    ), row["id"]
    assert page.locator("#sortie").is_enabled()
    assert (
        page.locator("#cinema a")
        .first.get_attribute("href")
        .endswith("atlas.html#" + row["id"])
    )


def play(page, row):
    def press(selector):
        button = page.locator(selector)
        if page.evaluate("navigator.maxTouchPoints"):
            button.tap()
        else:
            button.click()

    press("#sortie")
    expect(page.locator("#hud")).to_be_visible()
    expect(page.locator("#heroName")).to_have_text(row["ally"])
    expect(page.locator("#target")).to_contain_text(row["objective"])
    assert page.locator("#game").evaluate(
        "c => c.width > 0 && c.height > 0 && !!c.getContext('webgl2')"
    )
    if row["mode"] == "bow":
        expect(page.locator(".skills")).to_be_hidden()
        expect(page.locator(".aim-pad")).to_be_visible()
        for selector in ["#pad", ".aim-pad"]:
            assert page.locator(selector).evaluate("""el => {
              const r = el.getBoundingClientRect();
              return document.elementFromPoint(r.x+r.width/2, r.y+r.height/2).id === 'game';
            }""")
    else:
        for button in ["#attack", "#dash", "#skill"]:
            press(button)
    press("#pause")
    expect(page.locator("#panel")).to_contain_text(row["context"])
    press("#settings")
    expect(page.locator("#tracking")).to_be_hidden()
    press("#prefBack")
    press("#resume")
    expect(page.locator("#hud")).to_be_visible()
    press("#pause")
    press("#retry")
    # Pause and result panels share element IDs. Gilt actions must keep dark ink.
    assert page.locator("#confirmExit").evaluate(
        "el => getComputedStyle(el).color.match(/\\d+/g).slice(0, 3).every(n => +n < 80)"
    )
    press("#confirmExit")
    expect(page.locator("#hud")).to_be_visible()
    expect(page.locator("#hpNum")).to_have_text("100%")


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("CHROMIUM"),
            args=[
                "--enable-unsafe-swiftshader",
                "--use-gl=angle",
                "--use-angle=swiftshader",
            ],
        )
        page = browser.new_page(locale="ja-JP", has_touch=True, is_mobile=True)
        page.set_default_timeout(14000)
        page.add_init_script(
            "localStorage.setItem('echoes:mute','1');"
            "localStorage.setItem('echoes:quality','light')"
        )
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.on(
            "console", lambda m: errors.append(m.text) if m.type == "error" else None
        )
        page.goto(ROOT + "?stage=gr-salamis&join=1")
        rows = page.evaluate("""async () => {
            const {campaigns} = await import('./data/campaigns.js');
            const {commanderPairs} = await import('./assets/game/commanders.js');
            return campaigns.map(({id, mode, title, objective}) =>
              ({id,mode,title,objective,...commanderPairs[id]}));
        }""")
        assert len(rows) == len({r["id"] for r in rows}) == 55
        checked = set()
        for index, row in enumerate(rows):
            width, height = SIZES[index % len(SIZES)]
            page.set_viewport_size({"width": width, "height": height})
            page.goto(ROOT + "?" + urlencode({"stage": row["id"], "join": 1}))
            brief(page, row)
            if row["id"] in SAMPLES:
                play(page, row)
                checked.add(row["mode"])
                print(row["mode"], row["id"], "OK")
            assert not errors, (row["id"], errors)
        assert checked == {row["mode"] for row in rows}
        browser.close()
        print(len(rows), "briefings verified")


if __name__ == "__main__":
    main()
