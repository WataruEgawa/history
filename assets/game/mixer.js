// Synthesised material only. A single shared graph survives stage changes.
// Each voice owns (and disconnects) its source, envelope, filter and pan.
const voices = {
  pluck: [1, 0.42, 0.23, 0.07, 0.15, 0.03, 0.04],
  horn: [1, 0.67, 0.31, 0.22, 0.11, 0.055, 0.018],
  pipe: [1, 0.065, 0.145, 0.02, 0.04],
  strings: [1, 0.52, 0.26, 0.23, 0.14, 0.09, 0.055, 0.06, 0.04],
  silk: [1, 0.63, 0.58, 0.09, 0.17, 0.2, 0.14, 0.19, 0.055, 0.025, 0.018],
  reed: [1, 0.14, 0.47, 0.08, 0.26, 0.06, 0.1, 0.025, 0.06],
  bow: [1, 0.46, 0.23, 0.08, 0.15, 0.06, 0.04, 0.05, 0.02, 0.015],
  wood: [1, 0.02, 0.18, 0, 0.08, 0, 0.02],
  lute: [1, 0.47, 0.11, 0.14, 0.02, 0.055, 0.02, 0.04],
  bell: [1, 0.025, 0.19, 0.008, 0.1, 0, 0.03, 0.018, 0.012, 0.029],
};
export const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const volume = 0.68;
const cap = 72;
const reserved = 22;

export function makeMixer(ctx, quiet) {
  const active = new Map();
  const output = ctx.createGain();
  output.gain.value = quiet ? 0 : volume;
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -15;
  compressor.knee.value = 8;
  compressor.ratio.value = 9;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.145;
  output.connect(compressor).connect(ctx.destination);

  // The score can recede briefly while the combat and warning cues stay clear.
  const score = ctx.createGain();
  score.connect(output);
  // Small, darkened early reflections widen sustained notes. A third
  // reflection falls on the dotted eighth of the current score. There is
  // no feedback path, and the taps are detached together on a scene cut.
  let room;
  let duckEnd = 0;
  const taps = [];
  function clearEcho() {
    for (const node of taps) node.disconnect();
    taps.length = 0;
    room = null;
  }
  function setEcho(time, terrain) {
    clearEcho();
    const hard = ['bells', 'embers', 'river', 'highland'].includes(terrain);
    room = ctx.createBiquadFilter();
    taps.push(room);
    room.type = 'lowpass';
    room.frequency.value = hard ? 4060 : 2400;
    room.Q.value = 0.48;
    const delays = hard ? [0.026, 0.053, time] : [0.047, 0.079, time];
    for (let i = 0; i < delays.length; i++) {
      const delay = ctx.createDelay(0.6);
      delay.delayTime.value = Math.min(0.59, delays[i]);
      const gain = ctx.createGain();
      gain.gain.value = (hard ? 0.18 : 0.127) * (i === 1 ? 0.76 : 1);
      room.connect(delay).connect(gain);
      taps.push(delay, gain);
      if (i < 2 && ctx.createStereoPanner) {
        const pan = ctx.createStereoPanner();
        pan.pan.value = i ? 0.67 : -0.67;
        gain.connect(pan).connect(score);
        taps.push(pan);
      } else gain.connect(score);
    }
  }
  const waves = {};
  for (const [name, harmonics] of Object.entries(voices)) {
    const spectrum = Float32Array.of(0, ...harmonics);
    waves[name] = ctx.createPeriodicWave(new Float32Array(spectrum.length), spectrum);
  }
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const signal = noise.getChannelData(0);
  for (let i = 0; i < signal.length; i++) signal[i] = Math.random() * 2 - 1;

  function voice(source, node, at, length, level, options) {
    const { attack = 0.004, hold = 0, pan = 0, music = false, send = false } = options;
    const gain = ctx.createGain();
    const edge = at + Math.min(attack, length * 0.6);
    const sustain = edge + Math.max(0, at + length - edge) * hold;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, edge);
    if (hold) gain.gain.linearRampToValueAtTime(level * 0.79, sustain);
    gain.gain.exponentialRampToValueAtTime(level * 0.32, sustain + (at + length - sustain) * 0.324);
    gain.gain.exponentialRampToValueAtTime(0.00008, at + length);
    node.connect(gain);
    let out = gain;
    if (pan && ctx.createStereoPanner) {
      out = ctx.createStereoPanner();
      out.pan.value = pan;
      gain.connect(out);
    }
    out.connect(music ? score : output);
    if (send && room) out.connect(room);
    active.set(source, gain);
    source.onended = () => {
      source.disconnect();
      if (node !== source) node.disconnect();
      gain.disconnect();
      if (out !== gain) out.disconnect();
      active.delete(source);
    };
    if (source.buffer === noise) source.start(at, Math.random() * Math.max(0, noise.duration - length));
    else source.start(at);
    source.stop(at + length + 0.006);
  }

  // Leave room for danger and movement cues even during a boss transition.
  // Test before allocating sources so rejected voices cost no audio nodes.
  function available(options) {
    return active.size < (options.music ? cap - reserved : cap);
  }
  function tone(type, at, frequency, length, level, end = frequency, options = {}) {
    if (!available(options)) return;
    const osc = ctx.createOscillator();
    if (waves[type]) osc.setPeriodicWave(waves[type]);
    else osc.type = type;
    osc.frequency.setValueAtTime(frequency, at);
    if (frequency !== end) {
      const glide = options.glide ?? (type === 'sine' && end < frequency ? 0.22 : 0.65);
      osc.frequency.exponentialRampToValueAtTime(end, at + length * glide);
    }
    if (options.vibrato && length > 0.3) {
      // A soft vibrato develops after the breath attack, without needing
      // a second oscillator for the modulation of every sustained note.
      osc.detune.setValueAtTime(0, at + 0.126);
      const halfCycle = type === 'pipe' ? 0.093 : 0.104;
      for (let i = 1, offset = 0.126 + halfCycle; offset < length; i++, offset += halfCycle)
        osc.detune.linearRampToValueAtTime((i % 2 ? 1 : -1) * Math.min(9, i * 3), at + offset);
    }
    voice(osc, osc, at, length, level, options);
  }

  function air(at, frequency, end, length, level, options = {}) {
    if (!available(options)) return;
    const source = ctx.createBufferSource();
    source.buffer = noise;
    if (length > noise.duration) source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = options.q ?? 0.85;
    filter.frequency.setValueAtTime(frequency, at);
    filter.frequency.exponentialRampToValueAtTime(end, at + length * 0.72);
    source.connect(filter);
    voice(source, filter, at, length, level, options);
  }

  function duck(amount, duration) {
    const now = ctx.currentTime;
    if (now + duration < duckEnd) return;
    duckEnd = now + duration;
    score.gain.cancelScheduledValues(now);
    score.gain.setTargetAtTime(amount, now, 0.014);
    score.gain.setTargetAtTime(1, duckEnd, 0.115);
  }
  function silence() {
    // Clear the wet signal too. Nothing from a paused arena plays on resume.
    clearEcho();
    const now = ctx.currentTime;
    score.gain.cancelScheduledValues(now);
    score.gain.setValueAtTime(1, now);
    duckEnd = 0;
    for (const [source, gain] of active) {
      if (gain.gain.cancelAndHoldAtTime) gain.gain.cancelAndHoldAtTime(now);
      else gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, 0.004);
      source.stop(now + 0.024);
    }
    active.clear();
  }
  function mute(value) {
    output.gain.setTargetAtTime(value ? 0 : volume, ctx.currentTime, 0.006);
  }
  return { tone, air, setEcho, duck, silence, mute };
}
