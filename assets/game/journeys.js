import { byId, dateLabel, country, inPeriod, periodOf } from '../../atlas.js';
import { importance } from './importance.js';

export const courses = [
  {
    id: 'jp',
    name: '日本史をたどる',
    cover: 'jp-heian',
    parts: [
      ['定住と稲作の広がり', 'jp-sannai jp-oyu jp-yoshinogari jp-gold-seal jp-mozu'],
      ['大陸との交流と都の建設', 'jp-asuka-buddhism jp-sui jp-isshi jp-taiho jp-heijo jp-daibutsu'],
      ['平安の都と武士の台頭', 'jp-heian jp-kentoshi jp-genji jp-fujiwara jp-insei jp-kiyomori jp-dannoura'],
      ['武家の社会と海の向こう', 'jp-shogun jp-joei jp-bunei jp-koan jp-kamakurafall jp-ryukyu'],
      ['戦国から天下統一へ', 'jp-onin jp-xavier jp-okehazama jp-honnoji jp-odawara kr-imjin jp-sekigahara'],
      ['幕府と各地の暮らし', 'jp-edo jp-sankin jp-dejima jp-shakushain jp-dojima jp-kaitai jp-ino'],
      [
        '開港と明治の国家づくり',
        'jp-perry jp-yokohama jp-restoration jp-goryokaku jp-haihan jp-railway jp-constitution-meiji',
      ],
      [
        '帝国の拡大と戦争の時代',
        'jp-shimonoseki jp-tsushima kr-annexation jp-kanto jp-suffrage cn-lugou jp-pacificwar jp-okinawabattle jp-hiroshima jp-surrender',
      ],
      [
        '戦後の暮らしと今につながる課題',
        'jp-constitution jp-independence jp-minamata jp-shinkansen jp-okinawa-return jp-kyoto jp-tohoku jp-ainulaw jp-hidankyo',
      ],
    ],
  },
  {
    id: 'world',
    name: '世界史をたどる',
    cover: 'eg-khufu',
    parts: [
      ['都市と文字が生まれる', 'iq-uruk pe-caral eg-khufu pk-indus iq-hammurabi cn-yinxu'],
      [
        '都市国家から大帝国へ',
        'gr-cleisthenes gr-marathon in-kalinga cn-qin tn-carthage it-augustus cn-cai-lun cn-chibi',
      ],
      [
        '都を結ぶ宗教と交易',
        'tr-constantinople mx-teotihuacan it-western-rome cn-tang sa-hijra iq-baghdad it-charlemagne id-borobudur',
      ],
      [
        '陸の道と海の道',
        'gb-hastings kh-angkor mn-chinggis iq-mongols jp-bunei ml-musa it-plague cn-zheng-he',
      ],
      [
        '海を越えた交流と征服',
        'tr-istanbul de-gutenberg bs-columbus pt-da-gama de-luther mx-fall in-panipat pe-cajamarca bo-potosi',
      ],
      ['世界市場と主権国家', 'nl-voc jp-edo cn-qing de-westphalia gb-newton in-plassey gb-watt'],
      [
        '革命と産業化の波',
        'us-independence fr-bastille ht-independence gb-railway cn-nanjing in-rebellion us-emancipation eg-canal et-adwa',
      ],
      [
        '二度の世界大戦',
        'ba-sarajevo ru-october fr-versailles us-crash cn-lugou pl-invasion gb-britain-air us-midway-air pl-auschwitz jp-hiroshima us-charter',
      ],
      [
        '独立と冷戦、国境を越える課題',
        'in-partition cn-prc gh-independence cu-crisis us-apollo vn-saigon de-berlin-wall za-elections jp-kyoto ua-invasion fr-ocean',
      ],
    ],
  },
].map((c) => ({
  ...c,
  stops: c.parts.flatMap(([heading, keys]) =>
    keys.split(' ').map((id) => ({ heading, event: byId.get(id) })),
  ),
}));

