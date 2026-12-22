import { orchestra } from './atlas-instruments.js';
import { load, preferences, save } from './preferences.js';

// 「時を渡る」 — original atlas suite, in six-eight. The opening A–D–F–E
// call passes between the sections. The middle contracts to a solo, then
// opens out into a full reprise and an eight-bar homecoming.
const harmony = {
  D: [38, 45, 53, 57, 62, 65], // D minor
  N: [38, 45, 53, 60, 64, 69], // D minor ninth
  B: [34, 41, 53, 58, 62, 65],
  R: [34, 41, 53, 57, 62, 65],
  F: [41, 48, 53, 57, 60, 65],
  I: [33, 48, 53, 57, 60, 65],
  C: [36, 43, 52, 55, 60, 64],
  E: [40, 48, 55, 60, 64, 67],
  G: [31, 43, 50, 58, 62, 67],
  P: [38, 43, 50, 58, 62, 67],
  S: [33, 45, 52, 57, 62, 64],
  A: [33, 40, 52, 57, 61, 64],
};
// Each bar opens with the chord, followed by [pitch, eighths] pairs.
// Zero is a written rest. The phrasing, including the rests, is shared
// across eras to let a change of orchestration happen mid-melody.
const music = [
  ['D', 57, 1.5, 62, 1.5, 65, 2, 64, 1],
  ['R', 62, 4.5, 58, 1.5],
  ['I', 60, 1.5, 57, 1.5, 60, 2, 65, 1],
  ['C', 64, 3, 62, 2, 60, 1],
  ['G', 58, 1.5, 62, 1.5, 67, 3],
  ['D', 65, 2, 64, 1, 62, 2, 57, 1],
  ['S', 64, 1.5, 62, 3, 0, 1.5],
  ['A', 61, 3, 57, 2, 0, 1],

  ['N', 69, 1.5, 74, 1.5, 77, 2, 76, 1],
  ['R', 74, 3, 72, 1, 70, 1, 69, 1],
  ['F', 72, 2, 69, 1, 65, 2, 67, 1],
  ['E', 67, 4.5, 64, 1.5],
  ['P', 62, 1, 67, 2, 70, 2, 69, 1],
  ['B', 65, 3, 62, 1.5, 65, 1.5],
  ['C', 67, 2, 69, 1, 72, 2, 76, 1],
  ['S', 74, 4.5, 0, 1.5],

  ['B', 65, 1, 70, 2, 74, 1, 72, 2],
  ['C', 67, 1.5, 72, 1.5, 76, 3],
  ['D', 77, 2, 76, 1, 74, 1.5, 69, 1.5],
  ['I', 72, 3, 69, 2, 0, 1],
  ['G', 70, 1, 69, 1, 67, 1, 62, 1.5, 67, 1.5],
  ['R', 69, 1.5, 70, 1.5, 74, 3],
  ['S', 76, 2, 74, 1, 69, 3],
  ['A', 73, 3, 0, 2, 69, 1],

  ['D', 62, 4, 0, 1, 57, 1],
  ['P', 58, 2, 55, 1, 62, 3],
  ['D', 57, 4.5, 0, 1.5],
  ['N', 0, 6],
  ['R', 53, 1.5, 57, 1.5, 62, 3],
  ['G', 58, 3, 55, 1.5, 58, 1.5],
  ['C', 60, 2, 64, 1, 67, 3],
  ['A', 64, 3, 61, 2, 57, 1],

  ['D', 69, 1.5, 74, 1.5, 77, 2, 76, 1],
  ['B', 74, 3, 70, 1, 72, 1, 74, 1],
  ['F', 77, 3, 76, 1.5, 72, 1.5],
  ['C', 79, 2, 76, 1, 72, 3],
  ['G', 74, 1, 79, 2, 82, 2, 81, 1],
  ['R', 77, 3, 74, 1.5, 70, 1.5],
  ['S', 69, 1.5, 74, 1.5, 76, 3],
  ['A', 73, 3, 69, 2, 0, 1],

  ['D', 62, 3, 57, 1, 62, 1, 65, 1],
  ['R', 69, 3, 65, 2, 62, 1],
  ['I', 60, 3, 57, 2, 53, 1],
  ['C', 55, 1.5, 60, 1.5, 64, 3],
  ['P', 62, 4, 58, 2],
  ['D', 57, 3, 53, 1, 57, 1, 62, 1],
  ['N', 64, 3, 62, 3],
  ['D', 0, 6],
];

