// The trophy medal, drawn with pixelfx like everything else in the game.
import { createFrame, composite, painterFor } from "../../third_party/pixelfx/src/core/index.js";

// ---------- the medal: ribbon and disc, in the tier's colours (or grey while locked)
const MEDAL = [
  "kRRk...kRRk",
  "kRrRk.kRrRk",
  ".kRrRkRrRk.",
  "..kRrRrRk..",
  "...kRrRk...",
  "..kkkkkkk..",
  ".kmmmmmmmk.",
  "kmllmmmmmdk",
  "kmlmmsmmmdk",
  "kmmmsssmmdk",
  "kmmssssmmdk",
  "kmmmsssmmdk",
  "kmmmsmsmmdk",
  ".kmmmmmmdk.",
  "..kdddddk..",
  "...kkkkk...",
];
const MEDAL_PAL = [
  { k: "#2a1006", R: "#8a1218", r: "#e8483c", m: "#c8783a", l: "#f4c08a", d: "#7a3e14", s: "#f0b070" },
  { k: "#1a1c22", R: "#1d3a7a", r: "#4a8ae8", m: "#b8c2cc", l: "#ffffff", d: "#6a7480", s: "#eef2f6" },
  { k: "#2a1006", R: "#1f6a3a", r: "#f0ead8", m: "#ffc626", l: "#fff2a0", d: "#b07410", s: "#fff8c4" },
  { k: "#1a0a26", R: "#5a1a8a", r: "#c070ff", m: "#ffc626", l: "#fff2a0", d: "#b07410", s: "#e8483c" },
];
const MEDAL_OFF = { k: "#1a0e08", R: "#3a2e26", r: "#5a4a3e", m: "#4a3c32", l: "#5e4e42", d: "#30261e", s: "#5a4a3e" };
const medalCache = {};
export function medal(pi) {
  const k = String(pi);
  if (!medalCache[k]) {
    const f = createFrame(13, 18),
      p = painterFor(f).place(0, 0);
    p.sprite(MEDAL, pi < 0 ? MEDAL_OFF : MEDAL_PAL[pi], 1, 1);
    const img = new ImageData(13, 18);
    composite(f, img.data, null);
    medalCache[k] = img;
  }
  const c = document.createElement("canvas");
  c.width = 13;
  c.height = 18;
  c.className = "medal";
  c.getContext("2d").putImageData(medalCache[k], 0, 0);
  return c;
}
