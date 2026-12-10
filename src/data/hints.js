// The guide's cards: the lessons of the guided first drive (game/tutorial.js) and the first-time hints
// (game/hints.js), and which hints this player has already been shown. A hint is a short card that explains
// something the first time it happens in a run. This module has no game rules and no DOM, so the tests can load it.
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
  // traffic lights (and running a red on purpose, encounters/red-run.js) and the road events
  "light",
  "redRun",
  "derby",
  "strike",
  "market",
  // passengers
  "paxWait",
  "paxRide",
  /* feature group A: Er Vigile, the nasone, Coatto mode, the quirky passengers, the cousin's bet */
  "vigile",
  "nasone",
  "coatto",
  "paxInfl",
  "paxPol",
  "paxPil",
  "bet",
  /* end of feature group A */
  /* feature group B: the thieving gull, roadworks, the car-free Sunday, stickers, dares, festivals */
  "gullThief",
  "works",
  "carfree",
  "sticker",
  "dares",
  "carnevale",
  "ferragosto",
  "nataleRoma",
  /* end of feature group B */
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

/**
 * The guided first drive, lesson by lesson (game/tutorial.js says what each asks the player to do). Each id has a
 * title "l_<id>T" and a text "l_<id>" in i18n/strings.js. `teaches`: the hints a lesson makes unnecessary, marked
 * as seen as soon as the lesson is done (a drive skipped halfway leaves the rest to the hints).
 */
export const LESSONS = [
  { id: "drag", teaches: [] },
  { id: "lane", teaches: [] },
  { id: "back", teaches: [] },
  { id: "birds", teaches: [] },
  { id: "coins", teaches: ["coin", "sponge"] },
  { id: "road", teaches: ["hole", "car"] },
  { id: "glass", teaches: [] },
];
/** The card that closes the drive (not a lesson: nothing to do but read it). */
export const LESSON_END = "done";

/** Everything the guided first drive teaches. */
export const TAUGHT_BY_TUTORIAL = LESSONS.flatMap((l) => l.teaches);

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
