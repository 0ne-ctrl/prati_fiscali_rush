// What happens when something hits the car: a dropping from above or an obstacle on the road. The
// protections are tried in order (pop-up roof, shield, turbo, umbrella, repellent wax) and only if none applies
// does the car lose a windscreen.
import * as POOF from "../../third_party/pixelfx/src/fx/spawn/poof.js";
import * as POW from "../../third_party/pixelfx/src/fx/explosions/cartoon-pow.js";
import * as SPARK from "../../third_party/pixelfx/src/fx/impacts/hit-spark.js";
import { buzz } from "../device/device.js";
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { music } from "../audio/music.js";
import { sfx } from "../audio/sfx.js";
import { W, view } from "../core/screen.js";
import { clamp, random, rnd, randomSeed } from "../core/util.js";
import { COL, PAL } from "../data/palettes.js";
import { save } from "../data/save.js";
import { debug } from "../debug/debug-menu.js";
import { REPEL } from "./economy.js";
import { breakNearCombo } from "./near-miss.js";
import { Y, landY, laneBase, playerLane } from "./layout.js";
import { progress } from "./progress-setup.js";
import { addFx, game, player, run, shield, turbo, tutorial, umbrella, world } from "./state.js";
import { tr } from "../i18n/index.js";
import { paxHurt } from "../passengers/passengers.js";
import { endTurbo } from "../powerups/car-powers.js";
import { roofCatches } from "../powerups/road-powerups.js";
import { playerCar } from "../vehicles/vehicles.js";
import { zoneId } from "../world/zones.js";

