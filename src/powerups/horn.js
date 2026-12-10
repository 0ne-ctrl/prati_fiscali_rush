// The horn button: one honk and the birds on screen fly off up and away, and for a couple of seconds no new
// bird comes near and none drops. Droppings already in the air still fall, and a boss pays no attention to it.
// Then the horn has to recharge (how long depends on the difficulty), so it is for the moment that matters, a
// flock overhead or a bird lining up on the car, not for every bird. No points: honking is not a way to score.
//
// The Supertromba power-up on the road (road-powerups.js) is the big version: 5 seconds, points for each bird,
// and it recharges this horn at once.
import { buzz } from "../device/device.js";
import { sfx } from "../audio/sfx.js";
import { W } from "../core/screen.js";
import { clamp } from "../core/util.js";
import { COL } from "../data/palettes.js";
import { save } from "../data/save.js";
import { difficulty } from "../game/difficulty.js";
import { extrasHonk } from "../game/extras-a.js";
import { brokenHorn, dareOn } from "../game/dares.js";
import { Y } from "../game/layout.js";
import { game, hint, horn, player, powerUps, run, spawn, tutorial, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { unlocked } from "../progress/unlocks.js";

// seconds in which the birds keep away after a honk
export const HORN_SCARE = 2;

/** Whether the horn can be used at all right now (on the road, the run going, not in the guided first drive, and
 *  once it has joined the game on the city's ladder, progress/unlocks.js). */
export const hornUsable = () =>
  game.screen === "play" && !game.paused && !hint.id && tutorial.step < 0 && unlocked("horn");

/** Sends a bird off: much faster the way it was going, climbing out of the picture (see updateHorn). */
export function scareBird(b) {
  if (b.flee) return;
  b.flee = 1;
  b.vx = (b.vx >= 0 ? 1 : -1) * Math.max(130, Math.abs(b.vx) * 2.5);
}

/** The button or the H key. Returns true if it honked. */
export function honkHorn() {
  if (!hornUsable()) return false;
  if (dareOn("horn")) {
    brokenHorn(); // the "broken horn" dare (game/dares.js)
    return false;
  }
  if (horn.cd > 0) {
    sfx.hornEmpty();
    return false;
  }
  horn.cdT = horn.cd = difficulty().horn;
  horn.scareT = HORN_SCARE;
  powerUps.hornRing = 0.7;
  sfx.playerHorn(save.car);
  buzz("tap");
  for (const b of world.birds) scareBird(b);
  extrasHonk(); // Er Vigile and the pilgrim hear it (game/extras-a.js)
  // a little higher than the close-call "+points" (game/near-miss.js), so the two never sit on top of each other
  world.popups.push({ x: clamp(player.x, 36, W - 36), y: Y.carTop - 44, s: tr("hornShoo"), t: 1, c: COL.cream });
  return true;
}

/** Recharged at once (the Supertromba, the debug menu). */
export function refillHorn() {
  horn.cd = 0;
}

/** A new run starts with the horn ready. */
export function resetHorn() {
  horn.cd = 0;
  horn.cdT = 1;
  horn.scareT = 0;
}

/** Every step: the recharge runs during the run, and while the scare lasts the birds keep away. */
export function updateHorn(dt, playing) {
  if (!playing) return;
  if (horn.cd > 0) {
    horn.cd = Math.max(0, horn.cd - dt);
    if (horn.cd === 0) sfx.hornReady();
  }
  if (horn.scareT <= 0) return;
  horn.scareT = Math.max(0, horn.scareT - dt);
  spawn.birdT = Math.max(spawn.birdT, 0.3);
  spawn.flockAt = Math.max(spawn.flockAt, run.meters + 20);
  for (const b of world.birds) {
    scareBird(b);
    b.y0 -= 50 * dt;
    b.dropT = Math.max(b.dropT, 0.4);
  }
}

/** For the button: 0 when ready, up to 1 just after a honk. */
export const hornCharge = () => (horn.cd > 0 ? horn.cd / horn.cdT : 0);
