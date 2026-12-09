// The tall Roman trees between the houses and the road: umbrella pines and plane trees.
import { createFrame, hex } from "../../third_party/pixelfx/src/core/index.js";
import { W, fill, painter, view } from "../core/screen.js";
import { COL } from "../data/palettes.js";
import { Y } from "../game/layout.js";
import { game, world } from "../game/state.js";

// draw
// very tall Roman trees on the pavement, between the houses and the road: umbrella pines and plane trees
export const TREE_PARALLAX = 0.78;
const TREE_COL = Object.fromEntries(
  Object.entries({
    bark: "#4a3426",
    barkL: "#7a5a40",
    pD: "#1c3622",
    pM: "#28492c",
    pL: "#3a6636",
    pH: "#5a8a48",
    plD: "#33592a",
    plM: "#4a7a34",
    plL: "#6a9a44",
    plH: "#8ab85a",
    plB: "#8a8670",
    plC: "#c8c0a0",
    plK: "#5e5a48",
  }).map(([k, v]) => [k, hex(v)]),
);
// A tree never changes, so each one is painted once into a little picture of its own (the first frame it shows,
// and again if the layout moves the pavement) and copied into every frame after that: some thirty filled ellipses
// a tree, every frame, were a fifth of the drawing time. Only its dithered shadow is drawn each frame.
const sprites = new WeakMap();
const SPRITE_W = 176,
  SPRITE_X = 88;
