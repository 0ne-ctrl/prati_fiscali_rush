// The shop's upgrades and what each level does, and how a run turns into coins. The numbers were
// balanced together (December 2026 passes, measured with a dodging bot): a normal run earns about 55-75 coins a minute
// before any bonus, about 130-150 with the piggy bank and a coin vehicle late on, so a bot playing non-stop needs about
// 1.5 hours for every upgrade and vehicle and 2 for the workshop too. First levels stay cheap, later ones cost more.
// Daily missions pay 200-600 a day (more as the longest run grows, see progress/catalogue.js), trophies about 3,600
// once, passengers 16-28 each and bosses 12-20.
export const UPGRADES = [
  // the horn: level 1 buys the horn button (it is not there from the start), 2 and 3 make it recharge faster
  { id: "horn", cost: [200, 500, 1000] },
  { id: "repel", cost: [80, 320, 900] },
  { id: "wipers", cost: [100, 380, 950] },
  { id: "glass", cost: [300, 1200] },
  { id: "magnet", cost: [60, 250, 650] },
  { id: "piggy", cost: [300, 1200] },
];
// what each level of an upgrade does (level 0 = not bought)
// repellent wax: chance that a dropping slides off (it was up to 0.5, and a maxed car then drove 30-50 km a run)
export const REPEL = [0, 0.15, 0.25, 0.33];
export const WIPE = [0, 28, 19, 12]; // automatic wipers: seconds between cleaning one splat (0 = none)
export const MAGNET = [0, 32, 56, 84]; // magnet: reach, in pixels
export const PIGGY = [1, 1.25, 1.5]; // piggy bank: multiplier on the coins earned in a run
// horn: none until bought, then its recharge time (the difficulty's, game/difficulty.js) times this
export const HORN_RECHARGE = [0, 1, 0.8, 0.65];

// umbrellas: single use, one is opened at the start of each run and blocks the first three droppings
export const UMB_COST = 50;
export const UMB_MAX = 5;

// distance pay: one coin every this many metres
export const METERS_PER_COIN = 50;

/**
 * The end-of-run coin multiplier from a list of bonus terms, each written as a multiplier of its own (1.5 = +50%,
 * 0.7 = -30%). The terms add up instead of multiplying: piggy bank x1.5 and a x1.35 vehicle make x1.85, not x2.03
 * (multiplied, piggy, cabrio and "romano vero" used to stack to x3.4). Never below x0.1.
 */
export function coinMultiplier(terms) {
  return Math.max(0.1, 1 + terms.reduce((sum, t) => sum + (t - 1), 0));
}

/**
 * Coins a finished run pays: the coins collected (road coins, fares, boss prizes) plus one per 50 m driven, times
 * coinMultiplier of the piggy bank, the vehicle's bonus, the difficulty's and any extra terms in bonuses.
 */
export function coinsEarned({ coins, meters, piggyLevel, vehicleBonus, difficultyBonus, bonuses = [] }) {
  const mult = coinMultiplier([PIGGY[piggyLevel], vehicleBonus, difficultyBonus, ...bonuses]);
  return Math.round((coins + Math.floor(meters / METERS_PER_COIN)) * mult);
}
