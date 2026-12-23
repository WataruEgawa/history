import { updateTurningPoint } from './turning-points.js';
import { createOrders, tickOrders } from './field-orders.js';
import { createFlair, updateFlair, decayFlair } from './flair.js';
import { report } from './orders.js';
import { expeditions } from './expeditions.js';
import { variantStages } from './variants.js';
import { missionFor, objectiveText, advanceMission } from './missions.js';
import { layoutFor } from './layout.js';
import { action, collect, skillFor, land } from './actions.js';
import { ally, enemy } from './tactics.js';
import { advance, angle, constrain, separate } from './navigation.js';
import { encounters, formation, reinforcement, placeObjective, objective, field, HOLD_SECONDS } from './encounters.js';
// Fixed-step arena simulation. Rendering and input depend only on this public state.
export const stages = [
  {
    id: 'jp-honnoji',
    biome: 'kyoto',
    title: '本能寺の変',
    place: '日本・京都',
    year: '1582',
    era: 'AD',
    boss: '明智軍の侍大将',
    subtitle: '炎に沈む都',
    story: '煙の向こうで子どもの声がする。灯籠に火を移し、門までの道を照らそう。',
    goal: 20,
    mission: '明智方の足軽を退けろ',
  },
  {
    id: 'gr-marathon',
    biome: 'marathon',
    title: 'マラトンの戦い',
    place: 'ギリシャ・マラトン',
    year: '490',
    era: 'BC',
    boss: 'ペルシア軍の精鋭隊長',
    subtitle: '蒼海の防衛線',
    story: '平野の先に故郷がある。丘をたどり、浜に残った仲間のもとへ駆けつけよう。',
    goal: 23,
    mission: '海岸でペルシア兵を迎え撃て',
  },
  {
    id: 'mx-fall',
    biome: 'tenochtitlan',
    title: 'テノチティトランの戦い',
    place: 'メキシコ・テノチティトラン',
    year: '1521',
    era: 'AD',
    boss: 'スペイン隊の先鋒',
    subtitle: '湖上に眠る記憶',
    story: '橋が落ちた今、頼れるのは小舟だ。荷を水路へ運び、都の記憶を託そう。',
    goal: 26,
    mission: '湖畔のスペイン隊を退けろ',
  },
  ...expeditions,
  ...variantStages,
];
const { min, max, PI } = Math;
export const STEP = 1 / 60;
export class Battle {
  constructor(index = 0, send = () => {}) {
    this.stage = stages[index];
    this.index = index;
    this.skill = skillFor(this.stage);
    this.skillCool = this.skillBuffer = 0;
    this.linkWindow = this.links = 0;
    this.linkFrom = null;
    this.level = this.stage.level ?? index;
    this.task = this.stage.objective ?? index;
    this.send = send;
    const [mode, , normal, rage] = encounters[this.stage.id];
    this.formation = mode;
    this.mission = missionFor(this.stage);
    this.squad = 0;
    this.rally = 0;
    this.command = 0;
    this.patterns = [normal.split(' '), rage.split(' ')];
    this.obstacles = layoutFor(this.stage.id);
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
    this.clock = 1.1;
    this.rage = false;
    this.result = null;
    this.spawnSeq = 0;
    this.serial = 0;
    this.finishTime = 0;
    this.response = this.emergency = this.buffer = this.attackBuffer = this.burstBuffer = 0;
    this.perfects = this.counters = this.used = this.breaks = this.wounds = 0;
    this.ward = this.haste = this.itemCool = 0;
    this.bag = { mend: 2, ward: 1, haste: 1 };
    this.hazards = [];
    this.nextStrike = this.tide = 0;
    this.nextHazard = 7.2;
    this.hero = this.actor('hero', 0, 8, 120);
    this.allies = [this.actor('ally', -4, 4, 75), this.actor('ally', 4, 4, 75)];
    this.foes = [];
    this.loot = [];
    this.runes = [];
    this.progress = 0;
    for (let i = 0; i < 12 + this.level * 2; i++) this.spawn('soldier', ...formation(this, i), false);
    this.orders = createOrders(this);
    this.flair = createFlair();
    this.aerials = 0;
  }
  actor(kind, x, z, hp) {
    const id = ++this.serial;
    const a = {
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
      skill: 0,
      motion: null,
      hit: 0,
      dead: 0,
      dash: false,
      wind: 0,
      cool: 0.1 + (id % 6) * 0.12,
      stun: 0,
      knock: 0,
      dir: 0,
      speed: kind === 'ally' ? 4.5 : 2.5 + (id % 5) * 0.18,
      phase: id * 1.4,
      radius: kind === 'boss' ? 1.3 : kind === 'guard' ? 0.93 : 0.62,
      vx: 0,
      vz: 0,
      cycle: 0,
      variant: 0,
      flank: id % 2 ? 1 : -1,
      broken: 0,
      stagger: 0,
      roll: 0,
      burst: 0,
      counter: 0,
    };
    constrain(a, this.obstacles);
    return a;
  }
  spawn(kind = 'soldier', x, z, flash = true) {
    if (x === undefined) [x, z] = reinforcement(this);
    const hp = kind === 'boss' ? 2360 + this.level * 365 : kind === 'guard' ? 255 : 52 + this.level * 5;
    const f = this.actor(kind, x, z, hp);
    f.yaw = angle(f, this.hero);
    if (kind === 'boss') {
      this.boss = f;
      f.speed = 3.8;
      f.cool = 0.7;
    }
    if (kind === 'guard') f.speed = 2.65;
    if (kind === 'soldier') {
      const n = ++this.squad;
      const role = n % 8 === 0 ? 'officer' : n % 4 === 1 ? 'runner' : 'foot';
      if (this.foes.filter((o) => o.role === role).length < 3) {
        f.role = role;
        if (role === 'officer') {
          f.hp = f.maxHp = 104 + this.level * 8;
          f.speed = 2.45;
          f.order = 1.25 + (n % 3) * 0.55;
        } else if (role === 'runner') {
          f.speed = 4.05;
          f.cool = 0.7 + (n % 3) * 0.26;
        }
      }
      f.role ??= 'foot';
      // Different initial beats even for troops in the same row. Keep
      // retries reproducible; no random rolls alter reaction windows.
      f.variant = (n + this.index) % 3;
      f.flank = (n * 7 + this.index) % 11 < 5 ? 1 : -1;
      f.delay = flash ? 0 : ((n * 5) % 13) * 0.044 + max(0, -z) * 0.045;
    }
    if (flash) {
      this.fx('spawn', f);
      f.stun = 0.32;
    }
    this.foes.push(f);
    return f;
  }
  get actors() {
    return [this.hero, ...this.allies, ...this.foes];
  }
  get goal() {
    if (!this.phase) return objectiveText(this);
    if (this.phase === 1)
      return [
        (this.stage.taskText || '敵の護衛を倒せ') + '　' + this.progress + ' / 2',
        (this.stage.taskText || '中央の光の環を守れ') + '　' + Math.floor(this.progress) + ' / ' + HOLD_SECONDS + ' 秒',
        (this.stage.taskText || '青い光柱に触れて封印を解け') + '　' + this.progress + ' / 3',
      ][this.task];
    return 'ボスを倒せ';
  }
  fx(type, o, extra = {}) {
    updateFlair(this, type, extra);
    this.send({ type, x: o.x, z: o.z, lift: o.y || 0, yaw: o.yaw, id: o.id, kind: o.kind, ...extra });
  }
  next() {
    this.phase++;
    this.runes = [];
    this.progress = 0;
    this.hero.hp = min(120, this.hero.hp + 22);
    this.hazards = [];
    this.nextHazard = this.phase === 2 ? 7.2 : 3.7;
    if (this.phase === 1) {
      placeObjective(this);
      report(this, 1);
      this.fx('wave', this.hero);
    } else {
      this.runes = [];
      const p = this.hero;
      // The historical units withdraw before the fictional encounter.
      this.foes = this.foes.filter((f) => !f.hp);
      // Cancel unfinished pulses and target locks when the field changes.
      this.pending = this.riposte = null;
      this.linkWindow = this.response = this.skillBuffer = this.burstBuffer = this.attackBuffer = 0;
      this.swing = this.recovery = this.dashTime = p.attack = p.skill = p.counter = p.burst = 0;
      p.dash = false;
      p.roll = p.y = 0;
      p.flight = null;
      for (const a of this.allies) {
        a.target = a.beat = null;
        a.attack = 0;
      }
      this.clock = Infinity;
      this.spawn('boss', p.x > 4 ? -3 : 3, p.z < -3 ? 4 : -7);
      this.fx('boss', this.boss);
    }
  }
  hurt(victim, from, value) {
    const player = victim === this.hero;
    if (player && this.invulnerable > 0) return;
    const dmg = player && this.ward ? Math.ceil(value / 4) : value;
    victim.hp = max(0, victim.hp - dmg);
    victim.hit = 1;
    victim.dir = angle(from, victim);
    victim.impact = min(1, dmg / 20);
    if (player) {
      this.invulnerable = 0.66;
      this.emergency = 0.58;
      this.wounds++;
      this.linkWindow = 0;
      this.fx('hurt', victim, { dir: victim.dir, value: dmg, ward: !!this.ward });
      if (!this.ward) {
        victim.knock = 9;
      }
    } else if (!victim.hp) {
      victim.dead = 0.01;
      victim.revive = 8;
    }
  }
  damage(f, dmg, from, force, byPlayer, move) {
    if (f.hp <= 0) return;
    f.hit = 1;
    if (f.broken) dmg = Math.round(dmg * 1.55);
    else if (this.time < f.wardUntil) dmg = Math.ceil(dmg * 0.65);
    f.hp = max(0, f.hp - dmg);
    f.dir = angle(from, f);
    f.impact = min(1, dmg / 68);
    f.reaction = move || 'assist';
    if (f.kind === 'soldier') {
      if (f.ordering) {
        f.ordering = false;
        f.order = 2.5;
      }
      f.rush = 0;
      f.wind = 0;
      f.stun = 0.32;
      f.knock = force;
    } else {
      if (f.kind === 'guard' && !f.wind) f.knock = force * 0.28;
      if (f.hp && byPlayer && !f.broken) {
        f.stagger +=
          { counter: 52, burst: 27, finisher: 11, normal: 3, skill: this.skill.stagger ?? 15 }[move] || 0;
        if (f.stagger >= 100) {
          this.breaks++;
          f.stagger = f.wind = f.attack = f.rush = 0;
          f.broken = 2.45;
          f.cool = 0.48;
          this.fx('break', f);
        }
      }
    }
    this.fx('hit', f, { dir: f.dir, value: dmg, byPlayer, move });
    if (byPlayer) {
      this.combo++;
      this.chain = 2.2;
      this.best = max(this.best, this.combo);
      const before = this.power;
      if (move !== 'burst' && move !== 'skill' && dmg < 100) this.power = min(100, this.power + 4);
      if (before < 100 && this.power >= 100) this.fx('charge', this.hero);
    }
    if (f.hp) return;
    f.dead = 0.001;
    f.wind = f.attack = 0;
    this.kills++;
    this.fx('vanish', f);
    if (f.kind === 'guard' && this.phase === 1 && !this.task) {
      this.progress++;
      this.fx('step', f);
    }
    if (f.kind === 'boss') {
      this.finishTime = 1;
      this.fx('burst', f, { radius: 8 });
      return;
    }
    if (this.kills % 7 === 0 || f.kind === 'guard') {
      const item =
        f.kind === 'guard' ? 'mend' : [null, 'haste', 'ward', 'mend'][Math.floor(this.kills / 7 - 1) % 4];
      this.loot.push({ x: f.x, z: f.z, ttl: 16, yaw: 0, item });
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
    decayFlair(this, dt);
    this.rally = max(0, this.rally - dt);
    this.chain -= dt;
    if (this.chain <= 0) this.combo = 0;
    action(this, input, dt);
    for (const a of this.allies) ally(this, a, dt);
    if (this.finishTime) return;
    for (const f of this.foes) if (f.hp > 0) enemy(this, f, dt);
    field(this, dt);
    updateTurningPoint(this, dt);
    if (!this.hero.hp) {
      this.result = 'fail';
      return;
    }
    const live = [];
    for (const a of this.actors) {
      land(a, dt);
      a.hit = max(0, a.hit - 6.5 * dt);
      if (a.knock > 0) {
        advance(a, a.dir, a.knock * dt, this.obstacles);
        a.knock = max(0, a.knock - 45 * dt);
      }
      if (a.dead) {
        a.dead = min(1, a.dead + dt * 2.6);
        continue;
      }
      for (const b of live) separate(a, b, this.obstacles);
      live.push(a);
    }
    this.foes = this.foes.filter((f) => f.dead < 1);
    collect(this, dt);
    if (!this.phase) advanceMission(this, dt);
    else if (this.phase === 1) objective(this, dt);
    if (this.boss?.hp && !this.rage && this.boss.hp < this.boss.maxHp * 0.5) {
      this.rage = true;
      this.boss.cycle = 0;
      this.fx('rage', this.boss);
    }
    this.clock -= dt;
    if (this.clock <= 0) {
      const cap = this.phase === 1 ? 9 : 15;
      for (let n = 0; n < 3 && this.foes.length < cap; n++) this.spawn();
      this.clock = this.phase === 1 ? 2.35 : 1.55;
    }
    tickOrders(this, dt);
  }
  get score() {
    return max(
      0,
      Math.floor(10000 - this.time * 22) +
        min(this.best, 90) * 20 +
        this.hero.hp * 40 +
        min(this.kills, this.stage.goal + 12) * 60 +
        this.perfects * 220 +
        this.counters * 130 +
        this.breaks * 250 +
        (this.orders.bonus || 0),
    );
  }
}
