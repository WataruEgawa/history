export { skillFor } from './arts.js';
import { strikeSeal } from './missions.js';
import { advance, angle, escape, nearest, range } from './navigation.js';
import { threatens } from './encounters.js';
const { min, max, sin, cos, hypot, atan2, PI } = Math;
export const ITEMS = {
  mend: { name: '命の雫', key: '1', effect: '体力を50回復', color: '#79ffc1', duration: 0 },
  ward: { name: '守り石', key: '2', effect: '6秒間、被害を75%軽減', color: '#8bddff', duration: 6 },
  haste: { name: '風の羽', key: '3', effect: '8秒間、移動と連撃を加速', color: '#ffd486', duration: 8 },
};
export const ROLL = 0.34;
export const REFLEX = 0.22;
export const DASH_COOL = 0.86;
const timers = [
  'cool',
  'invulnerable',
  'swing',
  'recovery',
  'response',
  'emergency',
  'buffer',
  'ward',
  'haste',
  'itemCool',
  'attackBuffer',
  'burstBuffer',
  'skillBuffer',
  'skillCool',
  'linkWindow',
];
export function item(game, key) {
  const def = ITEMS[key],
    p = game.hero;
  if (!def || game.itemCool || !game.bag[key] || game[key] > 0 || (key === 'mend' && p.hp >= p.maxHp))
    return false;
  game.bag[key]--;
  game.used++;
  game.itemCool = 0.42;
  if (key === 'mend') p.hp = min(p.maxHp, p.hp + 50);
  else game[key] = def.duration;
  game.fx(key, p);
  return true;
}
export function collect(game, dt) {
  const p = game.hero;
  game.loot = game.loot.filter((o) => {
    o.ttl -= dt;
    const d = range(p, o);
    const needed = o.item ? game.bag[o.item] < 3 : p.hp < p.maxHp;
    if (d < 4 && needed) advance(o, angle(o, p), dt * 9, []);
    if (d < 1.65 && needed) {
      if (o.item) game.bag[o.item]++;
      else p.hp = min(p.maxHp, p.hp + 18);
      game.fx('pickup', p, { item: o.item });
      return false;
    }
    return o.ttl > 0;
  });
}
function dodge(g, p, speed, dir) {
  const urgent = g.emergency > 0;
  const threat = [...g.foes, ...g.hazards]
    .filter((f) => f.wind > 0 && f.wind <= REFLEX && threatens(f, p))
    .sort((a, b) => a.wind - b.wind)[0];
  g.buffer = g.emergency = g.swing = g.recovery = p.attack = p.counter = p.knock = p.burst = 0;
  g.pending = null;
  p.skill = g.linkWindow = 0;
  if (p.flight) p.flight.time = max(p.flight.time, p.flight.duration - p.flight.time);
  g.dashTime = ROLL;
  g.cool = DASH_COOL;
  g.invulnerable = max(0.37, g.invulnerable);
  p.dashYaw = escape(g, speed > 0.1 ? dir : p.yaw, speed > 0.1);
  p.yaw = p.dashYaw;
  g.fx('dash', p);
  if (urgent) g.fx('evade', p);
  if (threat) {
    g.power = min(100, g.power + 28);
    g.perfects++;
    g.response = 1.46;
    g.riposte = threat.hp ? threat : null;
    g.fx('perfect', p);
  }
}
// Reserve the link when the action begins, then award it once on contact.
// A miss or cancelled wind-up cannot open a new window or grant power.
function reserve(g) {
  const from = g.linkWindow ? g.linkFrom : null;
  g.linkWindow = 0;
  return from;
}
function gain(g, amount) {
  const before = g.power;
  g.power = min(100, before + amount);
  if (before < 100 && g.power === 100) g.fx('charge', g.hero);
  return g.power - before;
}
function connect(g, from, to) {
  if (from && from !== to) {
    const bonus = to === 'burst' ? 0 : gain(g, 8);
    g.links++;
    g.fx('link', g.hero, { from, to, bonus });
  }
  g.linkFrom = to;
  g.linkWindow = to === 'burst' ? 0 : 0.42;
}
function strike(g, p, speed) {
  const linked = reserve(g) === 'skill';
  const counter = g.response > 0;
  g.attackBuffer = p.burst = p.counter = 0;
  g.series = counter || linked ? 3 : g.time - g.lastStrike < 0.85 ? (g.series % 3) + 1 : 1;
  g.lastStrike = g.time;
  const full = g.series === 3;
  const beat = g.skill.chain[g.series - 1];
  const reach = counter ? 5.4 : beat.reach;
  const dmg = counter ? 116 : beat.damage;
  g.interval = g.swing = (counter ? 0.46 : beat.duration) * (g.haste ? 0.69 : 1);
  p.motion = counter ? 'spin' : beat.motion;
  p.attackStep = g.series;
  p.attack = 0.01;
  const target = counter && g.riposte?.hp ? g.riposte : nearest(p, g.foes);
  let distance = 0;
  if (target && range(p, target) < (counter ? 12 : 6)) {
    p.yaw = angle(p, target);
    distance = max(0, min(counter ? 5.7 : speed > 0.1 ? beat.travel : 0, range(p, target) - 2));
  }
  if (counter) {
    g.response = 0;
    p.counter = 1;
    g.counters++;
    g.invulnerable = max(g.invulnerable, 0.44);
    g.fx('counter', p, { radius: reach });
  } else
    g.fx('strike', p, {
      step: g.series,
      motion: p.motion,
      radius: reach,
      duration: g.interval,
      arc: beat.arc ?? PI,
    });
  // Commit only on the active frame. Cancelling the wind-up with a roll
  // never damages someone the player did not reach.
  const delay = counter ? 0.145 : g.interval * (full ? 0.34 : 0.27);
  g.pending = {
    from: linked ? 'skill' : null,
    reach,
    dmg,
    full,
    counter,
    distance,
    delay,
    remaining: delay,
    facing: cos(beat.arc ?? PI),
  };
}
// Special moves have a readable cast and an active frame like ordinary
// attacks. An evade can interrupt either the cast or a delayed second pulse.
function cast(g, p, moving, dir) {
  const { name, motion, radius, cooldown, seek, travel = 0, echo } = g.skill;
  let distance = travel;
  if (travel) {
    const target = seek && nearest(p, g.foes);
    if (target && range(p, target) <= radius + travel) {
      p.yaw = angle(p, target);
      distance = min(travel, max(0, range(p, target) - 1.7));
    } else if (moving) p.yaw = dir;
  }
  g.skillCool = cooldown;
  g.skillBuffer = g.swing = g.series = p.attack = p.counter = p.burst = p.knock = 0;
  g.recovery = 0.6;
  g.invulnerable = max(g.invulnerable, travel ? 0.4 : 0.22);
  p.skill = 1;
  p.motion = motion;
  const delay = echo ? 0.14 : travel ? 0.24 : 0.18;
  g.pending = { from: reserve(g), skill: true, distance, delay, remaining: delay };
  g.fx('skill', p, { name, motion, radius, duration: 0.6, delay, distance });
}

