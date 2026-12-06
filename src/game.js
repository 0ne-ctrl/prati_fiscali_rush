// Prati Fiscali Rush: a pixel driving game on Via dei Prati Fiscali, Rome.
// Everything is drawn into a pixelfx frame and composited by pixelfx; the pigeons, splats, countdown,
// pickups and celebrations are pixelfx effects. pixelfx: MIT License, (c) 2026 Patch; parts adapt Sprite Fusion's
// open-source pixel art VFX, MIT License, (c) 2026 Hugo Duprez.
import { createFrame, clearFrame, createFx, composite, painterFor, hex } from "/home/user/patch-gg/pixelfx/src/core/index.js";
import * as BIRD from "/home/user/patch-gg/pixelfx/src/fx/critters/bird.js";
import * as POW from "/home/user/patch-gg/pixelfx/src/fx/explosions/cartoon-pow.js";
import * as SPLASH from "/home/user/patch-gg/pixelfx/src/fx/water/splash.js";
import * as BURST from "/home/user/patch-gg/pixelfx/src/fx/pickups/collect-burst.js";
import * as POOF from "/home/user/patch-gg/pixelfx/src/fx/spawn/poof.js";
import * as COUNT from "/home/user/patch-gg/pixelfx/src/fx/ui/countdown.js";
import * as COMBO from "/home/user/patch-gg/pixelfx/src/fx/ui/combo-counter.js";
import * as CONFETTI from "/home/user/patch-gg/pixelfx/src/fx/ui/confetti.js";
import * as COIN from "/home/user/patch-gg/pixelfx/src/fx/pickups/coin-spin.js";
import * as SHIELD from "/home/user/patch-gg/pixelfx/src/fx/holy/divine-shield.js";
import * as SPARK from "/home/user/patch-gg/pixelfx/src/fx/impacts/hit-spark.js";
import * as ZAP from "/home/user/patch-gg/pixelfx/src/fx/lightning/zap-hit.js";
import { buzz, deviceLang, initDevice } from "./device.js";
import { makeProgress } from "./progress.js";
import { custom } from "./custom.js";
import { makeEngine } from "./engine.js";

const $ = (id) => document.getElementById(id);
const cv = $("cv"), ctx = cv.getContext("2d"), cab = $("cab");
const off = document.createElement("canvas"), octx = off.getContext("2d");
const W = 240;
let H = 420, K = 2, F = null, IMG = null;
const R0 = Math.random, rnd = (a, b) => a + R0() * (b - a), pick = (a) => a[(R0() * a.length) | 0];
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const h = hex;

// ---------- palettes
const PAL = {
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
const C = Object.fromEntries(Object.entries({
  sun: "#fff2c4", sunGlow: "#ffb860", haze: "#e9c4a0", haze2: "#dcb08c", pine: "#2c5130", pineL: "#4a7a40", trunk: "#5a3e2a",
  walk: "#cfc4b0", walkL: "#b8ad98", curb: "#e4dccb", road: "#55525a", roadD: "#47444c", roadL: "#625f68", dash: "#efe9da",
  car: "#c8312f", carD: "#8a1f1d", carL: "#ec5a4a", glass: "#9fd4e8", glassL: "#dff4fb", tire: "#1a1a20", hub: "#a8aeb6",
  bumper: "#9a9aa2", head: "#fff1b0", tail: "#ff3a2a", poo: "#f4f4ea", pooD: "#9a9a84", ink: "#1a1214", white: "#ffffff",
  cream: "#fff4dc", gold: "#ffd860", plaque: "#efe9dc", plaqueB: "#8c8474", plaqueT: "#2a2622", shadow: "#1c1418",
  hud: "#2b1410", red: "#c8202a", metroW: "#f4f4f4", pole: "#3a3a42", bin: "#3d6a3a", binD: "#2c4f2b", bag: "#22222a",
}).map(([k, v]) => [k, h(v)]));
const SKY = ["#5e9ad6", "#6fa6da", "#82b2de", "#98bfe0", "#b2cbdc", "#d0d2cc", "#ead6b8", "#ffd6a0"].map(h);
const BC = [["#e0a94a", "#b9812c"], ["#d0703f", "#a3522a"], ["#ecc77d", "#c29b52"], ["#e39a73", "#b9714f"], ["#d9b38c", "#ad8763"], ["#c98a5a", "#9e643a"]].map((p) => p.map(h));
const SH = ["#3f6e4f", "#5b7e3a", "#7a4a2c", "#4f6f7a", "#3a5a40"].map(h);
const SHOPS = [["BAR", "#1f4a35"], ["PIZZA", "#7a1f1a"], ["TABACCHI", "#1d2a52"], ["FARMACIA", "#1f5a3a"], ["FORNO", "#6a3a1a"], ["", ""], ["", ""]].map(([t, c]) => [t, c && h(c)]);
const AWN = [["#2f7a4a", "#f0ead8"], ["#b8322a", "#f0ead8"], ["#2a4a8a", "#f0ead8"], ["#c99a2a", "#f0ead8"]].map((p) => p.map(h));
const PARKC = [["#f0f0ec", "#b8b8b4"], ["#2a2a30", "#141418"], ["#8a8e96", "#5e626a"], ["#c8c4b8", "#949084"], ["#3a5a8a", "#263e62"], ["#8a2020", "#5a1212"], ["#d8c050", "#a08a30"], ["#5a7a4a", "#3c5432"], ["#e07a30", "#a8541c"]].map((p) => p.map(h));
const SCOOT = ["#d84a3a", "#3a8ad8", "#f0f0e8", "#7ac04a", "#f0c030"].map(h);

// ---------- layout (from the bottom)
const Y = {
  get base() { return H - 104; }, get road() { return H - 86; }, get front() { return H - 16; },
  get dash() { return H - 52; }, get car() { return Math.round(laneBase(0) + (laneBase(1) - laneBase(0)) * car.lf); }, get carTop() { return this.car - CARS[SAVE.car].h; },
};

const laneBase = (l) => (l ? H - 55 : H - 22);
const landY = (l) => laneBase(l) - 4;
const carLane = () => (car.lf >= 0.5 ? 1 : 0);

// ---------- sizing
function resize() {
  const vw = innerWidth, vh = innerHeight;
  let cw = vw, ch = vh, boxed = false;
  if (vw / vh > 0.66) { boxed = true; ch = vh - 24; cw = Math.round(ch * 0.5625); }
  H = Math.round(clamp((W * ch) / cw, 400, 520));
  const fitH = Math.round((cw * H) / W);
  if (fitH > ch) cw = Math.round((ch * W) / H); else ch = fitH;
  cab.style.width = cw + "px"; cab.style.height = ch + "px";
  cab.classList.toggle("boxed", boxed);
  K = Math.max(1, Math.round((cw * (devicePixelRatio || 1)) / W));
  cv.width = W * K; cv.height = H * K;
  off.width = W; off.height = H;
  F = createFrame(W, H); IMG = new ImageData(W, H);
  ctx.imageSmoothingEnabled = false;
}

// ---------- drawing helpers: direct opaque fills into the frame, and the pixelfx painter for the rest
// RMAP: a colour swap used while the player's vehicle is drawn in its workshop paint (see custom.js)
let RMAP = null;
function R(x, y, w, hh, c) {
  if (RMAP) c = RMAP.get(c) ?? c;
  x = Math.round(x); y = Math.round(y);
  const FW = F.w, x0 = Math.max(0, x), x1 = Math.min(FW, x + Math.round(w)), y0 = Math.max(0, y), y1 = Math.min(F.h, y + Math.round(hh));
  if (x1 <= x0) return;
  const B = F.color;
  for (let yy = y0; yy < y1; yy++) B.fill(c, yy * FW + x0, yy * FW + x1);
  if (EMIT) for (let yy = y0; yy < y1; yy++) EM.fill(c, yy * FW + x0, yy * FW + x1);
}
// emissive pixels (lit windows, lamps, traffic lights) skip the night tint while nothing has drawn over them
let EMIT = false, EM = new Uint32Array(1);
function lit(f) { EMIT = true; f(); EMIT = false; }
const P = () => painterFor(F).place(0, 0);

// ---------- save: coins, upgrades and cars, kept in this browser
const SAVE = { coins: 0, up: { repel: 0, wipers: 0, glass: 0, magnet: 0, piggy: 0 }, umb: 0, cars: ["red", "jeep"], car: "red" };
try { const s = JSON.parse(localStorage.getItem("piccioni-save") || "null"); if (s) { Object.assign(SAVE, s); SAVE.up = Object.assign({ repel: 0, wipers: 0, glass: 0, magnet: 0, piggy: 0 }, s.up); } } catch (e) {}
const store = () => { try { localStorage.setItem("piccioni-save", JSON.stringify(SAVE)); } catch (e) {} };
const UPG = [
  { id: "repel", cost: [60, 160, 360] },
  { id: "wipers", cost: [80, 200, 420] },
  { id: "glass", cost: [180, 480] },
  { id: "magnet", cost: [50, 130, 300] },
  { id: "piggy", cost: [150, 420] },
];
const REPEL = [0, 0.2, 0.35, 0.5], WIPE = [0, 45, 32, 20], MAGNET = [0, 32, 56, 84], PIGGY = [1, 1.5, 2];
const UMB_COST = 50, UMB_MAX = 5;
// ---------- the cars: hw is half the width that droppings hit, h the height of the roof
const CARS = {
  red: { cost: 0, hw: 19, h: 26, steer: 1, lives: 0, coins: 1, draw: drawRed },
  jeep: { cost: 0, hw: 21, h: 31, steer: 0.85, lives: 1, coins: 1, draw: drawJeep },
  micro: { cost: 350, hw: 14, h: 28, steer: 1.25, lives: 0, coins: 1, draw: drawMicro },
  cabrio: { cost: 650, hw: 18, h: 23, steer: 1.15, lives: 0, coins: 1.5, draw: drawCabrio },
  // two-wheelers: narrow and quick to steer, but no glass, so one splat fewer (on the rider's helmet)
  scoot: { cost: 300, hw: 11, h: 38, steer: 1.9, lives: -1, coins: 1, bike: 1, draw: drawScoot },
  maxi: { cost: 500, hw: 13, h: 37, steer: 1.6, lives: -1, coins: 1.25, bike: 1, draw: drawMaxi },
  guzzi: { cost: 850, hw: 13, h: 38, steer: 1.75, lives: -1, coins: 1, bike: 1, offroad: 1, draw: drawGuzzi },
};
if (!CARS[SAVE.car]) SAVE.car = "red";
const curCar = () => CARS[SAVE.car];
// SAVE.zone: the furthest zone reached (unlocked as a start); SAVE.start: the zone chosen on the title screen
const startZone = () => clamp(SAVE.start | 0, 0, SAVE.zone | 0);
let maxLives = 3, runCoins = 0, wipeT = 0, shieldHits = 0, shieldFx = null, coinT = 3;
// the road shield (scudo): a power-up found on the road; for SCUDO_T seconds nothing can hurt the car
const SCUDO_T = 8;
let scudoT = 0, scudoAt = 450, scudoFx = null, scudoTick = 0;
// the turbo: a Roman moka pot found on the road. For TURBO_T seconds you go TURBO_K times faster and every metre
// counts double; droppings are blown off by the wind and potholes are jumped, but hitting traffic ends it
// (no damage, just a screech). With the shield on as well, the shield takes the knocks and the turbo keeps going.
const TURBO_T = 6, TURBO_K = 1.6;
let turboT = 0, turboAt = 700, turboTick = 0, turboM = 0, turboGain = 0, turboPop = 0;
const coinFx = createFx(COIN, { seed: 3 });

// ---------- state
let st = "title", t = 0, scroll = 0, speed = 40, meters = 0, bonus = 0, lives = 3, inv = 0, shake = 0;
let dodged = 0, streak = 0, cornetti = 0, splatFx = null, dieT = 0, countT = 0, paused = false, best = 0;
let birds = [], poops = [], decals = [], items = [], bldgs = [], far = [], props = [], trees = [], tLast = 30, fxs = [], pops = [];
let spawnT = 0.5, itemT = 10, bLast = -20, fLast = -30, pLast = 0, seg = "", keyDir = 0, flockAt = 400;
let tod0 = 0, rain = 0, rainOn = false, wxAt = 400, washT = 7, washAt = 600, shineT = 0, lightAt = 350, todName = "day", NIGHT = 0, SUNSET = 0;
const car = { x: W / 2, tx: W / 2, splats: [], wheel: 0, lane: 0, lf: 0, hop: 0 };
let obs = [], obsT = 5;
try { best = +localStorage.getItem("piccioni-best") || 0; } catch (e) {}

function addFx(mod, o, layer = "top", rx = null) {
  const fx = createFx(mod, o);
  fxs.push({ fx, layer, rx });
  return fx;
}

// ---------- world generation: what is built depends on the zone being driven through
function mkB(x) {
  const [c, d] = pick(BC), maxH = Math.min(190, H - 104 - 150);
  return { x, w: rnd(50, 84) | 0, h: rnd(100, Math.max(110, maxH)) | 0, c, d, sh: pick(SH), bal: R0() < 0.6, shop: pick(SHOPS), awn: pick(AWN), ant: R0() < 0.65, s: (R0() * 99) | 0 };
}
// one landmark per visit to a zone (the Vittoriano, the Colosseum, the Synagogue), soon after it starts
let landmark = "";
const visitKey = () => Math.floor((meters + zoneOff) / ZCYCLE) + ":" + zoneCur;
function mkZoneB(x, z) {
  const s = (R0() * 99) | 0, maxH = Math.min(150, H - 104 - 170);
  const lm = landmark !== visitKey() && (st === "title" || zoneAt(meters)[1] > 60);
  if (z === "tevere") {
    // across the river: the far bank's houses, low and hazy, and now and then a bridge or the Synagogue's square dome
    if (lm) { landmark = visitKey(); return { x, k: "sinag", w: 70, h: 92, s }; }
    if (R0() < 0.16) return { x, k: "bridge", w: 96, h: 40, s };
    const [c, d] = pick(BC);
    return { x, k: "bank", w: rnd(34, 56) | 0, h: rnd(38, 74) | 0, c, d, sh: pick(SH), s };
  }
  if (z === "venezia") {
    if (lm) { landmark = visitKey(); return { x, k: "vitt", w: 196, h: Math.min(150, maxH + 20), s }; }
    if (R0() < 0.18) return { x, k: "col", w: 26, h: Math.min(140, maxH + 10), s };
    return { x, k: "palazzo", w: rnd(64, 96) | 0, h: rnd(90, Math.max(96, maxH)) | 0, c: pick([h("#c89a6a"), h("#b8805a"), h("#d4b088"), h("#c07a52")]), s };
  }
  // fori
  if (lm) { landmark = visitKey(); return { x, k: "colos", w: 190, h: Math.min(140, maxH + 10), s }; }
  if (R0() < 0.4) return { x, k: "cols", w: rnd(44, 70) | 0, h: rnd(60, 96) | 0, s };
  return { x, k: "ruin", w: rnd(46, 80) | 0, h: rnd(40, 88) | 0, s };
}
function gen() {
  const bs = scroll * 0.55, fs = scroll * 0.2, z = ZID();
  while (bLast < bs + W + 30) {
    const b = z === "monte" ? mkB(bLast) : mkZoneB(bLast, z);
    bldgs.push(b); bLast += b.w + (z === "monte" && R0() < 0.3 ? rnd(6, 18) | 0 : z === "fori" || z === "venezia" ? rnd(4, 20) | 0 : 0);
  }
  bldgs = bldgs.filter((b) => b.x + b.w > bs - 6);
  while (fLast < fs + W + 40) {
    // the far skyline: hazy blocks and umbrella pines; St Peter's dome behind the river, church domes in the centre
    // St Peter's only once per visit; the centre's church domes now and then, never side by side
    const dome = z === "tevere" ? domeKey !== visitKey() && (st === "title" || fLast > fs + W * 0.6) : z === "venezia" && R0() < 0.07 && !far.slice(-3).some((f) => f.k === "dome");
    if (dome && z === "tevere") domeKey = visitKey();
    far.push({ x: fLast, k: dome ? (z === "tevere" ? "cupola" : "dome") : R0() < (z === "fori" ? 0.25 : 0.45) ? "haze" : "pine", h: rnd(110, 210) | 0, w: rnd(30, 60) | 0 });
    fLast += dome ? 60 : rnd(16, 38);
  }
  far = far.filter((f) => f.x > fs - 70);
  while (pLast < scroll + W + 40) {
    let k;
    if (z === "tevere") k = pick(["lamp", "lamp", "parked", "parked", "scooter", "bus", "parked"]);
    else if (z === "venezia") k = vigileKey !== visitKey() && pLast > scroll + W ? "vigile" : pick(["lamp", "lamp", "tourists", "bin", "bus", "tourists", "scooter"]);
    else if (z === "fori") k = R0() < 0.12 ? "centurion" : pick(["lamp", "tourists", "tourists", "bin", "lamp", "fence", "fence"]);
    else k = R0() < 0.35 ? "lamp" : pick(["bin", "scooter", "lamp", "bus", "bush", "scooter", "parked", "parked", "parked"]);
    if (k === "vigile") vigileKey = visitKey();
    props.push({ x: pLast, k, c: pick(SCOOT), pc: pick(PARKC), tk: R0() < 0.3, top: R0() < 0.4, s: (R0() * 999) | 0 }); pLast += rnd(34, 74) + (k === "parked" ? 30 : k === "vigile" ? 40 : 0);
  }
  props = props.filter((p) => p.x > scroll - 60);
  const ts = scroll * TREE_PAR;
  while (tLast < ts + W + 80) {
    // plane trees all along the Tiber (where the starlings roost), pines on the Fori, a few pines in Piazza Venezia
    const k = z === "tevere" ? "plane" : z === "fori" ? "pine" : z === "venezia" ? "pine" : R0() < 0.6 ? "pine" : "plane";
    trees.push({ x: tLast, k, top: rnd(22, 64) | 0, lean: k === "pine" ? rnd(-14, 14) : rnd(-3, 3), rw: k === "pine" ? rnd(30, 46) : rnd(20, 28), fork: R0() < 0.5, s: (R0() * 999) | 0 });
    tLast += (z === "tevere" ? rnd(60, 100) : z === "venezia" ? rnd(180, 300) : rnd(85, 160)) | 0;
  }
  trees = trees.filter((t) => t.x > ts - 80);
}
let vigileKey = "", domeKey = "";
// ---------- zones of Rome, one after the other along a run, then round again. Each is famous for its birds:
// home (Montesacro: Prati Fiscali and Jonio), the starlings of the Lungotevere, the pigeons of Piazza Venezia
// and the seagulls of the Fori Imperiali. Reaching a zone unlocks it as a starting point on the title screen.
const ZONES = [
  { id: "monte", len: 1300 },
  { id: "tevere", len: 1100, name: "LUNGOTEVERE DE' CENCI" },
  { id: "venezia", len: 1100, name: "PIAZZA VENEZIA" },
  { id: "fori", len: 1100, name: "VIA DEI FORI IMPERIALI" },
];
const ZCYCLE = ZONES.reduce((a, z) => a + z.len, 0);
const zoneStart = (i) => ZONES.slice(0, i).reduce((a, z) => a + z.len, 0);
// zoneOff shifts the run onto the zone it starts from (or where the debug menu jumped to)
let zoneOff = 0, zoneCur = 0, zonePrev = 0, zoneEdge = -1e9;
function zoneAt(m) {
  let r = (((m + zoneOff) % ZCYCLE) + ZCYCLE) % ZCYCLE;
  for (let i = 0; i < ZONES.length; i++) { if (r < ZONES[i].len) return [i, r]; r -= ZONES[i].len; }
  return [0, 0];
}
const zoneIdx = (m) => zoneAt(m)[0];
const ZID = () => ZONES[zoneCur].id;
const streetOf = (m) => { const [i, r] = zoneAt(m); return i ? ZONES[i].name : r < 900 ? "VIA DEI PRATI FISCALI" : "VIALE JONIO"; };
// the zone of something on screen: what came before the zone edge (where the new zone came into view) is the old zone
const zoneAtX = (wx) => (wx < zoneEdge ? zonePrev : zoneCur);
// start the world over in the current zone (on the title screen, at the start of a run, from the debug menu)
function regenWorld() {
  bldgs = []; far = []; props = []; trees = [];
  bLast = scroll * 0.55 - 20; fLast = scroll * 0.2 - 30; pLast = scroll - 20; tLast = scroll * TREE_PAR - 40 + rnd(0, 60);
  zonePrev = zoneCur; zoneEdge = -1e9; landmark = ""; vigileKey = ""; domeKey = "";
  gen();
}

// ---------- spawning
function spawnBird(fromFlock, forceGull, forceStar) {
  // which bird depends on the zone: starlings on the Lungotevere, only pigeons in Piazza Venezia, gulls on the Fori
  const z = ZID(), star = !forceGull && (forceStar || (z === "tevere" && R0() < (fromFlock ? 0.85 : 0.55)));
  const gull = !star && (forceGull || (z === "fori" ? R0() < 0.6 : z !== "venezia" && meters > 350 && R0() < Math.min(0.3, meters / 3000)));
  const dir = R0() < 0.5 ? 1 : -1, sp = rnd(34, 62) * (gull ? 0.8 : 1);
  const y0 = rnd(44, Math.max(80, H - 210));
  const b = {
    x: dir > 0 ? -24 : W + 24, y0, y: y0, vx: dir * sp, ph: rnd(0, 6), gull, dropT: rnd(0.4, 1.4), tries: 0, aim: false,
    star, fx: createFx(BIRD, { palette: gull ? PAL.gull : star ? PAL.starling : PAL.pigeon, breast: gull ? PAL.gullBreast : star ? PAL.starBreast : PAL.pigeonNeck, flip: dir < 0, seed: (R0() * 999) | 0 }),
  };
  b.fx.update(rnd(0, 2.4));
  if (fromFlock) b.x = dir > 0 ? rnd(-90, -20) : rnd(W + 20, W + 90);
  birds.push(b);
}
function schedule(b) {
  const playing = st === "play";
  b.aim = playing && R0() < Math.min(0.8, 0.2 + meters / 1800) * DF().aim;
  b.dropT = rnd(0.9, 2.2) * (b.gull ? 1.3 : b.star ? 0.8 : 1); b.tries = 0;
}
function drop(b) {
  const lane = b.aim ? car.lane : R0() < 0.5 ? 0 : 1;
  poops.push({ x: b.x + (b.vx > 0 ? -3 : 3), y: b.y + 8, vx: b.vx * 0.3, vy: 18, big: b.gull, star: b.star, lane, gy: landY(lane) });
  if (b.gull && st === "play") SND.whistle();
  schedule(b);
}
function spawnItem() {
  const k = lives < maxLives && R0() < 0.65 ? "sponge" : "cornetto";
  // (internal id "cornetto": the pickup is now a maritozzo, rarer than the cornetto was)
  if (k === "cornetto" && R0() < 0.6) return;
  items.push({ x: scroll + W + 20, k, ph: rnd(0, 6), lane: R0() < 0.5 ? 0 : 1 });
}

// ---------- audio: Web Audio only (no files). Sound effects + an original chiptune tarantella.
// Phones only allow audio after a touch, so the context is created/unlocked on the first tap anywhere.
// audioMode: 0 = music + effects, 1 = effects only, 2 = off. Remembered in localStorage.
let AC = null, master = null, sfxBus = null, musBus = null, NB = null, audioMode = 0;
try { const m = localStorage.getItem("piccioni-audio"); if (m !== null) audioMode = clamp(+m | 0, 0, 2); } catch (e) {}
const sfxOn = () => audioMode < 2, musicOn = () => audioMode === 0;
function initAudio() {
  try {
    if (!AC) {
      try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
      AC = new (window.AudioContext || window.webkitAudioContext)();
      const comp = AC.createDynamicsCompressor();
      master = AC.createGain(); master.gain.value = 0.9; master.connect(comp).connect(AC.destination);
      sfxBus = AC.createGain(); sfxBus.connect(master);
      musBus = AC.createGain(); musBus.gain.value = 0.5; musBus.connect(master);
      const n = AC.sampleRate; NB = AC.createBuffer(1, n, n); const d = NB.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    if (AC.state !== "running") {
      AC.resume?.();
      const s = AC.createBufferSource(); s.buffer = AC.createBuffer(1, 1, 22050); s.connect(AC.destination); s.start(0);
    }
  } catch (e) { AC = null; }
}
for (const ev of ["pointerdown", "touchend", "keydown"]) addEventListener(ev, initAudio, { passive: true });
function tone(f0, f1, dur, type = "square", vol = 0.08, when = 0, bus) {
  if (!AC || !sfxOn()) return;
  const t0 = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g).connect(bus || sfxBus); o.start(t0); o.stop(t0 + dur + 0.02);
}
function noise(dur, vol = 0.25, freq = 900, when = 0, ftype = "lowpass") {
  if (!AC || !sfxOn()) return;
  const t0 = AC.currentTime + when, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  f.type = ftype; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  s.buffer = NB; s.connect(f).connect(g).connect(sfxBus); s.start(t0, R0() * 0.5); s.stop(t0 + dur + 0.02);
}
// a car horn: two detuned square waves through a lowpass, so it sounds like a horn and not a beep
function honk(f, dur, vol = 0.05, when = 0) {
  if (!AC || !sfxOn()) return;
  const t0 = AC.currentTime + when, f1 = AC.createBiquadFilter(), g = AC.createGain();
  f1.type = "lowpass"; f1.frequency.value = f * 4;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  g.gain.setValueAtTime(vol, t0 + dur - 0.03); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  f1.connect(g).connect(sfxBus);
  for (const m of [1, 1.26]) { const o = AC.createOscillator(); o.type = "square"; o.frequency.value = f * m; o.connect(f1); o.start(t0); o.stop(t0 + dur + 0.02); }
}
const SND = {
  splat: () => { noise(0.35, 0.4, 700); noise(0.08, 0.25, 2500, 0.02, "bandpass"); tone(220, 60, 0.25, "sawtooth", 0.05); },
  plop: () => noise(0.1, 0.1, 1400),
  horn: () => { honk(392, 0.14, 0.05); honk(392, 0.22, 0.05, 0.18); },
  coin: () => { tone(988, 988, 0.06, "square", 0.035); tone(1319, 1319, 0.16, "square", 0.035, 0.06); },
  pick: () => { tone(660, 990, 0.09, "square", 0.05); tone(990, 1320, 0.12, "square", 0.05, 0.08); },
  sponge: () => { tone(900, 1700, 0.07, "sine", 0.07); tone(1100, 2000, 0.08, "sine", 0.06, 0.09); noise(0.15, 0.08, 3000, 0.02, "highpass"); },
  cornetto: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.1, "square", 0.045, i * 0.07)); },
  combo: () => { tone(523, 523, 0.08, "square", 0.05); tone(659, 659, 0.08, "square", 0.05, 0.08); tone(784, 784, 0.14, "square", 0.05, 0.16); },
  beep: (hi) => tone(hi ? 880 : 440, hi ? 880 : 440, hi ? 0.3 : 0.12, "square", 0.05),
  crash: () => { noise(0.35, 0.45, 320); noise(0.12, 0.2, 4000, 0.03, "highpass"); tone(140, 50, 0.3, "square", 0.06); },
  hole: () => { tone(120, 45, 0.25, "sine", 0.18); noise(0.18, 0.3, 250); tone(300, 200, 0.06, "square", 0.03, 0.12); },
  lane: () => tone(300, 600, 0.08, "triangle", 0.04),
  coo: () => { for (let i = 0; i < 3; i++) { tone(430, 330, 0.18, "sine", 0.06, i * 0.24); tone(350, 300, 0.12, "sine", 0.04, i * 0.24 + 0.12); } },
  whistle: () => tone(2000, 700, 0.35, "sine", 0.012),
  carHonk: () => { honk(rnd(380, 470), 0.12, 0.035); if (R0() < 0.6) honk(rnd(380, 470), 0.2, 0.035, 0.16); },
  busHonk: () => { honk(175, 0.5, 0.045); noise(0.4, 0.06, 5000, 0.55, "highpass"); },
  shield: () => { tone(1200, 600, 0.12, "triangle", 0.05); noise(0.06, 0.08, 3000, 0, "highpass"); },
  buy: () => { tone(1568, 1568, 0.05, "square", 0.04); tone(2093, 2093, 0.05, "square", 0.04, 0.06); noise(0.15, 0.1, 6000, 0.1, "highpass"); [988, 1319].forEach((f, i) => tone(f, f, 0.12, "square", 0.04, 0.12 + i * 0.08)); },
  over: () => { [392, 370, 349, 330].forEach((f, i) => tone(f, f * (i === 3 ? 0.5 : 1), i === 3 ? 0.8 : 0.22, "square", 0.05, i * 0.26)); },
  fanfare: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, i === 5 ? 0.5 : 0.12, "square", 0.05, 0.3 + i * (i < 4 ? 0.1 : 0.15))); },
  click: () => tone(1200, 1200, 0.03, "square", 0.03),
  brake: () => { noise(0.5, 0.12, 3500, 0, "bandpass"); tone(1500, 1100, 0.45, "sawtooth", 0.012); },
  moto: () => { honk(640, 0.07, 0.03); honk(640, 0.07, 0.03, 0.1); },
  ding: () => { tone(1319, 1319, 0.35, "sine", 0.06); tone(1047, 1047, 0.5, "sine", 0.06, 0.28); },
  wash: () => { noise(1.1, 0.16, 1100, 0, "bandpass"); noise(0.9, 0.08, 5000, 0.1, "highpass"); for (let i = 0; i < 7; i++) tone(rnd(700, 1400), rnd(1500, 2600), 0.06, "sine", 0.035, 0.12 + i * 0.11); },
  shine: () => { [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, f, 0.12, "triangle", 0.035, i * 0.06)); },
  scudo: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f * 1.01, 0.12, "triangle", 0.06, i * 0.06)); tone(262, 523, 0.5, "square", 0.03, 0.05); noise(0.5, 0.06, 6000, 0.1, "highpass"); },
  ting: () => { tone(2400, 1800, 0.18, "triangle", 0.05); tone(3200, 2600, 0.1, "sine", 0.03, 0.02); },
  bonk: () => { tone(1600, 900, 0.15, "triangle", 0.06); noise(0.18, 0.18, 900); tone(200, 120, 0.15, "square", 0.04); },
  scudoTick: () => tone(1760, 1760, 0.04, "triangle", 0.035),
  turbo: () => { tone(110, 880, 0.55, "sawtooth", 0.035); tone(220, 1760, 0.5, "square", 0.02, 0.05); noise(0.6, 0.12, 2500, 0, "bandpass"); [784, 1047, 1568].forEach((f, i) => tone(f, f, 0.08, "square", 0.035, 0.45 + i * 0.06)); },
  turboTick: () => tone(1175, 1175, 0.04, "square", 0.03),
  turboEnd: () => { tone(700, 140, 0.45, "sawtooth", 0.03); noise(0.3, 0.08, 1200, 0, "bandpass"); },
  whoosh: () => noise(0.18, 0.1, 1800, 0, "bandpass"),
  scudoEnd: () => { [1047, 784, 523].forEach((f, i) => tone(f, f * 0.98, 0.12, "triangle", 0.05, i * 0.08)); },
  // a chattering of starlings, and a seagull's laugh
  chirp: () => { for (let i = 0; i < 9; i++) { const f = rnd(2600, 4200); tone(f, f * rnd(0.7, 1.3), 0.05, "sine", 0.02, i * 0.06 + rnd(0, 0.03)); } },
  gull: () => { for (let i = 0; i < 4; i++) tone(1300 - i * 60, 700, 0.16, "sawtooth", 0.018, i * 0.19); },
  kick: () => { noise(0.2, 0.3, 1800, 0, "bandpass"); [900, 700, 1100].forEach((f, i) => tone(f, f * 0.8, 0.05, "square", 0.03, i * 0.05)); },
};

let rainSrc = null, rainGain = null;
function rainSound(k) {
  if (!AC) return;
  if (!rainSrc && k > 0.01) {
    rainSrc = AC.createBufferSource(); rainSrc.buffer = NB; rainSrc.loop = true;
    const hp = AC.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 900;
    const lp = AC.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 7000;
    rainGain = AC.createGain(); rainGain.gain.value = 0;
    rainSrc.connect(hp).connect(lp).connect(rainGain).connect(sfxBus); rainSrc.start();
  }
  if (rainGain) rainGain.gain.setTargetAtTime(sfxOn() && !paused ? 0.07 * k : 0, AC.currentTime, 0.2);
}
// the turbo's engine roar: a low buzz that follows the speed while the turbo lasts
let humOsc = null, humGain = null;
function turboSound(on) {
  if (!AC) return;
  if (!humOsc && on) {
    humOsc = AC.createOscillator(); humOsc.type = "sawtooth";
    const lp = AC.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 700;
    humGain = AC.createGain(); humGain.gain.value = 0;
    humOsc.connect(lp).connect(humGain).connect(sfxBus); humOsc.start();
  }
  if (!humOsc) return;
  humOsc.frequency.setTargetAtTime(50 + speed * 0.35, AC.currentTime, 0.1);
  humGain.gain.setTargetAtTime(on && sfxOn() && !paused && !ENG.on() ? 0.035 : 0, AC.currentTime, 0.08);
}
// ---------- music: original chiptune in A minor, tarantella-flavoured. Lead square, triangle bass, noise drums.
// "." = rest, "-" = hold the previous note. 8 eighth notes per bar, 16 bars: A (minor) then B (relative major).
const LEAD = (
  "A4 - C5 E5 A5 - E5 C5 | D5 - F5 A5 G5 F5 E5 D5 | E5 - G#4 B4 E5 - D5 C5 | B4 C5 D5 B4 E5 - - . |" +
  "A4 - C5 E5 A5 - B5 C6 | B5 A5 G5 F5 E5 - D5 E5 | F5 E5 D5 C5 B4 - E5 G#5 | A5 - E5 - A4 - . . |" +
  "C5 E5 G5 E5 C6 - G5 E5 | F5 A5 C6 A5 F5 - E5 D5 | G4 B4 D5 G5 F5 E5 D5 B4 | C5 - E5 - G5 - - . |" +
  "A4 C5 E5 A5 G5 F5 E5 D5 | D5 F5 A5 F5 D5 - C5 B4 | E5 - B4 E5 G#5 - B5 G#5 | A5 - - - E5 - . ."
).replace(/\|/g, " ").trim().split(/\s+/);
const BASS = ["A2", "D3", "E2", "E2", "A2", "C3", "D3 E2", "A2", "C3", "F2", "G2", "C3", "A2", "D3", "E2", "A2"];
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = (n) => 12 * (+n[n.length - 1] + 1) + NOTE[n[0]] + (n[1] === "#" ? 1 : 0);
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
let musOn = false, musStep = 0, musNext = 0, musTimer = 0;
function mVoice(f, t, dur, type, vol) {
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(musBus); o.start(t); o.stop(t + dur + 0.02);
}
function mDrum(k, t) {
  if (k === "kick") {
    const o = AC.createOscillator(), g = AC.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12);
    g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    o.connect(g).connect(musBus); o.start(t); o.stop(t + 0.17); return;
  }
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), d = k === "snare" ? 0.12 : 0.04;
  f.type = k === "snare" ? "bandpass" : "highpass"; f.frequency.value = k === "snare" ? 1800 : 7000;
  g.gain.setValueAtTime(k === "snare" ? 0.18 : 0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
  s.buffer = NB; s.connect(f).connect(g).connect(musBus); s.start(t, R0() * 0.5); s.stop(t + d + 0.02);
}
function musTick() {
  if (!AC || !musOn) return;
  // a little faster the further you drive
  const sp = 60 / (144 + Math.min(36, meters / 120)) / 2 / (turboT > 0 ? 1.2 : 1);
  while (musNext < AC.currentTime + 0.2) {
    const t = musNext, i = musStep % LEAD.length, bar = (i / 8) | 0, st8 = i % 8;
    if (!paused) {
      const n = LEAD[i];
      if (n !== "." && n !== "-") {
        let len = 1; while (LEAD[(i + len) % LEAD.length] === "-") len++;
        mVoice(hz(midi(n)), t, sp * len * 0.92, "square", 0.05);
      }
      const roots = BASS[bar].split(" "), r = midi(roots[st8 < 4 ? 0 : roots.length - 1]);
      const bn = [r, null, r + 12, null, r, null, r + 12, r + 7][st8];
      if (bn !== null) mVoice(hz(bn), t, sp * 0.9, "triangle", 0.16);
      if (st8 % 4 === 0) mDrum("kick", t);
      if (st8 % 4 === 2) mDrum("snare", t);
      if (st8 % 2 === 1 || (bar % 4 === 3 && st8 >= 6)) mDrum("hat", t);
      musStep++;
    }
    musNext += sp;
  }
}
function startMusic() {
  if (!AC || !musicOn()) return;
  if (!musOn) { musOn = true; musStep = 0; musNext = AC.currentTime + 0.05; }
  musBus.gain.cancelScheduledValues(AC.currentTime); musBus.gain.setValueAtTime(0.5, AC.currentTime);
  if (!musTimer) musTimer = setInterval(musTick, 40);
  musTick();
}
function stopMusic(fade = 0.4) {
  musOn = false; clearInterval(musTimer); musTimer = 0;
  if (AC) { const g = musBus.gain, n = AC.currentTime; g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(0, n + fade); }
}
// engine sounds per vehicle (src/engine.js): on the effects bus, ticked every frame from frame()
const ENG = makeEngine({ ac: () => AC, out: () => sfxBus, noise: () => NB, sfx: sfxOn, music: musicOn, lang: () => lang });
document.addEventListener("visibilitychange", () => { if (AC) { if (document.hidden) AC.suspend?.(); else if (st === "play" || st === "count") AC.resume?.(); } });

