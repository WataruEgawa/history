import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { Battle, stages, STEP } from '../assets/game/battle.js';
import { army } from '../assets/game/armies.js';
import { dialogue, conversation } from '../assets/game/lines.js';
import { threatens } from '../assets/game/zones.js';
import { advance, range, steer } from '../assets/game/navigation.js';
import { cameraArm, followAngle, panPoint, screenToWorld } from '../assets/game/view.js';
import { recordFor } from '../assets/game/history.js';
import { encounters } from '../assets/game/encounters.js';
import { ITEMS, ROLL } from '../assets/game/actions.js';
import { cast, dispatch } from '../assets/game/cast.js';
import { advanceMission } from '../assets/game/missions.js';

function arena(index = 0) {
  const events = [];
  const game = new Battle(index, (e) => events.push(e));
  game.foes = [];
  game.allies = [];
  game.clock = game.nextHazard = Infinity;
  const tick = (input = {}, frames = 1) => {
    while (frames-- > 0) game.tick(STEP, input);
  };
  return { game, hero: game.hero, events, tick };
}
function warning(game, delay = 0.15) {
  const f = game.spawn('guard', 0, 6, false);
  Object.assign(f, { wind: delay, duration: 0.95, shape: 'disc', zone: 3.8, damage: 16 });
  return f;
}

