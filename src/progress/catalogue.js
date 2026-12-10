// What there is to achieve: the daily missions, the trophies, their rewards, and the empty statistics sheet.
// missions: three a day (one easy, one medium, one hard), the same for everyone on the same date.
// scope "run" = in a single run (the best run of the day counts), "day" = added up over the day's runs.
// key: what is measured (see runVal / the day counters). fmt "m" shows metres / km.
// need: the feature of the city's ladder (progress/unlocks.js) it needs; not offered while that is still closed.
export const MISSIONS = [
  { id: "dodge", scope: "day", key: "dodged", n: [40, 100, 200] },
  { id: "dodgeR", scope: "run", key: "dodged", n: [25, 50, 90] },
  { id: "distR", scope: "run", key: "m", n: [800, 1500, 2600], fmt: "m" },
  { id: "dist", scope: "day", key: "m", n: [2000, 4500, 8000], fmt: "m" },
  { id: "coins", scope: "day", key: "coins", n: [40, 100, 200] },
  { id: "noHole", scope: "run", key: "holeFree", n: [500, 1000, 1800], fmt: "m" },
  { id: "clean", scope: "run", key: "cleanMax", n: [300, 600, 1000], fmt: "m" },
  { id: "zones", scope: "run", key: "zone", n: [1, 2, 3] },
  { id: "streak", scope: "run", key: "streakMax", n: [15, 30, 50] },
  { id: "corn", scope: "day", key: "corn", n: [2, 4, 7] },
  { id: "wash", scope: "day", key: "wash", n: [1, 2, 4], need: "wash" },
  { id: "power", scope: "day", key: "power", n: [1, 3, 5], need: "powers" },
  { id: "red", scope: "day", key: "red", n: [2, 4, 7] },
  { id: "rain", scope: "day", key: "rainM", n: [250, 600, 1200], fmt: "m" },
  { id: "night", scope: "day", key: "nightM", n: [300, 800, 1500], fmt: "m" },
  { id: "score", scope: "run", key: "score", n: [1200, 2500, 4500] },
  { id: "sponge", scope: "day", key: "sponge", n: [2, 4, 7] },
  // drive in a zone you have already reached (only offered once it is unlocked as a start)
  { id: "zoneM", scope: "day", key: "z", n: [300, 700, 1200], fmt: "m", zone: true },
  { id: "pax", scope: "day", key: "pax", n: [1, 3, 5], need: "pax" },
  { id: "boss", scope: "day", key: "boss", n: [1, 2, 4], need: "boss" },
  { id: "bossR", scope: "run", key: "bossRun", n: [1, 2, 3], need: "boss" },
  { id: "event", scope: "day", key: "events", n: [1, 2, 3], need: "events" },
  { id: "near", scope: "day", key: "near", n: [10, 25, 50], need: "combo" },
  { id: "nearC", scope: "run", key: "nearMax", n: [3, 4, 6], need: "combo" },
  /* Coatto mode, Er Vigile, the nasone, the quirky passengers, the cousin's bet */
  { id: "coatto", scope: "day", key: "coatto", n: [1, 2, 4], need: "coatto" },
  /* thieving gulls scared off, stickers found, distance driven with dares */
  { id: "gull", scope: "day", key: "gullScare", n: [1, 2, 4], need: "gull" },
  { id: "sticker", scope: "day", key: "sticker", n: [1, 2, 3], need: "stickers" },
  { id: "dare", scope: "day", key: "dareM", n: [500, 1500, 3000], fmt: "m", need: "dares" },
];
// rewards: rebalanced with the rest of the economy (a normal 1 km run earns about 60-80 coins). These are the base
// amounts: they grow with the longest run so far, up to three times at 8 km (200 a day up to 600), so the missions
// stay worth a few minutes of play once the coins per run have grown too.
export const M_REWARD = [20, 40, 80],
  M_ALL = 60;
