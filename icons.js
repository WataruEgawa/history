const paths = {
  people:
    'M15 21v-2a6 6 0 0 0-12 0v2M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M17 4a3.5 3.5 0 0 1 0 6.5M17 14q5 1 5 7',
  map: 'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15',
  list: 'M7 4v16M4 6h6m-6 6h6m-6 6h6M14 6h7m-7 6h7m-7 6h7',
  quiz: 'M2 9l10-6 10 6-10 6zM6 12v5q6 5 12 0v-5m4-3v8',
  search: 'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  save: 'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2q-2 1-2 3m0 3h.01',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  next: 'm9 5 7 7-7 7',
  prev: 'm15 5-7 7 7 7',
  down: 'm6 9 6 6 6-6',
  pin: 'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0M14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  plus: 'M5 12h14m-7-7v14',
  minus: 'M5 12h14',
  close: 'M5 5l14 14M5 19 19 5',
  fit: 'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20',
  layers: 'm2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
  external: 'M14 3h7v7M21 3 10 14M9 5H4v15h15v-6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  compare: 'M3 4h7v16H3zM14 4h7v16h-7z',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  check: 'm4 12 5 5L20 6',
};
export function icon(key) {
  return '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="' + paths[key] + '"/></svg>';
}
export function addIcons() {
  document
    .querySelectorAll('[data-icon]')
    .forEach((el) => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)));
}
