// First-time hints, the second half of the guide (the first half is the guided first drive, game/tutorial.js; both
// speak through the same card, ui/guide-card.js). The first time something happens in a run (a boss, a road event, a passenger, each power-up,
// a kind of traffic, rain, a new zone...), the run stands still and a short card says what it is and what to do,
// with an arrow on the thing itself. Each hint comes once per player (remembered in the save, data/hints.js); a tap
// anywhere carries on (and that same touch steers), and the card has a button to turn hints off. The options can
// turn them back on, or start the whole guide again from the first drive.
//
// How it works: every frame of a run checkHints() goes through the hints not yet seen, in priority order, and asks
// each one whether its thing is on screen now. The first that answers gets shown. Nothing is announced from inside
// the other modules: a hint that is missed (another card was up, or hints were on cooldown) simply comes up the
// next time its thing is around.
import { W } from "../core/screen.js";
import { HINT_IDS, LESSONS, URGENT_HINTS, hintDue, hintsPerRun, loadHints, storeHints } from "../data/hints.js";
import { tr } from "../i18n/index.js";
import { paxBox } from "../passengers/passengers.js";
import { hideGuideCard, liveFoot, showGuideCard, stopFoot } from "../ui/guide-card.js";
import { hornButtonAt } from "../ui/horn-button.js";
import { playerCar } from "../vehicles/vehicles.js";
import { zoneId } from "../world/zones.js";
import { Y, landY, laneBase, playerLane } from "./layout.js";
import { COMBO_WINDOW } from "./near-miss.js";
import { vigileOnScreen } from "../encounters/vigile.js";
import { runnableRed, touchScreen } from "../encounters/red-run.js";
import { COATTO_TIME, coatto } from "../powerups/coatto.js";
import { bet } from "../progress/bet.js";
import { experience } from "../progress/unlocks.js";
import { nasoneX } from "../world/nasone.js";
import { gullThiefAt } from "../encounters/gull-thief.js";
import { daresArmed } from "./dares.js";
import { activeFestival } from "../world/festivals.js";
import {
  bossFight,
  game,
  hint,
  horn,
  nearMiss,
  player,
  roadEvent,
  run,
  sky,
  taxi,
  tutorial,
  umbrella,
  world,
} from "./state.js";

/** What the player has been shown: { seen: [ids], off }. */
const store = loadHints(tutorial.seen);
const seen = new Set(store.seen);
const save = () => {
  store.seen = [...seen];
  storeHints(store);
};

// seconds of game time between two hints (and before the first of a run), so the first runs are not one card after
// another; on top of that a run has a quota of cards (data/hints.js, hintsPerRun)
const GAP = 10,
  FIRST_GAP = 6;
let shown = 0, // cards shown so far this run (not counting the urgent ones)
  runsBefore = 0; // runs played before this one
const URGENT = new Set(URGENT_HINTS);
const quotaLeft = () => shown < hintsPerRun(runsBefore);
/** A new run begins: its quota of cards is whole again (game/flow.js resetRun). */
export function resetRunHints() {
  shown = 0;
  runsBefore = experience().runs;
  hint.nextAt = game.time + FIRST_GAP;
}
// a tap within this many milliseconds of the card appearing does not close it (it was meant for the steering)
const TAP_GUARD = 450;

// ---- where things are on screen (frame pixels), or null when they are not there yet ----

