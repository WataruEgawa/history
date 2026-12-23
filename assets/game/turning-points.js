// The historical notes refer to the battle as a whole. When they appear,
// the immediate effects and the visual motifs all belong to the fictional route.
import { inherit, baseOf } from './variants.js';
export const points = {
  'jp-honnoji': {
    title: '史実　本能寺に火の手',
    history: '明智光秀が信長を襲い、本能寺の堂宇は焼け落ちた。',
    source: 'https://ja.kyoto.travel/tourism/single02.php?category_id=9&tourism_id=200',
    change: '残る灯籠の点灯が半分まで進む。',
    motif: 'embers',
    color: 0xff631b,
  },
  'gr-marathon': {
    title: '史実　プラタイア勢の加勢',
    history: 'プラタイアの兵がアテナイ勢に加わり、共に戦った。',
    source: 'https://www.worldhistory.org/marathon/',
    change: '仲間が全員、体力全快で戦列に戻る。',
    motif: 'pennants',
    color: 0x68baff,
  },
  'mx-fall': {
    title: '史実　水を絶たれた都',
    history: 'チャプルテペクから湖上の都へ水を引く水道が壊された。',
    source:
      'https://www.noticonquista.unam.mx/sites/default/files/2021-07/arriaga-el-asedio-final.pdf#page=3',
    change: '舟の荷を届けるたび仲間の体力が全快。',
    motif: 'spray',
    color: 0x38e9ce,
  },
  'tn-carthage': {
    title: '史実　ビュルサの丘へ',
    history: '歴史家アッピアノスは、多くの市民がビュルサに逃れたと記す。',
    source: 'https://www.livius.org/sources/content/appian/appians-histories?level=9.26',
    change: '残る港の灯をともせる範囲が広がる。',
    motif: 'embers',
    color: 0xffaa45,
  },
  'fr-alesia': {
    title: '史実　丘から見えた援軍',
    history: 'カエサルによると、包囲下のガリア人は援軍の姿を見て歓喜した。',
    source: 'https://www.livius.org/sources/content/caesar/caesar-on-the-siege-of-alesia?level=1.15',
    change: '残る結晶に半分までひびが入る。',
    motif: 'shards',
    color: 0xc29cff,
  },
  'gb-hastings': {
    title: '史実　公爵の声',
    history: 'ノルマンディー公ウィリアムは自ら健在を示し、味方を鼓舞したと伝わる。',
    source:
      'https://www.english-heritage.org.uk/siteassets/home/learn/teaching-resources/1066_rebrand_sequencing_a4_final.pdf#page=2',
    change: '織り布を運ぶ間、受ける被害が減る。',
    motif: 'pennants',
    color: 0xff8945,
  },
  'iq-mongols': {
    title: '史実　バグダード陥落',
    history: 'フレグの軍勢が都を占領し、略奪は一週間に及んだ。',
    source: 'https://www.iranicaonline.org/articles/hulagu-khan/',
    change: '結晶を砕くたびに固有技の待ち時間が消える。',
    motif: 'pages',
    color: 0xffcb72,
  },
  'jp-bunei': {
    title: '史実　博多湾への上陸',
    history: '元の軍は今津や百道などから上陸し、鳥飼や赤坂でも戦った。',
    source: 'https://bunkazai.city.fukuoka.lg.jp/publications/pdf/genkoborui.pdf#page=2',
    change: '浜の中継点ごとに２秒間、回避の待ち時間なし。',
    motif: 'spray',
    color: 0x52ceff,
  },
  'tr-istanbul': {
    title: '史実　金角湾の船影',
    history: 'オスマン軍の艦船が陸を越えて金角湾に入った。',
    source: 'https://www.worldhistory.org/article/1180/1453-the-fall-of-constantinople/',
    change: '石工の道具を運ぶ間、移動と連撃が速くなる。',
    motif: 'pennants',
    color: 0x74ffb4,
  },
  'in-panipat': {
    title: '史実　バーブルの勝利',
    history: 'パーニーパットでバーブルがデリーの君主イブラーヒームを破った。',
    source: 'https://asia.si.edu/research/essays/vi-from-peshawar-to-panipat/',
    change: '街道の灯をともすたび奥義ゲージが満ちる。',
    motif: 'embers',
    color: 0xff9748,
  },
  'pe-cajamarca': {
    title: '史実　捕らわれた皇帝',
    history: 'カハマルカでピサロの一行がインカ皇帝アタワルパを捕らえた。',
    source: 'https://www.worldhistory.org/Atahualpa/',
    change: '中継点ごとに３秒間、守り石の加護を得る。',
    motif: 'cords',
    color: 0x6fcafa,
  },
  'et-adwa': {
    title: '史実　独立を守った勝利',
    history: 'エチオピアがアドワでイタリア軍を破り、独立を守った。',
    source: 'https://academic.oup.com/edited-volume/61663/chapter-abstract/553418940',
    change: '水場の結晶を砕くたびに体力が２４回復。',
    motif: 'spray',
    color: 0x67ffa6,
  },
};
inherit(points, 'points');

