// Builds the scenery ahead of the camera, layer by layer (far skyline, buildings, things on the
// pavement, trees), and forgets what has scrolled away. What gets built depends on the zone.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { W, view } from "../core/screen.js";
import { keepIf, pick, random, rnd } from "../core/util.js";
import {
  AWNING_COLORS,
  BUILDING_COLORS,
  PARKED_CAR_COLORS,
  SCOOTER_COLORS,
  SHOPS,
  SHUTTER_COLORS,
} from "../data/palettes.js";
import { game, run, world, zone } from "../game/state.js";
import { TREE_PARALLAX } from "../render/trees.js";
import { ZONE_CYCLE, zoneAt, zoneId } from "./zones.js";
import { festivalProp } from "./festivals.js";

// world generation: what is built depends on the zone being driven through
function makeBuilding(x) {
  const [c, d] = pick(BUILDING_COLORS),
    maxH = Math.min(190, view.H - 104 - 150);
  return {
    x,
    w: rnd(50, 84) | 0,
    h: rnd(100, Math.max(110, maxH)) | 0,
    c,
    d,
    sh: pick(SHUTTER_COLORS),
    bal: random() < 0.6,
    shop: pick(SHOPS),
    awn: pick(AWNING_COLORS),
    ant: random() < 0.65,
    s: (random() * 99) | 0,
  };
}
const visitKey = () => Math.floor((run.meters + zone.offset) / ZONE_CYCLE) + ":" + zone.current;
function makeZoneBuilding(x, z) {
  const s = (random() * 99) | 0,
    maxH = Math.min(150, view.H - 104 - 170);
  const lm = world.landmarkVisit !== visitKey() && (game.screen === "title" || zoneAt(run.meters)[1] > 60);
  if (z === "tevere") {
    // across the river: the far bank's houses, low and hazy, and now and then a bridge or the Synagogue's square dome
    if (lm) {
      world.landmarkVisit = visitKey();
      return { x, k: "sinag", w: 70, h: 92, s };
    }
    if (random() < 0.16) return { x, k: "bridge", w: 96, h: 40, s };
    const [c, d] = pick(BUILDING_COLORS);
    return { x, k: "bank", w: rnd(34, 56) | 0, h: rnd(38, 74) | 0, c, d, sh: pick(SHUTTER_COLORS), s };
  }
  if (z === "venezia") {
    if (lm) {
      world.landmarkVisit = visitKey();
      return { x, k: "vitt", w: 196, h: Math.min(150, maxH + 20), s };
    }
    if (random() < 0.18) return { x, k: "col", w: 26, h: Math.min(140, maxH + 10), s };
    return {
      x,
      k: "palazzo",
      w: rnd(64, 96) | 0,
      h: rnd(90, Math.max(96, maxH)) | 0,
      c: pick([hex("#c89a6a"), hex("#b8805a"), hex("#d4b088"), hex("#c07a52")]),
      s,
    };
  }
  // fori
  if (lm) {
    world.landmarkVisit = visitKey();
    return { x, k: "colos", w: 190, h: Math.min(140, maxH + 10), s };
  }
  if (random() < 0.4) return { x, k: "cols", w: rnd(44, 70) | 0, h: rnd(60, 96) | 0, s };
  return { x, k: "ruin", w: rnd(46, 80) | 0, h: rnd(40, 88) | 0, s };
}
/** Christmas lights hang between two street lamps at most this many pixels apart (render/props.js). */
export const LAMP_STRING_MAX = 170;

