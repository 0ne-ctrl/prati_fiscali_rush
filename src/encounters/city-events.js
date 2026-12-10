// Two more road events, run by the road-events system (road-events.js) like the derby, the strike and the market:
//
//  works    "Lavori Acea": for 400 m one lane is coned off, and at every flagman the closure swaps sides. No
//           other traffic gets through, so it is you, the cones and the birds. Drive into the cones and you are
//           knocked back into the open lane (it costs a windscreen); get through clean for +150.
//  carfree  "Domenica ecologica": no cars for a stretch (just potholes and abandoned e-scooters), twice the birds,
//           and joggers crossing the road: they run across one lane after the other.
//
// road-events.js asks this module for what changes during these two (traffic, birds) and hands it the event to
// start, update and end; road-events-draw.js has it draw the cones, the joggers and the flagmen.
import * as POOF from "../../third_party/pixelfx/src/fx/spawn/poof.js";
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { sfx } from "../audio/sfx.js";
import { audio, tone } from "../audio/synth.js";
import { W, fill, painter } from "../core/screen.js";
import { clamp, keepIf, pick, random, rnd } from "../core/util.js";
import { COL, PAL } from "../data/palettes.js";
import { crashInto } from "../game/damage.js";
import { Y, laneBase, playerLane } from "../game/layout.js";
import { addFx, game, player, roadEvent, run, spawn, taxi, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { outlined } from "../render/outline.js";
import { SHIRT, SKIN } from "../render/props.js";
import { playerCar } from "../vehicles/vehicles.js";
import { unlocked } from "../progress/unlocks.js";

export const CITY_EVENTS = ["works", "carfree"];
export const isCityEvent = (k) => k === "works" || k === "carfree";
export const WORKS_BONUS = 150;

// closures: 90-140 m long, with a 26 m gap at each swap where both lanes are open
const SEG_MIN = 900,
  SEG_MAX = 1400,
  SWAP_GAP = 260,
  CONE_STEP = 16;
// a jogger takes this long to cross both lanes
const CROSS_T = 1.3;

const K = Object.fromEntries(
  Object.entries({
    cone: "#ff6a1a",
    coneD: "#c8420a",
    white: "#f4f4f0",
    vest: "#ff8a1a",
    vestS: "#f8f070",
    blue: "#2a4a8a",
    helmet: "#f8d020",
    dirt: "#8a6a4a",
    dirtD: "#5a4430",
    hole: "#2a2624",
    sign: "#f8d020",
    signD: "#2a2420",
    bar: "#e8302a",
    lamp: "#ffd040",
    paddleR: "#e8302a",
    paddleG: "#3ac04a",
    band: "#f4f4f0",
  }).map(([k, v]) => [k, hex(v)]),
);

/** Which event comes next: any of the five (the roadworks never while a passenger needs the far lane's stops; these
 *  two only once they have joined the game on the city's ladder, progress/unlocks.js). */
export function pickEventKind() {
  const kinds = ["derby", "strike", "market"],
    city = unlocked("cityEvents");
  if (city) kinds.push("carfree");
  if (city && taxi.pax.st === "none") kinds.push("works");
  return pick(kinds);
}

/** Fills in a city event's own fields as it starts and plays its sound; false for the other events. */
export function startCityEvent(e) {
  if (e.k === "works") {
    e.segs = [];
    e.endX = game.scroll + EVENT_WORLD(e);
    e.genX = 0; // where the next closure starts (0: not placed yet)
    e.firstX = 0; // where the first one starts (the "works" sign stands just before it)
    e.lane = player.lane; // the first closure is in the car's lane: move!
    e.hits = 0;
    if (audio.ctx) {
      // a jackhammer
      for (let i = 0; i < 10; i++) tone(90, 70, 0.035, "square", 0.05, i * 0.05);
    }
    sfx.warn();
    return true;
  }
  if (e.k === "carfree") {
    e.joggers = [];
    e.jogAt = game.scroll + W + rnd(120, 260);
    // a bicycle bell, twice
    if (audio.ctx) for (const at of [0, 0.22]) tone(2600, 2500, 0.12, "triangle", 0.04, at);
    sfx.chirp();
    return true;
  }
  return false;
}
// the world x span of the whole event, from its metres
const EVENT_WORLD = (e) => (e.end - run.meters) * 10;

/** The event ends (not quietly): the roadworks pay +150 when they cost nothing. */
export function endCityEvent(e) {
  if (e.k === "works") {
    if (!e.hurt) run.bonus += WORKS_BONUS;
    world.popups.push({
      x: W / 2,
      y: 80,
      s: tr(e.hurt ? "worksEnd" : "worksOk"),
      t: 1.8,
      c: e.hurt ? COL.cream : COL.gold,
    });
    if (!e.hurt) sfx.combo();
  } else if (e.k === "carfree") world.popups.push({ x: W / 2, y: 80, s: tr("carfreeEnd"), t: 1.6, c: COL.cream });
}

// what changes while one is on: the roadworks let no traffic through; the car-free Sunday has no cars, only
// potholes and e-scooters (fewer pieces of them), and twice the birds
export function cityTrafficKind(k) {
  if (roadEvent.current?.k !== "carfree" || k === "hole" || k === "kick") return k;
  return random() < 0.5 ? "hole" : "kick";
}
export const cityTrafficGap = () => (roadEvent.current?.k === "carfree" ? 1.8 : 1);
export const cityBirdGap = () => (roadEvent.current?.k === "carfree" ? 0.5 : 1);

/** Every step of a city event (while playing). */
export function updateCityEvent(e, dt) {
  // no traffic lights, car wash or passenger stops in the middle of it
  spawn.lightAt = Math.max(spawn.lightAt, run.meters + 100);
  spawn.washAt = Math.max(spawn.washAt, run.meters + 100);
  if (e.k === "works") updateWorks(e);
  else updateCarFree(e, dt);
}

function updateWorks(e) {
  spawn.obstacleT = Math.max(spawn.obstacleT, 1);
  spawn.passengerAt = Math.max(spawn.passengerAt, run.meters + 60);
  // the first closure waits for the traffic still about to go by, then appears ahead
  if (!e.genX) {
    if (world.obstacles.some((o) => o.k !== "light" && o.x > player.x - 40)) return;
    e.genX = e.firstX = game.scroll + W + 40 + Math.max(game.speed, 60) * 0.8;
  }
  while (e.genX < game.scroll + W + 300 && e.genX < e.endX - 300) {
    const len = Math.min(rnd(SEG_MIN, SEG_MAX), e.endX - 200 - e.genX);
    e.segs.push({ x0: e.genX, x1: e.genX + len, lane: e.lane, hit: false, knock: 0, s: (random() * 99) | 0 });
    e.genX += len + SWAP_GAP;
    e.lane = 1 - e.lane;
  }
  // coins and pickups coming on to the road inside a closure move over to the open lane
  for (const it of world.items) {
    if (it.x - game.scroll < W) continue;
    for (const g of e.segs) if (g.lane === it.lane && it.x > g.x0 - 20 && it.x < g.x1 + 20) it.lane = 1 - g.lane;
  }
  // into the cones: a knock, and the car is pushed back into the open lane
  const hw = playerCar().hw,
    lane = playerLane();
  for (const g of e.segs) {
    const x0 = g.x0 - game.scroll,
      x1 = g.x1 - game.scroll;
    if (g.lane !== lane || player.x + hw < x0 + 3 || player.x - hw > x1) continue;
    player.lane = 1 - g.lane;
    if (!g.hit) {
      g.hit = true;
      g.knock = player.x + game.scroll;
      crashInto({ k: "cone", lane: g.lane, x: player.x + hw });
      world.popups.push({ x: clamp(player.x, 40, W - 40), y: Y.carTop - 44, s: tr("worksHit"), t: 1.3, c: COL.cream });
      addFx(POOF, { x: Math.round(player.x + hw), y: laneBase(g.lane) - 6, palette: PAL.splash, seed: 7 });
    }
  }
  keepIf(e.segs, (g) => g.x1 - game.scroll > -40);
}

function updateCarFree(e, dt) {
  spawn.passengerAt = Math.max(spawn.passengerAt, run.meters + 60);
  if (game.scroll + W + 40 > e.jogAt && run.meters < e.end - 30) {
    e.joggers.push({ x: e.jogAt, t: -1, down: random() < 0.5, hit: false, s: (random() * 99) | 0 });
    e.jogAt += rnd(420, 760);
  }
  const hw = playerCar().hw,
    lane = playerLane();
  for (const j of e.joggers) {
    const x = j.x - game.scroll;
    // waits at the kerb, then sets off so as to be on the road about when the car gets there
    if (j.t < 0 && (x - player.x) / Math.max(game.speed, 40) < CROSS_T * 0.95) j.t = 0;
    if (j.t >= 0) j.t += dt;
    const jl = joggerLane(j);
    if (!j.hit && jl === lane && Math.abs(x - player.x) < hw + 3) {
      j.hit = true;
      crashInto({ k: "jogger", lane: jl, x });
      world.popups.push({ x: clamp(player.x, 40, W - 40), y: Y.carTop - 44, s: tr("jogHit"), t: 1.3, c: COL.cream });
    }
  }
  keepIf(e.joggers, (j) => j.x - game.scroll > -30);
}
// which lane a jogger is running across now (-1 while still on a pavement)
function joggerLane(j) {
  if (j.t < 0 || j.t > CROSS_T) return -1;
  const k = j.t / CROSS_T;
  if (k < 0.12 || k > 0.88) return -1;
  return k < 0.5 === j.down ? 1 : 0;
}

// ---- drawing ----

/** The cones, barriers and diggings in a lane, and the joggers crossing it (road-events-draw.js, lane by lane). */
export function drawCityEventLane(lane) {
  const e = roadEvent.current;
  if (!e) return;
  if (e.k === "works") {
    for (const g of e.segs)
      if (g.lane === lane && g.x0 - game.scroll < W + 20 && g.x1 - game.scroll > -20) drawClosure(g);
  } else if (e.k === "carfree") {
    for (const j of e.joggers) {
      const x = Math.round(j.x - game.scroll);
      if (x < -10 || x > W + 10 || j.t < 0 || j.t > CROSS_T) continue;
      // drawn with the lane it is crossing, so the cars in front of it hide it
      const k = j.t / CROSS_T,
        inLane = k < 0.5 === j.down ? 1 : 0;
      if (inLane === lane) drawJogger(j, x, k);
    }
  }
}
let closure = null;
function drawClosure(g) {
  closure = g;
  outlined(drawClosureNow);
}
function drawClosureNow() {
  const g = closure,
    gy = laneBase(g.lane),
    x0 = g.x0 - game.scroll,
    x1 = g.x1 - game.scroll,
    p = painter();
  // the diggings: a trench, a heap of earth and a worker with a pick, every so often inside the closure
  for (let wx = g.x0 + 240; wx < g.x1 - 160; wx += 520) {
    const x = Math.round(wx - game.scroll);
    if (x < -30 || x > W + 30) continue;
    fill(x - 14, gy - 8, 28, 4, K.hole);
    fill(x - 12, gy - 9, 24, 1, K.dirtD);
    fill(x + 10, gy - 14, 12, 6, K.dirt);
    fill(x + 12, gy - 16, 8, 2, K.dirt);
    fill(x + 14, gy - 17, 4, 1, K.dirtD);
    worker(x - 4, gy - 8, Math.floor(game.time * 4 + g.s) % 2 ? 1 : 2);
  }
  // cones every CONE_STEP pixels (the ones the car knocked over lie on their side)
  const first = Math.max(x0, x0 + Math.ceil((-12 - x0) / CONE_STEP) * CONE_STEP);
  for (let x = first; x <= Math.min(x1, W + 10); x += CONE_STEP) {
    const knocked = g.hit && Math.abs(x + game.scroll - g.knock) < 26;
    if (knocked) {
      fill(x - 4, gy - 4, 8, 3, K.cone);
      fill(x - 1, gy - 4, 2, 3, K.white);
    } else cone(x, gy - 2);
  }
  // a striped barrier with a blinking lamp at each end
  barrier(p, x0, gy);
  barrier(p, x1, gy);
}
function barrier(p, bx, gy) {
  if (bx < -14 || bx > W + 14) return;
  const x = Math.round(bx);
  fill(x - 1, gy - 14, 1, 14, COL.pole);
  fill(x + 1, gy - 14, 1, 14, COL.pole);
  fill(x - 4, gy - 13, 8, 4, K.bar);
  fill(x - 2, gy - 13, 2, 4, K.white);
  fill(x + 2, gy - 13, 2, 4, K.white);
  if (Math.floor(game.time * 3) % 2) {
    fill(x - 1, gy - 17, 3, 3, K.lamp);
    p.glow(x, gy - 16, 8, K.lamp, 0.4);
  } else fill(x - 1, gy - 17, 3, 3, K.coneD);
}
function cone(x, y) {
  fill(x - 3, y, 7, 2, K.coneD);
  fill(x - 2, y - 3, 5, 3, K.cone);
  fill(x - 1, y - 6, 3, 3, K.cone);
  fill(x - 2, y - 3, 5, 1, K.white);
  fill(x, y - 8, 1, 2, K.cone);
}
// a road worker in a hi-vis vest and a hard hat: arm 1 = pick raised, 2 = pick down
function worker(x, by, arm) {
  fill(x - 1, by - 6, 1, 6, K.blue);
  fill(x + 1, by - 6, 1, 6, K.blue);
  fill(x - 2, by - 12, 5, 6, K.vest);
  fill(x - 2, by - 10, 5, 1, K.vestS);
  fill(x - 1, by - 15, 3, 3, SKIN[1]);
  fill(x - 2, by - 17, 5, 2, K.helmet);
  if (arm === 1) {
    fill(x + 3, by - 16, 1, 5, SKIN[1]);
    fill(x + 3, by - 22, 1, 6, COL.pole);
    fill(x + 1, by - 23, 5, 1, COL.pole);
  } else {
    fill(x + 3, by - 11, 3, 1, SKIN[1]);
    fill(x + 6, by - 12, 1, 8, COL.pole);
    fill(x + 4, by - 4, 5, 1, COL.pole);
  }
}
// a jogger in mid-stride, from one pavement to the other (k = how far across, 0-1)
let jog = null,
  jogX = 0,
  jogK = 0;
function drawJogger(j, x, k) {
  jog = j;
  jogX = x;
  jogK = k;
  outlined(drawJoggerNow);
}
function drawJoggerNow() {
  const j = jog,
    x = jogX,
    top = Y.road + 2,
    bottom = Y.front - 2,
    by = Math.round(j.down ? top + (bottom - top) * jogK : bottom - (bottom - top) * jogK),
    stride = Math.floor(game.time * 10 + j.s) % 2,
    shirt = SHIRT[j.s % SHIRT.length],
    skin = SKIN[j.s % 4];
  painter().rect(x - 4, by - 1, 9, 2, COL.shadow, 0.4);
  fill(x - 2 + stride, by - 5, 1, 5, skin);
  fill(x + 1 - stride, by - 5, 1, 5, skin);
  fill(x - 2, by - 7, 4, 2, K.blue);
  fill(x - 2, by - 12, 4, 5, shirt);
  fill(x - 1, by - 15, 3, 3, skin);
  fill(x - 1, by - 15, 3, 1, K.band);
  fill(x + 2, by - 11 + stride, 2, 1, skin);
  fill(x - 3, by - 10 - stride, 1, 2, skin);
}

/** The pavement side of the roadworks: a "works" sign at the start and a flagman at each swap of sides. */
export function drawCityEventPavement() {
  const e = roadEvent.current;
  if (!e || e.k !== "works") return;
  const by = Y.road;
  if (e.firstX) {
    const x = Math.round(e.firstX - game.scroll) - 40;
    if (x > -20 && x < W + 20) worksSign(x, by);
  }
  for (const g of e.segs) {
    const x = Math.round(g.x0 - game.scroll) - 10;
    if (x > -30 && x < W + 30) flagman(x, by, g.lane);
  }
}
// the yellow "works" sign on its stand
function worksSign(x, by) {
  fill(x, by - 20, 1, 20, COL.pole);
  for (let r = 0; r < 11; r++) fill(x - r / 2 - 1, by - 33 + r, r + 2, 1, r === 10 ? K.bar : K.sign);
  fill(x - 6, by - 23, 13, 1, K.bar);
  fill(x - 1, by - 29, 2, 2, K.signD);
  fill(x - 2, by - 27, 3, 2, K.signD);
  fill(x + 1, by - 25, 2, 1, K.signD);
}
// the flagman: waves the paddle, red side to the closed lane's traffic, and points the way round
function flagman(x, by, closedLane) {
  const wave = Math.floor(game.time * 3) % 2;
  fill(x - 1, by - 6, 1, 6, K.blue);
  fill(x + 1, by - 6, 1, 6, K.blue);
  fill(x - 2, by - 12, 5, 6, K.vest);
  fill(x - 2, by - 10, 5, 1, K.vestS);
  fill(x - 1, by - 15, 3, 3, SKIN[2]);
  fill(x - 2, by - 17, 5, 2, K.helmet);
  fill(x + 3, by - 16 + wave, 1, 5, SKIN[2]);
  fill(x + 3, by - 22 + wave, 1, 6, COL.pole);
  painter().circle(x + 3, by - 24 + wave, 3, wave ? K.paddleR : K.paddleG);
  fill(x + 2, by - 24 + wave, 3, 1, K.white);
  // an arrow on a board: down to the near lane or up to the far one, whichever is open
  const ax = x - 8,
    ay = by - 22;
  fill(ax - 3, ay - 4, 7, 9, K.white);
  const d = closedLane === 1 ? 1 : -1; // pointing down (to the near lane) or up
  fill(ax, ay - 3, 1, 7, K.blue);
  fill(ax - 2, ay + 2 * d, 5, 1, K.blue);
  fill(ax - 1, ay + 3 * d, 3, 1, K.blue);
}
