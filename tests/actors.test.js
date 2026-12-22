import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/game/three.js';
import { stages, Battle, STEP } from '../assets/game/battle.js';
import { makeActors } from '../assets/game/actors.js';
import { recordFor, records } from '../assets/game/history.js';

function stageRig(index, onFootfall) {
  const scene = new T.Scene();
  const { biome, id } = stages[index];
  const game = new Battle(index);
  const render = makeActors(T, scene, biome, id, onFootfall);
  const mesh = (rank) => scene.getObjectByName('Warriors · ' + rank);
  const position = (rank, joint) => {
    const m = mesh(rank).skeleton.bones.find((b) => b.name === joint).matrixWorld;
    return new T.Vector3().setFromMatrixPosition(m);
  };
  return { scene, game, render, mesh, position };
}

function checkGeometry(mesh) {
  const { geometry, skeleton } = mesh;
  const { position, skinIndex, skinWeight, surface } = geometry.attributes;
  assert.ok(mesh.castShadow);
  assert.ok(position.count <= 65535 && geometry.index.array instanceof Uint16Array);
  assert.ok(geometry.drawRange.count > 0 && geometry.drawRange.count <= geometry.index.count);
  assert.equal(skinIndex.count, position.count);
  assert.equal(surface.itemSize, 4);
  for (const key of ['position', 'normal', 'surface']) {
    const { array } = geometry.attributes[key];
    for (let i = 0; i < array.length; i++)
      if (!Number.isFinite(array[i])) assert.fail(mesh.name + ' ' + key + ' is invalid');
  }
  // Each vertex in the visible part of the batch addresses a valid matrix.
  // A robe can blend four different joints, including two neighboring knees.
  let peak = -1;
  for (let j = 0; j < geometry.drawRange.count; j++) peak = Math.max(peak, geometry.index.array[j]);
  assert.ok(peak < position.count);
  for (let j = 0; j <= peak; j++) {
    let weight = 0;
    for (let k = 0; k < 4; k++) {
      const offset = j * 4 + k;
      if (skinIndex.array[offset] >= skeleton.bones.length) assert.fail('Joint outside the palette');
      weight += skinWeight.array[offset];
    }
    if (Math.abs(weight - 1) > 1e-6 || !Number.isFinite(weight)) assert.fail('Unnormalized skin weights');
  }
  for (const bone of skeleton.bones) assert.ok(bone.matrixWorld.elements.every(Number.isFinite), bone.name);
}

test('all twelve chapters have their own casts, clothing sources, and valid batched skeletons', () => {
  const casts = new Map(['hero', 'ally', 'soldier', 'boss'].map((rank) => [rank, new Set()]));
  for (const [index, stage] of stages.entries()) {
    const record = recordFor(stage);
    if (index < 3) assert.strictEqual(record, records[stage.biome]);
    assert.ok(record.outfit && record.setting && record.sources.length >= 2);
    assert.equal(record.sources.length, record.sourceTitles.length);
    for (const source of record.sources) assert.equal(new URL(source).protocol, 'https:');
    const { game, scene, mesh, render, position } = stageRig(index);
    game.spawn('guard', 2, -4);
    game.spawn('guard', -2, -4);
    game.spawn('boss', 4, 1);
    for (let j = 0; j < game.foes.length; j++) {
      const f = game.foes[j];
      if (f.kind === 'soldier') f.role = j < 3 ? 'runner' : j < 6 ? 'officer' : 'foot';
    }
    render(game.actors, 1);
    const groups = scene.children.filter((c) => c.isSkinnedMesh);
    for (const group of groups) checkGeometry(group);
    assert.ok(groups.length <= 7);
    const triangles = groups.reduce((total, m) => total + m.geometry.drawRange.count / 3, 0);
    assert.ok(triangles < 160000, stage.id + ' ' + triangles + ' triangles');
    for (const [rank, signatures] of casts) {
      const { position, color } = mesh(rank).geometry.attributes;
      // Require different construction and/or dye rather than a renamed mesh.
      const dye = color.array.reduce((n, c, i) => n + c * (1 + (i % 3)), 0);
      signatures.add(position.count + '/' + Math.round(dye));
    }
    const height = position('hero', 'head').y + 0.316;
    assert.ok(height > 0.316 * 6.8 && height < 0.316 * 7.6, stage.id);
    for (const role of ['soldier', 'runner', 'officer', 'guard']) {
      const { surface } = mesh(role).geometry.attributes;
      for (let i = 2; i < surface.array.length; i += 4)
        if (surface.array[i] > 1) assert.fail('Human troops must have no emissive eyes or effects');
    }
    // Removing ordinary soldiers in the boss phase must retire their entire
    // batch, while leaving the hero and the original monster on screen.
    render([game.hero, game.boss], 1.1);
    for (const group of groups) assert.equal(group.visible, group === mesh('hero') || group === mesh('boss'));
  }
  for (const [rank, designs] of casts) assert.equal(designs.size, stages.length, rank);
});

