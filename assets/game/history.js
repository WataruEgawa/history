// The heroes are fictional. The named figures are historical context only.
import { inherit } from './variants.js';
export const records = {
  kyoto: {
    hero: '織田信長の近習',
    sourceTitles: ['慶應義塾大学の解説', 'ジャパンサーチの信長像', '風俗博物館の肩衣と袴'],
    outfit:
      '信長の一周忌に寄進された肖像には、白い小袖に草色の肩衣と袴を重ねた姿が描かれている。本作の近習の藍色の衣や赤い襟巻きは、戦場で姿を追いやすくするための脚色。',
    person: '織田信長',
    bio: '尾張を拠点に勢力を広げ、足利義昭とともに京都に入り、義昭を将軍の座につけた。のちに安土城に移り、中国地方へと勢力を伸ばす中、家臣の明智光秀に襲われ本能寺で生涯を終えた。',
    setting: '天正10年6月2日未明、明智光秀の軍が織田信長の泊まる京都の本能寺を襲った。',
    sources: [
      'https://www.tsushin.keio.ac.jp/column/category/entry/column-064678.html',
      'https://jpsearch.go.jp/gallery/ndl-wamZdxorZdZ',
      'https://www.iz2.or.jp/fukushoku/f_disp.php?page_no=0000100',
    ],
  },
  marathon: {
    hero: 'アテナイの市民兵',
    sourceTitles: ['ギリシャ文化省の解説', 'ヘロドトス『歴史』抄訳', 'メトロポリタン美術館の服飾解説'],
    outfit:
      '古代ギリシャの男性は、肩で布を留め、腰を帯で結ぶ短い衣「キトン」を着た。壺絵には色鮮やかな服も見られるが、この市民兵の赤い外套や飾りの形は想像で補った。',
    person: 'ミルティアデス',
    bio: 'マラトンに向かったアテナイの将軍10人の一人。歴史家ヘロドトスによれば、戦うかどうかで将軍たちの意見が割れたとき、決め手となる一票を持つカリマコスを説得した。',
    setting: '紀元前490年、マラトンの海岸に上陸したペルシア軍をアテナイとプラタイアの軍が破った。',
    sources: [
      'https://2500years.culture.gov.gr/en/chapters/i-machi-tou-marathona/timvos-ton-athinaion',
      'https://www-current.chs.harvard.edu/primary-source/herodotus-selections-part-ii/',
      'https://www.metmuseum.org/ja/essays/ancient-greek-dress',
    ],
  },
  tenochtitlan: {
    hero: 'メシカの鷲の戦士',
    sourceTitles: [
      'メキシコ国立自治大学の図説',
      '史料から見た包囲戦',
      '鷲の戦士の翡翠像',
      'メキシコ国立人類学歴史研究所の陶像',
    ],
    outfit:
      '大神殿の北で見つかった等身大の陶像では、鷲の開いたくちばしから人の顔がのぞく。羽に覆われた衣の色や動きは想像で補った。',
    person: 'クアウテモク',
    bio: 'メシカの君主として、コルテス率いるスペイン軍と、トラスカラなどの先住民の同盟勢力に抵抗した。最後の拠点トラテロルコが陥落した1521年8月13日に捕らえられた。',
    setting: '1521年、スペイン軍と先住民の同盟勢力が湖上の都テノチティトランを包囲した。',
    sources: [
      'https://ciencia.unam.mx/contenido/infografia/167/especial-mexico-500-lo-relevante-de-la-caida-de-mexico-tenochtitlan',
      'https://ciencia.unam.mx/leer/1102/500-anos-caida-de-mexico-tenochtitlan-lo-que-sabemos',
      'https://artsandculture.google.com/asset/jade-figure-of-an-eagle-warrior/KAEYFwITXZREKA',
      'https://www.inah.gob.mx/foto-del-dia/guerrero-aguila',
    ],
  },
};

