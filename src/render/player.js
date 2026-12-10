// The player's vehicle on the road: the vehicle in its workshop look, its passenger, what is stuck
// to the windscreen, and the shield and turbo around it.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { fill, painter, view } from "../core/screen.js";
import { clamp } from "../core/util.js";
import { COL } from "../data/palettes.js";
import { Y } from "../game/layout.js";
import { game, player, run, shield, turbo, umbrella } from "../game/state.js";
import { drawPaxSeat } from "../passengers/draw.js";
import { SHIELD_TIME, TURBO_TIME } from "../powerups/car-powers.js";
import { playerCar } from "../vehicles/vehicles.js";
import { drawPlayer } from "../workshop/look.js";
import { outlined } from "./outline.js";

// The timer bars over the car (shield, turbo, road power-ups): 30 pixels wide, draining to the left.
const ENDING = hex("#ff8a2a");
/** A bar's colour: its own, blinking with orange in the last 2 seconds so the end is no surprise. */
export const timerBarColour = (colour, secondsLeft) =>
  secondsLeft > 2 || Math.floor(game.time * 8) % 2 ? colour : ENDING;
/** Draws a timer bar centred on cx with its top at y, `left` (0-1) of it full; returns the x of its left end. */
export function drawCarTimerBar(cx, y, left, colour) {
  const bw = 30,
    bx = cx - bw / 2;
  fill(bx - 1, y - 1, bw + 2, 4, COL.ink);
  fill(bx, y, Math.ceil(bw * clamp(left, 0, 1)), 2, colour);
  return bx;
}
export function drawCar() {
  if (run.invulnT > 0 && Math.floor(game.time * 20) % 2 && game.screen !== "dying") return;
  const p = painter(),
    cx = Math.round(player.x),
    hop = player.hop > 0 ? Math.round(Math.sin((player.hop / 0.5) * Math.PI) * 7) : 0;
  const by = Y.car - hop + (game.screen === "play" && !hop && Math.floor(game.time * 8) % 4 === 0 ? -1 : 0);
  if (hop) p.rect(cx - playerCar().hw - 6, Y.car - 1, playerCar().hw * 2 + 12, 3, COL.shadow, 0.4);
  if (turbo.t > 0) {
    // exhaust flames flicker out behind
    const ex = cx - playerCar().hw - 3,
      ey = by - 5,
      n = Math.floor(game.time * 24) % 3,
      L1 = 10 + n * 4;
    p.glow(ex - 4, ey, 10, hex("#ff7a20"), 0.35);
    fill(ex - L1, ey - 1, L1, 3, hex("#ff6a1a"));
    fill(ex - L1 - 2, ey, 2, 1, hex("#a83a10"));
    fill(ex - Math.round(L1 * 0.65), ey - 1, Math.round(L1 * 0.65), 2, hex("#ffa830"));
    fill(ex - 4, ey, 4, 1, hex("#ffe066"));
    fill(ex - 2, ey, 2, 1, hex("#a3dcff"));
  }
  // the vehicle and what is on it share one outline
  outlined(() => {
    drawPlayer(p, cx, by, player.wheel);
    drawPaxSeat(p, cx, by);
  });
  for (const s of player.splats) {
    if (s.crack) {
      const x = cx + s.dx,
        y = by + s.dy;
      for (let i = 0; i < 5; i++) {
        fill(x + i, y + i, 1, 1, COL.ink);
        fill(x - i, y + (i >> 1), 1, 1, COL.ink);
        fill(x + (i >> 1), y - i, 1, 1, COL.ink);
      }
      continue;
    }
    const x = cx + s.dx,
      y = by + s.dy,
      k = s.big ? 3 : 2;
    fill(x - 1, y - 1, 4 * k + 2, 2 * k + 2, COL.pooD);
    fill(x, y, 4 * k, 2 * k, COL.poo);
    fill(x + 1, y - 1, 2 * k, 1, COL.poo);
    fill(x + 1, y + 2 * k, 1, 2 + k, COL.poo);
    fill(x + 3 * k, y + 2 * k, 1, 1 + k, COL.poo);
    fill(x + 2, y + 1, 1, 1, COL.pooD);
  }
  if (run.shineT > 0) {
    // fresh from the car wash: glints wink across the bodywork
    const cc = playerCar(),
      k = Math.floor(game.time * 9);
    for (let i = 0; i < 4; i++) {
      const sx = cx - cc.hw + ((k * 13 + i * 29) % (cc.hw * 2)),
        sy = by - 4 - ((k * 7 + i * 17) % (cc.h - 4)),
        c = i % 2 ? COL.white : COL.glassL;
      fill(sx, sy - 1, 1, 3, c);
      fill(sx - 1, sy, 3, 1, c);
    }
  }
  if (shield.fx) {
    // the gold shield hides the umbrella bubble while it lasts; it blinks in its last 2 seconds
    if (shield.t > 2 || Math.floor(game.time * 8) % 2) {
      shield.fx.options.x = cx;
      shield.fx.options.y = Y.car + 4;
      shield.fx.draw(view.frame);
    }
    drawCarTimerBar(cx, Y.car - 58, shield.t / SHIELD_TIME, shield.t > 2 ? COL.gold : ENDING);
  } else if (umbrella.fx) {
    umbrella.fx.options.x = cx;
    umbrella.fx.options.y = Y.car + 4;
    umbrella.fx.draw(view.frame);
  }
  if (turbo.t > 0) {
    // the turbo's bar, under the shield's when both are on, with a little bolt so the two can't be mixed up
    const bt = shield.t > 0 ? Y.car - 53 : by - playerCar().h - 9,
      bx = drawCarTimerBar(cx, bt, turbo.t / TURBO_TIME, timerBarColour(hex("#5eb0ff"), turbo.t));
    fill(bx - 5, bt - 2, 2, 2, hex("#ffe066"));
    fill(bx - 6, bt, 3, 1, hex("#ffe066"));
    fill(bx - 5, bt + 1, 1, 2, hex("#ffe066"));
  }
}
