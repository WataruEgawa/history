// These game effects belong to the player and the crowd, not a historical
// reenactment. The order of the two reports matches the cast list.
import { inherit } from './variants.js';
const changes = {
  'jp-honnoji': ['ward', 'resolve'],
  'gr-marathon': ['haste', 'restore'],
  'mx-fall': ['restore', 'march'],
  'tn-carthage': ['march', 'resolve'],
  'fr-alesia': ['resolve', 'march'],
  'gb-hastings': ['ward', 'march'],
  'iq-mongols': ['march', 'haste'],
  'jp-bunei': ['haste', 'resolve'],
  'tr-istanbul': ['march', 'ward'],
  'in-panipat': ['march', 'haste'],
  'pe-cajamarca': ['haste', 'march'],
  'et-adwa': ['restore', 'resolve'],
};
inherit(changes, 'changes');
export const effects = {
  ward: '守り石で被害軽減',
  haste: '風の羽で加速',
  restore: '味方全員の体力回復',
  resolve: '奥義ゲージ上昇',
  march: '敵の増援が到着',
};
export function report(game, person) {
  const change = changes[game.stage.id][person];
  const p = game.hero;
  switch (change) {
    case 'ward':
    case 'haste':
      game[change] = Math.max(game[change], 5);
      game.fx(change, p, { report: true });
      break;
    case 'restore':
      for (const a of [p, ...game.allies]) if (a.hp) a.hp = Math.min(a.maxHp, a.hp + 35);
      game.fx('mend', p, { report: true });
      break;
    case 'resolve':
      game.power = Math.min(100, game.power + 40);
      if (game.power === 100) game.fx('charge', p);
      break;
    case 'march':
      for (let i = 0; i < 3 && game.foes.length < 16; i++) game.spawn();
      game.rally = 3;
      break;
  }
  game.fx('report', p, { person, effect: effects[change] });
}
