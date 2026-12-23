import { hz, makeMixer } from './mixer.js';
import { scoreFor } from './scores.js';
import { playCue } from './cues.js';

const rhythm = { music: true, attack: 0.002 };
const short = new Set(['silk', 'pluck', 'lute', 'wood', 'bell']);
const cooldown = {
  burstfire: 0.18,
  stride: 0.104,
  assist: 0.156,
  hit: 0.068,
  strike: 0.062,
  hurt: 0.125,
  dash: 0.14,
  step: 0.18,
  mend: 0.15,
  danger: 0.21,
  shock: 0.145,
  vanish: 0.21,
  spawn: 0.52,
  slam: 0.12,
  break: 0.28,
  perfect: 0.25,
};
// Tempo and pitch climb with the fight: approach, boss, and the last stand.
const pace = [1, 1.03, 1.12, 1.22];
const climb = [0, 0, 0, 2];
const intensity = { start: 0, dispatch: 1, wave: 1, boss: 2, rage: 3 };

// Slow breaths, waves and scattered details under the pitched layers.
// All times are scheduled on the audio clock; no separate ambience timers.
const beds = {
  surf: [1480, 330, 0.18],
  harbour: [410, 1340, 0.16],
  ridge: [620, 260, 0.128],
  mist: [345, 780, 0.115],
  river: [2700, 1680, 0.086],
  squall: [396, 1900, 0.138],
  bells: [900, 540, 0.109],
  lake: [1350, 3100, 0.091],
  sand: [2450, 620, 0.123],
  highland: [1280, 2250, 0.092],
  embers: [790, 180, 0.173],
  plateau: [460, 1180, 0.147],
};
function landscape(mix, score, at, length, bar) {
  const [from, to, level] = beds[score.air];
  const pan = bar % 2 === 0 ? -0.42 : 0.42;
  mix.air(at, from, to, length * 1.54, level, { attack: length * 0.37, hold: 0.28, music: true, pan });
  const root = hz(score.root + 12);
  if (score.air === 'embers' || score.air === 'sand') {
    // A few short crackles in the fire, or grains passing on the wind.
    for (let i = 0; i < 3; i++) {
      mix.air(
        at + length * (0.18 + 0.25 * i + Math.random() * 0.09),
        3600,
        900,
        0.081,
        0.095 * Math.random() + 0.043,
        { ...rhythm, pan: pan * (i - 1) },
      );
    }
  } else if (score.air === 'bells' && bar % 4 === 0) {
    mix.tone('bell', at, root * 2, length * 1.7, 0.065, root * 1.99, {
      music: true,
      attack: 0.015,
      pan: 0.49,
      send: true,
    });
    mix.tone('sine', at, root * 4.81, length, 0.02, root * 4.81, { music: true, pan: 0.49 });
  } else if (score.air === 'lake' || score.air === 'river') {
    mix.tone('wood', at + length * 0.68, root * 2.95, 0.143, 0.075, root * 4, {
      music: true,
      attack: 0.028,
      pan,
    });
  } else if (score.air === 'highland' || score.air === 'mist') {
    mix.air(at, root * 2.98, root * 3.02, length * 1.4, 0.115, {
      music: true,
      q: 8,
      attack: length * 0.53,
      pan: -pan,
    });
  } else if (score.air === 'surf' || score.air === 'squall' || score.air === 'harbour') {
    mix.air(at + length * 0.39, 3900, 1300, length * 0.81, 0.072, {
      music: true,
      attack: length * 0.25,
      hold: 0.1,
      pan: -pan,
    });
  }
}