// ---------- languages: Italian and English, switchable, remembered
const TX = {
  it: {
    aria: "Schermo di gioco: una macchina rossa in una strada di Roma, piccioni in volo",
    c1: "I piccioni di Montesacro hanno puntato la tua macchina appena lavata.",
    c2: "<b>Trascina</b> il dito per andare avanti e indietro, fai <b>swipe su o giù</b> per cambiare corsia (o usa le frecce). Occhio alle ombre, alle buche e al traffico.",
    c3: "Tre cacche sul vetro e hai finito. Prendi una <b>spugna</b> per pulirne una, un <b>maritozzo</b> vale +50 e una pausa caffè.",
    dsRun: "Partita", dsRoad: "Strada, boss ed eventi", dsSound: "Suoni", dsSave: "Salvataggi e progressi", sv_old: "Salvataggio vecchio",
    tutb: "Tutorial", skip: "Salta", tdone: "Pronto? Ora si fa sul serio!",
    opts: "Opzioni", menu: "Menu", o_sound: "Suono e vibrazione", o_lang: "Lingua", o_help: "Aiuto",
    o_helpHint: "Rifai il tutorial guidato quando vuoi. Le regole complete sono anche nella schermata iniziale della prima partita.",
    t0: "<b>Trascina</b> il dito a destra e a sinistra per andare avanti e indietro.",
    t1: "Fai <b>swipe in su</b> per passare alla corsia lontana.",
    t2: "Ora <b>swipe in giù</b> per tornare nella corsia vicina.",
    t3: "Arrivano i piccioni! Guarda l'<b>ombra</b> sulla strada: la cacca cade lì. Spostati e schivane <b>3</b>.",
    t4: "Passa sulle <b>monete</b> per raccoglierle. La <b>spugna</b> pulisce una cacca dal vetro.",
    t5: "<b>Buche</b> e <b>traffico</b> ti rompono il vetro: cambia corsia per evitarli.",
    t6: "Al <b>semaforo rosso</b> ti fermi, ma i piccioni no. Con la <b>pioggia</b> la macchina scivola. Tre cacche sul vetro e hai finito!",
    go: "Guida", again: "Riprova", over: "Spiaccicato!", pause: "Pausa", resume: "Riprendi", fx: "Effetti:",
    dist: "Distanza", dodged: "Schivate", a0: "Audio: tutto", a1: "Audio: effetti", a2: "Audio: spento", best: "Record: ", newBest: "Nuovo record!",
    splat: "SPIACC!", gogo: "VAI!", flock: "STORMO!", clean: "PULITO!", streak: "SCHIVATE",
    shop: "Negozio", back: "Indietro", buy: "Compra", maxed: "Al massimo", pick: "Scegli", using: "In uso", level: "Livello",
    upH: "Upgrade", carH: "Garage", coinsRow: "Monete", total: "Totale", wallet: "Monete: ", have: "Ne hai: ",
    umbPop: "OMBRELLO", repelled: "RESPINTA!", wiped: "TERGI!", hole: "BUCA!", crash: "BANG!", dp: "DOPPIA FILA!", moto: "MOTORINO!", kick: "MONOPATTINO!", red: "ROSSO!", green: "VERDE!", rain: "PIOGGIA!", rainwash: "LA PIOGGIA LAVA!", washSign: "AUTOLAVAGGIO", washPop: "AUTOLAVAGGIO!", washClean: "TUTTO PULITO!", washShine: "SPLENDENTE!", sunset: "TRAMONTO", night: "NOTTE",
    n_repel: "Cera repellente", d_repel: "Le cacche scivolano via: 20%, 35%, 50% di possibilità di respingerle.",
    n_wipers: "Tergicristalli automatici", d_wipers: "Puliscono da soli una cacca ogni 45, 32, 20 secondi.",
    n_glass: "Vetro rinforzato", d_glass: "Un vetro in più per livello: resisti a una botta in più.",
    n_magnet: "Calamita", d_magnet: "Attira monete, spugne e maritozzi nella tua corsia, sempre più da lontano.",
    n_piggy: "Salvadanaio", d_piggy: "Più monete a fine corsa: +50%, poi +100%.",
    n_umb: "Ombrello antipiccione", d_umb: "Usa e getta: alla prossima partita ti para 3 cacche.",
    n_red: "Utilitaria rossa", d_red: "Equilibrata, la macchina di sempre.",
    n_jeep: "Jeep nera", d_jeep: "Alta e robusta, ruota di scorta dietro. +1 vetro, ma è più larga e sterza più piano.",
    n_micro: "Microcar", d_micro: "Piccolissima e scattante: le cacche la prendono di meno.",
    n_cabrio: "Cabrio", d_cabrio: "Scattante e alla moda: +50% monete. Niente tetto, però.",
    n_scoot: "Scooter a ruote alte", d_scoot: "Agilissimo: cambia corsia in un lampo ed è un bersaglio piccolo. Però niente vetro: le cacche finiscono sul casco, e ne regge una in meno.",
    n_maxi: "Maxiscooter", d_maxi: "Comodo e svelto, e col bauletto porti a casa +25% monete. Delicato: regge una cacca in meno.",
    n_guzzi: "Enduro bike", d_guzzi: "Enduro agile e scattante: salta le buche senza farsi niente (+20). Delicata: regge una cacca in meno.",
    jump: "SALTO! +20",
    dbgH: "Debug", dbgClose: "Chiudi",
    dgCheat: "Trucchi", dgGod: "Invincibile", dgInfo: "Info a schermo", dgSpeed: "Velocità",
    dgJump: "Salta avanti", dgEvents: "Forza un evento", dgEvHint: "Se non stai giocando parte una corsa.",
    ev_wash: "Autolavaggio", ev_light: "Semaforo", ev_rain: "Pioggia sì/no", ev_day: "Giorno", ev_sunset: "Tramonto", ev_night: "Notte",
    ev_bus: "Bus", ev_car: "Auto", ev_moto: "Motorino", ev_kick: "Monopattino", ev_dp: "Doppia fila", ev_hole: "Buca",
    ev_flock: "Stormo", ev_gull: "Gabbiano", ev_splat: "Cacca sul vetro", ev_sponge: "Spugna", ev_cornetto: "Maritozzo", ev_coins: "Monete", ev_umb: "Ombrello", ev_tut: "Tutorial",
    dgSave: "Salvataggio", sv_unlock: "Sblocca tutto", sv_wipe: "Azzera upgrade e auto", sv_tut: "Rivedi tutorial", sv_best: "Azzera record", sv_all: "Azzera tutto",
    sv_allQ: "Sicuro? Tocca ancora", dgOff: "Spegni menu debug",
    i_light: "SEMAFORO", i_wash: "LAVAGGIO", i_wx: "METEO", i_flock: "STORMO", i_god: "INVINCIBILE", i_scudo: "SCUDO",
    scudoPop: "SCUDO!", blocked: "PARATA!", ev_scudo: "Scudo",
    turboPop: "TURBO!", turboSub: "PUNTI X2", blown: "VOLATA VIA!", screech: "FRENATA!", ev_turbo: "Turbo", i_turbo: "TURBO",
    zn0: "Montesacro", zn1: "Lungotevere", zn2: "Piazza Venezia", zn3: "Fori Imperiali", zStart: "Da: ",
    zb_monte: "MONTESACRO", zh_monte: "SI TORNA A CASA, TRA PRATI FISCALI E JONIO",
    zb_tevere: "STORNI!", zh_tevere: "LUNGOTEVERE: GUANO SULL'ASFALTO, SI SCIVOLA",
    zb_venezia: "PICCIONI!", zh_venezia: "PIAZZA VENEZIA: PICCIONI OVUNQUE",
    zb_fori: "GABBIANI!", zh_fori: "FORI IMPERIALI: CACCHE GIGANTI E SANPIETRINI",
    zoneNew: "NUOVA PARTENZA SBLOCCATA!", flockS: "STORNI!", holeF: "SANPIETRINO!",
    dgZone: "Vai alla zona", dgZoneHint: "La corsa riparte dall'inizio della zona scelta.", i_zone: "ZONA",
  },
  en: {
    aria: "Game screen: a red car on a Roman street, pigeons overhead",
    c1: "The pigeons of Montesacro have spotted your freshly washed car.",
    c2: "<b>Drag</b> to move forward and back, <b>swipe up or down</b> to change lane (or use the arrow keys). Watch the shadows, the potholes and the traffic.",
    c3: "Three splats on the glass and you're done. Grab a <b>sponge</b> to clean one off, a <b>maritozzo</b> for +50 and a coffee break.",
    dsRun: "Run", dsRoad: "Road, bosses and events", dsSound: "Sounds", dsSave: "Saves and progress", sv_old: "Old save",
    tutb: "Tutorial", skip: "Skip", tdone: "Ready? Now it's for real!",
    opts: "Options", menu: "Menu", o_sound: "Sound and vibration", o_lang: "Language", o_help: "Help",
    o_helpHint: "Replay the guided tutorial whenever you like. The full rules are also on the first home screen you see.",
    t0: "<b>Drag</b> your finger left and right to move forward and back.",
    t1: "<b>Swipe up</b> to move to the far lane.",
    t2: "Now <b>swipe down</b> to come back to the near lane.",
    t3: "Here come the pigeons! Watch the <b>shadow</b> on the road: that's where it lands. Move and dodge <b>3</b>.",
    t4: "Drive over <b>coins</b> to collect them. A <b>sponge</b> cleans one splat off the glass.",
    t5: "<b>Potholes</b> and <b>traffic</b> crack your glass: change lane to avoid them.",
    t6: "At a <b>red light</b> you stop, but the pigeons don't. In the <b>rain</b> the car slides. Three splats on the glass and you're done!",
    go: "Drive", again: "Drive again", over: "Splat!", pause: "Paused", resume: "Resume", fx: "Effects:",
    dist: "Distance", dodged: "Dodged", a0: "Sound: all", a1: "Sound: effects", a2: "Sound: off", best: "Best: ", newBest: "New best!",
    splat: "SPLAT!", gogo: "GO!", flock: "FLOCK!", clean: "CLEAN!", streak: "DODGES",
    shop: "Shop", back: "Back", buy: "Buy", maxed: "Maxed out", pick: "Choose", using: "In use", level: "Level",
    upH: "Upgrades", carH: "Garage", coinsRow: "Coins", total: "Total", wallet: "Coins: ", have: "You have: ",
    umbPop: "UMBRELLA", repelled: "BOUNCED!", wiped: "WIPED!", hole: "POTHOLE!", crash: "BANG!", dp: "DOUBLE PARKED!", moto: "SCOOTER!", kick: "E-SCOOTER!", red: "RED LIGHT!", green: "GREEN!", rain: "RAIN!", rainwash: "RAIN WASH!", washSign: "CAR WASH", washPop: "CAR WASH!", washClean: "ALL CLEAN!", washShine: "SPARKLING!", sunset: "SUNSET", night: "NIGHT",
    n_repel: "Repellent wax", d_repel: "Droppings slide right off: 20%, 35%, 50% chance to bounce them.",
    n_wipers: "Auto wipers", d_wipers: "Clean one splat by themselves every 45, 32, 20 seconds.",
    n_glass: "Tough glass", d_glass: "One more windscreen per level: take one more hit.",
    n_magnet: "Magnet", d_magnet: "Pulls coins, sponges and maritozzi in your lane, from further away each level.",
    n_piggy: "Piggy bank", d_piggy: "More coins at the end of a run: +50%, then +100%.",
    n_umb: "Pigeon umbrella", d_umb: "Single use: blocks 3 droppings in your next run.",
    n_red: "Red runabout", d_red: "Balanced, the classic.",
    n_jeep: "Black 4x4", d_jeep: "Tall and tough, spare wheel on the back. +1 windscreen, but wider and slower to steer.",
    n_micro: "Microcar", d_micro: "Tiny and nippy: droppings hit it less.",
    n_cabrio: "Convertible", d_cabrio: "Nippy and stylish: +50% coins. No roof, though.",
    n_scoot: "High-wheel scooter", d_scoot: "Super agile: changes lane in a flash and makes a small target. No glass though: droppings land on your helmet, and it takes one fewer.",
    n_maxi: "Maxi-scooter", d_maxi: "Comfy and quick, and the top box brings home +25% coins. Fragile: takes one fewer splat.",
    n_guzzi: "Enduro bike", d_guzzi: "Agile, nippy enduro bike: jumps potholes without a scratch (+20). Fragile: takes one fewer splat.",
    jump: "JUMP! +20",
    dbgH: "Debug", dbgClose: "Close",
    dgCheat: "Cheats", dgGod: "Invincible", dgInfo: "On-screen info", dgSpeed: "Speed",
    dgJump: "Jump ahead", dgEvents: "Force an event", dgEvHint: "If you're not playing, a run starts.",
    ev_wash: "Car wash", ev_light: "Traffic light", ev_rain: "Rain on/off", ev_day: "Day", ev_sunset: "Sunset", ev_night: "Night",
    ev_bus: "Bus", ev_car: "Car", ev_moto: "Scooter", ev_kick: "E-scooter", ev_dp: "Double parked", ev_hole: "Pothole",
    ev_flock: "Flock", ev_gull: "Seagull", ev_splat: "Splat on glass", ev_sponge: "Sponge", ev_cornetto: "Maritozzo", ev_coins: "Coins", ev_umb: "Umbrella", ev_tut: "Tutorial",
    dgSave: "Save data", sv_unlock: "Unlock everything", sv_wipe: "Reset upgrades and cars", sv_tut: "Show tutorial again", sv_best: "Reset best", sv_all: "Reset everything",
    sv_allQ: "Sure? Tap again", dgOff: "Turn debug menu off",
    i_light: "LIGHT", i_wash: "WASH", i_wx: "WEATHER", i_flock: "FLOCK", i_god: "INVINCIBLE", i_scudo: "SHIELD",
    scudoPop: "SHIELD!", blocked: "BLOCKED!", ev_scudo: "Shield",
    turboPop: "TURBO!", turboSub: "POINTS X2", blown: "BLOWN AWAY!", screech: "SCREECH!", ev_turbo: "Turbo", i_turbo: "TURBO",
    zn0: "Montesacro", zn1: "Lungotevere", zn2: "Piazza Venezia", zn3: "Fori Imperiali", zStart: "From: ",
    zb_monte: "MONTESACRO", zh_monte: "BACK HOME, PRATI FISCALI AND JONIO",
    zb_tevere: "STARLINGS!", zh_tevere: "LUNGOTEVERE: GUANO ON THE ROAD, IT'S SLIPPERY",
    zb_venezia: "PIGEONS!", zh_venezia: "PIAZZA VENEZIA: PIGEONS EVERYWHERE",
    zb_fori: "SEAGULLS!", zh_fori: "FORI IMPERIALI: GIANT SPLATS AND COBBLES",
    zoneNew: "NEW START UNLOCKED!", flockS: "STARLINGS!", holeF: "LOOSE COBBLE!",
    dgZone: "Go to zone", dgZoneHint: "The run carries on from the start of that zone.", i_zone: "ZONE",
  },
};
let lang = "it";
try { lang = localStorage.getItem("piccioni-lang") || ((navigator.language || "it").toLowerCase().startsWith("it") ? "it" : "en"); } catch (e) {}
if (!TX[lang]) lang = "it";
const L = (k) => TX[lang][k];
function applyLang() {
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll("[data-t]")) el.innerHTML = L(el.dataset.t);
  for (const el of document.querySelectorAll("[data-ta]")) el.setAttribute("aria-label", L(el.dataset.ta));
  for (const el of document.querySelectorAll("[data-l]")) el.classList.toggle("on", el.dataset.l === lang);
  // (the Tutorial button shares the .mute look but is not an audio button)
  for (const m of document.querySelectorAll(".mute:not(.tutb)")) m.textContent = L("a" + audioMode);
  tutShow();
  $("t-best").textContent = best ? L("best") + best : "";
  $("t-card").hidden = tutSeen; // the rules card only until the first tutorial; afterwards the home screen stays compact
  if (st === "over") $("o-best").textContent = lastBest ? L("newBest") : L("best") + best;
  showWallet(); showZone(); deviceLang(lang); showDiff();
  if (!$("shop").hidden) renderShop();
  if (!$("dbg").hidden) dbgRender();
  PROG.lang();
}
function showWallet() {
  $("t-wallet").textContent = L("wallet") + SAVE.coins;
  $("s-coins").textContent = SAVE.coins;
}
// ---------- the shop: upgrades, umbrellas and the garage
// ECONOMY (rebalanced when missions, trophies, passengers, bosses and the workshop arrived): a normal 1 km run earns
// about 60-80 coins (coins on the road + 1 per 25 m, times piggy bank, vehicle and difficulty); daily missions add up
// to 200 a day, trophies about 3,000 once; passengers 16-28 each, bosses 12-20. Prices went up a little to match.
// Saves keep what was already bought.
function carPreview(id) {
  const keep = F, c = document.createElement("canvas");
  F = createFrame(70, 46);
  CU.drawLook(id, painterFor(F).place(0, 0), 36, 41, 0.6);
  const img = new ImageData(70, 46); composite(F, img.data, null);
  F = keep; c.width = 70; c.height = 46; c.getContext("2d").putImageData(img, 0, 0);
  return c;
}
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
function row(name, desc, extra, btnText, can, onBuy, pic) {
  const it = el("div", "item" + (pic ? " pic" : ""));
  if (pic) it.append(pic);
  const tx = el("div", "tx");
  tx.append(el("b", "", name), el("p", "", desc));
  if (extra) tx.append(el("p", "lv", extra));
  const b = el("button", "buy", btnText); b.disabled = !can; b.addEventListener("click", onBuy);
  tx.append(b); it.append(tx);
  return it;
}
function renderShop() {
  const list = $("s-list"), top = list.scrollTop; list.textContent = "";
  showWallet();
  list.append(el("h3", "", L("upH")));
  for (const u of UPG) {
    const lv = SAVE.up[u.id], max = lv >= u.cost.length, cost = u.cost[lv];
    const pips = "\u25A0".repeat(lv) + "\u25A1".repeat(u.cost.length - lv);
    list.append(row(L("n_" + u.id), L("d_" + u.id), L("level") + " " + pips, max ? L("maxed") : L("buy") + " \u00B7 " + cost, !max && SAVE.coins >= cost, () => {
      if (SAVE.up[u.id] >= u.cost.length || SAVE.coins < u.cost[SAVE.up[u.id]]) return;
      SAVE.coins -= u.cost[SAVE.up[u.id]]; SAVE.up[u.id]++; store(); initAudio(); SND.buy(); renderShop();
    }));
  }
  list.append(row(L("n_umb"), L("d_umb"), L("have") + SAVE.umb + "/" + UMB_MAX, SAVE.umb >= UMB_MAX ? L("maxed") : L("buy") + " \u00B7 " + UMB_COST, SAVE.umb < UMB_MAX && SAVE.coins >= UMB_COST, () => {
    if (SAVE.umb >= UMB_MAX || SAVE.coins < UMB_COST) return;
    SAVE.coins -= UMB_COST; SAVE.umb++; store(); initAudio(); SND.buy(); renderShop();
  }));
  list.append(el("h3", "", L("carH")));
  for (const id of Object.keys(CARS)) {
    const c = CARS[id], owned = SAVE.cars.includes(id), using = SAVE.car === id;
    const text = using ? L("using") : owned ? L("pick") : L("buy") + " \u00B7 " + c.cost;
    list.append(row(L("n_" + id), L("d_" + id), "", text, !using && (owned || SAVE.coins >= c.cost), () => {
      if (!SAVE.cars.includes(id)) { if (SAVE.coins < c.cost) return; SAVE.coins -= c.cost; SAVE.cars.push(id); }
      SAVE.car = id; store(); initAudio(); ENG.rev(id); renderShop();
    }, carPreview(id)));
  }
  CU.shop(list);
  list.scrollTop = top;
}
let shopFrom = "title";
function openShop(from) {
  shopFrom = from; $("title").hidden = true; $("over").hidden = true; $("shop").hidden = false;
  $("s-list").scrollTop = 0; renderShop(); $("s-back").focus({ preventScroll: true });
}
function closeShop() {
  $("shop").hidden = true; $(shopFrom).hidden = false;
  if (shopFrom === "over") $("o-wallet").textContent = SAVE.coins;
  showWallet();
}
let lastBest = false;

// ---------- tutorial: shown on the very first drive, and from the menu. Nothing can end the run while it lasts.
let tut = -1, tutT = 0, tutA = 0, tutX = 0, tutN = 0;
let tutSeen = false; try { tutSeen = !!localStorage.getItem("piccioni-tut"); } catch (e) {}
const TUT_STEPS = 7;
function tutShow() {
  const box = $("tut");
  if (tut < 0) { box.hidden = true; return; }
  box.hidden = false;
  $("tut-n").textContent = Math.min(tut + 1, TUT_STEPS) + "/" + TUT_STEPS;
  $("tut-t").innerHTML = tut >= TUT_STEPS ? L("tdone") : L("t" + tut);
}
function tutStep(n) {
  tut = n; tutT = 0; tutA = 0; tutX = car.x; tutN = 0; tutShow();
  if (n > 0) { SND.pick(); addFx(BURST, { x: W / 2, y: 120, palette: PAL.gold, seed: n }); }
  if (n === 4) {
    const ln = car.lane, x0 = scroll + W + 20;
    for (let i = 0; i < 5; i++) items.push({ x: x0 + i * 16, k: "coin", ph: i, lane: ln });
    items.push({ x: x0 + 150, k: "sponge", ph: 0, lane: 1 - ln });
    tutN = runCoins;
  }
  if (n === 5) obs.push({ k: "hole", lane: car.lane, lf: car.lane, x: W + 40, hw: 9, hit: 0 });
}
function startTutorial() {
  initAudio(); stopMusic(0.05); reset(); tod0 = 0;
  $("opts").hidden = true;
  $("title").hidden = true; $("over").hidden = true; $("shop").hidden = true;
  st = "play"; speed = 60; startMusic();
  tutStep(0);
}
function endTutorial() {
  tut = -1; tutShow(); tutSeen = true;
  try { localStorage.setItem("piccioni-tut", "1"); } catch (e) {}
  start();
}
function tutUpdate(dt) {
  tutT += dt;
  if (tut === 0) { tutA += Math.abs(car.x - tutX); tutX = car.x; if (tutA > 70 && tutT > 1) tutStep(1); }
  else if (tut === 1) { if (car.lane === 1 && tutT > 0.6) tutStep(2); }
  else if (tut === 2) { if (car.lane === 0 && tutT > 0.6) { tutStep(3); tutN = dodged; } }
  else if (tut === 3) {
    tutA -= dt;
    if (tutA <= 0 && birds.filter((b) => b.aim).length < 2) { spawnBird(false); const b = birds[birds.length - 1]; b.aim = true; b.dropT = 0.8; tutA = 2.4; }
    if (dodged - tutN >= 3) tutStep(4);
  }
  else if (tut === 4) {
    if (!items.length) { if (runCoins > tutN || tutT > 12) tutStep(5); else tutStep(4); }
  }
  else if (tut === 5) { if (!obs.length && tutT > 1) tutStep(6); }
  else if (tut === 6) { if (tutT > 6) { tut = TUT_STEPS; tutT = 0; tutShow(); SND.combo(); } }
  else if (tut >= TUT_STEPS && tutT > 2) endTutorial();
  if (lives < 1) lives = 1;
}

// ---------- game flow
function reset() {
  birds = []; poops = []; decals = []; items = []; fxs = []; pops = [];
  maxLives = 3 + SAVE.up.glass + curCar().lives + DF().lives;
  tod0 = pick([0, 0, 0.3, 0.52]); rainOn = false; wxAt = rnd(250, 650); washT = 7; lightAt = rnd(300, 450); todName = ""; washAt = rnd(450, 700); shineT = 0;
  meters = 0; bonus = 0; lives = maxLives; inv = 0; dodged = 0; streak = 0; cornetti = 0; splatFx = null; runCoins = 0;
  car.splats = []; car.x = car.tx = W / 2; car.lane = 0; car.lf = 0; car.hop = 0; obs = []; obsT = 5; spawnT = 2.4; itemT = 9; flockAt = 400; seg = ""; coinT = 3.5;
  zoneOff = zoneStart(startZone()); zoneCur = zoneIdx(0); regenWorld();
  wipeT = WIPE[SAVE.up.wipers]; shieldHits = 0; shieldFx = null; scudoT = 0; scudoFx = null; scudoAt = rnd(350, 600);
  turboT = 0; turboM = 0; turboGain = 0; turboAt = rnd(550, 850);
  paxReset();
  actReset();
  if (SAVE.umb > 0) { SAVE.umb--; store(); shieldHits = 3; shieldFx = createFx(SHIELD, { palette: PAL.bubble, seed: 4 }); }
  PROG.runStart();
}
function start() {
  if (!tutSeen && tut < 0) { startTutorial(); return; }
  tut = -1; tutShow();
  initAudio(); stopMusic(0.05); reset();
  $("title").hidden = true; $("over").hidden = true; $("shop").hidden = true;
  st = "count"; countT = 2.25;
  addFx(COUNT, { x: W / 2, y: Math.round(H * 0.4), palette: PAL.countBlue, word: L("gogo"), seed: 5 });
  SND.beep(false); setTimeout(() => SND.beep(false), 730); setTimeout(() => SND.beep(false), 1460); setTimeout(() => { SND.beep(true); SND.horn(); if (st === "play" || st === "count") startMusic(); }, 2200);
}
// back to the home screen from game over (to change the start zone or the difficulty, or open the options)
function toTitle() {
  st = "title"; tut = -1; tutShow();
  birds = []; poops = []; decals = []; items = []; obs = []; pops = []; car.splats = []; meters = 0; turboT = 0; scudoT = 0; scudoFx = null;
  car.x = car.tx = W / 2; car.lane = 0; car.lf = 0; car.hop = 0;
  zoneOff = zoneStart(startZone()); zoneCur = zoneIdx(0); regenWorld();
  for (let i = 0; i < 3; i++) spawnBird(false);
  for (const id of ["over", "shop", "opts"]) $(id).hidden = true;
  $("title").hidden = false; applyLang();
  $("go").focus({ preventScroll: true });
}
function gameOver() {
  st = "over"; stopMusic(0.2); scudoT = 0; scudoFx = null; turboT = 0; turboSound(false);
  paxOver();
  const score = Math.floor(meters) + bonus, isBest = score > best;
  if (isBest) { best = score; try { localStorage.setItem("piccioni-best", String(best)); } catch (e) {} }
  $("o-score").textContent = score;
  $("o-m").textContent = Math.floor(meters) + " m";
  $("o-d").textContent = dodged;
  $("o-c").textContent = cornetti;
  const earned = Math.round((runCoins + Math.floor(meters / 25)) * PIGGY[SAVE.up.piggy] * curCar().coins * DF().coins);
  SAVE.coins += earned; store();
  PROG.runEnd({ score, earned });
  $("o-coins").textContent = "+" + earned;
  $("o-wallet").textContent = SAVE.coins;
  showWallet();
  lastBest = isBest;
  $("o-best").textContent = isBest ? L("newBest") : L("best") + best;
  CU.runOver({ s: score, m: Math.floor(meters), d: dodged, best: isBest, df: diff, px: paxDone });
  $("over").hidden = false;
  $("again").focus({ preventScroll: true });
  if (isBest) SND.fanfare();
  if (isBest) addFx(CONFETTI, { x: W / 2, y: Math.round(H * 0.62), palette: PAL.roma, seed: (R0() * 99) | 0 });
}
function hit(p) {
  if (inv > 0) return;
  if (actHit(p)) return;
  if (scudoT > 0) {
    // the shield shrugs droppings off and leaves the umbrella's charges for later
    shake = 1.5;
    addFx(SPARK, { x: Math.round(p.x), y: Y.carTop - 12, palette: PAL.gold, seed: (R0() * 99) | 0 });
    decals.push({ x: p.x + scroll + (p.x < car.x ? -26 : 26), y: landY(carLane()) + 2, big: p.big });
    SND.ting(); return;
  }
  if (turboT > 0) {
    // at turbo speed the wind blows droppings off the car: they land behind it
    addFx(SPARK, { x: Math.round(p.x), y: Y.carTop - 6, palette: PAL.turbo, seed: (R0() * 99) | 0 });
    decals.push({ x: p.x + scroll - 30, y: landY(carLane()) + 2, big: p.big });
    if (t > turboPop) { turboPop = t + 1.2; pops.push({ x: car.x, y: Y.carTop - 36, s: L("blown"), t: 1, c: h("#ffa830") }); }
    SND.whoosh(); return;
  }
  if (shieldHits > 0) {
    shieldHits--; shake = 2;
    addFx(SPARK, { x: Math.round(p.x), y: Y.carTop - 8, palette: PAL.bubbleSpark, seed: (R0() * 99) | 0 });
    pops.push({ x: car.x, y: Y.carTop - 40, s: L("umbPop") + " " + shieldHits, t: 1, c: C.glassL });
    if (!shieldHits) { addFx(POOF, { x: Math.round(car.x), y: Y.carTop + 4, palette: PAL.soap, seed: 9 }); shieldFx = null; }
    SND.shield(); PROG.ev("umb"); return;
  }
  if (R0() < REPEL[SAVE.up.repel]) {
    addFx(SPARK, { x: Math.round(p.x), y: Y.carTop, palette: PAL.wax, seed: (R0() * 99) | 0 });
    pops.push({ x: car.x, y: Y.carTop - 34, s: L("repelled"), t: 1, c: C.gold });
    decals.push({ x: p.x + scroll + (p.x < car.x ? -24 : 24), y: landY(carLane()) + 2, big: p.big });
    SND.pick(); PROG.ev("repel"); return;
  }
  lives--; inv = 1.1; shake = 6; streak = 0; PROG.ev("splat"); paxHurt("splat");
  const cc = curCar(); car.splats.push({ dx: rnd(-cc.hw * 0.6, cc.hw * 0.3) | 0, dy: -(rnd(cc.h * 0.5, cc.h * 0.85) | 0), big: p.big });
  addFx(POW, { x: Math.round(car.x), y: Y.carTop - 18, text: L("splat"), palette: PAL.poop, seed: (R0() * 99) | 0 });
  splatFx = mkSplat();
  SND.splat(); buzz(lives <= 0 ? "over" : "splat");
  if (lives <= 0 && (tut >= 0 || DBG.god)) lives = 1;
  if (lives <= 0) { st = "dying"; dieT = 1.3; stopMusic(0.3); setTimeout(SND.over, 250); }
}
function mkSplat() {
  const x = rnd(50, W - 50), y = rnd(80, H - 190), blobs = [];
  for (let i = 0; i < 9; i++) blobs.push({ dx: rnd(-26, 26), dy: rnd(-18, 18), r: rnd(5, i ? 11 : 20), d: rnd(10, 40) });
  return { x, y, blobs, a: 1, age: 0 };
}

