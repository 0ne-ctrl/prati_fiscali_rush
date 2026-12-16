// Running a red light ("bruciare il rosso"). At a red the car brakes to the stop line by itself and waits for the
// green (game/update.js), under the birds. Once it is standing at the line, a firm swipe forward (on a keyboard:
// the right arrow twice, quickly) sends it through on red: a way out from under the droppings, at a price.
//  - The cross street has its green while you have your red: cars come out of the side street on the far side,
//    just past the light, and cross both lanes towards you, one after another (a one-way street, so they always
//    come the same way: first the far lane, then the near one). They only ever reach you if you run the red. A
//    crossing car hit is a crash like any other; one that misses you by a hair is a close call (game/near-miss.js).
//    No new car comes out once you have gone, nor in the last moments before your green (a car you could not have
//    seen never surprises you), so the trick is to go right after one has gone by.
//  - If Er Vigile stands at that light, it is a fine, his biggest (encounters/vigile.js), unless a passenger on board
//    makes it an emergency.
// The car stopped at the line shows two little arrows in front of it, and on a phone, at the first three reds, a
// little hand swiping to the right (the way the car drives); the first time, a hint card says what to do.
// Available from the first run (it comes with the traffic lights), the vigile keeps his own step of the ladder.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { sfx } from "../audio/sfx.js";
import { W, emissive, fill, painter } from "../core/screen.js";
import { KEYS, readText, writeText } from "../core/storage.js";
import { clamp, keepIf, pick, random, rnd } from "../core/util.js";
import { COL, PARKED_CAR_COLORS } from "../data/palettes.js";
import { redLight } from "../entities/obstacles.js";
import { crashInto } from "../game/damage.js";
import { Y, laneBase, playerLane } from "../game/layout.js";
import { crossCloseCall } from "../game/near-miss.js";
import { game, hint, player, sky, tutorial, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { outlined } from "../render/outline.js";
import { playerCar } from "../vehicles/vehicles.js";
import { vigileSawRed } from "./vigile.js";

/** Where the side street crosses the road, in pixels past the stop line (beyond the vigile and his sign). */
export const CROSS_DX = 58;
/** Half the width of the side street's mouth on the far pavement (render/props.js keeps props off it). */
export const SIDE_STREET_HW = 12;
const CAR_HW = 8; // a crossing car seen from the front is narrow
// a crossing car's lane position: it comes out of the side street above the far lane (lf 2.4) and leaves the
// screen below the near one (lf -1); in between it moves at 1.6 to 2 lanes a second
const LF_FROM = 2.4,
  LF_TO = -1;
// no new crossing car once your green is this close (seconds left of the red, counted while you wait)
const QUIET_BEFORE_GREEN = 1.3;
// the swipe: this much push forward (in steering units, game/input.js: a finger's frame pixels x 1.5) within
// PUSH_MS while the car is held at the line, and mostly sideways (a vertical part over SIDEWAYS of it spoils it).
// That is above the keyboard's steering speed (STEER_SPEED, 170 a second): steering forward against the line
// as usual, or a lane swipe that drifts forward, never runs the red by accident (at 32 in 300 ms, both did).
// (It was 64 in 200 ms, which a medium-quick swipe missed more often than not: 48 in 250 ms, about 13% of the
// screen's width, still keeps normal steering well under it.)
const PUSH_PX = 48,
  PUSH_MS = 250,
  SIDEWAYS = 0.75;
const DOUBLE_TAP_MS = 350; // the keyboard's two presses of the right arrow
const NEAR_PX = 12; // a crossing car this close (beside the hit box) is a close call
const LAUNCH = 1.2; // seconds of hard acceleration after going
const HAND_REDS = 3; // the swipe hand is shown at this many red lights, then it stops (or at once once a red is run)

/** cars: the crossing cars { x, lf, v, col, light, hit, near }; launchT: seconds of the launch still to go. */
export const redRun = { cars: [], launchT: 0 };
let keyAt = 0;

export function resetRedRun() {
  redRun.cars.length = 0;
  redRun.launchT = 0;
  keyAt = 0;
}

/** The car may not go past this x at a red (game/update.js holds it there). */
export const lineLimit = (rl) => rl.x - playerCar().hw - 6;

/** The red light the car is standing at and could run now, or null. */
export function runnableRed() {
  if (game.screen !== "play" || game.paused || hint.id || tutorial.step >= 0) return null;
  const rl = redLight();
  return rl && rl.stopped && rl.ph === "red" ? rl : null;
}
// at the line: the steering target up against it, or where braking left the car (a few pixels short of it)
const atLine = (rl) => player.tx >= lineLimit(rl) - 9;

/** Whether the car is in its hard launch after running a red (game/update.js accelerates faster then). */
export const redRunLaunch = () => redRun.launchT > 0;

/**
 * A finger has moved by dx sideways and dy up or down, in steering units (game/input.js). f is that finger's own
 * record: a push forward of PUSH_PX within PUSH_MS while the car is at the line runs the red. Moving back, a slow
 * push or a swipe that is more up or down than forward does not.
 */
export function redRunDrag(f, dx, dy, now) {
  const rl = runnableRed();
  // (a pixel or two back is a finger's wobble, not moving back)
  if (!rl || dx < -3 || !atLine(rl)) {
    f.rr = null;
    return;
  }
  if (!dx && !dy) return;
  // the moves of the last PUSH_MS (a sliding window: a flick that follows a slow drift is not cut in two)
  const rr = (f.rr = (f.rr || []).filter((s) => now - s.t <= PUSH_MS));
  rr.push({ t: now, dx, dy: Math.abs(dy) });
  const d = rr.reduce((a, s) => a + s.dx, 0),
    v = rr.reduce((a, s) => a + s.dy, 0);
  if (v > d * SIDEWAYS + 6)
    f.rr = null; // (a lane swipe, not a push)
  else if (d >= PUSH_PX) {
    f.rr = null;
    runRed(rl);
  }
}

/** A fresh press of the right arrow (or D): the second within DOUBLE_TAP_MS, at the line, runs the red. */
export function redRunKey(now) {
  const rl = runnableRed();
  if (!rl) keyAt = 0;
  else if (keyAt && now - keyAt < DOUBLE_TAP_MS && atLine(rl)) {
    keyAt = 0;
    runRed(rl);
  } else keyAt = now;
}

function runRed(rl) {
  writeText(KEYS.redHand, HAND_REDS); // (the player knows the gesture now)
  rl.ran = true; // redLight() lets it go: no more braking for it, no more holding the car at the line
  redRun.launchT = LAUNCH;
  game.speed = Math.max(game.speed, 30);
  player.ftx = null; // the push beyond the line is spent, the car does not lurch to where the finger went
  world.popups.push({
    x: clamp(player.x, 44, W - 44),
    y: Y.carTop - 34,
    s: tr("rr_go"),
    t: 1.2,
    c: hex("#ffb04a"),
  });
  sfx.brake(); // (the tyres squeal)
  sfx.whoosh();
  vigileSawRed(rl);
}

const crossY = (lf) => Math.round(laneBase(0) + (laneBase(1) - laneBase(0)) * lf);

export function updateRedRun(dt, playing) {
  if (redRun.launchT > 0) redRun.launchT -= dt;
  if (playing && tutorial.step < 0)
    for (const o of world.obstacles) {
      // the side street's traffic, while you have your red, once the street is on screen
      if (o.k !== "light" || o.ph !== "red" || o.ran || o.hold < QUIET_BEFORE_GREEN) continue;
      if (o.x + CROSS_DX > W + 6) continue;
      if (o.xt === undefined) o.xt = rnd(0.3, 0.8);
      if ((o.xt -= dt) > 0) continue;
      o.xt = rnd(1.1, 2);
      redRun.cars.push({ x: o.x + CROSS_DX, lf: LF_FROM, v: rnd(1.6, 2), col: pick(PARKED_CAR_COLORS), light: o });
      if (random() < 0.3) sfx.carHonk();
    }
  const reach = playerCar().hw + CAR_HW - 4,
    lane = playerLane();
  for (const c of redRun.cars) {
    c.x -= game.speed * dt; // the junction goes by with the road
    c.lf -= c.v * dt;
    if (!playing || c.hit || !c.light.ran) continue;
    const dx = Math.abs(c.x - player.x),
      cl = Math.round(c.lf);
    if (cl === lane && dx < reach) {
      c.hit = 1;
      c.k = "cross";
      c.lane = c.home = clamp(cl, 0, 1);
      crashInto(c);
      continue;
    }
    // brushed past: beside it in its lane, or across its path less than a lane ahead of it or behind it
    if (!c.near && dx < reach + NEAR_PX && Math.abs(c.lf - lane) < 1.1) c.near = 1;
    if (c.near === 1 && (c.lf < -0.5 || c.x < player.x - reach)) {
      c.near = 2;
      crossCloseCall(player.x, Y.car - 10);
    }
  }
  keepIf(redRun.cars, (c) => c.lf > LF_TO && c.x > -40);
}

// ---- drawing ----

const HEADLIGHT = hex("#fff2b0"),
  TAIL = hex("#3a3a40"),
  ARROW = hex("#ffc83a");

/**
 * The red-light pieces, by layer (render/frame.js): "street" the side street's mouth on the far pavement (after the
 * traffic lights), 1 and 0 the crossing cars in each lane (after that lane's traffic), -1 those already past the
 * near lane (after both lanes), and the arrows in front of a car that can run the red.
 */
export function drawRedRun(layer) {
  if (layer === "street") {
    for (const o of world.obstacles) if (o.k === "light") sideStreet(Math.round(o.x + CROSS_DX));
    return;
  }
  const p = painter();
  for (const c of redRun.cars) {
    const l = c.lf >= 0.5 ? 1 : c.lf >= -0.5 ? 0 : -1;
    if (l === layer && c.x > -20 && c.x < W + 20) outlined(() => crossingCar(p, Math.round(c.x), crossY(c.lf), c.col));
  }
  const rl = layer === playerLane() && runnableRed();
  if (rl && atLine(rl)) {
    const x = Math.round(player.x + playerCar().hw + 5);
    goArrows(x, laneBase(layer) - 12);
    // (not while the hint card about the red is up: that would use up one of the hand's lights unseen)
    if (!hint.id && swipeHandAt(rl)) swipeHand(p, Math.round(player.x - 14), Y.carTop - 30);
  }
}

// (touchScreen: the main pointer is a finger; a keyboard and mouse show the key hint instead)
// whether this light shows the hand: on a touch screen, at the first HAND_REDS lights (counted once each, when the
// car first stands at the line, and remembered)
export const touchScreen = () => typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
function swipeHandAt(rl) {
  if (rl.hand === undefined) {
    const n = Number(readText(KEYS.redHand)) || 0;
    rl.hand = touchScreen() && n < HAND_REDS;
    if (rl.hand) writeText(KEYS.redHand, n + 1);
  }
  return rl.hand;
}

// a hand pointing right, swiping to the right with a trail behind it, then a pause: "like this". It is drawn at
// twice the pixel size, over the car (not on the zebra crossing, whose stripes it got lost in), on a dark plate.
const HAND = [
  "..xxx........",
  ".xooox.......",
  "xxoooxxxxxxx.",
  "xooooooooooox",
  "xooooooooooox",
  "xooooxxxxxxx.",
  "xoooooox.....",
  "xooooox......",
  "xoooooox.....",
  ".xxxxxx......",
];
const HAND_SKIN = hex("#ffd9b0"),
  HAND_LINE = hex("#3a2418"),
  HAND_PX = 2, // frame pixels to a sprite pixel
  HAND_RUN = 30; // how far it swipes
function swipeHand(p, x, y) {
  const t = (game.time % 1.6) / 1.6, // 0 to 1 then again
    k = Math.min(1, t / 0.6), // the swipe takes 60% of it, the rest is the pause
    e = k * k * (3 - 2 * k),
    dx = Math.round(e * HAND_RUN),
    w = HAND[0].length * HAND_PX,
    h = HAND.length * HAND_PX;
  if (t >= 0.85) return;
  // the plate the hand moves on, so it reads over any street
  p.rect(x - 4, y - 4, w + HAND_RUN + 8, h + 8, COL.ink, 0.55);
  outlined(() => {
    // the trail, three dashes behind the hand
    for (let i = 1; i <= 3; i++) if (dx - i * 8 >= 0) fill(x + dx - i * 8, y + 7, 5, 2, ARROW);
    for (let r = 0; r < HAND.length; r++)
      for (let c = 0; c < HAND[r].length; c++) {
        const ch = HAND[r][c];
        if (ch !== ".")
          fill(x + dx + c * HAND_PX, y + r * HAND_PX, HAND_PX, HAND_PX, ch === "o" ? HAND_SKIN : HAND_LINE);
      }
  });
}

// the mouth of the side street: asphalt across the far pavement, kerbs either side
function sideStreet(x) {
  if (x < -16 || x > W + 16) return;
  const top = Y.base,
    h = Y.road - Y.base + 2;
  fill(x - SIDE_STREET_HW + 1, top, SIDE_STREET_HW * 2, h, COL.road);
  fill(x - SIDE_STREET_HW, top, 1, h, COL.curb);
  fill(x + SIDE_STREET_HW - 1, top, 1, h, COL.curb);
}

// a car of the cross traffic, coming towards you: seen from the front, base of the wheels at by
function crossingCar(p, x, by, col) {
  const c = hex(col[0]),
    d = hex(col[1]);
  p.rect(x - 10, by - 1, 20, 2, COL.shadow, 0.4);
  fill(x - 9, by - 3, 3, 3, COL.tire);
  fill(x + 6, by - 3, 3, 3, COL.tire);
  fill(x - 9, by - 9, 18, 6, c);
  fill(x - 8, by - 4, 16, 1, d);
  fill(x - 3, by - 6, 6, 1, TAIL);
  fill(x - 7, by - 14, 14, 5, c);
  fill(x - 6, by - 15, 12, 1, c);
  fill(x - 6, by - 13, 12, 3, COL.glass);
  fill(x - 6, by - 10, 12, 1, d);
  emissive(() => {
    fill(x - 8, by - 8, 3, 2, HEADLIGHT);
    fill(x + 5, by - 8, 3, 2, HEADLIGHT);
  });
  if (sky.night > 0.3) {
    p.glow(x - 6, by - 7, 8, HEADLIGHT, 0.4 * sky.night);
    p.glow(x + 6, by - 7, 8, HEADLIGHT, 0.4 * sky.night);
  }
}

// little arrows marching forward, one to three: "you can go"
function goArrows(x, y) {
  const n = 1 + (Math.floor(game.time * 3) % 3);
  outlined(() => {
    for (let i = 0; i < n; i++) {
      const ax = x + i * 5;
      for (let k = 0; k < 5; k++) fill(ax + (k < 3 ? k : 4 - k), y + k, 2, 1, ARROW);
    }
  });
}
