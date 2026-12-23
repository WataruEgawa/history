// 勢力図の時系列。どの年についても、その年に続いていた勢力を取り出せる。
import eastAsia from './east-asia.js';
import westSouth from './west-south.js';
import europeAmericas from './europe-americas.js';

const parse = (sheet) => {
  const realms = [];
  for (const line of sheet.split('\n')) {
    if (line.startsWith('#')) {
      const [name, color, note] = line.slice(2).split(';');
      realms.push({ id: name, name, color: Number(color), note, phases: [] });
    } else if (line) {
      const [body, change = ''] = line.split(' ;');
      const [span, centre, ...rest] = body.split(' ');
      const [from, to] = span.split('..').map(Number);
      const [lon, lat] = centre.split(',').map(Number);
      realms.at(-1).phases.push({ from, to, lon, lat, area: rest.join(' '), change });
    }
  }
  return realms;
};
export const realms = [eastAsia, westSouth, europeAmericas].flatMap(parse);

const phaseAt = (realm, year) => realm.phases.find((p) => p.from <= year && year <= p.to);

// The world at one year, largest claims first so that small states stay visible.
export function worldAt(year) {
  return realms
    .flatMap((realm) => {
      const phase = phaseAt(realm, year);
      return phase ? [{ ...realm, ...phase, phases: undefined }] : [];
    })
    .sort((a, b) => extent(b.area) - extent(a.area));
}
const sizes = new Map();
function extent(area) {
  if (sizes.has(area)) return sizes.get(area);
  let sum = 0;
  for (const ring of area.split('|')) {
    if (!ring.includes(',')) {
      sum += { RU: 3000, CA: 1800, US: 1100, CN: 1000, BR: 750, AU: 700 }[ring] ?? 60;
      continue;
    }
    const p = ring.split(' ').map((s) => s.split(',').map(Number));
    let a = 0;
    p.forEach(([x, y], i) => {
      const [u, v] = p[(i + 1) % p.length];
      a += x * v - u * y;
    });
    sum += Math.abs(a) / 2;
  }
  sizes.set(area, sum);
  return sum;
}
export { extent };

// What happened to the borders in a span of years: new states, falls, and
// changes that carry a note. The earlier outline lets the map show the shift.
export function shifts(from, to) {
  const list = [];
  for (const realm of realms) {
    for (const [i, p] of realm.phases.entries()) {
      const before = realm.phases[i - 1];
      if (p.from >= from && p.from <= to) {
        const kind = !before ? 'rise' : 'move';
        list.push({
          year: p.from,
          name: realm.name,
          color: realm.color,
          kind,
          text:
            p.change ||
            (kind === 'rise' ? '勢力として現れる' : before.to + 1 < p.from ? 'ふたたび現れる' : ''),
          before: before && before.to + 1 >= from ? before.area : '',
          lon: p.lon,
          lat: p.lat,
          size: extent(p.area),
        });
      }
      const next = realm.phases[i + 1];
      if (p.to >= from && p.to < to && !next)
        list.push({
          year: p.to,
          name: realm.name,
          color: realm.color,
          kind: 'fall',
          text: '終わりを迎える',
          before: p.area,
          lon: p.lon,
          lat: p.lat,
          size: extent(p.area),
        });
    }
  }
  return list.filter((s) => s.text).sort((a, b) => a.year - b.year || b.size - a.size);
}