const ahead = (x, margin = 12) => x > player.x + 16 && x < W - margin;
export function itemOnScreen(test) {
  for (const it of world.items) {
    const x = it.x - game.scroll;
    if (test(it.k) && ahead(x)) return { x, y: landY(it.lane) - 16 };
  }
  return null;
}
const OBSTACLE_TOP = { bus: 40, car: 26, dp: 26, moto: 22, kick: 12, hole: 6, stall: 30 };
export function obstacleOnScreen(k) {
  for (const o of world.obstacles) {
    if (o.k !== k || o.hit) continue;
    if (ahead(o.x, Math.min(o.hw, 30))) return { x: o.x, y: laneBase(Math.round(o.lf ?? o.lane)) - OBSTACLE_TOP[k] };
  }
  return null;
}
function birdOnScreen(test) {
  for (const b of world.birds) if (!b.flee && test(b) && b.x > 16 && b.x < W - 16) return { x: b.x, y: b.y - 6 };
  return null;
}
export const onCar = () => ({ x: player.x, y: Y.carTop - 4 });
export const nowhere = () => ({ x: null, y: 0 });
const bossAttack = (k) => {
  const b = bossFight.boss,
    a = b && b.atk;
  if (!a || a.ph !== "warn" || a.k !== k) return null;
  // the red lane: pointed at away from the car, so the arrow is on the red and not on the car
  return k === "L" ? { x: player.x < W / 2 ? W * 0.75 : W * 0.25, y: landY(a.lane) - 2 } : { x: a.cx, y: Y.road - 4 };
};
const eventOn = (k) => (roadEvent.current && roadEvent.current.k === k ? nowhere() : null);

