// The HUD: score and distance, coins, windscreens (or helmets) left, the street plaque, the dodge
// streak and the floating words.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { W, fill, painter, view } from "../core/screen.js";
import { clamp } from "../core/util.js";
import { COL } from "../data/palettes.js";
import { debug, debugInfoTop, drawDebugInfo } from "../debug/debug-menu.js";
import { bossFight, game, hint, nearMiss, roadEvent, run, world } from "../game/state.js";
import { COMBO_WINDOW } from "../game/near-miss.js";
import { tr } from "../i18n/index.js";
import { drawPaxHud } from "../passengers/draw.js";
import { playerCar } from "../vehicles/vehicles.js";
import { streetOf } from "../world/zones.js";
import { drawDareIcons } from "../game/dares.js";
import { alertOnPlaque, drawAlerts } from "../game/alerts.js";
import { coattoOn } from "../powerups/coatto.js";
import { drawStoryGoal } from "../story/draw.js";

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
const titlePanel = document.getElementById("title");
export const hudLineY = () => lineY;
export function drawHud() {
  let p = painter();
  const home = game.screen === "title";
  // (nor on the game over, which writes the score and the coins in big under its title, nor in a story scene)
  if (!home && game.screen !== "over" && game.screen !== "scene") drawTopBar(p);
  const name = home ? streetOf(0) : streetOf(run.meters),
    w = p.measure(name)[0] + 10,
    x0 = Math.round(W / 2 - w / 2),
    py = home ? 5 : 25; // the street plaque, up at the top where the bar is not
  // (an event alert's sign takes the plaque's place for a moment, game/alerts.js)
  if (game.screen !== "over" && !alertOnPlaque() && !(home && titlePanel.hidden)) {
    // (not behind the game-over title, which is drawn over the picture in HTML, nor behind the header of a sheet
    // opened from the home screen, which hides the home panel)
    fill(x0 - 1, py, w + 2, 11, COL.plaqueB);
    fill(x0, py + 1, w, 9, COL.plaque);
    p.text(name, W / 2, py + 3, COL.plaqueT, { align: "center" });
  }
  drawAlerts(p);
  // the lines under the plaque, one under the other: the boss or road event (encounters/index.js), the streak, the
  // close-call combo, then Coatto mode's timer (powerups/coatto.js, at hudLineY)
  let y = bossFight.boss && bossFight.boss.ph !== "out" ? 56 : roadEvent.current ? 50 : 40;
  if (drawStoryGoal(p, y)) y += 10; // (a story chapter's goal, story/draw.js)
  if (run.streak >= 3 && game.screen === "play") {
    p.text(tr("streak") + " " + run.streak, W / 2, y, COL.cream, { align: "center", shadow: COL.ink });
    y += 10;
  }
  if (drawNearCombo(p, y)) y += 14;
  lineY = y;
  drawPaxHud(p);
  if (debug.on && debug.info) drawDebugInfo(p, debugInfoTop());
  // all the words in the middle of the screen, stacked under those lines
  layoutCentre(lineY + (coattoOn() ? 14 : 0) + 2);
  for (const f of world.effects) if (f.layer === "hud" && !f.hidden) f.fx.draw(view.frame);
  p = painter(); // (an effect moves the frame's one painter about: back to the frame's corner)
  for (const q of world.popups) {
    if (q.hold) continue; // a banner waiting for the one before it (game/update.js)
    p.text(q.s, q.x, q.dy ?? q.y, q.c, {
      font: q.big ? "big" : "mini",
      scale: q.big ? 2 : 1,
      align: "center",
      outline: COL.ink,
      a: clamp(q.t * 2, 0, 1),
    });
  }
}

