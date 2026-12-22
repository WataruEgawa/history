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
function strike(g, p, speed) {
  const counter = g.response > 0;
  g.attackBuffer = 0;
  g.series = counter ? 3 : g.time - g.lastStrike < 0.85 ? (g.series % 3) + 1 : 1;
  g.lastStrike = g.time;
  const full = g.series === 3;
  const reach = counter ? 5.4 : full ? 4.7 : 3.65;
  const dmg = counter ? 116 : full ? 51 : 29;
  g.interval = g.swing = (full ? 0.46 : 0.31) * (g.haste ? 0.69 : 1);
  p.attackStep = g.series;
  p.attack = 0.01;
  const target = counter && g.riposte?.hp ? g.riposte : nearest(p, g.foes);
  let distance = 0;
  if (target && range(p, target) < (counter ? 12 : 6)) {
    p.yaw = angle(p, target);
    distance = max(0, min(counter ? 5.7 : speed > 0.1 ? 0.52 : 0, range(p, target) - 2));
  }
  if (counter) {
    g.response = 0;
    p.counter = 1;
    g.counters++;
    g.invulnerable = max(g.invulnerable, 0.44);
    g.fx('counter', p, { radius: reach });
  } else g.fx('strike', p, { step: g.series, radius: reach });
  // Commit only on the active frame. Cancelling the wind-up with a roll
  // never damages someone the player did not reach.
  const delay = counter ? 0.145 : g.interval * (full ? 0.34 : 0.27);
  g.pending = { reach, dmg, full, counter, distance, delay, remaining: delay };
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
  const move = counter ? 'counter' : full ? 'finisher' : 'normal';
  strikeSeal(g, move);
  for (const f of g.foes) {
    const d = range(p, f);
    if (d < reach + f.radius && (d < 1.65 || full || cos(angle(p, f) - p.yaw) > -0.13))
      g.damage(f, dmg, p, full ? 15 : 4.6, true, move);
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
  if (input.dash) g.buffer = 0.16;
  if (input.attack) g.attackBuffer = max(g.attackBuffer, 0.16);
  if (input.burst && g.power >= 100) g.burstBuffer = 0.22;
  p.burst = max(0, p.burst - dt / 0.7);
  p.counter = max(0, p.counter - dt / 0.45);
  if (!g.swing && !g.recovery) p.attack = 0;
  else if (g.swing > 0) p.attack = 1 - g.swing / g.interval;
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
    advance(p, dir, dt * (g.swing ? 4.6 : 7.8) * speed * (g.haste ? 1.32 : 1), g.obstacles);
  }
  p.move = speed;
  impact(g, p, dt);
  if (g.finishTime) return;
  if (g.burstBuffer && g.power >= 100 && (!g.response || !g.attackBuffer) && !g.pending) {
    g.burstBuffer = g.power = g.swing = p.attack = g.response = 0;
    g.invulnerable = 1;
    g.recovery = 0.38;
    p.burst = 1;
    strikeSeal(g, 'burst');
    g.fx('burst', p, { radius: 10 });
    for (const f of g.foes) if (range(p, f) <= 10 + f.radius) g.damage(f, 155, p, 23, true, 'burst');
  } else if (g.attackBuffer && !g.swing && !g.recovery) strike(g, p, speed);
}
