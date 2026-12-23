import { signals } from './naval-effects.js';
import { coast } from './naval-coast.js';
import { voyage, lane, armament } from './naval-voyage.js';
import { sea } from './naval-sea.js';
import { vessels } from './naval-vessels.js';

export function controls(stage) {
  const arms = armament(stage);
  const job = {
    gates: '旗の立つ水路を通る。',
    rescue: '漂流者に近づいて救助する。',
    ward: arms.mines ? '浮遊機雷を撃って処理する。' : '流れてくる火船を沈める。',
    pursuit: '敵船を狙って退ける。',
  }[stage.mission];
  return {
    attack: arms.attack,
    skill: arms.skill,
    dash: arms.dash,
    guide:
      job +
      `左右で操船、上下で速度を調整。${arms.attack}は長押しで射程を伸ばし、照準の輪が敵に重なって金色になったら離す。白い輪は敵の着弾点。${arms.dash}でかわし、${arms.skill}で周囲をまとめて攻撃。`,
  };
}

export function create({ T, renderer, scene, camera, stage, quality, reducedMotion = false }) {
  const light = quality === 'light';
  const { v, step } = voyage(stage);
  const ocean = sea(T, scene, stage, light, reducedMotion, renderer);
  const fleet = vessels(T, scene, stage, ocean.tile, light);
  const shore = coast(T, scene, stage, light, ocean.tile, ocean.clock);
  const effects = signals(T, scene, camera, stage, light, reducedMotion, ocean.tones);
  const screen = new T.Vector3();
  function project({ x, s }) {
    screen.set(x, 0.8, -s).project(camera);
    screen.x = screen.x * 0.5 + 0.5;
    screen.y = 0.5 - screen.y * 0.5;
    return screen;
  }
  function follow() {
    const aspect = Math.min(1, camera.aspect);
    const portrait = 1 - aspect;
    const ahead = lane(stage, v.s + 22),
      here = lane(stage, v.s);
    const bend = ahead.x - here.x;
    const pull = reducedMotion ? 0 : v.boost;
    camera.position.set(
      v.x + aspect * 2.83 - 0.053 * v.vx - 0.11 * bend,
      8.14 + portrait * 2.64 + pull * 0.64,
      -v.s + 14.41 + portrait * 5.17 + pull * 1.26,
    );
    camera.lookAt(v.x + 0.11 * bend + v.vx * 0.06, 1.86, -v.s - 6.8);
    camera.fov = 54 + portrait * 17 + pull * 8;
    if (!reducedMotion) camera.rotateZ(0.0029 * v.vx + 0.027 * v.hit * Math.sin(v.time * 36));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  follow();
  return {
    dispose: ocean.dispose,
    update(dt, input = {}) {
      step(dt, input);
      follow();
      const surface = ocean.update(v);
      fleet(v, surface, reducedMotion);
      shore(v);
      effects(v, surface);
      let reticle = null;
      if (v.sight) {
        const p = project(v.sight);
        if (p.x > 0.035 && p.x < 0.965 && p.y > 0.12 && p.y < 0.89 && p.z < 1) reticle = [p.x, p.y];
      }
      const draw = v.sight?.ready ? 1 : 0.45;
      const { health, score, progress, goal, result, notice, sound, skill, dash } = v;
      return { health, score, progress, goal, result, notice, reticle, draw, sound, skill, dash };
    },
  };
}
