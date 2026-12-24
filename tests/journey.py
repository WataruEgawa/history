"""Map > story > 3D combat > aftermath. Fast-forward through simulated inputs."""

import os
from urllib.parse import urljoin, urlparse

from playwright.sync_api import expect, sync_playwright

URL = os.environ.get("ATLAS_URL", "http://127.0.0.1:8000/").rstrip("/") + "/"
with sync_playwright() as pw:
    b = pw.chromium.launch(
        executable_path=os.environ.get("CHROMIUM"),
        args=[
            "--disable-gpu-compositing",
            "--disable-gpu-rasterization",
            "--enable-unsafe-swiftshader",
            "--use-gl=angle",
            "--use-angle=swiftshader",
        ],
    )
    page = b.new_page(locale="ja-JP", 
        viewport={"width": 720, "height": 430}, has_touch=True, is_mobile=True
    )
    page.set_default_timeout(60000)
    expect.set_options(timeout=60000)
    errors = []

    def report(error):
        errors.append(str(error))
        print("Battle error", getattr(error, "stack", str(error)), flush=True)

    page.on("pageerror", report)
    page.on("console", lambda m: report(m.text) if m.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)

    # Accelerate battles by feeding ordinary input into the fixed-step simulation.
    # No changes to hit points, positions, victory conditions or routes.
    page.add_init_script("""if (location.search.includes('join=1')) {
      import('/assets/game/battle.js').then(({Battle})=>{
        const tick=Battle.prototype.tick;
        Battle.prototype.tick=function(dt) {
          for (let i=0;i<90 && !this.result;i++){
            const h=this.hero,dist=a=>Math.hypot(a.x-h.x,a.z-h.z);
            const candidates=this.runes.length ? this.runes : this.boss?.hp ? [this.boss] : this.foes.filter(f=>f.hp);
            const target=[...candidates].sort((a,b)=>dist(a)-dist(b))[0];
            const d=target ? dist(target) : 0, go=d>(this.runes.length ? .2 : 1.85);
            tick.call(this,dt,{x:go?(target.x-h.x)/d:0,z:go?(target.z-h.z)/d:0,attack:true,burst:true,skill:!this.skillCool&&d<4,
              dash:this.foes.some(f=>f.hp && f.kind!=='soldier' && f.wind>0 && f.wind<=.22 && dist(f)<f.zone)});
          }
        }
      });
    }""")
    for stage in os.environ.get("STAGES", "jp-bunei et-adwa").split():
        page.goto(urljoin(URL, "assets/game/atlas.html"))
        expect(page.locator("#detail")).to_be_hidden()
        page.locator("#campaigns").tap()
        page.locator(f'#directory [data-battle="{stage}"]').tap()
        expect(page.locator('.steps [data-chapter="0"]')).to_have_attribute(
            "aria-pressed", "true"
        )
        expect(page.locator("a.enlist")).to_have_count(0)
        page.locator("button.enlist").tap()
        expect(page.locator('.steps [data-chapter="1"]')).to_have_attribute(
            "aria-pressed", "true"
        )
        assert urlparse(page.url).fragment == stage
        page.locator("a.enlist").tap()
        expect(page.locator("#skip")).to_be_visible()
        assert page.url == URL + "?stage=" + stage
        page.locator("#skip").tap()
        expect(page.locator(".result")).to_have_text("VICTORY", timeout=180000)
        assert page.evaluate("s=>Number(localStorage.getItem('echoes:'+s))>0", stage)
        page.locator('#panel a[href*="route=after"]').tap()
        expect(page.locator('.steps [data-chapter="2"]')).to_have_attribute(
            "aria-pressed", "true"
        )
        assert page.url.endswith("#" + stage)
        expect(page.locator("a.enlist")).to_have_count(0)
        page.locator("button.enlist").tap()
        expect(page.locator('.steps [data-chapter="1"]')).to_have_attribute(
            "aria-pressed", "true"
        )
        expect(page.locator("a.enlist")).to_be_visible()
        assert not errors, errors
        print("Round trip", stage, "OK", flush=True)
    b.close()
