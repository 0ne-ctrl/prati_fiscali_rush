// Three smaller power-ups found on the road: the Supertromba, an air horn (birds flee for 5 s, a boss
// loses its next move, and the horn button is recharged; internal id still "horn"), the pop-up roof (10 s, droppings bounce off for +10 each) and the super magnet (10 s,
// pulls pickups in from both lanes).
import * as BURST from "../../third_party/pixelfx/src/fx/pickups/collect-burst.js";
import * as POOF from "../../third_party/pixelfx/src/fx/spawn/poof.js";
import * as SPARK from "../../third_party/pixelfx/src/fx/impacts/hit-spark.js";
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { sfx } from "../audio/sfx.js";
import { emitGameEvent } from "../core/events.js";
import { W } from "../core/screen.js";
import { pick, random, rnd } from "../core/util.js";
import { COL, PAL } from "../data/palettes.js";
import { Y, landY, playerLane } from "../game/layout.js";
import { addFx, bossFight, game, player, powerUps, run, spawn, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { refillHorn, scareBird } from "./horn.js";
import { collectSticker } from "../progress/sticker-run.js";
import { unlocked } from "../progress/unlocks.js";

// road power-ups
export const POWER_UPS = {
  horn: { T: 5, c: "#7ad03a" },
  roof: { T: 10, c: "#f0607a" },
  magnet: { T: 10, c: "#ff4a3a" },
};
export const powerUpT = { horn: 0, roof: 0, magnet: 0 };
export const isPowerUp = (k) => k in POWER_UPS;
export const superMagnetReach = () => (powerUpT.magnet > 0 ? 150 : 0);
function startPowerUp(k) {
  powerUpT[k] = POWER_UPS[k].T;
  powerUps.tickT = 0;
  world.popups.push({
    x: W / 2,
    y: 80,
    s: tr(k === "magnet" ? "magPop" : k + "Pop"),
    t: 1.6,
    c: hex(POWER_UPS[k].c),
    big: 1,
  });
  world.popups.push({ x: W / 2, y: 98, s: tr(k === "magnet" ? "magSub" : k + "Sub"), t: 1.6, c: COL.cream });
  addFx(BURST, { x: Math.round(player.x), y: Y.carTop, palette: k === "horn" ? PAL.gold : PAL.roma, seed: 31 });
  if (k === "horn") {
    // the birds scatter: a few points for each one sent packing, and a startled boss loses its next move
    powerUps.hornRing = 0.7;
    sfx.bigHorn();
    const n = world.birds.length;
    if (n) {
      run.bonus += n * 5;
      world.popups.push({ x: player.x, y: Y.carTop - 30, s: "+" + n * 5, t: 1.3, c: COL.gold });
    }
    for (const b of world.birds) scareBird(b);
    refillHorn();
    if (bossFight.boss && bossFight.boss.atk && bossFight.boss.atk.ph === "warn") {
      bossFight.boss.atk = null;
      bossFight.boss.wait = 1;
      bossFight.boss.left--;
      world.popups.push({ x: W / 2, y: 112, s: tr("bossScared"), t: 1.4, c: COL.gold });
    }
  } else if (k === "roof") sfx.roof();
  else sfx.magnet();
  emitGameEvent("power", { k });
}
// the pop-up roof catches droppings before anything else does
export function roofCatches(p) {
  if (powerUpT.roof <= 0) return false;
  run.bonus += 10;
  game.shake = 1;
  addFx(SPARK, { x: Math.round(p.x), y: Y.carTop - 10, palette: PAL.roma, seed: (random() * 99) | 0 });
  world.decals.push({
    x: p.x + game.scroll + (p.x < player.x ? -28 : 28),
    y: landY(playerLane()) + 2,
    big: p.big,
    star: p.star,
  });
  if (game.time > powerUps.roofPopupAt) {
    powerUps.roofPopupAt = game.time + 0.5;
    world.popups.push({ x: player.x, y: Y.carTop - 34, s: "+10", t: 1, c: hex("#ffb0c0") });
  }
  sfx.thump();
  return true;
}
// pickups for the new power-ups and the market's fruit
export function collectSpecial(it) {
  if (it.k === "fruit") {
    run.bonus += 10;
    run.coins++;
    sfx.coin();
    addFx(BURST, { x: Math.round(it.x - game.scroll), y: landY(it.lane) - 6, palette: PAL.gold, seed: 40 + it.v });
    world.popups.push({ x: player.x, y: Y.carTop - 30, s: "+10", t: 0.9, c: COL.gold });
    return true;
  }
  if (isPowerUp(it.k)) {
    startPowerUp(it.k);
    return true;
  }
  if (it.k === "sticker") {
    collectSticker(it); // a Rome sticker for the album (progress/sticker-run.js)
    return true;
  }
  return false;
}

export function spawnRoadPowerUp() {
  // power-ups on the road: not during a boss, not next to another pickup, not with a traffic light coming (and once
  // they have joined the game on the city's ladder, progress/unlocks.js)
  if (run.meters >= spawn.powerUpAt && unlocked("powerups")) {
    const busy =
      bossFight.boss ||
      world.obstacles.some((o) => o.k === "light" && o.x > player.x - 40) ||
      run.meters >= spawn.lightAt - 60 ||
      world.items.some((i) => isPowerUp(i.k) || i.k === "scudo" || i.k === "turbo");
    if (busy) spawn.powerUpAt = run.meters + 60;
    else {
      world.items.push({
        x: game.scroll + W + 20,
        k: pick(Object.keys(POWER_UPS)),
        ph: 0,
        lane: random() < 0.5 ? 0 : 1,
      });
      spawn.powerUpAt = run.meters + rnd(650, 1050);
    }
  }
}

export function updateRoadPowerUps(dt) {
  // power-up timers
  powerUps.hornRing = Math.max(0, powerUps.hornRing - dt);
  let low = false;
  for (const k in powerUpT) {
    if (powerUpT[k] <= 0) continue;
    powerUpT[k] -= dt;
    if (powerUpT[k] < 2) low = true;
    if (powerUpT[k] <= 0) {
      powerUpT[k] = 0;
      sfx.scudoEnd();
      addFx(POOF, { x: Math.round(player.x), y: Y.carTop, palette: k === "horn" ? PAL.gold : PAL.roma, seed: 33 });
    }
  }
  if (low) {
    powerUps.tickT -= dt;
    if (powerUps.tickT <= 0) {
      powerUps.tickT = 0.5;
      sfx.scudoTick();
    }
  }
  if (powerUps.coffeeT > 0) {
    powerUps.coffeeT -= dt;
    for (const b of world.birds) b.dropT = Math.max(b.dropT, 0.3);
    if (powerUps.coffeeT <= 0) {
      powerUps.coffeeT = 0;
      sfx.scudoEnd();
    }
  }
  if (powerUpT.horn > 0) {
    // the horn: birds keep away and drop nothing while it lasts
    spawn.birdT = Math.max(spawn.birdT, 0.3);
    spawn.flockAt = Math.max(spawn.flockAt, run.meters + 40);
    for (const b of world.birds) {
      scareBird(b);
      b.y0 -= 50 * dt;
      b.dropT = Math.max(b.dropT, 0.4);
    }
  }
  if (powerUpT.magnet > 0) {
    // the super magnet pulls things over from the other lane too
    for (const it of world.items)
      if (it.lane !== playerLane() && Math.abs(it.x - game.scroll - player.x) < superMagnetReach()) {
        it.lane = playerLane();
        if (it.k !== "coin") sfx.whoosh();
      }
  }
}
