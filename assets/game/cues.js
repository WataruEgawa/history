import { hz } from './mixer.js';

// Small related figures share the stage's tonic. The contour, attack and
// length distinguish a reward, an incoming threat and a successful dodge.
const chimes = {
  start: [0, 7, 12],
  aerial: [16, 19, 24],
  courier: [7, 12, 7, 16],
  parcel: [12, 16],
  link: [12, 19],
  pickup: [7, 12],
  mend: [4, 7, 12],
  ward: [12, 7, 0, 7],
  haste: [0, 7, 12, 19],
  wave: [0, 3, 7, 10],
  charge: [0, 7, 12, 19, 24],
  step: [5, 7, 12],
  dispatch: [0, 7, 3],
  objective: [12, 19, 16, 19],
  clear: [0, 4, 7, 12, 16, 19, 24],
  fail: [7, 3, 0, -5],
};
const transient = { attack: 0.002 };
const send = { send: true, attack: 0.006 };

function chime(mix, cue, t, root) {
  const { tone, air } = mix;
  const pace = {
    clear: 0.109,
    fail: 0.205,
    start: 0.089,
    ward: 0.116,
    mend: 0.104,
    step: 0.054,
    dispatch: 0.105,
    objective: 0.116,
    haste: 0.035,
  };
  const gap = pace[cue] || 0.073;
  const notes = chimes[cue];
  const low = cue === 'fail' || cue === 'ward' || cue === 'dispatch';
  const timbre = low ? 'bow' : cue === 'haste' ? 'silk' : cue === 'step' ? 'pipe' : 'bell';
  for (let i = 0; i < notes.length; i++) {
    const f = hz(root + notes[i] + (low ? 12 : 24));
    const duration = gap * 4.8 + (i === notes.length - 1 ? 0.26 : 0);
    tone(timbre, t + i * gap, f, duration, cue === 'step' ? 0.12 : 0.177, f, {
      ...send,
      pan: i % 2 ? 0.18 : -0.18,
      attack: low ? 0.042 : 0.007,
    });
  }
  if (cue === 'start' || cue === 'clear') {
    tone('sine', t, 146, 0.69, 0.36, 56);
    air(t, 560, 2700, 0.37, 0.184, { attack: 0.14 });
  } else if (cue === 'mend' || cue === 'ward' || cue === 'haste') {
    air(t, cue === 'ward' ? 2500 : 450, cue === 'ward' ? 290 : 3900, 0.45, 0.185, { attack: 0.08 });
    if (cue === 'ward') tone('sine', t, hz(root + 12), 0.67, 0.163, hz(root), { attack: 0.056 });
  }
}

// Heel pitch, surface resonance and the length of the trailing scuff.
// Stone courts sound short and hard. Windblown earth and sand linger.
const footsteps = {
  embers: [224, 2040, 0.094],
  surf: [137, 3740, 0.168],
  lake: [252, 2950, 0.081],
  harbour: [186, 3560, 0.137],
  ridge: [151, 1880, 0.123],
  mist: [127, 1460, 0.126],
  river: [205, 2350, 0.102],
  squall: [181, 3100, 0.164],
  bells: [237, 2410, 0.087],
  sand: [135, 3290, 0.189],
  highland: [218, 2900, 0.112],
  plateau: [158, 2230, 0.135],
};

