// Pixel art for the four cars (also used for the traffic), drawn side-on facing right with
// fill() rectangles. (cx, by) is the middle of the car at road level, a the wheel rotation.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { fill } from "../core/screen.js";
import { COL } from "../data/palettes.js";

export function wheel(p, wx, wy, r, a, hub) {
  p.circle(wx, wy, r, COL.tire);
  p.circle(wx, wy, r * 0.45, hub || COL.hub);
  fill(Math.round(wx + Math.cos(a) * r * 0.45), Math.round(wy + Math.sin(a) * r * 0.45), 1, 1, COL.tire);
}
export function drawRed(p, cx, by, a) {
  p.rect(cx - 23, by - 1, 46, 4, COL.shadow, 0.5);
  fill(cx - 20, by - 16, 40, 11, COL.car);
  fill(cx - 22, by - 14, 44, 8, COL.car);
  fill(cx - 20, by - 16, 40, 1, COL.carL);
  fill(cx - 22, by - 7, 44, 2, COL.carD);
  fill(cx - 13, by - 27, 24, 11, COL.car);
  fill(cx - 12, by - 28, 21, 1, COL.carL);
  fill(cx + 11, by - 25, 2, 9, COL.car);
  fill(cx + 13, by - 22, 2, 6, COL.car);
  fill(cx - 11, by - 25, 10, 8, COL.glass);
  fill(cx + 1, by - 25, 9, 8, COL.glass);
  fill(cx + 10, by - 23, 2, 6, COL.glass);
  fill(cx + 12, by - 20, 2, 3, COL.glass);
  fill(cx - 10, by - 24, 2, 1, COL.glassL);
  fill(cx - 9, by - 23, 1, 1, COL.glassL);
  fill(cx + 2, by - 24, 2, 1, COL.glassL);
  fill(cx + 3, by - 23, 1, 1, COL.glassL);
  fill(cx - 1, by - 15, 1, 9, COL.carD);
  fill(cx + 3, by - 13, 4, 1, COL.carD);
  fill(cx - 9, by - 13, 4, 1, COL.carD);
  fill(cx - 23, by - 9, 3, 3, COL.bumper);
  fill(cx + 20, by - 9, 3, 3, COL.bumper);
  fill(cx + 19, by - 13, 3, 3, COL.head);
  fill(cx - 22, by - 13, 2, 3, COL.tail);
  p.glow(cx + 23, by - 12, 7, COL.head, 0.25);
  for (const wx of [cx - 12, cx + 12]) {
    fill(wx - 6, by - 8, 12, 3, COL.carD);
    wheel(p, wx, by - 3, 4.5, a);
  }
}
// a black three-door 4x4: tall boxy cabin, roof rails, grey flared arches, spare wheel on the tailgate
export function drawJeep(p, cx, by, a) {
  const B = hex("#1c1d22"),
    BL = hex("#464a55"),
    BD = hex("#0b0b0e"),
    G = hex("#3e5560"),
    GL = hex("#9ab8c4"),
    S = hex("#a4a8b0"),
    PL = hex("#34343a");
  p.rect(cx - 27, by - 1, 54, 4, COL.shadow, 0.5);
  fill(cx - 22, by - 18, 44, 12, B);
  fill(cx - 23, by - 16, 46, 8, B);
  fill(cx - 22, by - 18, 44, 1, BL);
  fill(cx - 20, by - 31, 34, 13, B);
  fill(cx - 20, by - 32, 33, 1, BL);
  fill(cx - 18, by - 34, 29, 1, S);
  fill(cx - 17, by - 33, 1, 1, S);
  fill(cx - 4, by - 33, 1, 1, S);
  fill(cx + 9, by - 33, 1, 1, S);
  fill(cx + 14, by - 30, 2, 12, B);
  fill(cx + 16, by - 27, 2, 9, B);
  fill(cx - 17, by - 29, 11, 9, G);
  fill(cx - 2, by - 29, 13, 9, G);
  fill(cx + 11, by - 28, 3, 8, G);
  fill(cx + 14, by - 26, 2, 6, G);
  fill(cx - 16, by - 28, 3, 1, GL);
  fill(cx - 1, by - 28, 3, 1, GL);
  fill(cx, by - 27, 1, 1, GL);
  fill(cx - 4, by - 30, 1, 23, BD);
  fill(cx + 17, by - 17, 1, 10, BD);
  fill(cx + 1, by - 15, 4, 1, S);
  fill(cx + 12, by - 23, 3, 2, B);
  fill(cx - 22, by - 10, 44, 2, PL);
  fill(cx + 21, by - 12, 4, 6, PL);
  fill(cx - 25, by - 12, 4, 6, PL);
  fill(cx + 21, by - 17, 3, 3, COL.head);
  fill(cx + 21, by - 14, 2, 1, S);
  fill(cx - 23, by - 18, 2, 4, COL.tail);
  p.glow(cx + 25, by - 16, 8, COL.head, 0.25);
  // spare wheel on the tailgate, seen edge-on like the rest of the car: the tyre's tread, not its face
  fill(cx - 24, by - 23, 2, 4, S); // bracket
  fill(cx - 28, by - 27, 4, 12, BD);
  fill(cx - 27, by - 28, 2, 14, BD);
  fill(cx - 28, by - 25, 1, 8, PL); // light catching the tread
  for (let ty = by - 26; ty < by - 15; ty += 3) fill(cx - 27, ty, 3, 1, PL); // tread blocks
  for (const wx of [cx - 13, cx + 13]) {
    fill(wx - 8, by - 12, 16, 3, PL);
    fill(wx - 9, by - 10, 2, 3, PL);
    fill(wx + 7, by - 10, 2, 3, PL);
    wheel(p, wx, by - 4, 6, a, S);
  }
}
// a tiny yellow city car
export function drawMicro(p, cx, by, a) {
  const Y1 = hex("#f2c230"),
    Y2 = hex("#c8961a"),
    Y3 = hex("#ffe27a");
  p.rect(cx - 17, by - 1, 34, 4, COL.shadow, 0.5);
  fill(cx - 15, by - 15, 30, 10, Y1);
  fill(cx - 16, by - 13, 32, 7, Y1);
  fill(cx - 15, by - 15, 30, 1, Y3);
  fill(cx - 11, by - 28, 20, 13, Y1);
  fill(cx - 10, by - 29, 17, 1, Y3);
  fill(cx + 9, by - 25, 2, 10, Y1);
  fill(cx + 11, by - 21, 2, 6, Y1);
  fill(cx - 9, by - 26, 8, 8, COL.glass);
  fill(cx + 1, by - 26, 7, 8, COL.glass);
  fill(cx + 8, by - 24, 2, 6, COL.glass);
  fill(cx + 10, by - 20, 1, 3, COL.glass);
  fill(cx - 8, by - 25, 2, 1, COL.glassL);
  fill(cx + 2, by - 25, 2, 1, COL.glassL);
  fill(cx - 16, by - 7, 32, 1, Y2);
  fill(cx, by - 15, 1, 8, Y2);
  fill(cx + 3, by - 13, 3, 1, Y2);
  fill(cx + 14, by - 13, 2, 3, COL.head);
  fill(cx - 16, by - 13, 2, 3, COL.tail);
  p.glow(cx + 17, by - 12, 6, COL.head, 0.25);
  for (const wx of [cx - 9, cx + 9]) wheel(p, wx, by - 3, 4, a);
}
// a teal convertible: no roof, a driver in sunglasses
export function drawCabrio(p, cx, by, a) {
  const T1 = hex("#2aa0a0"),
    T2 = hex("#17686a"),
    T3 = hex("#7adcd2");
  p.rect(cx - 24, by - 1, 48, 4, COL.shadow, 0.5);
  fill(cx - 21, by - 15, 42, 10, T1);
  fill(cx - 23, by - 13, 46, 7, T1);
  fill(cx - 21, by - 15, 42, 1, T3);
  fill(cx - 23, by - 6, 46, 1, T2);
  fill(cx - 13, by - 16, 22, 2, hex("#3a1a12"));
  fill(cx - 9, by - 21, 4, 6, hex("#7a3020"));
  fill(cx - 4, by - 23, 6, 7, hex("#e0a878"));
  fill(cx - 4, by - 24, 7, 2, hex("#3a2418"));
  fill(cx - 1, by - 21, 4, 1, COL.ink);
  fill(cx + 8, by - 23, 1, 8, hex("#c8ccd2"));
  fill(cx + 9, by - 21, 1, 6, COL.glass);
  fill(cx + 10, by - 19, 1, 4, COL.glass);
  fill(cx + 1, by - 12, 4, 1, T2);
  fill(cx - 1, by - 14, 1, 8, T2);
  fill(cx + 20, by - 12, 3, 3, COL.head);
  fill(cx - 23, by - 12, 2, 3, COL.tail);
  p.glow(cx + 24, by - 11, 7, COL.head, 0.25);
  for (const wx of [cx - 13, cx + 13]) {
    fill(wx - 6, by - 8, 12, 3, T2);
    wheel(p, wx, by - 3, 4.5, a);
  }
}