export function initJourneys({ show, select, cover, playable, compare }) {
  const dock = document.getElementById('journeys');
  const key = 'echoes:journey:';
  const progress = new Map();
  let chosen;
  try {
    chosen = sessionStorage.getItem(key);
    for (const c of courses) progress.set(c.id, localStorage.getItem(key + c.id));
  } catch {}
  const locate = (c) => c.stops.findIndex((stop) => stop.event.id === progress.get(c.id));
  function browse(c) {
    const index = locate(c);
    const buttons = c.stops.map(({ heading, event }, i) => {
      const group = c.stops[i - 1]?.heading === heading ? '' : '<h3>' + heading + '</h3>';
      return (
        group +
        '<button data-stop="' +
        i +
        '"' +
        (i === index ? ' aria-current="step"' : '') +
        '><span class="thumb">' +
        cover(event) +
        '</span><span><small>' +
        dateLabel(event) +
        '　' +
        country(event.country) +
        (playable(event) ? '　⚑ 参戦可' : '') +
        '</small>' +
        event.title +
        '</span></button>'
      );
    });
    show(
      c.name,
      '<div class="bookmarks"><button class="primary" data-stop="' +
        Math.max(index, 0) +
        '">' +
        (index >= 0 ? '続きから　' + c.stops[index].event.title : '最初から読む') +
        '</button>' +
        buttons.join('') +
        '</div>',
    );
    document.querySelector('.bookmarks').onclick = (e) => {
      const trigger = e.target.closest('[data-stop]');
      if (trigger) go(c, Number(trigger.dataset.stop));
    };
  }
  function go(c, i) {
    chosen = c.id;
    progress.set(c.id, c.stops[i].event.id);
    try {
      sessionStorage.setItem(key, c.id);
      localStorage.setItem(key + c.id, progress.get(c.id));
    } catch {}
    select(c.stops[i].event, 'world');
  }
  function update(event) {
    dock.replaceChildren();
    for (const c of courses) {
      const i = locate(c),
        cur = c.stops[i];
      const button = document.createElement('button');
      button.innerHTML =
        cover(byId.get(c.cover)) +
        '<span><strong>' +
        c.name +
        '</strong><small>' +
        (cur
          ? '続き　' + dateLabel(cur.event) + '　' + (i + 1) + ' / ' + c.stops.length
          : c.parts.length + '章　' + c.stops.length + 'の転換点') +
        '</small></span><b>›</b>';
      button.onclick = () => browse(c);
      dock.append(button);
      if (!event || !cur || chosen !== c.id || cur.event !== event) continue;
      const peer = inPeriod(periodOf(event.year))
        .filter((e) => !e.revision && e.country !== event.country)
        .sort(
          (a, b) =>
            Math.abs(event.year - a.year) - Math.abs(event.year - b.year) || importance(b) - importance(a),
        )[0];
      const section = document.createElement('section');
      section.className = 'turn-page';
      section.innerHTML =
        '<small>' +
        c.name +
        '　' +
        (i + 1) +
        ' / ' +
        c.stops.length +
        '</small><b>' +
        cur.heading +
        '</b><progress max="' +
        c.stops.length +
        '" value="' +
        (i + 1) +
        '"></progress>' +
        (peer
          ? '<button class="peer">同じ時代の' +
            country(peer.country) +
            'と比較　' +
            dateLabel(peer) +
            '</button>'
          : '') +
        '<div><button class="back-page" ' +
        (i ? '' : 'disabled') +
        '>前へ</button><button class="toc">目次</button><button class="next-page">' +
        (i === c.stops.length - 1 ? '最初に戻る' : '次へ　' + dateLabel(c.stops[i + 1].event)) +
        ' ›</button></div>';
      section.querySelector('.toc').onclick = button.onclick;
      section.querySelector('.next-page').onclick = () => go(c, (i + 1) % c.stops.length);
      section.querySelector('.back-page').onclick = () => go(c, i - 1);
      if (peer) section.querySelector('.peer').onclick = () => compare(peer);
      document.querySelector('#detail .reading').append(section);
    }
  }
  return update;
}