export function playCue(mix, cue, event, t, root, pan = 0, terrain = 'embers') {
  if (Object.hasOwn(chimes, cue)) {
    chime(mix, cue, cue === 'objective' ? t + 0.134 : t, root);
    return;
  }
  const { tone, air, duck } = mix;
  const localized = { pan, attack: 0.002 };
  const vary = 0.94 + Math.random() * 0.12;
  const base = hz(root);
  switch (cue) {
    case 'stride': {
      const [heel, grit, length] = footsteps[terrain];
      const side = { pan: (event.side || 0) * 0.104, attack: 0.002 };
      tone('wood', t, heel * vary, 0.108, 0.106, heel * 0.43, side);
      air(t, grit * vary, 740, length, 0.145, side);
      air(t + 0.035, grit * 0.73, 1610, length * 0.81, 0.076, { ...side, attack: 0.018 });
      break;
    }
    case 'arrows':
      // Bowstrings released together, then the hiss of the shafts.
      for (let i = 0; i < 4; i++)
        tone('pluck', t + i * 0.017, 150 + i * 14, 0.11, 0.13, 92, { ...transient, pan: i * 0.2 - 0.3 });
      air(t + 0.03, 3900, 1500, 0.32, 0.15, { attack: 0.05 });
      break;
    case 'bowshot':
      tone('pluck', t, 168, 0.16, 0.34, 88, transient);
      air(t, 2400, 700, 0.06, 0.26, transient);
      air(t + 0.03, 4600, 1300, 0.26, 0.2, { attack: 0.03 });
      break;
    case 'gunshot':
      air(t, 2100, 190, 0.34, 0.62, transient);
      tone('sine', t, 180, 0.24, 0.42, 44, transient);
      air(t + 0.09, 900, 240, 0.85, 0.15, { attack: 0.06 });
      break;
    case 'burstfire':
      for (let i = 0; i < 3; i++) {
        air(t + i * 0.062, 1700, 320, 0.055, 0.2, transient);
        tone('sine', t + i * 0.062, 150, 0.05, 0.13, 70, transient);
      }
      break;
    case 'cannon':
      air(t, 760, 90, 0.5, 0.52, transient);
      tone('sine', t, 118, 0.55, 0.5, 31, transient);
      air(t + 0.12, 420, 130, 1.1, 0.16, { attack: 0.09 });
      break;
    case 'draw':
      // The creak of a bow under load.
      for (let i = 0; i < 5; i++)
        tone('wood', t + i * 0.1, 210 + i * 31, 0.06, 0.05, 190 + i * 31, transient);
      break;
    case 'reload':
      air(t, 3300, 2100, 0.04, 0.2, transient);
      tone('wood', t, 640, 0.05, 0.1, 380, transient);
      air(t + 0.13, 2700, 1500, 0.05, 0.24, transient);
      tone('wood', t + 0.13, 470, 0.06, 0.12, 300, transient);
      break;
    case 'click':
      tone('wood', t, 765, 0.126, 0.137, 930);
      air(t, 1200, 440, 0.045, 0.129, transient);
      break;
    case 'skill': {
      const interval = { pulse: 3, spin: 7, rush: 12, cast: 5 }[event.motion] || 0;
      const f = hz(root + interval + 12);
      air(t, 280, 3620, 0.19, 0.27, { attack: 0.038, pan });
      tone('silk', t, f, 0.41, 0.16, f * 1.52, send);
      tone('bell', t + 0.1, f * 2, 0.5, 0.17, f * 2, send);
      tone('sine', t + (event.delay || 0.18), 170, 0.28, 0.31, 48, localized);
      break;
    }
    case 'strike': {
      // Place the two sides of the passing rush either side of contact,
      // using simulation time so a quickened attack has a shorter breath.
      const finish = event.step === 3;
      const direction = event.step === 2 ? 0.32 : -0.32;
      const beat = Math.min(0.58, event.duration || (finish ? 0.43 : 0.31));
      const contact = beat * (finish ? 0.34 : 0.27);
      const length = beat * (finish ? 0.74 : 0.6);
      const rise = event.motion === 'rise';
      const pitch = event.motion === 'pulse' ? 0.54 : event.motion === 'rush' ? 1.27 : 1;
      air(t, 540 * pitch, 4500 * vary * pitch, length, 0.298, { attack: contact * 0.49, pan: direction });
      air(t + contact * 0.61, rise ? 940 : 2890, rise ? 3960 : 390, length * 0.86, 0.265, {
        attack: contact * 0.36,
        pan: -direction,
      });
      tone('sine', t, (finish ? 211 : 331) * vary, length, finish ? 0.251 : 0.154, 77, {
        attack: contact * 0.42,
      });
      if (finish) tone('bell', t + contact * 0.8, base * 8, 0.28, 0.068, base * 10, send);
      break;
    }
    case 'hit': {
      const assist = event.byPlayer === false;
      const heavy = event.move === 'finisher' || event.move === 'counter' || event.value >= 50;
      const hard = event.kind === 'boss' || event.kind === 'guard';
      const weight = assist ? 0.45 : heavy ? 1 : 0.83;
      if (heavy && !assist) duck(0.63, 0.118);
      // A short crack and a deeper body arrive first. A resonant tail
      // separates the larger figures from the lighter footsoldiers.
      tone(
        'sine',
        t,
        (heavy ? 186 : 244) * vary,
        heavy ? 0.33 : 0.218,
        0.45 * weight,
        heavy ? 42 : 59,
        transient,
      );
      tone('wood', t + 0.005, (hard ? 508 : 323) * vary, 0.101, 0.251 * weight, hard ? 181 : 132, localized);
      air(t, (hard ? 4600 : 3470) * vary, 426, heavy ? 0.178 : 0.135, 0.349 * weight, localized);
      if (!assist) {
        const f = base * (hard ? 13.81 : 10.97) * vary;
        tone('bell', t + 0.009, f, hard ? 0.269 : 0.159, 0.091 * weight, f * 0.82, {
          ...localized,
          send: hard,
        });
        if (heavy) air(t + 0.042, 680, 178, 0.248, 0.178, { pan, attack: 0.012, send: true });
      }
      break;
    }
    case 'dash': {
      const [heel, grit, span] = footsteps[terrain];
      air(t, 5120, 390, 0.326, 0.45, { attack: 0.021 });
      air(t + 0.066, 320, 2000, 0.195, 0.222, { attack: 0.08 });
      tone('sine', t, 156, 0.256, 0.187, 347, { attack: 0.035 });
      tone('wood', t + 0.259, heel * 0.8 * vary, 0.132, 0.149, 68);
      air(t + 0.243, grit, 530, span * 1.46, 0.143, { attack: 0.039 });
      break;
    }
    case 'evade':
      air(t, 400, 3000, 0.191, 0.312, { attack: 0.019 });
      tone('pipe', t, base * 1.6, 0.312, 0.128, base * 4);
      break;
    case 'perfect':
      // Pull the score away for an instant. A descending glass tone
      // followed by a quiet reversed breath marks the counter window.
      duck(0.17, 0.41);
      tone('sine', t, 241, 0.438, 0.339, 46);
      air(t, 2460, 226, 0.454, 0.286, { attack: 0.027 });
      air(t + 0.07, 380, 3670, 0.371, 0.236, { attack: 0.198 });
      tone('bell', t, base * 11.99, 0.809, 0.16, base * 8, send);
      tone('sine', t + 0.034, base * 8.04, 0.708, 0.124, base * 6.01, { ...send, pan: -0.29 });
      tone('bell', t + 0.284, base * 6, 0.35, 0.126, base * 6, send);
      break;
    case 'counter':
      duck(0.46, 0.214);
      tone('sine', t, 231, 0.426, 0.431, 45, transient);
      tone('horn', t + 0.025, base * 2.14, 0.254, 0.206, base);
      air(t, 3300, 220, 0.263, 0.363, transient);
      tone('bell', t + 0.02, base * 6, 0.537, 0.136, base * 12, send);
      break;
    case 'hurt':
      if (event.ward) {
        tone('wood', t, 255, 0.221, 0.186, 86);
        tone('bell', t, base * 7, 0.33, 0.166, base * 6, send);
        air(t, 2350, 600, 0.22, 0.169);
        break;
      }
      duck(0.58, 0.126);
      tone('strings', t, 188, 0.328, 0.245, 48);
      tone('sine', t, 153, 0.277, 0.28, 54);
      air(t, 1450, 210, 0.343, 0.345);
      break;
    case 'field':
      air(t, 360, 2000, 0.722, 0.207, { attack: 0.167, send: true });
      tone('bow', t, base * 2, 0.818, 0.146, base * 1.5, { attack: 0.074 });
      tone('wood', t + 0.071, base * 6, 0.296, 0.162, base * 3, send);
      break;
    case 'danger': {
      // The short two-note signal stays recognisable even if the charge
      // is interrupted. The ground cue follows the actual remaining time.
      duck(0.51, 0.262);
      const span = Math.min(0.51, Math.max(0.22, (event.duration || 0.81) * 0.55));
      const toneEnd = event.shape === 'line' ? 553 : event.shape === 'ring' ? 422 : 495;
      air(t, 210, 2720, span, 0.336, { attack: span * 0.45, pan });
      tone('horn', t, 154, span, 0.183, 267, { attack: 0.041, hold: 0.31 });
      tone('wood', t, 318, 0.159, 0.211, 244, localized);
      tone('reed', t + span * 0.335, 330, span * 0.69, 0.13, toneEnd, { attack: 0.027, pan });
      break;
    }
    case 'slam':
    case 'shock': {
      const shock = cue === 'shock';
      duck(0.55, 0.174);
      tone('sine', t, 153 * vary, 0.56, 0.428, 39, transient);
      tone('horn', t + 0.013, shock ? 203 : 156, 0.382, 0.181, 54);
      air(t, 2300, 180, 0.426, 0.436, localized);
      air(t + 0.071, 275, 1240, 0.346, 0.19, { attack: 0.046, pan: pan * 0.62 });
      if (shock) tone('wood', t + 0.12, 173, 0.184, 0.231, 72, localized);
      break;
    }
    case 'burst':
      duck(0.29, 0.452);
      air(t, 260, 5290, 0.305, 0.53, { attack: 0.06 });
      air(t + 0.073, 3740, 195, 0.852, 0.441);
      tone('sine', t + 0.053, 182, 0.846, 0.535, 37);
      for (const note of [0, 7, 12]) {
        const f = hz(root + note + 12);
        tone('pipe', t + 0.055, f, 0.73, 0.145, f * 2, { attack: 0.063, send: true });
      }
      break;
    case 'boss':
    case 'rage': {
      const fury = cue === 'rage';
      duck(0.48, 0.323);
      air(t, 281, 2400, 0.925, 0.332, { attack: 0.229 });
      tone('sine', t + 0.05, 113, 0.69, 0.316, 42);
      for (const offset of [0, 7, 12]) {
        const f = hz(root + offset);
        tone('horn', t, f * (fury ? 0.79 : 1.24), 1.41, 0.199, f, { attack: 0.138, hold: 0.22 });
      }
      if (fury) tone('reed', t + 0.057, base * 3, 0.602, 0.127, base * 4, { attack: 0.179 });
      break;
    }
    case 'break':
      duck(0.278, 0.42);
      tone('sine', t, 208, 0.485, 0.436, 41, transient);
      air(t, 4210, 525, 0.338, 0.426, localized);
      for (let i = 0; i < 4; i++) {
        const f = base * (10 - i * 1.48);
        tone('bell', t + i * 0.052, f, 0.486, 0.129, f * 0.94, {
          ...send,
          pan: pan * 0.65 + (i - 1.5) * 0.24,
        });
      }
      break;
    case 'spawn':
    case 'vanish': {
      if (event.kind === 'boss') {
        air(t, 230, 1190, 0.417, 0.114, { attack: 0.099, pan });
        break;
      }
      const [heel, grit, length] = footsteps[terrain];
      const fall = cue === 'vanish';
      const weight = event.kind === 'guard' ? 1.34 : 1;
      // Cloth moves first. Two approaching footfalls, or one softer landing
      // as the character reaches the ground, carry the local surface sound.
      air(t, 1550, 360, 0.278, 0.146, { attack: 0.057, pan });
      if (fall) {
        tone('wood', t + 0.141, 172 * vary, 0.218, 0.164 * weight, 64, localized);
        air(t + 0.149, grit * 0.76, 540, length * 1.43, 0.231 * weight, localized);
        air(t + 0.018, 570 * vary, 357, 0.176, 0.23, { attack: 0.031, pan, q: 3.2 });
      } else {
        for (const delay of [0, 0.187]) {
          tone('wood', t + delay, heel * vary, 0.123, 0.103 * weight, heel * 0.42, localized);
          air(t + delay, grit, 635, length, 0.141 * weight, localized);
        }
      }
      break;
    }
  }
}
