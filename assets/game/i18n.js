// Two languages, one set of screens. The data and the screens are written in
// Japanese; for English readers every text is replaced as it reaches the page.
const page = typeof document === 'undefined' ? null : document;
const key = 'echoes:lang';
function preferred() {
  if (!page) return 'ja';
  const asked = new URLSearchParams(location.search).get('lang');
  let kept;
  try {
    if (asked === 'ja' || asked === 'en') localStorage.setItem(key, asked);
    kept = localStorage.getItem(key);
  } catch {
    /* Private browsing may disable storage. */
  }
  return (
    [asked, kept].find((l) => l === 'ja' || l === 'en') ||
    ((navigator.languages?.[0] || navigator.language || 'ja').startsWith('ja') ? 'ja' : 'en')
  );
}
export const lang = preferred();
export const english = lang === 'en';

const japanese = /[ぁ-んァ-ヶー一-龯々〆「〜]/;
const exact = new Map();
const shapes = [];
const known = new Map();
const tidy = (s) => s.replace(/[ \n\t\r]+/g, ' ').trim();
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Adds lines of "Japanese|English". A {} stands for a part that varies.
export function learn(lines) {
  for (const line of lines.split('\n')) {
    const cut = line.indexOf('|');
    if (cut > 0) teach(line.slice(0, cut), line.slice(cut + 1));
  }
}
export function teach(from, to) {
  from = tidy(from.replaceAll('　', ' '));
  if (!from.includes('{}')) {
    if (!exact.has(from)) exact.set(from, to);
    return;
  }
  const parts = to.split('{}');
  shapes.push({
    pattern: new RegExp('^' + from.split('{}').map(escape).join('(.+?)') + '$', 's'),
    build: (found) => parts.reduce((all, part, i) => all + found[i - 1] + part),
  });
}

const places = new Set();
export const nameCountry = (name) => places.add(name);
function convert(text, depth) {
  if (!japanese.test(text)) return text;
  if (exact.has(text)) return exact.get(text);
  if (known.has(text)) return known.get(text);
  if (depth > 5) return null;
  known.set(text, null);
  const result = dates(text) ?? shaped(text, depth) ?? joined(text, depth);
  known.set(text, result);
  return result;
}
function dates(text) {
  let m = text.match(/^(紀元前)?([\d,]+)(?: BC)?(?:年)?(ごろ)?$/);
  if (m) return (m[3] ? 'c. ' : '') + m[2] + (m[1] || / BC/.test(text) ? ' BC' : '');
  m = text.match(/^(c\. )?([\d,]+(?: BC)?)年(ごろ)?$/);
  if (m) return (m[1] || m[3] ? 'c. ' : '') + m[2];
  m = text.match(/^(.+?) – (.+)$/);
  if (m) {
    const [from, to] = [m[1], m[2]].map((part) =>
      part === '現在' ? 'today' : japanese.test(part) || /年/.test(part) ? (dates(part) ?? exact.get(part)) : part,
    );
    return from && to ? from + ' – ' + to : null;
  }
  m = text.match(/^前(\d+)$/);
  if (m) return m[1] + ' BC';
  return null;
}
function shaped(text, depth) {
  for (const { pattern, build } of shapes) {
    const m = pattern.exec(text);
    if (!m) continue;
    const parts = m.slice(1).map((part) => convert(part, depth + 1));
    if (parts.every((part) => part !== null)) return build(parts);
  }
  return null;
}
// "Date　Country・Place" and other lists are read piece by piece.
function joined(text, depth) {
  // A date already in English stays in one piece.
  const dated = text.match(/^((?:c\. )?[\d,]+(?: BC)?(?: – (?:c\. )?[\d,]+(?: BC)?)?) ・? ?(.+)$/);
  if (dated) {
    const rest = convert(dated[2], depth + 1);
    if (rest !== null) return dated[1] + ' · ' + rest;
  }
  for (const [mark, glue] of [[' ／ ', ' / '], [' ・ ', ' · '], [' ', ' · '], ['・', ' · '], ['、', ', '], ['／', ' / ']])
    for (let at = text.indexOf(mark); at > 0; at = text.indexOf(mark, at + 1)) {
      const left = convert(text.slice(0, at).trim(), depth + 1);
      if (left === null) continue;
      const right = convert(text.slice(at + mark.length).trim(), depth + 1);
      if (right === null) continue;
      if (places.has(left)) return right.includes(left) ? right : right + ', ' + left;
      return left + glue + right;
    }
  return null;
}
export function tr(text) {
  if (!english || !text || !japanese.test(text)) return text;
  const core = tidy(text.replaceAll('　', ' '));
  const found = convert(core, 0);
  if (found === null) return text;
  return (/^\s/.test(text) ? ' ' : '') + found + (/\s$/.test(text) ? ' ' : '');
}

const spoken = ['aria-label', 'title', 'placeholder', 'alt', 'aria-valuetext', 'label', 'content', 'data-label'];
function word(node) {
  if (node.parentElement?.closest('[data-language]')) return;
  const next = tr(node.data);
  if (next !== node.data) node.data = next;
}
function label(el, name) {
  if (el.hasAttribute('data-language')) return;
  if (name === 'content' && el.tagName !== 'META') return;
  const value = el.getAttribute(name);
  const next = value && tr(value);
  if (next !== value) el.setAttribute(name, next);
}
function sweep(root) {
  if (root.nodeType === 3) return word(root);
  if (root.nodeType !== 1 || root.tagName === 'SCRIPT' || root.tagName === 'STYLE') return;
  for (const name of spoken) if (root.hasAttribute(name)) label(root, name);
  for (const el of root.querySelectorAll(spoken.map((n) => `[${n}]`).join()))
    for (const name of spoken) if (el.hasAttribute(name)) label(el, name);
  const walk = page.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) if (!/^(SCRIPT|STYLE)$/.test(walk.currentNode.parentNode.nodeName)) word(walk.currentNode);
}

export function switchLanguage() {
  const next = english ? 'ja' : 'en';
  try {
    localStorage.setItem(key, next);
  } catch {
    /* The address carries the choice as well. */
  }
  const url = new URL(location.href);
  url.searchParams.set('lang', next);
  location.replace(url);
}

if (page) {
  if (english) {
    page.documentElement.lang = 'en';
    page.documentElement.classList.add('english');
    const deep = /atlas\.html/.test(location.pathname) || /[?&]stage=/.test(location.search);
    learn((await import('../../data/en/ui.js')).default);
    if (deep) (await import('../../data/en/index.js')).teachAll({ learn, teach, nameCountry });
    sweep(page.documentElement);
    new MutationObserver((list) => {
      for (const m of list)
        if (m.type === 'childList') m.addedNodes.forEach(sweep);
        else if (m.type === 'attributes') label(m.target, m.attributeName);
        else word(m.target);
    }).observe(page.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: spoken,
    });
  }
  for (const b of english ? page.querySelectorAll('[data-language]') : []) {
    b.lang = 'ja';
    if (b.title) b.title = '日本語';
    if (b.ariaLabel) b.ariaLabel = '日本語';
    (b.querySelector('b') || b).textContent = '日本語';
  }
  page.addEventListener('click', (e) => {
    if (e.target.closest('[data-language]')) switchLanguage();
  });
  page.documentElement.classList.remove('waiting');
}
