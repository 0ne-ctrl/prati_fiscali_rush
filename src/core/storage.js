// Everything the game remembers lives in this browser's localStorage. Storage can be missing or full (private
// windows, embedded frames), so every access goes through these helpers: a failed read is "nothing saved" and a
// failed write is skipped, and the game carries on.
//
// The keys are still called "piccioni-*" from when the game was named "Piccioni!". Do not rename them: players'
// saves would be lost.
export const KEYS = {
  save: "piccioni-save", // coins, upgrades, vehicles, zones reached (data/save.js)
  best: "piccioni-best", // best score
  tutorial: "piccioni-tut", // "1" once the tutorial has been seen
  lang: "piccioni-lang", // "it" or "en"
  audio: "piccioni-audio", // 0 music + effects, 1 effects only, 2 off
  difficulty: "piccioni-diff", // "easy", "normal" or "roman"
  debug: "piccioni-debug", // debug menu switches
  vibration: "piccioni-vibra", // "0" when vibration is turned off
  progress: "piccioni-progress", // missions, trophies and statistics (progress/)
  workshop: "piccioni-custom", // paints, stickers and helmets (workshop/)
  records: "piccioni-records", // local records (workshop/)
  hints: "piccioni-hints", // first-time hints already shown, and whether hints are off (data/hints.js)
  xmas: "piccioni-xmas", // "1" while the Christmas version is switched on (home screen switch, xmas/)
  motion: "piccioni-motion", // "1" reduce motion (no screen shake, flashes or confetti), "0" full motion; unset = follow the phone
  fest: "piccioni-fest", // the festival switch for the festival in season, and the debug menu's forced one (world/festivals.js)
  dares: "piccioni-dares", // the dares (sfizi) chosen for the next runs (game/dares.js)
  album: "piccioni-album", // the Rome stickers album: stickers found and how many of each (progress/stickers.js)
  unlocks: "piccioni-unlocks", // the city's unlock ladder: veteran or not, what has been announced (progress/unlocks.js)
  redHand: "piccioni-redhand", // how many red lights have shown the animated swipe hand (3 and it stops; encounters/red-run.js)
  alerts: "piccioni-alerts", // "0" when the event alerts (the small pills under the HUD, game/alerts.js) are off
  story: "piccioni-story", // the story mode: chapters won and how many times each was lost (story/story.js)
};

export function readText(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeText(key, value) {
  try {
    localStorage.setItem(key, String(value));
  } catch {
    // storage unavailable or full: play on without saving
  }
}

/** The parsed value stored under `key`, or null when there is none or it cannot be read. */
export function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null");
  } catch {
    return null;
  }
}

export function writeJson(key, value) {
  writeText(key, JSON.stringify(value));
}

export function forget(...keys) {
  try {
    for (const key of keys) localStorage.removeItem(key);
  } catch {
    // nothing to forget
  }
}
