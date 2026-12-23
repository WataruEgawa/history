import { snapshots } from '../../data/realms.js';
import { yearLabel } from '../../atlas.js';
import { project } from '../../map.js';
import { icon } from '../../icons.js';

const palette = ['#ae3534', '#197463', '#335b99', '#854299', '#914419', '#202c63'];
const $ = (id) => document.getElementById(id);
export function paint(state) {
  const color = palette[state.color];
  const shapes = state.area
    .split('|')
    .map((ring) => {
      if (/^[A-Z]{2}$/.test(ring)) return '<use href="#land-' + ring + '"/>';
      const points = ring
        .split(' ')
        .map((pair) =>
          project(...pair.split(',').map(Number))
            .map(Math.round)
            .join(','),
        )
        .join(' ');
      return '<polygon points="' + points + '"/>';
    })
    .join('');
  return '<g fill="' + color + '" stroke="' + color + '">' + shapes + '</g>';
}

export function createRealms({ map, dialog, show, onHide }) {
  let sheet,
    enabled = true,
    selected = -1,
    hidden = false;
  const label = () => yearLabel(sheet.year) + '年ごろ';
  const swatch = (s, i) =>
    `<button data-realm="${i}" style="--hue:${palette[s.color]}" aria-pressed="${selected === i}"><i></i>${s.name}</button>`;
  function render() {
    $('snapshot').textContent = enabled ? label() : '表示する';
    $('timeCaption').innerHTML =
      '<b>' +
      label() +
      '</b><div>' +
      sheet.states
        .map((s) => '<span style="--hue:' + palette[s.color] + '"><i></i>' + s.name + '</span>')
        .join('') +
      '</div>';
    $('realmKey').innerHTML = enabled ? sheet.states.map(swatch).join('') : '';
    $('realmsInk').innerHTML = enabled && !hidden ? sheet.states.map(paint).join('') : '';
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
  $('realmKey').onclick = (e) => {
    const key = e.target.closest('[data-realm]');
    if (key) locate(+key.dataset.realm);
  };
  $('realms').onclick = () => {
    show(
      '版図　' + label(),
      `<div class="realm-panel">
   <p>選んだ年代のうち、${label()}の主な勢力を抜粋しています。色は支配や影響が及んだ範囲の概略です。ピンの年代とは異なる場合があります。</p>
   <button class="secondary" id="switchRealms">${enabled ? '版図を隠し、現代の国境を表示' : '版図を表示'}</button>
   ${sheet.states.map((s, i) => `<div>${swatch(s, i)}<p>${s.note}${s.source ? ` <a href="${s.source}" target="_blank" rel="noopener noreferrer">資料 ${icon('external')}</a>` : ''}</p></div>`).join('')}
   <p>名前を押すと地図上で拡大します。地色のままの地域には未掲載の勢力もあります。領有権を示すものではありません。細かな飛び地・属国・係争地は省略し、一部の境界に現代の輪郭を用いています。</p>
   <a href="${sheet.source}" target="_blank" rel="noopener noreferrer">参考地図 ・ ${new URL(sheet.source).host} ${icon('external')}</a></div>`,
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
    update(era, all) {
      sheet = snapshots[era];
      hidden = all;
      selected = -1;
      render();
    },
  };
}
