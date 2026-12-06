// The shop's upgrades and what each level does, and how a run turns into coins. The numbers were
// balanced together: a normal 1 km run earns about 60-80 coins, daily missions add up to 200 a day, trophies about
// 3,000 once, passengers pay 16-28 each and bosses 12-20.
export const UPGRADES = [
  { id: "repel", cost: [60, 160, 360] },
  { id: "wipers", cost: [80, 200, 420] },
  { id: "glass", cost: [180, 480] },
  { id: "magnet", cost: [50, 130, 300] },
  { id: "piggy", cost: [150, 420] },
];
// what each level of an upgrade does (level 0 = not bought)
export const REPEL = [0, 0.2, 0.35, 0.5]; // repellent wax: chance that a dropping slides off
export const WIPE = [0, 45, 32, 20]; // automatic wipers: seconds between cleaning one splat (0 = none)
export const MAGNET = [0, 32, 56, 84]; // magnet: reach, in pixels
export const PIGGY = [1, 1.5, 2]; // piggy bank: multiplier on the coins earned in a run

// umbrellas: single use, one is opened at the start of each run and blocks the first three droppings
export const UMB_COST = 50;
export const UMB_MAX = 5;

/**
 * Coins a finished run pays: the coins collected (road coins, fares, boss prizes) plus one per 25 m driven,
 * times the piggy bank, the vehicle's bonus and the difficulty's.
 */
export function coinsEarned({ coins, meters, piggyLevel, vehicleBonus, difficultyBonus }) {
  return Math.round((coins + Math.floor(meters / 25)) * PIGGY[piggyLevel] * vehicleBonus * difficultyBonus);
}
