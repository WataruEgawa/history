// Local +Z is the face direction. Parts of a rigid bone share its pose, and
// all characters share a single instancing batch for each primitive/material.
export function makeActors(THREE, scene, biome = 'kyoto') {
  const { Matrix4, Vector3, Euler, Quaternion, Color } = THREE;
  const { sin, cos, PI, max, min, abs } = Math;
  const halfPi = PI / 2;
  const position = new Vector3(),
    scale = new Vector3(),
    rotation = new Quaternion();
  const angles = new Euler(0, 0, 0, 'YXZ');
  const local = new Matrix4(),
    world = new Matrix4(),
    flash = new Color();
  const white = new Color(0xfff5ca);
  function transform(matrix, x, y, z, rx = 0, ry = 0, rz = 0, w = 1, h = w, d = w) {
    rotation.setFromEuler(angles.set(rx, ry, rz));
    return matrix.compose(position.set(x, y, z), rotation, scale.set(w, h, d));
  }

  // Vertex alpha gives a soft falloff without fetching a sprite texture.
  function softDisc() {
    const disc = new THREE.CircleGeometry(0.5, 16);
    const colors = [];
    for (let i = 0; i < disc.attributes.position.count; i++) {
      colors.push(1, 1, 1, i === 0 ? 0.86 : 0);
    }
    disc.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
    return disc;
  }
  const cloth = new THREE.MeshLambertMaterial({ flatShading: true });
  const light = new THREE.MeshBasicMaterial();
  const shadow = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const batches = [];
  function batch(geo, material = cloth) {
    const group = { geo, material, capacity: 0, mesh: null };
    batches.push(group);
    return group;
  }
  const cylinder = (top, bottom, sides = 8) => new THREE.CylinderGeometry(top, bottom, 1, sides);
  const cube = batch(new THREE.BoxGeometry(1, 1, 1));
  const drum = batch(cylinder(0.5, 0.5));
  const taper = batch(cylinder(0.34, 0.5));
  const flare = batch(cylinder(0.5, 0.34));
  const prism = batch(new THREE.OctahedronGeometry(0.5));
  const point = batch(cylinder(0, 0.5, 5));
  const radiance = batch(new THREE.OctahedronGeometry(0.5), light);
  const stripe = batch(new THREE.BoxGeometry(1, 1, 1), light);
  const ring = batch(
    new THREE.RingGeometry(0.41, 0.5, 12),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
  );
  const shade = batch(softDisc(), shadow);
  const glow = batch(
    softDisc(),
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      opacity: 0.55,
      forceSinglePass: true,
    }),
  );

  const styles = {
    hero: {
      size: 1,
      coat: 0xfff7d9,
      plates: 0x24365e,
      trim: 0xffb934,
      eye: 0x24faff,
      core: 0xe2ffff,
      sash: 0xee1936,
    },
    ally: {
      size: 0.96,
      coat: 0x75eac9,
      plates: 0x145068,
      trim: 0xffdf89,
      eye: 0x59ffd7,
      core: 0xeafff5,
      sash: 0x0ab89c,
    },
    shade: {
      size: 0.88,
      coat: 0x442660,
      plates: 0x26173d,
      trim: 0x9052ba,
      eye: 0xff4519,
      core: 0xffb230,
      sash: 0x7c2482,
    },
    brute: {
      size: 1.13,
      coat: 0x572746,
      plates: 0x35213e,
      trim: 0xcc734b,
      eye: 0xff4a12,
      core: 0xffdb52,
      sash: 0xbe243f,
    },
    boss: {
      size: 1.46,
      coat: 0xa71332,
      plates: 0x2e142b,
      trim: 0xff9631,
      eye: 0xff2916,
      core: 0xffda46,
      sash: 0xe33426,
    },
  };
  const greek = biome === 'marathon',
    mexica = biome === 'tenochtitlan';
  if (greek) {
    Object.assign(styles.hero, { coat: 0xfff1d4, plates: 0x914817, trim: 0xffc258, sash: 0xd91927 });
    Object.assign(styles.ally, { coat: 0xcaefe5, plates: 0x725537, sash: 0x04827c });
    Object.assign(styles.boss, {
      coat: 0x864627,
      plates: 0x281d2a,
      trim: 0xe79744,
      eye: 0x009cff,
      core: 0x8df8ff,
      sash: 0x133c75,
    });
  } else if (mexica) {
    Object.assign(styles.hero, { coat: 0xec9121, plates: 0x63301a, trim: 0xffcc46, sash: 0x008f92 });
    Object.assign(styles.ally, { coat: 0x46ceb3, plates: 0x105056, sash: 0x006e7b });
    Object.assign(styles.boss, {
      coat: 0x0b655d,
      plates: 0x0a1328,
      trim: 0xe3ac32,
      eye: 0x09f7cb,
      core: 0xc7ff76,
      sash: 0x029f88,
    });
  }
  const dark = 0x11142b,
    hair = 0x141a36,
    indigo = 0x2c3762;
  const sides = [-1, 1];
  function costume(kind) {
    const { coat, plates, trim, eye, core, sash } = styles[kind];
    const hero = kind === 'hero',
      ally = kind === 'ally',
      boss = kind === 'boss';
    const friend = hero || ally,
      heavy = boss || kind === 'brute';
    const citizen = friend && greek,
      eagle = friend && mexica;
    const skin = hero ? (eagle ? 0xc17a45 : 0xe3a26c) : 0x95efd3;
    const width = heavy ? 1.22 : 1;
    const parts = [];
    const counts = new Map();
    const bones = {};
    function put(bone, shape, color, x, y, z, w, h, d, rx, ry, rz) {
      const matrix = transform(new Matrix4(), x, y, z, rx, ry, rz, w, h, d);
      const pose = (bones[bone] ??= new Matrix4());
      parts.push({ pose, shape, color: new Color(color), matrix });
      counts.set(shape, (counts.get(shape) || 0) + 1);
    }
    put('ground', shade, 0x08041b, 0, 0, 0, 1.88 * width, 1.45, 1, -halfPi);
    put('chest', flare, citizen || eagle ? coat : plates, 0, 0.32, 0, 0.75 * width, 0.64, 0.5);
    put('chest', drum, dark, 0, 0.095, 0, 0.71 * width, 0.155, 0.53);
    put('chest', drum, trim, 0, 0.13, 0, 0.73 * width, 0.042, 0.54);
    put('chest', prism, trim, 0, 0.08, 0.28, 0.22, 0.18, 0.09);
    put('chest', taper, eagle ? coat : plates, 0, -0.055, 0, 0.86 * width, 0.24, 0.59);
    put('chest', drum, sash, 0, 0.67, 0, 0.7, 0.19, 0.62, 0.05, 0, 0.08);
    put('chest', drum, hero && !eagle ? 0xff3f39 : sash, 0, 0.72, 0.02, 0.72, 0.095, 0.64, -0.02, 0, -0.09);
    put('chest', prism, eye, 0, 0.423, 0.26, 0.17, 0.24, 0.08);
    put('chest', radiance, core, 0, 0.43, 0.295, 0.078, 0.13, 0.04);
    if (citizen) {
      // Shoulder tabs, a wrapped belt and separate pleated linen strips.
      put('chest', drum, plates, 0, 0.202, 0, 0.72, 0.108, 0.54);
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6;
        put(
          'chest',
          cube,
          i % 2 ? coat : 0xead4a6,
          0.384 * sin(a),
          -0.075,
          0.298 * cos(a),
          0.17,
          0.302,
          0.056,
          -0.274,
          a,
        );
      }
      for (const s of sides) {
        put('chest', cube, coat, s * 0.212, 0.494, 0.18, 0.21, 0.34, 0.136, -0.15, s * 0.24);
        put('chest', drum, trim, s * 0.202, 0.435, 0.255, 0.119, 0.04, 0.119, halfPi);
        for (let i = 0; i < 3; i++) {
          put(
            'cape' + i,
            cube,
            sash,
            s * (0.197 + i * 0.022),
            -0.16,
            0,
            0.492,
            0.362,
            0.069,
            0,
            s * 0.21,
            s * 0.071,
          );
          put(
            'cape' + i,
            cube,
            hero ? 0xa40f29 : 0x015868,
            s * (0.104 + i * 0.014),
            -0.16,
            -0.075,
            0.072,
            0.361,
            0.051,
            0,
            0,
            s * 0.056,
          );
        }
        put('cape2', cube, trim, s * 0.244, -0.278, -0.019, 0.496, 0.043, 0.106, 0, s * 0.21, s * 0.071);
      }
      put('cape1', drum, trim, 0, -0.155, -0.106, 0.246, 0.036, 0.246, halfPi);
      put('cape1', drum, plates, 0, -0.155, -0.127, 0.164, 0.033, 0.164, halfPi);
      put('cape1', prism, trim, 0, -0.155, -0.148, 0.068, 0.129, 0.044);
    } else if (eagle) {
      put('chest', drum, trim, 0, 0.587, 0, 0.814, 0.051, 0.64);
      put('chest', drum, sash, 0, 0.541, 0, 0.815, 0.063, 0.59);
      put('chest', cube, sash, 0, -0.09, 0.309, 0.204, 0.317, 0.065, -0.095);
      put('chest', cube, trim, 0, -0.2, 0.326, 0.216, 0.045, 0.074);
      // Layered flight feathers form a moving fan down the back.
      for (let i = -2; i <= 2; i++) {
        const x = i * 0.134;
        put('plumes', prism, plates, x, -0.504, 0, 0.223, 0.874, 0.151, 0, 0, i * 0.191);
        put(
          'plumes',
          prism,
          i % 2 ? coat : trim,
          x * 0.85,
          -0.323,
          -0.062,
          0.241,
          0.666,
          0.14,
          0,
          0,
          i * 0.183,
        );
        put('plumes', prism, sash, x * 0.63, -0.183, -0.112, 0.202, 0.372, 0.127, 0, 0, i * 0.185);
      }
    } else if (friend) {
      // Short haori and a gold sun crest visible from the chase camera.
      put('chest', flare, coat, 0, 0.36, -0.116, 0.83, 0.52, 0.43);
      put('chest', drum, trim, 0, 0.36, -0.328, 0.237, 0.04, 0.237, halfPi);
      put('chest', drum, plates, 0, 0.36, -0.351, 0.178, 0.022, 0.178, halfPi);
      put('chest', prism, trim, 0, 0.36, -0.369, 0.101, 0.143, 0.045);
      put('chest', cube, sash, 0, 0.65, -0.31, 0.25, 0.18, 0.16, 0.16, 0, 0.2);
    } else {
      put('chest', prism, coat, 0, 0.36, -0.22, 0.57, 0.61, 0.35);
      put('chest', radiance, eye, 0, 0.36, -0.39, 0.13, 0.26, 0.035);
    }

    for (const s of sides) {
      const leg = 'leg' + s,
        shin = 'shin' + s,
        foot = 'foot' + s;
      const arm = 'arm' + s,
        fist = 'fist' + s,
        hem = 'hem' + s;
      if (citizen || eagle) {
        put(leg, taper, citizen ? skin : coat, 0, -0.17, 0, 0.322, 0.383, 0.351);
        put(shin, flare, citizen ? skin : coat, 0, -0.185, 0, 0.252, 0.401, 0.255);
        put(shin, drum, citizen ? plates : sash, 0, -0.295, 0, 0.226, 0.068, 0.22);
        put(shin, prism, citizen ? 0xc7782f : plates, 0, -0.116, 0.101, 0.242, 0.38, 0.138);
        put(foot, cube, skin, 0, -0.012, 0.062, 0.227, 0.132, 0.376);
        put(foot, cube, plates, 0, -0.079, 0.064, 0.242, 0.054, 0.39);
        put(foot, cube, plates, 0, 0.038, 0.129, 0.235, 0.062, 0.082);
      } else {
        put(leg, taper, plates, 0, -0.17, 0, 0.355, 0.398, 0.363);
        put(shin, flare, dark, 0, -0.182, 0, 0.26, 0.36, 0.26);
        put(shin, drum, trim, 0, -0.107, 0, 0.262, 0.044, 0.265);
        put(shin, prism, plates, 0, -0.046, 0.127, 0.22, 0.258, 0.113);
        put(foot, cube, dark, 0, -0.022, 0.055, 0.242, 0.163, 0.374);
        put(foot, cube, friend ? coat : plates, 0, -0.079, 0.064, 0.25, 0.053, 0.381);

        // Rear panels open independently when the figure changes stance.
        put(hem, cube, coat, 0, -0.22, 0, 0.37, 0.49, 0.089);
        put(hem, cube, trim, 0, -0.42, 0, 0.377, 0.053, 0.097);
        put('chest', cube, coat, s * 0.266 * width, 0.375, 0.135, 0.21, 0.487, 0.24, 0, 0.18 * s, -0.26 * s);
        put('chest', cube, trim, s * 0.167 * width, 0.37, 0.252, 0.042, 0.478, 0.052, 0, 0, -0.26 * s);
      }

      // Lamellar shoulders, cuff, and a faceted light source on the hand.
      const bulk = heavy ? 1.32 : 1;
      put(arm, flare, citizen ? skin : eagle ? coat : dark, 0, -0.15, 0, 0.292, 0.418, 0.32);
      if (citizen) {
        put(arm, taper, coat, 0, 0.018, 0, 0.371, 0.178, 0.386);
        put(arm, drum, sash, 0, -0.04, 0, 0.369, 0.046, 0.396);
      } else if (eagle) {
        put(arm, taper, coat, 0, -0.023, 0, 0.425, 0.232, 0.431);
        for (let i = 0; i < 3; i++) {
          put(
            arm,
            prism,
            i === 1 ? trim : plates,
            0.184 * s,
            -0.154,
            0.108 - i * 0.126,
            0.102,
            0.438,
            0.156,
            0.36,
            0,
            0.296 * s,
          );
        }
        put(arm, drum, sash, 0, -0.066, 0, 0.423, 0.053, 0.456);
      } else {
        put(arm, taper, coat, 0, -0.07, 0, 0.477 * bulk, 0.347, 0.47 * bulk);
        put(arm, drum, trim, 0, -0.211, 0, 0.478 * bulk, 0.053, 0.478 * bulk);
        put(arm, prism, plates, s * 0.185 * bulk, -0.061, 0, 0.178, 0.265, 0.32);
        if (friend) {
          put(arm, drum, plates, 0, -0.151, 0, 0.467, 0.071, 0.46);
          put(arm, drum, plates, 0, -0.249, 0, 0.485, 0.046, 0.474);
          put(arm, prism, trim, s * 0.265, -0.058, 0, 0.06, 0.119, 0.139);
        }
      }
      if (heavy) {
        put(arm, taper, plates, 0, 0.061, 0, 0.62, 0.19, 0.612);
        put(arm, point, trim, s * 0.156, 0.205, 0, 0.202, 0.32, 0.218, 0, 0, -0.57 * s);
        put(arm, radiance, eye, 0, 0.033, 0.29, 0.149, 0.19, 0.068);
      }
      put(fist, flare, plates, 0, -0.141, 0, 0.347 * bulk, 0.285, 0.337 * bulk);
      put(fist, drum, trim, 0, -0.026, 0, 0.355 * bulk, 0.058, 0.353 * bulk);
      put(fist, ring, eye, 0, -0.194, 0, 0.42 * bulk, 0.42 * bulk, 0.42, halfPi);
      put(fist, prism, friend ? 0x079bab : coat, 0, -0.32, 0.016, 0.446 * bulk, 0.47, 0.46 * bulk);
      put(fist, radiance, eye, 0, -0.346, 0.025, 0.407 * bulk, 0.412, 0.415 * bulk, 0, 0.79);
      put(fist, radiance, core, s * 0.119 * bulk, -0.346, 0.047, 0.195, 0.251, 0.205);
      if (friend) {
        put(fist, stripe, eye, 0, -0.136, -0.146, 0.15, 0.146, 0.049, 0, 0, 0.785);
        put(fist, glow, eye, 0, -0.315, 0, 1.14, 1.14, 1, -0.48);
        put(fist, glow, eye, 0, -0.315, 0, 0.92, 0.92, 1, 1.1);
      }
    }

    if (citizen) {
      const bronze = hero ? 0xd28a38 : 0x66af9f;
      put('head', drum, plates, 0, 0.03, -0.068, 0.775, 0.542, 0.681);
      put('head', flare, skin, 0, -0.05, 0.044, 0.691, 0.46, 0.623);
      put('head', drum, bronze, 0, 0.049, -0.106, 0.836, 0.459, 0.616);
      put('head', taper, bronze, 0, 0.249, -0.015, 0.867, 0.348, 0.851);
      put('head', taper, trim, 0, 0.425, -0.016, 0.601, 0.065, 0.601);
      put('head', drum, trim, 0, 0.109, -0.008, 0.891, 0.058, 0.878);
      put('head', cube, bronze, 0, -0.01, 0.399, 0.104, 0.289, 0.101, -0.144);
      put('head', cube, trim, 0, -0.029, 0.456, 0.031, 0.26, 0.027, -0.144);
      put('head', prism, 0x572a1a, 0, -0.201, 0.317, 0.251, 0.193, 0.137);
      for (const s of sides) {
        put('head', cube, plates, 0.137 * s, 0.013, 0.334, 0.218, 0.132, 0.091, 0, 0.22 * s, 0.121 * s);
        put('head', cube, 0xffedc1, 0.136 * s, 0.004, 0.387, 0.12, 0.054, 0.032, 0, 0.24 * s, 0.171 * s);
        put('head', cube, dark, 0.119 * s, 0.004, 0.405, 0.057, 0.058, 0.034, 0, 0.24 * s);
        put('head', cube, bronze, 0.22 * s, -0.163, 0.268, 0.239, 0.308, 0.144, 0, 0.654 * s, -0.337 * s);
        put('head', cube, trim, 0.228 * s, -0.062, 0.307, 0.257, 0.035, 0.099, 0, 0.659 * s, 0.095 * s);
      }
      // Arched horsehair crest, with a high front and trailing rear edge.
      for (let i = -3; i <= 5; i++) {
        const a = -0.302 * i;
        put('head', cube, plates, 0, 0.419 * cos(a), 0.42 * sin(a) - 0.012, 0.135, 0.14, 0.162, a);
        put(
          'head',
          cube,
          i % 2 ? sash : hero ? 0xff3431 : 0x15bec1,
          0,
          0.642 * cos(a),
          0.633 * sin(a) - 0.012,
          0.155,
          0.387,
          0.239,
          a,
        );
      }
      put('head', point, sash, 0, -0.162, -0.685, 0.168, 0.561, 0.342, PI + 0.33);
    } else if (eagle) {
      // Open eagle hood. The wearer's face is inside the jaws, beneath
      // the raptor's face, as on the House of the Eagles ceramic figures.
      put('head', drum, plates, 0, 0.058, -0.071, 0.846, 0.58, 0.727);
      put('head', flare, skin, 0, -0.041, 0.107, 0.674, 0.467, 0.563);
      put('head', taper, coat, 0, 0.269, 0.004, 0.939, 0.329, 0.897);
      put('head', taper, trim, 0, 0.415, 0.031, 0.655, 0.092, 0.631);
      put('head', flare, trim, 0, -0.246, 0.175, 0.67, 0.12, 0.571);
      put('head', flare, 0xffba25, 0, 0.227, 0.472, 0.324, 0.394, 0.252, 1.29);
      put('head', point, 0x572b1b, 0, 0.142, 0.671, 0.176, 0.263, 0.181, PI - 0.354);
      put('head', cube, 0x71341e, 0, -0.143, 0.382, 0.114, 0.026, 0.021);
      for (const s of sides) {
        put('head', cube, 0xffedca, 0.125 * s, -0.02, 0.376, 0.136, 0.062, 0.043, 0, 0.194 * s);
        put('head', cube, dark, 0.117 * s, -0.014, 0.394, 0.061, 0.072, 0.033);
        put('head', cube, plates, 0.127 * s, 0.023, 0.377, 0.173, 0.039, 0.07, 0, 0.271 * s, 0.247 * s);
        put('head', prism, 0x80280f, 0.156 * s, -0.094, 0.38, 0.163, 0.043, 0.041, 0, 0.147 * s, 0.227 * s);
        put('head', prism, plates, 0.23 * s, 0.237, 0.353, 0.277, 0.22, 0.145, 0, 0.39 * s, 0.311 * s);
        put('head', prism, 0xffef94, 0.238 * s, 0.24, 0.402, 0.172, 0.099, 0.084, 0, 0.341 * s, 0.373 * s);
        put('head', prism, dark, 0.225 * s, 0.236, 0.443, 0.065, 0.099, 0.026);
        put('head', drum, trim, 0.372 * s, -0.092, 0.158, 0.189, 0.088, 0.189, 0, 0, halfPi);
        put('head', drum, sash, 0.419 * s, -0.092, 0.158, 0.128, 0.021, 0.128, 0, 0, halfPi);
      }
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.475;
        put(
          'head',
          prism,
          i % 2 ? coat : trim,
          sin(a) * 0.406,
          0.119,
          -cos(a) * 0.372,
          0.242,
          0.603,
          0.178,
          0.228,
          -a,
        );
        put(
          'head',
          prism,
          i % 2 ? sash : plates,
          0.462 * sin(a),
          -0.114,
          -0.437 * cos(a),
          0.153,
          0.344,
          0.112,
          0.314,
          -a,
        );
      }
      for (let i = -2; i <= 2; i++) {
        put(
          'crown',
          prism,
          i % 2 ? 0x048983 : plates,
          0.147 * i,
          0.236,
          -0.099,
          0.203,
          0.617,
          0.148,
          -0.33,
          0,
          -0.39 * i,
        );
        put(
          'crown',
          prism,
          i % 2 ? 0x55e9cb : coat,
          0.174 * i,
          0.363,
          -0.145,
          0.137,
          0.313,
          0.149,
          -0.33,
          0,
          -0.39 * i,
        );
      }
    } else if (friend) {
      const face = hero ? 0xffc284 : 0xaaf9de;
      const hairColor = hero ? hair : 0x124456;
      put('head', flare, face, 0, -0.012, 0.069, 0.666, 0.516, 0.582);
      put('head', drum, hairColor, 0, 0.062, -0.074, 0.787, 0.48, 0.69);
      put('head', taper, hairColor, 0, 0.297, -0.046, 0.813, 0.2, 0.775);
      put('head', taper, hero ? indigo : plates, 0, 0.392, -0.053, 0.566, 0.058, 0.528);
      put('head', drum, hairColor, 0, 0.191, 0.035, 0.826, 0.176, 0.758);
      put('head', drum, trim, 0, 0.146, 0.039, 0.828, 0.05, 0.762);
      put('head', prism, trim, 0, 0.176, 0.427, 0.154, 0.17, 0.071);
      put('head', flare, plates, 0, -0.172, 0.128, 0.566, 0.186, 0.496);
      put('head', drum, sash, 0, 0.472, -0.062, 0.228, 0.146, 0.238, -0.1);
      put('head', drum, trim, 0, 0.445, -0.059, 0.233, 0.041, 0.242, -0.1);
      put('knot', flare, hairColor, 0, 0.121, 0, 0.312, 0.28, 0.314);
      put('knot', point, hairColor, 0, 0.33, -0.021, 0.306, 0.203, 0.312, -0.43);
      put('knot', prism, hero ? 0x455589 : 0x21a29f, 0, 0.165, -0.13, 0.175, 0.268, 0.122);
      for (const s of sides) {
        put('head', cube, 0xfff5dd, s * 0.146, -0.021, 0.334, 0.137, 0.076, 0.039, 0, 0.18 * s);
        put('head', cube, hairColor, s * 0.15, 0.016, 0.35, 0.168, 0.07, 0.066, 0, 0.24 * s, 0.252 * s);
        put('head', cube, hairColor, s * 0.144, -0.021, 0.352, 0.069, 0.067, 0.056);
        put('head', point, hairColor, s * 0.312, 0.026, 0.207, 0.191, 0.464, 0.263, PI, 0.27 * s, -0.09 * s);
        put('head', prism, trim, s * 0.348, -0.11, 0.131, 0.073, 0.194, 0.098);
        put('head', point, hairColor, s * 0.282, -0.073, -0.264, 0.257, 0.525, 0.285, PI + 0.42, 0, 0.34 * s);
      }
      for (let i = 0; i < 9; i++) {
        const w = 0.216 - i * 0.008;
        put('scarf' + i, cube, i === 8 && hero ? 0xff5441 : sash, 0, 0, -0.1, w, 0.062, 0.249);
        if (i === 7) put('scarf' + i, cube, trim, 0, 0, -0.121, w + 0.012, 0.069, 0.05);
      }
      put('knotTail', cube, sash, 0, 0, -0.25, 0.137, 0.048, 0.58);
      put('knotTail', cube, trim, 0, 0, -0.495, 0.145, 0.052, 0.045);
    } else if (boss && (greek || mexica)) {
      const metal = greek ? 0xa86231 : 0x046259;
      put('head', flare, plates, 0, 0.061, 0.015, 0.947, 0.702, 0.813);
      put('head', taper, coat, 0, 0.295, -0.041, 0.964, 0.261, 0.76);
      put('head', prism, trim, 0, 0.273, 0.396, 0.227, 0.328, 0.148);
      put('head', radiance, core, 0, 0.257, 0.472, 0.119, 0.161, 0.053);
      for (const s of sides) {
        put('head', prism, metal, s * 0.235, 0.162, 0.37, 0.486, 0.213, 0.226, 0, s * 0.276, s * 0.3);
        put('head', stripe, eye, s * 0.197, 0.038, 0.405, 0.227, 0.085, 0.09, 0, s * 0.311, s * 0.308);
        put('head', stripe, core, s * 0.166, 0.033, 0.451, 0.095, 0.052, 0.055, 0, s * 0.311, s * 0.306);
        put('head', glow, eye, s * 0.178, 0.044, 0.463, 0.667, 0.318, 0.12);
        put('head', prism, coat, s * 0.346, -0.113, 0.246, 0.317, 0.399, 0.317, 0, 0, -0.437 * s);
      }
      if (greek) {
        // A broad muzzle and raised, sweeping horns for the bronze bull.
        for (let i = -1; i <= 1; i++) {
          put(
            'head',
            point,
            plates,
            0.147 * i,
            0.499,
            -0.075,
            0.261,
            0.487 - 0.151 * abs(i),
            0.521,
            -0.69,
            0,
            -0.34 * i,
          );
        }
        put('head', flare, metal, 0, -0.089, 0.438, 0.353, 0.418, 0.324, -0.345);
        put('head', drum, 0x58332c, 0, -0.205, 0.543, 0.615, 0.29, 0.405);
        put('head', ring, trim, 0, -0.352, 0.772, 0.224, 0.234, 0.22);
        put('head', point, plates, 0, -0.374, 0.439, 0.34, 0.401, 0.352, PI + 0.39);
        for (const s of sides) {
          put('head', prism, plates, s * 0.124, -0.174, 0.722, 0.138, 0.126, 0.076);
          put('head', prism, coat, s * 0.498, 0.037, -0.012, 0.445, 0.164, 0.163, 0, 0, -0.302 * s);
          put('head', taper, trim, s * 0.606, 0.281, -0.019, 0.321, 0.548, 0.328, 0, 0, -s * 1.29);
          put('head', taper, 0xf9d186, s * 0.922, 0.475, -0.019, 0.228, 0.329, 0.235, 0, 0, -s * 0.556);
          put('head', point, 0xffebbb, s * 0.982, 0.761, 0, 0.158, 0.399, 0.153, 0.149, 0, s * 0.195);
          put('head', stripe, eye, s * 0.624, 0.296, -0.019, 0.294, 0.047, 0.29, 0, 0, -s * 1.29);
          for (let i = 0; i < 3; i++) {
            put(
              'halo',
              radiance,
              i === 2 ? core : eye,
              s * (0.63 - 0.186 * i),
              0.42 + 0.171 * i,
              0,
              0.123,
              0.483,
              0.162,
              -0.341,
              0,
              -0.431 * s,
            );
          }
        }
      } else {
        // Obsidian jaguar, round ears, a rosette pattern and jade plumage.
        put('head', prism, plates, 0, -0.265, 0.379, 0.534, 0.312, 0.384);
        for (const s of sides) {
          put('head', drum, metal, s * 0.38, 0.388, -0.105, 0.358, 0.174, 0.358, halfPi);
          put('head', drum, trim, s * 0.38, 0.396, -0.003, 0.24, 0.04, 0.24, halfPi);
          put('head', drum, plates, s * 0.38, 0.397, 0.025, 0.169, 0.036, 0.169, halfPi);
          put('head', flare, 0xd39437, s * 0.125, -0.115, 0.449, 0.328, 0.241, 0.304);
          put('head', point, 0xffe7ad, s * 0.153, -0.289, 0.516, 0.103, 0.254, 0.106, PI);
          put('head', prism, plates, s * 0.129, -0.135, 0.607, 0.053, 0.058, 0.048);
          put('head', prism, plates, s * 0.182, -0.094, 0.59, 0.06, 0.048, 0.043);
          for (let i = 0; i < 3; i++) {
            put(
              'head',
              prism,
              dark,
              s * (0.311 + 0.035 * i),
              -0.111 + 0.075 * (i % 2),
              0.366 - i * 0.05,
              0.095,
              0.078,
              0.075,
            );
            put('arm' + s, prism, dark, (i - 1) * 0.116, -0.105 + 0.063 * (i % 2), 0.288, 0.1, 0.103, 0.052);
          }
        }
        put('head', prism, plates, 0, -0.052, 0.581, 0.225, 0.168, 0.119);
        for (let i = 0; i < 7; i++) {
          put('tail' + i, drum, i % 2 ? coat : plates, 0, -0.111, 0, 0.147, 0.286, 0.147);
        }
        put('tail6', radiance, eye, 0, -0.246, 0, 0.21, 0.316, 0.21);
        for (let i = -4; i <= 4; i++) {
          const arc = 0.279 * i;
          put(
            'halo',
            prism,
            i % 2 ? sash : trim,
            0.741 * sin(arc),
            0.741 * cos(arc),
            0,
            0.26,
            0.903,
            0.145,
            -0.148,
            0,
            -arc,
          );
          put(
            'halo',
            radiance,
            i % 2 ? core : eye,
            0.925 * sin(arc),
            0.924 * cos(arc),
            0.056,
            0.133,
            0.412,
            0.083,
            -0.134,
            0,
            -arc,
          );
          put(
            'halo',
            radiance,
            i % 2 ? core : eye,
            0.925 * sin(arc),
            0.924 * cos(arc),
            -0.098,
            0.133,
            0.412,
            0.083,
            -0.134,
            0,
            -arc,
          );
        }
      }
    } else {
      // A dark recess makes the red eyes readable even against bright skies.
      const mask = boss ? 0x99213b : heavy ? 0x76526f : 0x695480;
      put('head', flare, dark, 0, 0.009, 0, 0.716, 0.58, 0.69);
      put('head', taper, plates, 0, 0.255, -0.018, 0.837, 0.277, 0.778);
      put('head', point, coat, 0, 0.47, -0.108, 0.493, 0.429, 0.502, -0.535);
      put('head', prism, mask, 0, -0.177, 0.259, 0.51, 0.392, 0.295);
      put('head', prism, dark, 0, -0.145, 0.383, 0.251, 0.114, 0.07);
      put('head', prism, trim, 0, 0.23, 0.372, 0.218, 0.374, 0.139);
      put('head', radiance, eye, 0, 0.234, 0.442, 0.093, 0.19, 0.04);
      for (const s of sides) {
        put('head', prism, coat, s * 0.255, 0.151, 0.275, 0.439, 0.196, 0.218, 0, s * 0.24, s * 0.36);
        put('head', stripe, eye, s * 0.151, 0.023, 0.365, 0.241, 0.088, 0.062, 0, s * 0.29, s * 0.32);
        put('head', stripe, core, s * 0.122, 0.016, 0.399, 0.095, 0.044, 0.025, 0, s * 0.29, s * 0.32);
        put('head', prism, mask, s * 0.248, -0.124, 0.229, 0.286, 0.389, 0.212, 0, 0, -s * 0.61);
        put('head', point, trim, s * 0.118, -0.172, 0.392, 0.068, 0.14, 0.07, PI);
        const sweep = boss ? 1.02 : heavy ? 1.22 : 0.81;
        put('head', taper, trim, s * 0.39, 0.272, 0.039, 0.235, 0.361, 0.209, 0, 0, -s * sweep);
        put(
          'head',
          point,
          boss ? 0xffde77 : trim,
          s * (heavy ? 0.546 : 0.523),
          heavy ? 0.49 : 0.502,
          0.04,
          0.177,
          boss ? 0.497 : 0.333,
          0.172,
          0.12,
          0,
          s * (heavy ? 0.17 : -0.13),
        );
        if (boss) {
          put('head', point, sash, s * 0.214, 0.499, 0.119, 0.18, 0.43, 0.186, -0.191, 0, -s * 0.194);
          put('chest', prism, trim, s * 0.305, 0.397, -0.307, 0.219, 0.699, 0.203, 0.43, 0, -0.32 * s);
        }
      }
      if (boss) {
        // A crown of flame above the red ogre's horns.
        for (let i = -3; i <= 3; i++) {
          const x = sin(i * 0.349) * 0.887,
            y = cos(i * 0.349) * 0.851;
          put('halo', radiance, 0xff391f, x, y, 0, 0.291, i % 2 ? 0.584 : 0.814, 0.196, -0.27, 0, -i * 0.218);
          put('halo', radiance, core, x, y, 0.099, 0.142, 0.46, 0.1, -0.241, 0, -i * 0.218);
          put('halo', radiance, core, x, y, -0.099, 0.142, 0.46, 0.1, -0.241, 0, -i * 0.218);
          put('halo', glow, 0xff4c19, x, y, 0.057, 0.57, 0.92, 0.37);
        }
      }
    }
    for (const [group, count] of counts) group.capacity = max(group.capacity, count);
    return { bones, parts, width, friend, heavy, boss, size: styles[kind].size };
  }

  const models = new Map(Object.keys(styles).map((kind) => [kind, costume(kind)]));
  for (const batch of batches) {
    const mesh = new THREE.InstancedMesh(batch.geo, batch.material, batch.capacity * 40);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0, white);
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.count = 0;
    mesh.name = 'actors-' + batches.indexOf(batch);
    batch.mesh = mesh;
    scene.add(mesh);
  }

  const root = new Matrix4();
  function attach(bone, parent, x, y, z, rx, ry, rz, size = 1) {
    bone.multiplyMatrices(parent, transform(local, x, y, z, rx, ry, rz, size));
  }

  // The same rig matrices are reused for every actor of a kind. Sample
  // breathing and footfalls at a stable offset so a crowd isn't in lockstep.
  function pose(model, actor, time) {
    const { bones: b, friend, heavy, boss, width } = model;
    const { x, z, y = 0, yaw = 0, move = 0, attack = 0, dead = 0, hit = 0 } = actor;
    const id = String(actor.id);
    const offset = (id.charCodeAt(id.length - 1) || 0) * 2.39;
    const t = time + offset;
    const dash = actor.dash ? 1 : 0;
    const stride = max(move, dash),
      phase = time * (heavy ? 10 : 14) + offset;
    const step = sin(phase),
      bounce = abs(cos(phase)),
      breathe = sin(t * 3.5);
    const drive = sin(PI * attack);
    const strike = drive * drive;
    const swing = -sin(2 * PI * attack) * drive;
    const size = model.size * (1 - 0.985 * dead * dead);
    const hip = 0.815 + 0.022 * breathe + stride * (0.082 * bounce - 0.064) - 0.086 * strike - 0.145 * dash;
    const twist = 0.16 * stride * step + 0.94 * swing;
    const lean = 0.045 + stride * 0.25 + 0.34 * dash + 0.14 * strike - 0.23 * hit - 0.95 * dead;
    transform(root, x, y + dead * 0.34, z, 0, yaw, 0, size);
    transform(b.ground, x, 0.018, z, 0, yaw, 0, size / (1 + max(0, y) * 0.48));
    attach(b.chest, root, 0, hip, 0, lean, twist, stride * 0.058 * step + 0.18 * dead);
    attach(
      b.head,
      b.chest,
      0,
      0.998,
      0.03,
      -0.64 * lean - 0.06 + 0.024 * breathe,
      -0.67 * twist,
      -0.041 * step * stride,
    );

    for (const s of sides) {
      const leg = b['leg' + s],
        shin = b['shin' + s],
        foot = b['foot' + s];
      const arm = b['arm' + s],
        fist = b['fist' + s];
      // Two equal leg links, solved in the local sagittal plane. The planted
      // foot stays level while the opposite foot passes underneath the body.
      const pass = max(0, s * cos(phase)) * stride;
      const rise = 0.111 + 0.218 * pass + 0.07 * dash;
      const reach = s * (0.054 + 0.278 * stride * step + 0.112 * strike);
      const height = hip - rise;
      const bend = Math.acos(min(1, Math.hypot(height, reach) / 0.776));
      const side = s * (0.19 * width + 0.075 * strike);
      attach(leg, root, side, hip, 0, -Math.atan2(reach, height) - bend);
      attach(shin, leg, 0, -0.388, 0, bend * 2);
      attach(foot, root, side, rise, reach, pass * 0.52, s * 0.126);
      if (b['hem' + s])
        attach(
          b['hem' + s],
          b.chest,
          0.194 * s * width,
          0.102,
          -0.215,
          0.29 + 0.35 * stride + 0.13 * s * step * stride + 0.037 * breathe + 0.24 * strike,
          -0.27 * s,
          0.215 * s,
        );

      const extension = s === 1 ? strike : drive * max(0, cos(PI * attack));
      const guard = s === 1 ? 0 : strike;
      const run = 0.81 * s * stride * step * (1 - dash) * (1 - drive);
      attach(
        arm,
        b.chest,
        0.423 * s * width,
        0.515,
        0,
        run + 0.94 * dash - 1.49 * extension + 0.28 * guard + 0.075 * breathe,
        s * (0.83 * swing - 0.18 * extension),
        s * (0.23 + 0.037 * breathe + 0.32 * dash + 0.33 * drive + (heavy || friend ? 0.17 : 0)),
      );
      attach(
        fist,
        arm,
        0,
        -0.342,
        0,
        -0.7 - 0.39 * stride + 0.79 * dash + 0.64 * extension - 0.32 * guard,
        -0.19 * s,
        -0.06 * s,
        1 + 0.22 * extension + 0.08 * dash,
      );
    }
    if (b.cape0) {
      attach(
        b.cape0,
        b.chest,
        0,
        0.673,
        -0.262,
        0.43 + stride * 0.59 + 0.069 * sin(t * 5.21) + 0.2 * strike,
        -0.67 * twist,
        0.108 * sin(t * 4.1),
      );
      attach(b.cape1, b.cape0, 0, -0.33, 0, -0.193 + 0.149 * sin(t * 6.72), 0, 0.048 * step);
      attach(b.cape2, b.cape1, 0, -0.33, 0, -0.084 + 0.205 * sin(t * 6.72 - 1.64), 0, 0.082 * sin(t * 4.8));
    } else if (b.plumes) {
      attach(
        b.plumes,
        b.chest,
        0,
        0.485,
        -0.236,
        0.306 + stride * 0.56 + 0.06 * sin(t * 4.23),
        -0.36 * twist,
        0.118 * sin(t * 4.8),
      );
      attach(
        b.crown,
        b.head,
        0,
        0.357,
        -0.181,
        -0.18 * stride + 0.078 * sin(t * 7.23),
        0,
        0.08 * sin(t * 4.1),
      );
    } else if (friend) {
      attach(
        b.knot,
        b.head,
        0,
        0.52,
        -0.07,
        -0.21 - 0.27 * stride + 0.073 * sin(phase),
        0,
        0.15 * sin(t * 6),
      );
      attach(
        b.knotTail,
        b.chest,
        -0.04,
        0.669,
        -0.332,
        -0.47 + stride * 0.32,
        0.49 + 0.31 * sin(t * 6),
        0.45,
      );
      // Each silk section begins at the previous section's endpoint. The
      // travelling wave lags further behind toward the free end.
      let ox = 0.044,
        oy = 0.67,
        oz = -0.317;
      for (let i = 0; i < 9; i++) {
        const wave = time * 8.3 - i * 0.73 + offset;
        const pitch = -0.41 + 0.39 * stride + 0.21 * sin(wave) + 0.17 * drive;
        const turn = -0.43 + 0.47 * sin(0.58 * wave) - 0.61 * swing;
        attach(b['scarf' + i], b.chest, ox, oy, oz, pitch, turn, 0.49 * sin(wave * 0.82));
        ox -= 0.204 * cos(pitch) * sin(turn);
        oy += 0.204 * sin(pitch);
        oz -= 0.204 * cos(pitch) * cos(turn);
      }
    }
    if (b.tail0) {
      // The jaguar's tail follows a single arc from the waist, curling back
      // up at the tip. Every segment uses a chest-relative orientation.
      let ox = 0,
        oy = 0.1,
        oz = -0.23;
      for (let i = 0; i < 7; i++) {
        const sweep = 0.66 * sin(4 * t - i * 0.209) - 0.44 * twist;
        const curl = 0.567 + i * 0.423 + 0.131 * sin(6 * t - i * 0.254);
        attach(b['tail' + i], b.chest, ox, oy, oz, curl, sweep);
        ox -= 0.225 * sin(curl) * sin(sweep);
        oy -= 0.225 * cos(curl);
        oz -= 0.225 * sin(curl) * cos(sweep);
      }
    }
    if (boss) {
      const pulse = greek || mexica ? 0.03 * breathe : 0.042 * sin(12 * t);
      attach(
        b.halo,
        b.chest,
        0,
        1.012 + 0.065 * breathe,
        -0.4,
        -0.17,
        0,
        0.14 * sin(t * 2),
        1 + pulse + 0.113 * strike,
      );
    }
  }

  return function drawActors(actors, timeSeconds) {
    for (const { mesh } of batches) mesh.count = 0;
    for (const actor of actors) {
      const model = models.get(actor.kind);
      if (!model || actor.dead >= 1) continue;
      pose(model, actor, timeSeconds);
      const brightness = min(1, (actor.hit || 0) * 0.92 + (actor.dash ? 0.035 : 0));
      for (const { pose, shape, color, matrix } of model.parts) {
        const mesh = shape.mesh;
        const index = mesh.count++;
        mesh.setMatrixAt(index, world.multiplyMatrices(pose, matrix));
        mesh.setColorAt(
          index,
          brightness && shape !== shade ? flash.copy(color).lerp(white, brightness) : color,
        );
      }
    }
    for (const { mesh } of batches) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      for (const attribute of [mesh.instanceMatrix, mesh.instanceColor]) {
        attribute.clearUpdateRanges();
        attribute.addUpdateRange(0, mesh.count * attribute.itemSize);
        attribute.needsUpdate = true;
      }
    }
  };
}