/** For each hint: where its thing is when it is around (the arrow points there; x null for no arrow), else null. */
const WHERE = {
  bossL: () => bossAttack("L"),
  bossC: () => bossAttack("C"),
  boss: () => {
    const b = bossFight.boss;
    return b && b.ph === "in" && b.t > 0.8 ? { x: Math.min(b.x, W - 20), y: b.y - 18 } : null;
  },
  light: () => {
    const o = world.obstacles.find((q) => q.k === "light" && q.ph === "red");
    if (o) o.told = 1; // (the red-run card waits for another light: one card per light)
    return o ? { x: o.x - 3, y: Y.road - 88 } : null;
  },
  // standing at a red: the arrows in front of the car. The red lasts a moment more, to try it after the card.
  redRun: () => {
    const o = runnableRed();
    if (!o || o.told) return null;
    o.hold = Math.max(o.hold, 2.4);
    return { x: player.x + playerCar().hw + 8, y: laneBase(playerLane()) - 14 };
  },
  derby: () => eventOn("derby"),
  strike: () => eventOn("strike"),
  market: () => {
    if (!eventOn("market")) return null;
    return obstacleOnScreen("stall") || itemOnScreen((k) => k === "fruit");
  },
  paxWait: () => {
    const x = taxi.pax.st === "wait" ? paxBox() : null;
    return x !== null && ahead(x, 20) ? { x, y: landY(1) - 10 } : null;
  },
  paxRide: () => (taxi.pax.st === "ride" ? onCar() : null),
  /* Coatto mode, Er Vigile, the nasone, the quirky passengers, the cousin's bet */
  vigile: () => vigileOnScreen(),
  nasone: () => {
    const x = nasoneX();
    return x !== null && ahead(x, 16) ? { x, y: Y.front - 2 } : null;
  },
  coatto: () => (coatto.t > COATTO_TIME - 0.8 ? onCar() : null),
  paxInfl: () => (taxi.pax.st === "ride" && taxi.pax.type === "influencer" ? onCar() : null),
  // the politician's clock, in the fare panel at the top right (passengers/draw.js)
  paxPol: () => (taxi.pax.st === "ride" && taxi.pax.type === "politico" ? { x: W - 14, y: 32 } : null),
  paxPil: () => (taxi.pax.st === "ride" && taxi.pax.type === "pellegrino" ? onCar() : null),
  bet: () => (bet.live && run.meters > 40 ? nowhere() : null),
  /* the thieving gull, roadworks, the car-free Sunday, dares, Rome stickers, festivals */
  gullThief: () => gullThiefAt(),
  works: () => eventOn("works"),
  carfree: () => eventOn("carfree"),
  sticker: () => itemOnScreen((k) => k === "sticker"),
  dares: () => (daresArmed().length && run.meters > 30 ? nowhere() : null),
  carnevale: () => festivalHint("carnevale"),
  ferragosto: () => festivalHint("ferragosto"),
  nataleRoma: () => festivalHint("nataleRoma"),
  wash: () => {
    const o = world.obstacles.find((q) => q.k === "wash" && !q.hit);
    return o && o.x < W - 10 && o.x > player.x + 30 ? { x: o.x, y: laneBase(o.lane) - 58 } : null;
  },
  bus: () => obstacleOnScreen("bus"),
  moto: () => obstacleOnScreen("moto"),
  dp: () => obstacleOnScreen("dp"),
  kick: () => obstacleOnScreen("kick"),
  hole: () => obstacleOnScreen("hole"),
  car: () => obstacleOnScreen("car"),
  // right after the first close call, while its "+10" is still in the air
  near: () => (nearMiss.count > 0 && nearMiss.t > COMBO_WINDOW - 1 ? onCar() : null),
  scudo: () => itemOnScreen((k) => k === "scudo"),
  turbo: () => itemOnScreen((k) => k === "turbo"),
  horn: () => itemOnScreen((k) => k === "horn"),
  roof: () => itemOnScreen((k) => k === "roof"),
  magnet: () => itemOnScreen((k) => k === "magnet"),
  cornetto: () => itemOnScreen((k) => k === "cornetto"),
  sponge: () => itemOnScreen((k) => k === "sponge"),
  coin: () => itemOnScreen((k) => k === "coin"),
  flock: () => {
    const n = world.birds.filter((b) => !b.flee && b.x > 0 && b.x < W).length;
    return n >= 5 ? birdOnScreen(() => true) : null;
  },
  // the horn button, once it is charged and there are a few birds about to try it on
  hornBtn: () => {
    if (horn.cd > 0 || run.meters < 60) return null;
    const n = world.birds.filter((b) => !b.flee && b.x > 0 && b.x < W).length;
    return n >= 2 ? hornButtonAt() : null;
  },
  gull: () => birdOnScreen((b) => b.gull),
  star: () => birdOnScreen((b) => b.star),
  umb: () => (umbrella.hits > 0 && umbrella.fx && run.meters < 60 ? onCar() : null),
  dirty: () => (player.splats.length ? onCar() : null),
  rain: () => (sky.raining && sky.rain > 0.3 ? nowhere() : null),
  // (not in the first stretch: a run that starts in the evening would open with it, before anything about driving)
  sunset: () => (run.meters > 150 && (sky.phase === "sunset" || sky.phase === "night") ? nowhere() : null),
  tevere: () => (zoneId() === "tevere" ? nowhere() : null),
  venezia: () => (zoneId() === "venezia" ? nowhere() : null),
  fori: () => (zoneId() === "fori" ? nowhere() : null),
};
// a festival's card, once the run has got going
const festivalHint = (id) => (activeFestival() === id && run.meters > 60 ? nowhere() : null);
// a zone's hint already says what its birds do: once it has been shown, theirs is not needed
const ALSO_COVERS = { tevere: ["star"], fori: ["gull"] };

// ---- the card (ui/guide-card.js, shared with the guided first drive) ----

/** Shows hint `id`, standing the run still, with the arrow at (x, y) in frame pixels (no arrow when x is null). */
function showCard(id, at, counter = "") {
  hint.id = id;
  showGuideCard({
    title: tr("h_" + id + "T"),
    body: tr(
      id === "dirty" && playerCar().bike ? "h_dirtyB" : "h_" + id + (id === "redRun" && !touchScreen() ? "K" : ""),
    ),
    tag: counter,
    foot: stopFoot(),
    button: tr("hintOff"),
    at,
    onTap: () => hintClosable() && advance(),
    onButton: () => {
      if (hint.demo < 0) setHintsOn(false);
      hint.demo = -1;
      closeCard();
    },
  });
}

