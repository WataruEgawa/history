import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/game/three.js';
import { Battle, stages, STEP } from '../assets/game/battle.js';
import { advanceMission } from '../assets/game/missions.js';
import { points, makeTurningPoints, updateTurningPoint } from '../assets/game/turning-points.js';

const idle = { x: 0, z: 0 };

function route(id) {
  const events = [];
  const game = new Battle(
    stages.findIndex((s) => s.id === id),
    (e) => {
      if (e.type === 'turning') events.push(e);
    },
  );
  game.clock = game.nextHazard = 60;
  game.kills = Math.ceil(game.stage.goal * 0.36);
  game.foes = [];
  advanceMission(game, STEP);
  game.foes = [];
  assert.equal(game.mission.at, 0);
  assert.equal(events.length, 0);

  function reach(ordinal = 0) {
    const r = game.runes[ordinal];
    game.hero.x = r.x;
    game.hero.z = r.z;
    r.charge = 1;
    advanceMission(game, STEP);
    // Battle reads the waypoint on the next fixed step.
    game.tick(STEP, idle);
  }
  return { game, events, reach };
}

test('one researched dispatch per battle, after the first waypoint, including optional visit orders', () => {
  assert.deepEqual(Object.keys(points).sort(), stages.map((s) => s.id).sort());
  assert.equal(new Set(Object.values(points).map((p) => p.source)).size, stages.length);
  for (const { id } of stages) {
    const { game, events, reach } = route(id);
    game.tick(STEP, idle);
    assert.equal(events.length, 0);
    const { title, history, source, change } = points[id];
    assert.match(title, /^史実　/);
    assert.equal(new URL(source).protocol, 'https:');
    assert.ok(title.length < 18 && history.length + change.length <= 60);
    for (let i = 1; i <= game.mission.path.length; i++) {
      reach(game.runes.length - 1);
      assert.equal(game.turning.step, i);
      assert.equal(events.length, 1);
      assert.equal(game.turning.targets.length, game.runes.length);
    }
    assert.ok(game.mission.finished);
    for (const key of ['title', 'history', 'source', 'change']) assert.equal(events[0][key], points[id][key]);
    assert.equal(game.phase, 0);
    game.kills = game.stage.goal;
    game.tick(STEP, idle);
    assert.equal(game.phase, 1);
    game.tick(STEP, idle);
    assert.equal(events.length, 1);
  }
});

test('the new route state modifies open objectives without clobbering partial progress or future retries', () => {
  for (const id of ['jp-honnoji', 'fr-alesia']) {
    const { game, reach } = route(id);
    reach();
    assert.equal(game.runes[0].charge, 0.5);
    const retry = route(id);
    retry.game.runes[0].charge = 0.8;
    retry.reach(1);
    assert.equal(retry.game.runes[0].charge, 0.8);
  }
  const { game, reach } = route('tn-carthage');
  const radius = game.runes[0].r;
  reach(2);
  const enlarged = game.runes[0].r;
  assert.ok(enlarged > radius && game.runes.every((r) => r.r === enlarged));
  reach();
  assert.equal(game.runes[0].r, enlarged);
  assert.equal(route('tn-carthage').game.runes[0].r, radius);
});

test('the allies return on cue, including a final delivery that advances the battle', () => {
  for (const id of ['gr-marathon', 'mx-fall']) {
    const { game, reach } = route(id);
    const [hurt, down] = game.allies;
    hurt.hp = 4;
    down.hp = 0;
    down.revive = 6;
    reach();
    if (id === 'mx-fall') {
      assert.equal(hurt.hp, 4);
      assert.equal(down.hp, 0);
      reach();
    }
    assert.equal(hurt.hp, hurt.maxHp);
    game.tick(STEP, idle);
    assert.equal(down.hp, down.maxHp);
    hurt.hp = 3;
    reach();
    assert.equal(hurt.hp, 3);
    if (id === 'mx-fall') {
      game.kills = game.stage.goal;
      reach();
      assert.equal(game.phase, 1);
      assert.equal(hurt.hp, hurt.maxHp);
      assert.deepEqual(game.turning.targets, []);
    }
  }
});

test('temporary effects end on delivery or timeout, respecting longer active item timers', () => {
  for (const [id, stat] of [
    ['gb-hastings', 'ward'],
    ['tr-istanbul', 'haste'],
  ]) {
    const { game, reach } = route(id);
    game[stat] = 0;
    reach();
    for (let i = 0; i < 120; i++) game.tick(STEP, idle);
    assert.ok(game[stat] > 0);
    reach();
    for (let i = 0; i < 4; i++) game.tick(STEP, idle);
    assert.equal(game[stat], 0);
    game[stat] = 6;
    reach();
    reach();
    assert.ok(game[stat] > 5);
  }
  const { game, reach } = route('jp-bunei');
  reach();
  game.cool = 0.85;
  game.tick(STEP, idle);
  assert.equal(game.cool, 0);
  for (let i = 0; i < 121; i++) game.tick(STEP, idle);
  game.cool = 0.85;
  game.tick(STEP, idle);
  assert.ok(game.cool > 0);
  reach();
  assert.equal(game.cool, 0);
});

test('repeated waypoint rewards affect exactly the advertised resource', () => {
  for (const [id, stat, start, expected] of [
    ['iq-mongols', 'skillCool', 4, 0],
    ['pe-cajamarca', 'ward', 1, 3],
    ['in-panipat', 'power', 7, 100],
    ['et-adwa', 'hp', 15, 39],
  ]) {
    const { game, reach } = route(id);
    const actor = stat === 'hp' ? game.hero : game;
    for (let step = 0; step < game.mission.path.length; step++) {
      actor[stat] = start;
      reach();
      assert.equal(actor[stat], expected, id);
      actor[stat] = start;
      updateTurningPoint(game, STEP);
      assert.equal(actor[stat], start, id);
    }
  }
});

test('the single illustration batch stays bounded, follows the fixed clock and clears on restart', () => {
  for (const { id } of stages) {
    const { game, reach } = route(id);
    const scene = new T.Scene();
    const full = makeTurningPoints(T, scene, game.stage);
    const light = makeTurningPoints(T, scene, game.stage, true);
    assert.equal(scene.children.length, 2);
    assert.ok(scene.children.every((m) => !m.visible));
    reach();
    for (const age of [0.29, 0.65, 0.96, 1.7]) {
      game.turning.age = age;
      full.update(game);
      light.update(game);
      const [a, b] = scene.children;
      assert.ok(a.visible && b.visible);
      assert.ok(a.geometry.drawRange.count > b.geometry.drawRange.count);
      for (const { geometry } of scene.children) {
        const { position, paint } = geometry.attributes;
        assert.ok(position.array.every(Number.isFinite) && paint.array.every(Number.isFinite));
        assert.ok(geometry.drawRange.count <= geometry.index.count);
        assert.ok(geometry.index.array.every((n) => n < position.count));
      }
      const saved = a.geometry.attributes.position.array.slice();
      full.update(game);
      assert.deepEqual(a.geometry.attributes.position.array, saved);
    }
    game.turning.age = 3;
    full.update(game);
    light.update(null);
    assert.ok(scene.children.every((m) => !m.visible));
  }
});
