import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../assets/game/three.js';
import chapters from '../data/ranged.js';
import { controls, create } from '../assets/game/ranged.js';
import { rangedRun } from '../assets/game/ranged-play.js';

// Aim with the pointer, draw fully, then release, as a player would.
function shooter(run, { aim = true, skill = true } = {}) {
  let held = false;
  return () => {
    const target =
      run.targets.find((f) => f.ward && f.alive > 0.3) ||
      run.targets.filter((f) => f.alive > 0.3).sort((a, b) => b.cycle - a.cycle)[0];
    held = !!target && (run.scoped ? !!run.focus : run.draw < 1);
    return {
      attack: run.scoped && held,
      pull: !run.scoped && held,
      skill: run.scoped && skill && run.view.skill === 1,
      dash: run.scoped && run.targets.some((f) => f.dive > 0.03),
      ...(aim && target ? { aiming: true, pointerX: target.x, pointerY: target.y } : {}),
    };
  };
}

test('ranged chapters distinguish the historical turning point and fictional task', () => {
  assert.equal(chapters.filter((x) => x.mode === 'bow').length, 17);
  assert.equal(chapters.filter((x) => x.mode === 'scope').length, 6);
  for (const field of ['id', 'hero', 'moment', 'objective', 'source'])
    assert.equal(new Set(chapters.map((x) => x[field])).size, 23);
  assert.equal(new Set(chapters.map((x) => x.land)).size, 8);
  assert.equal(new Set(chapters.map((x) => x.ordeal)).size, 4);
  for (const chapter of chapters) {
    for (const key of ['text', 'prologue', 'aftermath']) assert.ok(chapter[key].length >= 50, chapter.id);
    assert.equal(new URL(chapter.source).protocol, 'https:');
    assert.match(chapter.id, /^[a-z]{2}-[a-z0-9-]+$/);
    assert.ok(chapter.objective.length < 24);
    assert.ok(Math.abs(chapter.lat) <= 90 && Math.abs(chapter.lon) <= 180);
    const help = controls(chapter);
    if (chapter.mode === 'bow') {
      assert.match(help.guide, /左指を離す/);
      assert.doesNotMatch(help.guide, /一斉射|回避/);
    } else assert.ok(help.guide.includes(help.skill));
    assert.ok(help.guide.length < 100);
    assert.doesNotMatch(
      [chapter.prologue, chapter.objective, help.guide].join(' '),
      /幻鳥|光弓|光核|光印|結界|翼ある影/,
    );
  }
});

test('all courses can be cleared on a phone and desktop by aiming, drawing and releasing', () => {
  for (const stage of chapters) {
    for (const [aspect, hz] of [
      [0.46, 30],
      [1.84, 60],
    ]) {
      const game = rangedRun(stage);
      game.aspect = aspect;
      const view = game.view;
      const pilot = shooter(game);
      const events = new Set();
      let boss = false,
        ward = false;
      for (let frame = 0; frame < 90 * hz && !view.result; frame++) {
        const target = game.targets.find((f) => f.boss);
        boss ||= !!target;
        ward ||= !!target?.ward;
        game.update(1 / hz, pilot());
        if (view.notice) events.add(view.notice);
        if (!view.reticle.every((x) => x >= 0 && x <= 1) || game.targets.length > 2) assert.fail(stage.id);
      }
      assert.equal(view.result, 'clear', stage.id);
      assert.equal(view.goal, view.progress);
      assert.ok(view.health > 0 && view.score > 0 && boss && ward);
      assert.ok(events.has('史実　' + stage.moment));
      assert.ok(events.has('創作　' + stage.objective));
      assert.ok(game.time > 20 && game.time < 90);
      const score = view.score;
      assert.equal(game.update(0.05, { attack: true }).score, score);
    }
  }
});

test('idling cannot win and the captain’s guard can be broken by deliberate precision without a skill', () => {
  for (const stage of [chapters[0], chapters.at(-1)]) {
    const idle = rangedRun(stage);
    for (let i = 0; i < 1800; i++) idle.update(0.05);
    assert.equal(idle.view.result, 'lost');
    const run = rangedRun(stage);
    const pilot = shooter(run, { skill: false });
    let barrier = false;
    for (let i = 0; i < 1800 && !run.view.result; i++) {
      const target = run.targets[0];
      if (target?.ward) barrier = true;
      run.update(0.05, pilot());
    }
    assert.equal(run.view.result, 'clear', stage.id);
    assert.ok(barrier);
    assert.equal(run.view.skill, 1);
  }
});

