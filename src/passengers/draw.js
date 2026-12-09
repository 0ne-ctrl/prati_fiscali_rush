// Drawing passengers: waiting at the stop, sitting in the car or riding pillion, the stop
// boxes on the road and the fare meter.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { W, fill, painter } from "../core/screen.js";
import { outlined } from "../render/outline.js";
import { clamp } from "../core/util.js";
import { COL } from "../data/palettes.js";
import { save } from "../data/save.js";
import { Y } from "../game/layout.js";
import { game, taxi } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { PASSENGER_SEAT, PASSENGER_TYPES, STOP_HALF_LENGTH, paxBox, paxFare } from "./passengers.js";
import { SKIN, person } from "../render/props.js";
import { rider } from "../vehicles/bikes.js";
import { playerCar } from "../vehicles/vehicles.js";

// passenger drawing
// a waiting passenger on the pavement, side-on, facing the road, arm up to hail you
function paxPerson(x, by, type, wave) {
  const T = PASSENGER_TYPES[type],
    skin = SKIN[T.skin];
  person(x, by, hex(T.shirt), hex(T.legs), skin, hex(T.hair), wave ? 1 : 2);
  if (type === "nonna") {
    // the shopping trolley, tartan
    fill(x - 7, by - 9, 4, 7, hex("#3a6a4a"));
    fill(x - 7, by - 7, 4, 1, hex("#c8282a"));
    fill(x - 6, by - 9, 1, 7, hex("#c8282a"));
    fill(x - 4, by - 12, 1, 3, COL.pole);
    fill(x - 7, by - 2, 2, 2, COL.ink);
    fill(x - 4, by - 2, 2, 2, COL.ink);
  } else if (type === "turista") {
    fill(x - 3, by - 16, 7, 1, hex(T.hair));
    fill(x - 2, by - 11, 3, 2, COL.ink);
    fill(x - 4, by - 12, 2, 5, hex("#4a6aa8"));
  } else if (type === "tifoso") {
    for (let i = 0; i < 5; i++) fill(x - 2 + i, by - 12, 1, 2, hex(i % 2 ? "#f0b020" : "#8a1a1a"));
    fill(x + 4, by - 13, 1, 3, hex("#f0b020"));
  } else quirkyPerson(x, by, type, wave);
}
// the quirky passengers (quirks.js): the influencer filming on a selfie stick, the politician with a briefcase and
// a red tie, the pilgrim in a brown habit with a staff and a scallop shell
const QK = {
  phone: hex("#2a2a34"),
  screen: hex("#9ff4ff"),
  shades: hex("#14141a"),
  tie: hex("#c8202a"),
  shirtW: hex("#f4f4f0"),
  case: hex("#5a3a1e"),
  staff: hex("#8a6a3a"),
  shell: hex("#f4ead0"),
  cord: hex("#e8dcc0"),
};
function quirkyPerson(x, by, type, wave) {
  if (type === "influencer") {
    fill(x - 1, by - 14, 3, 1, QK.shades);
    fill(x + 4, by - 22, 1, 8, COL.pole);
    fill(x + 3, by - 25, 3, 3, QK.phone);
    if (wave) fill(x + 4, by - 24, 1, 1, QK.screen);
  } else if (type === "politico") {
    fill(x - 1, by - 12, 3, 1, QK.shirtW);
    fill(x, by - 12, 1, 4, QK.tie);
    fill(x - 6, by - 7, 4, 4, QK.case);
    fill(x - 5, by - 8, 2, 1, QK.case);
  } else if (type === "pellegrino") {
    fill(x - 2, by - 6, 5, 4, hex(PASSENGER_TYPES.pellegrino.shirt));
    fill(x - 2, by - 9, 5, 1, QK.cord);
    fill(x - 2, by - 11, 2, 2, QK.shell);
    fill(x - 4, by - 19, 1, 19, QK.staff);
    fill(x - 5, by - 19, 3, 1, QK.staff);
  }
}
// a passenger's head and shoulders through a car's rear window (or in the back of the convertible)
function paxHead(x, top, bottom, type) {
  const T = PASSENGER_TYPES[type],
    skin = SKIN[T.skin];
  fill(x - 3, top + 4, 7, Math.max(1, bottom - top - 4), hex(T.shirt));
  if (T.scarf) for (let i = 0; i < 7; i++) fill(x - 3 + i, top + 4, 1, 1, hex(i % 2 ? "#f0b020" : "#8a1a1a"));
  fill(x - 1, top + 1, 4, 3, skin);
  fill(x - 1, top, 4, 1, hex(T.hair));
  fill(x - 2, top, 1, 3, hex(T.hair));
  if (type === "nonna") {
    fill(x - 3, top, 1, 2, hex(T.hair));
    fill(x + 2, top + 2, 1, 1, hex("#2a2a30"));
  }
  if (T.hat) {
    fill(x - 3, top, 8, 1, hex(T.hair));
    fill(x - 1, top - 1, 4, 1, hex(T.hair));
  }
  fill(x + 2, top + 2, 1, 1, COL.ink);
  if (type === "influencer") {
    fill(x, top + 2, 4, 1, QK.shades);
    fill(x + 4, top - 1, 2, 3, QK.phone);
  } else if (type === "politico") {
    fill(x, top + 4, 1, Math.max(1, bottom - top - 4), QK.tie);
    fill(x - 1, top + 4, 1, 1, QK.shirtW);
    fill(x + 1, top + 4, 1, 1, QK.shirtW);
  } else if (type === "pellegrino") {
    fill(x - 3, top + 4, 7, 1, QK.cord);
    fill(x - 2, top - 1, 6, 1, hex(T.shirt));
    fill(x - 3, top, 1, 3, hex(T.shirt));
  }
}
export function drawPaxSeat(p, cx, by) {
  if (taxi.pax.st !== "ride") return;
  const cc = playerCar();
  if (cc.bike) {
    // pillion: behind the rider, arms round their waist, a spare helmet in the passenger's colour
    const T = PASSENGER_TYPES[taxi.pax.type];
    rider(p, {
      hip: [cx - 15, by - 19],
      knee: [cx - 10, by - 18],
      foot: [cx - 9, by - 10],
      sh: [cx - 13, by - 29],
      hand: [cx - 7, by - 25],
      head: [cx - 12, by - 33],
      jk: hex(T.shirt),
      jkD: hex(T.legs),
      pt: hex(T.legs),
      hm: hex(T.hm),
      hmD: hex("#5a5a64"),
      visor: hex("#2a3a4a"),
      full: false,
    });
    return;
  }
  const s = PASSENGER_SEAT[save.car] || PASSENGER_SEAT.red;
  paxHead(cx + s[0], by + s[1], by + s[2], taxi.pax.type);
}
// the stop boxes on the road, the waiting passenger and the destination's sign, with a bouncing marker
export function drawPaxStop() {
  const x = paxBox();
  if (x === null || x < -60 || x > W + 60) return;
  const p = painter(),
    isPick = taxi.pax.box.k === "pick",
    col = isPick ? hex("#ffd020") : hex("#5aff7a"),
    y0 = Y.road + 5,
    y1 = Y.dash - 3;
  const x0 = Math.round(x - STOP_HALF_LENGTH),
    x1 = Math.round(x + STOP_HALF_LENGTH);
  for (let xx = x0; xx < x1; xx += 6) {
    fill(xx, y0, 3, 1, col);
    fill(xx, y1, 3, 1, col);
  }
  fill(x0, y0, 1, y1 - y0 + 1, col);
  fill(x1 - 1, y0, 1, y1 - y0 + 1, col);
  for (let i = 0; i < 3; i++) {
    const cxv = Math.round(x - 8 + i * 8),
      cy = Math.round((y0 + y1) / 2);
    fill(cxv, cy - 2, 1, 1, col);
    fill(cxv + 1, cy - 1, 1, 1, col);
    fill(cxv + 2, cy, 1, 1, col);
    fill(cxv + 1, cy + 1, 1, 1, col);
    fill(cxv, cy + 2, 1, 1, col);
  }
  const by = Y.road,
    bob = Math.round(Math.sin(game.time * 6) * 2);
  if (isPick) {
    outlined(() => paxPerson(Math.round(x + 4), by, taxi.pax.type, Math.floor(game.time * 3) % 2));
    // a speech bubble with "!" over their head (it has its own dark border)
    const bx = Math.round(x + 4),
      byy = by - 30 + bob;
    fill(bx - 4, byy - 5, 9, 9, COL.ink);
    fill(bx - 3, byy - 4, 7, 7, COL.white);
    fill(bx - 1, byy + 4, 2, 2, COL.ink);
    fill(bx, byy - 3, 1, 3, hex("#c8202a"));
    fill(bx, byy + 1, 1, 1, hex("#c8202a"));
  } else if (taxi.pax.st === "ride") {
    // the destination: a pole with a Roman street plaque naming it, and a green arrow
    const name = taxi.pax.dest,
      w = p.measure(name)[0] + 8,
      px = clamp(Math.round(x), 4 + w / 2, W - 4 - w / 2);
    fill(Math.round(x), by - 44, 2, 44, COL.pole);
    fill(Math.round(px - w / 2) - 1, by - 56, w + 2, 11, COL.plaqueB);
    fill(Math.round(px - w / 2), by - 55, w, 9, COL.plaque);
    p.text(name, px, by - 53, COL.plaqueT, { align: "center" });
    const ax = Math.round(x),
      ay = by - 70 + bob;
    fill(ax - 1, ay, 3, 6, col);
    fill(ax - 3, ay + 5, 7, 1, col);
    fill(ax - 2, ay + 6, 5, 1, col);
    fill(ax - 1, ay + 7, 3, 1, col);
    fill(ax, ay + 8, 1, 1, col);
  }
}
// the corner panel while carrying someone: their face, how far to go and the fare as it stands
export function drawPaxHud(p) {
  if (taxi.pax.st !== "ride" || game.screen === "title" || game.screen === "over") return;
  // on the right, clear of the street plaque (and of the debug button on the left)
  const w = 56,
    hh = 19,
    x0 = W - w - 2,
    y0 = 23;
  fill(x0, y0, w, hh, COL.ink);
  fill(x0 + 1, y0 + 1, w - 2, hh - 2, hex("#3a1e16"));
  fill(x0 + 2, y0 + 2, 13, 15, hex("#6a8aa8"));
  paxHead(x0 + 8, y0 + 5, y0 + 17, taxi.pax.type);
  const near = !!taxi.pax.box,
    txt = near ? tr("px_here") : Math.max(0, Math.ceil(taxi.pax.left)) + " M";
  p.text(txt, x0 + 18, y0 + 3, near && Math.floor(game.time * 4) % 2 ? hex("#5aff7a") : COL.cream);
  const f = paxFare(),
    fc = taxi.pax.mood >= 0.99 ? COL.gold : taxi.pax.mood > 0.5 ? hex("#ffc070") : hex("#ff7a5a");
  p.circle(x0 + 20, y0 + 13, 2.5, COL.gold);
  p.text("+" + f, x0 + 25, y0 + 11, fc);
  // the politician's clock (quirks.js): seconds left to reach Montecitorio, blinking red in the last few
  if (taxi.pax.clock !== undefined) {
    const s = Math.ceil(taxi.pax.clock),
      late = s <= 8;
    p.text(s + "S", x0 + w - 3, y0 + 11, late && Math.floor(game.time * 4) % 2 ? hex("#ff5a4a") : COL.cream, {
      align: "right",
    });
  }
}
