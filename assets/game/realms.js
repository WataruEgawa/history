import { snapshots } from '../../data/realms.js';
import { worldAt, shifts, extent } from '../../data/realms/index.js';
import { yearLabel } from '../../atlas.js';
import { project } from '../../map.js';
import { icon } from '../../icons.js';

// Twelve inks, far enough apart that neighbours stay distinct on parchment.
const palette = [
  '#ae3534',
  '#197463',
  '#335b99',
  '#854299',
  '#b0591a',
  '#202c63',
  '#2a8398',
  '#7c7a1e',
  '#b03a72',
  '#54555e',
  '#b98a14',
  '#48702c',
];
const $ = (id) => document.getElementById(id);
const outline = (area) =>
  area
    .split('|')
    .map((ring) => {
      if (/^[A-Z]{2}$/.test(ring)) return '<use href="#land-' + ring + '"/>';
      const points = ring
        .split(' ')
        .map((pair) =>
          project(...pair.split(',').map(Number))
            .map((v) => Math.round(v * 10) / 10)
            .join(','),
        )
        .join(' ');
      return '<polygon points="' + points + '"/>';
    })
    .join('');
export function paint(state) {
  const color = palette[state.color];
  return '<g fill="' + color + '" stroke="' + color + '">' + outline(state.area) + '</g>';
}
// The border as it stood before a change, drawn as a broken line.
const former = (s) =>
  '<g class="former" fill="none" stroke="' + palette[s.color] + '">' + outline(s.before) + '</g>';
// Names scale with the land they cover and appear as the map is enlarged.
function title(s) {
  const [x, y] = project(s.lon, s.lat);
  const size = Math.max(1.5, Math.min(13, Math.sqrt(extent(s.area)) * 0.36));
  const name = s.name.replace(/（.*?）/g, '');
  return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size.toFixed(1)}" fill="${palette[s.color]}">${name}</text>`;
}

