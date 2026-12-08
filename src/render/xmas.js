// The Christmas version's pixel art (switched on from the home screen, settings.xmas): snow falling, snow on the
// roofs, strings of coloured lights between the street lamps and along the shops, little decorated firs on the
// pavement, the big tree in Piazza Venezia, the pandoro that replaces the maritozzo, reindeer antlers on the cars
// and a Santa hat on the riders' helmets. Lights glow at night (emissive) and twinkle by day.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { W, emissive, fill, painter, view } from "../core/screen.js";
import { COL } from "../data/palettes.js";
import { settings } from "../data/settings.js";
import { game, sky } from "../game/state.js";

/** True while the Christmas version is switched on. */
export const isXmas = () => settings.xmas;

const XC = Object.fromEntries(
  Object.entries({
    snow: "#f6f8ff",
    snowS: "#c8d4e8",
    fir: "#1f5a32",
    firL: "#2f7a42",
    firD: "#163f24",
    trunk: "#5a3a22",
    star: "#ffe066",
    starL: "#fff8c0",
    hat: "#d8202a",
    hatD: "#9a1420",
    antler: "#8a5a32",
    antlerL: "#b07a48",
    nose: "#ff2a2a",
    wire: "#2a2420",
    pan: "#e0a040",
    panD: "#b87424",
    panL: "#f4c870",
    ribbon: "#c8202a",
  }).map(([k, v]) => [k, hex(v)]),
);
const BULBS = ["#ff3a3a", "#ffd23a", "#3ae06a", "#4aa8ff", "#ff8ad8", "#fff4d0"].map(hex);

// one bulb: a 1x1 dot by day (some off, in turn), a bright 2x2 that lights the dark at night
function bulb(x, y, i) {
  const on = (Math.floor(game.time * 2.5) + i) % 4 !== 0,
    c = BULBS[i % BULBS.length];
  if (sky.night > 0.3) {
    if (on) emissive(() => fill(x, y, 2, 2, c));
    else fill(x, y, 1, 1, c);
  } else if (on) fill(x, y, 2, 2, c);
  else fill(x, y, 1, 1, XC.wire);
}

/** A string of lights hanging from (x0, y0) to (x1, y1), sagging `sag` pixels in the middle; one bulb every
 *  `step` pixels, colours offset by `seed`. */
export function lightString(x0, y0, x1, y1, sag, seed = 0, step = 6) {
  const len = x1 - x0;
  if (len <= 0 || x1 < -4 || x0 > W + 4) return;
  for (let i = 0, x = x0; x <= x1; x++, i++) {
    const k = (x - x0) / len,
      y = Math.round(y0 + (y1 - y0) * k + sag * 4 * k * (1 - k));
    if (x >= 0 && x < W) fill(x, y, 1, 1, XC.wire);
    if (i % step === 2) bulb(x, y + 1, (i / step + seed) | 0);
  }
}

// ---- snow ----------------------------------------------------------------------------------------------------

/** Snow falling over the whole picture: a few flakes always, a blizzard when the weather would rain. */
export function drawSnow() {
  const n = Math.round(26 + 120 * sky.rain),
    H = view.H;
  for (let i = 0; i < n; i++) {
    const sx = ((i * 7919) % 997) / 997,
      sy = ((i * 6271) % 991) / 991,
      near = i % 5 === 0,
      speed = near ? 46 : 26 + (i % 3) * 7;
    const y = ((sy * H + game.time * speed) % (H + 10)) - 5,
      x =
        ((((sx * (W + 20) - game.time * (near ? 34 : 18) + Math.sin(game.time * 1.3 + i) * 3) % (W + 20)) + W + 20) %
          (W + 20)) -
        10;
    if (near) fill(x, y, 2, 2, XC.snow);
    else fill(x, y, 1, 1, i % 2 ? XC.snow : XC.snowS);
  }
}

