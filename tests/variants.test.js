import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import * as T from '../assets/game/three.js';
import { variants, variantStages } from '../assets/game/variants.js';
import { makeActors } from '../assets/game/actors.js';
import { recordFor } from '../assets/game/history.js';
import { routes } from '../assets/game/routes.js';
import { lifeYears } from '../data/lifespans.js';
import { leaders } from '../assets/game/leaders.js';

test('new chapters are fought by people named in the histories, with their own scenery and words', () => {
  for (const stage of variantStages) {
    const record = recordFor(stage);
    assert.equal(record.hero, record.person, stage.id);
    assert.ok(lifeYears(record.hero), record.hero);
    const route = routes.find((r) => r.stage.id === stage.id);
    assert.ok(!route.opening && route.prologue.length > 50, stage.id);
    assert.equal(leaders(stage).ally.name, record.hero);
    const base = JSON.stringify(variants[stage.id].tables);
    assert.doesNotMatch(base, /結晶|光弾|魔/);
    assert.ok(existsSync(new URL('../assets/game/' + stage.scene + '.webp', import.meta.url)));
  }
});

test('named generals share the crowd’s skeleton and move like any other hero', () => {
  for (const stage of variantStages) {
    const scene = new T.Scene();
    const draw = makeActors(T, scene, stage.biome, stage.id);
    const hero = { kind: 'hero', role: 'hero', x: 0, y: 0, z: 0, yaw: 0.3, phase: 1 };
    for (let i = 0; i <= 20; i++) {
      hero.attack = i / 20;
      hero.motion = i % 2 ? 'rise' : 'sweep';
      draw([hero], i / 20);
      const { tip, base } = draw.relic(hero);
      assert.ok(tip.distanceTo(base) > 0.43 && Number.isFinite(tip.length()), stage.id);
    }
  }
});