// The centre column. Everything written in the middle of the screen shares it, under the HUD's lines: the banners
// with the lines that go with them (game/update.js shows one banner at a time), the lone centred lines (missions,
// trophies, dusk, a power-up running out...) and the big combo counter (the "hud" layer of effects,
// entities/droppings.js, game/near-miss.js). Every frame they are stacked, oldest on top: a block rises as it always
// did but stops just under the one before it, never on it, and slides up when that one goes. A combo counter that
// would have to go lower than COMBO_MAX gives way (it is not drawn) rather than come down over the birds.
const GAP = 4, // px between two blocks (more over a banner's big word: BIG_GAP)
  BIG_GAP = 9,
  COMBO_UP = 20, // the counter's reach above and below its y (the big count with its pulse, the timer bar)
  COMBO_DOWN = 20,
  COMBO_MAX = 150,
  SLIDE = 60; // px a second a block moves up to close a gap
let seq = 0,
  lastT = 0,
  prevCombo = null;
/** Lays the centre column out for this frame: where each centred popup is drawn (dy) and the counter is. */
function layoutCentre(floor) {
  const dt = clamp(game.time - lastT, 0, 0.1),
    blocks = [],
    groups = new Map();
  lastT = game.time;
  for (const q of world.popups) {
    if (q.hold || q.x !== W / 2 || q.y > view.H / 2) continue;
    const key = q.banner || q,
      h = q.big ? 14 : 5;
    q.seq ??= ++seq;
    let b = groups.get(key);
    if (!b) {
      groups.set(key, (b = { lines: [], y0: q.y, y1: q.y + h, seq: q.seq, top: q.top }));
      blocks.push(b);
    }
    b.lines.push(q);
    b.y0 = Math.min(b.y0, q.y);
    b.y1 = Math.max(b.y1, q.y + h);
    b.seq = Math.min(b.seq, q.seq);
    b.top ??= q.top;
  }
  let combo = null;
  for (const f of world.effects) {
    if (f.layer !== "hud") continue;
    f.y0 ??= f.fx.options.y;
    // a new count replacing the one on screen keeps its place in the column
    if (f.seq === undefined && prevCombo) [f.seq, f.top] = prevCombo;
    f.seq ??= ++seq;
    blocks.push((combo = { fx: f, y0: f.y0 - COMBO_UP, y1: f.y0 + COMBO_DOWN, seq: f.seq, top: f.top }));
  }
  blocks.sort((a, b) => a.seq - b.seq);
  let y = floor;
  for (const b of blocks) {
    const big = b.lines?.some((q) => q.big && q.y === b.y0),
      want = Math.max(y + (big && y > floor ? BIG_GAP - GAP : 0), b.y0);
    // pushed down at once, so never over the block above; up again smoothly when there is room
    b.top = b.top === undefined || want > b.top ? want : Math.max(want, b.top - SLIDE * dt);
    if (b.fx) {
      b.fx.top = b.top;
      b.fx.fx.options.y = Math.round(b.top + COMBO_UP);
      b.fx.hidden = b.top + COMBO_UP > COMBO_MAX;
      if (b.fx.hidden) continue;
    } else
      for (const q of b.lines) {
        q.top = b.top;
        q.dy = q.y - b.y0 + b.top;
      }
    y = b.top + (b.y1 - b.y0) + GAP;
  }
  prevCombo = combo && [combo.seq, combo.top];
}

// the close-call combo going on (game/near-miss.js): its length and a bar draining until it runs out
function drawNearCombo(p, y) {
  if (nearMiss.combo < 2 || nearMiss.t <= 0 || game.screen !== "play") return false;
  const blue = hex("#8ff4ff");
  p.text(tr("nearCombo") + " x" + nearMiss.combo, W / 2, y, blue, { align: "center", shadow: COL.ink });
  drawHudTimerBar(y, nearMiss.t / COMBO_WINDOW, blue);
  return true;
}
/** The thin bar under a line of the HUD's centre column that drains as a timer runs out (`left` from 1 to 0). */
export function drawHudTimerBar(y, left, colour) {
  fill(W / 2 - 21, y + 9, 42, 3, COL.ink);
  fill(W / 2 - 20, y + 10, Math.round(40 * left), 1, colour);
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
