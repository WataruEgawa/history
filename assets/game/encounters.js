import { inherit } from './variants.js';
import { angle, range } from './navigation.js';
import { threatens } from './zones.js';
const { sin, cos, abs, hypot, min, PI } = Math;

export { threatens };
export const encounters = {
  // First wave, environmental echo, normal and enraged move sequences.
  'jp-honnoji': ['gate', '残り火', 'sector disc line', 'line sector ring disc', '紅蓮の輪'],
  'gr-marathon': ['coast', '白波', 'line sector disc', 'line ring line sector', '青銅の轟き'],
  'mx-fall': ['bridge', '沈む石畳', 'disc ring sector', 'sector line disc ring', '月蝕'],
  'tn-carthage': ['coast', '灰の渦', 'ring line disc', 'disc line sector line', '灰の奔流'],
  'fr-alesia': ['siege', '茨の芽', 'sector line ring', 'ring sector line sector', '茨の牢'],
  'gb-hastings': ['ridge', '迷い霧', 'disc sector line', 'line disc ring sector', '霧渡り'],
  'iq-mongols': ['bridge', '墨の染み', 'line disc ring', 'ring line sector disc', '墨の大河'],
  'jp-bunei': ['coast', '逆巻く潮', 'ring sector disc', 'sector line ring line', '潮返し'],
  'tr-istanbul': ['gate', '石の残響', 'sector ring line', 'disc ring line sector', '落日の鐘'],
  'in-panipat': ['road', '砂のつむじ', 'line sector ring', 'line line ring disc', '陽炎走り'],
  'pe-cajamarca': ['ridge', 'ほどける影', 'disc line sector', 'ring disc sector line', '稜線の叫び'],
  'et-adwa': ['siege', '谷のこだま', 'sector disc ring', 'sector ring sector line', '山鳴り'],
};
inherit(encounters, 'encounters');
const track = {
  'jp-honnoji': [-5, 0, 5],
  'gr-marathon': [-6, 0, 6],
  'mx-fall': [-4, 0, 4],
  'tn-carthage': [-6, -2, 2, 6],
  'fr-alesia': [-7, -3, 1, 5],
  'gb-hastings': [-5, 0, 5],
  'iq-mongols': [-5, 0, 5],
  'jp-bunei': [-7, 0, 7],
  'tr-istanbul': [-4, 0, 4],
  'in-panipat': [-6, 0, 6],
  'pe-cajamarca': [-5, 0, 5],
  'et-adwa': [-6, -3, 0, 3, 6],
};
inherit(track, 'track');
export function formation(game, i) {
  const { stage, formation } = game;
  const lanes = track[stage.id],
    lane = lanes[i % lanes.length];
  const row = Math.floor(i / lanes.length),
    sign = i % 2 ? 1 : -1;
  switch (formation) {
    case 'coast':
      return [lane + row * 0.36, 1 - row * 2.8 + lane * 0.38];
    case 'bridge':
      return [lane * 0.72, 2 - row * 2.5 - abs(lane) * 0.27];
    case 'ridge':
      return [lane + sign * row * 0.6, 2.4 - row * 2.8 - 4 * cos(lane * 0.35)];
    case 'siege':
      return [sin(i * 2.4) * 10, cos(i * 2.4) * 9 - 1.6];
    case 'road':
      return [sign * (3 + row * 1.7), lane + 1.5 * sign];
    default:
      return [lane * 0.8 + (row % 2 ? 1.1 : -1.1), 1.5 - row * 3 + abs(lane) * 0.15];
  }
}
export function reinforcement(game) {
  const i = ++game.spawnSeq;
  const { formation, hero } = game;
  const flank = i % 2 ? 1 : -1;
  const lane = (((i * 7) % 13) - 6) * 0.14;
  const a = {
    gate: PI + lane,
    bridge: i % 3 ? PI + lane * 0.45 : lane * 0.5,
    road: flank * 1.57 + lane * 0.47,
    coast: PI + 0.46 + lane,
    ridge: PI + flank * 0.83 + lane * 0.45,
    siege: i * 2.4,
  }[formation];
  let x = sin(a) * 14,
    z = cos(a) * 14;
  if (hypot(x - hero.x, z - hero.z) < 6) {
    x = -x;
    z = -z;
  }
  return [x, z];
}
const moves = {
  disc: { zone: 4.9, duration: 0.92, damage: 22 },
  line: { zone: 10.5, halfWidth: 1.88, duration: 1.02, damage: 26 },
  sector: { zone: 6.35, arc: 1.18, duration: 0.84, damage: 21 },
  ring: { zone: 8.6, inner: 2.65, duration: 1.08, damage: 28 },
};
// Troops have separate cadences, not a shared cooldown. The same patterns
// drive anticipation, the zone on the floor and the final simulation check.
const troopMoves = {
  foot: [
    { motion: 'sweep', shape: 'sector', zone: 2.95, arc: 1.24, duration: 0.79, reach: 2.35, damage: 9 },
    { motion: 'rise', shape: 'disc', zone: 2.3, duration: 0.74, reach: 1.85, damage: 8 },
    { motion: 'rush', shape: 'line', zone: 3.85, halfWidth: 0.91, duration: 0.88, reach: 3.2, damage: 9 },
  ],
  runner: [
    { motion: 'rush', shape: 'line', zone: 5.65, halfWidth: 1.06, duration: 0.84, reach: 4.85, damage: 11 },
    { motion: 'sweep', shape: 'sector', zone: 2.65, arc: 1.53, duration: 0.73, reach: 2.2, damage: 8 },
    { motion: 'rise', shape: 'disc', zone: 2.15, duration: 0.7, reach: 1.8, damage: 8 },
  ],
  officer: [
    { motion: 'sweep', shape: 'sector', zone: 3.25, arc: 1.1, duration: 0.8, reach: 2.6, damage: 11 },
    { motion: 'spin', shape: 'disc', zone: 2.9, duration: 0.98, reach: 2.15, damage: 12 },
    { motion: 'rush', shape: 'line', zone: 4.55, halfWidth: 1.25, duration: 0.93, reach: 3.8, damage: 11 },
  ],
  guard: [
    { motion: 'spin', shape: 'disc', zone: 3.8, duration: 0.94, reach: 2.8, damage: 16 },
    { motion: 'sweep', shape: 'sector', zone: 5.4, arc: 1.07, duration: 0.82, reach: 4.5, damage: 16 },
    { motion: 'rush', shape: 'line', zone: 6.9, halfWidth: 1.56, duration: 1.08, reach: 5.75, damage: 17 },
    { motion: 'rise', shape: 'sector', zone: 4.6, arc: 1.38, duration: 0.88, reach: 3.7, damage: 15 },
  ],
};
const bossMotions = { sector: 'sweep', line: 'rush', ring: 'cast', disc: 'pulse' };

