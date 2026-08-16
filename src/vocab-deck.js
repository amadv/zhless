// HSK 3.0 deck bands: the official list is 1-6 plus the merged "7-9" band,
// plus the pure band -> card-id filter.
export const LEVELS = ['1', '2', '3', '4', '5', '6', '7-9'];

export function bandRank(level) {
  return level === '7-9' ? 7 : Number(level);
}

export function idsForLevels(cards, levels) {
  return cards.filter(c => levels.includes(c.level)).map(c => c.id);
}