const profiles = [
  { bpm: 52, lead: 'reed', reply: 'cello', choir: 'hum', space: 0.77, drum: 0.57, harp: 0.83 },
  { bpm: 56, lead: 'cello', reply: 'reed', choir: 'choir', space: 0.92, drum: 0.41, harp: 0.74 },
  { bpm: 61, lead: 'horn', reply: 'strings', choir: 'hum', space: 0.72, drum: 0.71, harp: 1 },
  { bpm: 64, lead: 'strings', reply: 'horn', choir: 'choir', space: 0.65, drum: 0.91, harp: 0.76 },
  { bpm: 55, lead: 'reed', reply: 'strings', choir: 'hum', space: 0.84, drum: 0.27, harp: 1.1 },
];
const profile = (era) => profiles[era < 3 ? 0 : era < 6 ? 1 : era < 10 ? 2 : era < 14 ? 3 : 4];
const dynamic = [0.57, 0.68, 0.81, 0.36, 1, 0.49];
const phrasing = [1, 0.85, 0.94, 1.08, 0.84, 0.78];
const arpeggio = [
  [1, 3, 4, 5],
  [1, 4, 3, 5],
  [2, 3, 4, 5],
  [1, 2, 4, 3],
];
const answers = [57, 58, 60, 55, 58, 57, 52, 57];

