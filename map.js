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
function buildChart() {
  const el = (id) => document.getElementById(id);
  const countries = Object.keys(shapes);
  el('land').innerHTML = countries
    .map((c) => '<path id="land-' + c + '" d="' + outline(shapes[c]) + '" fill-rule="evenodd"/>')
    .join('');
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
    [-58, -16, '南アメリカ'],
    [18, 65, 'ヨーロッパ'],
    [22, 6, 'アフリカ'],
    [89, 54, 'アジア'],
    [134, -26, 'オセアニア'],
    [-137, 4, '太平洋'],
    [-31, 13, '大西洋'],
    [78, -14, 'インド洋'],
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
    top = height / 2 - 360 * scale + pixelY + (zoom === 1 ? 10 : 0);
    world.classList.toggle('enlarged', zoom > 1.5);
    world.style.transform = 'translate(' + left + 'px,' + top + 'px) scale(' + scale + ')';
    zoomIn.disabled = zoom >= 10;
    zoomOut.disabled = zoom <= 1;
    const projected = events
      .map((event) => {
        const [x, y] = project(event.lon, event.lat);
        return { x: left + x * scale, y: top + y * scale, event };
      })
      .sort(
        (a, b) =>
          Number(b.event === selected) - Number(a.event === selected) ||
          Number(playable(b.event)) - Number(playable(a.event)),
      );
    const groups = groupPins(projected, width < 600 ? 29 : 25);
    const fragment = document.createDocumentFragment();
    let label;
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

  function reset() {
    width = view.clientWidth;
    height = view.clientHeight;
    base = Math.min(width / 1440, (height - 30) / 660);
    zoom = 1;
    pixelX = pixelY = 0;
    draw();
  }
  function focus(x, y, k) {
    zoom = clamp(k, 1, 10);
    pixelX = (720 - x) * base * zoom;
    pixelY = (360 - y) * base * zoom;
    draw();
  }
  function zoomAt(k, x = width / 2, y = height / 2) {
    const ratio = clamp(k, 1, 10) / zoom;
    pixelX = (pixelX + width / 2 - x) * ratio - width / 2 + x;
    pixelY = (pixelY + height / 2 - y) * ratio - height / 2 + y;
    zoom = clamp(k, 1, 10);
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
    if (view.clientWidth !== width || view.clientHeight !== height) reset();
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
  return { update, reset };
}
