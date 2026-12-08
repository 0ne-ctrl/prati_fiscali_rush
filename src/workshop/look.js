// Draws a vehicle in its workshop look. Paint works by swapping colours as the vehicle's normal
// art is drawn (the body's three colours for the paint's), stickers are drawn on top, and the rider's helmet is
// swapped in.
import { composite, createFrame, hex, painterFor } from "../../third_party/pixelfx/src/core/index.js";
import { fill, view } from "../core/screen.js";
import { save } from "../data/save.js";
import { outlined } from "../render/outline.js";
import { CARS } from "../vehicles/vehicles.js";
import { BODY, HELMET, PAINT } from "./catalogue.js";
import { lookOf, workshopData } from "./store.js";
import { drawAntlers, drawSantaHat, isXmas } from "../render/xmas.js";

// drawing the player's vehicle in its own look
const mapCache = {};
function paintMap(id, paint) {
  const pc = PAINT[paint]?.c,
    body = BODY[id];
  if (!pc || !body) return null;
  const key = id + ":" + paint;
  if (!mapCache[key]) {
    const m = new Map();
    body.c.forEach((src, i) => m.set(hex(src), hex(pc[i])));
    mapCache[key] = m;
  }
  return mapCache[key];
}
// the painter's colour arguments are packed RGBA numbers (always above 0xffffff), so a wrapper can swap them
const mapArg = (x) => {
  const m = view.paintMap;
  return m && typeof x === "number" && x > 0xffffff && m.has(x) ? m.get(x) : x;
};
const wrapP = (p) =>
  new Proxy(p, {
    get(t, k) {
      const v = t[k];
      return typeof v === "function" ? (...a) => v.apply(t, a.map(mapArg)) : v;
    },
  });
let drawingPlayer = false,
  helmetNow = "def";
export function drawLook(id, p, cx, by, a, look = lookOf(id), helmet = workshopData.looks.helmet) {
  const v = CARS[id],
    m = paintMap(id, look.paint),
    keep = view.paintMap;
  view.paintMap = m;
  drawingPlayer = true;
  helmetNow = v.bike ? helmet : "def";
  try {
    v.draw(m ? wrapP(p) : p, cx, by, a);
  } finally {
    view.paintMap = keep;
    drawingPlayer = false;
    helmetNow = "def";
  }
  drawSticker(id, look, cx, by);
  if (isXmas() && !v.bike) drawAntlers(cx, by, v.h, v.hw);
}
export const drawPlayer = (p, cx, by, a) => drawLook(save.car, p, cx, by, a);
// called by the rider drawing in vehicles/bikes.js with the paint swap turned off, so a helmet keeps its colours
export function playerHelmet(o) {
  if (!drawingPlayer || helmetNow === "def" || !HELMET[helmetNow]) return o;
  const d = HELMET[helmetNow];
  return Object.assign({}, o, {
    hm: hex(d.hm),
    hmD: hex(d.hmD),
    visor: d.visor ? hex(d.visor) : o.visor,
    hmT: null,
    peak: null,
  });
}
export function drawHelmetExtras(p, o) {
  if (drawingPlayer && helmetNow === "tri") drawTricolourBands(o);
  if (drawingPlayer && isXmas()) drawSantaHat(o.head[0], o.head[1]); // Christmas: a Santa hat over any helmet
}
function drawTricolourBands(o) {
  // green, white and red bands over the back of the shell, above the visor
  const [ex, ey] = o.head,
    cols = [hex("#2a9a4a"), hex("#2a9a4a"), hex("#f4f4f0"), hex("#d8282a"), hex("#d8282a")];
  for (let dx = -4; dx <= 0; dx++)
    for (let dy = -4; dy <= 2; dy++)
      if (dx * dx + dy * dy <= 17 && (dy < -1 || dx < -1)) fill(ex + dx, ey + dy, 1, 1, cols[dx + 4]);
}
const lum = (c) => {
  const n = parseInt(c.slice(1), 16);
  return 0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255);
};
const STICKER_HEART = [".#.#.", "#####", ".###.", "..#.."],
  STICKER_BIRD = [".##.", "####", ".#.."];
