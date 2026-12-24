"""Check the atlas score on live Web Audio graphs with both autoplay policies."""

import os

from playwright.sync_api import expect, sync_playwright

ROOT = os.environ.get("ATLAS_URL", "http://127.0.0.1:8000/").rstrip("/")
URL = ROOT + "/assets/game/atlas.html?open=1"

# Listen to the final output after the master mute, without replacing the
# clock, source nodes, reverb or the browser's activation policy.
meter = """
window.audit = {contexts:0, active:0, made:0, halls:0, clocks:new Set()};
const C = window.AudioContext;
const connect = AudioNode.prototype.connect;
AudioNode.prototype.connect = function(destination,...args) {
  if (destination === this.context.destination && this.context instanceof C) {
    audit.meter = this.context.createAnalyser();
    connect.call(this, audit.meter);
  }
  return connect.call(this, destination,...args);
};
const set = window.setInterval, clear = window.clearInterval;
window.setInterval = (...args) => {
  const key=set(...args);
  audit.clocks.add(key);
  return key;
};
window.clearInterval = key => {audit.clocks.delete(key);clear(key)};
function watch(src){
  audit.active++;
  audit.made++;
  src.addEventListener('ended',()=>audit.active--);
  return src;
}
window.AudioContext = class extends C {
  constructor(options) {super(options);audit.contexts++;audit.ctx=this;}
  createOscillator(){return watch(super.createOscillator())}
  createBufferSource(){return watch(super.createBufferSource())}
  createConvolver(){audit.halls++;return super.createConvolver()}
};
audit.peak = () => {
  if (!audit.meter) return 0;
  const wave = new Float32Array(2048);
  audit.meter.getFloatTimeDomainData(wave);
  return Math.max(...wave.map(Math.abs));
};
audit.hide = value => {
  Object.defineProperty(document,'hidden',{value,configurable:true});
  document.dispatchEvent(new Event('visibilitychange'));
};
"""


def assert_on(page):
    button = page.locator("#mapMusic")
    expect(button).to_have_attribute("aria-pressed", "true")
    assert "ON" in button.get_attribute("title") and "ON" in button.get_attribute(
        "aria-label"
    )
    page.wait_for_function("audit.peak()>.003 && audit.peak()<1", timeout=4000)
    assert page.evaluate("audit.halls>0 && audit.active>2 && audit.active<=66")


def assert_off(page):
    button = page.locator("#mapMusic")
    expect(button).to_have_attribute("aria-pressed", "false")
    assert "OFF" in button.get_attribute("title") and "OFF" in button.get_attribute(
        "aria-label"
    )
    page.wait_for_function("!audit.ctx || audit.ctx.state!=='running'", timeout=3500)
    count = page.evaluate("audit.made")
    page.wait_for_timeout(170)
    assert count == page.evaluate("audit.made")


def check_map(pw, autoplay):
    policy = (
        "no-user-gesture-required" if autoplay else "document-user-activation-required"
    )
    browser = pw.chromium.launch(
        executable_path=os.environ.get("CHROMIUM"),
        args=["--autoplay-policy=" + policy, "--no-sandbox"],
    )
    page = browser.new_page(locale="ja-JP", 
        viewport=(
            {"width": 1280, "height": 720}
            if autoplay
            else {"width": 390, "height": 844}
        ),
        is_mobile=not autoplay,
        has_touch=not autoplay,
    )
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script(meter)
    page.goto(URL)
    button = page.locator("#mapMusic")
    tap = button.click if autoplay else button.tap
    if not autoplay:
        assert_off(page)
        page.locator("#future").tap()
    assert_on(page)
    timers = page.evaluate("audit.clocks.size")
    page.evaluate("""() => {
      const slider=document.getElementById('slider');
      for(const era of [0,6,13,15]){
        slider.value=era;
        slider.dispatchEvent(new Event('input',{bubbles:true}));
      }
    }""")
    page.wait_for_timeout(490)
    assert_on(page)
    assert page.evaluate("audit.contexts===1 && audit.halls===1")
    tap()
    assert_off(page)
    assert page.evaluate("localStorage['echoes:mapMusic']==='off'")
    assert page.evaluate("audit.clocks.size") < timers
    page.reload()
    page.keyboard.press("Shift")
    assert_off(page)
    assert page.evaluate("audit.contexts===0")
    tap()
    assert_on(page)
    page.evaluate("audit.hide(true)")
    assert_off(page)
    page.evaluate("audit.hide(false)")
    assert_on(page)
    page.evaluate("dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}))")
    assert_off(page)
    page.evaluate("dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}))")
    assert_on(page)
    assert page.evaluate("audit.contexts===1")
    for _ in range(3):
        tap()
        tap()
    assert_on(page)
    assert page.evaluate("audit.clocks.size") == timers
    page.evaluate("localStorage.setItem('echoes:mute','1')")
    page.reload()
    page.keyboard.press("Shift")
    assert_off(page)
    assert page.evaluate("audit.contexts===0")
    tap()
    assert_on(page)
    assert page.evaluate("localStorage['echoes:mute']==='1'")
    page.evaluate(
        "dispatchEvent(new PageTransitionEvent('pagehide',{persisted:false}))"
    )
    page.wait_for_function("audit.ctx.state==='closed'")
    assert_off(page)
    assert not errors, errors
    print("Map music OK", policy)
    browser.close()


def check_score(pw):
    browser = pw.chromium.launch(
        executable_path=os.environ.get("CHROMIUM"), args=["--no-sandbox"]
    )
    page = browser.new_page(locale="ja-JP")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("window.AudioContext=window.webkitAudioContext=undefined")
    page.goto(URL)
    expect(page.locator("#mapMusic")).to_be_disabled()
    result = page.evaluate("""async () => {
      const {writeBar}=await import('./atlas-score.js');
      const sections=new Set(), parts=new Set(), patterns=new Set();
      for(let era=0;era<16;era++){
        sections.add(writeBar(0,era).space);
        patterns.add(JSON.stringify(writeBar(0,era)));
        for(let i=0;i<96;i++){
          const {events,seconds}=writeBar(i,era);
          let last=-1;
          for(const e of events){
            if(!(e.duration>0&&e.level>0&&e.offset>=last&&e.offset<seconds&&Number.isFinite(e.note)))
              throw Error([era,i,e.name]);
            parts.add(e.name);
            last=e.offset;
          }
        }
      }
      return [sections.size,parts.size,patterns.size];
    }""")
    assert result == [5, 10, 16], result
    assert not errors, errors
    print("All 16 eras, both passes and missing Web Audio OK")
    browser.close()


with sync_playwright() as playwright:
    check_map(playwright, True)
    check_map(playwright, False)
    check_score(playwright)
