// Editorial study levels, deliberately independent of playability and scores.
// Five stars form a first reading list. Use keys so edits never change ratings.
const first = new Set(
  `iq-uruk eg-khufu pk-indus iq-hammurabi cn-yinxu gr-cleisthenes cn-qin it-augustus cn-cai-lun it-western-rome cn-tang sa-hijra iq-baghdad it-charlemagne gb-hastings mn-chinggis gb-magna-carta it-plague tr-istanbul de-gutenberg bs-columbus pt-da-gama de-luther mx-fall in-panipat pe-cajamarca de-copernicus jp-edo nl-voc cn-qing de-westphalia gb-newton gb-watt us-independence fr-bastille ht-independence at-vienna gb-railway cn-nanjing in-rebellion us-emancipation eg-canal fr-german-empire ba-sarajevo ru-october fr-versailles us-crash pl-invasion jp-hiroshima pl-auschwitz us-charter in-partition cn-prc cu-crisis us-apollo de-berlin-wall nl-maastricht za-elections`.split(
    ' ',
  ),
);
const regional = new Set(
  `jp-sannai jp-yoshinogari jp-heian jp-kamakura jp-bunei jp-honnoji jp-ryukyu jp-yokohama jp-railway jp-kanto jp-shinkansen in-kalinga gr-marathon tn-carthage tr-constantinople ir-sasanian mx-teotihuacan fr-clermont cn-yuan iq-mongols ml-musa mx-capital cn-zheng-he pe-inca kr-hangul es-granada es-magellan ir-safavid cz-thirty-years br-abolition kr-annexation cn-xinhai cn-lugou us-hawaii kp-armistice gh-independence eg-suez vn-saigon ir-revolution jp-kyoto ua-invasion et-adwa jp-tsushima gr-salamis cn-chibi gr-lepanto gb-britain-air us-midway-air`.split(
    ' ',
  ),
);
export function importance(e) {
  if (e.stars) return e.stars;
  if (first.has(e.id)) return 5;
  if (regional.has(e.id)) return 4;
  if (e.mode) return 3;
  if (/-letter$|-rumeli$|-takamatsu$|-stamford$|-retreat$|-eretria$|-ultimatum$|-gergovia$/.test(e.id))
    return 2;
  return 3;
}
export function starLabel(e) {
  const score = importance(e);
  return `<span class="stars" role="img" aria-label="重要度 5段階の${score}" title="学習の目安　${score} / 5">${'★'.repeat(score)}<i>${'☆'.repeat(5 - score)}</i></span>`;
}