function lead(mix, timbre, frequency, at, length, gain, pan) {
  const plucked = short.has(timbre);
  const attack = plucked ? 0.003 : 0.046;
  const start = plucked ? frequency * 1.006 : frequency * 0.985;
  mix.tone(timbre, at, start, length, gain, frequency, {
    music: true,
    attack,
    pan,
    hold: plucked ? 0 : 0.43,
    glide: 0.23,
    send: true,
    vibrato: !plucked,
  });
  if (plucked) {
    mix.air(at, 3300, 800, 0.054, gain * 0.49, { ...rhythm, pan });
    if (timbre === 'silk' || timbre === 'bell')
      mix.tone('sine', at, frequency * 2.011, length * 0.7, gain * 0.29, frequency * 2.004, {
        ...rhythm,
        pan: -pan,
      });
  } else {
    mix.air(at, 890, 360, length * 0.69, gain * 0.53, { music: true, attack: 0.042, pan });
    mix.tone('sine', at + 0.023, frequency * 1.002, length * 0.94, gain * 0.28, frequency * 1.008, {
      music: true,
      pan: -pan,
      attack: 0.061,
      hold: 0.35,
    });
  }
}

function beat(mix, score, section, index, at, span) {
  const steps = score.drums.length;
  const bar = Math.floor(index / steps);
  const slot = index % steps;
  const build = section > 0 || bar % 8 >= 4;
  const boss = section >= 2;
  const fury = section === 3;
  const root = score.root + score.bass[bar % score.bass.length];
  const pulse = score.drums[slot];
  const middle = steps / 2;
  const ending = bar % 4 === 3 && slot >= steps - 3;
  const lift = fury || ending;
  const { tone, air } = mix;
  const stride = hz(score.root);
  if (!slot) {
    landscape(mix, score, at, span * steps, bar);
    // A slowly detuning interval opens around the lead. During the last
    // phase the lower voice is joined by a second moving bass.
    for (const voice of [0, 7]) {
      const f = hz(root + voice + 12);
      tone('bow', at, f, span * (steps + 4), 0.067, f * (voice ? 1.004 : 0.998), {
        music: true,
        attack: span * 2.4,
        pan: voice ? -0.29 : 0.29,
        hold: 0.54,
      });
    }
    if (boss)
      tone('horn', at, hz(root + 7), span * steps, 0.075, hz(root + 7) * 1.007, {
        music: true,
        attack: 0.22,
        hold: 0.48,
      });
  }
  if (pulse === 'D' || pulse === 'K' || (boss && slot === middle - 1)) {
    const body = pulse === 'D' ? stride * 0.78 : stride * 1.15;
    tone('sine', at, body * 2.78, 0.47, boss ? 0.395 : 0.326, body, rhythm);
    tone('wood', at, body * 3.28, 0.24, 0.143, body * 1.53, rhythm);
    air(at, 2200, 430, 0.07, 0.178, rhythm);
  } else if (pulse === 's') {
    tone('triangle', at, stride * 2.68, 0.212, 0.178, stride * 1.71, rhythm);
    air(at, 3600, 620, 0.215, 0.241, rhythm);
  } else if (pulse === 't' || pulse === 'd' || ending) {
    const high = (pulse === 't' && slot % 2 === 0) || ending;
    const f = high ? stride * 3.3 : stride * 2.15;
    tone('wood', at, f, 0.24, pulse === 'd' ? 0.142 : 0.109, f * 0.7, rhythm);
    air(at, 2100, 800, 0.086, 0.086, rhythm);
  }
  const beatLength = steps / 4;
  if (slot % beatLength === 0 || (build && slot % 2 === 0) || lift) {
    const strong = slot % beatLength === 0;
    air(at, 6900, 3500, strong ? 0.119 : 0.058, strong ? 0.071 : 0.042, {
      ...rhythm,
      pan: slot % 2 ? 0.33 : -0.33,
    });
  }
  if (score.pulse.includes(slot)) {
    const low = hz(root);
    tone('strings', at, low, span * 3.84, 0.134, low, { music: true, attack: 0.032 });
    if (build) {
      const f = hz(root + [12, 19, 24, 19][Math.floor(slot / beatLength)]);
      tone('pluck', at, f, span * 2.31, boss ? 0.083 : 0.054, f, { ...rhythm, pan: slot % 2 ? -0.3 : 0.3 });
    }
  }
  const answering = bar % 8 >= 4;
  // A breathing space after each long phrase belongs to the countermelody.
  if ((bar === 10 || bar === 11) && !boss) {
    if (slot === 0 || slot === middle)
      lead(mix, score.answer, hz(root + (slot ? 19 : 24)), at, span * (middle + 2), 0.087, -0.28);
    return;
  }
  const phrase = score.phrase[bar % score.phrase.length];
  for (const [position, note, duration] of phrase) {
    if (slot !== position) continue;
    // In the second response some notes reach back down towards the drone.
    // A held note can be answered with the opening interval of this theme.
    const f = hz(score.root + (bar >= 12 && note >= 7 && position === 0 ? 12 : 24) + note);
    const voice = answering ? score.answer : score.lead;
    lead(mix, voice, f, at, span * (duration + 1.52), boss ? 0.118 : 0.139, answering ? -0.19 : 0.19);
    if (boss) lead(mix, fury ? 'horn' : 'bow', f * 0.5, at + 0.015, span * (duration + 1), 0.095, -0.21);
    else if (bar >= 4 && duration >= 4 && position + duration <= steps) {
      const echo = hz(score.root + 12 + score.phrase[0][1][1]);
      lead(
        mix,
        answering ? score.lead : score.answer,
        echo,
        at + span * 2,
        span * 3.7,
        0.065,
        answering ? 0.33 : -0.33,
      );
    }
  }
}

