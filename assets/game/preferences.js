export function load(k) {
  try {
    return localStorage.getItem('echoes:' + k);
  } catch {
    return null;
  }
}
export function save(k, v) {
  try {
    localStorage.setItem('echoes:' + k, String(v));
  } catch {
    /* In-memory preferences still work. */
  }
}
const modes = { auto: '自動', high: '高画質', light: '軽量' };
export const preferences = {
  quality: Object.hasOwn(modes, load('quality')) ? load('quality') : 'auto',
  track: load('tracking') !== 'off',
  sound: load('mute') !== '1',
};
const $ = (id) => document.getElementById(id);
const paths = {
  settings: 'M4 5h6m4 0h6M4 12h2m4 0h10M4 19h10m4 0h2M10 3h4v4h-4zM6 10h4v4H6zM14 17h4v4h-4z',
  resume: 'M6 3l14 9L6 21z',
  map: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17',
  retry: 'M3 10a9 9 0 1 1 2 8M3 3v7h7',
  book: 'M12 6Q7 2 2 4v15q5-2 10 1 5-3 10-1V4q-5-2-10 2v14',
  game: 'M7 6h10q3 0 4 4l1 7q-1 5-6-1H8q-5 6-6 1l1-7q1-4 4-4zM5 11h5M7.5 8.5v5M15 12h.2m2-2h.2',
};
export const symbol = (name) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + paths[name] + '"/></svg>';
export function preferencesPanel(panel, back, apply) {
  const p = preferences;
  panel.innerHTML = `<h2 id="heading">設定</h2><div class="options">
 <label>サウンド<input type="checkbox" role="switch" id="audioOn" ${p.sound ? 'checked' : ''}><span></span></label>
 <label>ボスを自動で追う<input type="checkbox" role="switch" id="tracking" ${p.track ? 'checked' : ''}><span></span></label>
 <fieldset id="quality"><legend>画質 <small>次の出陣から反映</small></legend><div>${Object.entries(modes)
   .map(
     ([k, label]) =>
       `<label><input name="quality" value="${k}" type="radio" ${k === p.quality ? 'checked' : ''}><span>${label}</span></label>`,
   )
   .join('')}</div></fieldset>
 <button class="return" id="prefBack">‹　${apply ? 'メニュー' : 'タイトル'}に戻る</button></div>`;
  $('prefBack').onclick = back;
  panel.querySelector('.options').onchange = () => {
    p.quality = $('quality').querySelector(':checked').value;
    p.track = $('tracking').checked;
    p.sound = $('audioOn').checked;
    save('quality', p.quality);
    save('tracking', p.track ? 'on' : 'off');
    save('mute', Number(!p.sound));
    apply?.(p);
  };
}
