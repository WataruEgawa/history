import { inherit } from './variants.js';
import { report } from './orders.js';
import { range } from './navigation.js';

// The first clash splits open to reveal a local route. An objective waits
// for the player and never fails just because combat holds them up.
const routes = {
  'jp-honnoji': [
    'beacon',
    '灯籠のそばで道を照らせ',
    [
      [-6, -3],
      [5, -5],
    ],
    '門までの道が見えた！',
  ],
  'gr-marathon': [
    'trail',
    '丘へ続く道をたどれ',
    [
      [-8, 0],
      [0, -8],
      [7, 4],
      [1, 9],
    ],
    '海辺の仲間と合流した',
  ],
  'mx-fall': [
    'carry',
    '舟の荷を水路まで運べ',
    [
      [7, -4],
      [-6, 1],
      [-8, -6],
      [3, 6],
    ],
    '二艘とも岸を離れた',
  ],
  'tn-carthage': [
    'beacon',
    '港の灯に火を移せ',
    [
      [0, -6],
      [9, 0],
      [-9, 1],
    ],
    '灰の下に何かある',
  ],
  'fr-alesia': [
    'seal',
    '黒い結晶を連撃で砕け',
    [
      [-6, 1],
      [8, 4],
    ],
    '丘を越える道が開いた',
  ],
  'gb-hastings': [
    'carry',
    '織り布を丘の麓へ運べ',
    [
      [-8, -2],
      [3, 8],
      [6, -7],
      [-5, 4],
    ],
    'ほつれた糸を見つけた',
  ],
  'iq-mongols': [
    'seal',
    '写本を封じた結晶を砕け',
    [
      [5, 3],
      [-5, -5],
      [7, -6],
    ],
    '風が頁をさらった！',
  ],
  'jp-bunei': [
    'trail',
    '小舟を追い、浜を駆けろ',
    [
      [7, 1],
      [1, -6],
      [-8, 1],
      [-4, 8],
      [5, 5],
    ],
    '浜の灯が見える',
  ],
  'tr-istanbul': [
    'carry',
    '石工の道具を門へ運べ',
    [
      [2, 7],
      [-6, -6],
      [8, -2],
      [1, -9],
    ],
    '門の向こうから歌が響く',
  ],
  'in-panipat': [
    'beacon',
    '街道沿いの灯をともせ',
    [
      [6, -3],
      [-6, -4],
      [0, 8],
    ],
    '道標の方角が分かった',
  ],
  'pe-cajamarca': [
    'trail',
    '広場の中継地点をたどれ',
    [
      [7, 0],
      [1, -9],
      [-8, -4],
      [-3, 6],
      [4, 2],
    ],
    '三つの記憶が残っている',
  ],
  'et-adwa': [
    'seal',
    '水場を塞いだ結晶を砕け',
    [
      [4, 3],
      [-5, -1],
      [0, -9],
    ],
    '水をくむ音が聞こえる',
  ],
};
inherit(routes, 'routes');
export function missionFor(stage) {
  const [role, title, path, complete] = routes[stage.id];
  return { role, title, path, complete, at: 0, started: false, finished: false };
}
function waypoint(m, i) {
  const [x, z] = m.path[i];
  const role = m.role === 'carry' && i % 2 ? 'return' : m.role;
  return { x, z, role, r: role === 'seal' ? 3.25 : role === 'beacon' ? 2.65 : 2.05, charge: 0 };
}
export function objectiveText(g) {
  const m = g.mission;
  if (!m.started) return g.stage.mission + '　' + g.kills + ' / ' + Math.ceil(g.stage.goal * 0.36);
  if (m.finished) return '増援を退けろ　残り ' + Math.max(0, g.stage.goal - g.kills) + ' 人';
  if (m.role === 'carry')
    return (m.at % 2 ? '荷を青い光へ届けろ' : '金の箱を取りに行け') + '　' + Math.floor(m.at / 2) + ' / 2';
  return m.title + '　' + m.at + ' / ' + m.path.length;
}
export function advanceMission(g, dt) {
  const m = g.mission;
  if (!m.started && g.kills >= Math.ceil(g.stage.goal * 0.36)) {
    m.started = true;
    g.runes =
      m.role === 'beacon' || m.role === 'seal' ? m.path.map((_, i) => waypoint(m, i)) : [waypoint(m, 0)];
    report(g, 0);
    g.fx('dispatch', g.hero, { title: m.title });
  }
  if (m.started && !m.finished) {
    for (const r of g.runes) {
      if (range(g.hero, r) > r.r) continue;
      if (r.role === 'beacon') r.charge += dt / 1.55;
      else if (r.role !== 'seal') r.charge = 1;
      if (r.charge < 1) continue;
      m.at++;
      g.fx('step', r, { role: r.role });
      g.power = Math.min(100, g.power + 14);
      if (r.role === 'return') g.hero.hp = Math.min(g.hero.maxHp, g.hero.hp + 18);
      g.runes = g.runes.filter((x) => x !== r);
      if (m.at === m.path.length) {
        m.finished = true;
        g.fx('objective', g.hero, { title: m.complete });
      } else if (!g.runes.length) g.runes.push(waypoint(m, m.at));
      break;
    }
  }
  if (m.finished && g.kills >= g.stage.goal) g.next();
}
export function strikeSeal(g, move) {
  for (const r of g.runes) {
    if (r.role !== 'seal' || range(g.hero, r) > r.r) continue;
    r.charge += { burst: 1, counter: 1, finisher: 0.5, normal: 0.25 }[move];
    g.fx('hit', r, { value: Math.round(Math.min(1, r.charge) * 100) + '%', byPlayer: true });
  }
}
