// Historical notes for the portrait gallery, separate from the fictional cast.
import { inherit } from './variants.js';
const guests = {
  'jp-honnoji': {
    name: '森蘭丸',
    role: '織田信長の小姓',
    bio: '名は成利と伝わる。本能寺の変では、弟の坊丸、力丸とともに信長のそばで戦い、命を落とした。',
    source: 'https://kotobank.jp/word/%E6%A3%AE%E8%98%AD%E4%B8%B8-142948',
    label: '日本大百科全書「森蘭丸」',
  },
  'gr-marathon': {
    name: 'カリマコス',
    role: 'アテナイの軍事長官',
    bio: 'ヘロドトスによれば、将軍たちの意見が割れたとき、彼の一票で戦うことが決まった。マラトンでは右翼を率いて戦死した。',
    source: 'https://www-current.chs.harvard.edu/primary-source/herodotus-selections-part-ii/',
    label: 'ヘロドトス『歴史』第6巻',
  },
  'mx-fall': {
    name: 'エルナン・コルテス',
    role: 'スペイン遠征隊の指揮官',
    bio: 'トラスカラなどの人々と同盟を結び、湖上の都テノチティトランを包囲した。都を攻めた軍の大半は先住民だった。',
    source: 'https://ciencia.unam.mx/leer/1102/500-anos-caida-de-mexico-tenochtitlan-lo-que-sabemos',
    label: 'メキシコ国立自治大学の史料解説',
  },
  'tn-carthage': {
    name: 'ハスドルバル',
    role: 'カルタゴ最後の司令官',
    bio: '第三次ポエニ戦争でカルタゴの防衛を指揮した。市の北でローマ軍の一隊を破ったが、紀元前146年に都は陥落した。',
    source: 'https://www.livius.org/articles/person/hasdrubal-5',
    label: '古代史サイト Livius の人物解説',
  },
  'fr-alesia': {
    name: 'ガイウス・ユリウス・カエサル',
    role: 'ローマの将軍',
    bio: 'ゲルゴウィアで敗れた数週間後、ウェルキンゲトリクスのこもるアレシアを包囲した。現地にはローマ軍が築いた陣地の跡が残る。',
    source: 'https://alesia.com/histoire-du-site/',
    label: 'アレシア博物館の遺跡解説',
  },
  'gb-hastings': {
    name: 'ウィリアム',
    role: 'ノルマンディー公',
    bio: 'サセックスに上陸し、ヘイスティングズでハロルド2世の軍を破った。その年のクリスマスにイングランド王となった。',
    source:
      'https://www.english-heritage.org.uk/visit/places/1066-battle-of-hastings-abbey-and-battlefield/history-and-stories/history/',
    label: 'イングリッシュ・ヘリテージの戦史',
  },
  'iq-mongols': {
    name: 'ムスタアスィム',
    role: 'アッバース朝のカリフ',
    bio: 'バグダードが包囲される前年からフレグと交渉したが、合意には至らなかった。1258年、都の陥落後に処刑された。',
    source: 'https://www.iranicaonline.org/articles/hulagu-khan/',
    label: 'イラン百科事典「フレグ」',
  },
  'jp-bunei': {
    name: '菊池武房',
    role: '肥後の武将',
    bio: '博多湾に元と高麗の軍が上陸すると、赤坂や鳥飼の一帯でこれを迎え撃った。この戦いには竹崎季長も参加した。',
    source: 'https://bunkazai.city.fukuoka.lg.jp/cultural_properties/detail/42/',
    label: '福岡市の古戦場解説',
  },
  'tr-istanbul': {
    name: 'コンスタンティノス11世',
    role: 'ビザンツ帝国最後の皇帝',
    bio: 'メフメト2世の軍に包囲された都にとどまり、自ら防衛を指揮した。陥落の日に命を落としたとされ、最期の詳しい様子は分かっていない。',
    source: 'https://www.worldhistory.org/article/1180/1453-the-fall-of-constantinople/',
    label: '世界史百科事典の包囲戦解説',
  },
  'in-panipat': {
    name: 'イブラーヒーム・ロディー',
    role: 'デリーのスルタン',
    bio: '1526年4月21日、パーニーパットでバーブルの軍を迎え撃った。この敗戦でロディー朝の支配は終わった。',
    source: 'https://panipat.gov.in/history/',
    label: 'パーニーパット県の歴史解説',
  },
  'pe-cajamarca': {
    name: 'フランシスコ・ピサロ',
    role: 'スペイン遠征隊の指揮官',
    bio: '1532年11月16日、カハマルカの広場でインカ皇帝アタワルパの一行を待ち伏せし、皇帝を捕らえた。',
    source:
      'https://www.unfv.edu.pe/ceprevi/images/servicios/ciclos/ciclo_c/2018/Libros/Historia_Peru.pdf#page=59',
    label: '国立フェデリコ・ビジャレアル大学『ペルー史』',
  },
  'et-adwa': {
    name: 'メネリク2世',
    role: 'エチオピア皇帝',
    bio: '人々に祖国の防衛を呼びかけ、アドワでイタリア軍を破った。この勝利でエチオピアは独立を保った。',
    source:
      'https://blogs.loc.gov/international-collections/2020/03/emperor-menelik-ii-of-ethiopia-and-the-battle-of-adwa-a-pictorial-history/',
    label: '米国議会図書館のメネリク2世解説',
  },
};
inherit(guests, 'guests');

export function guestFor(stage) {
  return guests[stage.id];
}

export const akechi = {
  name: '明智光秀',
  role: '織田信長の家臣',
  bio: '亀山城から京に軍を進め、信長が泊まる本能寺を襲った。その後、山崎の戦いで羽柴秀吉の軍に敗れた。',
  source: 'https://www.city.fukuchiyama.lg.jp/site/mitsuhidemuseum/18089.html',
  label: '福知山市の明智光秀伝',
};
