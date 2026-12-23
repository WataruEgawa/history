import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, stages, STEP } from '../assets/game/battle.js';
import { skillFor } from '../assets/game/actions.js';
import { range } from '../assets/game/navigation.js';
import { threatens } from '../assets/game/zones.js';

function practice(id = 'jp-honnoji', companions = false) {
  const events = [];
  const g = new Battle(
    stages.findIndex((s) => s.id === id),
    (e) => events.push(e),
  );
  g.foes = [];
  if (!companions) g.allies = [];
  g.clock = g.nextHazard = Infinity;
  const tick = (count = 1, input = {}) => {
    for (let i = 0; i < count; i++) g.tick(STEP, input);
  };
  const target = (x = 0, z = 5) => {
    const f = g.spawn('guard', x, z, false);
    f.stun = 12;
    return f;
  };
  const cast = () => {
    tick(1, { skill: true });
    tick(26);
  };
  return { g, tick, events, target, cast };
}

test('each witness has a distinct three-beat rhythm and independent special cooldown', () => {
  const chains = new Set(),
    names = new Set();
  for (const stage of stages) {
    const { g, tick, events } = practice(stage.id);
    const s = skillFor(stage);
    names.add(s.name);
    assert.ok(s.effect && s.cooldown > 0);
    tick(90, { attack: true });
    const sequence = events.filter((e) => e.type === 'strike').slice(0, 3);
    assert.deepEqual(
      sequence.map((e) => e.step),
      [1, 2, 3],
    );
    chains.add(sequence.map((e) => e.motion).join('/'));
    tick(45);
    tick(1, { skill: true });
    assert.equal(g.skillCool, s.cooldown);
    assert.equal(g.hero.motion, s.motion);
    assert.equal(g.hero.skill, 1);
    tick(90, { skill: true });
    assert.equal(events.filter((e) => e.type === 'skill' && !e.repeat).length, 1);
    assert.ok(g.skillCool > 0 && g.skillCool < s.cooldown);
  }
  assert.equal(chains.size, 12);
  assert.equal(names.size, stages.length);
});

test('contact links have a single reward across multiple foes and a buffered instant finisher', () => {
  const { g, events, target, tick } = practice();
  target(-1);
  target(1);
  tick(1, { attack: true });
  tick(1, { skill: true }); // already queued before the normal hit
  tick(5);
  assert.equal(g.hero.skill, 1);
  tick(1, { attack: true });
  tick(32);
  assert.deepEqual(
    events.filter((e) => e.type === 'link').map((e) => [e.from, e.to, e.bonus]),
    [
      ['normal', 'skill', 8],
      ['skill', 'finisher', 8],
    ],
  );
  assert.equal(g.links, 2);
  assert.equal(g.hero.attackStep, 3);
  assert.equal(g.combo, 6);
});

test('missed or interrupted moves cannot earn a link, even on the next attack', () => {
  const { g, events, tick, target } = practice();
  tick(1, { skill: true });
  tick(20);
  assert.equal(g.linkWindow, 0);
  const foe = target();
  tick(25, { attack: true });
  assert.equal(g.hero.attackStep, 1);
  g.skillCool = 0;
  tick(1, { skill: true });
  const hp = foe.hp;
  tick(1, { dash: true, x: 1 });
  tick(25);
  assert.equal(foe.hp, hp);
  assert.equal(g.hero.skill, 0);
  assert.equal(g.pending, null);
  assert.equal(events.filter((e) => e.type === 'link').length, 0);
});

test('a delayed second wave waits, can be cancelled and does not double-credit the link', () => {
  for (const cancel of [false, true]) {
    const { g, tick, target, events } = practice('jp-bunei');
    const foe = target();
    tick(1, { attack: true });
    tick(8);
    tick(1, { skill: true });
    tick(11);
    const hp = foe.hp;
    assert.equal(g.links, 1);
    tick(1, { dash: cancel });
    tick(20);
    assert.equal(hp - foe.hp, cancel ? 0 : g.skill.damage);
    assert.equal(events.filter((e) => e.type === 'skill' && e.repeat).length, cancel ? 0 : 1);
    assert.equal(g.links, 1);
  }
});

test('ward, acceleration and team recovery do not consume any inventory', () => {
  const sea = practice('gr-marathon');
  sea.cast();
  assert.ok(sea.g.ward > 2.5 && sea.g.bag.ward === 1);
  const sand = practice('in-panipat');
  sand.cast();
  assert.ok(sand.g.haste > 3.5 && sand.g.bag.haste === 1);
  const spring = practice('et-adwa', true);
  spring.g.hero.hp = 44;
  spring.g.allies[0].hp = 16;
  spring.cast();
  assert.equal(spring.g.hero.hp, 74);
  assert.equal(spring.g.allies[0].hp, 46);
  assert.equal(spring.g.allies[1].hp, spring.g.allies[1].maxHp);
  assert.equal(spring.g.bag.mend, 2);
});

test('companions can return early or project a wave beyond the hero’s own reach', () => {
  const thread = practice('gb-hastings', true);
  const companion = thread.g.allies[0];
  thread.g.hurt(companion, thread.g.hero, 120);
  assert.equal(companion.hp, 0);
  thread.cast();
  assert.equal(companion.hp, companion.maxHp);
  const chorus = practice('fr-alesia', true);
  const f = chorus.target(-4, 1);
  assert.ok(range(chorus.g.hero, f) > chorus.g.skill.radius + f.radius);
  chorus.cast();
  assert.equal(f.maxHp - f.hp, chorus.g.skill.damage);
});