function closeCard() {
  hint.id = null;
  hideGuideCard();
  hint.nextAt = game.time + GAP;
  game.lastFrameAt = performance.now();
}

/** Called every frame of a run: puts up the first hint whose thing is on screen and has not been seen yet. */
export function checkHints() {
  if (hint.id || store.off || game.screen !== "play" || game.paused || tutorial.step >= 0) return;
  if (run.meters < 8) return;
  // in the gap between two cards, or with the run's quota used up, only the urgent ones can come up
  const pool = game.time < hint.nextAt || !quotaLeft() ? URGENT_HINTS : HINT_IDS;
  for (const id of pool) {
    if (seen.has(id) || !hintDue(id, runsBefore)) continue;
    const at = WHERE[id]();
    if (!at) continue;
    if (!URGENT.has(id)) shown++;
    seen.add(id);
    for (const other of ALSO_COVERS[id] || []) seen.add(other);
    save();
    showCard(id, at);
    return;
  }
}

// ---- options and debug ----

export const hintsOn = () => !store.off;
/** Whether hint `id`'s card has not been shown to this player yet (with hints on). */
export const hintUnseen = (id) => !store.off && !seen.has(id) && HINT_IDS.includes(id);
/** Whether hint `id`'s card has still to come up, and can come up in this run (the event alerts, game/alerts.js, wait for it). */
export const hintPending = (id) =>
  // (a card that has to wait for a later run, or for a run with cards left, will not say it this time)
  hintUnseen(id) && (URGENT.has(id) || (quotaLeft() && hintDue(id, runsBefore)));
export function setHintsOn(on) {
  store.off = !on;
  save();
}
/** What a lesson of the guided first drive has just taught needs no hint of its own. */
export function markTaught(ids) {
  for (const id of ids) seen.add(id);
  save();
}
/**
 * The whole guide from the start: every hint forgotten and switched back on. Used just before the guided first
 * drive is driven again (each lesson then marks what it teaches), and by the debug menu.
 */
export function forgetHints() {
  seen.clear();
  store.off = false;
  hint.nextAt = 0;
  save();
}
/** Whether the card on screen has been up long enough to be closed by a tap (not by the tap that was already coming). */
export const hintClosable = () => !!hint.id && performance.now() - hint.shownAt >= TAP_GUARD;
export const hintCount = () => [seen.size, HINT_IDS.length];
/** The text key of a lesson of the first drive (on a bike the droppings land on the helmet, not the windscreen). */
export const lessonText = (id) => "l_" + id + (id === "glass" && playerCar().bike ? "B" : "");

/**
 * Debug: show every card of the guide one after the other, over whatever is on screen (each tap shows the next):
 * the lessons of the guided first drive first, then the hints.
 */
const DEMO = [...LESSONS.map((l) => ["l", l.id]), ...HINT_IDS.map((id) => ["h", id])];
export function demoHints() {
  hint.demo = 0;
  showDemoCard();
}
function showDemoCard() {
  const [kind, id] = DEMO[hint.demo],
    counter = hint.demo + 1 + "/" + DEMO.length;
  if (kind === "h") return showCard(id, nowhere(), counter);
  // a lesson, shown as it looks in the first drive, but standing still like the hints
  hint.id = "lesson:" + id;
  showGuideCard({
    title: tr("l_" + id + "T"),
    body: tr(lessonText(id)),
    tag: counter,
    foot: liveFoot(),
    button: tr("skip"),
    at: nowhere(),
    onTap: () => hintClosable() && advance(),
    onButton: () => {
      hint.demo = -1;
      closeCard();
    },
  });
}
function advance() {
  if (hint.demo >= 0 && hint.demo < DEMO.length - 1) {
    hint.demo++;
    showDemoCard();
    return;
  }
  hint.demo = -1;
  closeCard();
}

/** Clears a card left up when the run ends or the game goes back to the menu. */
export function dropHint() {
  if (hint.id) {
    hint.demo = -1;
    closeCard();
  }
}
