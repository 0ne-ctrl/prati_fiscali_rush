// Things on the pavement: lamps, bins, bus stops, bushes, tourists, the traffic warden, the
// centurion, the metro sign, and the starlings' murmuration over the Tiber.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { W, emissive, fill, painter } from "../core/screen.js";
import { COL } from "../data/palettes.js";
import { CROSS_DX, SIDE_STREET_HW } from "../encounters/red-run.js";
import { Y } from "../game/layout.js";
import { game, sky, world } from "../game/state.js";
import { LAMP_STRING_MAX } from "../world/scenery.js";
import { drawParked, drawVespa } from "./traffic.js";
import { drawPavementFir, isXmas, lampBow, lampLights } from "./xmas.js";

// a person standing on the pavement, side-on
export function person(x, by, shirt, legs, skin, hat, arm) {
  fill(x - 1, by - 6, 1, 6, legs);
  fill(x + 1, by - 6, 1, 6, legs);
  fill(x - 2, by - 12, 5, 6, shirt);
  fill(x - 1, by - 15, 3, 3, skin);
  if (hat) (fill(x - 2, by - 16, 5, 1, hat), fill(x - 1, by - 17, 3, 1, hat));
  if (arm === 1) fill(x + 3, by - 15, 1, 4, skin);
  else if (arm === 2) fill(x + 3, by - 11, 3, 1, skin);
}
export const SKIN = ["#f0c8a0", "#d8a478", "#a8724a", "#6a4430"].map(hex),
  SHIRT = ["#e83a4a", "#3a8ad8", "#f0e04a", "#f4f4f0", "#4ab870", "#ff8a3a", "#8a5ad8"].map(hex);