const { max, min, sin, cos, PI } = Math;

function regroup(game) {
  for (const a of game.allies) {
    // Let ally() choose the respawn position and clear the previous action.
    if (a.hp) a.hp = a.maxHp;
    else a.revive = 0;
  }
}

// The waypoint is the trigger, so waiting for a dispatch never stalls combat.
function arrive(game, first) {
  const state = game.turning;
  state.step = game.mission.at;
  state.age = 0;
  state.x = game.hero.x;
  state.z = game.hero.z;
  const next = game.phase ? [] : game.runes;
  state.targets = next.map(({ x, z }) => ({ x, z }));
  switch (baseOf(game.stage.id)) {
    case 'jp-honnoji':
    case 'fr-alesia':
      if (first) for (const r of next) r.charge = max(0.5, r.charge);
      break;
    case 'gr-marathon':
      if (first) regroup(game);
      break;
    case 'mx-fall':
      if (state.step % 2 === 0) regroup(game);
      break;
    case 'tn-carthage':
      if (first) for (const r of next) r.r += 1.15;
      break;
    case 'iq-mongols':
      game.skillCool = 0;
      break;
    case 'in-panipat':
      if (game.power < 100) {
        game.power = 100;
        game.fx('charge', game.hero);
      }
      break;
    case 'pe-cajamarca':
      game.ward = max(game.ward, 3);
      break;
    case 'et-adwa':
      game.hero.hp = min(game.hero.maxHp, game.hero.hp + 24);
      break;
  }
}

export function updateTurningPoint(game, dt) {
  const m = game.mission;
  if (!m.started || !m.at || !game.hero.hp || game.finishTime || game.result) return;
  const id = game.stage.id;
  const first = !game.turning;
  if (first) {
    if (game.phase || !points[id]) return;
    game.turning = {};
  }
  const state = game.turning;
  // Process the last delivery even if the next phase began on the same tick.
  if (state.step !== m.at) arrive(game, first);
  else state.age += dt;
  if (first) {
    const { title, source, history, change } = points[id];
    game.fx('turning', game.hero, { title, source, history, change });
  }
  const kind = baseOf(id);
  if (kind === 'jp-bunei' && state.age < 2) game.cool = 0;
  if (!game.phase && !m.finished && m.at % 2) {
    // Carry buffs only supplement the existing timers. Never cut an item short.
    if (kind === 'gb-hastings') game.ward = max(game.ward, 2 * dt);
    if (kind === 'tr-istanbul') game.haste = max(game.haste, 2 * dt);
  }
}

// Pack the guide, airborne fragments and fluttering leaves into one draw.
// Each stroke is a triangle strip defined by pairs of points across its width.
const clamp = (n) => max(0, min(1, n));
const TAU = 2 * PI;
const thread = 0,
  spark = 1,
  page = 2,
  pennant = 3,
  knot = 4;

