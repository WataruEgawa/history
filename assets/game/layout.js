// Metres in the horizontal plane. North is -z. The same footprint drives
// steering and scenery, without making the simulation depend on Three.js.
const obstacles = {
  'jp-honnoji': [
    [-7.4, 6.7, 1.21, 'cart'],
    [7.5, 7.2, 1.05, 'lantern'],
    [-9.6, -3.4, 0.92, 'logs'],
    [7.7, -8.1, 1.32, 'lantern'],
  ],
  'gr-marathon': [
    [-7.1, 5.3, 1.33, 'column'],
    [9.8, -0.6, 1.31, 'pottery'],
    [-9.8, -4.7, 1.04, 'rubble'],
    [4.5, 9.7, 0.88, 'pottery'],
  ],
  'mx-fall': [
    [-8.5, 4.2, 1.22, 'shrine'],
    [6.3, 8.9, 1.12, 'produce'],
    [-0.2, -10.8, 1.42, 'wares'],
    [7.1, -9.3, 1.24, 'shrine'],
  ],
  'tn-carthage': [
    [-6, 8.7, 1.4, 'pottery'],
    [7.3, 8.3, 1.08, 'cart'],
    [8.1, -7.1, 1.27, 'column'],
    [-9.6, -3.6, 1.24, 'pottery'],
  ],
  'fr-alesia': [
    [-9.5, 4.6, 1.48, 'logs'],
    [6.2, 8.4, 1.2, 'cart'],
    [8.8, -7.6, 1.01, 'hearth'],
  ],
  'gb-hastings': [
    [7.4, 5.7, 1.35, 'cart'],
    [-4.3, 9.9, 1.15, 'barrels'],
    [-9.8, -5.7, 1.32, 'logs'],
    [10.6, -2.4, 0.94, 'hearth'],
  ],
  'iq-mongols': [
    [7.7, 6.8, 1.42, 'books'],
    [-8.4, 5.9, 1.07, 'wares'],
    [-10.4, -0.7, 1.38, 'pottery'],
    [4.9, -9.8, 1.1, 'books'],
    [-0.4, -11.1, 1.1, 'hearth'],
  ],
  'jp-bunei': [
    [-7.4, 6, 1.31, 'barrels'],
    [9.8, 2.6, 1.54, 'boulder'],
    [4.2, 10.1, 1.1, 'logs'],
    [-1.8, 11.2, 0.98, 'barrels'],
  ],
  'tr-istanbul': [
    [-6.9, 7.9, 1.4, 'rubble'],
    [8.8, 4.5, 1.38, 'cart'],
    [-9.4, -3.1, 1.19, 'barrels'],
    [10.2, -4.3, 1.55, 'column'],
  ],
  'in-panipat': [
    [-8.8, 6.6, 1.21, 'wares'],
    [8.4, 4.7, 1.22, 'pottery'],
    [-10, -5, 1.39, 'cart'],
    [9.8, -3.0, 0.96, 'hearth'],
  ],
  'pe-cajamarca': [
    [-4.2, 10.4, 1.21, 'produce'],
    [3.5, 10.1, 1.16, 'pottery'],
    [-9.9, -1.2, 1.37, 'wares'],
    [9.7, -3.9, 1.13, 'shrine'],
    [-5.6, -9.1, 1.3, 'boulder'],
  ],
  'et-adwa': [
    [-8.6, 5.4, 1.53, 'boulder'],
    [5.5, 9.7, 1.46, 'wares'],
    [6.0, -3.4, 1.12, 'rubble'],
    [-2.1, 10.8, 0.91, 'hearth'],
  ],
};

export function layoutFor(stageId) {
  return (obstacles[stageId] || []).map(([x, z, r]) => ({ x, z, r }));
}
export function furnishingsFor(stageId) {
  return (obstacles[stageId] || []).map(([x, z, r, kind]) => ({ x, z, r, kind }));
}
