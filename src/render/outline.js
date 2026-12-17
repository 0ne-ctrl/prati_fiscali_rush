// A one-pixel dark outline around the sprites that matter in a run (the player's vehicle, traffic, birds,
// droppings, pickups, passengers, bosses), so they stand out from the street on a small screen, at night and
// in the rain. Background, buildings, trees and road are left without it on purpose: if everything had a
// contour nothing would stand out.
//
// outlined(draw) runs draw() while noting every frame pixel it paints opaque, through fill() (core/screen.js)
// and through the pixelfx painter of the current frame; then it paints the outline on the pixels just around
// that silhouette. Translucent paint (shadows, glows, smoke) is not part of the silhouette, so it gets no edge.
// The same silhouette hides the light that was already there (a coin's halo, a lamp's cone behind a bus).
import { hex, painterFor } from "../../third_party/pixelfx/src/core/index.js";
import { view } from "../core/screen.js";
import { coverLight, rememberLight } from "./lights.js";

// the outline's colour; the debug menu switches between them to compare (black is the game's)
export const OUTLINE_STYLES = [
  { id: "black", c: hex("#000000") },
  { id: "dark", c: hex("#33262b") }, // a softer very dark warm brown

  { id: "off", c: 0 },
];
export const outlineStyle = { i: 0 };

let buf = new Uint8Array(1);

export function outlined(draw) {
  const c = OUTLINE_STYLES[outlineStyle.i].c;
  // nested calls belong to the outer silhouette
  if (view.mask) return draw();
  const f = view.frame,
    FW = f.w,
    FH = f.h;
  if (buf.length < FW * FH) buf = new Uint8Array(FW * FH);
  const M = buf,
    box = { x0: FW, y0: FH, x1: 0, y1: 0 };
  view.mask = M;
  view.maskBox = box;
  // the sprite also covers the light behind it (render/lights.js)
  rememberLight(f);
  // the painter is one object per frame, shared by every caller: shadow its put() for the length of draw()
  const p = painterFor(f),
    put = p.put;
  p.put = function (sx, sy, col, a = 1) {
    put.call(this, sx, sy, col, a);
    if (!col || a * this.fade < 1) return;
    const x = sx - this.ox,
      y = sy - this.oy;
    if (x >= 0 && y >= 0 && x < this.w && y < this.h && this.C === f.color) {
      M[y * FW + x] = 1;
      if (x < box.x0) box.x0 = x;
      if (y < box.y0) box.y0 = y;
      if (x >= box.x1) box.x1 = x + 1;
      if (y >= box.y1) box.y1 = y + 1;
    }
  };
  try {
    return draw();
  } finally {
    delete p.put;
    view.mask = null;
    view.maskBox = null;
    if (box.x1 > box.x0) edge(f, M, FW, FH, box, c);
  }
}

// paint c on every pixel outside the silhouette that touches it side-on (no outline when c is 0), put out the
// light the sprite covers, then clear the silhouette
function edge(f, M, FW, FH, b, c) {
  const C = f.color,
    L = f.light,
    x0 = Math.max(0, b.x0 - 1),
    x1 = Math.min(FW, b.x1 + 1),
    y0 = Math.max(0, b.y0 - 1),
    y1 = Math.min(FH, b.y1 + 1);
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const i = y * FW + x;
      if (M[i]) continue;
      if (
        (x > 0 && M[i - 1] === 1) ||
        (x < FW - 1 && M[i + 1] === 1) ||
        (y > 0 && M[i - FW] === 1) ||
        (y < FH - 1 && M[i + FW] === 1)
      )
        M[i] = 2;
    }
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const i = y * FW + x;
      if (!M[i]) continue;
      if (M[i] === 2) {
        if (c) {
          C[i] = c;
          coverLight(L, i);
        }
      } else coverLight(L, i);
      M[i] = 0;
    }
}
