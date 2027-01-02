import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  events,
  byId,
  themes,
  regions,
  region,
  inPeriod,
  periods,
  periodOf,
  dateLabel,
  search,
  art,
} from '../atlas.js';
import world from '../data/world.js';
import { project, groupPins } from '../map.js';

test('each event has a stable key, modern locator, dates and further reading', () => {
  assert.equal(byId.size, events.length);
  for (const e of events) {
    assert.match(e.id, /^[a-z]{2}-[a-z0-9-]+$/);
    assert.ok(Number.isInteger(e.year) && periodOf(e.year) >= 0, e.id);
    assert.ok(world[e.country] && regions.includes(region(e.country)), e.country);
    assert.ok(
      themes.includes(e.theme) && e.title && e.place && e.text.length >= (e.revision ? 17 : 42),
      e.id,
    );
    assert.equal(new URL(e.source).protocol, 'https:');
    assert.doesNotMatch(e.source, /["<>]/);
    assert.ok(Math.abs(e.lat) < 90 && Math.abs(e.lon) <= 180, e.id);
    const [x, y] = project(e.lon, e.lat);
    assert.ok(x > 0 && x < 1440 && y > 0 && y < 720, e.id);
    if (art(e)) assert.ok(existsSync(new URL('../' + art(e), import.meta.url)));
  }
});
test('all years except zero fall in one period, including BCE boundaries', () => {
  for (let year = -3500; year <= 2025; year++) {
    if (!year) continue;
    assert.equal(periods.filter(([a, b]) => a <= year && year <= b).length, 1);
  }
  for (const year of [-3501, 0, 2026]) assert.equal(periodOf(year), -1);
  assert.equal(periodOf(-1), 1);
  assert.equal(periodOf(1), 2);
  assert.equal(dateLabel({ year: -500, approx: true }), '紀元前500年ごろ');
});
test('every period offers cross-regional comparison and at least five questions', () => {
  for (let i = 0; i < periods.length; i++) {
    const entries = inPeriod(i);
    assert.ok(entries.length >= 5);
    assert.ok(entries.some((e) => e.country === 'JP'));
    assert.ok(new Set(entries.map((e) => region(e.country))).size >= 4);
    assert.equal(regions.flatMap((area) => inPeriod(i, area)).length, entries.length);
  }
});
test('search and filters support ordinary Japanese input', () => {
  assert.deepEqual(
    search('京都　１５８２').map((e) => e.id),
    ['jp-honnoji'],
  );
  assert.ok(search('るたー').includes(byId.get('de-luther')));
  assert.ok(inPeriod(7, 'アジア', '戦争・紛争').includes(byId.get('jp-honnoji')));
  assert.equal(
    inPeriod(7, '南米', '戦争・紛争').some((e) => e.country === 'JP'),
    false,
  );
});
test('grouping preserves every map event at phone and desktop sizes', () => {
  for (let i = 0; i < periods.length; i++) {
    for (const w of [320, 390, 850, 1440, 3000]) {
      const points = inPeriod(i).map((event) => {
        const [x, y] = project(event.lon, event.lat).map((n) => (n * w) / 1440);
        return { x, y, event };
      });
      const clusters = groupPins(points, 29);
      const ids = clusters.flatMap((c) => c.items.map((e) => e.id));
      assert.equal(new Set(ids).size, points.length);
      assert.equal(ids.length, points.length);
    }
  }
});

test('verified treaty references link directly to archival sources', () => {
  for (const [id, url] of [
    ['jp-ansei', 'https://www.archives.go.jp/exhibition/digital/bakumatsu/contents/20.html'],
    ['jp-treaty-revision', 'https://www.archives.go.jp/exhibition/digital/modean_state/contents/achievement/index.html'],
  ]) {
    const entry = byId.get(id);
    assert.equal(entry.source, url);
    assert.equal(entry.lookup, false);
  }
  const fallback = byId.get('jp-flame-pots');
  assert.equal(fallback.lookup, true);
  assert.match(fallback.source, /wikipedia\.org/);
});

test('Japanese suffrage articles distinguish legislation, elections and the two chambers', () => {
  const first = byId.get('jp-diet');
  assert.equal(first.year, 1890);
  assert.match(first.text, /7月1日.*300人.*貴族院.*勅選/);
  const male = byId.get('jp-suffrage');
  assert.equal(male.year, 1925);
  assert.match(male.text, /5月5日.*満25歳.*救済.*1928年2月/);
  assert.equal(male.source, 'https://www.ndl.go.jp/modern/cha3/description13.html');
  const women = byId.get('jp-women46');
  assert.equal(women.year, 1946);
  assert.match(women.text, /1945年12月.*20歳以上.*25歳以上.*1946年4月10日.*39人/);
  assert.equal(women.source, 'https://www.archives.go.jp/exhibition/digital/woman/contents/22.html');
});

test('1952 peace treaty distinguishes restored independence from continuing US administration', () => {
  const entry = byId.get('jp-independence');
  assert.equal(entry.year, 1952);
  assert.match(entry.text, /4月28日.*独立.*安保条約.*沖縄・奄美・小笠原.*米国の施政下/);
  assert.equal(entry.source, 'https://www.archives.go.jp/learning/quiz_7/');
  assert.notEqual(entry.lookup, true);
});

test('the island returns occurred separately from the 1952 peace treaty and 1972 Okinawa return', () => {
  const tokara = byId.get('jp-tokara-return');
  assert.equal(tokara.year, 1952);
  assert.match(tokara.text, /下七島.*2月10日.*復帰.*三島村.*十島村/);
  assert.equal(tokara.source, 'https://www.pref.kagoshima.jp/ab23/pr/gaiyou/rekishi/kindai/tokarahukki.html');
  assert.ok(search('トカラ列島').includes(tokara));
  const amami = byId.get('jp-amami-return');
  const ogasawara = byId.get('jp-ogasawara-return');
  assert.equal(amami.year, 1953);
  assert.match(amami.text, /12月24日.*翌25日.*復帰/);
  assert.equal(amami.source, 'https://www.archives.go.jp/ayumi/kobetsu/s28_1953_02.html');
  assert.equal(ogasawara.year, 1968);
  assert.match(ogasawara.text, /4月5日.*6月26日.*返還式/);
  assert.equal(ogasawara.source, 'https://www.archives.go.jp/ayumi/kobetsu/s43_1968_01.html');
  for (const entry of [tokara, amami, ogasawara]) {
    assert.equal(entry.country, 'JP');
    assert.notEqual(entry.lookup, true);
    assert.ok(inPeriod(periodOf(entry.year), 'アジア', '政治・社会').includes(entry));
  }
  assert.equal(byId.get('jp-okinawa-return').year, 1972);
});
