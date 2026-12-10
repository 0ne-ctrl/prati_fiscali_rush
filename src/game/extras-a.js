// The street extras of feature group A, wired into the run from one place so the shared modules only need a line
// each: Coatto mode (powerups/coatto.js), Er Vigile (encounters/vigile.js), the nasone (world/nasone.js), the
// quirky passengers (passengers/quirks.js) and the cousin's bet (progress/bet.js).
//   update.js     updateExtrasA(dt, playing), after the pickups
//   flow.js       resetExtrasA() in resetRun; settleBet() at game over
//   near-miss.js  extrasCloseCall() on every close call
//   horn.js       extrasHonk() when the horn sounds
//   frame.js      drawExtrasBack() after the props, drawUnderglow() under the car, drawExtrasFront() after the
//                 kerb, drawExtrasHud() after the HUD
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { initAudio } from "../audio/synth.js";
import { W } from "../core/screen.js";
import { clamp } from "../core/util.js";
import { closeDebugMenu, debugEnsureRun } from "../debug/debug-menu.js";
import { drawVigile, resetVigile, updateVigile, vigile, vigileHeardHorn } from "../encounters/vigile.js";
import { PASSENGER_TYPES, paxEvent } from "../passengers/passengers.js";
import { coattoCloseCall, drawCoattoHud, resetCoatto, updateCoatto } from "../powerups/coatto.js";
import { updateBet } from "../progress/bet.js";
import { drawNasone, nasone, resetNasone, updateNasone } from "../world/nasone.js";
import { hudLineY } from "../render/hud.js";
import { tr } from "../i18n/index.js";
import { Y } from "./layout.js";
import { setPause } from "./loop.js";
import { game, nearMiss, player, run, taxi, turbo, world } from "./state.js";
import { unlocked } from "../progress/unlocks.js";

export { drawUnderglow } from "../powerups/coatto.js";
export { settleBet } from "../progress/bet.js";

export function updateExtrasA(dt, playing) {
  updateCoatto(dt, playing);
  updateVigile(dt, playing);
  updateNasone(dt, playing);
  updateBet(playing);
}

/** Back to the home screen (game/flow.js goToTitle): the warden and the fountain of the last run go. */
export function clearExtrasA() {
  resetVigile();
  resetNasone();
}

export function resetExtrasA() {
  resetCoatto();
  resetVigile();
  resetNasone();
}

const LIKE_COL = hex("#ff9ad8");

/** A close call (game/near-miss.js): Coatto mode on every fifth in a row, a like for the influencer. */
export function extrasCloseCall() {
  if (unlocked("coatto")) coattoCloseCall(nearMiss.combo); // (once on the city's ladder, progress/unlocks.js)
  const T = taxi.pax.st === "ride" && PASSENGER_TYPES[taxi.pax.type];
  if (T && T.like) {
    taxi.pax.likes = (taxi.pax.likes || 0) + 1;
    world.popups.push({
      x: clamp(player.x - 10, 30, W - 30),
      y: Y.carTop - 54,
      s: tr("px_like") + " +" + T.like,
      t: 1,
      c: LIKE_COL,
    });
  }
}

/** The horn has sounded (powerups/horn.js): Er Vigile hears it, and the pilgrim does not like it. */
export function extrasHonk() {
  vigileHeardHorn();
  const T = taxi.pax.st === "ride" && PASSENGER_TYPES[taxi.pax.type];
  if (T && T.horn) {
    taxi.pax.honked = 1;
    paxEvent("horn");
  }
}

export function drawExtrasBack() {
  drawVigile();
}
export function drawExtrasFront() {
  drawNasone();
}
export function drawExtrasHud() {
  drawCoattoHud(hudLineY());
}

// ---- debug menu ----

function debugDo(fn) {
  initAudio();
  closeDebugMenu();
  if (game.paused) setPause(false);
  debugEnsureRun();
  fn();
}
/** The debug menu's buttons for these extras (debug/debug-menu.js). */
export function extrasDebugGrid(grid) {
  grid(
    tr("dgExtrasA"),
    [
      [
        tr("db_coatto"),
        () =>
          debugDo(() => {
            nearMiss.combo = 4;
            nearMiss.t = 3;
            coattoCloseCall(5);
          }),
      ],
      [
        tr("db_vigile"),
        () =>
          debugDo(() => {
            vigile.cur = { x: W - 20, done: false, pose: "idle", poseT: 0, shown: false };
          }),
      ],
      [
        tr("db_vigileTurbo"),
        () =>
          debugDo(() => {
            vigile.cur = { x: W + 10, done: false, pose: "idle", poseT: 0, shown: false };
            turbo.t = Math.max(turbo.t, 3);
          }),
      ],
      [
        tr("db_nasone"),
        () =>
          debugDo(() => {
            nasone.cur = { wx: game.scroll + W + 16, used: false };
            if (!player.splats.length && run.lives > 1) {
              run.lives--;
              player.splats.push({ dx: -4, dy: -14, big: false });
            }
          }),
      ],
    ],
    tr("dgExtrasAHint"),
    2,
  );
}
