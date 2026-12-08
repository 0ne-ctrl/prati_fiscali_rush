// Colours. PAL holds the palettes handed to pixelfx effects (dark to light); COL the named colours of
// the street scene, already converted to frame colours; the rest are the colour sets buildings, awnings, parked
// cars and scooters pick from at random.
import { hex } from "../../third_party/pixelfx/src/core/index.js";

// palettes
export const PAL = {
  thrill: ["#061a2a", "#0b3a5a", "#1270a0", "#22b0d8", "#4ee0f4", "#9ff4ff", "#e0fdff", "#ffffff"],
  turbo: ["#3a1a08", "#a83a10", "#ff6a1a", "#ffa830", "#ffe066", "#a3dcff", "#ffffff"],
  pigeon: ["#121418", "#262a32", "#3c424c", "#59606c", "#7c8490", "#a8b0bc", "#e2e6ec"],
  pigeonNeck: ["#1e2a3a", "#2f6a56", "#6a5a9a", "#a8d0b8"],
  // starlings: nearly black, glossed purple and green, speckled pale
  starling: ["#07060c", "#120f1c", "#1e1a2c", "#2c2640", "#40385a", "#6a6088", "#d8d0ea"],
  starBreast: ["#141a1c", "#2a4a3a", "#4a3a6e", "#b8a8d8"],
  gull: ["#2a2e36", "#5a626e", "#8a94a0", "#b8c0ca", "#dde2e8", "#f2f4f6", "#ffffff"],
  gullBreast: ["#9aa2ac", "#d8dde2", "#f4f6f8", "#ffffff"],
  poop: ["#141a0c", "#3a3a1a", "#6e6a3a", "#b4ae7a", "#e6e2c0", "#fbfae8", "#ffffff"],
  splash: ["#2a2824", "#5a564e", "#8e8a80", "#bdb9ae", "#e2dfd4", "#f6f4ec", "#ffffff"],
  soap: ["#1a2a40", "#3a5a80", "#6a9ac0", "#a8d4f0", "#e0f4ff", "#ffffff"],
  gold: ["#2a1405", "#5c3008", "#9a5a0e", "#d48e18", "#f5b92c", "#ffde5e", "#fff4bc", "#ffffff"],
  roma: ["#8a1a1a", "#c8282a", "#f0a020", "#ffd040", "#8a1a1a", "#ffd040", "#c8282a"],
  bubble: ["#0e2236", "#1e4a6e", "#3a7aa8", "#6ab0d8", "#a8dcf4", "#e0f6ff", "#ffffff"],
  bubbleSpark: ["#1e4a6e", "#3a7aa8", "#6ab0d8", "#a8dcf4", "#e0f6ff", "#ffffff", "#ffffff"],
  wax: ["#4a2a08", "#8a5a14", "#c8962a", "#f0c850", "#ffe890", "#fff8d0", "#ffffff"],
  countBlue: ["#1a0e08", "#4a1c0e", "#8a2c14", "#c8461e", "#f07a30", "#ffb45a", "#ffe6b0", "#ffffff"],
};
export const COL = Object.fromEntries(
  Object.entries({
    sun: "#fff2c4",
    sunGlow: "#ffb860",
    haze: "#e9c4a0",
    haze2: "#dcb08c",
    pine: "#2c5130",
    pineL: "#4a7a40",
    trunk: "#5a3e2a",
    walk: "#cfc4b0",
    walkL: "#b8ad98",
    curb: "#e4dccb",
    road: "#55525a",
    roadD: "#47444c",
    roadL: "#625f68",
    dash: "#efe9da",
    car: "#c8312f",
    carD: "#8a1f1d",
    carL: "#ec5a4a",
    glass: "#9fd4e8",
    glassL: "#dff4fb",
    tire: "#1a1a20",
    hub: "#a8aeb6",
    bumper: "#9a9aa2",
    head: "#fff1b0",
    tail: "#ff3a2a",
    poo: "#f4f4ea",
    pooD: "#9a9a84",
    ink: "#1a1214",
    white: "#ffffff",
    cream: "#fff4dc",
    gold: "#ffd860",
    plaque: "#efe9dc",
    plaqueB: "#8c8474",
    plaqueT: "#2a2622",
    shadow: "#1c1418",
    hud: "#2b1410",
    red: "#c8202a",
    metroW: "#f4f4f4",
    pole: "#3a3a42",
    bin: "#3d6a3a",
    binD: "#2c4f2b",
    bag: "#22222a",
  }).map(([k, v]) => [k, hex(v)]),
);
export const SKY = ["#5e9ad6", "#6fa6da", "#82b2de", "#98bfe0", "#b2cbdc", "#d0d2cc", "#ead6b8", "#ffd6a0"].map(hex);
export const BUILDING_COLORS = [
  ["#e0a94a", "#b9812c"],
  ["#d0703f", "#a3522a"],
  ["#ecc77d", "#c29b52"],
  ["#e39a73", "#b9714f"],
  ["#d9b38c", "#ad8763"],
  ["#c98a5a", "#9e643a"],
].map((p) => p.map(hex));
export const SHUTTER_COLORS = ["#3f6e4f", "#5b7e3a", "#7a4a2c", "#4f6f7a", "#3a5a40"].map(hex);
export const SHOPS = [
  ["BAR", "#1f4a35"],
  ["PIZZA", "#7a1f1a"],
  ["TABACCHI", "#1d2a52"],
  ["FARMACIA", "#1f5a3a"],
  ["FORNO", "#6a3a1a"],
  ["", ""],
  ["", ""],
].map(([t, c]) => [t, c && hex(c)]);
export const AWNING_COLORS = [
  ["#2f7a4a", "#f0ead8"],
  ["#b8322a", "#f0ead8"],
  ["#2a4a8a", "#f0ead8"],
  ["#c99a2a", "#f0ead8"],
].map((p) => p.map(hex));
export const PARKED_CAR_COLORS = [
  ["#f0f0ec", "#b8b8b4"],
  ["#2a2a30", "#141418"],
  ["#8a8e96", "#5e626a"],
  ["#c8c4b8", "#949084"],
  ["#3a5a8a", "#263e62"],
  ["#8a2020", "#5a1212"],
  ["#d8c050", "#a08a30"],
  ["#5a7a4a", "#3c5432"],
  ["#e07a30", "#a8541c"],
].map((p) => p.map(hex));
export const SCOOTER_COLORS = ["#d84a3a", "#3a8ad8", "#f0f0e8", "#7ac04a", "#f0c030"].map(hex);
