// The quirky passengers, added to the usual ones (passengers.js PASSENGER_TYPES), each with a habit of their own:
//  - the influencer films the ride: every close call while they are on board (game/near-miss.js) is content, and
//    adds `like` coins to the fare;
//  - the politician must be at Montecitorio in time: a big fare, but a clock runs from the moment they get in, and
//    when it reaches zero they get out without paying;
//  - the pilgrim going to San Pietro wants peace and quiet: no horn on the way and they add a blessing (`bless`
//    coins); every honk upsets them (the `horn` mood change, like `turbo` and `wash`) and the blessing is gone.
// `w` is how often each type turns up compared with the others (the usual ones count 2).
import { cruiseSpeed, difficulty } from "../game/difficulty.js";
import { run } from "../game/state.js";

export const QUIRKY_PASSENGERS = {
  influencer: {
    fare: 18,
    d: [400, 620],
    hair: "#f4d070",
    shirt: "#ff5ab4",
    legs: "#f4f4f0",
    skin: 0,
    hm: "#ff9ad8",
    splat: 1.2,
    turbo: 0.2,
    wash: 0.2,
    like: 3,
    w: 1,
    dest: ["FONTANA DI TREVI", "PIAZZA DI SPAGNA", "VIA DEL CORSO", "TRASTEVERE"],
  },
  politico: {
    fare: 40,
    d: [450, 650],
    hair: "#b0b0b8",
    shirt: "#2a2e3a",
    legs: "#2a2e3a",
    skin: 0,
    hm: "#3a3e4a",
    splat: 1,
    turbo: 0.15,
    wash: 0.1,
    timed: 1,
    w: 1,
    dest: ["MONTECITORIO"],
  },
  pellegrino: {
    fare: 18,
    d: [400, 620],
    hair: "#6a4a2a",
    shirt: "#8a5a32",
    legs: "#6a4426",
    skin: 1,
    hm: "#e8dcc0",
    splat: 0.9,
    turbo: -0.1,
    wash: 0.1,
    horn: -0.35,
    bless: 8,
    w: 1,
    dest: ["SAN PIETRO"],
  },
};

// the politician's clock: the time to drive there at cruising speed, plus some for a red light or a missed stop
const SPARE_SECONDS = 12;

/** Just got in: the politician's clock starts. */
export function quirkBoard(pax, T) {
  if (!T.timed) return;
  const metresPerSecond = (cruiseSpeed(run.meters) * difficulty().speed) / 10;
  pax.clock = Math.ceil(pax.left / metresPerSecond + SPARE_SECONDS);
}

/** Every step of a ride: runs the politician's clock (held while a boss keeps the destination away); true once late. */
export function quirkTick(pax, dt, hold) {
  if (pax.clock === undefined || hold) return false;
  pax.clock = Math.max(0, pax.clock - dt);
  return pax.clock <= 0;
}

/** Coins on top of the fare: the influencer's likes, the pilgrim's blessing while no horn has sounded. */
export function quirkExtra(pax, T) {
  return (T.like || 0) * (pax.likes || 0) + (T.bless && !pax.honked ? T.bless : 0);
}
