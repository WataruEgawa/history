import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/game/three.js';
import { makeActors } from '../assets/game/actors.js';
import { Battle, STEP } from '../assets/game/battle.js';
import { outfit } from '../assets/game/actor-costume.js';

test('the cloak crest uses normalized coordinates on the moving base sheet only', () => {
  for (const [biome, id, tag] of [
    ['kyoto', 'jp-honnoji', 128],
    ['marathon', 'gr-marathon', 255],
  ]) {
    const { mesh } = outfit(new T.Scene(), 'hero', biome, id);
    const { position, wear, skinIndex } = mesh.geometry.attributes;
    assert.equal(wear.count, position.count);
    assert.ok(wear.normalized && wear.array instanceof Uint8Array);
    const corners = new Set();
    let foot = 0,
      face = 0;
    for (let i = 0; i < wear.count; i++) {
      const [u, v, cut, dust] = wear.array.subarray(i * 4, i * 4 + 4);
      const bone = mesh.skeleton.bones[skinIndex.getX(i)].name;
      if (bone.startsWith('foot')) foot = Math.max(foot, dust);
      if (bone === 'head') face = Math.max(face, dust);
      if (!cut) continue;
      assert.ok(bone.startsWith('cloth'));
      assert.equal(cut, tag);
      if ((u === 0 || u === 255) && (v === 0 || v === 255)) corners.add(u + '/' + v);
    }
    assert.equal(corners.size, 4);
    assert.ok(foot > face);
  }
});

test('exertion tracks an individual through draw slot reuse, without extra meshes', () => {
  const scene = new T.Scene();
  const render = makeActors(T, scene);
  const battle = new Battle(0);
  const [a, b] = battle.foes;
  Object.assign(a, { role: 'officer', ordering: true, duration: 1, wind: 0.16 });
  Object.assign(b, { role: 'officer', ordering: false, wind: 0 });
  const { material } = scene.getObjectByName('Warriors · officer');
  const shader = { ...T.ShaderLib.standard, uniforms: {} };
  material.onBeforeCompile(shader);
  const slots = shader.uniforms.expression.value;
  render([a, b], 0.3);
  assert.ok(slots[0] > 0.9);
  assert.ok(Math.abs(slots[1]) < 1e-6);
  render([b, a], 0.3 + STEP);
  assert.ok(Math.abs(slots[0]) < 1e-6);
  assert.ok(slots[1] > 0.9);
  assert.equal(scene.children.filter((o) => o.isSkinnedMesh).length, 7);
});
