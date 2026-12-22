// A sailing course is a ribbon along distance s (world -Z). The atlas
// supplies irregular centre and bank knots. The last rejoins the first so
// missing a beacon costs time but never makes an objective unreachable.
const { min, max, sin, cos, hypot, abs } = Math;
export const spacing = 87;
export function lane(stage, s) {
  const path = stage.course;
  const period = path.length - 1;
  const u = s / spacing;
  const whole = Math.floor(u),
    i = ((whole % period) + period) % period;
  const phase = u - whole,
    t = phase * phase * (3 - 2 * phase);
  const a = path[i],
    b = path[i + 1];
  return { x: a[0] + t * (b[0] - a[0]), w: a[1] + t * (b[1] - a[1]) };
}
const clamp = (x, a, b) => min(b, max(a, x));
const recharge = 8,
  recover = 2.7;
const life = { spray: 0.82, flare: 0.7, crest: 1.21, impact: 0.92, light: 1.04, boost: 0.71 };

export function voyage(stage) {
  const { mission, goal } = stage;
  const hunt = mission === 'pursuit',
    ward = mission === 'ward',
    race = mission === 'gates';
  const seed = stage.lon * 0.43 + stage.lat * 0.097;
  const trackSpeed = stage.hull === 'liner' ? 15 : stage.hull === 'steamer' ? 14 : 12;
  const v = {
    time: 0,
    s: 0,
    x: 0,
    vx: 0,
    speed: trackSpeed,
    health: 1,
    score: 0,
    progress: 0,
    goal,
    dash: 1,
    skill: 1,
    phase: 0,
    streak: 0,
    boost: 0,
    shield: 0,
    hit: 0,
    glint: 0,
    result: null,
    things: [],
    pulses: [],
    flashes: [],
    curses: [],
    notice: '',
    sound: null,
    target: null,
  };
  let lastDash = false,
    lastSkill = false,
    delay = 0,
    guard = 0,
    hold = 0,
    noticeTime = 0;
  let next = 34,
    wave = 0,
    shoal = 76;
  function announce(label, duration, priority = false) {
    if (!priority && hold > 0) return;
    v.notice = label;
    noticeTime = duration;
    if (priority) hold = duration;
  }
  function effect(type, x, s, size) {
    v.flashes.push({ type, x, s, size, age: 0, duration: life[type] });
  }
  function spawn(type, s, offset, elite = false) {
    const { x, w } = lane(stage, s);
    const spot = x + clamp(offset, -w + 5, w - 5);
    const enemy = type === 'shade';
    const o = {
      type,
      x: spot,
      s,
      origin: spot,
      elite,
      seed: seed + s * 0.284,
      hp: enemy ? (elite ? 6 : 3) : type === 'vortex' ? 2 : 1,
      speed: enemy ? (hunt ? 3.15 : 1.48) : 0,
      flash: 0,
      fired: false,
    };
    v.things.push(o);
    return o;
  }
  function section() {
    const i = wave++;
    const sign = sin(seed + i * 2.089) > 0 ? 1 : -1;
    const offset = i === 0 ? 0 : sign * (5.8 + abs(sin(seed + i * 2.089)) * (race ? 4.8 : 3.7));
    if (hunt) {
      spawn('shade', next, offset);
      if (i % 3 === 2) spawn('shade', next + 8, offset < 0 ? 8 : -8);
    } else {
      spawn(ward ? 'vortex' : race ? 'gate' : 'lamp', next, offset);
      if (i % 2 === 0 || v.phase) spawn('shade', next + 24, offset < 0 ? 7 : -7);
    }
    next += (hunt ? 48 : ward ? 64 : 80) + sin(i * 2.762 + seed) * 7;
  }
  function populate() {
    while (next - v.s < 154) section();
    while (shoal - v.s < 175) {
      const { x, w } = lane(stage, shoal);
      const sign = sin(seed + shoal * 0.13) > 0 ? 1 : -1;
      // Place a crag on one flank without sealing off the route or a goal.
      const radius = min(6.5, w * 0.195);
      const offset = sign * (0.72 * w + 2 * sin(shoal * 4));
      if (!v.things.some((o) => abs(o.s - shoal) < 15 && abs(x + offset - o.x) < radius + 7)) {
        const crag = spawn('reef', shoal, offset);
        crag.radius = radius;
      }
      shoal += 75 + 19 * cos(shoal * 0.321 + seed);
    }
  }
  populate();
  function turn() {
    v.phase = 1;
    v.turnTime = v.time;
    announce('創作　' + stage.pivot, 4.1, true);
    // Authored encounters change the water ahead as the lookout speaks.
    const lead = 34;
    if (hunt) {
      spawn('shade', v.s + lead, 0, true);
      for (const side of [-1, 1]) spawn('shade', v.s + lead + 13, side * 8);
    } else if (ward) {
      for (const side of [-1, 1]) spawn('vortex', v.s + lead + side * 6, side * 7);
    } else if (race) {
      // The fog curtain narrows the view. Give the pilot a momentary
      // current and an approaching flagship against the fog.
      v.current = 6;
      spawn('shade', v.s + lead + 13, 8, true);
    } else {
      for (const side of [-1, 1]) spawn('lamp', v.s + lead + side * 11, side * 4);
    }
  }
  function credit(n) {
    v.progress = min(goal, v.progress + n);
    if (!v.phase && v.progress >= Math.ceil(goal * 0.5)) turn();
    if (v.progress >= goal) {
      v.score += 1000 + Math.round(v.health * 800);
      v.result = 'clear';
    }
  }
  function collect(o) {
    o.hp = 0;
    v.score += 420 + 35 * min(8, v.streak++);
    v.health = min(1, v.health + 0.051);
    v.sound = 'pickup';
    effect('light', o.x, o.s, 3.2);
    credit(1);
  }
  function damage(o, n) {
    if (!o.hp || v.result) return;
    o.hp = max(0, o.hp - n);
    o.flash = 0.16;
    effect(o.hp ? 'flare' : 'impact', o.x, o.s, o.hp ? 1.4 : o.elite ? 6 : 4.1);
    v.sound = o.hp ? 'hit' : 'burst';
    if (!o.hp) {
      v.score += o.elite ? 610 : 205;
      if ((hunt && o.type === 'shade') || (ward && o.type === 'vortex')) {
        v.health = min(1, v.health + (o.elite ? 0.105 : 0.017));
        credit(1);
      }
    }
  }
  function hurt(amount, label) {
    if (v.result || guard > 0 || v.boost > 0 || v.shield > 0) return;
    v.health = max(0, v.health - amount);
    guard = 1.07;
    v.streak = 0;
    v.hit = 0.35;
    v.sound = 'hurt';
    effect('spray', v.x, v.s, 2.6);
    announce(label, 1.05);
    if (v.health <= 0) v.result = 'lost';
  }
  function helm(dt, input) {
    const skill = input.skill && !lastSkill,
      dash = input.dash && !lastDash;
    lastSkill = !!input.skill;
    lastDash = !!input.dash;
    v.dash = min(1, v.dash + dt / recover);
    v.skill = min(1, v.skill + dt / recharge);
    guard = max(0, guard - dt);
    v.boost = max(0, v.boost - dt);
    v.shield = max(0, v.shield - dt);
    v.hit = max(0, v.hit - dt);
    v.glint = max(0, v.glint - dt);
    if (dash && v.dash >= 1) {
      v.dash = 0;
      v.boost = 0.64;
      v.sound = 'dash';
      effect('boost', v.x, v.s, 3);
    }
    if (skill && v.skill >= 1) {
      v.skill = 0;
      v.shield = 1.63;
      v.curses.length = 0;
      effect('crest', v.x, v.s, 45);
      for (const o of v.things.slice()) {
        const d = hypot(o.x - v.x, o.s - v.s);
        if ((o.type === 'shade' || o.type === 'vortex') && d < 45) damage(o, 4);
        else if (o.type === 'lamp' && d < 22 && o.hp && !v.result) collect(o);
      }
      v.sound = 'burst';
      announce('蒼海の波紋　周囲を浄化', 1.1);
    }
    const steer = clamp((input.x || 0) + (input.dx || 0) * 18, -1, 1);
    const thrust = clamp(input.z || 0, -1, 1);
    v.current = max(0, (v.current || 0) - dt);
    const target = trackSpeed * (1 - 0.42 * thrust + (v.boost ? 0.97 : 0) + (v.current ? 0.27 : 0));
    v.speed += (target - v.speed) * (1 - Math.exp(-4 * dt));
    const before = lane(stage, v.s);
    v.s += dt * v.speed;
    const at = lane(stage, v.s);
    v.vx += (steer * (v.boost ? 26 : 16) - v.vx) * (1 - Math.exp(-8 * dt));
    v.x += at.x - before.x + v.vx * dt;
    const off = v.x - at.x,
      edge = at.w - 2.55;
    if (abs(off) > edge) {
      const sign = Math.sign(off);
      v.vx = -6 * sign;
      v.x = at.x + sign * (edge - 0.17);
      hurt(0.086, '浅瀬　水路の中央へ');
    }
  }
  function opponents(dt) {
    for (const o of v.things) {
      if (!o.hp || v.result) continue;
      const ds = o.s - v.s;
      o.flash = max(0, o.flash - dt);
      if (o.type === 'shade') {
        o.s += o.speed * dt;
        const l = lane(stage, o.s);
        o.x = clamp(o.origin + sin(v.time * 0.78 + o.seed) * 3.8, l.x - l.w + 3, l.x + l.w - 3);
        if (ds < 47 && ds > 9 && !o.fired) {
          o.fired = true;
          v.curses.push({ x: o.x, s: o.s, tx: v.x, ts: v.s + v.speed * 1.41, age: 0 });
        }
      }
      if (abs(ds) > 5.6) continue;
      const dx = o.x - v.x;
      if (o.type === 'gate' || o.type === 'lamp') {
        const catchRadius = o.type === 'gate' ? 6.35 : v.boost ? 7 : 4.65;
        if (abs(ds) < (o.type === 'gate' ? 2 : 4.6) && abs(dx) <= catchRadius) collect(o);
        else if (ds < -5) {
          v.streak = 0;
          o.hp = 0;
          announce('次の光を追おう', 1.1);
        }
      } else if (o.type === 'reef') {
        if (hypot(ds, dx) < o.radius + 1) {
          hurt(0.13, '岩礁　左右に舵を切れ');
          v.vx = dx > 0 ? -14 : 14;
        }
      } else if (abs(dx) < 3.6 && abs(ds) < 3.1) {
        if (v.boost || v.shield) damage(o, 6);
        else hurt(0.13, '潮流を抜けろ　加速で回避');
      }
    }
    for (const h of v.curses) {
      h.age += dt / 1.41;
      if (h.age >= 1) {
        effect('spray', h.tx, h.ts, 2.35);
        if (hypot(v.x - h.tx, v.s - h.ts) < 4.2) hurt(0.147, '赤い波紋から離れよう');
      }
    }
    v.curses = v.curses.filter((c) => c.age < 1);
    v.things = v.things.filter((o) => o.hp > 0 && o.s > v.s - 24);
    populate();
  }
  function pulse(dt, input, aim) {
    let best = Infinity;
    v.target = null;
    for (const o of v.things) {
      if (o.type !== 'shade' && o.type !== 'vortex') continue;
      const ds = o.s - v.s;
      if (ds < -1.8 || ds > 52) continue;
      let rank = ds + 0.41 * abs(o.x - v.x) + (ward && o.type !== 'vortex' ? 12 : 0);
      if (input.aiming && aim) rank += min(1, aim(o)) * 29;
      if (rank < best) {
        best = rank;
        v.target = o;
      }
    }
    delay = max(0, delay - dt);
    if (input.attack && !delay && !v.result) {
      v.glint = 0.13;
      delay = 0.295;
      v.pulses.push({ x: v.x, s: v.s + 2.4, target: v.target, age: 0 });
    }
    for (const p of v.pulses) {
      p.age += dt;
      const o = p.target;
      if (o && !o.hp) {
        p.age = 2;
        continue;
      }
      const dx = o ? o.x - p.x : 0,
        ds = o ? o.s - p.s : 1;
      const d = hypot(dx, ds);
      if (o && d <= dt * 65 + 1.34) {
        damage(o, 1);
        p.age = 2;
      } else {
        p.x += (dx / max(0.01, d)) * 65 * dt;
        p.s += (ds / max(0.01, d)) * 65 * dt;
      }
    }
    v.pulses = v.pulses.filter((p) => p.age < 1);
  }
  function step(dt, input = {}, aim) {
    if (v.result) return v;
    v.sound = null;
    v.time += dt;
    noticeTime = max(0, noticeTime - dt);
    hold = max(0, hold - dt);
    if (!noticeTime) v.notice = '';
    v.flashes = v.flashes.filter((f) => (f.age += dt) < f.duration);
    helm(dt, input);
    opponents(dt);
    pulse(dt, input, aim);
    return v;
  }
  return { v, step };
}
