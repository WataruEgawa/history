// A route starts at an existing atlas entry and leads to a playable one.
// The aftermath stays attached to the historical battle, not a new atlas pin.
import { stages } from './battle.js';
import { records } from './history.js';
import { byId } from '../../atlas.js';

const chapters = {
  'gr-marathon': {
    place: 'マラトン',
    opening: 'gr-cleisthenes',
    bridge: '政治への参加が広がったアテネ。その市民たちはやがて、ペルシア軍が上陸したマラトンへ向かう。',
    battle:
      '海の向こうからアケメネス朝ペルシアの軍が上陸した。戦うか、待つか。アテネの将軍たちの意見が割れる中、ミルティアデスは決断を促した。',
    aftermath:
      'アテネとプラタイアの軍がマラトンで勝利した。だが紀元前480年、戦いから十年を経て、ペルシアはさらに大きな軍をギリシャに送った。',
  },
  'tn-carthage': {
    place: 'カルタゴ',
    prologue:
      '地中海を行き交う商人たちが富をもたらした都市、カルタゴ。地中海の対岸にあるローマと二度争ったあと、両者は再び戦うことになる。',
    battle:
      'カルタゴとローマが三度目の衝突を迎えた。第三次ポエニ戦争の最後の舞台となったのは、交易で栄えたカルタゴの町そのものだった。',
    aftermath:
      'カルタゴの町は破壊され、領土はローマの属州となった。ローマが地中海の南岸に置いた、この属州の名は「アフリカ」だった。',
    next: 'it-augustus',
  },
  'fr-alesia': {
    place: 'アレシア',
    prologue:
      'ガリアに進んできたローマのカエサルに、各地の部族が抵抗した。別々の部族をまとめたのが、ウェルキンゲトリクスだった。',
    battle:
      'ウェルキンゲトリクスが率いるガリアの人々とカエサルの軍が、アレシアで相まみえた。ガリアの支配をめぐる争いはここで大きな転機を迎える。',
    aftermath:
      'ウェルキンゲトリクスがカエサルに降伏した。アレシアでの勝利は、ローマがガリアの大部分を支配する決め手となった。',
    next: 'it-augustus',
  },
  'gb-hastings': {
    place: 'イングランド',
    prologue:
      'イングランドの王位をめぐり、イングランド王ハロルド2世と、海の向こうのノルマンディー公ウィリアムが対立した。',
    battle:
      'ノルマンディー公ウィリアムが海を渡ってきた。イングランド南部のヘイスティングズ近くで、ハロルド2世とウィリアムの軍がぶつかった。',
    aftermath:
      'ウィリアムがハロルド2世を破った。海の向こうから来たノルマンディー公は、この年のうちにイングランド王に即位した。',
    next: 'gb-magna-carta',
  },
  'iq-mongols': {
    place: 'バグダード',
    opening: 'iq-baghdad',
    bridge:
      '商人と学者が行き交う都を築いてからおよそ五百年。ユーラシア各地に勢力を広げたモンゴル軍が、この都にも迫った。',
    battle:
      'フレグ率いるモンゴル軍が、ティグリス川沿いの都バグダードを占領した。アッバース朝の中心だったこの町で、多くの住民が命を落とした。',
    aftermath:
      '長く都を治めてきたのは、アッバース朝のカリフだった。バグダードの陥落で、およそ五世紀にわたるこの地での統治が終わった。',
  },
  'jp-bunei': {
    place: '博多湾',
    opening: 'jp-kamakura',
    bridge:
      '頼朝が鎌倉に入ってからおよそ百年後。東国に拠点を置いた武士の政権は、遠く離れた九州で海の向こうからの襲来に直面する。',
    battle:
      '元と高麗の軍が対馬・壱岐を経て九州北部へ押し寄せ、博多湾に姿を現した。鎌倉時代のこの戦いを文永の役という。',
    aftermath:
      '文永の役の後、鎌倉幕府は再び軍がやって来ることに備えた。九州の武士たちは、博多湾に沿って石垣を築いた。',
  },
  'tr-istanbul': {
    place: '海峡の都',
    opening: 'tr-constantinople',
    bridge:
      'ローマ帝国の新都となった港町は、やがてビザンツ帝国の都として栄えた。海峡を見渡すこの町に、オスマン帝国の軍が迫る。',
    battle:
      '海峡に面した都コンスタンティノープルを、メフメト2世の率いるオスマン帝国の軍が占領した。都の陥落とともにビザンツ帝国は滅びた。',
    aftermath:
      '市内にそびえていた大聖堂アヤソフィアはモスクに変わった。ビザンツ帝国の都だった町は、今度はオスマン帝国の都となった。',
    next: 'tr-suleiman',
  },
  'in-panipat': {
    place: 'パーニーパット',
    opening: 'in-qutb',
    bridge:
      '石の塔が立つデリーでは、いくつもの王朝が興亡を重ねた。ロディー朝がこの地を治めていたとき、中央アジア出身のバーブルが現れた。',
    battle:
      'デリーを支配していたロディー朝の軍と、バーブルの軍がパーニーパットで戦った。勝利を収めたのはバーブルだった。',
    aftermath:
      'この勝利をきっかけに、北インドでムガル帝国が誕生した。およそ百年後には、この帝国の皇帝がタージ・マハルの建設に乗り出す。',
    next: 'in-taj-mahal',
  },
  'pe-cajamarca': {
    place: 'カハマルカ',
    opening: 'pe-inca',
    bridge:
      '山と砂漠を越えて広がった帝国の内側で、やがて皇位をめぐる争いが起きた。争いの直後、ピサロらが皇帝の前に現れる。',
    battle:
      '内戦が終わったばかりのインカ帝国で、スペインのピサロらが、カハマルカで皇帝アタワルパを捕らえた。',
    aftermath:
      '皇帝が捕らえられた翌年、スペイン側はクスコに入った。インカの勢力拡大の拠点だった町を失った後も、インカ側の抵抗は続いた。',
  },
  'et-adwa': {
    place: 'アドワ',
    opening: 'it-unification',
    bridge:
      'ヨーロッパの列強がアフリカの分割を進めた時代。王国の成立からおよそ三十五年後、イタリアはエチオピアに侵攻した。',
    battle:
      'イタリア軍の侵攻を受けたエチオピアで、メネリク2世が各地の勢力をまとめた。両軍がぶつかったのは北部のアドワだった。',
    aftermath:
      'エチオピアはイタリア軍を破り、独立を守った。列強がアフリカの分割を進めていた時代のこの勝利は、大陸各地で記憶された。',
    next: 'et-invasion',
  },
  'mx-fall': {
    place: 'メキシコ',
    opening: 'mx-capital',
    bridge:
      '水路が張り巡らされた湖上の都。およそ二百年後、メシカの君主クアウテモクは、包囲されたこの都を守ることになる。',
    battle:
      'コルテス率いるスペイン軍と、トラスカラなどの先住民の同盟勢力がテノチティトランを包囲した。天然痘の流行も重なり、湖上の都は追い詰められた。',
    aftermath:
      '1521年8月13日、最後の拠点トラテロルコが陥落し、メシカの君主クアウテモクは捕らえられた。湖上の都の跡には、メキシコ市が築かれた。',
  },
  'jp-honnoji': {
    place: '京都',
    opening: 'jp-heian',
    bridge:
      '平安京の誕生からおよそ八百年。足利義昭とともに京に入り、義昭を将軍の座につけた織田信長が、再びこの都を訪れる。',
    battle:
      '天正10年6月2日未明。中国地方へ勢力を伸ばしていた織田信長が、京都の本能寺に泊まっていた。寺を襲ったのは、家臣の明智光秀が率いる軍だった。',
    aftermath:
      '織田信長は本能寺で生涯を終えた。まもなく羽柴秀吉が明智光秀を破り、信長の後継者として力を伸ばしていく。',
    next: 'jp-edo',
  },
};

export const routes = stages
  .map((stage) => ({
    ...chapters[stage.id],
    stage,
    event: byId.get(stage.id),
    record: records[stage.biome],
  }))
  .sort((a, b) => a.event.year - b.event.year);

export const routeFor = (event) =>
  routes.find((r) => r.event === event || (r.opening && r.opening === event?.id));
export const playable = (event) => routes.some((r) => r.event === event);

export const banner =
  '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="M5 22V3m0 1q3-2 8 0t7 0v10q-3 2-7 0t-8 0" /></svg>';
