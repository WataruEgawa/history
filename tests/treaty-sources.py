"""Check historical reference links in Japanese and English on phone and desktop."""
import os
import re
from playwright.sync_api import expect, sync_playwright

ROOT = os.environ.get("ATLAS_URL", "http://127.0.0.1:8000/").rstrip("/")
ATLAS = ROOT + "/assets/game/atlas.html"
REFERENCES = {
    "jp-ansei": "https://www.archives.go.jp/exhibition/digital/bakumatsu/contents/20.html",
    "jp-treaty-revision": "https://www.archives.go.jp/exhibition/digital/modean_state/contents/achievement/index.html",
}

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM"), args=["--disable-gpu"])
    for width, height in [(390, 844), (1280, 860)]:
        for lang in ("ja", "en"):
            phone = width < 700
            page = browser.new_page(viewport={"width": width, "height": height},
                                    is_mobile=phone, has_touch=phone)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            for event_id, url in REFERENCES.items():
                page.goto(f"{ATLAS}?lang={lang}#{event_id}")
                expect(page.locator("html")).to_have_attribute("lang", lang)
                expect(page.locator("#detail a.source")).to_have_attribute("href", url)
            page.goto(f"{ATLAS}?lang={lang}#jp-flame-pots")
            expect(page.locator("#detail a.source")).to_have_attribute(
                "href", re.compile(r"https://" + lang + r"\.wikipedia\.org/"))
            assert not errors, errors
            page.close()
            print("treaty sources", width, lang, "ok")
    browser.close()