export function drawTrees() {
  const p = painter(),
    ts = game.scroll * TREE_PARALLAX,
    base = Y.base + 9;
  for (const t of world.trees) {
    const x = Math.round(t.x - ts);
    if (x < -70 || x > W + 70) continue;
    p.ellipse(x + 1, base, 9, 2, COL.shadow, 0.35);
    let s = sprites.get(t);
    if (!s || s.base !== base || s.h !== view.frame.h) sprites.set(t, (s = treeSprite(t, base)));
    blit(s, x);
  }
}
function treeSprite(t, base) {
  const keep = view.frame,
    f = createFrame(SPRITE_W, keep.h);
  view.frame = f;
  try {
    paintTree(t, SPRITE_X, base, painter());
  } finally {
    view.frame = keep;
  }
  // keep only the rows and columns it covers
  const C = f.color;
  let x0 = SPRITE_W,
    x1 = 0,
    y0 = f.h,
    y1 = 0;
  for (let y = 0; y < f.h; y++)
    for (let x = 0; x < SPRITE_W; x++)
      if (C[y * SPRITE_W + x]) {
        if (x < x0) x0 = x;
        if (x >= x1) x1 = x + 1;
        if (y < y0) y0 = y;
        if (y >= y1) y1 = y + 1;
      }
  const w = Math.max(0, x1 - x0),
    hh = Math.max(0, y1 - y0),
    px = new Uint32Array(w * hh);
  for (let y = 0; y < hh; y++) px.set(C.subarray((y0 + y) * SPRITE_W + x0, (y0 + y) * SPRITE_W + x0 + w), y * w);
  return { base, h: keep.h, dx: x0 - SPRITE_X, y0, w, hh, px };
}
function blit(s, x) {
  const F = view.frame,
    FW = F.w,
    C = F.color,
    left = x + s.dx,
    i0 = Math.max(0, -left),
    i1 = Math.min(s.w, FW - left);
  for (let y = 0; y < s.hh; y++) {
    const fy = s.y0 + y;
    if (fy < 0 || fy >= F.h) continue;
    const row = y * s.w,
      out = fy * FW + left;
    for (let i = i0; i < i1; i++) {
      const c = s.px[row + i];
      if (c) C[out + i] = c;
    }
  }
}
// the tree itself, its trunk's foot at (x, base)
function paintTree(t, x, base, p) {
  const top = t.top,
    len = base - top,
    cx = x + Math.round(t.lean),
    sd = t.s;
  if (t.k === "pine") {
    // a slim trunk curving up to a flat umbrella crown
    const cy = top + 8;
    for (let y = cy + 4; y <= base; y++) {
      const u = (base - y) / len,
        xo = Math.round(x + t.lean * u ** 1.6);
      fill(xo - 1, y, 4, 1, TREE_COL.bark);
      fill(xo - 1, y, 1, 1, TREE_COL.barkL);
    }
    const bx = cx,
      by = cy + 6;
    p.line(bx, by, cx - t.rw * 0.55, cy + 2, TREE_COL.bark);
    p.line(bx, by, cx + t.rw * 0.5, cy + 1, TREE_COL.bark);
    if (t.fork) p.line(bx, by + 4, cx - t.rw * 0.2, cy, TREE_COL.bark);
    // the crown: a row of lumpy clumps, dark underneath, lit on top
    const n = 7,
      cl = [];
    for (let i = 0; i < n; i++) {
      const u = (i / (n - 1)) * 2 - 1,
        j = ((sd * 13 + i * 71) % 7) - 3;
      cl.push([cx + u * t.rw * 0.82, cy + Math.abs(u) * 3 + j * 0.6, t.rw * (0.3 + ((sd + i * 17) % 5) * 0.02)]);
    }
    cl.push([cx - t.rw * 0.3, cy - 5, t.rw * 0.32], [cx + t.rw * 0.25, cy - 6, t.rw * 0.3], [cx, cy - 8, t.rw * 0.26]);
    for (const [qx, qy, r] of cl) p.ellipse(qx, qy + 2, r, 6, TREE_COL.pD);
    for (const [qx, qy, r] of cl) p.ellipse(qx - 1, qy - 1, r * 0.8, 4.5, TREE_COL.pM);
    for (const [qx, qy, r] of cl) p.ellipse(qx - 3, qy - 3, r * 0.45, 2, TREE_COL.pL);
    for (let i = 0; i < 14; i++) {
      const k = ((sd * 7 + i * 37) % 100) / 100,
        q = (sd + i * 13) % 9;
      fill(cx - t.rw * 0.9 + k * t.rw * 1.8, cy - 9 + q, 1, 1, q < 4 ? TREE_COL.pH : TREE_COL.pD);
    }
  } else {
    // a plane tree: straight mottled trunk and a tall round crown
    const cy = top + 26;
    for (let y = cy + 10; y <= base; y++) {
      const xo = Math.round(x + (t.lean * (base - y)) / len);
      fill(xo - 2, y, 5, 1, TREE_COL.plB);
      const k = (y * 7 + sd) % 23;
      if (k < 5) fill(xo - 2 + (k % 3), y, 2, 1, TREE_COL.plC);
      else if (k < 8) fill(xo + (k % 2), y, 2, 1, TREE_COL.plK);
    }
    p.line(cx, cy + 14, cx - 12, cy, TREE_COL.plK);
    p.line(cx, cy + 12, cx + 11, cy - 4, TREE_COL.plK);
    const blobs = [
      [0, -18, 1],
      [-0.7, -6, 0.85],
      [0.7, -8, 0.85],
      [-0.4, 8, 0.9],
      [0.5, 6, 0.9],
      [0, -2, 1],
    ];
    for (const [bx, by, r] of blobs) p.circle(cx + bx * t.rw, cy + by, t.rw * 0.62 * r, TREE_COL.plD);
    for (const [bx, by, r] of blobs) p.circle(cx + bx * t.rw - 2, cy + by - 2, t.rw * 0.48 * r, TREE_COL.plM);
    for (const [bx, by, r] of blobs.slice(0, 3))
      p.circle(cx + bx * t.rw - 4, cy + by - 5, t.rw * 0.24 * r, TREE_COL.plL);
    for (let i = 0; i < 10; i++) {
      const a = ((sd + i * 47) % 100) / 100,
        b = ((sd * 3 + i * 29) % 100) / 100;
      fill(cx - t.rw + a * t.rw * 1.6, cy - 30 + b * 40, 2, 2, TREE_COL.plH);
    }
  }
}
