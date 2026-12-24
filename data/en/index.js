// Pairs every Japanese text of the atlas with its English counterpart.
import china from './china.js';
import eastAsia from './asia-east.js';
import southWest from './asia-south-west.js';
import europe from './europe.js';
import africaAmericas from './africa-americas.js';
import pages from './nations.js';
import places from './places.js';
import articles from './articles.js';
import { powers, changes } from './realms.js';
import battles from './battles.js';
import * as sheets from './sources.js';

const rows = (text) => text.split('\n').filter(Boolean).map((line) => line.split('|'));
export function teachAll({ learn, teach, nameCountry }) {
  const local = new Intl.DisplayNames(['ja'], { type: 'region' });
  const plain = new Intl.DisplayNames(['en'], { type: 'region' });
  for (const code of sheets.codes) {
    const name = sheets.names[code] || plain.of(code);
    nameCountry(name);
    teach(sheets.localNames[code] || local.of(code), name);
  }
  const spots = (text) => text.trim().split('\n').map((line) => line.slice(3).split(';'));
  const english = spots(places);
  spots(sheets.places).forEach((line, i) =>
    line.forEach((spot, k) => teach(spot.slice(0, spot.lastIndexOf(' ')), english[i][k].replace(/ [-\d.]+,[-\d.]+$/, ''))),
  );
  [china, eastAsia, southWest, europe, africaAmericas].forEach((text, i) => {
    const own = new Map(rows(text).map(([slug, ...rest]) => [slug, rest]));
    for (const row of rows(sheets.nations[i])) {
      if (row.length < 7) continue;
      const [title, body] = own.get(row[0]) || [];
      if (!title) continue;
      teach(row[5], title);
      teach(row[6], body);
    }
  });
  const page = new Map(rows(pages).map(([id, ...rest]) => [id, rest]));
  for (const sheet of sheets.nations)
    for (const line of sheet.split('\n')) {
      const mark = line.slice(0, 2);
      if (!['@ ', '= ', '- '].includes(mark)) continue;
      const parts = line.slice(2).split(';');
      const [name, note] = page.get(parts[0]) || [];
      if (!name) continue;
      teach(parts[1].replace('*', ''), name);
      teach(parts.at(-1), note);
    }
  const older = new Map(rows(articles).map(([id, ...rest]) => [id, rest]));
  for (const e of sheets.older) {
    const [place, title, text] = older.get(e.id) || [];
    if (!title) continue;
    teach(e.title, title);
    teach(e.text, text);
    teach(e.place, place);
  }
  for (const [name, plainName, note] of rows(powers)) {
    teach(name, plainName);
    teach(name.replace(/（.*?）/g, ''), plainName.replace(/ \(.*?\)/g, ''));
    const line = sheets.powers.get(name);
    if (line) teach(line, note);
  }
  learn(changes);
  learn(battles);
}
