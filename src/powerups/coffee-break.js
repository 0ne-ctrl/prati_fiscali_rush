// The maritozzo: +50 points and a coffee break, a few seconds in which the birds sip an
// espresso and drop nothing. (Its item id is still "cornetto", from the pastry it used to be: saved statistics
// use that name.)
import * as BURST from "../../third_party/pixelfx/src/fx/pickups/collect-burst.js";
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { sfx } from "../audio/sfx.js";
import { emitGameEvent } from "../core/events.js";
import { W } from "../core/screen.js";
import { COL, PAL } from "../data/palettes.js";
import { Y } from "../game/layout.js";
import { addFx, player, powerUps, run, world } from "../game/state.js";
import { tr } from "../i18n/index.js";

// the maritozzo (the old cornetto, internal id still "cornetto"): +50 and a coffee break. For CAFFE_T
// seconds the birds sip an espresso and drop nothing; unlike the horn they stay on screen, unlike the shield
// traffic still hurts, and a boss doesn't take breaks.
export const COFFEE_TIME = 6;
// eating a maritozzo: +50 and the birds take a coffee break
export function eatMaritozzo() {
  sfx.cornetto();
  run.bonus += 50;
  run.maritozzi++;
  startCoffeeBreak();
  addFx(BURST, { x: Math.round(player.x), y: Y.carTop, palette: PAL.gold, seed: 7 });
  world.popups.push({ x: player.x, y: Y.carTop - 34, s: "+50", t: 1.2, c: COL.gold });
}
function startCoffeeBreak() {
  powerUps.coffeeT = COFFEE_TIME;
  world.popups.push(
    { x: W / 2, y: 80, s: tr("caffePop"), t: 1.8, c: hex("#e8b878"), big: 1 },
    { x: W / 2, y: 98, s: tr("caffeSub"), t: 1.8, c: COL.cream },
  );
  sfx.espresso();
  emitGameEvent("power", { k: "caffe" });
}