// ---------- road obstacles: potholes (fixed to the road) and slower cars in traffic
const TRAFFIC = ["red", "jeep", "micro", "cabrio"];
// a red Roman city bus, as long as two cars
function drawBus(p, cx, by, a) {
  const RD = h("#c8202a"), RL = h("#e8483c"), RK = h("#8a1218"), GL = h("#2c3c4a"), GH = h("#7a9cb0");
  p.rect(cx - 48, by - 1, 96, 4, C.shadow, 0.5);
  R(cx - 46, by - 35, 92, 29, RD); R(cx - 46, by - 36, 90, 1, RL); R(cx - 46, by - 35, 92, 1, RL);
  R(cx - 22, by - 39, 30, 3, h("#a4a8b0")); R(cx - 20, by - 40, 26, 1, h("#c8ccd2"));
  R(cx - 43, by - 31, 80, 11, GL);
  for (let x = cx - 43 + 12; x < cx + 37; x += 13) R(x, by - 31, 2, 11, RD);
  R(cx - 41, by - 30, 4, 1, GH); R(cx - 15, by - 30, 4, 1, GH); R(cx + 11, by - 30, 4, 1, GH);
  R(cx + 39, by - 32, 6, 18, GL); R(cx + 40, by - 31, 2, 3, GH);
  R(cx + 18, by - 35, 22, 4, h("#141414")); p.text("80", cx + 29, by - 35, h("#ffb020"), { align: "center" });
  R(cx - 8, by - 20, 9, 14, GL); R(cx - 4, by - 20, 1, 14, RK); R(cx + 26, by - 20, 9, 14, GL); R(cx + 30, by - 20, 1, 14, RK);
  R(cx - 46, by - 9, 92, 3, RK); R(cx - 46, by - 15, 92, 1, RK);
  R(cx + 44, by - 12, 3, 4, C.head); R(cx - 47, by - 13, 2, 5, C.tail); p.glow(cx + 48, by - 10, 8, C.head, 0.25);
  for (const wx of [cx - 30, cx + 27]) { R(wx - 8, by - 10, 16, 3, RK); wheel(p, wx, by - 4, 6, a, h("#a4a8b0")); }
}
const FIXED = { hole: 1, dp: 1, kick: 1, light: 1, wash: 1 };
const relSpeed = (o) => (FIXED[o.k] ? speed : o.k === "moto" ? speed * 0.3 : speed * 0.5);
const mkObs = (k, lane) => ({ k, lane, lf: lane, x: W + (k === "bus" ? 60 : 40), hw: k === "hole" || k === "kick" ? 9 : k === "moto" ? 8 : k === "bus" ? 44 : 20, hit: 0, model: pick(TRAFFIC.filter((m) => m !== SAVE.car)), col: pick(PARKC), sw: rnd(0.8, 1.6), rc: pick(SCOOT), home: lane });
// arrival time of an obstacle, safe at any speed (also when stopped at a light)
const etaOf = (o, x = o.x) => (x - car.x) / ((FIXED[o.k] ? 1 : o.k === "moto" ? 0.3 : 0.5) * Math.max(speed, 60));
const redLight = () => obs.find((o) => o.k === "light" && (o.ph === "yellow" || o.ph === "red"));
function updateObs(dt, playing) {
  if (playing && meters > 120) {
    // obstacles come per distance driven, not per second: slowing down (or waiting at a light) doesn't bunch them up
    obsT -= dt * clamp(speed / (90 + Math.min(120, meters * 0.09)), 0.1, 1);
    // keep the road clear for a stretch before a traffic light and until you are past it, so there is always room to dodge
    const lightNear = meters >= lightAt - 45 || obs.some((o) => o.k === "light" && o.x > car.x - 40);
    if (meters >= lightAt && !obs.some((o) => o.k === "light" || o.k === "wash")) {
      obs.push({ k: "light", lane: -1, x: W + 30, hw: 0, hit: 1, ph: "green", pt: 0, hold: 2.6 });
      lightAt = meters + rnd(650, 1000);
    }
    // the car wash: rare, in one lane, announced before it comes on screen; never with a traffic light about
    if (meters >= washAt && !lightNear && !obs.some((o) => o.k === "wash")) {
      const x = W + WASH_L + speed * 1.2, eta = etaOf({ k: "wash" }, x);
      const free = [0, 1].filter((l) => !obs.some((q) => (q.home ?? q.lane) === l && Math.abs(etaOf(q) - eta) < 1.8));
      if (free.length) {
        const lane = pick(free);
        obs.push({ k: "wash", lane, lf: lane, x, hw: WASH_L, hit: 0 });
        washAt = meters + rnd(900, 1300);
        pops.push({ x: W / 2, y: 80, s: L("washPop"), t: 1.8, c: h("#a8dcf4"), big: 1 }); SND.ding();
      } else washAt = meters + 20;
    }
    if (obsT <= 0 && lightNear) obsT = 0.5;
    if (obsT <= 0) {
      // the Fori's cobbles (sampietrini) come loose: more holes there
      const r = R0(), late = meters > 250, hp = ZID() === "fori" ? 0.42 : 0.32;
      const k = actObsKind(r < hp ? "hole" : r < 0.55 ? "car" : r < 0.68 ? "bus" : !late ? "car" : r < 0.8 ? "moto" : r < 0.9 ? "dp" : "kick");
      let lane = k === "dp" ? 1 : R0() < 0.5 ? 0 : 1;
      const o = mkObs(k, lane);
      const eta = etaOf(o);
      // never block both lanes at once: if something in the other lane arrives at about the same time, share its lane
      for (const q of obs) if ((q.home ?? q.lane) !== lane && Math.abs(etaOf(q) - eta) < (k === "bus" || q.k === "bus" ? 1.8 : 1.1)) lane = q.home ?? q.lane;
      // keep the car wash's lane clear: anything arriving with it goes in the other lane
      const w = obs.find((q) => q.k === "wash" && q.x + WASH_L > car.x);
      if (w && Math.abs(etaOf(w) - eta) < (k === "bus" ? 2.2 : 1.6)) lane = 1 - w.lane;
      lane = paxLane(lane, eta, k);
      o.lane = o.lf = o.home = lane;
      if (k !== "dp" || lane === 1) obs.push(o);
      if (k === "moto") SND.moto();
      if (k === "bus" && R0() < 0.6) SND.busHonk(); else if (k === "car" && R0() < 0.35) SND.carHonk();
      obsT = rnd(1.6, 3) * Math.max(0.55, 1 - meters / 3000) * DF().obs * actObsK();
    }
  }
  for (const o of obs) {
    o.x -= relSpeed(o) * dt;
    if (o.k === "moto") {
      // weaves between the lanes, blinking first, then settles in the lane it was given when it spawned (so the
      // "never block both lanes" rule holds); it never cuts in beside something in the other lane
      if (o.x > car.x + 110) { o.sw -= dt; if (o.sw <= 0) { o.sw = rnd(1.1, 2); if (!obs.some((q) => q !== o && q.k !== "light" && q.lane !== o.lane && Math.abs(q.x - o.x) < q.hw + 70)) o.lane = 1 - o.lane; } }
      else o.lane = o.home;
      o.lf += (o.lane - o.lf) * Math.min(1, dt * 6);
    }
    if (o.k === "light") updateLight(o, dt);
    if (o.k === "wash") { if (playing) updateWash(o); continue; }
    if (playing && !o.hit && Math.round(o.lf ?? o.lane) === carLane() && Math.abs(o.x - car.x) < curCar().hw + o.hw - 4) { o.hit = 1; if (o.k === "hole" && curCar().offroad) jump(); else crash(o); }
  }
  obs = obs.filter((o) => o.x > -80);
}
// ---------- the car wash: drive in and it cleans the whole windscreen; drive in clean and it's a +100 polish
const WASH_L = 34;
function updateWash(o) {
  const inside = carLane() === o.lane && Math.abs(o.x - car.x) < WASH_L - 6;
  o.foam = inside;
  if (inside && !o.hit) {
    o.hit = 1;
    const n = car.splats.length;
    car.splats = []; lives = maxLives; paxEvent("wash");
    if (!n) bonus += 100;
    pops.push({ x: car.x, y: Y.carTop - 40, s: n ? L("washClean") : "+100", t: 1.5, c: n ? C.glassL : C.gold });
    addFx(POOF, { x: Math.round(car.x), y: Y.carTop + 6, palette: PAL.soap, seed: (R0() * 99) | 0 });
    for (const dx of [-14, 14]) addFx(SPLASH, { x: Math.round(car.x + dx), y: Math.round(laneBase(o.lane)), palette: PAL.bubble, stone: false, seed: (R0() * 999) | 0 });
    SND.wash(); PROG.ev(n ? "wash" : "polish");
  }
  if (o.hit === 1 && o.x + WASH_L < car.x - curCar().hw + 6) {
    o.hit = 2; shineT = 2.4;
    addFx(BURST, { x: Math.round(car.x), y: Y.carTop + 4, palette: PAL.bubble, seed: 11 });
    addFx(SPARK, { x: Math.round(car.x + 6), y: Y.carTop + 2, palette: PAL.wax, seed: (R0() * 99) | 0 });
    pops.push({ x: car.x, y: Y.carTop - 30, s: L("washShine"), t: 1.4, c: C.gold });
    SND.shine();
  }
}
// a dropping that lands on the car wash roof (or on the car while it is still coming out) does no harm
const washRoof = (q) => obs.find((o) => o.k === "wash" && o.lane === q.lane && (Math.abs(q.x - o.x) < WASH_L + 4 || (o.hit === 1 && Math.abs(q.x - car.x) < curCar().hw + 8)) && q.y >= laneBase(o.lane) - 52);
function updateLight(o, dt) {
  if (o.ph === "green" && o.x < car.x + (turboT > 0 ? 320 : 190) && st === "play") { o.ph = "yellow"; o.pt = 0.8; }
  else if (o.ph === "yellow") { o.pt -= dt; if (o.pt <= 0) { o.ph = "red"; SND.brake(); pops.push({ x: W / 2, y: 80, s: L("red"), t: 1.6, c: h("#ff5a4a"), big: 1 }); } }
  else if (o.ph === "red" && speed < 3) { o.hold -= dt; if (o.hold <= 0) { o.ph = "go"; SND.beep(true); pops.push({ x: W / 2, y: 80, s: L("green"), t: 1.2, c: h("#5aff7a"), big: 1 }); } }
}
// the adventure bike hops over potholes: no damage, a little bonus
function jump() {
  car.hop = 0.5; bonus += 20; SND.lane(); PROG.ev("jump");
  pops.push({ x: car.x, y: Y.carTop - 12, s: L("jump"), t: 1.2, c: C.gold });
}
function crash(o) {
  if (inv > 0) return;
  if (scudoT > 0) {
    // with the shield on, traffic is knocked out of the way and potholes are rolled over
    shake = 3;
    addFx(SPARK, { x: Math.round(car.x + curCar().hw), y: Y.car - 12, palette: PAL.gold, seed: (R0() * 99) | 0 });
    if (o.k !== "hole") { addFx(POOF, { x: Math.round(o.x), y: laneBase(o.home ?? o.lane) - 8, palette: PAL.splash, seed: (R0() * 99) | 0 }); o.x = -999; }
    pops.push({ x: car.x, y: Y.carTop - 44, s: L("blocked"), t: 1.1, c: C.gold });
    SND.bonk(); return;
  }
  if (turboT > 0) {
    // potholes are flown over; anything else brings the turbo to a screeching end, but does no damage
    if (o.k === "hole") { jump(); return; }
    endTurbo(); inv = 1; shake = 5;
    addFx(SPARK, { x: Math.round(car.x + curCar().hw), y: Y.car - 10, palette: PAL.turbo, seed: (R0() * 99) | 0 });
    pops.push({ x: car.x, y: Y.carTop - 44, s: L("screech"), t: 1.3, c: h("#ff8a2a") });
    SND.brake(); SND.bonk(); return;
  }
  lives--; inv = 1.2; shake = 8; streak = 0; PROG.ev(o.k === "hole" ? "hole" : "crash"); paxHurt("crash");
  const cc = curCar(); car.splats.push({ crack: 1, dx: rnd(-cc.hw * 0.5, cc.hw * 0.2) | 0, dy: -(rnd(cc.h * 0.55, cc.h * 0.8) | 0) });
  addFx(POW, { x: Math.round(car.x), y: Y.carTop - 18, text: o.k === "hole" ? L("hole") : L("crash"), seed: (R0() * 99) | 0 });
  if (o.k === "dp" || o.k === "moto" || o.k === "kick") pops.push({ x: car.x, y: Y.carTop - 44, s: L(o.k), t: 1.4, c: C.cream });
  if (o.k === "hole" && ZID() === "fori") pops.push({ x: clamp(car.x, 40, W - 40), y: Y.carTop - 44, s: L("holeF"), t: 1.4, c: C.cream });
  buzz(lives <= 0 ? "over" : "crash");
  if (o.k === "hole") SND.hole(); else if (o.k === "kick") SND.kick(); else { SND.crash(); if (o.k === "moto") SND.moto(); if (R0() < 0.7) setTimeout(SND.carHonk, 200); }
  if (lives <= 0 && (tut >= 0 || DBG.god)) lives = 1;
  if (lives <= 0) { st = "dying"; dieT = 1.3; stopMusic(0.3); setTimeout(SND.over, 250); }
}
function startTurbo() {
  if (turboT <= 0) { turboM = 0; turboGain = 0; }
  turboT = TURBO_T; turboTick = 0; paxEvent("turbo");
  // keep traffic lights away while it lasts: braking hard from turbo speed is no fun
  lightAt = Math.max(lightAt, meters + 260);
  addFx(ZAP, { x: Math.round(car.x), y: Y.carTop + 6, palette: PAL.turbo, seed: 21 });
  addFx(BURST, { x: Math.round(car.x), y: Y.carTop, palette: PAL.turbo, seed: 22 });
  pops.push({ x: W / 2, y: 80, s: L("turboPop"), t: 1.6, c: h("#ffa830"), big: 1 });
  pops.push({ x: W / 2, y: 98, s: L("turboSub"), t: 1.6, c: C.cream });
  SND.turbo(); PROG.ev("turbo"); buzz("pick");
}
function endTurbo() {
  turboT = 0; turboSound(false);
  addFx(POOF, { x: Math.round(car.x - curCar().hw - 4), y: Y.car - 6, palette: PAL.splash, seed: 16 });
  if (turboGain > 0) pops.push({ x: car.x, y: Y.carTop - 30, s: "+" + turboGain, t: 1.4, c: h("#ffa830") });
  SND.turboEnd();
}
// ========== bosses, special events and three more road power-ups ==========
// All in this one block; the rest of the game calls in through a few act*() hooks (search for "act").
// - Zone bosses: near the end of each zone its birds send their boss. It attacks in a set pattern and every attack
//   is announced on the road first: a red lane (swipe to the green one) or a red column (drive out of it). Get
//   through them all for points and coins, more for a clean fight. No traffic, lights or pickups meanwhile.
// - Special events, now and then for 400 m: a derby (mad traffic and flags, every overtake +15), a transport strike
//   (no buses, everyone drives: denser traffic and double parking; come through without a scratch for +150) and a
//   neighbourhood market (stalls in the road to slalom round, fruit to pick up, more pigeons).
// - Power-ups found on the road, like the shield and the turbo: a horn (the birds flee, 5 s), a pop-up roof
//   (10 s, droppings bounce off it, +10 each) and a super magnet (10 s, pulls everything in from both lanes).
// Other parts of the game can listen on document for "pfr:boss", "pfr:event" and "pfr:power" (CustomEvent detail).
Object.assign(TX.it, {
  bossPop: "BOSS!", b_monte: "LA BANDA DI PRATI FISCALI", b_tevere: "LA NUVOLA DI STORNI", b_venezia: "ER PICCIONE IMPERATORE", b_fori: "IL GABBIANO CAPO",
  bossHint: "SCHIVA A TEMPO!", bossLane: "CAMBIA CORSIA!", bossCol: "SPOSTATI!", bossWin: "SCONFITTO!", bossPerfect: "PERFETTO!", bossScared: "SPAVENTATO!",
  e_derby: "DERBY!", eh_derby: "TRAFFICO IMPAZZITO: OGNI SORPASSO +15", et_derby: "DERBY", overtake: "SORPASSO +15",
  e_strike: "SCIOPERO!", eh_strike: "NIENTE BUS, TUTTI IN MACCHINA", et_strike: "SCIOPERO", strikeSign: "SCIOPERO", strikeOk: "SCIOPERO SUPERATO +150", strikeEnd: "SCIOPERO FINITO",
  e_market: "MERCATO!", eh_market: "BANCARELLE IN STRADA: FAI LO SLALOM", et_market: "MERCATO", marketEnd: "MERCATO CHIUSO",
  hornPop: "CLACSON!", hornSub: "VIA I PICCIONI!", roofPop: "TETTUCCIO!", roofSub: "CACCHE RESPINTE +10", magPop: "SUPER CALAMITA!", magSub: "ATTIRA TUTTO",
  dgAct: "Boss, eventi e power-up", dgActHint: "I boss arrivano a fine zona; gli eventi durano 400 m.", db_boss: "Boss ",
  db_derby: "Derby", db_strike: "Sciopero", db_market: "Mercato", db_evEnd: "Fine evento", db_horn: "Clacson", db_roof: "Tettuccio", db_magnet: "Super calamita",
  i_boss: "BOSS", i_ev: "EVENTO", i_pu: "POWER-UP",
  caffePop: "PAUSA CAFFE'!", caffeSub: "I PICCIONI NON SGANCIANO", mzRow: "Maritozzi", i_caffe: "CAFFE'",
});
Object.assign(TX.en, {
  bossPop: "BOSS!", b_monte: "THE PRATI FISCALI GANG", b_tevere: "THE STARLING CLOUD", b_venezia: "THE EMPEROR PIGEON", b_fori: "THE BOSS SEAGULL",
  bossHint: "DODGE ON CUE!", bossLane: "CHANGE LANE!", bossCol: "MOVE!", bossWin: "DEFEATED!", bossPerfect: "FLAWLESS!", bossScared: "STARTLED!",
  e_derby: "DERBY!", eh_derby: "MAD TRAFFIC: EVERY OVERTAKE +15", et_derby: "DERBY", overtake: "OVERTAKE +15",
  e_strike: "STRIKE!", eh_strike: "NO BUSES, EVERYONE IS DRIVING", et_strike: "STRIKE", strikeSign: "STRIKE", strikeOk: "STRIKE SURVIVED +150", strikeEnd: "STRIKE OVER",
  e_market: "MARKET!", eh_market: "STALLS IN THE ROAD: SLALOM ROUND THEM", et_market: "MARKET", marketEnd: "MARKET CLOSED",
  hornPop: "HORN!", hornSub: "SHOO, BIRDS!", roofPop: "POP-UP ROOF!", roofSub: "SPLATS BOUNCE OFF +10", magPop: "SUPER MAGNET!", magSub: "PULLS EVERYTHING IN",
  dgAct: "Bosses, events and power-ups", dgActHint: "Bosses come at the end of a zone; events last 400 m.", db_boss: "Boss ",
  db_derby: "Derby", db_strike: "Strike", db_market: "Market", db_evEnd: "End event", db_horn: "Horn", db_roof: "Pop-up roof", db_magnet: "Super magnet",
  i_boss: "BOSS", i_ev: "EVENT", i_pu: "POWER-UP",
  caffePop: "COFFEE BREAK!", caffeSub: "THE BIRDS HOLD FIRE", mzRow: "Maritozzi", i_caffe: "COFFEE",
});
Object.assign(SND, {
  bossIn: () => { [196, 185, 175, 147].forEach((f, i) => tone(f, f * (i === 3 ? 0.7 : 1), i === 3 ? 0.6 : 0.18, "square", 0.05, i * 0.2)); noise(0.7, 0.22, 220, 0.6); },
  warn: () => { tone(880, 880, 0.07, "square", 0.035); tone(660, 660, 0.09, "square", 0.035, 0.1); },
  bigHorn: () => { honk(330, 0.22, 0.07); honk(440, 0.4, 0.07, 0.25); },
  roof: () => { tone(500, 1000, 0.12, "triangle", 0.05); noise(0.12, 0.12, 2200, 0.03, "bandpass"); tone(1200, 1200, 0.06, "square", 0.03, 0.14); },
  thump: () => { tone(260, 160, 0.09, "triangle", 0.07); noise(0.06, 0.1, 1200); },
  magnet: () => { tone(200, 1200, 0.45, "sine", 0.05); tone(400, 2400, 0.4, "sine", 0.02, 0.05); [1319, 1568].forEach((f, i) => tone(f, f, 0.08, "square", 0.03, 0.42 + i * 0.07)); },
  strike: () => { for (let i = 0; i < 3; i++) tone(2700, 2500, i === 2 ? 0.45 : 0.15, "square", 0.025, i * 0.22); },
  espresso: () => { noise(0.7, 0.12, 2400, 0, "bandpass"); noise(0.5, 0.06, 600, 0.15); tone(2093, 2093, 0.12, "sine", 0.05, 0.75); tone(2637, 2637, 0.2, "sine", 0.04, 0.82); },
  derby: () => { [0, 0.2, 0.4, 0.55, 0.7].forEach((w, i) => honk(i < 2 ? 392 : 466, i < 2 ? 0.16 : 0.1, 0.045, w)); },
});
const actEmit = (type, d) => { try { document.dispatchEvent(new CustomEvent("pfr:" + type, { detail: d })); } catch (e) {} };

// ---- road power-ups
const PU = {
  horn: { T: 5, c: "#7ad03a" },
  roof: { T: 10, c: "#f0607a" },
  magnet: { T: 10, c: "#ff4a3a" },
};
const puT = { horn: 0, roof: 0, magnet: 0 };
let puAt = 500, puTick = 0, roofPop = 0, hornRing = 0;
const isPU = (k) => k in PU;
const actMag = () => (puT.magnet > 0 ? 150 : 0);
function startPU(k) {
  puT[k] = PU[k].T; puTick = 0;
  pops.push({ x: W / 2, y: 80, s: L(k === "magnet" ? "magPop" : k + "Pop"), t: 1.6, c: h(PU[k].c), big: 1 });
  pops.push({ x: W / 2, y: 98, s: L(k === "magnet" ? "magSub" : k + "Sub"), t: 1.6, c: C.cream });
  addFx(BURST, { x: Math.round(car.x), y: Y.carTop, palette: k === "horn" ? PAL.gold : PAL.roma, seed: 31 });
  if (k === "horn") {
    // the birds scatter: a few points for each one sent packing, and a startled boss loses its next move
    hornRing = 0.7; SND.bigHorn();
    const n = birds.length; if (n) { bonus += n * 5; pops.push({ x: car.x, y: Y.carTop - 30, s: "+" + n * 5, t: 1.3, c: C.gold }); }
    for (const b of birds) { b.flee = 1; b.vx = (b.vx >= 0 ? 1 : -1) * Math.max(130, Math.abs(b.vx) * 2.5); }
    if (boss && boss.atk && boss.atk.ph === "warn") { boss.atk = null; boss.wait = 1; boss.left--; pops.push({ x: W / 2, y: 112, s: L("bossScared"), t: 1.4, c: C.gold }); }
  } else if (k === "roof") SND.roof(); else SND.magnet();
  actEmit("power", { k });
}
// the pop-up roof catches droppings before anything else does
function actHit(p) {
  if (puT.roof <= 0) return false;
  bonus += 10; shake = 1;
  addFx(SPARK, { x: Math.round(p.x), y: Y.carTop - 10, palette: PAL.roma, seed: (R0() * 99) | 0 });
  decals.push({ x: p.x + scroll + (p.x < car.x ? -28 : 28), y: landY(carLane()) + 2, big: p.big, star: p.star });
  if (t > roofPop) { roofPop = t + 0.5; pops.push({ x: car.x, y: Y.carTop - 34, s: "+10", t: 1, c: h("#ffb0c0") }); }
  SND.thump(); return true;
}
// pickups for the new power-ups and the market's fruit
function actPick(it) {
  if (it.k === "fruit") {
    bonus += 10; runCoins++; SND.coin();
    addFx(BURST, { x: Math.round(it.x - scroll), y: landY(it.lane) - 6, palette: PAL.gold, seed: 40 + it.v });
    pops.push({ x: car.x, y: Y.carTop - 30, s: "+10", t: 0.9, c: C.gold });
    return true;
  }
  if (isPU(it.k)) { startPU(it.k); return true; }
  return false;
}
const HORN_C = { b: "#2a1414", r: "#6a2a20", y: "#f0b830", d: "#a8701c", w: "#fff0b0" };
const MAGS = ["..rrrr..", ".rrrrrr.", "rrr..rrr", "rr....rr", "rr....rr", "rr....rr", "ww....ww", "ww....ww"];
const ROOFC = [h("#d8283a"), h("#f4f0e4")];
function drawHornAt(p, x, y) {
  p.circle(x - 4, y, 3, h(HORN_C.r)); p.circle(x - 4, y - 1, 1.5, h("#9a4a3a"));
  R(x - 1, y - 1, 4, 2, h(HORN_C.y)); R(x - 1, y, 4, 1, h(HORN_C.d));
  p.poly([[x + 2, y - 1], [x + 7, y - 4], [x + 7, y + 4], [x + 2, y + 2]], h(HORN_C.y));
  R(x + 6, y - 4, 1, 8, h(HORN_C.w));
}
function drawRoofIcon(x, y, r) {
  for (let i = -r; i < r; i++) {
    const hh = Math.max(1, Math.round(Math.sqrt(r * r - (i + 0.5) ** 2) * 0.75));
    R(x + i, y - hh, 1, hh, ROOFC[Math.floor((i + r) / 2) % 2]);
  }
}
function actDrawItem(p, it, x, y) {
  if (it.k === "cornetto") { drawMaritozzo(p, x, y); return true; }
  if (it.k === "fruit") {
    const c = ["#ff8a1a", "#e8302a", "#5a8a3a"][it.v], yy = y + 2;
    p.circle(x, yy, 3, h(c)); R(x - 1, yy - 2, 1, 1, h("#fff4dc"));
    if (it.v === 2) { R(x - 2, yy - 1, 1, 1, h("#8a4a9a")); R(x + 1, yy, 1, 1, h("#8a4a9a")); R(x, yy - 5, 1, 2, h("#3a6a2a")); }
    else { R(x, yy - 4, 1, 1, h("#3a6a2a")); R(x + 1, yy - 5, 2, 1, h("#5aa04a")); }
    return true;
  }
  if (!isPU(it.k)) return false;
  p.glow(x, y - 3, 16, h(PU[it.k].c), 0.4 + 0.15 * Math.sin(t * 6));
  if (it.k === "horn") {
    drawHornAt(p, x, y - 3);
    if (Math.floor(t * 4) % 2) { R(x + 9, y - 6, 1, 1, C.white); R(x + 10, y - 4, 1, 3, C.white); R(x + 9, y, 1, 1, C.white); }
  } else if (it.k === "roof") {
    drawRoofIcon(x, y - 2, 6); R(x, y - 2, 1, 7, C.pole); R(x - 1, y + 4, 3, 1, C.pole);
  } else p.sprite(MAGS, { r: "#e8302a", w: "#dfe6ee" }, x - 4, y - 7);
  const k = Math.floor(t * 4) % 6;
  if (k < 2) { const sx = x + (k ? -5 : 5), sy = y + (k ? 2 : -7); R(sx, sy - 1, 1, 3, C.white); R(sx - 1, sy, 3, 1, C.white); }
  return true;
}
// the active power-ups on the car: the roof's striped canopy, the magnet's pull, the horn's sound rings, and their bars
function actDrawCar() {
  if (inv > 0 && Math.floor(t * 20) % 2 && st !== "dying") return;
  const p = P(), cc = curCar(), cx = Math.round(car.x), top = Y.car - cc.h;
  if (puT.roof > 0 && (puT.roof > 2 || Math.floor(t * 8) % 2)) {
    const w = cc.hw + 5;
    R(cx - w + 3, top - 6, 1, 7, C.pole); R(cx + w - 4, top - 6, 1, 7, C.pole);
    for (let x = -w; x < w; x++) R(cx + x, top - 10 + (Math.abs(x) > w - 3 ? 1 : 0), 1, 4, ROOFC[Math.floor((x + w) / 4) % 2]);
    for (let x = -w; x < w; x += 4) R(cx + x + 1, top - 6, 2, 1, ROOFC[Math.floor((x + w) / 4) % 2]);
  }
  if (puT.magnet > 0) {
    const mx = cx, my = top - (puT.roof > 0 ? 18 : 10);
    p.sprite(MAGS, { r: "#e8302a", w: "#dfe6ee" }, mx - 4, my - 4, { scale: 1 });
    for (const it of items) {
      const ix = it.x - scroll;
      if (Math.abs(ix - car.x) < actMag() && Math.floor(t * 12 + ix) % 3 === 0) p.line(ix, landY(it.lane) - 6, mx, my, h("#ff8a7a"), 0.35);
    }
  }
  if (hornRing > 0) { const k = 1 - hornRing / 0.7; for (let i = 0; i < 3; i++) p.ring(cx + cc.hw, top + 6, 8 + (k * 3 + i) * 18, 1, C.cream, (1 - k) * 0.7); }
  // bars, stacked above the shield's and the turbo's
  let y = scudoT > 0 ? Y.car - 58 : turboT > 0 ? top - 9 : top - 4;
  if (puT.roof > 0) y = Math.min(y, top - 12);
  if (puT.magnet > 0) y = Math.min(y, top - 16 - (puT.roof > 0 ? 8 : 0));
  for (const k of ["roof", "magnet", "horn", "caffe"]) {
    const left = k === "caffe" ? caffeT : puT[k], T = k === "caffe" ? CAFFE_T : PU[k].T, c = k === "caffe" ? "#c8864a" : PU[k].c;
    if (left <= 0) continue;
    y -= 5;
    const bw = 30, bx = cx - bw / 2, f = clamp(left / T, 0, 1);
    R(bx - 1, y - 1, bw + 2, 4, C.ink); R(bx, y, Math.ceil(bw * f), 2, left > 2 || Math.floor(t * 8) % 2 ? h(c) : h("#ff8a2a"));
    R(bx - 5, y - 1, 3, 3, h(c)); R(bx - 4, y, 1, 1, C.ink);
  }
}

// ---- the maritozzo (the old cornetto, internal id still "cornetto"): +50 and a coffee break. For CAFFE_T
// seconds the birds sip an espresso and drop nothing; unlike the horn they stay on screen, unlike the shield
// traffic still hurts, and a boss doesn't take breaks.
const CAFFE_T = 6;
let caffeT = 0;
function actCaffe() {
  caffeT = CAFFE_T;
  pops.push({ x: W / 2, y: 80, s: L("caffePop"), t: 1.8, c: h("#e8b878"), big: 1 }, { x: W / 2, y: 98, s: L("caffeSub"), t: 1.8, c: C.cream });
  SND.espresso();
  actEmit("power", { k: "caffe" });
}
// a maritozzo: a shiny bun split open and filled with whipped cream, a dusting of sugar
function drawMaritozzo(p, x, y) {
  p.glow(x, y, 12, h("#ffe0a0"), 0.35 + 0.1 * Math.sin(t * 5));
  p.ellipse(x, y + 1, 7, 4, h("#8a4a1a")); p.ellipse(x, y, 6.5, 3.5, h("#c87a30")); R(x - 4, y - 3, 3, 1, h("#e8a858"));
  p.ellipse(x + 1, y - 3, 6, 2.5, h("#fffaf0")); R(x - 4, y - 4, 9, 1, C.white);
  R(x - 3, y + 2, 1, 1, h("#f4e8d0")); R(x + 2, y + 1, 1, 1, h("#f4e8d0")); R(x + 4, y + 2, 1, 1, h("#f4e8d0"));
}
// a little espresso cup over each bird while the break lasts
function drawCaffe() {
  if (caffeT <= 0 || (caffeT < 1.5 && Math.floor(t * 8) % 2)) return;
  const p = P();
  for (const b of birds) {
    const x = Math.round(b.x) + (b.vx > 0 ? 6 : -9), y = Math.round(b.y) - 14, s = Math.floor(t * 3 + b.ph) % 3;
    R(x, y + 2, 4, 3, C.white); R(x + 4, y + 3, 1, 1, C.white); R(x - 1, y + 5, 6, 1, h("#d8d0c0")); R(x + 1, y + 2, 2, 1, h("#4a2a14"));
    R(x + 1 + (s === 1 ? 1 : 0), y - 1 - s, 1, 1, h("#e8e8e8"));
  }
}