// Linking a hit into a special creates a short arc. A follow-up during
// that arc drops straight into the third beat and earns extra momentum.
export function land(a, dt) {
  if (!a.flight) return;
  const flight = a.flight;
  flight.time += dt;
  const t = min(1, flight.time / flight.duration);
  a.y = flight.height * 4 * t * (1 - t);
  if (t === 1) a.flight = null;
}
function launch(a, height) {
  a.flight = { height, time: 0, duration: 0.62 };
  if (a.kind === 'soldier') a.stun = max(a.stun, 0.62);
}
function pulse(g, origin, repeat, linked = false) {
  const skill = g.skill;
  const { name, radius, motion, damage, force = 9 } = skill;
  if (repeat) g.fx('skill', origin, { name, motion, radius, repeat, duration: 0.36, delay: 0 });
  for (const f of g.foes) {
    if (!f.hp) continue;
    const d = range(origin, f);
    if (d > radius + f.radius) continue;
    g.damage(f, damage, origin, force, true, 'skill');
    if (f.kind === 'soldier' && f.hp) {
      if (skill.pull) {
        // A bounded inward impulse stops at a small clear space around the hero.
        f.dir += PI;
        f.knock = min(21, Math.sqrt(90 * max(0, d - 1.6)));
      }
      if (skill.stun) f.stun = skill.stun;
      if (linked) {
        launch(f, 1.38);
        f.knock = min(f.knock, 7);
      }
    }
  }
}

function skillImpact(g, p, repeat, linked) {
  const s = g.skill;
  if (!repeat) {
    if (s.ward) g.ward = max(g.ward, s.ward);
    if (s.haste) g.haste = max(g.haste, s.haste);
    if (s.resetRoll) g.cool = 0;
    if (s.silence) {
      g.rally = 0;
      for (const f of g.foes)
        if (f.ordering) {
          f.ordering = false;
          f.wind = 0;
          f.order = 3;
        }
    }
    if (s.power) gain(g, s.power);
    if (s.recall) for (const a of g.allies) if (!a.hp) a.revive = 0;
    if (s.heal) for (const a of [p, ...g.allies]) if (a.hp) a.hp = min(a.maxHp, a.hp + s.heal);
    strikeSeal(g, 'finisher');
  }
  pulse(g, p, repeat, linked);
  if (s.chorus) for (const a of g.allies) if (a.hp) pulse(g, a, true);
  if (s.echo && !repeat) {
    g.pending = { skill: true, repeat: true, distance: 0, delay: 0.24, remaining: 0.24 };
  }
}

