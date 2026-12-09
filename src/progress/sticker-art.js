// The pictures on the Rome stickers (progress/stickers.js), drawn with pixelfx like the rest of the game: one
// 32 x 32 card each, on its rarity's colour, made once and kept. A sticker still missing shows as a dark card with
// a question mark. Also the sticker packet that lies on the road (drawn into the game frame).
import { composite, createFrame, hex, painterFor } from "../../third_party/pixelfx/src/core/index.js";
import { fill } from "../core/screen.js";
import { COL } from "../data/palettes.js";
import { game } from "../game/state.js";
import { stickerRarity } from "./stickers.js";

export const CARD = 32;
const cache = {};
const colours = {};
const C = (s) => colours[s] ?? (colours[s] = hex(s));

const SKIN = "#f0c8a0",
  INK = "#2a1a10";
// each picture is drawn inside the card's 30 x 30 middle; r = filled rectangle, o = circle, e = ellipse
const ART = {
  colosseo(r) {
    sky(r, "#7ab8e8", "#a8d4f4");
    r(0, 25, 30, 5, "#c8b080");
    r(2, 9, 26, 16, "#d8b888");
    r(2, 5, 17, 4, "#e0c498");
    r(19, 7, 3, 2, "#e0c498");
    r(2, 9, 26, 1, "#f0d8b0");
    for (const y of [11, 16, 21]) for (let x = 3; x < 27; x += 4) r(x, y, 2, 3, "#6a4a2a");
    for (let x = 3; x < 18; x += 4) r(x, 6, 2, 2, "#8a6a40");
    r(2, 14, 26, 1, "#a88858");
    r(2, 19, 26, 1, "#a88858");
    r(24, 9, 4, 16, "#b89868");
  },
  vittoriano(r) {
    sky(r, "#8ac8f0", "#b8e0f8");
    r(0, 26, 30, 4, "#c8c0b0");
    r(2, 24, 26, 2, "#e8e8e0");
    r(4, 22, 22, 2, "#f4f4ec");
    r(1, 10, 28, 12, "#f8f8f0");
    for (let x = 4; x < 27; x += 3) r(x, 12, 1, 9, "#c8c8c0");
    r(1, 9, 28, 2, "#e0e0d8");
    r(1, 10, 3, 14, "#ecece4");
    r(26, 10, 3, 14, "#ecece4");
    r(13, 16, 4, 4, "#a8742a");
    r(14, 14, 2, 2, "#a8742a");
    for (const x of [1, 24]) {
      r(x, 6, 5, 3, "#d8a830");
      r(x + 1, 4, 2, 2, "#d8a830");
      r(x + 3, 5, 1, 1, "#f0d060");
    }
  },
  sinagoga(r) {
    sky(r, "#88c4ec", "#c0e2f8");
    r(0, 26, 30, 4, "#b8a888");
    r(5, 14, 20, 12, "#e8d8b0");
    r(5, 14, 20, 1, "#f8ecd0");
    for (const x of [7, 11, 18, 22]) r(x, 18, 2, 4, "#6a5a40");
    r(14, 19, 2, 7, "#5a4a30");
    r(9, 10, 12, 4, "#e0d0a8");
    for (let i = 0; i < 6; i++) r(11 - Math.min(i, 2), 4 + i, 8 + 2 * Math.min(i, 2), 1, i < 2 ? "#c8dce4" : "#9ab0bc");
    r(13, 2, 4, 2, "#9ab0bc");
    r(14, 0, 2, 2, "#d8b040");
  },
  centurione(r) {
    sky(r, "#f0c078", "#f8dca8");
    r(8, 12, 2, 11, "#a8202a");
    r(12, 22, 2, 6, SKIN);
    r(16, 22, 2, 6, SKIN);
    r(11, 27, 3, 1, "#5a3a1a");
    r(16, 27, 3, 1, "#5a3a1a");
    r(11, 19, 8, 4, "#c8202a");
    for (let x = 11; x < 19; x += 2) r(x, 20, 1, 3, "#8a5a2a");
    r(11, 12, 8, 7, "#b8b8b0");
    r(11, 14, 8, 1, "#8a8a84");
    r(11, 16, 8, 1, "#8a8a84");
    r(9, 13, 2, 5, SKIN);
    r(19, 13, 2, 5, SKIN);
    r(12, 7, 5, 5, SKIN);
    r(15, 9, 1, 1, INK);
    r(11, 5, 7, 3, "#d8c050");
    r(11, 8, 2, 3, "#d8c050");
    r(9, 2, 11, 3, "#d8282a");
    r(10, 1, 9, 1, "#e84a4a");
    r(22, 3, 1, 26, "#6a4a2a");
    r(21, 0, 3, 4, "#d8d8d0");
  },
  nonna(r) {
    sky(r, "#f4dca0", "#f8e8c0");
    r(9, 14, 12, 15, "#4a5a8a");
    for (let i = 0; i < 6; i++) r(10 + ((i * 5) % 10), 15 + ((i * 7) % 12), 1, 1, "#e8e0f0");
    r(11, 17, 8, 11, "#f4f0e8");
    r(19, 14, 3, 6, "#4a5a8a");
    r(10, 4, 10, 4, "#c8c8c8");
    r(13, 1, 4, 3, "#b0b0b0");
    r(11, 6, 8, 8, SKIN);
    r(10, 5, 10, 2, "#c8c8c8");
    r(11, 9, 3, 2, "#2a2a2a");
    r(16, 9, 3, 2, "#2a2a2a");
    r(14, 9, 2, 1, "#2a2a2a");
    r(13, 12, 4, 1, "#a04040");
    r(23, 8, 1, 12, "#a87040");
    r(22, 4, 3, 5, "#c88850");
    r(21, 13, 3, 3, SKIN);
  },
  nasone(r) {
    sky(r, "#9ad08a", "#c0e4a8");
    r(0, 27, 30, 3, "#8a8478");
    r(8, 26, 14, 2, "#5a5a60");
    r(10, 8, 10, 18, "#3a3e44");
    r(11, 8, 2, 18, "#5a6068");
    r(9, 6, 12, 3, "#4a4e54");
    r(11, 4, 8, 2, "#4a4e54");
    r(10, 12, 10, 1, "#2a2e34");
    r(10, 22, 10, 1, "#2a2e34");
    r(20, 14, 4, 2, "#3a3e44");
    r(23, 15, 2, 2, "#3a3e44");
    r(25, 17, 1, 2, "#8ad0ff");
    r(26, 19, 1, 3, "#8ad0ff");
    r(26, 22, 1, 4, "#a8e0ff");
    r(24, 26, 4, 1, "#c8f0ff");
  },
  sanpietro(r, o) {
    sky(r, "#f0a878", "#f8d0a0");
    o(15, 18, 10, "#a8bcc8");
    for (const x of [9, 13, 17, 21]) r(x, 9, 1, 9, "#8aa0ac");
    r(10, 9, 2, 3, "#c8dce4");
    r(13, 5, 4, 4, "#e8e0d0");
    r(14, 3, 2, 2, "#e8e0d0");
    r(15, 0, 1, 3, "#d8b040");
    r(14, 1, 3, 1, "#d8b040");
    r(5, 18, 20, 6, "#e8e0d0");
    for (let x = 6; x < 25; x += 3) r(x, 19, 1, 5, "#c0b8a8");
    r(1, 24, 28, 6, "#f0e8d8");
    for (let x = 3; x < 28; x += 4) r(x, 25, 2, 5, "#c8bca8");
  },
  trevi(r) {
    sky(r, "#a8d0e8", "#c8e4f4");
    r(2, 3, 26, 17, "#e8dcc0");
    r(2, 3, 26, 2, "#f4ecd8");
    for (const x of [4, 8, 21, 25]) r(x, 6, 1, 13, "#c8b898");
    r(11, 7, 8, 12, "#c8b898");
    r(12, 6, 6, 1, "#c8b898");
    r(14, 10, 2, 7, "#f8f4ec");
    r(13, 9, 4, 2, "#f8f4ec");
    r(3, 19, 24, 3, "#c8c0b0");
    r(14, 17, 2, 5, "#bfe8ff");
    r(0, 22, 30, 8, "#3aa0d0");
    r(4, 24, 6, 1, "#8ad8f8");
    r(17, 26, 7, 1, "#8ad8f8");
    r(9, 28, 5, 1, "#8ad8f8");
  },
  bocca(r, o) {
    sky(r, "#c8b8a0", "#d8ccb8");
    o(15, 15, 13, "#8a7a64");
    o(15, 15, 12, "#b8a890");
    r(9, 9, 4, 3, "#3a3028");
    r(17, 9, 4, 3, "#3a3028");
    r(14, 12, 2, 5, "#8a7a64");
    r(11, 19, 8, 3, "#2a2018");
    for (const x of [7, 10, 20, 23]) r(x, 5, 1, 3, "#9a8a74");
    r(18, 21, 9, 3, SKIN);
    r(17, 22, 2, 1, SKIN);
  },
  vigile(r) {
    sky(r, "#e8c8a0", "#f4dcc0");
    r(5, 24, 20, 6, "#e8e4d8");
    for (let x = 6; x < 25; x += 6) r(x, 26, 3, 3, "#d8282a");
    r(12, 20, 2, 4, "#1e2a4a");
    r(16, 20, 2, 4, "#1e2a4a");
    r(11, 12, 8, 8, "#1e2a4a");
    r(11, 16, 8, 1, "#f4f4f0");
    r(13, 7, 4, 5, SKIN);
    r(12, 4, 6, 3, "#f4f4f0");
    r(13, 3, 4, 1, "#f4f4f0");
    r(19, 4, 2, 9, "#1e2a4a");
    r(19, 1, 3, 3, "#f4f4f0");
    r(6, 13, 5, 2, "#1e2a4a");
    r(3, 12, 3, 3, "#f4f4f0");
  },
  maritozzo(r, o, e) {
    sky(r, "#f8c8c8", "#fce0dc");
    e(15, 19, 12, 7, "#8a4a1a");
    e(15, 18, 11, 6.5, "#c87a30");
    r(6, 16, 5, 1, "#e8a858");
    e(16, 13, 10, 4, "#fffaf0");
    r(7, 10, 17, 2, "#ffffff");
    for (let i = 0; i < 5; i++) r(7 + i * 4, 21 + (i % 2), 1, 1, "#f4e8d0");
  },
  motorino(r, o) {
    sky(r, "#f0e0b0", "#f8ecc8");
    r(0, 27, 30, 3, "#8a8478");
    o(8, 24, 3, "#2a2a2a");
    o(22, 24, 3, "#2a2a2a");
    r(7, 23, 2, 2, "#c8c8c8");
    r(21, 23, 2, 2, "#c8c8c8");
    r(16, 15, 11, 7, "#8ad0b0");
    r(17, 14, 9, 1, "#8ad0b0");
    r(18, 13, 7, 2, "#5a3a22");
    r(9, 20, 10, 2, "#8ad0b0");
    r(6, 9, 4, 13, "#8ad0b0");
    r(6, 9, 1, 13, "#b0e8d0");
    r(5, 6, 6, 2, "#c8c8c8");
    r(4, 7, 2, 2, "#ffe080");
    r(17, 16, 2, 4, "#b0e8d0");
  },
  pantera(r, o) {
    sky(r, "#5a4a8a", "#8a6aa8");
    r(23, 3, 2, 2, "#fff8c0");
    r(4, 6, 1, 1, "#fff8c0");
    r(8, 22, 14, 8, "#d8c8a8");
    for (let x = 9; x < 22; x += 3) r(x, 23, 1, 7, "#b8a888");
    o(15, 17, 5, "#1a1a22");
    o(15, 10, 4, "#1a1a22");
    r(11, 5, 2, 3, "#1a1a22");
    r(18, 5, 2, 3, "#1a1a22");
    r(13, 9, 1, 1, "#f8e040");
    r(17, 9, 1, 1, "#f8e040");
    r(15, 11, 1, 1, "#e88aa0");
    r(20, 15, 2, 6, "#1a1a22");
    r(21, 13, 2, 2, "#1a1a22");
    r(13, 4, 5, 1, "#ffd040");
    r(13, 3, 1, 1, "#ffd040");
    r(15, 3, 1, 1, "#ffd040");
    r(17, 3, 1, 1, "#ffd040");
  },
  lupa(r) {
    sky(r, "#e8d8b0", "#f4e8c8");
    r(3, 25, 24, 5, "#c8b898");
    r(5, 10, 18, 7, "#8a5a2a");
    r(5, 10, 18, 1, "#b07a40");
    for (let x = 8; x < 20; x += 3) r(x, 11, 1, 2, "#6a4018");
    r(21, 6, 6, 6, "#8a5a2a");
    r(26, 8, 3, 3, "#8a5a2a");
    r(22, 4, 1, 2, "#8a5a2a");
    r(25, 4, 1, 2, "#8a5a2a");
    r(24, 7, 1, 1, "#2a1a08");
    for (const x of [6, 10, 18, 21]) r(x, 17, 2, 8, "#7a4a20");
    r(2, 9, 4, 2, "#8a5a2a");
    r(11, 20, 3, 5, "#b0844a");
    r(15, 21, 3, 4, "#b0844a");
    r(11, 19, 2, 2, "#b0844a");
    r(16, 20, 2, 2, "#b0844a");
  },
  pasquino(r) {
    sky(r, "#d8d0c0", "#e4dccc");
    r(6, 22, 18, 8, "#a8a090");
    r(9, 8, 12, 14, "#c8c0b0");
    r(11, 3, 5, 5, "#c8c0b0");
    r(9, 8, 2, 6, "#b0a898");
    r(18, 12, 3, 4, "#a8a090");
    r(4, 10, 7, 6, "#fffef0");
    for (let y = 11; y < 16; y += 2) r(5, y, 5, 1, "#4a4a4a");
    r(16, 15, 8, 6, "#fffef0");
    for (let y = 16; y < 21; y += 2) r(17, y, 6, 1, "#4a4a4a");
    r(11, 23, 7, 5, "#fff4d0");
    r(12, 24, 5, 1, "#c8202a");
    r(12, 26, 4, 1, "#4a4a4a");
  },
  spqr(r, o, e, t) {
    for (let y = 0; y < 30; y++) r(0, y, 30, 1, y % 4 < 2 ? "#e8b830" : "#f0c848");
    o(15, 15, 12, "#a8740c");
    o(15, 15, 10, "#ffe48a");
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      if (Math.sin(a) > 0.9) continue; // a gap at the bottom, where the wreath is tied
      r(Math.round(15 + Math.cos(a) * 11) - 1, Math.round(15 + Math.sin(a) * 11) - 1, 2, 2, "#3a7a32");
    }
    t("SPQR", 15, 13, "#8a1a10");
    r(4, 3, 1, 6, "#fffbe0");
    r(5, 2, 1, 3, "#fffbe0");
  },
};
function sky(r, top, bottom) {
  for (let y = 0; y < 30; y++) r(0, y, 30, 1, y < 15 ? top : bottom);
}
const BORDER = ["#1d4a8a", "#1f6a3a", "#5a1a8a", "#a8740c"],
  FIELD = ["#4a8ad8", "#4ab870", "#a85ad8", "#ffc626"];

