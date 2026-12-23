import { inherit, baseOf } from './variants.js';
import { chapterOrders } from './chapter-orders.js';
import { portraits } from './portraits.js';
import { cast } from './cast.js';
import { commanderPairs } from './commanders.js';

// Portraits are stills. Only fictional avatars move on the field.
// Pair members can be rulers, warriors, participants or leaders away from the scene.
const outsiders = {
  'gr-marathon': {
    name: 'ダティス',
    bio: 'ペルシア王ダレイオス1世の命を受け、アルタプレネスとともにエーゲ海を渡った。マラトンではアテナイとプラタイアの連合軍と対峙した。',
    role: 'ペルシア遠征軍の指揮官',
    face: 'datis',
    source: 'https://www.livius.org/articles/person/datis',
  },
  'jp-bunei': {
    name: 'フビライ',
    bio: 'モンゴル帝国の第5代皇帝で、国号を元とした。日本に使節を送り、やがて遠征軍を派遣した。本人は博多湾に来ていない。',
    role: '元の皇帝・現地に不在',
    face: 'khubilai',
    source: 'https://museum.city.fukuoka.jp/sp/exhibition/588/',
  },
  'et-adwa': {
    name: 'オレステ・バラティエリ',
    bio: 'エチオピアへ進軍したイタリア軍を指揮した。アドワではメネリク2世らが率いたエチオピア側の軍に敗れた。',
    role: 'イタリア軍の司令官',
    face: 'baratieri',
    source: 'https://academic.oup.com/edited-volume/61663/chapter-abstract/553418940',
  },
};
const sides = {
  'jp-honnoji': [0, 2, '天下布武', 'spirit', '夜明けの急襲'],
  'gr-marathon': [0, null, '疾走', 'speed', '王の遠征'],
  'mx-fall': [0, 1, '湖上の盾', 'guard', '水路封鎖'],
  'tn-carthage': [1, 0, '不屈の港', 'restore', '城壁突破'],
  'fr-alesia': [0, 1, 'ガリアの結束', 'spirit', '二重包囲'],
  'gb-hastings': [0, 1, '王の旗', 'guard', '丘への突進'],
  'iq-mongols': [1, 0, '知恵の継承', 'restore', '城門の圧迫'],
  'jp-bunei': [0, null, '一番駆け', 'speed', '異国の船団'],
  'tr-istanbul': [1, 0, '最後の城壁', 'guard', '海路転換'],
  'in-panipat': [1, 0, '王朝の威信', 'spirit', '草原の風'],
  'pe-cajamarca': [0, 1, '太陽の道', 'speed', '広場の伏兵'],
  'et-adwa': [0, null, '泉の守り', 'restore', '峠の進撃'],
};
inherit(sides, 'sides');
export function requestedLeader(stage) {
  const explicit = new URLSearchParams(globalThis.location?.search).get('leader');
  if (explicit) return explicit;
  try {
    return sessionStorage.getItem('echoes:leader:' + stage.id);
  } catch {
    return null;
  }
}
const companions = {
  'jp-honnoji': ['森蘭丸', '近習の誓い', 'guard'],
  'gr-marathon': ['カリマコス', '右翼の旗', 'spirit'],
  'jp-bunei': ['菊池武房', '赤坂の風', 'speed'],
  'et-adwa': ['メネリク2世', '高地の結束', 'spirit'],
};
const effects = {
  spirit: '奥義ゲージ＋50',
  guard: '防御を8秒強化',
  speed: '加速10秒と固有技の再使用',
  restore: '体力＋36と回復薬＋1',
};
export function leaders(stage) {
  if (stage.mode) {
    const { ally, enemy, context, source } = commanderPairs[stage.id];
    const figure = (name) => ({
      name,
      face: './assets/game/leaders/' + portraits[name] + '.webp',
      bio: context,
      role: '歴史上の人物',
      source,
      label: '両陣営の記録',
    });
    const { order, power, threat, rhythm } = chapterOrders(stage);
    return { ally: { ...figure(ally), order, power }, enemy: figure(enemy), context, source, threat, rhythm };
  }
  const members = cast(stage);
  const [a, b, order, power, threat] = sides[stage.id];
  const other = outsiders[stage.id];
  const enemy = other
    ? { ...other, label: '人物と戦いの背景', face: './assets/game/faces/' + other.face + '.webp' }
    : members[b];
  const ally = { ...members[a], order, power };
  return { ally, enemy, source: enemy.source, threat, context: ally.role + 'と' + enemy.role };
}
export function historicalCast(stage) {
  const { ally, enemy } = leaders(stage);
  if (stage.mode) return [ally, enemy];
  const people = cast(stage);
  return outsiders[stage.id] ? [...people, enemy] : people;
}
const guests = {
  源義経: ['八艘飛び', 'speed'],
  曹操: ['魏武の旗', 'spirit'],
  周瑜: ['江東の風', 'speed'],
  クレオパトラ7世: ['ナイルの恵み', 'restore'],
  レオニダス1世: ['峠の盾', 'guard'],
  アレクサンドロス大王: ['東征', 'speed'],
  ハンニバル: ['雪嶺越え', 'restore'],
  'ウィリアム・ウォレス': ['自由の声', 'spirit'],
  李舜臣: ['不滅の水軍', 'guard'],
  エリザベス1世: ['海の女王', 'spirit'],
  榎本武揚: ['北の星', 'guard'],
  'ホレーショ・ネルソン': ['風上へ', 'speed'],
};
export function choices(stage, stages) {
  const opts = [];
  for (const s of [stage, ...stages.filter((o) => o.id !== stage.id)]) {
    const main = leaders(s).ally;
    opts.push({ ...main, guest: stage.id !== s.id });
    if (companions[s.id]) {
      const [, order, power] = companions[s.id];
      opts.push({ ...cast(s)[1], order, power, guest: stage.id !== s.id });
    }
  }
  const { enemy } = leaders(stage);
  for (const [name, [order, power]] of Object.entries(guests)) {
    if (enemy.name === name || opts.some((p) => p.name === name)) continue;
    opts.push({
      name,
      order,
      power,
      guest: true,
      face: './assets/game/leaders/' + portraits[name] + '.webp',
    });
  }
  return opts;
}
export function effect(p, s) {
  if (!s.mode) return effects[p.power];
  return {
    guard: '中盤から6秒間、時間の流れが半減',
    speed: '序盤の6秒間、時間の流れが半減',
    spirit: '中盤の得点＋15％',
    restore: '体力半分以下で8秒間、時間の流れが半減',
  }[p.power];
}
export function choose(stage, stages, name) {
  const options = choices(stage, stages);
  return options.find((o) => o.name === name) || options[0];
}
// A once-only field order at the transition to each new phase.
export function rally(game, p) {
  if (p.power === 'spirit') game.power = Math.min(100, game.power + 50);
  if (p.power === 'guard') game.ward = Math.max(game.ward, 8);
  if (p.power === 'speed') {
    game.haste = Math.max(game.haste, 10);
    game.skillCool = 0;
  }
  if (p.power === 'restore') {
    game.hero.hp = Math.min(game.hero.maxHp, game.hero.hp + 36);
    game.bag.mend = Math.min(3, game.bag.mend + 1);
  }
}
// Rival orders change the cadence of the last encounter. The final guard
// represents a unit. Its defeat never implies the death of the named ruler.
export function pressure(game) {
  const boss = game.boss;
  if (!boss || boss.hp <= 0) return;
  const response = {
    'jp-honnoji': 'shield',
    'gr-marathon': 'recover',
    'mx-fall': 'regroup',
    'fr-alesia': 'shield',
    'gb-hastings': 'regroup',
    'tn-carthage': 'recover',
    'iq-mongols': 'regroup',
    'jp-bunei': 'recover',
    'tr-istanbul': 'shield',
    'in-panipat': 'regroup',
    'pe-cajamarca': 'shield',
    'et-adwa': 'recover',
  }[baseOf(game.stage.id)];
  if (response === 'shield') {
    boss.wardUntil = game.time + 5;
    return '精鋭の防御が5秒上昇';
  }
  if (response === 'regroup') {
    boss.stagger = 0;
    boss.wardUntil = game.time + 2.5;
    return '精鋭が体勢を立て直し防御を強化';
  }
  boss.hp = Math.min(boss.maxHp, boss.hp + Math.round(boss.maxHp * 0.09));
  return '精鋭の体力が9％回復';
}
export function campaignOrder(p, rhythm = { at: [0.7], duration: 5, speed: 1.18 }) {
  let seconds = 0,
    fired = false,
    mid = false,
    bonus = 0,
    challenge = 0,
    wave = 0;
  return {
    intervene() {
      challenge = 0;
      seconds += 4;
    },
    advance(dt) {
      const speed = seconds > 0 ? 0.5 : challenge > 0 ? rhythm.speed : 1;
      if (seconds > 0) seconds -= dt;
      else if (challenge > 0) challenge -= dt;
      return Math.min(0.05, dt * speed);
    },
    apply(view) {
      const progress = view.progress / Math.max(1, view.goal);
      if (!mid && progress >= 0.5) mid = true;
      if (wave < rhythm.at.length && progress >= rhythm.at[wave] && !view.result) {
        wave++;
        challenge = rhythm.duration;
      }
      const when = { speed: true, guard: mid, spirit: mid, restore: view.health <= 0.5 };
      if (!fired && when[p.power] && !view.result) {
        fired = true;
        if (p.power === 'spirit') bonus = Math.round(view.score * 0.15);
        else seconds += p.power === 'restore' ? 8 : 6;
        return p.name + '　' + p.order;
      }
      return '';
    },
    get bonus() {
      return bonus;
    },
    get slowed() {
      return seconds > 0;
    },
    get pressure() {
      return challenge > 0 && seconds <= 0;
    },
  };
}
