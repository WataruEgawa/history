import { courier, squadronPlane } from './flight-models.js';
import { makeHorizon, sequence } from './flight-world.js';
import { makePlumes, makeWake, airscrews } from './flight-fx.js';
import { ring } from './billows.js';

const { min, max, sin, cos, PI, abs, exp } = Math;
const tau = PI * 2;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const dashTime = 1.78,
  burstTime = 7.4;
const waves = [3, 4, 5, 1];
const amber = 0xff8d32,
  crimson = 0xff2647,
  pearl = 0xfff3ce;

export function controls(stage = { year: 1940 }) {
  return {
    attack: stage.year < 1950 ? '機銃' : '機関砲',
    skill: '援護',
    dash: '横転',
    guide:
      'スティックかWASDで操縦し、照準を敵機の先に出る輪へ重ねて撃つ。画面のドラッグで照準を微調整。撃ち続けると銃身が過熱する。曳光弾は横転でかわす。援護で味方機を呼び、整備を伝える緑の信号弾に近づくと回復。',
  };
}

export function create({ T, renderer, scene, camera, stage, quality, reducedMotion }) {
  const light = quality === 'light' || (quality !== 'high' && (camera.aspect < 0.85 || camera.aspect > 1.94));
  const motion = reducedMotion ? 0.18 : 1;
  const random = sequence(stage.seed * 175);
  const horizon = makeHorizon(T, scene, stage, light, renderer);
  const { mesh: ship, tip } = courier(T, stage.year);
  ship.castShadow = ship.receiveShadow = !light;
  ship.position.set(0, 38, 0);
  camera.near = 0.2;
  camera.far = 1200;
  scene.add(ship);
  const escorts = [-1, 1].map((side) => {
    const ally = ship.clone();
    ally.name = 'SupportPlane';
    ally.visible = false;
    scene.add(ally);
    return { ally, side };
  });
  const fx = makePlumes(T, scene, light, horizon.tones, horizon.night);
  const screws = stage.year < 1950 ? airscrews(T, scene, 9) : null;
  const wake = makeWake(T, scene, light);
  const hum = new T.PointLight(crimson, 0, 9);
  scene.add(hum);
  const wings = [new T.Vector3(), new T.Vector3()];
  const project = new T.Vector3(),
    diff = new T.Vector3(),
    joint = new T.Vector3();
  const actors = [];
  const plane = squadronPlane(T, stage);
  for (let j = 0; j < 6; j++) {
    const boss = j === 5;
    const model = boss ? squadronPlane(T, stage, true) : j ? plane.clone() : plane;
    scene.add(model);
    model.visible = false;
    actors.push({ model, p: model.position, slot: j, boss, hp: 0, screen: new T.Vector3() });
  }
  const shots = [];
  const pool = Array.from({ length: 104 }, () => ({ p: new T.Vector3(), v: new T.Vector3() }));
  const result = {
    progress: 0,
    goal: waves.reduce((a, b) => a + b, 0),
    health: 1,
    score: 0,
    result: null,
    notice: '',
    reticle: null,
    skill: 1,
    dash: 1,
  };
  const sight = [0.5, 0.45],
    lay = [0, 0];
  const hero = ship.position;
  let previousAspect = -1;
  let vx = 0,
    vy = 0,
    roll = 0,
    side = 1,
    shield = 0,
    damage = 0,
    boost = 0;
  let distance = 0,
    time = 0,
    stageTime = 0,
    wave = 0,
    alive = 0,
    pause = 0,
    formation = 0;
  let dashCd = 0,
    skillCd = 0,
    fireCd = 0,
    burst = 0,
    streak = 0,
    chain = 0,
    lastShot = 1,
    heat = 0,
    rounds = 0,
    jammed = false;
  let drift = 0,
    burstAt = 2;
  let wasDash = false,
    wasSkill = false;
  let captionTime = 0;
  function caption(text, seconds) {
    result.notice = text;
    captionTime = seconds;
  }
  function formationAt(index) {
    stageTime = 0;
    alive = waves[index];
    formation = (stage.seed + index) % 5;
    const final = index === waves.length - 1;
    if (index === 1) caption(stage.event, 4.2);
    if (index === 2) caption('創作　雲の切れ間から敵の増援機', 1.8);
    if (final) caption('創作　金の帯をつけた隊長機が接近', 2.4);
    for (const a of actors) {
      const active = final ? a.boss : !a.boss && a.slot < alive;
      if (a.fall) crash(a);
      a.model.visible = active;
      if (!active) {
        a.hp = 0;
        continue;
      }
      a.hp = a.maxHp = a.boss ? 76 : 10 + index * 2 + (a.slot % 3);
      a.pending = 0;
      a.turnStart = Infinity;
      a.past = undefined;
      a.flash = 0;
      a.fire = a.boss ? 1.61 : 1.74 + 0.49 * a.slot + random() * 0.28;
      a.phase = stage.seed * 0.41 + 0.21 * a.slot;
      a.lane = final ? 0 : (a.slot / (alive - 1)) * 2 - 1;
    }
  }
  formationAt(0);
  function pilot(dt, input) {
    const x = clamp(input.x || 0, -1, 1),
      y = clamp(-(input.z || 0), -1, 1);
    const k = 1 - exp(-dt * 8.4);
    vx += (x - vx) * k;
    vy += (y - vy) * k;
    if (input.dash && !wasDash && dashCd <= 0) {
      dashCd = dashTime;
      roll = 0.71;
      side = x ? Math.sign(x) : hero.x > 0 ? -1 : 1;
      shield = max(shield, 0.91);
      result.sound = 'dash';
      for (let i = 0; i < 9; i++) fx.trail(hero.x + side * i * 0.4, hero.y, hero.z + 2, 0.5, 0);
    }
    if (input.skill && !wasSkill && skillCd <= 0) {
      burst = 1.02;
      skillCd = burstTime;
      shield = max(shield, 1.33);
      result.sound = 'burst';
      for (const a of actors) a.pulsed = false;
    }
    wasDash = !!input.dash;
    wasSkill = !!input.skill;
    const rate = roll ? sin((PI * roll) / 0.71) : 0;
    boost = rate * 0.96 + (burst ? 0.47 * sin((PI * burst) / 1.02) : 0);
    hero.x = clamp(hero.x + dt * (vx * 27 + side * rate * 24), -22, 22);
    hero.y = clamp(hero.y + dt * vy * 20, 23, 55);
    const turn = roll ? (reducedMotion ? 0.32 * rate : tau * ease(1 - roll / 0.71)) : 0;
    ship.rotation.set(
      vy * 0.23,
      -vx * 0.145,
      -0.53 * vx - side * turn + 0.026 * sin(time * 2.1) * motion,
      'YXZ',
    );
    ship.updateMatrixWorld();
    for (let i = 0; i < 2; i++) {
      const dir = i ? 1 : -1;
      const p = wings[i].set(tip[0] * dir, tip[1], tip[2]).applyMatrix4(ship.matrixWorld);
      fx.glow(p.x, p.y, p.z, 0.58, dir === 1 ? 0x58e08a : 0xff5847, horizon.night ? 0.9 : 0.28);
      if (stage.year < 1950) continue;
      joint.set(0.759 * dir, -0.1, 1.14).applyMatrix4(ship.matrixWorld);
      const { x, y, z } = joint;
      const c = damage > 0 ? amber : 0xff9a4e;
      fx.glow(x, y, z, 1.1 + boost, c, 0.5);
      fx.glow(x, y, z, 0.5, pearl, 0.8);
      for (let j = 1; j < 7; j++)
        fx.glow(x, y, z + j * (0.2 + boost * 0.2), 0.52 - j * 0.05, j < 3 ? 0x9fc4ff : c, 0.4 * (1 - j / 7));
    }
    hum.position.copy(hero);
    hum.position.z += 2.3;
    hum.intensity = damage ? 16 : 0;
    // Wingmen in the player's colours overtake on both sides during support.
    for (const { ally, side } of escorts) {
      ally.visible = burst > 0;
      if (!ally.visible) continue;
      const t = 1 - burst / 1.02;
      const spread = max(50, 58 * camera.aspect);
      const x = hero.x + side * (8 + spread * t ** 3);
      const y = hero.y + 3 + t * 8;
      const z = 11 - 101 * t;
      ally.position.set(x, y, z);
      ally.rotation.set(0.09, -side * t * 0.57, -side * t * 0.71, 'YXZ');
      const nose = joint.set(1.6, 0.1, -2).applyMatrix4(ally.matrixWorld);
      if (sin(time * 60 + side) > 0) {
        fx.glow(nose.x, nose.y, nose.z, 1.6, 0xffb35a, 0.9);
        fx.tracer(nose, diff.set(side * -9, -6, -120), 0.12, 0xffb35a);
      }
    }
    const travel = dt * (stage.year >= 1950 ? 56 : 42) * (1 + boost * 0.94) * (0.63 + 0.37 * motion);
    distance += travel;
    horizon(distance);
    horizon.follow(hero);
    drift = travel;
    wake(wings, travel, (boost + 0.15 * abs(vx)) * motion);
  }
  function chase() {
    if (camera.aspect !== previousAspect) {
      previousAspect = camera.aspect;
      camera.fov = max(52, (Math.atan(0.407 / max(0.24, camera.aspect)) * 360) / PI);
      camera.updateProjectionMatrix();
    }
    const narrow = clamp((1.22 - camera.aspect) * 1.32);
    const jolt = damage * motion * 0.53;
    const dolly = boost * motion;
    camera.position.set(
      hero.x * (0.72 + narrow * 0.16) + jolt * cos(time * 92),
      hero.y + 5.92 + narrow * 2.57 + 0.13 * sin(time * 2.35) * motion + jolt * sin(time * 114),
      13.32 + narrow * 4.48 + dolly * 1.68,
    );
    const pitch = -0.167 - 0.008 * narrow + (38 - hero.y) * 0.0053;
    camera.rotation.set(pitch, -hero.x * 0.0029, -vx * 0.087 * motion, 'YXZ');
    camera.updateMatrixWorld();
  }
  function release(kind, x, y, z, target) {
    if (!pool.length) return;
    const s = pool.pop();
    s.kind = kind;
    s.p.set(x, y, z);
    s.target = target;
    if (kind === 'light') {
      s.v.set(0, 0, -114);
      if (target) target.pending++;
    }
    shots.push(s);
    return s;
  }
  function volley(a) {
    const count = a.boss ? (a.hp < a.maxHp * 0.46 ? 5 : 3) : wave > 1 && a.slot === 2 ? 3 : 1;
    for (let j = 0; j < count; j++) {
      const s = release('incoming', a.p.x, a.p.y, a.p.z + 1, null);
      if (!s) break;
      const u = j - (count - 1) / 2;
      const span = a.boss ? 1.17 : 1.46;
      s.v
        .set(hero.x + u * 6.6, hero.y + u * 3.85 * sin(time * 2), 0)
        .sub(s.p)
        .multiplyScalar(1 / span);
    }
    a.fire = a.boss ? (a.hp < a.maxHp * 0.5 ? 1.24 : 1.62) : 4.48 + random() * 1.28 - wave * 0.37;
  }
  function vanish(a) {
    a.hp = 0;
    if (a.boss) result.foe = null;
    a.model.visible = true;
    fx.explode(a.p.x, a.p.y, a.p.z, a.boss ? 3.1 : 1.7);
    // The wreck keeps its speed, sheds a wing over and burns to the ground.
    a.fall = {
      t: 0,
      spin: (a.p.x > hero.x ? 1 : -1) * (1.6 + random() * 2.4),
      vx: clamp((a.p.x - (a.past?.x ?? a.p.x)) * 20, -9, 9),
      vy: 1.5,
      vz: 10 + random() * 6,
    };
    result.progress++;
    result.score += (a.boss ? 1500 : 210) + min(chain, 7) * 35;
    chain++;
    streak = 2.66;
    alive--;
    if (!alive) pause = a.boss ? 1.37 : 1.75;
    if (!a.boss && result.progress % 3 === 2) {
      const supply = release('supply', a.p.x, a.p.y, a.p.z, null);
      if (supply) {
        const rail = clamp(a.p.x * 0.51, -15, 15);
        supply.v
          .set(rail, clamp(a.p.y, 29, 50), 0)
          .sub(a.p)
          .multiplyScalar(0.41);
      }
    }
    if (a.boss || !result.sound) result.sound = a.boss ? 'burst' : 'hit';
  }
  function crash(a) {
    const { p } = a;
    a.fall = null;
    a.model.visible = false;
    fx.explode(p.x, p.y, p.z, a.boss ? 2.6 : 1.6);
  }
  function falling(dt) {
    for (const a of actors) {
      const f = a.fall;
      if (!f) continue;
      f.t += dt;
      f.vy -= dt * 15;
      a.p.x += f.vx * dt;
      a.p.y += f.vy * dt;
      a.p.z += f.vz * dt;
      a.model.rotation.x -= dt * 0.62;
      a.model.rotation.z += f.spin * dt;
      for (let j = 0; j < 2; j++) fx.trail(a.p.x, a.p.y, a.p.z - j * 0.6, a.boss ? 1.7 : 1.1, 1.5);
      if (f.t > 4 || a.p.y < horizon.floor(a.p.x, a.p.z) + 0.6) crash(a);
      else if (a.p.z > 4) {
        a.fall = null;
        a.model.visible = false;
      }
    }
  }
  // Running screws, a haze of exhaust and distant anti-aircraft fire.
  function airframe(dt) {
    if (screws) {
      screws.begin(time);
      screws.add(ship, -3.66, 1.55);
      for (const { ally } of escorts) if (ally.visible) screws.add(ally, -3.66, 1.55);
      for (const a of actors) if (a.model.visible && !a.fall) screws.add(a.model, -3.52, 1.5);
      screws.end();
    }
    burstAt -= dt;
    if (burstAt > 0 || stage.year < 1915) return;
    burstAt = 0.5 + random() * 1.5;
    const x = (random() < 0.5 ? -1 : 1) * (16 + random() * 60),
      y = 34 + random() * 34,
      z = -60 - random() * 110;
    fx.emit({ x, y, z, size: 2.4, life: 0.14, tint: 0xffc078, frame: 7, heat: 1.5, rise: 0.02 });
    for (let i = 0; i < 6; i++)
      fx.emit({
        x,
        y,
        z,
        vx: (random() - 0.5) * 7,
        vy: (random() - 0.5) * 6,
        vz: (random() - 0.5) * 7,
        size: 1.2,
        grow: 2.6,
        life: 2.6 + random() * 1.4,
        tint: 0x2a2726,
        alpha: 0.8,
        heat: 0.9,
        cool: 9,
        drag: 2.4,
        rise: 0.02,
      });
  }
  function strike(a, damage) {
    if (a.hp <= 0) return;
    a.hp -= damage;
    a.flash = 0.123;
    result.score += 10;
    if (a.hp <= 0) vanish(a);
    else if (a.boss && a.hp <= a.maxHp * 0.5 && a.turnStart === Infinity) {
      a.turnStart = stageTime;
      a.fire = 0.86;
      caption('創作　隊長機が急旋回。横転でかわせ', 2.3);
      result.sound = 'burst';
      fx.explode(a.p.x, a.p.y + 0.6, a.p.z + 1, 1);
    } else {
      fx.sparks(a.p.x + random() - 0.5, a.p.y + 0.3, a.p.z + 1.4, 1.3, 7);
      if (random() < 0.5) fx.trail(a.p.x, a.p.y, a.p.z, 0.4, 0);
      if (!result.sound) result.sound = 'hit';
    }
  }
  function target(dt, input) {
    let chosen = null,
      nearest = Infinity;
    const compact = clamp((1.25 - camera.aspect) / 0.46);
    // The guns point along the nose. Banking the aircraft carries the sight
    // across the sky; a finger or mouse can lay it off the centre line.
    if (input.aiming && !input.relative) {
      sight[0] = clamp(input.pointerX ?? 0.5);
      sight[1] = clamp(input.pointerY ?? 0.45);
    } else {
      if (input.relative) {
        lay[0] = clamp(lay[0] + (input.dx || 0) * 1.3, -0.42, 0.42);
        lay[1] = clamp(lay[1] + (input.dy || 0) * 1.3, -0.36, 0.36);
      } else for (const k of [0, 1]) lay[k] *= exp(-dt * 0.9);
      project.set(hero.x * 1.18 + vx * 7, hero.y + 1.4 + vy * 6, -46).project(camera);
      sight[0] = clamp(0.5 + project.x * 0.5 + lay[0], 0.03, 0.97);
      sight[1] = clamp(0.5 - project.y * 0.5 + lay[1], 0.12, 0.88);
    }
    const px = sight[0],
      py = sight[1];
    for (const a of actors) {
      if (!a.hp) continue;
      const { p, model, phase, lane, boss } = a;
      // Each wingman follows the lead turn with a small lag. Keep lanes
      // separated in projection, including in the five-plane formation.
      const rank = abs(lane);
      const step = stageTime * (boss ? 0.98 : 0.7 + wave * 0.07);
      const u = step + phase - rank * 0.26;
      const entry = ease((stageTime - 0.07 * a.slot) / 1.53);
      let x, y, z, bank;
      if (boss) {
        const turn = step + 0.42 * sin(step * 2) * ease((stageTime - a.turnStart) * 2);
        x = 13 * sin(turn);
        y = 4.2 * sin(2 * step);
        z = -43 - 8 * cos(1.56 * step);
        bank = 0.65 * cos(turn);
      } else {
        // V, reverse V, staggered left/right, and line abreast.
        const echelon = formation === 2 ? lane : formation === 3 ? -lane : 0;
        const depth = formation === 0 ? -rank : formation === 1 ? rank : echelon;
        x = lane * 20 + 5.2 * sin(u);
        y = 3.1 * cos(u * 1.3) + (echelon ? 4 * echelon : 2.5 * rank);
        z = -46 + 11 * depth + 4 * sin(u * 1.2);
        bank = 0.46 * cos(u);
      }
      p.set(
        (x + (1 - entry) * lane * 10) * (1 - compact * 0.26),
        38.7 + y + (1 - entry) * 6,
        z - compact * 12 - (1 - entry) * (wave ? 56 : 21),
      );
      model.rotation.set(
        (boss ? 0.18 * cos(2 * step) : -0.11 * sin(1.3 * u)) - 0.16,
        -bank * 0.82 + lane * (0.4 - entry * 0.27),
        -bank - a.flash * 0.68,
        'YXZ',
      );
      a.flash = max(0, a.flash - dt);
      a.fire -= dt;
      if (a.fire <= 0) volley(a);
      // Muzzle flashes at the nose give away the next burst; a damaged
      // engine trails sparks. The captain's strength is shown in the HUD.
      const charge = clamp(1 - a.fire / 0.86);
      const size = model.scale.x;
      if (charge && sin(time * 46) > 0)
        fx.glow(p.x, p.y, p.z + size * 3.7, 1.3 * size * (0.4 + charge), 0xffc27a, charge);
      if (a.flash) fx.glow(p.x, p.y, p.z + size * 1.5, 1.5 * size, 0xffb060, a.flash * 5);
      if (a.hp <= a.maxHp * 0.5)
        for (let j = 0; j < 2; j++)
          fx.trail(p.x, p.y + 0.2, p.z - j * 0.8, 0.6 * size, a.hp < a.maxHp * 0.3 ? 1.1 : 0.2);
      if (boss) result.foe = ['隊長機', a.hp / a.maxHp];
      if (burst && !a.pulsed && p.z > -(1.02 - burst) * 99 - 5) {
        a.pulsed = true;
        strike(a, boss ? 14 : 6);
        if (!a.hp) continue;
      }
      // Aim off for the time the rounds need to cross the gap.
      a.lead ??= new T.Vector3();
      a.past ??= p.clone();
      const flight = dt > 0 ? min(3, p.distanceTo(hero) / 114 / dt) : 0;
      a.lead.copy(p).sub(a.past).clampLength(0, 1.4).multiplyScalar(flight).add(p);
      a.past.copy(p);
      const pt = a.screen.copy(a.lead).project(camera);
      const sx = 0.5 * pt.x + 0.5,
        sy = 0.5 - 0.5 * pt.y;
      const outside = sx < 0.03 || sx > 0.97 || sy < 0.095 || sy > 0.9;
      const score = ((px - sx) * camera.aspect) ** 2 + (py - sy) ** 2 + (outside ? 2 : 0);
      if (score < nearest) {
        chosen = a;
        nearest = score;
      }
    }
    const reach = min(1, 0.62 + 0.38 * camera.aspect) * (chosen?.boss ? 0.115 : 0.085);
    const on = !!chosen && Math.sqrt(nearest) < reach;
    result.reticle = sight;
    result.draw = on ? 1 : 0.35;
    result.lead = null;
    if (chosen) {
      const { lead, screen } = chosen;
      result.lead = [0.5 + screen.x * 0.5, 0.5 - screen.y * 0.5];
      fx.glow(lead.x, lead.y, lead.z, 4.2, on ? 0xffc64a : 0xf6f3e6, on ? 1 : 0.7, ring);
    }
    // Long bursts overheat the guns, so short ones on the mark win the day.
    const firing = input.attack && !jammed;
    heat = clamp(heat + dt * (firing ? 0.38 : -0.75));
    if (heat === 1 && !jammed) {
      jammed = true;
      caption('銃身が過熱　指を離して冷ませ', 1.5);
    } else if (jammed && heat < 0.3) jammed = false;
    result.heat = jammed ? 1 : heat;
    if (firing && fireCd <= 0) {
      fireCd = 0.112;
      lastShot *= -1;
      joint.set(lastShot * 1.64, 0.23, -1.03).applyMatrix4(ship.matrixWorld);
      const shot = release('light', joint.x, joint.y, joint.z, on ? chosen : null);
      if (shot) {
        if (on) shot.v.copy(chosen.p);
        else
          shot.v
            .set(px * 2 - 1, 1 - py * 2, 0.5)
            .unproject(camera)
            .sub(camera.position)
            .normalize()
            .multiplyScalar(70)
            .add(camera.position);
        shot.v.sub(shot.p).normalize().multiplyScalar(114);
        if (!result.sound && (rounds = (rounds + 1) % 3) === 0) result.sound = 'burstfire';
      }
    }
  }
  function traces(dt) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i],
        p = s.p;
      let gone = false;
      if (s.kind === 'light') {
        const a = s.target;
        if (!a) {
          if (p.z < -110) gone = true;
        } else if (a.hp > 0) {
          diff.copy(a.p).sub(p);
          const d = diff.length();
          if (d < max(2.1, dt * 114 + 1)) {
            strike(a, 2);
            gone = true;
          } else s.v.copy(diff).multiplyScalar(114 / d);
        } else gone = true;
        p.addScaledVector(s.v, dt);
        // Tracers: a thin burning line rather than a ball of light.
        fx.tracer(p, s.v, 0.13, 0xffa94a);
      } else {
        const collectible = s.kind === 'supply';
        p.addScaledVector(s.v, dt);
        const close = p.distanceToSquared(hero);
        const color = collectible ? 0x54ffb2 : crimson;
        const r = collectible ? 4.37 : 1.8;
        if (collectible) {
          fx.glow(p.x, p.y, p.z, r * 0.8, color, 0.7);
          fx.glow(p.x, p.y, p.z, r * 0.24, pearl, 1);
          if (random() < 0.5) fx.trail(p.x, p.y + 0.3, p.z, 0.34, 0);
        } else fx.tracer(p, s.v, 0.3, 0xff6a26);
        if (collectible && close < 50) {
          result.health = min(1, result.health + 0.13);
          result.score += 90;
          skillCd = max(0, skillCd - 1.36);
          result.sound = 'pickup';
          if (!result.notice) caption('補給完了　機体と援護が回復', 1.12);
          for (let i = 0; i < 12; i++)
            fx.emit({
              x: hero.x,
              y: hero.y,
              z: hero.z,
              vx: (random() - 0.5) * 14,
              vy: random() * 8,
              vz: (random() - 0.5) * 10,
              size: 0.07,
              life: 0.7,
              tint: 0x7dffc0,
              frame: 9,
              heat: 0.4,
              cool: 0,
              tail: 0.05,
            });
          gone = true;
        }
        if (!collectible) {
          if (burst || !alive || close < 11.56) {
            gone = true;
            if (!alive || shield > 0 || burst) {
              fx.sparks(p.x, p.y, p.z, 1, 6);
              if (alive) result.score += 25;
            } else {
              shield = 0.94;
              damage = 0.33;
              chain = 0;
              result.health = max(0, result.health - 0.146);
              result.sound = 'hurt';
              fx.sparks(hero.x, hero.y, hero.z, 1.8, 16);
              fx.explode(hero.x + (random() - 0.5) * 3, hero.y + 0.3, hero.z + 0.5, 0.55);
              if (!result.health) result.result = 'lost';
            }
          }
        }
        if (p.z > 7) gone = true;
      }
      if (gone) {
        if (s.target) s.target.pending = max(0, s.target.pending - 1);
        pool.push(s);
        shots.splice(i, 1);
      }
    }
  }
  function update(dt, input = {}) {
    if (result.result) return result;
    time += dt;
    stageTime += dt;
    result.sound = undefined;
    captionTime -= dt;
    if (captionTime <= 0) result.notice = '';
    dashCd = max(0, dashCd - dt);
    skillCd = max(0, skillCd - dt);
    fireCd = max(0, fireCd - dt);
    burst = max(0, burst - dt);
    shield = max(0, shield - dt);
    roll = max(0, roll - dt);
    damage = max(0, damage - dt);
    streak -= dt;
    if (streak <= 0) chain = 0;
    if (!alive) {
      pause -= dt;
      if (pause <= 0) {
        wave++;
        if (wave === waves.length) result.result = 'clear';
        else formationAt(wave);
      }
    }
    pilot(dt, input);
    chase();
    target(dt, input);
    traces(dt);
    falling(dt);
    airframe(dt);
    fx.flush(dt, camera, drift);
    result.dash = 1 - dashCd / dashTime;
    result.skill = 1 - skillCd / burstTime;
    return result;
  }
  return { update, dispose: horizon.dispose };
}
