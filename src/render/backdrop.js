// The backdrop: sky (by time of day and weather), the hazy far skyline, Montesacro's blocks
// of flats, and what night adds once the frame has been tinted (stars, moon, lit windows) plus the rain.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { cB, cG, cR, mixColor, pack } from "../core/color.js";
import { W, emissive, fill, painter, view } from "../core/screen.js";
import { COL, SKY } from "../data/palettes.js";
import { Y } from "../game/layout.js";
import { game, sky, world } from "../game/state.js";
import { drawFarDome, drawZoneBuilding } from "./landmarks.js";
import { SKY_NIGHT, SKY_RAIN, SKY_SET, tintPx } from "../world/daylight.js";
import { drawSnow, isXmas, lightString, snowCap } from "./xmas.js";

const STARS = Array.from({ length: 46 }, (_, i) => [(i * 97 + 13) % 240, ((i * 53 + 7) % 150) + 8, i % 5 === 0]);
// after the tint: stars and the moon only where the sky still shows, lit windows, rain
const STAR_C = hex("#f4f4ff"),
  MOON_DARK = hex("#28304a"),
  MOON_LIT = hex("#f4eed0"),
  MOON_GLOW = hex("#c8d0ff"),
  RAIN_C = hex("#b8c8dc"),
  PUDDLE_C = hex("#9aa6b4");
