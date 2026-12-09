// Time of day. It runs with the distance driven (day, sunset, night, dawn) and tints the whole
// frame; pixels drawn as "emissive" (lit windows, lamps, traffic lights) keep their colour at night.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { cB, cG, cR, pack } from "../core/color.js";
import { view } from "../core/screen.js";
import { lerp } from "../core/util.js";
import { game, run, sky } from "../game/state.js";
import { darePhase } from "../game/dares.js";

// time of day runs with the distance: day, sunset, night, dawn. [position, night, sunset]
export const DAY_LENGTH = 2600,
  DAY_KEYS = [
    [0, 0, 0],
    [0.32, 0, 0],
    [0.42, 0, 1],
    [0.5, 1, 0.3],
    [0.56, 1, 0],
    [0.86, 1, 0],
    [0.93, 0.35, 0.7],
    [1, 0, 0],
  ];
export const SKY_SET = ["#3c3a78", "#5a4688", "#80508a", "#b05e80", "#d8706e", "#ec8a5a", "#f8a85a", "#ffc878"].map(
  hex,
);
export const SKY_NIGHT = ["#070a1c", "#0a0e24", "#0e142e", "#121a38", "#182242", "#1e2a4c", "#263456", "#30405e"].map(
  hex,
);
export const SKY_RAIN = ["#5a6270", "#626a78", "#6a727e", "#727a84", "#7a828a", "#828890", "#8a9096", "#92989c"].map(
  hex,
);
const TINT_SET = [1.04, 0.84, 0.74],
  TINT_NIGHT = [0.34, 0.4, 0.66],
  TINT_RAIN = [0.8, 0.82, 0.88];
export function updateDaylight() {
  // (the "always night" dare, game/dares.js, keeps it at deep night)
  const ph = game.screen === "title" ? 0.1 : darePhase((sky.dayStart + run.meters / DAY_LENGTH) % 1);
  let i = 0;
  while (DAY_KEYS[i + 1][0] < ph) i++;
  const a = DAY_KEYS[i],
    b = DAY_KEYS[i + 1],
    k = (ph - a[0]) / (b[0] - a[0]);
  sky.night = lerp(a[1], b[1], k);
  sky.sunset = lerp(a[2], b[2], k);
  // every frame: filled in place, nothing allocated
  for (let j = 0; j < 3; j++) {
    let v = lerp(1, TINT_SET[j], sky.sunset);
    v = lerp(v, TINT_NIGHT[j], sky.night);
    sky.tint[j] = lerp(v, v * TINT_RAIN[j], sky.rain);
  }
}
export function tintPx(c) {
  return pack(cR(c) * sky.tint[0], cG(c) * sky.tint[1], cB(c) * sky.tint[2]);
}
export function tintFrame() {
  if (sky.tint[0] > 0.995 && sky.tint[1] > 0.995 && sky.tint[2] > 0.995) return;
  const Cc = view.frame.color,
    E = view.emissive,
    n = Cc.length;
  // each channel through a 256-entry table made once a frame, instead of three multiplications a pixel
  for (let v = 0; v < 256; v++) {
    LUT_R[v] = Math.min(255, v * sky.tint[0]);
    LUT_G[v] = Math.min(255, v * sky.tint[1]);
    LUT_B[v] = Math.min(255, v * sky.tint[2]);
  }
  for (let i = 0; i < n; i++) {
    const c = Cc[i];
    if (!c || (E[i] && E[i] === c)) continue;
    Cc[i] = (c & 0xff000000) | (LUT_B[(c >>> 16) & 255] << 16) | (LUT_G[(c >>> 8) & 255] << 8) | LUT_R[c & 255];
  }
}
const LUT_R = new Uint8Array(256),
  LUT_G = new Uint8Array(256),
  LUT_B = new Uint8Array(256);