// ---- zone bosses
// L: a sweep along the lane the car is in; O: a sweep along the other lane, hard on the heels of the last one;
// C: a column of droppings over where the car is, on both lanes
const BOSSES = {
  monte: { swarm: 14, pal: "pigeon", plan: "LCLOC" },
  tevere: { swarm: 18, pal: "star", plan: "LOCLOC" },
  venezia: { giant: 1, pal: "pigeon", hat: "laurel", plan: "CLCLOC" },
  fori: { giant: 1, pal: "gull", hat: "helmet", plan: "CLOCCLO" },
};
const BOSS_LEAD = 330;
let boss = null, bossKey = "";
const GF = createFrame(112, 80);
function bossFx(pal, flip, seed) {
  return createFx(BIRD, { palette: pal === "gull" ? PAL.gull : pal === "star" ? PAL.starling : PAL.pigeon, breast: pal === "gull" ? PAL.gullBreast : pal === "star" ? PAL.starBreast : PAL.pigeonNeck, flip, seed });
}
function startBoss(id) {
  const d = BOSSES[id];
  if (ev) endEvent(true);
  obs = obs.filter((o) => o.k !== "light" && o.k !== "wash");
  boss = { id, d, ph: "in", t: 0, x: W + 70, y: 100, vx: 0, plan: d.plan.split(""), step: 0, left: d.plan.length, atk: null, wait: 2.4, hurt: false, lives, lastLane: 0, birds: [], seen: {} };
  boss.diff = clamp(1 - meters / 14000, 0.72, 1);
  if (d.giant) boss.fx = bossFx(d.pal, true, 7);
  else for (let i = 0; i < d.swarm; i++) {
    const a = rnd(0, 6.28), r = Math.sqrt(R0());
    boss.birds.push({ ox: Math.cos(a) * r * 46, oy: Math.sin(a) * r * 16, ph: rnd(0, 6), fx: bossFx(d.pal, true, (R0() * 999) | 0) });
  }
  pops.push({ x: W / 2, y: 74, s: L("bossPop"), t: 2.4, c: h("#ff5a4a"), big: 1 }, { x: W / 2, y: 96, s: L("b_" + id), t: 2.4, c: C.gold }, { x: W / 2, y: 106, s: L("bossHint"), t: 2.4, c: C.cream });
  SND.bossIn(); if (id === "tevere") SND.chirp(); else if (id === "fori") SND.gull(); else SND.coo();
  actEmit("boss", { id, ph: "start" });
}
function bossAttack(k) {
  const lane = k === "O" ? 1 - boss.lastLane : carLane(), warn = 1.05 * boss.diff;
  const a = { k: k === "C" ? "C" : "L", lane, cx: clamp(car.x, 34, W - 34), ph: "warn", t: warn, warn, dir: R0() < 0.5 ? 1 : -1 };
  if (a.k === "L") boss.lastLane = lane;
  boss.atk = a; SND.warn();
  // the first time each kind of attack comes, say what to do
  if (!boss.seen[a.k]) { boss.seen[a.k] = 1; pops.push({ x: W / 2, y: 112, s: L(a.k === "L" ? "bossLane" : "bossCol"), t: 1.3, c: h("#ff8a7a") }); }
}
function bossDrop(x, lane, big) {
  poops.push({ x, y: boss.y + 10, vx: 0, vy: 70, big, star: boss.d.pal === "star", lane, gy: landY(lane), boss: 1 });
}
function updateBoss(dt, playing) {
  const b = boss, d = b.d;
  b.t += dt;
  if (b.fx) b.fx.update(dt);
  for (const m of b.birds) m.fx.update(dt);
  // keep the road clear while the boss is here
  if (playing) {
    obsT = Math.max(obsT, 1); spawnT = Math.max(spawnT, 0.5); flockAt = Math.max(flockAt, meters + 60);
    lightAt = Math.max(lightAt, meters + 120); washAt = Math.max(washAt, meters + 120);
    scudoAt = Math.max(scudoAt, meters + 60); turboAt = Math.max(turboAt, meters + 60); puAt = Math.max(puAt, meters + 60);
    if (lives < b.lives) b.hurt = true; b.lives = lives;
  }
  let tx = W / 2 + Math.sin(b.t * 0.8) * 46, ty = 104 + Math.sin(b.t * 1.7) * 5;
  const a = b.atk;
  if (b.ph === "in") { if (b.t > 1.6) b.ph = "fight"; }
  else if (b.ph === "fight" && playing) {
    if (!a) {
      b.wait -= dt;
      if (b.wait <= 0) { if (b.step < b.plan.length) bossAttack(b.plan[b.step++]); else if (!poops.some((q) => q.boss)) bossWin(); }
    } else if (a.ph === "warn") {
      a.t -= dt;
      if (a.k === "L") { tx = a.dir > 0 ? -50 : W + 50; ty = 116; }
      else { tx = a.cx; ty = 96; }
      if (a.t <= 0) {
        a.ph = "drop"; a.t = 0;
        if (a.k === "C") {
          for (let x = -22; x <= 22; x += 11) for (const l of [0, 1]) bossDrop(a.cx + x + rnd(-2, 2), l, !!d.giant);
          if (d.pal === "gull") SND.gull(); else SND.coo();
          a.end = 0.3;
        } else {
          // the sweep: the boss crosses the screen along the lane, dropping as it goes
          a.slots = []; for (let x = 10; x <= W - 10; x += 22) a.slots.push(a.dir > 0 ? x : W - x);
          b.x = a.dir > 0 ? -40 : W + 40; a.end = 1.0;
          if (d.pal === "star") SND.chirp(); else if (d.pal === "gull") SND.gull(); else SND.coo();
        }
      }
    } else {
      a.t += dt;
      if (a.k === "L") {
        tx = b.x = (a.dir > 0 ? -40 : W + 40) + a.dir * (W + 80) * Math.min(1, a.t / a.end); ty = 116;
        while (a.slots.length && (a.dir > 0 ? b.x >= a.slots[0] : b.x <= a.slots[0])) bossDrop(a.slots.shift(), a.lane, !!d.giant);
      } else { tx = a.cx; ty = 96; }
      if (a.t >= a.end) {
        b.atk = null; b.left--;
        // a quick follow-up comes before the droppings land; otherwise wait till they are down
        b.wait = b.plan[b.step] === "O" ? 0.35 : 1.45 * b.diff + 0.25;
      }
    }
  } else if (b.ph === "out") {
    // beaten: off it flies, up and away
    b.vx = b.x < W / 2 ? -170 : 170; b.x += b.vx * dt; b.y -= 70 * dt;
    if (b.t > 2.5) boss = null;
    return;
  }
  const k = a && a.ph === "drop" && a.k === "L" ? 0 : b.ph === "in" ? 2.2 : 3.5;
  if (k) { const nx = b.x + (tx - b.x) * Math.min(1, dt * k); b.vx = (nx - b.x) / Math.max(dt, 1e-4); b.x = nx; }
  else b.vx = a.dir * 300;
  b.y += (ty - b.y) * Math.min(1, dt * 3);
}
function bossWin() {
  const b = boss, pts = b.hurt ? 250 : 400, coins = b.hurt ? 12 : 20;
  bonus += pts; runCoins += coins; b.ph = "out"; b.t = 0;
  pops.push({ x: W / 2, y: 74, s: L(b.hurt ? "bossWin" : "bossPerfect"), t: 2.2, c: C.gold, big: 1 }, { x: W / 2, y: 96, s: "+" + pts + "  +" + coins + " " + L("coinsRow").toUpperCase(), t: 2.2, c: C.cream });
  addFx(CONFETTI, { x: W / 2, y: Math.round(H * 0.45), palette: PAL.roma, seed: (R0() * 99) | 0 });
  for (let i = 0; i < 8; i++) items.push({ x: scroll + W + 20 + i * 16, k: "coin", ph: i, lane: i < 4 ? carLane() : 1 - carLane() });
  SND.fanfare();
  actEmit("boss", { id: b.id, ph: "win", perfect: !b.hurt });
}
function drawGiant(p, fx, x, y, k, flip, hat) {
  clearFrame(GF); fx.options.x = 56; fx.options.y = 40; fx.options.flip = flip; fx.draw(GF);
  const S = GF.color;
  for (let j = 0; j < 80; j++) for (let i = 0; i < 112; i++) {
    const c = S[j * 112 + i]; if (!c) continue;
    const al = c >>> 24, X = x + (i - 56) * k, YY = y + (j - 40) * k;
    if (al === 255) R(X, YY, k, k, c); else if (al > 20) p.rect(X, YY, k, k, (c | 0xff000000) >>> 0, al / 255);
  }
  // find the top of the head to put the hat on
  const hx = flip ? 49 : 63;
  let hy = -1; for (let j = 0; j < 80 && hy < 0; j++) if ((S[j * 112 + hx] >>> 24) === 255) hy = j;
  if (hy < 0) return;
  const X = x + (hx - 56) * k, YY = y + (hy - 40) * k;
  if (hat === "laurel") {
    // a laurel wreath, as an emperor should
    for (let i = -3; i <= 3; i++) { const lx = X + i * 2, ly = YY + (Math.abs(i) > 2 ? 2 : Math.abs(i) > 1 ? 1 : 0); R(lx, ly - 2, 2, 2, h(i % 2 ? "#3a8a3a" : "#5ab04a")); }
    R(X, YY - 4, 2, 2, h("#ffd040"));
  } else if (hat === "helmet") {
    // a centurion's helmet with a red crest
    R(X - 6, YY - 1, 13, 3, h("#c8c8c0")); R(X - 6, YY - 1, 13, 1, h("#f0f0e8")); R(X - 7, YY + 1, 2, 4, h("#a8a8a0"));
    R(X - 7, YY - 6, 15, 5, h("#d8282a")); R(X - 7, YY - 6, 15, 1, h("#ff5a4a"));
    for (let i = -6; i < 8; i += 3) R(X + i, YY - 5, 1, 4, h("#a01a1a"));
  }
}
function drawBoss() {
  const b = boss, p = P(), flip = b.vx < -5 || (Math.abs(b.vx) <= 5 && b.x > W / 2);
  if (b.fx) drawGiant(p, b.fx, Math.round(b.x), Math.round(b.y), 2, flip, b.d.hat);
  else {
    const tight = b.atk && b.atk.k === "C" ? 0.45 : b.atk && b.atk.ph === "drop" ? 0.8 : 1;
    for (const m of b.birds) {
      m.fx.options.flip = flip;
      m.fx.options.x = Math.round(b.x + m.ox * tight + Math.sin(t * 2.2 + m.ph) * 5);
      m.fx.options.y = Math.round(b.y + m.oy * tight + Math.cos(t * 1.8 + m.ph) * 4);
      m.fx.draw(F);
    }
  }
}
// what each attack will hit, shown on the road: red where it lands, green where it's safe
function drawBossWarn() {
  const a = boss && boss.atk; if (!a || a.ph !== "warn") return;
  const p = P(), blink = Math.floor(t * 8) % 2, k = 1 - a.t / a.warn;
  if (a.k === "L") {
    const y0 = laneBase(a.lane) - 17, y1 = laneBase(1 - a.lane) - 17;
    p.rect(0, y0, W, 18, h("#ff2a2a"), 0.18 + 0.2 * blink + 0.15 * k);
    p.rect(0, y1, W, 18, h("#3aff6a"), 0.12);
    for (let x = 0; x < W; x += 24) {
      const xx = Math.round((x + t * 90 * a.dir) % W + W) % W;
      p.text(a.dir > 0 ? ">" : "<", xx, y0 + 6, h("#ffd0c0"), { a: 0.8 });
    }
    // an arrow by the car points to the safe lane
    if (carLane() === a.lane && blink) arrowUD(Math.round(car.x), Y.carTop - 12, a.lane ? 1 : -1);
  } else {
    const x0 = a.cx - 30, top = Y.road;
    p.rect(x0, top, 60, Y.front - top, h("#ff2a2a"), 0.16 + 0.2 * blink + 0.15 * k);
    R(x0, top, 1, Y.front - top, h("#ff5a4a")); R(x0 + 59, top, 1, Y.front - top, h("#ff5a4a"));
    if (Math.abs(car.x - a.cx) < 30 + curCar().hw && blink) { p.text("<", x0 - 8, Y.carTop - 12, h("#5aff7a"), { font: "big", align: "center", outline: C.ink }); p.text(">", x0 + 68, Y.carTop - 12, h("#5aff7a"), { font: "big", align: "center", outline: C.ink }); }
  }
}

// a fat green arrow, up (-1) or down (1)
function arrowUD(x, y, d) {
  for (let i = 0; i < 6; i++) { const yy = y + (d > 0 ? i : -i); R(x - 6 + i, yy - 1, 13 - 2 * i, 2, C.ink); R(x - 5 + i, yy, 11 - 2 * i, 1, h("#5aff7a")); }
  R(x - 2, y - (d > 0 ? 6 : -1), 5, 6, C.ink); R(x - 1, y - (d > 0 ? 6 : -1), 3, 6, h("#5aff7a"));
}

// ---- special events
const EV_LEN = 400;
let ev = null, evAt = 1400;
const AWNC = [["#2f7a4a", "#f0ead8"], ["#b8322a", "#f0ead8"], ["#2a4a8a", "#f0ead8"], ["#e07a20", "#f0ead8"]];
function startEvent(k) {
  if (ev) endEvent(true);
  ev = { k, end: meters + EV_LEN, hurt: false, lives, nextStall: 0, lastLane: R0() < 0.5 ? 0 : 1, honkT: 1, deco: [], decoAt: scroll + W };
  pops.push({ x: W / 2, y: 74, s: L("e_" + k), t: 2.4, c: C.gold, big: 1 }, { x: W / 2, y: 96, s: L("eh_" + k), t: 2.4, c: C.cream });
  if (k === "derby") SND.derby(); else if (k === "strike") SND.strike(); else { SND.ding(); SND.coo(); }
  actEmit("event", { k, ph: "start" });
}
function endEvent(quiet) {
  const e = ev; ev = null;
  if (!e || quiet) return;
  if (e.k === "strike") { if (!e.hurt) bonus += 150; pops.push({ x: W / 2, y: 80, s: L(e.hurt ? "strikeEnd" : "strikeOk"), t: 1.8, c: e.hurt ? C.cream : C.gold }); if (!e.hurt) SND.combo(); }
  if (e.k === "market") pops.push({ x: W / 2, y: 80, s: L("marketEnd"), t: 1.6, c: C.cream });
  actEmit("event", { k: e.k, ph: "end", clean: !e.hurt });
}
// what kind of traffic comes: in the derby more scooters weaving and fewer holes, in the strike no buses
function actObsKind(k) {
  if (!ev) return k;
  if (ev.k === "derby") return k === "hole" && R0() < 0.6 ? "car" : k === "dp" || k === "kick" ? "moto" : k;
  if (ev.k === "strike") return k === "bus" ? (R0() < 0.5 ? "dp" : "car") : k === "kick" ? "car" : k;
  return k;
}
const actObsK = () => (ev && ev.k === "derby" ? 0.62 : ev && ev.k === "strike" ? 0.72 : 1);
const actSpeedK = () => (ev && ev.k === "market" ? 0.78 : ev && ev.k === "strike" ? 0.88 : 1);
const actBirdK = () => (ev && ev.k === "market" ? 0.72 : 1);
function updateEvent(dt, playing) {
  const e = ev;
  if (playing && lives < e.lives) e.hurt = true; e.lives = lives;
  if (!playing) return;
  if (meters >= e.end) { endEvent(false); return; }
  if (e.k === "derby") {
    e.honkT -= dt; if (e.honkT <= 0) { e.honkT = rnd(0.8, 1.8); if (R0() < 0.5) SND.carHonk(); else SND.moto(); }
    for (const o of obs) {
      if ((o.k === "car" || o.k === "bus" || o.k === "moto") && o.x > W && !o.fan) o.fan = R0() < 0.5 ? 1 : 2;
      if (o.fan && !o.hit && !o.ov && o.x + o.hw < car.x - curCar().hw) {
        o.ov = 1; bonus += 15;
        pops.push({ x: car.x, y: Y.carTop - 30, s: L("overtake"), t: 1.1, c: o.fan === 1 ? h("#ffb020") : h("#8ad0ff") });
      }
    }
  }
  if (e.k === "strike" || e.k === "market") lightAt = Math.max(lightAt, meters + 100);
  if (e.k === "market") {
    // no ordinary traffic: stalls in the road, alternating lanes more often than not, with fruit beside them
    obsT = Math.max(obsT, 1); washAt = Math.max(washAt, meters + 100);
    const lastStall = obs.filter((o) => o.k === "stall").reduce((m, o) => Math.max(m, o.x), -999);
    // (only once the traffic still about has gone past, so a stall never ends up beside a car)
    if (meters < e.end - 30 && lastStall < W + 40 - e.nextStall && !obs.some((o) => o.k !== "stall" && o.x > car.x - 40)) {
      const lane = R0() < 0.7 ? 1 - e.lastLane : e.lastLane, x = W + 40;
      e.lastLane = lane; e.nextStall = rnd(150, 210);
      obs.push({ k: "stall", act: 1, lane, lf: lane, home: lane, x, hw: 18, hit: 0, awn: pick(AWNC).map(h), s: (R0() * 99) | 0 });
      const v = (R0() * 3) | 0;
      for (let i = 0; i < 3; i++) items.push({ x: scroll + x - 14 + i * 14, k: "fruit", v, ph: i, lane: 1 - lane });
    }
  }
  if (e.k === "strike") {
    // pickets on the pavement
    while (e.decoAt < scroll + W + 60) { e.deco.push({ x: e.decoAt + rnd(20, 60), s: (R0() * 99) | 0 }); e.decoAt += rnd(130, 200); }
  }
}
FIXED.stall = 1;
// a market stall seen side-on: striped awning on two poles, a table of fruit and veg, the stallholder behind it
function drawStall(p, o, x, gy) {
  const [a1, a2] = o.awn, s = o.s;
  p.rect(x - 21, gy - 1, 42, 3, C.shadow, 0.45);
  R(x - 18, gy - 31, 2, 31, C.pole); R(x + 16, gy - 31, 2, 31, C.pole);
  person(x + 3, gy - 9, SHIRT[s % SHIRT.length], h("#3a4a6a"), SKIN[s % 4], s % 3 ? 0 : h("#f4f4f0"), Math.floor(t * 2 + s) % 3 === 0 ? 1 : 0);
  for (let i = 0; i < 9; i++) { const c = i % 2 ? a2 : a1; R(x - 22 + i * 5, gy - 36, 5, 5, c); R(x - 21 + i * 5, gy - 31, 3, 1, c); }
  R(x - 22, gy - 37, 45, 1, h("#2a2a2e"));
  R(x - 19, gy - 15, 38, 3, h("#8a5a2a")); R(x - 19, gy - 12, 38, 1, h("#5a3a1a"));
  R(x - 17, gy - 12, 2, 12, h("#5a3a1a")); R(x + 15, gy - 12, 2, 12, h("#5a3a1a"));
  const G = [["#ff8a1a", "#ffb04a"], ["#e8302a", "#ff6a5a"], ["#5a8a3a", "#8a4a9a"], ["#f0d040", "#fff08a"]];
  for (let i = 0; i < 6; i++) { const g = G[(s + (i >> 1)) % 4]; R(x - 17 + i * 6, gy - 18, 5, 3, h(g[0])); R(x - 16 + i * 6, gy - 19, 3, 1, h(g[1])); }
  R(x - 14, gy - 8, 12, 7, h("#c8964a")); R(x - 14, gy - 6, 12, 1, h("#8a6230")); R(x + 2, gy - 8, 12, 7, h("#c8964a")); R(x + 2, gy - 6, 12, 1, h("#8a6230"));
  R(x - 13, gy - 9, 10, 1, h(G[s % 4][0])); R(x + 3, gy - 9, 10, 1, h(G[(s + 1) % 4][0]));
}
// derby flags on the traffic (giallorossi and biancocelesti), stalls and pickets
function actDrawLane(lane) {
  const p = P();
  for (const o of obs) {
    if (Math.round(o.lf ?? o.lane) !== lane) continue;
    const x = Math.round(o.x), gy = o.k === "moto" ? Math.round(laneBase(0) + (laneBase(1) - laneBase(0)) * o.lf) : laneBase(lane);
    if (o.k === "stall") { drawStall(p, o, x, gy); continue; }
    if (!o.fan) continue;
    const top = gy - (o.k === "bus" ? 40 : o.k === "moto" ? 24 : CARS[o.model].h) - 1, wv = Math.floor(t * 6 + o.sw * 3) % 2;
    const c1 = h(o.fan === 1 ? "#8a1a2a" : "#8ad0f0"), c2 = h(o.fan === 1 ? "#f0a020" : "#ffffff");
    R(x - 3, top - 10, 1, 10, C.pole);
    R(x - 2, top - 10 + wv, 4, 4, c1); R(x + 2, top - 10 + (1 - wv), 4, 4, c2);
  }
}
function drawPickets() {
  if (!ev || ev.k !== "strike") return;
  const by = Y.road;
  for (const d of ev.deco) {
    const x = Math.round(d.x - scroll); if (x < -40 || x > W + 40) continue;
    for (let i = 0; i < 3; i++) person(x + i * 9 - 9, by - (Math.floor(t * 2 + i + d.s) % 4 === 0 ? 1 : 0), SHIRT[(d.s + i * 2) % SHIRT.length], h(i % 2 ? "#3a4a6a" : "#5a4a3a"), SKIN[(d.s + i) % 4], 0, 1);
    R(x - 7, by - 27, 1, 13, C.pole); R(x + 11, by - 27, 1, 13, C.pole);
    R(x - 9, by - 32, 23, 8, h("#f4f0e4")); R(x - 9, by - 32, 23, 1, h("#c8202a"));
    P().text(L("strikeSign"), x + 2, by - 30, h("#c8202a"), { align: "center" });
  }
  ev.deco = ev.deco.filter((d) => d.x - scroll > -60);
}

// ---- hooks
function actReset() {
  boss = null; bossKey = ""; ev = null;
  evAt = rnd(1250, 1650); puAt = rnd(420, 680);
  for (const k in puT) puT[k] = 0;
  hornRing = 0; caffeT = 0;
}
function actUpdate(dt) {
  const playing = st === "play";
  if (st !== "play" && st !== "dying") { if (boss || ev) { boss = null; ev = null; } for (const k in puT) puT[k] = 0; caffeT = 0; return; }
  if (playing && tut < 0) {
    // a boss near the end of each zone, once per pass
    const [zi, r] = zoneAt(meters), len = ZONES[zi].len, key = zi + ":" + Math.floor((meters + zoneOff) / ZCYCLE);
    if (!boss && r >= len - BOSS_LEAD && r < len - 80 && key !== bossKey && !obs.some((o) => o.k === "light" || o.k === "wash" || o.k === "stall")) { bossKey = key; startBoss(ZONES[zi].id); }
    // events now and then, never with a boss about
    if (!ev && !boss && meters >= evAt) {
      const toBoss = len - BOSS_LEAD - r;
      if (toBoss > 0 && toBoss < EV_LEN + 60) evAt = meters + toBoss + BOSS_LEAD + 60;
      else if ((toBoss <= 0 && key !== bossKey) || obs.some((o) => o.k === "light" || o.k === "wash")) evAt = meters + 40;
      else { startEvent(pick(["derby", "strike", "market"])); evAt = meters + EV_LEN + rnd(800, 1300); }
    }
    // power-ups on the road: not during a boss, not next to another pickup, not with a traffic light coming
    if (meters >= puAt) {
      const busy = boss || obs.some((o) => o.k === "light" && o.x > car.x - 40) || meters >= lightAt - 60 || items.some((i) => isPU(i.k) || i.k === "scudo" || i.k === "turbo");
      if (busy) puAt = meters + 60;
      else { items.push({ x: scroll + W + 20, k: pick(Object.keys(PU)), ph: 0, lane: R0() < 0.5 ? 0 : 1 }); puAt = meters + rnd(650, 1050); }
    }
  }
  if (boss) updateBoss(dt, playing);
  if (ev) updateEvent(dt, playing);
  // power-up timers
  hornRing = Math.max(0, hornRing - dt);
  let low = false;
  for (const k in puT) {
    if (puT[k] <= 0) continue;
    puT[k] -= dt; if (puT[k] < 2) low = true;
    if (puT[k] <= 0) { puT[k] = 0; SND.scudoEnd(); addFx(POOF, { x: Math.round(car.x), y: Y.carTop, palette: k === "horn" ? PAL.gold : PAL.roma, seed: 33 }); }
  }
  if (low) { puTick -= dt; if (puTick <= 0) { puTick = 0.5; SND.scudoTick(); } }
  if (caffeT > 0) {
    caffeT -= dt;
    for (const b of birds) b.dropT = Math.max(b.dropT, 0.3);
    if (caffeT <= 0) { caffeT = 0; SND.scudoEnd(); }
  }
  if (puT.horn > 0) {
    // the horn: birds keep away and drop nothing while it lasts
    spawnT = Math.max(spawnT, 0.3); flockAt = Math.max(flockAt, meters + 40);
    for (const b of birds) { if (!b.flee) { b.flee = 1; b.vx = (b.vx >= 0 ? 1 : -1) * Math.max(130, Math.abs(b.vx) * 2.5); } b.y0 -= 50 * dt; b.dropT = Math.max(b.dropT, 0.4); }
  }
  if (puT.magnet > 0) {
    // the super magnet pulls things over from the other lane too
    for (const it of items) if (it.lane !== carLane() && Math.abs(it.x - scroll - car.x) < actMag()) { it.lane = carLane(); if (it.k !== "coin") SND.whoosh(); }
  }
}
function actDrawHud() {
  const p = P();
  if (boss && boss.ph !== "out") {
    const n = boss.plan.length, w = 112, x0 = W / 2 - w / 2;
    p.text(L("b_" + boss.id), W / 2, 48, C.gold, { align: "center", outline: C.ink });
    R(x0 - 1, 55, w + 2, 6, C.ink);
    for (let i = 0; i < n; i++) { const sw = Math.floor(w / n); R(x0 + i * sw + 1, 56, sw - 2, 4, i < boss.left ? h("#e8302a") : h("#4a2a2a")); }
  } else if (ev) {
    const s = L("et_" + ev.k) + " " + Math.max(0, Math.ceil(ev.end - meters)) + " M";
    p.text(s, W / 2, 48, ev.k === "derby" ? h("#ffb020") : ev.k === "strike" ? h("#ff8a7a") : h("#a8ffb0"), { align: "center", outline: C.ink });
  }
  if (DBG.on && DBG.info) {
    const m = (v) => Math.max(0, Math.round(v - meters)) + "M", [zi, r] = zoneAt(meters);
    const bl = boss ? boss.id.toUpperCase() : Math.max(0, Math.round(ZONES[zi].len - BOSS_LEAD - r)) + "M";
    const pu = (Object.keys(puT).filter((k) => puT[k] > 0).map((k) => k.toUpperCase() + " " + puT[k].toFixed(1)).join(" ") || m(puAt)) + (caffeT > 0 ? "  " + L("i_caffe") + " " + caffeT.toFixed(1) : "");
    p.text(L("i_boss") + " " + bl + "  " + L("i_ev") + " " + (ev ? ev.k.toUpperCase() : m(evAt)), 4, 52 + 5 * 8, C.cream, { font: "mini", outline: C.ink });
    p.text(L("i_pu") + " " + pu, 4, 52 + 6 * 8, C.cream, { font: "mini", outline: C.ink });
  }
}
function actDrawUnder() { drawPickets(); drawBossWarn(); }
function actDrawSky() { drawCaffe(); if (boss) drawBoss(); }
// the debug menu's buttons for all of the above
function actDbg(fn) { initAudio(); dbgClose(); if (paused) setPause(false); dbgRun(); fn(); }
function actDbgGrid(grid) {
  const btns = ZONES.map((z) => [L("db_boss") + L("zn" + ZONES.indexOf(z)), () => actDbg(() => { boss = null; poops = poops.filter((q) => !q.boss); startBoss(z.id); })]);
  for (const k of ["derby", "strike", "market"]) btns.push([L("db_" + k), () => actDbg(() => { boss = null; startEvent(k); })]);
  btns.push([L("db_evEnd"), () => actDbg(() => endEvent(false))]);
  for (const k of Object.keys(PU)) btns.push([L("db_" + k), () => actDbg(() => items.push({ x: scroll + W + 20, k, ph: 0, lane: car.lane }))]);
  grid(L("dgAct"), btns, L("dgActHint"), 2);
}
// ========== end of bosses, events and power-ups ==========
function setLane(l) { if (car.lane !== l && (st === "play" || st === "count")) { car.lane = l; SND.lane(); } }

// ---------- update
function update(dt) {
  t += dt;
  const playing = st === "play";
  if (st === "play" && tut >= 0) { speed = 60; tutUpdate(dt); }
  else if (st === "play") {
    // traffic lights: brake to the stop line, wait for green
    let target = (90 + Math.min(120, meters * 0.09)) * (turboT > 0 ? TURBO_K : 1) * DF().speed * actSpeedK();
    const rl = redLight();
    if (rl) {
      // brake to the stop line; once stopped the car stays put until green, so you can drive back and dodge freely
      if (rl.stopped) target = 0;
      else { const d = rl.x - (car.x + curCar().hw + 12); target = Math.min(target, Math.max(0, d) * 2.4); if (rl.ph === "red" && speed < 3) { rl.stopped = true; PROG.ev("red"); } }
    }
    speed += (target - speed) * Math.min(1, dt * 3);
  }
  else if (st === "dying") { speed = Math.max(0, speed - 110 * dt); dieT -= dt; if (dieT <= 0) gameOver(); }
  else if (st === "count") { speed = 50; countT -= dt; if (countT <= 0) st = "play"; }
  else speed = st === "over" ? 0 : 40;
  scroll += speed * dt; car.wheel += speed * dt * 0.25;
  if (playing && tut < 0) meters += (speed * dt) / 10;

  // weather and time of day
  if (playing && meters >= wxAt) {
    rainOn = !rainOn && R0() < 0.6;
    wxAt = meters + (rainOn ? rnd(350, 600) : rnd(450, 800));
    if (rainOn) pops.push({ x: W / 2, y: 70, s: L("rain"), t: 1.8, c: h("#bcd8ff"), big: 1 });
  }
  if (st === "title") rainOn = false;
  rain += ((rainOn ? 1 : 0) - rain) * Math.min(1, dt * 0.6);
  rainSound(rain);
  if (playing && rain > 0.7 && lives < maxLives && car.splats.length) {
    washT -= dt;
    if (washT <= 0) { washT = 7; lives++; car.splats.pop(); pops.push({ x: car.x, y: Y.carTop - 34, s: L("rainwash"), t: 1.4, c: C.glassL }); SND.plop(); }
  }
  env();
  if (playing) {
    const nm = NIGHT > 0.6 ? "night" : SUNSET > 0.5 ? "sunset" : "day";
    if (todName && nm !== todName && nm !== "day") pops.push({ x: W / 2, y: 96, s: L(nm), t: 1.6, c: C.cream });
    todName = nm;
  }
  // in the rain the car slides: steering and lane changes respond more slowly
  // starling guano makes the Lungotevere slippery (in 2015 it was closed to traffic for it): a little less grip there
  const grip = curCar().steer * (1 - 0.6 * rain) * (ZID() === "tevere" ? 0.72 : 1);
  if (playing || st === "count") {
    if (keyDir) car.tx += keyDir * 170 * curCar().steer * dt;
    car.tx = clamp(car.tx, 24, W - 24);
    const rl = redLight(); if (rl) car.tx = Math.min(car.tx, rl.x - curCar().hw - 6);
    car.x += (car.tx - car.x) * Math.min(1, dt * 12 * grip);
  }
  car.lf += (car.lane - car.lf) * Math.min(1, dt * 14 * grip);
  if (car.hop > 0) car.hop = Math.max(0, car.hop - dt);
  if (Math.abs(car.lane - car.lf) < 0.01) car.lf = car.lane;
  updateObs(dt, playing);
  gen();

  const s = streetOf(meters);
  if (s !== seg) { if (seg && s === "VIALE JONIO") props.push({ x: scroll + W + 30, k: "metro" }); seg = s; }
  const zi = zoneIdx(meters);
  if (zi !== zoneCur) {
    // a new zone comes into view on the right; its name, its birds, and it becomes a starting point
    zonePrev = zoneCur; zoneCur = zi; zoneEdge = scroll + W + 10;
    if (playing && tut < 0) {
      zoneBanner(zi); PROG.ev("zone");
    }
  }

  actUpdate(dt);
  spawnT -= dt;
  if (tut >= 0) spawnT = 1;
  const zk = ZONE_K[ZID()];
  if (spawnT <= 0) { spawnBird(false); spawnT = playing ? Math.max(0.42, 1.9 - meters * 0.001) * rnd(0.7, 1.3) * (1 + 0.25 * NIGHT) * zk.birds * DF().birds * actBirdK() : rnd(1.6, 3); }
  if (playing && meters >= flockAt) {
    flockAt = meters + zk.flockEvery;
    for (let i = 0; i < Math.round(zk.flock * DF().flock); i++) spawnBird(true);
    if (ZID() === "tevere") SND.chirp(); else SND.coo();
    pops.push({ x: W / 2, y: 70, s: L(ZID() === "tevere" ? "flockS" : "flock"), t: 1.8, c: C.gold, big: 1 });
  }

  for (const b of birds) {
    b.x += b.vx * dt; b.y = b.y0 + Math.sin(t * 3 + b.ph) * 3;
    b.fx.update(dt); b.fx.options.x = Math.round(b.x); b.fx.options.y = Math.round(b.y);
    if (st === "title" || st === "count" || st === "over") continue;
    if (st === "dying") continue;
    b.dropT -= dt;
    if (b.dropT <= 0 && b.x > 8 && b.x < W - 8) {
      if (b.aim && !(redLight() && redLight().stopped)) {
        const fall = Math.sqrt((2 * (Y.carTop - b.y)) / grav()), land = b.x + b.vx * 0.3 * fall;
        if (Math.abs(land - car.x) < 16 || ++b.tries > 25) drop(b); else b.dropT = 0.06;
      } else drop(b);
    }
  }
  birds = birds.filter((b) => b.x > -110 && b.x < W + 110);

  const g = grav();
  for (const p of poops) {
    p.vy += g * dt; p.y += p.vy * dt; p.x += p.vx * dt;
    const hw = curCar().hw + (p.big ? 6 : 3);
    if (washRoof(p)) { p.dead = 1; addFx(SPARK, { x: Math.round(p.x), y: Math.round(p.y), palette: PAL.splash, seed: (R0() * 99) | 0 }); if (playing) SND.plop(); continue; }
    if (playing && p.lane === carLane() && p.y >= Y.carTop && p.y <= Y.car - 4 && Math.abs(p.x - car.x) < hw) { p.dead = 1; hit(p); continue; }
    if (p.y >= p.gy) {
      p.dead = 1;
      decals.push({ x: p.x + scroll, y: p.gy + rnd(-2, 3), big: p.big, star: p.star });
      if (fxs.filter((f) => f.fx.meta === SPLASH.meta).length < 5) addFx(SPLASH, { x: Math.round(p.x), y: Math.round(p.gy), palette: PAL.splash, stone: false, seed: (R0() * 999) | 0 }, "world", p.x + scroll);
      if (playing && !p.boss) {
        dodged++; streak++; SND.plop();
        if (streak % 10 === 0) { bonus += streak; addFx(COMBO, { x: W / 2, y: 104, count: streak, label: L("streak"), palette: PAL.gold, seed: streak }); SND.combo(); }
      }
    }
  }
  poops = poops.filter((p) => !p.dead);
  decals = decals.filter((d) => d.x - scroll > -20);

  if (playing && tut < 0) {
    itemT -= dt; if (itemT <= 0) { spawnItem(); itemT = rnd(8, 14); }
    if (meters >= scudoAt) {
      if (scudoT > 0 || items.some((i) => i.k === "scudo")) scudoAt = meters + 100;
      else { items.push({ x: scroll + W + 20, k: "scudo", ph: 0, lane: R0() < 0.5 ? 0 : 1 }); scudoAt = meters + rnd(700, 1100); }
    }
    if (meters >= turboAt) {
      // not while one is going, not next to a shield pickup, not with a traffic light coming
      const lightNear = meters >= lightAt - 60 || obs.some((o) => o.k === "light" && o.x > car.x - 40);
      if (turboT > 0 || lightNear || items.some((i) => i.k === "turbo" || i.k === "scudo")) turboAt = meters + 60;
      else { items.push({ x: scroll + W + 20, k: "turbo", ph: 0, lane: R0() < 0.5 ? 0 : 1 }); turboAt = meters + rnd(800, 1300); }
    }
    coinT -= dt;
    if (coinT <= 0) { const n = 3 + ((R0() * 4) | 0), x0 = scroll + W + 20; const ln = R0() < 0.5 ? 0 : 1; for (let i = 0; i < n; i++) items.push({ x: x0 + i * 16, k: "coin", ph: i, lane: ln }); coinT = rnd(2.5, 4.5); }
    if (WIPE[SAVE.up.wipers] && lives < maxLives) {
      wipeT -= dt;
      if (wipeT <= 0) {
        wipeT = WIPE[SAVE.up.wipers]; lives++; car.splats.pop();
        addFx(POOF, { x: Math.round(car.x), y: Y.carTop + 6, palette: PAL.soap, seed: (R0() * 99) | 0 });
        pops.push({ x: car.x, y: Y.carTop - 34, s: L("wiped"), t: 1.2, c: C.glassL }); SND.pick();
      }
    } else wipeT = WIPE[SAVE.up.wipers];
  }
  coinFx.update(dt); if (shieldFx) shieldFx.update(dt);
  if (scudoT > 0 && (playing || st === "dying")) {
    scudoT -= dt; scudoFx.update(dt);
    // the last 2 seconds tick down, so you know it is about to go
    if (scudoT < 2 && scudoT > 0) { scudoTick -= dt; if (scudoTick <= 0) { scudoTick = 0.5; SND.scudoTick(); } }
    if (scudoT <= 0) { scudoT = 0; scudoFx = null; addFx(POOF, { x: Math.round(car.x), y: Y.carTop + 4, palette: PAL.gold, seed: 15 }); SND.scudoEnd(); }
  }
  if (turboT > 0 && (playing || st === "dying")) {
    turboT -= dt;
    // every metre counts double while it lasts
    if (playing) { turboM += (speed * dt) / 10; const k = Math.floor(turboM); bonus += k; turboGain += k; turboM -= k; }
    if (turboT < 2 && turboT > 0) { turboTick -= dt; if (turboTick <= 0) { turboTick = 0.5; SND.turboTick(); } }
    if (turboT <= 0) endTurbo();
  }
  turboSound(turboT > 0 && (playing || st === "dying"));
  paxUpdate(dt, playing);
  const mag = Math.max(MAGNET[SAVE.up.magnet], actMag());
  for (const it of items) {
    let ix = it.x - scroll;
    if (playing && mag && Math.abs(ix - car.x) < mag) { const d = car.x - ix; it.x += Math.sign(d) * Math.min(Math.abs(d), 160 * dt); ix = it.x - scroll; }
    if (playing && it.lane === carLane() && Math.abs(ix - car.x) < (it.k === "coin" ? curCar().hw : 20)) {
      it.dead = 1;
      if (it.k === "coin") {
        runCoins++; SND.coin();
        if (fxs.filter((f) => f.fx.meta === BURST.meta).length < 2) addFx(BURST, { x: Math.round(ix), y: landY(it.lane) - 6, palette: PAL.gold, seed: runCoins });
        continue;
      }
      if (it.k === "sponge") {
        lives = Math.min(maxLives, lives + 1); car.splats.pop();
        addFx(POOF, { x: Math.round(car.x), y: Y.carTop + 6, palette: PAL.soap, seed: (R0() * 99) | 0 });
        addFx(BURST, { x: Math.round(car.x), y: Y.carTop, palette: PAL.soap, seed: 3 });
        pops.push({ x: car.x, y: Y.carTop - 34, s: L("clean"), t: 1.2, c: C.glassL }); SND.sponge(); PROG.ev("sponge");
      } else if (it.k === "turbo") {
        startTurbo();
      } else if (it.k === "scudo") {
        scudoT = SCUDO_T; scudoTick = 0;
        if (!scudoFx) scudoFx = createFx(SHIELD, { radius: 31, seed: 6 });
        addFx(BURST, { x: Math.round(car.x), y: Y.carTop, palette: PAL.gold, seed: 13 });
        addFx(SPARK, { x: Math.round(car.x), y: Y.carTop - 6, palette: PAL.gold, seed: 14 });
        pops.push({ x: W / 2, y: 80, s: L("scudoPop"), t: 1.6, c: C.gold, big: 1 }); SND.scudo(); PROG.ev("scudo"); buzz("pick");
      } else if (actPick(it)) {
      } else { SND.cornetto();
        bonus += 50; cornetti++; actCaffe();
        addFx(BURST, { x: Math.round(car.x), y: Y.carTop, palette: PAL.gold, seed: 7 });
        pops.push({ x: car.x, y: Y.carTop - 34, s: "+50", t: 1.2, c: C.gold });
      }
    }
    if (ix < -20) it.dead = 1;
  }
  items = items.filter((i) => !i.dead);

  for (const f of fxs) { f.fx.update(dt); if (f.rx !== null) f.fx.options.x = Math.round(f.rx - scroll); }
  fxs = fxs.filter((f) => !f.fx.done() && (f.rx === null || f.rx - scroll > -100));
  for (const p of pops) { p.t -= dt; p.y -= 14 * dt; }
  pops = pops.filter((p) => p.t > 0);
  shineT = Math.max(0, shineT - dt);
  inv = Math.max(0, inv - dt); shake = Math.max(0, shake - dt * 18);
  if (splatFx) { splatFx.age += dt; splatFx.a -= dt * 0.9; if (splatFx.a <= 0) splatFx = null; }
  PROG.tick(dt);
}
function zoneBanner(zi) {
  const id = ZONES[zi].id;
  pops.push({ x: W / 2, y: 74, s: L("zb_" + id), t: 2.6, c: C.gold, big: 1 }, { x: W / 2, y: 96, s: L("zh_" + id), t: 2.6, c: C.cream });
  if (zi > (SAVE.zone | 0)) { SAVE.zone = zi; store(); showZone(); pops.push({ x: W / 2, y: 106, s: L("zoneNew"), t: 2.6, c: h("#a8ffb0") }); }
  SND.ding(); if (id === "tevere") SND.chirp(); else if (id === "fori") SND.gull(); else SND.coo();
}
// the start-zone button on the title screen: shown once a zone beyond home has been reached; it cycles through them
function showZone() {
  const b = $("zonebtn"); b.hidden = !(SAVE.zone | 0);
  b.textContent = L("zStart") + L("zn" + startZone());
}
function pickZone() {
  SAVE.start = (startZone() + 1) % ((SAVE.zone | 0) + 1); store();
  zoneOff = zoneStart(SAVE.start); zoneCur = zoneIdx(meters); regenWorld();
  initAudio(); SND.click(); showZone();
}
// how each zone plays: bird spawn interval (lower = more birds), flock size and how often flocks come
const ZONE_K = {
  monte: { birds: 1, flock: 6, flockEvery: 500 },
  tevere: { birds: 0.85, flock: 8, flockEvery: 300 },
  venezia: { birds: 0.72, flock: 8, flockEvery: 380 },
  fori: { birds: 1.12, flock: 5, flockEvery: 520 },
};
const grav = () => (150 + Math.min(130, meters * 0.09)) * DF().grav;