export function drawNight() {
  const p = painter(),
    Cc = view.frame.color,
    FW = view.frame.w;
  if (sky.night > 0.3) {
    const a = (sky.night - 0.3) / 0.7;
    for (const [sx, sy, big] of STARS) {
      const y = sy + 26,
        i = y * FW + sx;
      if (Cc[i] === tintPx(sky.rows[y] || 0) && (Math.sin(game.time * 2 + sx) > -0.6 || big)) {
        Cc[i] = mixColor(Cc[i], STAR_C, a * (big ? 1 : 0.7)) | 0;
      }
    }
    const mx = 44,
      my = 64,
      mc = mixColor(MOON_DARK, MOON_LIT, a);
    for (let y = -7; y <= 7; y++)
      for (let x = -7; x <= 7; x++) {
        if (x * x + y * y > 49 || (x - 3) * (x - 3) + (y + 1) * (y + 1) < 30) continue;
        const i = (my + y) * FW + mx + x;
        if (Cc[i] === tintPx(sky.rows[my + y] || 0)) Cc[i] = mc;
      }
    p.glow(mx, my, 24, MOON_GLOW, 0.25 * a);
  }
  if (isXmas())
    drawSnow(); // at Christmas the rain falls as snow
  else if (sky.rain > 0.02) {
    const n = Math.round(90 * sky.rain),
      rc = RAIN_C;
    for (let i = 0; i < n; i++) {
      const sx = ((i * 7919) % 997) / 997,
        sy = ((i * 6271) % 991) / 991;
      const y = ((sy * view.H + game.time * 420) % (view.H + 20)) - 10,
        x = ((((sx * (W + 40) - game.time * 90 - y * 0.22) % (W + 40)) + W + 40) % (W + 40)) - 20;
      p.line(x, y, x - 2, y + 7, rc, 0.55);
    }
    for (let i = 0; i < 10 * sky.rain; i++) {
      const k = Math.floor(game.time * 6) + i * 31,
        rx = (k * 73) % W,
        ry = Y.road + 6 + ((k * 37) % (Y.front - Y.road - 10));
      fill(rx, ry, 3, 1, PUDDLE_C);
    }
  }
}
export function drawSky() {
  const top = Y.base,
    n = SKY.length;
  for (let i = 0; i < n; i++) {
    let c = mixColor(SKY[i], SKY_SET[i], sky.sunset);
    c = mixColor(c, SKY_NIGHT[i], sky.night);
    c = mixColor(c, SKY_RAIN[i], sky.rain * 0.8);
    // pre-divide by the tint so that the sky ends up exactly this colour
    c = pack(cR(c) / sky.tint[0], cG(c) / sky.tint[1], cB(c) / sky.tint[2]);
    const y0 = Math.floor((i * top) / n),
      hh = Math.ceil(top / n) + 1;
    fill(0, y0, W, hh, c);
    for (let y = y0; y < y0 + hh; y++) sky.rows[y] = c;
  }
  const p = painter(),
    sx = W - 46,
    sy = Math.round(58 + sky.sunset * 70 + sky.night * 140);
  if (sky.night < 0.8) {
    const k = 1 - sky.night / 0.8;
    p.glow(sx, sy, 46, COL.sunGlow, 0.35 * k * (1 - sky.rain * 0.8));
    p.circle(sx, sy, 9, mixColor(COL.sun, hex("#ff9050"), sky.sunset));
  }
  // little pixel clouds drifting slowly
  for (let i = 0; i < 4; i++) {
    const w = 30 + i * 9,
      x = ((((i * 97 - game.scroll * 0.04) % (W + 80)) + W + 80) % (W + 80)) - 40,
      y = 30 + i * 26;
    fill(x, y, w, 4, COL.white);
    fill(x + 6, y - 3, w - 14, 3, COL.white);
    fill(x + 4, y + 4, w - 6, 2, hex("#e8eef4"));
  }
}
export function drawFar() {
  const fs = game.scroll * 0.2,
    base = Y.base;
  for (const f of world.skyline)
    if (f.k === "haze") {
      const x = f.x - fs;
      fill(x, base - f.h, f.w, f.h, COL.haze);
      fill(x, base - f.h, f.w, 2, COL.haze2);
    }
  for (const f of world.skyline) if (f.k === "cupola" || f.k === "dome") drawFarDome(f, Math.round(f.x - fs), base);
  for (const f of world.skyline)
    if (f.k === "pine") {
      const x = Math.round(f.x - fs),
        top = base - f.h;
      fill(x, top + 6, 2, f.h - 6, COL.trunk);
      fill(x - 9, top, 20, 3, COL.pineL);
      fill(x - 14, top + 3, 30, 4, COL.pine);
      fill(x - 16, top + 7, 34, 4, COL.pine);
      fill(x - 12, top + 11, 26, 2, COL.pine);
    }
}
export function drawBuilding(b, ox) {
  if (b.k) {
    drawZoneBuilding(b, ox);
    return;
  }
  const x = Math.round(b.x - ox),
    base = Y.base,
    top = base - b.h,
    w = b.w;
  if (x > W || x + w < 0) return;
  fill(x, top, w, b.h, b.c);
  fill(x - 1, top - 3, w + 2, 3, b.d);
  fill(x + w - 3, top, 3, b.h, b.d);
  if (b.ant) {
    fill(x + 8, top - 13, 1, 10, COL.pole);
    fill(x + 4, top - 12, 9, 1, COL.pole);
    fill(x + 5, top - 9, 7, 1, COL.pole);
  }
  const cols = Math.floor((w - 8) / 11),
    ox2 = x + Math.floor((w - cols * 11) / 2) + 2;
  let r = 0;
  for (let y = top + 9; y < base - 34; y += 15, r++) {
    for (let c = 0; c < cols; c++) {
      const wx = ox2 + c * 11,
        k = (r * 7 + c * 13 + b.s) % 6;
      fill(wx, y, 7, 9, COL.ink);
      if (k < 2) {
        fill(wx, y, 7, 9, b.sh);
        fill(wx + 3, y, 1, 9, b.d);
      } else if (k < 4) {
        fill(wx, y, 2, 9, b.sh);
        fill(wx + 5, y, 2, 9, b.sh);
      } else if (k === 4) {
        fill(wx + 2, y + 1, 3, 3, COL.cream);
      }
      if (
        sky.night > 0.35 &&
        (k === 4 || k === 1 || (r * 3 + c * 5 + b.s) % 7 === 0) &&
        ((r * 11 + c * 3 + b.s) % 10) / 10 < sky.night
      )
        emissive(() => {
          fill(wx, y, 7, 9, hex("#ffd27a"));
          fill(wx + 3, y, 1, 9, hex("#e0a850"));
        });
    }
    if (b.bal && r % 2 === 1) {
      fill(x + 3, y + 9, w - 7, 1, COL.ink);
      fill(x + 3, y + 13, w - 7, 1, COL.ink);
      for (let i = x + 4; i < x + w - 4; i += 2) fill(i, y + 10, 1, 3, COL.ink);
    }
  }
  const sy = base - 22;
  fill(x + 2, sy + 7, w - 6, 15, hex("#3a2a2a"));
  fill(x + 4, sy + 9, w - 10, 6, hex("#5a4a4a"));
  const [a1, a2] = b.awn;
  for (let i = 0; i < w - 4; i += 4) {
    fill(x + 1 + i, sy + 1, 2, 6, a1);
    fill(x + 3 + i, sy + 1, Math.min(2, w - 4 - i - 2), 6, a2);
  }
  if (b.shop[0]) {
    const p = painter();
    fill(x + 3, sy - 8, w - 8, 8, b.shop[1]);
    p.text(b.shop[0], x + (w - 2) / 2, sy - 6, COL.cream, { align: "center" });
  }
  if (isXmas()) {
    // Christmas: snow on the roof, lights draped along the shop front
    snowCap(x - 1, top - 4, w + 2);
    const ly = sy - (b.shop[0] ? 10 : 2);
    lightString(x + 1, ly, x + Math.round(w / 2), ly, 3, b.s);
    lightString(x + Math.round(w / 2), ly, x + w - 3, ly, 3, b.s + 3);
  }
}