/** A mission reward: base (from M_REWARD or M_ALL) scaled by the longest run so far, in metres; steps of 5 coins. */
export const missionReward = (base, bestM) => Math.round((base * (1 + Math.min(2, (bestM || 0) / 4000))) / 5) * 5;

// trophies: tiers (bronze, silver, gold) or one special medal. val(): the number it measures. need: as for the
// missions; while it is closed the Progress screen says when it comes instead of showing a bar that cannot move.
export const TROPHIES = [
  { id: "dodge", n: [100, 1000, 5000], val: (P) => P.s.dodged },
  { id: "km", n: [5000, 25000, 100000], fmt: "m", val: (P) => P.s.m },
  { id: "run", n: [1000, 2500, 5000], fmt: "m", val: (P) => P.s.bestM },
  { id: "score", n: [2000, 5000, 10000], val: (P) => P.s.best },
  { id: "streak", n: [25, 50, 100], val: (P) => P.s.streak },
  { id: "near", n: [50, 500, 2500], val: (P) => P.s.near, need: "combo" },
  { id: "coins", n: [300, 1500, 6000], val: (P) => P.s.coins },
  { id: "corn", n: [10, 50, 200], val: (P) => P.s.corn },
  { id: "runs", n: [10, 50, 200], val: (P) => P.s.runs },
  { id: "clean", n: [500, 1000, 2000], fmt: "m", val: (P) => P.s.bestClean },
  { id: "wash", n: [3, 15, 50], val: (P) => P.s.wash + P.s.polish, need: "wash" },
  { id: "power", n: [5, 30, 100], val: (P) => P.s.power, need: "powers" },
  { id: "pax", n: [5, 25, 100], val: (P) => P.s.pax, need: "pax" },
  { id: "boss", n: [1, 10, 40], val: (P) => P.s.boss, need: "boss" },
  { id: "events", n: [3, 15, 50], val: (P) => P.s.events, need: "events" },
  { id: "red", n: [10, 50, 150], val: (P) => P.s.red },
  { id: "jump", n: [10, 50, 200], val: (P) => P.s.jump },
  { id: "night", n: [1000, 5000, 20000], fmt: "m", val: (P) => P.s.nightM },
  { id: "rain", n: [1000, 5000, 20000], fmt: "m", val: (P) => P.s.rainM },
  { id: "daily", n: [1, 3, 7], val: (P) => P.ds.best },
  { id: "giro", n: [3], val: (P) => P.s.bestZones, special: 1 },
  { id: "tourist", n: [1], val: (P, A) => ((A.reached() | 0) >= 3 ? 1 : 0), special: 1 },
  { id: "garage", n: [1], val: (P, A) => (A.allCars() ? 1 : 0), special: 1 },
  { id: "maxup", n: [1], val: (P, A) => (A.allUpgrades() ? 1 : 0), special: 1 },
  { id: "lastglass", n: [500], fmt: "m", val: (P) => P.s.bestLast, special: 1 },
  { id: "polish", n: [5], val: (P) => P.s.polish, special: 1, need: "wash" },
  { id: "bossP", n: [1], val: (P) => P.s.bossP, special: 1, need: "boss" },
  { id: "emperor", n: [4], val: (P) => Object.keys(P.s.bossIds || {}).length, special: 1, need: "boss" },
  { id: "roman", n: [1500], fmt: "m", val: (P) => P.s.bestRoman, special: 1 },
  /* Coatto mode, Er Vigile, the nasone, the quirky passengers, the cousin's bet */
  { id: "coatto", n: [1, 10, 50], val: (P) => P.s.coatto, need: "coatto" },
  { id: "nasone", n: [1, 10, 40], val: (P) => P.s.nasone, need: "nasone" },
  { id: "cugino", n: [1, 5, 20], val: (P) => P.s.betWin, need: "bet" },
  { id: "emerg", n: [1], val: (P) => P.s.emerg, special: 1, need: "vigile" },
  { id: "polOk", n: [1], val: (P) => P.s.polOk, special: 1, need: "quirky" },
  /* the thieving gull, roadworks, the car-free Sunday, dares, Rome stickers, festivals */
  { id: "gull", n: [5, 25, 100], val: (P) => P.s.gullScare, need: "gull" },
  { id: "album", n: [4, 10, 16], val: (P, A) => (A.album ? A.album() : 0), need: "stickers" },
  { id: "dare", n: [2000, 10000, 40000], fmt: "m", val: (P) => P.s.dareM, need: "dares" },
  // drive at least 500 m during each of the three festivals
  {
    id: "feste",
    need: "festivals",
    n: [3],
    val: (P) => ["carnevale", "nataleRoma", "ferragosto"].filter((id) => (P.s["fm_" + id] || 0) >= 500).length,
    special: 1,
  },
];
export const T_REWARD = [15, 40, 100],
  T_SPECIAL = 75;