/** The card for a sticker as a canvas (a dark card with a "?" when it is not in the album yet). */
export function stickerCanvas(id, found) {
  const key = id + (found ? "" : "?");
  if (!cache[key]) {
    const f = createFrame(CARD, CARD),
      p = painterFor(f).place(0, 0);
    const r = (x, y, w, h, c) => p.rect(x + 1, y + 1, w, h, C(c));
    const o = (x, y, rad, c) => p.circle(x + 1, y + 1, rad, C(c));
    const e = (x, y, rx, ry, c) => p.ellipse(x + 1, y + 1, rx, ry, C(c));
    const t = (s, x, y, c) => p.text(s, x + 1, y + 1, C(c), { font: "mini", align: "center" });
    if (found) {
      const ri = ["common", "uncommon", "rare", "legend"].indexOf(stickerRarity(id).id);
      p.rect(0, 0, CARD, CARD, C(BORDER[ri]));
      p.rect(1, 1, CARD - 2, CARD - 2, C(FIELD[ri]));
      ART[id](r, o, e, t);
    } else {
      p.rect(0, 0, CARD, CARD, C("#1a0e08"));
      p.rect(1, 1, CARD - 2, CARD - 2, C("#3a2a20"));
      p.text("?", CARD / 2, 9, C("#8a6a4a"), { font: "big", scale: 2, align: "center" });
    }
    const img = new ImageData(CARD, CARD);
    composite(f, img.data, null);
    cache[key] = img;
  }
  const c = document.createElement("canvas");
  c.width = c.height = CARD;
  c.getContext("2d").putImageData(cache[key], 0, 0);
  return c;
}

