import { portraits as sitters } from './portraits.js';
import { inherit } from './variants.js';
import { lifespan } from '../../data/lifespans.js';
import { recordFor } from './history.js';
import { guestFor, akechi } from './figures.js';

// Each still portrait is an interpretation, paired with a sourced biography.
// A dispatch is fictional narration by a messenger, never a purported quote.
const notes = {
  'jp-honnoji': ['織田家当主', '信長公は寺の中だ。逃げ道を照らせ！', '蘭丸が奥に残っている。門を抜けるぞ！'],
  'gr-marathon': [
    'アテナイの将軍',
    'ミルティアデスが決断を促した。丘へ急げ！',
    'カリマコスが右翼に立った。味方を支えろ！',
  ],
  'mx-fall': [
    'メシカの君主',
    'クアウテモクが抵抗を続けている。舟を出せ！',
    'コルテスの包囲軍が迫る。水路を守れ！',
  ],
  'tn-carthage': [
    'ローマの将軍',
    'スキピオの軍が港を封鎖した。灯を絶やすな！',
    'ハスドルバルの守備隊が残っているぞ！',
  ],
  'fr-alesia': [
    'ガリアの指導者',
    'ウェルキンゲトリクスは丘の上だ。道を開け！',
    'カエサルの包囲陣が見える。伝令を通せ！',
  ],
  'gb-hastings': [
    'イングランド王',
    'ハロルド王が丘に陣取った。麓へ急ごう！',
    'ウィリアム公の軍勢が迫っている！',
  ],
  'iq-mongols': [
    'モンゴル軍の指揮官',
    'フレグの軍が都を囲んだ。写本を守れ！',
    'カリフの都から、残った頁を運び出そう！',
  ],
  'jp-bunei': ['肥後の御家人', '竹崎季長が浜へ向かった。後を追おう！', '菊池武房が赤坂で戦っているぞ！'],
  'tr-istanbul': [
    'オスマン帝国の君主',
    'メフメトの軍勢が迫る。門へ急げ！',
    '皇帝は都に残った。戦いは続いている！',
  ],
  'in-panipat': [
    '中央アジア出身の君主',
    'バーブルの軍が動いた。街道の灯を頼む！',
    'ロディー朝の軍勢が見えた。道標を探せ！',
  ],
  'pe-cajamarca': [
    'インカ皇帝',
    '皇帝の一行が広場に入った。峠へ知らせを！',
    'ピサロの一行が動いた。記録を持ち出せ！',
  ],
  'et-adwa': [
    'エチオピアの皇后',
    'タイトゥ皇后のもとへ、水を届けよう！',
    'メネリクの呼びかけに、各地の仲間が応えた！',
  ],
};
inherit(notes, 'notes');
export function cast(stage) {
  const r = recordFor(stage);
  const [role, first, second] = notes[stage.id];
  const guest = guestFor(stage);
  const list = [
    { name: r.person, role, bio: r.bio, face: 'lead-' + stage.id, message: first },
    { ...guest, face: 'guest-' + stage.id, message: second },
  ];
  if (stage.id === 'jp-honnoji')
    list.push({ ...akechi, face: 'akechi', message: '明智光秀の軍勢が寺に迫る！' });
  return list.map((row) => ({
    ...row,
    face: row.portrait
      ? './assets/game/leaders/' + sitters[row.name] + '.webp'
      : './assets/game/faces/' + row.face + '.webp',
  }));
}
export function muster(stage) {
  return cast(stage)
    .map(
      (p) =>
        '<div class="member"><img src="' +
        p.face +
        '" alt=""><span><small>' +
        p.role +
        '</small><b>' +
        p.name +
        '</b></span></div>',
    )
    .join('');
}
export function portraits(stage) {
  return (
    '<p class="note">肖像は資料と想像をもとに描いたイメージです。戦闘中の伝令は創作です。</p>' +
    cast(stage)
      .map(
        (p) =>
          '<section class="portrait"><img src="' +
          p.face +
          '" alt=""><div><small>' +
          p.role +
          '</small><b>' +
          p.name +
          '</b><span class="life">' +
          lifespan(p.name) +
          '</span><p>' +
          p.bio +
          '</p>' +
          (p.source
            ? '<a href="' + p.source + '" target="_blank" rel="noopener noreferrer">' + p.label + ' ↗</a>'
            : '') +
          '</div></section>',
      )
      .join('')
  );
}
export function dispatch(stage, n) {
  const figure = cast(stage)[n];
  return { who: 'dispatch', name: figure.name + '　伝令・創作', text: figure.message, face: figure.face };
}
