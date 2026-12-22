import { courier, stormShape } from './flight-models.js';
import { makeHorizon, sequence } from './flight-world.js';
import { makePlumes, makeWake } from './flight-fx.js';

const { min, max, sin, cos, PI, abs, exp } = Math;
const tau = PI * 2;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const dashTime = 1.78,
  burstTime = 7.4;
const waves = [3, 4, 5, 1];
const amber = 0xff8d32,
  crimson = 0xff2647,
  aqua = 0x32deff,
  pearl = 0xfff3ce;

export function controls() {
  return {
    attack: '光弾',
    skill: '星嵐',
    dash: '横転',
    guide:
      'スティックかWASDで上下左右に飛行。光弾は長押しで連射、画面で敵をタッチすると優先して狙える。赤い光は横転でかわし、星嵐でまとめて消せる。緑の星を拾うと回復。',
  };
}

export function create({ T, scene, camera, stage, quality, reducedMotion }) {
  const light = quality === 'light' || (quality !== 'high' && (camera.aspect < 0.85 || camera.aspect > 1.94));
  const motion = reducedMotion ? 0.18 : 1;
  const random = sequence(stage.seed * 175);
  const horizon = makeHorizon(T, scene, stage, light);
  const { mesh: ship, tip } = courier(T, stage.year);
  ship.position.set(0, 38, 0);
  camera.near = 0.2;
  camera.far = 1200;
  scene.add(ship);
  const fx = makePlumes(T, scene, light, sequence(stage.seed + 300));
  const wake = makeWake(T, scene, light);
  const hum = new T.PointLight(aqua, 3, 8);
  scene.add(hum);
  const wings = [new T.Vector3(), new T.Vector3()];
  const project = new T.Vector3(),
    diff = new T.Vector3(),
    joint = new T.Vector3();
  const actors = [];
  const bird = stormShape(T, false);
  for (let j = 0; j < 6; j++) {
    const boss = j === 5;
    const model = boss ? stormShape(T, true) : bird.clone();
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
  const reticle = [0.5, 0.5];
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
    lastShot = 1;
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
    if (index === 2) caption('創作　雲の奥から新たな群れ', 1.8);
    if (final) caption('創作　嵐の主「天喰い」出現', 2.4);
    for (const a of actors) {
      const active = final ? a.boss : !a.boss && a.slot < alive;
      a.model.visible = active;
      if (!active) {
        a.hp = 0;
        continue;
      }
      a.hp = a.maxHp = a.boss ? 76 : 10 + index * 2 + (a.slot % 3);
      a.pending = 0;
      a.rage = false;
      a.flash = 0;
      a.fire = a.boss ? 1.61 : 1.74 + 0.49 * a.slot + random() * 0.28;
      a.phase = stage.seed * 0.41 + 0.85 * a.slot;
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
      fx.spray(hero, 18, aqua, 9);
    }
    if (input.skill && !wasSkill && skillCd <= 0) {
      burst = 1.02;
      skillCd = burstTime;
      shield = max(shield, 1.33);
      result.sound = 'burst';
      fx.spray(hero, 48, pearl);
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
      fx.glow(p.x, p.y, p.z, 0.58, dir === 1 ? 0x6bfaff : 0xff5847, 0.96, 1);
      joint.set(0.759 * dir, -0.1, 1.14).applyMatrix4(ship.matrixWorld);
      const { x, y, z } = joint;
      const c = damage > 0 ? amber : aqua;
      fx.glow(x, y, z, 2.1 + boost, c, 0.6);
      fx.glow(x, y, z, 0.64, pearl, 0.95, 1);
      for (let j = 1; j < 7; j++)
        fx.glow(x, y, z + j * (0.13 + boost * 0.11), 0.62 - j * 0.046, c, 0.34 * (1 - j / 7));
    }
    hum.position.copy(hero);
    hum.position.z += 2.3;
    hum.color.set(damage ? crimson : shield ? 0x47ffd6 : aqua);
    hum.intensity = damage ? 21 : shield ? 10 : 3;
    if (shield > 0.1) {
      const n = light ? 26 : 51;
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n;
        fx.glow(
          hero.x + cos(a) * 5.1,
          hero.y + sin(a) * 3.1,
          cos(a + time * 5) * 2.6,
          0.25,
          aqua,
          clamp(shield * 1.4) * 0.74,
        );
      }
    }
    if (burst) {
      const t = 1 - burst / 1.02;
      const n = light ? 51 : 112;
      const r = 4 + 43 * t;
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n + time;
        const w = 0.64 + sin(7 * a + time * 18) * 0.1;
        fx.glow(
          hero.x + cos(a) * r,
          hero.y + sin(a) * r * w,
          -79 * t + sin(5 * a) * 3,
          1.31 + t * 2,
          j % 4 ? aqua : pearl,
          1 - t,
          1,
        );
      }
    }
    const travel = dt * (stage.year >= 1950 ? 56 : 42) * (1 + boost * 0.94) * (0.63 + 0.37 * motion);
    distance += travel;
    horizon(distance);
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
      const s = release('storm', a.p.x, a.p.y, a.p.z + 1, null);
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
    a.model.visible = false;
    fx.spray(a.p, a.boss ? 122 : 42, amber, a.boss ? 36 : 16);
    fx.spray(a.p, a.boss ? 87 : 21, aqua, a.boss ? 20 : 9);
    result.progress++;
    result.score += (a.boss ? 1500 : 210) + min(chain, 7) * 35;
    chain++;
    streak = 2.66;
    alive--;
    if (!alive) pause = a.boss ? 1.37 : 1.75;
    if (!a.boss && result.progress % 3 === 2) {
      const orb = release('star', a.p.x, a.p.y, a.p.z, null);
      if (orb) {
        const rail = clamp(a.p.x * 0.51, -15, 15);
        orb.v
          .set(rail, clamp(a.p.y, 29, 50), 0)
          .sub(a.p)
          .multiplyScalar(0.41);
      }
    }
    if (a.boss || !result.sound) result.sound = a.boss ? 'burst' : 'hit';
  }
  function strike(a, damage) {
    if (a.hp <= 0) return;
    a.hp -= damage;
    a.flash = 0.123;
    result.score += 10;
    if (a.hp <= 0) vanish(a);
    else if (a.boss && a.hp <= a.maxHp * 0.5 && !a.rage) {
      a.rage = true;
      a.fire = 0.86;
      caption('創作　天喰いが翼を広げた。赤い光をかわせ', 2.3);
      result.sound = 'burst';
      fx.spray(a.p, 39, crimson);
    } else {
      fx.spray(a.p, 7, pearl, 6);
      if (!result.sound) result.sound = 'hit';
    }
  }
  function target(dt, input) {
    let chosen = null,
      nearest = Infinity;
    const px = input.aiming ? (input.pointerX ?? 0.5) : 0.5,
      py = input.aiming ? (input.pointerY ?? 0.45) : 0.43;
    for (const a of actors) {
      if (!a.hp) continue;
      const { p, model, phase, lane, boss } = a;
      const narrow = clamp(camera.aspect, 0.5, 1);
      const u = stageTime * (boss ? 0.98 : 0.7 + wave * 0.07);
      const edge = sin(u + phase);
      const entry = ease((stageTime - 0.09 * a.slot) / 1.66);
      let x = lane * 18 + edge * 6,
        y = 4.4 * cos(u * 1.65 + phase),
        z = -47 - abs(lane) * 18;
      if (boss) {
        const attack = a.rage ? 1.5 : 1;
        x = sin(u * attack) * 15;
        y = 4.2 * sin(2 * u);
        z = -49 - 9 * cos(1.56 * u * attack);
      } else if (formation === 1) {
        x = lane * 16 + 7 * sin(u);
        z = -61 + 19 * abs(lane);
        y = lane * 7 + edge * 3;
      } else if (formation === 2) {
        x = lane * 18 + sin(u * 1.53 + phase) * 9;
        y = lane * 6 - edge * 4;
        z = -58 + lane * 14;
      } else if (formation === 3) {
        x = lane * 14 + sin(u + phase) * 14;
        y = 7 * cos(u + phase);
        z = -56 - 12 * edge;
      } else if (formation === 4) {
        x = lane * 22 + edge * 5;
        y = 5.7 * cos(u + lane * 3.1);
        z = -49 + 11 * sin(phase + u);
      }
      p.set(
        x * (0.53 + 0.47 * narrow) + (1 - entry) * lane * 15,
        38.7 + y + (1 - entry) * 6,
        z - (1 - entry) * (wave ? 56 : 21) + 4.3 * sin(u + phase),
      );
      model.rotation.set(sin(u * 3) * 0.105, sin(u * 2 + phase) * 0.18, 0.27 * edge + 0.68 * a.flash);
      if (boss) model.scale.setScalar(2.15 + (a.rage ? 0.19 + 0.08 * edge : 0));
      for (let j = 0; j < model.children.length; j++) {
        const flap = 0.42 * sin(stageTime * (boss ? 3.63 : 6.25) + phase + 0.43 * j);
        model.children[j].rotation.z = (j % 2 ? -1 : 1) * (j < 2 ? flap : -0.63 - flap * 0.53);
      }
      a.flash = max(0, a.flash - dt);
      a.fire -= dt;
      if (a.fire <= 0) volley(a);
      const charge = clamp(1 - a.fire / 0.86);
      const size = boss ? 2 : 1;
      const tint = charge > 0.27 ? amber : crimson;
      fx.glow(p.x, p.y, p.z + size, (5.7 + charge * 3) * size, tint, 0.59);
      fx.glow(
        p.x,
        p.y,
        p.z + 1.1 * size,
        (2.21 + charge * 2) * size,
        charge > 0.27 ? pearl : crimson,
        0.96,
        1,
      );
      if (charge) fx.glow(p.x, p.y, p.z + size * 1.4, (11 - charge * 6) * size, amber, charge * 0.79, 2);
      if (a.flash) fx.glow(p.x, p.y, p.z + size * 1.3, 10 * size, pearl, a.flash * 6);
      // Small energy pips above the final creature track the remaining
      // fragments of the storm. No DOM overlays are required.
      if (boss)
        for (let j = 0; j < Math.ceil((a.hp / a.maxHp) * 13); j++) {
          fx.glow(
            p.x + (j - 6) * 1.04,
            p.y + 4.9 - 0.021 * (j - 6) ** 2,
            p.z,
            1.68,
            j < 4 ? crimson : amber,
            1,
            1,
          );
        }
      if (burst && !a.pulsed && p.z > -(1.02 - burst) * 99 - 5) {
        a.pulsed = true;
        strike(a, boss ? 14 : 6);
        if (!a.hp) continue;
      }
      const pt = a.screen.copy(p).project(camera);
      const sx = 0.5 * pt.x + 0.5,
        sy = 0.5 - 0.5 * pt.y;
      const outside = sx < 0.03 || sx > 0.97 || sy < 0.095 || sy > 0.9;
      const score =
        ((px - sx) * camera.aspect) ** 2 + (py - sy) ** 2 + (outside ? 2 : 0) + (a.hp <= a.pending ? 4 : 0);
      if (score < nearest) {
        chosen = a;
        nearest = score;
      }
    }
    result.reticle = null;
    if (chosen) {
      project.copy(chosen.screen);
      reticle[0] = clamp(0.5 + project.x * 0.5, 0.035, 0.965);
      reticle[1] = clamp(0.5 - project.y * 0.5, 0.13, 0.87);
      result.reticle = reticle;
    }
    if (input.attack && fireCd <= 0 && chosen) {
      fireCd = 0.146;
      lastShot *= -1;
      joint.set(lastShot * 1.64, 0.23, -1.03).applyMatrix4(ship.matrixWorld);
      const shot = release('light', joint.x, joint.y, joint.z, chosen);
      if (shot) shot.v.copy(chosen.p).sub(shot.p).normalize().multiplyScalar(114);
    }
  }
  function traces(dt) {
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i],
        p = s.p;
      let gone = false;
      if (s.kind === 'light') {
        const a = s.target;
        if (a.hp > 0) {
          diff.copy(a.p).sub(p);
          const d = diff.length();
          if (d < max(2.1, dt * 114 + 1)) {
            strike(a, 1);
            gone = true;
          } else s.v.copy(diff).multiplyScalar(114 / d);
        } else gone = true;
        p.addScaledVector(s.v, dt);
        fx.glow(p.x, p.y, p.z, 2.8, aqua, 0.91);
        fx.glow(p.x, p.y, p.z, 0.97, pearl, 1, 1);
        for (let j = 1; j < 6; j++) {
          diff.copy(p).addScaledVector(s.v, -0.007 * j);
          fx.glow(diff.x, diff.y, diff.z, 0.91 - j * 0.109, aqua, 0.78 - j * 0.103);
        }
      } else {
        const collectible = s.kind === 'star';
        p.addScaledVector(s.v, dt);
        const close = p.distanceToSquared(hero);
        const color = collectible ? 0x54ffb2 : crimson;
        const r = collectible ? 4.37 : 3.2;
        fx.glow(p.x, p.y, p.z, r * 1.95, color, 0.62);
        fx.glow(p.x, p.y, p.z, r, color, 1, 2);
        fx.glow(p.x, p.y, p.z, r * 0.42, pearl, 0.97, 1);
        for (let j = 1; j < 6; j++) {
          diff.copy(p).addScaledVector(s.v, -0.025 * j);
          fx.glow(diff.x, diff.y, diff.z, r * 0.48, color, 0.64 - j * 0.084);
        }
        if (collectible && close < 50) {
          result.health = min(1, result.health + 0.13);
          result.score += 90;
          skillCd = max(0, skillCd - 1.36);
          result.sound = 'pickup';
          if (!result.notice) caption('緑の星　機体と星嵐の力が回復', 1.12);
          fx.spray(hero, 16, color, 8);
          gone = true;
        }
        if (!collectible) {
          if (burst || !alive || close < 11.56) {
            gone = true;
            if (!alive || shield > 0 || burst) {
              fx.spray(p, 7, aqua, 9);
              if (alive) result.score += 25;
            } else {
              shield = 0.94;
              damage = 0.33;
              chain = 0;
              result.health = max(0, result.health - 0.146);
              result.sound = 'hurt';
              fx.spray(hero, 26, amber, 8);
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
    fx.flush(dt);
    result.dash = 1 - dashCd / dashTime;
    result.skill = 1 - skillCd / burstTime;
    return result;
  }
  return { update };
}