// ========== DIFFICULTY AND PASSENGERS (one self-contained block; the rest of the game calls in through a few hooks)
// ---------- difficulty: relaxed, normal and "romano vero". Every knob is a multiplier read from here through DF(),
// so the rest of the code only multiplies: speed (cruise speed), birds (bird spawn interval: higher = fewer birds),
// aim (chance a bird aims at you), obs (gap between obstacles), grav (how fast droppings fall), flock (flock size),
// lives (extra windscreens) and coins (coins earned at the end of a run). Chosen on the title screen, remembered.
const DIFFS = {
  easy: { speed: 0.85, birds: 1.4, aim: 0.6, obs: 1.35, grav: 0.85, flock: 0.7, lives: 1, coins: 0.7 },
  normal: { speed: 1, birds: 1, aim: 1, obs: 1, grav: 1, flock: 1, lives: 0, coins: 1 },
  roman: { speed: 1.15, birds: 0.78, aim: 1.25, obs: 0.8, grav: 1.15, flock: 1.3, lives: 0, coins: 1.5 },
};
const DIFF_IDS = Object.keys(DIFFS);
let diff = "normal";
try { const d = localStorage.getItem("piccioni-diff"); if (DIFFS[d]) diff = d; } catch (e) {}
const DF = () => DIFFS[diff] || DIFFS.normal;
function setDiff(d) {
  if (!DIFFS[d]) return;
  diff = d; try { localStorage.setItem("piccioni-diff", d); } catch (e) {}
  showDiff();
}
function pickDiff() { setDiff(DIFF_IDS[(DIFF_IDS.indexOf(diff) + 1) % DIFF_IDS.length]); initAudio(); SND.click(); }
function showDiff() {
  const b = $("diffbtn"); if (b) { b.textContent = L("df") + L("df_" + diff); b.classList.toggle("hard", diff === "roman"); }
  const o = $("o-diff"); if (o) o.textContent = L("df") + L("df_" + diff);
}

// ---------- passengers: someone waits on the far pavement by a yellow box painted in the far lane. Drive through
// the box to pick them up, then carry them to their destination (a green box with a sign, also in the far lane).
// The fare is shown live in the corner: every splat and every knock makes them less happy and the fare drops
// (twice as much on a two-wheeler or in the convertible, where they have no roof); a car wash and, for some, the
// turbo cheer them up. Miss the destination and they get off at the next stop for less; miss it twice, or let
// the fare reach nothing, and they get off without paying. On two-wheelers they ride pillion with a spare helmet.
// Fares go into the run's coins (so the car's, the piggy bank's and the difficulty's multipliers apply) and the
// score gets five points per coin.
const PAX_T = {
  nonna: { fare: 20, d: [350, 550], hair: "#c8c8d4", shirt: "#8a5aa8", legs: "#4a3a5a", skin: 0, hm: "#c8a8e0", splat: 1.3, turbo: -0.2, wash: 0.35,
    dest: ["PIAZZA SEMPIONE", "MERCATO TRIONFALE", "SAN GIOVANNI", "PIAZZA VITTORIO", "VIA COLA DI RIENZO"] },
  turista: { fare: 28, d: [500, 750], hair: "#f4ecd0", shirt: "#ff8a3a", legs: "#c8b890", skin: 0, hm: "#f4f4f0", splat: 1, turbo: 0.1, wash: 0.15, hat: 1,
    dest: ["FONTANA DI TREVI", "PANTHEON", "COLOSSEO", "PIAZZA NAVONA", "SAN PIETRO", "BOCCA DELLA VERITA'"] },
  tifoso: { fare: 16, d: [300, 480], hair: "#3a2418", shirt: "#a8202a", legs: "#2a2a34", skin: 1, hm: "#f0b020", splat: 0.8, turbo: 0.35, wash: 0.1, scarf: 1,
    dest: ["STADIO OLIMPICO", "PONTE MILVIO", "CURVA SUD", "TESTACCIO"] },
};
const PAX_IDS = Object.keys(PAX_T);
const STOP_L = 24; // half the length of a stop's box, in pixels
// where the passenger sits in each car: [x offset of the head, top of the head, bottom of the window] from the car's base
const PAX_SEAT = { red: [-6, -24, -17], jeep: [-11, -28, -20], micro: [-5, -25, -18], cabrio: [-14, -25, -15] };
let pax = { st: "none" }, paxAt = 350, paxDone = 0;
const paxOpen = () => !!curCar().bike || SAVE.car === "cabrio";
const paxFare = () => Math.max(0, Math.round(PAX_T[pax.type].fare * pax.mood));
function paxReset() { pax = { st: "none" }; paxAt = rnd(260, 450); paxDone = 0; }
// a stop box somewhere ahead, in the far lane; the screen x of its centre
const paxBox = () => pax.box ? pax.box.wx - scroll : null;
function paxSpawnStop(type) {
  pax = { st: "wait", type: type || pick(PAX_IDS), box: { wx: scroll + W + STOP_L + 30, k: "pick" } };
  pops.push({ x: W / 2, y: 80, s: L("px_wait"), t: 1.6, c: h("#ffe066"), big: 1 });
  SND.paxCall();
}
function paxBoard() {
  const T = PAX_T[pax.type];
  pax = { st: "ride", type: pax.type, mood: 1, hurt: 0, miss: 0, left: rnd(T.d[0], T.d[1]), dest: pick(T.dest), box: null, m0: meters };
  addFx(POOF, { x: Math.round(car.x - 6), y: Y.carTop + 4, palette: PAL.splash, seed: (R0() * 99) | 0 });
  pops.push({ x: W / 2, y: 76, s: L("px_on_" + pax.type), t: 2, c: h("#ffe066"), big: 1 }, { x: W / 2, y: 98, s: L("px_to") + pax.dest, t: 2.2, c: C.cream });
  SND.paxOn();
}
function paxLeave(reason) {
  // reason: "angry" (the fare reached nothing) or "missed" (missed the destination twice)
  addFx(POOF, { x: Math.round(car.x - 6), y: Y.carTop + 2, palette: PAL.splash, seed: (R0() * 99) | 0 });
  pops.push({ x: clamp(car.x, 60, W - 60), y: Y.carTop - 44, s: L(reason === "angry" ? "px_angry" : "px_gone"), t: 1.8, c: h("#ff8a6a") });
  pax = { st: "none" }; paxAt = meters + rnd(300, 500); SND.paxOff();
}
function paxDeliver() {
  const clean = !pax.hurt && !pax.miss, fare = paxFare() + (clean ? 6 : 0);
  runCoins += fare; bonus += fare * 5; paxDone++;
  addFx(BURST, { x: Math.round(car.x - 6), y: Y.carTop, palette: PAL.gold, seed: 31 });
  pops.push({ x: W / 2, y: 76, s: L("px_thx_" + pax.type), t: 2, c: h("#a8ffb0"), big: 1 }, { x: car.x, y: Y.carTop - 30, s: "+" + fare + (clean ? " " + L("px_tip") : ""), t: 1.8, c: C.gold });
  PROG.ev("pax", 1, { fare }); buzz("pick");
  pax = { st: "none" }; paxAt = meters + rnd(300, 550); SND.paxPay();
}
// a splat or a knock while carrying someone: they like it less, and say so
function paxHurt(k) {
  if (pax.st !== "ride") return;
  const T = PAX_T[pax.type];
  pax.mood -= (k === "splat" ? 0.25 * T.splat : 0.2) * (paxOpen() ? 1.6 : 1); pax.hurt++;
  if (pax.mood <= 0.05) { if (lives > 0) paxLeave("angry"); else pax = { st: "none" }; return; }
  pops.push({ x: clamp(car.x - 10, 30, W - 30), y: Y.carTop - 54, s: L("px_ouch_" + pax.type), t: 1.3, c: h("#ffb0a0") });
}
// the car wash and the turbo: most passengers like a clean car, the fan loves the turbo, granny hates it
function paxEvent(k) {
  if (pax.st !== "ride") return;
  const d = PAX_T[pax.type][k] || 0;
  pax.mood = clamp(pax.mood + d, 0.05, 1.3);
  pops.push({ x: clamp(car.x - 10, 30, W - 30), y: Y.carTop - 54, s: L("px_" + k + (d < 0 ? "_no" : "_ok") + (pax.type === "tifoso" && k === "turbo" ? "_t" : "")), t: 1.4, c: d < 0 ? h("#ffb0a0") : h("#a8ffb0") });
}
function paxOver() {
  pax = { st: "none" };
  const o = $("o-pax"); if (o) o.textContent = paxDone;
  showDiff();
}
// keep traffic out of a stop's box: anything arriving at about the same time goes in the near lane
function paxLane(lane, eta, k) {
  const x = paxBox();
  if (lane !== 1 || x === null) return lane;
  const e = (x - car.x) / Math.max(speed, 60);
  return Math.abs(e - eta) < (k === "bus" ? 2 : 1.5) ? 0 : lane;
}
// no stop next to a traffic light or the car wash
// no new stop while a boss is on or about to come, or during the market (stalls fill the far lane)
const paxBossSoon = () => { const [zi, r] = zoneAt(meters); return r >= ZONES[zi].len - BOSS_LEAD - 220; };
const paxBlocked = () => !!boss || paxBossSoon() || (ev && ev.k === "market") || obs.some((o) => (o.k === "light" || o.k === "wash") && o.x > car.x - 60) || meters >= lightAt - 60 || meters >= washAt - 40;
function paxUpdate(dt, playing) {
  if (tut >= 0) return;
  if (!playing) return;
  if (pax.st === "none" && meters >= paxAt) {
    if (paxBlocked()) paxAt = meters + 40; else paxSpawnStop();
  }
  // a waiting passenger gives up when a boss arrives (the stop would sit under the attacks)
  if (pax.st === "wait" && boss) { pax = { st: "none" }; paxAt = meters + rnd(300, 450); }
  if (pax.st === "ride") {
    pax.left -= meters - pax.m0; pax.m0 = meters;
    if (boss && !pax.box) pax.left = Math.max(pax.left, 40); // the destination waits until the boss has gone
    if (!pax.box && pax.left <= 26) {
      if (obs.some((o) => (o.k === "light" || o.k === "wash") && o.x > W - 40)) pax.left = 26;
      else pax.box = { wx: scroll + W + STOP_L + 30, k: "drop" };
    }
  }
  const x = paxBox();
  if (x === null) return;
  const cc = curCar();
  if (carLane() === 1 && Math.abs(x - car.x) < STOP_L - 4) {
    if (pax.st === "wait") paxBoard(); else if (pax.st === "ride") paxDeliver();
    return;
  }
  if (x + STOP_L < car.x - cc.hw) {
    // driven past the box
    if (pax.st === "wait") {
      pops.push({ x: clamp(x, 30, W - 30), y: Y.road - 30, s: L("px_wave"), t: 1.4, c: h("#ffb0a0") });
      pax = { st: "none" }; paxAt = meters + rnd(220, 380);
    } else if (pax.st === "ride") {
      pax.miss++;
      if (pax.miss >= 2) paxLeave("missed");
      else { pax.mood *= 0.7; pax.left = 140; pax.box = null; pops.push({ x: W / 2, y: 80, s: L("px_miss"), t: 1.6, c: h("#ff8a6a"), big: 1 }, { x: W / 2, y: 100, s: L("px_next"), t: 1.6, c: C.cream }); SND.brake(); }
    }
  }
}
// ---------- passenger drawing
// a waiting passenger on the pavement, side-on, facing the road, arm up to hail you
function paxPerson(x, by, type, wave) {
  const T = PAX_T[type], skin = SKIN[T.skin];
  person(x, by, h(T.shirt), h(T.legs), skin, h(T.hair), wave ? 1 : 2);
  if (type === "nonna") {
    // the shopping trolley, tartan
    R(x - 7, by - 9, 4, 7, h("#3a6a4a")); R(x - 7, by - 7, 4, 1, h("#c8282a")); R(x - 6, by - 9, 1, 7, h("#c8282a")); R(x - 4, by - 12, 1, 3, C.pole);
    R(x - 7, by - 2, 2, 2, C.ink); R(x - 4, by - 2, 2, 2, C.ink);
  } else if (type === "turista") {
    R(x - 3, by - 16, 7, 1, h(T.hair)); R(x - 2, by - 11, 3, 2, C.ink); R(x - 4, by - 12, 2, 5, h("#4a6aa8"));
  } else {
    for (let i = 0; i < 5; i++) R(x - 2 + i, by - 12, 1, 2, h(i % 2 ? "#f0b020" : "#8a1a1a"));
    R(x + 4, by - 13, 1, 3, h("#f0b020"));
  }
}
// a passenger's head and shoulders through a car's rear window (or in the back of the convertible)
function paxHead(x, top, bottom, type) {
  const T = PAX_T[type], skin = SKIN[T.skin];
  R(x - 3, top + 4, 7, Math.max(1, bottom - top - 4), h(T.shirt));
  if (T.scarf) for (let i = 0; i < 7; i++) R(x - 3 + i, top + 4, 1, 1, h(i % 2 ? "#f0b020" : "#8a1a1a"));
  R(x - 1, top + 1, 4, 3, skin); R(x - 1, top, 4, 1, h(T.hair)); R(x - 2, top, 1, 3, h(T.hair));
  if (type === "nonna") { R(x - 3, top, 1, 2, h(T.hair)); R(x + 2, top + 2, 1, 1, h("#2a2a30")); }
  if (T.hat) { R(x - 3, top, 8, 1, h(T.hair)); R(x - 1, top - 1, 4, 1, h(T.hair)); }
  R(x + 2, top + 2, 1, 1, C.ink);
}
function drawPaxSeat(p, cx, by) {
  if (pax.st !== "ride") return;
  const cc = curCar();
  if (cc.bike) {
    // pillion: behind the rider, arms round their waist, a spare helmet in the passenger's colour
    const T = PAX_T[pax.type];
    rider(p, { hip: [cx - 15, by - 19], knee: [cx - 10, by - 18], foot: [cx - 9, by - 10], sh: [cx - 13, by - 29], hand: [cx - 7, by - 25], head: [cx - 12, by - 33],
      jk: h(T.shirt), jkD: h(T.legs), pt: h(T.legs), hm: h(T.hm), hmD: h("#5a5a64"), visor: h("#2a3a4a"), full: false });
    return;
  }
  const s = PAX_SEAT[SAVE.car] || PAX_SEAT.red;
  paxHead(cx + s[0], by + s[1], by + s[2], pax.type);
}
// the stop boxes on the road, the waiting passenger and the destination's sign, with a bouncing marker
function drawPaxStop() {
  const x = paxBox();
  if (x === null || x < -60 || x > W + 60) return;
  const p = P(), isPick = pax.box.k === "pick", col = isPick ? h("#ffd020") : h("#5aff7a"), y0 = Y.road + 5, y1 = Y.dash - 3;
  const x0 = Math.round(x - STOP_L), x1 = Math.round(x + STOP_L);
  for (let xx = x0; xx < x1; xx += 6) { R(xx, y0, 3, 1, col); R(xx, y1, 3, 1, col); }
  R(x0, y0, 1, y1 - y0 + 1, col); R(x1 - 1, y0, 1, y1 - y0 + 1, col);
  for (let i = 0; i < 3; i++) { const cxv = Math.round(x - 8 + i * 8), cy = Math.round((y0 + y1) / 2); R(cxv, cy - 2, 1, 1, col); R(cxv + 1, cy - 1, 1, 1, col); R(cxv + 2, cy, 1, 1, col); R(cxv + 1, cy + 1, 1, 1, col); R(cxv, cy + 2, 1, 1, col); }
  const by = Y.road, bob = Math.round(Math.sin(t * 6) * 2);
  if (isPick) {
    paxPerson(Math.round(x + 4), by, pax.type, Math.floor(t * 3) % 2);
    // a speech bubble with "!" over their head
    const bx = Math.round(x + 4), byy = by - 30 + bob;
    R(bx - 4, byy - 5, 9, 9, C.ink); R(bx - 3, byy - 4, 7, 7, C.white); R(bx - 1, byy + 4, 2, 2, C.ink);
    R(bx, byy - 3, 1, 3, h("#c8202a")); R(bx, byy + 1, 1, 1, h("#c8202a"));
  } else if (pax.st === "ride") {
    // the destination: a pole with a Roman street plaque naming it, and a green arrow
    const name = pax.dest, w = p.measure(name)[0] + 8, px = clamp(Math.round(x), 4 + w / 2, W - 4 - w / 2);
    R(Math.round(x), by - 44, 2, 44, C.pole);
    R(Math.round(px - w / 2) - 1, by - 56, w + 2, 11, C.plaqueB); R(Math.round(px - w / 2), by - 55, w, 9, C.plaque);
    p.text(name, px, by - 53, C.plaqueT, { align: "center" });
    const ax = Math.round(x), ay = by - 70 + bob;
    R(ax - 1, ay, 3, 6, col); R(ax - 3, ay + 5, 7, 1, col); R(ax - 2, ay + 6, 5, 1, col); R(ax - 1, ay + 7, 3, 1, col); R(ax, ay + 8, 1, 1, col);
  }
}
// the corner panel while carrying someone: their face, how far to go and the fare as it stands
function drawPaxHud(p) {
  if (pax.st !== "ride" || st === "title" || st === "over") return;
  // on the right, clear of the street plaque (and of the debug button on the left)
  const w = 56, hh = 19, x0 = W - w - 2, y0 = 23;
  R(x0, y0, w, hh, C.ink); R(x0 + 1, y0 + 1, w - 2, hh - 2, h("#3a1e16"));
  R(x0 + 2, y0 + 2, 13, 15, h("#6a8aa8"));
  paxHead(x0 + 8, y0 + 5, y0 + 17, pax.type);
  const near = !!pax.box, txt = near ? L("px_here") : Math.max(0, Math.ceil(pax.left)) + " M";
  p.text(txt, x0 + 18, y0 + 3, near && Math.floor(t * 4) % 2 ? h("#5aff7a") : C.cream);
  const f = paxFare(), fc = pax.mood >= 0.99 ? C.gold : pax.mood > 0.5 ? h("#ffc070") : h("#ff7a5a");
  p.circle(x0 + 20, y0 + 13, 2.5, C.gold);
  p.text("+" + f, x0 + 25, y0 + 11, fc);
}
// debug: force a passenger, jump to the destination, and switch the difficulty
function dbgPax(type) {
  initAudio(); dbgClose(); if (paused) setPause(false); dbgRun();
  paxAt = Math.max(paxAt, meters + 200);
  if (type === "dest") { if (pax.st === "ride") { pax.left = 26; pax.box = null; } else paxSpawnStop(); return; }
  obs = obs.filter((o) => !((o.home ?? o.lane) === 1 && o.x > car.x && o.x < W + 120));
  paxSpawnStop(type === "any" ? null : type);
}
function dbgPaxGrids(grid) {
  grid(L("dgDiff"), DIFF_IDS.map((d) => [L("df_" + d), () => { setDiff(d); SND.click(); dbgRender(); }, diff === d]), L("dgDiffHint"), 3);
  grid(L("dgPax"), [["any", "ev_pax"], ["nonna", "pxn_nonna"], ["turista", "pxn_turista"], ["tifoso", "pxn_tifoso"], ["dest", "ev_paxDest"]].map(([k, l]) => [L(l), () => dbgPax(k)]), L("dgPaxHint"));
}
function paxInfo(m) {
  return L("i_pax") + " " + (pax.st === "ride" ? Math.ceil(pax.left) + "M " + pax.type.toUpperCase() + " " + Math.round(pax.mood * 100) + "%" : pax.st === "wait" ? "!" : m(paxAt)) + "  " + L("df_" + diff).toUpperCase();
}
Object.assign(SND, {
  paxCall: () => { tone(880, 880, 0.08, "square", 0.04); tone(660, 660, 0.12, "square", 0.04, 0.1); },
  paxOn: () => { honk(520, 0.06, 0.03); [659, 784, 988].forEach((f, i) => tone(f, f, 0.08, "triangle", 0.05, 0.08 + i * 0.07)); },
  paxPay: () => { [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 0.09, "square", 0.04, i * 0.07)); [1319, 1760].forEach((f, i) => tone(f, f, 0.12, "triangle", 0.035, 0.32 + i * 0.08)); },
  paxOff: () => { tone(440, 220, 0.3, "square", 0.04); tone(330, 165, 0.35, "square", 0.03, 0.15); },
});
Object.assign(TX.it, {
  df: "Difficoltà: ", df_easy: "Rilassata", df_normal: "Normale", df_roman: "Romano vero",
  dgDiff: "Difficoltà", dgDiffHint: "Vale dalla prossima corsa (anche quella che parte dal debug).",
  dgPax: "Passeggeri", dgPaxHint: "Fermata subito davanti, nella corsia lontana.", ev_pax: "Fermata", ev_paxDest: "Destinazione", i_pax: "PASS.",
  pxn_nonna: "Nonna", pxn_turista: "Turista", pxn_tifoso: "Tifoso",
  passRow: "Passeggeri",
  px_wait: "PASSEGGERO!", px_to: "PER: ", px_here: "ECCO!", px_tip: "MANCIA!",
  px_on_nonna: "SALE LA NONNA", px_on_turista: "SALE IL TURISTA", px_on_tifoso: "SALE IL TIFOSO",
  px_thx_nonna: "GRAZIE, BELLO!", px_thx_turista: "GRAZIE MILLE!", px_thx_tifoso: "FORZA ROMA!",
  px_ouch_nonna: "CHE SCHIFO!", px_ouch_turista: "OH NO!", px_ouch_tifoso: "AHO'!",
  px_wash_ok: "CHE PULITO!", px_turbo_ok: "CHE BELLO!", px_turbo_ok_t: "VAI COSI'!", px_turbo_no: "PIANO!",
  px_angry: "SCENDO QUI!", px_gone: "LASCIA STARE, VADO A PIEDI!", px_wave: "AHO'!",
  px_miss: "FERMATA SALTATA!", px_next: "SCENDE ALLA PROSSIMA, PAGA MENO",
});
Object.assign(TX.en, {
  df: "Difficulty: ", df_easy: "Relaxed", df_normal: "Normal", df_roman: "Real Roman",
  dgDiff: "Difficulty", dgDiffHint: "Applies from the next run (including one started from debug).",
  dgPax: "Passengers", dgPaxHint: "A stop right ahead, in the far lane.", ev_pax: "Stop", ev_paxDest: "Destination", i_pax: "PASS.",
  pxn_nonna: "Granny", pxn_turista: "Tourist", pxn_tifoso: "Football fan",
  passRow: "Passengers",
  px_wait: "PASSENGER!", px_to: "TO: ", px_here: "HERE!", px_tip: "TIP!",
  px_on_nonna: "GRANNY HOPS IN", px_on_turista: "A TOURIST HOPS IN", px_on_tifoso: "A FAN HOPS IN",
  px_thx_nonna: "THANK YOU, DEAR!", px_thx_turista: "THANKS A LOT!", px_thx_tifoso: "GO ROMA!",
  px_ouch_nonna: "DISGUSTING!", px_ouch_turista: "OH NO!", px_ouch_tifoso: "OI!",
  px_wash_ok: "SO CLEAN!", px_turbo_ok: "WHEE!", px_turbo_ok_t: "THAT'S IT, GO!", px_turbo_no: "SLOW DOWN!",
  px_angry: "I'M GETTING OUT!", px_gone: "FORGET IT, I'LL WALK!", px_wave: "HEY!",
  px_miss: "MISSED THE STOP!", px_next: "OFF AT THE NEXT ONE, PAYS LESS",
});
// ========== end of difficulty and passengers

