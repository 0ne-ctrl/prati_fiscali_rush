// The close-call combo ("combo da brivido"): brushing past trouble without being hurt pays extra points.
//
// Two kinds of close call:
//  - a dropping lands in your lane just beside the car (within NEAR_PX of where it would have hit);
//  - you change lane at the last moment, out of the way of a dropping about to land on you or of a car, bus,
//    scooter, pothole... about to hit you. Whatever was that close in the lane you left is "armed" at the moment
//    you leave it, and pays once it has gone by without touching you.
// Close calls within COMBO_WINDOW seconds of each other build a combo: each pays BASE_POINTS times the combo,
// up to MAX_MULT. Any hit breaks the combo. The points go into the score only (run.bonus): coins never depend on
// the score, so the economy is unchanged. Nothing counts in the tutorial, with the shield up, or from boss attacks.
import * as COMBO from "../../third_party/pixelfx/src/fx/ui/combo-counter.js";
import * as SPARK from "../../third_party/pixelfx/src/fx/impacts/hit-spark.js";
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { sfx } from "../audio/sfx.js";
import { W } from "../core/screen.js";
import { clamp, randomSeed } from "../core/util.js";
import { PAL } from "../data/palettes.js";
import { buzz } from "../device/device.js";
import { tr } from "../i18n/index.js";
import { playerCar } from "../vehicles/vehicles.js";
import { extrasCloseCall } from "./extras.js";
import { Y, playerLane } from "./layout.js";
import { progress } from "./progress-setup.js";
import { addFx, game, nearMiss, player, run, shield, tutorial, world } from "./state.js";
import { unlocked } from "../progress/unlocks.js";

/** A dropping landing this many pixels or less outside the car's hit box is a close call. */
export const NEAR_PX = 10;
/** Seconds after a close call during which the next one adds to the combo. */
export const COMBO_WINDOW = 3.5;
export const BASE_POINTS = 10;
export const MAX_MULT = 5;
/** Points for the n-th close call of a combo. */
export const nearPoints = (combo) => BASE_POINTS * Math.min(Math.max(1, combo), MAX_MULT);

// how close something in the lane you are leaving must be for the lane change to count as a last-moment dodge
const DODGE_SECONDS = 0.45; // obstacles: time until they would have touched the car
const DODGE_MIN_GAP = 14; // ... but never less than this many pixels, for slow traffic
const DROP_ABOVE = 34; // droppings: this many pixels or less above the roof, and over the car

// (and once the combo has joined the game on the city's ladder, progress/unlocks.js)
const counts = () => game.screen === "play" && tutorial.step < 0 && shield.t <= 0 && unlocked("combo");
const obstacleLane = (o) => Math.round(o.lf ?? o.lane);
// pixels between the car and an obstacle before they touch (the same box obstacles.js collides with)
const gapTo = (o) => Math.abs(o.x - player.x) - (playerCar().hw + o.hw - 4);

/** Every frame: runs the combo's clock and arms what was close in a lane the car has just left. */
export function updateNearMiss(dt, closingSpeed) {
  if (game.screen !== "play") return;
  if (nearMiss.t > 0) {
    nearMiss.t = Math.max(0, nearMiss.t - dt);
    if (!nearMiss.t) nearMiss.combo = 0;
  }
  const lane = playerLane();
  if (lane === nearMiss.lane) return;
  const left = nearMiss.lane;
  nearMiss.lane = lane;
  if (!counts()) return;
  const car = playerCar();
  for (const o of world.obstacles) {
    if (o.hit || o.hw <= 0 || o.k === "wash" || obstacleLane(o) !== left || o.x < player.x) continue;
    const gap = gapTo(o);
    if (gap >= 0 && gap < Math.max(DODGE_MIN_GAP, closingSpeed(o) * DODGE_SECONDS)) o.near = 1;
  }
  for (const p of world.droppings) {
    if (p.boss || p.lane !== left) continue;
    if (p.y > Y.carTop - DROP_ABOVE && Math.abs(p.x - player.x) < car.hw + (p.big ? 6 : 3)) p.near = 1;
  }
}

/** A dropping that did not hit the car has landed: a close call if it was armed or fell right beside the car. */
export function droppingLanded(p) {
  if (p.boss || !counts()) return;
  const reach = playerCar().hw + (p.big ? 6 : 3) + NEAR_PX;
  if (p.near || (p.lane === playerLane() && Math.abs(p.x - player.x) < reach)) closeCall(p.x, Y.carTop + 4);
}

/** An armed obstacle that went by without touching the car pays once it is fully behind it. */
export function obstacleWentBy(o) {
  if (!o.near || o.hit || gapTo(o) < 0 || o.x > player.x) return;
  o.near = 0;
  if (counts()) closeCall(player.x - playerCar().hw, Y.car - 10);
}

/** A crossing car at a red light run on purpose has gone by within a hair (encounters/red-run.js). */
export function crossCloseCall(x, y) {
  if (counts()) closeCall(x, y);
}

/** A hit (or a new run) breaks the combo. */
export function breakNearCombo() {
  nearMiss.combo = 0;
  nearMiss.t = 0;
}
export function resetNearMiss() {
  breakNearCombo();
  nearMiss.best = 0;
  nearMiss.count = 0;
  nearMiss.lane = playerLane();
}

/** The big counter in the middle of the HUD ("x10" dodges in a row, a close-call combo). One at a time: a new one
 *  replaces the one still on screen. */
export function showBigCounter(count, label, palette) {
  world.effects = world.effects.filter((f) => f.fx.meta !== COMBO.meta);
  addFx(COMBO, { x: W / 2, y: 104, count, label, palette, seed: count }, "hud");
}

function closeCall(x, y) {
  nearMiss.combo = nearMiss.t > 0 ? nearMiss.combo + 1 : 1;
  nearMiss.t = COMBO_WINDOW;
  nearMiss.count++;
  nearMiss.best = Math.max(nearMiss.best, nearMiss.combo);
  const pts = nearPoints(nearMiss.combo);
  run.bonus += pts;
  addFx(SPARK, { x: Math.round(x), y: Math.round(y), palette: PAL.thrill, seed: randomSeed() });
  // the newest "+points" replaces the one still floating, so quick close calls don't pile their words up
  world.popups = world.popups.filter((q) => !q.near);
  world.popups.push({
    near: 1,
    x: clamp(player.x, 36, W - 36),
    y: Y.carTop - 30,
    s: tr("near") + " +" + pts,
    t: 1,
    c: hex("#8ff4ff"),
  });
  sfx.near(Math.min(nearMiss.combo, MAX_MULT));
  buzz("near");
  if (nearMiss.combo >= 3) showBigCounter(nearMiss.combo, tr("nearCombo"), PAL.thrill);
  progress.ev("near");
  extrasCloseCall(); // Coatto mode, the influencer's likes (game/extras.js)
}
