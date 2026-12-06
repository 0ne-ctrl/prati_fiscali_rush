import { settings } from "../data/settings.js";
import { showDifficulty } from "../ui/screens.js";

// ========== DIFFICULTY AND PASSENGERS (one self-contained block; the rest of the game calls in through a few hooks)
// ---------- difficulty: relaxed, normal and "romano vero". Every knob is a multiplier read from here through DF(),
// so the rest of the code only multiplies: speed (cruise speed), birds (bird spawn interval: higher = fewer birds),
// aim (chance a bird aims at you), obs (gap between obstacles), grav (how fast droppings fall), flock (flock size),
// lives (extra windscreens) and coins (coins earned at the end of a run). Chosen on the title screen, remembered.
export const DIFFICULTIES = {
  easy: { speed: 0.85, birds: 1.4, aim: 0.6, obs: 1.35, grav: 0.85, flock: 0.7, lives: 1, coins: 0.7 },
  normal: { speed: 1, birds: 1, aim: 1, obs: 1, grav: 1, flock: 1, lives: 0, coins: 1 },
  roman: { speed: 1.15, birds: 0.78, aim: 1.25, obs: 0.8, grav: 1.15, flock: 1.3, lives: 0, coins: 1.5 },
};
export const DIFFICULTY_IDS = Object.keys(DIFFICULTIES);
export const difficulty = () => DIFFICULTIES[settings.difficulty] || DIFFICULTIES.normal;
export function setDifficulty(d) {
  if (!DIFFICULTIES[d]) return;
  settings.difficulty = d;
  try {
    localStorage.setItem("piccioni-diff", d);
  } catch (e) {}
  showDifficulty();
}
