import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/game/three.js';
import chapters from '../data/ranged.js';
import { controls, create } from '../assets/game/ranged.js';
import { rangedRun } from '../assets/game/ranged-play.js';

test('ranged chapters distinguish the historical turning point and fictional task', () => {
  assert.equal(chapters.filter((x) => x.mode === 'bow').length, 12);
  assert.equal(chapters.filter((x) => x.mode === 'scope').length, 6);
  for (const field of ['id', 'hero', 'moment', 'objective', 'source'])
    assert.equal(new Set(chapters.map((x) => x[field])).size, 18);
  assert.equal(new Set(chapters.map((x) => x.land)).size, 8);
  assert.equal(new Set(chapters.map((x) => x.ordeal)).size, 4);
  for (const chapter of chapters) {
    for (const key of ['text', 'prologue', 'aftermath']) assert.ok(chapter[key].length >= 50, chapter.id);
    assert.equal(new URL(chapter.source).protocol, 'https:');
    assert.match(chapter.id, /^[a-z]{2}-[a-z0-9-]+$/);
    assert.ok(chapter.objective.length < 24);
    assert.ok(Math.abs(chapter.lat) <= 90 && Math.abs(chapter.lon) <= 180);
    const help = controls(chapter);
    assert.ok(help.guide.includes(help.skill));
    assert.ok(help.guide.length < 100);
    assert.doesNotMatch([chapter.prologue, chapter.objective, help.guide].join(' '), /幻鳥|光弓|光核|光印|結界|翼ある影/);
  }
});

test('all courses can be cleared on a phone and desktop with held fire and timed skills', () => {
  for (const stage of chapters) {
    for (const [aspect, hz] of [
      [0.46, 30],
      [1.84, 60],
    ]) {
      const game = rangedRun(stage);
      game.aspect = aspect;
      const view = game.view;
      const events = new Set();
      let boss = false,
        ward = false;
      for (let frame = 0; frame < 90 * hz && !view.result; frame++) {
        const target = game.targets.find((f) => f.boss);
        boss ||= !!target;
        ward ||= !!target?.ward;
        const fire = { attack: true, skill: view.skill === 1, dash: game.targets.some((f) => f.dive > 0.03) };
        game.update(1 / hz, fire);
        if (view.notice) events.add(view.notice);
        if (!view.reticle.every((x) => x >= 0 && x <= 1) || game.targets.length > 6) assert.fail(stage.id);
      }
      assert.equal(view.result, 'clear', stage.id);
      assert.equal(view.goal, view.progress);
      assert.ok(view.health > 0 && view.score > 0 && boss && ward);
      assert.ok(events.has('史実　' + stage.moment));
      assert.ok(events.has('創作　' + stage.objective));
      assert.ok(game.time > 28 && game.time < 90);
      const score = view.score;
      assert.equal(game.update(0.05, { attack: true }).score, score);
    }
  }
});

test('idling cannot win and the captain’s guard can be broken by deliberate precision without a skill', () => {
  for (const stage of [chapters[0], chapters.at(-1)]) {
    const idle = rangedRun(stage);
    for (let i = 0; i < 600; i++) idle.update(0.05);
    assert.equal(idle.view.result, 'lost');
    const run = rangedRun(stage);
    let barrier = false;
    for (let i = 0; i < 1800 && !run.view.result; i++) {
      const target = run.targets[0];
      if (target?.ward) barrier = true;
      run.update(0.05, {
        attack: true,
        aiming: !!target,
        pointerX: target?.x,
        pointerY: target?.y,
        dash: run.targets.some((f) => f.dive > 0.1),
      });
    }
    assert.equal(run.view.result, 'clear', stage.id);
    assert.ok(barrier);
    assert.equal(run.view.skill, 1);
  }
});

