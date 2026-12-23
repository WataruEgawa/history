import test from 'node:test';
import assert from 'node:assert/strict';
import { lifeYears, lifespan } from '../data/lifespans.js';
import { historicalCast } from '../assets/game/leaders.js';
import { routes } from '../assets/game/routes.js';

test('every historical figure has life years that include the battle', () => {
  for (const route of routes)
    for (const { name } of historicalCast(route.stage)) {
      const life = lifeYears(name);
      assert.ok(life, name);
      const [birth, death] = life;
      if (birth.year !== null) assert.ok(birth.year < route.event.year, name);
      if (death.year !== null) assert.ok(death.year + (death.approx ? 5 : 0) >= route.event.year, name);
    }
});
test('uncertain years are labelled, never shown as facts', () => {
  assert.equal(lifespan('織田信長'), '1534年 – 1582年');
  assert.equal(lifespan('オクタウィアヌス'), '紀元前63年 – 14年');
  assert.equal(lifespan('明智光秀'), '生年不詳 – 1582年');
  assert.equal(lifespan('竹崎季長'), '1246年 – 没年不詳');
  assert.equal(lifespan('ダティス'), '生没年不詳');
  assert.equal(lifespan('レウィ・マニアポト'), '生年不詳 – 1894年');
});
