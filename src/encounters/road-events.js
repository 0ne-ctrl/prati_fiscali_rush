// Special road events, now and then for 400 m: a derby (mad traffic waving flags, every
// overtake +15), a transport strike (no buses, everyone drives: denser traffic and double parking; get through
// without a scratch for +150) and a neighbourhood market (stalls in the road to slalom round, fruit to collect,
// more pigeons). The rest of the game asks this module how the event in progress changes traffic and birds.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { sfx } from "../audio/sfx.js";
import { emitGameEvent } from "../core/events.js";
import { W } from "../core/screen.js";
import { pick, random, rnd } from "../core/util.js";
import { COL } from "../data/palettes.js";
import { Y } from "../game/layout.js";
import { game, player, roadEvent, run, spawn, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { playerCar } from "../vehicles/vehicles.js";
import {
  cityBirdGap,
  cityTrafficGap,
  cityTrafficKind,
  endCityEvent,
  isCityEvent,
  startCityEvent,
  updateCityEvent,
} from "./city-events.js";

// special events
export const EVENT_LENGTH = 400;
const STALL_AWNINGS = [
  ["#2f7a4a", "#f0ead8"],
  ["#b8322a", "#f0ead8"],
  ["#2a4a8a", "#f0ead8"],
  ["#e07a20", "#f0ead8"],
];
export function startEvent(k) {
  if (roadEvent.current) endEvent(true);
  roadEvent.current = {
    k,
    end: run.meters + EVENT_LENGTH,
    hurt: false,
    lives: run.lives,
    nextStall: 0,
    lastLane: random() < 0.5 ? 0 : 1,
    honkT: 1,
    deco: [],
    decoAt: game.scroll + W,
  };
  world.popups.push(
    { x: W / 2, y: 74, s: tr("e_" + k), t: 2.4, c: COL.gold, big: 1 },
    { x: W / 2, y: 96, s: tr("eh_" + k), t: 2.4, c: COL.cream },
  );
  if (k === "derby") sfx.derby();
  else if (k === "strike") sfx.strike();
  else if (!startCityEvent(roadEvent.current)) {
    sfx.ding();
    sfx.coo();
  }
  emitGameEvent("event", { k, ph: "start" });
}
export function endEvent(quiet) {
  const e = roadEvent.current;
  roadEvent.current = null;
  if (!e || quiet) return;
  if (e.k === "strike") {
    if (!e.hurt) run.bonus += 150;
    world.popups.push({
      x: W / 2,
      y: 80,
      s: tr(e.hurt ? "strikeEnd" : "strikeOk"),
      t: 1.8,
      c: e.hurt ? COL.cream : COL.gold,
    });
    if (!e.hurt) sfx.combo();
  }
  if (e.k === "market") world.popups.push({ x: W / 2, y: 80, s: tr("marketEnd"), t: 1.6, c: COL.cream });
  if (isCityEvent(e.k)) endCityEvent(e); // roadworks and the car-free Sunday (city-events.js)
  emitGameEvent("event", { k: e.k, ph: "end", clean: !e.hurt });
}
// what kind of traffic comes: in the derby more scooters weaving and fewer holes, in the strike no buses
export function eventTrafficKind(k) {
  if (!roadEvent.current) return k;
  if (isCityEvent(roadEvent.current.k)) return cityTrafficKind(k);
  if (roadEvent.current.k === "derby")
    return k === "hole" && random() < 0.6 ? "car" : k === "dp" || k === "kick" ? "moto" : k;
  if (roadEvent.current.k === "strike") return k === "bus" ? (random() < 0.5 ? "dp" : "car") : k === "kick" ? "car" : k;
  return k;
}
export const eventTrafficGap = () =>
  roadEvent.current && roadEvent.current.k === "derby"
    ? 0.62
    : roadEvent.current && roadEvent.current.k === "strike"
      ? 0.72
      : cityTrafficGap();
export const eventSpeedFactor = () =>
  roadEvent.current && roadEvent.current.k === "market"
    ? 0.78
    : roadEvent.current && roadEvent.current.k === "strike"
      ? 0.88
      : 1;
export const eventBirdGap = () => (roadEvent.current && roadEvent.current.k === "market" ? 0.72 : cityBirdGap());
export function updateEvent(dt, playing) {
  const e = roadEvent.current;
  if (playing && run.lives < e.lives) e.hurt = true;
  e.lives = run.lives;
  if (!playing) return;
  if (run.meters >= e.end) {
    endEvent(false);
    return;
  }
  if (e.k === "derby") {
    e.honkT -= dt;
    if (e.honkT <= 0) {
      e.honkT = rnd(0.8, 1.8);
      if (random() < 0.5) sfx.carHonk();
      else sfx.moto();
    }
    for (const o of world.obstacles) {
      if ((o.k === "car" || o.k === "bus" || o.k === "moto") && o.x > W && !o.fan) o.fan = random() < 0.5 ? 1 : 2;
      if (o.fan && !o.hit && !o.ov && o.x + o.hw < player.x - playerCar().hw) {
        o.ov = 1;
        run.bonus += 15;
        world.popups.push({
          x: player.x,
          y: Y.carTop - 30,
          s: tr("overtake"),
          t: 1.1,
          c: o.fan === 1 ? hex("#ffb020") : hex("#8ad0ff"),
        });
      }
    }
  }
  if (e.k === "strike" || e.k === "market") spawn.lightAt = Math.max(spawn.lightAt, run.meters + 100);
  if (isCityEvent(e.k)) updateCityEvent(e, dt);
  if (e.k === "market") {
    // no ordinary traffic: stalls in the road, alternating lanes more often than not, with fruit beside them
    spawn.obstacleT = Math.max(spawn.obstacleT, 1);
    spawn.washAt = Math.max(spawn.washAt, run.meters + 100);
    const lastStall = world.obstacles.filter((o) => o.k === "stall").reduce((m, o) => Math.max(m, o.x), -999);
    // (only once the traffic still about has gone past, so a stall never ends up beside a car)
    if (
      run.meters < e.end - 30 &&
      lastStall < W + 40 - e.nextStall &&
      !world.obstacles.some((o) => o.k !== "stall" && o.x > player.x - 40)
    ) {
      const lane = random() < 0.7 ? 1 - e.lastLane : e.lastLane,
        x = W + 40;
      e.lastLane = lane;
      e.nextStall = rnd(150, 210);
      world.obstacles.push({
        k: "stall",
        act: 1,
        lane,
        lf: lane,
        home: lane,
        x,
        hw: 18,
        hit: 0,
        awn: pick(STALL_AWNINGS).map(hex),
        s: (random() * 99) | 0,
      });
      const v = (random() * 3) | 0;
      for (let i = 0; i < 3; i++)
        world.items.push({ x: game.scroll + x - 14 + i * 14, k: "fruit", v, ph: i, lane: 1 - lane });
    }
  }
  if (e.k === "strike") {
    // pickets on the pavement
    while (e.decoAt < game.scroll + W + 60) {
      e.deco.push({ x: e.decoAt + rnd(20, 60), s: (random() * 99) | 0 });
      e.decoAt += rnd(130, 200);
    }
  }
}
