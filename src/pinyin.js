// Pinyin syllable data + pure match for the reference chart. Shared by browser
// and node tests. Structure mirrors the old kana module: one entry per syllable,
// a row/column matrix for the grid page, and a prefix matcher.

import { SYLLABLES } from './pinyin-data.js';
import { SYLLABLE_CHARS } from './syllable-chars.js';

// 声母, longest first so zh/ch/sh win over z/c/s.
const INITIALS = ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h',
  'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's', 'y', 'w'];
const INITIAL_NAMES = { b: 'bō', p: 'pō', m: 'mō', f: 'fō', d: 'dē', t: 'tē',
  n: 'nē', l: 'lē', g: 'gē', k: 'kē', h: 'hē', j: 'jī', q: 'qī', x: 'xī',
  zh: 'zhī', ch: 'chī', sh: 'shī', r: 'rì', z: 'zī', c: 'cī', s: 'sī',
  y: 'yī', w: 'wū' };

// Standalone nasal/interjection syllables (m̄, ń, ǹg, hm …) — not final-columns.
const SPECIAL = ['m', 'n', 'ng', 'hm', 'hng'];

// Preferred column order for 韵母 (the standard chart ordering).
const FINAL_ORDER = ['a', 'o', 'e', 'i', 'u', 'ü', 'ai', 'ei', 'ao', 'ou',
  'an', 'en', 'ang', 'eng', 'er', 'ia', 'ie', 'iao', 'iu', 'ian', 'in',
  'iang', 'ing', 'iong', 'ua', 'uo', 'uai', 'ui', 'uan', 'un', 'uang',
  'ueng', 'üe', 'üan', 'ün', 'ong', 'ê'];

function splitSyllable(s) {
  // standalone nasals/interjections are zero-initial syllables, not h+m etc.
  if (SPECIAL.includes(s)) return { initial: '', final: s };
  for (const ini of INITIALS) if (s.startsWith(ini) && s.length > ini.length)
    return { initial: ini, final: s.slice(ini.length) };
  return { initial: '', final: s };
}

// Every syllable as { id, syllable, tones, chars, initial, final } — `chars`
// holds the easiest example hanzi for that syllable (from the HSK vocab).
const PINYIN = SYLLABLES.map(({ s, t }) => ({
  id: s, syllable: s, tones: t, chars: SYLLABLE_CHARS[s] || '', ...splitSyllable(s),
}));

const byId = Object.fromEntries(PINYIN.map(e => [e.id, e]));

// Finals that get their own matrix columns (excludes the standalone nasals).
const FINALS = [...new Set(PINYIN.map(e => e.final))]
  .filter(f => !SPECIAL.includes(f))
  .sort((a, b) => {
    const ia = FINAL_ORDER.indexOf(a), ib = FINAL_ORDER.indexOf(b);
    return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib)
      || a.localeCompare(b);
  });

// Standalone nasal syllables, rendered as a little strip of their own.
const SPECIALS = SPECIAL
  .map(s => byId[s]).filter(Boolean)
  .sort((a, b) => a.syllable.localeCompare(b.syllable));

// Matrix rows: zero-initial row first, then each 声母. Cell = syllable id or null.
const ROWS = ['', ...INITIALS];
const MATRIX = ROWS.map(initial =>
  FINALS.map(final => {
    const hit = PINYIN.find(e => e.initial === initial && e.final === final);
    return hit ? hit.id : null;
  }));

// Prefix match on the syllable or its final; a query containing hanzi matches
// the example characters instead. Tones/digits (ma3) and 'v' for 'ü' work.
function norm(q) {
  return String(q || '').trim().toLowerCase()
    .replace(/[āáǎà]/g, 'a').replace(/[ēéěè]/g, 'e').replace(/[īíǐì]/g, 'i')
    .replace(/[ōóǒò]/g, 'o').replace(/[ūúǔù]/g, 'u').replace(/[ǖǘǚǜ]/g, 'ü')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[1-5]$/, '')
    .replace(/v/g, 'ü');
}

const isHanzi = q => /[\u3400-\u9fff]/.test(q);

export function matchPinyin(query, entry) {
  const q = norm(query);
  if (!q) return false;
  if (isHanzi(q)) {
    if (!entry.chars) return false;
    return [...q].every(ch => entry.chars.includes(ch));
  }
  return entry.syllable.startsWith(q) || entry.final.startsWith(q);
}

export { PINYIN, byId, INITIALS, INITIAL_NAMES, FINALS, SPECIALS, MATRIX, ROWS, norm, isHanzi };
