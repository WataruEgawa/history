import { expeditions } from './expeditions.js';
// Fixed-step arena simulation. Rendering and input depend only on this public state.
export const stages = [
  {
    id: 'jp-honnoji',
    biome: 'kyoto',
    title: '本能寺の変',
    place: '日本・京都',
    year: '1582',
    era: 'AD',
    boss: '紅蓮の鬼将',
    subtitle: '炎に沈む都',
    goal: 28,
    mission: '炎の中から現れる影兵を倒せ',
  },
  {
    id: 'gr-marathon',
    biome: 'marathon',
    title: 'マラトンの戦い',
    place: 'ギリシャ・マラトン',
    year: '490',
    era: 'BC',
    boss: '青銅の巨牛',
    subtitle: '蒼海の防衛線',
    goal: 32,
    mission: '海岸に押し寄せる影兵を倒せ',
  },
  {
    id: 'mx-fall',
    biome: 'tenochtitlan',
    title: 'テノチティトランの戦い',
    place: 'メキシコ・テノチティトラン',
    year: '1521',
    era: 'AD',
    boss: '黒曜の夜獣',
    subtitle: '湖上に眠る記憶',
    goal: 36,
    mission: '湖上の都に現れる影兵を倒せ',
  },
  ...expeditions,
];
const { min, max, hypot, sin, cos, atan2, PI } = Math;
const range = (a, b) => hypot(a.x - b.x, a.z - b.z);
const angle = (a, b) => atan2(b.x - a.x, b.z - a.z);
function constrain(a) {
  const d = hypot(a.x, a.z);
  if (d > 15.9) {
    a.x *= 15.9 / d;
    a.z *= 15.9 / d;
  }
}
function advance(a, dir, amount) {
  a.x += sin(dir) * amount;
  a.z += cos(dir) * amount;
  constrain(a);
}
function nearest(a, list) {
  let closest,
    dist = Infinity;
  for (const b of list) {
    const d = range(a, b);
    if (b.hp > 0 && d < dist) {
      closest = b;
      dist = d;
    }
  }
  return closest;
}
export const STEP = 1 / 60;
export class Battle {
  constructor(index = 0, send = () => {}) {
    this.stage = stages[index];
    this.index = index;
    this.level = this.stage.level ?? index;
    this.task = this.stage.objective ?? index;
    this.send = send;
    this.time = 0;
    this.phase = 0;
    this.kills = 0;
    this.combo = 0;
    this.best = 0;
    this.chain = 0;
    this.power = 24;
    this.cool = 0;
    this.invulnerable = 0;
    this.swing = 0;
    this.series = 0;
    this.dashTime = 0;
    this.recovery = 0;
    this.clock = 0;
    this.rage = false;
    this.result = null;
    this.spawnSeq = 0;
    this.serial = 0;
    this.finishTime = 0;
    this.hero = this.actor('hero', 0, 8, 120);
    this.allies = [this.actor('ally', -4, 4, 75), this.actor('ally', 4, 4, 75)];
    this.foes = [];
    this.loot = [];
    this.runes = [];
    this.progress = 0;
    for (let i = 0; i < 12 + this.level * 2; i++) {
      const row = Math.floor(i / 5);
      this.spawn('shade', ((i % 5) - 2) * 3.35 + (row % 2 ? 1 : 0), 1.5 - row * 3.5, false);
    }
  }
  actor(kind, x, z, hp) {
    const id = ++this.serial;
    return {
      id: String(id),
      kind,
      x,
      z,
      y: 0,
      hp,
      maxHp: hp,
      yaw: ['hero', 'ally'].includes(kind) ? PI : 0,
      move: 0,
      attack: 0,
      hit: 0,
      dead: 0,
      dash: false,
      wind: 0,
      cool: 0.1 + (id % 6) * 0.12,
      stun: 0,
      knock: 0,
      dir: 0,
      speed: 2.5 + (id % 5) * 0.18,
      phase: id * 1.4,
      radius: kind === 'boss' ? 1.3 : kind === 'brute' ? 0.93 : 0.62,
    };
  }
  spawn(kind = 'shade', x, z, flash = true) {
    if (x === undefined) {
      const a = ++this.spawnSeq * 2.4;
      x = sin(a) * 14.2;
      z = cos(a) * 14.2;
      if (hypot(x - this.hero.x, z - this.hero.z) < 6) {
        x = -x;
        z = -z;
      }
    }
    const hp = kind === 'boss' ? 1340 + this.level * 220 : kind === 'brute' ? 230 : 52 + this.level * 5;
    const f = this.actor(kind, x, z, hp);
    if (kind === 'boss') {
      this.boss = f;
      f.speed = 3.6;
    }
    if (kind === 'brute') f.speed = 2.5;
    if (flash) {
      this.fx('spawn', f);
      f.stun = 0.3;
    }
    this.foes.push(f);
    return f;
  }
  get actors() {
    return [this.hero, ...this.allies, ...this.foes];
  }
  get goal() {
    if (this.phase === 0)
      return this.stage.mission + '　' + min(this.kills, this.stage.goal) + ' / ' + this.stage.goal;
    if (this.phase === 1)
      return [
        (this.stage.taskText || '影の護衛を倒せ') + '　' + this.progress + ' / 2',
        (this.stage.taskText || '中央の光の環を守れ') + '　' + Math.floor(this.progress) + ' / 12 秒',
        (this.stage.taskText || '青い光柱に触れて封印を解け') + '　' + this.progress + ' / 3',
      ][this.task];
    return '影の主を倒せ';
  }
  fx(type, o, other = {}) {
    this.send({ type, x: o.x, z: o.z, yaw: o.yaw, ...other });
  }
  next() {
    this.phase++;
    this.progress = 0;
    this.hero.hp = min(120, this.hero.hp + 22);
    if (this.phase === 1) {
      if (this.task === 0) {
        for (const [x, z] of this.stage.points || [
          [-4, -6],
          [4, -6],
        ])
          this.spawn('brute', x, z);
      } else if (this.task === 1) {
        this.runes = [{ x: 0, z: 0, r: 5.1 }];
      } else {
        this.runes = (
          this.stage.points || [
            [-8, -4],
            [8, -4],
            [0, 8],
          ]
        ).map(([x, z]) => ({ x, z, r: 2.3 }));
      }
      this.fx('wave', this.hero);
    } else {
      this.runes = [];
      const p = this.hero;
      this.spawn('boss', p.x > 4 ? -3 : 3, p.z < -3 ? 4 : -7);
      this.fx('boss', this.boss);
    }
  }
  damage(f, dmg, from, force, byPlayer) {
    if (f.hp <= 0) return;
    f.hit = 1;
    f.hp = max(0, f.hp - dmg);
    const small = f.kind === 'shade';
    f.dir = angle(from, f);
    if (small) {
      f.wind = 0;
      f.stun = 0.32;
      f.knock = force;
    } else if (f.kind === 'brute' && !f.wind) f.knock = force * 0.28;
    this.fx('hit', f, { value: dmg, byPlayer, kind: f.kind });
    if (byPlayer) {
      this.combo++;
      this.chain = 2.2;
      this.best = max(this.best, this.combo);
      const before = this.power;
      if (dmg < 100) this.power = min(100, this.power + 4);
      if (before < 100 && this.power >= 100) this.fx('charge', this.hero);
    }
    if (f.hp === 0) {
      f.dead = 0.001;
      f.wind = 0;
      f.attack = 0;
      this.kills++;
      this.fx('vanish', f);
      if (f.kind === 'brute' && this.phase === 1 && this.task === 0) this.progress++;
      if ((this.kills % 7 === 0 && this.phase !== 2) || f.kind === 'brute')
        this.loot.push({ x: f.x, z: f.z, ttl: 14, yaw: 0 });
      if (f.kind === 'boss') {
        this.finishTime = 1;
        this.fx('burst', f, { radius: 8 });
      }
    }
  }
  action(input, dt) {
    const p = this.hero;
    const speed = min(1, hypot(input.x, input.z));
    this.cool = max(0, this.cool - dt);
    this.invulnerable = max(0, this.invulnerable - dt);
    this.swing = max(0, this.swing - dt);
    this.recovery = max(0, this.recovery - dt);
    if (this.swing === 0 && this.recovery === 0) p.attack = 0;
    else if (this.swing > 0) p.attack = 1 - this.swing / this.interval;
    if (speed > 0.1 && !this.dashTime) {
      if (!this.swing || this.swing < 0.13) p.yaw = atan2(input.x, input.z);
      advance(p, atan2(input.x, input.z), dt * (this.swing ? 4.6 : 7.8) * speed);
    }
    p.move = speed;
    p.burst = max(0, (p.burst || 0) - dt / 0.7);
    if (input.dash && !this.cool) {
      this.dashTime = 0.2;
      this.cool = 1.12;
      this.invulnerable = max(0.35, this.invulnerable);
      this.dashYaw = speed > 0.1 ? atan2(input.x, input.z) : p.yaw;
      this.fx('dash', { ...p, yaw: this.dashYaw });
      if (this.foes.some((f) => f.hp > 0 && f.wind > 0 && f.wind < 0.24 && range(f, p) < f.zone)) {
        this.power = min(100, this.power + 28);
        this.fx('perfect', p);
      }
    }
    p.dash = this.dashTime > 0;
    if (p.dash) {
      advance(p, this.dashYaw, dt * 26);
      this.dashTime = max(0, this.dashTime - dt);
    }
    if (input.burst && this.power >= 100) {
      this.power = 0;
      this.invulnerable = 1;
      this.recovery = 0.38;
      p.burst = 1;
      this.fx('burst', p, { radius: 10 });
      for (const f of this.foes) if (range(p, f) <= 10 + f.radius) this.damage(f, 155, p, 23, true);
    } else if (input.attack && !this.swing && !this.recovery && !p.dash) {
      this.series = this.time - this.lastStrike < 0.85 ? (this.series % 3) + 1 : 1;
      this.lastStrike = this.time;
      this.interval = this.swing = this.series === 3 ? 0.46 : 0.31;
      p.attackStep = this.series;
      p.attack = 0.01;
      const target = nearest(p, this.foes);
      if (target && range(p, target) < 6) {
        p.yaw = angle(p, target);
        if (speed > 0.1) advance(p, p.yaw, max(0, min(0.52, range(p, target) - 2)));
      }
      this.fx('strike', p, { step: this.series, radius: this.series === 3 ? 4.7 : 3.65 });
      for (const f of this.foes) {
        const d = range(p, f),
          full = this.series === 3;
        if (d < (full ? 4.7 : 3.65) + f.radius && (d < 1.65 || full || cos(angle(p, f) - p.yaw) > -0.13))
          this.damage(f, full ? 51 : 29, p, full ? 15 : 4.6, true);
      }
    }
  }
  enemy(f, dt) {
    const boss = f === this.boss,
      heavy = f.kind === 'brute',
      p = this.hero;
    const ally = nearest(f, this.allies);
    const t =
      !boss && !heavy && Number(f.id) % 3 === 0 && ally && range(ally, f) < range(p, f) + 2 ? ally : p;
    if (f.stun > 0) {
      f.stun -= dt;
      f.attack = 0;
      return;
    }
    const d = range(f, t);
    if (f.wind > 0) {
      f.wind = max(0, f.wind - dt);
      f.attack = 0.55 * (1 - f.wind / f.duration);
      if (!f.wind) {
        f.cool = boss ? (this.rage ? 0.48 : 0.96) : 1.24;
        if (boss || heavy) this.fx('slam', f, { radius: f.zone });
        for (const victim of [p, ...this.allies]) {
          if (victim.hp <= 0 || range(f, victim) > f.zone || (victim === p && this.invulnerable > 0))
            continue;
          victim.hp = max(0, victim.hp - (boss ? 24 : heavy ? 16 : 8));
          victim.hit = 1;
          if (victim === p) {
            this.invulnerable = 0.67;
            this.fx('hurt', p);
            advance(p, angle(f, p), 1.1);
          } else if (!victim.hp) {
            victim.dead = 0.01;
            victim.revive = 8;
          }
        }
      }
      return;
    }
    f.attack = f.attack > 0 && f.attack < 1 ? f.attack + dt * 3.6 : 0;
    f.cool = max(0, f.cool - dt);
    f.yaw = angle(f, t);
    if (d > (boss ? 3.6 : heavy ? 2.65 : 1.86)) {
      f.move = 1;
      advance(
        f,
        f.yaw + sin(this.time * 1.7 + f.phase) * 0.16,
        dt * f.speed * (boss && this.rage ? 1.45 : 1),
      );
    } else {
      f.move = 0;
      if (!f.cool) {
        f.zone = boss ? (this.rage ? 5.7 : 4.85) : heavy ? 3.5 : 2.45;
        f.wind = f.duration = boss ? (this.rage ? 0.78 : 1.05) : heavy ? 0.93 : 0.72;
      }
    }
  }
  ally(a, dt) {
    if (!a.hp) {
      a.revive -= dt;
      if (a.revive < 0) {
        a.dead = 0;
        a.hp = a.maxHp;
        a.x = this.hero.x;
        a.z = this.hero.z;
        this.fx('spawn', a);
      }
      return;
    }
    const t = nearest(a, this.foes);
    a.cool -= dt;
    a.attack = a.attack && a.attack < 1 ? a.attack + dt * 2.8 : 0;
    if (!t) return;
    a.yaw = angle(a, t);
    a.move = range(a, t) > 2 ? 1 : 0;
    if (a.move) advance(a, a.yaw, dt * 4.1);
    else if (a.cool < 0) {
      a.attack = 0.01;
      a.cool = 1.15;
      this.damage(t, t === this.boss ? 6 : 16, a, 2, false);
    }
  }
  tick(dt, input) {
    if (this.result) return;
    if (this.finishTime > 0) {
      this.finishTime -= dt;
      this.boss.dead = min(1, this.boss.dead + dt * 1.35);
      if (this.finishTime <= 0) this.result = 'clear';
      return;
    }
    this.time += dt;
    this.chain -= dt;
    if (this.chain <= 0) this.combo = 0;
    this.action(input, dt);
    for (const a of this.allies) this.ally(a, dt);
    if (this.finishTime) return;
    for (const f of this.foes) if (f.hp > 0) this.enemy(f, dt);
    if (!this.hero.hp) {
      this.result = 'fail';
      return;
    }
    const live = [];
    for (const a of this.actors) {
      a.hit = max(0, a.hit - 6.5 * dt);
      if (a.knock > 0) {
        advance(a, a.dir, a.knock * dt);
        a.knock = max(0, a.knock - 45 * dt);
      }
      if (a.dead) {
        a.dead = min(1, a.dead + dt * 2.6);
        continue;
      }
      for (const b of live) {
        const d = range(a, b),
          overlap = a.radius + b.radius - d;
        if (overlap <= 0) continue;
        const dir = d < 0.001 ? a.phase : angle(b, a);
        if (!a.wind) advance(a, dir, overlap * 0.48);
        if (!b.wind) advance(b, dir, -overlap * (b === this.hero ? 0.12 : 0.48));
      }
      live.push(a);
    }
    this.foes = this.foes.filter((f) => f.dead < 1);
    this.loot = this.loot.filter((o) => {
      o.ttl -= dt;
      const d = range(this.hero, o);
      if (d < 3.8 && this.hero.hp < 120) advance(o, angle(o, this.hero), dt * 9);
      if (d < 1.65 && this.hero.hp < 120) {
        this.hero.hp = min(120, this.hero.hp + 18);
        this.fx('pickup', this.hero);
        return false;
      }
      return o.ttl > 0;
    });
    if (!this.phase && this.kills >= this.stage.goal) this.next();
    else if (this.phase === 1) {
      if (this.task === 1) {
        const circle = this.runes[0];
        const path = this.stage.points;
        if (path) {
          // The pool of light moves on the new maps. Its progress pauses if
          // the player steps outside, so the objective cannot be missed.
          const progress = min(1.999, this.progress / 6);
          const at = Math.floor(progress),
            mix = progress - at;
          circle.x = path[at][0] * (1 - mix) + path[at + 1][0] * mix;
          circle.z = path[at][1] * (1 - mix) + path[at + 1][1] * mix;
        }
        if (range(this.hero, circle) <= circle.r) this.progress += dt;
      }
      if (this.task === 2)
        this.runes = this.runes.filter((r) => {
          if (range(this.hero, r) > r.r) return true;
          this.progress++;
          this.power = min(100, this.power + 25);
          this.fx('pickup', r);
          return false;
        });
      if (this.progress >= [2, 12, 3][this.task]) this.next();
    }
    if (this.boss && !this.rage && this.boss.hp < this.boss.maxHp * 0.5) {
      this.rage = true;
      this.fx('rage', this.boss);
    }
    this.clock -= dt;
    if (this.clock <= 0) {
      const cap = this.phase === 2 ? 5 + this.level : this.phase === 1 ? 10 : 15;
      for (let n = 0; n < 3 && this.foes.length < cap; n++) this.spawn();
      this.clock = this.phase === 2 ? 3 : 1.4;
    }
  }
  get score() {
    return max(
      0,
      Math.floor(10000 - this.time * 22) +
        min(this.best, 90) * 20 +
        this.hero.hp * 40 +
        min(this.kills, this.stage.goal + 12) * 60,
    );
  }
}