/** A cap of snow along a roof or a ledge. */
export function snowCap(x, y, w) {
  fill(x, y - 1, w, 2, XC.snow);
  for (let i = 3; i < w - 2; i += 7) fill(x + i, y + 1, 2, 1, XC.snow);
  fill(x, y + 1, w, 1, XC.snowS);
  fill(x, y - 1, w, 1, XC.snow);
}

// ---- the street ----------------------------------------------------------------------------------------------

/** Lights strung between two neighbouring street lamps (their tops at x0 and x1, height y); seed picks the colours. */
export function lampLights(x0, x1, y, seed) {
  lightString(x0 + 9, y, x1 + 1, y, Math.min(12, (x1 - x0) / 8), seed & 7);
}

/** A red bow tied round a street lamp, just under the lamp head. */
export function lampBow(x, y) {
  fill(x - 2, y, 6, 2, XC.hat);
  fill(x - 1, y + 2, 1, 3, XC.hatD);
  fill(x + 2, y + 2, 1, 3, XC.hatD);
  fill(x, y, 2, 2, XC.hatD);
}

/** A little fir in a pot outside a shop, with lights and a star (it stands in for the pavement bush). */
export function drawPavementFir(x, by, s) {
  fill(x - 4, by - 5, 9, 5, XC.ribbon);
  fill(x - 4, by - 5, 9, 1, hex("#e84a4a"));
  for (let r = 0; r < 18; r++) {
    const hw = 1 + Math.floor((r % 6) * 0.9 + r / 4);
    fill(x - hw, by - 23 + r, hw * 2 + 1, 1, r % 6 === 5 ? XC.firD : r % 6 < 2 ? XC.firL : XC.fir);
  }
  for (let i = 0; i < 6; i++) bulb(x - 4 + ((i * 5 + s) % 9), by - 20 + i * 3, i + s);
  star(x, by - 25, false);
}
function star(x, y, big) {
  const c = XC.star;
  fill(x - 1, y - 1, 3, 3, c);
  fill(x, y - 2, 1, 5, c);
  fill(x - 2, y, 5, 1, c);
  if (big) {
    fill(x, y - 4, 1, 9, c);
    fill(x - 4, y, 9, 1, c);
    fill(x - 2, y - 2, 5, 5, c);
    fill(x, y, 1, 1, XC.starL);
  }
}

/** The big Christmas tree in Piazza Venezia, in front of the Vittoriano: base at (cx, base), `h` pixels tall. */
export function drawBigTree(cx, base, h) {
  const p = painter(),
    top = base - h,
    tiers = 6,
    th = (h - 14) / tiers;
  // the fence round its foot
  fill(cx - 16, base - 6, 33, 6, XC.ribbon);
  fill(cx - 16, base - 6, 33, 1, hex("#e84a4a"));
  for (let i = 0; i < 33; i += 4) fill(cx - 16 + i, base - 5, 1, 5, hex("#f4f0e4"));
  fill(cx - 2, base - 14, 5, 8, XC.trunk);
  // tiers of branches, each wider than the one above, drooping at the tips
  for (let t = 0; t < tiers; t++) {
    const y0 = Math.round(top + 8 + t * th),
      y1 = Math.round(y0 + th + 4),
      w0 = 2 + t * 2.4,
      w1 = 7 + t * 3.1;
    for (let y = y0; y < y1; y++) {
      const k = (y - y0) / (y1 - y0),
        hw = Math.round(w0 + (w1 - w0) * k);
      fill(cx - hw, y, hw * 2 + 1, 1, y === y1 - 1 ? XC.firD : k < 0.3 ? XC.firL : XC.fir);
      fill(cx + hw - 1, y, 2, 1, XC.firD);
    }
  }
  // garlands of lights spiralling down, and baubles
  for (let t = 0; t < tiers; t++) {
    const y = Math.round(top + 8 + t * th + th * 0.7),
      hw = Math.round(4 + t * 2.8);
    lightString(cx - hw, y - 2, cx + hw, y + 2, 2, t * 2, 4);
  }
  for (let i = 0; i < 9; i++) {
    const t = 1 + (i % 5),
      y = Math.round(top + 10 + t * th),
      x = cx + ((((i * 37) % 11) - 5) * (t * 2.2 + 3)) / 5;
    fill(x, y, 2, 2, i % 2 ? XC.ribbon : hex("#e8c040"));
  }
  // the star on top, glowing after dark
  if (sky.night > 0.3) {
    emissive(() => star(cx, top + 4, true));
    p.glow(cx, top + 4, 14, XC.star, 0.35 * sky.night);
  } else star(cx, top + 4, true);
}

