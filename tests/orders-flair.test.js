import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, stages, STEP } from '../assets/game/battle.js';
import { range } from '../assets/game/navigation.js';
import { orderHint, rewards } from '../assets/game/field-orders.js';
import { grades } from '../assets/game/flair.js';

// Leave the simulation, inputs, orders, and companions running. Remove random
// contact with the crowd while checking the optional route in isolation.
function field(index = 0) {
  const events = [];
  const g = new Battle(index, (e) => events.push(e));
  g.foes = [];
  g.clock = g.nextHazard = Infinity;
  const tick = (count = 1, input = {}) => {
    for (let i = 0; i < count; i++) g.tick(STEP, input);
  };
  const visit = ({ x, z }) => Object.assign(g.hero, { x, z });
  const couriers = () => events.filter((e) => e.type === 'courier');
  return { g, o: g.orders, events, couriers, visit, tick };
}

test('twelve distinct orders have open sites separated from the main route', () => {
  const titles = new Set();
  const types = new Set();
  for (const [i, stage] of stages.entries()) {
    const { g, o } = field(i);
    titles.add(o.title);
    types.add(o.type);
    assert.ok(o.request && o.reply && o.request !== o.reply);
    assert.ok(range(...o.sites) > 10, stage.id);
    for (const site of o.sites) {
      assert.ok(Math.hypot(site.x, site.z) < 15.9, stage.id);
      for (const obstacle of g.obstacles) assert.ok(range(obstacle, site) > obstacle.r + 1.5, stage.id);
      for (const [x, z] of g.mission.path) assert.ok(range({ x, z }, site) > 4, stage.id);
    }
  }
  assert.equal(titles.size, stages.length);
  assert.deepEqual(types, new Set(['rescue', 'carry', 'signal']));
});

for (const [index, stage] of stages.entries()) {
  test(stage.id + ': the courier offers one optional task and rewards it once', () => {
    const { g, o, tick, visit, events, couriers } = field(index);
    assert.equal(orderHint(g), '');
    tick(330);
    assert.equal(o.state, 'waiting');
    assert.equal(couriers().length, 0);
    tick(30);
    assert.equal(o.state, 'active');
    assert.equal(o.target, o.sites[0]);
    assert.equal(couriers().length, 1);
    assert.equal(couriers()[0].effect, orderHint(g));
    assert.ok(orderHint(g).length);
    assert.equal(o.bonus, 0);

    if (o.type === 'rescue') {
      g.hero.hp = 50;
      g.allies[0].hp = 54;
      g.hurt(g.allies[1], g.hero, 120);
      visit(o.target);
      tick(40);
      assert.ok(o.charge > 0 && o.charge < 1);
      assert.match(orderHint(g), /%/);
      visit({ x: 0, z: 0 });
      tick(110);
      assert.match(orderHint(g), /旗に戻る/);
      assert.equal(o.state, 'active');
      assert.equal(g.hero.hp, 50);
      visit(o.target);
      tick(106);
      assert.equal(g.hero.hp, 90);
      assert.ok(g.allies.every((a) => a.hp === a.maxHp));
    } else if (o.type === 'carry') {
      const firstHint = orderHint(g);
      g.power = index === 1 ? 76 : 24;
      const before = g.power;
      visit(o.sites[1]);
      tick();
      assert.equal(o.step, 0);
      visit(o.sites[0]);
      tick(10);
      assert.equal(o.step, 1);
      assert.notEqual(orderHint(g), firstHint);
      assert.equal(o.target, o.sites[1]);
      assert.equal(events.filter((e) => e.type === 'parcel').length, 1);
      assert.equal(g.power, before);
      visit(o.sites[1]);
      tick();
      assert.equal(g.power, Math.min(100, before + 50));
    } else {
      assert.ok(orderHint(g).includes(g.skill.name));
      visit(o.target);
      tick(1, { skill: true });
      assert.equal(o.state, 'active');
      tick(1, { dash: true, x: 1 });
      tick(Math.ceil(g.skill.cooldown / STEP));
      assert.equal(o.state, 'active');
      assert.equal(g.ward, 0);
      // Launch from the flag. A rush can finish well beyond the circle.
      visit(o.target);
      tick(1, { skill: true });
      for (let i = 0; i < 40 && o.state === 'active'; i++) tick();
      assert.equal(g.ward, 8);
      assert.equal(g.haste, 8);
    }

    assert.equal(o.state, 'complete');
    assert.equal(o.target, null);
    assert.equal(orderHint(g), '');
    assert.equal(g.phase, 0);
    assert.equal(g.mission.started, false);
    assert.equal(o.bonus, 1200);
    const noBonus = Object.create(g);
    noBonus.orders = { ...o, bonus: 0 };
    assert.equal(g.score - noBonus.score, 1200);
    tick(100);
    assert.deepEqual(
      couriers().map((e) => e.done),
      [false, true],
    );
    assert.equal(couriers()[1].effect, rewards[o.type]);
    assert.deepEqual(o.log, [o.request, o.reply]);
    g.next();
    g.next();
    tick();
    assert.equal(o.state, 'complete');
    assert.equal(o.bonus, 1200);
    assert.equal(couriers().length, 2);
  });
}

