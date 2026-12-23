import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { events, byId, periodOf, periods, art } from '../atlas.js';
import { importance } from '../assets/game/importance.js';
import { panelFor, illustration } from '../assets/game/illustrations.js';
import { snapshots } from '../data/realms.js';
import { paint } from '../assets/game/realms.js';
import { courses } from '../assets/game/journeys.js';
import { routes, playable } from '../assets/game/routes.js';
import { stages, Battle } from '../assets/game/battle.js';
import { choices, historicalCast, leaders, choose, rally, effect, pressure, campaignOrder } from '../assets/game/leaders.js';
import world from '../data/world.js';
const exists = (file) => existsSync(new URL('../' + file, import.meta.url));
test('all reader rows have safe text, a grade, unique keys, a visual, and a revision link for each note', () => {
  assert.ok(events.length > 3000);
  assert.ok(events.filter((e) => e.country === 'JP').length >= 200);
  assert.equal(new Set(events.map((e) => e.id)).size, events.length);
  for (const e of events) {
    assert.ok(importance(e) >= 1 && importance(e) <= 5 && Number.isInteger(importance(e)));
    assert.doesNotMatch(e.place + e.title + e.text, /[<>]/, e.id);
    if (e.revision) {
      assert.ok(Number.isSafeInteger(e.revision) && e.revision > 0);
      assert.equal(e.source, 'https://ja.wikipedia.org/w/index.php?oldid=' + e.revision);
      assert.doesNotMatch(e.place + e.title + e.text, /["&<>]/);
    }
    assert.match(illustration(e), /<img /);
    if (art(e)) assert.ok(exists(art(e)));
    else {
      const panel = panelFor(e);
      assert.ok(Number.isInteger(panel) && panel >= 0 && panel < 132, e.id);
      assert.ok(exists('assets/epochs/' + Math.floor(panel / 12) + '.webp'));
    }
  }
});
test('all sixteen representative dates have map shapes and further reading', () => {
  assert.equal(snapshots.length, periods.length);
  for (const [i, s] of snapshots.entries()) {
    assert.equal(periodOf(s.year), i);
    assert.match(s.source, /^https:\/\//);
    assert.equal(s.states.length, 6);
    assert.equal(new Set(s.states.map((state) => state.color)).size, 6);
    for (const state of s.states) {
      assert.ok(state.note && state.name);
      if (state.source) assert.equal(new URL(state.source).protocol, 'https:');
      assert.doesNotMatch(paint(state), /NaN|undefined/);
      for (const area of state.area.split('|')) {
        if (/^[A-Z]{2}$/.test(area)) assert.ok(world[area], area);
        else assert.ok(area.split(' ').length >= 3);
      }
    }
  }
});
test('the two reading courses are chronological and include playable stops', () => {
  for (const course of courses) {
    assert.ok(course.stops.length >= 60);
    const rows = course.stops.map((s) => s.event);
    assert.equal(new Set(rows).size, rows.length);
    assert.ok(rows.filter(playable).length >= 3);
    for (const [i, e] of rows.entries()) {
      assert.ok(e && !e.revision);
      if (i) assert.ok(e.year >= rows[i - 1].year, e.id);
    }
  }
});
test('every action chapter has named opposing figures and a close lead-in or dedicated prologue', () => {
  assert.equal(routes.length, 60);
  for (const { stage, opening, event, prologue } of routes) {
    assert.ok(event && playable(event));
    if (opening) assert.ok(event.year >= byId.get(opening).year && event.year - byId.get(opening).year <= 7);
    else assert.ok(prologue.length > 16);
    const p = leaders(stage);
    assert.ok(p.ally.name && p.enemy.name && p.ally.name !== p.enemy.name);
    if (stage.mode) assert.ok(p.source.startsWith('https://') && p.context.length > 30);
    assert.ok(exists(p.ally.face) && exists(p.enemy.face));
    const options = choices(stage, stages);
    assert.equal(options[0].name, p.ally.name);
    assert.ok(options.length >= 16);
    for (const choice of options) {
      assert.ok(effect(choice, stage));
      assert.ok(exists(choice.face));
      assert.notEqual(choice.name, p.enemy.name);
    }
    assert.equal(new Set(options.map((p) => p.name)).size, options.length);
    assert.equal(choose(stage, stages, 'bad value').name, p.ally.name);
  }
  assert.equal(routes.find((r) => r.stage.id === 'jp-honnoji').opening, 'jp-takamatsu');
});
test('orders and enemy phases change actual battle state, campaign orders only trigger once', () => {
  const game = new Battle();
  const options = choices(stages[0], stages);
  rally(game, options[0]);
  assert.equal(game.power, 74);
  rally(game, options[1]);
  assert.equal(game.ward, 8);
  const boss = game.spawn('boss', 2, 0);
  pressure(game);
  const hp = boss.hp;
  game.damage(boss, 100, game.hero, 0, true, 'normal');
  assert.equal(hp - boss.hp, 65);
  const order = campaignOrder(options[1]);
  const view = { health: 1, progress: 0, goal: 6, score: 120 };
  assert.equal(order.apply(view), '');
  assert.equal(order.advance(0.02), 0.02);
  view.progress = 3;
  assert.ok(order.apply(view));
  assert.equal(order.advance(0.02), 0.01);
  order.advance(8);
  assert.equal(order.apply(view), '');
  assert.equal(order.advance(0.02), 0.02);
  view.progress = 5;
  order.apply(view);
  assert.ok(order.pressure && order.advance(0.02) > 0.02);
  order.advance(5);
  assert.ok(!order.pressure);
});

test('each chapter has its own pair of orders, with one or two opportunities to counter enemy pressure', () => {
  const allied = new Set(),
    opposed = new Set();
  for (const { stage } of routes) {
    const { threat, rhythm } = leaders(stage);
    const chief = choices(stage, stages)[0];
    assert.ok(chief.order && threat);
    allied.add(chief.order);
    opposed.add(threat);
    if (!stage.mode) continue;
    const order = campaignOrder({ ...chief, power: 'spirit' }, rhythm);
    for (const at of rhythm.at) {
      order.apply({ health: 1, progress: at, goal: 1, score: 500 });
      assert.ok(order.pressure);
      assert.equal(order.advance(0.02), 0.02 * rhythm.speed);
      order.intervene();
      assert.ok(!order.pressure && order.slowed);
      assert.equal(order.advance(0.02), 0.01);
      order.advance(4);
      assert.ok(!order.slowed);
      order.apply({ health: 1, progress: at, goal: 1, score: 500 });
      assert.ok(!order.pressure, stage.id);
    }
  }
  assert.equal(allied.size, routes.length);
  assert.equal(opposed.size, routes.length);
});

test('historic portraits stay attached to the same sitter across stages, guest orders and the gallery', () => {
  const gallery = new Map();
  for (const { stage } of routes) {
    for (const { name, face } of historicalCast(stage)) {
      if (gallery.has(name)) assert.equal(face, gallery.get(name), name);
      assert.ok(exists(face), name);
      gallery.set(name, face);
    }
  }
  assert.equal(gallery.size, 118);
  assert.equal(new Set(gallery.values()).size, gallery.size);
  for (const { stage } of routes) {
    for (const { name, face } of choices(stage, stages)) assert.equal(face, gallery.get(name), name);
  }
  for (const [name, file] of Object.entries({
    榎本武揚: 'enomoto-takeaki',
    黒田清隆: 'kuroda-kiyotaka',
    'アルトゥーロ・プラット': 'arturo-prat',
    セテワヨ: 'cetshwayo',
    東郷平八郎: 'togo-heihachiro',
    山本五十六: 'yamamoto-isoroku',
    'ドワイト・アイゼンハワー': 'eisenhower',
    'ダグラス・マッカーサー': 'macarthur',
    金日成: 'kim-il-sung',
    'マーガレット・サッチャー': 'thatcher',
    'レオポルド・ガルティエリ': 'galtieri',
  })) assert.equal(gallery.get(name), './assets/game/leaders/' + file + '.webp', name);
});
