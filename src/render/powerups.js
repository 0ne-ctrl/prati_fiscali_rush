// Pixel art for the smaller power-ups and the maritozzo: the items on the road, and what shows
// on and around the car while each one lasts (canopy, magnet, horn rings, timer bars, the birds' coffee cups).
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { fill, painter } from "../core/screen.js";
import { clamp } from "../core/util.js";
import { COL } from "../data/palettes.js";
import { Y, landY } from "../game/layout.js";
import { game, player, powerUps, run, shield, turbo, world } from "../game/state.js";
import { COFFEE_TIME } from "../powerups/coffee-break.js";
import { POWER_UPS, isPowerUp, powerUpT, superMagnetReach } from "../powerups/road-powerups.js";
import { playerCar } from "../vehicles/vehicles.js";
import { drawPandoro, isXmas } from "./xmas.js";
import { drawFestivalTreat } from "./festivals.js";
import { drawStickerPacket } from "../progress/sticker-art.js";

const HORN_C = { b: "#2a1414", r: "#6a2a20", y: "#f0b830", d: "#a8701c", w: "#fff0b0" };
const MAGS = ["..rrrr..", ".rrrrrr.", "rrr..rrr", "rr....rr", "rr....rr", "rr....rr", "ww....ww", "ww....ww"];
const ROOFC = [hex("#d8283a"), hex("#f4f0e4")];
function drawHornAt(p, x, y) {
  p.circle(x - 4, y, 3, hex(HORN_C.r));
  p.circle(x - 4, y - 1, 1.5, hex("#9a4a3a"));
  fill(x - 1, y - 1, 4, 2, hex(HORN_C.y));
  fill(x - 1, y, 4, 1, hex(HORN_C.d));
  p.poly(
    [
      [x + 2, y - 1],
      [x + 7, y - 4],
      [x + 7, y + 4],
      [x + 2, y + 2],
    ],
    hex(HORN_C.y),
  );
  fill(x + 6, y - 4, 1, 8, hex(HORN_C.w));
}
function drawRoofIcon(x, y, r) {
  for (let i = -r; i < r; i++) {
    const hh = Math.max(1, Math.round(Math.sqrt(r * r - (i + 0.5) ** 2) * 0.75));
    fill(x + i, y - hh, 1, hh, ROOFC[Math.floor((i + r) / 2) % 2]);
  }
}
export function drawSpecialItem(p, it, x, y) {
  if (it.k === "cornetto") {
    if (isXmas()) drawPandoro(p, x, y);
    else if (!drawFestivalTreat(p, x, y)) drawMaritozzo(p, x, y);
    return true;
  }
  if (it.k === "sticker") {
    drawStickerPacket(p, x, y);
    return true;
  }
  if (it.k === "fruit") {
    const c = ["#ff8a1a", "#e8302a", "#5a8a3a"][it.v],
      yy = y + 2;
    p.circle(x, yy, 3, hex(c));
    fill(x - 1, yy - 2, 1, 1, hex("#fff4dc"));
    if (it.v === 2) {
      fill(x - 2, yy - 1, 1, 1, hex("#8a4a9a"));
      fill(x + 1, yy, 1, 1, hex("#8a4a9a"));
      fill(x, yy - 5, 1, 2, hex("#3a6a2a"));
    } else {
      fill(x, yy - 4, 1, 1, hex("#3a6a2a"));
      fill(x + 1, yy - 5, 2, 1, hex("#5aa04a"));
    }
    return true;
  }
  if (!isPowerUp(it.k)) return false;
  p.glow(x, y - 3, 16, hex(POWER_UPS[it.k].c), 0.4 + 0.15 * Math.sin(game.time * 6));
  if (it.k === "horn") {
    drawHornAt(p, x, y - 3);
    if (Math.floor(game.time * 4) % 2) {
      fill(x + 9, y - 6, 1, 1, COL.white);
      fill(x + 10, y - 4, 1, 3, COL.white);
      fill(x + 9, y, 1, 1, COL.white);
    }
  } else if (it.k === "roof") {
    drawRoofIcon(x, y - 2, 6);
    fill(x, y - 2, 1, 7, COL.pole);
    fill(x - 1, y + 4, 3, 1, COL.pole);
  } else p.sprite(MAGS, { r: "#e8302a", w: "#dfe6ee" }, x - 4, y - 7);
  const k = Math.floor(game.time * 4) % 6;
  if (k < 2) {
    const sx = x + (k ? -5 : 5),
      sy = y + (k ? 2 : -7);
    fill(sx, sy - 1, 1, 3, COL.white);
    fill(sx - 1, sy, 3, 1, COL.white);
  }
  return true;
}
// the active power-ups on the car: the roof's striped canopy, the magnet's pull, the horn's sound rings, and their bars
export function drawPowerUpsOnCar() {
  if (run.invulnT > 0 && Math.floor(game.time * 20) % 2 && game.screen !== "dying") return;
  const p = painter(),
    cc = playerCar(),
    cx = Math.round(player.x),
    top = Y.car - cc.h;
  if (powerUpT.roof > 0 && (powerUpT.roof > 2 || Math.floor(game.time * 8) % 2)) {
    const w = cc.hw + 5;
    fill(cx - w + 3, top - 6, 1, 7, COL.pole);
    fill(cx + w - 4, top - 6, 1, 7, COL.pole);
    for (let x = -w; x < w; x++)
      fill(cx + x, top - 10 + (Math.abs(x) > w - 3 ? 1 : 0), 1, 4, ROOFC[Math.floor((x + w) / 4) % 2]);
    for (let x = -w; x < w; x += 4) fill(cx + x + 1, top - 6, 2, 1, ROOFC[Math.floor((x + w) / 4) % 2]);
  }
  if (powerUpT.magnet > 0) {
    const mx = cx,
      my = top - (powerUpT.roof > 0 ? 18 : 10);
    p.sprite(MAGS, { r: "#e8302a", w: "#dfe6ee" }, mx - 4, my - 4, { scale: 1 });
    for (const it of world.items) {
      const ix = it.x - game.scroll;
      if (Math.abs(ix - player.x) < superMagnetReach() && Math.floor(game.time * 12 + ix) % 3 === 0)
        p.line(ix, landY(it.lane) - 6, mx, my, hex("#ff8a7a"), 0.35);
    }
  }
  if (powerUps.hornRing > 0) {
    const k = 1 - powerUps.hornRing / 0.7;
    for (let i = 0; i < 3; i++) p.ring(cx + cc.hw, top + 6, 8 + (k * 3 + i) * 18, 1, COL.cream, (1 - k) * 0.7);
  }
  // bars, stacked above the shield's and the turbo's
  let y = shield.t > 0 ? Y.car - 58 : turbo.t > 0 ? top - 9 : top - 4;
  if (powerUpT.roof > 0) y = Math.min(y, top - 12);
  if (powerUpT.magnet > 0) y = Math.min(y, top - 16 - (powerUpT.roof > 0 ? 8 : 0));
  for (const k of ["roof", "magnet", "horn", "caffe"]) {
    const left = k === "caffe" ? powerUps.coffeeT : powerUpT[k],
      T = k === "caffe" ? COFFEE_TIME : POWER_UPS[k].T,
      c = k === "caffe" ? "#c8864a" : POWER_UPS[k].c;
    if (left <= 0) continue;
    y -= 5;
    const bw = 30,
      bx = cx - bw / 2,
      f = clamp(left / T, 0, 1);
    fill(bx - 1, y - 1, bw + 2, 4, COL.ink);
    fill(bx, y, Math.ceil(bw * f), 2, left > 2 || Math.floor(game.time * 8) % 2 ? hex(c) : hex("#ff8a2a"));
    fill(bx - 5, y - 1, 3, 3, hex(c));
    fill(bx - 4, y, 1, 1, COL.ink);
  }
}
// a maritozzo: a shiny bun split open and filled with whipped cream, a dusting of sugar
function drawMaritozzo(p, x, y) {
  p.glow(x, y, 12, hex("#ffe0a0"), 0.35 + 0.1 * Math.sin(game.time * 5));
  p.ellipse(x, y + 1, 7, 4, hex("#8a4a1a"));
  p.ellipse(x, y, 6.5, 3.5, hex("#c87a30"));
  fill(x - 4, y - 3, 3, 1, hex("#e8a858"));
  p.ellipse(x + 1, y - 3, 6, 2.5, hex("#fffaf0"));
  fill(x - 4, y - 4, 9, 1, COL.white);
  fill(x - 3, y + 2, 1, 1, hex("#f4e8d0"));
  fill(x + 2, y + 1, 1, 1, hex("#f4e8d0"));
  fill(x + 4, y + 2, 1, 1, hex("#f4e8d0"));
}
// a little espresso cup over each bird while the break lasts
export function drawCaffe() {
  if (powerUps.coffeeT <= 0 || (powerUps.coffeeT < 1.5 && Math.floor(game.time * 8) % 2)) return;
  for (const b of world.birds) {
    const x = Math.round(b.x) + (b.vx > 0 ? 6 : -9),
      y = Math.round(b.y) - 14,
      s = Math.floor(game.time * 3 + b.ph) % 3;
    fill(x, y + 2, 4, 3, COL.white);
    fill(x + 4, y + 3, 1, 1, COL.white);
    fill(x - 1, y + 5, 6, 1, hex("#d8d0c0"));
    fill(x + 1, y + 2, 2, 1, hex("#4a2a14"));
    fill(x + 1 + (s === 1 ? 1 : 0), y - 1 - s, 1, 1, hex("#e8e8e8"));
  }
}
