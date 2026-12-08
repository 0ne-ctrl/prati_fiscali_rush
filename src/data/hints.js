// Which first-time hints exist and which ones this player has already been shown. A hint is a short card that
// explains something the first time it happens in a run (see game/hints.js for when each one comes up). This
// module has no game rules and no DOM, so the tests can load it.
import { KEYS, readJson, writeJson } from "../core/storage.js";

/**
 * Every hint, in priority order: when two could come up in the same moment, the earlier one is shown first
 * (the attack about to land before the scenery). Each id has a title "h_<id>T" and a text "h_<id>" in i18n/strings.js.
 */
export const HINT_IDS = [
  // a boss attack being announced, then the boss itself
  "bossL",
  "bossC",
  "boss",
  // traffic lights and the road events
  "light",
  "derby",
  "strike",
  "market",
  // passengers
  "paxWait",
  "paxRide",
  // what is on the road
  "wash",
  "bus",
  "moto",
  "dp",
  "kick",
  "hole",
  "car",
  // the first close call (game/near-miss.js)
  "near",
  // pickups and power-ups
  "scudo",
  "turbo",
  "horn",
  "roof",
  "magnet",
  "cornetto",
  "sponge",
  "coin",
  // birds, weather, time of day, zones, the car itself
  "flock",
  "hornBtn",
  "gull",
  "star",
  "umb",
  "dirty",
  "rain",
  "sunset",
  "tevere",
  "venezia",
  "fori",
];

/** Already taught by the guided first drive (game/tutorial.js): marked as seen once it has been driven to the end. */
export const TAUGHT_BY_TUTORIAL = ["coin", "sponge", "hole", "car"];

/**
 * The stored hint state made whole: { seen: [ids], off: bool }. With nothing stored, someone who already played
 * (tutorial seen) gets the basics the tutorial taught marked as seen and every other hint still to come.
 */
export function normaliseHints(raw, tutorialSeen) {
  const known = new Set(HINT_IDS);
  if (!raw || typeof raw !== "object") return { seen: tutorialSeen ? [...TAUGHT_BY_TUTORIAL] : [], off: false };
  const seen = Array.isArray(raw.seen) ? raw.seen.filter((id) => known.has(id)) : [];
  return { seen: [...new Set(seen)], off: raw.off === true };
}

export const loadHints = (tutorialSeen) => normaliseHints(readJson(KEYS.hints), tutorialSeen);
export const storeHints = (h) => writeJson(KEYS.hints, { seen: h.seen, off: h.off });
