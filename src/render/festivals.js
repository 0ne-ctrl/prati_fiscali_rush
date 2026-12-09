// The festivals' pixel art (world/festivals.js says which one is on): Carnevale's confetti, streamers between the
// street lamps, children in costume and the frappe that replace the maritozzo; the Natale di Roma's laurel garlands
// and SPQR banners (the centurions come from the pavement props, render/props.js); Ferragosto's blazing sun, heat
// haze over the street, "closed for holidays" signs and the grattachecca. Nothing here allocates per frame.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { W, fill, painter, view } from "../core/screen.js";
import { COL } from "../data/palettes.js";
import { settings } from "../data/settings.js";
import { Y } from "../game/layout.js";
import { game, sky, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { LAMP_STRING_MAX } from "../world/scenery.js";

const C = Object.fromEntries(
  Object.entries({
    gold: "#ffc626",
    goldD: "#b07410",
    red: "#a8182a",
    redD: "#6a0c18",
    laurel: "#3a7a32",
    laurelL: "#5aa04a",
    laurelD: "#24521f",
    frap: "#e8b85a",
    frapL: "#f8dc98",
    frapD: "#b8782a",
    sugar: "#fffaf0",
    cup: "#d8eef4",
    cupD: "#8ab4c4",
    ice: "#f4fbff",
    syrup: "#d8203a",
    syrupD: "#9a1028",
    lemon: "#f8e040",
    straw: "#e83a4a",
    sun: "#fff2a0",
    sunR: "#ffd040",
    sign: "#f4f0e4",
    signT: "#c8202a",
    tape: "#d8c890",
    signD: "#a89c80",
    frapGlow: "#ffe0a0",
    iceGlow: "#c8f0ff",
  }).map(([k, v]) => [k, hex(v)]),
);
const CONFETTI = ["#ff3a5a", "#ffd23a", "#3ae06a", "#4aa8ff", "#ff8ad8", "#ffffff", "#ff8a1a"].map(hex);
const COSTUMES = [
  ["#e8302a", "#3a9a4a", "#f0d040"], // Arlecchino's diamonds
  ["#1a1a22", "#1a1a22", "#1a1a22"], // Zorro
  ["#ff8ad8", "#ffc0ec", "#ff8ad8"], // a fairy
  ["#f4f4f0", "#1a1a22", "#f4f4f0"], // Pulcinella
].map((a) => a.map(hex));
const SKIN = hex("#f0c8a0");

// ---- behind the city ----

/** Ferragosto's sun, blazing over the rooftops by day. */
export function drawFestivalBack() {
  if (settings.fest !== "ferragosto" || sky.night > 0.6) return;
  const p = painter(),
    k = 1 - sky.night,
    x = W - 48,
    y = 52;
  p.glow(x, y, 30, C.sunR, 0.32 * k);
  p.circle(x, y, 10, C.sunR);
  p.circle(x, y, 8, C.sun);
  // rays, turning slowly
  const t = Math.floor(game.time * 2) % 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.2,
      r0 = 13,
      r1 = 17 + (i % 2) * 3;
    fill(x + Math.cos(a) * r0, y + Math.sin(a) * r0, 1, 1, C.sunR);
    fill(x + Math.cos(a) * r1, y + Math.sin(a) * r1, 1, 1, C.sunR);
    fill(x + Math.cos(a) * ((r0 + r1) / 2), y + Math.sin(a) * ((r0 + r1) / 2), 1, 1, C.sunR);
  }
}

// ---- on the pavement ----

