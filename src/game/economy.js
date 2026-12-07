// The shop's upgrades and what each level does, and how a run turns into coins. The numbers were
// balanced together (December 2026 pass, measured with a dodging bot): a normal run earns about 55-65 coins a minute
// before the piggy bank, so the whole shop takes a few hours of play instead of one; daily missions add up to 200 a
// day, trophies about 3,600 once, passengers pay 16-28 each and bosses 12-20.
export const UPGRADES = [
  { id: "repel", cost: [80, 240, 560] },
  { id: "wipers", cost: [100, 280, 600] },
  { id: "glass", cost: [250, 700] },
  { id: "magnet", cost: [60, 180, 420] },
  { id: "piggy", cost: [200, 600] },
];
// what each level of an upgrade does (level 0 = not bought)
export const REPEL = [0, 0.2, 0.35, 0.5]; // repellent wax: chance that a dropping slides off
export const WIPE = [0, 45, 32, 20]; // automatic wipers: seconds between cleaning one splat (0 = none)
export const MAGNET = [0, 32, 56, 84]; // magnet: reach, in pixels
export const PIGGY = [1, 1.25, 1.5]; // piggy bank: multiplier on the coins earned in a run

// umbrellas: single use, one is opened at the start of each run and blocks the first three droppings
export const UMB_COST = 50;
export const UMB_MAX = 5;

// distance pay: one coin every this many metres
export const METERS_PER_COIN = 50;

/**
 * Coins a finished run pays: the coins collected (road coins, fares, boss prizes) plus one per 50 m driven,
 * times the piggy bank, the vehicle's bonus and the difficulty's.
 */
export function coinsEarned({ coins, meters, piggyLevel, vehicleBonus, difficultyBonus }) {
  return Math.round(
    (coins + Math.floor(meters / METERS_PER_COIN)) * PIGGY[piggyLevel] * vehicleBonus * difficultyBonus,
  );
}
