// Light with a shape and a source. pixelfx keeps light in a buffer of its own that is added over the finished
// picture, so a round p.glow() floats in the air and shines through whatever is drawn after it. Here: cones that
// start at a lamp and widen, pools on the ground, and a way for a sprite to cover the light behind it.
import { COL } from "../data/palettes.js";
import { sky } from "../game/state.js";

/** A cone of light from (x0, y0), r0 wide, to (x1, y1), r1 wide, in colour c: strength k at the source, k * far
 *  at the far end, soft at the sides. */
export function lightCone(p, x0, y0, x1, y1, r0, r1, c, k, far = 0.35) {
  if (k <= 0.01) return;
  const dx = x1 - x0,
    dy = y1 - y0,
    L2 = dx * dx + dy * dy || 1e-9,
    R = Math.max(r0, r1);
  const X0 = Math.floor(Math.min(x0, x1) - R),
    X1 = Math.ceil(Math.max(x0, x1) + R),
    Y0 = Math.floor(Math.min(y0, y1) - R),
    Y1 = Math.ceil(Math.max(y0, y1) + R);
  for (let y = Y0; y <= Y1; y++)
    for (let x = X0; x <= X1; x++) {
      const px = x + 0.5 - x0,
        py = y + 0.5 - y0,
        u = (px * dx + py * dy) / L2;
      // nothing behind the lamp, nothing past the end: the cone is cut straight there
      if (u < 0 || u > 1) continue;
      const ex = px - dx * u,
        ey = py - dy * u,
        d = Math.sqrt(ex * ex + ey * ey) / (r0 + (r1 - r0) * u);
      if (d >= 1) continue;
      const f = 1 - d;
      p.add(x, y, c, f * f * k * (1 + (far - 1) * u));
    }
}
/** A pool of light lying on the ground: an ellipse rx by ry round (x, y), strongest in the middle. */
export function lightPool(p, x, y, rx, ry, c, k) {
  if (k <= 0.01) return;
  for (let yy = Math.floor(y - ry); yy <= Math.ceil(y + ry); yy++)
    for (let xx = Math.floor(x - rx); xx <= Math.ceil(x + rx); xx++) {
      const ex = (xx + 0.5 - x) / rx,
        ey = (yy + 0.5 - y) / ry,
        d = ex * ex + ey * ey;
      if (d >= 1) continue;
      const f = 1 - Math.sqrt(d);
      p.add(xx, yy, c, f * f * k);
    }
}
/** A headlight at night: a small halo on the lamp at (lx, ly), a cone forward and down to the road (gy is the
 *  ground under the vehicle) and the pool it throws on the asphalt, len pixels ahead. */
export function headlight(p, lx, ly, gy, len = 44, k = 1) {
  k *= sky.night;
  if (k <= 0.15) return;
  // (the painter is shared: an effect drawn just before may have left its own light strength on it)
  p.lightK = p.fade = 1;
  p.glow(lx, ly, 5, COL.head, 0.55 * k);
  lightCone(p, lx, ly, lx + len * 0.7, gy - 1, 2, 9, COL.head, 0.36 * k, 0.25);
  lightPool(p, lx + len * 0.55, gy + 1, len * 0.5, 5.5, COL.head, 0.4 * k);
}
/** A street lamp's light: a halo on the lamp head at (x, y), a cone down to the pavement at gy and its pool. */
export function lampLight(p, x, y, gy) {
  const k = sky.night;
  p.lightK = p.fade = 1;
  p.glow(x, y, 9, COL.head, 0.6 * k);
  lightCone(p, x, y + 1, x, gy, 2, 17, COL.head, 0.3 * k, 0.5);
  lightPool(p, x, gy, 24, 6.5, COL.head, 0.4 * k);
}

let before = new Uint32Array(1);
/** Remembers the light as it is now, before a sprite is drawn (render/outline.js). */
export function rememberLight(f) {
  if (before.length !== f.light.length) before = new Uint32Array(f.light.length);
  before.set(f.light);
}
/** The light that was there before the sprite goes out of pixel i, which the sprite now covers; the light the
 *  sprite added itself (a coin's shine, a lit lamp) stays. */
export function coverLight(L, i) {
  const a = L[i],
    b = before[i];
  if (!b) return;
  if (a === b) {
    L[i] = 0;
    return;
  }
  const r = Math.max(0, (a & 255) - (b & 255)),
    g = Math.max(0, ((a >>> 8) & 255) - ((b >>> 8) & 255)),
    bl = Math.max(0, ((a >>> 16) & 255) - ((b >>> 16) & 255));
  L[i] = r | g | bl ? ((255 << 24) | (bl << 16) | (g << 8) | r) >>> 0 : 0;
}
