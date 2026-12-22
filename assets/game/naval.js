import { signals } from './naval-effects.js';
import { coast } from './naval-coast.js';
import { voyage, lane } from './naval-voyage.js';
import { sea } from './naval-sea.js';
import { vessels } from './naval-vessels.js';

export function controls(stage) {
  const job = {
    gates: '青い光の門をくぐろう。',
    rescue: '金色の救難灯に近づこう。大波で近くの灯を引き寄せられる。',
    ward: '紫の渦を光弾で消そう。',
    pursuit: '赤紫の光を追い、影の船を退けよう。',
  }[stage.mission];
  return {
    attack: '光弾',
    skill: '大波',
    dash: '加速',
    guide:
      job +
      ' 自動で前進。左右で操船、上下で速度を調整。光弾は長押しで連射。加速で赤い波紋を抜け、大波で周囲を浄化する。',
  };
}

export function create({ T, scene, camera, stage, quality, reducedMotion = false }) {
  const light = quality === 'light';
  const { v, step } = voyage(stage);
  const ocean = sea(T, scene, stage, light, reducedMotion);
  const fleet = vessels(T, scene, stage, ocean.tile, light);
  const shore = coast(T, scene, stage, light, ocean.tile);
  const effects = signals(T, scene, camera, stage, light, reducedMotion);
  const screen = new T.Vector3();
  function project(target) {
    screen.set(target.x, target.type === 'vortex' ? 1.1 : 2.36, -target.s).project(camera);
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
    update(dt, input = {}) {
      step(dt, input, (o) => {
        const point = project(o);
        return Math.hypot((input.pointerX ?? 0.5) - point.x, (input.pointerY ?? 0.5) - point.y);
      });
      follow();
      const surface = ocean.update(v);
      fleet(v, surface, reducedMotion);
      shore(v);
      effects(v, surface);
      let reticle = null;
      if (v.target?.hp) {
        const p = project(v.target);
        if (p.x > 0.035 && p.x < 0.965 && p.y > 0.12 && p.y < 0.89 && p.z < 1) reticle = [p.x, p.y];
      }
      const { health, score, progress, goal, result, notice, sound, skill, dash } = v;
      return { health, score, progress, goal, result, notice, reticle, sound, skill, dash };
    },
  };
}
