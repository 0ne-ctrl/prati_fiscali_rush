// "Modalità Coatto" (Coatto mode), the close-call fever. A combo of five close calls (game/near-miss.js) turns the
// car stereo all the way up for COATTO_TIME seconds: a booming bass layer on the music (audio/music.js), a neon
// underglow under the vehicle, a banner, and every coin pocketed while it lasts counts double (road coins, fares,
// prizes: whatever lands in run.coins in those seconds is doubled as it arrives, so the end-of-run multipliers
// apply to it like to any other coin). A coin row is sent along at the start so there is something to double.
//
// Retriggering: never while it is on; after that the combo has to reach the next multiple of five (10, 15...)
// without breaking, or start again from one. Nothing in the guided first drive (close calls do not count there).
import * as BURST from "../../third_party/pixelfx/src/fx/pickups/collect-burst.js";
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { music } from "../audio/music.js";
import { sfxA } from "../audio/sfx-a.js";
import { W, fill, painter } from "../core/screen.js";
import { clamp } from "../core/util.js";
import { COL } from "../data/palettes.js";
import { settings } from "../data/settings.js";
import { buzz } from "../device/device.js";
import { Y } from "../game/layout.js";
import { progress } from "../game/progress-setup.js";
import { addFx, game, player, run, spawn, tutorial, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { playerCar } from "../vehicles/vehicles.js";

/** Seconds Coatto mode lasts. */
export const COATTO_TIME = 5;
/** Close calls in a row that start it (the combo's top multiplier, near-miss.js MAX_MULT). */
export const COATTO_COMBO = 5;

/** t: seconds left (0 = off); coins: run.coins as last seen, to double what arrives; popupAt: game time of the last "x2". */
export const coatto = { t: 0, coins: 0, popupAt: 0 };

const NEON = ["#ff3ad8", "#3af4ff", "#8aff3a", "#ffe83a"].map(hex);
const PINK = hex("#ff6ae0");
const PAL_NEON = ["#2a0626", "#6a0a5a", "#b0189a", "#ff3ad8", "#ff8aec", "#3af4ff", "#e0fdff", "#ffffff"];

export const coattoOn = () => coatto.t > 0;

/** A close call has just made the combo `combo` long: on every fifth in a row, if it is not already on, it starts. */
export function coattoCloseCall(combo) {
  if (coatto.t > 0 || combo < COATTO_COMBO || combo % COATTO_COMBO || tutorial.step >= 0) return;
  if (game.screen !== "play") return;
  coatto.t = COATTO_TIME;
  coatto.coins = run.coins;
  music.boom = true;
  // a row of coins on its way, so the double coins are worth something
  spawn.coinT = Math.min(spawn.coinT, 0.4);
  world.popups.push(
    { x: W / 2, y: 80, s: tr("ct_pop"), t: 1.8, c: PINK, big: 1, coatto: 1 },
    { x: W / 2, y: 98, s: tr("ct_sub"), t: 1.8, c: COL.cream, coatto: 1 },
  );
  addFx(BURST, { x: Math.round(player.x), y: Y.car - 4, palette: PAL_NEON, seed: 41 });
  sfxA.coatto();
  buzz("big");
  progress.ev("coatto");
}

/** Every step: the timer, and the coins that arrived since the last step counted again. */
export function updateCoatto(dt, playing) {
  if (coatto.t <= 0) return;
  if (!playing) {
    stopCoatto(false);
    return;
  }
  const got = run.coins - coatto.coins;
  if (got > 0) {
    run.coins += got;
    // one small "x2" at a time, next to the coin counter's side of the car
    if (game.time > coatto.popupAt) {
      coatto.popupAt = game.time + 0.5;
      world.popups.push({ x: clamp(player.x + 18, 30, W - 30), y: Y.carTop - 22, s: "x2", t: 0.7, c: COL.gold });
    }
  }
  coatto.coins = run.coins;
  coatto.t -= dt;
  if (coatto.t <= 0) stopCoatto(true);
}

function stopCoatto(loud) {
  coatto.t = 0;
  music.boom = false;
  if (loud) sfxA.coattoEnd();
}

export function resetCoatto() {
  coatto.t = 0;
  coatto.popupAt = 0;
  music.boom = false;
}

/** The neon under the vehicle, drawn just before it (render/frame.js). Steady with "reduce motion" on. */
export function drawUnderglow() {
  if (coatto.t <= 0) return;
  const p = painter(),
    cc = playerCar(),
    cx = Math.round(player.x),
    y = Y.car,
    hw = cc.hw - (cc.bike ? 2 : 3),
    k = settings.reduceMotion ? 0 : Math.floor(game.time * 6),
    c = NEON[k % NEON.length],
    c2 = NEON[(k + 1) % NEON.length],
    // the last second blinks, so its end is no surprise
    fade = coatto.t < 1 && !settings.reduceMotion && Math.floor(game.time * 10) % 2 ? 0.5 : 1;
  p.rect(cx - hw - 6, y - 1, hw * 2 + 12, 4, c, 0.32 * fade);
  p.glow(cx, y, hw + 10, c, 0.5 * fade);
  fill(cx - hw, y - 2, hw * 2, 1, c);
  fill(cx - hw + 2, y - 1, hw * 2 - 4, 1, c2);
}

/** Under the close-call combo in the HUD: the stereo's timer. */
export function drawCoattoHud(y) {
  if (coatto.t <= 0 || game.screen !== "play") return;
  // (not while its own "MODALITÀ COATTO!" banner is up: that rises through this line)
  if (world.popups.some((q) => q.coatto)) return;
  const p = painter();
  p.text(tr("ct_hud"), W / 2, y, PINK, { align: "center", shadow: COL.ink });
  const w = Math.round(40 * clamp(coatto.t / COATTO_TIME, 0, 1));
  fill(W / 2 - 21, y + 9, 42, 3, COL.ink);
  fill(W / 2 - 20, y + 10, w, 1, PINK);
}
