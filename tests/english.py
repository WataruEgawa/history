"""English screens: nothing Japanese is left, nothing overflows, and the choice is kept."""
import os
import sys
from playwright.sync_api import sync_playwright, expect

BASE = "http://127.0.0.1:8000/"
ATLAS = BASE + "assets/game/atlas.html"
LEFT = """() => {
  const jp = /[ぁ-んァ-ヶ一-龯]/, left = new Set();
  const walk = document.createTreeWalker(document.body, 4);
  while (walk.nextNode()) {
    const p = walk.currentNode.parentElement;
    if (!/SCRIPT|STYLE|NOSCRIPT/.test(p.tagName) && !p.closest('[data-language]') && jp.test(walk.currentNode.data))
      left.add(walk.currentNode.data.trim());
  }
  for (const name of ['aria-label', 'title', 'placeholder'])
    for (const e of document.querySelectorAll('[' + name + ']'))
      if (!e.matches('[data-language]') && jp.test(e.getAttribute(name))) left.add('@' + e.getAttribute(name));
  return [...left];
}"""
PAGES = [
    "", "?book=home", "?book=china", "?book=china/cn-qing-dynasty", "?book=china/cn-qing-dynasty/cn-kangxi",
    "?book=article/jp-daibutsu", "?book=article/gr-thera", "?book=parallel", "?grain=century&year=1450", "?grain=year&year=1945", "#it-rome-treaties", "#jp-tokara-return", "#jp-amami-return", "#jp-ogasawara-return",
]


def check(browser, phone):
    size = {"width": 390, "height": 844} if phone else {"width": 1280, "height": 800}
    page = browser.new_page(viewport=size, is_mobile=phone, has_touch=phone, locale="en-US")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(BASE + "?title=1")
    expect(page.locator("html")).to_have_attribute("lang", "en")
    assert not page.evaluate(LEFT), page.evaluate(LEFT)
    for path in PAGES:
        page.goto("about:blank")
        page.goto(ATLAS + path)
        page.wait_for_selector("#years button", state="attached")
        page.wait_for_timeout(400)
        left = page.evaluate(LEFT)
        assert not left, (path, left[:8])
        assert "c. ·" not in page.inner_text("body"), path
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), path
    for button in ["#help", "#chronology", "#quiz", "#saved", "#realms", "#era", "#battleList", "#campaigns", "#people"]:
        page.goto("about:blank")
        page.goto(ATLAS)
        page.locator(button).click()
        expect(page.locator("#dialog")).to_be_visible()
        left = page.evaluate(LEFT)
        assert not left, (button, left[:8])
    for battle in ["jp-honnoji", "cn-guandu", "gr-salamis", "fr-crecy", "gb-britain-air"]:
        page.goto("about:blank")
        page.goto(ATLAS + "#" + battle)
        expect(page.locator("#detail .enlist")).to_be_visible()
        assert not page.evaluate(LEFT), (battle, page.evaluate(LEFT)[:8])
    page.goto("about:blank")
    page.goto(ATLAS)
    page.locator("#search").click()
    page.locator("#dialog input").first.fill("Kangxi")
    expect(page.locator("#dialog")).to_contain_text("Kangxi")
    page.goto("about:blank")
    page.goto(ATLAS)
    page.locator(".language").click()
    expect(page.locator("html")).to_have_attribute("lang", "ja")
    expect(page.locator("#nations")).to_have_text("国の歴史")
    page.goto(ATLAS)
    expect(page.locator("html")).to_have_attribute("lang", "ja")
    assert not errors, errors
    page.close()


with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROMIUM"), args=["--disable-gpu"])
    for phone in (True, False):
        check(b, phone)
        print("english", "phone" if phone else "desktop", "ok")
    b.close()