export function droppingHitsCar(p) {
  if (run.invulnT > 0) return;
  if (roofCatches(p)) return;
  if (shield.t > 0) {
    // the shield shrugs droppings off and leaves the umbrella's charges for later
    game.shake = 1.5;
    addFx(SPARK, { x: Math.round(p.x), y: Y.carTop - 12, palette: PAL.gold, seed: randomSeed() });
    world.decals.push({ x: p.x + game.scroll + (p.x < player.x ? -26 : 26), y: landY(playerLane()) + 2, big: p.big });
    sfx.ting();
    sfx.roadSplat(0.5);
    return;
  }
  if (turbo.t > 0) {
    // at turbo speed the wind blows droppings off the car: they land behind it
    addFx(SPARK, { x: Math.round(p.x), y: Y.carTop - 6, palette: PAL.turbo, seed: randomSeed() });
    world.decals.push({ x: p.x + game.scroll - 30, y: landY(playerLane()) + 2, big: p.big });
    if (game.time > turbo.popupAt) {
      turbo.popupAt = game.time + 1.2;
      world.popups.push({ x: player.x, y: Y.carTop - 36, s: tr("blown"), t: 1, c: hex("#ffa830") });
    }
    sfx.whoosh();
    sfx.roadSplat(0.35);
    return;
  }
  if (umbrella.hits > 0) {
    umbrella.hits--;
    game.shake = 2;
    addFx(SPARK, { x: Math.round(p.x), y: Y.carTop - 8, palette: PAL.bubbleSpark, seed: randomSeed() });
    world.popups.push({ x: player.x, y: Y.carTop - 40, s: tr("umbPop") + " " + umbrella.hits, t: 1, c: COL.glassL });
    if (!umbrella.hits) {
      addFx(POOF, { x: Math.round(player.x), y: Y.carTop + 4, palette: PAL.soap, seed: 9 });
      umbrella.fx = null;
    }
    sfx.shield();
    progress.ev("umb");
    return;
  }
  if (random() < REPEL[save.up.repel]) {
    addFx(SPARK, { x: Math.round(p.x), y: Y.carTop, palette: PAL.wax, seed: randomSeed() });
    world.popups.push({ x: player.x, y: Y.carTop - 34, s: tr("repelled"), t: 1, c: COL.gold });
    world.decals.push({ x: p.x + game.scroll + (p.x < player.x ? -24 : 24), y: landY(playerLane()) + 2, big: p.big });
    sfx.pick();
    sfx.roadSplat(0.5);
    progress.ev("repel");
    return;
  }
  run.lives--;
  run.invulnT = 1.1;
  game.shake = 6;
  run.streak = 0;
  breakNearCombo();
  progress.ev("splat");
  paxHurt("splat");
  splatOnWindscreen(p.big);
  addFx(POW, {
    x: Math.round(player.x),
    y: Y.carTop - 18,
    text: tr("splat"),
    palette: PAL.poop,
    seed: randomSeed(),
  });
  run.splatFx = makeScreenSplat();
  sfx.splat(p.big);
  buzz(run.lives <= 0 ? "over" : "splat");
  dieIfOutOfLives();
}
/** Sticks a dropping to the windscreen, somewhere over the glass of the vehicle in use. */
export function splatOnWindscreen(big) {
  const cc = playerCar();
  player.splats.push({ dx: rnd(-cc.hw * 0.6, cc.hw * 0.3) | 0, dy: -(rnd(cc.h * 0.5, cc.h * 0.85) | 0), big });
}
// out of windscreens: the run ends after a short skid (never in the tutorial or with the debug god mode)
function dieIfOutOfLives() {
  if (run.lives <= 0 && (tutorial.step >= 0 || debug.god)) run.lives = 1;
  if (run.lives <= 0) {
    game.screen = "dying";
    run.dyingT = 1.3;
    // the knock-out phrase comes in on the music's next beat; with the music off, the old sound effect
    if (!music.stinger("over")) {
      music.stop(0.3);
      setTimeout(sfx.over, 250);
    }
  }
}
function makeScreenSplat() {
  const x = rnd(50, W - 50),
    y = rnd(80, view.H - 190),
    blobs = [];
  for (let i = 0; i < 9; i++)
    blobs.push({ dx: rnd(-26, 26), dy: rnd(-18, 18), r: rnd(5, i ? 11 : 20), d: rnd(10, 40) });
  return { x, y, blobs, a: 1, age: 0 };
}
// the adventure bike hops over potholes: no damage, a little bonus
export function hopOverPothole() {
  player.hop = 0.5;
  run.bonus += 20;
  sfx.lane();
  progress.ev("jump");
  world.popups.push({ x: player.x, y: Y.carTop - 12, s: tr("jump"), t: 1.2, c: COL.gold });
}
export function crashInto(o) {
  if (run.invulnT > 0) return;
  if (shield.t > 0) {
    // with the shield on, traffic is knocked out of the way and potholes are rolled over
    game.shake = 3;
    addFx(SPARK, {
      x: Math.round(player.x + playerCar().hw),
      y: Y.car - 12,
      palette: PAL.gold,
      seed: randomSeed(),
    });
    if (o.k !== "hole") {
      addFx(POOF, {
        x: Math.round(o.x),
        y: laneBase(o.home ?? o.lane) - 8,
        palette: PAL.splash,
        seed: randomSeed(),
      });
      o.x = -999;
    }
    world.popups.push({ x: player.x, y: Y.carTop - 44, s: tr("blocked"), t: 1.1, c: COL.gold });
    sfx.bonk();
    return;
  }
  if (turbo.t > 0) {
    // potholes are flown over; anything else brings the turbo to a screeching end, but does no damage
    if (o.k === "hole") {
      hopOverPothole();
      return;
    }
    endTurbo();
    run.invulnT = 1;
    game.shake = 5;
    addFx(SPARK, {
      x: Math.round(player.x + playerCar().hw),
      y: Y.car - 10,
      palette: PAL.turbo,
      seed: randomSeed(),
    });
    world.popups.push({ x: player.x, y: Y.carTop - 44, s: tr("screech"), t: 1.3, c: hex("#ff8a2a") });
    sfx.brake();
    sfx.bonk();
    return;
  }
  run.lives--;
  run.invulnT = 1.2;
  game.shake = 8;
  run.streak = 0;
  breakNearCombo();
  progress.ev(o.k === "hole" ? "hole" : "crash");
  paxHurt("crash");
  const cc = playerCar();
  player.splats.push({ crack: 1, dx: rnd(-cc.hw * 0.5, cc.hw * 0.2) | 0, dy: -(rnd(cc.h * 0.55, cc.h * 0.8) | 0) });
  addFx(POW, {
    x: Math.round(player.x),
    y: Y.carTop - 18,
    text: o.k === "hole" ? tr("hole") : tr("crash"),
    seed: randomSeed(),
  });
  if (o.k === "dp" || o.k === "moto" || o.k === "kick")
    world.popups.push({ x: player.x, y: Y.carTop - 44, s: tr(o.k), t: 1.4, c: COL.cream });
  if (o.k === "hole" && zoneId() === "fori")
    world.popups.push({ x: clamp(player.x, 40, W - 40), y: Y.carTop - 44, s: tr("holeF"), t: 1.4, c: COL.cream });
  buzz(run.lives <= 0 ? "over" : "crash");
  if (o.k === "hole") sfx.hole();
  else if (o.k === "kick") sfx.kick();
  else {
    sfx.crash();
    if (o.k === "moto") sfx.moto();
    if (random() < 0.7) setTimeout(sfx.carHonk, 200);
  }
  dieIfOutOfLives();
}
