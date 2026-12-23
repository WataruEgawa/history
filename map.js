import shapes from './data/world.js';
import { country, dateLabel } from './atlas.js';
import { playable, banner } from './assets/game/routes.js';

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
// A gently curved projection. Pins, graticule and polygons use the same transform.
export function project(lon, lat) {
  return [720 + lon * 3.88 * (1 - 0.23 * (lat / 90) ** 2), 406 - lat * 4.4];
}
function outline(rings) {
  return rings
    .map((points) => {
      let path = 'M';
      for (let j = 0; j < points.length; j += 2) {
        const [x, y] = project(points[j] / 10, points[j + 1] / 10);
        path += Math.round(x * 10) / 10 + ',' + Math.round(y * 10) / 10 + ' ';
      }
      return path + 'Z';
    })
    .join('');
}
// One continuous painted sheet for all the countries. The same ink runs
// under the borders at every zoom, while the coastline stays a vector path.
function engraving() {
  let seed = 431947;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const sheet = document.createElement('canvas');
  sheet.width = 1440;
  sheet.height = 720;
  const pen = sheet.getContext('2d');
  const base = pen.createLinearGradient(190, 8, 390, 693);
  for (const [stop, tint] of [
    [0, '#a68c59'],
    [0.24, '#ead7a0'],
    [0.61, '#d3b473'],
    [0.9, '#bd9254'],
    [1, '#94673b'],
  ])
    base.addColorStop(stop, tint);
  pen.fillStyle = base;
  pen.fillRect(0, 0, 1440, 720);
  const tile = document.createElement('canvas');
  const ink = tile.getContext('2d');
  // Coarse mottling, fibres and fine plate grain.
  for (const [cols, rows, strength] of [
    [22, 12, 0.28],
    [83, 63, 0.24],
    [214, 174, 0.21],
    [427, 680, 0.17],
  ]) {
    tile.width = cols;
    tile.height = rows;
    const pic = ink.createImageData(cols, rows);
    for (let i = 0; i < pic.data.length; i += 4) {
      const v = random();
      pic.data[i] = 233 * v + 22;
      pic.data[i + 1] = 198 * v + 26;
      pic.data[i + 2] = 150 * v + 21;
      pic.data[i + 3] = 255;
    }
    ink.putImageData(pic, 0, 0);
    pen.globalCompositeOperation = 'overlay';
    pen.globalAlpha = strength;
    pen.drawImage(tile, 0, 0, 1440, 720);
  }
  pen.globalAlpha = 1;
  pen.globalCompositeOperation = 'source-over';
  // Traditional hachures follow the major mountain belts. These are
  // illustrative relief marks, independent of the political boundaries.
  const ridges = [
    [
      [-139, 60],
      [-125, 55],
      [-111, 43],
      [-109, 30],
      [-103, 24],
      [-98, 19],
    ],
    [
      [-74, 7],
      [-77, -7],
      [-69, -22],
      [-70, -44],
      [-72, -50],
    ],
    [
      [-84, 35],
      [-76, 42],
      [-70, 46],
    ],
    [
      [5, 45],
      [11, 47],
      [17, 46],
    ],
    [
      [-5, 31],
      [5, 35],
    ],
    [
      [39, 14],
      [36, -1],
      [34, -12],
    ],
    [
      [45, 38],
      [51, 34],
      [59, 30],
    ],
    [
      [69, 37],
      [79, 32],
      [89, 28],
      [95, 29],
    ],
    [
      [78, 42],
      [91, 44],
      [99, 49],
    ],
    [
      [57, 53],
      [60, 65],
    ],
    [
      [101, 26],
      [103, 34],
      [111, 40],
    ],
    [
      [146, -37],
      [150, -26],
    ],
  ];
  for (const chain of ridges) {
    for (let j = 1; j < chain.length; j++) {
      const [x, y] = project(...chain[j - 1]),
        [u, v] = project(...chain[j]);
      const count = Math.ceil(Math.hypot(u - x, v - y) * 0.65);
      for (let k = 0; k < count; k++) {
        const px = x + ((u - x) * k) / count + (random() - 0.5) * 11;
        const py = y + ((v - y) * k) / count + (random() - 0.5) * 8;
        const w = 2 + random() * 5;
        pen.fillStyle = '#5634183b';
        pen.beginPath();
        pen.moveTo(px, py - w);
        pen.lineTo(px + w * 0.91, py);
        pen.lineTo(px - w * 0.22, py + 1);
        pen.fill();
        pen.strokeStyle = '#fff5c575';
        pen.lineWidth = 0.85;
        pen.beginPath();
        pen.moveTo(px - w, py);
        pen.lineTo(px, py - w);
        pen.stroke();
      }
    }
  }
  return sheet.toDataURL('image/jpeg', 0.9);
}

