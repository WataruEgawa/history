"""Exercise title and pause controls with the renderer stubbed out."""

import os
from playwright.sync_api import sync_playwright, expect

URL = os.environ.get("ATLAS_URL", "http://127.0.0.1:8000/")
stub = """
export function run(options){
  document.getElementById('hud').hidden=false;
  window.prefs=options;
  return { pause(value){window.paused=value}, setTracking(x){window.tracking=x},dispose(){},log:[],
   orderInfo:'任意　裏門の避難　緑の旗のそばで待つ ／ 味方全員の体力を40回復'};
}
"""
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
    for w, h in [(390, 844), (844, 390), (320, 568), (568, 320), (1280, 720)]:
        page = browser.new_page(locale="ja-JP", 
            viewport={"width": w, "height": h}, has_touch=True, is_mobile=w < 1000
        )
        errors = []
        page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route(
            "**/assets/game/engine.js",
            lambda r: r.fulfill(body=stub, content_type="application/javascript"),
        )
        page.goto(URL + "?title=1")

        def click(selector):
            page.locator(selector).tap()

        click("#titlePrefs")
        click('[value="high"] + span')
        click("#prefBack")
        expect(page.locator("#start")).to_be_visible()
        page.goto(URL + "?stage=jp-honnoji&join=1")
        click("#pause")
        expect(page.locator("#resume")).to_be_focused()
        assert page.evaluate("window.prefs.quality==='high'&&window.paused")
        assert page.evaluate("""() => {
   const controls=['resume','settings','readLog','helpPlay','retry','back','pause','dash','attack','burst','skill'];
   return controls.every(id=>{
    const b=document.getElementById(id).getBoundingClientRect();
    return b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight&&b.height>=44;
   });
  }"""), (w, h)
        for path in ["#settings", "#helpPlay", "#readLog", "#retry", "#back"]:
            click(path)
            if path == "#settings":
                click("#tracking + span")
                click("#audioOn + span")
                click('[value="light"] + span')
                expect(page.locator("[value=light]")).to_be_checked()
                assert page.evaluate(
                    "window.tracking===false && localStorage['echoes:mute']==='1' && localStorage['echoes:quality']==='light'"
                )
            page.keyboard.press("Escape")
            expect(page.locator("#resume")).to_be_visible()
            assert page.evaluate("window.paused===true")
        click("#resume")
        expect(page.locator("#modal")).to_be_hidden()
        assert page.evaluate("!window.paused")
        click("#pause")
        click("#retry")
        click("#confirmExit")
        page.wait_for_function("window.prefs.retry", timeout=4000)
        assert page.evaluate("window.prefs.quality==='light'&&!window.prefs.lockOn")
        assert not errors, errors
        page.close()
        print(w, h, "OK")
    browser.close()
