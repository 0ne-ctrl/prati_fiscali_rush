// Difficulty: relaxed, normal and "romano vero". Every knob is a multiplier, so the rest of the code only ever
// multiplies by difficulty().something:
//   speed  cruise speed                      birds  seconds between birds (higher = fewer birds)
//   aim    chance that a bird aims at you    obs    gap between obstacles
//   grav   how fast droppings fall           flock  flock size
//   lives  extra windscreens                 coins  coins earned at the end of a run
// Chosen on the home screen and remembered.
import { KEYS, writeText } from "../core/storage.js";
import { settings } from "../data/settings.js";

export const DIFFICULTIES = {
  easy: { speed: 0.85, birds: 1.4, aim: 0.6, obs: 1.35, grav: 0.85, flock: 0.7, lives: 1, coins: 0.7 },
  normal: { speed: 1, birds: 1, aim: 1, obs: 1, grav: 1, flock: 1, lives: 0, coins: 1 },
  roman: { speed: 1.15, birds: 0.78, aim: 1.25, obs: 0.8, grav: 1.15, flock: 1.3, lives: 0, coins: 1.5 },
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