function strokes(T, scene, color, capacity) {
  const geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(capacity * 6), 3);
  const paint = new T.BufferAttribute(new Float32Array(capacity * 8), 4);
  const indices = new T.BufferAttribute(new Uint16Array(capacity * 6), 1);
  geometry.setAttribute('position', positions.setUsage(T.DynamicDrawUsage));
  geometry.setAttribute('paint', paint.setUsage(T.DynamicDrawUsage));
  geometry.setIndex(indices.setUsage(T.DynamicDrawUsage));
  const material = new T.ShaderMaterial({
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    toneMapped: false,
    uniforms: { dye: { value: new T.Color(color) } },
    vertexShader: `
      attribute vec4 paint;
      varying vec4 brush;
      void main() {
        brush=paint;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec4 brush;
      uniform vec3 dye;
      void main() {
        float u=brush.x,v=abs(brush.y),opacity=brush.z,kind=brush.w;
        vec3 tint=dye;
        if(kind<1.5 || kind>3.5) {
          float edge=1.-smoothstep(.0,1.,v);
          float core=1.-smoothstep(.04,.18,v);
          float ends=smoothstep(.0,.18,min(u,1.-u));
          if(kind>.5 && kind<1.5) ends*=1.-u*.7;
          if(kind>3.5) core+=.8*smoothstep(.75,1.,cos(u*32.))*edge;
          tint+=core*vec3(.93,.84,.68);
          opacity*=ends*(edge*.58+core*.65);
        }else if(kind<2.5) {
          float lines=smoothstep(.42,.67,sin(55.*u))*step(v,.73)*step(.14,u)*step(u,.84);
          tint=vec3(.99,.78,.49)*(.77+.23*sin(u*7.))*(1.-.74*lines);
        }else {
          float hem=smoothstep(.68,.8,v)*(1.-smoothstep(.84,.95,v));
          tint=mix(dye,vec3(1.,.63,.28),hem)*(.75+.23*sin(u*13.));
          opacity*=smoothstep(.0,.045,1.-u-.23*(1.-v));
        }
        gl_FragColor=vec4(tint,1.);
        #include <colorspace_fragment>
        float solid=kind>1.5 && kind<3.5 ? opacity : 0.;
        gl_FragColor=vec4(gl_FragColor.rgb*opacity,solid);
      }`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = 'Chronicle · turning point';
  mesh.visible = mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  scene.add(mesh);
  let vertices = 0,
    count = 0;
  function pair(x, y, z, dx, dy, dz, t, alpha, style) {
    const n = vertices;
    positions.setXYZ(n, x - dx, y - dy, z - dz);
    positions.setXYZ(n + 1, x + dx, y + dy, z + dz);
    paint.setXYZW(n, t, -1, alpha, style);
    paint.setXYZW(n + 1, t, 1, alpha, style);
    if (t > 0) {
      indices.array[count++] = n - 2;
      indices.array[count++] = n - 1;
      indices.array[count++] = n;
      indices.array[count++] = n;
      indices.array[count++] = n - 1;
      indices.array[count++] = n + 1;
    }
    vertices += 2;
  }
  function flush() {
    mesh.visible = count > 0;
    geometry.setDrawRange(0, count);
    if (count) {
      for (const attribute of [positions, paint, indices]) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, attribute === indices ? count : vertices * attribute.itemSize);
        attribute.needsUpdate = true;
      }
    }
    vertices = count = 0;
  }
  return { pair, flush };
}

