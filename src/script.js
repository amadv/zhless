import { byId, INITIALS, INITIAL_NAMES, FINALS, SPECIALS, MATRIX, norm, isHanzi } from './pinyin.js';
import './pwa.js';

const app = document.getElementById('app');

// brief popup showing the reading
let toastTimer;
function showToast(text) {
  let t = document.getElementById("toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "toast";
    document.body.appendChild(t);
  }
  t.textContent = text;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 1400);
}

// A clickable chart cell; data-term drives the pinyin filter (space-separated
// prefix tokens), data-chars the hanzi filter.
function makeCell(term, text, toast) {
  const div = document.createElement('div');
  div.className = 'cell clickable';
  div.dataset.term = term;
  div.textContent = text;
  div.addEventListener('click', () => showToast(toast));
  return div;
}

// Syllable tile: pinyin on top, example hanzi underneath, both clickable.
function makeSyllableCell(e, extraTerm) {
  const div = document.createElement('div');
  div.className = 'cell clickable';
  div.dataset.term = `${extraTerm || e.syllable} ${e.final}`;
  const py = document.createElement('span');
  py.className = 'py';
  py.textContent = e.tones[0];
  div.appendChild(py);
  if (e.chars) {
    div.dataset.chars = e.chars;
    const hz = document.createElement('span');
    hz.className = 'hz';
    hz.textContent = e.chars;
    div.appendChild(hz);
  }
  const toast = `${e.tones.join(' ')}${e.chars ? ' · ' + e.chars : ''}`;
  div.addEventListener('click', () => showToast(toast));
  return div;
}

function makeStrip(items, cellFor) {
  const grid = document.createElement('div');
  grid.className = 'grid strip';
  for (const item of items) grid.appendChild(cellFor(item));
  return grid;
}

function makeSection(title, grid) {
  const section = document.createElement('section');
  const h = document.createElement('h2');
  h.textContent = title;
  section.appendChild(h);
  section.appendChild(grid);
  return section;
}

// The syllable matrix is 24 rows × 44 columns — far wider than any phone. Split
// the finals into column-blocks that each fit the screen width; blocks wrap to
// the next row when there's no room, so the whole chart reads vertically.
// 8 finals per block (44 = 8×5 + 4) keeps tiles large enough to read.
const BLOCK_COLS = 8;

function makeMatrixBlock(colStart, colEnd) {
  const grid = document.createElement('div');
  grid.className = 'grid matrix';
  grid.style.setProperty('--cols', colEnd - colStart);
  for (const row of MATRIX) for (const id of row.slice(colStart, colEnd)) {
    if (!id) { grid.appendChild(document.createElement('div')).className = 'cell empty'; continue; }
    grid.appendChild(makeSyllableCell(byId[id]));
  }
  return grid;
}

const chartBlocks = document.createElement('div');
chartBlocks.className = 'chart-blocks';
for (let i = 0; i < FINALS.length; i += BLOCK_COLS)
  chartBlocks.appendChild(makeMatrixBlock(i, Math.min(i + BLOCK_COLS, FINALS.length)));

app.appendChild(makeSection('声母 · initials', makeStrip(INITIALS,
  ini => makeCell(ini, ini, `${ini} · ${INITIAL_NAMES[ini]}`))));
app.appendChild(makeSection('韵母 · finals', makeStrip(FINALS,
  fin => {
    const zero = byId[fin];
    return makeCell(fin, fin, zero ? zero.tones.join(' ') : fin);
  })));
app.appendChild(makeSection('音节 · syllable chart', chartBlocks));
if (SPECIALS.length)
  app.appendChild(makeSection('其他 · standalone nasals', makeStrip(SPECIALS,
    e => makeSyllableCell(e))));

const filter = document.getElementById('filter');
const allCells = app.querySelectorAll('.cell[data-term]');

filter.addEventListener('input', () => {
  const raw = filter.value.trim();
  const active = raw.length > 0;
  const hasCJK = isHanzi(raw);
  allCells.forEach(c => {
    let hit = false;
    if (active) {
      if (hasCJK) {
        // typing 马 highlights every tile whose example characters include 马
        hit = !!c.dataset.chars && [...raw].every(ch => c.dataset.chars.includes(ch));
      } else {
        const nq = norm(raw);
        hit = nq.length > 0 && c.dataset.term.split(' ').some(t => t.startsWith(nq));
      }
    }
    c.classList.toggle('is-match', hit);
    c.classList.toggle('is-dim', active && !hit);
  });
});
