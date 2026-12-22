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
  f.decide = game.time + 0.33 + (Number(f.id) % 5) * 0.067;
  if (f.kind === 'soldier') f.drift = approach(game, f, f.target);
  return f.target;
}
// Look just ahead when choosing a path, rather than steering every soldier
// towards one point and leaving all spacing to the overlap correction.
function approach(game, f, target) {
  const heading = angle(f, target);
  const dx = sin(heading),
    dz = cos(heading);
  let crowd = 0;
  for (const other of game.foes) {
    if (other === f || !other.hp) continue;
    const x = other.x - f.x,
      z = other.z - f.z;
    const along = dx * x + dz * z;
    const across = dz * x - dx * z;
    if (along <= 0 || along > 3.25 || abs(across) >= 1.55) continue;
    const side = abs(across) < 0.2 ? f.flank : -Math.sign(across);
    crowd += side * (1 - abs(across) / 1.55) * (1 - along / 4);
  }
  const curve = f.role === 'runner' ? 0.69 : f.role === 'officer' ? 0.44 : 0.18 * f.variant;
  return max(-0.97, min(0.97, f.flank * curve + crowd));
}

function footwork(g, f, target, d, move, ready, dt) {
  const speed = f.speed * (g.rally ? 1.27 : 1);
  const sway = sin(g.time * (1 + 0.24 * f.variant) + f.phase);
  const waiting = !f.cool && d <= move.reach && !ready;
  let offset = ((f.drift || 0) + 0.15 * sway) * min(1, max(0, (d - move.reach) / 1.8));
  let pace = speed * min(1, max(0, (d - move.reach + 0.4) / 0.92));
  if (ready || f.attack) {
    pace = 0;
  } else if (waiting || (d < move.reach + 0.8 && f.cool > 0.18)) {
    // Leave space for the next warning after contact. Some retreat, others
    // circle or hold their position; the next approach reverses the sidestep.
    const opening = f.cool > 0.73 && (f.role === 'runner' || f.variant === 1);
    offset = opening ? PI : f.flank * (f.cycle % 2 ? -1 : 1) * (d < 1.95 ? 1.86 : 1.42);
    pace = speed * (opening ? 0.82 : f.variant === 2 && sway < 0 ? 0 : 0.5);
  }
  steer(f, target, pace, dt, g.obstacles, offset);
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
    followThrough(f, dt);
    return;
  }
  // The officer issues a visible, interruptible order. Briefly quicken the
  // formation, never shortening a warning that's already on the ground.
  if (f.role === 'officer') {
    f.order -= dt;
    if (!f.wind && f.order <= 0 && g.time >= g.command && !g.rally) {
      f.ordering = true;
      f.motion = 'cast';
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
    f.cool = boss ? (g.rage ? 0.53 : 0.88) : 1.01 + ((Number(f.id) + f.cycle) % 5) * 0.13;
    if (!small)
      g.fx('slam', f, { radius: f.zone, shape: f.shape, inner: f.inner, halfWidth: f.halfWidth, arc: f.arc });
    for (const victim of [g.hero, ...g.allies])
      if (victim.hp && threatens(f, victim)) g.hurt(victim, f, f.damage);
    if (f.shape === 'line') {
      f.rush = boss ? 6.5 : f.zone * 0.6;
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
    if (small) g.nextStrike = g.time + (g.rally ? 0.2 : 0.24);
    return;
  }
  if (small) return footwork(g, f, target, d, move, ready, dt);
  const speed = f.speed * (boss && g.rage ? 1.38 : 1);
  const offset = sin(g.time * 1.1 + f.phase) * (boss ? 0.1 : 0.32);
  const pace = ready || f.attack ? 0 : speed * min(1, max(0, (d - (boss ? 3 : move.reach - 0.3)) / 0.88));
  if (move.shape === 'ring' && d < 2.65 && f.cool > 0.15) {
    // Step back to open the ring. The player can still follow to the safe core.
    steer(f, target, speed * 0.72, dt, g.obstacles, PI);
  } else steer(f, target, pace, dt, g.obstacles, offset);
}
const companionMoves = [
  [
    { motion: 'sweep', reach: 2.6, damage: 14, duration: 0.43, cool: 1.1 },
    { motion: 'rise', reach: 2.3, damage: 20, duration: 0.4, cool: 1.04 },
    { motion: 'spin', reach: 2.85, damage: 12, duration: 0.52, cool: 1.36 },
  ],
  [
    { motion: 'rush', reach: 3.35, damage: 18, duration: 0.42, cool: 1.1 },
    { motion: 'rise', reach: 2.4, damage: 16, duration: 0.35, cool: 0.87 },
    { motion: 'sweep', reach: 2.75, damage: 16, duration: 0.49, cool: 1.32 },
  ],
];

// Damage follows the animation through its contact frame. If the target
// leaves the arc during anticipation, the action can miss.
function assist(g, a, dt) {
  const move = a.beat;
  const before = a.attack;
  a.attack = min(1, before + dt / move.duration);
  stop(a, dt);
  if (before < 0.46) {
    if (move.motion === 'rush') advance(a, a.yaw, 5.3 * dt, g.obstacles);
    if (a.attack >= 0.46) {
      const wide = move.motion === 'spin' || move.motion === 'sweep';
      for (const target of wide ? g.foes : [a.target]) {
        if (!target?.hp || range(a, target) > move.reach + 0.25) continue;
        if (move.motion !== 'spin' && cos(angle(a, target) - a.yaw) < (wide ? 0.15 : 0.62)) continue;
        g.damage(target, target === g.boss ? 6 : move.damage, a, 2, false);
      }
    }
  }
  if (a.attack >= 1) {
    a.attack = 0;
    a.beat = null;
  }
}

function assistTarget(g, a) {
  let best = Infinity,
    target = null;
  for (const f of g.foes) {
    if (!f.hp || range(f, g.hero) >= 11.5) continue;
    const d = range(a, f);
    // One companion protects the player, the other checks enemy rallies.
    const urgent = a.flank < 0 ? threatens(f, g.hero) : f.ordering;
    const score = d - (urgent ? 3 : 0);
    if (score < best) {
      best = score;
      target = f;
    }
  }
  return target;
}

export function ally(g, a, dt) {
  const p = g.hero;
  const side = a.flank;
  const home = { x: p.x + side * 2.1, z: p.z - 1.05 };
  if (!a.hp) {
    a.revive -= dt;
    if (a.revive <= 0) {
      a.dead = a.knock = a.hit = a.attack = 0;
      a.beat = a.target = null;
      a.hp = a.maxHp;
      a.x = p.x;
      a.z = p.z;
      advance(a, angle(a, home), 1.6, g.obstacles);
      g.fx('spawn', a);
    }
    return;
  }
  a.cool = max(0, a.cool - dt);
  if (a.beat) return assist(g, a, dt);
  if (!a.target?.hp || a.decide <= g.time || range(a, p) > 11) {
    a.target = assistTarget(g, a);
    a.decide = g.time + (side > 0 ? 0.46 : 0.64);
  }
  const t = a.target;
  const hazard = [...g.hazards, ...g.foes].find(
    (f) => f.wind && f.wind < 0.65 && f.kind !== 'soldier' && threatens(f, a),
  );
  if (hazard && a.cool < 0.8) {
    let offset = PI;
    if (hazard.shape === 'line') offset = hazard.yaw + (side * PI) / 2 - angle(a, hazard);
    if (hazard.shape === 'ring' && range(a, hazard) < (hazard.zone + hazard.inner) / 2) offset = 0;
    steer(a, hazard, 5.2, dt, g.obstacles, offset);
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
  const next = companionMoves[side > 0 ? 1 : 0][a.cycle % 3];
  if (d > next.reach - 0.18) {
    const pace = a.speed * min(1, (d - next.reach + 0.43) * 1.8);
    steer(a, t, pace, dt, g.obstacles, side * (d > 4 ? 0.38 : 0.13));
  } else if (a.cool > 0.35) {
    steer(a, t, 1.65, dt, g.obstacles, side * (d < 1.7 ? 2.2 : 1.35));
  } else {
    steer(a, t, 0, dt, g.obstacles);
    if (!a.cool && cos(angle(a, t) - a.yaw) > 0.8) {
      a.attack = 0.01;
      a.beat = next;
      a.motion = next.motion;
      a.attackStep = (a.cycle++ % 3) + 1;
      a.cool = next.cool;
    }
  }
}