test('every stage has its own hero, military portrayal, art, dialogue and two move lists', () => {
  for (const list of [
    stages.map((s) => army(s).call),
    stages.map((s) => recordFor(s).hero),
    stages.map((s) => army(s).soldier),
    stages.map((s) => encounters[s.id][1]),
    stages.map((s) => encounters[s.id][4]),
  ])
    assert.equal(new Set(list).size, stages.length);
  for (const stage of stages) {
    const { hero } = recordFor(stage);
    const transcript = Array.from({ length: 8 }, (_, i) => dialogue(stage, hero, i));
    assert.equal(transcript[0].name, army(stage).soldier);
    assert.equal(transcript[3].name, stage.boss);
    assert.equal(transcript[6].name, hero);
    assert.equal(new Set(transcript.map((x) => x.face)).size, 3);
    for (const line of transcript) {
      assert.ok(line.text && !/影兵|影の軍勢/.test(line.text));
      assert.ok(existsSync(new URL('../' + line.face, import.meta.url)));
    }
    assert.ok(army(stage).url.startsWith('https://'));
  }
});
test('log only records displayed text once, and boss lines supersede old queued instructions', () => {
  const talk = conversation(stages[0], '近習');
  talk.add(0, 0);
  talk.add(1, 0);
  assert.equal(talk.update(0).name, '明智方の足軽');
  talk.update(0.1);
  talk.add(3, 0.3, true);
  assert.equal(talk.update(1).name, stages[0].boss);
  assert.equal(talk.update(9), undefined);
  assert.equal(talk.log.length, 2);
});
test('the roll interrupts a strike before its hit frame and ends at the intended distance', () => {
  const { game, tick, hero } = arena();
  const f = game.spawn('soldier', 0, 5, false);
  tick({ attack: true });
  assert.equal(f.hp, f.maxHp);
  assert.ok(game.pending);
  tick({ x: 1, dash: true });
  tick({}, Math.ceil(ROLL / STEP));
  assert.ok(!game.pending && !hero.dash && !hero.attack);
  assert.equal(f.hp, f.maxHp);
  assert.ok(Math.abs(hero.x - 4.8) < 0.001);
});
test('emergency escape breaks cooldown once after an actual hit', () => {
  const { game, tick, hero, events } = arena();
  game.cool = 0.6;
  warning(game, STEP);
  tick();
  assert.equal(hero.hp, 104);
  assert.ok(game.emergency > 0);
  tick({ dash: true });
  assert.equal(game.emergency, 0);
  tick({}, 25);
  tick({ dash: true });
  assert.deepEqual(
    events.filter((e) => e.type === 'evade' || e.type === 'dash').map((e) => e.type),
    ['dash', 'evade'],
  );
  assert.equal(hero.knock, 0);
});
test('one early tap on ANY frame of a perfect roll queues exactly one riposte', () => {
  for (let frame = 0; frame <= 22; frame++) {
    const { game, hero, events, tick } = arena();
    const f = warning(game, 0.11);
    for (let i = 0; i < 65; i++) tick({ dash: i === 0, attack: i === frame });
    assert.equal(hero.hp, hero.maxHp);
    assert.equal(game.perfects, 1);
    assert.equal(game.counters, 1);
    assert.equal(events.filter((e) => e.type === 'counter').length, 1);
    assert.equal(f.maxHp - f.hp, 116);
    assert.equal(f.stagger, 52);
  }
});
test('a late cooldown tap is buffered, an early one expires', () => {
  for (const [delay, roll] of [
    [0.12, true],
    [0.35, false],
  ]) {
    const { game, tick, events } = arena();
    game.cool = delay;
    tick({ dash: true });
    tick({}, 25);
    assert.equal(
      events.some((e) => e.type === 'dash'),
      roll,
    );
  }
});
test('straight danger lanes and the safe centre of a ring are not full discs', () => {
  const origin = { x: 0, z: 0, yaw: 0, zone: 8, wind: 0.1, inner: 2, halfWidth: 1.5, arc: Math.PI / 4 };
  const inArea = (shape, x, z) => threatens({ ...origin, shape }, { x, z });
  assert.ok(inArea('line', 1.5, 8));
  assert.ok(!inArea('line', 1.51, 7));
  assert.ok(!inArea('line', 0, -2));
  assert.ok(inArea('sector', 1, 3));
  assert.ok(!inArea('sector', 3, 1));
  assert.ok(!inArea('ring', 0, 1.999));
  assert.ok(inArea('ring', 0, 2));
  assert.ok(!inArea('ring', 0, 8.01));
});
test('no-stick dodge leaves a lane, avoids a wall and does not claim a false perfect', () => {
  const { game, tick, hero } = arena();
  game.hazards = [
    {
      kind: 'echo',
      x: 0,
      z: -2,
      yaw: 0,
      wind: 0.41,
      duration: 1.6,
      shape: 'line',
      zone: 20,
      halfWidth: 1.55,
    },
  ];
  tick({ dash: true });
  tick({}, 31);
  assert.ok(Math.abs(hero.x) > 1.55);
  assert.equal(hero.hp, 120);
  assert.equal(game.perfects, 0);
  const other = arena();
  other.hero.z = 15.85;
  other.hero.yaw = 0;
  other.tick({ dash: true, z: 1 });
  other.tick({}, 24);
  assert.ok(range(other.hero, { x: 0, z: 15.85 }) > 3.1);
});
test('three consumables never waste a full heal, duplicate a buff or overflow inventory', () => {
  const { game, tick, hero } = arena();
  assert.equal(Object.keys(ITEMS).length, 3);
  tick({ item: 'mend' });
  assert.equal(game.bag.mend, 2);
  hero.hp = 38;
  tick({ item: 'mend' });
  assert.equal(hero.hp, 88);
  tick({ item: 'ward' });
  assert.equal(game.ward, 0);
  tick({}, 30);
  tick({ item: 'ward' });
  assert.equal(game.ward, 6);
  warning(game, STEP);
  tick();
  assert.equal(hero.hp, 84);
  game.foes = [];
  game.bag.ward = 1;
  tick({}, 30);
  tick({ item: 'ward' });
  assert.equal(game.bag.ward, 1);
  tick({ item: 'haste' });
  assert.equal(game.haste, 8);
  const x = hero.x;
  tick({ x: 1 });
  assert.ok(hero.x - x > 7.8 * STEP);
  tick({}, 500);
  assert.equal(game.ward, 0);
  assert.equal(game.haste, 0);
  game.loot = Array.from({ length: 4 }, () => ({ x: hero.x, z: hero.z, ttl: 2, item: 'haste' }));
  tick();
  assert.equal(game.bag.haste, 3);
  assert.equal(game.loot.length, 1);
});
test('an officer can be interrupted, and no order awards a false perfect', () => {
  for (const interrupt of [true, false]) {
    const { game, tick, hero } = arena();
    const f = game.spawn('soldier', 0, 5, false);
    Object.assign(f, { role: 'officer', order: 0, delay: 0 });
    tick();
    assert.ok(f.ordering);
    tick({}, 60);
    assert.ok(!threatens(f, hero));
    if (interrupt) tick({ attack: true });
    tick({}, 15);
    assert.equal(!!game.rally, !interrupt);
    assert.equal(f.ordering, false);
  }
});
test('stagger cancels a boss attack and increases damage only while exposed', () => {
  const { game, hero, tick } = arena();
  const boss = game.spawn('boss', 0, 5, false);
  boss.wind = 1;
  boss.stagger = 49;
  game.damage(boss, 116, hero, 0, true, 'counter');
  assert.equal(boss.wind, 0);
  assert.ok(boss.broken > 2);
  const hp = boss.hp;
  game.damage(boss, 29, hero, 0, true, 'normal');
  assert.equal(hp - boss.hp, 45);
  tick({}, 150);
  assert.equal(boss.broken, 0);
  assert.equal(game.breaks, 1);
});
test('squads can round obstacles without penetrating them, and stay inside the arena', () => {
  for (const [i] of stages.entries()) {
    const { game } = arena(i);
    for (const [x, z] of game.mission.path)
      for (const b of game.obstacles) assert.ok(range({ x, z }, b) > b.r + 1);
    const b = game.obstacles[0];
    const f = game.spawn('soldier', b.x - 4, b.z, false);
    const goal = { x: b.x + 4, z: b.z };
    for (let j = 0; j < 310 && range(f, goal) > 0.3; j++) {
      steer(f, goal, 3, STEP, game.obstacles);
      assert.ok(range(f, b) >= b.r + f.radius * 0.76 - 1e-6);
    }
    assert.ok(range(f, goal) < 0.5, game.stage.id);
    advance(f, 0, 60, game.obstacles);
    assert.ok(Math.hypot(f.x, f.z) < 16);
  }
});
test('camera arm stays inside the city wall and inputs match the screen and audio axes', () => {
  const hero = { x: 0, z: -15.9 };
  for (let i = 0; i < 360; i += 3) {
    const a = (i * Math.PI) / 180;
    const arm = cameraArm(hero.x, hero.z, a, 9);
    assert.ok(arm > 1 && Math.hypot(hero.x + arm * Math.sin(a), hero.z + arm * Math.cos(a)) < 17.351);
    const right = screenToWorld({ x: 1, z: 0, attack: true }, a);
    const p = panPoint({ x: hero.x + right.x, z: hero.z + right.z }, hero, a);
    assert.ok(Math.abs(p.x - 1) < 1e-6 && Math.abs(p.z - hero.z) < 1e-6 && right.attack);
    const angle = followAngle(a, hero, { x: 1, z: 2 }, STEP);
    assert.ok(Math.abs(angle - a) <= 2.38 * STEP + 1e-6);
  }
});

