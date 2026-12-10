// Colours in the frame are 32-bit integers, 0xAABBGGRR (what pixelfx's hex() returns). These helpers take them
// apart and put them back together for the day/night tint and the monuments' floodlights.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { clamp, lerp } from "./util.js";

export const cR = (c) => c & 255;
export const cG = (c) => (c >>> 8) & 255;
export const cB = (c) => (c >>> 16) & 255;

/** An opaque colour from red, green and blue (0-255, clamped). */
export const pack = (r, g, b) =>
  ((255 << 24) | (clamp(b | 0, 0, 255) << 16) | (clamp(g | 0, 0, 255) << 8) | clamp(r | 0, 0, 255)) >>> 0;

/** A blend of two colours: a at k = 0, b at k = 1. */
export const mixColor = (a, b, k) => pack(lerp(cR(a), cR(b), k), lerp(cG(a), cG(b), k), lerp(cB(a), cB(b), k));

/** A table of colours written as "#rrggbb" strings, as frame colours under the same names. */
export const hexColours = (table) => Object.fromEntries(Object.entries(table).map(([name, v]) => [name, hex(v)]));