function drawZoneProp(p, q, x, by) {
  const s = q.s;
  if (q.k === "tourists") {
    // a few tourists, one with a selfie stick or a camera up
    const n = 2 + (s % 2);
    for (let i = 0; i < n; i++) {
      const px = x + i * 7 - 6,
        bob = Math.floor(game.time * 2 + i + s) % 3 === 0 ? 1 : 0;
      person(
        px,
        by - bob,
        SHIRT[(s + i * 3) % SHIRT.length],
        hex(i % 2 ? "#3a4a6a" : "#c8b890"),
        SKIN[(s + i) % 4],
        (s + i) % 3 === 0 ? hex("#f4f4f0") : 0,
        i === n - 1 ? 1 : 0,
      );
      if (i === n - 1) {
        fill(px + 3, by - 22, 1, 7, COL.pole);
        fill(px + 2, by - 24, 3, 2, COL.ink);
      }
    }
  } else if (q.k === "vigile") {
    // the traffic warden on the podium in Piazza Venezia: white helmet and gloves, waving the traffic on
    fill(x - 9, by - 6, 18, 6, hex("#e8e4d8"));
    fill(x - 9, by - 6, 18, 1, COL.white);
    for (let i = 0; i < 18; i += 6) fill(x - 9 + i, by - 4, 3, 3, hex("#d8282a"));
    const yb = by - 6,
      wave = Math.floor(game.time * 3) % 2;
    fill(x - 1, yb - 7, 1, 7, hex("#1e2a4a"));
    fill(x + 1, yb - 7, 1, 7, hex("#1e2a4a"));
    fill(x - 2, yb - 14, 5, 7, hex("#1e2a4a"));
    fill(x - 2, yb - 10, 5, 1, COL.white);
    fill(x - 1, yb - 17, 3, 3, SKIN[0]);
    fill(x - 2, yb - 19, 5, 2, COL.white);
    fill(x - 1, yb - 20, 3, 1, COL.white);
    if (wave) {
      fill(x + 3, yb - 19, 1, 5, hex("#1e2a4a"));
      fill(x + 3, yb - 21, 2, 2, COL.white);
    } else {
      fill(x + 3, yb - 13, 4, 1, hex("#1e2a4a"));
      fill(x + 7, yb - 14, 2, 2, COL.white);
    }
    fill(x - 4, yb - 13, 1, 4, hex("#1e2a4a"));
    fill(x - 4, yb - 10, 1, 2, COL.white);
  } else if (q.k === "centurion") {
    // a "centurion" posing for photos by the Fori: red tunic, armour, helmet with a red crest, a spear
    fill(x - 1, by - 5, 1, 5, SKIN[1]);
    fill(x + 1, by - 5, 1, 5, SKIN[1]);
    fill(x - 2, by - 6, 6, 2, hex("#5a3a1a"));
    fill(x - 2, by - 9, 5, 4, hex("#c8202a"));
    fill(x - 2, by - 13, 5, 4, hex("#b8b8b0"));
    fill(x - 2, by - 11, 5, 1, hex("#8a8a84"));
    fill(x - 1, by - 16, 3, 3, SKIN[1]);
    fill(x - 2, by - 18, 5, 2, hex("#d8c050"));
    fill(x - 4, by - 20, 9, 2, hex("#d8282a"));
    fill(x + 4, by - 26, 1, 26, hex("#6a4a2a"));
    fill(x + 3, by - 29, 3, 3, hex("#c8c8c0"));
    fill(x - 4, by - 12, 2, 6, hex("#a8202a"));
  } else if (q.k === "fence") {
    // the railing along the Fori, with the ruins below the road
    fill(x - 24, by - 12, 50, 1, COL.pole);
    fill(x - 24, by - 5, 50, 1, COL.pole);
    for (let i = -24; i < 26; i += 5) fill(x + i, by - 13, 1, 13, COL.pole);
  }
}
// the road surface of each zone: cobbles (sampietrini) on the Fori, zebra crossings in Piazza Venezia, guano on the Lungotevere
export function roadDeco(z, x0, x1) {
  const by = Y.road,
    fy = Y.front;
  x0 = Math.max(0, Math.round(x0));
  x1 = Math.min(W, Math.round(x1));
  if (x1 <= x0) return;
  if (z === "fori") {
    fill(x0, by + 3, x1 - x0, fy - by - 3, hex("#5c5652"));
    for (let y = by + 4, r = 0; y < fy; y += 4, r++) {
      fill(x0, y, x1 - x0, 1, hex("#46423e"));
      const off = (Math.floor(game.scroll) + r * 3) % 6;
      for (let x = x0 - off + 6; x < x1; x += 6) fill(x, y + 1, 1, 3, hex("#46423e"));
    }
    for (let x = -(Math.floor(game.scroll) % 30); x < W; x += 30)
      if (x >= x0 && x < x1) fill(x, Y.dash, Math.min(15, x1 - x), 2, COL.dash);
  } else if (z === "venezia") {
    const per = 300,
      sx = Math.floor((game.scroll + x0) / per) * per;
    for (let zx = sx; zx < game.scroll + x1; zx += per) {
      const lx = Math.round(zx + 120 - game.scroll);
      for (let y = by + 6; y < fy - 2; y += 6)
        if (lx + 18 > x0 && lx < x1) fill(Math.max(lx, x0), y, Math.min(lx + 18, x1) - Math.max(lx, x0), 3, COL.dash);
    }
  } else if (z === "tevere") {
    const s0 = Math.floor((game.scroll + x0) / 9);
    for (let i = s0; i < s0 + (x1 - x0) / 9 + 2; i++) {
      const k = ((i * 2654435761) >>> 0) / 4294967296,
        x = Math.round(i * 9 - game.scroll);
      if (k < 0.45 && x >= x0 && x < x1) {
        const y = by + 5 + (Math.round(k * 140) % (fy - by - 8));
        fill(x, y, 2, 1, hex("#e8e0ea"));
        fill(x + 1, y + 1, 1, 1, hex("#7a5a7a"));
      }
    }
  }
}
// a murmuration of starlings over the Tiber: a dark cloud of dots that swells and folds
export function drawMurmur() {
  const cx = 120 + Math.sin(game.time * 0.21) * 70,
    cy = 70 + Math.sin(game.time * 0.33) * 16,
    a = 0.55 + 0.35 * Math.sin(game.time * 0.5);
  for (let i = 0; i < 140; i++) {
    const u = (i * 0.618) % 1,
      v = ((i * 0.377) % 1) * 2 - 1;
    const ang = u * Math.PI * 2 + game.time * 0.4,
      rr = 30 * Math.sqrt((i % 37) / 37);
    const x = cx + Math.cos(ang) * rr * (1.6 + 0.7 * Math.sin(game.time * 0.7 + v)),
      y = cy + Math.sin(ang * 2 + game.time * 0.3) * rr * 0.45 * a + v * 6 * a;
    if (y < Y.base - 40) fill(x, y, 1, 1, hex("#1a1622"));
  }
}
// how far each prop reaches left and right of its x (anything else: PROP_SPAN_DEFAULT)
const PROP_SPAN = {
  lamp: [-1, 11],
  parked: [-19, 20],
  scooter: [-10, 12],
  bus: [-8, 10],
  bush: [-9, 11],
  bin: [-6, 27],
  metro: [-16, 44],
};
const PROP_SPAN_DEFAULT = [-20, 30];
// A prop standing where a traffic light's side street opens (encounters/red-run.js) is not drawn: the street's mouth
// and its crossing cars would be painted over it (a parked car cut in half by the asphalt). Lights come on the road
// to the right of the screen and move with the pavement, so a prop is either hidden from the start or never.
function onSideStreet(q, x) {
  const [l, r] = PROP_SPAN[q.k] || PROP_SPAN_DEFAULT;
  for (const o of world.obstacles)
    if (o.k === "light") {
      const sx = o.x + CROSS_DX;
      if (x + r >= sx - SIDE_STREET_HW - 2 && x + l <= sx + SIDE_STREET_HW + 2) return true;
    }
  return false;
}
export function drawProps() {
  const p = painter(),
    by = Y.road,
    xmas = isXmas();
  let lastLamp = -1e9, // Christmas: lights hang from one street lamp to the next
    lastSeed = 0;
  for (const q of world.props) {
    const x = Math.round(q.x - game.scroll);
    if (x >= -60 && x <= W + 60 && onSideStreet(q, x)) continue;
    if (xmas && q.k === "lamp") {
      if (x - lastLamp < LAMP_STRING_MAX) lampLights(lastLamp, x, by - 65, lastSeed);
      lastLamp = x;
      lastSeed = q.s;
    }
    if (x < -40 || x > W + 40) continue;
    if (xmas && q.k === "bush") {
      drawPavementFir(x, by, q.s);
      continue;
    }
    if (q.k === "lamp") {
      if (xmas) lampBow(x, by - 58);
      fill(x, by - 66, 2, 66, COL.pole);
      fill(x, by - 66, 9, 2, COL.pole);
      fill(x - 1, by - 3, 4, 3, COL.pole);
      if (sky.night > 0.2) {
        emissive(() => fill(x + 7, by - 64, 4, 3, COL.head));
        p.glow(x + 9, by - 60, 30, COL.head, 0.45 * sky.night);
        p.glow(x + 9, by - 4, 22, COL.head, 0.25 * sky.night);
      } else fill(x + 7, by - 64, 4, 3, COL.head);
    } else if (q.k === "parked") drawParked(p, x, by + 3, q.pc, q.tk, false);
    else if (q.k === "tourists" || q.k === "vigile" || q.k === "centurion" || q.k === "fence")
      drawZoneProp(p, q, x, by);
    else if (q.k === "bin") {
      fill(x, by - 15, 22, 13, COL.bin);
      fill(x - 1, by - 17, 24, 3, COL.binD);
      fill(x + 2, by - 2, 2, 2, COL.ink);
      fill(x + 18, by - 2, 2, 2, COL.ink);
      fill(x + 20, by - 9, 7, 7, COL.bag);
      fill(x + 22, by - 11, 3, 2, COL.bag);
      fill(x - 6, by - 6, 6, 5, hex("#e8e8e0"));
      fill(x + 4, by - 20, 6, 4, COL.bag);
    } else if (q.k === "scooter") {
      drawVespa(p, x, by, q.c, q.top);
    } else if (q.k === "bus") {
      fill(x, by - 50, 2, 50, COL.pole);
      fill(x - 8, by - 58, 18, 10, hex("#e8e8e8"));
      fill(x - 8, by - 58, 18, 2, hex("#d0602a"));
      p.text("BUS", x + 1, by - 55, COL.ink, { align: "center" });
    } else if (q.k === "bush") {
      fill(x - 9, by - 12, 20, 12, hex("#3f6e3a"));
      fill(x - 6, by - 16, 14, 4, hex("#4f823f"));
      for (let i = 0; i < 6; i++) fill(x - 7 + ((i * 7) % 17), by - 14 + ((i * 5) % 10), 2, 2, hex("#f07aa8"));
    } else if (q.k === "metro") {
      fill(x, by - 74, 3, 74, hex("#5a5a60"));
      fill(x - 7, by - 92, 17, 17, COL.red);
      p.text("M", x + 2, by - 88, COL.metroW, { font: "big", align: "center" });
      fill(x - 16, by - 73, 35, 9, COL.metroW);
      p.text("JONIO", x + 2, by - 71, COL.red, { align: "center" });
      fill(x + 10, by - 10, 34, 10, hex("#2a2a2a"));
      fill(x + 10, by - 16, 34, 1, COL.red);
      fill(x + 10, by - 16, 1, 6, COL.red);
      fill(x + 43, by - 16, 1, 6, COL.red);
    }
  }
}
