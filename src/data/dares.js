// The dares ("sfizi") catalogue and the stored choice made usable: no DOM and no game state, so the tests can load
// it. The rules are in game/dares.js, the sheet in ui/dares-sheet.js.

/** Every dare, with what it adds to the coin multiplier (0.15 = +15%), and the feature of the city's ladder it needs
 *  (progress/unlocks.js: no broken horn before the horn is part of the game). */
export const DARES = [
  { id: "night", bonus: 0.1 },
  { id: "rain", bonus: 0.2 },
  { id: "horn", bonus: 0.15, need: "horn" },
  { id: "wipers", bonus: 0.1 },
  { id: "shadows", bonus: 0.25 },
];
export const DARE_BONUS = Object.fromEntries(DARES.map((d) => [d.id, d.bonus]));

/** The stored choice made usable: known ids only, each once, in catalogue order. */
export function normaliseDares(raw) {
  const ids = Array.isArray(raw) ? raw : raw && Array.isArray(raw.on) ? raw.on : [];
  return DARES.map((d) => d.id).filter((id) => ids.includes(id));
}
/** What a set of dares adds to the coin multiplier, in total (0.45 = +45%). */
export const dareBonus = (ids) => ids.reduce((sum, id) => sum + (DARE_BONUS[id] || 0), 0);
/** The bonus as a whole percentage, for the labels. */
export const darePercent = (ids) => Math.round(dareBonus(ids) * 100);
