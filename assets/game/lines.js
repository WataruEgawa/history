import { army } from './armies.js';
// Original dialogue between fictional witnesses and the spirits that feed on
// lost memories. These are never presented as quotations from a historical figure.
const scripts = {
  'jp-honnoji': [
    'あの二人を抜ければ、声の主がいる！',
    '今朝の京を見た者は、ここで皆、灰になる。',
    'ええい、消えぬのなら都ごと燃やせ！',
    'なぜだ……炎の中から、笑い声がする。',
    '煤けた板戸に、子どもの背丈を刻んだ跡があった。昨日の暮らしが、ここに残っている。',
  ],
  'gr-marathon': [
    'この光の中なら、遠くの仲間にも届く！',
    '足音を聞け。お前の小さな町を踏み消す音だ。',
    '小さき者どもが、なぜ散らぬ！',
    'この響きは……私の足音ではないのか。',
    '海辺に残った足跡は幾筋もあった。誰かがひとりで町を守ったわけではない。',
  ],
  'mx-fall': [
    '三つの水面に、故郷の灯が映っている。',
    '水鏡を割っても、そこに映るのは私だ。',
    '月を隠せ！　道など見えぬ夜にしてやる。',
    '夜が明ける……水の底まで光が届く。',
    '舟を漕ぐ音がよみがえった。石の道、市のざわめき、水の匂い。都の姿を覚えていよう。',
  ],
  'tn-carthage': [
    '航路図が三つに裂けた。拾い集めよう。',
    '船乗りよ。その紙切れで海を渡れるか。',
    '空を灰で満たせ。星ひとつ見せるな！',
    '灰の向こうに……まだ帆が見える。',
    '三枚を重ねると、線は海の向こうまで続いていた。紙の隅に小さな字で「帰り道」とある。',
  ],
  'fr-alesia': [
    '光が動く！　声が途切れる前に追いつけ。',
    '二重の茨の内で、誰の返事を待っている？',
    '谷も丘も、根で縫い閉じてくれる！',
    '茨の外から……誰かが呼んでいる。',
    '伝言はたった一言だった。「生きている」。丘の向こうから、同じ言葉が返ってきた。',
  ],
  'gb-hastings': [
    '見張りの二人を抜けて、残りの布を探そう。',
    '名を呼んでみろ。霧が声まで奪ってやる。',
    '糸を断て！　夜明けまでに白紙に戻せ！',
    '霧の中に、こんなにも大勢いたのか。',
    '布の裏には、表から見えない結び目が並んでいた。ひとつずつ指でたどり、その人の名を呼んだ。',
  ],
  'iq-mongols': [
    '水に沈む前に、三枚の頁を拾わねば。',
    '千の書も、水に溶ければ同じ墨だ。',
    '風よ、文字を砂に変えてしまえ！',
    'その余白に、何を……書き足す？',
    '師は本文の脇に、小さく疑問を書き残していた。私は新しい紙に、その問いから書き写した。',
  ],
  'jp-bunei': [
    '浜の灯を追え。小舟を見失うな！',
    '人の灯など、海の広さの前では塵よ。',
    'まだ灯すか。ならば波よ、天まで立て！',
    'あの灯が……もうひとつ、増えた。',
    '波が引くと、沖の小舟でも灯が揺れた。遠く離れた二つの灯が、同じ間隔で瞬いた。',
  ],
  'tr-istanbul': [
    '門を塞ぐ二人を、そこから引き離そう。',
    '石工よ。壁が崩れれば、歌も終わりだ。',
    '鐘を鳴らせ！　歌声をかき消してやれ！',
    '壁の向こうで……誰かが続きを歌っている。',
    '鍵を回すと、門は少しだけ開いた。見知らぬ声が、よく知っている節を口ずさんでいた。',
  ],
  'in-panipat': [
    'あの光が道標だ。砂に埋もれる前に進もう。',
    '追うほどに遠ざかる。それが陽炎というもの。',
    '風向きを変えろ。来た道さえ消し去れ！',
    '砂の下に……古い車輪の跡がある。',
    '道標の足もとに、いくつもの言葉で同じ印が刻んであった。この先に水場がある。',
  ],
  'pe-cajamarca': [
    '広場に散った三本を、もう一度つなごう。',
    '山の端まで走っても、過ぎた日は戻らぬ。',
    '雪よ、峠を閉ざせ！　声も通すな！',
    '私の声まで、結んで残すというのか。',
    '結び直した三本を、次の走者に手渡した。その人は数を確かめ、峠の向こうを指さした。',
  ],
  'et-adwa': [
    '先へ進むには、あの二人を退けなければ。',
    '山を越える声などない。ここが歌の果てだ。',
    '岩よ、轟け！　あの一節を消してくれ！',
    '山の向こうから、同じ歌が……。',
    '空になった水壺を抱えて、最後の一節を歌った。谷を渡って、知らない声が次の節を返した。',
  ],
};
const sides = ['soldier', 'hero', 'hero', 'boss', 'boss', 'boss', 'hero', 'soldier'];
export function portrait(stage, who = 'hero') {
  const file =
    who === 'hero'
      ? stage.id
      : who === 'soldier'
        ? 'troop-' + stage.id
        : stage.scene
          ? 'boss-' + stage.id
          : stage.biome;
  return './assets/game/faces/' + file + '.webp';
}
export function dialogue(stage, hero, n) {
  const who = sides[n];
  const troop = army(stage);
  const name = { hero, soldier: troop.soldier, boss: stage.boss }[who];
  return {
    who,
    name,
    text: [troop.call, troop.reply, ...scripts[stage.id], troop.echo][n],
    face: portrait(stage, who),
  };
}
export function conversation(stage, hero) {
  const log = [],
    queue = [];
  let speaking,
    until = 0;
  function add(index, now, priority = false) {
    if (priority) {
      queue.length = 0;
      until = Math.min(until, now + 0.45);
    }
    queue.push(typeof index === 'number' ? dialogue(stage, hero, index) : index);
  }
  function update(time) {
    if (time >= until) {
      speaking = queue.shift();
      if (speaking) {
        log.push(speaking);
        until = time + Math.min(4.3, 1.7 + speaking.text.length * 0.09);
      }
    }
    return speaking;
  }
  return { add, update, log };
}
