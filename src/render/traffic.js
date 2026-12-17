// Pixel art for what is on the road: the bus, traffic cars, scooters and e-scooters, parked cars
// and traffic lights.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { emissive, fill, painter } from "../core/screen.js";
import { headlight } from "./lights.js";
import { outlined } from "./outline.js";
import { COL } from "../data/palettes.js";
import { Y, laneBase } from "../game/layout.js";
import { game, player, sky, world } from "../game/state.js";
import { drawWashBack } from "./carwash.js";
import { wheel } from "../vehicles/cars.js";
import { CARS } from "../vehicles/vehicles.js";

// a red Roman city bus, as long as two cars
function drawBus(p, cx, by, a) {
  const RD = hex("#c8202a"),
    RL = hex("#e8483c"),
    RK = hex("#8a1218"),
    GL = hex("#2c3c4a"),
    GH = hex("#7a9cb0");
  p.rect(cx - 48, by - 1, 96, 4, COL.shadow, 0.5);
  fill(cx - 46, by - 35, 92, 29, RD);
  fill(cx - 46, by - 36, 90, 1, RL);
  fill(cx - 46, by - 35, 92, 1, RL);
  fill(cx - 22, by - 39, 30, 3, hex("#a4a8b0"));
  fill(cx - 20, by - 40, 26, 1, hex("#c8ccd2"));
  fill(cx - 43, by - 31, 80, 11, GL);
  for (let x = cx - 43 + 12; x < cx + 37; x += 13) fill(x, by - 31, 2, 11, RD);
  fill(cx - 41, by - 30, 4, 1, GH);
  fill(cx - 15, by - 30, 4, 1, GH);
  fill(cx + 11, by - 30, 4, 1, GH);
  fill(cx + 39, by - 32, 6, 18, GL);
  fill(cx + 40, by - 31, 2, 3, GH);
  fill(cx + 18, by - 35, 22, 4, hex("#141414"));
  p.text("80", cx + 29, by - 35, hex("#ffb020"), { align: "center" });
  fill(cx - 8, by - 20, 9, 14, GL);
  fill(cx - 4, by - 20, 1, 14, RK);
  fill(cx + 26, by - 20, 9, 14, GL);
  fill(cx + 30, by - 20, 1, 14, RK);
  fill(cx - 46, by - 9, 92, 3, RK);
  fill(cx - 46, by - 15, 92, 1, RK);
  fill(cx + 44, by - 12, 3, 4, COL.head);
  fill(cx - 47, by - 13, 2, 5, COL.tail);
  p.glow(cx + 48, by - 10, 8, COL.head, 0.25);
  for (const wx of [cx - 30, cx + 27]) {
    fill(wx - 8, by - 10, 16, 3, RK);
    wheel(p, wx, by - 4, 6, a, hex("#a4a8b0"));
  }
}
// a small parked car, as seen side-on (Roman colours, sometimes with a parking ticket)
export function drawParked(p, x, by, pc, tk, hazard) {
  const [c, d] = pc;
  p.rect(x - 19, by - 2, 39, 3, COL.shadow, 0.45);
  fill(x - 18, by - 13, 37, 8, c);
  fill(x - 17, by - 14, 35, 1, c);
  fill(x - 18, by - 6, 37, 2, d);
  fill(x - 12, by - 21, 22, 7, c);
  fill(x - 11, by - 22, 19, 1, c);
  fill(x - 14, by - 17, 2, 3, c);
  fill(x + 10, by - 18, 3, 4, c);
  fill(x - 11, by - 20, 9, 6, COL.glass);
  fill(x, by - 20, 9, 6, COL.glass);
  fill(x + 9, by - 18, 2, 4, COL.glass);
  fill(x - 10, by - 20, 3, 1, COL.glassL);
  fill(x + 1, by - 20, 3, 1, COL.glassL);
  fill(x - 1, by - 13, 1, 8, d);
  fill(x - 7, by - 11, 3, 1, d);
  fill(x + 3, by - 11, 3, 1, d);
  fill(x + 11, by - 16, 2, 2, d);
  fill(x - 20, by - 7, 4, 2, COL.bumper);
  fill(x + 17, by - 7, 4, 2, COL.bumper);
  const blink = hazard && Math.floor(game.time * 3) % 2;
  fill(x + 17, by - 12, 2, 2, blink ? hex("#ffa020") : COL.head);
  fill(x - 19, by - 12, 2, 2, blink ? hex("#ffa020") : COL.tail);
  if (blink && sky.night > 0.2) {
    p.glow(x + 18, by - 11, 10, hex("#ffa020"), 0.5);
    p.glow(x - 18, by - 11, 10, hex("#ffa020"), 0.5);
  }
  if (tk) {
    fill(x + 3, by - 18, 3, 2, COL.white);
    fill(x + 3, by - 16, 3, 1, hex("#e8d8a0"));
  }
  for (const wx of [x - 10, x + 11]) {
    p.circle(wx, by - 3, 4, COL.tire);
    p.circle(wx, by - 3, 1.6, COL.hub);
  }
}
// a Vespa-style scooter, parked or ridden
export function drawVespa(p, x, by, c, top, rider) {
  const d = hex("#2a2a30");
  p.rect(x - 9, by - 1, 19, 2, COL.shadow, 0.4);
  for (const wx of [x - 6, x + 7]) {
    p.circle(wx, by - 3, 3, COL.tire);
    fill(wx, by - 3, 1, 1, COL.hub);
  }
  p.ellipse(x - 4, by - 8, 6, 4, c);
  fill(x - 9, by - 9, 9, 4, c);
  fill(x - 1, by - 6, 7, 2, d);
  fill(x + 5, by - 15, 3, 10, c);
  fill(x + 6, by - 16, 2, 1, c);
  p.ellipse(x + 7, by - 6, 3, 2, c);
  fill(x - 8, by - 13, 8, 2, COL.ink);
  fill(x - 7, by - 14, 6, 1, COL.ink);
  fill(x + 6, by - 20, 1, 5, COL.pole);
  fill(x + 3, by - 21, 7, 1, COL.pole);
  fill(x + 4, by - 23, 1, 2, COL.pole);
  fill(x + 7, by - 19, 2, 2, COL.head);
  if (top) {
    fill(x - 11, by - 17, 6, 4, d);
    fill(x - 10, by - 18, 4, 1, d);
  }
  if (rider) {
    const [jk, hm] = rider;
    fill(x - 5, by - 18, 5, 4, hex("#2a3a5a"));
    fill(x - 4, by - 26, 5, 9, jk);
    fill(x, by - 23, 6, 2, jk);
    p.circle(x - 1, by - 29, 3, hm);
    fill(x + 1, by - 30, 2, 2, COL.glass);
  }
}
export function drawLight(o) {
  const x = Math.round(o.x),
    by = Y.road,
    p = painter();
  for (let y = by + 4; y < Y.front - 2; y += 6) fill(x + 6, y, 16, 3, COL.dash);
  fill(x, by + 3, 3, Y.front - by - 4, COL.white);
  fill(x - 4, by - 64, 2, 64, COL.pole);
  fill(x - 5, by - 3, 4, 3, COL.pole);
  fill(x - 8, by - 84, 10, 22, hex("#1a1a1e"));
  fill(x - 9, by - 85, 12, 1, hex("#2a2a30"));
  const on = o.ph === "red" ? 0 : o.ph === "yellow" ? 1 : 2,
    cols = [
      ["#ff3a2a", "#4a1814"],
      ["#ffc020", "#4a3a14"],
      ["#3aff6a", "#143a1e"],
    ];
  for (let i = 0; i < 3; i++) {
    const c = hex(cols[i][i === on ? 0 : 1]);
    emissive(() => {
      fill(x - 5, by - 81 + i * 6, 4, 4, c);
      fill(x - 6, by - 80 + i * 6, 6, 2, c);
    });
    if (i === on) p.glow(x - 3, by - 79 + i * 6, 12, c, 0.5 + 0.3 * sky.night);
  }
}
export function drawObs(lane) {
  const p = painter();
  for (const o of world.obstacles) {
    if (o.k === "light" || o.act || Math.round(o.lf ?? o.lane) !== lane) continue;
    const x = Math.round(o.x),
      gy = o.k === "moto" ? Math.round(laneBase(0) + (laneBase(1) - laneBase(0)) * o.lf) : laneBase(lane);
    if (o.k === "wash") drawWashBack(p, o, x, gy);
    else {
      outlined(() => drawObstacle(p, o, x, gy));
      // traffic drives with its lights on after dark
      if (o.k === "bus") headlight(p, x + 47, gy - 10, gy, 40, 0.8);
      else if (o.k === "moto") headlight(p, x + 9, gy - 18, gy, 26, 0.6);
      else if (o.model) headlight(p, x + CARS[o.model].hw + 1, gy - 9, gy, 36, 0.8);
    }
  }
}
// one obstacle: a two-wheeler, parked car, kick scooter, pothole, bus or car in traffic
function drawObstacle(p, o, x, gy) {
  if (o.k === "moto") {
    drawVespa(p, x, gy, o.rc, false, [o.col[0], o.col[1]]);
    if (o.sw < 0.5 && o.x > player.x + 110 && Math.floor(game.time * 8) % 2) fill(x + 9, gy - 12, 2, 2, hex("#ffa020"));
    return;
  }
  if (o.k === "dp") {
    drawParked(p, x, gy, o.col, false, true);
    return;
  }
  if (o.k === "kick") {
    p.rect(x - 11, gy - 1, 24, 2, COL.shadow, 0.4);
    fill(x - 10, gy - 4, 16, 2, hex("#2a2a2e"));
    p.line(x + 6, gy - 4, x + 14, gy - 12, hex("#7ad03a"));
    p.line(x + 7, gy - 4, x + 15, gy - 12, hex("#7ad03a"));
    fill(x + 13, gy - 15, 2, 6, hex("#2a2a2e"));
    fill(x - 6, gy - 6, 8, 2, hex("#7ad03a"));
    p.circle(x - 9, gy - 2, 2, COL.tire);
    p.circle(x + 5, gy - 2, 2, COL.tire);
    return;
  }
  if (o.k === "hole") {
    fill(x - 11, gy - 5, 22, 5, COL.roadD);
    fill(x - 9, gy - 6, 18, 1, COL.roadD);
    fill(x - 8, gy - 4, 16, 3, hex("#232127"));
    fill(x - 6, gy - 5, 10, 1, hex("#2e2b33"));
    fill(x - 11, gy, 22, 1, COL.roadL);
    fill(x - 13, gy - 3, 2, 1, COL.roadD);
    fill(x + 11, gy - 2, 3, 1, COL.roadD);
    fill(x + 13, gy - 13, 5, 10, hex("#ff6a1a"));
    fill(x + 14, gy - 10, 3, 2, COL.white);
    fill(x + 11, gy - 3, 9, 2, hex("#ff6a1a"));
  } else if (o.k === "bus") drawBus(p, x, gy, player.wheel * 0.5);
  else CARS[o.model].draw(p, x, gy, player.wheel * 0.5);
}
