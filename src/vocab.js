import { VOCAB } from './vocab-data.js';
import { idsForLevels } from './vocab-deck.js';
import { rubyHTML, escapeHtml } from './annotate.js';
import { createTrainer } from './trainer.js';

// HSK vocab deck: recognition card, reading shown as per-char pinyin, recall the meaning.
const byId = Object.fromEntries(VOCAB.map(v => [v.id, v]));

const deckBar = document.getElementById('deck-bar');
const PREF_KEY = 'zh-vocab-deck-v1';
const selectedBands = () =>
  [...deckBar.querySelectorAll('input[name="level"]:checked')].map(c => c.value);

createTrainer({
  keys: { store: 'zh-vocab-fsrs-v1', stats: 'zh-vocab-stats-v2',
    pref: PREF_KEY, config: 'zh-vocab-config-v1' },
  cardById: byId,
  selectedIds: () => idsForLevels(VOCAB, selectedBands()),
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
  renderCard: v => ({
    badge: `HSK ${v.level}`,
    front: rubyHTML(v.ruby),
    back: escapeHtml(v.meaning),
  }),
  emptyDeckHint: '<p class="done-note">tick an HSK band above.</p>',
});
