import { english, tr } from './assets/game/i18n.js';
import { local } from './data/country-names.js';
import japan from './data/japan.js';
import { snapshots } from './data/realms.js';
import { realms } from './data/realms/index.js';
import { notes } from './data/chronology/index.js';
import { chapters } from './data/nations/index.js';
import { campaigns } from './data/campaigns.js';
import { variantEvents } from './assets/game/variants.js';
import leadIns from './data/lead-ins.js';
import extra from './data/extra.js';
import connections from './data/connections.js';
import asia from './data/asia.js';
import europe from './data/europe.js';
import africa from './data/africa.js';
import pacific from './data/pacific.js';

export const themes = ['政治・社会', '戦争・紛争', '文化・宗教', '科学・技術', '交易・交流'];
export const events = [
  ...asia,
  ...europe,
  ...africa,
  ...pacific,
  ...connections,
  ...extra,
  ...leadIns,
  ...campaigns,
  ...variantEvents,
  ...japan,
  ...chapters(themes),
  // The chronicle notes exist only in Japanese.
  ...(english ? [] : notes(themes)),
].sort((a, b) => a.year - b.year);
// English readers are sent to the English encyclopedia.
if (english)
  for (const e of events)
    if (e.lookup) e.source = 'https://en.wikipedia.org/w/index.php?search=' + encodeURIComponent(tr(e.title));
export const byId = new Map(events.map((item) => [item.id, item]));
export const periods = [
  [-3500, -501, '古代文明'],
  [-500, -1, '古代'],
  [1, 499, '古代'],
  [500, 999, '中世'],
  [1000, 1199, '中世'],
  [1200, 1399, '中世'],
  [1400, 1499, '15世紀ごろ'],
  [1500, 1599, '16世紀ごろ'],
  [1600, 1699, '17世紀ごろ'],
  [1700, 1799, '18世紀ごろ'],
  [1800, 1849, '19世紀前半'],
  [1850, 1899, '19世紀後半'],
  [1900, 1918, '20世紀初頭'],
  [1919, 1945, '戦間期と第二次世界大戦'],
  [1946, 1989, '第二次世界大戦後'],
  [1990, 2025, '現代'],
];
export const periodOf = (year) => periods.findIndex(([a, b]) => year >= a && year <= b && year !== 0);
export const yearLabel = (year) =>
  english ? Math.abs(year) + (year < 0 ? ' BC' : '') : (year < 0 ? '紀元前' : '') + Math.abs(year);
export const dateLabel = (item) =>
  english
    ? (item.approx ? 'c. ' : '') + yearLabel(item.year)
    : yearLabel(item.year) + '年' + (item.approx ? 'ごろ' : '');
const spanName = (from, to) =>
  english
    ? (from < 0 && to < 0 ? -from : yearLabel(from)) + ' – ' + yearLabel(to)
    : yearLabel(from) + ' – ' + Math.abs(to) + '年';
export const rangeLabel = (i) => spanName(...periods[i]);
const own = local[english ? 'en' : 'ja'];
const names = new Intl.DisplayNames([english ? 'en' : 'ja'], { type: 'region' });
export function country(code) {
  return own[code] || names.of(code);
}

const codes = (entries) => new Set(entries.map((e) => e.country));
const west = new Set('IQ TR IR JO SA SY IL OM KW AE'.split(' '));
const south = new Set('PE BO BR CL'.split(' '));
const oceania = new Set('TO NZ AU FM'.split(' '));
const europeCodes = codes([...europe, ...extra]);
const africanCodes = codes(africa);
const americas = codes(pacific);
export const regions = ['アジア', 'ヨーロッパ', 'アフリカ', '北・中米', '南米', 'オセアニア'];
const regionalCodes = [
  'AF AE AM AZ BD BH BN BT CN CY GE HK ID IL IN IQ IR JO JP KG KH KP KR KW KZ LA LB LK MM MN MO MV MY NP OM PH PK PS QA SA SG SY TH TJ TL TM TR TW UZ VN YE',
  'AD AL AT AX BA BE BG BY CH CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS RU SE SI SK SM UA VA XK',
  'AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG EH ER ET GA GH GM GN GQ GW KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RE RW SC SD SH SL SN SO SS ST SZ TD TG TN TZ UG ZA ZM ZW',
  'AG AI AN AW BB BL BM BQ BS BZ CA CR CU CW DM DO GD GL GP GT HN HT JM KN KY LC MF MQ MS MX NI PA PM PR SV SX TC TT US VC VG VI',
  'AR BO BR CL CO EC FK GF GY PE PY SR UY VE',
  'AS AU CK FJ FM GU KI MH MP NC NF NR NU NZ PF PG PW SB TK TO TV VU WF WS',
].map((codes) => new Set(codes.split(' ')));
export function region(code) {
  // Geographic grouping for articles in the timeline and the map.
  for (const [i, group] of regionalCodes.entries()) if (group.has(code)) return regions[i];
  if (europeCodes.has(code)) return regions[1];
  if (code === 'FK' || south.has(code)) return regions[4];
  if (code === 'PG' || oceania.has(code)) return regions[5];
  if (americas.has(code)) return regions[3];
  if (africanCodes.has(code) && !west.has(code)) return regions[2];
  return regions[0];
}