test('all named historical figures have unique static portraits and references', () => {
  const roster = stages.flatMap(cast);
  assert.equal(roster.length, 35);
  assert.equal(new Set(roster.map((p) => p.name)).size, roster.length);
  assert.equal(new Set(roster.map((p) => p.face)).size, roster.length);
  for (const stage of stages) {
    for (const person of cast(stage)) {
      assert.ok(person.name && person.role && person.bio && person.message);
      assert.ok(existsSync(new URL('../' + person.face, import.meta.url)));
      assert.match(person.source || recordFor(stage).sources[0], /^https:/);
    }
    for (const n of [0, 1]) assert.ok(dispatch(stage, n).name.includes(cast(stage)[n].name));
  }
});
test('each stage has reachable routes and issues each report once, with a real gameplay effect', () => {
  for (const [i, stage] of stages.entries()) {
    const { game, events } = arena(i);
    game.kills = stage.goal;
    for (let j = 0; j < 7; j++) advanceMission(game, STEP);
    assert.equal(events.filter((e) => e.type === 'report').length, 1);
    assert.ok(game.runes.length);
    game.next();
    const reports = events.filter((e) => e.type === 'report');
    assert.deepEqual(
      reports.map((e) => e.person),
      [0, 1],
    );
    assert.ok(reports.every((e) => e.effect));
    assert.ok(game.ward || game.haste || game.power > 24 || game.rally);
  }
});