// ---------- draw
// very tall Roman trees on the pavement, between the houses and the road: umbrella pines and plane trees
const TREE_PAR = 0.78;
const TC = Object.fromEntries(Object.entries({
  bark: "#4a3426", barkL: "#7a5a40", pD: "#1c3622", pM: "#28492c", pL: "#3a6636", pH: "#5a8a48",
  plD: "#33592a", plM: "#4a7a34", plL: "#6a9a44", plH: "#8ab85a", plB: "#8a8670", plC: "#c8c0a0", plK: "#5e5a48",
}).map(([k, v]) => [k, h(v)]));
function drawTrees() {
  const p = P(), ts = scroll * TREE_PAR, base = Y.base + 9;
  for (const t of trees) {
    const x = Math.round(t.x - ts);
    if (x < -70 || x > W + 70) continue;
    const top = t.top, len = base - top, cx = x + Math.round(t.lean), sd = t.s;
    p.ellipse(x + 1, base, 9, 2, C.shadow, 0.35);
    if (t.k === "pine") {
      // a slim trunk curving up to a flat umbrella crown
      const cy = top + 8;
      for (let y = cy + 4; y <= base; y++) {
        const u = (base - y) / len, xo = Math.round(x + t.lean * u ** 1.6);
        R(xo - 1, y, 4, 1, TC.bark); R(xo - 1, y, 1, 1, TC.barkL);
      }
      const bx = cx, by = cy + 6;
      p.line(bx, by, cx - t.rw * 0.55, cy + 2, TC.bark); p.line(bx, by, cx + t.rw * 0.5, cy + 1, TC.bark);
      if (t.fork) p.line(bx, by + 4, cx - t.rw * 0.2, cy, TC.bark);
      // the crown: a row of lumpy clumps, dark underneath, lit on top
      const n = 7, cl = [];
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1) * 2 - 1, j = ((sd * 13 + i * 71) % 7) - 3;
        cl.push([cx + u * t.rw * 0.82, cy + Math.abs(u) * 3 + j * 0.6, t.rw * (0.3 + ((sd + i * 17) % 5) * 0.02)]);
      }
      cl.push([cx - t.rw * 0.3, cy - 5, t.rw * 0.32], [cx + t.rw * 0.25, cy - 6, t.rw * 0.3], [cx, cy - 8, t.rw * 0.26]);
      for (const [qx, qy, r] of cl) p.ellipse(qx, qy + 2, r, 6, TC.pD);
      for (const [qx, qy, r] of cl) p.ellipse(qx - 1, qy - 1, r * 0.8, 4.5, TC.pM);
      for (const [qx, qy, r] of cl) p.ellipse(qx - 3, qy - 3, r * 0.45, 2, TC.pL);
      for (let i = 0; i < 14; i++) { const k = (sd * 7 + i * 37) % 100 / 100, q = (sd + i * 13) % 9; R(cx - t.rw * 0.9 + k * t.rw * 1.8, cy - 9 + q, 1, 1, q < 4 ? TC.pH : TC.pD); }
    } else {
      // a plane tree: straight mottled trunk and a tall round crown
      const cy = top + 26;
      for (let y = cy + 10; y <= base; y++) {
        const xo = Math.round(x + t.lean * (base - y) / len);
        R(xo - 2, y, 5, 1, TC.plB);
        const k = (y * 7 + sd) % 23; if (k < 5) R(xo - 2 + (k % 3), y, 2, 1, TC.plC); else if (k < 8) R(xo + (k % 2), y, 2, 1, TC.plK);
      }
      p.line(cx, cy + 14, cx - 12, cy, TC.plK); p.line(cx, cy + 12, cx + 11, cy - 4, TC.plK);
      const blobs = [[0, -18, 1], [-0.7, -6, 0.85], [0.7, -8, 0.85], [-0.4, 8, 0.9], [0.5, 6, 0.9], [0, -2, 1]];
      for (const [bx, by, r] of blobs) p.circle(cx + bx * t.rw, cy + by, t.rw * 0.62 * r, TC.plD);
      for (const [bx, by, r] of blobs) p.circle(cx + bx * t.rw - 2, cy + by - 2, t.rw * 0.48 * r, TC.plM);
      for (const [bx, by, r] of blobs.slice(0, 3)) p.circle(cx + bx * t.rw - 4, cy + by - 5, t.rw * 0.24 * r, TC.plL);
      for (let i = 0; i < 10; i++) { const a = (sd + i * 47) % 100 / 100, b = (sd * 3 + i * 29) % 100 / 100; R(cx - t.rw + a * t.rw * 1.6, cy - 30 + b * 40, 2, 2, TC.plH); }
    }
  }
}
// time of day runs with the distance: day, sunset, night, dawn. [position, night, sunset]
const TOD_LEN = 2600, TODK = [[0, 0, 0], [0.32, 0, 0], [0.42, 0, 1], [0.5, 1, 0.3], [0.56, 1, 0], [0.86, 1, 0], [0.93, 0.35, 0.7], [1, 0, 0]];
const SKY_SET = ["#3c3a78", "#5a4688", "#80508a", "#b05e80", "#d8706e", "#ec8a5a", "#f8a85a", "#ffc878"].map(h);
const SKY_NIGHT = ["#070a1c", "#0a0e24", "#0e142e", "#121a38", "#182242", "#1e2a4c", "#263456", "#30405e"].map(h);
const SKY_RAIN = ["#5a6270", "#626a78", "#6a727e", "#727a84", "#7a828a", "#828890", "#8a9096", "#92989c"].map(h);
const TINT_SET = [1.04, 0.84, 0.74], TINT_NIGHT = [0.34, 0.4, 0.66], TINT_RAIN = [0.8, 0.82, 0.88];
let TINT = [1, 1, 1], SKYROW = [];
const lerp = (a, b, k) => a + (b - a) * k;
const cR = (c) => c & 255, cG = (c) => (c >>> 8) & 255, cB = (c) => (c >>> 16) & 255;
const pack = (r, g, b) => ((255 << 24) | (clamp(b | 0, 0, 255) << 16) | (clamp(g | 0, 0, 255) << 8) | clamp(r | 0, 0, 255)) >>> 0;
const mixC = (a, b, k) => pack(lerp(cR(a), cR(b), k), lerp(cG(a), cG(b), k), lerp(cB(a), cB(b), k));
function env() {
  const ph = st === "title" ? 0.1 : (tod0 + meters / TOD_LEN) % 1;
  let i = 0; while (TODK[i + 1][0] < ph) i++;
  const [a, b] = [TODK[i], TODK[i + 1]], k = (ph - a[0]) / (b[0] - a[0]);
  NIGHT = lerp(a[1], b[1], k); SUNSET = lerp(a[2], b[2], k);
  TINT = [0, 1, 2].map((j) => { let v = lerp(1, TINT_SET[j], SUNSET); v = lerp(v, TINT_NIGHT[j], NIGHT); return lerp(v, v * TINT_RAIN[j], rain); });
}
function tintPx(c) { return pack(cR(c) * TINT[0], cG(c) * TINT[1], cB(c) * TINT[2]); }
function tintFrame() {
  if (TINT[0] > 0.995 && TINT[1] > 0.995 && TINT[2] > 0.995) return;
  const Cc = F.color, n = Cc.length, kr = TINT[0], kg = TINT[1], kb = TINT[2];
  for (let i = 0; i < n; i++) {
    const c = Cc[i];
    if (!c || (EM[i] && EM[i] === c)) continue;
    Cc[i] = (c & 0xff000000) | (Math.min(255, ((c >>> 16) & 255) * kb) << 16) | (Math.min(255, ((c >>> 8) & 255) * kg) << 8) | Math.min(255, (c & 255) * kr);
  }
}
const STARS = Array.from({ length: 46 }, (_, i) => [(i * 97 + 13) % 240, (i * 53 + 7) % 150 + 8, i % 5 === 0]);
// after the tint: stars and the moon only where the sky still shows, lit windows, rain
function drawNight() {
  const p = P(), Cc = F.color, FW = F.w;
  if (NIGHT > 0.3) {
    const a = (NIGHT - 0.3) / 0.7;
    for (const [sx, sy, big] of STARS) {
      const y = sy + 26, i = y * FW + sx;
      if (Cc[i] === tintPx(SKYROW[y] || 0) && (Math.sin(t * 2 + sx) > -0.6 || big)) { Cc[i] = mixC(Cc[i], h("#f4f4ff"), a * (big ? 1 : 0.7)) | 0; }
    }
    const mx = 44, my = 64, mc = mixC(h("#28304a"), h("#f4eed0"), a);
    for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) {
      if (x * x + y * y > 49 || (x - 3) * (x - 3) + (y + 1) * (y + 1) < 30) continue;
      const i = (my + y) * FW + mx + x;
      if (Cc[i] === tintPx(SKYROW[my + y] || 0)) Cc[i] = mc;
    }
    p.glow(mx, my, 24, h("#c8d0ff"), 0.25 * a);
  }
  if (rain > 0.02) {
    const n = Math.round(90 * rain), rc = h("#b8c8dc");
    for (let i = 0; i < n; i++) {
      const sx = ((i * 7919) % 997) / 997, sy = ((i * 6271) % 991) / 991;
      const y = ((sy * H + t * 420) % (H + 20)) - 10, x = ((sx * (W + 40) - t * 90 - (y * 0.22)) % (W + 40) + W + 40) % (W + 40) - 20;
      p.line(x, y, x - 2, y + 7, rc, 0.55);
    }
    for (let i = 0; i < 10 * rain; i++) {
      const k = Math.floor(t * 6) + i * 31, rx = (k * 73) % W, ry = Y.road + 6 + ((k * 37) % (Y.front - Y.road - 10));
      R(rx, ry, 3, 1, h("#9aa6b4"));
    }
  }
}
function drawSky() {
  const top = Y.base, n = SKY.length;
  for (let i = 0; i < n; i++) {
    let c = mixC(SKY[i], SKY_SET[i], SUNSET); c = mixC(c, SKY_NIGHT[i], NIGHT); c = mixC(c, SKY_RAIN[i], rain * 0.8);
    // pre-divide by the tint so that the sky ends up exactly this colour
    c = pack(cR(c) / TINT[0], cG(c) / TINT[1], cB(c) / TINT[2]);
    const y0 = Math.floor((i * top) / n), hh = Math.ceil(top / n) + 1;
    R(0, y0, W, hh, c);
    for (let y = y0; y < y0 + hh; y++) SKYROW[y] = c;
  }
  const p = P(), sx = W - 46, sy = Math.round(58 + SUNSET * 70 + NIGHT * 140);
  if (NIGHT < 0.8) {
    const k = 1 - NIGHT / 0.8;
    p.glow(sx, sy, 46, C.sunGlow, 0.35 * k * (1 - rain * 0.8));
    p.circle(sx, sy, 9, mixC(C.sun, h("#ff9050"), SUNSET));
  }
  // little pixel clouds drifting slowly
  for (let i = 0; i < 4; i++) {
    const w = 30 + i * 9, x = ((i * 97 - scroll * 0.04) % (W + 80) + W + 80) % (W + 80) - 40, y = 30 + i * 26;
    R(x, y, w, 4, C.white); R(x + 6, y - 3, w - 14, 3, C.white); R(x + 4, y + 4, w - 6, 2, h("#e8eef4"));
  }
}
function drawFar() {
  const fs = scroll * 0.2, base = Y.base;
  for (const f of far) if (f.k === "haze") { const x = f.x - fs; R(x, base - f.h, f.w, f.h, C.haze); R(x, base - f.h, f.w, 2, C.haze2); }
  for (const f of far) if (f.k === "cupola" || f.k === "dome") drawFarDome(f, Math.round(f.x - fs), base);
  for (const f of far) if (f.k === "pine") {
    const x = Math.round(f.x - fs), top = base - f.h;
    R(x, top + 6, 2, f.h - 6, C.trunk);
    R(x - 9, top, 20, 3, C.pineL); R(x - 14, top + 3, 30, 4, C.pine); R(x - 16, top + 7, 34, 4, C.pine); R(x - 12, top + 11, 26, 2, C.pine);
  }
}
function drawB(b, ox) {
  if (b.k) { drawZoneB(b, ox); return; }
  const x = Math.round(b.x - ox), base = Y.base, top = base - b.h, w = b.w;
  if (x > W || x + w < 0) return;
  R(x, top, w, b.h, b.c);
  R(x - 1, top - 3, w + 2, 3, b.d);
  R(x + w - 3, top, 3, b.h, b.d);
  if (b.ant) { R(x + 8, top - 13, 1, 10, C.pole); R(x + 4, top - 12, 9, 1, C.pole); R(x + 5, top - 9, 7, 1, C.pole); }
  const cols = Math.floor((w - 8) / 11), ox2 = x + Math.floor((w - cols * 11) / 2) + 2;
  let r = 0;
  for (let y = top + 9; y < base - 34; y += 15, r++) {
    for (let c = 0; c < cols; c++) {
      const wx = ox2 + c * 11, k = (r * 7 + c * 13 + b.s) % 6;
      R(wx, y, 7, 9, C.ink);
      if (k < 2) { R(wx, y, 7, 9, b.sh); R(wx + 3, y, 1, 9, b.d); }
      else if (k < 4) { R(wx, y, 2, 9, b.sh); R(wx + 5, y, 2, 9, b.sh); }
      else if (k === 4) { R(wx + 2, y + 1, 3, 3, C.cream); }
      if (NIGHT > 0.35 && (k === 4 || k === 1 || ((r * 3 + c * 5 + b.s) % 7 === 0)) && ((r * 11 + c * 3 + b.s) % 10) / 10 < NIGHT) lit(() => { R(wx, y, 7, 9, h("#ffd27a")); R(wx + 3, y, 1, 9, h("#e0a850")); });
    }
    if (b.bal && r % 2 === 1) {
      R(x + 3, y + 9, w - 7, 1, C.ink); R(x + 3, y + 13, w - 7, 1, C.ink);
      for (let i = x + 4; i < x + w - 4; i += 2) R(i, y + 10, 1, 3, C.ink);
    }
  }
  const sy = base - 22;
  R(x + 2, sy + 7, w - 6, 15, h("#3a2a2a"));
  R(x + 4, sy + 9, w - 10, 6, h("#5a4a4a"));
  const [a1, a2] = b.awn;
  for (let i = 0; i < w - 4; i += 4) { R(x + 1 + i, sy + 1, 2, 6, a1); R(x + 3 + i, sy + 1, Math.min(2, w - 4 - i - 2), 6, a2); }
  if (b.shop[0]) {
    const p = P(); R(x + 3, sy - 8, w - 8, 8, b.shop[1]);
    p.text(b.shop[0], x + (w - 2) / 2, sy - 6, C.cream, { align: "center" });
  }
}
// ---------- the zones' buildings and landmarks (middle layer, parallax 0.55)
const ZC = Object.fromEntries(Object.entries({
  trav: "#e2d6b8", travS: "#c4b694", travD: "#958a6c", water: "#4f7f7c", waterD: "#3c6664", waterL: "#86b0a8",
  marb: "#f2eee2", marbS: "#d4cebe", marbD: "#a29c8c", bronze: "#8a8a52", bronzeD: "#4e5232", gilt: "#d8b450",
  brick: "#b4643c", brickD: "#8a4628", brickL: "#d0825a", dark: "#3a2c24", grass: "#5a7a3a", dome: "#8e9eac", domeD: "#64727e",
  pv: "#a8784e", pvD: "#7a5434", pvL: "#c8986a", lead: "#6a7480",
}).map(([k, v]) => [k, h(v)]));
// monuments are floodlit at night: warm light, untouched by the night tint
let FLOOD = false;
const FL = (c) => (FLOOD ? pack(cR(c) * 0.95 + 30, cG(c) * 0.78 + 16, cB(c) * 0.5) : c);
function RF(x, y, w, hh, c) { R(x, y, w, hh, FL(c)); }
// the Tiber below the parapet, and the travertine parapet itself
function riverStrip(x, w) {
  const base = Y.base, wy = base - 24;
  R(x, wy, w, 17, ZC.water); R(x, wy, w, 2, ZC.waterD);
  for (let i = 0; i < w; i += 9) { const k = (Math.floor(i + x * 0.3 + t * 6) % 9 + 9) % 9; R(x + i + (k % 4), wy + 4 + (k % 3) * 4, 4, 1, ZC.waterL); }
  R(x, base - 8, w, 8, ZC.trav); R(x, base - 8, w, 1, ZC.marb); R(x, base - 1, w, 1, ZC.travS);
  for (let i = 3; i < w; i += 16) R(x + i, base - 7, 1, 6, ZC.travS);
}
function drawZoneB(b, ox) {
  const x = Math.round(b.x - ox), base = Y.base, w = b.w;
  if (x > W || x + w < 0) return;
  const p = P(), s = b.s;
  if (b.k === "bank" || b.k === "sinag" || b.k === "bridge") {
    // the far bank: its embankment wall, then houses, hazy with distance
    const wall = base - 30;
    if (b.k !== "bridge") {
      R(x, wall, w, 6, ZC.travS); R(x, wall, w, 1, ZC.trav);
      if (b.k === "bank") {
        const c = mixC(b.c, C.haze, 0.4), d = mixC(b.d, C.haze, 0.4), top = wall - b.h;
        R(x, top, w, b.h, c); R(x - 1, top - 2, w + 2, 2, d); R(x + w - 2, top, 2, b.h, d);
        for (let y = top + 6; y < wall - 6; y += 10) for (let wx = x + 4; wx < x + w - 6; wx += 8) {
          const k = (wx * 3 + y + s) % 5;
          if (NIGHT > 0.35 && k < 2) lit(() => R(wx, y, 4, 5, h("#f0c070"))); else R(wx, y, 4, 5, k === 0 ? b.sh : mixC(C.ink, C.haze, 0.3));
        }
      } else {
        // the Great Synagogue across the river, with its square aluminium dome
        const cx = x + w / 2, top = wall - 54;
        FLOOD = NIGHT > 0.45;
        const draw = () => {
          RF(x + 8, top, w - 16, 54, ZC.trav); RF(x + 8, top, w - 16, 3, ZC.travS); RF(x + w - 10, top, 2, 54, ZC.travS);
          for (let i = 0; i < 5; i++) { RF(x + 14 + i * 9, top + 18, 3, 30, ZC.marb); RF(x + 15 + i * 9, top + 18, 1, 30, ZC.travS); }
          RF(x + 12, top + 12, w - 24, 5, ZC.travS); RF(x + 12, wall - 6, w - 24, 6, ZC.travS);
          RF(cx - 14, top - 8, 28, 8, ZC.trav); RF(cx - 14, top - 8, 28, 1, ZC.marb);
          for (let y = 0; y < 20; y++) { const hw = Math.round(14 - (y / 20) ** 2 * 10); RF(cx - hw, top - 9 - y, hw * 2, 1, y % 5 === 0 ? ZC.domeD : ZC.dome); }
          RF(cx - 3, top - 34, 6, 6, ZC.dome); RF(cx - 1, top - 38, 2, 4, ZC.domeD);
        };
        if (FLOOD) lit(draw); else draw(); FLOOD = false;
      }
      riverStrip(x, w);
    } else {
      // a stone bridge over the river (like Ponte Sisto, with the round "occhialone" over the middle pier)
      riverStrip(x, w);
      const dy = base - 46;
      R(x, base - 34, w, 10, ZC.travS);
      R(x, dy, w, 12, ZC.trav); R(x, dy, w, 2, ZC.marb); R(x, dy + 11, w, 1, ZC.travD);
      for (let i = 0; i < 3; i++) {
        const ax = x + 16 + i * 32;
        R(ax - 1, dy + 12, 30, 10, ZC.trav);
        for (let y = 0; y < 10; y++) { const hw = Math.round(Math.sqrt(1 - ((10 - y) / 10) ** 2) * 13); R(ax + 14 - hw, dy + 12 + y, hw * 2, 1, y < 2 ? ZC.travD : ZC.waterD); }
      }
      p.circle(x + 46, dy + 8, 3, ZC.waterD); p.circle(x + 78, dy + 8, 3, ZC.waterD);
      R(x, dy - 4, w, 4, ZC.travS); for (let i = 2; i < w; i += 5) R(x + i, dy - 4, 2, 3, ZC.trav);
      R(x, base - 8, w, 8, ZC.trav); R(x, base - 8, w, 1, ZC.marb);
    }
    return;
  }
  FLOOD = NIGHT > 0.45 && (b.k === "vitt" || b.k === "col" || b.k === "colos" || b.k === "cols");
  const draw = () => drawMonument(p, b, x, base, w, s);
  if (FLOOD) lit(draw); else draw();
  FLOOD = false;
}
function drawMonument(p, b, x, base, w, s) {
  if (b.k === "palazzo") {
    // a Renaissance palazzo like Palazzo Venezia: plain stone walls, crenellated top, small framed windows
    const top = base - b.h, c = b.c, d = mixC(c, C.ink, 0.25), l = mixC(c, C.white, 0.2);
    R(x, top, w, b.h, c); R(x + w - 3, top, 3, b.h, d);
    for (let i = 0; i < w; i += 6) R(x + i, top - 4, 4, 4, c);
    R(x, top, w, 2, d);
    for (let y = top + 10, r = 0; y < base - 26; y += 18, r++) for (let wx = x + 6; wx < x + w - 10; wx += 13) {
      R(wx - 1, y - 1, 8, 12, l); R(wx, y, 6, 10, C.ink); R(wx, y + 4, 6, 1, l);
      if (NIGHT > 0.35 && (wx + r + s) % 3 === 0) lit(() => { R(wx, y, 6, 4, h("#ffd27a")); R(wx, y + 5, 6, 5, h("#ffd27a")); });
    }
    R(x + w / 2 - 6, base - 20, 12, 20, C.ink); R(x + w / 2 - 8, base - 22, 16, 2, l);
    if (s % 3 === 0) { const tx = x + 6, tw = 20; R(tx, top - 30, tw, 30, c); for (let i = 0; i < tw; i += 6) R(tx + i, top - 34, 4, 4, c); R(tx + 7, top - 22, 6, 9, C.ink); }
    return;
  }
  if (b.k === "vitt") {
    // the Vittoriano: white marble, steps, the long curved colonnade, a bronze quadriga on each end
    const top = base - b.h, cy = top + 34;
    for (let i = 0; i < 6; i++) RF(x + 20 - i * 3, base - 12 + i * 2, w - 40 + i * 6, 2, i % 2 ? ZC.marbS : ZC.marb);
    RF(x + 26, base - 52, w - 52, 40, ZC.marb); RF(x + 26, base - 52, w - 52, 2, ZC.marbS);
    RF(x + w / 2 - 10, base - 40, 20, 28, ZC.marbD); RF(x + w / 2 - 8, base - 38, 16, 26, ZC.marbS);
    // the Altare della Patria: the goddess Roma in her niche, two guards' flames
    RF(x + w / 2 - 3, base - 37, 6, 12, ZC.gilt); RF(x + w / 2 - 2, base - 40, 4, 3, ZC.gilt);
    for (const fx of [x + w / 2 - 16, x + w / 2 + 14]) { RF(fx, base - 20, 3, 8, ZC.bronzeD); RF(fx, base - 23, 3, 3, h("#ff9a30")); }
    // the equestrian statue of Victor Emmanuel II, in bronze
    const ex = x + w / 2 - 12, ey = base - 66;
    RF(ex + 4, ey + 8, 20, 6, ZC.marbS); RF(ex, ey, 18, 6, ZC.bronze); RF(ex + 14, ey - 5, 5, 7, ZC.bronze); RF(ex + 2, ey + 6, 2, 3, ZC.bronze); RF(ex + 14, ey + 6, 2, 3, ZC.bronze);
    RF(ex + 7, ey - 8, 5, 8, ZC.bronzeD); RF(ex + 8, ey - 11, 3, 3, ZC.bronzeD);
    // the colonnade
    RF(x + 30, cy, w - 60, base - 52 - cy, ZC.marbD);
    for (let i = x + 33; i < x + w - 33; i += 7) { RF(i, cy + 2, 4, base - 54 - cy, ZC.marb); RF(i + 3, cy + 2, 1, base - 54 - cy, ZC.marbS); }
    RF(x + 28, cy - 8, w - 56, 8, ZC.marb); RF(x + 28, cy - 2, w - 56, 2, ZC.marbS); RF(x + 26, cy - 10, w - 52, 2, ZC.marbS);
    // the two end porticoes, taller, with the quadrighe
    for (const px of [x, x + w - 34]) {
      RF(px, top + 22, 34, base - 12 - top - 22, ZC.marb); RF(px + 31, top + 22, 3, base - 12 - top - 22, ZC.marbS);
      for (let i = 0; i < 4; i++) RF(px + 4 + i * 7, top + 32, 4, base - 58 - top, ZC.marbD);
      RF(px - 2, top + 20, 38, 4, ZC.marbS);
      const qx = px + 6, qy = top + 6;
      RF(qx, qy + 6, 22, 6, ZC.bronze); for (let i = 0; i < 4; i++) { RF(qx + 1 + i * 5, qy + 12, 2, 2, ZC.bronze); RF(qx + 17 + (i % 2) * 3, qy + 2 + i, 3, 3, ZC.bronze); }
      RF(qx + 7, qy - 2, 4, 9, ZC.bronzeD); RF(qx + 3, qy - 5, 4, 3, ZC.bronzeD); RF(qx + 11, qy - 5, 4, 3, ZC.bronzeD); RF(qx + 8, qy - 5, 2, 3, ZC.gilt);
    }
    // the flag on top
    RF(x + w / 2, top - 6, 1, 14, C.pole);
    const wv = Math.floor(t * 4) % 2;
    RF(x + w / 2 + 1, top - 6 + wv, 4, 4, h("#2a9a4a")); RF(x + w / 2 + 5, top - 6, 4, 4, C.white); RF(x + w / 2 + 9, top - 6 + wv, 4, 4, h("#d8282a"));
    return;
  }
  if (b.k === "col") {
    // Trajan's Column: a pedestal, the shaft wound with its carved spiral, St Peter on top
    const cx = x + 13, top = base - b.h;
    RF(cx - 9, base - 18, 18, 18, ZC.marbS); RF(cx - 10, base - 20, 20, 3, ZC.marbD); RF(cx - 4, base - 14, 8, 6, ZC.marbD);
    RF(cx - 5, top + 12, 10, base - 20 - top - 12, ZC.marbS); RF(cx + 3, top + 12, 2, base - 20 - top - 12, ZC.marbD);
    for (let y = top + 14; y < base - 22; y += 7) for (let i = 0; i < 10; i++) RF(cx - 5 + i, y + (i >> 1), 1, 1, ZC.marbD);
    RF(cx - 7, top + 8, 14, 4, ZC.marbS); RF(cx - 3, top + 4, 6, 4, ZC.marbD);
    RF(cx - 1, top - 6, 3, 10, ZC.bronzeD); RF(cx - 1, top - 9, 3, 3, ZC.bronzeD);
    return;
  }
  if (b.k === "colos") {
    // the Colosseum: travertine arcades in three tiers and the attic above; the outer ring is broken off on the right
    const top = base - b.h, tier = Math.floor((b.h - 26) / 3), cut = x + Math.round(w * 0.68);
    for (let xx = x; xx < x + w; xx++) {
      const broken = xx > cut, k = broken ? Math.min(1, (xx - cut) / 30) : 0;
      const t0 = top + Math.round(k * (tier + 24)) + (broken ? ((xx * 7) % 5) : 0);
      const edge = xx - x < 10 || x + w - xx < 6 ? 1 : 0;
      RF(xx, t0, 1, base - t0, broken ? mixC(ZC.brick, ZC.trav, 0.35) : edge ? ZC.travS : ZC.trav);
    }
    // the attic with its small square windows
    for (let wx = x + 12; wx < cut - 6; wx += 22) RF(wx, top + 8, 6, 6, ZC.travD);
    RF(x, top + 22, cut - x, 2, ZC.travS); RF(x, top + 1, cut - x, 2, ZC.travS);
    for (let r = 0; r < 3; r++) {
      const y0 = top + 26 + r * tier, rowTop = r === 0 ? cut : x + w - 4;
      RF(x, y0 - 2, rowTop - x, 2, ZC.travS);
      for (let ax = x + 6; ax < rowTop - 8; ax += 13) {
        const ah = tier - 6;
        RF(ax, y0 + 4, 8, ah - 2, ZC.dark); RF(ax + 1, y0 + 3, 6, 1, ZC.dark); RF(ax + 2, y0 + 2, 4, 1, ZC.dark);
        RF(ax + 9, y0 + 1, 3, tier - 3, ZC.travS);
        if (r === 0 && ax > cut - 30) RF(ax + 2, y0 + 6, 3, ah - 8, mixC(ZC.dark, ZC.brick, 0.5));
      }
    }
    return;
  }
  if (b.k === "cols") {
    // three columns still standing with their entablature, like the Temple of Venus in Caesar's Forum
    const top = base - b.h;
    R(x, base - 12, w, 12, ZC.travS); R(x, base - 12, w, 1, ZC.trav);
    for (let i = 0; i < w; i += 7) R(x + i + (s % 3), base - 10 + (i % 3), 4, 2, ZC.travD);
    const gap = Math.floor((w - 12) / 3);
    for (let i = 0; i < 3; i++) {
      const cx = x + 4 + i * gap + Math.floor(gap / 2);
      RF(cx - 3, top + 10, 6, base - 12 - top - 10, ZC.marb); RF(cx - 1, top + 10, 1, base - 22 - top, ZC.marbS); RF(cx + 2, top + 10, 1, base - 22 - top, ZC.marbD);
      RF(cx - 5, top + 7, 10, 3, ZC.marbS); RF(cx - 4, base - 15, 8, 3, ZC.marbS);
    }
    RF(x + 4, top, gap * 3 + 4, 7, ZC.marb); RF(x + 4, top + 5, gap * 3 + 4, 2, ZC.marbD); RF(x + 4, top, gap * 2, 1, ZC.marbS);
    for (let i = 0; i < 4; i++) R(x + 6 + ((s + i * 17) % (w - 12)), base - 13 - (i % 2), 3, 1, ZC.grass);
    return;
  }
  // ruin: a brick wall of the Fori with arched openings and a broken, grassy top
  const top = base - b.h;
  for (let xx = 0; xx < w; xx += 4) {
    const jag = ((s * 7 + xx * 13) % 17) - (xx > w * 0.6 ? (xx - w * 0.6) * 0.8 : 0);
    const t0 = top + Math.max(0, Math.round(-jag)) + (xx === 0 ? 6 : 0);
    R(x + xx, t0, Math.min(4, w - xx), base - t0, ZC.brick);
    R(x + xx, t0, Math.min(4, w - xx), 2, ZC.grass);
  }
  for (let y = top + 8; y < base; y += 4) for (let xx = ((y >> 2) % 2) * 4; xx < w; xx += 8) R(x + xx, y, 4, 1, ZC.brickD);
  const n = w > 60 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const ax = x + Math.round((w / (n + 1)) * (i + 1)) - 7, ay = base - Math.min(40, b.h - 14);
    R(ax, ay + 7, 14, base - ay - 7, ZC.dark);
    for (let y = 0; y < 7; y++) { const hw = Math.round(Math.sqrt(1 - ((7 - y) / 7) ** 2) * 7); R(ax + 7 - hw, ay + y, hw * 2, 1, ZC.dark); }
    R(ax - 2, ay - 2, 18, 2, ZC.brickL);
  }
}
// far skyline domes: St Peter's behind the Tiber, smaller church domes in the centre
function drawFarDome(f, x, base) {
  const p = P(), big = f.k === "cupola", r = big ? 22 : 12, dy = base - (big ? 96 : 70), c = mixC(h("#a8b4b8"), C.haze, 0.35), d = mixC(h("#7e8c92"), C.haze, 0.35);
  R(x - r - 2, dy, r * 2 + 4, base - dy, C.haze2); R(x - r, dy - 6, r * 2, 6, C.haze);
  for (let y = 0; y < r; y++) { const hw = Math.round(Math.sqrt(1 - (y / r) ** 2) * r); R(x - hw, dy - 6 - y, hw * 2, 1, y % 6 === 2 ? d : c); }
  R(x - 3, dy - 6 - r - 7, 6, 7, C.haze2); R(x - 1, dy - 6 - r - 11, 2, 4, d);
}
// a person standing on the pavement, side-on
function person(x, by, shirt, legs, skin, hat, arm) {
  R(x - 1, by - 6, 1, 6, legs); R(x + 1, by - 6, 1, 6, legs);
  R(x - 2, by - 12, 5, 6, shirt);
  R(x - 1, by - 15, 3, 3, skin);
  if (hat) R(x - 2, by - 16, 5, 1, hat), R(x - 1, by - 17, 3, 1, hat);
  if (arm === 1) R(x + 3, by - 15, 1, 4, skin); else if (arm === 2) R(x + 3, by - 11, 3, 1, skin);
}
const SKIN = ["#f0c8a0", "#d8a478", "#a8724a", "#6a4430"].map(h), SHIRT = ["#e83a4a", "#3a8ad8", "#f0e04a", "#f4f4f0", "#4ab870", "#ff8a3a", "#8a5ad8"].map(h);
function drawZoneProp(p, q, x, by) {
  const s = q.s;
  if (q.k === "tourists") {
    // a few tourists, one with a selfie stick or a camera up
    const n = 2 + (s % 2);
    for (let i = 0; i < n; i++) {
      const px = x + i * 7 - 6, bob = Math.floor(t * 2 + i + s) % 3 === 0 ? 1 : 0;
      person(px, by - bob, SHIRT[(s + i * 3) % SHIRT.length], h(i % 2 ? "#3a4a6a" : "#c8b890"), SKIN[(s + i) % 4], (s + i) % 3 === 0 ? h("#f4f4f0") : 0, i === n - 1 ? 1 : 0);
      if (i === n - 1) { R(px + 3, by - 22, 1, 7, C.pole); R(px + 2, by - 24, 3, 2, C.ink); }
    }
  } else if (q.k === "vigile") {
    // the traffic warden on the podium in Piazza Venezia: white helmet and gloves, waving the traffic on
    R(x - 9, by - 6, 18, 6, h("#e8e4d8")); R(x - 9, by - 6, 18, 1, C.white); for (let i = 0; i < 18; i += 6) R(x - 9 + i, by - 4, 3, 3, h("#d8282a"));
    const yb = by - 6, wave = Math.floor(t * 3) % 2;
    R(x - 1, yb - 7, 1, 7, h("#1e2a4a")); R(x + 1, yb - 7, 1, 7, h("#1e2a4a"));
    R(x - 2, yb - 14, 5, 7, h("#1e2a4a")); R(x - 2, yb - 10, 5, 1, C.white);
    R(x - 1, yb - 17, 3, 3, SKIN[0]); R(x - 2, yb - 19, 5, 2, C.white); R(x - 1, yb - 20, 3, 1, C.white);
    if (wave) { R(x + 3, yb - 19, 1, 5, h("#1e2a4a")); R(x + 3, yb - 21, 2, 2, C.white); } else { R(x + 3, yb - 13, 4, 1, h("#1e2a4a")); R(x + 7, yb - 14, 2, 2, C.white); }
    R(x - 4, yb - 13, 1, 4, h("#1e2a4a")); R(x - 4, yb - 10, 1, 2, C.white);
  } else if (q.k === "centurion") {
    // a "centurion" posing for photos by the Fori: red tunic, armour, helmet with a red crest, a spear
    R(x - 1, by - 5, 1, 5, SKIN[1]); R(x + 1, by - 5, 1, 5, SKIN[1]); R(x - 2, by - 6, 6, 2, h("#5a3a1a"));
    R(x - 2, by - 9, 5, 4, h("#c8202a")); R(x - 2, by - 13, 5, 4, h("#b8b8b0")); R(x - 2, by - 11, 5, 1, h("#8a8a84"));
    R(x - 1, by - 16, 3, 3, SKIN[1]); R(x - 2, by - 18, 5, 2, h("#d8c050")); R(x - 4, by - 20, 9, 2, h("#d8282a"));
    R(x + 4, by - 26, 1, 26, h("#6a4a2a")); R(x + 3, by - 29, 3, 3, h("#c8c8c0"));
    R(x - 4, by - 12, 2, 6, h("#a8202a"));
  } else if (q.k === "fence") {
    // the railing along the Fori, with the ruins below the road
    R(x - 24, by - 12, 50, 1, C.pole); R(x - 24, by - 5, 50, 1, C.pole);
    for (let i = -24; i < 26; i += 5) R(x + i, by - 13, 1, 13, C.pole);
  }
}
// the road surface of each zone: cobbles (sampietrini) on the Fori, zebra crossings in Piazza Venezia, guano on the Lungotevere
function roadDeco(z, x0, x1) {
  const by = Y.road, fy = Y.front;
  x0 = Math.max(0, Math.round(x0)); x1 = Math.min(W, Math.round(x1));
  if (x1 <= x0) return;
  if (z === "fori") {
    R(x0, by + 3, x1 - x0, fy - by - 3, h("#5c5652"));
    for (let y = by + 4, r = 0; y < fy; y += 4, r++) {
      R(x0, y, x1 - x0, 1, h("#46423e"));
      const off = (Math.floor(scroll) + r * 3) % 6;
      for (let x = x0 - off + 6; x < x1; x += 6) R(x, y + 1, 1, 3, h("#46423e"));
    }
    for (let x = -(Math.floor(scroll) % 30); x < W; x += 30) if (x >= x0 && x < x1) R(x, Y.dash, Math.min(15, x1 - x), 2, C.dash);
  } else if (z === "venezia") {
    const per = 300, sx = Math.floor((scroll + x0) / per) * per;
    for (let zx = sx; zx < scroll + x1; zx += per) {
      const lx = Math.round(zx + 120 - scroll);
      for (let y = by + 6; y < fy - 2; y += 6) if (lx + 18 > x0 && lx < x1) R(Math.max(lx, x0), y, Math.min(lx + 18, x1) - Math.max(lx, x0), 3, C.dash);
    }
  } else if (z === "tevere") {
    const s0 = Math.floor((scroll + x0) / 9);
    for (let i = s0; i < s0 + (x1 - x0) / 9 + 2; i++) {
      const k = ((i * 2654435761) >>> 0) / 4294967296, x = Math.round(i * 9 - scroll);
      if (k < 0.45 && x >= x0 && x < x1) { const y = by + 5 + Math.round(k * 140) % (fy - by - 8); R(x, y, 2, 1, h("#e8e0ea")); R(x + 1, y + 1, 1, 1, h("#7a5a7a")); }
    }
  }
}
// a murmuration of starlings over the Tiber: a dark cloud of dots that swells and folds
function drawMurmur() {
  const cx = 120 + Math.sin(t * 0.21) * 70, cy = 70 + Math.sin(t * 0.33) * 16, a = 0.55 + 0.35 * Math.sin(t * 0.5);
  for (let i = 0; i < 140; i++) {
    const u = (i * 0.618) % 1, v = ((i * 0.377) % 1) * 2 - 1;
    const ang = u * Math.PI * 2 + t * 0.4, rr = 30 * Math.sqrt((i % 37) / 37);
    const x = cx + Math.cos(ang) * rr * (1.6 + 0.7 * Math.sin(t * 0.7 + v)), y = cy + Math.sin(ang * 2 + t * 0.3) * rr * 0.45 * a + v * 6 * a;
    if (y < Y.base - 40) R(x, y, 1, 1, h("#1a1622"));
  }
}
function drawProps() {
  const p = P(), by = Y.road;
  for (const q of props) {
    const x = Math.round(q.x - scroll);
    if (x < -40 || x > W + 40) continue;
    if (q.k === "lamp") {
      R(x, by - 66, 2, 66, C.pole); R(x, by - 66, 9, 2, C.pole); R(x - 1, by - 3, 4, 3, C.pole);
      if (NIGHT > 0.2) { lit(() => R(x + 7, by - 64, 4, 3, C.head)); p.glow(x + 9, by - 60, 30, C.head, 0.45 * NIGHT); p.glow(x + 9, by - 4, 22, C.head, 0.25 * NIGHT); }
      else R(x + 7, by - 64, 4, 3, C.head);
    }
    else if (q.k === "parked") drawParked(p, x, by + 3, q.pc, q.tk, false);
    else if (q.k === "tourists" || q.k === "vigile" || q.k === "centurion" || q.k === "fence") drawZoneProp(p, q, x, by);
    else if (q.k === "bin") {
      R(x, by - 15, 22, 13, C.bin); R(x - 1, by - 17, 24, 3, C.binD); R(x + 2, by - 2, 2, 2, C.ink); R(x + 18, by - 2, 2, 2, C.ink);
      R(x + 20, by - 9, 7, 7, C.bag); R(x + 22, by - 11, 3, 2, C.bag); R(x - 6, by - 6, 6, 5, h("#e8e8e0")); R(x + 4, by - 20, 6, 4, C.bag);
    } else if (q.k === "scooter") { drawVespa(p, x, by, q.c, q.top);
    } else if (q.k === "bus") {
      R(x, by - 50, 2, 50, C.pole); R(x - 8, by - 58, 18, 10, h("#e8e8e8")); R(x - 8, by - 58, 18, 2, h("#d0602a"));
      p.text("BUS", x + 1, by - 55, C.ink, { align: "center" });
    } else if (q.k === "bush") {
      R(x - 9, by - 12, 20, 12, h("#3f6e3a")); R(x - 6, by - 16, 14, 4, h("#4f823f"));
      for (let i = 0; i < 6; i++) R(x - 7 + ((i * 7) % 17), by - 14 + ((i * 5) % 10), 2, 2, h("#f07aa8"));
    } else if (q.k === "metro") {
      R(x, by - 74, 3, 74, h("#5a5a60"));
      R(x - 7, by - 92, 17, 17, C.red); p.text("M", x + 2, by - 88, C.metroW, { font: "big", align: "center" });
      R(x - 16, by - 73, 35, 9, C.metroW); p.text("JONIO", x + 2, by - 71, C.red, { align: "center" });
      R(x + 10, by - 10, 34, 10, h("#2a2a2a")); R(x + 10, by - 16, 34, 1, C.red); R(x + 10, by - 16, 1, 6, C.red); R(x + 43, by - 16, 1, 6, C.red);
    }
  }
}
// a small parked car, as seen side-on (Roman colours, sometimes with a parking ticket)
function drawParked(p, x, by, pc, tk, hazard) {
  const [c, d] = pc;
  p.rect(x - 19, by - 2, 39, 3, C.shadow, 0.45);
  R(x - 18, by - 13, 37, 8, c); R(x - 17, by - 14, 35, 1, c); R(x - 18, by - 6, 37, 2, d);
  R(x - 12, by - 21, 22, 7, c); R(x - 11, by - 22, 19, 1, c); R(x - 14, by - 17, 2, 3, c); R(x + 10, by - 18, 3, 4, c);
  R(x - 11, by - 20, 9, 6, C.glass); R(x, by - 20, 9, 6, C.glass); R(x + 9, by - 18, 2, 4, C.glass);
  R(x - 10, by - 20, 3, 1, C.glassL); R(x + 1, by - 20, 3, 1, C.glassL);
  R(x - 1, by - 13, 1, 8, d); R(x - 7, by - 11, 3, 1, d); R(x + 3, by - 11, 3, 1, d); R(x + 11, by - 16, 2, 2, d);
  R(x - 20, by - 7, 4, 2, C.bumper); R(x + 17, by - 7, 4, 2, C.bumper);
  const blink = hazard && Math.floor(t * 3) % 2;
  R(x + 17, by - 12, 2, 2, blink ? h("#ffa020") : C.head); R(x - 19, by - 12, 2, 2, blink ? h("#ffa020") : C.tail);
  if (blink && NIGHT > 0.2) { p.glow(x + 18, by - 11, 10, h("#ffa020"), 0.5); p.glow(x - 18, by - 11, 10, h("#ffa020"), 0.5); }
  if (tk) { R(x + 3, by - 18, 3, 2, C.white); R(x + 3, by - 16, 3, 1, h("#e8d8a0")); }
  for (const wx of [x - 10, x + 11]) { p.circle(wx, by - 3, 4, C.tire); p.circle(wx, by - 3, 1.6, C.hub); }
}
// a Vespa-style scooter, parked or ridden
function drawVespa(p, x, by, c, top, rider) {
  const d = h("#2a2a30");
  p.rect(x - 9, by - 1, 19, 2, C.shadow, 0.4);
  for (const wx of [x - 6, x + 7]) { p.circle(wx, by - 3, 3, C.tire); R(wx, by - 3, 1, 1, C.hub); }
  p.ellipse(x - 4, by - 8, 6, 4, c); R(x - 9, by - 9, 9, 4, c); R(x - 1, by - 6, 7, 2, d);
  R(x + 5, by - 15, 3, 10, c); R(x + 6, by - 16, 2, 1, c); p.ellipse(x + 7, by - 6, 3, 2, c);
  R(x - 8, by - 13, 8, 2, C.ink); R(x - 7, by - 14, 6, 1, C.ink);
  R(x + 6, by - 20, 1, 5, C.pole); R(x + 3, by - 21, 7, 1, C.pole); R(x + 4, by - 23, 1, 2, C.pole);
  R(x + 7, by - 19, 2, 2, C.head);
  if (top) { R(x - 11, by - 17, 6, 4, d); R(x - 10, by - 18, 4, 1, d); }
  if (rider) {
    const [jk, hm] = rider;
    R(x - 5, by - 18, 5, 4, h("#2a3a5a")); R(x - 4, by - 26, 5, 9, jk); R(x, by - 23, 6, 2, jk);
    p.circle(x - 1, by - 29, 3, hm); R(x + 1, by - 30, 2, 2, C.glass);
  }
}
function drawLight(o) {
  const x = Math.round(o.x), by = Y.road, p = P();
  for (let y = by + 4; y < Y.front - 2; y += 6) R(x + 6, y, 16, 3, C.dash);
  R(x, by + 3, 3, Y.front - by - 4, C.white);
  R(x - 4, by - 64, 2, 64, C.pole); R(x - 5, by - 3, 4, 3, C.pole);
  R(x - 8, by - 84, 10, 22, h("#1a1a1e")); R(x - 9, by - 85, 12, 1, h("#2a2a30"));
  const on = o.ph === "red" ? 0 : o.ph === "yellow" ? 1 : 2, cols = [["#ff3a2a", "#4a1814"], ["#ffc020", "#4a3a14"], ["#3aff6a", "#143a1e"]];
  for (let i = 0; i < 3; i++) {
    const c = h(cols[i][i === on ? 0 : 1]);
    lit(() => { R(x - 5, by - 81 + i * 6, 4, 4, c); R(x - 6, by - 80 + i * 6, 6, 2, c); });
    if (i === on) p.glow(x - 3, by - 79 + i * 6, 12, c, 0.5 + 0.3 * NIGHT);
  }
}
function drawRoad() {
  const by = Y.road;
  R(0, Y.base, W, by - Y.base, C.walk);
  for (let x = -(Math.floor(scroll) % 12); x < W; x += 12) R(x, Y.base, 1, by - Y.base, C.walkL);
  R(0, Y.base + 8, W, 1, C.walkL);
  R(0, by, W, Y.front - by, C.road);
  R(0, by, W, 2, C.curb); R(0, by + 2, W, 1, C.roadD);
  for (let x = -(Math.floor(scroll) % 30); x < W; x += 30) R(x, Y.dash, 15, 2, C.dash);
  // each zone's surface, from where it came into view
  const ex = zoneEdge - scroll;
  if (ex > 0) roadDeco(ZONES[zonePrev].id, 0, ex);
  roadDeco(ZID(), Math.max(0, ex), W);
  // the famous potholes, and patches
  const s0 = Math.floor(scroll / 70);
  for (let i = s0; i < s0 + 6; i++) {
    const hsh = ((i * 2654435761) >>> 0) / 4294967296, x = i * 70 - scroll + hsh * 40;
    if (hsh > 0.8) R(x, by + 40 + (hsh - 0.8) * 50, 16, 4, C.roadL);
  }
}
function drawFront() {
  const y = Y.front;
  R(0, y, W, 2, C.curb); R(0, y + 2, W, H - y - 2, C.walk);
  for (let x = -(Math.floor(scroll * 1.1) % 14); x < W; x += 14) R(x, y + 2, 1, H - y, C.walkL);
}
function drawDecals() {
  for (const d of decals) {
    const x = d.x - scroll, y = d.y, k = d.big ? 2 : 1;
    const c = d.star ? h("#e2d4e6") : C.poo;
    R(x - 3 * k, y, 7 * k, 2, c); R(x - 1 * k, y - 1, 3 * k, 1, c); R(x + 4 * k, y + 1, 2, 1, c); R(x - 5 * k, y + 2, 2, 1, c); R(x, y + 1, 1, 1, d.star ? h("#7a3a7a") : C.pooD);
  }
}
function drawItems(lane) {
  const p = P();
  for (const it of items) {
    if (it.lane !== lane) continue;
    const gy = landY(lane);
    if (it.k === "coin") { coinFx.options.x = Math.round(it.x - scroll); coinFx.options.y = gy + 3; coinFx.draw(F); continue; }
    const x = Math.round(it.x - scroll), y = Math.round(gy - 6 + Math.sin(t * 5 + it.ph) * 2);
    p.rect(x - 6, gy + 2, 12, 2, C.shadow, 0.5);
    if (it.k === "scudo") { drawScudo(p, x, y - 3); continue; }
    if (it.k === "turbo") { drawMoka(p, x, y - 3); continue; }
    if (actDrawItem(p, it, x, y)) continue;
    p.glow(x, y, 10, it.k === "sponge" ? h("#a8e0ff") : h("#ffcf60"), 0.35);
    if (it.k === "sponge") {
      R(x - 6, y - 4, 12, 7, h("#f2d23a")); R(x - 6, y + 1, 12, 2, h("#3a9a4a"));
      R(x - 4, y - 3, 1, 1, h("#c9a820")); R(x + 1, y - 2, 2, 1, h("#c9a820")); R(x + 3, y - 4, 1, 1, h("#c9a820"));
      const bb = (t * 2) % 1; p.circle(x - 3, y - 7 - bb * 6, 1.5, h("#e8f6ff")); p.circle(x + 3, y - 9 - ((bb + 0.5) % 1) * 6, 1, h("#e8f6ff"));
    } else {
      R(x - 6, y - 2, 12, 4, h("#d99a3e")); R(x - 4, y - 4, 8, 2, h("#e8b45a")); R(x - 8, y, 2, 2, h("#b97a28")); R(x + 6, y, 2, 2, h("#b97a28"));
      R(x - 3, y - 3, 1, 1, C.white); R(x + 1, y - 4, 1, 1, C.white); R(x + 3, y - 2, 1, 1, C.white);
    }
  }
}
// the shield pickup: a red Roman scutum with a gold rim and boss, glowing and winking
const SCUTUM = [".kkkkkkkkkk.", "kggggggggggk", "kgrrrrrrrrgk", "kgrgrrrrgrgk", "kgrrrggrrrgk", "kgrrgwwgrrgk", "kgggwwgggggk", "kgrrgggdrrgk", "kgrrrddrrrgk", "kgrgrrrrgrgk", "kgrrrrrrrrgk", "kgeeeeeeeegk", "kggggggggggk", ".kkkkkkkkkk."];
const SCUTUM_PAL = { k: "#2a1006", g: "#ffc626", d: "#c08414", r: "#c8202a", e: "#8a1218", w: "#fff8c4" };
function drawScudo(p, x, y) {
  p.glow(x, y, 16, h("#ffd25e"), 0.45 + 0.15 * Math.sin(t * 6));
  p.sprite(SCUTUM, SCUTUM_PAL, x - 6, y - 7);
  const k = Math.floor(t * 4) % 6;
  if (k < 2) { const sx = x + (k ? -4 : 4), sy = y + (k ? 3 : -5); R(sx, sy - 1, 1, 3, C.white); R(sx - 1, sy, 3, 1, C.white); }
}
// the turbo pickup: a steaming moka pot (a Roman's real turbo) with a lightning bolt beside it
const MOKA = ["....kk......", "...kddk.....", ".kkkkkkkk...", "kwsssssssk..", ".kwssssssk..", ".kwsssssskkk", "..kwsssskk.k", "..kkkkkkk..k", "..kwssssk.k.", ".kwssssssk..", ".kwsssssssk.", "kwssssssssdk", "kkkkkkkkkkkk"];
const MOKA_PAL = { k: "#1a1c22", d: "#3c424c", s: "#a8b0bc", w: "#eef2f6" };
const BOLT = ["..yy", ".yy.", "yyyy", "..yy", ".yy.", "yy.."];
function drawMoka(p, x, y) {
  p.glow(x, y, 16, h("#ff9a30"), 0.4 + 0.15 * Math.sin(t * 7));
  p.sprite(MOKA, MOKA_PAL, x - 6, y - 6);
  const s = (t * 1.6) % 1;
  R(x - 4 - Math.round(s * 2), y - 8 - Math.round(s * 6), 1, 1, C.white); R(x - 2 + Math.round(s), y - 11 - Math.round(s * 5), 1, 1, h("#e2e6ec"));
  if (Math.floor(t * 4) % 4 < 3) p.sprite(BOLT, { y: "#ffe066" }, x + 5, y - 10);
}
// turbo speed lines, streaking over the road and through the air
function drawTurboLines() {
  if (turboT <= 0) return;
  const p = P(), k = Math.min(1, turboT / 0.6), f = Math.floor(t * 30);
  for (let i = 0; i < 18; i++) {
    const y = Math.round(36 + ((i * 53 + 17) % (H - 60))), len = 22 + ((i * 37) % 36), sp = 560 + ((i * 97) % 340);
    const x = Math.round(W + 60 - ((t * sp + i * 71) % (W + 120)));
    p.rect(x, y, len, 1, i % 3 ? C.white : h("#ffd680"), (0.5 + ((i + f) % 2) * 0.2) * k);
    p.rect(x + len, y, 4, 1, C.white, 0.85 * k);
  }
}
function drawMarkers() {
  const p = P(), g = grav();
  for (const q of poops) {
    const d = q.gy - q.y; if (d < 0) continue;
    const tl = (-q.vy + Math.sqrt(q.vy * q.vy + 2 * g * d)) / g, lx = q.x + q.vx * tl, k = clamp(1 - tl / 1.4, 0, 1);
    const w = 4 + k * (q.big ? 16 : 11);
    p.rect(lx - w / 2, q.gy - 1, w, 3, C.shadow, 0.45 + k * 0.5);
  }
}
function drawCar() {
  if (inv > 0 && Math.floor(t * 20) % 2 && st !== "dying") return;
  const p = P(), cx = Math.round(car.x), hop = car.hop > 0 ? Math.round(Math.sin((car.hop / 0.5) * Math.PI) * 7) : 0;
  const by = Y.car - hop + (st === "play" && !hop && Math.floor(t * 8) % 4 === 0 ? -1 : 0);
  if (hop) p.rect(cx - curCar().hw - 6, Y.car - 1, curCar().hw * 2 + 12, 3, C.shadow, 0.4);
  if (turboT > 0) {
    // exhaust flames flicker out behind
    const ex = cx - curCar().hw - 3, ey = by - 5, n = Math.floor(t * 24) % 3, L1 = 10 + n * 4;
    p.glow(ex - 4, ey, 10, h("#ff7a20"), 0.35);
    R(ex - L1, ey - 1, L1, 3, h("#ff6a1a")); R(ex - L1 - 2, ey, 2, 1, h("#a83a10"));
    R(ex - Math.round(L1 * 0.65), ey - 1, Math.round(L1 * 0.65), 2, h("#ffa830")); R(ex - 4, ey, 4, 1, h("#ffe066")); R(ex - 2, ey, 2, 1, h("#a3dcff"));
  }
  CU.drawPlayer(p, cx, by, car.wheel);
  drawPaxSeat(p, cx, by);
  for (const s of car.splats) {
    if (s.crack) { const x = cx + s.dx, y = by + s.dy; for (let i = 0; i < 5; i++) { R(x + i, y + i, 1, 1, C.ink); R(x - i, y + (i >> 1), 1, 1, C.ink); R(x + (i >> 1), y - i, 1, 1, C.ink); } continue; }
    const x = cx + s.dx, y = by + s.dy, k = s.big ? 3 : 2;
    R(x - 1, y - 1, 4 * k + 2, 2 * k + 2, C.pooD); R(x, y, 4 * k, 2 * k, C.poo); R(x + 1, y - 1, 2 * k, 1, C.poo); R(x + 1, y + 2 * k, 1, 2 + k, C.poo); R(x + 3 * k, y + 2 * k, 1, 1 + k, C.poo); R(x + 2, y + 1, 1, 1, C.pooD);
  }
  if (shineT > 0) {
    // fresh from the car wash: glints wink across the bodywork
    const cc = curCar(), k = Math.floor(t * 9);
    for (let i = 0; i < 4; i++) {
      const sx = cx - cc.hw + ((k * 13 + i * 29) % (cc.hw * 2)), sy = by - 4 - ((k * 7 + i * 17) % (cc.h - 4)), c = i % 2 ? C.white : C.glassL;
      R(sx, sy - 1, 1, 3, c); R(sx - 1, sy, 3, 1, c);
    }
  }
  if (scudoFx) {
    // the gold shield hides the umbrella bubble while it lasts; it blinks in its last 2 seconds
    if (scudoT > 2 || Math.floor(t * 8) % 2) { scudoFx.options.x = cx; scudoFx.options.y = Y.car + 4; scudoFx.draw(F); }
    const bw = 30, bx = cx - bw / 2, bt = Y.car - 58, f = clamp(scudoT / SCUDO_T, 0, 1);
    R(bx - 1, bt - 1, bw + 2, 4, C.ink); R(bx, bt, Math.ceil(bw * f), 2, scudoT > 2 ? C.gold : h("#ff8a2a"));
  } else if (shieldFx) { shieldFx.options.x = cx; shieldFx.options.y = Y.car + 4; shieldFx.draw(F); }
  if (turboT > 0) {
    // the turbo's bar, under the shield's when both are on, with a little bolt so the two can't be mixed up
    const bw = 30, bx = cx - bw / 2, bt = scudoT > 0 ? Y.car - 53 : by - curCar().h - 9, f = clamp(turboT / TURBO_T, 0, 1);
    R(bx - 1, bt - 1, bw + 2, 4, C.ink); R(bx, bt, Math.ceil(bw * f), 2, turboT > 2 || Math.floor(t * 8) % 2 ? h("#5eb0ff") : h("#ff8a2a"));
    R(bx - 5, bt - 2, 2, 2, h("#ffe066")); R(bx - 6, bt, 3, 1, h("#ffe066")); R(bx - 5, bt + 1, 1, 2, h("#ffe066"));
  }
}
function wheel(p, wx, wy, r, a, hub) {
  p.circle(wx, wy, r, C.tire); p.circle(wx, wy, r * 0.45, hub || C.hub);
  R(Math.round(wx + Math.cos(a) * r * 0.45), Math.round(wy + Math.sin(a) * r * 0.45), 1, 1, C.tire);
}
function drawRed(p, cx, by, a) {
  p.rect(cx - 23, by - 1, 46, 4, C.shadow, 0.5);
  R(cx - 20, by - 16, 40, 11, C.car); R(cx - 22, by - 14, 44, 8, C.car);
  R(cx - 20, by - 16, 40, 1, C.carL); R(cx - 22, by - 7, 44, 2, C.carD);
  R(cx - 13, by - 27, 24, 11, C.car); R(cx - 12, by - 28, 21, 1, C.carL);
  R(cx + 11, by - 25, 2, 9, C.car); R(cx + 13, by - 22, 2, 6, C.car);
  R(cx - 11, by - 25, 10, 8, C.glass); R(cx + 1, by - 25, 9, 8, C.glass); R(cx + 10, by - 23, 2, 6, C.glass); R(cx + 12, by - 20, 2, 3, C.glass);
  R(cx - 10, by - 24, 2, 1, C.glassL); R(cx - 9, by - 23, 1, 1, C.glassL); R(cx + 2, by - 24, 2, 1, C.glassL); R(cx + 3, by - 23, 1, 1, C.glassL);
  R(cx - 1, by - 15, 1, 9, C.carD); R(cx + 3, by - 13, 4, 1, C.carD); R(cx - 9, by - 13, 4, 1, C.carD);
  R(cx - 23, by - 9, 3, 3, C.bumper); R(cx + 20, by - 9, 3, 3, C.bumper);
  R(cx + 19, by - 13, 3, 3, C.head); R(cx - 22, by - 13, 2, 3, C.tail);
  p.glow(cx + 23, by - 12, 7, C.head, 0.25);
  for (const wx of [cx - 12, cx + 12]) { R(wx - 6, by - 8, 12, 3, C.carD); wheel(p, wx, by - 3, 4.5, a); }
}
// a black three-door 4x4: tall boxy cabin, roof rails, grey flared arches, spare wheel on the tailgate
function drawJeep(p, cx, by, a) {
  const B = h("#1c1d22"), BL = h("#464a55"), BD = h("#0b0b0e"), G = h("#3e5560"), GL = h("#9ab8c4"), S = h("#a4a8b0"), PL = h("#34343a");
  p.rect(cx - 27, by - 1, 54, 4, C.shadow, 0.5);
  R(cx - 22, by - 18, 44, 12, B); R(cx - 23, by - 16, 46, 8, B);
  R(cx - 22, by - 18, 44, 1, BL);
  R(cx - 20, by - 31, 34, 13, B); R(cx - 20, by - 32, 33, 1, BL);
  R(cx - 18, by - 34, 29, 1, S); R(cx - 17, by - 33, 1, 1, S); R(cx - 4, by - 33, 1, 1, S); R(cx + 9, by - 33, 1, 1, S);
  R(cx + 14, by - 30, 2, 12, B); R(cx + 16, by - 27, 2, 9, B);
  R(cx - 17, by - 29, 11, 9, G); R(cx - 2, by - 29, 13, 9, G); R(cx + 11, by - 28, 3, 8, G); R(cx + 14, by - 26, 2, 6, G);
  R(cx - 16, by - 28, 3, 1, GL); R(cx - 1, by - 28, 3, 1, GL); R(cx, by - 27, 1, 1, GL);
  R(cx - 4, by - 30, 1, 23, BD); R(cx + 17, by - 17, 1, 10, BD); R(cx + 1, by - 15, 4, 1, S);
  R(cx + 12, by - 23, 3, 2, B);
  R(cx - 22, by - 10, 44, 2, PL);
  R(cx + 21, by - 12, 4, 6, PL); R(cx - 25, by - 12, 4, 6, PL);
  R(cx + 21, by - 17, 3, 3, C.head); R(cx + 21, by - 14, 2, 1, S); R(cx - 23, by - 18, 2, 4, C.tail);
  p.glow(cx + 25, by - 16, 8, C.head, 0.25);
  p.circle(cx - 26, by - 21, 6.5, BD); p.circle(cx - 26, by - 21, 4.5, PL); p.circle(cx - 26, by - 21, 2, S);
  for (const wx of [cx - 13, cx + 13]) { R(wx - 8, by - 12, 16, 3, PL); R(wx - 9, by - 10, 2, 3, PL); R(wx + 7, by - 10, 2, 3, PL); wheel(p, wx, by - 4, 6, a, S); }
}
// a tiny yellow city car
function drawMicro(p, cx, by, a) {
  const Y1 = h("#f2c230"), Y2 = h("#c8961a"), Y3 = h("#ffe27a");
  p.rect(cx - 17, by - 1, 34, 4, C.shadow, 0.5);
  R(cx - 15, by - 15, 30, 10, Y1); R(cx - 16, by - 13, 32, 7, Y1); R(cx - 15, by - 15, 30, 1, Y3);
  R(cx - 11, by - 28, 20, 13, Y1); R(cx - 10, by - 29, 17, 1, Y3); R(cx + 9, by - 25, 2, 10, Y1); R(cx + 11, by - 21, 2, 6, Y1);
  R(cx - 9, by - 26, 8, 8, C.glass); R(cx + 1, by - 26, 7, 8, C.glass); R(cx + 8, by - 24, 2, 6, C.glass); R(cx + 10, by - 20, 1, 3, C.glass);
  R(cx - 8, by - 25, 2, 1, C.glassL); R(cx + 2, by - 25, 2, 1, C.glassL);
  R(cx - 16, by - 7, 32, 1, Y2); R(cx, by - 15, 1, 8, Y2); R(cx + 3, by - 13, 3, 1, Y2);
  R(cx + 14, by - 13, 2, 3, C.head); R(cx - 16, by - 13, 2, 3, C.tail); p.glow(cx + 17, by - 12, 6, C.head, 0.25);
  for (const wx of [cx - 9, cx + 9]) wheel(p, wx, by - 3, 4, a);
}
// a teal convertible: no roof, a driver in sunglasses
function drawCabrio(p, cx, by, a) {
  const T1 = h("#2aa0a0"), T2 = h("#17686a"), T3 = h("#7adcd2");
  p.rect(cx - 24, by - 1, 48, 4, C.shadow, 0.5);
  R(cx - 21, by - 15, 42, 10, T1); R(cx - 23, by - 13, 46, 7, T1); R(cx - 21, by - 15, 42, 1, T3); R(cx - 23, by - 6, 46, 1, T2);
  R(cx - 13, by - 16, 22, 2, h("#3a1a12"));
  R(cx - 9, by - 21, 4, 6, h("#7a3020")); R(cx - 4, by - 23, 6, 7, h("#e0a878")); R(cx - 4, by - 24, 7, 2, h("#3a2418")); R(cx - 1, by - 21, 4, 1, C.ink);
  R(cx + 8, by - 23, 1, 8, h("#c8ccd2")); R(cx + 9, by - 21, 1, 6, C.glass); R(cx + 10, by - 19, 1, 4, C.glass);
  R(cx + 1, by - 12, 4, 1, T2); R(cx - 1, by - 14, 1, 8, T2);
  R(cx + 20, by - 12, 3, 3, C.head); R(cx - 23, by - 12, 2, 3, C.tail); p.glow(cx + 24, by - 11, 7, C.head, 0.25);
  for (const wx of [cx - 13, cx + 13]) { R(wx - 6, by - 8, 12, 3, T2); wheel(p, wx, by - 3, 4.5, a); }
}
// ---------- two-wheelers: a rider in full gear, drawn with the painter's beams; the player's bikes face right
// the player's helmet comes from the workshop; the paint swap is off while the rider is drawn
function rider(p, o) { const m = RMAP; RMAP = null; o = CU.helmet(o); riderBase(p, o); CU.helmetPost(p, o); RMAP = m; }
function riderBase(p, o) {
  const [hx, hy] = o.hip, [kx, ky] = o.knee, [fx, fy] = o.foot, [sx, sy] = o.sh, [bx, by] = o.hand, [ex, ey] = o.head;
  p.poly([[hx - 3, hy], [hx + 3, hy], [sx + 3, sy], [sx - 3, sy]], o.jk); p.beam(hx - 3, hy - 1, sx - 3, sy + 1, 1, o.jkD);
  R(ex - 1, ey + 3, 3, sy - ey - 2, o.jkD);
  p.beam(hx, hy, kx, ky, 3, o.pt); p.beam(kx, ky, fx, fy - 1, 2.6, o.pt);
  R(fx - 1, fy - 2, 4, 2, C.ink);
  if (o.stripe) p.beam(hx + 1, hy - 4, sx + 1, sy + 3, 1, o.stripe);
  p.beam(sx + 1, sy + 1, bx, by, 2, o.jkD); R(bx - 1, by - 1, 2, 2, C.ink);
  p.circle(ex, ey, 4.2, o.hm);
  if (o.hmD) R(ex - 4, ey, 2, 3, o.hmD);
  R(ex, ey - 1, 5, o.full ? 2 : 3, o.visor); R(ex + 3, ey - 1, 1, 1, C.glassL);
  if (o.full) R(ex + 1, ey + 1, 3, 2, o.hm);
  if (o.peak) { R(ex - 2, ey - 5, 7, 1, o.peak); R(ex + 4, ey - 4, 2, 1, o.peak); }
}
// spoked wheel with a chunky tyre
function spokeWheel(p, wx, wy, r, a, rim, knobs) {
  p.circle(wx, wy, r, C.tire); p.circle(wx, wy, r - 1.5, rim); p.circle(wx, wy, r - 2.2, h("#2e2c34"));
  for (let k = 0; k < 3; k++) { const q = a + (k * Math.PI) / 3, l = r - 2.4; p.line(wx - Math.cos(q) * l, wy - Math.sin(q) * l, wx + Math.cos(q) * l, wy + Math.sin(q) * l, h("#7a7e86")); }
  p.circle(wx, wy, 1.2, C.hub);
  if (knobs) for (let k = 0; k < 10; k++) { const q = a * 0.6 + (k * Math.PI) / 5; R(Math.round(wx + Math.cos(q) * (r + 0.4)), Math.round(wy + Math.sin(q) * (r + 0.4)), 1, 1, C.tire); }
}
// a mint high-wheel scooter, the Roman classic
function drawScoot(p, cx, by, a) {
  const M1 = h("#8fd6bc"), M2 = h("#4f9a80"), M3 = h("#d2f4e6"), GR = h("#4a4d54"), BK = h("#1e1e24");
  p.rect(cx - 20, by - 1, 40, 3, C.shadow, 0.5);
  spokeWheel(p, cx - 12, by - 5, 5, a, C.hub, false); spokeWheel(p, cx + 13, by - 5, 5, a, C.hub, false);
  R(cx - 15, by - 11, 12, 4, GR); R(cx - 14, by - 8, 6, 1, h("#2c2e34"));
  R(cx - 18, by - 16, 15, 5, M1); R(cx - 17, by - 17, 13, 1, M1); R(cx - 18, by - 12, 15, 1, M2); R(cx - 16, by - 15, 9, 1, M3);
  R(cx - 20, by - 15, 2, 2, C.tail); R(cx - 21, by - 19, 5, 1, GR);
  R(cx - 17, by - 20, 14, 3, BK); R(cx - 16, by - 21, 11, 1, BK);
  R(cx - 4, by - 10, 12, 3, M1); R(cx - 4, by - 7, 12, 1, M2);
  R(cx + 7, by - 22, 4, 15, M1); R(cx + 10, by - 21, 3, 10, M1); R(cx + 7, by - 22, 1, 15, M3); R(cx + 12, by - 15, 1, 4, M2);
  p.beam(cx + 11, by - 13, cx + 13, by - 5, 1.6, C.hub);
  R(cx + 9, by - 12, 9, 2, M1); R(cx + 9, by - 10, 9, 1, M2);
  R(cx + 8, by - 27, 3, 6, M2); R(cx + 6, by - 28, 9, 3, M1); R(cx + 6, by - 28, 9, 1, M3);
  R(cx + 14, by - 27, 2, 2, C.head); p.glow(cx + 16, by - 26, 6, C.head, 0.25);
  R(cx + 8, by - 32, 1, 4, C.pole); R(cx + 7, by - 33, 3, 1, C.pole);
  rider(p, { hip: [cx - 9, by - 20], knee: [cx - 1, by - 21], foot: [cx + 2, by - 9], sh: [cx - 7, by - 31], hand: [cx + 8, by - 28], head: [cx - 6, by - 35],
    jk: h("#3a5a8a"), jkD: h("#263e62"), pt: h("#2a2a34"), hm: h("#d8302a"), hmD: h("#9a1c18"), visor: h("#2a3a4a"), full: false });
}
// a dark blue maxi-scooter with a tall screen and a top box
function drawMaxi(p, cx, by, a) {
  const B1 = h("#3a4c72"), B2 = h("#222e48"), B3 = h("#7088b4"), BK = h("#1a1a20"), BK2 = h("#2e2e36"), GR = h("#4a4d54");
  p.rect(cx - 22, by - 1, 44, 3, C.shadow, 0.5);
  wheel(p, cx - 14, by - 5, 5, a, h("#c8ccd2")); wheel(p, cx + 14, by - 5, 5, a, h("#c8ccd2"));
  R(cx - 16, by - 10, 13, 4, GR);
  R(cx - 20, by - 16, 17, 6, B1); R(cx - 19, by - 17, 15, 1, B3); R(cx - 12, by - 11, 13, 3, B2); R(cx - 18, by - 12, 14, 1, B2);
  R(cx - 21, by - 15, 2, 2, C.tail);
  R(cx - 2, by - 11, 10, 3, B1); R(cx - 2, by - 8, 10, 1, B2);
  p.poly([[cx + 6, by - 23], [cx + 11, by - 21], [cx + 19, by - 12], [cx + 18, by - 9], [cx + 7, by - 9]], B1);
  R(cx + 7, by - 22, 1, 13, B3); R(cx + 10, by - 12, 8, 1, B3);
  R(cx + 15, by - 15, 3, 2, C.head); p.glow(cx + 19, by - 14, 7, C.head, 0.25);
  R(cx + 11, by - 9, 7, 2, B2);
  p.poly([[cx + 7, by - 23], [cx + 11, by - 23], [cx + 7, by - 32], [cx + 5, by - 32]], C.glass, 0.6); p.line(cx + 11, by - 23, cx + 7, by - 32, C.glassL, 0.8);
  R(cx - 18, by - 20, 15, 3, BK); R(cx - 15, by - 22, 4, 2, BK);
  R(cx - 23, by - 26, 8, 7, BK2); R(cx - 23, by - 27, 7, 1, h("#44444e")); R(cx - 23, by - 22, 1, 2, C.tail); R(cx - 20, by - 24, 3, 1, h("#5a5a64"));
  R(cx + 3, by - 26, 5, 2, BK2);
  rider(p, { hip: [cx - 8, by - 20], knee: [cx, by - 20], foot: [cx + 4, by - 10], sh: [cx - 7, by - 31], hand: [cx + 6, by - 26], head: [cx - 6, by - 35],
    jk: h("#2c2c34"), jkD: h("#18181e"), pt: h("#3a4250"), hm: h("#f0f0ec"), hmD: h("#b8bcc2"), visor: h("#1a2430"), full: true, stripe: h("#e0b020") });
}
// a tall adventure bike in red, white and black, "V85" on the tank (a resemblance, no maker's badge)
function drawGuzzi(p, cx, by, a) {
  const RD = h("#d6282a"), RK = h("#8e1416"), WH = h("#f4f4f0"), WG = h("#c4c6c8"), BK = h("#1a1a1e"), BK2 = h("#303036"), SV = h("#b4b8be"), SVL = h("#e4e8ec");
  p.rect(cx - 23, by - 1, 46, 4, C.shadow, 0.5);
  spokeWheel(p, cx - 15, by - 6, 6, a, SV, true); spokeWheel(p, cx + 16, by - 6, 6.4, a, SV, true);
  p.beam(cx - 4, by - 9, cx - 15, by - 6, 2.2, BK);
  // silver rear subframe and rack, red tail, tail light
  p.beam(cx - 6, by - 12, cx - 19, by - 19, 1.4, SV); R(cx - 23, by - 21, 11, 1, SV); R(cx - 23, by - 20, 1, 2, SV);
  R(cx - 21, by - 19, 3, 2, C.tail);
  // exhaust
  p.beam(cx - 4, by - 7, cx - 10, by - 12, 1.6, SV);
  R(cx - 22, by - 16, 12, 4, SV); R(cx - 22, by - 16, 12, 1, SVL); R(cx - 23, by - 15, 1, 2, BK); R(cx - 17, by - 16, 1, 4, BK); R(cx - 14, by - 16, 1, 4, BK);
  // engine: black finned cylinder, silver sump guard, header pipe, red frame tubes
  R(cx - 5, by - 14, 13, 9, BK2); R(cx + 1, by - 14, 6, 6, h("#3e3e46"));
  for (let i = 0; i < 3; i++) R(cx + 1, by - 13 + i * 2, 6, 1, BK);
  p.beam(cx + 8, by - 13, cx + 8, by - 6, 1.6, SV);
  R(cx - 1, by - 6, 10, 2, SV); R(cx, by - 4, 7, 1, WG);
  p.beam(cx + 11, by - 19, cx + 7, by - 9, 1.4, RD); p.beam(cx - 3, by - 14, cx - 5, by - 8, 1.4, RD);
  R(cx - 6, by - 11, 3, 4, SV);
  // red side panel and seat
  R(cx - 12, by - 16, 12, 3, RD); R(cx - 12, by - 13, 9, 1, RK); R(cx - 9, by - 15, 3, 1, BK);
  R(cx - 20, by - 20, 9, 2, BK); R(cx - 11, by - 19, 9, 2, BK); R(cx - 3, by - 21, 2, 2, BK);
  // tank: black top, red band, white with V85
  R(cx - 2, by - 23, 14, 1, BK); R(cx - 2, by - 22, 14, 2, RD); R(cx - 1, by - 21, 3, 1, BK);
  R(cx - 2, by - 20, 14, 6, WH); R(cx - 2, by - 14, 14, 1, WG);
  p.text("V85", cx + 1, by - 20, BK);
  // fork, beak mudguard, headlight, screen, bars and mirror
  p.beam(cx + 12, by - 20, cx + 16, by - 6, 2, SV); R(cx + 11, by - 21, 3, 2, BK2);
  p.poly([[cx + 12, by - 19], [cx + 21, by - 17], [cx + 21, by - 15], [cx + 12, by - 15]], RD); R(cx + 13, by - 15, 8, 1, WH); R(cx + 20, by - 17, 2, 2, BK);
  R(cx + 12, by - 23, 3, 4, BK2); R(cx + 14, by - 22, 1, 2, C.head); p.glow(cx + 16, by - 21, 7, C.head, 0.25);
  p.poly([[cx + 11, by - 23], [cx + 14, by - 23], [cx + 12, by - 30], [cx + 10, by - 30]], h("#5a6470"), 0.85);
  R(cx + 4, by - 25, 6, 1, BK); R(cx + 4, by - 26, 3, 2, BK2); R(cx + 5, by - 29, 1, 3, BK); R(cx + 4, by - 30, 3, 2, BK);
  rider(p, { hip: [cx - 8, by - 20], knee: [cx - 2, by - 19], foot: [cx - 3, by - 8], sh: [cx - 6, by - 31], hand: [cx + 5, by - 25], head: [cx - 4, by - 35],
    jk: h("#6a6e78"), jkD: h("#464a54"), pt: h("#26262c"), hm: RD, hmD: RK, visor: h("#1a2430"), full: true, stripe: RD });
}
function drawObs(lane) {
  const p = P();
  for (const o of obs) {
    if (o.k === "light" || o.act || Math.round(o.lf ?? o.lane) !== lane) continue;
    const x = Math.round(o.x), gy = o.k === "moto" ? Math.round(laneBase(0) + (laneBase(1) - laneBase(0)) * o.lf) : laneBase(lane);
    if (o.k === "moto") {
      drawVespa(p, x, gy, o.rc, false, [o.col[0], o.col[1]]);
      if (o.sw < 0.5 && o.x > car.x + 110 && Math.floor(t * 8) % 2) R(x + 9, gy - 12, 2, 2, h("#ffa020"));
      continue;
    }
    if (o.k === "wash") { drawWashBack(p, o, x, gy); continue; }
    if (o.k === "dp") { drawParked(p, x, gy, o.col, false, true); continue; }
    if (o.k === "kick") {
      p.rect(x - 11, gy - 1, 24, 2, C.shadow, 0.4);
      R(x - 10, gy - 4, 16, 2, h("#2a2a2e")); p.line(x + 6, gy - 4, x + 14, gy - 12, h("#7ad03a")); p.line(x + 7, gy - 4, x + 15, gy - 12, h("#7ad03a"));
      R(x + 13, gy - 15, 2, 6, h("#2a2a2e")); R(x - 6, gy - 6, 8, 2, h("#7ad03a"));
      p.circle(x - 9, gy - 2, 2, C.tire); p.circle(x + 5, gy - 2, 2, C.tire);
      continue;
    }
    if (o.k === "hole") {
      R(x - 11, gy - 5, 22, 5, C.roadD); R(x - 9, gy - 6, 18, 1, C.roadD); R(x - 8, gy - 4, 16, 3, h("#232127")); R(x - 6, gy - 5, 10, 1, h("#2e2b33"));
      R(x - 11, gy, 22, 1, C.roadL); R(x - 13, gy - 3, 2, 1, C.roadD); R(x + 11, gy - 2, 3, 1, C.roadD);
      R(x + 13, gy - 13, 5, 10, h("#ff6a1a")); R(x + 14, gy - 10, 3, 2, C.white); R(x + 11, gy - 3, 9, 2, h("#ff6a1a"));
    } else if (o.k === "bus") drawBus(p, x, gy, car.wheel * 0.5);
    else CARS[o.model].draw(p, x, gy, car.wheel * 0.5);
  }
}
// the car wash, seen side-on: the back wall, far brush and top roller go behind the car; the roof, sign,
// pillars, a see-through near brush, the water and the foam go in front of it
const WC = Object.fromEntries(Object.entries({
  wall: "#8a98a6", wallL: "#a4b2be", floor: "#3a4652", roof: "#2a62a8", roofL: "#5a92d8", roofD: "#183e70", pil: "#dfe5ea", pilD: "#98a4ae",
  sign: "#ffd040", signD: "#b8901c", signT: "#173a6a", b1: "#2a8ae0", b2: "#e8508e", b3: "#9ad8ff", water: "#c8ecff", lamp: "#4ab0ff",
}).map(([k, v]) => [k, h(v)]));
function brush(p, x0, y0, w, hh, a) {
  const ph = Math.floor(t * 16);
  for (let i = 0; i < w; i++) {
    const c = (i + ph) % 6 < 2 ? WC.b2 : (i + ph) % 6 < 4 ? WC.b1 : WC.b3, wob = (i + ph) % 3 === 0 ? 1 : 0;
    if (a >= 1) R(x0 + i, y0 + wob, 1, hh - wob, c); else p.rect(x0 + i, y0 + wob, 1, hh - wob, c, a);
  }
}
function drawWashBack(p, o, x, gy) {
  p.rect(x - WASH_L - 4, gy - 1, WASH_L * 2 + 8, 4, C.shadow, 0.5);
  R(x - WASH_L, gy - 44, WASH_L * 2, 44, WC.wall);
  for (let y = gy - 40; y < gy - 2; y += 7) R(x - WASH_L, y, WASH_L * 2, 1, WC.wallL);
  R(x - WASH_L, gy - 3, WASH_L * 2, 3, WC.floor);
  brush(p, x + 4, gy - 38, 10, 35, 1);
  // the top roller turns across the lane, so from the side it is a spinning wheel of bristles
  const rx = x - 12, ry = gy - 37, a = t * 9;
  p.circle(rx, ry, 6, WC.b1); p.circle(rx, ry, 3, WC.b3);
  for (let i = 0; i < 4; i++) { const q = a + i * 1.57; R(Math.round(rx + Math.cos(q) * 5), Math.round(ry + Math.sin(q) * 5), 2, 2, WC.b2); }
}
function drawWashFront(lane) {
  const p = P();
  for (const o of obs) {
    if (o.k !== "wash" || o.lane !== lane) continue;
    const x = Math.round(o.x), gy = laneBase(lane);
    if (x - WASH_L > W - 2) {
      // still off screen: a blinking arrow at the edge shows which lane it is in
      if (Math.floor(t * 5) % 2) { const ay = gy - 16; R(W - 13, ay - 5, 8, 10, WC.roof); R(W - 11, ay - 1, 4, 2, WC.sign); R(W - 9, ay - 3, 1, 6, WC.sign); R(W - 8, ay - 2, 1, 4, WC.sign); R(W - 7, ay - 1, 1, 2, WC.sign); }
      continue;
    }
    // water raining from the nozzles under the roof
    for (let i = 0; i < 9; i++) {
      const wx = x - WASH_L + 4 + i * 7, wy = gy - 43 + ((t * 120 + i * 13) % 38);
      p.rect(wx, wy, 1, 4, WC.water, 0.6);
    }
    brush(p, x - 26, gy - 38, 8, 35, 0.35);
    if (o.foam) {
      const cc = curCar(), cx = Math.round(car.x), top = Y.car - cc.h;
      for (let i = 0; i < 12; i++) {
        const fx = cx - cc.hw + ((i * 37 + Math.floor(t * 6) * 5) % (cc.hw * 2)), fy = top + ((i * 23) % (cc.h - 6)) + Math.sin(t * 6 + i) * 1.5;
        p.circle(fx, fy, 2 + (i % 3), C.white, 0.85); p.circle(fx - 1, fy - 1, 1, WC.b3, 0.9);
      }
      for (let i = 0; i < 6; i++) p.circle(cx - 18 + i * 7, top - 2 - ((t * 30 + i * 9) % 14), 1.5, WC.water, 0.8);
    }
    R(x - WASH_L - 4, gy - 44, 4, 44, WC.pil); R(x - WASH_L - 1, gy - 44, 1, 44, WC.pilD);
    R(x + WASH_L, gy - 44, 4, 44, WC.pil); R(x + WASH_L + 3, gy - 44, 1, 44, WC.pilD);
    R(x - WASH_L - 6, gy - 51, WASH_L * 2 + 12, 7, WC.roof); R(x - WASH_L - 6, gy - 51, WASH_L * 2 + 12, 1, WC.roofL); R(x - WASH_L - 6, gy - 45, WASH_L * 2 + 12, 1, WC.roofD);
    for (let i = 0; i < 6; i++) R(x - WASH_L + 2 + i * 12, gy - 49, 6, 3, i % 2 ? WC.pil : WC.b3);
    const sw = p.measure(L("washSign"))[0] + 8;
    R(x - (sw >> 1) - 1, gy - 63, sw + 2, 12, WC.signD); R(x - (sw >> 1), gy - 62, sw, 10, WC.sign);
    p.text(L("washSign"), x, gy - 60, WC.signT, { align: "center" });
    // a blinking blue lamp on the roof
    const on = Math.floor(t * 3) % 2;
    lit(() => R(x + WASH_L - 4, gy - 55, 4, 4, on ? WC.lamp : WC.roofD));
    if (on) p.glow(x + WASH_L - 2, gy - 53, 10, WC.lamp, 0.35 + 0.3 * NIGHT);
  }
}
const POOP = ["...k...", "..kwk..", ".kwwwk.", "kwwwwwk", "kwwgwwk", "kwwwwgk", ".kwwwk.", "..kkk.."];
const POOP_PAL = { k: "#2a2218", w: "#fbfbf2", g: "#8a9a5a" };
// starlings that have been at the olives leave purple droppings
const POOP_PAL_STAR = { k: "#2a1828", w: "#e6dcec", g: "#7a3a7a" };
function drawPoops() {
  for (const q of poops) {
    const x = Math.round(q.x), y = Math.round(q.y);
    const k = q.big ? 3 : 2, p = P();
    p.rect(x - 1, y - 7 * k - 8, 1, 6, C.white, 0.35); p.rect(x + 1, y - 7 * k - 5, 1, 4, C.white, 0.25);
    p.glow(x, y - 3 * k, 6 * k, C.white, 0.18);
    p.sprite(POOP, q.star ? POOP_PAL_STAR : POOP_PAL, x - 3 * k, y - 7 * k, { scale: k });
  }
}
function drawSplatFx() {
  if (!splatFx) return;
  const p = P(), s = splatFx, a = clamp(s.a * 1.2, 0, 1);
  for (const b of s.blobs) {
    p.circle(s.x + b.dx, s.y + b.dy, b.r, C.poo, a);
    p.rect(s.x + b.dx - 1, s.y + b.dy, 3, Math.min(b.d, s.age * 50), C.poo, a);
  }
  p.circle(s.x, s.y, 6, C.pooD, a * 0.6);
}
// a life on two wheels: a clean helmet, or one with a dropping on it
function hudHelmet(p, x, ok) {
  const c = ok ? h("#f0f0ec") : C.poo;
  p.circle(x + 6, 9, 6, C.ink); R(x, 9, 13, 6, C.ink);
  p.circle(x + 6, 9, 5, c); R(x + 1, 9, 11, 5, c); R(x + 1, 13, 3, 1, C.ink);
  R(x + 6, 8, 5, 3, ok ? h("#2a3a4a") : C.pooD); R(x + 6, 7, 5, 1, C.ink);
  if (ok) { R(x + 9, 8, 1, 1, C.glassL); R(x + 5, 4, 2, 4, h("#d6282a")); R(x + 2, 6, 2, 1, C.white); }
  else { R(x + 3, 4, 5, 2, C.pooD); R(x + 4, 6, 3, 1, C.poo); R(x + 4, 7, 1, 3, C.poo); }
}
function drawHud() {
  const p = P();
  R(0, 0, W, 20, C.hud); R(0, 20, W, 1, h("#5a2a1a"));
  const score = Math.floor(meters) + bonus;
  p.text(String(score), 6, 4, C.gold, { font: "big", scale: 1 });
  p.text(Math.floor(meters) + " M", 6 + p.measure(String(score), { font: "big" })[0] + 6, 7, C.cream);
  p.text(String(runCoins), W - 20 - maxLives * 14, 7, C.gold, { align: "right" });
  p.circle(W - 15 - maxLives * 14, 9, 3, C.gold); R(W - 16 - maxLives * 14, 8, 1, 1, h("#fff6c4"));
  for (let i = 0; i < maxLives; i++) {
    const x = W - 16 - i * 14;
    if (curCar().bike) { hudHelmet(p, x, i < lives); continue; }
    R(x, 4, 12, 11, C.ink); R(x + 1, 5, 10, 9, i < lives ? C.glass : C.poo);
    if (i < lives) R(x + 2, 6, 3, 1, C.glassL); else { R(x + 4, 8, 4, 3, C.pooD); R(x + 5, 11, 1, 2, C.poo); }
  }
  const name = st === "title" ? streetOf(0) : streetOf(meters), w = p.measure(name)[0] + 10, x0 = Math.round(W / 2 - w / 2);
  R(x0 - 1, 25, w + 2, 11, C.plaqueB); R(x0, 26, w, 9, C.plaque);
  p.text(name, W / 2, 28, C.plaqueT, { align: "center" });
  if (streak >= 3 && st === "play") p.text(L("streak") + " " + streak, W / 2, 40, C.cream, { align: "center", shadow: C.ink });
  drawPaxHud(p);
  if (DBG.on && DBG.info) dbgInfo(p);
  for (const q of pops) p.text(q.s, q.x, q.y, q.c, { font: q.big ? "big" : "mini", scale: q.big ? 2 : 1, align: "center", outline: C.ink, a: clamp(q.t * 2, 0, 1) });
}