function impact(g, p, dt) {
  const hit = g.pending;
  if (!hit) return;
  const { reach, dmg, counter, full } = hit;
  const distance = (hit.distance * min(hit.remaining, dt)) / hit.delay;
  for (let step = 0; step < distance; step += 0.32)
    advance(p, p.yaw, min(0.32, distance - step), g.obstacles);
  hit.remaining -= dt;
  if (hit.remaining > 0) return;
  g.pending = null;
  const before = g.combo;
  if (hit.skill) {
    skillImpact(g, p, !!hit.repeat, !!hit.from);
    if (g.combo > before) {
      if (hit.from) launch(p, 0.94);
      connect(g, hit.from, 'skill');
    } else if (g.pending) g.pending.from = hit.from;
    return;
  }
  const move = counter ? 'counter' : full ? 'finisher' : 'normal';
  strikeSeal(g, move);
  for (const f of g.foes) {
    const d = range(p, f);
    if (d < reach + f.radius && (d < 1.65 || full || cos(angle(p, f) - p.yaw) > hit.facing))
      g.damage(f, dmg, p, full ? 15 : 4.6, true, move);
  }
  if (g.combo > before) {
    connect(g, hit.from, move);
    if (hit.from === 'skill' && p.y > 0.18) {
      g.aerials++;
      g.fx('aerial', p, { bonus: gain(g, 12) });
    }
  }
}
export function action(g, input, dt) {
  const p = g.hero;
  const x = input.x || 0,
    z = input.z || 0;
  const speed = min(1, hypot(x, z)),
    dir = atan2(x, z);
  for (const key of timers) g[key] = max(0, g[key] - dt);
  if (input.item) item(g, input.item);
  if (input.skill && g.skillCool < 0.16) {
    // Never drop a single skill tap during the longer third beat, even
    // if the target moves away and there is no opportunity for a link.
    g.skillBuffer = max(0.24, g.dashTime + 0.1, g.swing + 0.06, g.recovery + 0.06);
  }
  p.skill = max(0, p.skill - dt / 0.6);
  if (input.dash) g.buffer = 0.16;
  if (input.attack) g.attackBuffer = max(g.attackBuffer, 0.16);
  if (input.burst && g.power >= 100) g.burstBuffer = 0.22;
  p.burst = max(0, p.burst - dt / 0.7);
  p.counter = max(0, p.counter - dt / 0.45);
  if (!g.swing && !g.recovery) p.attack = 0;
  else if (g.swing > 0) p.attack = 1 - g.swing / g.interval;
  // Accept a tap during casting. The action still waits for the last pulse.
  if (p.skill && input.attack) g.attackBuffer = max(g.attackBuffer, g.recovery - 0.09);
  if (p.skill && input.burst && g.power >= 100) g.burstBuffer = max(g.burstBuffer, g.recovery - 0.09);
  if (g.buffer && !g.dashTime && (!g.cool || g.emergency)) dodge(g, p, speed, dir);
  // Queue even a single tap during the slow-motion part of the roll.
  if (g.response && input.attack) g.attackBuffer = max(g.attackBuffer, g.dashTime + 0.12);
  p.dash = g.dashTime > 0;
  if (p.dash) {
    const t = 1 - g.dashTime / ROLL;
    g.dashTime = max(0, g.dashTime - dt);
    p.roll = 1 - g.dashTime / ROLL;
    // An integrated ease-out is frame-rate independent. Roll direction locks
    // on takeoff; a buffered attack executes on landing.
    const ease = (v) => 0.24 * v + 0.76 * sin(v * PI * 0.5);
    advance(p, p.dashYaw, 4.8 * (ease(p.roll) - ease(t)), g.obstacles);
    p.move = 0;
    return;
  }
  p.roll = 0;
  if (speed > 0.1) {
    if (!g.pending && (!g.swing || g.swing < 0.13)) p.yaw = dir;
    advance(p, dir, dt * (g.swing || p.skill ? 4.6 : 7.8) * speed * (g.haste ? 1.32 : 1), g.obstacles);
  }
  p.move = speed;
  impact(g, p, dt);
  if (g.finishTime) return;
  if (p.skill) {
    if (!g.linkWindow || g.pending || g.recovery > 0.28 || !(g.attackBuffer || g.burstBuffer)) return;
    p.skill = g.recovery = 0;
  }
  if (
    g.skillBuffer &&
    !g.skillCool &&
    (!g.swing || g.linkWindow) &&
    !g.recovery &&
    !g.pending &&
    !(g.response && g.attackBuffer)
  ) {
    cast(g, p, speed > 0.1, dir);
  } else if (g.burstBuffer && g.power >= 100 && (!g.response || !g.attackBuffer) && !g.pending) {
    const from = reserve(g);
    const before = g.combo;
    g.burstBuffer = g.power = g.swing = p.attack = p.counter = g.response = 0;
    g.invulnerable = 1;
    g.recovery = 0.38;
    p.burst = 1;
    p.motion = 'pulse';
    strikeSeal(g, 'burst');
    g.fx('burst', p, { radius: 10 });
    for (const f of g.foes) if (range(p, f) <= 10 + f.radius) g.damage(f, 155, p, 23, true, 'burst');
    if (g.combo > before) connect(g, from, 'burst');
  } else if (g.attackBuffer && !g.swing && !g.recovery) strike(g, p, speed);
}
