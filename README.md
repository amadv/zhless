# 汉语 HSK 学习

A small Chinese-learning PWA: pinyin chart, hanzi/pinyin flashcards, and an
HSK 3.0 vocab deck. Three pages, plain browser JS, no framework:

- `index.html` — the pinyin syllable chart (`script.js` + `pinyin.js`):
  声母/韵母 strips plus the full initial × final matrix, with a pinyin filter.
- `anki.html` — a hanzi deck: see a character, recall its pinyin (`anki.js`).
- `vocab.html` — the HSK 3.0 word deck: hanzi + per-character pinyin →
  English meaning (`vocab.js` + generated `vocab-data.js`).

Both decks run on the same Anki-style FSRS trainer (`trainer.js` + `fsrs.js` +
`stats.js` + `queue.js`). `pinyin.js`, `annotate.js`, and `fsrs.js` are pure
(no DOM, no `localStorage`) and dual-purpose for Node tests/generators.

## Build

`npm install` once, then:

- `npm run build` — bundle + content-hash everything into `dist/`
- `npm run dev` — rebuild `dist/` on every change in `src/`
- `npm test` — run the test suite

Sources live in `src/`; `dist/` is generated and gitignored.

## Data pipeline

- `npm run gen:vocab` — regenerate `src/vocab-data.js` from
  `data/hsk/hsk30.csv` (official HSK 3.0 word list) + `data/cedict/lookup.json`
  (CC-CEDICT pinyin + English glosses; regenerate with `npm run fetch:cedict`).
- `npm run gen:pinyin` — regenerate `src/pinyin-data.js` from
  `data/pinyin/pinyin.txt` (Unihan pinyin readings).

## Test

```sh
npm test
```

`node:test` suite over the pure modules (pinyin matching, tone-mark
conversion, annotate, HSK vocab generation) plus PWA invariants (manifest
valid, every referenced asset precached, `sw.js` in sync with the build).

## Deploy

Point Caddy's site root at `dist/` (not the repo root), then run
`npm run build` in place. Hashed filenames make every asset immutable, so
updates land without clearing caches; HTML is served network-first.

## Data license

HSK word list + CC-CEDICT: CC BY-SA 4.0; pinyin readings: MIT. See
`data/hsk/CREDITS.md`.