test('fire assist alone cannot clear a captain’s guard and the on-screen hint describes both solutions', () => {
  for (const stage of chapters) {
    const run = rangedRun(stage);
    for (let i = 0; i < 2700 && !run.view.result; i++)
      run.update(1 / 30, { attack: true, dash: run.targets.some((f) => f.dive > 0.12) });
    assert.equal(run.view.result, null);
    assert.ok(run.targets.some((f) => f.ward));
    assert.ok(run.view.notice.includes(controls(stage).skill));
    assert.ok(run.view.notice.includes('手動'));
    for (let i = 0; i < 500 && !run.view.result; i++)
      run.update(1 / 30, {
        attack: true,
        skill: run.view.skill === 1,
        dash: run.targets.some((f) => f.dive > 0.12),
      });
    assert.equal(run.view.result, 'clear', stage.id);
  }
});

test('multi-touch inputs trigger once per press and evasion protects against an incoming attack', () => {
  const run = rangedRun(chapters[1]);
  while (!run.targets.some((f) => f.dive > 0.2)) run.update(0.025);
  run.update(0.025, { dash: true, skill: true });
  assert.equal(run.view.dash, 0);
  assert.equal(run.view.skill, 0);
  for (let i = 0; i < 80; i++) run.update(0.025, { dash: true, skill: true });
  assert.equal(run.view.dash, 1);
  assert.equal(run.view.health, 1);
  assert.ok(run.view.skill > 0 && run.view.skill < 0.5);
  run.update(0.025);
  run.update(0.025, { dash: true });
  assert.equal(run.view.dash, 0);
});

test('the scene and the marching ranks remain finite through portrait rotation and quality changes', () => {
  for (const [index, quality] of [
    [0, 'light'],
    [8, 'auto'],
    [15, 'high'],
  ]) {
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(57, 1, 0.08, 1500);
    const game = create({ T, scene, camera, stage: chapters[index], quality, reducedMotion: index === 0 });
    for (let i = 0; i < 110; i++) {
      camera.aspect = i < 50 ? 0.5 : 2.1;
      camera.updateProjectionMatrix();
      game.update(0.05, { attack: true, skill: i === 50, dash: i === 49 });
    }
    scene.updateMatrixWorld();
    const rank = scene.getObjectByName('Warriors · ranged · ' + chapters[index].id);
    assert.ok(rank?.isSkinnedMesh, 'articulated ranks');
    assert.ok(scene.getObjectByName('Warriors · foreground')?.isSkinnedMesh);
    for (const joint of ['head', 'arm1', 'arm-1', 'calf1', 'calf-1', 'foot1', 'foot-1', 'mantle', 'dispatch'])
      assert.ok(rank.skeleton.getBoneByName(joint));
    for (const bone of rank.skeleton.bones) assert.ok(bone.matrixWorld.elements.every(Number.isFinite));
    let meshes = 0;
    scene.traverse((object) => {
      assert.ok(object.matrixWorld.elements.every(Number.isFinite));
      if (object.geometry) {
        meshes++;
        assert.ok(object.geometry.attributes.position.array.every(Number.isFinite));
      }
      if (object.isInstancedMesh) {
        assert.ok(object.count <= object.instanceMatrix.count);
        assert.ok(object.instanceMatrix.array.every(Number.isFinite));
      }
    });
    assert.ok(meshes > 8 && meshes < 28);
    assert.ok(camera.projectionMatrix.elements.every(Number.isFinite));
    game.dispose();
  }
});

test('each chapter fields soldiers and a captain, with a separate friendly messenger in escort chapters', () => {
  for (const stage of chapters) {
    const game = rangedRun(stage);
    const roles = new Set();
    let messenger = false;
    for (let i = 0; i < 1800 && !game.view.result; i++) {
      game.update(0.05, {
        attack: true,
        skill: game.view.skill === 1,
        dash: game.targets.some((f) => f.dive > 0.03),
      });
      if (game.escort) {
        messenger = true;
        assert.ok(!game.targets.includes(game.escort));
      }
      for (const f of game.targets) roles.add(f.role);
      assert.doesNotMatch(game.view.notice, /幻鳥|光核|結界|宵の主/);
    }
    assert.equal(messenger, stage.ordeal === 'escort');
    assert.equal(roles.has('guard'), stage.ordeal === 'beacon');
    assert.ok(roles.has('captain'), stage.id);
    assert.ok(roles.has(stage.mode === 'bow' ? 'archer' : 'infantry'), stage.id);
  }
});
