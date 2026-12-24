"""Smoke tests. Run against the static server documented in README.md."""

from playwright.sync_api import expect, sync_playwright
import os

with sync_playwright() as p:
    b = p.chromium.launch(
        executable_path=os.environ.get("CHROMIUM"), args=["--disable-gpu"]
    )
    for w, h in [(1440, 920), (390, 844), (320, 667), (1024, 768)]:
        phone = w < 700
        a = b.new_page(locale="ja-JP", 
            viewport={"width": w, "height": h}, is_mobile=phone, has_touch=phone
        )
        a.set_default_timeout(12000)
        errs = []
        a.on("pageerror", lambda e: errs.append(e))
        a.on("response", lambda r: errs.append(r.url) if r.status >= 400 else None)

        def press(selector):
            el = a.locator(selector).first
            el.tap() if phone else el.click()

        def snap(key):
            if os.environ.get("SNAP"):
                a.screenshot(path=f"s{w}{key}.png")

        def fits():
            assert a.evaluate("document.body.scrollWidth<=innerWidth"), w
            assert a.evaluate(
                '!dialog.open || document.getElementById("content").scrollWidth<=document.getElementById("content").clientWidth+1'
            ), w

        def no_selection():
            expect(a.locator("#detail")).to_be_hidden()
            assert not a.locator(".pin.current").count()
            assert not a.evaluate("location.hash")

        root = os.environ.get("ATLAS_URL", "http://127.0.0.1:8000/").rstrip("/")
        a.goto(root + "/assets/game/atlas.html#jp-honnoji")
        fits()
        assert a.locator(".reading h2").inner_text() == "本能寺の変"
        press("#save")
        a.reload()
        assert a.locator("#save").get_attribute("aria-pressed") == "true"
        press("#saved")
        press('#dialog [data-event="jp-honnoji"]')
        press("#save")
        press("#compare")
        fits()
        snap("compare")
        a.select_option("#other-event", "mx-fall")
        press("#gap button")
        assert "アステカ" in a.locator(".reading h2").inner_text()
        press("#search")
        a.fill("#query", "京都 １５８２")
        fits()
        press("#results button")
        assert a.url.endswith("jp-honnoji")
        press("#chronology")
        a.select_option("#nation", "JP")
        a.select_option("#term", "9")
        press("#results button")
        assert "1700" in a.locator("#era").inner_text()
        press("#past")
        no_selection()
        press("#future")
        no_selection()
        press("#era")
        fits()
        a.select_option("#ad", "-1")
        a.fill("#year", "221")
        press("#year-form button")
        assert a.url.endswith("cn-qin")
        press("#search")
        a.fill("#query", "カラル")
        press("#results button")
        assert a.url.endswith("pe-caral")
        assert a.locator(".detail .locator").count() == 1
        press("#viewArt")
        expect(a.locator(".gallery-view .epoch-art img")).to_be_visible()
        press("#close")
        snap("locator")
        press("#era")
        press('[data-era="1"]')
        no_selection()
        snap("bc")
        for i in range(16):
            a.locator("#slider").evaluate(
                '(el,value)=>{el.value=value;el.dispatchEvent(new Event("input"))}',
                str(i),
            )
            fits()
            no_selection()
            assert a.locator(".pin").count() > 0
        press("#era")
        press('[data-era="7"]')
        press("#in")
        press("#out")
        press("#fit")
        press(".pin.group")
        press("#dialog .row")
        expect(a.locator("#detail")).to_be_visible()
        # Selecting a period or a filter must not force an unrelated article.
        press("#past")
        press("#future")
        a.select_option("#region", "アジア")
        a.select_option("#theme", "戦争・紛争")
        no_selection()
        snap("region")
        press('#cards [data-event="jp-honnoji"]')
        assert "戦争・紛争" == a.locator(".tag").inner_text()
        a.select_option("#region", "オセアニア")
        press("#reset")
        if not phone:
            a.locator('#places use[data-country="AU"]').click()
            assert "オーストラリア" in a.locator(".empty h2").inner_text()
            press("#other")
            press("#dialog .row")
            assert "オーストラリア" in a.locator("#local").inner_text()
        press("#quiz")
        for i in range(5):
            press(".answers button")
            press("#next-question")
        assert "5問中" in a.locator("#content h3").inner_text()
        press("#close")
        press("#help")
        fits()
        press("#close")
        assert not errs, errs
        a.close()
        print(w, "OK", flush=True)
