// The full-screen ending shared by every mode. It lives inside the ordinary
// dialog, so focus, Escape and reduced motion keep working as they do elsewhere.
export function outcome({ won, stage, line, score, record, stats = [], rank = '', actions, more = '' }) {
  const scene = new URL('./' + (stage.scene || stage.biome) + '.webp', import.meta.url).href;
  const year = (stage.era === 'BC' || stage.year < 0 ? '紀元前' : '') + Math.abs(stage.year) + '年';
  const motes = Array.from(
    { length: 22 },
    (_, i) =>
      `<i style="left:${(i * 37) % 100}%;animation-delay:-${((i * 1.37) % 7).toFixed(2)}s;animation-duration:${4.5 + ((i * 7) % 5)}s"></i>`,
  ).join('');
  return `<div class="outcome ${won ? 'won' : 'lost'}" style="--scene:url('${scene}')">
    <div class="outcome-stage">
      <div class="outcome-rays" aria-hidden="true"></div>
      <div class="outcome-motes" aria-hidden="true">${motes}</div>
      <small>${year}　${stage.title}</small>
      <div class="outcome-mark"><strong>${won ? '勝利' : '敗北'}</strong></div>
      <div class="result" lang="en">${won ? 'VICTORY' : 'DEFEAT'}</div>
      <p>${line}</p>
    </div>
    <div class="outcome-sheet">
      <div class="outcome-score">
        <div><small>${won ? '得点' : '今回の得点'}</small><b data-score="${score}">${score.toLocaleString()}</b></div>
        ${rank ? `<div class="outcome-rank"><small>最高評価</small><b>${rank}</b></div>` : ''}
        ${record ? '<em>新記録</em>' : ''}
      </div>
      ${stats.length ? `<div class="stats">${stats.map(([k, v]) => `<span>${k}<b>${v}</b></span>`).join('')}</div>` : ''}
      ${more}
    </div>
    <div class="outcome-actions">${actions}</div>
  </div>`;
}
export function playOutcome(root) {
  const field = root.querySelector('[data-score]');
  const total = Number(field?.dataset.score);
  if (!field || !total || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const start = performance.now() + 750;
  const tick = (now) => {
    if (!field.isConnected) return;
    const t = Math.min(1, Math.max(0, (now - start) / 900));
    field.textContent = Math.round(total * (1 - (1 - t) ** 3)).toLocaleString();
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