/** Decorations hung on and between the street lamps, and Carnevale's children in costume. */
export function drawFestivalStreet() {
  const f = settings.fest;
  if (!f) return;
  const by = Y.road;
  let last = -1e9,
    lastS = 0;
  for (const q of world.props) {
    if (q.k !== "lamp") continue;
    const x = Math.round(q.x - game.scroll);
    if (x - last < LAMP_STRING_MAX && x > -10 && last < W + 10) {
      if (f === "carnevale") streamers(last, x, by - 64, lastS);
      else if (f === "nataleRoma") laurel(last + 9, x + 1, by - 64, lastS);
    }
    last = x;
    lastS = q.s;
    if (x < -30 || x > W + 30) continue;
    if (f === "nataleRoma" && q.s % 2 === 0) spqrBanner(x + 3, by - 58);
    else if (f === "ferragosto" && q.s % 3 !== 1) ferieSign(x + 1, by - 36);
    else if (f === "carnevale" && q.s % 3 === 0) kid(x + 12, by, q.s);
  }
}
// three paper streamers between two lamps, each curling in its own colours
function streamers(x0, x1, y, seed) {
  const len = x1 - x0;
  if (len <= 12) return;
  for (let r = 0; r < 3; r++) {
    const sag = Math.min(14, len / 7) + r * 3,
      c0 = (seed + r * 2) % CONFETTI.length;
    for (let x = Math.max(0, x0 + 8); x <= Math.min(W - 1, x1); x++) {
      const k = (x - x0) / len,
        yy = y + r * 2 + sag * 4 * k * (1 - k) + Math.round(Math.sin((x + seed + r * 5) * 0.55));
      fill(x, yy, 1, 1, CONFETTI[(c0 + (((x - x0) / 9) | 0)) % CONFETTI.length]);
    }
  }
}
// a laurel garland between two lamps, tied with a red ribbon in the middle
function laurel(x0, x1, y, seed) {
  const len = x1 - x0;
  if (len <= 12) return;
  const sag = Math.min(12, len / 8);
  for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) {
    const k = (x - x0) / len,
      yy = Math.round(y + sag * 4 * k * (1 - k));
    fill(x, yy, 1, 1, C.laurelD);
    if ((x + seed) % 3 === 0) {
      fill(x - 1, yy - 2, 2, 2, C.laurel);
      fill(x, yy + 1, 2, 2, C.laurelL);
    }
  }
  const mx = Math.round((x0 + x1) / 2),
    my = Math.round(y + sag);
  fill(mx - 2, my - 1, 5, 3, C.red);
  fill(mx - 2, my + 2, 1, 3, C.redD);
  fill(mx + 2, my + 2, 1, 3, C.redD);
}
// a red banner with SPQR in gold, hanging from a lamp's arm
const SPQR = ["S", "P", "Q", "R"];
function spqrBanner(x, y) {
  const p = painter();
  fill(x, y - 1, 9, 1, C.goldD);
  fill(x, y, 9, 25, C.red);
  fill(x, y, 1, 25, C.redD);
  fill(x + 8, y, 1, 25, C.redD);
  for (let i = 0; i < 4; i++) p.text(SPQR[i], x + 5, y + 2 + i * 6, C.gold, { font: "mini", align: "center" });
  for (let i = 0; i < 9; i += 2) fill(x + i, y + 25, 1, 2, C.gold);
}
// "closed for holidays", taped to a lamp post
let signText = "",
  signW = 0;
function ferieSign(x, y) {
  const p = painter(),
    s = tr("fe_sign");
  if (s !== signText) {
    signText = s;
    signW = p.measure(s, { font: "mini" })[0] + 6;
  }
  const w = signW;
  fill(x - w / 2, y, w, 9, C.sign);
  fill(x - w / 2, y + 9, w, 1, C.signD);
  fill(x - 2, y - 1, 4, 2, C.tape);
  p.text(s, x, y + 2, C.signT, { font: "mini", align: "center" });
}
// a child in costume throwing confetti
function kid(x, by, s) {
  const c = COSTUMES[s % COSTUMES.length],
    hop = Math.floor(game.time * 3 + s) % 4 === 0 ? 1 : 0,
    y = by - hop;
  fill(x - 1, y - 4, 1, 4, c[1]);
  fill(x + 1, y - 4, 1, 4, c[1]);
  fill(x - 2, y - 8, 5, 4, c[0]);
  if (s % COSTUMES.length === 0) {
    fill(x - 1, y - 8, 1, 1, c[2]);
    fill(x + 1, y - 7, 1, 1, c[1]);
  }
  fill(x - 1, y - 11, 3, 3, SKIN);
  if (s % COSTUMES.length === 1) {
    fill(x - 1, y - 10, 3, 1, c[0]); // Zorro's mask and hat
    fill(x - 2, y - 12, 5, 1, c[0]);
    fill(x - 1, y - 13, 3, 1, c[0]);
  } else if (s % COSTUMES.length === 3) fill(x - 1, y - 14, 3, 3, c[0]);
  else fill(x - 2, y - 12, 5, 1, c[2]);
  // the arm up, and a handful of confetti in the air
  fill(x + 3, y - 11, 1, 3, SKIN);
  const t = (game.time * 1.5 + s * 0.37) % 1;
  for (let i = 0; i < 4; i++)
    fill(x + 3 + ((i * 3) % 7) - 2, y - 13 - Math.round(t * 8) + i * 2, 1, 1, CONFETTI[(i + s) % CONFETTI.length]);
}

// ---- in the air, over everything but the HUD ----

