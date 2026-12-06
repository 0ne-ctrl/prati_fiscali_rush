// Pixel art for the car wash, in two layers so the car drives through it: the back wall and far
// brush behind the car, the roof, sign and near brush in front.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { W, emissive, fill, painter } from "../core/screen.js";
import { COL } from "../data/palettes.js";
import { WASH_HALF_LENGTH } from "../entities/carwash.js";
import { Y, laneBase } from "../game/layout.js";
import { game, player, sky, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { playerCar } from "../vehicles/vehicles.js";

// the car wash, seen side-on: the back wall, far brush and top roller go behind the car; the roof, sign,
// pillars, a see-through near brush, the water and the foam go in front of it
const WASH_COL = Object.fromEntries(
  Object.entries({
    wall: "#8a98a6",
    wallL: "#a4b2be",
    floor: "#3a4652",
    roof: "#2a62a8",
    roofL: "#5a92d8",
    roofD: "#183e70",
    pil: "#dfe5ea",
    pilD: "#98a4ae",
    sign: "#ffd040",
    signD: "#b8901c",
    signT: "#173a6a",
    b1: "#2a8ae0",
    b2: "#e8508e",
    b3: "#9ad8ff",
    water: "#c8ecff",
    lamp: "#4ab0ff",
  }).map(([k, v]) => [k, hex(v)]),
);
function brush(p, x0, y0, w, hh, a) {
  const ph = Math.floor(game.time * 16);
  for (let i = 0; i < w; i++) {
    const c = (i + ph) % 6 < 2 ? WASH_COL.b2 : (i + ph) % 6 < 4 ? WASH_COL.b1 : WASH_COL.b3,
      wob = (i + ph) % 3 === 0 ? 1 : 0;
    if (a >= 1) fill(x0 + i, y0 + wob, 1, hh - wob, c);
    else p.rect(x0 + i, y0 + wob, 1, hh - wob, c, a);
  }
}
export function drawWashBack(p, o, x, gy) {
  p.rect(x - WASH_HALF_LENGTH - 4, gy - 1, WASH_HALF_LENGTH * 2 + 8, 4, COL.shadow, 0.5);
  fill(x - WASH_HALF_LENGTH, gy - 44, WASH_HALF_LENGTH * 2, 44, WASH_COL.wall);
  for (let y = gy - 40; y < gy - 2; y += 7) fill(x - WASH_HALF_LENGTH, y, WASH_HALF_LENGTH * 2, 1, WASH_COL.wallL);
  fill(x - WASH_HALF_LENGTH, gy - 3, WASH_HALF_LENGTH * 2, 3, WASH_COL.floor);
  brush(p, x + 4, gy - 38, 10, 35, 1);
  // the top roller turns across the lane, so from the side it is a spinning wheel of bristles
  const rx = x - 12,
    ry = gy - 37,
    a = game.time * 9;
  p.circle(rx, ry, 6, WASH_COL.b1);
  p.circle(rx, ry, 3, WASH_COL.b3);
  for (let i = 0; i < 4; i++) {
    const q = a + i * 1.57;
    fill(Math.round(rx + Math.cos(q) * 5), Math.round(ry + Math.sin(q) * 5), 2, 2, WASH_COL.b2);
  }
}
export function drawWashFront(lane) {
  const p = painter();
  for (const o of world.obstacles) {
    if (o.k !== "wash" || o.lane !== lane) continue;
    const x = Math.round(o.x),
      gy = laneBase(lane);
    if (x - WASH_HALF_LENGTH > W - 2) {
      // still off screen: a blinking arrow at the edge shows which lane it is in
      if (Math.floor(game.time * 5) % 2) {
        const ay = gy - 16;
        fill(W - 13, ay - 5, 8, 10, WASH_COL.roof);
        fill(W - 11, ay - 1, 4, 2, WASH_COL.sign);
        fill(W - 9, ay - 3, 1, 6, WASH_COL.sign);
        fill(W - 8, ay - 2, 1, 4, WASH_COL.sign);
        fill(W - 7, ay - 1, 1, 2, WASH_COL.sign);
      }
      continue;
    }
    // water raining from the nozzles under the roof
    for (let i = 0; i < 9; i++) {
      const wx = x - WASH_HALF_LENGTH + 4 + i * 7,
        wy = gy - 43 + ((game.time * 120 + i * 13) % 38);
      p.rect(wx, wy, 1, 4, WASH_COL.water, 0.6);
    }
    brush(p, x - 26, gy - 38, 8, 35, 0.35);
    if (o.foam) {
      const cc = playerCar(),
        cx = Math.round(player.x),
        top = Y.car - cc.h;
      for (let i = 0; i < 12; i++) {
        const fx = cx - cc.hw + ((i * 37 + Math.floor(game.time * 6) * 5) % (cc.hw * 2)),
          fy = top + ((i * 23) % (cc.h - 6)) + Math.sin(game.time * 6 + i) * 1.5;
        p.circle(fx, fy, 2 + (i % 3), COL.white, 0.85);
        p.circle(fx - 1, fy - 1, 1, WASH_COL.b3, 0.9);
      }
      for (let i = 0; i < 6; i++)
        p.circle(cx - 18 + i * 7, top - 2 - ((game.time * 30 + i * 9) % 14), 1.5, WASH_COL.water, 0.8);
    }
    fill(x - WASH_HALF_LENGTH - 4, gy - 44, 4, 44, WASH_COL.pil);
    fill(x - WASH_HALF_LENGTH - 1, gy - 44, 1, 44, WASH_COL.pilD);
    fill(x + WASH_HALF_LENGTH, gy - 44, 4, 44, WASH_COL.pil);
    fill(x + WASH_HALF_LENGTH + 3, gy - 44, 1, 44, WASH_COL.pilD);
    fill(x - WASH_HALF_LENGTH - 6, gy - 51, WASH_HALF_LENGTH * 2 + 12, 7, WASH_COL.roof);
    fill(x - WASH_HALF_LENGTH - 6, gy - 51, WASH_HALF_LENGTH * 2 + 12, 1, WASH_COL.roofL);
    fill(x - WASH_HALF_LENGTH - 6, gy - 45, WASH_HALF_LENGTH * 2 + 12, 1, WASH_COL.roofD);
    for (let i = 0; i < 6; i++)
      fill(x - WASH_HALF_LENGTH + 2 + i * 12, gy - 49, 6, 3, i % 2 ? WASH_COL.pil : WASH_COL.b3);
    const sw = p.measure(tr("washSign"))[0] + 8;
    fill(x - (sw >> 1) - 1, gy - 63, sw + 2, 12, WASH_COL.signD);
    fill(x - (sw >> 1), gy - 62, sw, 10, WASH_COL.sign);
    p.text(tr("washSign"), x, gy - 60, WASH_COL.signT, { align: "center" });
    // a blinking blue lamp on the roof
    const on = Math.floor(game.time * 3) % 2;
    emissive(() => fill(x + WASH_HALF_LENGTH - 4, gy - 55, 4, 4, on ? WASH_COL.lamp : WASH_COL.roofD));
    if (on) p.glow(x + WASH_HALF_LENGTH - 2, gy - 53, 10, WASH_COL.lamp, 0.35 + 0.3 * sky.night);
  }
}
