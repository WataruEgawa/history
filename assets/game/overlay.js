import { english, tr } from './i18n.js';
import { REFLEX, ITEMS } from './actions.js';
import { threatens, HOLD_SECONDS } from './encounters.js';
import { Vector3 } from './three.js';

const point = new Vector3();
const { PI, min, max, sin, cos, abs, hypot } = Math;
const circle = Array.from({ length: 56 }, (_, i) => {
  const a = (2 * PI * i) / 56;
  return [sin(a), -cos(a)];
});
const height = { soldier: 2.32, ally: 2.77, guard: 3.05, boss: 4.52 };

// Positions are in CSS pixels. The engine owns clearing and pixel density.
export function drawOverlay(ctx, camera, game, w, h) {
  const { hero, time } = game;
  const scale = min(1.28, max(0.8, min(w, h) / 650));
  const pulse = 0.5 + 0.5 * sin(time * 4.6);
  // Clip ground paths at the vertical plane through the camera, regardless
  // of the current boss tracking angle. Otherwise points behind the player
  // can fold warning polygons right across the display.
  const { elements: m } = camera.matrixWorld;
  const mag = hypot(m[8], m[10]) || 1,
    ux = m[8] / mag,
    uz = m[10] / mag;
  const behind = (x, z) => (x - camera.position.x) * ux + (z - camera.position.z) * uz;
  function floorPoint(x, z) {
    const past = max(0, behind(x, z));
    return project(x - past * ux, 0.04, z - past * uz);
  }
  function project(x, y, z) {
    point.set(x, y, z).project(camera);
    point.x = ((1 + point.x) * w) / 2;
    point.y = ((1 - point.y) * h) / 2;
    return point;
  }
  function stroke(color, width) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width * scale;
    ctx.stroke();
  }
  function fill(color) {
    ctx.fillStyle = color;
    ctx.fill();
  }
  function polygon(points) {
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.closePath();
  }
  // Sample in the arena plane so a projected ring covers exactly the
  // simulation's radius, even at the near corners of a wide screen.
  function groundPath(o, radius, fraction = 1) {
    ctx.beginPath();
    const end = Math.floor(circle.length * fraction);
    for (let i = 0; i <= end; i++) {
      const [dx, dz] = circle[i % circle.length];
      const p = floorPoint(o.x + dx * radius, o.z + dz * radius);
      ctx.lineTo(p.x, p.y);
    }
    if (fraction === 1) ctx.closePath();
  }

  // The overlay has no depth buffer. Reserve the faces while ground marks
  // are drawn, leaving the feet visible so players can judge the boundary.
  function leaveFaceClear(a) {
    if (!a.hp || a.dead || behind(a.x, a.z) > 0) return;
    const size = a.kind === 'boss' ? 1.46 : a.kind === 'guard' ? 1.13 : a.kind === 'soldier' ? 0.88 : 1;
    const offset = size * ((a.move || 0) * 0.22 + (a.dash ? 0.28 : 0));
    const ax = a.x + sin(a.yaw || 0) * offset;
    const az = a.z + cos(a.yaw || 0) * offset;
    const ay = (a.y || 0) + size * (2.04 - (a.dash ? 0.32 : 0));
    const { x, y } = project(ax, ay, az);
    const radius = project(ax + 0.235 * size * uz, ay, az - 0.235 * size * ux).x - x;
    if (radius < 1 || x < -radius || x > w + radius || y < -radius || y > h + radius) return;
    ctx.moveTo(x + radius, y);
    ctx.arc(x, y, radius, 0, 2 * PI);
  }

  function shape(o, t) {
    if (!o.shape || o.shape === 'disc') return groundPath(o, o.zone * t);
    const dx = sin(o.yaw),
      dz = cos(o.yaw);
    function at(x, z) {
      const p = floorPoint(o.x + x, o.z + z);
      ctx.lineTo(p.x, p.y);
    }
    ctx.beginPath();
    const d = o.zone * t;
    if (o.shape === 'sector') {
      at(0, 0);
      for (let k = -20; k <= 20; k++) {
        const a = o.yaw + (o.arc * k) / 20;
        at(sin(a) * d, cos(a) * d);
      }
      ctx.closePath();
    } else if (o.shape === 'line') {
      const x = dz * o.halfWidth,
        z = -dx * o.halfWidth;
      at(-x, -z);
      at(x, z);
      at(dx * d + x, dz * d + z);
      at(dx * d - x, dz * d - z);
      ctx.closePath();
    } else {
      // Opposite winding keeps the inner safe disc transparent at every step.
      const r = o.inner + (o.zone - o.inner) * t;
      for (const [x, z] of circle) at(x * r, z * r);
      ctx.closePath();
      const p = floorPoint(o.x, o.z - o.inner);
      ctx.moveTo(p.x, p.y);
      for (let i = circle.length - 1; i >= 0; i--) at(circle[i][0] * o.inner, circle[i][1] * o.inner);
      ctx.closePath();
    }
  }
  function warning(f) {
    if (f.ordering || behind(f.x, f.z) > f.zone) return;
    const charged = 1 - f.wind / f.duration;
    const urgent = f.wind <= REFLEX;
    const heavy = f.kind !== 'soldier';
    const near = threatens(f, hero);
    const gold = near && urgent;
    ctx.save();
    if (!near && !heavy) ctx.globalAlpha = 0.56;
    shape(f, 1);
    fill(heavy ? '#ff132830' : '#f2002420');
    stroke('#7c002694', heavy ? 5 : 3.6);
    stroke(gold ? '#ffdf71' : '#ff4253', heavy ? 2.9 : 1.95);
    if (charged > 0.03) {
      shape(f, charged);
      fill(gold ? '#ff991143' : '#ff301c1b');
      stroke(gold ? '#ffecb0' : '#ff8661b8', gold ? 2.1 : 1.3);
    }
    ctx.restore();
  }

  function rune(r) {
    if (behind(r.x, r.z) > r.r) return;
    const hold = game.phase === 1 && game.task === 1;
    const inside = hypot(hero.x - r.x, hero.z - r.z) <= r.r;
    groundPath(r, r.r);
    fill('#009fff20');
    stroke('#0075e382', 7);
    stroke('#8cf6ff', 2.3);
    groundPath(r, r.r * 0.9);
    ctx.setLineDash([6 * scale, 8 * scale]);
    ctx.lineDashOffset = -time * 9;
    stroke('#c8fcffcd', 1.4);
    ctx.setLineDash([]);
    if (r.role === 'seal' || r.role === 'beacon') {
      groundPath(r, r.r * 0.94, min(1, r.charge));
      stroke('#ffdc7d', 4.6);
    }
    if (hold && game.progress > 0) {
      groundPath(r, r.r * 0.94, min(1, game.progress / HOLD_SECONDS));
      stroke('#ffe38d', 3);
    }
    if (behind(r.x, r.z) > 0) return;
    const { x, y } = project(r.x, 0.06, r.z);
    const { x: tx, y: ty } = project(r.x, hold ? 2.3 : 3.25, r.z);
    const radius = max(7, (y - ty) * 0.18);
    ctx.save();
    ctx.globalAlpha = inside ? 0.24 : 0.94;
    ctx.globalAlpha *= 0.48;
    const column = ctx.createLinearGradient(tx, ty, x, y);
    column.addColorStop(0, '#008aff00');
    column.addColorStop(0.72, '#00bfff73');
    column.addColorStop(1, '#7bfaffbb');
    polygon([
      [x - radius, y],
      [x + radius, y],
      [tx + radius * 0.62, ty],
      [tx - radius * 0.62, ty],
    ]);
    fill(column);
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * 0.31, 0, 0, 2 * PI);
    fill('#83f5ff82');
    polygon([
      [x - radius * 0.21, y],
      [x + radius * 0.21, y],
      [tx, ty],
    ]);
    fill(column);
    if (!inside) {
      ctx.globalAlpha = 0.94;
      ctx.translate(tx, ty + 4 * pulse);
      ctx.scale(scale, scale);
      polygon([
        [0, -9],
        [7, 0],
        [0, 10],
        [-7, 0],
      ]);
      fill('#0777be');
      stroke('#c2ffff', 1.5);
      polygon([
        [0, -4],
        [3, 0],
        [0, 5],
        [-3, 0],
      ]);
      fill('#f4ffff');
    }
    ctx.restore();
  }

  function heal(item) {
    const { x, y, z } = project(item.x, 1.42 + 0.12 * pulse, item.z);
    if (z > 1 || x < -40 || x > w + 40 || y < -40 || y > h + 40) return;
    ctx.save();
    ctx.globalAlpha = min(1, item.ttl);
    const tint = ITEMS[item.item]?.color || '#77ffb7';
    groundPath(item, 0.56 + 0.1 * pulse);
    fill(tint + '53');
    stroke(tint, 1.4);
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    const halo = ctx.createRadialGradient(0, 0, 3, 0, 0, 23 + pulse * 5);
    halo.addColorStop(0, tint + 'cf');
    halo.addColorStop(1, tint + '00');
    ctx.fillStyle = halo;
    ctx.fillRect(-28, -28, 56, 56);
    polygon([
      [0, -13],
      [12, 0],
      [0, 13],
      [-12, 0],
    ]);
    if (item.item) {
      fill('#0b1424');
      stroke(tint, 1.8);
      ctx.fillStyle = tint;
      ctx.textAlign = 'center';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText((english ? { mend: '+', ward: 'W', haste: 'S' } : { mend: '命', ward: '守', haste: '速' })[item.item], 0, 4.5);
      ctx.restore();
      return;
    }
    fill('#007955');
    stroke('#9bffb0', 1.5);
    ctx.fillStyle = '#ebfff3';
    ctx.fillRect(-6, -2, 12, 4);
    ctx.fillRect(-2, -6, 4, 12);
    ctx.restore();
  }

  function health(a) {
    if (!a.hp || a.dead) return;
    const ally = a.kind === 'ally',
      guard = a.kind === 'guard';
    if (!ally && !guard && a.hp >= a.maxHp && a.role !== 'officer') return;
    const { x, y, z } = project(a.x, height[a.kind] + (a.y || 0), a.z);
    if (z > 1 || x < -36 || x > w + 36 || y < 0 || y > h) return;
    const width = (guard ? 44 : a.kind === 'boss' ? 60 : 32) * scale;
    const left = Math.round(x - width / 2),
      top = Math.round(y);
    const color = ally ? '#60e8cc' : guard ? '#ffbd54' : '#ff5e58';
    ctx.fillStyle = '#0b1321d9';
    ctx.fillRect(left - 1.5, top - 1.5, width + 3, 3 * scale + 3);
    ctx.fillStyle = color;
    ctx.fillRect(left, top, (width * a.hp) / a.maxHp, 3 * scale);
    if (a.role === 'officer') {
      ctx.fillStyle = a.ordering ? '#ffcf6d' : '#ffe3a3';
      ctx.font = '700 ' + Math.round(13 * scale) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1d1410';
      const text = tr(a.ordering ? '号令' : '隊長');
      ctx.strokeText(text, x, top - 6);
      ctx.fillText(text, x, top - 6);
    }
    if (guard) {
      polygon([
        [x - 5, top - 10],
        [x, top - 8],
        [x + 5, top - 10],
        [x, top - 3],
      ]);
      stroke('#2a1109', 2);
      fill(color);
    }
  }

  // Arrange mission pointers inside the HUD, including for targets behind
  // the player. Use the bearing at the hero to avoid perspective reversal.
  const pointers = [];
  const side = max(24, w * 0.052),
    top = min(0.26 * h, w < h ? 139 : 106);
  const bottom = h - min(0.22 * h, w < h ? 156 : 92);
  const { x: hx, y: hy } = project(hero.x, 0.7, hero.z);
  function guide(target, color) {
    const pos = project(target.x, target.hp ? 1.3 : 0.32, target.z);
    if (pos.z < 1 && pos.x > 10 && pos.x < w - 10 && pos.y > top - 25 && pos.y < h - 12) return;
    const dx = target.x - hero.x,
      dz = target.z - hero.z;
    const distance = hypot(dx, dz);
    if (distance < 1) return;
    const p = project(hero.x + dx / distance, 0.7, hero.z + dz / distance);
    const angle = Math.atan2(p.y - hy, p.x - hx);
    const ux = cos(angle),
      uy = sin(angle);
    const ox = w / 2,
      oy = (top + bottom) / 2;
    const reach = min((ox - side) / abs(ux), (oy - top) / abs(uy));
    const x = ox + reach * ux;
    let y = oy + reach * uy;
    if (x < w * 0.28 || x > w * 0.72) y = min(y, h - min(h * 0.39, 202));
    if (pointers.some((pt) => hypot(pt.x - x, pt.y - y) < 25 * scale)) return;
    pointers.push({ x, y });
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    polygon([
      [14 + 2 * pulse, 0],
      [-7, 10],
      [-3, 0],
      [-7, -10],
    ]);
    stroke('#091525ec', 4.5);
    fill(color);
    stroke('#fff6d9', 1.25);
    ctx.restore();
  }

  ctx.save();
  ctx.lineJoin = 'round';
  if (game.hazards.length || game.runes.length || game.foes.some((f) => f.hp && f.wind > 0)) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    leaveFaceClear(hero);
    for (const a of game.allies) leaveFaceClear(a);
    for (const f of game.foes) leaveFaceClear(f);
    ctx.clip('evenodd');
    for (const r of game.runes) rune(r);
    for (const echo of game.hazards) warning(echo);
    for (const f of game.foes) if (f.hp && f.wind > 0) warning(f);
    ctx.restore();
  }
  const camp = game.orders?.target;
  if (camp && behind(camp.x, camp.z) < 2.35) {
    groundPath(camp, 2.35);
    fill('#23e59f1a');
    stroke('#12574a98', 6);
    stroke('#6affbb', 2.1);
    if (game.orders.charge) {
      groundPath(camp, 2.17, game.orders.charge);
      stroke('#ffe3a0', 4);
    }
  }
  for (const item of game.loot) heal(item);
  for (const a of game.allies) health(a);
  for (const f of game.foes) health(f);
  for (const r of game.runes) guide(r, '#00baff');
  if (camp) guide(camp, '#52ff96');
  for (const f of game.foes) {
    if (f.hp && f.kind === 'guard') guide(f, '#ffb93f');
    if (f.hp && f.kind === 'boss') guide(f, '#ff3838');
  }
  ctx.restore();
}