// The time scale at five levels of detail. Broad levels follow the periods and
// centuries; fine ones skip the years in which nothing is recorded, so every
// step along the ruler changes the pins or the borders.
export const grains = [
  ['era', '時代'],
  ['century', '世紀'],
  ['quarter', '25年'],
  ['decade', '10年'],
  ['year', '1年'],
];
const ordinal = (from) => {
  const n = from < 0 ? Math.ceil(-from / 100) : Math.floor(from / 100) + 1;
  const end = (n > 10 && n < 14 ? '' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10]) || 'th';
  return n + end + ' century' + (from < 0 ? ' BC' : '');
};
const century = (from) =>
  english ? ordinal(from) : (from < 0 ? '紀元前' + Math.ceil(-from / 100) : Math.floor(from / 100) + 1) + '世紀';
const scales = new Map();
export function stepsOf(grain) {
  if (scales.has(grain)) return scales.get(grain);
  let steps;
  if (grain === 'era')
    steps = periods.map(([from, to, name], i) => ({
      from,
      to,
      name,
      year: snapshots[i].year,
      label: spanName(from, to),
    }));
  else {
    const size = { century: 100, quarter: 25, decade: 10, year: 1 }[grain];
    const marks = new Set();
    const slot = (year) => Math.floor((year < 0 ? year : year - (size > 1 && size !== 10 ? 1 : 0)) / size);
    for (const e of events) marks.add(slot(e.year));
    for (const realm of realms) for (const p of realm.phases) marks.add(slot(p.from));
    // Whole centuries leave no gaps once the record becomes continuous.
    if (size > 25) for (let y = -1600; y < 2025; y += size) marks.add(slot(y || 1));
    steps = [...marks]
      .sort((a, b) => a - b)
      .map((k) => {
        const shift = size > 1 && size !== 10 ? 1 : 0;
        let from = k * size + (k < 0 ? 0 : shift),
          to = k * size + size - 1 + (k < 0 ? 0 : shift);
        if (from === 0) from = 1;
        if (to === 0) to = -1;
        from = Math.max(-3500, from);
        to = Math.min(2025, to);
        const label =
          size === 1
            ? yearLabel(from) + (english ? '' : '年')
            : size === 100
              ? century(from)
              : size === 10 && from > 9
                ? from + (english ? 's' : '年代')
                : spanName(from, to);
        return { from, to, name: '', year: size === 1 ? from : Math.round((from + to) / 2) || 1, label };
      })
      .filter((s) => s.from <= s.to);
  }
  scales.set(grain, steps);
  return steps;
}
// The step that holds a year, or the nearest one to it.
export function stepAt(grain, year) {
  const steps = stepsOf(grain);
  let best = 0,
    distance = Infinity;
  for (const [i, s] of steps.entries()) {
    const d = year < s.from ? s.from - year : year > s.to ? year - s.to : 0;
    if (d < distance) {
      best = i;
      distance = d;
    }
    if (!d) break;
  }
  return best;
}

export function inPeriod(i, area = '', theme = '', nation = '') {
  const [from, to] = Array.isArray(i) ? i : periods[i];
  return events.filter(
    (e) =>
      e.year >= from &&
      e.year <= to &&
      (!area || region(e.country) === area) &&
      (!theme || e.theme === theme) &&
      (!nation || e.country === nation),
  );
}

const normalize = (s) =>
  s
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));
export function search(query, items = events) {
  const parts = normalize(query).split(/\s+/);
  return items.filter((item) => {
    const terms = normalize(
      [
        item.title,
        item.place,
        country(item.country),
        region(item.country),
        item.theme,
        item.text,
        dateLabel(item),
        item.year,
        ...(english ? [item.title, item.place, item.theme, item.text].map(tr) : []),
      ].join(' '),
    );
    return parts.every((part) => terms.includes(part));
  });
}

// Use regional illustrations only where the subject or setting fits.
// Other entries use the era plates and a locator in the reader.
const illustrations = [
  'jp-honnoji',
  'de-luther',
  'mx-capital mx-fall',
  'in-panipat in-jantar',
  'tr-suleiman tr-dictionary',
  'cn-single-whip cn-qing cn-macartney',
  'bs-columbus pt-da-gama in-calicut ke-malindi es-magellan ke-mombasa cn-macao',
  'ml-songhai mr-ghana ml-musa ml-askia ml-tondibi',
  'pe-inca pe-cajamarca',
  'nl-voc fr-nantes ca-quebec ru-petersburg',
  'jp-ino',
  'to-lapita to-lapaha nz-settlement fm-nan-madol',
  'eg-khufu',
  'gr-olympia gr-cleisthenes gr-marathon',
  'it-augustus it-western-rome',
  'cn-qin cn-yuan',
  'mn-chinggis',
  'ir-isfahan ir-safavid ir-zuhab ir-nader',
  'fr-bastille',
  'gb-railway gb-watt jp-railway',
  'us-independence',
  'pl-invasion',
  'us-charter et-oau th-asean it-rome-treaties fr-ocean br-earth',
  'jp-shinkansen jp-kyoto',
  'jp-sannai',
  'jp-gold-seal',
  'jp-heian',
  'jp-kamakura',
  'jp-bunei',
  'jp-ryukyu',
  'jp-edo',
  'jp-kaitai',
  'jp-yokohama',
  'jp-yawata',
  'jp-kanto',
  'jp-hiroshima jp-hidankyo',
];
const views = new Map(illustrations.flatMap((set, index) => set.split(' ').map((id) => [id, index])));
export function art(e) {
  if (e.scene) return './assets/game/' + e.scene + '.webp';
  const index = views.get(e.id);
  return index == null ? '' : './assets/view-' + String(index).padStart(2, '0') + '.webp';
}
