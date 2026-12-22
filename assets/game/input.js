const $ = (id) => document.getElementById(id);
export function controls(signal, playing, skip) {
  const listen = (el, type, handler) => el.addEventListener(type, handler, { signal });
  const keys = new Set(),
    held = new Map(),
    taps = new Set();
  const actions = { KeyJ: 'attack', Space: 'dash', KeyK: 'burst' };
  const pad = $('pad'),
    nub = $('nub');
  let stick = null,
    x = 0,
    z = 0;
  listen(window, 'keydown', (e) => {
    if ($('modal').open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!playing()) {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        skip();
      }
      return;
    }
    if (
      !(
        actions[e.code] ||
        ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)
      )
    )
      return;
    e.preventDefault();
    keys.add(e.code);
    if (!e.repeat && actions[e.code]) taps.add(actions[e.code]);
  });
  listen(window, 'keyup', (e) => keys.delete(e.code));
  listen($('play'), 'contextmenu', (e) => e.preventDefault());
  for (const action of Object.values(actions)) {
    const button = $(action);
    listen(button, 'pointerdown', (e) => {
      if (!playing() || e.button !== 0) return;
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      held.set(e.pointerId, action);
      taps.add(action);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      listen(button, type, (e) => held.delete(e.pointerId));
  }
  function move(e) {
    if (stick !== e.pointerId) return;
    const rect = pad.getBoundingClientRect(),
      delta = rect.width * 0.32;
    const dx = e.clientX - rect.left - rect.width * 0.5,
      dz = e.clientY - rect.top - rect.height * 0.5;
    const d = Math.max(delta, Math.hypot(dx, dz));
    x = dx / d;
    z = dz / d;
    nub.style.transform = 'translate(' + x * delta + 'px,' + z * delta + 'px)';
  }
  listen(pad, 'pointerdown', (e) => {
    if (stick !== null || !playing()) return;
    pad.setPointerCapture(e.pointerId);
    stick = e.pointerId;
    move(e);
  });
  listen(pad, 'pointermove', move);
  function center() {
    x = z = 0;
    stick = null;
    nub.style.transform = 'none';
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    listen(pad, type, (e) => {
      if (stick === e.pointerId) center();
    });
  const down = (a, b) => Number(keys.has(a) || keys.has(b));
  return {
    reset() {
      keys.clear();
      taps.clear();
      held.clear();
      center();
    },
    read() {
      const input = {
        x: x + down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'),
        z: z + down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp'),
        attack: taps.has('attack') || keys.has('KeyJ') || [...held.values()].includes('attack'),
        dash: taps.has('dash'),
        burst: taps.has('burst'),
      };
      taps.clear();
      return input;
    },
  };
}
