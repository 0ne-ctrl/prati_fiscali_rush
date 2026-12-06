import { clamp, lerp } from "./util.js";

export const cR = (c) => c & 255,
  cG = (c) => (c >>> 8) & 255,
  cB = (c) => (c >>> 16) & 255;
export const pack = (r, g, b) =>
  ((255 << 24) | (clamp(b | 0, 0, 255) << 16) | (clamp(g | 0, 0, 255) << 8) | clamp(r | 0, 0, 255)) >>> 0;
export const mixColor = (a, b, k) => pack(lerp(cR(a), cR(b), k), lerp(cG(a), cG(b), k), lerp(cB(a), cB(b), k));
