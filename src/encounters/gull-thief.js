// The thieving gull ("il gabbiano ladro"). Now and then a seagull comes screeching in and picks out something on
// the road ahead, a row of coins or the maritozzo (pandoro, frappe... whatever the version puts there): red marks
// blink round it and the gull circles overhead, then dives. A honk scares it off (so does the Supertromba), and so
// does being in that lane when it swoops: it never comes that close to a car. Otherwise it grabs the lot and makes
// off with it, laughing. Scaring it pays +25 and counts for the missions and trophies (progress/catalogue.js).
// It never comes with a boss about, nor in the guided first drive.
import * as BIRD from "../../third_party/pixelfx/src/fx/critters/bird.js";
import * as SPARK from "../../third_party/pixelfx/src/fx/impacts/hit-spark.js";
import { createFx, hex } from "../../third_party/pixelfx/src/core/index.js";
import { sfx } from "../audio/sfx.js";
import { audio, tone } from "../audio/synth.js";
import { W, fill, painter, view } from "../core/screen.js";
import { clamp, rnd, randomSeed } from "../core/util.js";
import { COL, PAL } from "../data/palettes.js";
import { buzz } from "../device/device.js";
import { landY } from "../game/layout.js";
import { progress } from "../game/progress-setup.js";
import { addFx, bossFight, game, horn, player, roadEvent, run, tutorial, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { announce } from "../game/alerts.js";
import { powerUpT } from "../powerups/road-powerups.js";
import { outlined } from "../render/outline.js";
import { drawSpecialItem } from "../render/powerups.js";
import { playerCar } from "../vehicles/vehicles.js";
import { unlocked } from "../progress/unlocks.js";

// how long the dive takes, in seconds; it starts when the target is this many seconds from the car
const DIVE = 0.55,
  DIVE_AT = 0.95;
export const GULL_SCARE_BONUS = 25;

/**
 * ph     "off" | "warn" (circling over the target) | "dive" | "flee" (scared off) | "away" (made off with it)
 * items  the target: the coin row or the maritozzo (world.items entries); lane, kind ("coin" | "cornetto")
 * x, y   the gull on screen; sx, sy where the dive began; vx, vy its speed once it leaves
 */
const thief = {
  ph: "off",
  t: 0,
  x: 0,
  y: 0,
  sx: 0,
  sy: 0,
  vx: 0,
  vy: 0,
  items: [],
  lane: 0,
  kind: "coin",
  carry: 0,
  nextAt: 0,
  screechT: 0,
};
const fx = createFx(BIRD, { palette: PAL.gull, breast: PAL.gullBreast, flip: true, seed: 77 });
const RED = hex("#ff3a2a"),
  RED_D = hex("#8a1010");
const CARRIED = { k: "cornetto", ph: 0 };

export function resetGullThief() {
  thief.ph = "off";
  thief.items.length = 0;
  thief.nextAt = rnd(650, 1050);
}

// the screech it makes coming in, the squawk when it is scared, and (sfx.gull) the laugh when it gets away with it
function screech() {
  if (!audio.ctx) return;
  tone(2100, 1100, 0.16, "sawtooth", 0.022);
  tone(1900, 900, 0.2, "sawtooth", 0.02, 0.17);
}
function squawk() {
  if (!audio.ctx) return;
  tone(1400, 2300, 0.07, "square", 0.03);
  tone(2300, 700, 0.22, "sawtooth", 0.025, 0.07);
}

const itemX = (it) => it.x - game.scroll;
const alive = () => thief.items.some((it) => !it.dead);
// where the target is on screen: the x of its leftmost and rightmost live item
function targetSpan() {
  let left = Infinity,
    right = -Infinity;
  for (const it of thief.items)
    if (!it.dead) {
      const x = itemX(it);
      if (x < left) left = x;
      if (x > right) right = x;
    }
  return [left, right];
}
// the target's middle on screen (the first live item of a row, the row's middle when all are there)
function targetX() {
  const [left, right] = targetSpan();
  return (left + right) / 2;
}

/** Starts the gull on `target` (a maritozzo on the road) or, without one, on a row of coins it lays out itself. */
function start(target) {
  thief.items.length = 0;
  if (target) {
    thief.items.push(target);
    thief.lane = target.lane;
    thief.kind = "cornetto";
  } else {
    // the bait: a row of coins in the other lane, just off screen, so the gull is seen before it is
    const lane = 1 - player.lane,
      x0 = game.scroll + W + 24 + Math.max(game.speed, 60) * 0.5;
    for (let i = 0; i < 4; i++) {
      const it = { x: x0 + i * 16, k: "coin", ph: i, lane };
      world.items.push(it);
      thief.items.push(it);
    }
    thief.lane = lane;
    thief.kind = "coin";
  }
  thief.ph = "warn";
  thief.t = 0;
  thief.x = W + 30;
  thief.y = 36;
  thief.screechT = 0;
  // an event alert (game/alerts.js); the banner that also says what to do until its hint card has been seen, or
  // with alerts off
  if (!announce("gull", { live: () => thief.ph === "warn" }))
    world.popups.push(
      { x: W / 2, y: 74, s: tr("gt_pop"), t: 2, c: hex("#ffe066"), big: 1 },
      { x: W / 2, y: 96, s: tr("gt_sub"), t: 2, c: COL.cream },
    );
  buzz("tap");
}

function scared(how) {
  thief.ph = "flee";
  thief.t = 0;
  thief.vx = thief.x < player.x ? -150 : 150;
  thief.vy = -120;
  run.bonus += GULL_SCARE_BONUS;
  progress.ev("gullScare");
  world.popups.push({
    x: clamp(thief.x, 40, W - 40),
    y: Math.max(40, thief.y - 14),
    s: tr(how === "car" ? "gt_car" : how === "got" ? "gt_got" : "gt_shoo") + " +" + GULL_SCARE_BONUS,
    t: 1.4,
    c: COL.gold,
  });
  addFx(SPARK, { x: Math.round(thief.x), y: Math.round(thief.y), palette: PAL.gold, seed: randomSeed() });
  squawk();
  sfx.combo();
}

function snatch() {
  let n = 0;
  for (const it of thief.items)
    if (!it.dead) {
      it.dead = 1;
      n++;
    }
  thief.carry = n;
  thief.ph = "away";
  thief.t = 0;
  thief.vx = thief.x < W / 2 ? -95 : 95;
  thief.vy = -70;
  world.popups.push({ x: W / 2, y: 80, s: tr("gt_stolen"), t: 1.6, c: hex("#ff8a7a"), big: 1 });
  sfx.gull();
  buzz("tap");
}

/** Every step of the game. */
export function updateGullThief(dt, playing) {
  if (thief.ph === "off") {
    // (not with a boss about, nor in the roadworks, where one lane is closed)
    // (and only once it has joined the game on the city's ladder, progress/unlocks.js)
    if (!playing || tutorial.step >= 0 || bossFight.boss || roadEvent.current?.k === "works" || !unlocked("gull"))
      return;
    if (run.meters < thief.nextAt - 400) return;
    // a maritozzo just coming on to the road is the best target of all; otherwise, when due, coins
    const treat = world.items.find((it) => it.k === "cornetto" && !it.dead && itemX(it) > W);
    const calm = horn.scareT <= 0 && powerUpT.horn <= 0;
    if (treat && calm) start(treat);
    else if (run.meters >= thief.nextAt) {
      if (calm && !world.items.some((it) => it.k === "coin" && itemX(it) > W - 30)) start(null);
      else thief.nextAt = run.meters + 20;
    }
    return;
  }
  thief.t += dt;
  fx.update(dt);
  if (thief.ph === "flee" || thief.ph === "away") {
    thief.x += thief.vx * dt;
    thief.y += thief.vy * dt;
    // the one that got away wobbles off, pleased with itself
    if (thief.ph === "away") thief.y += Math.sin(thief.t * 9) * 0.8;
    if (thief.x < -60 || thief.x > W + 60 || thief.y < -50) {
      thief.ph = "off";
      thief.items.length = 0;
      thief.nextAt = run.meters + rnd(1100, 1800);
    }
    return;
  }
  if (!playing) {
    // the run is over (a crash, the game-over screen) in the middle of its attack: it gives up and flies off
    thief.ph = "flee";
    thief.t = 0;
    thief.vx = thief.x < W / 2 ? -150 : 150;
    thief.vy = -120;
    return;
  }
  const tx = targetX(),
    honked = horn.scareT > 0 || powerUpT.horn > 0;
  if (honked) return scared("horn");
  if (!alive()) return scared("got"); // the car got there first
  if (thief.ph === "warn") {
    // circling over the target (at the screen's edge until the target is in sight), screeching
    const gx = clamp(tx, 24, W - 18) + Math.cos(thief.t * 3.2) * 12,
      gy = 44 + Math.sin(thief.t * 6.4) * 4;
    thief.x += (gx - thief.x) * Math.min(1, dt * 3);
    thief.y += (gy - thief.y) * Math.min(1, dt * 3);
    thief.screechT -= dt;
    if (thief.screechT <= 0) {
      thief.screechT = 0.9;
      screech();
    }
    const eta = (tx - player.x) / Math.max(game.speed, 40);
    if ((tx < W - 8 && eta < DIVE_AT) || thief.t > 4) {
      thief.ph = "dive";
      thief.t = 0;
      thief.sx = thief.x;
      thief.sy = thief.y;
    }
  } else if (thief.ph === "dive") {
    const k = Math.min(1, thief.t / DIVE),
      e = k * k,
      ty = landY(thief.lane) - 12;
    thief.x = thief.sx + (tx - thief.sx) * e;
    thief.y = thief.sy + (ty - thief.sy) * e;
    if (k >= 1) {
      // the car in that lane, close by, keeps it off
      const guarded = player.lane === thief.lane && tx > player.x - playerCar().hw - 6 && tx < player.x + 120;
      if (guarded) scared("car");
      else snatch();
    }
  }
}

/** Where the gull is while it circles, for the first-time hint's arrow; null otherwise. */
export function gullThiefAt() {
  if (thief.ph !== "warn" || thief.x < 20 || thief.x > W - 20 || targetX() > W - 10) return null;
  return { x: thief.x, y: thief.y - 14 };
}

/** Debug: send the gull now. */
export function debugGullThief() {
  thief.ph = "off";
  thief.nextAt = 0;
  start(null);
}

// ---- drawing ----

export function drawGullThief() {
  if (thief.ph === "off") return;
  const p = painter(),
    x = Math.round(thief.x),
    y = Math.round(thief.y);
  if (thief.ph === "warn" || thief.ph === "dive") drawMarks();
  fx.options.x = x;
  fx.options.y = y;
  fx.options.flip =
    thief.ph === "warn" ? thief.x > clamp(targetX(), 24, W - 18) : thief.ph === "dive" ? true : thief.vx < 0;
  outlined(drawBird);
  if (thief.ph === "away" && thief.carry) {
    // the loot, hanging from its beak
    const bx = x + (thief.vx < 0 ? -9 : 9),
      by = y + 6;
    if (thief.kind === "cornetto") drawSpecialItem(p, CARRIED, bx, by + 3);
    else {
      p.circle(bx, by + 2, 3, COL.gold);
      fill(bx - 1, by + 1, 1, 1, COL.white);
    }
    if (thief.t < 1.2) p.text(tr("gt_haha"), x, y - 22, COL.white, { font: "mini", align: "center", outline: COL.ink });
  }
  if (thief.ph === "warn" && Math.floor(game.time * 5) % 2 === 0) {
    // a red "!" over its head
    fill(x - 1, y - 26, 3, 6, COL.ink);
    fill(x, y - 25, 1, 4, RED);
    fill(x - 1, y - 18, 3, 3, COL.ink);
    fill(x, y - 17, 1, 1, RED);
  }
}
function drawBird() {
  fx.draw(view.frame);
}
// red corner marks blinking round the target
function drawMarks() {
  if (Math.floor(game.time * 6) % 3 === 2) return;
  const [a, b] = targetSpan();
  if (a > W + 8 || b < -8) return;
  const gy = landY(thief.lane),
    x0 = Math.round(a - 9),
    x1 = Math.round(b + 9),
    y0 = gy - 16,
    y1 = gy + 6;
  corner(x0, y0, 1, 1);
  corner(x1, y0, -1, 1);
  corner(x0, y1, 1, -1);
  corner(x1, y1, -1, -1);
}
function corner(cx, cy, dx, dy) {
  fill(Math.min(cx, cx + dx * 4) - 1, cy - 1, 6, 3, RED_D);
  fill(cx - 1, Math.min(cy, cy + dy * 4) - 1, 3, 6, RED_D);
  fill(Math.min(cx, cx + dx * 3), cy, 4, 1, RED);
  fill(cx, Math.min(cy, cy + dy * 3), 1, 4, RED);
}
