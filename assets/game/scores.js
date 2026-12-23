// Original themes for the twelve scenes. The music is a fictional score,
// not a reconstruction of period instruments or historical performances.
// A bar is 16 or 12 pulses. Melody notes: onset, interval, duration (in pulses).
// The rhythm and bass continue underneath a four-bar answer to the opening call.
// prettier-ignore
import { inherit } from './variants.js';
export const scores = {
  'gr-marathon': {
    bpm: 112, root: 40, lead: 'horn', answer: 'pipe', air: 'surf',
    drums: 'D..t..K.s..d', bass: [0, 1, 0, -2, -4, 1, -2, 0], pulse: [0, 3, 5, 6, 9],
    phrase: [
      [[0, 0, 5], [6, 7, 2], [9, 8, 3]],
      [[0, 8, 4], [5, 7, 1], [6, 5, 3], [10, 3, 2]],
      [[0, 1, 2], [3, 0, 3], [6, 3, 2], [9, 5, 3]],
      [[0, 7, 4], [6, 5, 1], [8, 1, 2], [10, 0, 2]],
    ],
  },
  'tn-carthage': {
    bpm: 104, root: 38, lead: 'lute', answer: 'reed', air: 'harbour',
    drums: 'D...t..sD.t...s.', bass: [0, 1, 0, 5, 0, -2, 1, 0], pulse: [0, 3, 7, 8, 11, 14],
    phrase: [
      [[0, 12, 3], [3, 8, 1], [4, 7, 5], [11, 5, 2], [14, 4, 2]],
      [[0, 5, 3], [4, 4, 2], [7, 1, 1], [8, 5, 4], [14, 7, 2]],
      [[0, 8, 3], [4, 7, 2], [7, 4, 1], [8, 5, 3], [12, 4, 3]],
      [[0, 1, 4], [6, 4, 2], [8, 1, 1], [10, 0, 6]],
    ],
  },
  'fr-alesia': {
    bpm: 132, root: 36, lead: 'horn', answer: 'bow', air: 'ridge',
    drums: 'D.t..s..D..d.st.', bass: [0, -2, 0, -5, 0, -2, -5, 0], pulse: [0, 2, 4, 7, 8, 11, 12, 14],
    phrase: [
      [[0, 7, 4], [6, 10, 2], [8, 12, 5], [14, 7, 2]],
      [[0, 5, 6], [7, 3, 1], [8, 5, 6]],
      [[0, 3, 4], [6, 7, 2], [8, 9, 2], [12, 10, 3]],
      [[0, 7, 5], [6, 5, 2], [8, 2, 2], [10, 0, 6]],
    ],
  },
  'gb-hastings': {
    bpm: 104, root: 43, lead: 'bow', answer: 'pipe', air: 'mist',
    drums: 'K..t.sD....s', bass: [0, -5, -2, -5, 0, -4, -5, 0], pulse: [0, 3, 6, 8, 9],
    phrase: [
      [[0, 3, 4], [5, 5, 1], [6, 7, 5]],
      [[0, 2, 3], [4, 3, 2], [6, 0, 6]],
      [[0, 5, 2], [3, 7, 3], [6, 8, 3], [9, 10, 2]],
      [[0, 7, 3], [3, 5, 2], [6, 3, 1], [8, 2, 1], [9, 0, 3]],
    ],
  },
  'iq-mongols': {
    bpm: 110, root: 35, lead: 'lute', answer: 'pipe', air: 'river',
    drums: 'D..tD..s.t..D.t.', bass: [0, 1, 5, 1, 0, 5, 1, 0], pulse: [0, 3, 6, 9, 12],
    phrase: [
      [[0, 0, 2], [3, 1, 2], [6, 4, 4], [10, 5, 3], [13, 7, 2]],
      [[0, 8, 3], [3, 7, 2], [6, 5, 4], [10, 4, 2], [14, 5, 2]],
      [[0, 7, 4], [4, 10, 2], [7, 8, 1], [8, 7, 4], [13, 4, 3]],
      [[0, 5, 2], [3, 4, 2], [6, 1, 3], [10, 0, 6]],
    ],
  },
  'jp-bunei': {
    bpm: 115, root: 42, lead: 'pipe', answer: 'silk', air: 'squall',
    drums: 'D.....t.D...s..d', bass: [0, -5, 0, -2, -5, 0, -2, 0], pulse: [0, 4, 6, 8, 12, 14],
    phrase: [
      [[0, 12, 6], [7, 13, 1], [8, 12, 3], [12, 7, 4]],
      [[0, 8, 5], [6, 7, 2], [8, 5, 5]],
      [[2, 5, 2], [4, 7, 5], [10, 8, 2], [12, 12, 3]],
      [[0, 7, 5], [6, 5, 2], [8, 1, 3], [12, 0, 4]],
    ],
  },
  'tr-istanbul': {
    bpm: 124, root: 37, lead: 'reed', answer: 'bell', air: 'bells',
    drums: 'K.t.D..sK..t.D.s', bass: [0, -2, 1, 0, -5, 1, -2, 0], pulse: [0, 3, 4, 7, 8, 11, 13],
    phrase: [
      [[0, 0, 4], [4, 7, 2], [7, 8, 1], [8, 7, 4], [13, 5, 3]],
      [[0, 4, 6], [7, 5, 1], [8, 4, 3], [12, 1, 3]],
      [[0, 1, 4], [4, 4, 2], [7, 5, 1], [8, 7, 2], [12, 10, 4]],
      [[0, 8, 3], [4, 7, 2], [6, 5, 2], [9, 4, 2], [11, 1, 1], [12, 0, 4]],
    ],
  },
  'mx-fall': {
    bpm: 142, root: 43, lead: 'pipe', answer: 'wood', air: 'lake',
    drums: 'D..t..s.K..ts.t.', bass: [0, -5, -2, -5, 0, 3, -2, 0], pulse: [0, 3, 6, 8, 11, 14],
    phrase: [
      [[0, 7, 3], [3, 5, 2], [6, 7, 4], [11, 10, 2], [14, 7, 2]],
      [[0, 5, 4], [6, 3, 3], [10, 0, 3], [14, 3, 2]],
      [[0, 3, 2], [3, 7, 3], [6, 12, 5], [12, 10, 2], [14, 7, 2]],
      [[0, 5, 5], [6, 3, 2], [8, 5, 2], [11, 0, 4]],
    ],
  },
  'in-panipat': {
    bpm: 129, root: 38, lead: 'silk', answer: 'reed', air: 'sand',
    drums: 'D.tt..K.s..d.t.s', bass: [0, 0, -5, 0, -2, 0, -5, 0], pulse: [0, 3, 6, 8, 10, 12, 15],
    phrase: [
      [[0, 0, 3], [3, 2, 1], [4, 3, 2], [7, 7, 1], [8, 9, 4], [12, 7, 4]],
      [[0, 5, 4], [5, 3, 2], [7, 2, 1], [8, 0, 3], [11, 2, 1], [12, 3, 4]],
      [[0, 2, 2], [3, 5, 3], [6, 7, 3], [9, 9, 2], [12, 12, 4]],
      [[0, 9, 2], [3, 7, 2], [6, 5, 2], [8, 3, 3], [11, 2, 1], [12, 0, 4]],
    ],
  },
  'pe-cajamarca': {
    bpm: 102, root: 41, lead: 'pipe', answer: 'pluck', air: 'highland',
    drums: 'D..s.tK..s..', bass: [0, -2, 3, -2, 0, -5, -2, 0], pulse: [0, 2, 3, 6, 8, 9],
    phrase: [
      [[0, 12, 4], [5, 10, 1], [6, 7, 4]],
      [[0, 5, 3], [3, 7, 3], [6, 10, 2], [9, 5, 2]],
      [[0, 7, 2], [3, 10, 2], [6, 12, 3], [9, 15, 3]],
      [[0, 12, 3], [3, 7, 2], [6, 3, 3], [9, 0, 3]],
    ],
  },
  'jp-honnoji': {
    bpm: 128, root: 38, lead: 'silk', answer: 'bell', air: 'embers',
    drums: 'D..t..K.s.t.K.t.', bass: [0, -2, -5, -2, 0, -5, -2, 0], pulse: [0, 3, 6, 8, 11, 14],
    phrase: [
      [[0, 7, 3], [3, 10, 2], [6, 12, 5], [12, 7, 2], [14, 5, 2]],
      [[0, 3, 4], [6, 5, 3], [10, 7, 3], [14, 3, 2]],
      [[0, 5, 3], [3, 7, 2], [6, 12, 3], [10, 15, 2], [12, 12, 4]],
      [[0, 10, 4], [5, 7, 2], [8, 5, 2], [10, 3, 2], [12, 0, 4]],
    ],
  },
  'et-adwa': {
    bpm: 136, root: 40, lead: 'pluck', answer: 'bow', air: 'plateau',
    drums: 'D.t.s.Dt.s.t', bass: [0, 3, -2, 0, 3, 0, -2, 0], pulse: [0, 3, 4, 6, 9, 11],
    phrase: [
      [[0, 3, 3], [3, 5, 1], [4, 7, 2], [6, 10, 3], [9, 12, 3]],
      [[0, 10, 3], [3, 7, 3], [6, 5, 3], [9, 3, 2]],
      [[0, 0, 2], [2, 3, 1], [3, 5, 2], [6, 7, 3], [9, 5, 3]],
      [[0, 7, 2], [3, 5, 2], [5, 3, 1], [6, 0, 6]],
    ],
  },
};
inherit(scores, 'scores');

const home = { kyoto: 'jp-honnoji', marathon: 'gr-marathon', tenochtitlan: 'mx-fall' };
export function scoreFor(biome, id) {
  return scores[Object.hasOwn(scores, id) ? id : Object.hasOwn(home, biome) ? home[biome] : home.kyoto];
}
