import { angle, range, nearest, advance, steer, stop, turn } from './navigation.js';
import { nextMove, threatens, windUp } from './encounters.js';
const { abs, sin, cos, min, max, PI } = Math;

function followThrough(f, dt) {
  f.attack = f.attack && f.attack < 1 ? min(1, f.attack + dt * 3.6) : 0;
}
function targetFor(game, f) {
  // Commit briefly to a target so a pair passing close to each other doesn't
  // make the actor spin or change course each frame.
  if (f.target?.hp && f.decide > game.time) return f.target;
  const p = game.hero;
  const ally = f.kind === 'soldier' && Number(f.id) % 3 === 0 && nearest(f, game.allies);
  f.target = ally && range(ally, f) < range(p, f) + 2 ? ally : p;
  f.decide = game.time + 0.52;
  return f.target;
}
export function enemy(g, f, dt) {
  const boss = f.kind === 'boss',
    small = f.kind === 'soldier';
  if (f.stun > 0 || f.broken > 0) {
    f.stun = max(0, f.stun - dt);
    f.broken = max(0, f.broken - dt);
    f.attack = 0;
    stop(f, dt);
    return;
  }
  if (f.delay > 0) {
    f.delay -= dt;
    return;
  }
  if (f.rush > 0) {
    const travel = min(f.rush, dt * f.rushSpeed);
    advance(f, f.yaw, travel, g.obstacles);
    f.rush -= travel;
    f.move = 1;
    return;
  }
  // The officer issues a visible, interruptible order. Briefly quicken the
  // formation, never shortening a warning that's already on the ground.
  if (f.role === 'officer') {
    f.order -= dt;
    if (!f.wind && f.order <= 0 && g.time >= g.command && !g.rally) {
      f.ordering = true;
      f.wind = f.duration = 1.2;
      g.command = g.time + 5.25;
    }
    if (f.ordering) {
      stop(f, dt);
      f.wind = max(0, f.wind - dt);
      if (!f.wind) {
        f.order = 8;
        f.ordering = false;
        g.rally = 3.1;
        g.fx('rally', f);
      }
      return;
    }
  }
  if (f.wind > 0) {
    stop(f, dt);
    f.attack = 0.55 * (1 - f.wind / f.duration);
    if (f.wind > dt) {
      f.wind -= dt;
      return;
    }
    f.cool = boss ? (g.rage ? 0.53 : 0.88) : 1.08 + (Number(f.id) % 4) * 0.11;
    if (!small)
      g.fx('slam', f, { radius: f.zone, shape: f.shape, inner: f.inner, halfWidth: f.halfWidth, arc: f.arc });
    for (const victim of [g.hero, ...g.allies])
      if (victim.hp && threatens(f, victim)) g.hurt(victim, f, f.damage);
    if (f.shape === 'line') {
      f.rush = boss ? 6.5 : 3.3;
      f.rushSpeed = boss ? 21 : 16;
    }
    f.wind = 0;
    f.attack = 0.55;
    return;
  }
  followThrough(f, dt);
  f.cool = max(0, f.cool - dt);
  const target = targetFor(g, f),
    d = range(f, target);
  const move = nextMove(g, f);
  const ready = !f.cool && d <= move.reach && (!small || g.nextStrike <= g.time);
  const turnNeeded = abs(Math.atan2(sin(angle(f, target) - f.yaw), cos(angle(f, target) - f.yaw)));
  if (ready && (move.shape === 'disc' || move.shape === 'ring' || turnNeeded < 0.18)) {
    windUp(g, f, target, move);
    if (small) g.nextStrike = g.time + 0.19;
    return;
  }
  const strafing = small && d < 2.75 && !ready && f.cool > 0.18;
  const speed = f.speed * (boss && g.rage ? 1.38 : small && g.rally ? 1.27 : 1);
  const offset = strafing
    ? (Number(f.id) % 2 ? 1 : -1) * 1.58
    : f.role === 'runner' && d > 5
      ? (Number(f.id) % 3 ? 1 : -1) * 0.68
      : sin(g.time * 1.1 + f.phase) * (small ? 0.34 : 0.1);
  let pace = strafing ? speed * 0.49 : speed * min(1, max(0, (d - (boss ? 3 : move.reach - 0.3)) / 0.88));
  if (ready || f.attack) pace = 0;
  if (move.shape === 'ring' && d < 2.65 && f.cool > 0.15) {
    // Step back to open the ring. The player can still follow to the safe core.
    steer(f, target, speed * 0.72, dt, g.obstacles, PI);
  } else steer(f, target, pace, dt, g.obstacles, offset);
}
export function ally(g, a, dt) {
  const p = g.hero;
  const side = Number(a.id) % 2 ? 1 : -1;
  const home = { x: p.x + side * 2.1, z: p.z - 1.05 };
  if (!a.hp) {
    a.revive -= dt;
    if (a.revive <= 0) {
      a.dead = a.knock = a.hit = 0;
      a.hp = a.maxHp;
      a.x = p.x;
      a.z = p.z;
      advance(a, angle(a, home), 1.6, g.obstacles);
      g.fx('spawn', a);
    }
    return;
  }
  a.cool = max(0, a.cool - dt);
  followThrough(a, dt);
  if (a.attack) {
    stop(a, dt);
    if (a.target?.hp) turn(a, angle(a, a.target), dt);
    return;
  }
  if (!a.target?.hp || a.decide <= g.time || range(a, p) > 11) {
    a.target = nearest(
      a,
      g.foes.filter((f) => range(f, p) < 11.5),
    );
    a.decide = g.time + 0.72;
  }
  const t = a.target;
  const hazard = [...g.hazards, ...g.foes].find(
    (f) => f.wind && f.wind < 0.65 && f.kind !== 'soldier' && threatens(f, a),
  );
  if (hazard && a.cool < 0.8) {
    steer(a, hazard, 5.2, dt, g.obstacles, hazard.shape === 'line' ? (side * PI) / 2 : PI);
    return;
  }
  if (!t || range(a, p) > 12) {
    steer(
      a,
      home,
      min(6.6, max(0, range(a, home) - 0.6) * 2.5),
      dt,
      g.obstacles,
      0,
      range(a, home) > 0.85 ? home : null,
    );
    return;
  }
  const d = range(a, t);
  if (d > 2.1) steer(a, t, a.speed * min(1, (d - 1.8) * 1.8), dt, g.obstacles, side * 0.15);
  else {
    steer(a, t, 0, dt, g.obstacles);
    if (!a.cool && cos(angle(a, t) - a.yaw) > 0.8) {
      a.attack = 0.01;
      a.attackStep = (a.cycle++ % 3) + 1;
      a.cool = 1.1 + (Number(a.id) % 2) * 0.13;
      g.damage(t, t === g.boss ? 6 : 16, a, 2, false);
    }
  }
}
