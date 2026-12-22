// All targeting takes place in a screen-space arena. The same normalized
// coordinates feed the reticle, the three-dimensional flock and its effects.
const { sin, cos, hypot, PI, max, min, exp } = Math;
const clamp = (v, lo = 0, hi = 1) => min(hi, max(lo, v));
const mix = (a, b, v) => a + (b - a) * v;
const smooth = (x) => x * x * (3 - 2 * x);
const events = {
  flank: ['両翼からの影を追え', 8],
  storm: ['急降下する群れを払え', 9],
  beacon: ['三つの光印を解き放て', 3],
  escort: ['道を横切る灯を守れ', 7],
};

export function seedFor(id) {
  let n = 13;
  for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return n;
}

export function rangedRun(stage, emit = () => {}) {
  const scoped = stage.mode === 'scope';
  const [mission, quota] = events[stage.ordeal];
  const seed = seedFor(stage.id);
  const opening = 10 + (seed % 4);
  const bossWave = opening + quota;
  const goal = bossWave + 6;
  const targets = [];
  const reticle = [0.5, 0.45];
  const view = {
    health: 1,
    progress: 0,
    goal,
    score: 0,
    result: null,
    notice: '',
    reticle,
    skill: 1,
    dash: 1,
  };
  const state = {
    view,
    targets,
    scoped,
    update,
    aspect: 1,
    time: 0,
    concentration: 0,
    evade: 0,
    slide: 1,
    kick: 0,
    wound: 0,
    focus: null,
    aim: 0,
    travel: 0,
    escort: null,
  };
  let phase = 0,
    phaseTime = 0,
    count = 0,
    next = 0.25,
    cooldown = 0,
    charge = 0,
    recovery = 0;
  let skillDown = false,
    dashDown = false,
    offStick = 2,
    combo = 0,
    comboTime = 0;
  let memo = 0;
  const message = (line, seconds) => {
    view.notice = line;
    memo = seconds;
  };
  const announce = () => {
    if (phase === 0) message('創作　' + stage.objective, 3.3);
    if (phase === 1) message('史実　' + stage.moment, 3.1);
    if (phase === 2) message('創作　宵の主の光核を砕け', 2.9);
  };
  announce();
  function spawn() {
    const n = count++;
    const j = phase === 1 ? n - opening : n;
    const lead = phase === 1 ? stage.ordeal : '';
    const boss = n === goal - 1,
      seal = lead === 'beacon';
    const swift = lead === 'storm' || (!boss && !seal && n % 3 === 2);
    const hp = boss ? (scoped ? 19 : 27) : seal ? (scoped ? 6 : 9) : scoped ? (swift ? 1 : 2) : swift ? 2 : 3;
    const lane = (((seed + n * 3) % 5) - 2) * 0.135;
    const side = j % 2 ? -1 : 1;
    const x = boss ? 0.5 : seal ? 0.5 + (j - 1) * 0.25 : lead === 'flank' ? 0.5 + side * 0.32 : 0.5 + lane;
    const y = boss ? 0.419 : seal ? (j === 1 ? 0.32 : 0.535) : 0.331 + ((seed + n * 5) % 4) * 0.066;
    const rate = boss ? 3.61 : seal ? 5.2 + j * 0.84 : lead === 'storm' ? 3.7 : swift ? 4.15 : 5.1;
    targets.push({
      id: n,
      x,
      y,
      startX: x,
      startY: y,
      side,
      lead,
      j,
      boss,
      seal,
      swift,
      hp,
      total: hp,
      alive: 0,
      age: 0,
      cycle: 0,
      warn: 0,
      dive: 0,
      flash: 0,
      rate,
      seed: (n + 1) * 1.777 + (seed % 93),
      facing: 0,
      offsetX: 0,
      offsetY: 0,
    });
    next =
      phaseTime +
      (lead === 'storm' ? 0.98 : lead === 'flank' ? (j % 2 ? 1.81 : 0.52) : lead === 'beacon' ? 1.2 : 1.48);
  }
  // Different terrain changes the lines of approach. Scripted midpoints
  // interrupt the opening pattern, including an escort with a moving goal.
  function fly(f, dt) {
    f.alive += dt;
    f.age += dt;
    f.flash = max(0, f.flash - dt * 5.5);
    const t = f.age,
      theta = t * (f.swift ? 1.96 : 1.27) + f.seed;
    let x = f.startX,
      y = f.startY;
    if (f.boss) {
      x += 0.196 * sin(t * 1.24);
      y += 0.076 * sin(t * 2.08);
    } else if (f.seal) {
      x += 0.034 * sin(theta);
      y += 0.026 * cos(theta);
    } else if (f.lead === 'flank') {
      x += -f.side * 0.158 * (1 - cos(t * 1.7));
      y += 0.083 * sin(t * 1.57);
    } else if (f.lead === 'storm') {
      x += 0.125 * sin(theta);
      y = 0.3 + 0.21 * sin(t * 1.3) ** 2;
    } else {
      switch (stage.land) {
        case 'pass':
          x = 0.5 + (x - 0.5) * 0.52 + 0.107 * sin(theta);
          y += 0.071 * cos(theta);
          break;
        case 'bridge':
          x = 0.5 + 0.298 * sin(theta * 0.65);
          y += 0.046 * cos(theta);
          break;
        case 'ridge':
          x += 0.112 * sin(theta);
          y = 0.44 + 0.33 * (0.5 - x) + 0.057 * sin(t + f.seed);
          break;
        case 'forest':
          x += 0.047 * cos(theta);
          y += 0.105 * sin(theta);
          break;
        case 'shore':
          x = 0.5 + 0.305 * cos(theta * 0.68);
          y = 0.486 + 0.101 * sin(theta * 1.26);
          break;
        case 'dunes':
          x += 0.11 * cos(theta);
          y += 0.054 * sin(2 * theta);
          break;
        case 'fort':
          x += 0.106 * sin(theta);
          y = 0.36 + 0.151 * sin(theta * 0.62) ** 2;
          break;
        default:
          x += 0.1 * sin(theta);
          y += 0.072 * cos(theta);
      }
    }
    f.cycle = t / f.rate;
    f.warn = clamp((t - f.rate + 1.32) / 0.91);
    f.dive = smooth(clamp((t - f.rate + 0.86) / 0.86));
    const amount = f.dive * (f.boss || f.seal ? 0.31 : 1);
    const cross = state.escort;
    const oldX = f.x;
    f.x = mix(clamp(x, 0.125, 0.875), cross?.x ?? 0.5, amount);
    f.y = mix(clamp(y, 0.249, 0.631), cross?.y ?? 0.62, amount);
    if (dt > 0) f.facing += (clamp((f.x - oldX) / dt, -0.48, 0.48) - f.facing) * (1 - exp(-dt * 9));
    if (t < f.rate) return;
    if (state.evade > 0) {
      view.score += 90;
      emit('dodge', f.x, f.y);
    } else if (state.wound <= 0) {
      view.health = max(0, view.health - (f.boss ? 0.33 : 0.204));
      view.sound = 'hurt';
      state.wound = 0.58;
      combo = 0;
      emit('hurt', f.x, f.y);
    }
    f.age = 0;
    f.dive = f.warn = 0;
  }
  // Keep the cores readable where paths cross. Separation is released
  // in the last phase of a dive so the threat still reaches its goal.
  function spaceFlock(dt) {
    for (const f of targets) {
      f.offsetX *= exp(-dt * 5);
      f.offsetY *= exp(-dt * 5);
    }
    for (let i = 0; i < targets.length; i++)
      for (let j = 0; j < i; j++) {
        const a = targets[i],
          b = targets[j];
        const dx = (a.x + a.offsetX - b.x - b.offsetX) * state.aspect;
        const dy = a.y + a.offsetY - b.y - b.offsetY;
        const gap = hypot(dx, dy) || 0.001;
        const radius = min(1, state.aspect) * (a.boss || b.boss ? 0.25 : 0.148);
        if (gap >= radius) continue;
        const force = (0.5 * (1 - exp(-dt * 31)) * (radius - gap)) / gap;
        a.offsetX += (dx / state.aspect) * force;
        a.offsetY += dy * force;
        b.offsetX -= (dx / state.aspect) * force;
        b.offsetY -= dy * force;
      }
    for (const f of targets) {
      f.x = clamp(f.x + f.offsetX * (1 - f.dive), 0.105, 0.895);
      f.y = clamp(f.y + f.offsetY * (1 - f.dive), 0.25, 0.636);
    }
  }
  function distanceTo(f) {
    const k = min(1, state.aspect);
    return hypot(((reticle[0] - f.x) * state.aspect) / k, (reticle[1] - f.y) / k);
  }
  function aim(dt, input) {
    const x = input.x || 0,
      z = input.z || 0;
    if (hypot(x, z) > 0.12) {
      offStick = 0;
      reticle[0] = clamp(reticle[0] + x * dt * 0.87, 0.025, 0.975);
      reticle[1] = clamp(reticle[1] + z * dt * 0.77, 0.12, 0.79);
    } else if (input.aiming) {
      offStick = 0;
      reticle[0] = clamp(input.pointerX ?? 0.5);
      reticle[1] = clamp(input.pointerY ?? 0.5);
    } else offStick += dt;
    // Once the player releases the stick, track the most urgent mark.
    // Manual aim gives the precision bonus and is never overridden.
    let nearest = null,
      best = Infinity;
    const assist = offStick > 0.34;
    const focused = state.concentration > 0;
    for (const f of targets) {
      if (f.alive < 0.25) continue;
      const score = assist ? -f.cycle - 0.19 * (f === state.focus) : distanceTo(f) / (f.boss ? 1.85 : 1);
      if (score < best) {
        best = score;
        nearest = f;
      }
    }
    state.focus = null;
    state.aim = 0;
    if (!nearest) return;
    if (assist) {
      const k = 1 - exp(-dt * (focused ? 18 : 10));
      reticle[0] = mix(reticle[0], nearest.x, k);
      reticle[1] = mix(reticle[1], nearest.y, k);
    }
    const radius = (scoped ? 0.103 : 0.135) * (nearest.boss ? 1.68 : 1) * (focused ? 1.54 : 1);
    const d = distanceTo(nearest);
    if (d < radius || (assist && focused)) {
      state.focus = nearest;
      state.aim = assist ? 0.48 : clamp(1 - d / radius);
    }
  }
  function strike(f, damage, critical) {
    // The final ward requires an intentional action, even if the player
    // has relied on assisted aim up to this point.
    if (f.ward) {
      if (!critical && !state.concentration) {
        emit('miss', f.x, f.y);
        return;
      }
      f.ward = false;
      view.score += 440;
      view.sound = 'burst';
      emit('shatter', f.x, f.y);
      message('結界が砕けた　光核を狙え', 1.65);
    }
    f.flash = 1;
    f.hp -= damage;
    emit(critical ? 'crit' : 'hit', f.x, f.y);
    if (!view.sound) view.sound = 'hit';
    view.score += critical ? 120 : 45;
    if (f.boss && !f.awakened && f.hp * 2 <= f.total) {
      f.ward = f.awakened = true;
      f.age = 0;
      f.dive = f.warn = 0;
      view.health = min(1, view.health + 0.13);
      message('結界　' + (scoped ? '心眼' : '星雨') + 'で攻撃、または手動で中央を狙え', Infinity);
    }
    if (f.hp > 0) return;
    combo = comboTime > 0 ? combo + 1 : 1;
    comboTime = 2.25;
    view.score += (f.boss ? 1600 : 160) + min(12, combo) * 25;
    emit('shatter', f.x, f.y);
    if (f.seal || combo === 6 || combo === 12) {
      view.health = min(1, view.health + 0.095);
      if (!view.sound || view.sound === 'hit') view.sound = 'pickup';
    }
    targets.splice(targets.indexOf(f), 1);
    view.progress++;
    if (f === state.focus) state.focus = null;
  }
  function attack() {
    const selected = state.focus;
    const focused = state.concentration > 0;
    const crit = state.aim > 0.71;
    state.kick = 1;
    cooldown = (scoped ? 0.52 : 0.34) * (focused ? 0.64 : 1);
    if (!selected) {
      emit('miss', ...reticle);
      return;
    }
    strike(selected, 1 + Number(crit) + Number(scoped && focused), crit);
    if (!scoped && focused) {
      // The bow fans out to nearby marks. Iterate backwards because
      // a shattered mark immediately leaves the active list.
      let extras = 2;
      for (let i = targets.length - 1; i >= 0 && extras; i--) {
        const f = targets[i];
        if (f !== selected && f.alive > 0.24) {
          strike(f, 1, false);
          extras--;
        }
      }
    }
  }
  function update(dt, input = {}) {
    if (view.result) return view;
    view.sound = null;
    memo = max(0, memo - dt);
    if (!memo) view.notice = '';
    cooldown = max(0, cooldown - dt);
    comboTime = max(0, comboTime - dt);
    charge = max(0, charge - dt);
    recovery = max(0, recovery - dt);
    state.wound = max(0, state.wound - dt);
    state.concentration = max(0, state.concentration - dt);
    state.kick = max(0, state.kick - dt * 4.9);
    if (input.skill && !skillDown && !charge) {
      state.concentration = 3.14;
      view.sound = 'burst';
      charge = 8;
    }
    // Evasion follows the flock's clock, including in slow motion.
    const scale = state.concentration > 0 ? (scoped ? 0.31 : 0.68) : 1;
    state.evade = max(0, state.evade - dt * scale);
    if (input.dash && !dashDown && !recovery) {
      state.slide = input.x ? Math.sign(input.x) : -state.slide;
      state.evade = 0.72;
      view.sound = 'dash';
      recovery = 1.77;
    }
    dashDown = !!input.dash;
    skillDown = !!input.skill;
    view.skill = 1 - charge / 8;
    view.dash = 1 - recovery / 1.77;
    state.time += dt;
    phaseTime += dt;
    if (phase === 1 && phaseTime >= 3.1 && phaseTime - dt < 3.1) message('創作　' + mission, 2.9);
    if (state.escort) {
      const p = clamp((phaseTime - 3.1) / 11.6);
      state.escort.x = 0.17 + smooth(p) * 0.66;
      state.escort.y = 0.632 - 0.073 * sin(p * PI);
    }
    const limit = phase === 0 ? opening : phase === 1 ? bossWave : goal;
    if (count < limit && phaseTime >= next && targets.length < 6) spawn();
    for (const f of targets) fly(f, dt * scale);
    spaceFlock(dt * scale);
    aim(dt, input);
    if (view.health <= 0) view.result = 'lost';
    else if (input.attack && !cooldown) attack();
    if (view.progress === goal) view.result = 'clear';
    else if (view.progress === limit && !view.result) {
      phase++;
      phaseTime = 0;
      next = phase === 1 ? 3.1 : 0.8;
      state.escort = phase === 1 && stage.ordeal === 'escort' ? { x: 0.17, y: 0.63 } : null;
      announce();
    }
    state.travel += (view.progress / goal - state.travel) * (1 - exp(-dt * 1.24));
    return view;
  }
  return state;
}
