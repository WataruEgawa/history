import test from 'node:test';
import assert from 'node:assert/strict';
import { byId, events } from '../atlas.js';
import { nations, find, linked, homeOf, territory } from '../assets/game/books.js';
import { pack } from '../assets/game/parallel.js';
import { realms } from '../data/realms/index.js';

const known = new Set(realms.map((r) => r.name));
const chapters = nations.flatMap((n) => n.ages.flatMap((a) => [a, ...a.reigns]));

test('every country opens into dynasties, reigns and dated events', () => {
  assert.ok(nations.length >= 24);
  assert.equal(new Set(chapters.map((p) => p.id)).size, chapters.length);
  for (const n of nations) {
    assert.ok(byId.has(n.cover) && n.note, n.id);
    assert.ok(n.ages.length >= 3, n.id);
    for (const age of n.ages) {
      assert.ok(age.from < age.to && age.note.length > 10, age.id);
      assert.ok(age.all.length, age.id);
      for (const name of age.realms) assert.ok(known.has(name), age.id + ' ' + name);
      for (const r of age.reigns) {
        assert.ok(r.from < r.to && r.note, r.id);
        assert.equal(find(r.path), r);
        for (const id of r.own) {
          const { year } = byId.get(id);
          assert.ok(year >= r.from && year <= r.to, id);
        }
      }
    }
  }
});
test('the written articles all have a home in the book', () => {
  const written = events.filter((e) => e.lookup);
  assert.ok(written.length >= 600);
  for (const e of written) assert.ok(homeOf(e), e.id);
});
test('Qing narrows from its borders to Kangxi and Yongzheng and their events', () => {
  const qing = find('china/cn-qing-dynasty');
  const names = qing.reigns.map((r) => r.name).join();
  assert.match(names, /康熙帝,雍正帝,乾隆帝/);
  const titles = (id) => find('china/cn-qing-dynasty/' + id).items.map((e) => e.title).join();
  assert.match(titles('cn-kangxi'), /三藩の乱.*台湾.*ネルチンスク.*康熙字典/);
  assert.match(titles('cn-yongzheng'), /地の税.*キャフタ.*軍機処/);
  const land = territory(qing);
  assert.ok(land.marks.length > 3);
  for (const year of land.marks) assert.doesNotMatch(land.at(year).markup, /NaN|undefined/);
  assert.match(linked('康熙帝と雍正帝', find('china/cn-qing-dynasty/cn-kangxi').path), /^康熙帝と<button/);
});
test('territories of every chapter can be drawn', () => {
  for (const page of chapters) {
    const land = territory(page);
    if (!land) continue;
    assert.ok(land.view.every(Number.isFinite), page.id);
    for (const year of land.marks) assert.doesNotMatch(land.at(year).markup, /NaN|undefined/, page.id);
  }
});
test('states that share a column of the parallel chart barely overlap', () => {
  for (const n of nations) {
    const placed = pack(n.ages);
    assert.equal(placed.length, n.ages.length);
    for (const a of placed)
      for (const b of placed)
        if (a !== b && a.column === b.column) {
          const shared = Math.min(a.age.to, b.age.to) - Math.max(a.age.from, b.age.from);
          assert.ok(shared <= Math.min(a.age.to - a.age.from, b.age.to - b.age.from) * 0.13, n.id);
        }
  }
});
