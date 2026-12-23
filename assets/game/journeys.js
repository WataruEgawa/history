import { byId, events, dateLabel, country, inPeriod, periodOf } from '../../atlas.js';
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

// Regional courses are drawn from the atlas itself: every full article, then
// the most consequential chronicle notes where a century would be left empty.
const areas = [
  ['cn', '中国', 'アジア', 'CN'],
  ['kr', '朝鮮半島', 'アジア', 'KR KP'],
  ['steppe', 'モンゴル・中央アジア', 'アジア', 'MN KZ UZ TM KG TJ AF'],
  ['sea', '東南アジア', 'アジア', 'VN KH TH LA MM MY SG ID PH BN TL'],
  ['in', '南アジア', 'アジア', 'IN PK BD LK NP BT'],
  ['me', 'イラク・イランと中東', 'アジア', 'IQ IR SY JO IL PS LB SA YE OM AE'],
  ['tr', 'トルコ', 'アジア', 'TR'],
  ['gr', 'ギリシャ', 'ヨーロッパ', 'GR CY'],
  ['it', 'イタリア', 'ヨーロッパ', 'IT VA'],
  ['fr', 'フランス', 'ヨーロッパ', 'FR'],
  ['gb', 'イギリス・アイルランド', 'ヨーロッパ', 'GB IE'],
  ['de', 'ドイツと中欧', 'ヨーロッパ', 'DE AT CH CZ PL HU SK'],
  ['es', 'スペイン・ポルトガル', 'ヨーロッパ', 'ES PT'],
  ['ru', 'ロシア・ウクライナ', 'ヨーロッパ', 'RU UA BY'],
  ['eg', 'エジプト・北アフリカ', 'アフリカ', 'EG TN LY DZ MA'],
  ['af', 'サハラ以南のアフリカ', 'アフリカ', 'ET SD ML GH NG KE ZA AO SN CD UG ZW TZ MG NA ZM RW'],
  ['us', 'アメリカ・カナダ', '南北アメリカ', 'US CA'],
  ['la', 'メキシコと中南米', '南北アメリカ', 'MX GT CU HT PA CO VE EC PE BO BR PY CL AR UY JM DO'],
  ['oc', 'オセアニア', 'オセアニア', 'AU NZ PG TO FM WS VU SB'],
];
const eras = [
  [500, '古代'],
  [1500, '中世'],
  [1800, '近世'],
  [1946, '近代から世界大戦へ'],
  [Infinity, '現代'],
];
const longest = 32;
export const regional = areas.map(([id, name, group, codes]) => {
  const own = events.filter((e) => codes.split(' ').includes(e.country));
  const picked = own.filter((e) => !e.revision);
  // Fill the widest silences first, so a short list still spans the ages.
  const notes = own.filter((e) => e.revision && importance(e) >= 3);
  while (picked.length < Math.min(longest, 24) && notes.length) {
    const gap = (e) => Math.min(...picked.map((p) => Math.abs(p.year - e.year)), 4000);
    let best = 0;
    for (let i = 1; i < notes.length; i++)
      if (gap(notes[i]) * importance(notes[i]) > gap(notes[best]) * importance(notes[best])) best = i;
    const [note] = notes.splice(best, 1);
    if (gap(note) < 12) break;
    picked.push(note);
  }
  const stops = picked
    .sort((a, b) => importance(b) - importance(a) || a.year - b.year)
    .slice(0, longest)
    .sort((a, b) => a.year - b.year)
    .map((event) => ({ heading: eras.find(([end]) => event.year < end)[1], event }));
  return {
    id: 'area-' + id,
    name: name + 'の歴史をたどる',
    label: name,
    group,
    stops,
    cover: stops[0].event.id,
  };
});

export function initJourneys({ show, select, cover, playable, compare }) {
  const dock = document.getElementById('journeys');
  const key = 'echoes:journey:';
  const progress = new Map();
  let chosen;
  try {
    chosen = sessionStorage.getItem(key);
    for (const c of [...courses, ...regional]) progress.set(c.id, localStorage.getItem(key + c.id));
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
  function chooseArea() {
    const groups = [...new Set(regional.map((c) => c.group))];
    show(
      '国・地域ごとにたどる',
      '<div class="area-courses">' +
        groups
          .map(
            (g) =>
              '<h3>' +
              g +
              '</h3><div>' +
              regional
                .filter((c) => c.group === g)
                .map((c) => {
                  const i = locate(c);
                  return `<button data-area="${c.id}"><b>${c.label}</b><small>${i >= 0 ? `続き ${i + 1} / ` : '全'}${c.stops.length}${i >= 0 ? '' : '件'}</small></button>`;
                })
                .join('') +
              '</div>',
          )
          .join('') +
        '</div>',
    );
    document.querySelector('.area-courses').onclick = (e) => {
      const pick = e.target.closest('[data-area]');
      if (pick) browse(regional.find((c) => c.id === pick.dataset.area));
    };
  }
  function update(event) {
    dock.replaceChildren();
    const following = regional.find((c) => c.id === chosen && event && progress.get(c.id) === event.id);
    for (const c of following ? [...courses, following] : courses) {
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
      if (c !== following) dock.append(button);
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
  function render(event) {
    update(event);
    const button = document.createElement('button');
    button.className = 'by-area';
    button.innerHTML =
      '<span><strong>国・地域ごとにたどる</strong><small>' +
      regional.length +
      'の地域　中国・イタリア・中東など</small></span><b>›</b>';
    button.onclick = chooseArea;
    dock.append(button);
  }
  return render;
}
