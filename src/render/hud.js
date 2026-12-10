// The HUD: score and distance, coins, windscreens (or helmets) left, the street plaque, the dodge
// streak and the floating words.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { W, fill, painter } from "../core/screen.js";
import { clamp } from "../core/util.js";
import { COL } from "../data/palettes.js";
import { debug, drawDebugInfo } from "../debug/debug-menu.js";
import { bossFight, game, hint, nearMiss, roadEvent, run, world } from "../game/state.js";
import { COMBO_WINDOW } from "../game/near-miss.js";
import { tr } from "../i18n/index.js";
import { drawPaxHud } from "../passengers/draw.js";
import { playerCar } from "../vehicles/vehicles.js";
import { streetOf } from "../world/zones.js";
import { drawDareIcons } from "../game/dares.js";
import { alertOnPlaque, drawAlerts } from "../game/alerts.js";
import { coattoOn } from "../powerups/coatto.js";
import { meta as COMBO } from "../../third_party/pixelfx/src/fx/ui/combo-counter.js";

// a life on two wheels: a clean helmet, or one with a dropping on it
function hudHelmet(p, x, ok) {
  const c = ok ? hex("#f0f0ec") : COL.poo;
  p.circle(x + 6, 9, 6, COL.ink);
  fill(x, 9, 13, 6, COL.ink);
  p.circle(x + 6, 9, 5, c);
  fill(x + 1, 9, 11, 5, c);
  fill(x + 1, 13, 3, 1, COL.ink);
  fill(x + 6, 8, 5, 3, ok ? hex("#2a3a4a") : COL.pooD);
  fill(x + 6, 7, 5, 1, COL.ink);
  if (ok) {
    fill(x + 9, 8, 1, 1, COL.glassL);
    fill(x + 5, 4, 2, 4, hex("#d6282a"));
    fill(x + 2, 6, 2, 1, COL.white);
  } else {
    fill(x + 3, 4, 5, 2, COL.pooD);
    fill(x + 4, 6, 3, 1, COL.poo);
    fill(x + 4, 7, 1, 3, COL.poo);
  }
}
// the score bar: not on the home screen, where nothing is being counted yet
function drawTopBar(p) {
  fill(0, 0, W, 20, COL.hud);
  fill(0, 20, W, 1, hex("#5a2a1a"));
  const score = Math.floor(run.meters) + run.bonus;
  p.text(String(score), 6, 4, COL.gold, { font: "big", scale: 1 });
  const mx = 6 + p.measure(String(score), { font: "big" })[0] + 6,
    ms = Math.floor(run.meters) + " M";
  p.text(ms, mx, 7, COL.cream);
  p.text(String(run.coins), W - 20 - run.maxLives * 14, 7, COL.gold, { align: "right" });
  // the dares the run is played with, in the room between the distance and the coins (game/dares.js)
  drawDareIcons(p, mx + p.measure(ms)[0] + 5, W - 26 - run.maxLives * 14 - p.measure(String(run.coins))[0]);
  p.circle(W - 15 - run.maxLives * 14, 9, 3, COL.gold);
  fill(W - 16 - run.maxLives * 14, 8, 1, 1, hex("#fff6c4"));
  for (let i = 0; i < run.maxLives; i++) {
    const x = W - 16 - i * 14;
    if (playerCar().bike) {
      hudHelmet(p, x, i < run.lives);
      continue;
    }
    fill(x, 4, 12, 11, COL.ink);
    fill(x + 1, 5, 10, 9, i < run.lives ? COL.glass : COL.poo);
    if (i < run.lives) fill(x + 2, 6, 3, 1, COL.glassL);
    else {
      // a splatted windscreen is a cross with a drip, not just another colour (for colour-blind players)
      for (let k = 0; k < 7; k++) {
        fill(x + 2 + k, 6 + Math.round(k * 0.9), 2, 1, COL.pooD);
        fill(x + 8 - k, 6 + Math.round(k * 0.9), 2, 1, COL.pooD);
      }
      fill(x + 4, 8, 4, 3, COL.pooD);
      fill(x + 5, 11, 1, 2, COL.poo);
    }
  }
}
// where the next line under the HUD's stack goes (set as the HUD is drawn)
let lineY = 40;
export const hudLineY = () => lineY;
export function drawHud() {
  const p = painter();
  const home = game.screen === "title";
  if (!home) drawTopBar(p);
  const name = home ? streetOf(0) : streetOf(run.meters),
    w = p.measure(name)[0] + 10,
    x0 = Math.round(W / 2 - w / 2),
    py = home ? 5 : 25; // the street plaque, up at the top where the bar is not
  // (an event alert's sign takes the plaque's place for a moment, game/alerts.js)
  if (game.screen !== "over" && !alertOnPlaque()) {
    // (not behind the game-over title, which is drawn over the picture in HTML)
    fill(x0 - 1, py, w + 2, 11, COL.plaqueB);
    fill(x0, py + 1, w, 9, COL.plaque);
    p.text(name, W / 2, py + 3, COL.plaqueT, { align: "center" });
  }
  drawAlerts(p);
  // the lines under the plaque, one under the other: the boss or road event (encounters/index.js), the streak, the
  // close-call combo, then Coatto mode's timer (powerups/coatto.js, at hudLineY)
  let y = bossFight.boss && bossFight.boss.ph !== "out" ? 56 : roadEvent.current ? 50 : 40;
  if (run.streak >= 3 && game.screen === "play") {
    p.text(tr("streak") + " " + run.streak, W / 2, y, COL.cream, { align: "center", shadow: COL.ink });
    y += 10;
  }
  if (drawNearCombo(p, y)) y += 14;
  lineY = y;
  drawPaxHud(p);
  if (debug.on && debug.info) drawDebugInfo(p);
  // All the words in the middle share one column: under those lines, the banners and the lines that go with them
  // (game/update.js) rise until they reach the last line, then stop there, a banner and its lines together as a
  // block; the big combo counter (entities/droppings.js, game/near-miss.js) is moved down under the lines too.
  const floor = lineY + (coattoOn() ? 14 : 0) + 2,
    lift = new Map();
  for (const q of world.popups)
    if (!q.hold && q.x === W / 2) lift.set(q.banner || q, Math.max(lift.get(q.banner || q) || 0, floor - q.y));
  for (const f of world.effects) if (f.fx.meta === COMBO) f.fx.options.y = Math.max(f.fx.options.y, floor + 20);
  for (const q of world.popups) {
    if (q.hold) continue; // a banner waiting for the one before it (game/update.js)
    p.text(q.s, q.x, q.y + (lift.get(q.banner || q) || 0), q.c, {
      font: q.big ? "big" : "mini",
      scale: q.big ? 2 : 1,
      align: "center",
      outline: COL.ink,
      a: clamp(q.t * 2, 0, 1),
    });
  }
}

