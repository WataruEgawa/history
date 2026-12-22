import v1 from './volume-1.js';
import v2 from './volume-2.js';
import v3 from './volume-3.js';
import v4 from './volume-4.js';
import v5 from './volume-5.js';
import v6 from './volume-6.js';
import v7 from './volume-7.js';
import v8 from './volume-8.js';
export function notes(themes) {
  return [v1, v2, v3, v4, v5, v6, v7, v8].flatMap((volume) =>
    volume.map(([id, year, approx, country, place, lat, lon, theme, stars, title, text, revision]) => ({
      id,
      year,
      approx: Boolean(approx),
      country,
      place,
      lat,
      lon,
      theme: themes[theme],
      stars,
      title: title || text.replace(/。$/, ''),
      text,
      revision,
      source: 'https://ja.wikipedia.org/w/index.php?oldid=' + revision,
    })),
  );
}
