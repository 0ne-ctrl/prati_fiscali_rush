// The shield and the turbo, the two big power-ups found on the road.
// Shield (a Roman scutum): for a few seconds nothing can hurt the car; traffic is knocked aside.
// Turbo (a moka pot): faster, every metre counts double, droppings are blown off and potholes jumped, but
// hitting traffic ends it (no damage). With both on, the shield takes the knocks and the turbo keeps going.
import * as BURST from "../../third_party/pixelfx/src/fx/pickups/collect-burst.js";
import * as POOF from "../../third_party/pixelfx/src/fx/spawn/poof.js";
import * as SHIELD from "../../third_party/pixelfx/src/fx/holy/divine-shield.js";
import * as SPARK from "../../third_party/pixelfx/src/fx/impacts/hit-spark.js";
import * as ZAP from "../../third_party/pixelfx/src/fx/lightning/zap-hit.js";
import { buzz } from "../device/device.js";
import { createFx, hex } from "../../third_party/pixelfx/src/core/index.js";
import { turboSound } from "../audio/ambience.js";
import { sfx } from "../audio/sfx.js";
import { W } from "../core/screen.js";
import { COL, PAL } from "../data/palettes.js";
import { Y } from "../game/layout.js";
import { progress } from "../game/progress-setup.js";
import { addFx, game, player, run, shield, spawn, turbo, umbrella, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { paxEvent } from "../passengers/passengers.js";
import { coinFx } from "../render/pickups.js";
import { playerCar } from "../vehicles/vehicles.js";

/**
 * The pixelfx "divine shield" bubble, used for both the road shield and the umbrella. The effect is made to
 * wrap a character and lights the stock pixelfx hero's outline from inside, which drew a human silhouette in
 * the bubble round our vehicles; dropping the actor leaves just the bubble.
 */
/** Opens the umbrella from the shop round the car: a bubble that takes the next three droppings. */
export function openUmbrella() {
  umbrella.hits = 3;
  umbrella.fx = bubbleFx({ palette: PAL.bubble, seed: 4 });
}
export function bubbleFx(options) {
  const fx = createFx(SHIELD, options);
  fx.options.actor = null;
  return fx;
}

// the road shield (scudo): a power-up found on the road; for SCUDO_T seconds nothing can hurt the car
export const SHIELD_TIME = 8;
// the turbo: a Roman moka pot found on the road. For TURBO_T seconds you go TURBO_K times faster and every metre
// counts double; droppings are blown off by the wind and potholes are jumped, but hitting traffic ends it
// (no damage, just a screech). With the shield on as well, the shield takes the knocks and the turbo keeps going.
export const TURBO_TIME = 6,
  TURBO_SPEED = 1.6;
// the road shield (scudo): for SCUDO_T seconds nothing can hurt the car
export function startShield() {
  shield.t = SHIELD_TIME;
  shield.tickT = 0;
  if (!shield.fx) shield.fx = bubbleFx({ radius: 31, seed: 6 });
  addFx(BURST, { x: Math.round(player.x), y: Y.carTop, palette: PAL.gold, seed: 13 });
  addFx(SPARK, { x: Math.round(player.x), y: Y.carTop - 6, palette: PAL.gold, seed: 14 });
  world.popups.push({ x: W / 2, y: 80, s: tr("scudoPop"), t: 1.6, c: COL.gold, big: 1 });
  sfx.scudo();
  progress.ev("scudo");
  buzz("pick");
}
export function startTurbo() {
  if (turbo.t <= 0) {
    turbo.metres = 0;
    turbo.gain = 0;
  }
  turbo.t = TURBO_TIME;
  turbo.tickT = 0;
  paxEvent("turbo");
  // keep traffic lights away while it lasts: braking hard from turbo speed is no fun
  spawn.lightAt = Math.max(spawn.lightAt, run.meters + 260);
  addFx(ZAP, { x: Math.round(player.x), y: Y.carTop + 6, palette: PAL.turbo, seed: 21 });
  addFx(BURST, { x: Math.round(player.x), y: Y.carTop, palette: PAL.turbo, seed: 22 });
  world.popups.push({ x: W / 2, y: 80, s: tr("turboPop"), t: 1.6, c: hex("#ffa830"), big: 1 });
  world.popups.push({ x: W / 2, y: 98, s: tr("turboSub"), t: 1.6, c: COL.cream });
  sfx.turbo();
  progress.ev("turbo");
  buzz("pick");
}
export function endTurbo() {
  turbo.t = 0;
  turboSound(false);
  addFx(POOF, { x: Math.round(player.x - playerCar().hw - 4), y: Y.car - 6, palette: PAL.splash, seed: 16 });
  if (turbo.gain > 0)
    world.popups.push({ x: player.x, y: Y.carTop - 30, s: "+" + turbo.gain, t: 1.4, c: hex("#ffa830") });
  sfx.turboEnd();
}

export function updateShieldAndTurbo(dt, playing) {
  coinFx.update(dt);
  if (umbrella.fx) umbrella.fx.update(dt);
  if (shield.t > 0 && (playing || game.screen === "dying")) {
    shield.t -= dt;
    shield.fx.update(dt);
    // the last 2 seconds tick down, so you know it is about to go
    if (shield.t < 2 && shield.t > 0) {
      shield.tickT -= dt;
      if (shield.tickT <= 0) {
        shield.tickT = 0.5;
        sfx.scudoTick();
      }
    }
    if (shield.t <= 0) {
      shield.t = 0;
      shield.fx = null;
      addFx(POOF, { x: Math.round(player.x), y: Y.carTop + 4, palette: PAL.gold, seed: 15 });
      sfx.scudoEnd();
    }
  }
  if (turbo.t > 0 && (playing || game.screen === "dying")) {
    turbo.t -= dt;
    // every metre counts double while it lasts
    if (playing) {
      turbo.metres += (game.speed * dt) / 10;
      const k = Math.floor(turbo.metres);
      run.bonus += k;
      turbo.gain += k;
      turbo.metres -= k;
    }
    if (turbo.t < 2 && turbo.t > 0) {
      turbo.tickT -= dt;
      if (turbo.tickT <= 0) {
        turbo.tickT = 0.5;
        sfx.turboTick();
      }
    }
    if (turbo.t <= 0) endTurbo();
  }
  turboSound(turbo.t > 0 && (playing || game.screen === "dying"));
}
