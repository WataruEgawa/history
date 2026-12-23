import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle, stages, STEP } from '../assets/game/battle.js';
import { byId } from '../atlas.js';

const idle = { x: 0, z: 0, attack: false, dash: false, burst: false };
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Play through the public controls, including each stage's intermediate objective.
function controls(game) {
  const { hero, foes, runes, boss } = game;
  const targets = runes.length ? runes : boss?.hp ? [boss] : foes.filter((f) => f.hp);
  const [target] = [...targets].sort((a, b) => distance(hero, a) - distance(hero, b));
  const d = target ? distance(hero, target) : 0;
  const move = d > (runes.length ? 0.2 : 1.85);
  const dash = foes.some(
    (f) => f.hp && f.kind !== 'soldier' && f.wind > 0 && f.wind <= 0.22 && distance(hero, f) < f.zone,
  );
  return {
    x: move ? (target.x - hero.x) / d : 0,
    z: move ? (target.z - hero.z) / d : 0,
    attack: true,
    burst: true,
    dash,
  };
}

test('all historical arenas point to distinct atlas events with matching years', () => {
  assert.equal(stages.length, 12);
  assert.equal(new Set(stages.map((s) => s.id)).size, stages.length);
  for (const stage of stages) {
    assert.equal(byId.get(stage.id)?.year, Number(stage.year) * (stage.era === 'BC' ? -1 : 1));
  }
});

for (const [index, stage] of stages.entries()) {
  test(`${stage.id}: allies alone cannot win and defeat is terminal`, () => {
    const game = new Battle(index);
    for (let i = 0; i < 90 / STEP && !game.result; i++) game.tick(STEP, idle);
    assert.equal(game.result, 'fail');
    assert.equal(game.hero.hp, 0);
    const time = game.time;
    game.tick(STEP, controls(game));
    assert.equal(game.time, time);
    assert.equal(game.result, 'fail');
  });

  test(`${stage.id}: complete the objective and defeat the boss using input only`, () => {
    const events = [];
    const game = new Battle(index, (event) => events.push(event.type));
    const phases = new Set();
    let arrival;
    for (let i = 0; i < 120 / STEP && !game.result; i++) {
      phases.add(game.phase);
      game.tick(STEP, controls(game));
      if (game.boss) arrival ??= game.time;
      assert.ok(Math.hypot(game.hero.x, game.hero.z) <= 16);
      assert.ok(game.power >= 0 && game.power <= 100);
    }
    assert.equal(game.result, 'clear', `phase ${game.phase}, ${game.goal}, HP ${game.hero.hp}`);
    assert.deepEqual([...phases], [0, 1, 2]);
    assert.ok(arrival < 23, `${stage.id}: boss arrived at ${arrival}s`);
    assert.deepEqual(
      events.filter((type) => ['wave', 'boss'].includes(type)),
      ['wave', 'boss'],
    );
    assert.ok(game.kills >= stage.goal);
    assert.equal(game.runes.length, 0);
    assert.equal(game.boss.hp, 0);
    assert.ok(game.hero.hp > 0);
    assert.ok(game.score > 0);
    const score = game.score;
    game.tick(STEP, idle);
    assert.equal(game.score, score);
    assert.equal(game.result, 'clear');
  });
}

// Keep nearby actors and automatic reinforcements out of isolated timing checks.
function practice() {
  const events = [];
  const game = new Battle(0, (event) => events.push(event));
  game.foes = [];
  game.allies = [];
  game.clock = 30;
  return { game, events };
}

test('movement normalizes diagonal input and respects the arena edge', () => {
  const { game } = practice();
  const start = { ...game.hero };
  game.tick(STEP, { ...idle, x: 1 });
  const speed = distance(start, game.hero);
  assert.ok(speed > 0);
  const diagonal = { ...idle, x: 1, z: 1 };
  const before = { ...game.hero };
  game.tick(STEP, diagonal);
  assert.ok(Math.abs(distance(before, game.hero) - speed) < 1e-9);
  for (let i = 0; i < 5 / STEP; i++) game.tick(STEP, diagonal);
  const radius = Math.hypot(game.hero.x, game.hero.z);
  assert.ok(radius > 15 && radius <= 16);
});

test('held attack cycles through three strikes and resets after a break', () => {
  const { game, events } = practice();
  const attack = { ...idle, attack: true };
  for (let i = 0; i < 3 / STEP && events.length < 3; i++) game.tick(STEP, attack);
  for (let i = 0; i < 2 / STEP; i++) game.tick(STEP, idle);
  game.tick(STEP, attack);
  assert.deepEqual(
    events.filter((e) => e.type === 'strike').map((e) => e.step),
    [1, 2, 3, 1],
  );
});

test('a dash protects against an imminent hit and cannot repeat during cooldown', () => {
  for (const dodge of [false, true]) {
    const { game, events } = practice();
    const brute = game.spawn('guard', 0, 6, false);
    brute.cool = 0;
    game.tick(STEP, idle);
    assert.ok(brute.wind > 0);
    for (let i = 0; i < 3 / STEP && brute.wind > STEP; i++) game.tick(STEP, idle);
    assert.ok(brute.wind > 0 && brute.wind <= STEP);
    const input = { ...idle, x: 1, dash: dodge };
    game.tick(STEP, input);
    assert.ok(distance(game.hero, brute) <= brute.zone);
    assert.equal(game.hero.hp === game.hero.maxHp, dodge);
    if (!dodge) continue;
    assert.ok(game.invulnerable > 0 && game.cool > 0);
    const cooldown = game.cool;
    for (let i = 0; i < Math.floor(cooldown / STEP) - 1; i++) game.tick(STEP, input);
    assert.equal(events.filter((e) => e.type === 'dash').length, 1);
    assert.equal(game.invulnerable, 0);
    for (let i = 0; i < 3; i++) game.tick(STEP, input);
    assert.equal(events.filter((e) => e.type === 'dash').length, 2);
  }
});

test('burst spends a full meter once and affects only enemies within reach', () => {
  const { game, events } = practice();
  const near = game.spawn('soldier', 0, 5, false);
  const far = game.spawn('soldier', 0, -6, false);
  const burst = { ...idle, burst: true };
  game.power = 99;
  game.tick(STEP, burst);
  assert.equal(near.hp, near.maxHp);
  game.power = 100;
  game.tick(STEP, burst);
  game.tick(STEP, burst);
  assert.equal(near.hp, 0);
  assert.equal(far.hp, far.maxHp);
  assert.equal(game.kills, 1);
  assert.equal(game.power, 0);
  assert.equal(events.filter((e) => e.type === 'burst').length, 1);
});

test('a healing pickup waits until health is missing and cannot overfill it', () => {
  const { game, events } = practice();
  const { hero } = game;
  game.loot.push({ x: hero.x + 1, z: hero.z, ttl: 5 });
  game.tick(STEP, idle);
  assert.equal(game.loot.length, 1);
  hero.hp--;
  game.tick(STEP, idle);
  assert.equal(hero.hp, hero.maxHp);
  assert.equal(game.loot.length, 0);
  assert.equal(events.filter((e) => e.type === 'pickup').length, 1);
});
