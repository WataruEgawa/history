import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/game/three.js';
import { makeActors } from '../assets/game/actors.js';

const actor = (kind) => ({ kind, x: 0, z: 0, yaw: 0, phase: 1.4 });
function rig() {
  const scene = new T.Scene();
  const render = makeActors(T, scene);
  function bone(kind, name) {
    return scene.getObjectByName('Warriors · ' + kind).skeleton.bones.find((b) => b.name === name)
      .matrixWorld;
  }
  function position(kind, name) {
    return new T.Vector3().setFromMatrixPosition(bone(kind, name));
  }
  return { render, position, bone };
}

test('the centre of mass transfers forward onto the lead foot on each combat clock', () => {
  const { render, position } = rig();
  for (const [kind, contact] of [
    ['hero', 0.27],
    ['ally', 0.46],
    ['soldier', 0.55],
  ]) {
    const h = actor(kind);
    h.motion = 'rush';
    const point = (name) => position(kind, name);
    // Freeze breathing so we can compare the motion itself across roles.
    render([h], 0.4);
    const idle = point('waist');
    const foot = point('foot1');
    h.attack = contact * 0.5;
    render([h], 0.4);
    assert.ok(point('waist').z < idle.z - 0.03);
    assert.ok(point('foot1').y > foot.y + 0.1);
    h.attack = contact;
    render([h], 0.4);
    assert.ok(point('waist').z > idle.z + 0.22);
    assert.ok(point('waist').y < idle.y - 0.13);
    const plant = point('foot1');
    assert.ok(plant.z > foot.z + 0.3);
    assert.ok(Math.abs(plant.y - foot.y) < 1e-5);
    h.attack = contact + 0.32 * (1 - contact);
    render([h], 0.4);
    assert.ok(point('foot1').distanceTo(plant) < 0.006, 'ankle should hold through follow-through');
    h.attack = 1;
    render([h], 0.4);
    assert.ok(idle.distanceTo(point('waist')) < 1e-5);
    assert.ok(foot.distanceTo(point('foot1')) < 1e-5);
  }
});

test('backpedalling and strafing keep soles facing the encounter and planted feet stationary', () => {
  const { render, position, bone } = rig();
  for (const dir of [-Math.PI / 2, Math.PI, Math.PI / 2]) {
    const h = actor('hero');
    h.move = 1;
    let last,
      count = 0;
    for (let i = 0; i < 120; i++) {
      h.x += (3.8 / 60) * Math.sin(dir);
      h.z += (3.8 / 60) * Math.cos(dir);
      render([h], i / 60);
      const foot = position('hero', 'foot1');
      if (i > 30 && last.y < 0.12601 && foot.y < 0.12601) {
        assert.ok(foot.distanceTo(last) < 0.001);
        assert.ok(bone('hero', 'foot1').elements[10] > 0.55);
        count++;
      }
      last = foot;
    }
    assert.ok(count > 15);
  }
});

test('a hit pushes the chest in the impulse direction before the hips yield and settle', () => {
  const { render, position } = rig();
  for (const kind of ['hero', 'ally', 'soldier', 'boss']) {
    const response = (side) => {
      const h = actor(kind);
      render([h], 0);
      h.dir = (side * Math.PI) / 2;
      h.hit = 1;
      h.impact = 1;
      render([h], 0.07);
      const head = position(kind, 'head');
      const brace = position(kind, 'waist');
      h.hit = 0;
      render([h], 0.19);
      assert.ok(position(kind, 'waist').y < brace.y - 0.022);
      render([h], 0.3);
      render([h], 0.44);
      return { head, rest: position(kind, 'head') };
    };
    const left = response(-1),
      right = response(1);
    assert.ok(right.head.x - left.head.x > 0.36, kind);
    assert.ok(right.rest.distanceTo(left.rest) < 1e-5, kind);
  }
});

test('a launch folds the legs, absorbs landing and settles back to full height', () => {
  const { render, position } = rig();
  for (const kind of ['hero', 'soldier']) {
    const h = actor(kind);
    const point = (name) => position(kind, name);
    render([h], 0);
    const idle = point('waist').y;
    h.flight = { duration: 0.62, time: 0.31 };
    h.y = 1.1;
    render([h], 0.31);
    assert.ok(point('foot1').y > h.y + 0.48);
    assert.ok(point('foot1').z - point('foot-1').z > 0.6);
    h.flight = null;
    h.y = 0;
    render([h], 0.38);
    assert.ok(point('waist').y < idle - 0.14);
    render([h], 0.5);
    render([h], 0.64);
    assert.ok(Math.abs(point('waist').y - idle) < 0.04);
  }
});

test('a broken guard stays low while a fallen soldier collapses without shrinking', () => {
  const { render, position, bone } = rig();
  const guard = actor('guard'),
    soldier = actor('soldier');
  const squad = [guard, soldier];
  render(squad, 0);
  const tall = position('guard', 'head').y;
  const leg = new T.Vector3().setFromMatrixColumn(bone('soldier', 'thigh1'), 1).length();
  guard.broken = 2;
  soldier.dir = Math.PI;
  for (let i = 1; i <= 22; i++) {
    soldier.dead = i / 23;
    render(squad, i / 60);
    assert.ok(render.relic(soldier).tip.y > 0);
  }
  assert.ok(position('guard', 'head').y < tall - 0.28);
  assert.ok(position('soldier', 'head').y < 0.62);
  assert.ok(position('soldier', 'head').z < -0.88);
  const fallen = new T.Vector3().setFromMatrixColumn(bone('soldier', 'thigh1'), 1).length();
  assert.ok(Math.abs(leg - fallen) < 0.04);
});

test('a roll cancelled from a low gesture keeps both the hands and the trailing tip clear of the ground', () => {
  const { render, position } = rig();
  const h = actor('hero');
  h.motion = 'pulse';
  h.skill = 0.55;
  render([h], 0);
  let tip = render.relic(h).tip.clone();
  h.skill = 0;
  h.dash = true;
  h.dashYaw = 0;
  for (let frame = 1; frame <= 40; frame++) {
    h.roll = frame / 40;
    render([h], frame / 120);
    const current = render.relic(h).tip;
    assert.ok(position('hero', 'hand1').y > 0);
    assert.ok(current.y > 0);
    assert.ok(current.distanceTo(tip) < 0.7);
    tip.copy(current);
  }
});
