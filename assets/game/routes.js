import { inherit } from './variants.js';
import { campaigns } from '../../data/campaigns.js';
// A route starts at an existing atlas entry and leads to a playable one.
// The aftermath stays attached to the historical battle, not a new atlas pin.
import { stages } from './battle.js';
import { recordFor } from './history.js';
import { byId } from '../../atlas.js';

const chapters = {
  'gr-marathon': {
    place: 'マラトン',
    opening: 'gr-eretria',
    bridge: 'https://www.worldhistory.org/marathon/',
    battle:
      '海の向こうからアケメネス朝ペルシアの軍が上陸した。戦うか、待つか。アテネの将軍たちの意見が割れる中、ミルティアデスは決断を促した。',
    aftermath:
      'アテネとプラタイアの軍がマラトンで勝利した。だが紀元前480年、戦いから十年を経て、ペルシアはさらに大きな軍をギリシャに送った。',
  },
  'tn-carthage': {
    place: 'カルタゴ',
    opening: 'tn-ultimatum',
    bridge: 'https://www.worldhistory.org/carthage/',
    battle:
      'カルタゴとローマが三度目の衝突を迎えた。第三次ポエニ戦争の最後の舞台となったのは、交易で栄えたカルタゴの町そのものだった。',
    aftermath:
      'カルタゴの町は破壊され、領土はローマの属州となった。ローマが地中海の南岸に置いた、この属州の名は「アフリカ」だった。',
    next: 'it-augustus',
  },
  'fr-alesia': {
    place: 'アレシア',
    opening: 'fr-gergovia',
    bridge: 'https://www.worldhistory.org/article/1734/battle-of-alesia/',
    battle:
      'ウェルキンゲトリクスが率いるガリアの人々とカエサルの軍が、アレシアで相まみえた。ガリアの支配をめぐる争いはここで大きな転機を迎える。',
    aftermath:
      'ウェルキンゲトリクスがカエサルに降伏した。アレシアでの勝利は、ローマがガリアの大部分を支配する決め手となった。',
    next: 'it-augustus',
  },
  'gb-hastings': {
    place: 'イングランド',
    opening: 'gb-stamford',
    bridge:
      'https://www.english-heritage.org.uk/visit/places/1066-battle-of-hastings-abbey-and-battlefield/history-and-stories/history',
    battle:
      'ノルマンディー公ウィリアムが海を渡ってきた。イングランド南部のヘイスティングズ近くで、ハロルド2世とウィリアムの軍がぶつかった。',
    aftermath:
      'ウィリアムがハロルド2世を破った。海の向こうから来たノルマンディー公は、この年のうちにイングランド王に即位した。',
    next: 'gb-magna-carta',
  },
  'iq-mongols': {
    place: 'バグダード',
    opening: 'ir-alamut',
    bridge: 'https://www.iranicaonline.org/articles/hulagu-khan/',
    battle:
      'フレグ率いるモンゴル軍が、ティグリス川沿いの都バグダードを占領した。アッバース朝の中心だったこの町で、多くの住民が命を落とした。',
    aftermath:
      '長く都を治めてきたのは、アッバース朝のカリフだった。バグダードの陥落で、およそ五世紀にわたるこの地での統治が終わった。',
  },
  'jp-bunei': {
    place: '博多湾',
    opening: 'jp-letter',
    bridge: 'https://www.archives.go.jp/about/activity/international/jp_mn50/ch01.html',
    battle:
      '元と高麗の軍が対馬・壱岐を経て九州北部へ押し寄せ、博多湾に姿を現した。鎌倉時代のこの戦いを文永の役という。',
    aftermath:
      '文永の役の後、鎌倉幕府は再び軍がやって来ることに備えた。九州の武士たちは、博多湾に沿って石垣を築いた。',
  },
  'tr-istanbul': {
    place: '海峡の都',
    opening: 'tr-rumeli',
    bridge: 'https://www.worldhistory.org/article/1180/1453-the-fall-of-constantinople/',
    battle:
      '海峡に面した都コンスタンティノープルを、メフメト2世の率いるオスマン帝国の軍が占領した。都の陥落とともにビザンツ帝国は滅びた。',
    aftermath:
      '市内にそびえていた大聖堂アヤソフィアはモスクに変わった。ビザンツ帝国の都だった町は、今度はオスマン帝国の都となった。',
    next: 'tr-suleiman',
  },
  'in-panipat': {
    place: 'パーニーパット',
    opening: 'af-babur',
    bridge: 'https://asia.si.edu/research/essays/vi-from-peshawar-to-panipat/',
    battle:
      'デリーを支配していたロディー朝の軍と、バーブルの軍がパーニーパットで戦った。勝利を収めたのはバーブルだった。',
    aftermath:
      'イブラーヒームは戦死し、ロディー朝は滅びた。バーブルはデリーとアーグラを手に入れ、北インドでムガル帝国の基礎を築いた。',
    next: 'in-taj-mahal',
  },
  'pe-cajamarca': {
    place: 'カハマルカ',
    opening: 'pe-succession',
    bridge: 'https://academic.oup.com/edited-volume/61800/chapter-abstract/546397602',
    battle:
      '内戦が終わったばかりのインカ帝国で、スペインのピサロらが、カハマルカで皇帝アタワルパを捕らえた。',
    aftermath:
      '皇帝が捕らえられた翌年、スペイン側はクスコに入った。インカの勢力拡大の拠点だった町を失った後も、インカ側の抵抗は続いた。',
  },
  'et-adwa': {
    place: 'アドワ',
    opening: 'et-wuchale',
    bridge:
      'https://tile.loc.gov/storage-services/master/frd/frdcstdy/et/ethiopiacountrys00ofca_0/ethiopiacountrys00ofca_0.pdf#page=72',
    battle:
      'イタリア軍の侵攻を受けたエチオピアで、メネリク2世が各地の勢力をまとめた。両軍がぶつかったのは北部のアドワだった。',
    aftermath:
      'エチオピアはイタリア軍を破り、独立を守った。列強がアフリカの分割を進めていた時代のこの勝利は、大陸各地で記憶された。',
    next: 'et-invasion',
  },
  'mx-fall': {
    place: 'メキシコ',
    opening: 'mx-retreat',
    bridge: 'https://www.noticonquista.unam.mx/sites/default/files/descargas/folleto_alia2.pdf#page=13',
    battle:
      'コルテス率いるスペイン軍と、トラスカラなどの先住民の同盟勢力がテノチティトランを包囲した。天然痘の流行も重なり、湖上の都は追い詰められた。',
    aftermath:
      '1521年8月13日、最後の拠点トラテロルコが陥落し、メシカの君主クアウテモクは捕らえられた。湖上の都の跡には、メキシコ市が築かれた。',
  },
  'jp-honnoji': {
    place: '京都',
    opening: 'jp-takamatsu',
    bridge: 'https://kotobank.jp/word/%E6%9C%AC%E8%83%BD%E5%AF%BA%E3%81%AE%E5%A4%89-135228',
    battle:
      '天正10年6月2日未明。中国地方へ勢力を伸ばしていた織田信長が、京都の本能寺に泊まっていた。寺を襲ったのは、家臣の明智光秀が率いる軍だった。',
    aftermath:
      '織田信長と嫡男の信忠が同じ日に亡くなった。毛利氏と和睦して備中から引き返した羽柴秀吉は、6月13日、山崎の戦いで光秀を破った。信長の死後、誰が織田家を率いるのかが問題となった。',
    next: 'jp-edo',
  },
};
inherit(chapters, 'chapters');

export const routes = stages
  .map((stage) => ({
    ...chapters[stage.id],
    stage,
    event: byId.get(stage.id),
    record: recordFor(stage),
  }))
  .concat(
    campaigns.map((event) => ({
      stage: event,
      event,
      place: event.place,
      prologue: event.prologue,
      battle: event.text,
      aftermath: event.aftermath,
      record: { hero: event.hero, sources: [event.source] },
    })),
  )
  .sort((a, b) => a.event.year - b.event.year);

export const routeFor = (event) =>
  routes.find((r) => r.event === event || (r.opening && r.opening === event?.id));
const playableEvents = new Set(routes.map((r) => r.event));
export const playable = (event) => playableEvents.has(event);

export const banner =
  '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="M5 22V3m0 1q3-2 8 0t7 0v10q-3 2-7 0t-8 0" /></svg>';