export function writeBar(number, era) {
  const bar = number % music.length;
  const reprise = Math.floor(number / music.length) % 2;
  const phrase = Math.floor(bar / 8),
    row = bar % 8;
  const data = music[bar];
  const chord = harmony[data[0]];
  const musicStyle = profile(era);
  const { lead, reply, choir, drum, harp, space } = musicStyle;
  const beat = 20 / (musicStyle.bpm + ((era % 3) - 1) * 1.6);
  const quiet = phrase === 3 || bar >= 44;
  const crest = phrase === 2 || phrase === 4;
  const power =
    dynamic[phrase] * (1 + row * (phrase === 0 ? 0.06 : 0.022)) * (bar >= 45 ? 1 - (bar - 44) * 0.19 : 1);
  const events = [];
  function add(name, step, note, span, level, pan) {
    events.push({ name, offset: step * beat, note, duration: span * beat, level, pan });
  }
  // Bass pedal and moving inner voices. A held note overlaps the next bow.
  add('cello', 0, chord[0], 5.91, 0.092 + power * 0.074, 0.03);
  add('strings', 0.07, chord[2], 5.68, 0.045 + power * 0.029, -0.37);
  if (!quiet || row < 2) add('strings', 0.21, chord[3], 5.42, 0.042 + power * 0.026, 0.34);
  if (crest || phrase === 1 || row === 0 || (phrase === 0 && row >= 3)) {
    add(choir, 0.15, chord[4], 5.79, 0.073 * power + 0.029, -0.13);
    if (crest || (era >= 3 && era <= 5)) add('hum', 0.53, chord[3], 5.15, 0.081 * power, 0.24);
  }
  if ((phrase === 0 && row >= 3) || (phrase === 3 && row >= 4)) {
    add('choir', 0.11, chord[4] + 12, 5.78, 0.036 + power * 0.038, 0.27);
    if (row % 2 === 1) add('strings', 2.7, chord[3] + 12, 3.7, 0.05, -0.42);
  }
  if (crest) {
    add('cello', 0, chord[1], 1.4, 0.08 * power, -0.48);
    add('cello', 2.5, chord[2], 0.46, 0.069 * power, -0.38);
    add('cello', 3, chord[1], 1.84, 0.079 * power, -0.41);
    add('cello', 5, chord[2], 0.7, 0.062 * power, -0.39);
    add('horn', 0.11, phrase === 4 ? answers[row] : chord[2], 4.93, 0.098 * power, 0.34);
  }
  // The high answer and the returning theme trade desks on alternate passes.
  let solo = phrase === 3 ? 'cello' : phrase % 2 === reprise ? lead : reply;
  if (phrase === 4) solo = 'strings';
  if (phrase === 5) solo = reprise ? 'horn' : 'reed';
  let at = 0;
  for (let i = 1; i < data.length; i += 2) {
    const note = data[i],
      span = data[i + 1];
    if (note) {
      const high = phrase === 1 || phrase === 2;
      const octave = (solo === 'horn' || solo === 'cello') && high ? -12 : solo === 'reed' && !high ? 12 : 0;
      const accent = phrasing[Math.floor(at)];
      const level = (0.137 + 0.057 * power) * accent;
      add(solo, at, note + octave, span * 0.95, level, -0.09);
      if (phrase === 4 || (phrase === 2 && span >= 2)) {
        add(phrase === 4 ? 'horn' : 'cello', at + 0.053, note - 12, span * 0.83, level * 0.54, 0.17);
      }
    }
    at += span;
  }
  // A four-note harp figure keeps the pulse through the solo's rests.
  const pattern = arpeggio[(row + era + reprise) % arpeggio.length];
  const lift = bar === 27 || bar === 47 || (reprise && row === 6);
  for (let i = 0; i < 4; i++) {
    const index = pattern[i];
    if (!lift && i === 3 && row % 2 === 1) continue;
    if (quiet && !lift && i === 1) continue;
    const pulses = row % 3 === 1 ? [0.5, 2.5, 3, 5] : [0, 1, 3, 4.5];
    add(
      'harp',
      pulses[i],
      chord[index] + (lift ? 12 : 0),
      3.23,
      (0.073 + power * 0.043) * harp * (1 - i * 0.096),
      -0.52 + i * 0.26,
    );
  }
  if ((row % 4 === 0 || lift) && !crest) {
    add('bell', 0.035, chord[4] + 12, 8.4, 0.061, lift ? -0.46 : 0.38);
  }
  if (crest || row === 0 || (phrase <= 1 && row % 2 === 0)) {
    add('drum', 0, chord[0] - 3, 3.6, 0.234 * power * drum, 0.03);
    if (crest) add('drum', 3, chord[0], 2.21, 0.119 * power * drum, -0.15);
    if (crest && row % 2 === 1) add('drum', 5.5, chord[1], 1.27, 0.069 * power * drum, 0.15);
  }
  if (row === 7 && phrase < 5) {
    add('swell', 1.5, 0, 7.97, phrase === 3 ? 0.077 : 0.041, 0.41);
    for (let i = 0; i < 3; i++)
      add('harp', 4.5 + i * 0.5, chord[i + 2] + 12, 3, 0.069 + i * 0.012, -0.39 + i * 0.25);
  }
  events.sort((a, b) => a.offset - b.offset);
  return { events, seconds: beat * 6, chord, space };
}

