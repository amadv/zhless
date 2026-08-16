import { HANZI } from './hanzi-data.js';
import { createTrainer } from './trainer.js';

// Hanzi deck: one card per character. Front = hanzi, back = its pinyin
// readings. Data is generated alongside the vocab (see scripts/gen-vocab.js):
// readings come from every HSK word that uses the character, and the card's
// band is the easiest band the character appears in.
const byId = {};
const CARDS = HANZI.map(({ char, readings, level }) => {
  const id = `c:${char}`;
  byId[id] = { id, char, readings, level };
  return byId[id];
});

const deckBar = document.getElementById('deck-bar');
const PREF_KEY = 'zh-anki-deck-v1';
const selectedBands = () =>
  [...deckBar.querySelectorAll('input[name="level"]:checked')].map(c => c.value);

createTrainer({
  keys: { store: 'zh-anki-fsrs-v1', stats: 'zh-anki-stats-v2',
    pref: PREF_KEY, config: 'zh-anki-config-v1' },
  cardById: byId,
  migrate() {
    // clear the pre-conversion (Japanese-era) progress keys
    try {
      for (const k of ['anki-srs-v1', 'anki-stats-v1', 'anki-fsrs-v1',
        'anki-stats-v2', 'anki-deck-v1', 'anki-config-v1',
        'vocab-fsrs-v1', 'vocab-stats-v2', 'vocab-deck-v1', 'vocab-config-v1'])
        localStorage.removeItem(k);
    } catch (e) {}
  },
  selectedIds() {
    const bands = selectedBands();
    return CARDS.filter(c => bands.includes(c.level)).map(c => c.id);
  },
  setupDeckBar(onChange) {
    deckBar.querySelectorAll('input').forEach(i => i.addEventListener('change', () => {
      try { localStorage.setItem(PREF_KEY, JSON.stringify(selectedBands())); } catch (e) {}
      onChange();
    }));
  },
  applyPref() {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(PREF_KEY)); } catch (e) {}
    if (!Array.isArray(saved)) return;
    for (const c of deckBar.querySelectorAll('input[name="level"]'))
      c.checked = saved.includes(c.value);
  },
  renderCard: c => ({
    badge: `HSK ${c.level}`,
    front: c.char,
    back: c.readings.join(' '),
  }),
  emptyDeckHint: '<p class="done-note">tick an HSK band above.</p>',
});
