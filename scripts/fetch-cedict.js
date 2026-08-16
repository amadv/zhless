// One-time data prep: extract CC-CEDICT entries for the HSK 3.0 word list into
// data/cedict/lookup.json so gen-vocab.js runs offline. Re-run only when the
// HSK list or the vendored CEDICT export changes.
//
// CC-CEDICT is CC BY-SA 4.0 (see data/hsk/CREDITS.md).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.join(import.meta.dirname, '..');
const CEDICT_URL = 'https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz';

// Every CEDICT entry line:  traditional simplified [pinyin] /def1/def2/
function parseLine(line) {
  const m = line.match(/^(\S+) (\S+) \[([^\]]+)\] \/(.*)\/$/);
  if (!m) return null;
  const [, trad, simp, pinyin, defs] = m;
  return { trad, simp, pinyin, defs: defs.split('/').filter(Boolean) };
}

export function readHskWords(csvPath) {
  const text = fs.readFileSync(csvPath, 'utf8');
  const [header, ...rows] = text.split('\n').filter(Boolean).map(l => l.split(','));
  const col = Object.fromEntries(header.map((h, i) => [h.trim(), i]));
  const words = new Set();
  for (const r of rows) {
    const hanzi = (r[col.Hanzi] || '').trim();
    if (hanzi) words.add(hanzi);
  }
  return words;
}

// Simplified -> merged { pinyin, defs } for exactly the requested words.
// When one hanzi has entries with different readings (多音字), the reading of
// the fullest entry wins (most definitions, then most text) — the "primary" sense.
export function extractLookup(cedictText, words) {
  const out = {};
  let pinyinMismatch = 0;
  for (const raw of cedictText.split('\n')) {
    const line = raw.replace(/\r$/, '');
    if (!line || line.startsWith('#')) continue;
    const e = parseLine(line);
    if (!e || !words.has(e.simp)) continue;
    const prev = out[e.simp];
    if (!prev) { out[e.simp] = { pinyin: e.pinyin, defs: [...e.defs] }; continue; }
    if (prev.pinyin !== e.pinyin) {
      pinyinMismatch++;
      const fuller = (a, b) => b.defs.length > a.defs.length
        || (b.defs.length === a.defs.length && b.defs.join('').length > a.defs.join('').length);
      if (fuller(prev, e)) prev.pinyin = e.pinyin;
    }
    for (const d of e.defs) if (!prev.defs.includes(d)) prev.defs.push(d);
  }
  return { lookup: out, pinyinMismatch };
}

// Download the current CC-CEDICT export and unzip it to text.
export async function fetchCedict() {
  const res = await fetch(CEDICT_URL);
  if (!res.ok) throw new Error(`CC-CEDICT download failed: HTTP ${res.status}`);
  return zlib.gunzipSync(Buffer.from(await res.arrayBuffer())).toString('utf8');
}

export async function generate() {
  const hsk = path.join(ROOT, 'data', 'hsk', 'hsk30.csv');
  const words = readHskWords(hsk);
  const cedict = await fetchCedict();
  const { lookup, pinyinMismatch } = extractLookup(cedict, words);
  const missing = [...words].filter(w => !lookup[w]).sort();
  const out = JSON.stringify(lookup);
  fs.mkdirSync(path.join(ROOT, 'data', 'cedict'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'data', 'cedict', 'lookup.json'), out);
  return { total: words.size, found: Object.keys(lookup).length, missing, pinyinMismatch };
}

const isMain = process.argv[1] && fs.realpathSync(process.argv[1]) === import.meta.filename;
if (isMain) {
  const r = await generate();
  console.log(`HSK words: ${r.total} · found in CEDICT: ${r.found} · pinyin mismatches: ${r.pinyinMismatch}`);
  console.log(`missing (${r.missing.length}):`, r.missing.slice(0, 40).join(', '));
}
