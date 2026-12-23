// All targeting takes place in a screen-space arena. The same normalized
// coordinates feed the reticle, the three-dimensional formation and its effects.
const { sin, hypot, PI, max, min, exp } = Math;
const clamp = (v, lo = 0, hi = 1) => min(hi, max(lo, v));
const mix = (a, b, v) => a + (b - a) * v;
const smooth = (x) => x * x * (3 - 2 * x);
const events = {
  flank: ['左右から来る兵を退けよ', 6],
  storm: ['突進する部隊を食い止めよ', 6],
  beacon: ['敵の精鋭三人を退けよ', 3],
  escort: ['緑の旗を持つ伝令を守れ', 5],
};

export function seedFor(id) {
  let n = 13;
  for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return n;
}

export function rangedRun(stage, emit = () => {}, project) {
  const scoped = stage.mode === 'scope';
  const [mission, quota] = events[stage.ordeal];
  const seed = seedFor(stage.id);
  const opening = 6 + (seed % 3);
  const bossWave = opening + quota;
  const goal = bossWave + 4;
  // Aiming, holding and dodging keep both thumbs busy, so no more than two
  // soldiers press at once, and their attacks leave time to answer.
  const ease = scoped
    ? { rate: 1.38, wound: 0.6, crowd: 2, gap: 1.35 }
    : { rate: 1.32, wound: 0.62, crowd: 2, gap: 1.25 };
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
    draw: 0,
  };
  const state = {
    view,
    targets,
    scoped,
    update,
    aspect: 1,
    time: 0,
    concentration: 0,
    fallen: [],
    evade: 0,
    slide: 1,
    kick: 0,
    wound: 0,
    focus: null,
    aim: 0,
    head: false,
    draw: 0,
    loading: 0,
    shots: 0,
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
    pulls = false,
    grips = false,
    combo = 0,
    comboTime = 0;
  let memo = 0;
  const message = (line, seconds) => {
    view.notice = line;
    memo = seconds;
  };
  let mark = null;
  const announce = () => {
    if (phase === 0) message('創作　' + stage.objective, 3.3);
    if (phase === 1) message('史実　' + stage.moment, 3.1);
    if (phase === 2) message('創作　敵隊長とその護衛を退けよ', 2.9);
  };
  announce();
  function spawn() {
    const n = count++;
    const j = phase === 1 ? n - opening : n;
    const lead = phase === 1 ? stage.ordeal : '';
    const boss = n === goal - 1,
      seal = lead === 'beacon';
    const swift = lead === 'storm' || (!boss && !seal && n % 3 === 2);
    const hp = boss ? (scoped ? 19 : 22) : seal ? (scoped ? 6 : 8) : scoped ? 3 : swift ? 2 : 3;
    const lane = (((seed + n * 3) % 5) - 2) * 0.135;
    const side = j % 2 ? -1 : 1;
    const x = boss ? 0.5 : seal ? 0.5 + (j - 1) * 0.25 : lead === 'flank' ? 0.5 + side * 0.32 : 0.5 + lane;
    const y = boss ? 0.58 : 0.45 + ((seed + n) % 4) * 0.035;
    const rate = boss ? 3.61 : seal ? 5.2 + j * 0.84 : lead === 'storm' ? 3.7 : swift ? 4.15 : 5.1;
    const pace = rate * ease.rate;
    targets.push({
      id: n,
      role: boss ? 'captain' : seal ? 'guard' : scoped ? 'infantry' : swift ? 'runner' : 'archer',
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
      rate: pace,
      seed: (n + 1) * 1.777 + (seed % 93),
      facing: 0,
      offsetX: 0,
      offsetY: 0,
    });
    next =
      phaseTime +
      ease.gap *
        (lead === 'storm' ? 0.98 : lead === 'flank' ? (j % 2 ? 1.81 : 0.52) : lead === 'beacon' ? 1.2 : 1.48);
  }
  // Different terrain changes the lines of approach. Scripted midpoints
  // interrupt the opening pattern, including an escort with a moving goal.
  function advance(f, dt) {
    f.alive += dt;
    f.age += dt;
    f.flash = max(0, f.flash - dt * 5.5);
    const t = f.age;
    const lane = stage.land === 'bridge' || stage.land === 'pass' ? 0.78 : 1;
    const pace = f.swift ? 1.95 : f.boss ? 1.34 : 1.1;
    const stride = f.seal ? 0.034 : f.boss ? 0.19 : f.swift ? 0.117 : 0.076;
    f.cycle = t / f.rate;
    f.warn = clamp((t - f.rate + 1.32) / 0.91);
    f.dive = smooth(clamp((t - f.rate + 0.86) / 0.86));
    const flank = f.lead === 'flank' ? -f.side * 0.26 * sin(f.alive * 0.84) ** 2 : 0;
    const x = 0.5 + lane * (f.startX - 0.5 + stride * sin(f.alive * pace + f.seed) + flank);
    // Stay in formation. Sprinting units close the gap while archers
    // and line infantry hold position. Never reset a soldier's position
    // at the end of an attack cycle.
    const approach = smooth(clamp(f.alive / 3.2));
    const oldX = f.lane ?? x;
    f.lane = x;
    f.x = clamp(x, 0.136, 0.864);
    f.y = f.startY - 0.075 * (1 - approach) + (f.swift ? 0.052 : 0.017) * approach;
    if (dt > 0) f.facing += (clamp((x - oldX) / dt, -0.48, 0.48) - f.facing) * (1 - exp(-dt * 9));
    if (t < f.rate) return;
    if (state.evade > 0) {
      view.score += 90;
      f.feedback = 'dodge';
    } else if (state.wound <= 0) {
      view.health = max(0, view.health - (f.boss ? 0.33 : 0.204) * ease.wound);
      view.sound = 'hurt';
      state.wound = 0.58;
      combo = 0;
      f.feedback = 'hurt';
    }
    f.age = 0;
    f.dive = f.warn = 0;
  }
  // Spread overlapping silhouettes before projecting onto the road.
  function spaceRanks(dt) {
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
        const radius = min(1, state.aspect) * (a.boss || b.boss ? 0.225 : 0.135);
        if (gap >= radius) continue;
        const force = (0.5 * (1 - exp(-dt * 31)) * (radius - gap)) / gap;
        a.offsetX += (dx / state.aspect) * force;
        a.offsetY += dy * force;
        b.offsetX -= (dx / state.aspect) * force;
        b.offsetY -= dy * force;
      }
    for (const f of targets) {
      f.x = clamp(f.x + f.offsetX, 0.105, 0.895);
      f.y = clamp(f.y + f.offsetY, 0.35, 0.632);
    }
  }
  function distanceTo(f) {
    const k = min(1, state.aspect);
    return hypot(((reticle[0] - f.x) * state.aspect) / k, (reticle[1] - f.y) / k);
  }
  function aim(dt, input) {
    const x = input.x || 0,
      z = input.z || 0;
    const steady = state.draw > 0 ? 0.62 : 1;
    if (hypot(x, z) > 0.12) {
      offStick = 0;
      // Slow down over a soldier so a thumb can settle on the mark.
      const k = steady * (state.focus ? 0.6 : 1);
      reticle[0] = clamp(reticle[0] + x * dt * 0.98 * k, 0.025, 0.975);
      reticle[1] = clamp(reticle[1] + z * dt * 0.86 * k, 0.12, 0.79);
    } else if (input.aiming && input.relative) {
      // A finger drags the sight without having to cover the target.
      if (input.dx || input.dy) offStick = 0;
      else offStick += dt;
      reticle[0] = clamp(reticle[0] + (input.dx || 0) * 1.25 * steady, 0.025, 0.975);
      reticle[1] = clamp(reticle[1] + (input.dy || 0) * 1.25 * steady, 0.12, 0.79);
    } else if (input.aiming) {
      offStick = 0;
      reticle[0] = clamp(input.pointerX ?? 0.5);
      reticle[1] = clamp(input.pointerY ?? 0.5);
    } else offStick += dt;
    let nearest = null,
      best = Infinity;
    const focused = state.concentration > 0;
    for (const f of targets) {
      if (f.alive < 0.25) continue;
      const score = distanceTo(f) / (f.boss ? 1.85 : 1);
      if (score < best) {
        best = score;
        nearest = f;
      }
    }
    state.focus = null;
    state.aim = 0;
    state.head = false;
    if (!nearest) return;
    const radius = (scoped ? 0.145 : 0.165) * (nearest.boss ? 1.68 : 1) * (focused ? 1.4 : 1);
    // Aiming is the player's job. Once the sight rests on a soldier it only
    // keeps pace with that soldier's steps; it never picks a target.
    if (!offStick) mark = distanceTo(nearest) < radius * 1.1 ? nearest : null;
    if (offStick > 0.1 && mark === nearest) {
      const k = 1 - exp(-dt * (focused ? 7 : 3.2));
      reticle[0] = mix(reticle[0], nearest.x, k);
      reticle[1] = mix(reticle[1], nearest.y, k * 0.6);
    }
    // A drawn bow, or a rifle that was just moved, settles towards a soldier
    // close to the sight and lets go easily when steered away. It never
    // reaches for one across the field: bringing it near is up to the player.
    if ((scoped ? offStick < 0.8 : state.draw > 0) && distanceTo(nearest) < radius * 1.9) {
      const k = 1 - exp(-dt * (offStick ? 4.2 : 1.2));
      reticle[0] = mix(reticle[0], nearest.x, k);
      reticle[1] = mix(reticle[1], nearest.y, k * 0.8);
      mark = nearest;
    }
    const d = distanceTo(nearest);
    const span = nearest.span || 0.2;
    const over = nearest.y - reticle[1];
    state.head =
      Math.abs(reticle[0] - nearest.x) * state.aspect < span * 0.17 &&
      over > span * 0.16 &&
      over < span * 0.52;
    if (d < radius || state.head) {
      state.focus = nearest;
      state.aim = state.head ? 1 : clamp(1 - d / radius);
    }
  }
  function strike(f, damage, critical) {
    // The captain’s guard requires an intentional action, even if the player
    // has relied on assisted aim up to this point.
    if (f.ward) {
      if (!critical && !state.concentration) {
        emit('miss', f.x, f.y);
        return;
      }
      f.ward = false;
      view.score += 440;
      view.sound = 'burst';
      emit('break', f.x, f.y);
      message('隊長の守りが崩れた', 1.65);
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
      message(
        '隊長の守り　' +
          (scoped ? '集中' : '一斉射') +
          (scoped ? 'か、急所への一発で崩す' : 'か、十分に引いて急所を狙う'),
        Infinity,
      );
    }
    if (f.hp > 0) return;
    combo = comboTime > 0 ? combo + 1 : 1;
    comboTime = 2.25;
    view.health = min(1, view.health + 0.015);
    view.score += (f.boss ? 1600 : 160) + min(12, combo) * 25;
    emit('break', f.x, f.y);
    if (f.seal || combo === 6 || combo === 12) {
      view.health = min(1, view.health + 0.095);
      if (!view.sound || view.sound === 'hit') view.sound = 'pickup';
    }
    targets.splice(targets.indexOf(f), 1);
    state.fallen.push(Object.assign(f, { down: 0, flash: 0, warn: 0, ward: false }));
    view.progress++;
    if (f === state.focus) state.focus = null;
  }
  function loose() {
    const selected = state.focus;
    const focused = state.concentration > 0;
    const full = scoped || state.draw > 0.96;
    const crit = full && state.aim > 0.71;
    state.kick = 1;
    state.shots++;
    cooldown = (scoped ? 0.85 : 0.2) * (focused ? 0.6 : 1);
    view.sound = scoped ? 'gunshot' : 'bowshot';
    if (!selected) {
      emit('miss', ...reticle);
      return;
    }
    const power = scoped ? 3 + Number(focused) : full ? 3 : 1;
    strike(selected, power + (crit ? 2 : 0), crit);
    if (!scoped && focused) {
      // Allied archers loose at the neighbouring ranks. Iterate backwards
      // because a defeated soldier immediately leaves the active list.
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
  // The rifle fires as the button goes down and again once it is reloaded.
  // The bow takes two hands: the left thumb draws (pull) while the right one
  // aims (grip) and looses by letting go. A mouse, a key or a single thumb on
  // the button can still do both: hold to draw, release to shoot.
  function handle(dt, input) {
    const wasLoading = state.loading > 0;
    state.loading = cooldown;
    if (scoped) {
      if (wasLoading && !cooldown) view.sound ||= 'reload';
      // The stock comes up to the eye by itself once a soldier is in the sight.
      state.draw = clamp(state.draw + dt * (state.focus ? 4 : -2.5));
      if (dt && input.attack && !cooldown) loose();
      view.draw = state.focus ? 1 : 0;
      return;
    }
    if (!dt) {
      state.draw = 0;
      return;
    }
    const attack = !!input.attack,
      pull = !!input.pull,
      grip = attack || !!input.grip;
    const lifted = grips && !grip,
      twoHanded = pull || pulls;
    pulls = pull;
    grips = grip;
    if (twoHanded && !attack) {
      if (lifted && state.draw > 0.4) {
        loose();
        state.draw = 0;
      } else if (!pull) state.draw = 0; // The string is eased back, unshot.
    }
    // A quick tap finishes a short draw and still gets the shot away.
    const hasty = !twoHanded && !attack && state.draw > 0 && state.draw < 0.5;
    if ((attack || pull || hasty) && !cooldown) {
      if (!state.draw) view.sound ||= 'draw';
      state.draw = min(1, state.draw + dt / (0.46 * (state.concentration > 0 ? 0.6 : 1)));
      if (state.draw === 1 && !state.shots && !memo)
        message(pull ? '右の指で狙い、離すと放つ' : 'ボタンを離すと放つ', 1.6);
    } else if (!attack && !pull && state.draw) {
      if (state.draw > 0.4) loose();
      state.draw = 0;
    }
    view.draw = state.draw;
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
    // Evasion follows the company's clock, including in slow motion.
    // A held breath slows the field a little while the aim is steady.
    const scale = state.concentration > 0 ? (scoped ? 0.31 : 0.6) : state.draw > 0.5 ? 0.78 : 1;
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
    if (count < limit && phaseTime >= next && targets.length < ease.crowd) spawn();
    for (const f of targets) advance(f, dt * scale);
    for (const f of state.fallen) f.down += dt * scale;
    while (state.fallen.length && (state.fallen[0].down > 4.4 || state.fallen.length > 5))
      state.fallen.shift();
    spaceRanks(dt * scale);
    project?.(state, dt);
    for (const f of targets) {
      if (f.feedback) emit(f.feedback, f.x, f.y);
      f.feedback = null;
    }
    aim(dt, input);
    if (view.health <= 0) view.result = 'lost';
    else handle(dt, input);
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