// the close-call combo going on (game/near-miss.js): its length and a bar draining until it runs out
function drawNearCombo(p, y) {
  if (nearMiss.combo < 2 || nearMiss.t <= 0 || game.screen !== "play") return false;
  const blue = hex("#8ff4ff");
  p.text(tr("nearCombo") + " x" + nearMiss.combo, W / 2, y, blue, { align: "center", shadow: COL.ink });
  const w = Math.round(40 * (nearMiss.t / COMBO_WINDOW));
  fill(W / 2 - 21, y + 9, 42, 3, COL.ink);
  fill(W / 2 - 20, y + 10, w, 1, blue);
  return true;
}

// the arrow of the guide card (ui/guide-card.js): a blinking gold triangle pointing at the thing the card explains,
// above it, or below it when the thing is at the very top of the screen. A hint freezes the run, so it blinks on
// the clock.
export function drawHintArrow() {
  if ((!hint.id && !hint.live) || hint.x === null || game.paused || Math.floor(performance.now() / 280) % 4 === 3)
    return;
  const bob = Math.floor(performance.now() / 140) % 4 < 2 ? 0 : 2,
    x = hint.x,
    down = hint.y > 30,
    tip = down ? hint.y - 6 - bob : hint.y + 16 + bob;
  for (let i = 0; i < 7; i++) {
    const w = 2 * i + 1,
      y = down ? tip - i : tip + i;
    fill(x - i - 1, y, w + 2, 1, COL.ink);
    fill(x - i, y, w, 1, COL.gold);
  }
  const stemY = down ? tip - 12 : tip + 7;
  fill(x - 3, stemY - 1, 7, 7, COL.ink);
  fill(x - 2, stemY, 5, 5, COL.gold);
}
