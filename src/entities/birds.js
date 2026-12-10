// The birds: pigeons, starlings and seagulls fly across the top of the screen and drop on the
// road, sometimes aiming at the car. Which birds, how many and how often depends on the zone, the distance
// driven and the difficulty.
import * as BIRD from "../../third_party/pixelfx/src/fx/critters/bird.js";
import { createFx } from "../../third_party/pixelfx/src/core/index.js";
import { sfx } from "../audio/sfx.js";
import { W, view } from "../core/screen.js";
import { keepIf, random, rnd, randomSeed, randomLane } from "../core/util.js";
import { COL, PAL } from "../data/palettes.js";
import { eventBirdGap } from "../encounters/road-events.js";
import { gravity } from "./droppings.js";
import { redLight } from "./obstacles.js";
import { aimChance, birdGap, difficulty, gullChance } from "../game/difficulty.js";
import { Y, landY } from "../game/layout.js";
import { game, player, run, sky, spawn, tutorial, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { ZONE_RULES, zoneId } from "../world/zones.js";

// spawning
export function spawnBird(fromFlock, forceGull, forceStar) {
  // which bird depends on the zone: starlings on the Lungotevere, only pigeons in Piazza Venezia, gulls on the Fori
  const z = zoneId(),
    star = !forceGull && (forceStar || (z === "tevere" && random() < (fromFlock ? 0.85 : 0.55)));
  const gull =
    !star && (forceGull || (z === "fori" ? random() < 0.6 : z !== "venezia" && random() < gullChance(run.meters)));
  const dir = random() < 0.5 ? 1 : -1,
    sp = rnd(34, 62) * (gull ? 0.8 : 1);
  const y0 = rnd(44, Math.max(80, view.H - 210));
  const b = {
    x: dir > 0 ? -24 : W + 24,
    y0,
    y: y0,
    vx: dir * sp,
    ph: rnd(0, 6),
    gull,
    dropT: rnd(0.4, 1.4),
    tries: 0,
    aim: false,
    star,
    fx: createFx(BIRD, {
      palette: gull ? PAL.gull : star ? PAL.starling : PAL.pigeon,
      breast: gull ? PAL.gullBreast : star ? PAL.starBreast : PAL.pigeonNeck,
      flip: dir < 0,
      seed: randomSeed(999),
    }),
  };
  b.fx.update(rnd(0, 2.4));
  if (fromFlock) b.x = dir > 0 ? rnd(-90, -20) : rnd(W + 20, W + 90);
  world.birds.push(b);
  return b;
}
/** A bird that comes in already aiming at the car and drops after `dropT` seconds (the first drive's practice
 *  birds, the debug menu's seagull). */
export function spawnAimedBird(dropT, forceGull) {
  const b = spawnBird(false, forceGull);
  b.aim = true;
  b.dropT = dropT;
}
function scheduleNextDrop(b) {
  const playing = game.screen === "play";
  b.aim = playing && random() < aimChance(run.meters) * difficulty().aim;
  b.dropT = rnd(0.9, 2.2) * (b.gull ? 1.3 : b.star ? 0.8 : 1);
  b.tries = 0;
}
function dropFrom(b) {
  const lane = b.aim ? player.lane : randomLane();
  world.droppings.push({
    x: b.x + (b.vx > 0 ? -3 : 3),
    y: b.y + 8,
    vx: b.vx * 0.3,
    vy: 18,
    big: b.gull,
    star: b.star,
    lane,
    gy: landY(lane),
  });
  if (b.gull && game.screen === "play") sfx.whistle();
  scheduleNextDrop(b);
}

export function spawnBirds(dt, playing) {
  spawn.birdT -= dt;
  if (tutorial.step >= 0) spawn.birdT = 1;
  const zk = ZONE_RULES[zoneId()];
  if (spawn.birdT <= 0) {
    spawnBird(false);
    spawn.birdT = playing
      ? birdGap(run.meters) * rnd(0.7, 1.3) * (1 + 0.25 * sky.night) * zk.birds * difficulty().birds * eventBirdGap()
      : rnd(1.6, 3);
  }
  if (playing && run.meters >= spawn.flockAt) {
    spawn.flockAt = run.meters + zk.flockEvery;
    for (let i = 0; i < Math.round(zk.flock * difficulty().flock); i++) spawnBird(true);
    if (zoneId() === "tevere") sfx.chirp();
    else sfx.coo();
    world.popups.push({
      x: W / 2,
      y: 70,
      s: tr(zoneId() === "tevere" ? "flockS" : "flock"),
      t: 1.8,
      c: COL.gold,
      big: 1,
    });
  }
}

export function updateBirds(dt) {
  for (const b of world.birds) {
    b.x += b.vx * dt;
    b.y = b.y0 + Math.sin(game.time * 3 + b.ph) * 3;
    b.fx.update(dt);
    b.fx.options.x = Math.round(b.x);
    b.fx.options.y = Math.round(b.y);
    if (game.screen === "title" || game.screen === "count" || game.screen === "over") continue;
    if (game.screen === "dying") continue;
    b.dropT -= dt;
    if (b.dropT <= 0 && b.x > 8 && b.x < W - 8) {
      if (b.aim && !(redLight() && redLight().stopped)) {
        const fall = Math.sqrt((2 * (Y.carTop - b.y)) / gravity()),
          land = b.x + b.vx * 0.3 * fall;
        if (Math.abs(land - player.x) < 16 || ++b.tries > 25) dropFrom(b);
        else b.dropT = 0.06;
      } else dropFrom(b);
    }
  }
  keepIf(world.birds, (b) => b.x > -110 && b.x < W + 110);
}
