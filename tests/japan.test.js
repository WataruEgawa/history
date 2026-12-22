import test from 'node:test';
import assert from 'node:assert/strict';
import japan from '../data/japan.js';
import { byId, themes, search } from '../atlas.js';

test('Japan survey adds original, located articles with individual references and editorial weights', () => {
  assert.ok(japan.length >= 80);
  for (const field of ['id', 'title', 'text', 'source']) {
    assert.equal(new Set(japan.map((e) => e[field])).size, japan.length, field);
  }
  for (const item of japan) {
    const { id, year, country, lat, lon, place, stars, theme, source, text } = item;
    assert.match(id, /^jp-[a-z0-9-]+$/);
    assert.equal(byId.get(id), item, id);
    assert.equal(country, 'JP');
    assert.ok(Number.isInteger(year) && year !== 0, id);
    assert.ok(Number.isInteger(stars) && stars >= 1 && stars <= 5, id);
    assert.ok(place.length >= 2 && lat > 24 && lat < 46 && lon > 122 && lon < 147, id);
    assert.ok(themes.includes(theme), id);
    assert.ok(text.length >= 55 && text.length <= 100 && text.endsWith('。'), id);
    const url = new URL(source);
    assert.equal(url.protocol, 'https:');
    assert.ok(url.pathname.length > 1 && !url.searchParams.has('q'), id);
  }
  assert.deepEqual(new Set(japan.map((e) => e.theme)), new Set(themes));
});

test('the main Japan timeline keeps its stable links and distinguishes uncertain dates from enactments', () => {
  for (const [key, year] of Object.entries({
    'asuka-buddhism': 538,
    isshi: 645,
    heijo: 710,
    daibutsu: 752,
    genji: 1008,
    fujiwara: 1018,
    joei: 1232,
    onin: 1467,
    sekigahara: 1600,
    dejima: 1641,
    perry: 1853,
    restoration: 1868,
    'constitution-meiji': 1889,
    surrender: 1945,
    constitution: 1947,
    'okinawa-return': 1972,
  })) {
    const id = 'jp-' + key;
    assert.equal(byId.get(id)?.year, year, id);
    assert.ok(byId.get(id).stars >= 4, id);
  }
  assert.equal(byId.get('jp-asuka-buddhism').approx, true);
  assert.match(byId.get('jp-asuka-buddhism').text, /552年/);
  assert.match(byId.get('jp-constitution').title, /施行/);
  assert.match(byId.get('jp-constitution-meiji').title, /発布/);
});

test('search includes island cultures, social history and the perspectives of people affected by war', () => {
  for (const [query, id] of [
    ['アイヌ　神謡集', 'jp-chiri'],
    ['琉球　おもろ', 'jp-omoro'],
    ['魚津　米騒動', 'jp-uozu'],
    ['沖縄戦　住民', 'jp-okinawabattle'],
    ['女性　選挙', 'jp-women46'],
    ['台湾　下関', 'jp-shimonoseki'],
    ['福島　避難', 'jp-fukushima'],
  ])
    assert.ok(
      search(query, japan).some((e) => e.id === id),
      query,
    );
});
