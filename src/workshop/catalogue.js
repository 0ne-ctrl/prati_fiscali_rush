// What the workshop sells: paints, stickers and helmets, with their prices.
// catalogue (prices raised by half in the December 2026 balance pass, with the slower economy)
// paint: [main, dark, light]; "def" keeps each vehicle's own colours (the black 4x4, the red and white enduro bike...)
export const PAINT = {
  def: { cost: 0 },
  white: { cost: 120, c: ["#eeeeea", "#b4b4b0", "#ffffff"] },
  black: { cost: 120, c: ["#1c1d22", "#0b0b0e", "#464a55"] },
  red: { cost: 120, c: ["#c8312f", "#8a1f1d", "#ec5a4a"] },
  blue: { cost: 120, c: ["#2a5aa8", "#183a72", "#5a8ad8"] },
  green: { cost: 120, c: ["#2f6e3e", "#1c4626", "#5a9a5a"] },
  yellow: { cost: 120, c: ["#f2c230", "#c8961a", "#ffe27a"] },
  silver: { cost: 180, c: ["#a8acb4", "#6e727a", "#dde0e6"] },
  orange: { cost: 150, c: ["#e8702a", "#a84a18", "#ffa060"] },
  pink: { cost: 150, c: ["#f08ab0", "#b85a80", "#ffc0d8"] },
  purple: { cost: 150, c: ["#7a4ab0", "#4e2a78", "#a880d8"] },
  gold: { cost: 600, c: ["#d4a020", "#8a6210", "#ffe070"] },
};
export const STICKER = {
  none: { cost: 0 },
  stripes: { cost: 80 },
  heart: { cost: 80 },
  tri: { cost: 100 },
  checks: { cost: 120 },
  flames: { cost: 150 },
  spqr: { cost: 150 },
  pigeons: { cost: 220 },
};
// helmets: rider gear, shared by every two-wheeler. "def" keeps each bike's own two-tone stock helmet (vehicles/bikes.js)
export const HELMET = {
  def: { cost: 0 },
  red: { cost: 90, hm: "#d8302a", hmD: "#9a1c18" },
  white: { cost: 90, hm: "#f0f0ec", hmD: "#b8bcc2" },
  black: { cost: 100, hm: "#2a2a30", hmD: "#141418" },
  yellow: { cost: 100, hm: "#f0c030", hmD: "#a8841a" },
  blue: { cost: 100, hm: "#2a5aa8", hmD: "#183a72" },
  tri: { cost: 240, hm: "#f4f4f0", hmD: "#c4c6c8" },
  gold: { cost: 480, hm: "#e8b830", hmD: "#9a7214", visor: "#5a3a10" },
};
// the stock ("def") helmet of each two-wheeler: two-tone, so it never looks like one the workshop sells
// hm shell, hmD shadow at the back, hmT the crown above the visor
export const STOCK_HELMET = {
  scoot: { hm: "#efe4c4", hmD: "#b8a47a", hmT: "#5fae94" }, // retro cream open-face, mint crown
  maxi: { hm: "#a4acb8", hmD: "#646c78", hmT: "#3a4c72" }, // silver grey, navy crown
  guzzi: { hm: "#f0f0ec", hmD: "#b8bcc2", hmT: "#d6282a" }, // white, red crown, in the enduro's colours
};
// each vehicle's own body colours [main, dark, light] (as drawn in vehicles/) and where stickers go: [x, y, w, h] from (cx, by)
export const BODY = {
  red: { c: ["#c8312f", "#8a1f1d", "#ec5a4a"], st: [-17, -15, 34, 6] },
  jeep: { c: ["#1c1d22", "#0b0b0e", "#464a55"], st: [-20, -17, 38, 5] },
  micro: { c: ["#f2c230", "#c8961a", "#ffe27a"], st: [-14, -14, 28, 5] },
  cabrio: { c: ["#2aa0a0", "#17686a", "#7adcd2"], st: [-19, -14, 38, 5] },
  scoot: { c: ["#8fd6bc", "#4f9a80", "#d2f4e6"], st: [-17, -16, 13, 4] },
  maxi: { c: ["#3a4c72", "#222e48", "#7088b4"], st: [-19, -16, 15, 5] },
  guzzi: { c: ["#d6282a", "#8e1416"], st: [-12, -16, 11, 4] },
  // not a vehicle: the plain grey panel the workshop shows sticker samples on
  _sw: { c: ["#8a8e96"], st: [0, 0, 13, 7] },
};