test('world-space foot plants remain stationary at a walk and sprint, with alternating sound cues', () => {
  for (const speed of [1.7, 7.8]) {
    const cues = [];
    const { render, game, position } = stageRig(0, (e) => cues.push(e));
    const h = game.hero;
    h.yaw = 0;
    h.move = 1;
    let last,
      planted = 0,
      drift = 0;
    for (let frame = 0; frame < 120; frame++) {
      h.z += speed * STEP;
      render([h], frame * STEP);
      const foot = position('hero', 'foot1');
      if (frame > 30 && last.y < 0.12601 && foot.y < 0.12601) {
        planted++;
        drift += last.distanceTo(foot);
      }
      last = foot;
    }
    assert.ok(planted >= 15);
    assert.ok(drift / planted < 0.001, 'A planted sole should follow the ground');
    assert.ok(cues.length >= 4);
    for (const [i, event] of cues.entries()) {
      assert.equal(event.type, 'stride');
      assert.ok(Number.isFinite(event.x + event.z));
      if (i) assert.equal(event.side, -cues[i - 1].side);
    }
    const before = cues.length;
    h.move = 0;
    for (let j = 0; j < 20; j++) render([h], 2 + j * STEP);
    assert.equal(cues.length, before);
  }
});

test('roll, counter, orders and boss entrance drive different articulated poses', () => {
  const { game, render, position, mesh } = stageRig(5);
  const h = game.hero;
  const officer = game.foes.find((f) => f.role === 'officer');
  const boss = game.spawn('boss', 4, 1);
  boss.entrance = 0;
  render([h, officer, boss], 1);
  const idle = position('hero', 'head'),
    low = position('boss', 'head');
  h.dash = true;
  h.dashYaw = 1.36;
  for (let i = 1; i <= 20; i++) {
    h.roll = i / 20;
    render([h, officer, boss], 1 + i * STEP);
    if (i === 10) assert.ok(position('hero', 'head').y < position('hero', 'foot1').y);
  }
  assert.ok(Math.abs(position('hero', 'head').y - idle.y) < 0.06);
  h.dash = false;
  h.roll = 0;
  h.attackStep = 3;
  h.attack = 0.45;
  render([h], 1.4);
  const spin = position('hero', 'hand1');
  h.counter = 0.55;
  boss.entrance = 0.63;
  officer.ordering = true;
  officer.wind = 0.19;
  officer.duration = 1;
  for (let j = 0; j < 9; j++) render([h, officer, boss], 1.42 + j * STEP);
  assert.ok(position('hero', 'hand1').distanceTo(spin) > 0.2);
  assert.ok(position('officer', 'hand1').y > position('officer', 'head').y);
  assert.ok(position('boss', 'head').y > low.y + 0.3);
  assert.ok(mesh('hero').skeleton.bones.some((b) => b.name === 'digits1'));
});

test('stride phase remains continuous through a turn on a slower display', () => {
  const events = [];
  const { game, render, position } = stageRig(1, (e) => events.push(e));
  const h = game.hero;
  const dt = 0.1;
  h.move = 1;
  for (let frame = 0; frame <= 30; frame++) {
    h.yaw = frame * 0.14;
    h.z += 7.8 * dt * Math.cos(h.yaw);
    h.x += 7.8 * dt * Math.sin(h.yaw);
    render([h], frame * dt);
    for (const side of [-1, 1]) {
      const foot = position('hero', 'foot' + side);
      assert.ok(Math.hypot(foot.x - h.x, foot.z - h.z) < 0.94);
    }
  }
  assert.ok(events.length >= 16 && events.length <= 19);
  for (let i = 1; i < events.length; i++) assert.notEqual(events[i].side, events[i - 1].side);
});
