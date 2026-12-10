// "La città si sveglia": what a new player meets on the road comes a little at a time. The first runs have only
// the core of the game (birds and their droppings, coins, sponges, the maritozzo, traffic, potholes and traffic
// lights); then the rest of the city joins in, one or two things at a time: the simplest and most rewarding first,
// the bosses and the trickier events later, the quirky passengers after the ordinary ones, Coatto mode after the
// close-call combo, Er Vigile and the dares last. (The horn is not on the ladder: it is bought in the shop.)
//
// Each step is earned with a challenge ("sfida della città"): every step has a goal of its own to reach in one run
// (drive 500 m, dodge 20 droppings...), the goals growing with the steps so they teach the game as they go. A daily
// mission completed (progress/) also counts as a challenge won: whichever comes first opens the next step. Either
// way the ladder climbs at most one step per run, at game over (not when a run is left from the pause menu), never
// in the middle of a run: what a run has is decided before it starts, and what has just opened is told on the
// game-over screen (game/flow.js) and once more as the next run gets going. A mission completed while a challenge
// was already won that run is kept for a later run (up to MAX_CREDIT of them).
//
// Players who already knew the game before the ladder existed get everything at once: the first time the ladder
// loads, a save with some history (a few runs, trophies, a zone reached, things bought...) is marked as a veteran.
//
// The spawners ask unlocked(id). This module has no DOM and imports only storage, so the tests can load it.
import { KEYS, readJson, writeJson } from "../core/storage.js";

/**
 * The ladder: winning `goal` (in one run: key as the progress module's run numbers, n the target) opens `ids`.
 *  powers     the shield and the moka turbo (entities/pickups.js)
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
 * Goal keys: m (metres), dodged, coins (picked up on the road), streakMax (droppings dodged in a row), nearMax (the
 * best close-call combo), corn (maritozzi), zone (zones driven into beyond the start), score.
 */
export const LADDER = [
  { goal: { key: "m", n: 500, fmt: "m" }, ids: ["powers"] },
  { goal: { key: "dodged", n: 20 }, ids: ["combo", "wash"] },
  { goal: { key: "coins", n: 30 }, ids: ["pax"] },
  { goal: { key: "m", n: 1200, fmt: "m" }, ids: ["powerups"] },
  { goal: { key: "streakMax", n: 20 }, ids: ["nasone", "stickers"] },
  { goal: { key: "nearMax", n: 4 }, ids: ["events", "festivals"] },
  { goal: { key: "m", n: 2000, fmt: "m" }, ids: ["boss"] },
  { goal: { key: "dodged", n: 50 }, ids: ["coatto", "bet"] },
  { goal: { key: "corn", n: 2 }, ids: ["gull", "quirky"] },
  { goal: { key: "zone", n: 1 }, ids: ["vigile", "cityEvents"] },
  { goal: { key: "score", n: 3000 }, ids: ["dares"] },
];
export const FEATURE_IDS = LADDER.flatMap((s) => s.ids);
const stepIndex = (id) => LADDER.findIndex((s) => s.ids.includes(id));
/** Daily missions kept for later, at most (one step each, one step per run). */
export const MAX_CREDIT = 3;

/** Whether a run's numbers reach a step's goal. */
export const goalReached = (step, runNums) => !!step && (runNums[step.goal.key] || 0) >= step.goal.n;

/**
 * The ladder after a game over, from its state { steps, met, credit }: met, the next step's challenge was won this
 * run (or one before it, left from the pause menu); credit, daily missions completed and not used yet. Returns the
 * new state: one step at most, the challenge first, a mission otherwise.
 */
export function climb({ steps, met, credit }) {
  if (steps >= LADDER.length) return { steps, met: false, credit: 0 };
  if (met) return { steps: steps + 1, met: false, credit };
  if (credit > 0) return { steps: steps + 1, met: false, credit: credit - 1 };
  return { steps, met, credit };
}

/** The features open with this many steps (every one for a veteran). */
export function openFeatures(steps, veteran = false) {
  return new Set(veteran ? FEATURE_IDS : LADDER.slice(0, steps).flatMap((s) => s.ids));
}

