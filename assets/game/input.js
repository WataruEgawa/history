const $ = (id) => document.getElementById(id);
export function controls(signal, playing, skip) {
  const listen = (el, type, handler, options = {}) =>
    el.addEventListener(type, handler, { signal, ...options });
  const keys = new Set(),
    presses = new Set(),
    active = new Map();
  const actions = {
    KeyJ: 'attack',
    Space: 'dash',
    KeyK: 'burst',
    KeyL: 'skill',
    Digit1: 'mend',
    Digit2: 'ward',
    Digit3: 'haste',
  };
  const play = $('play'),
    pad = $('pad'),
    nub = $('nub');
  // Limit gesture handling to live play. A menu, the map and the opening
  // keep the browser's normal zoom and scrolling behaviour.
  const inBattle = () =>
    !signal.aborted && !play.hidden && playing() && !document.querySelector('dialog[open]');
  const syncGestures = () => play.classList.toggle('battle-input', inBattle());
  syncGestures();
  const blocking = { capture: true, passive: false };
  const preventZoom = (e) => {
    if (e.cancelable && inBattle()) e.preventDefault();
  };
  // Safari can send gesture events to the document independently of the
  // touch stream. Desktop trackpads can send a modified wheel instead.
  for (const type of ['gesturestart', 'gesturechange', 'gestureend'])
    listen(window, type, preventZoom, blocking);
  listen(
    window,
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) preventZoom(e);
    },
    blocking,
  );
  listen(play, 'dblclick', preventZoom, blocking);
  let lastTap = null;
  function pinch(e) {
    if (e.touches.length > 1 || (e.scale != null && e.scale !== 1)) {
      lastTap = null;
      preventZoom(e);
    }
  }
  listen(play, 'touchstart', pinch, blocking);
  listen(play, 'touchmove', pinch, blocking);
  listen(
    play,
    'touchend',
    (e) => {
      // The action already fired on touchstart. Suppress only the second
      // nearby tap's default zoom, preserving the menu's native click.
      if (e.touches.length || e.changedTouches.length !== 1 || e.target.closest('#pause') || !inBattle()) {
        lastTap = null;
        return;
      }
      const { clientX: x, clientY: y } = e.changedTouches[0];
      if (lastTap && e.timeStamp - lastTap.time < 350 && Math.hypot(x - lastTap.x, y - lastTap.y) < 48)
        preventZoom(e);
      lastTap = { time: e.timeStamp, x, y };
    },
    blocking,
  );
  let stick = null,
    x = 0,
    z = 0;
  function center() {
    x = z = 0;
    stick = null;
    nub.style.transform = 'none';
  }
  function release(id) {
    active.delete(id);
    if (stick === id) center();
  }
  function reset() {
    lastTap = null;
    syncGestures();
    keys.clear();
    presses.clear();
    active.clear();
    center();
  }
  listen(window, 'keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
    // Keep native keyboard navigation and activation on focused UI controls.
    if (e.target.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
    if ((e.code === 'Space' || e.code === 'Enter') && e.target.closest?.('button, a, summary')) return;
    if (!playing()) {
      // The briefing contains native disclosure controls and a return link.
      if ((e.code === 'Enter' || e.code === 'Space') && !e.target.closest?.('summary, a, button')) {
        e.preventDefault();
        skip();
      }
      return;
    }
    if (
      !actions[e.code] &&
      !['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)
    )
      return;
    e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (actions[e.code]) presses.add(actions[e.code]);
  });
  listen(window, 'keyup', (e) => keys.delete(e.code), { capture: true });
  listen(play, 'contextmenu', (e) => e.preventDefault());
  function move(id, contact) {
    if (id !== stick) return;
    const rect = pad.getBoundingClientRect(),
      travel = rect.width * 0.32;
    if (!travel || !rect.height) {
      release(id);
      return;
    }
    const dx = contact.clientX - rect.left - rect.width * 0.5,
      dz = contact.clientY - rect.top - rect.height * 0.5;
    const distance = Math.hypot(dx, dz);
    // Ignore motion from small changes of finger pressure near the centre.
    const mag = Math.max(0, Math.min(1, (distance / travel - 0.14) / 0.86));
    x = (dx * mag) / (distance || 1);
    z = (dz * mag) / (distance || 1);
    nub.style.transform = 'translate(' + x * travel + 'px,' + z * travel + 'px)';
  }
  function start(id, action, contact) {
    if (!playing()) return;
    if (action === 'pad') {
      if (stick !== null) return;
      stick = id;
      move(id, contact);
    } else presses.add(action);
    active.set(id, action);
  }

  // Touch identifiers and pointer identifiers are separate namespaces. Use
  // the live touch list on iOS so a swallowed end event is recovered on the
  // next finger change, without cancelling a simultaneous held attack.
  const nativeTouch = 'ontouchstart' in window;
  const devices = ['pad', ...Object.values(actions)];
  if (nativeTouch) {
    const reconcile = (e) => {
      const live = new Set(Array.from(e.touches, (t) => 't' + t.identifier));
      for (const id of active.keys()) if (typeof id === 'string' && !live.has(id)) release(id);
      if (e.type === 'touchend' || e.type === 'touchcancel') {
        for (const t of e.changedTouches) release('t' + t.identifier);
        return;
      }
      for (const t of e.changedTouches) {
        const id = 't' + t.identifier;
        if (e.type === 'touchstart') {
          const button = t.target.closest?.('#pad,.skill,.consumable');
          if (button && devices.includes(button.id)) {
            release(id);
            start(id, button.id, t);
          }
        } else move(id, t);
      }
    };
    for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel'])
      listen(window, type, reconcile, { capture: true, passive: true });
  }
  for (const action of devices) {
    const el = $(action);
    listen(el, 'pointerdown', (e) => {
      if ((nativeTouch && e.pointerType === 'touch') || e.button !== 0 || !playing()) return;
      e.preventDefault();
      release(e.pointerId);
      start(e.pointerId, action, e);
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* window listeners still see the release */
      }
    });
  }
  listen(
    window,
    'pointermove',
    (e) => {
      if (!active.has(e.pointerId)) return;
      if (e.buttons === 0) release(e.pointerId);
      else move(e.pointerId, e);
    },
    { capture: true },
  );
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    listen(window, type, (e) => release(e.pointerId), { capture: true });
  listen(
    window,
    'pointerout',
    (e) => {
      if (e.relatedTarget === null && e.pointerType === 'mouse') release(e.pointerId);
    },
    { capture: true },
  );
  for (const event of ['blur', 'pagehide', 'orientationchange', 'resize']) listen(window, event, reset);
  listen(document, 'visibilitychange', reset);
  signal.addEventListener('abort', reset, { once: true });
  const down = (a, b) => Number(keys.has(a) || keys.has(b));
  return {
    reset,
    held(action) {
      return (
        [...active.values()].includes(action) ||
        Object.keys(actions).some((key) => actions[key] === action && keys.has(key))
      );
    },
    read() {
      // The first simulation tick also covers the transition out of a cutscene.
      if (!play.classList.contains('battle-input')) syncGestures();
      const input = {
        pad: stick !== null,
        x: x + down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'),
        z: z + down('KeyS', 'ArrowDown') - down('KeyW', 'ArrowUp'),
        attack: presses.has('attack') || keys.has('KeyJ') || [...active.values()].includes('attack'),
        dash: presses.has('dash'),
        burst: presses.has('burst'),
        skill: presses.has('skill'),
        item: ['mend', 'ward', 'haste'].find((id) => presses.has(id)),
      };
      presses.clear();
      return input;
    },
  };
}
