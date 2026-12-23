import { portraits } from './cast.js';
import { routes } from './routes.js';
import { stages } from './battle.js';
import { dialogue } from './lines.js';
import { save, load, preferences, preferencesPanel, symbol } from './preferences.js';
import { grades } from './flair.js';
import { ITEMS, skillFor } from './actions.js';
import { recordFor } from './history.js';
import { makeAudio } from './audio.js';
import { outcome, playOutcome } from './outcome.js';

const $ = (id) => document.getElementById(id);
const sounds = makeAudio();
const paths = {
  mend: 'M9 3h6M10 3v5l-5 7a4 4 0 0 0 4 6h6a4 4 0 0 0 4-6l-5-7V3M7 12h10M12 14v5M9.5 16.5h5',
  ward: 'M12 2 3 6v5q0 7 9 11 9-4 9-11V6L12 2Zm0 4-4 5 4 6 4-6-4-5Z',
  haste: 'M3 21 16 8M7 17l1-7Q10 3 21 3q0 7-3 10l-4 1 1 1-3 2-5 0Z',
  fast: 'm5 5 7 7-7 7m8-14 7 7-7 7',
  close: 'M5 5l14 14M19 5 5 19',
  pause: 'M6 4h3v16H6zM15 4h3v16h-3z',
  skill: 'M12 2 3 12l9 10 9-10zM12 7l-3 5 3 5 3-5zM2 4l3 2m17-2-3 2',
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
const query = new URLSearchParams(location.search);
const requested = query.get('stage');
const journal = (stage, tab = '') =>
  './assets/game/atlas.html' + (tab ? '?route=' + tab : '') + '#' + stage.id;
const chapter = (s) => routes.find((r) => r.stage === s);
const index = stages.findIndex((s) => s.id === requested);
let match,
  busy = false;
sounds.mute(!preferences.sound);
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
  modal.classList.remove('paused');
  $('close').setAttribute('aria-label', back === pause ? 'メニューに戻る' : '閉じる');
  panel.innerHTML = '<h2 id="heading">' + title + '</h2>' + html;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  $('close').focus({ preventScroll: true });
}
function how(back) {
  const skill = skillFor(stages[index]);
  popup(
    '遊び方',
    '<p>味方とともに敵陣を突破し、戦場ごとの任務を果たそう。敵将の号令を受けた精鋭を倒せば勝利。</p>' +
      '<h3>固有技　' +
      skill.name +
      '</h3><p>緑の「' +
      skill.name +
      '」か L で' +
      skill.effect +
      '。' +
      skill.cooldown +
      '秒で再使用できる。</p>' +
      '<h3>連携とスタイル</h3><p>連撃が当たったらすぐ固有技。固有技から連撃につなぐと一気に3段目が出る。連撃 → 固有技 → 連撃の順で当てると空中連携になり、奥義をさらに12蓄えられる。連携で奥義を蓄え、見切りや反撃を交えて最高評価の S⁺ を目指そう。</p>' +
      '<h3>緑の旗と副任務</h3><p>伝令の依頼は任意。ボス登場前に緑の旗へ向かい、画面の指示を達成すると戦況が有利になり、得点が1,200加算される。依頼と報酬は一時停止中にも確認できる。</p>' +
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
function leave(list) {
  close();
  match?.dispose();
  match = null;
  sounds.stop();
  sounds.pause(false);
  $('play').hidden = true;
  location.replace(list === true ? './assets/game/atlas.html?battles=1' : journal(stages[index]));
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
  const stage = stages[index],
    skill = skillFor(stage);
  const button = (id, glyph, label) => '<button id="' + id + '">' + symbol(glyph) + label + '</button>';
  const showMenu = () => {
    popup(
      '一時停止',
      `
    <div class="pauseMain">
    <div class="chapterArt" style="--scene:url('${new URL('./' + (stage.scene || stage.biome) + '.webp', import.meta.url).href}')">
      <small>${stage.era === 'BC' ? '紀元前' : ''}${stage.year}年　${stage.place}</small><b>${stage.title}</b>
    </div>
    ${button('resume', 'resume', 'ゲームに戻る')}
    <div class="pauseInfo"><span>${skill.name}</span>　${skill.effect}<div id="orderInfo"></div></div>
    </div>
    <div class="pauseNav">
    <div class="controls">
    ${button('settings', 'settings', '設定')}
    ${button('helpPlay', 'game', '操作方法')}
    ${button('readLog', 'book', '会話と人物')}
    </div>
    <div class="exitRow">${button('retry', 'retry', 'やり直す')}${button('back', 'map', '歴史地図へ')}${button('battleList', 'book', '戦場一覧へ')}</div>
    </div>`,
      resume,
    );
    modal.classList.add('paused');
    $('close').setAttribute('aria-label', 'ゲームに戻る');
    $('orderInfo').textContent = match.orderInfo || '';
    $('resume').onclick = resume;
    $('resume').focus({ preventScroll: true });
    $('settings').onclick = () => {
      popup('設定', '', pause);
      preferencesPanel(panel, dismiss, (p) => {
        sounds.mute(!p.sound);
        match.setTracking(p.track);
      });
      $('audioOn').focus({ preventScroll: true });
    };
    $('readLog').onclick = () =>
      popup(
        '会話の記録',
        (logbook(match.log) || '<p>まだ会話はありません。</p>') +
          '<h3>この戦場の人物</h3>' +
          portraits(stage),
        pause,
      );
    $('helpPlay').onclick = () => how(pause);
    $('retry').onclick = () => confirmExit(true);
    $('back').onclick = () => confirmExit(false);
    $('battleList').onclick = () => confirmExit(false, true);
  };
  function confirmExit(retry, list = false) {
    popup(
      retry ? '最初からやり直す？' : list ? '戦場一覧に戻る？' : '歴史地図に戻る？',
      '<p>今の戦闘の進み具合は失われます。</p><div class="exitRow"><button class="return" id="cancelExit">キャンセル</button><button id="confirmExit">' +
        (retry ? 'やり直す' : list ? '戦場一覧に戻る' : '地図に戻る') +
        '</button></div>',
      pause,
    );
    $('cancelExit').onclick = dismiss;
    $('cancelExit').focus({ preventScroll: true });
    $('confirmExit').onclick = retry ? () => start(true) : () => leave(list);
  }
  showMenu();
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
  const after = `<a class="${won ? 'gold' : 'outline'}" href="${journal(s, 'after')}">地図でその後をたどる</a>`;
  const again = `<button id="retry" class="${won ? 'outline' : 'gold'}">再挑戦</button>`;
  popup(
    won ? '勝利' : '敗北',
    outcome({
      won,
      stage: s,
      line: won ? '敵の精鋭を退けた。' : '予告が金色に光ったら回避。体力が減ったら「命の雫」を使おう。',
      score: Math.round(game.score),
      record,
      rank: grades[game.flair.best] || '',
      stats: [
        ['撃破', game.kills],
        ['最大連撃', game.best],
        ['時間', Math.floor(game.time) + '秒'],
      ],
      actions: won ? after + again : again + after,
      more: `<p class="technique">見切り ${game.perfects}　反撃 ${game.counters}　体勢崩し ${game.breaks}　道具 ${game.used}</p>
        <p class="technique">連携 ${game.links}回　空中連携 ${game.aerials}回　副任務「${game.orders.title}」${game.orders.bonus ? '達成 ＋1,200' : '未達成'}</p>
        ${ending}<h3>史実の記録</h3><p>${chapter(s).aftermath}</p>
        <div class="stack"><a class="outline" href="./assets/game/atlas.html?battles=1">戦場一覧へ</a></div>`,
    }),
    () => location.replace(journal(s, 'after')),
  );
  playOutcome(panel);
  $('retry').onclick = () => start(true);
}
let playCounted = false;
function enterBattle() {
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

async function start(retry = false) {
  if (busy) return;
  busy = true;
  close();
  if (retry) sounds.unlock();
  sounds.pause(false);
  sounds.play('click');
  match?.dispose();
  match = null;
  $('play').hidden = false;
  $('loading').hidden = false;
  try {
    const { run } = await import('./engine.js');
    const showIntro = !retry;
    match = await run({
      index,
      lockOn: preferences.track,
      sounds,
      quality: preferences.quality,
      finish,
      showIntro,
      retry,
      onIntro: enterBattle,
    });
    $('loading').hidden = true;
    if (document.hidden) pause();
  } catch (error) {
    console.error(error);
    $('play').hidden = true;
    $('loading').hidden = true;
    popup(
      '3D画面を開けませんでした',
      '<p>WebGL 2を利用できるブラウザで開き直してください。読み込みが中断された場合は、再読み込みをお試しください。</p><div class="stack"><button class="gold" id="reload">再読み込み</button><a class="outline" href="' +
        journal(stages[index]) +
        '">歴史地図を開く</a></div>',
      leave,
    );
    $('reload').onclick = () => location.replace('?stage=' + requested + '&join=1');
  } finally {
    busy = false;
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
window.addEventListener('blur', () => {
  if (match && !modal.open) pause();
});
window.addEventListener('keydown', (e) => {
  if (e.repeat || document.querySelector('dialog[open]') || busy) return;
  if (match && e.code === 'Escape') {
    e.preventDefault();
    pause();
  }
});

// Reloading a battle URL leads back to the historical context, never an automatic replay.
const leader = query.get('leader');
history.replaceState(
  null,
  '',
  '?stage=' + requested + (leader ? '&leader=' + encodeURIComponent(leader) : ''),
);
const unlock = () => {
  sounds.unlock();
  window.removeEventListener('pointerdown', unlock, true);
  window.removeEventListener('keydown', unlock, true);
};
window.addEventListener('pointerdown', unlock, true);
window.addEventListener('keydown', unlock, true);
start();
