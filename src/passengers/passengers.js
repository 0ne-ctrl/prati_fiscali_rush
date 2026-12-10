// Passengers. Someone waits on the far pavement by a yellow box painted in the far lane:
// drive through it to pick them up, then carry them to their destination (a green box with a sign). The fare is
// shown live: every splat and knock makes them less happy and the fare drops (more so on two wheels or in the
// convertible, with no roof over them); a car wash, and for some the turbo, cheers them up. Miss the destination
// and they get off at the next stop for less; miss twice, or let the fare reach nothing, and they leave without
// paying. Fares go into the run's coins, so the vehicle, piggy-bank and difficulty multipliers apply.
import * as BURST from "../../third_party/pixelfx/src/fx/pickups/collect-burst.js";
import * as POOF from "../../third_party/pixelfx/src/fx/spawn/poof.js";
import { buzz } from "../device/device.js";
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { sfx } from "../audio/sfx.js";
import { $ } from "../core/dom.js";
import { W } from "../core/screen.js";
import { clamp, pick, random, rnd } from "../core/util.js";
import { COL, PAL } from "../data/palettes.js";
import { save } from "../data/save.js";
import { settings } from "../data/settings.js";
import { BOSS_LEAD_IN, bossComesInZone } from "../encounters/boss.js";
import { Y, playerLane } from "../game/layout.js";
import { progress } from "../game/progress-setup.js";
import { addFx, bossFight, game, player, roadEvent, run, spawn, taxi, tutorial, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { announce } from "../game/alerts.js";
import { showDifficulty } from "../ui/screens.js";
import { playerCar } from "../vehicles/vehicles.js";
import { ZONES, zoneAt } from "../world/zones.js";
import { QUIRKY_PASSENGERS, quirkBoard, quirkExtra, quirkTick } from "./quirks.js";
import { unlocked } from "../progress/unlocks.js";

// passengers: someone waits on the far pavement by a yellow box painted in the far lane. Drive through
// the box to pick them up, then carry them to their destination (a green box with a sign, also in the far lane).
// The fare is shown live in the corner: every splat and every knock makes them less happy and the fare drops
// (twice as much on a two-wheeler or in the convertible, where they have no roof); a car wash and, for some, the
// turbo cheer them up. Miss the destination and they get off at the next stop for less; miss it twice, or let
// the fare reach nothing, and they get off without paying. On two-wheelers they ride pillion with a spare helmet.
// Fares go into the run's coins (so the car's, the piggy bank's and the difficulty's multipliers apply) and the
// score gets five points per coin.
export const PASSENGER_TYPES = {
  nonna: {
    fare: 20,
    d: [350, 550],
    hair: "#c8c8d4",
    shirt: "#8a5aa8",
    legs: "#4a3a5a",
    skin: 0,
    hm: "#c8a8e0",
    splat: 1.3,
    turbo: -0.2,
    wash: 0.35,
    dest: ["PIAZZA SEMPIONE", "MERCATO TRIONFALE", "SAN GIOVANNI", "PIAZZA VITTORIO", "VIA COLA DI RIENZO"],
  },
  turista: {
    fare: 28,
    d: [500, 750],
    hair: "#f4ecd0",
    shirt: "#ff8a3a",
    legs: "#c8b890",
    skin: 0,
    hm: "#f4f4f0",
    splat: 1,
    turbo: 0.1,
    wash: 0.15,
    hat: 1,
    dest: ["FONTANA DI TREVI", "PANTHEON", "COLOSSEO", "PIAZZA NAVONA", "SAN PIETRO", "BOCCA DELLA VERITA'"],
  },
  tifoso: {
    fare: 16,
    d: [300, 480],
    hair: "#3a2418",
    shirt: "#a8202a",
    legs: "#2a2a34",
    skin: 1,
    hm: "#f0b020",
    splat: 0.8,
    turbo: 0.35,
    wash: 0.1,
    scarf: 1,
    dest: ["STADIO OLIMPICO", "PONTE MILVIO", "CURVA SUD", "TESTACCIO"],
  },
  // the influencer, the politician and the pilgrim, each with a habit of their own (quirks.js)
  ...QUIRKY_PASSENGERS,
};
const PASSENGER_IDS = Object.keys(PASSENGER_TYPES);
// a random passenger, the quirky ones (w: 1) half as often as the usual ones, and only once they have joined the
// game on the city's ladder (progress/unlocks.js)
function pickPassenger() {
  const ids = unlocked("quirky") ? PASSENGER_IDS : PASSENGER_IDS.filter((id) => !(id in QUIRKY_PASSENGERS));
  const weight = (id) => PASSENGER_TYPES[id].w ?? 2;
  let r = random() * ids.reduce((a, id) => a + weight(id), 0);
  for (const id of ids) if ((r -= weight(id)) < 0) return id;
  return ids[0];
}
export const STOP_HALF_LENGTH = 24;
// half the length of a stop's box, in pixels
// where the passenger sits in each car: [x offset of the head, top of the head, bottom of the window] from the car's base
export const PASSENGER_SEAT = {
  red: [-6, -24, -17],
  jeep: [-11, -28, -20],
  micro: [-5, -25, -18],
  cabrio: [-14, -25, -15],
};
const paxInOpenAir = () => !!playerCar().bike || save.car === "cabrio";
export const paxFare = () => {
  const T = PASSENGER_TYPES[taxi.pax.type];
  return Math.max(0, Math.round(T.fare * taxi.pax.mood)) + quirkExtra(taxi.pax, T);
};
export function paxReset() {
  taxi.pax = { st: "none" };
  spawn.passengerAt = rnd(260, 450);
  taxi.delivered = 0;
}
// a stop box somewhere ahead, in the far lane; the screen x of its centre
export const paxBox = () => (taxi.pax.box ? taxi.pax.box.wx - game.scroll : null);
export function paxSpawnStop(type) {
  taxi.pax = {
    st: "wait",
    type: type || pickPassenger(),
    box: { wx: game.scroll + newStopX(), k: "pick" },
  };
  // an event alert (game/alerts.js; the quirky ones by name), or the old banner with alerts off
  const quirk = { influencer: "paxInfl", politico: "paxPol", pellegrino: "paxPil" }[taxi.pax.type];
  if (!announce(quirk || "pax", { live: () => taxi.pax.st === "wait" }))
    world.popups.push({ x: W / 2, y: 80, s: tr("px_wait"), t: 1.6, c: hex("#ffe066"), big: 1 });
  sfx.paxCall();
}
function paxBoard() {
  const T = PASSENGER_TYPES[taxi.pax.type];
  taxi.pax = {
    st: "ride",
    type: taxi.pax.type,
    mood: 1,
    hurt: 0,
    miss: 0,
    left: rnd(T.d[0], T.d[1]),
    dest: pick(T.dest),
    box: null,
    m0: run.meters,
  };
  quirkBoard(taxi.pax, T);
  addFx(POOF, { x: Math.round(player.x - 6), y: Y.carTop + 4, palette: PAL.splash, seed: (random() * 99) | 0 });
  world.popups.push(
    { x: W / 2, y: 76, s: tr("px_on_" + taxi.pax.type), t: 2, c: hex("#ffe066"), big: 1 },
    { x: W / 2, y: 98, s: tr("px_to") + taxi.pax.dest, t: 2.2, c: COL.cream },
  );
  sfx.paxOn();
}
function paxLeave(reason) {
  // reason: "angry" (the fare reached nothing), "missed" (missed the destination twice) or "late" (the politician)
  addFx(POOF, { x: Math.round(player.x - 6), y: Y.carTop + 2, palette: PAL.splash, seed: (random() * 99) | 0 });
  world.popups.push({
    x: clamp(player.x, 60, W - 60),
    y: Y.carTop - 44,
    s: tr(reason === "angry" ? "px_angry" : reason === "late" ? "px_late" : "px_gone"),
    t: 1.8,
    c: hex("#ff8a6a"),
  });
  taxi.pax = { st: "none" };
  spawn.passengerAt = run.meters + rnd(300, 500);
  sfx.paxOff();
}
function paxDeliver() {
  const clean = !taxi.pax.hurt && !taxi.pax.miss,
    fare = paxFare() + (clean ? 6 : 0);
  run.coins += fare;
  run.bonus += fare * 5;
  taxi.delivered++;
  addFx(BURST, { x: Math.round(player.x - 6), y: Y.carTop, palette: PAL.gold, seed: 31 });
  world.popups.push(
    { x: W / 2, y: 76, s: tr("px_thx_" + taxi.pax.type), t: 2, c: hex("#a8ffb0"), big: 1 },
    { x: player.x, y: Y.carTop - 30, s: "+" + fare + (clean ? " " + tr("px_tip") : ""), t: 1.8, c: COL.gold },
  );
  progress.ev("pax", 1, { fare });
  if (taxi.pax.clock !== undefined) progress.ev("polOk"); // the politician, on time
  buzz("pick");
  taxi.pax = { st: "none" };
  spawn.passengerAt = run.meters + rnd(300, 550);
  sfx.paxPay();
}
// a splat or a knock while carrying someone: they like it less, and say so
export function paxHurt(k) {
  if (taxi.pax.st !== "ride") return;
  const T = PASSENGER_TYPES[taxi.pax.type];
  taxi.pax.mood -= (k === "splat" ? 0.25 * T.splat : 0.2) * (paxInOpenAir() ? 1.6 : 1);
  taxi.pax.hurt++;
  if (taxi.pax.mood <= 0.05) {
    if (run.lives > 0) paxLeave("angry");
    else taxi.pax = { st: "none" };
    return;
  }
  world.popups.push({
    x: clamp(player.x - 10, 30, W - 30),
    y: Y.carTop - 54,
    s: tr("px_ouch_" + taxi.pax.type),
    t: 1.3,
    c: hex("#ffb0a0"),
  });
}
// the car wash and the turbo: most passengers like a clean car, the fan loves the turbo, granny hates it
export function paxEvent(k) {
  if (taxi.pax.st !== "ride") return;
  const d = PASSENGER_TYPES[taxi.pax.type][k] || 0;
  taxi.pax.mood = clamp(taxi.pax.mood + d, 0.05, 1.3);
  world.popups.push({
    x: clamp(player.x - 10, 30, W - 30),
    y: Y.carTop - 54,
    s: tr("px_" + k + (d < 0 ? "_no" : "_ok") + (taxi.pax.type === "tifoso" && k === "turbo" ? "_t" : "")),
    t: 1.4,
    c: d < 0 ? hex("#ffb0a0") : hex("#a8ffb0"),
  });
}
export function paxOver() {
  taxi.pax = { st: "none" };
  const o = $("o-pax");
  if (o) o.textContent = taxi.delivered;
  showDifficulty();
}
// keep traffic out of a stop's box: anything arriving at about the same time goes in the near lane
export function paxLane(lane, eta, k) {
  const x = paxBox();
  if (lane !== 1 || x === null) return lane;
  const e = (x - player.x) / Math.max(game.speed, 60);
  return Math.abs(e - eta) < (k === "bus" ? 2 : 1.5) ? 0 : lane;
}
// no stop next to a traffic light or the car wash
// no new stop while a boss is on or about to come, or during the market (stalls fill the far lane)
const paxBossSoon = () => {
  const [zi, r] = zoneAt(run.meters);
  return bossComesInZone(zi) && r >= ZONES[zi].len - BOSS_LEAD_IN - 220;
};
const paxBlocked = () =>
  !!bossFight.boss ||
  paxBossSoon() ||
  (roadEvent.current && roadEvent.current.k === "market") ||
  world.obstacles.some((o) => (o.k === "light" || o.k === "wash") && o.x > player.x - 60) ||
  run.meters >= spawn.lightAt - 60 ||
  run.meters >= spawn.washAt - 40;
// Where a new stop's box would be painted (the screen x of its centre), just off the right edge.
const newStopX = () => W + STOP_HALF_LENGTH + 30;
// Whether something already on the road would be in a new stop's box when the car gets there: anything in the far
// lane (or a scooter still weaving) that arrives within a moment of the box. paxLane keeps away what comes after
// the box is painted; this looks at what was there before, so the box is painted only once it will be free.
function stopWouldBeOccupied() {
  const pace = Math.max(game.speed, 60),
    eta = (newStopX() - player.x) / pace;
  return world.obstacles.some((o) => {
    if (o.k === "light" || o.k === "wash") return false; // (paxBlocked keeps stops away from those)
    if (o.k !== "moto" && (o.home ?? o.lane) !== 1) return false;
    if (o.x < player.x - o.hw) return false; // already behind the car
    const closing = ROAD_FIXED_KINDS[o.k] ? 1 : o.k === "moto" ? 0.3 : 0.5; // as in entities/obstacles.js
    return Math.abs((o.x - player.x) / (closing * pace) - eta) < (o.k === "bus" ? 2.2 : 1.7);
  });
}
const ROAD_FIXED_KINDS = { hole: 1, dp: 1, kick: 1, stall: 1 };
export function paxUpdate(dt, playing) {
  if (tutorial.step >= 0) return;
  if (!playing) return;
  if (taxi.pax.st === "none" && run.meters >= spawn.passengerAt && unlocked("pax")) {
    if (paxBlocked()) spawn.passengerAt = run.meters + 40;
    else if (stopWouldBeOccupied()) spawn.passengerAt = run.meters + 15;
    else paxSpawnStop();
  }
  // a waiting passenger gives up when a boss arrives (the stop would sit under the attacks)
  if (taxi.pax.st === "wait" && bossFight.boss) {
    taxi.pax = { st: "none" };
    spawn.passengerAt = run.meters + rnd(300, 450);
  }
  if (taxi.pax.st === "ride") {
    taxi.pax.left -= run.meters - taxi.pax.m0;
    taxi.pax.m0 = run.meters;
    if (bossFight.boss && !taxi.pax.box) taxi.pax.left = Math.max(taxi.pax.left, 40); // the destination waits until the boss has gone
    if (quirkTick(taxi.pax, dt, !!bossFight.boss)) {
      paxLeave("late");
      return;
    }
    if (!taxi.pax.box && taxi.pax.left <= 26) {
      if (world.obstacles.some((o) => (o.k === "light" || o.k === "wash") && o.x > W - 40) || stopWouldBeOccupied())
        taxi.pax.left = 26; // the destination comes a little further on, where the lane is free
      else taxi.pax.box = { wx: game.scroll + newStopX(), k: "drop" };
    }
  }
  const x = paxBox();
  if (x === null) return;
  const cc = playerCar();
  if (playerLane() === 1 && Math.abs(x - player.x) < STOP_HALF_LENGTH - 4) {
    if (taxi.pax.st === "wait") paxBoard();
    else if (taxi.pax.st === "ride") paxDeliver();
    return;
  }
  if (x + STOP_HALF_LENGTH < player.x - cc.hw) {
    // driven past the box
    if (taxi.pax.st === "wait") {
      world.popups.push({ x: clamp(x, 30, W - 30), y: Y.road - 30, s: tr("px_wave"), t: 1.4, c: hex("#ffb0a0") });
      taxi.pax = { st: "none" };
      spawn.passengerAt = run.meters + rnd(220, 380);
    } else if (taxi.pax.st === "ride") {
      taxi.pax.miss++;
      if (taxi.pax.miss >= 2) paxLeave("missed");
      else {
        taxi.pax.mood *= 0.7;
        taxi.pax.left = 140;
        taxi.pax.box = null;
        world.popups.push(
          { x: W / 2, y: 80, s: tr("px_miss"), t: 1.6, c: hex("#ff8a6a"), big: 1 },
          { x: W / 2, y: 100, s: tr("px_next"), t: 1.6, c: COL.cream },
        );
        sfx.brake();
      }
    }
  }
}
export function passengerDebugLine(m) {
  return (
    tr("i_pax") +
    " " +
    (taxi.pax.st === "ride"
      ? Math.ceil(taxi.pax.left) + "M " + taxi.pax.type.toUpperCase() + " " + Math.round(taxi.pax.mood * 100) + "%"
      : taxi.pax.st === "wait"
        ? "!"
        : m(spawn.passengerAt)) +
    "  " +
    tr("df_" + settings.difficulty).toUpperCase()
  );
}
