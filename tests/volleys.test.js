import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/game/three.js';
import { Battle, stages, STEP } from '../assets/game/battle.js';
import { field, threatens } from '../assets/game/encounters.js';
import { makeVolleys } from '../assets/game/volleys.js';

function fixture(id, lightMode = false) {
  const scene = new T.Scene();
  const effects = makeVolleys(T, scene, lightMode);
  const events = [];
  const game = new Battle(
    stages.findIndex((s) => s.id === id),
    (e) => {
      effects.emit(e);
      events.push(e);
    },
  );
  function begin() {
    game.nextHazard = 0;
    field(game, 0);
    effects.update(game, 0);
  }
  function tick(span) {
    for (let t = 0; t < span; t += STEP) {
      field(game, STEP);
      effects.update(game, STEP);
    }
  }
  return { game, scene, effects, events, begin, tick };
}

test('the Bun’ei warning alternates effects while keeping the three original coastal windows', () => {
  const { game, events, begin, tick } = fixture('jp-bunei');
  for (const volley of ['ember', 'rain', 'ember']) {
    events.length = 0;
    begin();
    assert.deepEqual(
      events.filter((e) => e.type === 'field').map((e) => e.name),
      [volley === 'ember' ? 'てつはう' : '矢の雨'],
    );
    assert.deepEqual(
      game.hazards.map((h) => Math.round(h.wind * 100)),
      [115, 144, 173],
    );
    assert.ok(game.hazards.every((h) => h.volley === volley));
    const expected = game.hazards.map((h) => [h.x, h.z, h.zone, h.volley]);
    game.hero.z += 8;
    tick(2);
    assert.deepEqual(
      events.filter((e) => e.type === 'shock').map((e) => [e.x, e.z, e.radius, e.volley]),
      expected,
    );
    assert.equal(game.hero.hp, 120);
  }
});

test('the Hastings warning stays fixed, including when only the renderer advances', () => {
  const { game, scene, effects, begin, tick } = fixture('gb-hastings', true);
  begin();
  const sky = scene.getObjectByName('Field · sky and smoke');
  assert.ok(game.hazards.every((h) => h.volley === 'rain'));
  const coordinates = sky.geometry.attributes.originSize.array.slice();
  effects.update(game, 1);
  assert.deepEqual(sky.geometry.attributes.originSize.array, coordinates);
  tick(1.54);
  assert.equal(game.hero.hp, 120);
  tick(0.1);
  assert.equal(game.hero.hp, 108);
  tick(1.26);
  assert.ok(scene.children.every((m) => !m.visible));
});

test('the centre of the Alesia ring stays clear of falling stones, debris and damage', () => {
  const { game, scene, effects, begin, tick } = fixture('fr-alesia');
  begin();
  const h = game.hazards[0];
  assert.equal(h.volley, 'stone');
  assert.equal(h.shape, 'ring');
  game.hero.x = h.x;
  game.hero.z = h.z;
  const chips = scene.getObjectByName('Field · falling fragments');
  function checkRing() {
    const point = new T.Vector3(),
      matrix = new T.Matrix4();
    assert.ok(chips.count > 0 && chips.count <= chips.instanceMatrix.count);
    for (let j = 0; j < chips.count; j++) {
      chips.getMatrixAt(j, matrix);
      point.setFromMatrixPosition(matrix);
      assert.ok(threatens(h, point));
    }
  }
  tick(1.62);
  checkRing();
  tick(0.065);
  checkRing();
  assert.equal(game.hero.hp, 120);
  effects.update(null, STEP);
  assert.ok(scene.children.every((m) => !m.visible));
});

test('field illustrations retire at phase changes and do not replace other chapter effects', () => {
  for (const id of ['jp-bunei', 'gb-hastings', 'fr-alesia', 'gr-marathon']) {
    const { scene, game, events, begin, tick, effects } = fixture(id);
    begin();
    assert.equal(
      scene.children.some((m) => m.visible),
      id !== 'gr-marathon',
    );
    tick(1.73);
    effects.clear();
    assert.ok(scene.children.every((m) => !m.visible));
    game.next();
    game.next();
    events.length = 0;
    begin();
    assert.ok(game.hazards.every((h) => !h.volley));
    assert.ok(scene.children.every((m) => !m.visible));
    assert.ok(events.every((e) => e.type !== 'field'));
  }
});