function draw() {
  clearFrame(F);
  if (EM.length !== F.color.length) EM = new Uint32Array(F.color.length); else EM.fill(0);
  env();
  drawSky(); if (ZID() === "tevere" && NIGHT < 0.7) drawMurmur(); drawFar();
  const bs = scroll * 0.55;
  for (const b of bldgs) drawB(b, bs);
  drawRoad(); drawTrees(); drawProps(); drawDecals(); drawPaxStop();
  for (const f of fxs) if (f.layer === "world") f.fx.draw(F);
  for (const o of obs) if (o.k === "light") drawLight(o);
  drawMarkers(); drawTurboLines(); actDrawUnder();
  for (const l of [1, 0]) { drawItems(l); drawObs(l); actDrawLane(l); if (carLane() === l) { drawCar(); actDrawCar(); } drawWashFront(l); }
  for (const b of birds) b.fx.draw(F);
  actDrawSky();
  drawPoops(); drawFront();
  if (NIGHT > 0.15) { const p = P(), hx = car.x + curCar().hw + 2; p.glow(hx + 10, Y.car - 8, 26, C.head, 0.4 * NIGHT); p.glow(hx + 28, Y.car - 2, 20, C.head, 0.25 * NIGHT); }
  tintFrame(); drawNight();
  for (const f of fxs) if (f.layer === "top") f.fx.draw(F);
  drawSplatFx();
  actDrawHud();
  drawHud();
  composite(F, IMG.data, null);
  octx.putImageData(IMG, 0, 0);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#2b1410"; ctx.fillRect(0, 0, cv.width, cv.height);
  const sx = shake ? Math.round(rnd(-shake, shake)) * K : 0, sy = shake ? Math.round(rnd(-shake, shake)) * K : 0;
  ctx.drawImage(off, sx, sy, W * K, H * K);
}