test('boss entrance ends unclaimed offers without blocking the story or issuing rewards', () => {
  for (const [i] of stages.entries()) {
    for (const opened of [false, true]) {
      const { g, o, tick, couriers } = field(i);
      if (opened) tick(360);
      g.next();
      g.next();
      tick();
      assert.ok(g.boss);
      assert.equal(o.state, 'missed');
      assert.equal(o.target, null);
      assert.equal(o.bonus, 0);
      assert.equal(orderHint(g), '');
      assert.equal(couriers().length, Number(opened));
    }
  }
});

test('crowd hits score once, other actors and objective effects never count', () => {
  const { g, tick } = field();
  const f = g.spawn('guard', 0, 5, false);
  g.fx('hit', f, { move: 'normal', byPlayer: false });
  g.fx('hit', f, { byPlayer: true });
  g.fx('strike', g.hero, { step: 1 });
  assert.equal(g.flair.value, 0);
  g.spawn('guard', 1, 5, false);
  tick(1, { attack: true });
  tick(10);
  assert.equal(g.combo, 2);
  assert.deepEqual(g.flair.moves, ['normal']);
  assert.equal(grades[g.flair.rank], 'C');
  assert.ok(g.flair.highlight > g.time);
});

test('a buffered burst on the contact frame still counts as a different move', () => {
  const { g, tick } = field();
  g.spawn('guard', 0, 5, false);
  g.power = 100;
  tick(1, { attack: true });
  tick(1, { burst: true });
  tick(10);
  assert.equal(g.links, 1);
  assert.deepEqual(g.flair.moves, ['normal', 'burst', 'link']);
});

test('repetition earns less and a single loop cannot reach top ranks', () => {
  const { g, tick } = field();
  function hit(move) {
    g.fx('hit', g.hero, { move, byPlayer: true });
    tick(12);
  }
  hit('normal');
  const first = g.flair.value;
  hit('normal');
  assert.ok(g.flair.value > first && g.flair.value < first * 2);
  for (let n = 0; n < 50; n++) hit(n % 3 === 2 ? 'finisher' : 'normal');
  assert.equal(grades[g.flair.best], 'B');
  assert.equal(g.flair.moves.length, 7);
  assert.equal(new Set(g.flair.moves).size, 2);
});

test('varied play reaches S⁺, ranks react to damage and decay preserves the best grade', () => {
  const { g, tick } = field();
  for (let i = 0; i < 2; i++) {
    for (const move of ['normal', 'finisher', 'perfect', 'counter', 'break', 'skill', 'link', 'burst']) {
      const isHit = ['normal', 'finisher', 'counter', 'skill', 'burst'].includes(move);
      g.fx(isHit ? 'hit' : move, g.hero, { byPlayer: true, move });
      tick(12);
    }
  }
  const f = g.flair;
  assert.equal(grades[f.rank], 'S⁺');
  const before = f.value;
  tick(160);
  assert.equal(f.value, before);
  g.fx('hurt', g.hero, { ward: true });
  assert.equal(f.value, before);
  g.fx('hurt', g.hero, { ward: false });
  assert.ok(f.rank < f.best && f.value > 0);
  const after = f.value;
  tick(70);
  assert.ok(f.value < after && f.value > 0);
  tick(300);
  assert.equal(f.value, 0);
  assert.equal(f.rank, 0);
  assert.equal(grades[f.best], 'S⁺');
});
