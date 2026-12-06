// Pixel art for the two-wheelers and their rider in full gear.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { fill, view } from "../core/screen.js";
import { COL } from "../data/palettes.js";
import { wheel } from "./cars.js";
import { drawHelmetExtras, playerHelmet } from "../workshop/look.js";
import { STOCK_HELMET } from "../workshop/catalogue.js";

// two-wheelers: a rider in full gear, drawn with the painter's beams; the player's bikes face right
// each bike's stock helmet colours (workshop/catalogue.js), ready for rider()
const stockHelmet = (id) => {
  const d = STOCK_HELMET[id];
  return { hm: hex(d.hm), hmD: hex(d.hmD), hmT: hex(d.hmT) };
};
// the player's helmet comes from the workshop; the paint swap is off while the rider is drawn
export function rider(p, o) {
  const m = view.paintMap;
  view.paintMap = null;
  o = playerHelmet(o);
  riderBase(p, o);
  drawHelmetExtras(p, o);
  view.paintMap = m;
}
function riderBase(p, o) {
  const [hx, hy] = o.hip,
    [kx, ky] = o.knee,
    [fx, fy] = o.foot,
    [sx, sy] = o.sh,
    [bx, by] = o.hand,
    [ex, ey] = o.head;
  p.poly(
    [
      [hx - 3, hy],
      [hx + 3, hy],
      [sx + 3, sy],
      [sx - 3, sy],
    ],
    o.jk,
  );
  p.beam(hx - 3, hy - 1, sx - 3, sy + 1, 1, o.jkD);
  fill(ex - 1, ey + 3, 3, sy - ey - 2, o.jkD);
  p.beam(hx, hy, kx, ky, 3, o.pt);
  p.beam(kx, ky, fx, fy - 1, 2.6, o.pt);
  fill(fx - 1, fy - 2, 4, 2, COL.ink);
  if (o.stripe) p.beam(hx + 1, hy - 4, sx + 1, sy + 3, 1, o.stripe);
  p.beam(sx + 1, sy + 1, bx, by, 2, o.jkD);
  fill(bx - 1, by - 1, 2, 2, COL.ink);
  p.circle(ex, ey, 4.2, o.hm);
  // two-tone shells (the stock helmets): the crown above the visor in a second colour
  if (o.hmT)
    for (let dy = -4; dy <= -2; dy++)
      for (let dx = -4; dx <= 4; dx++) if (dx * dx + dy * dy <= 17) fill(ex + dx, ey + dy, 1, 1, o.hmT);
  if (o.hmD) fill(ex - 4, ey, 2, 3, o.hmD);
  fill(ex, ey - 1, 5, o.full ? 2 : 3, o.visor);
  fill(ex + 3, ey - 1, 1, 1, COL.glassL);
  if (o.full) fill(ex + 1, ey + 1, 3, 2, o.hm);
  if (o.peak) {
    fill(ex - 2, ey - 5, 7, 1, o.peak);
    fill(ex + 4, ey - 4, 2, 1, o.peak);
  }
}
// spoked wheel with a chunky tyre
function spokeWheel(p, wx, wy, r, a, rim, knobs) {
  p.circle(wx, wy, r, COL.tire);
  p.circle(wx, wy, r - 1.5, rim);
  p.circle(wx, wy, r - 2.2, hex("#2e2c34"));
  for (let k = 0; k < 3; k++) {
    const q = a + (k * Math.PI) / 3,
      l = r - 2.4;
    p.line(wx - Math.cos(q) * l, wy - Math.sin(q) * l, wx + Math.cos(q) * l, wy + Math.sin(q) * l, hex("#7a7e86"));
  }
  p.circle(wx, wy, 1.2, COL.hub);
  if (knobs)
    for (let k = 0; k < 10; k++) {
      const q = a * 0.6 + (k * Math.PI) / 5;
      fill(Math.round(wx + Math.cos(q) * (r + 0.4)), Math.round(wy + Math.sin(q) * (r + 0.4)), 1, 1, COL.tire);
    }
}
// a mint high-wheel scooter, the Roman classic
export function drawScoot(p, cx, by, a) {
  const M1 = hex("#8fd6bc"),
    M2 = hex("#4f9a80"),
    M3 = hex("#d2f4e6"),
    GR = hex("#4a4d54"),
    BK = hex("#1e1e24");
  p.rect(cx - 20, by - 1, 40, 3, COL.shadow, 0.5);
  spokeWheel(p, cx - 12, by - 5, 5, a, COL.hub, false);
  spokeWheel(p, cx + 13, by - 5, 5, a, COL.hub, false);
  fill(cx - 15, by - 11, 12, 4, GR);
  fill(cx - 14, by - 8, 6, 1, hex("#2c2e34"));
  fill(cx - 18, by - 16, 15, 5, M1);
  fill(cx - 17, by - 17, 13, 1, M1);
  fill(cx - 18, by - 12, 15, 1, M2);
  fill(cx - 16, by - 15, 9, 1, M3);
  fill(cx - 20, by - 15, 2, 2, COL.tail);
  fill(cx - 21, by - 19, 5, 1, GR);
  fill(cx - 17, by - 20, 14, 3, BK);
  fill(cx - 16, by - 21, 11, 1, BK);
  fill(cx - 4, by - 10, 12, 3, M1);
  fill(cx - 4, by - 7, 12, 1, M2);
  fill(cx + 7, by - 22, 4, 15, M1);
  fill(cx + 10, by - 21, 3, 10, M1);
  fill(cx + 7, by - 22, 1, 15, M3);
  fill(cx + 12, by - 15, 1, 4, M2);
  p.beam(cx + 11, by - 13, cx + 13, by - 5, 1.6, COL.hub);
  fill(cx + 9, by - 12, 9, 2, M1);
  fill(cx + 9, by - 10, 9, 1, M2);
  fill(cx + 8, by - 27, 3, 6, M2);
  fill(cx + 6, by - 28, 9, 3, M1);
  fill(cx + 6, by - 28, 9, 1, M3);
  fill(cx + 14, by - 27, 2, 2, COL.head);
  p.glow(cx + 16, by - 26, 6, COL.head, 0.25);
  fill(cx + 8, by - 32, 1, 4, COL.pole);
  fill(cx + 7, by - 33, 3, 1, COL.pole);
  rider(p, {
    hip: [cx - 9, by - 20],
    knee: [cx - 1, by - 21],
    foot: [cx + 2, by - 9],
    sh: [cx - 7, by - 31],
    hand: [cx + 8, by - 28],
    head: [cx - 6, by - 35],
    jk: hex("#3a5a8a"),
    jkD: hex("#263e62"),
    pt: hex("#2a2a34"),
    ...stockHelmet("scoot"),
    visor: hex("#2a3a4a"),
    full: false,
  });
}
// a dark blue maxi-scooter with a tall screen and a top box
export function drawMaxi(p, cx, by, a) {
  const B1 = hex("#3a4c72"),
    B2 = hex("#222e48"),
    B3 = hex("#7088b4"),
    BK = hex("#1a1a20"),
    BK2 = hex("#2e2e36"),
    GR = hex("#4a4d54");
  p.rect(cx - 22, by - 1, 44, 3, COL.shadow, 0.5);
  wheel(p, cx - 14, by - 5, 5, a, hex("#c8ccd2"));
  wheel(p, cx + 14, by - 5, 5, a, hex("#c8ccd2"));
  fill(cx - 16, by - 10, 13, 4, GR);
  fill(cx - 20, by - 16, 17, 6, B1);
  fill(cx - 19, by - 17, 15, 1, B3);
  fill(cx - 12, by - 11, 13, 3, B2);
  fill(cx - 18, by - 12, 14, 1, B2);
  fill(cx - 21, by - 15, 2, 2, COL.tail);
  fill(cx - 2, by - 11, 10, 3, B1);
  fill(cx - 2, by - 8, 10, 1, B2);
  p.poly(
    [
      [cx + 6, by - 23],
      [cx + 11, by - 21],
      [cx + 19, by - 12],
      [cx + 18, by - 9],
      [cx + 7, by - 9],
    ],
    B1,
  );
  fill(cx + 7, by - 22, 1, 13, B3);
  fill(cx + 10, by - 12, 8, 1, B3);
  fill(cx + 15, by - 15, 3, 2, COL.head);
  p.glow(cx + 19, by - 14, 7, COL.head, 0.25);
  fill(cx + 11, by - 9, 7, 2, B2);
  p.poly(
    [
      [cx + 7, by - 23],
      [cx + 11, by - 23],
      [cx + 7, by - 32],
      [cx + 5, by - 32],
    ],
    COL.glass,
    0.6,
  );
  p.line(cx + 11, by - 23, cx + 7, by - 32, COL.glassL, 0.8);
  fill(cx - 18, by - 20, 15, 3, BK);
  fill(cx - 15, by - 22, 4, 2, BK);
  fill(cx - 23, by - 26, 8, 7, BK2);
  fill(cx - 23, by - 27, 7, 1, hex("#44444e"));
  fill(cx - 23, by - 22, 1, 2, COL.tail);
  fill(cx - 20, by - 24, 3, 1, hex("#5a5a64"));
  fill(cx + 3, by - 26, 5, 2, BK2);
  rider(p, {
    hip: [cx - 8, by - 20],
    knee: [cx, by - 20],
    foot: [cx + 4, by - 10],
    sh: [cx - 7, by - 31],
    hand: [cx + 6, by - 26],
    head: [cx - 6, by - 35],
    jk: hex("#2c2c34"),
    jkD: hex("#18181e"),
    pt: hex("#3a4250"),
    ...stockHelmet("maxi"),
    visor: hex("#1a2430"),
    full: true,
    stripe: hex("#e0b020"),
  });
}
// a tall adventure bike in red, white and black, "V85" on the tank (a resemblance, no maker's badge)
export function drawGuzzi(p, cx, by, a) {
  const RD = hex("#d6282a"),
    RK = hex("#8e1416"),
    WH = hex("#f4f4f0"),
    WG = hex("#c4c6c8"),
    BK = hex("#1a1a1e"),
    BK2 = hex("#303036"),
    SV = hex("#b4b8be"),
    SVL = hex("#e4e8ec");
  p.rect(cx - 23, by - 1, 46, 4, COL.shadow, 0.5);
  spokeWheel(p, cx - 15, by - 6, 6, a, SV, true);
  spokeWheel(p, cx + 16, by - 6, 6.4, a, SV, true);
  p.beam(cx - 4, by - 9, cx - 15, by - 6, 2.2, BK);
  // silver rear subframe and rack, red tail, tail light
  p.beam(cx - 6, by - 12, cx - 19, by - 19, 1.4, SV);
  fill(cx - 23, by - 21, 11, 1, SV);
  fill(cx - 23, by - 20, 1, 2, SV);
  fill(cx - 21, by - 19, 3, 2, COL.tail);
  // exhaust
  p.beam(cx - 4, by - 7, cx - 10, by - 12, 1.6, SV);
  fill(cx - 22, by - 16, 12, 4, SV);
  fill(cx - 22, by - 16, 12, 1, SVL);
  fill(cx - 23, by - 15, 1, 2, BK);
  fill(cx - 17, by - 16, 1, 4, BK);
  fill(cx - 14, by - 16, 1, 4, BK);
  // engine: black finned cylinder, silver sump guard, header pipe, red frame tubes
  fill(cx - 5, by - 14, 13, 9, BK2);
  fill(cx + 1, by - 14, 6, 6, hex("#3e3e46"));
  for (let i = 0; i < 3; i++) fill(cx + 1, by - 13 + i * 2, 6, 1, BK);
  p.beam(cx + 8, by - 13, cx + 8, by - 6, 1.6, SV);
  fill(cx - 1, by - 6, 10, 2, SV);
  fill(cx, by - 4, 7, 1, WG);
  p.beam(cx + 11, by - 19, cx + 7, by - 9, 1.4, RD);
  p.beam(cx - 3, by - 14, cx - 5, by - 8, 1.4, RD);
  fill(cx - 6, by - 11, 3, 4, SV);
  // red side panel and seat
  fill(cx - 12, by - 16, 12, 3, RD);
  fill(cx - 12, by - 13, 9, 1, RK);
  fill(cx - 9, by - 15, 3, 1, BK);
  fill(cx - 20, by - 20, 9, 2, BK);
  fill(cx - 11, by - 19, 9, 2, BK);
  fill(cx - 3, by - 21, 2, 2, BK);
  // tank: black top, red band, white with V85
  fill(cx - 2, by - 23, 14, 1, BK);
  fill(cx - 2, by - 22, 14, 2, RD);
  fill(cx - 1, by - 21, 3, 1, BK);
  fill(cx - 2, by - 20, 14, 6, WH);
  fill(cx - 2, by - 14, 14, 1, WG);
  p.text("V85", cx + 1, by - 20, BK);
  // fork, beak mudguard, headlight, screen, bars and mirror
  p.beam(cx + 12, by - 20, cx + 16, by - 6, 2, SV);
  fill(cx + 11, by - 21, 3, 2, BK2);
  p.poly(
    [
      [cx + 12, by - 19],
      [cx + 21, by - 17],
      [cx + 21, by - 15],
      [cx + 12, by - 15],
    ],
    RD,
  );
  fill(cx + 13, by - 15, 8, 1, WH);
  fill(cx + 20, by - 17, 2, 2, BK);
  fill(cx + 12, by - 23, 3, 4, BK2);
  fill(cx + 14, by - 22, 1, 2, COL.head);
  p.glow(cx + 16, by - 21, 7, COL.head, 0.25);
  p.poly(
    [
      [cx + 11, by - 23],
      [cx + 14, by - 23],
      [cx + 12, by - 30],
      [cx + 10, by - 30],
    ],
    hex("#5a6470"),
    0.85,
  );
  fill(cx + 4, by - 25, 6, 1, BK);
  fill(cx + 4, by - 26, 3, 2, BK2);
  fill(cx + 5, by - 29, 1, 3, BK);
  fill(cx + 4, by - 30, 3, 2, BK);
  rider(p, {
    hip: [cx - 8, by - 20],
    knee: [cx - 2, by - 19],
    foot: [cx - 3, by - 8],
    sh: [cx - 6, by - 31],
    hand: [cx + 5, by - 25],
    head: [cx - 4, by - 35],
    jk: hex("#6a6e78"),
    jkD: hex("#464a54"),
    pt: hex("#26262c"),
    ...stockHelmet("guzzi"),
    visor: hex("#1a2430"),
    full: true,
    stripe: RD,
  });
}