test('attraction, silence and stagger affect different target types', () => {
  const tide = practice('tn-carthage');
  const soldier = tide.g.spawn('soldier', 0, 1, false);
  soldier.stun = 2;
  tide.cast();
  assert.ok(range(soldier, tide.g.hero) < 4);
  const ink = practice('iq-mongols');
  ink.g.rally = 2;
  ink.cast();
  assert.equal(ink.g.rally, 0);
  assert.equal(ink.g.power, 54);
  const bell = practice('tr-istanbul');
  const guard = bell.target();
  guard.stagger = 45;
  bell.cast();
  assert.ok(guard.broken > 2);
});

test('a rush can seek a target or follow the stick and refresh the roll', () => {
  const eagle = practice('mx-fall');
  const f = eagle.target(0, 0);
  eagle.cast();
  assert.ok(range(eagle.g.hero, f) < 3);
  assert.equal(f.maxHp - f.hp, eagle.g.skill.damage);
  const cloud = practice('pe-cajamarca');
  cloud.g.cool = 0.86;
  cloud.tick(1, { x: 1, skill: true });
  cloud.tick(20);
  assert.ok(cloud.g.hero.x > 4 && cloud.g.hero.x < 5);
  assert.equal(cloud.g.cool, 0);
});

test('every troop role alternates three real, fixed and readable warning shapes', () => {
  for (const role of ['foot', 'runner', 'officer', 'guard']) {
    const { g, tick } = practice();
    const f = g.spawn(role === 'guard' ? 'guard' : 'soldier', 0, 6, false);
    if (role !== 'guard') f.role = role;
    f.order = Infinity;
    f.cool = f.delay = 0;
    const shapes = new Set();
    for (let frame = 0; frame < 12 / STEP && shapes.size < 3; frame++) {
      tick();
      if (!f.wind || f.ordering || f.wind !== f.duration) continue;
      assert.ok(f.duration >= 0.68 && f.motion);
      assert.ok(threatens(f, g.hero));
      shapes.add(f.shape);
      const start = [f.x, f.z, f.yaw];
      tick(8);
      assert.deepEqual([f.x, f.z, f.yaw], start);
    }
    assert.equal(shapes.size, 3, role);
  }
});

test('companions start different actions and resolve only on the contact frame', () => {
  const { g, tick, target } = practice('jp-honnoji', true);
  const foes = [target(-4, 2), target(4, 2)];
  for (const ally of g.allies) ally.cool = 0;
  tick();
  assert.deepEqual(
    g.allies.map((a) => a.motion),
    ['sweep', 'rush'],
  );
  assert.ok(foes.every((f) => f.hp === f.maxHp));
  tick(14);
  assert.ok(foes.every((f) => f.hp < f.maxHp));
});

test('one skill tap during a missed third strike is still accepted but grants no link', () => {
  const { g, events, tick } = practice('gr-marathon');
  for (let i = 0; i < 60 && g.series !== 3; i++) tick(1, { attack: true });
  assert.equal(g.hero.attackStep, 3);
  tick(1, { skill: true });
  tick(40);
  assert.equal(events.filter((e) => e.type === 'skill').length, 1);
  assert.equal(g.links, 0);
});

test('a late follow-up returns to the first beat rather than receiving the linked finisher', () => {
  const { g, cast, target, tick } = practice();
  target();
  cast();
  tick(20);
  tick(1, { attack: true });
  assert.equal(g.hero.attackStep, 1);
  assert.equal(g.links, 0);
});

test('troops start at different times, then commit to different approaches', () => {
  for (const [i, stage] of stages.entries()) {
    const g = new Battle(i);
    const opening = g.foes.map((f) => f.delay);
    assert.ok(new Set(opening).size > 6, stage.id);
    for (let j = 0; j < 75; j++) g.tick(STEP, {});
    const drifts = g.foes.map((f) => f.drift).filter(Number.isFinite);
    assert.ok(Math.min(...drifts) < -0.2 && Math.max(...drifts) > 0.2, stage.id);
  }
});

test('a contact link lifts the witness for a single aerial follow-up in each chapter', () => {
  for (const { id } of stages) {
    const { g, tick, events, target } = practice(id);
    const f = target();
    f.hp = f.maxHp = 10000;
    f.knock = 0;
    tick(1, { attack: true });
    tick(1, { skill: true });
    let peak = 0;
    for (let i = 0; i < 72; i++) {
      tick(1, { attack: true });
      peak = Math.max(peak, g.hero.y);
      assert.ok(g.hero.y >= 0 && g.hero.y < 1);
    }
    assert.ok(peak > 0.9, id);
    assert.equal(g.hero.y, 0, id);
    assert.equal(g.aerials, 1, id);
    assert.equal(events.filter((e) => e.type === 'aerial').length, 1);
  }
});
test('a roll cancels a mid-air follow-up and settles on the ground', () => {
  const { g, tick, events } = practice();
  const soldier = g.spawn('soldier', 0, 5, false);
  soldier.hp = soldier.maxHp = 600;
  soldier.stun = 2;
  tick(1, { attack: true });
  tick(1, { skill: true });
  tick(22);
  assert.ok(g.hero.y > 0 && soldier.y > 0);
  tick(1, { dash: true, x: 1 });
  tick(44);
  assert.equal(g.hero.y, 0);
  assert.equal(soldier.y, 0);
  assert.equal(
    events.some((e) => e.type === 'aerial'),
    false,
  );
});
