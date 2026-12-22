import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/game/three.js';
import { stages } from '../assets/game/battle.js';
import { makeActors } from '../assets/game/actors.js';

const roles = ['hero', 'ally', 'soldier', 'officer', 'runner', 'guard', 'boss'];
const moves = ['sweep', 'rise', 'rush', 'spin', 'pulse', 'cast'];

function person(role, phase = 1.4) {
  const kind = role === 'runner' || role === 'officer' ? 'soldier' : role;
  return { kind, role, x: 2.3, y: 0.081, z: -1.9, yaw: 0.54, phase };
}
function build(stage = stages[0]) {
  const scene = new T.Scene();
  const render = makeActors(T, scene, stage.biome, stage.id);
  const props = (role) => scene.getObjectByName('Relics · ' + role);
  const bone = (role, name, slot = 0) =>
    scene.getObjectByName('Warriors · ' + role).skeleton.bones.filter((b) => b.name === name)[slot]
      .matrixWorld;
  return { scene, render, props, bone };
}
function grip({ render, props, bone }, actor, slot = 0) {
  const { matrix, tip, base, color } = render.relic(actor);
  const mesh = props(actor.role);
  const instance = new T.Matrix4();
  mesh.getMatrixAt(slot, instance);
  for (const [i, n] of matrix.elements.entries()) assert.ok(Math.abs(n - instance.elements[i]) < 1e-5);
  const palm = new T.Vector3(0.041, -0.441, 0.115).applyMatrix4(bone(actor.role, 'hand-1', slot));
  assert.ok(palm.distanceTo(new T.Vector3().setFromMatrixPosition(instance)) < 1e-5);
  assert.ok(tip.distanceTo(base) > 0.43);
  assert.ok(Number.isInteger(color) && color > 0);
  return { tip, base, matrix };
}

test('every chapter has distinct instanced relics for all seven roles, including both armies', () => {
  const designs = new Set();
  for (const stage of stages) {
    const rig = build(stage);
    const actors = roles.map((role) => person(role));
    rig.render(actors, 0.72);
    const handles = rig.scene.getObjectByName('Relic grips');
    assert.equal(handles.count, actors.length);
    let triangles = (handles.geometry.attributes.position.count / 3) * handles.instanceMatrix.count;
    const signatures = new Set();
    for (const a of actors) {
      const m = rig.props(a.role);
      assert.ok(m.visible && m.isInstancedMesh && m.castShadow);
      assert.equal(m.count, 1);
      assert.ok(m.instanceMatrix.usage === T.DynamicDrawUsage);
      const { position, normal, color, inlay } = m.geometry.attributes;
      assert.ok(position.count > 240);
      for (const attr of [position, normal, color, inlay]) {
        assert.equal(attr.count, position.count);
        assert.ok(attr.array.every(Number.isFinite));
      }
      triangles += (position.count / 3) * m.instanceMatrix.count;
      const silhouette = position.array.reduce((sum, n, i) => sum + n * (i % 17), 0);
      signatures.add(silhouette);
      if (a.kind === 'hero') designs.add(silhouette);
      const gripMatrix = new T.Matrix4();
      handles.getMatrixAt(actors.indexOf(a), gripMatrix);
      const { matrix } = grip(rig, a);
      const socket = new T.Vector3(0, 0, 0.113).applyMatrix4(gripMatrix);
      assert.ok(socket.distanceTo(new T.Vector3().setFromMatrixPosition(matrix)) < 1e-5);
    }
    assert.equal(signatures.size, 7, stage.id);
    assert.ok(triangles < 20000, 'Full-capacity relic mesh budget: ' + triangles);
  }
  assert.equal(designs.size, stages.length);
});

test('hand centres and trail endpoints follow the same slot after a unit retires', () => {
  const rig = build();
  const a = person('soldier', 0.7),
    b = person('soldier', 3.6);
  b.z = 11;
  rig.render([a, b], 0.4);
  grip(rig, a);
  const sample = rig.render.relic(b);
  grip(rig, b, 1);
  a.dead = 1;
  rig.render([a, b], 0.5);
  assert.equal(rig.render.relic(a), undefined);
  assert.strictEqual(rig.render.relic(b), sample);
  assert.equal(rig.props('soldier').count, 1);
  grip(rig, b);
  rig.render([], 1);
  assert.equal(rig.render.relic(b), undefined);
  assert.equal(rig.props('soldier').visible, false);
  assert.equal(rig.props('soldier').count, 0);
});

test('six gestures have different paths, return to rest and stay above ground', () => {
  const rig = build(stages[1]);
  for (const role of ['hero', 'ally', 'guard', 'boss']) {
    const actor = person(role);
    const paths = new Set();
    for (const move of moves) {
      actor.motion = move;
      const path = [];
      let start, prev;
      for (let frame = 0; frame <= 100; frame++) {
        actor.attack = frame / 100;
        // Freeze the separate breathing clock. The last pose should now
        // coincide with the first, including a full turn of the body.
        rig.render([actor], 0.87);
        const { tip } = grip(rig, actor);
        if (prev) assert.ok(prev.distanceTo(tip) < 1.12, role + ' ' + move + ' step ' + frame);
        if (!frame) start = tip.clone();
        if (frame % 25 === 0) path.push(...tip.toArray().map((n) => n.toFixed(2)));
        assert.ok(tip.y >= actor.y, role + ' ' + move + ' ground ' + frame);
        prev = tip.clone();
      }
      assert.ok(start.distanceTo(prev) < 0.0001);
      paths.add(path.join('/'));
    }
    assert.equal(paths.size, moves.length);
  }
});

test('tumbling and chapter skills keep the crest in the palm through the full turn', () => {
  const rig = build(stages.find((s) => s.id === 'jp-bunei'));
  const h = person('hero');
  h.dash = true;
  h.dashYaw = h.yaw;
  let last;
  for (let i = 0; i <= 40; i++) {
    h.roll = i / 40;
    rig.render([h], i / 120);
    const { tip } = grip(rig, h);
    assert.ok(tip.y > h.y);
    if (last) assert.ok(tip.distanceTo(last) < 0.65);
    last = tip.clone();
  }
  h.dash = false;
  h.motion = 'spin';
  let arc = 0;
  for (let i = 0; i <= 90; i++) {
    h.skill = 1 - i / 90;
    rig.render([h], 1 + i / 150);
    const { tip } = grip(rig, h);
    arc += last.distanceTo(tip);
    last = tip.clone();
  }
  assert.ok(arc > 18, 'The double wave should travel around the hero twice');
});

test('a cancelled skill blends into a roll without snapping its light trail back to idle', () => {
  const rig = build();
  const h = person('hero');
  h.motion = 'spin';
  h.skill = 0.45;
  rig.render([h], 0.33);
  const before = grip(rig, h).tip.clone();
  h.skill = 0;
  h.dash = true;
  h.dashYaw = h.yaw;
  h.roll = 0;
  rig.render([h], 0.33 + 1 / 120);
  const after = grip(rig, h).tip;
  assert.ok(before.distanceTo(after) < 0.45);
  for (let i = 1; i <= 40; i++) {
    h.roll = i / 40;
    rig.render([h], 0.33 + (1 + i) / 120);
    const { tip } = grip(rig, h);
    assert.ok(tip.y > h.y);
  }
});
