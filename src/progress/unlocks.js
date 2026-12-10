// "La città si sveglia": what a new player meets on the road comes a little at a time. The first runs have only
// the core of the game (birds and their droppings, coins, sponges, the maritozzo, traffic, potholes and traffic
// lights); then, run after run, the rest of the city joins in, one or two things at a time: the simplest and most
// rewarding first, the bosses and the trickier events later, the quirky passengers after the ordinary ones, Coatto
// mode after the close-call combo, Er Vigile and the dares once the horn is well known.
//
// A step of the ladder is due after that many runs, or that many metres driven in all, whichever comes first (a
// player who drives long runs gets there sooner), but the ladder climbs at most one step per run, so even a first
// run of several kilometres brings one or two new things, not half the city. Runs and metres are the lifetime
// statistics of progress/ (a run counts once it really got going, never the guided first drive). The ladder is
// climbed at game over (not when a run is left from the pause menu), never in the middle of a run: what a run has is decided before it starts, and what has just
// opened is told on the game-over screen (game/flow.js) and once more as the next run gets going.
//
// Players who already knew the game before the ladder existed get everything at once: the first time this version
// loads, a save with some history (a few runs, trophies, a zone reached, things bought...) is marked as a veteran.
//
// The spawners ask unlocked(id). This module has no DOM and imports only storage, so the tests can load it.
import { KEYS, readJson, writeJson } from "../core/storage.js";

/**
 * The ladder: after `runs` runs, or `m` metres driven in all, the features in `ids` join in.
 *  powers     the shield and the moka turbo (entities/pickups.js)
 *  horn       the horn button (powerups/horn.js)
 *  combo      the close-call combo (game/near-miss.js)            wash      the car wash (entities/obstacles.js)
 *  pax        ordinary passengers (passengers/passengers.js)
 *  powerups   the Supertromba, the pop-up roof and the super magnet (powerups/road-powerups.js)
 *  nasone     the nasone (world/nasone.js)                         stickers  Rome stickers (progress/sticker-run.js)
 *  events     derby, strike and market (encounters/index.js)        festivals Rome's festivals (world/festivals.js)
 *  boss       the zone bosses (encounters/index.js)
 *  coatto     Coatto mode (powerups/coatto.js)                     bet       the cousin's bet (progress/bet.js)
 *  gull       the thieving gull (encounters/gull-thief.js)          quirky    influencer, politician, pilgrim
 *  vigile     Er Vigile (encounters/vigile.js)                     cityEvents roadworks, car-free Sunday
 *  dares      the dares (game/dares.js)
 */
export const LADDER = [
  { runs: 1, m: 1000, ids: ["powers"] },
  { runs: 2, m: 2000, ids: ["horn"] },
  { runs: 3, m: 3000, ids: ["combo", "wash"] },
  { runs: 4, m: 4500, ids: ["pax"] },
  { runs: 5, m: 6000, ids: ["powerups"] },
  { runs: 6, m: 7500, ids: ["nasone", "stickers"] },
  { runs: 7, m: 9000, ids: ["events", "festivals"] },
  { runs: 8, m: 10500, ids: ["boss"] },
  { runs: 9, m: 12000, ids: ["coatto", "bet"] },
  { runs: 11, m: 14000, ids: ["gull", "quirky"] },
  { runs: 13, m: 16500, ids: ["vigile", "cityEvents"] },
  { runs: 15, m: 19000, ids: ["dares"] },
];
export const FEATURE_IDS = LADDER.flatMap((s) => s.ids);
const stepIndex = (id) => LADDER.findIndex((s) => s.ids.includes(id));

/** Whether a step is due with this experience: { runs, m } (runs played, metres driven in all). */
export const stepReached = (step, exp) => (exp.runs || 0) >= step.runs || (exp.m || 0) >= step.m;

/** How many steps, from the first, are due with this experience. */
export function dueSteps(exp) {
  let n = 0;
  while (n < LADDER.length && stepReached(LADDER[n], exp)) n++;
  return n;
}

/** The steps open after a game over: one more than before if one is due (never more than one per run). */
export const climb = (steps, exp) => Math.min(steps + 1, Math.max(steps, dueSteps(exp)));

/** The features open with this many steps (every one for a veteran). */
export function openFeatures(steps, veteran = false) {
  return new Set(veteran ? FEATURE_IDS : LADDER.slice(0, steps).flatMap((s) => s.ids));
}

/**
 * Runs still to play before feature `id` opens, at the latest (0 when it is open): one step per run, and its step's
 * runs. It may open sooner, by distance.
 */
export function runsUntil(id, steps, exp, veteran = false) {
  const i = stepIndex(id);
  if (i < 0 || veteran || i < steps) return 0;
  return Math.max(1, i - steps + 1, stepReached(LADDER[i], exp) ? 0 : LADDER[i].runs - (exp.runs || 0));
}

/** The next step still closed, or null when the whole city is awake. */
export const nextStep = (steps, veteran = false) => (veteran ? null : LADDER[steps] || null);

/**
 * Whether a save from before the ladder belongs to someone who already knows the game, and so gets everything at
 * once. h: { runs, m (metres in all), best (best score), trophies (tiers won), missions (done), zone (furthest
 * reached), upgrades (shop levels bought), cars (vehicles owned) }.
 */