export function nextMove(game, f) {
  if (f.kind !== 'boss') {
    const choices = troopMoves[f.role || f.kind] || troopMoves.foot;
    return choices[(f.cycle + f.variant) % choices.length];
  }
  const pattern = game.patterns[game.rage ? 1 : 0];
  const shape = pattern[f.cycle % pattern.length],
    spec = moves[shape];
  return {
    shape,
    motion: bossMotions[shape],
    ...spec,
    duration: spec.duration * (game.rage ? 0.82 : 1),
    reach: spec.zone * 0.82,
  };
}
export function windUp(game, f, target, move) {
  f.arc = f.inner = f.halfWidth = undefined;
  Object.assign(f, move);
  if (move.shape !== 'disc' && move.shape !== 'ring') f.yaw = angle(f, target);
  f.wind = f.duration;
  if (game.rally && f.kind === 'soldier') f.wind = f.duration = Math.max(0.68, f.duration * 0.86);
  f.cycle++;
  f.knock = f.vx = f.vz = 0;
  f.attackStep = (f.cycle % 3) + 1;
  if (f.kind !== 'soldier') {
    game.fx('danger', f, {
      shape: f.shape,
      radius: f.zone,
      duration: f.duration,
      inner: f.inner,
      arc: f.arc,
      halfWidth: f.halfWidth,
    });
  }
}
// Fictional field effects suggested by the chapter sources. They use the
// existing warning shapes and clocks. Human forces leave before the boss.
const volleys = {
  'jp-bunei': ['ember', 'rain'],
  'gb-hastings': ['rain'],
  'fr-alesia': ['stone'],
};
inherit(volleys, 'volleys');
const callouts = { ember: 'てつはう', rain: '矢の雨', stone: '投石' };