function decorate(chart) {
  chart.querySelector('defs').insertAdjacentHTML(
    'beforeend',
    `
    <pattern id="engraving" patternUnits="userSpaceOnUse" width="1440" height="720">
      <rect width="1440" height="720" fill="url(#earth)"/>
      <image width="1440" height="720" href="${engraving()}"/>
    </pattern>`,
  );
  // Paint the texture once. A patterned <use href="#land"> tiles the entire
  // painting for each country separately on every map interaction.
  const plate = document.createElementNS(chart.namespaceURI, 'path');
  plate.id = 'plate';
  plate.setAttribute('fill', 'url(#engraving)');
  plate.setAttribute('fill-rule', 'evenodd');
  plate.setAttribute(
    'd',
    Array.from(chart.querySelectorAll('#land path'), (path) => path.getAttribute('d')).join(''),
  );
  chart.querySelector('use:last-of-type').replaceWith(plate);
  chart
    .querySelector('defs')
    .insertAdjacentHTML(
      'beforeend',
      '<clipPath id="mainland"><use href="#plate" clip-rule="evenodd"/></clipPath>',
    );
  const bearings = [];
  for (const [cx, cy, r] of [
    [202, 479, 107],
    [606, 328, 54],
    [960, 587, 70],
    [1337, 242, 48],
  ]) {
    const lines = [];
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      lines.push('M0 0L' + Math.round(Math.cos(a) * r * 2.87) + ' ' + Math.round(Math.sin(a) * r * 2.87));
    }
    bearings.push(`<g transform="translate(${cx} ${cy})">
      <path d="${lines.join('')}"/><circle r="${r}"/><circle r="${r * 0.86}" stroke-dasharray="2 6"/>
      <circle r="6"/><circle r="3" fill="currentColor"/></g>`);
  }
  chart.querySelector('#grid').insertAdjacentHTML('afterend', `<g id="bearings">${bearings.join('')}</g>`);
}

function buildChart() {
  const el = (id) => document.getElementById(id);
  const countries = Object.keys(shapes);
  el('land').innerHTML = countries
    .map((c) => '<path id="land-' + c + '" d="' + outline(shapes[c]) + '" fill-rule="evenodd"/>')
    .join('');
  decorate(el('chart'));
  el('places').innerHTML = countries
    .map(
      (c) => '<use data-country="' + c + '" href="#land-' + c + '"><title>' + country(c) + '</title></use>',
    )
    .join('');
  let grid = '';
  for (let lon = -180; lon <= 180; lon += 15) {
    let line = '';
    for (let lat = -90; lat <= 91; lat += 2) line += project(lon, lat).join(',') + ' ';
    grid += '<polyline points="' + line + '"/>';
  }
  for (let lat = -75; lat <= 90; lat += 15) {
    const y = project(0, lat)[1];
    grid += '<path d="M-250 ' + y + 'h1940"/>';
  }
  el('grid').innerHTML = grid;
  const labels = [
    [-103, 49, '北アメリカ'],
    [-57, -20, '南アメリカ'],
    [25, 64, 'ヨーロッパ'],
    [22, 6, 'アフリカ'],
    [89, 54, 'アジア'],
    [134, -26, 'オセアニア'],
    [-137, 10, '太平洋'],
    [-31, 13, '大西洋'],
    [78, -18, 'インド洋'],
  ];
  el('names').innerHTML = labels
    .map(([lon, lat, name]) => {
      const [x, y] = project(lon, lat);
      return (
        '<text class="' +
        (name.endsWith('洋') ? 'sea' : '') +
        '" x="' +
        x +
        '" y="' +
        y +
        '">' +
        name +
        '</text>'
      );
    })
    .join('');
}

// Group pins in screen pixels, without moving the actual event locations.
export function groupPins(points, minDistance) {
  const groups = [];
  for (const pin of points) {
    const group = groups.find((g) => Math.hypot(pin.x - g.x, pin.y - g.y) < minDistance);
    if (group) group.items.push(pin.event);
    else groups.push({ ...pin, items: [pin.event] });
  }
  return groups;
}

