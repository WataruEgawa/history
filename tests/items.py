"""Exercise real touch targets with action, dialogue and score HUDs visible."""

import os
from playwright.sync_api import sync_playwright

URL = os.environ.get("GAME_URL", os.environ.get("ATLAS_URL", "http://127.0.0.1:8000/"))
stub = """
import {ITEMS} from './actions.js';
import {controls} from './input.js';
export function run(){
  const byId = id => document.getElementById(id);
  for (const [id,meta] of Object.entries(ITEMS)) {
    byId(id).style.setProperty('--item',meta.color);
    byId(id+'Count').textContent=2;
  }
  for (const id of ['hud','speech','flair']) byId(id).hidden=false;
  const labels={heroName:'時の旅人',hpNum:80,phase:'第一章',target:'門まで進め',
    kills:99,combo:'99 HIT',grade:'SSS',speaker:'伝令',words:'門の前に集まれ！',
    notice:'伝令が届きました'};
  for(const [id,text] of Object.entries(labels))byId(id).textContent=text;
  window.padInput=controls(new AbortController().signal,()=>true,()=>{});
  return {};
}
"""
layout = """() => {
  const buttons = [...document.querySelectorAll('#belt button')];
  const obstacles = [...document.querySelectorAll(
    '#pad, .skill, #speech, #combo, #counter, #flair, #notice, #mission, #player, #pause')];
  const errors=[];
  for(const button of buttons){
    const b=button.getBoundingClientRect();
    if(b.width<44||b.height<44||b.left<0||b.right>innerWidth||b.top<0||b.bottom>innerHeight)
      errors.push([button.id,'undersized or clipped']);
    if(b.top<innerHeight*.32)errors.push([button.id,'out of thumb reach']);
    for(const el of [...obstacles,...buttons]){
      if(el===button)continue;
      const r=el.getBoundingClientRect();
      if(b.right>r.left&&b.left<r.right&&b.bottom>r.top&&b.top<r.bottom)errors.push([button.id,el.id]);
    }
  }
  return errors;
}"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
    for w, h in [
        (320, 568),
        (390, 844),
        (568, 320),
        (667, 375),
        (844, 390),
        (1280, 720),
    ]:
        phone = w < 1000
        page = browser.new_page(locale="ja-JP", 
            viewport={"width": w, "height": h}, is_mobile=phone, has_touch=phone
        )
        page.route(
            "**/assets/game/engine.js",
            lambda r: r.fulfill(body=stub, content_type="application/javascript"),
        )
        page.goto(URL.rstrip("/") + "/?stage=jp-honnoji&join=1")
        page.locator("#hud").wait_for(timeout=5000)
        page.evaluate("document.fonts.ready")
        errors = page.evaluate(layout)
        assert not errors, (w, h, errors)
        for item in ("mend", "ward", "haste"):
            target = page.locator("#" + item)
            if phone:
                target.tap()
            else:
                target.click()
            assert page.evaluate("padInput.read().item") == item, (w, h, item)
            assert not page.evaluate("padInput.read().item")
        print(w, h, "OK")
        page.close()
    browser.close()