export const STAT0 = () => ({
  runs: 0,
  time: 0,
  m: 0,
  bestM: 0,
  best: 0,
  dodged: 0,
  splat: 0,
  crash: 0,
  hole: 0,
  jump: 0,
  streak: 0,
  coins: 0,
  earned: 0,
  corn: 0,
  sponge: 0,
  wash: 0,
  polish: 0,
  scudo: 0,
  turbo: 0,
  red: 0,
  nightM: 0,
  rainM: 0,
  umb: 0,
  repel: 0,
  bestClean: 0,
  bestLast: 0,
  bestZones: 0,
  missions: 0,
  zoneM: {},
  carM: {},
  power: 0,
  pax: 0,
  fare: 0,
  boss: 0,
  bossP: 0,
  bossIds: {},
  events: 0,
  bestRoman: 0,
  horn: 0,
  roof: 0,
  magnet: 0,
  caffe: 0,
  near: 0,
  nearC: 0,
  // Coatto modes, nasone rinses, fines, emergencies, bets won, politicians on time
  coatto: 0,
  nasone: 0,
  fine: 0,
  emerg: 0,
  betWin: 0,
  polOk: 0,
  // gulls scared off, stickers found, metres with dares on (and "fm_<festival>": metres in each)
  gullScare: 0,
  sticker: 0,
  dareM: 0,
});
export const DAY0 = (date) => ({ date, list: [], c: {}, best: {}, swapped: false, all: false });

/**
 * Turns the stored progress into a usable one: statistics added by later versions start from zero, and
 * "power" (power-ups collected), which older saves did not count, is rebuilt from the shields and turbos they
 * did count.
 *  s   lifetime statistics      tr   trophies: tiers reached      day  today's missions and counters
 *  ds  daily streak             shift  days added to the date by the debug menu      unseen  rewards not yet seen
 */
export function normaliseProgress(stored) {
  const P = { v: 1, s: STAT0(), tr: {}, day: null, ds: { cur: 0, best: 0, last: "" }, shift: 0, unseen: 0 };
  if (!stored) return P;
  Object.assign(P, stored);
  P.s = Object.assign(STAT0(), stored.s);
  if (stored.s && stored.s.power === undefined) P.s.power = (stored.s.scudo || 0) + (stored.s.turbo || 0);
  P.ds = Object.assign({ cur: 0, best: 0, last: "" }, stored.ds);
  P.tr = stored.tr && typeof stored.tr === "object" ? stored.tr : {};
  if (!isUsableDay(P.day)) P.day = null; // today's missions are then picked afresh
  return P;
}

// A stored day can be used only if every one of its missions still exists in this version (one that was renamed
// or removed since would have no target to measure against) and its counters are there.
function isUsableDay(day) {
  if (!day || typeof day !== "object" || typeof day.date !== "string") return false;
  if (!Array.isArray(day.list) || !day.c || typeof day.c !== "object" || !day.best || typeof day.best !== "object")
    return false;
  return day.list.every((it) => {
    const m = it && MISSIONS.find((x) => x.id === it.id);
    return !!m && Number.isInteger(it.tier) && it.tier >= 0 && it.tier < m.n.length;
  });
}
