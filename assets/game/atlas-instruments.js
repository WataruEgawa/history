// Synthesised instruments for the atlas. A single hall and a stereo stage
// are shared by all the performers. No samples or network requests.
const { PI, exp, sin, cos, sqrt, min, max } = Math;
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const tau = 2 * PI;
const bell = [
  [0.5, 0.24, 1.23],
  [1, 0.76, 1],
  [1.994, 0.36, 0.79],
  [2.39, 0.24, 0.51],
  [3.014, 0.17, 0.55],
  [4.18, 0.095, 0.33],
];
const drums = [
  [1, 1, 1],
  [1.49, 0.49, 0.68],
  [1.98, 0.17, 0.49],
];
const envelopes = {
  strings: [0.26, 0.77, 0.53],
  cello: [0.18, 0.81, 0.43],
  horn: [0.16, 0.71, 0.39],
  choir: [0.61, 0.81, 0.85],
  hum: [0.52, 0.79, 0.67],
  reed: [0.084, 0.73, 0.26],
  harp: [0.008, 0, 0.4],
};

// Harmonic envelopes are evaluated at their *sounding* frequency. In
// particular a choir's vowel resonances stay put as the melody rises.
function timbre(ctx, name, pitch) {
  const n = min(48, Math.floor((ctx.sampleRate * 0.45) / pitch));
  const real = new Float32Array(n + 1),
    imag = new Float32Array(n + 1);
  let power = 0;
  for (let i = 1; i <= n; i++) {
    const f = i * pitch;
    const peak = (center, width) => exp(-0.5 * ((f - center) / width) ** 2);
    let a;
    switch (name) {
      case 'choir':
        a = (0.32 + 3.2 * peak(730, 94) + 2.16 * peak(1150, 124) + peak(2790, 212)) / i ** 1.15;
        break;
      case 'hum':
        a = (0.29 + 2.7 * peak(402, 86) + 1.3 * peak(930, 114) + 0.49 * peak(2330, 210)) / i ** 1.22;
        break;
      case 'horn':
        a = ((0.39 + peak(460, 260) + 0.57 * peak(890, 290)) * exp(-f / 3900)) / i ** 0.77;
        break;
      case 'cello':
      case 'strings':
        a =
          (0.55 + 0.7 * peak(277, 100) + 0.79 * peak(530, 135) + 0.94 * peak(2450, 531)) /
          i ** (name === 'strings' ? 0.85 : 0.96);
        break;
      case 'reed':
        a = ((i % 2 ? 1 : 0.32) * (0.52 + peak(900, 410))) / i ** 1.29;
        break;
      case 'harp':
        a = sin(i * PI * 0.196) / i ** 1.17;
        break;
    }
    const phase = sin(i * i * 0.71) * 1.8;
    power += a * a;
    real[i] = a * cos(phase);
    imag[i] = a * sin(phase);
  }
  const amplitude = 0.76 / sqrt(max(0.001, power));
  for (let i = 1; i <= n; i++) {
    real[i] *= amplitude;
    imag[i] *= amplitude;
  }
  return ctx.createPeriodicWave(real, imag, { disableNormalization: true });
}

function impulse(ctx) {
  const tail = 2.8;
  const sound = ctx.createBuffer(2, Math.floor(ctx.sampleRate * tail), ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const samples = sound.getChannelData(channel);
    let low = 0;
    const first = Math.floor(ctx.sampleRate * (0.024 + channel * 0.006));
    for (let i = first; i < samples.length; i++) {
      const t = (i - first) / ctx.sampleRate;
      const noise = Math.random() * 2 - 1;
      low = 0.76 * low + 0.24 * noise;
      samples[i] = (low + 0.38 * noise * exp(-t * 2.9)) * exp(-t * 2.38) * min(1, t * 40);
    }
    // The first reflections differ between the two sides of the hall.
    for (const [delay, level] of [
      [0.029, 11],
      [0.041, -8],
      [0.063, 7],
      [0.085, -4],
    ]) {
      samples[Math.round(ctx.sampleRate * (delay + channel * 0.0047))] += level;
    }
  }
  return sound;
}

