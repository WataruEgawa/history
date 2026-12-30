"""Exercise the shared result screen using the shipped markup and styles."""
import os
import re
from playwright.sync_api import sync_playwright, expect

ROOT = os.environ.get("ATLAS_URL", "http://127.0.0.1:8000/").rstrip("/") + "/"

def mount(page, won):
    page.evaluate("""async won => {
      const { outcome, playOutcome } = await import('./assets/game/outcome.js');
      const modal = document.querySelector('#modal');
      if (modal.open) modal.close();
      document.querySelector('#close').hidden = true;
      document.querySelector('#panel').innerHTML = outcome({
        won, stage: { title: 'テスト', year: 200, scene: 'marathon' },
        line: '結果の説明', score: 12345, record: won,
        stats: [['任務', '1 / 1']],
        actions: '<button class="gold" id="outcomeTestRetry">再挑戦</button>'
      });
      modal.showModal();
      playOutcome(document.querySelector('#panel'));
    }""", won)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
    for w, h, reduced in [(390, 844, False), (844, 390, False), (1280, 720, False), (1280, 720, True)]:
        phone = w < 1000
        page = browser.new_page(locale="ja-JP", viewport={"width": w, "height": h},
                                has_touch=phone, is_mobile=phone,
                                reduced_motion="reduce" if reduced else "no-preference")
        # Serve the real document without starting the title/game controller:
        # this isolates the shared result component while retaining all shipped CSS.
        html = page.request.get(ROOT).text()
        html = re.sub(r'<script\b[^>]*>.*?</script>', '', html, flags=re.S | re.I)
        page.route(ROOT, lambda route: route.fulfill(body=html, content_type="text/html"))
        page.goto(ROOT)
        for won in (True, False):
            mount(page, won)
            expect(page.locator(".outcome-mark strong")).to_have_text("勝利" if won else "敗北")
            if not reduced:
                expect(page.locator(".outcome-next")).to_be_focused()
                if won:
                    if phone:
                        page.locator(".outcome-next").tap()
                    else:
                        page.locator(".outcome-next").press("Enter")
                else:
                    expect(page.locator(".outcome-sheet")).to_be_visible(timeout=4000)
            expect(page.locator(".outcome-sheet")).to_be_visible()
            expect(page.locator(".outcome-sheet")).to_be_focused()
            expect(page.locator(".outcome-next")).to_be_hidden()
            expect(page.locator("[data-score]")).to_have_text("12,345")
            expect(page.locator("#outcomeTestRetry")).to_be_in_viewport(ratio=1)
            expect(page.locator(".outcome-motes")).to_be_hidden()
            # Even a stale synthetic activation cannot restart the animation.
            page.locator(".outcome-next").evaluate("el => el.click()")
            assert page.locator("[data-score]").inner_text() == "12,345"
        print(w, h, "reduced motion" if reduced else "standard", "OK")
        page.close()
    browser.close()