// The boss layers sit on top of the chapter's own melody: a steady war drum,
// a galloping low riff, brass on the off-beats and a racing upper figure.
function battle(mix, score, fury, index, at, span) {
  const steps = score.drums.length;
  const slot = index % steps,
    bar = Math.floor(index / steps),
    quarter = steps / 4;
  const root = score.root + score.bass[bar % score.bass.length];
  const { tone, air } = mix;
  if (slot % quarter === 0) {
    const down = slot === 0;
    tone('sine', at, down ? 158 : 138, 0.3, down ? 0.5 : 0.4, 43, rhythm);
    air(at, 1500, 260, 0.05, 0.2, rhythm);
  }
  if (slot === quarter || slot === quarter * 3) {
    air(at, 2600, 1100, 0.19, 0.31, rhythm);
    tone('triangle', at, 236, 0.14, 0.2, 148, rhythm);
  }
  // Two short notes and a rest per beat give the riff its gallop.
  if (slot % quarter !== 1) {
    const f = hz(root + (slot % quarter === quarter - 1 ? 7 : 0));
    tone('strings', at, f, span * 1.25, slot % quarter ? 0.15 : 0.21, f, { ...rhythm, pan: -0.12 });
  }
  const stabs = bar % 2 ? [0, quarter * 2 - 1, quarter * 3] : [0, quarter + 1, quarter * 3 - 1];
  if (stabs.includes(slot))
    for (const [note, pan] of [
      [12, -0.34],
      [19, 0.34],
      [24, 0],
    ])
      tone('horn', at, hz(root + note) * 0.99, span * 2.6, 0.1, hz(root + note), {
        music: true,
        attack: 0.014,
        hold: 0.32,
        glide: 0.12,
        pan,
        send: note === 24,
      });
  if (fury || bar % 4 === 3) {
    const f = hz(root + [24, 31, 36, 31][slot % 4]);
    tone('pluck', at, f, span * 1.5, 0.085, f, { ...rhythm, pan: slot % 2 ? 0.42 : -0.42 });
  }
  if (slot === 0 && bar % 4 === 0) air(at, 7200, 2600, 1.5, 0.23, { music: true, attack: 0.004, hold: 0.1 });
  if (bar % 4 === 3 && slot >= steps - quarter)
    tone('wood', at, 220 - 26 * (slot % quarter), 0.2, 0.2, 90, { ...rhythm, pan: (slot % 2) - 0.5 });
}
// One held breath before the boss theme: a rising wind, a roll and a crash.
function herald(mix, score, at, length) {
  mix.air(at, 320, 5200, length * 1.35, 0.3, { music: true, attack: length * 0.9, q: 1.4 });
  for (const note of [0, 7, 12]) {
    const f = hz(score.root + note + 12);
    mix.tone('horn', at, f * 0.5, length * 1.05, 0.13, f, {
      music: true,
      attack: length * 0.5,
      hold: 0.5,
      glide: 0.92,
    });
  }
  for (let i = 0; i < 10; i++) {
    const t = at + length * (1 - (1 - i / 10) ** 1.5);
    mix.tone('sine', t, 170, 0.17, 0.16 + i * 0.026, 62, rhythm);
    mix.air(t, 1900, 500, 0.05, 0.05 + i * 0.013, rhythm);
  }
}