export function orchestra(ctx) {
  const waves = new Map();
  const active = new Set();
  const master = ctx.createGain();
  const dry = ctx.createGain();
  const send = ctx.createGain();
  const highPass = ctx.createBiquadFilter();
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.knee.value = 11;
  compressor.ratio.value = 3.6;
  compressor.attack.value = 0.012;
  compressor.release.value = 0.34;
  highPass.type = 'highpass';
  highPass.frequency.value = 29;
  highPass.Q.value = 0.5;
  master.gain.value = 0;
  dry.connect(highPass);
  highPass.connect(compressor).connect(master).connect(ctx.destination);
  const room = impulse(ctx);
  const wet = ctx.createGain();
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 6200;
  tone.connect(wet).connect(highPass);
  // Replacing the return on a stop prevents the preceding phrase from
  // bleeding through a quick mute, page restore or interruption.
  let hall;
  const layers = {};
  for (const [name, amount] of Object.entries({
    strings: 0.64,
    cello: 0.43,
    horn: 0.84,
    choir: 1.14,
    hum: 1.08,
    reed: 0.72,
    harp: 0.56,
    bell: 1.03,
    drum: 0.35,
    swell: 0.83,
  })) {
    const input = ctx.createGain(),
      aux = ctx.createGain();
    input.connect(dry);
    aux.gain.value = amount;
    input.connect(aux).connect(send);
    layers[name] = input;
  }
  const air = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2.2), ctx.sampleRate);
  const signal = air.getChannelData(0);
  for (let i = 0; i < signal.length; i++) signal[i] = Math.random() * 2 - 1;

  function open() {
    if (!hall) {
      hall = ctx.createConvolver();
      hall.buffer = room;
      send.connect(hall).connect(tone);
    }
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0.53, ctx.currentTime, 0.047);
  }
  function space(amount) {
    wet.gain.setTargetAtTime(amount, ctx.currentTime, 0.62);
  }
  function stop() {
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(0, now, 0.012);
    if (hall) {
      send.disconnect();
      hall.disconnect();
      hall = null;
    }
    for (const source of active) source.stop(now + 0.047);
    active.clear();
  }
  // One envelope per player, including the decay after the written note.
  function voice(name, source, filter, at, len, amp, pan, attack, hold) {
    const volume = ctx.createGain();
    const peak = at + min(attack, (name === 'swell' ? 0.89 : 0.54) * len);
    const gain = volume.gain;
    gain.setValueAtTime(0, at);
    gain.linearRampToValueAtTime(amp, peak);
    if (hold > 0) {
      const end = peak + max(0, at + len * hold - peak);
      gain.linearRampToValueAtTime(amp * 0.81, end);
      gain.exponentialRampToValueAtTime(amp * 0.31, end + (at + len - end) * 0.54);
    }
    gain.exponentialRampToValueAtTime(0.00003, at + len);
    if (filter) source.connect(filter).connect(volume);
    else source.connect(volume);
    let stereo;
    if (ctx.createStereoPanner && pan) {
      stereo = ctx.createStereoPanner();
      stereo.pan.value = max(-1, min(1, pan));
      volume.connect(stereo).connect(layers[name]);
    } else volume.connect(layers[name]);
    active.add(source);
    source.onended = () => {
      active.delete(source);
      source.disconnect();
      filter?.disconnect();
      volume.disconnect();
      stereo?.disconnect();
    };
    if (source.buffer === air) source.start(at, Math.random() * 0.34);
    else source.start(at);
    source.stop(at + len + 0.02);
  }

  function noise(name, at, len, level, pan, from, to, attack) {
    const source = ctx.createBufferSource();
    source.buffer = air;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.68;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + len * 0.88);
    voice(name, source, filter, at, len, level, pan, attack, 0);
  }
  function resonant(name, at, pitch, length, level, pan) {
    const drum = name === 'drum';
    for (const [ratio, gain, decay] of drum ? drums : bell) {
      const source = ctx.createOscillator();
      const f = pitch * ratio;
      source.frequency.setValueAtTime(drum ? f * 1.32 : f, at);
      if (drum) source.frequency.exponentialRampToValueAtTime(f, at + 0.079);
      voice(name, source, null, at, length * decay, level * gain, pan, drum ? 0.009 : 0.016, 0);
    }
    if (drum) noise(name, at, 0.245, level * 0.56, pan, 1360, 183, 0.006);
  }

  function play(name, at, midi, length, level, pan = 0) {
    // Bound the graph on low-memory mobile devices and after timer stalls.
    if (active.size > 58 || level <= 0.001) return;
    const pitch = hz(midi);
    if (name === 'swell') return noise(name, at, length, level, pan, 970, 7800, length * 0.77);
    if (name === 'bell' || name === 'drum') return resonant(name, at, pitch, length, level, pan);
    const key = name + midi;
    if (!waves.has(key)) waves.set(key, timbre(ctx, name, pitch));
    const [attack, hold, release] = envelopes[name];
    const choir = name === 'choir' || name === 'hum';
    const section = choir || name === 'strings';
    const count = section ? 3 : name === 'horn' ? 2 : 1;
    const len = length + release;
    const amp = level / sqrt(count);
    for (let j = 0; j < count; j++) {
      const offset = j - (count - 1) / 2;
      const start = at + j * (section ? 0.024 : 0.013);
      const osc = ctx.createOscillator();
      osc.setPeriodicWave(waves.get(key));
      osc.frequency.value = pitch;
      // Section members breathe independently. Begin slightly below the
      // written note and introduce vibrato after the attack.
      if (name !== 'harp') {
        const curve = new Float32Array(max(6, Math.round(len * 32)));
        const phase = Math.random() * tau;
        const rate = 4.65 + Math.random() * 0.92;
        const drift = offset * (choir ? 9 : 7);
        const depth = choir ? 8 : name === 'horn' ? 2.7 : 5.4;
        for (let i = 0; i < curve.length; i++) {
          const t = (i * len) / (curve.length - 1);
          curve[i] =
            drift +
            sin(t * 2.33 + phase) * 1.9 -
            14 * exp(-t * 18) +
            depth * min(1, t * 3.15) * sin(phase + tau * t * rate + 0.38 * sin(3.4 * t));
        }
        osc.detune.setValueCurveAtTime(curve, start, len);
      }
      const filter = ctx.createBiquadFilter();
      filter.Q.value = 0.34;
      const brightness = name === 'harp' ? 5100 : name === 'horn' ? 1740 : choir ? 3850 : 2950;
      filter.frequency.setValueAtTime(name === 'harp' ? brightness : brightness * 0.48, start);
      filter.frequency.exponentialRampToValueAtTime(brightness, start + min(len * 0.37, attack + 0.04));
      filter.frequency.exponentialRampToValueAtTime(
        name === 'harp' ? 590 : brightness * 0.58,
        start + len * 0.93,
      );
      voice(
        name,
        osc,
        filter,
        start,
        len,
        amp,
        pan + offset * (choir ? 0.32 : 0.18),
        min(length * 0.52, attack) * (1 + j * 0.067),
        hold,
      );
    }
    if (name === 'harp') noise(name, at, 0.079, level * 0.122, pan, 3600, 1130, 0.005);
  }
  return { open, stop, space, play };
}
