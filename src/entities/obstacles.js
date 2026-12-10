// What is in the way on the road: potholes, slower traffic (cars, buses, weaving scooters,
// double-parked cars, abandoned e-scooters) and traffic lights. Obstacles come per distance driven, never block
// both lanes at once, and keep clear of lights, the car wash and passenger stops, so there is always a way through.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { sfx } from "../audio/sfx.js";
import { W } from "../core/screen.js";
import { clamp, keepIf, pick, random, rnd, randomLane } from "../core/util.js";
import { PARKED_CAR_COLORS, SCOOTER_COLORS } from "../data/palettes.js";
import { save } from "../data/save.js";
import { eventTrafficGap, eventTrafficKind } from "../encounters/road-events.js";
import { WASH_HALF_LENGTH, updateWash } from "./carwash.js";
import { crashInto, hopOverPothole } from "../game/damage.js";
import { cruiseSpeed, difficulty, trafficGap } from "../game/difficulty.js";
import { playerLane } from "../game/layout.js";
import { obstacleWentBy } from "../game/near-miss.js";
import { game, player, run, spawn, turbo, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { announce } from "../game/alerts.js";
import { paxLane } from "../passengers/passengers.js";
import { playerCar } from "../vehicles/vehicles.js";
import { zoneId } from "../world/zones.js";
import { festivalTrafficGap } from "../world/festivals.js";
import { unlocked } from "../progress/unlocks.js";

// road obstacles: potholes (fixed to the road) and slower cars in traffic
const TRAFFIC = ["red", "jeep", "micro", "cabrio"];
const ROAD_FIXED = { hole: 1, dp: 1, kick: 1, light: 1, wash: 1, stall: 1 };
export const closingSpeed = (o) =>
  ROAD_FIXED[o.k] ? game.speed : o.k === "moto" ? game.speed * 0.3 : game.speed * 0.5;
export const makeObstacle = (k, lane) => ({
  k,
  lane,
  lf: lane,
  x: W + (k === "bus" ? 60 : 40),
  hw: k === "hole" || k === "kick" ? 9 : k === "moto" ? 8 : k === "bus" ? 44 : 20,
  hit: 0,
  model: pick(TRAFFIC.filter((m) => m !== save.car)),
  col: pick(PARKED_CAR_COLORS),
  sw: rnd(0.8, 1.6),
  rc: pick(SCOOTER_COLORS),
  home: lane,
});
// arrival time of an obstacle, safe at any speed (also when stopped at a light)
const arrivalTime = (o, x = o.x) =>
  (x - player.x) / ((ROAD_FIXED[o.k] ? 1 : o.k === "moto" ? 0.3 : 0.5) * Math.max(game.speed, 60));
export const makeTrafficLight = () => ({
  k: "light",
  lane: -1,
  x: W + 30,
  hw: 0,
  hit: 1,
  ph: "green",
  pt: 0,
  hold: 2.6,
});
// (a red run on purpose, o.ran, no longer holds the car: encounters/red-run.js)
export const redLight = () =>
  world.obstacles.find((o) => o.k === "light" && !o.ran && (o.ph === "yellow" || o.ph === "red"));
/** Takes the traffic lights and car washes off the road (a boss or a jump to another zone needs it clear). */
export function clearLightsAndWashes() {
  world.obstacles = world.obstacles.filter((o) => o.k !== "light" && o.k !== "wash");
}
// What a roll of the dice `r` (0-1) puts on the road: a pothole up to `holeChance`, then cars and buses, and once
// the run is `late` enough (the first 250 m are gentler) scooters, double-parked cars and e-scooters too.
function obstacleKind(r, holeChance, late) {
  if (r < holeChance) return "hole";
  if (r < 0.55) return "car";
  if (r < 0.68) return "bus";
  if (!late) return "car";
  if (r < 0.8) return "moto";
  if (r < 0.9) return "dp";
  return "kick";
}
export const makeCarWash = (lane, x) => ({ k: "wash", lane, lf: lane, x, hw: WASH_HALF_LENGTH, hit: 0 });
export function updateObs(dt, playing) {
  if (playing && run.meters > 120) {
    // obstacles come per distance driven, not per second: slowing down (or waiting at a light) doesn't bunch them up
    spawn.obstacleT -= dt * clamp(game.speed / cruiseSpeed(run.meters), 0.1, 1);
    // keep the road clear for a stretch before a traffic light and until you are past it, so there is always room to dodge
    const lightNear =
      run.meters >= spawn.lightAt - 45 || world.obstacles.some((o) => o.k === "light" && o.x > player.x - 40);
    if (run.meters >= spawn.lightAt && !world.obstacles.some((o) => o.k === "light" || o.k === "wash")) {
      world.obstacles.push(makeTrafficLight());
      spawn.lightAt = run.meters + rnd(650, 1000);
    }
    // the car wash: rare, in one lane, announced before it comes on screen; never with a traffic light about
    if (run.meters >= spawn.washAt && unlocked("wash") && !lightNear && !world.obstacles.some((o) => o.k === "wash")) {
      const x = W + WASH_HALF_LENGTH + game.speed * 1.2,
        eta = arrivalTime({ k: "wash" }, x);
      const free = [0, 1].filter(
        (l) => !world.obstacles.some((q) => (q.home ?? q.lane) === l && Math.abs(arrivalTime(q) - eta) < 1.8),
      );
      if (free.length) {
        const lane = pick(free);
        world.obstacles.push(makeCarWash(lane, x));
        spawn.washAt = run.meters + rnd(900, 1300);
        // (an event alert, game/alerts.js; the old banner with alerts off)
        if (!announce("wash", { live: () => world.obstacles.some((q) => q.k === "wash" && !q.hit) }))
          world.popups.push({ x: W / 2, y: 80, s: tr("washPop"), t: 1.8, c: hex("#a8dcf4"), big: 1 });
        sfx.ding();
      } else spawn.washAt = run.meters + 20;
    }
    if (spawn.obstacleT <= 0 && lightNear) spawn.obstacleT = 0.5;
    if (spawn.obstacleT <= 0) {
      // the Fori's cobbles (sampietrini) come loose: more holes there
      const r = random(),
        late = run.meters > 250,
        hp = zoneId() === "fori" ? 0.42 : 0.32;
      const k = eventTrafficKind(obstacleKind(r, hp, late));
      let lane = k === "dp" ? 1 : randomLane();
      const o = makeObstacle(k, lane);
      const eta = arrivalTime(o);
      // never block both lanes at once: if something in the other lane arrives at about the same time, share its lane
      for (const q of world.obstacles)
        if ((q.home ?? q.lane) !== lane && Math.abs(arrivalTime(q) - eta) < (k === "bus" || q.k === "bus" ? 1.8 : 1.1))
          lane = q.home ?? q.lane;
      // keep the car wash's lane clear: anything arriving with it goes in the other lane
      const w = world.obstacles.find((q) => q.k === "wash" && q.x + WASH_HALF_LENGTH > player.x);
      if (w && Math.abs(arrivalTime(w) - eta) < (k === "bus" ? 2.2 : 1.6)) lane = 1 - w.lane;
      lane = paxLane(lane, eta, k);
      o.lane = o.lf = o.home = lane;
      if (k !== "dp" || lane === 1) world.obstacles.push(o);
      if (k === "moto") sfx.moto();
      if (k === "bus" && random() < 0.6) sfx.busHonk();
      else if (k === "car" && random() < 0.35) sfx.carHonk();
      spawn.obstacleT =
        rnd(1.6, 3) * trafficGap(run.meters) * difficulty().obs * eventTrafficGap() * festivalTrafficGap();
    }
  }
  for (const o of world.obstacles) {
    o.x -= closingSpeed(o) * dt;
    if (o.k === "moto") {
      // weaves between the lanes, blinking first, then settles in the lane it was given when it spawned (so the
      // "never block both lanes" rule holds); it never cuts in beside something in the other lane
      if (o.x > player.x + 110) {
        o.sw -= dt;
        if (o.sw <= 0) {
          o.sw = rnd(1.1, 2);
          if (
            !world.obstacles.some(
              (q) => q !== o && q.k !== "light" && q.lane !== o.lane && Math.abs(q.x - o.x) < q.hw + 70,
            )
          )
            o.lane = 1 - o.lane;
        }
      } else o.lane = o.home;
      o.lf += (o.lane - o.lf) * Math.min(1, dt * 6);
    }
    if (o.k === "light") updateLight(o, dt);
    if (o.k === "wash") {
      if (playing) updateWash(o);
      continue;
    }
    if (
      playing &&
      !o.hit &&
      Math.round(o.lf ?? o.lane) === playerLane() &&
      Math.abs(o.x - player.x) < playerCar().hw + o.hw - 4
    ) {
      o.hit = 1;
      if (o.k === "hole" && playerCar().offroad) hopOverPothole();
      else crashInto(o);
    }
    if (playing && o.near) obstacleWentBy(o);
  }
  keepIf(world.obstacles, (o) => o.x > -80);
}
function updateLight(o, dt) {
  if (o.ph === "green" && o.x < player.x + (turbo.t > 0 ? 320 : 190) && game.screen === "play") {
    o.ph = "yellow";
    o.pt = 0.8;
  } else if (o.ph === "yellow") {
    o.pt -= dt;
    if (o.pt <= 0) {
      o.ph = "red";
      sfx.brake();
      world.popups.push({ x: W / 2, y: 80, s: tr("red"), t: 1.6, c: hex("#ff5a4a"), big: 1 });
    }
  } else if (o.ph === "red" && game.speed < 3) {
    o.hold -= dt;
    if (o.hold <= 0) {
      o.ph = "go";
      sfx.beep(true);
      world.popups.push({ x: W / 2, y: 80, s: tr("green"), t: 1.2, c: hex("#5aff7a"), big: 1 });
    }
  }
}