export function makeAudio() {
  let ctx, mix, score, timer;
  let paused = false,
    muted = false;
  let step = 0,
    section = 0,
    root = 38,
    rising = 0;
  const last = new Map();

  function schedule() {
    if (!ctx || !score || paused || muted || timer !== undefined) return;
    let span = 15 / score.bpm;
    mix.setEcho(span * 3, score.air);
    let nextTime = ctx.currentTime + 0.015;
    function tick() {
      if (!score || muted || paused) return;
      const now = ctx.currentTime;
      if (nextTime < now) nextTime = now + 0.008;
      while (nextTime < now + 0.175) {
        span = 15 / (score.bpm * pace[section]);
        if (rising) {
          // Start the theme on a downbeat, whatever the bar was doing.
          const length = span * (rising === 2 ? 8 : 4);
          herald(mix, score, nextTime, length);
          nextTime += length;
          rising = step = 0;
          continue;
        }
        const key = climb[section] ? { ...score, root: score.root + climb[section] } : score;
        beat(mix, key, section, step, nextTime, span);
        if (section >= 2) battle(mix, key, section === 3, step, nextTime, span);
        step = (step + 1) % (score.drums.length * 16);
        nextTime += span;
      }
    }
    tick();
    timer = setInterval(tick, 42);
  }

  function silence() {
    clearInterval(timer);
    timer = undefined;
    mix?.silence();
    last.clear();
  }

  // No audio is created while the title or the atlas opens. A user gesture
  // explicitly unlocks it, including when entering a stage from the map.
  function unlock() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!ctx || ctx.state === 'closed') {
        if (ctx) silence();
        ctx = new Audio({ latencyHint: 'interactive' });
        mix = makeMixer(ctx, muted || paused);
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
      schedule();
    } catch {
      clearInterval(timer);
      timer = undefined;
      ctx?.close?.()?.catch(() => {});
      ctx = mix = null;
    }
  }

  function stop() {
    silence();
    score = null;
    section = step = rising = 0;
  }
  function music(biome, id) {
    stop();
    score = scoreFor(biome, id);
    root = score.root;
    schedule();
  }
  function level(value) {
    if (value === section) return;
    // Only an upward step into the boss theme earns its fanfare.
    if (value >= 2 && value > section) rising = value;
    section = value;
  }
  function play(cue, detail = {}, listener) {
    if (Object.hasOwn(intensity, cue)) level(intensity[cue]);
    if (!ctx || !mix || muted || paused) return;
    const at = ctx.currentTime;
    // An ally must never consume the player's impact cue.
    const key = cue === 'hit' && detail.byPlayer === false ? 'assist' : cue;
    if (at - last.get(key) < (cooldown[key] ?? 0.08)) return;
    last.set(key, at);
    // In the fixed chase camera the positive X axis is screen right.
    // Leave some of a warning on both channels, including at the edge.
    const dx = detail.x - listener?.x,
      dz = detail.z - listener?.z;
    const pan = (0.83 * dx) / Math.hypot(dx, dz, 2.5) || 0;
    playCue(mix, cue, detail, at, root, pan, score?.air);
  }
  function update() {
    mix?.mute(muted || paused);
    if (muted || paused) silence();
    else schedule();
  }
  return {
    unlock,
    music,
    level,
    play,
    stop,
    mute(value) {
      if (muted !== !!value) {
        muted = !!value;
        update();
      }
    },
    pause(value) {
      if (paused !== !!value) {
        paused = !!value;
        update();
      }
    },
  };
}
