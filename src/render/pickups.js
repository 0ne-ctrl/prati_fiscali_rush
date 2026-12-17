// Pixel art for what lies on the road to collect (coins, sponges, the shield, the moka) and the
// splats left on the asphalt, plus the turbo's speed lines.
import * as COIN from "../../third_party/pixelfx/src/fx/pickups/coin-spin.js";
import { createFx, hex } from "../../third_party/pixelfx/src/core/index.js";
import { W, fill, painter, view } from "../core/screen.js";
import { COL } from "../data/palettes.js";
import { landY } from "../game/layout.js";
import { game, turbo, world } from "../game/state.js";
import { outlined } from "./outline.js";
import { drawSpecialItem } from "./powerups.js";

// (its halo at 80%: at full strength it reached into the other lane)
export const coinFx = createFx(COIN, { seed: 3, light: 0.8 });
export function drawDecals() {
  for (const d of world.decals) {
    const x = d.x - game.scroll,
      y = d.y,
      k = d.big ? 2 : 1;
    const c = d.star ? hex("#e2d4e6") : COL.poo;
    fill(x - 3 * k, y, 7 * k, 2, c);
    fill(x - 1 * k, y - 1, 3 * k, 1, c);
    fill(x + 4 * k, y + 1, 2, 1, c);
    fill(x - 5 * k, y + 2, 2, 1, c);
    fill(x, y + 1, 1, 1, d.star ? hex("#7a3a7a") : COL.pooD);
  }
}
export function drawItems(lane) {
  const p = painter();
  for (const it of world.items) if (it.lane === lane) outlined(() => drawItem(p, it, lane));
}
// one thing to pick up on the road: a coin, a power-up, the sponge or a cornetto
function drawItem(p, it, lane) {
  const gy = landY(lane);
  if (it.k === "coin") {
    coinFx.options.x = Math.round(it.x - game.scroll);
    coinFx.options.y = gy + 3;
    coinFx.draw(view.frame);
    return;
  }
  const x = Math.round(it.x - game.scroll),
    y = Math.round(gy - 6 + Math.sin(game.time * 5 + it.ph) * 2);
  p.rect(x - 6, gy + 2, 12, 2, COL.shadow, 0.5);
  if (it.k === "scudo") {
    drawScudo(p, x, y - 3);
    return;
  }
  if (it.k === "turbo") {
    drawMoka(p, x, y - 3);
    return;
  }
  if (drawSpecialItem(p, it, x, y)) return;
  p.glow(x, y, 10, it.k === "sponge" ? hex("#a8e0ff") : hex("#ffcf60"), 0.35);
  if (it.k === "sponge") {
    fill(x - 6, y - 4, 12, 7, hex("#f2d23a"));
    fill(x - 6, y + 1, 12, 2, hex("#3a9a4a"));
    fill(x - 4, y - 3, 1, 1, hex("#c9a820"));
    fill(x + 1, y - 2, 2, 1, hex("#c9a820"));
    fill(x + 3, y - 4, 1, 1, hex("#c9a820"));
    const bb = (game.time * 2) % 1;
    p.circle(x - 3, y - 7 - bb * 6, 1.5, hex("#e8f6ff"));
    p.circle(x + 3, y - 9 - ((bb + 0.5) % 1) * 6, 1, hex("#e8f6ff"));
  } else {
    fill(x - 6, y - 2, 12, 4, hex("#d99a3e"));
    fill(x - 4, y - 4, 8, 2, hex("#e8b45a"));
    fill(x - 8, y, 2, 2, hex("#b97a28"));
    fill(x + 6, y, 2, 2, hex("#b97a28"));
    fill(x - 3, y - 3, 1, 1, COL.white);
    fill(x + 1, y - 4, 1, 1, COL.white);
    fill(x + 3, y - 2, 1, 1, COL.white);
  }
}
// the shield pickup: a red Roman scutum with a gold rim and boss, glowing and winking
const SCUTUM = [
  ".kkkkkkkkkk.",
  "kggggggggggk",
  "kgrrrrrrrrgk",
  "kgrgrrrrgrgk",
  "kgrrrggrrrgk",
  "kgrrgwwgrrgk",
  "kgggwwgggggk",
  "kgrrgggdrrgk",
  "kgrrrddrrrgk",
  "kgrgrrrrgrgk",
  "kgrrrrrrrrgk",
  "kgeeeeeeeegk",
  "kggggggggggk",
  ".kkkkkkkkkk.",
];
const SCUTUM_PAL = { k: "#2a1006", g: "#ffc626", d: "#c08414", r: "#c8202a", e: "#8a1218", w: "#fff8c4" };
function drawScudo(p, x, y) {
  p.glow(x, y, 16, hex("#ffd25e"), 0.45 + 0.15 * Math.sin(game.time * 6));
  p.sprite(SCUTUM, SCUTUM_PAL, x - 6, y - 7);
  const k = Math.floor(game.time * 4) % 6;
  if (k < 2) {
    const sx = x + (k ? -4 : 4),
      sy = y + (k ? 3 : -5);
    fill(sx, sy - 1, 1, 3, COL.white);
    fill(sx - 1, sy, 3, 1, COL.white);
  }
}
// the turbo pickup: a steaming moka pot (a Roman's real turbo) with a lightning bolt beside it
const MOKA = [
  "....kk......",
  "...kddk.....",
  ".kkkkkkkk...",
  "kwsssssssk..",
  ".kwssssssk..",
  ".kwsssssskkk",
  "..kwsssskk.k",
  "..kkkkkkk..k",
  "..kwssssk.k.",
  ".kwssssssk..",
  ".kwsssssssk.",
  "kwssssssssdk",
  "kkkkkkkkkkkk",
];
const MOKA_PAL = { k: "#1a1c22", d: "#3c424c", s: "#a8b0bc", w: "#eef2f6" };
const BOLT = ["..yy", ".yy.", "yyyy", "..yy", ".yy.", "yy.."];
function drawMoka(p, x, y) {
  p.glow(x, y, 16, hex("#ff9a30"), 0.4 + 0.15 * Math.sin(game.time * 7));
  p.sprite(MOKA, MOKA_PAL, x - 6, y - 6);
  const s = (game.time * 1.6) % 1;
  fill(x - 4 - Math.round(s * 2), y - 8 - Math.round(s * 6), 1, 1, COL.white);
  fill(x - 2 + Math.round(s), y - 11 - Math.round(s * 5), 1, 1, hex("#e2e6ec"));
  if (Math.floor(game.time * 4) % 4 < 3) p.sprite(BOLT, { y: "#ffe066" }, x + 5, y - 10);
}
// turbo speed lines, streaking over the road and through the air
export function drawTurboLines() {
  if (turbo.t <= 0) return;
  const p = painter(),
    k = Math.min(1, turbo.t / 0.6),
    f = Math.floor(game.time * 30);
  for (let i = 0; i < 18; i++) {
    const y = Math.round(36 + ((i * 53 + 17) % (view.H - 60))),
      len = 22 + ((i * 37) % 36),
      sp = 560 + ((i * 97) % 340);
    const x = Math.round(W + 60 - ((game.time * sp + i * 71) % (W + 120)));
    p.rect(x, y, len, 1, i % 3 ? COL.white : hex("#ffd680"), (0.5 + ((i + f) % 2) * 0.2) * k);
    p.rect(x + len, y, 4, 1, COL.white, 0.85 * k);
  }
}