export function makeTurningPoints(T, scene, stage, lightMode = false) {
  const { motif, color } = points[stage.id];
  const reduced = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const spray = motif === 'spray';
  const cloth = motif === 'pennants' || motif === 'pages';
  const lines = reduced ? 1 : lightMode ? 2 : 3;
  const pieces = reduced ? 0 : lightMode ? 22 : 46;
  const segments = lightMode ? 18 : 28;
  const folds = cloth ? 7 : 2;
  // Three possible destinations, three opening curves, one strip per fragment.
  const capacity = (3 * lines + 3) * (segments + 1) + (folds + 1) * pieces;
  const { pair, flush } = strokes(T, scene, color, capacity);

  function guide(state, target, age, opacity) {
    const dx = target.x - state.x,
      dz = target.z - state.z;
    const length = max(1, Math.hypot(dx, dz));
    const nx = dz / length,
      nz = -dx / length;
    for (let i = 0; i < lines; i++) {
      const front = reduced ? 1 : clamp(age * 1.07 - 0.15 * i);
      const trail = reduced ? 0 : clamp((age - 0.84 - 0.15 * i) * 0.72);
      if (front <= trail) continue;
      for (let j = 0; j <= segments; j++) {
        const t = j / segments;
        const k = trail + (front - trail) * t;
        const envelope = sin(k * PI);
        const phase = TAU * (k - 0.32 * age + i / lines);
        const sway = reduced ? 0 : envelope * (0.93 * sin(phase) + 0.2);
        const y = reduced ? 0.18 : 0.22 + envelope * (0.74 + 0.47 * cos(phase));
        const width = (i === 0 ? 0.185 : 0.11) * (0.61 + 0.39 * t);
        const pulse = reduced ? 0 : max(0, 1 - Math.abs(0.78 - t) * 6);
        pair(
          state.x + dx * k + nx * sway,
          y,
          state.z + dz * k + nz * sway,
          nx * width,
          width * 0.86,
          nz * width,
          t,
          opacity * (0.55 + pulse * 0.52),
          motif === 'cords' ? knot : thread,
        );
      }
    }
  }

  function flourish(state, age, opacity) {
    const extent = clamp(age * 1.55);
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j <= segments; j++) {
        const t = j / segments;
        const a = TAU * (i / 3 + extent * 0.47 + t * 0.34);
        const r = 0.46 + extent * (1.04 + 0.9 * t);
        const y = 0.08 + t * t * (spray ? 0.2 : 1.25) * extent;
        const width = 0.15 * (1 - 0.4 * t);
        pair(
          state.x + r * cos(a),
          y,
          state.z + r * sin(a),
          width * cos(a),
          width * 0.72,
          width * sin(a),
          t,
          opacity * (1 - extent * extent),
          thread,
        );
      }
    }
  }

  function scatter(state, age, opacity) {
    for (let i = 0; i < pieces; i++) {
      const a = i * 2.39996;
      const seed = (i * 0.8137) % 1,
        b = (i * 0.3279) % 1;
      const sheet = cloth && i % 4 === 0;
      const floating = sheet || motif === 'embers';
      const duration = (floating ? 2.1 : 1.05) * (0.64 + 0.55 * seed);
      const u = (age - b * 0.43) / duration;
      if (u <= 0 || u >= 1) continue;
      const style = sheet ? (motif === 'pages' ? page : pennant) : spark;
      const alpha = opacity * clamp(u * 7) * clamp((1 - u) * 3.1);
      const spin = a + (floating ? 2.3 : 0.45) * u;
      const r = 0.6 + (1 - (1 - u) ** 2) * (1.15 + 2.4 * b);
      const x = state.x + cos(spin) * r;
      const z = state.z + sin(spin) * r;
      const h = (spray ? 1.03 : 1.92) * (0.4 + seed);
      const y = 0.09 + h * (floating ? 1.42 * u : 4 * u * (1 - u));
      const w = (sheet ? 0.13 : motif === 'shards' ? 0.086 : 0.047) * (0.6 + seed * 0.58);
      const size = sheet ? (style === page ? 0.34 : 0.72) : (spray ? 0.38 : 0.23) * (0.51 + b);
      const pitch = sheet ? 4 * u + a : floating ? sin(spin * 2) : 1.26 * (1 - 2 * u);
      for (let j = 0; j <= folds; j++) {
        const t = j / folds;
        const turn = sheet ? spin + TAU * u + t : spin;
        const dx = (t - 0.5) * size;
        const lift = sheet ? 0.041 * sin(t * 6.1 - age * 11 + a) : 0;
        pair(
          x + dx * cos(pitch) * cos(spin),
          y + dx * sin(pitch) + lift,
          z + dx * cos(pitch) * sin(spin),
          -w * sin(turn),
          w * 0.55 * sin(turn * 2),
          w * cos(turn),
          t,
          alpha,
          style,
        );
      }
    }
  }

  function update(game) {
    const state = game?.turning;
    if (state && game.phase < 2 && !game.result) {
      const age = state.age * (state.step === 1 ? 1 : 1.6);
      if (age < 2.7) {
        const opacity = clamp(age * 10) * clamp((2.7 - age) * 1.5);
        for (const target of state.targets) guide(state, target, age, opacity);
        if (!reduced) {
          if (age < 0.65) flourish(state, age, opacity);
          scatter(state, age, opacity);
        }
      }
    }
    // The fixed-step clock also drives the illustration through pause and hit-stop.
    flush();
  }
  return { update };
}
