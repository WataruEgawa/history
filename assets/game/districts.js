import { local, block, stone, turn, basket, sack, cask, vessel, cloth } from './furnishings.js';
import { seededRandom } from './landscape.js';

const sides = [-1, 1];
const { PI, sin, cos } = Math;
const wood = 0x573825;
const cream = 0xc8b698;
const brass = 0xa6793c;
const slate = [0x4e4743, 0x72665d, 0x605b56, 0x655745];

// The long sight lines across the battlefield lead into places where
// people live and work. Set tall pieces back from the follow camera.
export function district(id, face, bright, fires) {
  const rand = seededRandom(912863);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const place = (x, z, yaw = 0, s = 1, y = 0) => local(face, x, y, z, s, yaw);

  function stall(draw, paint, fabric) {
    for (const side of sides) {
      for (const front of sides) {
        const pole = local(draw, side * 1.65, 0, front * 0.91);
        const h = front > 0 ? 2.48 : 2.84;
        block(pole, wood, 0, h * 0.5 - 0.09, 0, 0.116, h + 0.24, 0.126);
        block(pole, brass, 0, h - 0.05, 0, 0.143, 0.09, 0.148);
        block(pole, 0x583825, 0, 0.19, 0, 0.174, 0.44, 0.166);
      }
      block(draw, wood, 0, 2.68 - 0.18 * side, 0.91 * side, 3.67, 0.12, 0.136);
      const beam = local(draw, 1.65 * side, 2.64, 0, 1, 0, 0.187);
      block(beam, wood, 0, 0, 0, 0.121, 0.12, 2.33);
      block(draw, wood, 1.34 * side, 0.38, 0.41, 0.147, 0.83, 0.48);
    }
    for (let i = 0; i < 4; i++) block(draw, 0x865635, 0, 0.783, 0.105 + 0.23 * i, 3.14, 0.107, 0.223);
    for (let j = 0; j < 4; j++) block(draw, 0x6b4126, 0, 0.18 + j * 0.17, -0.89, 3.49, 0.136, 0.08);
    const canopy = (u, t) => [
      u * 2.03,
      2.95 - t * 0.43 - 0.19 * (1 - u * u) - 0.096 * sin(t * PI) + 0.044 * sin(u * 29),
      -1.25 + t * 2.53,
    ];
    for (let i = 0; i < 24; i++) {
      const a = i / 12 - 1,
        b = (i + 1) / 12 - 1;
      const color = i % 6 < 2 ? fabric : paint;
      for (let j = 0; j < 5; j++)
        draw(color, canopy(a, j / 5), canopy(b, j / 5), canopy(b, (j + 1) / 5), canopy(a, (j + 1) / 5));
      const flap = (u, t) => {
        const [x, y, z] = canopy(u, 1);
        return [x, y - t * (0.24 + rand() * 0.053), z + t * 0.06];
      };
      draw(color, canopy(a, 1), canopy(b, 1), flap(b, 1), flap(a, 1));
    }
    cloth(local(draw, -0.46, 0.868, 0.801, 1.05), fabric, cream);
    basket(local(draw, 0.2, 0.846, 0.47, 0.89));
    vessel(local(draw, 0.766, 0.831, 0.414, 0.73), paint, cream, true);
    vessel(local(draw, 1.18, 0.831, 0.487, 0.49), fabric, cream, false);
    sack(local(draw, -1.23, 0.835, 0.32, 0.87), 0x967245);
    sack(local(draw, 1.41, 0.003, 1.26, 1.14, 0.19, 0.17, 0.07), 0xae8e66);
  }

  // Wattle hurdles and rails are deliberately broken at the footpath.
  function fence(draw, w, reed) {
    const count = Math.ceil(w / 1.21);
    for (let j = 0; j <= count; j++) {
      const post = local(draw, (w * j) / count - w * 0.5, 0.04, 0, 1, 0, 0, rand() * 0.13 - 0.065);
      block(post, wood, 0, 0.395, 0, 0.168, 1.47 + rand() * 0.24, 0.155);
      if (j === count) continue;
      const length = w / count;
      for (let i = 0; i < (reed ? 6 : 2); i++) {
        const y = reed ? 0.146 + i * 0.17 : 0.35 + 0.46 * i;
        const slat = local(
          draw,
          length * (j + 0.5) - w * 0.5,
          y,
          0,
          1,
          (j % 2 ? 0.176 : -0.176) * (i % 2 ? 1 : -1),
        );
        block(
          slat,
          reed ? pick([0x86562d, 0x64452d, 0x815333]) : 0x795137,
          0,
          0,
          0,
          length + 0.11,
          reed ? 0.121 : 0.106,
          0.064,
        );
      }
    }
  }

  function embankment(draw, w, layers, masonry = slate) {
    for (let j = 0; j < layers; j++) {
      const n = Math.ceil(w / (0.74 + rand() * 0.45));
      for (let i = 0; i < n; i++) {
        const part = local(
          draw,
          ((i + 0.5) * w) / n - w * 0.5,
          j * 0.327 - 0.19,
          rand() * 0.21,
          1,
          rand() * 0.16 - 0.08,
        );
        stone(part, pick(masonry), 0, 0, 0, w / n - 0.017, 0.335, 0.65 + rand() * 0.25, rand);
      }
    }
  }

  function colonnade(draw, h, width, coffer) {
    block(draw, 0x8d755e, 0, -0.77, 0, width + 1.58, 1.64, 2.93);
    block(draw, cream, 0, 0.119, 0, width + 1.77, 0.19, 3.12);
    for (const side of sides) {
      const x = side * (width * 0.5 - 0.29);
      block(draw, 0x6d5640, x, 0.22, 0, 1.13, 0.57, 1.14);
      turn(
        local(draw, x, 0.42, 0),
        [
          [0, 0.54],
          [0.2, 0.54, cream],
          [0.32, 0.426, cream],
          [h - 0.68, 0.36, cream],
          [h - 0.56, 0.423, 0x998572],
          [h - 0.44, 0.527, cream],
        ],
        18,
        0.084,
      );
      block(draw, cream, x, h, 0, 1.16, 0.31, 1.14);
    }
    block(draw, cream, 0, h + 0.33, 0, width + 1.15, 0.39, 1.22);
    block(draw, coffer, 0, h + 0.58, 0, width + 1.31, 0.15, 1.29);
    for (let j = 0; j < 11; j++)
      block(draw, 0x967957, ((j - 5) * width) / 10, h + 0.32, 0.62, 0.097, 0.29, 0.087);
  }

  function cargo(draw) {
    for (let j = 0; j < 3; j++) block(draw, 0x6e482b, 0, 0.038, -0.41 + j * 0.421, 2.13, 0.102, 0.398);
    for (let i = 0; i < 3; i++)
      vessel(
        local(draw, -0.737 + i * 0.554, 0.091, -0.138, 0.83 + rand() * 0.21, 0.14 * i),
        0xb17243,
        wood,
        true,
      );
    for (let j = 0; j < 2; j++) sack(local(draw, 0.78, 0.078, -0.34 + j * 0.61, 0.89), cream);
  }

  function lanternGate(draw) {
    for (const s of sides) {
      const x = 2.24 * s;
      block(draw, 0x643221, x, 1.74, 0, 0.4, 3.72, 0.46);
      block(draw, 0x624e4a, x, 0.231, 0, 0.59, 0.54, 0.67);
      block(draw, 0x9c4323, x, 3.33, 0, 0.87, 0.37, 0.87);
      block(draw, 0xc57445, x, 3.58, 0, 1.08, 0.19, 1.08);
      for (let i = 0; i < 7; i++) block(draw, 0x472329, s * (2.57 + i * 0.054), 2.64, 0, 0.027, 1.31, 0.07);
      for (let i = 0; i < 4; i++) block(draw, 0x583326, s * (3.1 + i * 0.57), 1.16, 0.03, 0.56, 2.45, 0.18);
      block(draw, 0x2d2124, s * 3.94, 2.43, 0.04, 3.31, 0.18, 0.42);
    }
    block(draw, 0x842d1c, 0, 3.12, 0, 6.37, 0.38, 0.39);
    block(draw, 0xab7530, 0, 3.32, 0, 6.64, 0.08, 0.42);
    for (const s of sides)
      for (let i = 0; i < 36; i++) {
        const x = -3.84 + i * 0.2133;
        const y = 3.6 + 0.26 * (x / 3.84) ** 4;
        draw(
          i % 2 ? 0x343033 : 0x42383a,
          [x, y, 1.35 * s],
          [x + 0.224, y, 1.35 * s],
          [x + 0.224, 4.63, 0],
          [x, 4.63, 0],
        );
        block(draw, 0x633522, x, y - 0.12, s * 1.34, 0.219, 0.24, 0.13);
      }
    block(draw, 0x413135, 0, 4.64, 0, 7.98, 0.16, 0.29);
  }

  function brokenTimbers(draw) {
    for (let j = 0; j < 11; j++) {
      const timber = local(
        draw,
        rand() * 2.1 - 1,
        0.03 + rand() * 0.11,
        rand() * 1.8 - 1,
        1,
        rand() * PI,
        0,
        rand() * 0.26 - 0.13,
      );
      block(timber, pick([0x392426, 0x513222, 0x332525]), 0, 0, 0, 0.59 + rand() * 2.09, 0.139, 0.19);
    }
  }

  function screens(draw) {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 1.46;
      block(draw, wood, x, 0.406, 0, 1.35, 0.9, 0.29);
      block(draw, wood, x, 2.42, 0, 1.51, 0.29, 0.37);
      block(draw, 0x171413, x, 1.58, -0.038, 1.49, 1.53, 0.14);
      for (const s of sides) {
        block(draw, wood, x + s * 0.647, 1.52, 0.124, 0.116, 1.93, 0.181);
        for (let j = 0; j < 11; j++) {
          const r = local(draw, x, 1.56, 0.074, 1, 0, 0, s * 0.67);
          block(r, 0x835333, (j - 5) * 0.133, 0, 0, 0.038, 1.62, 0.054);
        }
      }
    }
  }

  switch (id) {
    case 'jp-honnoji':
      for (const side of sides) {
        lanternGate(place(19.78 * side, 1.52, -side * PI * 0.5, 0.9));
        brokenTimbers(place(side * 10.35, -13.86, 0.43, 1.24));
        brokenTimbers(place(side * 15.64, 6, 0.13, 0.86));
        for (let j = 0; j < 3; j++)
          fires.push([side * (10.67 + j * 0.52), 0.14, -13.48 - j * 0.18, 0.92 + rand() * 0.59]);
        const lights = local(bright, side * 19.36, 0, 1.54, 1, -side * PI * 0.5);
        for (const k of sides) block(lights, 0xff9936, 1.58 * k, 2.43, 0, 0.22, 0.48, 0.215);
      }
      lanternGate(place(0, 28, PI, 1.5));
      break;
    case 'gr-marathon':
      colonnade(place(-18.68, 1.48, PI * 0.42), 4.73, 5.83, 0x2c536d);
      cargo(place(12.79, -10.73, -0.89));
      cargo(place(-12.52, -11.28, 0.38));
      colonnade(place(12, 31, PI), 4.9, 6.5, 0x2c536d);
      break;
    case 'mx-fall':
      stall(place(-17.73, -10.56, 0.97, 0.97), 0xa53621, 0xdbac6c);
      stall(place(17.84, -10.53, -1.05, 0.96), 0x175856, 0xcaa464);
      stall(place(-16.98, 3.56, 1.41, 0.93), 0x0f6866, 0xc3904b);
      for (const s of sides)
        embankment(place(s * 13.57, 12.86, -s * 2.46), 4.34, 3, [0xa87c54, 0x8e613e, 0xb58155]);
      break;
    case 'tn-carthage':
      colonnade(place(-18.07, -5.68, 1.25), 4.66, 5.56, 0x75352b);
      cargo(place(-8, -15.51, 0.28));
      cargo(place(7.23, -15.55, -0.34));
      for (const s of sides) fence(place(15.76 * s, 7.7, -s * 1.68), 6.6, false);
      break;
    case 'fr-alesia':
      for (const s of sides) {
        fence(place(16.9 * s, 1.96, -s * 1.67), 9, true);
        fence(place(11.41 * s, -12.6, -s * 0.78), 5.44, true);
        timberYard(place(18 * s, -6, -s * 1.1));
      }
      break;
    case 'gb-hastings':
      for (const s of sides) {
        fence(place(17.89 * s, 0.79, -s * 1.39), 15, false);
        fence(place(13.17 * s, 11.6, -s * 2.38), 8.17, true);
      }
      timberYard(place(-11.8, -14.37, 0.78));
      break;
    case 'iq-mongols':
      for (const s of sides) {
        stall(place(14.53 * s, -10.15, -s * 0.85), s < 0 ? 0x285653 : 0x92331e, 0xd9b47d);
        screens(place(16.83 * s, -2.67, -s * 1.53));
        stall(place(16.67 * s, 5.24, -s * 1.66, 0.87), 0xc48a42, 0x803122);
      }
      cargo(place(-5.23, -15.95, 0.24, 0.87));
      break;
    case 'jp-bunei':
      for (const s of sides) {
        fence(place(s * 16.65, 2.43, -s * 1.45, 0.93), 7.3, false);
        brokenTimbers(place(s * 12.66, -10.89, 0.14, 0.81));
        cask(place(s * 14.58, -7.9, -s * 1.04, 0.91));
      }
      break;
    case 'tr-istanbul':
      for (const s of sides) {
        embankment(place(13.35 * s, -11.8, -s * 0.6), 8.5, 4);
        embankment(place(17.41 * s, 1.2, -s * 1.43), 10.7, 5);
        brokenTimbers(place(14.55 * s, -7.56, 1));
      }
      break;
    case 'in-panipat':
      stall(place(-14.7, -10.31, 0.94), 0x803625, 0xb99258);
      stall(place(16.79, 3.68, -1.52), 0xc6a368, 0x843e2d);
      brokenTimbers(place(13.84, -9.87, 0.8));
      break;
    case 'pe-cajamarca':
      stall(place(-15.81, -7.68, 1.36, 0.81), 0x753123, 0xb7834f);
      for (const s of sides) {
        embankment(place(16.85 * s, 2.24, -s * PI * 0.5), 10, 4);
        cargo(place(s * 9.3, -14.7, -s * 0.321));
      }
      break;
    case 'et-adwa':
      for (const side of sides) {
        embankment(place(16.88 * side, -4.67, -side * 1.14), 7, 4);
        embankment(place(15.86 * side, 6.86, -side * 1.94), 9.46, 3);
        embankment(place(11 * side, -14.88, -side * 0.51), 6.8, 3);
      }
      break;
  }
  function timberYard(draw) {
    for (let j = 0; j < 3; j++) cask(local(draw, 0.662 * j, 0.006, rand() * 0.221, 0.76 + rand() * 0.43));
    sack(local(draw, -0.48, 0, 0.14), 0xaf895a);
  }
}
