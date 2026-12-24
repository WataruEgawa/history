"""The history book: drill down, back navigation and the parallel chart."""

from playwright.sync_api import expect, sync_playwright
import os

root = os.environ.get("ATLAS_URL", "http://127.0.0.1:8000/").rstrip("/")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROMIUM"), args=["--disable-gpu"])
    for w, h in [(390, 844), (320, 667), (1280, 860)]:
        phone = w < 700
        a = b.new_page(locale="ja-JP", viewport={"width": w, "height": h}, is_mobile=phone, has_touch=phone)
        a.set_default_timeout(12000)
        errs = []
        a.on("pageerror", lambda e: errs.append(e))
        a.on("response", lambda r: errs.append(r.url) if r.status >= 400 and "127.0.0.1" in r.url else None)

        def press(selector):
            el = a.locator(selector).first
            el.tap() if phone else el.click()

        def title(text):
            expect(a.locator(".book h2")).to_have_text(text)
            assert a.evaluate("content.scrollWidth<=content.clientWidth+1"), (w, text)

        a.goto(root + "/assets/game/atlas.html")
        press("#nations")
        press('[data-book="china"]')
        title("中国の歴史")
        press('[data-book="china/cn-qing-dynasty"]')
        title("清")
        year = a.locator(".territory b").inner_text()
        press('.territory [data-step="-1"]')
        assert a.locator(".territory b").inner_text() != year
        press('.reigns [data-book$="cn-yongzheng"]')
        title("雍正帝")
        press('.links [data-article="cn-junjichu"]')
        title("軍機処が置かれる")
        # The way back is on screen at the foot of a long page, and returns
        # to the line that was being read.
        content = a.locator("#content")
        content.evaluate("(c) => { c.scrollTop = c.scrollHeight; }")
        for part in [".way .back", ".way .crumbs"]:
            box = a.locator(part).bounding_box()
            assert 0 < box["y"] < 160, (w, part, box)
        press(".way .back")
        title("雍正帝")
        assert content.evaluate("(c) => c.scrollTop") > 100
        a.go_back()
        title("清")
        press('.reigns [data-book$="cn-kangxi"]')
        press(".records summary")
        expect(a.locator(".records .moment").first).to_be_visible()
        press('.links [data-map="tw-taiwan-qing"]')
        expect(a.locator("#dialog")).to_be_hidden()
        assert "台湾" in a.locator(".reading h2").inner_text()
        a.wait_for_url(lambda u: "book=" not in u)
        assert "康熙帝" in a.locator(".book-ribbon span").inner_text()
        press(".book-ribbon button")
        title("康熙帝")
        expect(a.locator(".book-ribbon")).to_be_hidden()
        press(".way .back")
        title("清")
        press('.crumbs [data-book="china"]')
        title("中国の歴史")
        press("#close")
        a.wait_for_url(lambda u: "book=" not in u)

        press("#dynasties")
        a.wait_for_selector(".reach")
        press('[data-zoom="0"]')
        few = a.locator(".reach").count()
        press('[data-zoom="2"]')
        assert a.locator(".reach").count() > few
        assert a.locator('.lane [data-book$="cn-kangxi"]').count()
        press(".lane-pick summary")
        press('[data-set="ヨーロッパ"]')
        assert not a.locator('.lane-heads [data-book="china"]').count()
        press('[data-lane-id="japan"]')
        assert a.locator('.lane-heads [data-book="japan"]').count()
        press(".lane-pick summary")
        a.locator(".lane-view").evaluate("(v) => { v.scrollTop = 20000; }")
        a.wait_for_timeout(150)
        press(".year-line")
        expect(a.locator("#dialog")).to_be_hidden()
        assert a.evaluate("document.body.scrollWidth<=innerWidth")

        a.goto(root + "/assets/game/atlas.html?book=france/fr-revolution/fr-napoleon")
        title("ナポレオン")
        assert not errs, errs
        a.close()
        print(w, "ok")
    b.close()