export function growScenery() {
  const bs = game.scroll * 0.55,
    fs = game.scroll * 0.2,
    z = zoneId();
  while (world.buildingsEnd < bs + W + 30) {
    const b = z === "monte" ? makeBuilding(world.buildingsEnd) : makeZoneBuilding(world.buildingsEnd, z);
    world.buildings.push(b);
    world.buildingsEnd +=
      b.w + (z === "monte" && random() < 0.3 ? rnd(6, 18) | 0 : z === "fori" || z === "venezia" ? rnd(4, 20) | 0 : 0);
  }
  keepIf(world.buildings, (b) => b.x + b.w > bs - 6);
  while (world.skylineEnd < fs + W + 40) {
    // the far skyline: hazy blocks and umbrella pines; St Peter's dome behind the river, church domes in the centre
    // St Peter's only once per visit; the centre's church domes now and then, never side by side
    const dome =
      z === "tevere"
        ? world.domeVisit !== visitKey() && (game.screen === "title" || world.skylineEnd > fs + W * 0.6)
        : z === "venezia" && random() < 0.07 && !world.skyline.slice(-3).some((f) => f.k === "dome");
    if (dome && z === "tevere") world.domeVisit = visitKey();
    world.skyline.push({
      x: world.skylineEnd,
      k: dome ? (z === "tevere" ? "cupola" : "dome") : random() < (z === "fori" ? 0.25 : 0.45) ? "haze" : "pine",
      h: rnd(110, 210) | 0,
      w: rnd(30, 60) | 0,
    });
    world.skylineEnd += dome ? 60 : rnd(16, 38);
  }
  keepIf(world.skyline, (f) => f.x > fs - 70);
  while (world.propsEnd < game.scroll + W + 40) {
    let k;
    if (z === "tevere") k = pick(["lamp", "lamp", "parked", "parked", "scooter", "bus", "parked"]);
    else if (z === "venezia")
      k =
        world.vigileVisit !== visitKey() && world.propsEnd > game.scroll + W
          ? "vigile"
          : pick(["lamp", "lamp", "tourists", "bin", "bus", "tourists", "scooter"]);
    else if (z === "fori")
      k = random() < 0.12 ? "centurion" : pick(["lamp", "tourists", "tourists", "bin", "lamp", "fence", "fence"]);
    else
      k =
        random() < 0.35
          ? "lamp"
          : pick(["bin", "scooter", "lamp", "bus", "bush", "scooter", "parked", "parked", "parked"]);
    if (k === "vigile") world.vigileVisit = visitKey();
    k = festivalProp(k); // centurions everywhere on the Natale di Roma (world/festivals.js)
    world.props.push({
      x: world.propsEnd,
      k,
      c: pick(SCOOTER_COLORS),
      pc: pick(PARKED_CAR_COLORS),
      tk: random() < 0.3,
      top: random() < 0.4,
      s: (random() * 999) | 0,
    });
    world.propsEnd += rnd(34, 74) + (k === "parked" ? 30 : k === "vigile" ? 40 : 0);
  }
  // street lamps stay a little longer: in the Christmas version the next lamp's string of lights hangs from them
  keepIf(world.props, (p) => p.x > game.scroll - (p.k === "lamp" ? LAMP_STRING_MAX + 10 : 60));
  const ts = game.scroll * TREE_PARALLAX;
  while (world.treesEnd < ts + W + 80) {
    // plane trees all along the Tiber (where the starlings roost), pines on the Fori, a few pines in Piazza Venezia
    const k =
      z === "tevere" ? "plane" : z === "fori" ? "pine" : z === "venezia" ? "pine" : random() < 0.6 ? "pine" : "plane";
    world.trees.push({
      x: world.treesEnd,
      k,
      top: rnd(22, 64) | 0,
      lean: k === "pine" ? rnd(-14, 14) : rnd(-3, 3),
      rw: k === "pine" ? rnd(30, 46) : rnd(20, 28),
      fork: random() < 0.5,
      s: (random() * 999) | 0,
    });
    world.treesEnd += (z === "tevere" ? rnd(60, 100) : z === "venezia" ? rnd(180, 300) : rnd(85, 160)) | 0;
  }
  keepIf(world.trees, (t) => t.x > ts - 80);
}
// start the world over in the current zone (on the title screen, at the start of a run, from the debug menu)
export function rebuildScenery() {
  world.buildings = [];
  world.skyline = [];
  world.props = [];
  world.trees = [];
  world.buildingsEnd = game.scroll * 0.55 - 20;
  world.skylineEnd = game.scroll * 0.2 - 30;
  world.propsEnd = game.scroll - 20;
  world.treesEnd = game.scroll * TREE_PARALLAX - 40 + rnd(0, 60);
  zone.previous = zone.current;
  zone.edgeX = -1e9;
  world.landmarkVisit = "";
  world.vigileVisit = "";
  world.domeVisit = "";
  growScenery();
}
