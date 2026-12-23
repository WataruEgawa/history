import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/game/three.js';
import stages from '../data/flight.js';
import { controls, create } from '../assets/game/flight.js';

function sortie(stage, mobile = false, reducedMotion = false) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(57, mobile ? 390 / 844 : 16 / 9, 0.08, 1500);
  const game = create({ T, scene, camera, stage, quality: mobile ? 'light' : 'high', reducedMotion });
  return { game, scene, camera };
}

test('flight records provide a sourced event and a complete reading path', () => {
  assert.equal(stages.length, 12);
  assert.equal(new Set(stages.map((stage) => stage.id)).size, 12);
  for (const stage of stages) {
    assert.match(stage.id, /^[a-z]{2}-[a-z0-9-]+$/);
    assert.ok(Number.isInteger(stage.year) && Math.abs(stage.lat) <= 90 && Math.abs(stage.lon) <= 180);
    assert.equal(new URL(stage.source).protocol, 'https:');
    for (const key of ['prologue', 'aftermath', 'text'])
      assert.ok(stage[key].length >= 50, stage.id + ' ' + key);
    assert.ok(stage.event.startsWith('史実') && stage.objective.length < 24);
    for (const [key, text] of Object.entries(controls(stage))) {
      if (key !== 'guide') assert.ok(text.length >= 2 && text.length <= 4);
    }
  }
});

test('every flight can be cleared by steering and timing abilities, including on portrait displays', () => {
  for (const [i, stage] of stages.entries()) {
    const { game, scene, camera } = sortie(stage, i % 2 === 0, i % 3 === 0);
    const craft = scene.getObjectByName('Courier');
    const count = scene.children.length;
    let history = false,
      signature = false,
      previous = 0,
      state;
    const dt = i % 2 ? 0.05 : 1 / 30;
    for (let j = 0; j < 65 / dt; j++) {
      const t = j * dt;
      state = game.update(dt, {
        attack: j % 60 < 42,
        x: Math.sin(t * 2.5),
        z: Math.cos(t * 1.4),
        dash: j % Math.round(3.15 / dt) === 0,
        skill: j % Math.round(7.5 / dt) === 0,
        aiming: true,
        pointerX: state?.lead?.[0],
        pointerY: state?.lead?.[1],
      });
      if (state.notice === stage.event) history = true;
      if (state.notice.includes('隊長機')) signature = true;
      for (const key of ['health', 'dash', 'skill']) assert.ok(state[key] >= 0 && state[key] <= 1);
      assert.ok(state.progress >= previous && state.progress <= state.goal);
      previous = state.progress;
      assert.ok(!state.reticle || state.reticle.every((value) => value >= 0 && value <= 1));
      assert.ok(Number.isFinite(craft.position.lengthSq()));
      if (state.result) break;
    }
    assert.equal(state.result, 'clear', stage.id);
    assert.equal(state.progress, state.goal);
    assert.ok(state.score > 0 && state.health > 0 && history && signature);
    assert.equal(scene.children.length, count);
    assert.ok(camera.matrixWorld.elements.every(Number.isFinite));
    const frozen = { ...state };
    assert.deepEqual(game.update(0.05, { attack: true }), frozen);
  }
});

test('standing still is vulnerable and a held ability cannot retrigger until released', () => {
  const { game, camera } = sortie(stages[0], true);
  const start = game.update(0.01, { skill: true, dash: true });
  assert.equal(start.skill, 0);
  assert.equal(start.dash, 0);
  const portrait = camera.fov;
  camera.aspect = 844 / 390;
  let state;
  for (let j = 0; j < 155; j++) state = game.update(0.05, { skill: true, dash: true });
  assert.equal(state.skill, 1);
  assert.equal(state.dash, 1);
  assert.ok(camera.fov < portrait);
  game.update(0.05, {});
  const retrigger = game.update(0.05, { skill: true, dash: true });
  assert.equal(retrigger.dash, 0);
  assert.equal(retrigger.skill, 0);
  for (let j = 0; j < 1200 && !state.result; j++) state = game.update(0.05, {});
  assert.equal(state.result, 'lost');
  assert.equal(state.health, 0);
});

test('period aircraft bank as rigid formations and fit a centred phone camera', () => {
  const profiles = new Map();
  for (const stage of stages) {
    const { game, scene, camera } = sortie(stage, true);
    const planes = scene.children.filter((mesh) => mesh.name === 'SquadronPlane');
    const leader = scene.getObjectByName('SquadronLeader');
    const profile = stage.year < 1930 ? 'biplane' : stage.year < 1950 ? 'monoplane' :
      stage.year < 1970 ? 'swept' : 'delta';
    assert.equal(planes.length, 5);
    assert.equal(leader.userData.airframe, profile);
    assert.ok(!leader.visible && leader.geometry !== planes[0].geometry);
    for (const plane of planes) {
      assert.equal(plane.userData.airframe, profile);
      assert.equal(plane.geometry, planes[0].geometry);
      assert.equal(plane.children.length, 0);
    }
    const pos = planes[0].geometry.attributes.position;
    profiles.set(profile, Array.from(pos.array));
    const v = new T.Vector3();
    let bank = 0;
    for (let frame = 0; frame < 100; frame++) {
      game.update(0.05);
      if (frame % 10) continue;
      const visible = planes.filter((plane) => plane.visible);
      assert.equal(visible.length, 3);
      for (const plane of visible) {
        bank = Math.max(bank, Math.abs(plane.rotation.z));
        plane.updateMatrixWorld();
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(plane.matrixWorld).project(camera);
          assert.ok(Math.abs(v.x) < 1 && Math.abs(v.y) < 1, stage.id);
        }
      }
    }
    assert.ok(bank > 0.2, stage.id);
  }
  assert.equal(new Set(Array.from(profiles.values(), (p) => JSON.stringify(p))).size, 4);
});

test('support calls in two allied aircraft that leave after the pass', () => {
  const { game, scene } = sortie(stages[2]);
  const support = scene.children.filter((mesh) => mesh.name === 'SupportPlane');
  assert.equal(support.length, 2);
  assert.ok(support.every((mesh) => !mesh.visible));
  game.update(0.05, { skill: true });
  assert.ok(support.every((mesh) => mesh.visible));
  assert.ok(support[0].position.x < 0 && support[1].position.x > 0);
  for (let i = 0; i < 22; i++) game.update(0.05);
  assert.ok(support.every((mesh) => !mesh.visible));
});
