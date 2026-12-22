// Original scores. Each bar has 16 subdivisions. Melody tuples are
// [subdivision, semitones from the tonic, length in subdivisions].
const scores = {
  kyoto: {
    bpm: 138,
    root: 38,
    timbre: 'pluck',
    bass: [0, -2, -5, -2, 0, -5, -2, 0],
    drums: 'K..t..K.S.t.K.t.',
    pulse: 'x..x..x.x..x..x.',
    melody: [
      [
        [0, 7, 3],
        [3, 10, 2],
        [6, 12, 5],
        [12, 7, 2],
        [14, 5, 2],
      ],
      [
        [0, 3, 4],
        [6, 5, 3],
        [10, 7, 3],
        [14, 3, 2],
      ],
      [
        [0, 5, 3],
        [3, 7, 2],
        [6, 12, 3],
        [10, 15, 2],
        [12, 12, 4],
      ],
      [
        [0, 10, 4],
        [5, 7, 2],
        [8, 5, 2],
        [10, 3, 2],
        [12, 0, 4],
      ],
    ],
  },
  marathon: {
    bpm: 126,
    root: 40,
    timbre: 'horn',
    bass: [0, 1, -2, 0, 0, -4, 1, 0],
    drums: 'K...S..KK.t.S..t',
    pulse: 'x.x.x..xx.x.x..x',
    melody: [
      [
        [0, 0, 5],
        [6, 7, 2],
        [8, 7, 3],
        [12, 8, 4],
      ],
      [
        [0, 5, 6],
        [8, 3, 3],
        [12, 1, 3],
      ],
      [
        [0, -2, 5],
        [6, 0, 2],
        [8, 3, 4],
        [12, 5, 4],
      ],
      [
        [0, 7, 6],
        [8, 3, 2],
        [10, 1, 2],
        [12, 0, 4],
      ],
    ],
  },
  tenochtitlan: {
    bpm: 148,
    root: 43,
    timbre: 'pipe',
    bass: [0, -5, -2, -5, 0, 3, -2, 0],
    drums: 'K..t..S.K..tS.t.',
    pulse: 'x..x..x.x..x..x.',
    melody: [
      [
        [0, 7, 3],
        [3, 5, 2],
        [6, 7, 4],
        [11, 10, 2],
        [14, 7, 2],
      ],
      [
        [0, 5, 3],
        [3, 3, 3],
        [8, 0, 4],
        [14, 3, 2],
      ],
      [
        [0, 5, 2],
        [3, 10, 2],
        [6, 12, 4],
        [11, 10, 2],
        [14, 5, 2],
      ],
      [
        [0, 7, 5],
        [6, 5, 2],
        [8, 3, 2],
        [11, 0, 4],
      ],
    ],
  },
};

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const cooldown = { hit: 0.055, strike: 0.065, hurt: 0.12, dash: 0.12, pickup: 0.045 };
const chimes = {
  start: [0, 7, 12],
  pickup: [7, 12],
  wave: [0, 3, 7, 10],
  charge: [0, 7, 12, 19],
  clear: [0, 4, 7, 12, 16, 19, 24],
  fail: [7, 3, 0, -5],
};

