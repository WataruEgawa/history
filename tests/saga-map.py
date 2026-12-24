"""Check title shortcut, battle and history maps, course bookmarks and orders."""

import os
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import expect, sync_playwright

ROOT = os.environ.get("ATLAS_URL", "http://127.0.0.1:8000/").rstrip("/") + "/"
ATLAS = ROOT + "assets/game/atlas.html"


def verify(browser, width, height):
    touch = width < 950
    page = browser.new_page(locale="ja-JP", 
        viewport={"width": width, "height": height},
        is_mobile=touch,
        has_touch=touch,
        reduced_motion="reduce",
    )
    page.set_default_timeout(8500)
    page.clock.install()
    page.add_init_script("localStorage.setItem('echoes:mute', '1')")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    requests = []
    page.on("request", lambda r: requests.append(urlparse(r.url).path))
    find = page.locator

    def press(selector):
        button = find(selector).first
        button.tap() if touch else button.click()

    def fit():
        clipped = page.evaluate("""() => {
          const parts = 'body, .bar, .map-tools, #dialog[open], #content, #detail, '
            + '.command, #journeys, .turn-page, .finder, .roster-filter';
          return [...document.querySelectorAll(parts)].filter(e =>
            e.clientWidth && e.scrollWidth > e.clientWidth + 1
          ).map(e => [e.id || e.className || e.nodeName,e.scrollWidth,e.clientWidth]);
        }""")
        assert not clipped, (width, page.url, clipped)

    def check_shortcut():
        page.goto(ROOT + "?title=1")
        expect(find("#start")).to_be_visible()
        press("#quickBattle")
        expect(find("#dialog-title")).to_have_text("戦場一覧")
        cards = find(".dispatch-card")
        count = cards.count()
        assert count >= 60 and int(find("#battleList b").text_content()) == count
        destinations = cards.locator("a").evaluate_all("rows=>rows.map(a=>a.href)")
        assert len(set(destinations)) == count
        assert all(
            parse_qs(urlparse(url).query)["join"] == ["1"] for url in destinations
        )
        fit()
        filtered = 0
        for mode in ["melee", "naval", "flight", "bow", "scope"]:
            button = f'button[data-pick="{mode}"]'
            press(button)
            expect(find(button)).to_have_attribute("aria-pressed", "true")
            visible = find(".dispatch-card:visible")
            assert (
                visible.count()
                and visible.count()
                == find(f'.dispatch-card[data-mode="{mode}"]').count()
            )
            assert visible.evaluate_all(
                "(rows,m)=>rows.every(r=>r.dataset.mode===m)", mode
            )
            filtered += visible.count()
        assert filtered == count
        press('[data-pick=""]')
        expect(find(".dispatch-card:visible")).to_have_count(count)
        press("#battleMap")
        expect(find("#dialog")).to_be_hidden()
        expect(find("#count")).to_contain_text(f"{count}件")
        expect(find("#pins .pin").first).to_be_visible()
        expect(find("#pins .pin:not(.battle-pin)")).to_have_count(0)
        expect(find("#playTime")).to_be_hidden()
        expect(find("#realmsOnly")).to_be_hidden()
        assert parse_qs(urlparse(page.url).query)["map"] == ["battles"]
        fit()
        press("#returnMap")
        expect(find("#count")).to_contain_text("出来事")
        expect(find("#pins .pin:not(.battle-pin)").first).to_be_visible()
        expect(find("#returnMap")).to_be_hidden()

    def check_realms():
        ink, pins = find("#realmsInk > g"), find("#pins .pin")
        assert ink.count() == find("#realmKey button").count() > 0
        fit()
        press("#realmKey button")
        expect(find("#realmKey button").first).to_have_attribute("aria-pressed", "true")
        press("#realms")
        expect(find(".realm-panel > a")).to_be_visible()
        press("#switchRealms")
        expect(ink).to_have_count(0)
        expect(find("#mapNote")).to_contain_text("現代")
        press("#playTime")
        expect(find("#playTime")).to_have_attribute("aria-pressed", "true")
        expect(find("#timeCaption")).to_be_visible()
        expect(pins.first).to_be_hidden()
        assert find("#pins").evaluate("e=>e.inert")
        assert ink.count() > 0
        before = find("#snapshot").text_content()
        page.clock.fast_forward(3600)
        expect(find("#snapshot")).not_to_have_text(before)
        expect(find("#timeCaption b")).to_have_text(find("#snapshot").text_content())
        fit()
        press("#playTime")
        expect(find("#playTime")).to_have_attribute("aria-pressed", "false")
        expect(find("#timeCaption")).to_be_hidden()
        expect(pins.first).to_be_visible()
        assert not find("#pins").evaluate("e=>e.inert")
        after = find("#snapshot").text_content()
        page.clock.fast_forward(4000)
        expect(find("#snapshot")).to_have_text(after)

        # Compare eras at the same zoom, with no event buttons or article overlay.
        press("#in")
        transform = find("#world").evaluate("el => el.style.transform")
        press("#realmsOnly")
        expect(find("#realmsOnly")).to_have_attribute("aria-pressed", "true")
        expect(pins).to_have_count(0)
        expect(find(".legend")).to_be_hidden()
        press("#past")
        expect(find("#snapshot")).not_to_have_text(after)
        assert find("#world").evaluate("el => el.style.transform") == transform
        assert ink.count() >= find("#realmKey button").count() >= 5
        expect(find("#detail")).to_be_hidden()
        fit()
        press("#playTime")
        page.clock.fast_forward(3600)
        press("#playTime")
        assert find("#pins").evaluate("el => el.hidden && el.inert")
        press("#battleList")
        press("#battleMap")
        expect(find(".battle-pin").first).to_be_visible()
        press("#returnMap")
        expect(pins).to_have_count(0)
        press("#realmsOnly")
        expect(pins.first).to_be_visible()
        press("#realms")
        press("#switchRealms")
        expect(ink).to_have_count(0)
        press("#realmsOnly")
        assert ink.count() >= find("#realmKey button").count() >= 5
        expect(pins).to_have_count(0)
        press("#realms")
        press("#switchRealms")
        expect(find("#realmsOnly")).to_have_attribute("aria-pressed", "false")
        expect(pins.first).to_be_visible()
        assert not find("#pins").evaluate("el => el.inert")
        fit()

        # Finer steps on the ruler split both the pins and the borders.
        press("#realms")
        press("#switchRealms")
        counts = []
        for grain in ["era", "century", "quarter", "decade", "year"]:
            press(f'[data-grain="{grain}"]')
            expect(find(f'[data-grain="{grain}"]')).to_have_attribute(
                "aria-pressed", "true"
            )
            counts.append(int("".join(filter(str.isdigit, find("#count").inner_text()))))
            assert find("#realmKey button").count() >= 5
            fit()
        assert counts[0] >= counts[2] > counts[4], counts
        year = find("#snapshot").text_content()
        press("#future")
        expect(find("#snapshot")).not_to_have_text(year)
        assert "grain=year" in page.url
        press('[data-grain="era"]')

    def check_filters():
        for launcher in ["#chronology", "#search"]:
            press(launcher)
            find("#continent").select_option(label="アジア")
            expect(find('#nation option[value="US"]')).to_have_count(0)
            find("#nation").select_option("JP")
            find("#importance").select_option("5")
            rows = find("#results .row")
            assert rows.count() > 0
            assert rows.evaluate_all("""els => els.every(row =>
                row.dataset.event.startsWith('jp-') &&
                row.querySelector('.stars').textContent === '★★★★★')""")
            if launcher == "#search":
                find("#query").fill("広島")
                expect(find('#results [data-event="jp-hiroshima"]')).to_be_visible()
            fit()
            press("#close")

    def course(name):
        entry = f'#journeys button:has-text("{name}")'
        press(entry)
        expect(find(".bookmarks .primary")).to_contain_text("最初から")
        press(".bookmarks .primary")
        expect(find(".back-page")).to_be_disabled()
        first = urlparse(page.url).fragment
        assert first
        fit()
        press(".next-page")
        second = urlparse(page.url).fragment
        assert second and second != first
        press(".back-page")
        assert urlparse(page.url).fragment == first
        press(".next-page")
        press(".toc")
        expect(find('.bookmarks [aria-current="step"]')).to_have_attribute(
            "data-stop", "1"
        )
        page.goto(ATLAS)
        expect(find(entry)).to_contain_text("続き")
        press(entry)
        expect(find(".bookmarks .primary")).to_contain_text("続きから")
        press(".bookmarks .primary")
        assert urlparse(page.url).fragment == second
        assert find(".turn-page progress").evaluate("el=>el.value") == 2
        fit()

    def order(stage, mode):
        press("#battleList")
        press(f'[data-pick="{mode}"]')
        press(f'.dispatch [data-event="{stage}"]')
        expect(find("#dialog")).to_be_hidden()
        field = find("#fieldLeader")
        expect(field).to_be_visible()
        ally = field.input_value()
        expect(find(".command-sides")).to_contain_text(ally)
        before = find("#trait").inner_text()
        guest = field.select_option(index=1)[0]
        assert guest and guest != ally
        expect(find("#trait")).not_to_have_text(before)
        link = find("a.enlist")
        expect(link).to_contain_text(guest)
        assert parse_qs(urlparse(link.evaluate("el=>el.href")).query) == {
            "stage": [stage],
            "join": ["1"],
            "leader": [guest],
        }
        fit()
        page.reload()
        expect(field).to_have_value(guest)
        field.select_option(ally)
        assert "leader" not in parse_qs(urlparse(link.evaluate("el=>el.href")).query)

    try:
        check_shortcut()
        check_realms()
        check_filters()
        course("日本史")
        course("世界史")
        order("jp-honnoji", "melee")
        order("fr-arras-air", "flight")
        assert not any(
            path.endswith(("/three.js", "/engine.js", "/api/plays"))
            for path in requests
        )
        assert not errors, (width, errors)
        print(width, height, "battle map, realms, chronology, courses and orders OK")
    finally:
        page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
        for size in [(320, 568), (390, 844), (844, 390), (1280, 720)]:
            verify(browser, *size)
        browser.close()
