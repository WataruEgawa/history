// The chart rotates with the gameplay camera. World-space features and
// actors are transformed together, labels and the north mark stay upright.
const { PI, min, max, sin, cos } = Math;
export function drawChart(ctx, game, orbit, w, h, inset) {
  const compact = w < h && w <= 680;
  if (h < 324 || (compact && h < 570)) return;
  const diameter = compact ? min(99, w * 0.237) : min(151, max(82, h * 0.183));
  const radius = diameter * 0.5;
  const x = inset.left + radius;
  const y = compact ? inset.padTop - 18 - radius : inset.hpBottom + 16 + radius;
  if (y + radius > inset.padTop - 9 || y - radius < inset.hpBottom + 6) return;
  const scale = diameter / 39;
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, PI * 2);
  ctx.fillStyle = '#08131dc2';
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = '#d2b578bd';
  ctx.stroke();
  ctx.rotate(orbit);
  ctx.save();
  ctx.scale(scale, scale);
  ctx.beginPath();
  for (const [x, z] of game.obstacles.boundary.points) ctx.lineTo(x, z);
  ctx.closePath();
  ctx.fillStyle = '#806849ab';
  ctx.fill();
  ctx.strokeStyle = '#f3d596cc';
  ctx.lineWidth = 1.2 / scale;
  ctx.stroke();
  function dot(a, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(a.x, a.z, r, 0, 2 * PI);
    ctx.fill();
  }
  for (const p of game.obstacles) dot(p, p.r, '#121720aa');
  for (const f of game.foes)
    if (f.hp) {
      const large = f.kind === 'boss' || f.kind === 'guard';
      if (large) dot(f, 4.8 / scale, '#f4c282');
      dot(f, (large ? 3.38 : 1.79) / scale, f.wind ? '#ffb1a4' : '#ff5b47');
    }
  for (const a of game.allies) if (a.hp) dot(a, 2.2 / scale, '#75d8f8');
  function flag(p, color) {
    ctx.save();
    ctx.translate(p.x, p.z);
    ctx.rotate(PI / 4 - orbit);
    ctx.fillStyle = '#072331';
    ctx.fillRect(-4 / scale, -4 / scale, 8 / scale, 8 / scale);
    ctx.fillStyle = color;
    ctx.fillRect(-3 / scale, -3 / scale, 6 / scale, 6 / scale);
    ctx.restore();
  }
  for (const r of game.runes) flag(r, '#79efff');
  if (game.orders.target) flag(game.orders.target, '#65ffc0');
  const hero = game.hero;
  ctx.translate(hero.x, hero.z);
  ctx.rotate(-hero.yaw);
  ctx.beginPath();
  ctx.moveTo(0, 7 / scale);
  ctx.lineTo(4.5 / scale, -5 / scale);
  ctx.lineTo(0, -3 / scale);
  ctx.lineTo(-4.5 / scale, -5 / scale);
  ctx.closePath();
  ctx.lineWidth = 2 / scale;
  ctx.strokeStyle = '#162130';
  ctx.stroke();
  ctx.fillStyle = '#fff9d6';
  ctx.fill();
  ctx.restore();
  for (let i = 1; i < 24; i++) {
    const a = (i * PI) / 12;
    ctx.fillStyle = i % 6 ? '#d2b578b5' : '#fff6cf';
    ctx.fillRect(sin(a) * (radius - 2), -cos(a) * (radius - 2), i % 6 ? 1 : 2, i % 6 ? 1 : 2);
  }
  ctx.translate(0, 3 - radius);
  ctx.rotate(-orbit);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 10px Score,sans-serif';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#0a101c';
  ctx.strokeText('N', 0, 0);
  ctx.fillStyle = '#fff2bf';
  ctx.fillText('N', 0, 0);
  ctx.restore();
}