export function initMap({ pick, chooseGroup, chooseCountry }) {
  buildChart();
  const view = document.querySelector('#viewport');
  const world = document.querySelector('#world');
  const pins = document.querySelector('#pins');
  const names = [...world.querySelectorAll('#names text')].map((node) => ({
    node,
    x: Number(node.getAttribute('x')),
    y: Number(node.getAttribute('y')),
    letters: node.textContent.length,
    sea: node.classList.contains('sea'),
  }));
  const zoomIn = document.querySelector('#in');
  const zoomOut = document.querySelector('#out');
  let width, height, base, scale, left, top;
  let events = [],
    selected,
    selectedCountry;
  let pixelX = 0,
    pixelY = 0,
    zoom = 1;
  const pointers = new Map();
  let gesture,
    drag = false;

  function draw() {
    scale = base * zoom;
    const maxX = Math.max(0, 720 * scale - width / 2) + 60;
    const maxY = Math.max(0, 360 * scale - height / 2) + 55;
    pixelX = clamp(pixelX, -maxX, maxX);
    pixelY = clamp(pixelY, -maxY, maxY);
    if (zoom === 1) pixelX = pixelY = 0;
    left = width / 2 - 720 * scale + pixelX;
    top = height / 2 - 343 * scale + pixelY + (zoom === 1 ? Math.min(8, height * 0.019) : 0);
    world.classList.toggle('enlarged', zoom > 1.5);
    world.style.transform = 'translate(' + left + 'px,' + top + 'px) scale(' + scale + ')';
    zoomIn.disabled = zoom >= 10;
    zoomOut.disabled = zoom <= 1;
    const projected = (pins.hidden ? [] : events)
      .map((event) => {
        const [x, y] = project(event.lon, event.lat);
        return { x: left + x * scale, y: top + y * scale, event };
      })
      .sort(
        (a, b) =>
          Number(b.event === selected) - Number(a.event === selected) ||
          Number(playable(b.event)) - Number(playable(a.event)),
      );
    const groups = groupPins(projected, width < 600 ? 32 : 29);
    // Keep lettering clear of event markers even as nearby records regroup.
    if (zoom <= 1.5) {
      const size = clamp(11 / scale, 20, 40);
      for (const name of names) {
        const x = left + name.x * scale,
          y = top + (name.y - size * 0.42) * scale;
        const half = (size + (name.sea ? 7 : 3)) * name.letters * scale * 0.5;
        const obscured = groups.some(
          (g) => Math.abs(x - g.x) < half + 11 && Math.abs(y - g.y) < size * scale * 0.5 + 12,
        );
        name.node.style.visibility = obscured ? 'hidden' : 'visible';
        name.node.style.fontSize = size + 'px';
      }
    }
    const fragment = document.createDocumentFragment();
    let label;
    const tags = [];
    for (const { x, y, event, items } of groups) {
      if (x < -25 || x > width + 25 || y < -25 || y > height + 25) continue;
      const pin = document.createElement('button');
      const isSelected = event === selected;
      pin.className = 'pin' + (isSelected ? ' current' : '') + (items.length > 1 ? ' group' : '');
      const hasBattle = items.some(playable);
      if (hasBattle) pin.classList.add('battle-pin');
      pin.style.left = x + 'px';
      pin.style.top = y + 'px';
      pin.title = items
        .map(
          (e) => (playable(e) ? '参戦可能　' : '') + dateLabel(e) + ' ' + country(e.country) + '・' + e.title,
        )
        .join('\n');
      pin.setAttribute('aria-label', pin.title);
      pin.setAttribute('aria-pressed', String(isSelected));
      pin.dataset.pin = event.id;
      const dot = document.createElement('span');
      if (hasBattle) dot.innerHTML = banner;
      if (items.length > 1) {
        if (hasBattle) {
          const count = document.createElement('small');
          count.textContent = items.length;
          dot.append(count);
        } else dot.textContent = items.length;
      }
      pin.append(dot);
      if (hasBattle && !isSelected && !selected) {
        const fits = (ty) =>
          ty > 60 &&
          ty < height - 53 &&
          groups.every((g) => g.event === event || Math.abs(g.x - x) > 39 || Math.abs(g.y - ty) > 23) &&
          tags.every((g) => Math.abs(g.x - x) > 46 || Math.abs(g.y - ty) > 18);
        const ty = [y + 26, y - 26].find(fits);
        if (ty && x > 25 && x < width - 25) {
          const tag = document.createElement('b');
          tag.className = 'pin-tag';
          tag.style.top = ty - y + 8 + 'px';
          tag.textContent = '参戦可';
          tag.setAttribute('aria-hidden', 'true');
          pin.append(tag);
          tags.push({ x, y: ty });
        }
      }
      pin.onclick = () => (items.length > 1 ? chooseGroup(items) : pick(event));
      fragment.append(pin);
      if (isSelected) {
        label = document.createElement('div');
        label.className = playable(event) ? 'map-label battle-label' : 'map-label';
        label.textContent = event.title;
        const half = Math.min(84, (width < 740 ? 10 : 14) + event.title.length * (width < 740 ? 6 : 7));
        const center = clamp(x, half + 4, width - half - 4);
        label.style.left = center + 'px';
        label.style.setProperty('--tip', x - center + 'px');
        label.style.top = (y < 98 ? y + 23 : y - 24) + 'px';
        if (y < 98) label.classList.add('below');
      }
    }
    if (label) fragment.append(label);
    const focused = document.activeElement?.dataset.pin;
    pins.replaceChildren(fragment);
    if (focused) pins.querySelector('[data-pin="' + focused + '"]')?.focus({ preventScroll: true });
  }

  function reset(preserveFocus = false) {
    const target =
      preserveFocus === true && zoom > 1 ? [(width / 2 - left) / scale, (height / 2 - top) / scale] : null;
    width = view.clientWidth;
    height = view.clientHeight;
    // In landscape the filters sit on the left next to Alaska.
    const compact = height < 340 && width > 570;
    const padding = compact ? 18 : width < 600 ? 82 : 56;
    base = Math.min((width - (compact ? 180 : 8)) / 1440, Math.max(1, height - padding) / 644);
    if (target) return focus(...target, zoom);
    zoom = 1;
    pixelX = pixelY = 0;
    draw();
  }
  function focus(x, y, k) {
    zoom = clamp(k, 1, 22);
    pixelX = (720 - x) * base * zoom;
    pixelY = (343 - y) * base * zoom;
    draw();
  }
  function zoomAt(k, x = width / 2, y = height / 2) {
    const ratio = clamp(k, 1, 22) / zoom;
    pixelX = (pixelX + width / 2 - x) * ratio - width / 2 + x;
    pixelY = (pixelY + height / 2 - y) * ratio - height / 2 + y;
    zoom = clamp(k, 1, 22);
    draw();
  }
  function zoomArea() {
    if (!events.length) return reset();
    const coords = events.map((e) => project(e.lon, e.lat));
    const xs = coords.map((c) => c[0]),
      ys = coords.map((c) => c[1]);
    const x1 = Math.min(...xs),
      x2 = Math.max(...xs),
      y1 = Math.min(...ys),
      y2 = Math.max(...ys);
    if (x2 - x1 > 1100) return reset();
    focus(
      (x1 + x2) / 2,
      (y1 + y2) / 2,
      Math.min(4, (width - 85) / (base * (x2 - x1 + 20)), (height - 160) / (base * (y2 - y1 + 20))),
    );
  }
  // Fit a present-day country. Small detached parts such as overseas
  // territories do not pull the frame away from the main landmass.
  function frame(code) {
    const parts = (shapes[code] || []).map((points) => {
      const xs = [],
        ys = [];
      for (let j = 0; j < points.length; j += 2) {
        const [x, y] = project(points[j] / 10, points[j + 1] / 10);
        xs.push(x);
        ys.push(y);
      }
      const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      return { box, size: (box[2] - box[0]) * (box[3] - box[1]) };
    });
    if (!parts.length) return zoomArea();
    const largest = parts.reduce((a, b) => (b.size > a.size ? b : a));
    const span = Math.max(largest.box[2] - largest.box[0], largest.box[3] - largest.box[1]);
    const [x1, y1, x2, y2] = parts
      .filter(
        ({ box, size }) =>
          size >= largest.size * 0.06 &&
          box[0] < largest.box[2] + span * 0.6 &&
          box[2] > largest.box[0] - span * 0.6 &&
          box[1] < largest.box[3] + span * 0.6 &&
          box[3] > largest.box[1] - span * 0.6,
      )
      .reduce(
        (a, { box }) => [
          Math.min(a[0], box[0]),
          Math.min(a[1], box[1]),
          Math.max(a[2], box[2]),
          Math.max(a[3], box[3]),
        ],
        largest.box,
      );
    focus(
      (x1 + x2) / 2,
      (y1 + y2) / 2,
      clamp(
        Math.min((width - 60) / (base * (x2 - x1 + 4)), Math.max(90, height - 150) / (base * (y2 - y1 + 4))),
        1,
        14,
      ),
    );
  }
  function inView(event) {
    if (zoom <= 1) return true;
    const [x, y] = project(event.lon, event.lat);
    const px = left + x * scale,
      py = top + y * scale;
    return px >= 0 && px <= width && py >= 0 && py <= height;
  }
  function update(items, active, code, mode) {
    events = items;
    selected = active;
    selectedCountry = code || active?.country;
    const present = new Set(events.map((e) => e.country));
    document.querySelectorAll('#places use').forEach((shape) => {
      shape.classList.toggle('present', present.has(shape.dataset.country));
      shape.classList.toggle('active', shape.dataset.country === selectedCountry);
    });
    if (mode === 'world') return reset();
    if (mode === 'area') return zoomArea();
    if (active && zoom > 1 && mode !== 'stay') {
      const [x, y] = project(active.lon, active.lat);
      return focus(x, y, zoom);
    }
    draw();
  }
  reset();
  new ResizeObserver(() => {
    if (view.clientWidth !== width || view.clientHeight !== height) reset(true);
  }).observe(view);
  zoomIn.onclick = () => zoomAt(zoom * 1.55);
  zoomOut.onclick = () => zoomAt(zoom / 1.55);
  document.querySelector('#fit').onclick = reset;

  function startGesture() {
    const [a, b] = pointers.values();
    if (!a) return;
    gesture = { x: a.x, y: a.y, left: pixelX, top: pixelY, zoom };
    if (b) gesture.distance = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
  }
  view.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) drag = false;
    startGesture();
  });
  view.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const [a, b] = pointers.values();
    if (!drag && !b && Math.hypot(a.x - gesture.x, a.y - gesture.y) < 6) return;
    drag = true;
    view.setPointerCapture(e.pointerId);
    if (b) {
      const rect = view.getBoundingClientRect();
      const ratio = Math.hypot(b.x - a.x, b.y - a.y) / gesture.distance;
      zoomAt(gesture.zoom * ratio, (a.x + b.x) / 2 - rect.left, (a.y + b.y) / 2 - rect.top);
    } else if (zoom > 1) {
      pixelX = gesture.left + a.x - gesture.x;
      pixelY = gesture.top + a.y - gesture.y;
      draw();
    }
  });
  function endGesture(e) {
    pointers.delete(e.pointerId);
    startGesture();
  }
  window.addEventListener('pointerup', endGesture);
  window.addEventListener('pointercancel', endGesture);
  window.addEventListener('blur', () => {
    pointers.clear();
    drag = false;
    gesture = null;
  });
  view.addEventListener(
    'click',
    (e) => {
      if (drag && e.detail !== 0) {
        e.stopPropagation();
        return;
      }
      const code = e.target.closest('[data-country]')?.dataset.country;
      if (code) chooseCountry(code);
    },
    true,
  );
  view.addEventListener(
    'wheel',
    (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const rect = view.getBoundingClientRect();
      zoomAt(zoom * Math.exp(-e.deltaY * 0.006), e.clientX - rect.left, e.clientY - rect.top);
    },
    { passive: false },
  );
  view.addEventListener('keydown', (e) => {
    const deltas = { ArrowLeft: [65, 0], ArrowRight: [-65, 0], ArrowDown: [0, -65], ArrowUp: [0, 65] };
    if (e.key === '+' || e.key === '=') zoomAt(zoom * 1.55);
    else if (e.key === '-') zoomAt(zoom / 1.55);
    else if (e.key === 'Home') reset();
    else if (deltas[e.key] && zoom > 1) {
      pixelX += deltas[e.key][0];
      pixelY += deltas[e.key][1];
      draw();
    } else return;
    e.preventDefault();
  });
  return {
    update,
    frame,
    inView,
    reset,
    locate(lon, lat, span) {
      const [x, y] = project(lon, lat);
      focus(
        x,
        y,
        Math.max(2, Math.min(22, Math.min(width * 0.84, height * 1.2) / (Math.max(5, span) * 3.88 * base))),
      );
    },
  };
}
