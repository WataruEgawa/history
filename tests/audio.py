"""Run the sound engine through a real Chromium Web Audio graph."""

import os

from playwright.sync_api import sync_playwright

URL = os.environ.get("GAME_URL", os.environ.get("ATLAS_URL", "http://127.0.0.1:8000/"))


def check_engine(page):
    # Isolate the modules from page timers, retaining the real audio clock.
    page.route(
        "**/assets/game/atlas.html",
        lambda route: route.fulfill(content_type="text/html", body="<body></body>"),
    )
    page.goto(URL.rstrip("/") + "/assets/game/atlas.html")
    return page.evaluate("""async () => {
      const {makeAudio}=await import('./audio.js');
      const {stages}=await import('./battle.js');
      const delays=new Set();
      const interval=window.setInterval, clear=window.clearInterval;
      window.setInterval=(...args)=>{
        const id=interval(...args);
        delays.add(id);
        return id;
      };
      window.clearInterval=id=>{delays.delete(id);clear(id)};
      const native=window.AudioContext;
      const nodes=new Set();
      let meter,left,right,ctx,contexts=0,created=0;
      function watch(source) {
        created++;
        nodes.add(source);
        source.addEventListener('ended',()=>nodes.delete(source));
        return source;
      }
      window.AudioContext=class extends native {
        constructor(options) {super(options);contexts++;ctx=this;}
        createOscillator(){return watch(super.createOscillator())}
        createBufferSource(){return watch(super.createBufferSource())}
        createDynamicsCompressor(){
          const bus=super.createDynamicsCompressor();
          meter=this.createAnalyser();
          bus.connect(meter);
          const stereo=this.createChannelSplitter(2);
          bus.connect(stereo);
          left=this.createAnalyser();
          right=this.createAnalyser();
          stereo.connect(left,0);
          stereo.connect(right,1);
          return bus;
        }
      };
      const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
      const assert=(pass,label)=>{if (!pass) throw new Error(label)};
      const data=new Float32Array(2048);
      function peak(analyser=meter){
        analyser.getFloatTimeDomainData(data);
        return Math.max(...data.map(Math.abs));
      }
      const sounds=makeAudio();
      async function silent(label){
        await wait(205);
        assert(!nodes.size && !delays.size && peak()<.0001,
          [label,nodes.size,delays.size,peak()].join(' '));
      }
      sounds.music('kyoto');
      sounds.play('click');
      assert(!contexts && !delays.size,'unrequested playback');
      sounds.unlock();
      sounds.unlock();
      await wait(130);
      assert(contexts===1 && ctx.state==='running' && peak()>.001,'unlock failed');
      let maximum=0;
      for (const stage of stages){
        sounds.music(stage.biome,stage.id);
        await wait(160);
        const p=peak();
        maximum=Math.max(maximum,p);
        assert(p>.001 && p<1 && delays.size===1,stage.id+' '+p);
        sounds.play('stride',{side:-1});
      }
      sounds.pause(true);
      sounds.play('click');
      await silent('pause');
      sounds.mute(true);
      sounds.pause(false);
      await silent('muted resume');
      sounds.mute(false);
      await wait(280);
      assert(peak()>.001 && delays.size===1,'unmute failed');
      for (const cue of ['start','spawn','stride','strike','hit','dash','hurt','evade',
        'danger','perfect','counter','break','charge','burst','vanish','pickup',
        'wave','dispatch','field','courier','parcel','skill','link','aerial','step','objective','mend','ward','haste','boss','slam','rage','shock']){
        const n=created;
        sounds.play(cue,{step:3,x:3,z:1,duration:.84,shape:'sector'},{x:0,z:0});
        assert(created>n,'missing '+cue);
        await wait(105);
        const p=peak();
        maximum=Math.max(maximum,p);
        assert(p>0 && p<1,'signal '+cue+' '+p);
      }
      sounds.stop();
      await silent('stop');
      for (const side of [1,-1]){
        sounds.play('spawn',{x:6*side,z:2},{x:0,z:1});
        await wait(100);
        const ratio=peak(right)/peak(left);
        assert(side>0?ratio>1.5:ratio<.666,'left/right positioning '+ratio);
        sounds.stop();
        await silent('positioned cue');
      }
      for (const cue of ['clear','fail']){
        sounds.play(cue);
        await wait(167);
        assert(peak()>.001 && !delays.size,'missing '+cue);
        sounds.stop();
        await silent(cue);
      }
      for(let i=0;i<4;i++){
        sounds.music('kyoto');
        sounds.play('burst');
        sounds.mute(true);
        sounds.mute(false);
      }
      sounds.stop();
      await silent('quick retries');
      assert(contexts===1,'extra context');
      await ctx.close();
      return {created, stages:stages.length, maximum};
    }""")


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(
        executable_path=os.environ.get("CHROMIUM"),
        args=["--autoplay-policy=no-user-gesture-required", "--no-sandbox"],
    )
    page = browser.new_page(locale="ja-JP")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    result = check_engine(page)
    assert not errors, errors
    browser.close()
    print(result)