// Schedule only a fraction of a bar in advance. The audio clock (not the
// repaint rate of the map) keeps the ensemble in time. Scrubbing through
// several centuries creates one short harp answer when the slider settles.
function conductor(context, slider) {
  const band = orchestra(context);
  let number = 0,
    scheduled = 0,
    bar,
    previous;
  let notes = [],
    timer,
    transition = 0;
  function tick() {
    const now = context.currentTime;
    const era = Number(slider.value);
    if (previous !== era) {
      band.space(profile(era).space);
      transition = previous === undefined ? 0 : now + 0.21;
      previous = era;
    }
    if (scheduled < now - 0.16) {
      scheduled = now + 0.024;
      notes = [];
    }
    const horizon = now + 0.25;
    if (scheduled <= horizon) {
      bar = writeBar(number++, era);
      for (const event of bar.events) {
        notes.push({ ...event, at: scheduled + event.offset });
      }
      scheduled += bar.seconds;
    }
    if (transition && now >= transition && bar) {
      transition = 0;
      for (let j = 0; j < 3; j++) {
        const i = era % 2 ? j : 2 - j;
        band.play('harp', now + 0.025 + j * 0.096, bar.chord[i + 2] + 12, 0.93, 0.069, -0.4 + 0.4 * i);
      }
    }
    while (notes.length && notes[0].at < horizon) {
      const { name, at, note, duration, level, pan } = notes.shift();
      band.play(name, Math.max(now + 0.003, at), note, duration, level, pan);
    }
  }
  function start() {
    if (timer !== undefined) return;
    band.open();
    scheduled = context.currentTime + 0.035;
    tick();
    timer = setInterval(tick, 68);
  }
  function stop() {
    if (timer === undefined) return;
    clearInterval(timer);
    timer = undefined;
    notes = [];
    transition = 0;
    band.stop();
  }
  return { start, stop };
}

function bind(button, slider) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  let enabled = preferences.sound && load('mapMusic') !== 'off';
  let context, score, idle;
  let leaving = false;
  const ready = () => enabled && !leaving && !document.hidden;
  const playing = () => ready() && context?.state === 'running';
  function label() {
    const active = playing();
    const action = !Audio ? '音声非対応' : active ? '停止' : '再生';
    const caption = '地図の音楽 ' + (active ? 'ON' : 'OFF') + '　' + action;
    button.title = caption;
    button.setAttribute('aria-label', caption);
    button.setAttribute('aria-pressed', String(active));
  }
  function sync() {
    if (playing()) {
      score ??= conductor(context, slider);
      score.start();
    } else score?.stop();
    label();
  }
  function resume(trusted = false) {
    if (!Audio || !ready()) return;
    clearTimeout(idle);
    try {
      if (!context || context.state === 'closed') {
        score = undefined;
        context = new Audio({ latencyHint: 'playback' });
        context.onstatechange = sync;
      }
      // Safari and policy-restricted browsers may start suspended. Resume
      // synchronously from the gesture, including after an interruption.
      if (context.state !== 'running' && trusted) {
        context.resume()?.then(sync).catch(label);
      }
      sync();
    } catch {
      label();
    }
  }
  function pause() {
    clearTimeout(idle);
    score?.stop();
    label();
    if (!context) return;
    // Leave time for the short release before suspending the graph.
    idle = setTimeout(() => {
      if (!ready() && context?.state === 'running') context.suspend().catch(() => {});
    }, 75);
  }
  label();
  if (!Audio) {
    button.disabled = true;
    return;
  }
  button.addEventListener('click', () => {
    enabled = !playing();
    save('mapMusic', enabled ? 'on' : 'off');
    if (enabled) resume(true);
    else pause();
  });
  function unlock(event) {
    if (event.isTrusted && !button.contains(event.target) && !playing()) resume(true);
  }
  for (const name of ['pointerdown', 'touchend', 'keydown', 'click']) {
    document.addEventListener(name, unlock, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? pause() : resume(true)));
  window.addEventListener('pagehide', (event) => {
    leaving = true;
    pause();
    if (!event.persisted && context) {
      clearTimeout(idle);
      context.onstatechange = null;
      context.close().catch(() => {});
      context = score = undefined;
    }
  });
  window.addEventListener('pageshow', (event) => {
    leaving = false;
    resume(event.persisted);
  });
  window.addEventListener('storage', (event) => {
    if (event.key !== 'echoes:mute' && event.key !== 'echoes:mapMusic') return;
    enabled = load('mute') !== '1' && load('mapMusic') !== 'off';
    if (enabled) resume();
    else pause();
  });
  resume();
}

if (typeof document !== 'undefined') {
  const button = document.getElementById('mapMusic');
  const slider = document.getElementById('slider');
  if (button && slider) bind(button, slider);
}
