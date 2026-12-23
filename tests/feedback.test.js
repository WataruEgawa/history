import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/game/three.js';
import { stages } from '../assets/game/battle.js';
import { makeRelics } from '../assets/game/relics.js';
import { makeEffects } from '../assets/game/effects.js';
import { makeAudio } from '../assets/game/audio.js';
import { variants } from '../assets/game/variants.js';
import { scores, scoreFor } from '../assets/game/scores.js';

function sceneEffects(lightMode = false) {
  const scene = new T.Scene();
  const fx = makeEffects(T, scene, { lightMode });
  return { scene, fx };
}

function validFrame(scene) {
  assert.equal(scene.children.length, 2);
  let count = 0;
  for (const mesh of scene.children) {
    if (!mesh.visible) continue;
    const {
      index,
      attributes: { position, color },
      drawRange,
    } = mesh.geometry;
    const n = position.updateRanges[0].count / 3;
    count += n;
    assert.ok(n > 0 && n <= position.count);
    assert.equal(color.updateRanges[0].count, n * 4);
    assert.ok(position.array.subarray(0, n * 3).every(Number.isFinite));
    assert.ok(color.array.subarray(0, n * 4).every((v) => v >= 0 && v <= 1));
    assert.ok(drawRange.count > 0 && drawRange.count <= index.count);
    assert.ok(index.array.subarray(0, drawRange.count).every((i) => i < n));
  }
  return count;
}

test('each playable scene has a distinct score with valid bar lengths', () => {
  // Variants borrow the music of the chapter they are built on.
  const originals = stages.filter((s) => !variants[s.id]);
  const all = originals.map((s) => scores[s.id]);
  assert.equal(Object.keys(scores).length, stages.length);
  for (const key of ['phrase', 'air', 'drums']) {
    assert.equal(new Set(all.map((score) => JSON.stringify(score[key]))).size, originals.length);
  }
  for (const { biome, id } of stages) {
    const score = scoreFor(biome, id);
    assert.equal(score, scores[id]);
    const n = score.drums.length;
    assert.ok(n === 12 || n === 16);
    assert.ok(score.pulse.every((i) => i >= 0 && i < n));
    for (const bar of score.phrase) {
      let end = 0;
      for (const [at, note, span] of bar) {
        assert.ok(Number.isFinite(note));
        assert.ok(at >= end && span > 0);
        end = at + span;
        assert.ok(end <= n);
      }
    }
  }
});

test('missing Web Audio leaves simulation and menu controls available', () => {
  const audio = makeAudio();
  audio.music('kyoto');
  audio.unlock();
  audio.play('perfect');
  audio.pause(true);
  audio.mute(true);
  audio.pause(false);
  audio.stop();
});

test('all cues fit two reusable geometry streams, including bursts of simultaneous hits', () => {
  const sizes = [];
  for (const light of [false, true]) {
    const { scene, fx } = sceneEffects(light);
    const initial = scene.children.map((m) => m.geometry);
    const cues = [
      'stride',
      'dash',
      'perfect',
      'evade',
      'strike',
      'counter',
      'hit',
      'burst',
      'mend',
      'ward',
      'haste',
      'charge',
      'break',
      'hurt',
      'shock',
      'danger',
      'vanish',
      'spawn',
      'boss',
      'rage',
      'pickup',
      'step',
    ];
    for (const type of cues) fx.emit({ type, x: 1, z: 0, yaw: 1, step: 3 });
    for (const shape of ['disc', 'line', 'ring', 'sector']) fx.emit({ type: 'slam', shape, x: 0, z: 0 });
    fx.update(0.085, { hero: { x: 3, z: 2, dash: true }, ward: 2, haste: 1 });
    sizes.push(validFrame(scene));
    for (let i = 0; i < 128; i++) fx.emit({ type: i % 2 ? 'burst' : 'vanish', x: 0, z: 2 });
    fx.update(0.15);
    assert.ok(validFrame(scene) > 0);
    fx.update(2);
    assert.equal(validFrame(scene), 0);
    for (const [i, m] of scene.children.entries()) assert.equal(m.geometry, initial[i]);
  }
  assert.ok(sizes[0] > sizes[1]);
});

test('telegraphs follow enemy wind-up and vanish immediately on interruption', () => {
  const { scene, fx } = sceneEffects();
  const boss = { id: 'A', kind: 'boss', x: 0, z: 1, yaw: 2, hp: 100, wind: 0.72 };
  const game = { foes: [boss] };
  fx.emit({ type: 'danger', ...boss, shape: 'line', duration: 0.8 });
  fx.update(0.1, game);
  assert.ok(validFrame(scene) > 0);
  boss.wind = 0;
  fx.update(0.01, game);
  assert.equal(validFrame(scene), 0);
});

