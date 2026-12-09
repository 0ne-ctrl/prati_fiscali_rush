// Difficulty: relaxed, normal and "romano vero". Every knob but the horn is a multiplier, so the rest of the code only ever
// multiplies by difficulty().something:
//   speed  cruise speed                      birds  seconds between birds (higher = fewer birds)
//   aim    chance that a bird aims at you    obs    gap between obstacles
//   grav   how fast droppings fall           flock  flock size
//   lives  extra windscreens                 coins  coins earned at the end of a run
//   repair seconds between sponges and maritozzi (higher = fewer repairs)
//   horn   seconds the horn button takes to recharge (not a multiplier: powerups/horn.js)
// Chosen on the home screen and remembered.
import { KEYS, writeText } from "../core/storage.js";
import { clamp } from "../core/util.js";
import { settings } from "../data/settings.js";

export const DIFFICULTIES = {
  easy: {
    speed: 0.85,
    birds: 1.4,
    aim: 0.6,
    obs: 1.35,
    grav: 0.85,
    flock: 0.7,
    lives: 1,
    coins: 0.7,
    repair: 0.85,
    horn: 14,
  },
  normal: { speed: 1, birds: 1, aim: 1, obs: 1, grav: 1, flock: 1, lives: 0, coins: 1, repair: 1, horn: 18 },
  // romano vero: one windscreen fewer as well (without it the bot lasted as long as on normal). Coins x1.3, which
  // pays about 1.2x as much per minute as normal (x1.5 paid 1.5x and made it the way to farm coins)
  roman: {
    speed: 1.15,
    birds: 0.75,
    aim: 1.3,
    obs: 0.8,
    grav: 1.15,
    flock: 1.3,
    lives: -1,
    coins: 1.3,
    repair: 1,
    horn: 24,
  },
};
export const DIFFICULTY_IDS = Object.keys(DIFFICULTIES);

// a stored value this version does not know falls back to normal
if (!DIFFICULTIES[settings.difficulty]) settings.difficulty = "normal";

/** The multipliers of the difficulty being played. */
export const difficulty = () => DIFFICULTIES[settings.difficulty];

/** Changes the difficulty and remembers it. Returns false for an unknown id. */
export function setDifficulty(id) {
  if (!DIFFICULTIES[id]) return false;
  settings.difficulty = id;
  writeText(KEYS.difficulty, id);
  return true;
}

// How hard the road is at m metres into a run, before the difficulty's multipliers. Three stages: a warm-up in the
// first 1.5-2 km, where everything picks up quickly, then a slower climb to 6 km, then birds keep coming more often
// and aiming better without end (a fully upgraded car used to drive on for 30+ km). The warm-up used to peak right
// at the Lungotevere, the hardest zone, and most runs died there: it now rises more gently.
export const LATE_FROM = 1500;
export const LATE_TO = 6000;
/** 0 until LATE_FROM, rising to 1 at LATE_TO: how far into the slow climb the run is. */
export const lateRamp = (m) => clamp((m - LATE_FROM) / (LATE_TO - LATE_FROM), 0, 1);
/** Cruise speed, in frame pixels per second (10 pixels = 1 metre). */
export const cruiseSpeed = (m) => 90 + Math.min(120, m * 0.09) + 25 * lateRamp(m);
/** Kilometres driven past LATE_TO (0 before): how far into the endless stage the run is. */
const pastLate = (m) => Math.max(0, m - LATE_TO) / 1000;
/** Factor on the seconds between birds (lower = more birds): 25% more birds for every km past 6 km. */
export const birdGap = (m) => (Math.max(0.5, 1.9 - m * 0.0007) * (1 - 0.25 * lateRamp(m))) / (1 + 0.25 * pastLate(m));
/** Chance that a bird aims at the car: past 6 km +3% per km, up to +15%. */
export const aimChance = (m) =>
  Math.min(0.72, 0.2 + m / 2800) + 0.16 * lateRamp(m) + Math.min(0.15, 0.03 * pastLate(m));
/** How fast droppings fall, in pixels per second squared. */
export const fallGravity = (m) => 150 + Math.min(130, m * 0.09) + 30 * lateRamp(m);
/** Factor on the gap between pieces of traffic (lower = more traffic). */
export const trafficGap = (m) => Math.max(0.6, 1 - m / 3500) - 0.15 * lateRamp(m);
/** Chance that a bird outside the Fori and Piazza Venezia is a seagull. */
export const gullChance = (m) => (m > 350 ? Math.min(0.3, m / 3000) + 0.15 * lateRamp(m) : 0);
/** Factor on the seconds between sponges and maritozzi (higher = fewer repairs). */
export const repairGap = (m) => 1 + 0.5 * lateRamp(m);