export function isVeteran(h) {
  return (
    (h.runs || 0) >= 3 ||
    (h.m || 0) >= 3000 ||
    (h.best || 0) >= 2500 ||
    (h.trophies || 0) >= 3 ||
    (h.missions || 0) >= 2 ||
    (h.zone || 0) >= 1 ||
    (h.upgrades || 0) >= 2 ||
    (h.cars || 0) >= 3
  );
}

/**
 * The stored state made whole. vet: null until this version has looked at the save (then true for a veteran or
 * the debug menu's "everything open"); steps: how many steps of the ladder are open; told: features already
 * announced; base: runs and metres not counted (the debug menu's "start again" counts from the totals then).
 */
export function normaliseUnlocks(raw) {
  const u = { vet: null, steps: 0, told: [], base: { runs: 0, m: 0 } };
  if (!raw || typeof raw !== "object") return u;
  if (typeof raw.vet === "boolean") u.vet = raw.vet;
  if (Number.isInteger(raw.steps)) u.steps = Math.min(Math.max(raw.steps, 0), LADDER.length);
  if (Array.isArray(raw.told)) u.told = FEATURE_IDS.filter((id) => raw.told.includes(id));
  if (raw.base && typeof raw.base === "object")
    for (const k of ["runs", "m"]) u.base[k] = Number.isFinite(raw.base[k]) ? raw.base[k] : 0;
  return u;
}

// ---- the game's side ----

const store = normaliseUnlocks(readJson(KEYS.unlocks));
const keep = () => writeJson(KEYS.unlocks, store);
// source: stats() the lifetime statistics ({ runs, m }), set by initUnlocks; open: the features open now; news:
// what the last game over opened, for the next run's start
let source = null,
  open = new Set(FEATURE_IDS),
  news = [];
const reopen = () => (open = openFeatures(store.steps, store.vet));

/** The player's experience on the ladder: runs and metres since the count began. */
export function experience() {
  const s = source ? source.stats() : {};
  return { runs: Math.max(0, (s.runs || 0) - store.base.runs), m: Math.max(0, (s.m || 0) - store.base.m) };
}

/**
 * Called once the stored progress is read (game/progress-setup.js). stats(): the lifetime statistics; history():
 * what isVeteran() looks at, asked only the first time this version runs (a player with a run or two already gets
 * the steps those are worth, all at once and unannounced).
 */
export function initUnlocks(src) {
  source = src;
  if (store.vet === null) {
    store.vet = isVeteran(src.history());
    store.steps = dueSteps(experience());
    reopen();
    store.told = FEATURE_IDS.filter((id) => open.has(id));
    keep();
  }
  reopen();
}

/** Whether feature `id` is part of the game for this player (always, before initUnlocks). */
export const unlocked = (id) => open.has(id);
/** Runs to go before `id` opens at the latest (0 if open). */
export const runsLeft = (id) => (source ? runsUntil(id, store.steps, experience(), store.vet) : 0);
/** Whether everything is open. */
export const allUnlocked = () => open.size === FEATURE_IDS.length;
/** The next step still closed (null when everything is open). */
export const comingNext = () => (allUnlocked() ? null : nextStep(store.steps, store.vet));

/**
 * At game over (game/flow.js): one step up the ladder if one is due. Returns what has just opened and was not
 * announced yet (also kept for the next run's start, takeNews).
 */
export function refreshUnlocks() {
  if (!source) return [];
  const steps = climb(store.steps, experience());
  if (steps !== store.steps) {
    store.steps = steps;
    keep();
  }
  reopen();
  news = FEATURE_IDS.filter((id) => open.has(id) && !store.told.includes(id));
  if (news.length) {
    store.told.push(...news);
    keep();
  }
  return news.slice();
}
/** What opened at the last game over, once: for the line at the start of the next run. */
export function takeNews() {
  const n = news;
  news = [];
  return n;
}

// ---- debug menu ----

/** Everything open (true) or back on the ladder (false). */
export function debugUnlockAll(on) {
  store.vet = !!on;
  if (on) store.told = FEATURE_IDS.slice();
  keep();
  reopen();
}
/** The ladder from the start: runs and metres counted from now, nothing announced. */
export function debugResetUnlocks() {
  const s = source ? source.stats() : {};
  Object.assign(store, { vet: false, steps: 0, told: [], base: { runs: s.runs || 0, m: s.m || 0 } });
  keep();
  reopen();
  news = [];
}
/** Debug "wipe everything": a brand-new player, on the ladder from the start. */
export function forgetUnlocks() {
  Object.assign(store, { vet: false, steps: 0, told: [], base: { runs: 0, m: 0 } });
  keep();
  reopen();
  news = [];
}
/** One step further up the ladder at once (announced at the next game over). */
export function debugNextStep() {
  store.steps = Math.min(LADDER.length, store.steps + 1);
  keep();
  reopen();
}
/** For the debug menu's title: steps open and runs counted. */
export const unlockDebugLine = () =>
  (store.vet ? "ALL" : store.steps + "/" + LADDER.length) + " · " + experience().runs;
