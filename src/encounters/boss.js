// Zone bosses. Near the end of each zone its birds send their boss: a swarm (Montesacro's
// pigeons, the Lungotevere's starlings) or a giant (the Emperor Pigeon of Piazza Venezia, the Boss Seagull of
// the Fori). It attacks in a set pattern and every attack is announced on the road first: a red lane (swipe to the
// other one) or a red column (drive out of it). Survive them all for points and coins, more for a clean fight.
// Traffic, lights and pickups stay away meanwhile.
import * as BIRD from "../../third_party/pixelfx/src/fx/critters/bird.js";
import * as CONFETTI from "../../third_party/pixelfx/src/fx/ui/confetti.js";
import { createFx, hex } from "../../third_party/pixelfx/src/core/index.js";
import { sfx } from "../audio/sfx.js";
import { emitGameEvent } from "../core/events.js";
import { W, view } from "../core/screen.js";
import { clamp, random, rnd } from "../core/util.js";
import { COL, PAL } from "../data/palettes.js";
import { endEvent } from "./road-events.js";
import { landY, playerLane } from "../game/layout.js";
import { addFx, bossFight, game, player, roadEvent, run, spawn, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { ZONES, ZONE_CYCLE, startZone } from "../world/zones.js";

// zone bosses
// L: a sweep along the lane the car is in; O: a sweep along the other lane, hard on the heels of the last one;
// C: a column of droppings over where the car is, on both lanes
const BOSSES = {
  monte: { swarm: 14, pal: "pigeon", plan: "LCLOC" },
  tevere: { swarm: 18, pal: "star", plan: "LOCLOC" },
  venezia: { giant: 1, pal: "pigeon", hat: "laurel", plan: "CLCLOC" },
  fori: { giant: 1, pal: "gull", hat: "helmet", plan: "CLOCCLO" },
};
export const BOSS_LEAD_IN = 330;
/**
 * Whether zone `zi` sends its boss on this pass: every other zone, starting with the zone the run started in, and
 * the other half on the next lap, so every boss still comes round (one every ~2 km). With a boss in every zone they
 * took up almost half of a long run at top speed.
 */
export function bossComesInZone(zi) {
  const lap = Math.floor(run.meters / ZONE_CYCLE),
    fromStart = (zi - startZone() + ZONES.length) % ZONES.length;
  return (fromStart + lap) % 2 === 0;
}
function bossFx(pal, flip, seed) {
  return createFx(BIRD, {
    palette: pal === "gull" ? PAL.gull : pal === "star" ? PAL.starling : PAL.pigeon,
    breast: pal === "gull" ? PAL.gullBreast : pal === "star" ? PAL.starBreast : PAL.pigeonNeck,
    flip,
    seed,
  });
}
export function startBoss(id) {
  const d = BOSSES[id];
  if (roadEvent.current) endEvent(true);
  world.obstacles = world.obstacles.filter((o) => o.k !== "light" && o.k !== "wash");
  bossFight.boss = {
    id,
    d,
    ph: "in",
    t: 0,
    x: W + 70,
    y: 100,
    vx: 0,
    plan: d.plan.split(""),
    step: 0,
    left: d.plan.length,
    atk: null,
    wait: 1.9,
    hurt: false,
    lives: run.lives,
    lastLane: 0,
    birds: [],
    seen: {},
  };
  // later in a run the warnings get shorter and the attacks come closer together (down to 50% at 7 km)
  bossFight.boss.diff = clamp(1 - run.meters / 14000, 0.5, 1);
  if (d.giant) bossFight.boss.fx = bossFx(d.pal, true, 7);
  else
    for (let i = 0; i < d.swarm; i++) {
      const a = rnd(0, 6.28),
        r = Math.sqrt(random());
      bossFight.boss.birds.push({
        ox: Math.cos(a) * r * 46,
        oy: Math.sin(a) * r * 16,
        ph: rnd(0, 6),
        fx: bossFx(d.pal, true, (random() * 999) | 0),
      });
    }
  world.popups.push(
    { x: W / 2, y: 74, s: tr("bossPop"), t: 2.4, c: hex("#ff5a4a"), big: 1 },
    { x: W / 2, y: 96, s: tr("b_" + id), t: 2.4, c: COL.gold },
    { x: W / 2, y: 106, s: tr("bossHint"), t: 2.4, c: COL.cream },
  );
  sfx.bossIn();
  if (id === "tevere") sfx.chirp();
  else if (id === "fori") sfx.gull();
  else sfx.coo();
  emitGameEvent("boss", { id, ph: "start" });
}
function bossAttack(k) {
  // the red warning lasts 0.9 s at most (at 1.05 s bosses were a breather: 0.5-1.2 hits a km against 3-6 on the road)
  const lane = k === "O" ? 1 - bossFight.boss.lastLane : playerLane(),
    warn = 0.9 * bossFight.boss.diff;
  const a = {
    k: k === "C" ? "C" : "L",
    lane,
    cx: clamp(player.x, 34, W - 34),
    ph: "warn",
    t: warn,
    warn,
    dir: random() < 0.5 ? 1 : -1,
  };
  if (a.k === "L") bossFight.boss.lastLane = lane;
  bossFight.boss.atk = a;
  sfx.warn();
  // the first time each kind of attack comes, say what to do
  if (!bossFight.boss.seen[a.k]) {
    bossFight.boss.seen[a.k] = 1;
    world.popups.push({ x: W / 2, y: 112, s: tr(a.k === "L" ? "bossLane" : "bossCol"), t: 1.3, c: hex("#ff8a7a") });
  }
}
function bossDrop(x, lane, big) {
  world.droppings.push({
    x,
    y: bossFight.boss.y + 10,
    vx: 0,
    vy: 70,
    big,
    star: bossFight.boss.d.pal === "star",
    lane,
    gy: landY(lane),
    boss: 1,
  });
}
export function updateBoss(dt, playing) {
  const b = bossFight.boss,
    d = b.d;
  b.t += dt;
  if (b.fx) b.fx.update(dt);
  for (const m of b.birds) m.fx.update(dt);
  // keep the road clear while the boss is here
  if (playing) {
    spawn.obstacleT = Math.max(spawn.obstacleT, 1);
    spawn.birdT = Math.max(spawn.birdT, 0.5);
    spawn.flockAt = Math.max(spawn.flockAt, run.meters + 60);
    spawn.lightAt = Math.max(spawn.lightAt, run.meters + 120);
    spawn.washAt = Math.max(spawn.washAt, run.meters + 120);
    spawn.shieldAt = Math.max(spawn.shieldAt, run.meters + 60);
    spawn.turboAt = Math.max(spawn.turboAt, run.meters + 60);
    spawn.powerUpAt = Math.max(spawn.powerUpAt, run.meters + 60);
    if (run.lives < b.lives) b.hurt = true;
    b.lives = run.lives;
  }
  let tx = W / 2 + Math.sin(b.t * 0.8) * 46,
    ty = 104 + Math.sin(b.t * 1.7) * 5;
  const a = b.atk;
  if (b.ph === "in") {
    if (b.t > 1.6) b.ph = "fight";
  } else if (b.ph === "fight" && playing) {
    if (!a) {
      b.wait -= dt;
      if (b.wait <= 0) {
        if (b.step < b.plan.length) bossAttack(b.plan[b.step++]);
        else if (!world.droppings.some((q) => q.boss)) bossWin();
      }
    } else if (a.ph === "warn") {
      a.t -= dt;
      if (a.k === "L") {
        tx = a.dir > 0 ? -50 : W + 50;
        ty = 116;
      } else {
        tx = a.cx;
        ty = 96;
      }
      if (a.t <= 0) {
        a.ph = "drop";
        a.t = 0;
        if (a.k === "C") {
          for (let x = -22; x <= 22; x += 11) for (const l of [0, 1]) bossDrop(a.cx + x + rnd(-2, 2), l, !!d.giant);
          if (d.pal === "gull") sfx.gull();
          else sfx.coo();
          a.end = 0.3;
        } else {
          // the sweep: the boss crosses the screen along the lane, dropping as it goes
          a.slots = [];
          for (let x = 10; x <= W - 10; x += 22) a.slots.push(a.dir > 0 ? x : W - x);
          b.x = a.dir > 0 ? -40 : W + 40;
          a.end = 1.0;
          if (d.pal === "star") sfx.chirp();
          else if (d.pal === "gull") sfx.gull();
          else sfx.coo();
        }
      }
    } else {
      a.t += dt;
      if (a.k === "L") {
        tx = b.x = (a.dir > 0 ? -40 : W + 40) + a.dir * (W + 80) * Math.min(1, a.t / a.end);
        ty = 116;
        while (a.slots.length && (a.dir > 0 ? b.x >= a.slots[0] : b.x <= a.slots[0]))
          bossDrop(a.slots.shift(), a.lane, !!d.giant);
      } else {
        tx = a.cx;
        ty = 96;
      }
      if (a.t >= a.end) {
        b.atk = null;
        b.left--;
        // a quick follow-up comes before the droppings land; otherwise wait till they are down
        b.wait = b.plan[b.step] === "O" ? 0.35 : 1.15 * b.diff + 0.2;
      }
    }
  } else if (b.ph === "out") {
    // beaten: off it flies, up and away
    b.vx = b.x < W / 2 ? -170 : 170;
    b.x += b.vx * dt;
    b.y -= 70 * dt;
    if (b.t > 2.5) bossFight.boss = null;
    return;
  }
  const k = a && a.ph === "drop" && a.k === "L" ? 0 : b.ph === "in" ? 2.2 : 3.5;
  if (k) {
    const nx = b.x + (tx - b.x) * Math.min(1, dt * k);
    b.vx = (nx - b.x) / Math.max(dt, 1e-4);
    b.x = nx;
  } else b.vx = a.dir * 300;
  b.y += (ty - b.y) * Math.min(1, dt * 3);
}
function bossWin() {
  const b = bossFight.boss,
    pts = b.hurt ? 250 : 400,
    coins = b.hurt ? 12 : 20;
  run.bonus += pts;
  run.coins += coins;
  b.ph = "out";
  b.t = 0;
  world.popups.push(
    { x: W / 2, y: 74, s: tr(b.hurt ? "bossWin" : "bossPerfect"), t: 2.2, c: COL.gold, big: 1 },
    { x: W / 2, y: 96, s: "+" + pts + "  +" + coins + " " + tr("coinsRow").toUpperCase(), t: 2.2, c: COL.cream },
  );
  addFx(CONFETTI, { x: W / 2, y: Math.round(view.H * 0.45), palette: PAL.roma, seed: (random() * 99) | 0 });
  for (let i = 0; i < 8; i++)
    world.items.push({
      x: game.scroll + W + 20 + i * 16,
      k: "coin",
      ph: i,
      lane: i < 4 ? playerLane() : 1 - playerLane(),
    });
  sfx.fanfare();
  emitGameEvent("boss", { id: b.id, ph: "win", perfect: !b.hurt });
}
