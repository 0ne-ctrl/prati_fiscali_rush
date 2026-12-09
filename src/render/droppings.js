// Droppings in the air, the shadows that show where they will land, and the big splat that
// slides down the screen after a hit.
import { painter } from "../core/screen.js";
import { clamp } from "../core/util.js";
import { COL } from "../data/palettes.js";
import { gravity } from "../entities/droppings.js";
import { run, world } from "../game/state.js";
import { dareOn } from "../game/dares.js";

export function drawMarkers() {
  if (dareOn("shadows")) return; // the "no shadows" dare (game/dares.js)
  const p = painter(),
    g = gravity();
  for (const q of world.droppings) {
    const d = q.gy - q.y;
    if (d < 0) continue;
    const tl = (-q.vy + Math.sqrt(q.vy * q.vy + 2 * g * d)) / g,
      lx = q.x + q.vx * tl,
      k = clamp(1 - tl / 1.4, 0, 1);
    const w = 4 + k * (q.big ? 16 : 11);
    p.rect(lx - w / 2, q.gy - 1, w, 3, COL.shadow, 0.45 + k * 0.5);
  }
}
const POOP = ["...k...", "..kwk..", ".kwwwk.", "kwwwwwk", "kwwgwwk", "kwwwwgk", ".kwwwk.", "..kkk.."];
const POOP_PAL = { k: "#2a2218", w: "#fbfbf2", g: "#8a9a5a" };
// starlings that have been at the olives leave purple droppings
const POOP_PAL_STAR = { k: "#2a1828", w: "#e6dcec", g: "#7a3a7a" };
export function drawPoops() {
  for (const q of world.droppings) {
    const x = Math.round(q.x),
      y = Math.round(q.y);
    const k = q.big ? 3 : 2,
      p = painter();
    p.rect(x - 1, y - 7 * k - 8, 1, 6, COL.white, 0.35);
    p.rect(x + 1, y - 7 * k - 5, 1, 4, COL.white, 0.25);
    p.glow(x, y - 3 * k, 6 * k, COL.white, 0.18);
    p.sprite(POOP, q.star ? POOP_PAL_STAR : POOP_PAL, x - 3 * k, y - 7 * k, { scale: k });
  }
}
export function drawSplatFx() {
  if (!run.splatFx) return;
  const p = painter(),
    s = run.splatFx,
    a = clamp(s.a * 1.2, 0, 1);
  for (const b of s.blobs) {
    p.circle(s.x + b.dx, s.y + b.dy, b.r, COL.poo, a);
    p.rect(s.x + b.dx - 1, s.y + b.dy, 3, Math.min(b.d, s.age * 50), COL.poo, a);
  }
  p.circle(s.x, s.y, 6, COL.pooD, a * 0.6);
}
