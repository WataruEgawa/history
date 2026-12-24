import { region, art } from '../../atlas.js';

// Each plate has 3 × 4 cells, ordered by era and setting. These are
// illustrative scenes, never a depiction of an identified historical figure.
const rules = [
  [
    'JP',
    [
      [-401, 0],
      [249, 1],
      [537, 2],
      [709, 3],
      [793, 4],
      [1184, 5],
      [1335, 6],
      [1466, 7],
      [1602, 8],
      [1699, 11],
    ],
  ],
];
export function panelFor(e) {
  const y = e.year,
    c = e.country,
    t = e.title + e.text;
  // Places now in Russia that belong to the story of Ming and Qing.
  const northern = { 'ru-nurgan': 53, 'ru-nerchinsk': 55, 'ru-kyakhta': 59 }[e.id];
  if (northern) return northern;
  if (e.lookup && c === 'CN' && y < 1912) {
    if (/モンゴル|チベット|青海|新疆|契丹|ジュンガル|外モンゴル/.test(e.title)) return 59;
    if (y < -770) return 48;
    if (e.theme === '戦争・紛争' || /の乱|長城|兵馬俑|反乱/.test(e.title)) return y < 600 ? 49 : 54;
    if (/船|海|港|運河|台湾/.test(e.title)) return y >= 1840 ? 56 : /運河/.test(e.title) ? 52 : 53;
    if (e.theme === '交易・交流') return y >= 1840 ? 56 : y < 600 ? 32 : y < 1000 ? 51 : 52;
    if (['文化・宗教', '科学・技術'].includes(e.theme)) return 50;
    return y >= 1636 ? 55 : y >= 1200 ? 54 : y >= 600 ? 51 : 50;
  }
  const japanese = c === 'JP';
  if (japanese) {
    if (y < 620 && /仏|寺|飛鳥/.test(t)) return 3;
    if (y >= 1470 && y < 1853) {
      if (/南蛮|貿易|商船|オランダ|長崎|ポルトガル|朱印船/.test(t)) return 10;
      if (y < 1616) return /城|攻|戦|一揆/.test(t) ? 8 : 9;
      if (/出版|絵|本屋|浮世|著書|儒学/.test(t)) return 12;
      if (/農|飢饉|田畑|一揆|米価/.test(t)) return 13;
      if (/船|海|漁/.test(t)) return 14;
      return /将軍|幕府|藩主/.test(t) ? 9 : 11;
    }
    if (y < 1853) return rules[0][1].find(([end]) => end >= y)?.[1] ?? 11;
    if (y < 1868) return /船|開港|海|通商/.test(t) ? 15 : 9;
    if (y < 1926)
      return /鉄道|機関車|汽車/.test(t)
        ? 17
        : /工場|紡績|産業|労働/.test(t)
          ? 18
          : /政|国会|憲法/.test(t)
            ? 16
            : 19;
    return y < 1946 ? 20 : y < 1959 ? 21 : y < 1986 ? 22 : 23;
  }
  if (y < 500 && 'EG IQ IL PS IR SY LB TR JO SA AF'.split(' ').includes(c)) {
    if (c === 'EG') return /神殿|墓|壁画|祭祀/.test(t) ? 29 : /ピラミッド/.test(t) ? 27 : 28;
    if (c === 'IQ') return /バビロ/.test(t) ? 31 : /アッシリア/.test(t) ? 26 : 24;
    if (['IL', 'PS', 'JO'].includes(c)) return 33;
    if (c === 'LB') return 34;
    if (c === 'IR' || /ペル[シシャ]/.test(t)) return 30;
    return e.theme === '戦争・紛争' ? 25 : 32;
  }
  if (
    y < 600 &&
    [
      'GR',
      'IT',
      'ES',
      'GB',
      'FR',
      'DE',
      'TN',
      'CH',
      'AT',
      'MK',
      'BG',
      'RS',
      'HR',
      'RO',
      'DZ',
      'LY',
      'PT',
      'CY',
    ].includes(c)
  ) {
    if (c === 'GR' || y < -340) return [36, 39, 38, 38, 37][theme(e)];
    return c === 'TN' ? 45 : [42, 43, 44, 44, 37][theme(e)];
  }
  if (y < 1453 && (['TR', 'GR'].includes(c) || /ビザンツ|東ローマ/.test(t)))
    return e.theme === '文化・宗教' ? 47 : 46;
  if (y >= 1900) {
    if (/オリンピック|サッカー|大会/.test(t)) return 115;
    if (/宇宙|月面|探査|衛星/.test(t)) return 114;
    if (e.theme === '戦争・紛争') return y < 1919 ? 108 : y < 1946 ? 109 : 116;
    if (e.theme === '科学・技術') return y < 1950 ? 110 : y < 1990 ? 113 : 119;
    if (/会議|サミット|国連|条約|連合/.test(t)) return 112;
    if (/選挙|政権|デモ|運動|革命/.test(t)) return y < 1946 ? 111 : 117;
    return y < 1946 ? 110 : y < 1980 ? 113 : 118;
  }
  if (['CN', 'TW', 'HK', 'MO', 'KP', 'KR', 'MN'].includes(c)) {
    if (c === 'MN' || /匈奴|モンゴル高原|遊牧/.test(t)) return 59;
    if (c === 'KP' || c === 'KR') return y < 1400 ? 57 : 58;
    if (y < -200) return 48;
    if (y < 590) return e.theme === '戦争・紛争' ? 49 : 50;
    if (y < 1000) return 51;
    if (y < 1400) return e.theme === '交易・交流' ? 53 : 52;
    return y < 1650 ? 54 : y < 1840 ? 55 : 56;
  }
  if (region(c) === 'アジア' || ['EG', 'MA', 'DZ', 'TN', 'LY'].includes(c)) {
    if (['ID', 'PH', 'SG', 'TH', 'MY', 'MM', 'VN', 'KH', 'LA'].includes(c))
      return /港|貿易|海/.test(t) ? 64 : 63;
    if (['IN', 'PK', 'BD', 'LK', 'NP'].includes(c)) return y < 1000 ? 60 : y < 1526 ? 61 : 62;
    if (c === 'TR' && y > 1400) return 70;
    return /交易|貿易|商人/.test(t)
      ? 65
      : /宗教|聖地|モスク/.test(t)
        ? 66
        : /戦い|軍|侵攻/.test(t)
          ? 67
          : /朝|宮廷/.test(t)
            ? 68
            : /書|学|科学/.test(t)
              ? 69
              : 71;
  }
  if (region(c) === 'アフリカ')
    return /港|航海|交易/.test(t) ? 123 : /王国|帝国/.test(t) ? 120 : /都市|王朝/.test(t) ? 122 : 121;
  if (region(c) === 'オセアニア') return y < 1788 ? 130 : 131;
  if (['北・中米', '南米'].includes(region(c))) {
    if (y < 1536) return c === 'PE' || c === 'BO' ? 124 : c === 'MX' || c === 'GT' ? 125 : 126;
    return y < 1740 ? 127 : e.theme === '戦争・紛争' ? 128 : 129;
  }
  if (y < 1450) {
    if (y < 850) return /教|聖|修道/.test(t) ? 72 : 73;
    if (/港|舟|船|航海|海戦/.test(t)) return 74;
    if (/教皇|大聖堂|司教|教会/.test(t)) return 75;
    if (/十字軍/.test(t)) return 76;
    if (/戦|軍|攻|兵/.test(t)) return 77;
    if (/君主|王|皇帝|即位/.test(t)) return 78;
    if (/大学|文学|写本|研究|書物/.test(t)) return 79;
    return /交易|商業|貿易/.test(t) ? 80 : /農民|農業/.test(t) ? 81 : y < 1100 ? 82 : 83;
  }
  if (y < 1800) {
    if (/革命|暴動/.test(t)) return 95;
    if (/音楽|演劇|作曲/.test(t)) return 94;
    if (/宗教|カトリック|聖|司教/.test(t)) return 87;
    if (/宮殿|宮廷|王妃|王位/.test(t)) return 90;
    if (/学|天文|研究|観測/.test(t)) return 92;
    if (/出版|印刷|著書/.test(t)) return 85;
    return [91, 89, 84, 93, /船|航海/.test(t) ? 86 : 88][theme(e)];
  }
  if (/機関車|鉄道/.test(t)) return 96;
  if (/交渉|会議|条約/.test(t)) return 97;
  if (/海軍|汽船|港/.test(t)) return 98;
  if (/工業|産業|工場|資本|労働/.test(t)) return 99;
  if (/議会|憲法|政治|選挙/.test(t)) return 100;
  if (/革命|デモ|蜂起/.test(t)) return 101;
  if (/医療|医学|発見|病院/.test(t)) return 102;
  return [103, 104, 105, 106, 107][theme(e)];
}
function theme(e) {
  return ['政治・社会', '戦争・紛争', '文化・宗教', '科学・技術', '交易・交流'].indexOf(e.theme);
}
export function illustration(e) {
  const src = art(e);
  if (src) return '<img loading="lazy" alt="" src="' + src.replace('./assets/', '../') + '">';
  const panel = panelFor(e),
    cell = panel % 12;
  const x = cell % 3,
    y = Math.floor(cell / 3);
  return `<span class="epoch-art" aria-hidden="true"><img loading="lazy" alt="" src="../epochs/${Math.floor(panel / 12)}.webp" style="--cx:${x};--cy:${y}"></span>`;
}