// ---------- debug menu, for testing: hidden from players. Turn it on with ?debug in the address
// or #debug (?debug=0 turns it off) or with 7 quick taps on the title; it then stays on in this browser.
const DBG = { on: false, god: false, info: false, ts: 1 };
try { Object.assign(DBG, JSON.parse(localStorage.getItem("piccioni-debug") || "{}")); } catch (e) {}
try { const q = new URLSearchParams(location.search).get("debug"); if (q !== null) DBG.on = q !== "0"; if (location.hash === "#debug") DBG.on = true; } catch (e) {}
if (!DBG.on) Object.assign(DBG, { god: false, info: false, ts: 1 });
const dbgStore = () => { try { localStorage.setItem("piccioni-debug", JSON.stringify(DBG)); } catch (e) {} };
dbgStore();
let fpsAcc = 0, fpsN = 0, fps = 60;
function dbgFps(dt) { fpsAcc += dt; fpsN++; if (fpsAcc >= 0.5) { fps = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; } }
function dbgInfo(p) {
  const m = (v) => Math.max(0, Math.round(v - meters)) + "M";
  const lines = [
    fps + " FPS  V " + Math.round(speed) + "  X" + DBG.ts + (DBG.god ? "  " + L("i_god") : ""),
    L("i_light") + " " + m(lightAt) + "  " + L("i_wash") + " " + m(washAt),
    L("i_wx") + " " + m(wxAt) + "  " + L("i_flock") + " " + m(flockAt),
    L("i_scudo") + " " + (scudoT > 0 ? scudoT.toFixed(1) + "S" : m(scudoAt)) + "  " + L("i_turbo") + " " + (turboT > 0 ? turboT.toFixed(1) + "S" : m(turboAt)),
    paxInfo(m),
    L("i_zone") + " " + L("zn" + zoneCur).toUpperCase() + " " + Math.round(zoneAt(meters)[1]) + "/" + ZONES[zoneCur].len + "M",
  ];
  lines.forEach((s, i) => p.text(s, 4, 52 + i * 8, C.cream, { font: "mini", outline: C.ink }));
}
let dbgResume = false;
function dbgShowBtn() { $("dbg-btn").hidden = !DBG.on || !$("dbg").hidden; }
function dbgOpen() {
  dbgResume = (st === "play" || st === "count") && !paused;
  if (dbgResume) setPause(true);
  $("pause").hidden = true; $("dbg").hidden = false; dbgShowBtn();
  dbgRender(); $("dbg-close").focus({ preventScroll: true });
}
function dbgClose() {
  $("dbg").hidden = true; dbgShowBtn();
  if (paused) { if (dbgResume) setPause(false); else $("pause").hidden = false; }
}
// forced events need a run: start one straight away (no tutorial, no countdown) if none is going
function dbgRun() {
  if (st === "count") { st = "play"; return; }
  if (st === "play" || st === "dying") { if (st === "dying") { st = "play"; lives = 1; startMusic(); } return; }
  initAudio(); tut = -1; tutShow(); reset();
  $("title").hidden = true; $("over").hidden = true; $("shop").hidden = true;
  st = "play"; speed = 90; startMusic(); last = performance.now();
}
// jump to the start of a zone: the run keeps its distance (and difficulty), the city around it changes
function dbgZone(i) {
  initAudio(); dbgClose(); if (paused) setPause(false); dbgRun();
  zoneOff = (((zoneStart(i) - meters) % ZCYCLE) + ZCYCLE) % ZCYCLE;
  zoneCur = zonePrev = i; regenWorld(); seg = streetOf(meters);
  obs = obs.filter((o) => o.k !== "light" && o.k !== "wash"); flockAt = Math.max(flockAt, meters + 120);
  zoneBanner(i);
}
function dbgTod(ph) { tod0 = (((ph - meters / TOD_LEN) % 1) + 1) % 1; }
function dbgJump(d) {
  meters += d; tod0 = (((tod0 - d / TOD_LEN) % 1) + 1) % 1;
  flockAt = Math.max(flockAt, meters + 100); wxAt = Math.max(wxAt, meters + 60);
  lightAt = Math.max(lightAt, meters + 60); washAt = Math.max(washAt, meters + 60); scudoAt = Math.max(scudoAt, meters + 60); turboAt = Math.max(turboAt, meters + 60);
  paxAt = Math.max(paxAt, meters + 60);
  puAt = Math.max(puAt, meters + 60); evAt = Math.max(evAt, meters + 60);
}
const DBG_EV = {
  wash: () => {
    obs = obs.filter((o) => o.k !== "light" && o.k !== "wash");
    obs.push({ k: "wash", lane: car.lane, lf: car.lane, x: W + WASH_L + 30, hw: WASH_L, hit: 0 });
    washAt = meters + rnd(900, 1300); pops.push({ x: W / 2, y: 80, s: L("washPop"), t: 1.8, c: h("#a8dcf4"), big: 1 }); SND.ding();
  },
  light: () => {
    obs = obs.filter((o) => o.k !== "light" && o.k !== "wash");
    obs.push({ k: "light", lane: -1, x: W + 30, hw: 0, hit: 1, ph: "green", pt: 0, hold: 2.6 });
    lightAt = meters + rnd(650, 1000);
  },
  rain: () => { rainOn = !rainOn; wxAt = meters + 500; if (rainOn) pops.push({ x: W / 2, y: 70, s: L("rain"), t: 1.8, c: h("#bcd8ff"), big: 1 }); },
  day: () => dbgTod(0.15), sunset: () => dbgTod(0.43), night: () => dbgTod(0.66),
  flock: () => { flockAt = meters; },
  gull: () => { spawnBird(false, true); const b = birds[birds.length - 1]; b.aim = true; b.dropT = 0.7; },
  splat: () => {
    if (lives <= 1) return;
    lives--; const cc = curCar(); car.splats.push({ dx: rnd(-cc.hw * 0.6, cc.hw * 0.3) | 0, dy: -(rnd(cc.h * 0.5, cc.h * 0.85) | 0) }); SND.splat();
  },
  sponge: () => items.push({ x: scroll + W + 20, k: "sponge", ph: 0, lane: car.lane }),
  cornetto: () => items.push({ x: scroll + W + 20, k: "cornetto", ph: 0, lane: car.lane }),
  coins: () => { for (let i = 0; i < 6; i++) items.push({ x: scroll + W + 20 + i * 16, k: "coin", ph: i, lane: car.lane }); },
  scudo: () => items.push({ x: scroll + W + 20, k: "scudo", ph: 0, lane: car.lane }),
  turbo: () => items.push({ x: scroll + W + 20, k: "turbo", ph: 0, lane: car.lane }),
  umb: () => { shieldHits = 3; shieldFx = createFx(SHIELD, { palette: PAL.bubble, seed: 4 }); SND.shield(); },
};
for (const k of ["bus", "car", "moto", "kick", "dp", "hole"]) DBG_EV[k] = () => {
  const o = mkObs(k, k === "dp" ? 1 : car.lane); obs.push(o);
  if (k === "moto") SND.moto(); else if (k === "bus") SND.busHonk(); else if (k === "car") SND.carHonk();
};
function dbgEvent(k) {
  initAudio(); dbgClose(); if (paused) setPause(false);
  if (k === "tut") { startTutorial(); return; }
  dbgRun(); DBG_EV[k]();
}
const SAVE0 = () => ({ coins: 0, up: { repel: 0, wipers: 0, glass: 0, magnet: 0, piggy: 0 }, umb: 0, cars: ["red", "jeep"], car: "red", zone: 0, start: 0 });
let allArm = 0;
function dbgSave(k) {
  if (k === "c100" || k === "c1000") SAVE.coins += k === "c100" ? 100 : 1000;
  else if (k === "unlock") { for (const u of UPG) SAVE.up[u.id] = u.cost.length; SAVE.umb = UMB_MAX; SAVE.cars = Object.keys(CARS); SAVE.zone = ZONES.length - 1; CU.unlock(); }
  else if (k === "wipe") { const s = SAVE0(); SAVE.up = s.up; SAVE.umb = 0; SAVE.cars = s.cars; SAVE.car = "red"; SAVE.zone = 0; SAVE.start = 0; }
  else if (k === "tut") { tutSeen = false; try { localStorage.removeItem("piccioni-tut"); } catch (e) {} }
  else if (k === "best") { best = 0; try { localStorage.removeItem("piccioni-best"); } catch (e) {} }
  else if (k === "old") {
    // a save as the live game wrote it before this update (coins, upgrades, cars, zones, no new keys): reload with it
    try {
      for (const n of ["piccioni-progress", "piccioni-custom", "piccioni-records", "piccioni-diff", "piccioni-vibra"]) localStorage.removeItem(n);
      localStorage.setItem("piccioni-save", JSON.stringify({ coins: 640, up: { repel: 1, wipers: 2, glass: 1, magnet: 0, piggy: 1 }, umb: 2, cars: ["red", "jeep", "micro", "scoot"], car: "micro", zone: 2, start: 1 }));
      localStorage.setItem("piccioni-best", "2150"); localStorage.setItem("piccioni-tut", "1");
    } catch (e) {}
    location.reload(); return;
  }
  else if (k === "all") {
    // no confirm() (blocked in some frames): the first tap arms the button, a second tap within 3 s wipes
    if (performance.now() - allArm > 3000) { allArm = performance.now(); SND.click(); dbgRender(); return; }
    allArm = 0;
    Object.assign(SAVE, SAVE0()); best = 0; tutSeen = false; PROG.reset(); CU.wipe();
    try { for (const n of ["piccioni-save", "piccioni-best", "piccioni-tut"]) localStorage.removeItem(n); } catch (e) {}
  }
  store(); initAudio(); SND.buy(); applyLang(); dbgRender();
}
function dbgRender() {
  const list = $("dbg-list"), top = list.scrollTop; list.textContent = "";
  const grid = (title, btns, hint, cols) => {
    list.append(el("h3", "", title));
    if (hint) list.append(el("p", "dhint", hint));
    const g = el("div", "dgrid"); if (cols) g.style.gridTemplateColumns = "repeat(" + cols + ",minmax(0,1fr))";
    for (const [text, fn, on] of btns) { const b = el("button", "dbtn" + (on ? " on" : ""), text); b.addEventListener("click", fn); g.append(b); }
    list.append(g);
  };
  const tog = (key) => () => { DBG[key] = !DBG[key]; dbgStore(); SND.click(); dbgRender(); };
  // grouped: the run, what happens on the road, sound, saves and progress
  const sect = (k) => list.append(el("h2", "dsect", L(k)));
  sect("dsRun");
  grid(L("dgCheat"), [[L("dgGod"), tog("god"), DBG.god], [L("dgInfo"), tog("info"), DBG.info]]);
  grid(L("dgSpeed"), [0.5, 1, 2, 4].map((v) => [String(v).replace(".", lang === "it" ? "," : ".") + "x", () => { DBG.ts = v; dbgStore(); SND.click(); dbgRender(); }, DBG.ts === v]), "", 4);
  grid(L("dgJump"), [250, 1000].map((d) => ["+" + d + " m", () => { dbgClose(); dbgRun(); dbgJump(d); SND.pick(); }]));
  grid(L("dgZone"), ZONES.map((z, i) => [L("zn" + i), () => dbgZone(i), zoneCur === i && (st === "play" || st === "dying")]), L("dgZoneHint"), 2);
  grid(L("dgDiff"), DIFF_IDS.map((d) => [L("df_" + d), () => { setDiff(d); SND.click(); dbgRender(); }, diff === d]), L("dgDiffHint"), 3);
  sect("dsRoad");
  grid(L("dgEvents"), ["wash", "light", "rain", "day", "sunset", "night", "bus", "car", "moto", "kick", "dp", "hole", "flock", "gull", "splat", "sponge", "cornetto", "coins", "scudo", "turbo", "umb", "tut"].map((k) => [L("ev_" + k), () => dbgEvent(k)]), L("dgEvHint"));
  actDbgGrid(grid);
  grid(L("dgPax"), [["any", "ev_pax"], ["nonna", "pxn_nonna"], ["turista", "pxn_turista"], ["tifoso", "pxn_tifoso"], ["dest", "ev_paxDest"]].map(([k, l]) => [L(l), () => dbgPax(k)]), L("dgPaxHint"));
  sect("dsSound");
  grid(ENG.L("dgEng"), ENG.ids().map((id) => [L("n_" + id) || ENG.L(id), () => { initAudio(); ENG.demo(id); }]), ENG.L("dgEngHint"), 2);
  sect("dsSave");
  grid(L("dgSave") + " · " + SAVE.coins, [["+100", () => dbgSave("c100")], ["+1000", () => dbgSave("c1000")], [L("sv_unlock"), () => dbgSave("unlock")], [L("sv_wipe"), () => dbgSave("wipe")], [L("sv_tut"), () => dbgSave("tut")], [L("sv_best"), () => dbgSave("best")], [L("sv_old"), () => dbgSave("old")], [performance.now() - allArm < 3000 ? L("sv_allQ") : L("sv_all"), () => dbgSave("all"), performance.now() - allArm < 3000]]);
  PROG.dbg(grid);
  CU.dbg(grid);
  grid("", [[L("dgOff"), () => { DBG.on = false; DBG.god = false; DBG.info = false; DBG.ts = 1; dbgStore(); dbgClose(); }]]);
  list.scrollTop = top;
}
// 7 quick taps on the title turn the menu on and open it
let titleTaps = 0, titleTapT = 0;
document.querySelector("#title h1").addEventListener("pointerdown", () => {
  const n = performance.now(); titleTaps = n - titleTapT < 600 ? titleTaps + 1 : 1; titleTapT = n;
  if (titleTaps >= 7) { titleTaps = 0; DBG.on = true; dbgStore(); initAudio(); SND.combo(); dbgOpen(); }
});
$("dbg-btn").addEventListener("pointerdown", (e) => e.stopPropagation());
$("dbg-btn").addEventListener("click", (e) => { e.stopPropagation(); dbgOpen(); });
$("dbg-close").addEventListener("click", dbgClose);
// keep taps in the panel away from the steering (which captures the pointer during a run)
$("dbg").addEventListener("pointerdown", (e) => e.stopPropagation());
dbgShowBtn();

// ---------- loop and input
let last = performance.now();
function frame(now) {
  // never negative: a run started from a button resets "last" to a time later than this frame's
  const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
  dbgFps(dt);
  ENG.tick(dt * (DBG.ts || 1), { st, speed, paused, turbo: turboT > 0, car: SAVE.car, bike: curCar().bike, stopped: !!(redLight() && redLight().stopped) });
  // debug speed: several normal-sized steps per frame, so nothing passes through anything at 4x
  if (!paused) {
    if (DBG.ts === 1) update(dt);
    else { let left = dt * DBG.ts; while (left > 1e-6) { const s = Math.min(left, 0.025); update(s); left -= s; } }
  }
  draw();
  requestAnimationFrame(frame);
}
let drag = null, lx = 0, sx0 = 0, sy0 = 0, swiped = false;
cab.addEventListener("pointerdown", (e) => {
  if (st !== "play" && st !== "count") return;
  drag = e.pointerId; lx = e.clientX; sx0 = e.clientX; sy0 = e.clientY; swiped = false;
  try { cab.setPointerCapture(e.pointerId); } catch (er) {}
});
cab.addEventListener("pointermove", (e) => {
  if (drag !== e.pointerId) return;
  car.tx += ((e.clientX - lx) * W) / cab.clientWidth * 1.5; lx = e.clientX;
  const dy = e.clientY - sy0, dx = e.clientX - sx0;
  if (Math.abs(dy) > 26 && Math.abs(dy) > Math.abs(dx) * 1.2) { setLane(dy < 0 ? 1 : 0); sy0 = e.clientY; sx0 = e.clientX; }
});
const endDrag = (e) => { if (drag === e.pointerId) drag = null; };
cab.addEventListener("pointerup", endDrag); cab.addEventListener("pointercancel", endDrag);
addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") { keyDir = -1; e.preventDefault(); }
  if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") { keyDir = 1; e.preventDefault(); }
  if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") { setLane(1); e.preventDefault(); }
  if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") { setLane(0); e.preventDefault(); }
  if ((e.key === "p" || e.key === "Escape") && (st === "play" || paused)) setPause(!paused);
});
addEventListener("keyup", (e) => {
  if ((e.key === "ArrowLeft" || e.key === "a" || e.key === "A") && keyDir < 0) keyDir = 0;
  if ((e.key === "ArrowRight" || e.key === "d" || e.key === "D") && keyDir > 0) keyDir = 0;
});
function setPause(v) {
  setTimeout(() => rainSound(rain), 0);
  if (AC && musOn) musBus.gain.setTargetAtTime(v ? 0 : 0.5, AC.currentTime, 0.05);
  paused = v; $("pause").hidden = !v;
  if (v) $("resume").focus({ preventScroll: true }); else last = performance.now();
}
document.addEventListener("visibilitychange", () => { if (document.hidden && (st === "play" || st === "count")) setPause(true); });
$("go").addEventListener("click", start);
$("tutbtn").addEventListener("click", startTutorial);
$("zonebtn").addEventListener("click", pickZone);
$("diffbtn").addEventListener("click", pickDiff);
$("tut-skip").addEventListener("click", (e) => { e.stopPropagation(); endTutorial(); });
$("tut-skip").addEventListener("pointerdown", (e) => e.stopPropagation());
$("shopbtn").addEventListener("click", () => openShop("title"));
// options sheet (sound, vibration, language, tutorial, install) and the way back to the menu from game over
$("optbtn").addEventListener("click", () => { initAudio(); SND.click(); $("title").hidden = true; $("opts").hidden = false; $("opt-back").focus({ preventScroll: true }); });
$("opt-back").addEventListener("click", () => { SND.click(); $("opts").hidden = true; $("title").hidden = false; });
$("opts").addEventListener("pointerdown", (e) => e.stopPropagation());
$("menubtn").addEventListener("click", () => { SND.click(); toTitle(); });
$("shopbtn2").addEventListener("click", () => openShop("over"));
$("s-back").addEventListener("click", closeShop);
$("again").addEventListener("click", start);
$("resume").addEventListener("click", () => setPause(false));
for (const b of document.querySelectorAll(".mute:not(.tutb)")) b.addEventListener("click", () => {
  audioMode = (audioMode + 1) % 3;
  try { localStorage.setItem("piccioni-audio", String(audioMode)); } catch (e) {}
  initAudio();
  if (musicOn() && (st === "play" || st === "count")) startMusic(); else stopMusic(0.1);
  SND.click();
  applyLang();
});
for (const b of document.querySelectorAll(".lang")) b.addEventListener("click", () => {
  lang = lang === "it" ? "en" : "it";
  try { localStorage.setItem("piccioni-lang", lang); } catch (e) {}
  applyLang();
});
initDevice();
// ---------- player progress (daily missions, trophies, statistics): see progress.js
const PROG = makeProgress({
  lang: () => lang,
  state: () => ({ st, tut, meters, dodged, runCoins, cornetti, streak, lives, maxLives, score: Math.floor(meters) + bonus, zone: zoneCur, car: SAVE.car, night: NIGHT, rain, diff }),
  addCoins: (n) => { SAVE.coins += n; store(); showWallet(); if (st === "over") $("o-wallet").textContent = SAVE.coins; },
  toast: (s, c, big) => pops.push({ x: W / 2, y: big ? 118 : 124, s, t: 2.4, c: h(c) }),
  celebrate: (big) => { addFx(BURST, { x: W / 2, y: 120, palette: PAL.gold, seed: (R0() * 99) | 0 }); if (big) SND.fanfare(); else SND.combo(); buzz(big ? "big" : "pick"); },
  snd: (k) => { initAudio(); SND[k](); },
  zoneName: (i) => L("zn" + i), zoneCount: ZONES.length, reached: () => SAVE.zone | 0,
  allCars: () => Object.keys(CARS).every((id) => SAVE.cars.includes(id)),
  allUpgrades: () => UPG.every((u) => SAVE.up[u.id] >= u.cost.length),
  carName: (id) => (CARS[id] ? L("n_" + id) : id), best: () => best,
  refresh: () => showWallet(), dbgRefresh: () => dbgRender(),
});
// ---------- how the features talk to each other: bosses, events and power-ups feed the missions, trophies and
// statistics, and the phone buzzes on the big moments
document.addEventListener("pfr:boss", (e) => { const d = e.detail || {}; if (d.ph === "win") { PROG.ev("boss", 1, d); buzz("big"); } else if (d.ph === "start") buzz("crash"); });
document.addEventListener("pfr:event", (e) => { const d = e.detail || {}; if (d.ph === "end") PROG.ev("events"); });
document.addEventListener("pfr:power", (e) => { const d = e.detail || {}; PROG.ev(d.k); buzz("pick"); });
// the workshop, records and sharing (custom.js)
const CU = custom({
  W, R, h, el, $, L, TX, C, CARS, SAVE, ZONES, store, createFrame, composite, painterFor, SND, initAudio, showWallet, renderShop, startZone, dbgRender, dbgShowBtn,
  get F() { return F; }, set F(v) { F = v; }, get RMAP() { return RMAP; }, set RMAP(v) { RMAP = v; },
  get lang() { return lang; }, get st() { return st; },
});
applyLang();
addEventListener("resize", resize);
resize();
zoneOff = zoneStart(startZone()); zoneCur = zonePrev = zoneIdx(0);
for (let i = 0; i < 3; i++) spawnBird(false);
requestAnimationFrame(frame);