// Echoes of the landscape have no tracking after placement. Even overlapping
// warnings can only hurt the player once during their post-hit grace period.
export function field(game, dt) {
  game.hazards = game.hazards.filter((h) => {
    if (h.wind > dt) {
      h.wind -= dt;
      return true;
    }
    game.fx('shock', h, {
      volley: h.volley,
      radius: h.zone,
      shape: h.shape,
      inner: h.inner,
      halfWidth: h.halfWidth,
      arc: h.arc,
    });
    for (const a of [game.hero, ...game.allies]) if (a.hp && threatens(h, a)) game.hurt(a, h, 12);
    return false;
  });
  game.nextHazard -= dt;
  if (game.nextHazard > 0 || game.finishTime) return;
  const { hero, stage, formation } = game;
  const n = game.tide++;
  const sequence = game.phase < 2 && volleys[stage.id];
  const volley = sequence ? sequence[n % sequence.length] : null;
  const add = (x, z, zone, wait, shape = 'disc', yaw = 0) => {
    const h = {
      kind: 'echo',
      volley,
      x,
      z,
      yaw,
      zone,
      shape,
      halfWidth: 1.55,
      inner: 3.1,
      duration: wait,
      wind: wait,
    };
    game.hazards.push(h);
  };
  const dir = angle({ x: 0, z: 0 }, hero) + n * 1.7;
  switch (formation) {
    case 'coast':
      for (let i = 0; i < 3; i++) add(hero.x + (i - 1) * 4, hero.z + (i - 1) * 0.65, 2.48, 1.15 + 0.29 * i);
      break;
    case 'gate':
      add(hero.x, hero.z, 2.65, 1.45);
      add(hero.x + sin(dir) * 4, hero.z + cos(dir) * 4, 2.5, 1.92);
      break;
    case 'road':
    case 'bridge': {
      const yaw = formation === 'bridge' ? 0 : PI / 2;
      add(hero.x - 10 * sin(yaw), hero.z - 10 * cos(yaw), 20, 1.6, 'line', yaw);
      break;
    }
    case 'siege':
      add(hero.x - 4 * sin(dir), hero.z - 4 * cos(dir), 6.5, 1.65, 'ring');
      break;
    case 'ridge':
      for (const s of [-1, 0, 1]) add(hero.x + s * 3, hero.z - s * 3, 2.15, 1.6 + 0.3 * s);
      break;
  }
  if (volley) game.fx('field', hero, { name: callouts[volley] });
  else if (n === 0) game.fx('field', hero, { name: encounters[stage.id][1] });
  game.nextHazard = (game.rage ? 6.7 : 10.5) - game.level * 0.52;
}
export const HOLD_SECONDS = 9;

export function placeObjective(game) {
  const path = game.stage.points;
  if (game.task === 0) {
    for (const [x, z] of path || [
      [-4, -6],
      [4, -6],
    ])
      game.spawn('guard', x, z);
  } else if (game.task === 1) {
    const [x, z] = path?.[0] || [0, 0];
    game.runes = [{ x, z, r: path ? 3.6 : 4.9 }];
  } else {
    game.runes = (
      path || [
        [-8, -4],
        [8, -4],
        [0, 8],
      ]
    ).map(([x, z], i) => ({ x, z, r: 2.3, number: i + 1 }));
  }
}
export function objective(game, dt) {
  if (game.task === 1) {
    const circle = game.runes[0],
      path = game.stage.points;
    if (path) {
      const p = min(1.999, (game.progress / HOLD_SECONDS) * 2),
        at = Math.floor(p);
      const t = (1 - cos((p - at) * PI)) * 0.5;
      circle.x = path[at][0] * (1 - t) + path[at + 1][0] * t;
      circle.z = path[at][1] * (1 - t) + path[at + 1][1] * t;
    }
    if (range(game.hero, circle) <= circle.r) {
      const step = Math.floor((game.progress / HOLD_SECONDS) * 3);
      game.progress += dt;
      if (Math.floor((game.progress / HOLD_SECONDS) * 3) > step) game.fx('step', circle);
    }
  }
  if (game.task === 2) {
    game.runes = game.runes.filter((r) => {
      if (range(game.hero, r) > r.r) return true;
      game.progress++;
      game.power = min(100, game.power + 25);
      game.fx('step', r);
      return false;
    });
  }
  if (game.progress >= [2, HOLD_SECONDS, 3][game.task]) game.next();
}