const STICKER_SPQR = [".##.##...#..##.", "#...#.#.#.#.#.#", ".#..##..#.#.##.", "..#.#...##..#.#", "##..#....##.#.#"];
export function drawSticker(id, look, cx, by) {
  const s = look.sticker,
    a = BODY[id]?.st;
  if (!a || !s || s === "none") return;
  const x0 = cx + a[0],
    y0 = by + a[1],
    w = a[2],
    hh = a[3];
  const main = PAINT[look.paint]?.c?.[0] || BODY[id].c[0],
    light = lum(main) > 150;
  const ink = hex(light ? "#1a1214" : "#fff4dc");
  const px = (x, y, c) => {
    if (x >= x0 && x < x0 + w && y >= y0 && y < y0 + hh) fill(x, y, 1, 1, c);
  };
  const rows = (pat, x, y, c) => pat.forEach((r, j) => [...r].forEach((ch, i) => ch === "#" && px(x + i, y + j, c)));
  if (s === "stripes") {
    const ys = hh >= 4 ? [y0 + 1, y0 + hh - 2] : [y0 + 1];
    for (const y of ys) for (let x = x0; x < x0 + w; x++) px(x, y, ink);
  } else if (s === "checks") {
    for (let y = y0; y < y0 + Math.min(hh, 4); y++)
      for (let x = x0; x < x0 + w; x++)
        px(x, y, (((x - x0) >> 1) + ((y - y0) >> 1)) & 1 ? hex("#1a1214") : hex("#f4f4f0"));
  } else if (s === "flames") {
    // tongues of fire licking back from the front of the body
    const Y1 = hex("#ffe066"),
      O = hex("#ff8a1a"),
      RD = hex("#d8301a");
    for (let j = 0; j < hh; j++) {
      const len = Math.round(w * (0.3 + 0.28 * (1 + Math.sin(j * 1.9 + 0.6))));
      for (let k = 0; k < len; k++) px(x0 + w - 1 - k, y0 + j, k < len * 0.4 ? Y1 : k < len * 0.75 ? O : RD);
    }
  } else if (s === "tri") {
    const fx = x0 + 2,
      fy = y0 + Math.max(0, (hh - 4) >> 1),
      cols = [hex("#2a9a4a"), hex("#f4f4f0"), hex("#d8282a")];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) px(fx + i, fy + j, cols[i >> 1]);
  } else if (s === "heart") {
    const c =
      id === "red" || look.paint === "red" || (look.paint === "def" && id === "guzzi")
        ? hex("#fff4dc")
        : hex("#e8303a");
    rows(STICKER_HEART, x0 + ((w - 5) >> 1), y0 + Math.max(0, (hh - 4) >> 1), c);
  } else if (s === "spqr") {
    const c = light ? hex("#7a1a12") : hex("#ffd860");
    rows(STICKER_SPQR, x0 + ((w - 15) >> 1), y0 + Math.max(0, (hh - 5) >> 1), c);
  } else if (s === "pigeons") {
    // kill marks, like a fighter's: three pigeons dodged
    for (let i = 0; i < 3; i++) rows(STICKER_BIRD, x0 + w - 5 - i * 5, y0 + Math.max(0, (hh - 3) >> 1), ink);
  }
}
export function lookPreview(id, look, hm, w = 70, hh = 46, road = true) {
  const keep = view.frame,
    c = document.createElement("canvas"),
    f = createFrame(w, hh);
  view.frame = f;
  const p = painterFor(f).place(0, 0);
  if (road) {
    fill(0, hh - 6, w, 6, hex("#55525a"));
    fill(0, hh - 6, w, 1, hex("#625f68"));
    for (let x = 2; x < w; x += 12) fill(x, hh - 3, 6, 1, hex("#efe9da"));
  }
  outlined(() => drawLook(id, p, Math.round(w / 2) + 1, hh - 5, 0.6, look, hm));
  const img = new ImageData(w, hh);
  composite(f, img.data, null);
  view.frame = keep;
  c.width = w;
  c.height = hh;
  c.getContext("2d").putImageData(img, 0, 0);
  return c;
}
