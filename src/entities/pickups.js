// Things to collect on the road: coins, sponges, maritozzi, the shield, the turbo and the other
// power-ups. This module puts them on the road and handles driving over them.
import * as BURST from "../../third_party/pixelfx/src/fx/pickups/collect-burst.js";
import * as POOF from "../../third_party/pixelfx/src/fx/spawn/poof.js";
import { sfx } from "../audio/sfx.js";
import { W } from "../core/screen.js";
import { random, rnd, randomSeed, randomLane } from "../core/util.js";
import { COL, PAL } from "../data/palettes.js";
import { save } from "../data/save.js";
import { difficulty, repairGap } from "../game/difficulty.js";
import { MAGNET, WIPE } from "../game/economy.js";
import { Y, landY, playerLane } from "../game/layout.js";
import { progress } from "../game/progress-setup.js";
import { addFx, game, player, run, shield, spawn, turbo, tutorial, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { startShield, startTurbo } from "../powerups/car-powers.js";
import { eatMaritozzo } from "../powerups/coffee-break.js";
import { collectSpecial, superMagnetReach } from "../powerups/road-powerups.js";
import { playerCar } from "../vehicles/vehicles.js";
import { dareOn } from "../game/dares.js";
import { unlocked } from "../progress/unlocks.js";

/** Where new pickups appear: just beyond the right edge of the screen (a world x). */
const aheadX = () => game.scroll + W + 20;

/** Puts a pickup of kind `k` on the road ahead, in `lane`; `ph` is where its bobbing starts. */
export function placeItem(k, { ph = 0, lane }) {
  world.items.push({ x: aheadX(), k, ph, lane });
}
/** Lays a row of `n` coins in `lane`, from world x `x0` (the road ahead unless given). */
export function placeCoinRow(n, lane, x0 = aheadX()) {
  for (let i = 0; i < n; i++) world.items.push({ x: x0 + i * 16, k: "coin", ph: i, lane });
}

function spawnRepairItem() {
  const k = run.lives < run.maxLives && random() < 0.65 ? "sponge" : "cornetto";
  // (internal id "cornetto": the pickup is now a maritozzo, rarer than the cornetto was)
  if (k === "cornetto" && random() < 0.6) return;
  placeItem(k, { ph: rnd(0, 6), lane: randomLane() });
}

export function spawnRoadPickups(dt, playing) {
  if (playing && tutorial.step < 0) {
    spawn.itemT -= dt;
    if (spawn.itemT <= 0) {
      spawnRepairItem();
      spawn.itemT = rnd(8, 14) * repairGap(run.meters) * difficulty().repair;
    }
    // (the shield and the turbo join the game on the city's ladder, progress/unlocks.js)
    if (run.meters >= spawn.shieldAt && unlocked("powers")) {
      if (shield.t > 0 || world.items.some((i) => i.k === "scudo")) spawn.shieldAt = run.meters + 100;
      else {
        placeItem("scudo", { lane: randomLane() });
        spawn.shieldAt = run.meters + rnd(700, 1100);
      }
    }
    if (run.meters >= spawn.turboAt && unlocked("powers")) {
      // not while one is going, not next to a shield pickup, not with a traffic light coming
      const lightNear =
        run.meters >= spawn.lightAt - 60 || world.obstacles.some((o) => o.k === "light" && o.x > player.x - 40);
      if (turbo.t > 0 || lightNear || world.items.some((i) => i.k === "turbo" || i.k === "scudo"))
        spawn.turboAt = run.meters + 60;
      else {
        placeItem("turbo", { lane: randomLane() });
        spawn.turboAt = run.meters + rnd(800, 1300);
      }
    }
    spawn.coinT -= dt;
    if (spawn.coinT <= 0) {
      const n = 3 + ((random() * 3) | 0);
      placeCoinRow(n, randomLane());
      spawn.coinT = rnd(6, 9);
    }
    if (WIPE[save.up.wipers] && run.lives < run.maxLives && !dareOn("wipers")) {
      run.wiperT -= dt;
      if (run.wiperT <= 0) {
        run.wiperT = WIPE[save.up.wipers];
        run.lives++;
        player.splats.pop();
        addFx(POOF, { x: Math.round(player.x), y: Y.carTop + 6, palette: PAL.soap, seed: randomSeed() });
        world.popups.push({ x: player.x, y: Y.carTop - 34, s: tr("wiped"), t: 1.2, c: COL.glassL });
        sfx.pick();
      }
    } else run.wiperT = WIPE[save.up.wipers];
  }
}

export function updatePickups(dt, playing) {
  const mag = Math.max(MAGNET[save.up.magnet], superMagnetReach());
  for (const it of world.items) {
    let ix = it.x - game.scroll;
    if (playing && mag && Math.abs(ix - player.x) < mag) {
      const d = player.x - ix;
      it.x += Math.sign(d) * Math.min(Math.abs(d), 160 * dt);
      ix = it.x - game.scroll;
    }
    if (playing && it.lane === playerLane() && Math.abs(ix - player.x) < (it.k === "coin" ? playerCar().hw : 20)) {
      it.dead = 1;
      if (it.k === "coin") {
        run.coins++;
        sfx.coin();
        if (world.effects.filter((f) => f.fx.meta === BURST.meta).length < 2)
          addFx(BURST, { x: Math.round(ix), y: landY(it.lane) - 6, palette: PAL.gold, seed: run.coins });
        continue;
      }
      if (it.k === "sponge") {
        run.lives = Math.min(run.maxLives, run.lives + 1);
        player.splats.pop();
        addFx(POOF, { x: Math.round(player.x), y: Y.carTop + 6, palette: PAL.soap, seed: randomSeed() });
        addFx(BURST, { x: Math.round(player.x), y: Y.carTop, palette: PAL.soap, seed: 3 });
        world.popups.push({ x: player.x, y: Y.carTop - 34, s: tr("clean"), t: 1.2, c: COL.glassL });
        sfx.sponge();
        progress.ev("sponge");
      } else if (it.k === "turbo") {
        startTurbo();
      } else if (it.k === "scudo") {
        startShield();
      } else if (!collectSpecial(it)) eatMaritozzo();
    }
    if (ix < -20) it.dead = 1;
  }
  world.items = world.items.filter((i) => !i.dead);
}
