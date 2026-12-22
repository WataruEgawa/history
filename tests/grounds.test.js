import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/game/three.js';
import { Battle, STEP, stages } from '../assets/game/battle.js';
import { advance, constrain, range, steer } from '../assets/game/navigation.js';
import { boundaryFor, furnishingsFor } from '../assets/game/layout.js';
import { margin, clearance } from '../assets/game/grounds-floor.js';
import { makeGrounds } from '../assets/game/grounds.js';

test('each campaign has its own concave footprint, matched furnishings and reachable sites', () => {
  const shapes = new Set();
  for (const [i, stage] of stages.entries()) {
    const game = new Battle(i);
    const layout = game.obstacles;
    const plan = boundaryFor(stage.id);
    assert.equal(plan, layout.boundary);
    assert.equal(plan.points.length, plan.edges.length);
    shapes.add(JSON.stringify(plan.points));
    assert.ok(
      plan.edges.some((e, j) => {
        const next = plan.edges[(j + 1) % plan.edges.length];
        return e.dx * next.dz - e.dz * next.dx < 0;
      }),
      stage.id,
    );
    for (const e of plan.edges) {
      assert.ok(e.length > 0.1 && Math.hypot(e.x, e.z) < 16.36);
      const x = e.x + e.dx * 0.5,
        z = e.z + e.dz * 0.5;
      assert.ok(margin(x + e.nx * 0.02, z + e.nz * 0.02, plan) > 0);
      assert.ok(margin(x - e.nx * 0.02, z - e.nz * 0.02, plan) < 0);
    }
    const props = furnishingsFor(stage.id);
    assert.equal(props.length, layout.length);
    assert.deepEqual(
      props.map(({ x, z, r }) => ({ x, z, r })),
      [...layout],
    );
    assert.ok(props.some((p) => Math.hypot(p.x, p.z) < 7));
    for (const p of props) assert.ok(margin(p.x, p.z, plan) > p.r + 1);
    for (const a of [game.hero, ...game.allies, ...game.foes])
      assert.ok(clearance(a.x, a.z, layout) >= a.radius * 0.76 - 0.00001, stage.id);
    for (const p of game.orders.sites) assert.ok(clearance(p.x, p.z, layout) > 1.65, stage.id);
    for (const [x, z] of [...game.mission.path, ...(stage.points || [])])
      assert.ok(clearance(x, z, layout) > 1, stage.id);
  }
  assert.equal(shapes.size, 12);
});

test('troops and the largest boss can run every errand and objective in order', () => {
  for (const [i, stage] of stages.entries()) {
    const game = new Battle(i);
    const route = [...game.mission.path, ...(stage.points || [])].map(([x, z]) => ({ x, z }));
    route.push(...game.orders.sites, game.hero);
    for (const kind of ['soldier', 'guard', 'boss']) {
      const actor = game.actor(kind, 0, 8, 100);
      for (const site of route) {
        for (let j = 0; j < 720 && range(actor, site) > 0.55; j++) {
          steer(actor, site, 4, STEP, game.obstacles);
          if (clearance(actor.x, actor.z, game.obstacles) < actor.radius * 0.76 - 0.00001)
            assert.fail(stage.id);
        }
        assert.ok(range(actor, site) < 0.6, stage.id + ' ' + kind);
      }
    }
  }
});

test('the Tenochtitlan quay blocks a long dash and the NPC takes the bridge', () => {
  const game = new Battle(stages.findIndex((s) => s.id === 'mx-fall'));
  const actor = game.actor('soldier', 8, -4, 100);
  advance(actor, 0, 9, game.obstacles);
  assert.ok(actor.z < -2.45);
  const end = { x: 8, z: 4.5 };
  let crossed = false;
  for (let j = 0; j < 600 && range(actor, end) > 0.5; j++) {
    steer(actor, end, 3.5, STEP, game.obstacles);
    if (Math.abs(actor.z) < 1) {
      assert.ok(actor.x < 3.8);
      crossed = true;
    }
  }
  assert.ok(crossed);
  assert.ok(range(actor, end) < 0.6);
});

test('off-field reinforcements and large contact corrections resolve inside walls and props', () => {
  for (const [i, stage] of stages.entries()) {
    const game = new Battle(i);
    const actor = game.actor('boss', 0, 0, 100);
    for (let x = -16; x <= 16; x++)
      for (let z = -16; z <= 16; z++) {
        actor.x = x;
        actor.z = z;
        constrain(actor, game.obstacles);
        if (clearance(actor.x, actor.z, game.obstacles) < actor.radius * 0.76 - 0.00001)
          assert.fail(stage.id + ' at ' + x + ',' + z);
      }
  }
});

test('field geometry batches all physical details and tracks the camera subject without rebuilding', () => {
  const landscape = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ map: new T.Texture() }));
  landscape.name = 'Landscape';
  for (const [i, stage] of stages.entries()) {
    const scene = new T.Scene();
    scene.add(landscape);
    const update = makeGrounds(T, scene, stage, i % 2 === 0);
    const walls = scene.getObjectByName('Field walls');
    assert.ok(walls?.castShadow && walls.receiveShadow);
    assert.equal(walls.material.map, landscape.material.map);
    assert.ok(scene.children.length <= 4);
    const count = walls.geometry.attributes.position.count;
    assert.ok(count > 8000 && count < 120000);
    for (const child of scene.children.slice(1)) {
      assert.ok(child.geometry.attributes.position.array.every(Number.isFinite));
    }
    update(0.6, { x: 1, y: 0, z: 8 });
    update(1.4, { x: 0, y: 0.2, z: -5, kind: 'boss' });
    assert.equal(walls.geometry.attributes.position.count, count);
    const water = scene.getObjectByName('Water beyond playable banks');
    if (water) assert.equal(water.material.uniforms.t.value, 1.4);
  }
});
