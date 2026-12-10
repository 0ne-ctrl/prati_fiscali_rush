// Droppings in flight: they fall, and either hit the car (damage.js decides what that
// costs), land on a car wash roof, or splat on the road, which counts as a dodge.
import * as COMBO from "../../third_party/pixelfx/src/fx/ui/combo-counter.js";
import * as SPARK from "../../third_party/pixelfx/src/fx/impacts/hit-spark.js";
import * as SPLASH from "../../third_party/pixelfx/src/fx/water/splash.js";
import { sfx } from "../audio/sfx.js";
import { W } from "../core/screen.js";
import { clamp, keepIf, random, rnd } from "../core/util.js";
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
      if (playing) sfx.roadSplat(0.6, screenPan(p.x));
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
      if (splashes() < SPLASH_MAX) splash(p);
      if (playing) {
        droppingLanded(p);
        roadSplatSound(p);
      }
      if (playing && !p.boss) {
        run.dodged++;
        run.streak++;
        if (run.streak % 10 === 0) {
          run.bonus += run.streak;
          // one big counter at a time (the close-call combo uses the same one)
          world.effects = world.effects.filter((f) => f.fx.meta !== COMBO.meta);
          addFx(
            COMBO,
            {
              x: W / 2,
              y: 104,
              count: run.streak,
              label: tr("streak"),
              palette: PAL.gold,
              seed: run.streak,
            },
            "hud",
          );
          sfx.combo();
        }
      }
    }
  }
  keepIf(world.droppings, (p) => !p.dead);
  keepIf(world.decals, (d) => d.x - game.scroll > -20);
}
// The water splash where a dropping lands. It was one of the costliest things on screen (up to five at once, 2.5 s
// each, most of it a faint settling glow and bubbles), so at most two play at a time and each one fades out after
// its crown and spray, the part you actually see.
const SPLASH_MAX = 2,
  SPLASH_CUT = 0.8;
function splashes() {
  let n = 0;
  for (const f of world.effects) if (f.fx.meta === SPLASH.meta) n++;
  return n;
}
function splash(p) {
  const fx = addFx(
      SPLASH,
      { x: Math.round(p.x), y: Math.round(p.gy), palette: PAL.splash, stone: false, seed: (random() * 999) | 0 },
      "world",
      p.x + game.scroll,
    ),
    update = fx.update;
  fx.update = (dt) => {
    update(dt);
    if (fx.t >= SPLASH_CUT) fx.stop();
  };
}
// every dropping that reaches the road is heard: loud right beside the vehicle, fading with distance and in the
// other lane, from the side of the screen where it fell
function roadSplatSound(p) {
  const near = clamp(1 - Math.abs(p.x - player.x) / (W * 0.7), 0, 1) * (p.lane === playerLane() ? 1 : 0.6);
  sfx.roadSplat(near, screenPan(p.x), p.big);
}
const screenPan = (x) => clamp((x - W / 2) / (W / 2), -1, 1);
export const gravity = () => fallGravity(run.meters) * difficulty().grav;
