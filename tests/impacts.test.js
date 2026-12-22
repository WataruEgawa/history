import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/game/three.js';
import { makeEffects } from '../assets/game/effects.js';
import { playCue } from '../assets/game/cues.js';

function fixture(options) {
  const scene = new T.Scene();
  const fx = makeEffects(T, scene, options);
  const [ink, glow] = scene.children;
  const position = glow.geometry.attributes.position;
  return { fx, ink, glow, position };
}

function point(position, i) {
  return new T.Vector3().fromBufferAttribute(position, i);
}

test('aerial contact starts on the incoming side and its glow turns with the lock-on camera', () => {
  const camera = new T.PerspectiveCamera();
  const { fx, position, glow } = fixture({ camera });
  fx.emit({
    type: 'hit',
    move: 'finisher',
    x: 1,
    z: 3,
    kind: 'soldier',
    dir: Math.PI / 2,
    lift: 2,
    value: 53,
  });
  for (const yaw of [0, 1.2, -2.8]) {
    camera.rotation.set(-0.43, yaw, 0, 'YXZ');
    fx.update(0.015);
    const centre = point(position, 0).lerp(point(position, 3), 0.5);
    assert.ok(centre.x < 1 && centre.y > 3 && Math.abs(centre.z - 3) < 1e-5);
    const edge = point(position, 1).sub(point(position, 0)).normalize();
    assert.ok(edge.dot(new T.Vector3(1, 0, 0).applyQuaternion(camera.quaternion)) > 0.999);
    const uv = glow.geometry.attributes.uv;
    assert.equal(uv.updateRanges[0].count, (position.updateRanges[0].count * 2) / 3);
  }
  fx.update(0.4);
  assert.equal(glow.visible, false);
});

test('dust uses the local ground color and leaves no luminous footstep', () => {
  const { fx, ink, glow } = fixture();
  const colors = new Set();
  for (const id of ['jp-honnoji', 'gr-marathon', 'mx-fall']) {
    fx.emit({ type: 'stride', x: 4, z: 2, yaw: 0.3 });
    fx.update(0.12, { stage: { id } });
    assert.ok(ink.visible && !glow.visible);
    const { color, uv, position } = ink.geometry.attributes;
    colors.add(color.getX(0));
    assert.equal(uv.getX(0), 0);
    assert.equal(uv.getX(3), 1);
    const count = position.updateRanges[0].count / 3;
    for (let i = 0; i < count; i++) assert.ok(point(position, i).distanceTo(new T.Vector3(4, 0, 2)) < 1.7);
    fx.update(0.32);
    assert.equal(ink.visible, false);
  }
  assert.equal(colors.size, 3);
});

test('a dodge cancels wind-up effects, while a committed wave remains at its release point', () => {
  const hero = { x: 1, z: 3, skill: 0, dash: true };
  const { fx, glow, position } = fixture();
  for (const type of ['skill', 'strike', 'counter']) {
    fx.emit({ type, x: 0, z: 0, kind: 'hero', delay: 0.18, motion: 'spin' });
    fx.update(0.03, { hero });
    assert.equal(glow.visible, false);
  }
  hero.skill = 0.9;
  hero.dash = false;
  fx.emit({ type: 'skill', x: 0, z: 0, kind: 'hero', delay: 0.18, motion: 'cast', radius: 4 });
  fx.update(0.2, { hero });
  assert.ok(glow.visible);
  hero.x = 20;
  fx.update(0.08, { hero });
  for (let i = 0; i < position.updateRanges[0].count / 3; i++) assert.ok(position.getX(i) < 9);
});

test('the posture trail smooths rapid turns and never bridges a teleport', () => {
  const { fx, glow, position } = fixture();
  const hero = { hp: 100, attack: 0.42 };
  const pose = { base: new T.Vector3(), tip: new T.Vector3(), color: 0x88bbcc };
  for (let x = 0; x < 3; x++) {
    pose.tip.set(x, x === 1 ? 2 : 1, 0);
    fx.update(0.016, { hero, actors: [hero] }, () => pose);
  }
  assert.ok(position.getX(3) > position.getX(8) && position.getX(8) > position.getX(13));
  assert.ok(position.getY(8) > 1.5);
  pose.tip.x = 26;
  fx.update(0.016, { hero, actors: [hero] }, () => pose);
  assert.equal(glow.visible, false);
});

test('only heavy player impacts duck music and the guard resonance follows stereo position', () => {
  const ducks = [],
    voices = [];
  const mixer = { tone: (...args) => voices.push(args), air: () => {}, duck: (...args) => ducks.push(args) };
  playCue(mixer, 'hit', { move: 'normal', value: 26 }, 1, 50);
  playCue(mixer, 'hit', { value: 99, byPlayer: false }, 2, 50);
  assert.equal(ducks.length, 0);
  playCue(mixer, 'hit', { move: 'finisher', value: 47, kind: 'guard' }, 3, 50, -0.42);
  assert.equal(ducks.length, 1);
  assert.ok(
    voices.some(([name, , , , , , options]) => name === 'bell' && options?.send && options.pan === -0.42),
  );
});

test('reduced motion keeps a smaller, dimmer hit cue without a hand trail', (t) => {
  const media = globalThis.matchMedia;
  t.after(() => {
    if (media) globalThis.matchMedia = media;
    else delete globalThis.matchMedia;
  });
  const normal = fixture();
  globalThis.matchMedia = () => ({ matches: true });
  const reduced = fixture();
  const hero = { hp: 100, attack: 0.25 };
  const pose = { tip: new T.Vector3(0, 1, 0), base: new T.Vector3(), color: 0xffffff };
  for (const x of [0, 1, 2]) {
    pose.tip.x = x;
    reduced.fx.update(0.016, { hero, actors: [hero] }, () => pose);
  }
  assert.equal(reduced.glow.visible, false);
  for (const { fx } of [normal, reduced]) {
    fx.emit({ type: 'hit', x: 0, z: 0, move: 'finisher' });
    fx.update(0.036);
  }
  assert.ok(reduced.position.updateRanges[0].count < normal.position.updateRanges[0].count);
  assert.ok(reduced.glow.geometry.attributes.color.getW(0) < normal.glow.geometry.attributes.color.getW(0));
});