/** Carnevale's confetti drifting down, and Ferragosto's heat haze shimmering over the street. */
export function drawFestivalAir() {
  const f = settings.fest;
  if (f === "carnevale") confetti();
  else if (f === "ferragosto" && !settings.reduceMotion && sky.night < 0.6) haze();
}
function confetti() {
  const calm = settings.reduceMotion,
    n = calm ? 20 : 90,
    H = view.H,
    t = game.time;
  for (let i = 0; i < n; i++) {
    const sx = ((i * 7919) % 997) / 997,
      sy = ((i * 6271) % 991) / 991,
      speed = calm ? 8 : 16 + (i % 4) * 5;
    const y = ((sy * H + t * speed) % (H + 10)) - 5,
      x = ((((sx * (W + 20) + Math.sin(t * 1.7 + i) * 4) % (W + 20)) + W + 20) % (W + 20)) - 10,
      flip = calm ? 0 : Math.floor(t * 6 + i) % 2;
    if (i % 4 === 0) fill(x, y, 2, 2, CONFETTI[i % CONFETTI.length]);
    else fill(x, y, flip ? 1 : 2, flip ? 2 : 1, CONFETTI[i % CONFETTI.length]);
  }
}
// the air above the hot asphalt wobbles: rows of the picture just above the road slide a pixel left or right
function haze() {
  const Cc = view.frame.color,
    FW = view.frame.w,
    y0 = Math.max(0, Y.road - 34),
    y1 = Y.road - 2;
  for (let y = y0; y < y1; y++) {
    const s = Math.round(Math.sin(game.time * 5 + y * 0.9) * (0.4 + (0.8 * (y - y0)) / (y1 - y0)));
    if (!s) continue;
    const r = y * FW;
    if (s > 0) Cc.copyWithin(r + 1, r, r + FW - 1);
    else Cc.copyWithin(r, r + 1, r + FW);
  }
}

// ---- the treats that take the maritozzo's place ----

/** Draws the festival's treat at (x, y) instead of the maritozzo; false when no festival changes it. */
export function drawFestivalTreat(p, x, y) {
  if (settings.fest === "carnevale") drawFrappe(p, x, y);
  else if (settings.fest === "ferragosto") drawGrattachecca(p, x, y);
  else return false;
  return true;
}
// frappe: two crinkly strips of fried pastry, each with its slit, under a snow of icing sugar
function drawFrappe(p, x, y) {
  p.glow(x, y, 12, C.frapGlow, 0.35 + 0.1 * Math.sin(game.time * 5));
  for (const [dx, dy, back] of FRAPPE_STRIPS) {
    const sx = x + dx,
      sy = y + dy;
    fill(sx - 6, sy - 2, 12, 4, back ? C.frapD : C.frap);
    fill(sx - 5, sy - 3, 10, 1, back ? C.frap : C.frapL);
    fill(sx - 5, sy + 2, 10, 1, C.frapD);
    fill(sx - 2, sy - 1, 5, 1, C.frapD);
    fill(sx - 4, sy, 1, 1, C.frapL);
    fill(sx + 3, sy - 1, 1, 1, C.frapL);
  }
  for (let i = 0; i < 6; i++) fill(x - 5 + ((i * 5) % 11), y - 4 + ((i * 3) % 5), 1, 1, C.sugar);
}
const FRAPPE_STRIPS = [
  [-2, -3, 1],
  [1, 1, 0],
];
// a grattachecca: shaved ice heaped in a cup, red amarena syrup running down it, a straw and a slice of lemon
function drawGrattachecca(p, x, y) {
  p.glow(x, y - 2, 12, C.iceGlow, 0.4 + 0.1 * Math.sin(game.time * 5));
  // the cup, narrower at the bottom
  for (let r = 0; r < 7; r++) {
    const hw = 4 - (r >> 2);
    fill(x - hw, y - 1 + r, hw * 2 + 1, 1, r % 3 === 1 ? C.cupD : C.cup);
  }
  fill(x - 5, y - 2, 11, 1, C.cupD);
  // the heap of ice, and the syrup
  fill(x - 4, y - 5, 9, 3, C.ice);
  fill(x - 3, y - 7, 7, 2, C.ice);
  fill(x - 1, y - 8, 3, 1, C.ice);
  fill(x - 2, y - 7, 2, 2, C.syrup);
  fill(x + 1, y - 5, 3, 2, C.syrup);
  fill(x - 4, y - 4, 2, 2, C.syrupD);
  fill(x + 2, y - 3, 1, 2, C.syrup);
  fill(x, y - 8, 1, 1, C.syrupD);
  // a straw and a slice of lemon on the rim
  fill(x + 2, y - 12, 1, 5, C.straw);
  fill(x + 3, y - 13, 1, 2, C.straw);
  fill(x - 6, y - 4, 3, 3, C.lemon);
  fill(x - 5, y - 3, 1, 1, COL.white);
}
