import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/game/three.js';
import voyages from '../data/naval.js';
import { create, controls } from '../assets/game/naval.js';
import { lane, voyage, spacing } from '../assets/game/naval-voyage.js';

const dt = 1 / 30;
function steer(v, stage) {
  const next = v.things
    .filter((q) => q.s > v.s - 2 && (q.type === 'lamp' || q.type === 'gate'))
    .sort((a, b) => a.s - b.s)[0];
  const dx = next ? next.x - lane(stage, next.s).x - (v.x - lane(stage, v.s).x) : 0;
  return {
    x: Math.max(-1, Math.min(1, (dx - 0.097 * v.vx) * 0.32)),
    attack: !v.sight?.ready,
    skill: v.time % 9 < 0.15,
    dash: v.time % 6 < 0.1,
  };
}

test('every naval course loops at its endpoints and has its own historical account and scripted change', () => {
  assert.equal(voyages.length, 20);
  for (const key of ['id', 'text', 'pivot', 'course']) {
    assert.equal(new Set(voyages.map((row) => JSON.stringify(row[key]))).size, voyages.length);
  }
  for (const stage of voyages) {
    const { attack, dash, skill, guide } = controls(stage);
    assert.ok(guide && attack && dash && skill);
    assert.ok(stage.text.length >= 50 && stage.prologue.length >= 50 && stage.aftermath.length >= 50);
    assert.equal(new URL(stage.source).protocol, 'https:');
    assert.equal(stage.course.length, 10);
    for (const s of [-400, -1, 0, 5, 90, 368]) {
      const a = lane(stage, s),
        b = lane(stage, s + spacing * (stage.course.length - 1));
      assert.ok(Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.w - b.w) < 1e-6);
      assert.ok(a.w > 10);
    }
  }
});

test('all 18 trips can be cleared using ordinary inputs; coasting never wins by itself', () => {
  for (const stage of voyages) {
    const { v, step } = voyage(stage);
    let notice = false;
    for (let i = 0; i < 90 / dt && !v.result; i++) {
      step(dt, steer(v, stage));
      if (v.notice.includes(stage.pivot)) notice = true;
      assert.ok(Number.isFinite(v.x + v.health + v.score + v.s));
    }
    assert.equal(v.result, 'clear', stage.id);
    assert.equal(v.progress, stage.goal);
    assert.ok(notice && v.health > 0 && v.score > 0);
    const idle = voyage(stage);
    for (let i = 0; i < 170 / dt && !idle.v.result; i++) idle.step(dt, {});
    assert.equal(idle.v.result, 'lost', stage.id);
  }
});

test('holding acceleration or the wave skill never retriggers it after recharge', () => {
  const { v, step } = voyage(voyages[0]);
  const held = { skill: true, dash: true };
  step(dt, held);
  assert.equal(v.dash, 0);
  assert.equal(v.skill, 0);
  for (let i = 0; i < 10 / dt; i++) step(dt, held);
  assert.equal(v.dash, 1);
  assert.equal(v.skill, 1);
  step(dt, {});
  step(dt, held);
  assert.ok(v.boost > 0 && v.shield > 0);
});

test('rendering the different hulls in portrait or landscape keeps the world and feedback finite', () => {
  const tested = new Set();
  for (const stage of voyages) {
    if (tested.has(stage.hull)) continue;
    tested.add(stage.hull);
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(57, 0.47, 0.08, 1500);
    const game = create({
      T,
      scene,
      camera,
      stage,
      quality: tested.size % 2 ? 'auto' : 'light',
      reducedMotion: tested.size % 2 === 0,
    });
    const movement = {
      x: 0.2,
      z: -0.38,
      dx: 0.002,
      aiming: true,
      pointerX: 0.3,
      pointerY: 0.47,
      attack: true,
    };
    for (let frame = 0; frame < 33; frame++) {
      if (frame === 14) camera.aspect = 1.84;
      const state = game.update(frame ? dt : 0, { ...movement, skill: frame === 12, dash: frame === 13 });
      if (state.reticle) assert.ok(state.reticle.every((u) => u >= 0 && u <= 1));
      assert.equal(state.goal, stage.goal);
      assert.ok(camera.matrixWorld.elements.every(Number.isFinite));
    }
    scene.traverse((o) => {
      if (!o.isInstancedMesh) return;
      assert.ok(o.count <= o.instanceMatrix.count);
      assert.ok(o.instanceMatrix.array.every(Number.isFinite));
    });
  }
  assert.equal(tested.size, 7);
});
