import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/game/three.js';
import { fieldCamera } from '../assets/game/field-camera.js';

function fixture(aspect, lowMotion = false) {
  const hero = { x: 0, y: 0, z: 6 };
  const camera = new T.PerspectiveCamera(61, aspect, 0.08, 190);
  const track = fieldCamera(camera, hero, lowMotion);
  const game = { hero, foes: [], boss: null, finishTime: 0 };
  let t = 0;
  function frame(shake = 0, lock = true) {
    t += 1 / 60;
    const angle = track(1 / 60, t, game, shake, lock);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return angle;
  }
  return { hero, camera, game, frame };
}

test('encounters, dashes and wall contacts do not change the active lens', () => {
  for (const aspect of [1.78, 0.46]) {
    const { hero, game, camera, frame } = fixture(aspect);
    frame();
    const fov = camera.fov;
    for (let i = 0; i < 240; i++) {
      hero.z = 6 + Math.sin(i * 0.025) * 9.4;
      hero.dash = i % 11 === 0;
      game.foes = [{ x: hero.x, z: hero.z + (i % 25) - 7, hp: 2 }];
      frame(i % 51 === 0 ? 0.23 : 0);
      assert.equal(camera.fov, fov);
      assert.ok(Math.hypot(camera.position.x, camera.position.z) < 17.36);
      const center = new T.Vector3(hero.x, 1, hero.z).project(camera);
      assert.ok(Math.abs(center.x) < 0.65 && Math.abs(center.y) < 0.74 && center.z < 1);
    }
  }
});

test('wall compensation maintains subject scale at rest and through a lock-on orbit', () => {
  const { hero, game, camera, frame } = fixture(1.78);
  const distance = () => camera.position.distanceTo(new T.Vector3(hero.x, 1.03, hero.z));
  const positions = [];
  for (const z of [5, 10, 12, 14, 15.4]) {
    hero.z = z;
    for (let i = 0; i < 160; i++) frame();
    positions.push(distance());
  }
  assert.ok(Math.max(...positions) - Math.min(...positions) < 0.001);
  game.boss = { x: 5, z: 9, hp: 50 };
  const old = camera.fov;
  for (let i = 0; i < 180; i++) {
    game.boss.x = hero.x + 5 * Math.sin(i * 0.01);
    game.boss.z = hero.z - 5 * Math.cos(i * 0.01);
    frame();
    assert.equal(camera.fov, old);
  }
  frame(0, false);
  assert.equal(frame(0, false), 0);
});

test('reduced motion suppresses shake, lock-on, aerial bounce and victory orbit', () => {
  const { hero, game, camera, frame } = fixture(0.49, true);
  frame();
  const pose = camera.matrixWorld.clone();
  hero.y = 1.8;
  game.boss = { x: -4, z: 6, hp: 70 };
  assert.equal(frame(0.33), 0);
  assert.ok(camera.matrixWorld.equals(pose));
  game.boss.hp = 0;
  game.finishTime = 0.6;
  assert.equal(frame(0.2), 0);
  assert.ok(camera.matrixWorld.equals(pose));
});