// Sources for clothing are distinct from accounts of the event. Where a
// parallel comes from another occupation or date the player sees that caveat.
const localStories = {
  'tn-carthage': {
    hero: 'カルタゴの船乗り',
    person: '小スキピオ',
    bio: 'ローマの将軍。紀元前147年にカルタゴ包囲の指揮を引き継ぎ、港を封鎖した。翌年、カルタゴは陥落した。',
    setting: '紀元前146年、地中海の交易で栄えたカルタゴが、第三次ポエニ戦争の末にローマ軍に破壊された。',
    outfit:
      'カルタゴ出土の奉納碑には長いチュニック姿の祈る人が刻まれている。船乗りの姿は想像を交え、裾を短くたくし上げ、紫の縁取りと青い帯を添えた。',
    sourceTitles: ['ユネスコの遺跡解説', '包囲戦の年表', 'ルーヴル美術館の奉納碑'],
    sources: [
      'https://whc.unesco.org/en/list/37/',
      'https://www.worldhistory.org/carthage_/',
      'https://collections.louvre.fr/ark:/53355/cl010148376',
    ],
  },
  'fr-alesia': {
    hero: 'ガリアの伝令',
    person: 'ウェルキンゲトリクス',
    bio: 'アルウェルニ族の指導者。ゲルゴウィアでローマ軍を退けた後、アレシアに入った。数週間の包囲を経てカエサルに降伏した。',
    setting: '紀元前52年、カエサル率いるローマ軍がガリアの人々のこもる丘の集落アレシアを包囲した。',
    outfit:
      '古代の著述家ディオドロスはガリア人のズボンや、肩で留める格子柄の外套を記した。緑の格子や黄土色の上衣は、この伝令のために選んだ色。',
    sourceTitles: ['アレシア博物館の遺跡解説', 'アレシアの戦い', 'ゲルゴウィア博物館の服飾解説'],
    sources: [
      'https://alesia.com/histoire-du-site/',
      'https://www.worldhistory.org/article/1734/battle-of-alesia/',
      'https://musee-gergovie.fr/wp-content/uploads/2022/12/GuidePedagogique-v12-VF-avec-compression_1.pdf#page=44',
    ],
  },
  'gb-hastings': {
    hero: 'サセックスの織り手',
    person: 'ハロルド2世',
    bio: '1066年にイングランド王となった。北からの侵攻を退けた後に南へ急ぎ、ヘイスティングズの戦いで命を落とした。',
    setting: '1066年10月14日、ノルマンディー公ウィリアムの軍がイングランド王ハロルド2世の軍を破った。',
    outfit:
      'アングロサクソンの女性の長い肌着と毛織の上衣、バイユーの刺繍に見える姿を参考にした。頭布や茜色の衣をまとう織り手が戦場を歩く場面は創作。',
    sourceTitles: [
      'イングリッシュ・ヘリテージの戦史',
      'アシュモレアン博物館の女性の服装',
      'バイユーのタペストリー全図',
    ],
    sources: [
      'https://www.english-heritage.org.uk/visit/places/1066-battle-of-hastings-abbey-and-battlefield/history-and-stories/history/',
      'https://anglosaxondiscovery.ashmus.ox.ac.uk/Life/clothes/clothes_women.html',
      'https://www.bayeuxmuseum.com/en/the-bayeux-tapestry/discover-the-bayeux-tapestry/explore-online/',
    ],
  },
  'iq-mongols': {
    hero: 'バグダードの写字生',
    person: 'フレグ',
    bio: 'チンギス・ハンの孫。モンゴル軍を率いてイランからイラクに進み、バグダードを占領した。のちにイルハン朝の初代君主となった。',
    setting: '1258年、モンゴル軍がバグダードを占領し、この都を中心とするアッバース朝の統治が終わった。',
    outfit:
      '1236〜37年にイラクで作られた『マカーマート』の挿絵を手掛かりに、布を巻いた頭と飾り帯のある衣を表現した。白いターバンと濃紺の長衣の組み合わせは創作。',
    sourceTitles: ['メトロポリタン美術館のイラク年表', 'イルハン朝の歴史', 'フランス国立図書館の写本第152葉'],
    sources: [
      'https://www.metmuseum.org/toah/ht/07/wam.html',
      'https://www.metmuseum.org/essays/the-art-of-the-ilkhanid-period-1256-1353',
      'https://mandragore.bnf.fr/ark:/12148/cgfbt5388n',
    ],
  },
  'jp-bunei': {
    hero: '博多の御家人',
    person: '竹崎季長',
    bio: '肥後国の御家人。文永・弘安の二度の襲来に際しての自らの働きを『蒙古襲来絵詞』に残した。絵巻には後世に手を加えた部分もある。',
    setting: '1274年、元と高麗の軍が対馬・壱岐を経て博多湾に現れ、九州の武士たちと戦った。',
    outfit:
      '鎌倉時代の武士が日常に着た直垂と侍烏帽子を参考に、上衣と袴を同じ布でそろえ、胸紐を結んだ。藍地の菱模様は架空の御家人のためにあしらった。',
    sourceTitles: ['福岡市の元寇防塁解説', '国立歴史民俗博物館の絵巻解説', '風俗博物館の直垂姿'],
    sources: [
      'https://www.city.fukuoka.lg.jp/keizai/ds-suishin/life/genkoborui_hakozaki.html',
      'https://khirin.rekihaku.ac.jp/pid/nmjh_collection/H-1196-1.html',
      'https://www.iz2.or.jp/fukushoku/f_disp.php?page_no=0000078',
    ],
  },
  'tr-istanbul': {
    hero: '都の石工',
    person: 'メフメト2世',
    bio: 'オスマン帝国のスルタン。1453年にコンスタンティノープルを攻略し、この都市を帝国の新たな中心にした。',
    setting: '1453年、オスマン軍がコンスタンティノープルを占領し、ビザンツ帝国は幕を閉じた。',
    outfit:
      'ビザンツの絵に見られる働く人々の短い上衣、腰を結ぶ紐、脚を覆う衣が手掛かり。石工の赤茶色の帽子や作業用の前掛けは想像で補った。',
    sourceTitles: ['メトロポリタン美術館のオスマン帝国史', 'ビザンツの暮らしと服飾'],
    sources: [
      'https://www.metmuseum.org/ja/learn/educators/curriculum-resources/art-of-the-islamic-world/unit-five/chapter-two/the-ottoman-empire',
      'https://exploringbyzantium.gr/EKBMM/Page?id=44&lang=en&level=2&name=ypomeleti&sub=554',
    ],
  },
  'in-panipat': {
    hero: '北インドの旅商人',
    person: 'バーブル',
    bio: '中央アジアから北インドに進出した君主。パーニーパットでロディー朝のイブラーヒームを破り、ムガル帝国の基礎を築いた。',
    setting: '1526年、パーニーパットでバーブルの軍がデリーを治めるロディー朝の軍に勝利した。',
    outfit:
      '16世紀初めの北インドの細密画には帽子を布で巻いた姿が見える。緑の上衣と帯には後のムガル時代の服飾も参考にし、この商人独自の配色にした。',
    sourceTitles: [
      'メトロポリタン美術館の南アジア年表',
      '16世紀初めの北インドの細密画',
      '後代のムガルの衣服',
    ],
    sources: [
      'https://www.metmuseum.org/toah/ht/08/ssa.html',
      'https://resources.metmuseum.org/resources/metpublications/pdf/Divine_Pleasures.pdf#page=68',
      'https://www.metmuseum.org/art/collection/search/448247',
    ],
  },
  'pe-cajamarca': {
    hero: 'インカの飛脚',
    person: 'アタワルパ',
    bio: '皇位を争う内戦を制したインカ皇帝。カハマルカでピサロの一行に捕らえられ、翌年に処刑された。',
    setting: '1532年、アンデスの町カハマルカで、スペイン人ピサロらが皇帝アタワルパを捕らえた。',
    outfit:
      '飛脚チャスキは小袋を持ち、結び紐の記録キープを運んだ。市松模様の衣はカハマルカでの兵の記録を参考に、飛脚の衣へ創作で取り入れた。',
    sourceTitles: ['メトロポリタン美術館のアンデス年表', 'スミソニアンの飛脚解説', '市松模様のチュニック'],
    sources: [
      'https://www.metmuseum.org/toah/ht/08/sanc.html',
      'https://americanindian.si.edu/static/inkaroad/pdf/inka-teachers-guide.pdf#page=4',
      'https://www.metmuseum.org/art/collection/search/751901',
    ],
  },
  'et-adwa': {
    hero: 'アドワの水運び',
    person: '皇后タイトゥ',
    bio: '皇帝メネリク2世とともに遠征したエチオピアの皇后。戦う人々や負傷者に水を届ける女性たちを組織したと伝えられる。',
    setting: '1896年、エチオピア軍がアドワでイタリア軍を破り、国の独立を守った。',
    outfit:
      '女性たちが水を運んだ記録と、19世紀の伝統を伝える後代の綿の衣と肩布が手掛かり。赤い縁の白布、編んだ髪、水入れの形はこの人のために描き起こした。',
    sourceTitles: ['国連のエチオピア史解説', 'アドワでの女性の役割', 'パワーハウス博物館の衣と肩布'],
    sources: [
      'https://ethiopia.un.org/sites/default/files/2019-08/Ethiopia_UN_book_%202018.pdf#page=10',
      'https://www.ossrea.net/publications/images/stories/ossrea/girr-13.pdf#page=23',
      'https://collection.powerhouse.com.au/object/8506',
    ],
  },
};
inherit(localStories, 'localStories');

export function recordFor(stage) {
  return localStories[stage.id] ?? records[stage.biome];
}
