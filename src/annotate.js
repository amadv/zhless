// Pinyin annotation: tone-number -> tone-mark conversion + per-character ruby.
// Pure, no DOM, no deps. Shared by the browser pages and the node generators.

const MARKED = {
  a: ['ā', 'á', 'ǎ', 'à'], o: ['ō', 'ó', 'ǒ', 'ò'], e: ['ē', 'é', 'ě', 'è'],
  i: ['ī', 'í', 'ǐ', 'ì'], u: ['ū', 'ú', 'ǔ', 'ù'], ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ'],
};
const COMBINING = { 1: '\u0304', 2: '\u0301', 3: '\u030C', 4: '\u0300' }; // for ê̄ m̄ etc.

// "ai4" -> "ài"; "de5" -> "de"; a bare syllable (no tone digit) passes through.
// Mark placement: a/e first, then ou, else the last vowel (handles iu/ui, yin).
export function toneNumberToMark(syl) {
  const m = String(syl).match(/^(.+?)([1-5])$/);
  if (!m) return syl;
  let [, base, tone] = m;
  if (tone === '5') return base;
  let idx = base.indexOf('a');
  if (idx < 0) idx = base.indexOf('e');
  if (idx < 0 && base.includes('ou')) idx = base.indexOf('o');
  if (idx < 0) for (let i = base.length - 1; i >= 0; i--)
    if ('aeiouü'.includes(base[i])) { idx = i; break; }
  const v = idx >= 0 ? base[idx] : null;
  if (!v || !MARKED[v]) return base + COMBINING[tone]; // no vowel to mark: ê̄, m̄, ńg …
  return base.slice(0, idx) + MARKED[v][tone - 1] + base.slice(idx + 1);
}

// "xíng" -> "xing"; strips tone marks (incl. combining marks) to the bare base.
export function stripTones(s) {
  return String(s)
    .replace(/[āáǎà]/g, 'a').replace(/[ēéěè]/g, 'e').replace(/[īíǐì]/g, 'i')
    .replace(/[ōóǒò]/g, 'o').replace(/[ūúǔù]/g, 'u').replace(/[ǖǘǚǜ]/g, 'ü')
    .replace(/[\u0300-\u036f]/g, '');
}

// Per-character ruby segments: 爱好 + "ai4 hao4" ->
//   [{ t: '爱', r: 'ài' }, { t: '好', r: 'hào' }]
// Each syllable in CC-CEDICT pinyin is one character; on a mismatch (shouldn't
// happen), fall back to a single whole-word segment carrying the full reading.
export function annotate(word, pinyin) {
  const chars = [...word];
  const syls = String(pinyin).trim().split(/\s+/).filter(Boolean);
  if (syls.length === chars.length) {
    return chars.map((t, i) => ({ t, r: toneNumberToMark(syls[i]) }));
  }
  return [{ t: word, r: pinyin }];
}

export function escapeHtml(s) {
  return s.replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Segments -> <ruby> markup; every segment carries a reading here.
export function rubyHTML(segs) {
  return segs.map(({ t, r }) => `<ruby>${escapeHtml(t)}<rt>${escapeHtml(r)}</rt></ruby>`).join('');
}
