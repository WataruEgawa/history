// 国ごとの歴史の本。国 → 王朝・時代 → 皇帝の治世や時期 → 出来事、の順に細かくなる。
import china from './china.js';
import eastAsia from './asia-east.js';
import southWest from './asia-south-west.js';
import europe from './europe.js';
import africaAmericas from './africa-americas.js';
import gazetteer from './places.js';

const places = new Map();
for (const line of gazetteer.trim().split('\n')) {
  const country = line.slice(0, 2);
  for (const spot of line.slice(3).split(';')) {
    const cut = spot.lastIndexOf(' ');
    const [lat, lon] = spot.slice(cut + 1).split(',').map(Number);
    places.set(spot.slice(0, cut), { country, lat, lon });
  }
}

const articles = [];
const span = (text) => text.split('..').map(Number);
function parse(sheet, themes) {
  const nations = [];
  let page;
  for (const line of sheet.split('\n')) {
    if (!line) continue;
    const mark = line.slice(0, 2);
    const parts = line.slice(2).split(';');
    if (mark === '@ ') {
      const [id, name, area, codes, cover, note] = parts;
      page = { id, name, area, codes: codes.split(' '), cover, note, ages: [] };
      nations.push(page);
    } else if (mark === '= ') {
      const [id, name, years, realms, note] = parts;
      const [from, to] = span(years);
      page = { id, name: name.replace('*', ''), apart: name[0] === '*', from, to, realms: realms ? realms.split(',') : [], note, reigns: [], own: [] };
      nations.at(-1).ages.push(page);
    } else if (mark === '- ') {
      const [id, name, years, note] = parts;
      const [from, to] = span(years);
      page = { id, name, from, to, note, own: [] };
      nations.at(-1).ages.at(-1).reigns.push(page);
    } else {
      const [slug, when, place, theme, stars, title, text, term, reference] = line.split('|');
      const spot = places.get(place);
      if (!spot) throw Error('Unknown place ' + place);
      const { country, lat, lon } = spot;
      const id = country.toLowerCase() + '-' + slug;
      articles.push({
        id,
        year: Number(when.replace('~', '')),
        approx: when[0] === '~',
        country,
        place,
        lat,
        lon,
        theme: themes[theme],
        stars: Number(stars),
        title,
        text,
        lookup: !reference,
        source: reference || 'https://ja.wikipedia.org/w/index.php?search=' + encodeURIComponent(term),
      });
      page.own.push(id);
    }
  }
  return nations;
}
export let nations;
export function chapters(themes) {
  nations ??= [china, eastAsia, southWest, europe, africaAmericas].flatMap((sheet) => parse(sheet, themes));
  return articles;
}