test('a constrained roll ends at landing, even if a counter moves the hero immediately', () => {
  const { scene, fx } = sceneEffects();
  const hero = { x: 1, z: 0, dash: true };
  fx.emit({ type: 'dash', x: 0, z: 0, yaw: Math.PI / 2 });
  fx.update(0.29, { hero });
  hero.x = 8;
  hero.dash = false;
  fx.update(0.06, { hero });
  assert.ok(validFrame(scene) > 0);
  for (const mesh of scene.children) {
    const { position } = mesh.geometry.attributes;
    for (let i = 0; i < position.updateRanges[0].count / 3; i++) assert.ok(position.getX(i) < 3.6);
  }
});

test('item auras last only as long as the corresponding gameplay effect', () => {
  const { scene, fx } = sceneEffects(true);
  const hero = { x: 1, z: 1 };
  for (const item of ['ward', 'haste']) {
    fx.update(0.1, { hero, [item]: 3 });
    assert.ok(validFrame(scene) > 0);
    fx.update(0.1, { hero, [item]: 0 });
    assert.equal(validFrame(scene), 0);
  }
});

test('soldiers and guards disturb the ground while a boss leaves luminous fragments', () => {
  const { scene, fx } = sceneEffects();
  for (const kind of ['soldier', 'guard', 'boss']) {
    fx.emit({ kind, type: 'vanish', x: 0, z: 0 });
    fx.update(0.32);
    assert.ok(validFrame(scene) > 0);
    assert.equal(
      scene.children.find((m) => m.material.blending === T.AdditiveBlending).visible,
      kind === 'boss',
    );
    fx.update(1);
  }
});

test('mission objects and supplies share two draws and only repack when inventory changes', () => {
  for (const stage of stages) {
    const scene = new T.Scene();
    const draw = makeRelics(T, scene, stage);
    const hero = { x: 0, z: 0, yaw: Math.PI };
    const runes = Array.from({ length: 4 }, (_, i) => ({ x: i * 2, z: 4, r: 2 }));
    const loot = Array.from({ length: 16 }, (_, i) => ({ x: 1, z: 2, item: 'mend', ttl: 2 }));
    const game = { phase: 1, hero, loot, runes };
    draw(0, null);
    assert.ok(scene.children.every((o) => !o.visible));
    draw(1, game);
    const [objects, motes] = scene.children;
    assert.equal(scene.children.length, 2);
    assert.ok(objects.visible && motes.visible);
    const {
      attributes: { slot, position },
      index,
      drawRange,
    } = objects.geometry;
    const size = position.updateRanges[0].count / 3;
    assert.equal(new Set(slot.array.subarray(0, size)).size, 20);
    assert.ok(index.array.subarray(0, drawRange.count).every((v) => v < size));
    assert.ok(position.array.subarray(0, size * 3).every(Number.isFinite));
    const version = position.version;
    runes[0].x = 4.5;
    draw(2, game);
    assert.equal(position.version, version);
    assert.equal(objects.material.uniforms.poses.value[0].elements[12], 4.5);
    game.phase = 0;
    game.runes = ['carry', 'trail', 'beacon', 'seal'].map((role, i) => ({ ...runes[i], role }));
    game.loot = ['ward', 'haste', 'mend', null].map((item, i) => ({ ...loot[i], item }));
    draw(3, game);
    assert.ok(position.version > version);
    draw(4, { ...game, result: 'clear' });
    assert.ok(scene.children.every((o) => !o.visible));
  }
});

test('hand trails retain independent pose samples, fade and clear on a scene change', () => {
  const { fx, scene } = sceneEffects();
  const hero = { attack: 0.5, hp: 120 },
    game = { hero, actors: [hero] };
  const tip = new T.Vector3(1, 2, 3),
    base = new T.Vector3(0, 1, 3);
  const sample = () => ({ tip, base, color: 0xddffee });
  fx.update(0.016, game, sample);
  tip.x = 2;
  fx.update(0.016, game, sample);
  assert.ok(validFrame(scene) > 0);
  const positions = scene.children.find((m) => m.visible).geometry.getAttribute('position');
  assert.ok(positions.getX(3) > positions.getX(8));
  hero.attack = 0;
  fx.update(0.2, game, sample);
  assert.equal(validFrame(scene), 0);
  fx.clear();
  hero.attack = 0.5;
  fx.update(0.016, game, sample);
  assert.equal(validFrame(scene), 0);
});
test('all four skill effects are bounded for low and high detail, including repeated pulses', () => {
  for (const light of [false, true]) {
    const { scene, fx } = sceneEffects(light);
    for (const motion of ['spin', 'cast', 'rush', 'pulse']) {
      for (const delay of [0, 0.18]) {
        const hero = { x: 0, z: 0, skill: 1 };
        fx.emit({ type: 'skill', kind: 'hero', motion, delay, duration: 0.6, radius: 6, x: 0, z: 0 });
        for (let i = 0; i < 32; i++) {
          hero.x += 0.12;
          fx.update(1 / 60, { hero });
          assert.ok(validFrame(scene) > 0);
        }
        fx.update(0.2, { hero });
        assert.equal(validFrame(scene), 0);
      }
    }
  }
});
