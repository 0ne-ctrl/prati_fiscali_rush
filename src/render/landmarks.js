// The buildings and monuments of the three zones in the centre: the Tiber's far bank, its
// bridges and the Synagogue; Piazza Venezia's palazzi, Trajan's Column and the Vittoriano; the Fori's ruins,
// columns and the Colosseum. Monuments are floodlit at night.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { cB, cG, cR, mixColor, pack } from "../core/color.js";
import { W, emissive, fill, painter, view } from "../core/screen.js";
import { COL } from "../data/palettes.js";
import { Y } from "../game/layout.js";
import { game, sky } from "../game/state.js";
import { drawBigTree, isXmas, snowCap } from "./xmas.js";

// the zones' buildings and landmarks (middle layer, parallax 0.55)
const ZONE_COL = Object.fromEntries(
  Object.entries({
    trav: "#e2d6b8",
    travS: "#c4b694",
    travD: "#958a6c",
    water: "#4f7f7c",
    waterD: "#3c6664",
    waterL: "#86b0a8",
    marb: "#f2eee2",
    marbS: "#d4cebe",
    marbD: "#a29c8c",
    bronze: "#8a8a52",
    bronzeD: "#4e5232",
    gilt: "#d8b450",
    brick: "#b4643c",
    brickD: "#8a4628",
    brickL: "#d0825a",
    dark: "#3a2c24",
    grass: "#5a7a3a",
    dome: "#8e9eac",
    domeD: "#64727e",
    pv: "#a8784e",
    pvD: "#7a5434",
    pvL: "#c8986a",
    lead: "#6a7480",
  }).map(([k, v]) => [k, hex(v)]),
);
const floodTint = (c) => (view.floodlit ? pack(cR(c) * 0.95 + 30, cG(c) * 0.78 + 16, cB(c) * 0.5) : c);
function fillFlood(x, y, w, hh, c) {
  fill(x, y, w, hh, floodTint(c));
}
// the Tiber below the parapet, and the travertine parapet itself
function riverStrip(x, w) {
  const base = Y.base,
    wy = base - 24;
  fill(x, wy, w, 17, ZONE_COL.water);
  fill(x, wy, w, 2, ZONE_COL.waterD);
  for (let i = 0; i < w; i += 9) {
    const k = ((Math.floor(i + x * 0.3 + game.time * 6) % 9) + 9) % 9;
    fill(x + i + (k % 4), wy + 4 + (k % 3) * 4, 4, 1, ZONE_COL.waterL);
  }
  fill(x, base - 8, w, 8, ZONE_COL.trav);
  fill(x, base - 8, w, 1, ZONE_COL.marb);
  fill(x, base - 1, w, 1, ZONE_COL.travS);
  for (let i = 3; i < w; i += 16) fill(x + i, base - 7, 1, 6, ZONE_COL.travS);
}
export function drawZoneBuilding(b, ox) {
  const x = Math.round(b.x - ox),
    base = Y.base,
    w = b.w;
  if (x > W || x + w < 0) return;
  const p = painter(),
    s = b.s;
  if (b.k === "bank" || b.k === "sinag" || b.k === "bridge") {
    // the far bank: its embankment wall, then houses, hazy with distance
    const wall = base - 30;
    if (b.k !== "bridge") {
      fill(x, wall, w, 6, ZONE_COL.travS);
      fill(x, wall, w, 1, ZONE_COL.trav);
      if (b.k === "bank") {
        const c = mixColor(b.c, COL.haze, 0.4),
          d = mixColor(b.d, COL.haze, 0.4),
          top = wall - b.h;
        fill(x, top, w, b.h, c);
        fill(x - 1, top - 2, w + 2, 2, d);
        fill(x + w - 2, top, 2, b.h, d);
        for (let y = top + 6; y < wall - 6; y += 10)
          for (let wx = x + 4; wx < x + w - 6; wx += 8) {
            // pattern from the window's place on the building, not on screen: screen x changes every frame
            // as the bank scrolls, which made the lit windows blink
            const col = (wx - x - 4) / 8,
              row = (y - top - 6) / 10,
              k = (col * 3 + row * 2 + ((col * row) % 3) + s) % 5;
            if (sky.night > 0.35 && k < 2) emissive(() => fill(wx, y, 4, 5, hex("#f0c070")));
            else fill(wx, y, 4, 5, k === 0 ? b.sh : mixColor(COL.ink, COL.haze, 0.3));
          }
      } else {
        // the Great Synagogue across the river, with its square aluminium dome
        const cx = x + w / 2,
          top = wall - 54;
        view.floodlit = sky.night > 0.45;
        const draw = () => {
          fillFlood(x + 8, top, w - 16, 54, ZONE_COL.trav);
          fillFlood(x + 8, top, w - 16, 3, ZONE_COL.travS);
          fillFlood(x + w - 10, top, 2, 54, ZONE_COL.travS);
          for (let i = 0; i < 5; i++) {
            fillFlood(x + 14 + i * 9, top + 18, 3, 30, ZONE_COL.marb);
            fillFlood(x + 15 + i * 9, top + 18, 1, 30, ZONE_COL.travS);
          }
          fillFlood(x + 12, top + 12, w - 24, 5, ZONE_COL.travS);
          fillFlood(x + 12, wall - 6, w - 24, 6, ZONE_COL.travS);
          fillFlood(cx - 14, top - 8, 28, 8, ZONE_COL.trav);
          fillFlood(cx - 14, top - 8, 28, 1, ZONE_COL.marb);
          for (let y = 0; y < 20; y++) {
            const hw = Math.round(14 - (y / 20) ** 2 * 10);
            fillFlood(cx - hw, top - 9 - y, hw * 2, 1, y % 5 === 0 ? ZONE_COL.domeD : ZONE_COL.dome);
          }
          fillFlood(cx - 3, top - 34, 6, 6, ZONE_COL.dome);
          fillFlood(cx - 1, top - 38, 2, 4, ZONE_COL.domeD);
        };
        if (view.floodlit) emissive(draw);
        else draw();
        view.floodlit = false;
      }
      riverStrip(x, w);
    } else {
      // a stone bridge over the river (like Ponte Sisto, with the round "occhialone" over the middle pier)
      riverStrip(x, w);
      const dy = base - 46;
      fill(x, base - 34, w, 10, ZONE_COL.travS);
      fill(x, dy, w, 12, ZONE_COL.trav);
      fill(x, dy, w, 2, ZONE_COL.marb);
      fill(x, dy + 11, w, 1, ZONE_COL.travD);
      for (let i = 0; i < 3; i++) {
        const ax = x + 16 + i * 32;
        fill(ax - 1, dy + 12, 30, 10, ZONE_COL.trav);
        for (let y = 0; y < 10; y++) {
          const hw = Math.round(Math.sqrt(1 - ((10 - y) / 10) ** 2) * 13);
          fill(ax + 14 - hw, dy + 12 + y, hw * 2, 1, y < 2 ? ZONE_COL.travD : ZONE_COL.waterD);
        }
      }
      p.circle(x + 46, dy + 8, 3, ZONE_COL.waterD);
      p.circle(x + 78, dy + 8, 3, ZONE_COL.waterD);
      fill(x, dy - 4, w, 4, ZONE_COL.travS);
      for (let i = 2; i < w; i += 5) fill(x + i, dy - 4, 2, 3, ZONE_COL.trav);
      fill(x, base - 8, w, 8, ZONE_COL.trav);
      fill(x, base - 8, w, 1, ZONE_COL.marb);
    }
    return;
  }
  view.floodlit = sky.night > 0.45 && (b.k === "vitt" || b.k === "col" || b.k === "colos" || b.k === "cols");
  const draw = () => drawMonument(p, b, x, base, w, s);
  if (view.floodlit) emissive(draw);
  else draw();
  view.floodlit = false;
  if (isXmas()) {
    // Christmas: the big tree stands in the square in front of the Vittoriano; snow on the palazzi's battlements
    if (b.k === "vitt") drawBigTree(x + 30, base, Math.min(108, b.h - 10));
    else if (b.k === "palazzo") snowCap(x, base - b.h - 4, w);
  }
}
function drawMonument(p, b, x, base, w, s) {
  if (b.k === "palazzo") {
    // a Renaissance palazzo like Palazzo Venezia: plain stone walls, crenellated top, small framed windows
    const top = base - b.h,
      c = b.c,
      d = mixColor(c, COL.ink, 0.25),
      l = mixColor(c, COL.white, 0.2);
    fill(x, top, w, b.h, c);
    fill(x + w - 3, top, 3, b.h, d);
    for (let i = 0; i < w; i += 6) fill(x + i, top - 4, 4, 4, c);
    fill(x, top, w, 2, d);
    for (let y = top + 10, r = 0; y < base - 26; y += 18, r++)
      for (let wx = x + 6; wx < x + w - 10; wx += 13) {
        fill(wx - 1, y - 1, 8, 12, l);
        fill(wx, y, 6, 10, COL.ink);
        fill(wx, y + 4, 6, 1, l);
        if (sky.night > 0.35 && (wx - x + r + s) % 3 === 0)
          emissive(() => {
            fill(wx, y, 6, 4, hex("#ffd27a"));
            fill(wx, y + 5, 6, 5, hex("#ffd27a"));
          });
      }
    fill(x + w / 2 - 6, base - 20, 12, 20, COL.ink);
    fill(x + w / 2 - 8, base - 22, 16, 2, l);
    if (s % 3 === 0) {
      const tx = x + 6,
        tw = 20;
      fill(tx, top - 30, tw, 30, c);
      for (let i = 0; i < tw; i += 6) fill(tx + i, top - 34, 4, 4, c);
      fill(tx + 7, top - 22, 6, 9, COL.ink);
    }
    return;
  }
  if (b.k === "vitt") {
    // the Vittoriano: white marble, steps, the long curved colonnade, a bronze quadriga on each end
    const top = base - b.h,
      cy = top + 34;
    for (let i = 0; i < 6; i++)
      fillFlood(x + 20 - i * 3, base - 12 + i * 2, w - 40 + i * 6, 2, i % 2 ? ZONE_COL.marbS : ZONE_COL.marb);
    fillFlood(x + 26, base - 52, w - 52, 40, ZONE_COL.marb);
    fillFlood(x + 26, base - 52, w - 52, 2, ZONE_COL.marbS);
    fillFlood(x + w / 2 - 10, base - 40, 20, 28, ZONE_COL.marbD);
    fillFlood(x + w / 2 - 8, base - 38, 16, 26, ZONE_COL.marbS);
    // the Altare della Patria: the goddess Roma in her niche, two guards' flames
    fillFlood(x + w / 2 - 3, base - 37, 6, 12, ZONE_COL.gilt);
    fillFlood(x + w / 2 - 2, base - 40, 4, 3, ZONE_COL.gilt);
    for (const fx of [x + w / 2 - 16, x + w / 2 + 14]) {
      fillFlood(fx, base - 20, 3, 8, ZONE_COL.bronzeD);
      fillFlood(fx, base - 23, 3, 3, hex("#ff9a30"));
    }
    // the equestrian statue of Victor Emmanuel II, in bronze
    const ex = x + w / 2 - 12,
      ey = base - 66;
    fillFlood(ex + 4, ey + 8, 20, 6, ZONE_COL.marbS);
    fillFlood(ex, ey, 18, 6, ZONE_COL.bronze);
    fillFlood(ex + 14, ey - 5, 5, 7, ZONE_COL.bronze);
    fillFlood(ex + 2, ey + 6, 2, 3, ZONE_COL.bronze);
    fillFlood(ex + 14, ey + 6, 2, 3, ZONE_COL.bronze);
    fillFlood(ex + 7, ey - 8, 5, 8, ZONE_COL.bronzeD);
    fillFlood(ex + 8, ey - 11, 3, 3, ZONE_COL.bronzeD);
    // the colonnade
    fillFlood(x + 30, cy, w - 60, base - 52 - cy, ZONE_COL.marbD);
    for (let i = x + 33; i < x + w - 33; i += 7) {
      fillFlood(i, cy + 2, 4, base - 54 - cy, ZONE_COL.marb);
      fillFlood(i + 3, cy + 2, 1, base - 54 - cy, ZONE_COL.marbS);
    }
    fillFlood(x + 28, cy - 8, w - 56, 8, ZONE_COL.marb);
    fillFlood(x + 28, cy - 2, w - 56, 2, ZONE_COL.marbS);
    fillFlood(x + 26, cy - 10, w - 52, 2, ZONE_COL.marbS);
    // the two end porticoes, taller, with the quadrighe
    for (const px of [x, x + w - 34]) {
      fillFlood(px, top + 22, 34, base - 12 - top - 22, ZONE_COL.marb);
      fillFlood(px + 31, top + 22, 3, base - 12 - top - 22, ZONE_COL.marbS);
      for (let i = 0; i < 4; i++) fillFlood(px + 4 + i * 7, top + 32, 4, base - 58 - top, ZONE_COL.marbD);
      fillFlood(px - 2, top + 20, 38, 4, ZONE_COL.marbS);
      const qx = px + 6,
        qy = top + 6;
      fillFlood(qx, qy + 6, 22, 6, ZONE_COL.bronze);
      for (let i = 0; i < 4; i++) {
        fillFlood(qx + 1 + i * 5, qy + 12, 2, 2, ZONE_COL.bronze);
        fillFlood(qx + 17 + (i % 2) * 3, qy + 2 + i, 3, 3, ZONE_COL.bronze);
      }
      fillFlood(qx + 7, qy - 2, 4, 9, ZONE_COL.bronzeD);
      fillFlood(qx + 3, qy - 5, 4, 3, ZONE_COL.bronzeD);
      fillFlood(qx + 11, qy - 5, 4, 3, ZONE_COL.bronzeD);
      fillFlood(qx + 8, qy - 5, 2, 3, ZONE_COL.gilt);
    }
    // the flag on top
    fillFlood(x + w / 2, top - 6, 1, 14, COL.pole);
    const wv = Math.floor(game.time * 4) % 2;
    fillFlood(x + w / 2 + 1, top - 6 + wv, 4, 4, hex("#2a9a4a"));
    fillFlood(x + w / 2 + 5, top - 6, 4, 4, COL.white);
    fillFlood(x + w / 2 + 9, top - 6 + wv, 4, 4, hex("#d8282a"));
    return;
  }
  if (b.k === "col") {
    // Trajan's Column: a pedestal, the shaft wound with its carved spiral, St Peter on top
    const cx = x + 13,
      top = base - b.h;
    fillFlood(cx - 9, base - 18, 18, 18, ZONE_COL.marbS);
    fillFlood(cx - 10, base - 20, 20, 3, ZONE_COL.marbD);
    fillFlood(cx - 4, base - 14, 8, 6, ZONE_COL.marbD);
    fillFlood(cx - 5, top + 12, 10, base - 20 - top - 12, ZONE_COL.marbS);
    fillFlood(cx + 3, top + 12, 2, base - 20 - top - 12, ZONE_COL.marbD);
    for (let y = top + 14; y < base - 22; y += 7)
      for (let i = 0; i < 10; i++) fillFlood(cx - 5 + i, y + (i >> 1), 1, 1, ZONE_COL.marbD);
    fillFlood(cx - 7, top + 8, 14, 4, ZONE_COL.marbS);
    fillFlood(cx - 3, top + 4, 6, 4, ZONE_COL.marbD);
    fillFlood(cx - 1, top - 6, 3, 10, ZONE_COL.bronzeD);
    fillFlood(cx - 1, top - 9, 3, 3, ZONE_COL.bronzeD);
    return;
  }
  if (b.k === "colos") {
    // the Colosseum: travertine arcades in three tiers and the attic above; the outer ring is broken off on the right
    const top = base - b.h,
      tier = Math.floor((b.h - 26) / 3),
      cut = x + Math.round(w * 0.68);
    for (let xx = x; xx < x + w; xx++) {
      const broken = xx > cut,
        k = broken ? Math.min(1, (xx - cut) / 30) : 0;
      const t0 = top + Math.round(k * (tier + 24)) + (broken ? (xx * 7) % 5 : 0);
      const edge = xx - x < 10 || x + w - xx < 6 ? 1 : 0;
      fillFlood(
        xx,
        t0,
        1,
        base - t0,
        broken ? mixColor(ZONE_COL.brick, ZONE_COL.trav, 0.35) : edge ? ZONE_COL.travS : ZONE_COL.trav,
      );
    }
    // the attic with its small square windows
    for (let wx = x + 12; wx < cut - 6; wx += 22) fillFlood(wx, top + 8, 6, 6, ZONE_COL.travD);
    fillFlood(x, top + 22, cut - x, 2, ZONE_COL.travS);
    fillFlood(x, top + 1, cut - x, 2, ZONE_COL.travS);
    for (let r = 0; r < 3; r++) {
      const y0 = top + 26 + r * tier,
        rowTop = r === 0 ? cut : x + w - 4;
      fillFlood(x, y0 - 2, rowTop - x, 2, ZONE_COL.travS);
      for (let ax = x + 6; ax < rowTop - 8; ax += 13) {
        const ah = tier - 6;
        fillFlood(ax, y0 + 4, 8, ah - 2, ZONE_COL.dark);
        fillFlood(ax + 1, y0 + 3, 6, 1, ZONE_COL.dark);
        fillFlood(ax + 2, y0 + 2, 4, 1, ZONE_COL.dark);
        fillFlood(ax + 9, y0 + 1, 3, tier - 3, ZONE_COL.travS);
        if (r === 0 && ax > cut - 30)
          fillFlood(ax + 2, y0 + 6, 3, ah - 8, mixColor(ZONE_COL.dark, ZONE_COL.brick, 0.5));
      }
    }
    return;
  }
  if (b.k === "cols") {
    // three columns still standing with their entablature, like the Temple of Venus in Caesar's Forum
    const top = base - b.h;
    fill(x, base - 12, w, 12, ZONE_COL.travS);
    fill(x, base - 12, w, 1, ZONE_COL.trav);
    for (let i = 0; i < w; i += 7) fill(x + i + (s % 3), base - 10 + (i % 3), 4, 2, ZONE_COL.travD);
    const gap = Math.floor((w - 12) / 3);
    for (let i = 0; i < 3; i++) {
      const cx = x + 4 + i * gap + Math.floor(gap / 2);
      fillFlood(cx - 3, top + 10, 6, base - 12 - top - 10, ZONE_COL.marb);
      fillFlood(cx - 1, top + 10, 1, base - 22 - top, ZONE_COL.marbS);
      fillFlood(cx + 2, top + 10, 1, base - 22 - top, ZONE_COL.marbD);
      fillFlood(cx - 5, top + 7, 10, 3, ZONE_COL.marbS);
      fillFlood(cx - 4, base - 15, 8, 3, ZONE_COL.marbS);
    }
    fillFlood(x + 4, top, gap * 3 + 4, 7, ZONE_COL.marb);
    fillFlood(x + 4, top + 5, gap * 3 + 4, 2, ZONE_COL.marbD);
    fillFlood(x + 4, top, gap * 2, 1, ZONE_COL.marbS);
    for (let i = 0; i < 4; i++) fill(x + 6 + ((s + i * 17) % (w - 12)), base - 13 - (i % 2), 3, 1, ZONE_COL.grass);
    return;
  }
  // ruin: a brick wall of the Fori with arched openings and a broken, grassy top
  const top = base - b.h;
  for (let xx = 0; xx < w; xx += 4) {
    const jag = ((s * 7 + xx * 13) % 17) - (xx > w * 0.6 ? (xx - w * 0.6) * 0.8 : 0);
    const t0 = top + Math.max(0, Math.round(-jag)) + (xx === 0 ? 6 : 0);
    fill(x + xx, t0, Math.min(4, w - xx), base - t0, ZONE_COL.brick);
    fill(x + xx, t0, Math.min(4, w - xx), 2, ZONE_COL.grass);
  }
  for (let y = top + 8; y < base; y += 4)
    for (let xx = ((y >> 2) % 2) * 4; xx < w; xx += 8) fill(x + xx, y, 4, 1, ZONE_COL.brickD);
  const n = w > 60 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const ax = x + Math.round((w / (n + 1)) * (i + 1)) - 7,
      ay = base - Math.min(40, b.h - 14);
    fill(ax, ay + 7, 14, base - ay - 7, ZONE_COL.dark);
    for (let y = 0; y < 7; y++) {
      const hw = Math.round(Math.sqrt(1 - ((7 - y) / 7) ** 2) * 7);
      fill(ax + 7 - hw, ay + y, hw * 2, 1, ZONE_COL.dark);
    }
    fill(ax - 2, ay - 2, 18, 2, ZONE_COL.brickL);
  }
}
// far skyline domes: St Peter's behind the Tiber, smaller church domes in the centre
export function drawFarDome(f, x, base) {
  const big = f.k === "cupola",
    r = big ? 22 : 12,
    dy = base - (big ? 96 : 70),
    c = mixColor(hex("#a8b4b8"), COL.haze, 0.35),
    d = mixColor(hex("#7e8c92"), COL.haze, 0.35);
  fill(x - r - 2, dy, r * 2 + 4, base - dy, COL.haze2);
  fill(x - r, dy - 6, r * 2, 6, COL.haze);
  for (let y = 0; y < r; y++) {
    const hw = Math.round(Math.sqrt(1 - (y / r) ** 2) * r);
    fill(x - hw, dy - 6 - y, hw * 2, 1, y % 6 === 2 ? d : c);
  }
  fill(x - 3, dy - 6 - r - 7, 6, 7, COL.haze2);
  fill(x - 1, dy - 6 - r - 11, 2, 4, d);
}
