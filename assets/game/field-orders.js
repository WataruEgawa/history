import { inherit } from './variants.js';
import { margin as boundaryMargin } from './grounds-floor.js';
import { range } from './navigation.js';

// These requests are fiction, independent of the historical dispatches and
// of the objectives that advance the chapter. No timers run in menus.
const requests = {
  'jp-honnoji': [
    'rescue',
    '裏門の避難',
    '煙で道が見えない。取り残された人を裏門へ！',
    'みんな門を抜けた。最後の一人まで。',
  ],
  'gr-marathon': [
    'carry',
    '丘への早便',
    '浜から丘へ、仲間の無事を知らせてくれ！',
    '返事が来たぞ。丘の上でも声が上がった。',
  ],
  'mx-fall': [
    'signal',
    '水路の合図',
    '岸を見失った舟がいる。光で岸辺を知らせて！',
    '水面に光が映った。舟がこっちに向かってる！',
  ],
  'tn-carthage': [
    'carry',
    '港の忘れ物',
    '港で拾った家族の印だ。持ち主へ届けてくれ。',
    '印を握りしめて、家族を見つけたそうだ。',
  ],
  'fr-alesia': [
    'signal',
    '丘の呼び声',
    '霧で仲間が散り散りだ。丘から合図を！',
    '遠くからも返事が来た。もう迷わない。',
  ],
  'gb-hastings': [
    'rescue',
    '織り手の救援',
    '織り手の足が止まった。丘を下りるのを手伝って！',
    'あの布を持って、麓まで歩けたよ。',
  ],
  'iq-mongols': [
    'carry',
    '書庫の一葉',
    '散らばった頁を拾って、書庫へ届けてくれ。',
    '抜けていた一頁だ。これで続きを読める。',
  ],
  'jp-bunei': [
    'rescue',
    '浜の救援',
    '浜に流れ着いた仲間がいる。引き上げるのを手伝って！',
    'みんな息をしてる。火のそばに運んだよ。',
  ],
  'tr-istanbul': [
    'signal',
    '霧の中の灯',
    '門の向こうに仲間がいる。目印の光を頼む！',
    '向こうから光が返った。声も聞こえる！',
  ],
  'in-panipat': [
    'rescue',
    '街道の旅人',
    '道を外れた旅人がいる。街道まで案内してくれ。',
    '街道の一行と落ち合えた。もう大丈夫だ。',
  ],
  'pe-cajamarca': [
    'signal',
    '峠の道標',
    '峠で次の走者が待ってる。光で道を教えて！',
    '走者が峠へ向かった。無事に引き継げそうだ。',
  ],
  'et-adwa': [
    'carry',
    '谷の水運び',
    '水を待つ仲間がいる。谷の向こうまで届けてくれ！',
    '水が行き渡ったよ。みんなの歌が聞こえるかい？',
  ],
};
inherit(requests, 'requests');
export const rewards = {
  rescue: '味方全員の体力を40回復',
  carry: '奥義ゲージ＋50',
  signal: '守り石と加速を8秒付与',
};
function locations(g) {
  // Choose two open, separated landing spots outside the main route.
  const spots = [];
  for (let z = -13; z <= 13; z++)
    for (let x = -13; x <= 13; x++) {
      const p = { x, z };
      if (boundaryMargin(x, z, g.obstacles.boundary) < 1.8 || Math.hypot(x, z) < 7.5) continue;
      if (g.obstacles.some((o) => range(o, p) < o.r + 1.9)) continue;
      const margin = Math.min(...g.mission.path.map(([x, z]) => range(p, { x, z })));
      if (margin > 4) spots.push({ ...p, margin });
    }
  const best = (weight) => spots.reduce((a, b) => (weight(a) > weight(b) ? a : b));
  const first = best((p) => Math.min(7, p.margin) - Math.abs(range(g.hero, p) - 11) * 0.62);
  const last = best((p) => Math.min(7, p.margin) - Math.abs(range(first, p) - 17) * 0.72);
  return [first, last];
}
export function createOrders(g) {
  const [type, title, request, reply] = requests[g.stage.id];
  return {
    type,
    title,
    request,
    reply,
    sites: locations(g),
    state: 'waiting',
    step: 0,
    charge: 0,
    bonus: 0,
    log: [],
  };
}
export function orderHint(g) {
  const o = g.orders;
  if (o.state !== 'active') return '';
  if (o.type === 'carry') return o.step ? '緑の旗へ届ける' : '緑の旗で受け取る';
  if (o.type === 'rescue') {
    if (!o.charge) return '緑の旗のそばで待つ';
    return (range(g.hero, o.target) > 2.35 ? '緑の旗に戻る ' : '救援中 ') + Math.floor(100 * o.charge) + '%';
  }
  return '緑の旗で「' + g.skill.name + '」';
}
function messenger(g, done) {
  const o = g.orders,
    text = done ? o.reply : o.request;
  o.log.push(text);
  g.fx('courier', g.hero, { title: o.title, text, done, effect: done ? rewards[o.type] : orderHint(g) });
}
export function tickOrders(g, dt) {
  const o = g.orders;
  if (o.state === 'complete' || o.state === 'missed') return;
  if (g.phase >= 2) {
    o.state = 'missed';
    o.target = null;
    return;
  }
  if (o.state === 'waiting') {
    if (g.time < 5.8) return;
    o.state = 'active';
    o.target = o.sites[0];
    messenger(g, false);
    return;
  }
  const inside = range(g.hero, o.target) <= 2.35;
  // A travelling skill can carry the player out of the circle before
  // impact. Remember a valid start, but never reward a cancelled cast.
  if (o.type === 'signal') {
    if (!g.hero.skill) o.startedHere = false;
    if (g.hero.skill === 1) o.startedHere = inside;
  }
  if (!inside && !o.startedHere) return;
  if (o.type === 'rescue') {
    o.charge += dt / 1.6;
    if (o.charge < 1) return;
    for (const a of [g.hero, ...g.allies]) {
      if (a.hp) a.hp = Math.min(a.maxHp, a.hp + 40);
      else a.revive = 0;
    }
  } else if (o.type === 'carry') {
    if (o.step === 0) {
      o.target = o.sites[++o.step];
      g.fx('parcel', g.hero);
      return;
    }
    g.power = Math.min(100, g.power + 50);
  } else {
    // Wait for the active part of the art, not its cancellable startup.
    if (!g.hero.skill || (g.pending?.skill && !g.pending.repeat)) return;
    g.ward = Math.max(g.ward, 8);
    g.haste = Math.max(g.haste, 8);
  }
  o.target = null;
  o.state = 'complete';
  o.bonus = 1200;
  messenger(g, true);
}
