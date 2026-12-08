// Droppings in flight: they fall, and either hit the car (damage.js decides what that
// costs), land on a car wash roof, or splat on the road, which counts as a dodge.
import * as COMBO from "../../third_party/pixelfx/src/fx/ui/combo-counter.js";
import * as SPARK from "../../third_party/pixelfx/src/fx/impacts/hit-spark.js";
import * as SPLASH from "../../third_party/pixelfx/src/fx/water/splash.js";
import { sfx } from "../audio/sfx.js";
import { W } from "../core/screen.js";
import { random, rnd } from "../core/util.js";
import { PAL } from "../data/palettes.js";
import { washRoof } from "./carwash.js";
import { droppingHitsCar } from "../game/damage.js";
import { droppingLanded } from "../game/near-miss.js";
import { difficulty, fallGravity } from "../game/difficulty.js";
import { Y, playerLane } from "../game/layout.js";
import { addFx, game, player, run, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { playerCar } from "../vehicles/vehicles.js";

export function updateDroppings(dt, playing) {
  const g = gravity();
  for (const p of world.droppings) {
    p.vy += g * dt;
    p.y += p.vy * dt;
    p.x += p.vx * dt;
    const hw = playerCar().hw + (p.big ? 6 : 3);
    if (washRoof(p)) {
      p.dead = 1;
      addFx(SPARK, { x: Math.round(p.x), y: Math.round(p.y), palette: PAL.splash, seed: (random() * 99) | 0 });
      if (playing) sfx.plop();
      continue;
    }
    if (playing && p.lane === playerLane() && p.y >= Y.carTop && p.y <= Y.car - 4 && Math.abs(p.x - player.x) < hw) {
      p.dead = 1;
      droppingHitsCar(p);
      continue;
    }
    if (p.y >= p.gy) {
      p.dead = 1;
      world.decals.push({ x: p.x + game.scroll, y: p.gy + rnd(-2, 3), big: p.big, star: p.star });
      if (world.effects.filter((f) => f.fx.meta === SPLASH.meta).length < 5)
        addFx(
          SPLASH,
          { x: Math.round(p.x), y: Math.round(p.gy), palette: PAL.splash, stone: false, seed: (random() * 999) | 0 },
          "world",
          p.x + game.scroll,
        );
      if (playing) droppingLanded(p);
      if (playing && !p.boss) {
        run.dodged++;
        run.streak++;
        sfx.plop();
        if (run.streak % 10 === 0) {
          run.bonus += run.streak;
          // one big counter at a time (the close-call combo uses the same one)
          world.effects = world.effects.filter((f) => f.fx.meta !== COMBO.meta);
          addFx(COMBO, {
            x: W / 2,
            y: 104,
            count: run.streak,
            label: tr("streak"),
            palette: PAL.gold,
            seed: run.streak,
          });
          sfx.combo();
        }
      }
    }
  }
  world.droppings = world.droppings.filter((p) => !p.dead);
  world.decals = world.decals.filter((d) => d.x - game.scroll > -20);
}
export const gravity = () => fallGravity(run.meters) * difficulty().grav;
