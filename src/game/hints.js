// First-time hints: the first time something happens in a run (a boss, a road event, a passenger, each power-up,
// a kind of traffic, rain, a new zone...), the run stands still and a short card says what it is and what to do,
// with an arrow on the thing itself. Each hint comes once per player (remembered in the save, data/hints.js); a tap
// anywhere carries on (and that same touch steers), and the card has a button to turn hints off. The options can
// turn them back on and show them all again.
//
// How it works: every frame of a run checkHints() goes through the hints not yet seen, in priority order, and asks
// each one whether its thing is on screen now. The first that answers gets shown. Nothing is announced from inside
// the other modules: a hint that is missed (another card was up, or hints were on cooldown) simply comes up the
// next time its thing is around.
import { sfx } from "../audio/sfx.js";
import { $ } from "../core/dom.js";
import { W, cab, view } from "../core/screen.js";
import { showDebugButton } from "../debug/debug-menu.js";
import { HINT_IDS, TAUGHT_BY_TUTORIAL, loadHints, storeHints } from "../data/hints.js";
import { tr } from "../i18n/index.js";
import { paxBox } from "../passengers/passengers.js";
import { hornButtonAt } from "../ui/horn-button.js";
import { playerCar } from "../vehicles/vehicles.js";
import { zoneId } from "../world/zones.js";
import { Y, landY, laneBase } from "./layout.js";
import { COMBO_WINDOW } from "./near-miss.js";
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

// seconds of game time between two hints, so the first runs are not one card after another
const GAP = 2.5;
// a tap within this many milliseconds of the card appearing does not close it (it was meant for the steering)
const TAP_GUARD = 450;

// ---- where things are on screen (frame pixels), or null when they are not there yet ----

const ahead = (x, margin = 12) => x > player.x + 16 && x < W - margin;
function itemOnScreen(test) {
  for (const it of world.items) {
    const x = it.x - game.scroll;
    if (test(it.k) && ahead(x)) return { x, y: landY(it.lane) - 16 };
  }
  return null;
}
const OBSTACLE_TOP = { bus: 40, car: 26, dp: 26, moto: 22, kick: 12, hole: 6, stall: 30 };
function obstacleOnScreen(k) {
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
const onCar = () => ({ x: player.x, y: Y.carTop - 4 });
const nowhere = () => ({ x: null, y: 0 });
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
    return o ? { x: o.x - 3, y: Y.road - 88 } : null;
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
// a zone's hint already says what its birds do: once it has been shown, theirs is not needed
const ALSO_COVERS = { tevere: ["star"], fori: ["gull"] };

// ---- the card ----

const box = $("hint"),
  card = $("h-card");

/** Shows hint `id`, standing the run still, with the arrow at (x, y) in frame pixels (no arrow when x is null). */
function showCard(id, at, counter = "") {
  hint.id = id;
  hint.shownAt = performance.now();
  hint.x = at.x === null ? null : Math.round(Math.max(10, Math.min(W - 10, at.x)));
  hint.y = Math.round(at.y);
  $("h-t").textContent = tr("h_" + id + "T");
  $("h-n").textContent = counter;
  $("h-b").innerHTML = tr(id === "dirty" && playerCar().bike ? "h_dirtyB" : "h_" + id);
  box.hidden = false;
  showDebugButton();
  placeCard();
  sfx.ding();
}
// The card goes on the other half of the screen from the arrow, so it never hides what it explains: under the
// HUD (and the pause button's row) for things on the road, just above the road for things in the sky.
function placeCard() {
  const u = cab.clientWidth / W;
  const upper = hint.x !== null && hint.y < view.H * 0.45;
  card.style.top = upper ? Math.round(Math.max(hint.y + 26, view.H * 0.42) * u) + "px" : Math.round(50 * u) + "px";
}

function closeCard() {
  hint.id = null;
  box.hidden = true;
  showDebugButton();
  hint.nextAt = game.time + GAP;
  game.lastFrameAt = performance.now();
}

/** Called every frame of a run: puts up the first hint whose thing is on screen and has not been seen yet. */
export function checkHints() {
  if (hint.id || store.off || game.screen !== "play" || game.paused || tutorial.step >= 0) return;
  if (game.time < hint.nextAt || run.meters < 8) return;
  for (const id of HINT_IDS) {
    if (seen.has(id)) continue;
    const at = WHERE[id]();
    if (!at) continue;
    seen.add(id);
    for (const other of ALSO_COVERS[id] || []) seen.add(other);
    save();
    showCard(id, at);
    return;
  }
}

// ---- options and debug ----

export const hintsOn = () => !store.off;
export function setHintsOn(on) {
  store.off = !on;
  save();
}
/** Every hint comes again (the basics the guided first drive teaches stay seen if it has been driven). */
export function replayHints() {
  seen.clear();
  if (tutorial.seen) for (const id of TAUGHT_BY_TUTORIAL) seen.add(id);
  store.off = false;
  hint.nextAt = 0;
  save();
}
/** The guided first drive reached its end: what it taught needs no hint. */
export function markTaughtByTutorial() {
  for (const id of TAUGHT_BY_TUTORIAL) seen.add(id);
  save();
}
/** Debug: forget every hint, the basics too. */
export function forgetHints() {
  seen.clear();
  store.off = false;
  hint.nextAt = 0;
  save();
}
/** Whether the card on screen has been up long enough to be closed by a tap (not by the tap that was already coming). */
export const hintClosable = () => !!hint.id && performance.now() - hint.shownAt >= TAP_GUARD;
export const hintCount = () => [seen.size, HINT_IDS.length];
/** Debug: show every card one after the other, over whatever is on screen (each tap shows the next). */
export function demoHints() {
  hint.demo = 0;
  showCard(HINT_IDS[0], nowhere(), "1/" + HINT_IDS.length);
}

// The card closes on a tap anywhere. The tap is not stopped, so the same touch goes on to steer the car.
export function initHints() {
  box.addEventListener("pointerdown", () => {
    if (!hintClosable()) return;
    advance();
  });
  $("h-off").addEventListener("pointerdown", (e) => e.stopPropagation());
  $("h-off").addEventListener("click", () => {
    sfx.click();
    if (hint.demo < 0) setHintsOn(false);
    hint.demo = -1;
    closeCard();
  });
  addEventListener("keydown", (e) => {
    if (hint.id && (e.key === "Enter" || e.key === " ") && performance.now() - hint.shownAt > TAP_GUARD) {
      e.preventDefault();
      advance();
    }
  });
  addEventListener("resize", () => hint.id && placeCard());
}
function advance() {
  if (hint.demo >= 0 && hint.demo < HINT_IDS.length - 1) {
    hint.demo++;
    showCard(HINT_IDS[hint.demo], nowhere(), hint.demo + 1 + "/" + HINT_IDS.length);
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