export function createRealms({ map, dialog, show, onHide }) {
  let sheet,
    enabled = true,
    selected = -1,
    hidden = false;
  const label = () => yearLabel(sheet.year) + '年' + (sheet.exact ? '' : 'ごろ');
  const swatch = (s, i) =>
    `<button data-realm="${i}" style="--hue:${palette[s.color]}" aria-pressed="${selected === i}"><i></i>${s.name}</button>`;
  function render() {
    $('snapshot').textContent = enabled ? label() : '表示する';
    $('timeCaption').innerHTML =
      '<b>' +
      label() +
      '</b><div>' +
      (sheet.moves.length
        ? sheet.moves
            .slice(0, 3)
            .map((s) => `<span style="--hue:${palette[s.color]}"><i></i>${s.name}　${s.text}</span>`)
        : sheet.states
            .slice(0, 6)
            .map((s) => `<span style="--hue:${palette[s.color]}"><i></i>${s.name}</span>`)
      ).join('') +
      '</div>';
    const visible = enabled && !hidden;
    $('moves').hidden = !visible || !sheet.moves.length;
    $('moves').innerHTML = sheet.moves
      .slice(0, 40)
      .map(
        (s, i) =>
          `<button data-move="${i}" style="--hue:${palette[s.color]}"><i></i><small>${yearLabel(s.year)}年</small><b>${s.name}</b>${s.text}</button>`,
      )
      .join('');
    $('moves').scrollLeft = 0;
    $('realmNames').innerHTML = visible ? sheet.states.map(title).join('') : '';
    $('realmKey').innerHTML = enabled ? sheet.states.map(swatch).join('') : '';
    $('realmsInk').innerHTML =
      enabled && !hidden
        ? sheet.states.map(paint).join('') +
          sheet.moves
            .filter((s) => s.before)
            .map(former)
            .join('')
        : '';
    document.body.classList.toggle('historical', enabled && !hidden);
    $('mapNote').textContent = enabled && !hidden ? '主な勢力の概略' : '国境は現代の目安';
  }
  function locate(i) {
    dialog.close();
    const s = sheet.states[i];
    selected = enabled && selected === i ? -1 : i;
    enabled = true;
    render();
    if (selected === -1) map.reset();
    else {
      const lons = s.area
        .split('|')
        .flatMap((r) => (r.includes(',') ? r.split(' ').map((p) => +p.split(',')[0]) : []));
      const span = lons.length ? Math.max(...lons) - Math.min(...lons) : 48;
      map.locate(s.lon, s.lat, span);
      const keys = $('realmKey');
      keys.scrollLeft = keys.children[i].offsetLeft - keys.offsetLeft - 6;
    }
    $('viewport').focus({ preventScroll: true });
  }
  // A move opens the place where the border shifted.
  $('moves').onclick = (e) => {
    const chip = e.target.closest('[data-move]');
    if (!chip) return;
    const s = sheet.moves[+chip.dataset.move];
    const i = sheet.states.findIndex((state) => state.name === s.name);
    if (i >= 0) {
      selected = -1;
      locate(i);
    } else map.locate(s.lon, s.lat, Math.max(6, Math.sqrt(s.size) * 1.6));
  };
  $('realmKey').onclick = (e) => {
    const key = e.target.closest('[data-realm]');
    if (key) locate(+key.dataset.realm);
  };
  $('realms').onclick = () => {
    show(
      '版図　' + label(),
      `<div class="realm-panel">
   <p>${label()}の主な勢力 ${sheet.states.length} を示しています。色は支配や影響が及んだ範囲の概略です。ピンの年代とは異なる場合があります。</p>
   <button class="secondary" id="switchRealms">${enabled ? '版図を隠し、現代の国境を表示' : '版図を表示'}</button>
   ${sheet.states.map((s, i) => `<div>${swatch(s, i)}<p>${s.note}${s.source ? ` <a href="${s.source}" target="_blank" rel="noopener noreferrer">資料 ${icon('external')}</a>` : ''}</p></div>`).join('')}
   <p>名前を押すと地図上で拡大します。地色のままの地域には未掲載の勢力もあります。領有権を示すものではありません。境界は本作が描いた簡略な目安で、年や範囲には諸説があります。細かな飛び地・属国は省略し、一部に現代の国の輪郭を用いています。</p>
   <a href="${sheet.source}" target="_blank" rel="noopener noreferrer">近い年代の参考地図（${yearLabel(sheet.sourceYear)}年） ・ ${new URL(sheet.source).host} ${icon('external')}</a></div>`,
    );
    $('switchRealms').onclick = () => {
      enabled = !enabled;
      if (!enabled) onHide();
      selected = -1;
      render();
      dialog.close();
      map.reset();
    };
    document.querySelector('.realm-panel').onclick = (e) => {
      const key = e.target.closest('[data-realm]');
      if (key) locate(+key.dataset.realm);
    };
  };
  $('fit').addEventListener('click', () => {
    selected = -1;
    render();
  });
  return {
    enable() {
      if (enabled) return;
      enabled = true;
      render();
    },
    update(step, grain, all) {
      const nearest = snapshots.reduce((a, b) =>
        Math.abs(b.year - step.year) < Math.abs(a.year - step.year) ? b : a,
      );
      sheet = {
        year: step.year,
        exact: grain === 'year',
        states: worldAt(step.year),
        // Over a long period only the largest changes fit.
        moves: shifts(step.from, step.to),
        source: nearest.source,
        sourceYear: nearest.year,
      };
      if (sheet.moves.length > 40) {
        const kept = new Set([...sheet.moves].sort((a, b) => b.size - a.size).slice(0, 40));
        sheet.moves = sheet.moves.filter((s) => kept.has(s));
      }
      // Broken lines only help when a step holds a handful of changes.
      if (grain === 'era' || grain === 'century')
        sheet.moves = sheet.moves.map((s) => ({ ...s, before: '' }));
      hidden = all;
      selected = -1;
      render();
    },
  };
}