// ---- the pandoro and the player -------------------------------------------------------------------------------

/** A pandoro on the road (it takes the maritozzo's place): a tall golden star-shaped cake dusted with sugar. */
export function drawPandoro(p, x, y) {
  p.glow(x, y - 1, 12, hex("#fff0b0"), 0.35 + 0.1 * Math.sin(game.time * 5));
  // the cake, wider at the bottom, the eight points of its star showing as light and shaded ridges
  for (let r = 0; r < 11; r++) {
    const hw = 3 + Math.round(r * 0.42),
      yy = y - 7 + r;
    fill(x - hw, yy, hw * 2 + 1, 1, XC.pan);
    fill(x - hw, yy, 1, 1, XC.panD);
    fill(x + hw, yy, 1, 1, XC.panD);
    const k = Math.max(1, Math.round(hw / 2));
    fill(x - k, yy, 1, 1, XC.panD);
    fill(x + k + 1, yy, 1, 1, XC.panD);
    fill(x - k - 1, yy, 1, 1, XC.panL);
    fill(x + k, yy, 1, 1, XC.panL);
  }
  fill(x - 7, y + 4, 15, 1, XC.panD);
  // a thick cap of icing sugar, running down the ridges
  fill(x - 3, y - 9, 7, 3, COL.white);
  fill(x - 2, y - 10, 5, 1, COL.white);
  fill(x - 4, y - 7, 9, 1, COL.white);
  for (const [dx, n] of [
    [-4, 3],
    [-1, 2],
    [2, 4],
    [4, 2],
  ])
    fill(x + dx, y - 6, 1, n, COL.white);
}

/** Reindeer antlers on a car's roof and a red nose on its front (`h` = the car's height, `hw` its half width). */
export function drawAntlers(cx, by, h, hw) {
  const roof = by - h + 1;
  // the far antler a shade lighter, the near one in front of it; each a curved beam with three tines
  for (const [ax, c, d] of [
    [cx + 3, XC.antlerL, XC.antler],
    [cx - 7, XC.antler, hex("#5a3a1e")],
  ]) {
    fill(ax, roof - 6, 2, 6, c);
    fill(ax - 1, roof - 10, 2, 4, c);
    fill(ax - 2, roof - 13, 2, 3, c);
    fill(ax + 2, roof - 7, 3, 2, c);
    fill(ax + 4, roof - 10, 2, 3, c);
    fill(ax + 1, roof - 11, 2, 2, c);
    fill(ax + 1, roof - 5, 1, 5, d);
    fill(ax - 4, roof - 9, 3, 2, c);
    fill(ax - 5, roof - 11, 2, 2, c);
  }
  fill(cx + hw, by - 14, 4, 4, XC.nose);
  fill(cx + hw + 1, by - 14, 2, 1, hex("#ffb0a0"));
}

/** A Santa hat over a rider's helmet (head centre ex, ey; the bike faces right, so the tip falls behind). */
export function drawSantaHat(ex, ey) {
  for (let dy = -5; dy <= -2; dy++)
    for (let dx = -4; dx <= 4; dx++) if (dx * dx + (dy + 1) * (dy + 1) <= 18) fill(ex + dx, ey + dy, 1, 1, XC.hat);
  fill(ex - 5, ey - 5, 2, 2, XC.hat);
  fill(ex - 7, ey - 4, 2, 2, XC.hatD);
  fill(ex - 9, ey - 3, 2, 2, COL.white);
  fill(ex - 4, ey - 2, 9, 2, COL.white);
}
