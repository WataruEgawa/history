import { cast, portraits } from './cast.js';
import './notice.js';
import { routes } from './routes.js';
import { stages } from './battle.js';
import { army } from './armies.js';
import { portrait, dialogue } from './lines.js';
import { ITEMS } from './actions.js';
import { recordFor } from './history.js';
import { makeAudio } from './audio.js';

const $ = (id) => document.getElementById(id);
const sounds = makeAudio();
const paths = {
  mend: 'M9 3h6M10 3v5l-5 7a4 4 0 0 0 4 6h6a4 4 0 0 0 4-6l-5-7V3M7 12h10M12 14v5M9.5 16.5h5',
  ward: 'M12 2 3 6v5q0 7 9 11 9-4 9-11V6L12 2Zm0 4-4 5 4 6 4-6-4-5Z',
  haste: 'M3 21 16 8M7 17l1-7Q10 3 21 3q0 7-3 10l-4 1 1 1-3 2-5 0Z',
  film: 'M3 5h18v14H3zM10 9l5 3-5 3zM6 5v14M18 5v14',
  map: 'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15',
  grid: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  help: 'M8 8a4 4 0 1 1 6 3q-2 1-2 4M12 19h.01',
  prev: 'M16 4 8 12l8 8',
  next: 'M8 4l8 8-8 8',
  fast: 'm5 5 7 7-7 7m8-14 7 7-7 7',
  close: 'M5 5l14 14M19 5 5 19',
  pause: 'M6 4h3v16H6zM15 4h3v16h-3z',
  on: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
  off: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0 6-6',
  dash: 'M3 6h8l5 6-5 6H3l5-6zM14 5l7 7-7 7',
  attack: 'M4 19 21 3l-7 11-3-1-1 3zM3 5l5 2 1 3-2 2zm9 12 3-2 6 6z',
  burst: 'M12 1l2 7 6-4-3 7 6 1-7 2 4 6-6-3-2 6-2-6-6 3 4-6-7-2 6-1-3-7 6 4z',
};
function icon(k) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[k] + '"/></svg>';
}
document
  .querySelectorAll('[data-i]')
  .forEach((el) => el.insertAdjacentHTML('afterbegin', icon(el.dataset.i)));
function load(k) {
  try {
    return localStorage.getItem('echoes:' + k);
  } catch {
    return null;
  }
}
function save(k, v) {
  try {
    localStorage.setItem('echoes:' + k, String(v));
  } catch {
    /* storage disabled */
  }
}
const query = new URLSearchParams(location.search);
const requested = query.get('stage') || load('stage');
const arriving = query.get('join') === '1' && stages.some((s) => s.id === query.get('stage'));
const journal = (stage, tab = '') =>
  './assets/game/atlas.html' + (tab ? '?route=' + tab : '') + '#' + stage.id;
const illustration = (s) => portrait(s);
const chapter = (s) => routes.find((r) => r.stage === s);
const order = routes.map((r) => stages.indexOf(r.stage));
function browse(direction) {
  const position = order.indexOf(index);
  choose(order[(position + direction + order.length) % order.length]);
}
const qualityNames = { auto: '自動', high: '高画質', light: '軽量' };
let quality = Object.hasOwn(qualityNames, load('quality')) ? load('quality') : 'auto';
let index = Math.max(
  0,
  stages.findIndex((s) => s.id === requested),
);
let trackBoss = load('tracking') !== 'off';
let muted = load('mute') === '1',
  match,
  busy = false;
