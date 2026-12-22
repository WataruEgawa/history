import naval from './naval.js';
import flight from './flight.js';
import ranged from './ranged.js';
export const modes = { melee: '近接戦', bow: '弓戦', scope: '狙撃戦', naval: '海戦', flight: '空戦' };
export const campaigns = [
  ...naval.map((s) => ({ ...s, mode: 'naval' })),
  ...flight.map((s) => ({ ...s, mode: 'flight' })),
  ...ranged,
].map((row, index) => ({
  ...row,
  theme: '戦争・紛争',
  scene: 'chapters/' + row.id,
}));