const PK = Object.fromEntries(
  Object.entries({ foil: "#d8202a", foilD: "#8a1018", band: "#ffc626", star: "#fff8c0", glow: "#ffd25e" }).map(
    ([k, v]) => [k, hex(v)],
  ),
);
/** A sticker packet on the road: a red foil sachet with a gold band and a star, catching the light. */
export function drawStickerPacket(p, x, y) {
  p.glow(x, y - 2, 13, PK.glow, 0.4 + 0.15 * Math.sin(game.time * 6));
  fill(x - 5, y - 8, 10, 13, PK.foil);
  fill(x - 5, y - 8, 10, 1, PK.foilD);
  fill(x - 5, y + 4, 10, 1, PK.foilD);
  for (let i = -5; i < 5; i += 2) {
    fill(x + i, y - 9, 1, 1, PK.foil);
    fill(x + i, y + 5, 1, 1, PK.foil);
  }
  fill(x - 5, y - 3, 10, 3, PK.band);
  fill(x - 1, y - 6, 2, 1, PK.star);
  fill(x - 2, y - 5, 4, 1, PK.star);
  fill(x - 1, y - 4, 1, 1, PK.star);
  fill(x + 1, y - 4, 1, 1, PK.star);
  // a glint sliding across the foil
  const g = Math.floor(game.time * 5) % 10;
  if (g < 5) fill(x - 4 + g * 2, y + 1, 1, 2, COL.white);
}
