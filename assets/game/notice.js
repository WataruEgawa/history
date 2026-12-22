// Shared by the game and atlas. Drafts stay on this page until the reader
// chooses to copy or share them; no contact details or report API required.
const note = document.createElement('dialog');
note.id = 'editorial';
note.setAttribute('aria-labelledby', 'editorial-title');
const css = document.createElement('style');
css.textContent = `
  #editorial{width:min(565px,93vw);max-height:86dvh;overflow:auto;padding:24px clamp(18px,4vw,34px);color:#ede6d7;background:#111922;border:1px solid #a58b62;border-radius:4px;text-align:left;line-height:1.8;font-size:14px;overscroll-behavior:contain}
  #editorial h2,#editorial h3{font-family:serif;color:#ffd593;margin:0}
  #editorial h3{font-size:17px;margin-top:1em}
  #editorial p{margin:.25em 0}
  #editorial button{border:1px solid #b89e74;border-radius:2px;min-height:42px;padding:7px 13px;background:#1d2936;color:#ffdda4;cursor:pointer;min-width:62px;font-size:14px}
  #editorial header{position:static;display:flex;align-items:center;justify-content:space-between;gap:10px;background:none;color:inherit;border:0;padding:0;box-shadow:none}
  #editorial textarea{background:#07121d;color:white;width:100%;font-size:16px;min-height:148px;margin:10px 0;line-height:1.5;padding:9px;border:1px solid #7b715f;box-sizing:border-box;user-select:text}
  #editorial details {margin-top:18px;border-top:1px solid #7c6444;padding-top:12px}
  #editorial summary{font-weight:bold;cursor:pointer;color:#ffdda4;padding:6px 0}
  #editorial [role=status]{font-size:13px}
`;
document.head.append(css);
note.innerHTML = `<header><h2 id="editorial-title">史実と創作</h2><button type="button">閉じる</button></header>
<h3>この物語で戦う相手</h3>
<p>本作は戦争や征服、住民の被害に触れます。通常戦には史実に登場する軍の兵士が出てきます。それぞれの戦場を一人の人物の視点から描き、特定の民族、宗教、国の人々全体を敵として扱う意図はありません。最後に現れるボスは人々の記憶から生まれた架空の存在です。ゲームの勝敗や得点は史実の結末や人命の価値とは無関係です。</p>
<h3>史料を読むときに</h3>
<p>戦いの呼び名、原因や評価は、時代や立場、参照する史料で異なります。地図では現在の地名・国境を位置の目安に使い、年や地点には概算を含めています。各出来事の資料もあわせてご覧ください。</p>
<h3>演出について</h3>
<p>主人公は当時の人々を参考にした架空の人物です。軍の名称には史実の呼称や略称を使っています。個々の兵士の姿や台詞、任務、ボス、特殊な力は創作です。部隊の人数や隊列は遊びやすさに合わせています。背景や挿絵には生成画像を使用し、服装・街並み・戦場の広さなどを脚色しています。</p>
<details><summary>誤りや別の見方を伝える</summary>
<p>該当箇所と出典を添えたメモを作り、作品の紹介元や制作者への連絡にお使いください。この画面では自動送信も保存も行いません。</p>
<textarea aria-label="指摘と参考資料"></textarea>
<button id="copyNote">メモをコピー</button> <button id="shareNote">共有する</button><p role="status"></p></details>`;
document.body.append(note);
const field = note.querySelector('textarea'),
  status = note.querySelector('[role=status]');
note.querySelector('button').onclick = () => note.close();
document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-history-note]')) return;
  const stage =
    document.querySelector('#place')?.textContent || document.querySelector('.reading h2')?.textContent || '';
  const url = new URL(location.href);
  if (document.getElementById('title'))
    url.search = '?stage=' + document.querySelector('#title').dataset.stage;
  field.value = ['時空戦記　' + stage, url.href, '該当箇所：', '修正案・別の見方：', '参考資料：'].join('\n');
  status.textContent = '';
  note.querySelector('details').open = false;
  note.showModal();
});
note.querySelector('#copyNote').onclick = async () => {
  try {
    await navigator.clipboard.writeText(field.value);
    status.textContent = 'メモをコピーしました。';
  } catch {
    field.focus();
    field.select();
    status.textContent = '選択した内容をコピーしてください。';
  }
};
const share = note.querySelector('#shareNote');
share.hidden = !navigator.share;
share.onclick = async () => {
  try {
    await navigator.share({ title: '時空戦記への意見', text: field.value });
  } catch (e) {
    if (e.name !== 'AbortError') status.textContent = '共有できませんでした。メモをコピーしてください。';
  }
};
