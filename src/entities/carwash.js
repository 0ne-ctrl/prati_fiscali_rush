// The car wash: a rare drive-through in one lane. It cleans every splat off the windscreen, or
// gives +100 for a polish if the car is already clean, and its roof keeps droppings off while you are inside.
import * as BURST from "../../third_party/pixelfx/src/fx/pickups/collect-burst.js";
import * as POOF from "../../third_party/pixelfx/src/fx/spawn/poof.js";
import * as SPARK from "../../third_party/pixelfx/src/fx/impacts/hit-spark.js";
import * as SPLASH from "../../third_party/pixelfx/src/fx/water/splash.js";
import { sfx } from "../audio/sfx.js";
import { random } from "../core/util.js";
import { COL, PAL } from "../data/palettes.js";
import { Y, laneBase, playerLane } from "../game/layout.js";
import { progress } from "../game/progress-setup.js";
import { addFx, player, run, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { paxEvent } from "../passengers/passengers.js";
import { playerCar } from "../vehicles/vehicles.js";

// the car wash: drive in and it cleans the whole windscreen; drive in clean and it's a +100 polish
export const WASH_HALF_LENGTH = 34;
export function updateWash(o) {
  const inside = playerLane() === o.lane && Math.abs(o.x - player.x) < WASH_HALF_LENGTH - 6;
  o.foam = inside;
  if (inside && !o.hit) {
    o.hit = 1;
    const n = player.splats.length;
    player.splats = [];
    run.lives = run.maxLives;
    paxEvent("wash");
    if (!n) run.bonus += 100;
    world.popups.push({
      x: player.x,
      y: Y.carTop - 40,
      s: n ? tr("washClean") : "+100",
      t: 1.5,
      c: n ? COL.glassL : COL.gold,
    });
    addFx(POOF, { x: Math.round(player.x), y: Y.carTop + 6, palette: PAL.soap, seed: (random() * 99) | 0 });
    for (const dx of [-14, 14])
      addFx(SPLASH, {
        x: Math.round(player.x + dx),
        y: Math.round(laneBase(o.lane)),
        palette: PAL.bubble,
        stone: false,
        seed: (random() * 999) | 0,
      });
    sfx.wash();
    progress.ev(n ? "wash" : "polish");
  }
  if (o.hit === 1 && o.x + WASH_HALF_LENGTH < player.x - playerCar().hw + 6) {
    o.hit = 2;
    run.shineT = 2.4;
    addFx(BURST, { x: Math.round(player.x), y: Y.carTop + 4, palette: PAL.bubble, seed: 11 });
    addFx(SPARK, { x: Math.round(player.x + 6), y: Y.carTop + 2, palette: PAL.wax, seed: (random() * 99) | 0 });
    world.popups.push({ x: player.x, y: Y.carTop - 30, s: tr("washShine"), t: 1.4, c: COL.gold });
    sfx.shine();
  }
}
// a dropping that lands on the car wash roof (or on the car while it is still coming out) does no harm
export const washRoof = (q) =>
  world.obstacles.find(
    (o) =>
      o.k === "wash" &&
      o.lane === q.lane &&
      (Math.abs(q.x - o.x) < WASH_HALF_LENGTH + 4 || (o.hit === 1 && Math.abs(q.x - player.x) < playerCar().hw + 8)) &&
      q.y >= laneBase(o.lane) - 52,
  );