/** Challenges still to win before feature `id` opens (0 when it is open). */
export function stepsUntil(id, steps, veteran = false) {
  const i = stepIndex(id);
  if (i < 0 || veteran || i < steps) return 0;
  return i - steps + 1;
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

// the ladder of the first version (a step every few runs) had the horn as its second step: a save from then has
// one step more counted than it has now, once past it
const OLD_HORN_STEP = 1;

/**
 * The stored state made whole. vet: null until this version has looked at the save (then true for a veteran or
 * the debug menu's "everything open"); steps: how many steps of the ladder are open; told: features already
 * announced; met: the next step's challenge is won; credit: daily missions not used yet; best: the best number
 * reached towards the next step's goal; base: runs not counted (the debug menu's "start again" counts from the
 * totals then; the first-time hints pace themselves on the runs). v: 2 since the ladder climbs with challenges.
 */
export function normaliseUnlocks(raw) {
  const u = { v: 2, vet: null, steps: 0, told: [], met: false, credit: 0, best: 0, base: { runs: 0, m: 0 } };
  if (!raw || typeof raw !== "object") return u;
  if (typeof raw.vet === "boolean") u.vet = raw.vet;
  if (Number.isInteger(raw.steps)) {
    let n = raw.steps;
    if (raw.v !== 2 && n > OLD_HORN_STEP) n--; // (the horn's step is gone)
    u.steps = Math.min(Math.max(n, 0), LADDER.length);
  }
  if (Array.isArray(raw.told)) u.told = FEATURE_IDS.filter((id) => raw.told.includes(id));
  if (raw.v === 2) {
    u.met = raw.met === true;
    if (Number.isInteger(raw.credit)) u.credit = Math.min(Math.max(raw.credit, 0), MAX_CREDIT);
    if (Number.isFinite(raw.best)) u.best = Math.max(0, raw.best);
  }
  if (raw.base && typeof raw.base === "object")
    for (const k of ["runs", "m"]) u.base[k] = Number.isFinite(raw.base[k]) ? raw.base[k] : 0;
  return u;
}

// ---- the game's side ----

const stored = readJson(KEYS.unlocks);
const store = normaliseUnlocks(stored);
const keep = () => writeJson(KEYS.unlocks, store);
// source: stats() the lifetime statistics ({ runs, m }), set by initUnlocks; open: the features open now; news:
// what the last game over opened, for the next run's start
let source = null,
  open = new Set(FEATURE_IDS),
  news = [];
const reopen = () => (open = openFeatures(store.steps, store.vet));

/** The player's experience: runs and metres since the count began (the first-time hints pace themselves on it). */
export function experience() {
  const s = source ? source.stats() : {};
  return { runs: Math.max(0, (s.runs || 0) - store.base.runs), m: Math.max(0, (s.m || 0) - store.base.m) };
}

/**
 * Called once the stored progress is read (game/progress-setup.js). stats(): the lifetime statistics; history():
 * what isVeteran() looks at, asked only the first time the ladder runs.
 */
export function initUnlocks(src) {
  source = src;
  if (store.vet === null) {
    store.vet = isVeteran(src.history());
    store.steps = 0;
    reopen();
    store.told = FEATURE_IDS.filter((id) => open.has(id));
    keep();
  } else if (!stored || stored.v !== 2) keep(); // (a save from the ladder by runs, written in the new shape)
  reopen();
}

/** Whether feature `id` is part of the game for this player (always, before initUnlocks). */
export const unlocked = (id) => open.has(id);
/** Challenges to win before `id` opens (0 if open). */
export const stepsLeft = (id) => (source ? stepsUntil(id, store.steps, store.vet) : 0);
/** Whether everything is open. */
export const allUnlocked = () => open.size === FEATURE_IDS.length;
/** The next step still closed (null when everything is open). */
export const comingNext = () => (allUnlocked() ? null : nextStep(store.steps, store.vet));

/**
 * The challenge for the next step, for the screens: { key, n, fmt, best (the best towards it so far), met (won,
 * opens at the next game over), credit (daily missions kept, each opens a step) }, or null when all is open.
 */
export function cityGoal() {
  const next = comingNext();
  return next ? { ...next.goal, best: store.best, met: store.met, credit: store.credit } : null;
}

/**
 * During a run (progress/progress.js), with the run's numbers: keeps the best towards the next step's goal, and
 * returns true the moment the challenge is won (once).
 */
export function cityGoalCheck(runNums) {
  const next = comingNext();
  if (!next || store.met) return false;
  const v = runNums[next.goal.key] || 0;
  if (v > store.best) store.best = v; // (written with the next change: it is only for the progress bar)
  if (v < next.goal.n) return false;
  store.met = true;
  keep();
  return true;
}

/** A daily mission was completed (progress/progress.js): it counts as a challenge won, at the next game over. */
export function cityMissionDone() {
  if (allUnlocked()) return;
  store.credit = Math.min(MAX_CREDIT, store.credit + 1);
  keep();
}

/**
 * At game over (game/flow.js): one step up the ladder if a challenge or a mission has earned it. Returns what has
 * just opened and was not announced yet (also kept for the next run's start, takeNews).
 */
export function refreshUnlocks() {
  if (!source) return [];
  const was = store.steps,
    c = climb(store);
  Object.assign(store, c);
  if (store.steps !== was) store.best = 0;
  keep();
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
const restart = (runs, m) =>
  Object.assign(store, { vet: false, steps: 0, told: [], met: false, credit: 0, best: 0, base: { runs, m } });
/** The ladder from the start: runs and metres counted from now, nothing announced. */
export function debugResetUnlocks() {
  const s = source ? source.stats() : {};
  restart(s.runs || 0, s.m || 0);
  keep();
  reopen();
  news = [];
}
/** Debug "wipe everything": a brand-new player, on the ladder from the start. */
export function forgetUnlocks() {
  restart(0, 0);
  keep();
  reopen();
  news = [];
}
/** One step further up the ladder at once (announced at the next game over). */
export function debugNextStep() {
  store.steps = Math.min(LADDER.length, store.steps + 1);
  Object.assign(store, { met: false, best: 0 });
  keep();
  reopen();
}
/** For the debug menu's title: steps open, challenge won, missions kept. */
export const unlockDebugLine = () =>
  store.vet
    ? "ALL"
    : store.steps + "/" + LADDER.length + (store.met ? " ✔" : "") + (store.credit ? " +" + store.credit : "");