test('the sight never picks a target and no arrow flies until the string is released', () => {
  for (const stage of [chapters.find((c) => c.mode === 'bow')]) {
    const run = rangedRun(stage);
    for (let i = 0; i < 300 && !run.view.result; i++)
      run.update(1 / 30, { attack: true, dash: i % 60 === 0 });
    assert.equal(run.shots, 0);
    assert.equal(run.view.progress, 0);
    assert.ok(Math.hypot(run.view.reticle[0] - 0.5, run.view.reticle[1] - 0.45) < 0.12);
    assert.equal(run.draw, 1);
    run.update(1 / 30, {});
    assert.equal(run.shots, 1);
    assert.equal(run.draw, 0);
    // A quick tap still gets a weaker shot away.
    for (let i = 0; i < 60; i++) run.update(1 / 30, {});
    run.update(1 / 30, { attack: true });
    assert.equal(run.shots, 1);
    for (let i = 0; i < 15; i++) run.update(1 / 30, {});
    assert.equal(run.shots, 2);
  }
});

test('only the left thumb releases a shot, even if the right thumb is repositioned', () => {
  const run = rangedRun(chapters.find((c) => c.mode === 'bow'));
  const step = (n, input) => {
    for (let i = 0; i < n; i++) run.update(1 / 30, input);
  };
  step(30, { pull: true });
  assert.equal(run.draw, 1);
  assert.equal(run.shots, 0);
  step(5, { pull: true, grip: true, aiming: true, relative: true, dx: 0.05 });
  assert.ok(run.view.reticle[0] > 0.5);
  step(1, { pull: true });
  assert.equal(run.shots, 0, 'lifting the aiming thumb must not fire');
  assert.equal(run.draw, 1);
  step(5, { pull: true, aiming: true, relative: true, dx: -0.02 });
  step(1, { aiming: true, grip: true });
  assert.equal(run.shots, 1, 'lifting the left thumb fires while aiming');
  step(10, {});
  assert.equal(run.draw, 0);
  assert.equal(run.shots, 1);
  step(30, { pull: true, skill: true });
  assert.equal(run.concentration, 0);
  step(1, { cancelDraw: true });
  step(10, {});
  assert.equal(run.shots, 1, 'a cancelled touch must not fire');
  step(1, { releaseDraw: true });
  assert.equal(run.shots, 2, 'a short tap between frames is counted once');
});

test('the rifle fires the moment the button is pressed and has to be reloaded', () => {
  const run = rangedRun(chapters.find((c) => c.mode === 'scope'));
  run.update(1 / 30, { attack: true });
  assert.equal(run.shots, 1);
  run.update(1 / 30, {});
  run.update(1 / 30, { attack: true });
  assert.equal(run.shots, 1);
  for (let i = 0; i < 30; i++) run.update(1 / 30, {});
  run.update(1 / 30, { attack: true });
  assert.equal(run.shots, 2);
});

test('the captain’s guard hint names the skill and the deliberate shot', () => {
  for (const stage of chapters) {
    const run = rangedRun(stage);
    const pilot = shooter(run, { skill: false });
    let hint = '';
    for (let i = 0; i < 2700 && !run.view.result && !hint; i++) {
      run.update(1 / 30, pilot());
      if (run.targets.some((f) => f.ward)) hint = run.view.notice;
    }
    assert.ok(hint.includes(stage.mode === 'bow' ? '十分に引いて' : '集中') && hint.includes('急所'), stage.id);
  }
});

test('multi-touch inputs trigger once per press and evasion protects against an incoming attack', () => {
  const run = rangedRun(chapters.find((c) => c.mode === 'scope'));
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
      game.update(0.05, { attack: i % 16 < 13, skill: i === 50, dash: i === 49 });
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
    const pilot = shooter(game);
    let messenger = false;
    for (let i = 0; i < 1800 && !game.view.result; i++) {
      game.update(0.05, pilot());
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