export function makeAudio() {
  let ctx, output, noise, delay, timer, score, nextTime;
  let step = 0,
    paused = false,
    muted = false,
    boss = false;
  const waves = {};
  const active = new Map();
  const last = new Map();

  // Keep the sound graph completely dormant until a gesture (including iOS).
  function unlock() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!ctx) {
        ctx = new Audio({ latencyHint: 'interactive' });
        output = ctx.createGain();
        output.gain.value = 0.63;
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -13;
        compressor.knee.value = 9;
        compressor.ratio.value = 5;
        compressor.attack.value = 0.004;
        compressor.release.value = 0.14;
        output.connect(compressor).connect(ctx.destination);
        delay = ctx.createDelay(0.5);
        const echo = ctx.createGain();
        echo.gain.value = 0.17;
        delay.connect(echo).connect(output);

        noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const samples = noise.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        // Harmonic balance for the three melody voices and the low strings.
        for (const [name, partials] of Object.entries({
          pluck: [0, 1, 0.42, 0.23, 0.07, 0.15, 0.03, 0.04],
          horn: [0, 1, 0.7, 0.32, 0.25, 0.12, 0.06],
          pipe: [0, 1, 0.08, 0.2, 0.03, 0.04],
          strings: [0, 1, 0.5, 0.3, 0.22, 0.17, 0.09, 0.06, 0.04],
        }))
          waves[name] = ctx.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials));
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      schedule();
    } catch {
      // Audio can be unavailable in embedded browsers. Gameplay stays usable.
      ctx?.close?.()?.catch(() => {});
      ctx = null;
    }
  }

  function voice(source, node, at, length, level, attack, musicVoice, send) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + attack);
    // A short body before the tail keeps both drums and lead notes audible
    // through a busy encounter without pushing their transients into clipping.
    const body = musicVoice ? 0.28 : 0.37;
    gain.gain.exponentialRampToValueAtTime(level * 0.35, at + attack + (length - attack) * body);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    node.connect(gain).connect(output);
    if (send) gain.connect(delay);
    active.set(source, { gain, musicVoice });
    source.onended = () => {
      gain.disconnect();
      active.delete(source);
    };
    if (source.buffer === noise) source.start(at, Math.random() * (1 - length));
    else source.start(at);
    source.stop(at + length + 0.005);
  }

  function tone(type, at, freq, length, level, end = freq, attack = 0.004, musicVoice = false, send = false) {
    const osc = ctx.createOscillator();
    if (waves[type]) osc.setPeriodicWave(waves[type]);
    else osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (freq !== end) {
      const sweep = type === 'sine' && freq > end ? 0.27 : 0.67;
      osc.frequency.exponentialRampToValueAtTime(end, at + length * sweep);
    }
    voice(osc, osc, at, length, level, attack, musicVoice, send);
  }

  function air(at, freq, end, length, level, attack = 0.004, musicVoice = false) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.85;
    filter.frequency.setValueAtTime(freq, at);
    filter.frequency.exponentialRampToValueAtTime(end, at + length * 0.75);
    src.connect(filter);
    voice(src, filter, at, length, level, attack, musicVoice, false);
  }

  function beat(index, at, span) {
    const bar = Math.floor(index / 16),
      slot = index % 16;
    const root = score.root + score.bass[bar % 8];
    const drum = score.drums[slot];
    const build = boss || bar % 8 >= 4;
    if (drum === 'K' || (boss && slot === 10)) {
      tone('sine', at, 138, 0.32, 0.34, 46, 0.002, true);
      air(at, 2200, 400, 0.055, 0.17, 0.002, true);
    } else if (drum === 'S') {
      tone('triangle', at, 240, 0.21, 0.21, 110, 0.003, true);
      air(at, 3400, 1100, 0.2, 0.24, 0.003, true);
    } else if (drum === 't' || (bar % 4 === 3 && slot >= 13)) {
      tone('strings', at, slot % 2 ? 224 : 172, 0.19, 0.18, 86, 0.002, true);
    }
    if (slot % 2 === 0 || build) {
      air(at, 8000, 4500, slot % 4 === 2 ? 0.115 : 0.057, slot % 2 ? 0.038 : 0.08, 0.002, true);
    }
    if (score.pulse[slot] === 'x') {
      tone('strings', at, hz(root), span * 3.2, 0.18, hz(root), 0.012, true);
      if (build) {
        const high = hz(root + [12, 19, 24, 19][Math.floor(slot / 4)]);
        tone('pluck', at, high, span * 2, 0.083, high, 0.003, true);
      }
    }
    if (slot === 0) {
      // Open fifths under the lead. Leave space in the middle of each phrase.
      for (const offset of [12, 19]) {
        const f = hz(root + offset);
        tone('strings', at, f, span * 19, 0.071, f * 1.003, span * 2, true);
      }
      if (bar % 4 === 0) air(at, 7300, 2900, 0.9, 0.115, 0.01, true);
    }
    if (bar % 16 === 10 || bar % 16 === 11) return;
    for (const [pos, note, beats] of score.melody[bar % 4]) {
      if (slot !== pos) continue;
      const f = hz(score.root + 24 + note);
      const attack = score.timbre === 'pluck' ? 0.003 : 0.033;
      tone(score.timbre, at, f, span * (beats + 2), 0.142, f, attack, true, true);
      if (build) tone('triangle', at, f / 2, span * (beats + 1), 0.085, f / 2, attack, true);
    }
  }

  // Schedule on the audio clock so dropped animation frames do not change tempo.
  function schedule() {
    if (!ctx || !score || muted || paused || timer !== undefined) return;
    const span = 15 / score.bpm;
    delay.delayTime.value = span * 3;
    nextTime = ctx.currentTime + 0.02;
    const tick = () => {
      const now = ctx.currentTime;
      if (nextTime < now) nextTime = now + 0.01;
      while (nextTime < now + 0.17) {
        beat(step, nextTime, span);
        step = (step + 1) % 256;
        nextTime += span;
      }
    };
    tick();
    timer = setInterval(tick, 45);
  }

  function silence(all) {
    clearInterval(timer);
    timer = undefined;
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const [source, { gain, musicVoice }] of active) {
      if (!all && !musicVoice) continue;
      if (gain.gain.cancelAndHoldAtTime) gain.gain.cancelAndHoldAtTime(now);
      else gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, 0.005);
      source.stop(now + 0.03);
    }
    if (all) last.clear();
  }

  function stop() {
    score = null;
    step = 0;
    boss = false;
    silence(false);
  }

  function music(biome) {
    stop();
    score = Object.hasOwn(scores, biome) ? scores[biome] : scores.kyoto;
    schedule();
  }

  function play(cue) {
    if (cue === 'boss') boss = true;
    if (!ctx || muted || paused) return;
    const t = ctx.currentTime;
    if (t - last.get(cue) < (cooldown[cue] ?? 0.08)) return;
    last.set(cue, t);
    const root = score?.root ?? 38;
    const variation = 0.93 + Math.random() * 0.14;
    if (Object.hasOwn(chimes, cue)) {
      const gap = cue === 'fail' ? 0.22 : cue === 'clear' ? 0.106 : 0.066;
      chimes[cue].forEach((note, i) => {
        const f = hz(root + note + (cue === 'fail' ? 12 : 24));
        tone(cue === 'fail' ? 'horn' : 'pluck', t + i * gap, f, gap * 6, 0.23, f, 0.008, false, true);
      });
      if (cue === 'clear' || cue === 'start') tone('sine', t, 122, 0.62, 0.4, 55);
    } else if (cue === 'click') {
      tone('sine', t, 760, 0.095, 0.23, 1080);
    } else if (cue === 'strike') {
      air(t, 590, 5700 * variation, 0.17, 0.48, 0.043);
      tone('triangle', t, 400 * variation, 0.17, 0.22, 80, 0.023);
    } else if (cue === 'hit') {
      tone('sine', t, 226 * variation, 0.22, 0.57, 46, 0.002);
      air(t, 3000 * variation, 520, 0.116, 0.53, 0.002);
      tone('pluck', t + 0.012, 964 * variation, 0.16, 0.14, 660);
    } else if (cue === 'dash') {
      air(t, 3900, 210, 0.32, 0.53, 0.028);
      tone('sine', t, 106, 0.27, 0.32, 470);
    } else if (cue === 'hurt') {
      tone('strings', t, 183, 0.37, 0.41, 48);
      tone('horn', t, 196, 0.24, 0.27, 54);
      air(t, 1670, 210, 0.27, 0.41);
    } else if (cue === 'burst') {
      air(t, 260, 6700, 0.35, 0.6, 0.09);
      air(t + 0.09, 4200, 200, 0.86, 0.59);
      tone('sine', t + 0.075, 180, 0.85, 0.54, 32);
      for (const note of [0, 7, 12])
        tone('pipe', t + 0.07, hz(root + note + 12), 0.8, 0.19, hz(root + note + 24));
    } else if (cue === 'boss') {
      air(t, 280, 2800, 0.9, 0.36, 0.28);
      for (const offset of [0, 7, 12]) {
        const f = hz(root + offset);
        tone('horn', t, f * 1.24, 1.4, 0.27, f, 0.12);
      }
    }
  }

  function update() {
    if (ctx) output.gain.setTargetAtTime(muted || paused ? 0 : 0.63, ctx.currentTime, 0.008);
    if (muted || paused) silence(true);
    else schedule();
  }
  return {
    unlock,
    music,
    play,
    stop,
    mute(value) {
      if (muted === !!value) return;
      muted = !!value;
      update();
    },
    pause(value) {
      if (paused === !!value) return;
      paused = !!value;
      update();
    },
  };
}