if (/^#[a-z]{2}-[a-z0-9-]+$/.test(location.hash))
  location.replace('./assets/game/atlas.html' + location.hash);
function sound() {
  sounds.mute(muted);
  document.querySelectorAll('.sound').forEach((b) => {
    b.innerHTML = icon(muted ? 'off' : 'on');
    b.title = muted ? '音を出す' : '消音する';
    b.setAttribute('aria-label', b.title);
    b.onclick = () => {
      sounds.unlock();
      muted = !muted;
      save('mute', Number(muted));
      sound();
      sounds.play('click');
    };
  });
}
sound();
for (let i = 0; i < 42; i++) {
  const mote = document.createElement('i');
  mote.style.cssText =
    'left:' +
    Math.random() * 93 +
    '%;animation-duration:' +
    (5 + Math.random() * 8) +
    's;animation-delay:-' +
    Math.random() * 12 +
    's';
  $('embers').append(mote);
}
function choose(i, manual = true) {
  index = (i + stages.length) % stages.length;
  const s = stages[index];
  if (manual) {
    save('stage', s.id);
    sounds.unlock();
    sounds.play('click');
    history.replaceState(null, '', '?stage=' + s.id);
  }
  $('title').dataset.stage = s.id;
  $('title').classList.toggle('voyage', !!s.scene);
  $('journey').href = journal(s, '1');
  $('atlas').href = journal(s);
  if (s.scene) {
    let im = $('horizon');
    if (!im) {
      im = new Image();
      im.id = 'horizon';
      im.alt = '';
      document.querySelector('.paintings').append(im);
    }
    im.src = illustration(s);
  }
  [...document.querySelectorAll('.paintings img')].forEach((im, n) =>
    im.classList.toggle('active', s.scene ? im.id === 'horizon' : n === index),
  );
  $('year').textContent = s.place + '　' + (s.era === 'BC' ? '紀元前' : '') + s.year + '年';
  $('place').textContent = s.title;
  $('place').classList.toggle('long', s.title.length >= 10);
  $('jewels').innerHTML = routes
    .map((r) => r.stage)
    .map(
      (e, n) =>
        '<button aria-label="' +
        e.title +
        '" class="' +
        (e === s ? 'selected' : '') +
        '" aria-pressed="' +
        (e === s) +
        '"></button>',
    )
    .join('');
  [...$('jewels').children].forEach((b, n) => (b.onclick = () => choose(order[n])));
  $('best').textContent = load(s.id) ? 'BEST　' + Number(load(s.id)).toLocaleString() : '';
}
choose(index, false);
$('prev').onclick = () => browse(-1);
$('next').onclick = () => browse(1);
const modal = $('modal'),
  panel = $('panel');
let onDismiss;
function close() {
  modal.close();
  onDismiss = null;
}
function dismiss() {
  const back = onDismiss;
  close();
  back?.();
}
$('close').onclick = dismiss;
modal.oncancel = (e) => {
  e.preventDefault();
  dismiss();
};
function popup(title, html, back) {
  onDismiss = back;
  panel.innerHTML = '<h2 id="heading">' + title + '</h2>' + html;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  $('close').focus({ preventScroll: true });
}
function gallery() {
  const entries = routes.flatMap(({ stage }) => cast(stage).map((person) => ({ person, stage })));
  popup(
    '武将と戦士の記録',
    '<p class="note">この人物が登場する戦場へ進めます。肖像は想像を含みます。</p><div class="gallery">' +
      entries
        .map(
          ({ person, stage }) =>
            '<button class="fromCast"><img loading="lazy" alt="" src="' +
            person.face +
            '"><span><b>' +
            person.name +
            '</b><small>' +
            stage.title +
            '</small></span></button>',
        )
        .join('') +
      '</div>',
  );
  panel.querySelectorAll('.fromCast').forEach(
    (button, n) =>
      (button.onclick = () => {
        const { person, stage } = entries[n];
        choose(stages.indexOf(stage));
        const sources = recordFor(stage);
        popup(
          person.name,
          '<section class="portrait selected"><img alt="" src="' +
            person.face +
            '"><div><small>' +
            person.role +
            '</small><b>' +
            stage.title +
            '</b><p>' +
            person.bio +
            '</p></div></section>' +
            '<a href="' +
            (person.source || sources.sources[0]) +
            '" target="_blank" rel="noopener noreferrer">' +
            (person.label || sources.sourceTitles[0]) +
            ' ↗</a>' +
            '<p class="note">この戦場では「' +
            sources.hero +
            '」を操作します。実在人物は肖像と伝令で登場します。</p><div class="stack"><button id="fromBiography" class="gold">この戦場へ出陣</button><button class="outline" id="returnCast">人物一覧に戻る</button></div>',
        );
        $('fromBiography').onclick = () => start();
        $('returnCast').onclick = gallery;
      }),
  );
}
const openGallery = '<button id="openCast">' + icon('book') + '人物から戦場を選ぶ</button>';
const selectStage = () => {
  popup(
    '戦場選択',
    openGallery +
      routes
        .map((r) => r.stage)
        .map(
          (s) =>
            '<button class="stage-row"><img loading="lazy" src="' +
            illustration(s) +
            '" alt=""><span><small>' +
            s.era +
            ' ' +
            s.year +
            '　' +
            s.place +
            '</small><b>' +
            s.title +
            '</b><small>' +
            cast(s)
              .map((p) => p.name)
              .join('・') +
            (load(s.id) ? '　✓ 踏破' : '') +
            '</small></span></button>',
        )
        .join(''),
  );
  $('openCast').onclick = gallery;
  [...panel.querySelectorAll('.stage-row')].forEach(
    (b, n) =>
      (b.onclick = () => {
        close();
        choose(order[n]);
      }),
  );
};
$('choose').onclick = selectStage;
$('chapter').onclick = selectStage;
function how(back) {
  popup(
    '遊び方',
    '<p>味方とともに敵陣を突破し、戦場ごとの任務を果たそう。最後に現れる創作ボスを倒せば勝利。</p>' +
      '<h3>伝令</h3><p>任務が進むと、実在の人物に関する伝令が届く。加速や体力回復、敵の増援など、その場で戦況が変わる。肖像は想像を交えたもので、伝令の内容と効果はゲーム独自の演出。</p>' +
      '<h3>戦場の目印</h3><p>青い矢印は任務への道しるべ。灯籠はそばで待ち、黒い結晶は環の中で連撃。金の箱は青い光へ届け、門は順にくぐろう。隊長が手を上げたら号令の合図。連撃を当てると中断できる。</p>' +
      '<h3>移動と連撃</h3><p>画面左のパッドか WASD・矢印キーで移動。「連撃」または J を押し続けると、近くの敵に向き直って攻撃。3段目は周囲を一掃する。</p>' +
      '<h3>回避と見切り</h3><p>「回避」かスペースで連撃を中断して転がる。方向を指定しなければ、空いた方へ離脱。被弾直後は待ち時間中でも「離脱」を使える。</p>' +
      '<p>赤い予告が金色に変わる瞬間にかわすと「見切り」。すぐに連撃を押すか押し続けて反撃しよう。赤い輪は中心が安全だ。</p>' +
      '<h3>奥義と体勢崩し</h3><p>青いゲージが満ちたら「奥義」か K で周囲に衝撃波を放つ。ボスの体力の下にある金のゲージは、反撃や奥義で大きくたまる。体勢が崩れたら連撃の好機。</p>' +
      '<h3>道具</h3>' +
      Object.entries(ITEMS)
        .map(
          ([id, item]) =>
            '<p class="itemHelp">' +
            icon(id) +
            '<b>' +
            item.key +
            '　' +
            item.name +
            '</b>　' +
            item.effect +
            '</p>',
        )
        .join('') +
      '<p>道具の絵をタップするか数字キーで使う。戦場で拾って補充でき、各3個まで持てる。緑の十字はすぐに体力が回復する。青い光は任務の目印。</p>' +
      '<p>右上の一時停止か Esc で中断し、会話を読み返せる。</p>' +
      '<p class="note">本作は歴史を題材にしたフィクションです。主人公、個々の兵士の言動、ボス、特殊な力と戦闘の展開は創作です。</p>',
    back,
  );
}
$('how').onclick = () => how();
$('info').onclick = () => {
  const s = stages[index],
    r = recordFor(s);
  const { event, battle, aftermath } = chapter(s);
  const enemy = army(s);
  const context =
    portraits(s) +
    '<div class="profile"><img alt="" src="' +
    portrait(s) +
    '"><div><small>操作人物 ／ 創作</small><b>' +
    r.hero +
    '</b></div></div><p>' +
    r.outfit +
    '</p>' +
    '<div class="profile villain"><img alt="" src="' +
    portrait(s, 'soldier') +
    '"><div><small>対戦部隊 ／ ' +
    enemy.name +
    '</small><b>' +
    enemy.soldier +
    '</b></div></div><p>' +
    enemy.uniform +
    '</p>' +
    '<div class="profile villain"><img alt="" src="' +
    portrait(s, 'boss') +
    '"><div><small>最終ボス ／ 創作</small><b>' +
    s.boss +
    '</b><p>「' +
    dialogue(s, r.hero, 3).text +
    '」</p></div></div>';
  const sources = [...new Set([event.source, ...r.sources, enemy.url])];
  popup(
    '人物と史実',
    openGallery +
      '<h3>' +
      s.title +
      '</h3><p>' +
      battle +
      '</p><p>' +
      aftermath +
      '</p>' +
      context +
      '<p class="note">軍の所属や名称を史実から取り、個々の兵士と主人公、台詞、任務、最終ボスは創作しました。衣装や建築には演出を含みます。</p><p class="note">出来事・人物・服装の参考資料</p>' +
      sources
        .map(
          (url, i) =>
            '<a href="' +
            url +
            '" target="_blank" rel="noopener noreferrer">' +
            (url === enemy.url
              ? enemy.reference
              : r.sourceTitles?.[r.sources.indexOf(url)] || (i === 0 ? '出来事' : '人物・衣装 ' + i)) +
            ' ↗</a>',
        )
        .join('') +
      '<div class="stack"><a class="outline" href="' +
      journal(s) +
      '">歴史地図で見る</a></div>',
  );
  $('openCast').onclick = gallery;
};
function leave() {
  close();
  match?.dispose();
  match = null;
  sounds.stop();
  sounds.pause(false);
  $('play').hidden = true;
  $('title').hidden = false;
  choose(index, false);
}
function logbook(log) {
  return log
    .map(
      (line) =>
        '<div class="entry"><img alt="" src="' +
        line.face +
        '"/><div><b>' +
        line.name +
        '</b><p>' +
        line.text +
        '</p></div></div>',
    )
    .join('');
}
function pause() {
  if (!match || modal.open) return;
  match.pause(true);
  sounds.pause(true);
  const resume = () => {
    close();
    match.pause(false);
    sounds.unlock();
    sounds.pause(false);
  };
  popup(
    '一時停止',
    '<div class="stack"><button class="gold" id="resume">再開</button><button class="outline" id="readLog">会話と武将の記録</button><button class="outline" id="helpPlay">遊び方</button><button class="outline" id="tracking">ボス戦の視点　' +
      (trackBoss ? '追尾' : '固定') +
      '</button><button class="outline" id="quality">画質　' +
      qualityNames[quality] +
      '（次の出陣から）</button><button class="outline" id="retry">やり直す</button><a class="outline" href="' +
      journal(stages[index]) +
      '">歴史地図へ</a><button class="outline" id="back">タイトルへ</button></div>',
    resume,
  );
  $('resume').onclick = resume;
  $('tracking').onclick = () => {
    trackBoss = !trackBoss;
    match.setTracking(trackBoss);
    save('tracking', trackBoss ? 'on' : 'off');
    $('tracking').textContent = 'ボス戦の視点　' + (trackBoss ? '追尾' : '固定');
  };
  $('quality').onclick = () => {
    const choices = Object.keys(qualityNames);
    quality = choices[(choices.indexOf(quality) + 1) % choices.length];
    save('quality', quality);
    $('quality').textContent = '画質　' + qualityNames[quality] + '（次の出陣から）';
  };
  $('back').onclick = leave;
  $('readLog').onclick = () =>
    popup(
      '会話の記録',
      (logbook(match.log) || '<p>まだ会話はありません。</p>') +
        '<h3>この戦場の人物</h3>' +
        portraits(stages[index]),
      pause,
    );
  $('helpPlay').onclick = () => how(pause);
  $('retry').onclick = () => start(false, true);
}
$('pause').onclick = pause;
function finish(game) {
  sounds.stop();
  sounds.play(game.result);
  const won = game.result === 'clear',
    s = stages[index];
  const hero = recordFor(s).hero;
  const ending = won ? logbook([dialogue(s, hero, 5), dialogue(s, hero, 6)]) : '';
  const record = won && game.score > Number(load(s.id));
  if (record) save(s.id, game.score);
  popup(
    won ? '戦場踏破' : '再起の時',
    '<div class="result">' +
      (won ? 'VICTORY' : 'DEFEAT') +
      '</div><p>' +
      s.title +
      '　' +
      (won ? '最終ボスを退けた。' : '退却した。予告が金色に光ったら回避。体力が減ったら命の雫を使おう。') +
      '</p>' +
      '<div class="stats"><span>撃破<b>' +
      game.kills +
      '</b></span><span>最大連撃<b>' +
      game.best +
      '</b></span><span>時間<b>' +
      Math.floor(game.time) +
      ' s</b></span><span>' +
      (record ? '新記録' : '得点') +
      '<b>' +
      (won ? game.score : '—') +
      '</b></span></div>' +
      '<p class="technique">見切り ' +
      game.perfects +
      '　反撃 ' +
      game.counters +
      '　体勢崩し ' +
      game.breaks +
      '　道具 ' +
      game.used +
      '</p>' +
      ending +
      '<h3>史実の記録</h3><p>' +
      chapter(s).aftermath +
      '</p><a href="' +
      journal(s, 'after') +
      '">地図でその後をたどる ↗</a>' +
      '<div class="stack">' +
      (won ? '<button class="gold" id="another">次の戦場へ</button>' : '') +
      '<button id="retry" class="' +
      (won ? 'outline' : 'gold') +
      '">再挑戦</button><button class="outline" id="back">タイトルへ</button></div>',
    leave,
  );
  $('back').onclick = leave;
  $('retry').onclick = () => start(false, true);
  if (won)
    $('another').onclick = () => {
      browse(1);
      start();
    };
}
let playCounted = false;
function enterBattle() {
  save('intro', 1);
  // Title, map and intro views do not count. Count only the first playable stage per page.
  if (playCounted || location.origin !== 'https://world-history-atlas-one.vercel.app') return;
  playCounted = true;
  fetch('https://kagilegames.vercel.app/api/plays', {
    method: 'POST',
    credentials: 'omit',
    referrerPolicy: 'origin',
    keepalive: true,
  }).catch(() => {});
}

async function start(replay = false, retry = false, fromMap = false) {
  if (busy) return;
  busy = true;
  close();
  if (!fromMap) sounds.unlock();
  sounds.pause(false);
  sounds.play('click');
  match?.dispose();
  match = null;
  $('title').hidden = true;
  $('play').hidden = false;
  $('loading').hidden = false;
  try {
    const { run } = await import('./engine.js');
    const showIntro = replay || (!retry && !load('intro'));
    match = await run({
      index,
      lockOn: trackBoss,
      sounds,
      quality,
      finish,
      showIntro,
      retry,
      onIntro: enterBattle,
    });
    $('loading').hidden = true;
    if (document.hidden) pause();
  } catch (error) {
    console.error(error);
    leave();
    $('loading').hidden = true;
    popup(
      '3D画面を開けませんでした',
      '<p>WebGL 2を利用できるブラウザで開き直してください。読み込みが中断された場合は、再読み込みをお試しください。</p><div class="stack"><button class="gold" id="reload">再読み込み</button><a class="outline" href="./assets/game/atlas.html">歴史地図を開く</a></div>',
    );
    $('reload').onclick = () => location.reload();
  } finally {
    busy = false;
  }
}
$('start').onclick = () => start();
$('story').onclick = () => start(true);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
window.addEventListener('blur', () => {
  if (match && !modal.open) pause();
});
window.addEventListener('keydown', (e) => {
  if (e.repeat || document.querySelector('dialog[open]') || busy) return;
  if (match) {
    if (e.code === 'Escape') {
      e.preventDefault();
      pause();
    }
    return;
  }
  if (e.code === 'ArrowLeft') browse(-1);
  if (e.code === 'ArrowRight') browse(1);
  if (e.code === 'Enter' && document.activeElement === document.body) start();
});
let touch;
$('title').addEventListener(
  'touchstart',
  (e) => {
    touch = e.touches[0];
  },
  { passive: true },
);
$('title').addEventListener(
  'touchend',
  (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX,
      dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.5) browse(-Math.sign(dx));
    touch = null;
  },
  { passive: true },
);

// A map action enters exactly one battle. Replace the action URL so reloads
// open stage selection and browser Back returns to the reader's map.
if (arriving) {
  history.replaceState(null, '', '?stage=' + requested);
  save('stage', requested);
  const unlock = () => {
    sounds.unlock();
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
  start(false, false, true);
}
