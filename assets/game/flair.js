// Count a sweep once even when it catches a crowd. Repeating the same
// three-beat chain can build momentum, but cannot earn the top grades.
export const grades = ['', 'C', 'B', 'A', 'S', 'S⁺'];
const levels = [0, 1, 24, 52, 84, 118];
export function createFlair() {
  return { value: 0, rank: 0, best: 0, expires: 0, lastHit: -1, moves: [], highlight: 0 };
}
export function updateFlair(g, type, event) {
  const f = g.flair;
  if (!f) return;
  const now = g.time;
  if (type === 'hurt') {
    if (!event.ward) f.value *= 0.54;
    f.moves.length = 0;
  } else {
    let move = type,
      gain;
    if (type === 'hit') {
      if (!event.byPlayer || !event.move || (event.move === f.lastMove && now - f.lastHit < 0.115)) return;
      f.lastHit = now;
      f.lastMove = event.move;
      move = event.move;
      gain = { normal: 5, finisher: 8, counter: 17, burst: 17, skill: 14 }[move];
    } else gain = { perfect: 14, link: 16, break: 11, aerial: 19 }[type];
    if (!gain) return;
    if (now >= f.expires) f.moves.length = 0;
    const familiar = f.moves.includes(move);
    f.moves.push(move);
    if (f.moves.length > 7) f.moves.shift();
    const varied = new Set(f.moves).size;
    const cap = varied >= 4 ? 132 : varied >= 3 ? 83 : 51;
    f.value = Math.max(f.value, Math.min(cap, f.value + (familiar ? gain * 0.3 : gain)));
    f.expires = now + 3.2;
  }
  grade(g);
}
function grade(g) {
  const f = g.flair;
  const rank = levels.findLastIndex((v) => v <= f.value);
  if (rank > f.rank) f.highlight = g.time + 0.4;
  f.rank = rank;
  f.best = Math.max(rank, f.best);
}
export function decayFlair(g, dt) {
  const f = g.flair;
  if (g.time <= f.expires || !f.value) return;
  f.value = Math.max(0, f.value - dt * 21);
  grade(g);
}
