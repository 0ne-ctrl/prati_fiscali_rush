// "Er Vigile", the traffic warden on duty. At some traffic lights a vigile stands on the far pavement just past the
// stop line, under a "no horn" sign, from the moment the light comes into view. Running his red light on purpose
// (encounters/red-run.js) is his big fine. While he can see you (from when he is on screen until you have driven
// past him) honking the horn is a small one, and driving past him in turbo a middling one. The fine ("multa")
// comes out of the coins of this run, never below zero. With a passenger on board you get away with it: "È
// un'emergenza!", and he waves you through. One fine per vigile, except that running his red is always fined.
//
// (The red is the temptation: the car waits at it under the birds, and running it or honking them away are the
// ways out. The horn's fine is the lighter one, since the horn is a power you charge up, and is what new players
// reach for: a nudge, not a punishment. Running the red is a choice you make in front of him, so it costs most.)
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { sfxExtras } from "../audio/sfx-extras.js";
import { W, fill, painter } from "../core/screen.js";
import { clamp, random } from "../core/util.js";
import { COL } from "../data/palettes.js";
import { buzz } from "../device/device.js";
import { Y } from "../game/layout.js";
import { progress } from "../game/progress-setup.js";
import { game, player, run, taxi, turbo, tutorial, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { announce } from "../game/alerts.js";
import { outlined } from "../render/outline.js";
import { SKIN } from "../render/props.js";
import { unlocked } from "../progress/unlocks.js";

/** Coins each fine costs (at most what the run has collected): running his red, turbo past him, the horn. */
export const FINES = { red: 30, speed: 20, horn: 10 };
const WHY = { red: "vg_whyRed", speed: "vg_whySpeed", horn: "vg_whyHorn" };
/** Chance that a traffic light has a vigile, once the run is past VIGILE_FROM metres. */
const VIGILE_CHANCE = 0.4;
const VIGILE_FROM = 450;
// where he stands, in pixels past the traffic light's stop line
const OFFSET = 30;

/**
 * cur: the vigile on duty, or null: { x (screen), done (has fined or let you go), pose ("idle" | "fine" | "wave"),
 * poseT (seconds left of that pose), shown (his "ER VIGILE!" has popped up) }
 */
export const vigile = { cur: null };

export function resetVigile() {
  vigile.cur = null;
}

/** Whether he is watching: on screen and not yet driven past. */
export const vigileWatching = () => {
  const v = vigile.cur;
  return !!v && !v.done && v.x < W - 4 && v.x > player.x - 6;
};
/** For the guide's arrow: where he is while he is on screen, else null. */
export const vigileOnScreen = () => {
  const v = vigile.cur;
  return v && !v.done && v.x < W - 14 && v.x > player.x + 20 ? { x: v.x, y: Y.road - 26 } : null;
};

export function updateVigile(dt, playing) {
  if (playing && tutorial.step < 0) {
    // a new traffic light: is a vigile on duty at this one?
    for (const o of world.obstacles) {
      if (o.k !== "light" || o.vg !== undefined) continue;
      // (once he has joined the game on the city's ladder, progress/unlocks.js)
      o.vg = !vigile.cur && unlocked("vigile") && run.meters > VIGILE_FROM && random() < VIGILE_CHANCE ? 1 : 0;
      if (o.vg) vigile.cur = { x: o.x + OFFSET, done: false, pose: "idle", poseT: 0, shown: false, light: o };
    }
  }
  const v = vigile.cur;
  if (!v) return;
  const before = v.x;
  v.x -= game.speed * dt; // he stands on the pavement: he goes by at the road's speed, like the traffic light
  if (v.poseT > 0 && (v.poseT -= dt) <= 0) v.pose = "idle";
  if (v.x < -30) {
    vigile.cur = null;
    return;
  }
  if (!playing || v.done) return;
  if (!v.shown && v.x < W - 10) {
    v.shown = true;
    // the event alert says he is there (game/alerts.js); with alerts off, a word next to him
    // (left of the horn button, which sits at the right edge at about this height)
    if (!announce("vigile", { live: vigileWatching }))
      world.popups.push({ x: clamp(v.x - 14, 40, W - 70), y: Y.road - 50, s: tr("vg_here"), t: 1.4, c: COL.cream });
  }
  // driven past him in turbo
  if (turbo.t > 0 && before >= player.x && v.x < player.x) caught("speed");
}

/** The horn has just sounded (powerups/horn.js, through game/extras.js). */
export function vigileHeardHorn() {
  if (vigileWatching() && game.screen === "play") caught("horn");
}

/** The red light `light` has just been run on purpose (encounters/red-run.js): his own, he fines it. */
export function vigileSawRed(light) {
  const v = vigile.cur;
  if (!v || v.light !== light || v.red || v.x < player.x - 6 || game.screen !== "play") return;
  v.red = true;
  caught("red");
}

function caught(why) {
  const v = vigile.cur;
  v.done = true;
  v.poseT = 1.6;
  const x = clamp(v.x, 50, W - 50);
  if (taxi.pax.st === "ride") {
    // a passenger on board: an emergency, of course
    v.pose = "wave";
    world.popups.push(
      { x: W / 2, y: 80, s: tr("vg_emerg"), t: 1.8, c: hex("#a8ffb0"), big: 1 },
      { x: W / 2, y: 98, s: tr("vg_emergSub"), t: 1.8, c: COL.cream },
    );
    sfxExtras.vigile();
    sfxExtras.emergency();
    progress.ev("emerg");
    return;
  }
  v.pose = "fine";
  const n = Math.min(FINES[why], Math.max(0, run.coins));
  run.coins -= n;
  world.popups.push(
    { x: W / 2, y: 80, s: tr("vg_fine"), t: 1.8, c: hex("#ff5a4a"), big: 1 },
    { x: W / 2, y: 98, s: tr(WHY[why]), t: 1.8, c: COL.cream },
    { x, y: Y.road - 40, s: n ? "-" + n : tr("vg_broke"), t: 1.6, c: n ? hex("#ff8a6a") : COL.cream },
  );
  sfxExtras.vigile();
  sfxExtras.fine();
  buzz("crash");
  game.shake = Math.max(game.shake, 2);
  progress.ev("fine");
}

// ---- drawing ----

const NAVY = hex("#1e2a4a"),
  NAVY_L = hex("#2e3e66"),
  RED = hex("#d8282a"),
  WHISTLE = hex("#f0c030"),
  TICKET_LINE = hex("#8a8a94");

/** He and his sign, on the far pavement (drawn after the props, render/frame.js). */
export function drawVigile() {
  const v = vigile.cur;
  if (!v || v.x < -24 || v.x > W + 24) return;
  const p = painter(),
    x = Math.round(v.x),
    by = Y.road;
  outlined(() => {
    noHornSign(p, x + 10, by);
    warden(x, by, v.pose);
  });
}

// the round "no horn" sign (divieto di segnalazioni acustiche) on its pole
function noHornSign(p, sx, by) {
  fill(sx, by - 33, 1, 33, COL.pole);
  const cy = by - 38;
  p.circle(sx + 0.5, cy + 0.5, 5.5, RED);
  p.circle(sx + 0.5, cy + 0.5, 4, COL.white);
  // a little horn: mouthpiece and flaring bell
  fill(sx - 3, cy, 2, 1, COL.ink);
  fill(sx - 1, cy - 1, 1, 3, COL.ink);
  fill(sx, cy - 2, 2, 5, COL.ink);
  for (let i = -3; i <= 3; i++) fill(sx + i, cy + i, 1, 1, RED);
}

// the vigile, side-on facing the traffic: white helmet, white belt and gloves, the "paletta" (signalling disc)
function warden(x, by, pose) {
  const blink = Math.floor(game.time * 1.6) % 2;
  fill(x - 2, by - 7, 2, 6, NAVY);
  fill(x + 1, by - 7, 2, 6, NAVY);
  fill(x - 2, by - 1, 2, 1, COL.ink);
  fill(x + 1, by - 1, 2, 1, COL.ink);
  fill(x - 3, by - 14, 7, 7, NAVY);
  fill(x + 2, by - 14, 2, 7, NAVY_L);
  fill(x - 3, by - 9, 7, 1, COL.white);
  for (let i = 0; i < 6; i++) fill(x - 2 + i, by - 14 + i, 1, 1, COL.white);
  fill(x - 1, by - 18, 4, 4, SKIN[0]);
  fill(x - 1, by - 17, 1, 1, COL.ink);
  fill(x - 2, by - 21, 6, 2, COL.white);
  fill(x - 1, by - 22, 4, 1, COL.white);
  fill(x - 3, by - 19, 7, 1, COL.white);
  if (pose === "fine") {
    // whistle in his mouth, arm out pointing the paletta at you, the other hand writing the ticket
    fill(x - 2, by - 16, 1, 1, WHISTLE);
    fill(x - 8, by - 13, 5, 1, NAVY);
    fill(x - 9, by - 13, 1, 1, COL.white);
    paletta(x - 12, by - 16);
    fill(x + 4, by - 12, 3, 4, COL.white);
    fill(x + 4, by - 11, 3, 1, TICKET_LINE);
  } else if (pose === "wave") {
    // both arms up, waving you through
    const w = Math.floor(game.time * 6) % 2;
    fill(x - 4, by - 20 - w, 1, 6, NAVY);
    fill(x - 4, by - 21 - w, 1, 1, COL.white);
    fill(x + 4, by - 20 + w, 1, 6, NAVY);
    fill(x + 4, by - 21 + w, 1, 1, COL.white);
  } else if (blink) {
    // the paletta up...
    fill(x - 4, by - 18, 1, 5, NAVY);
    fill(x - 4, by - 19, 1, 1, COL.white);
    fill(x - 4, by - 22, 1, 3, COL.pole);
    paletta(x - 6, by - 27);
    fill(x + 4, by - 13, 1, 4, NAVY);
    fill(x + 4, by - 9, 1, 1, COL.white);
  } else {
    // ... and down by his side
    fill(x - 4, by - 13, 1, 4, NAVY);
    fill(x - 4, by - 9, 1, 1, COL.white);
    fill(x - 5, by - 9, 1, 3, COL.pole);
    paletta(x - 7, by - 7);
    fill(x + 4, by - 13, 1, 4, NAVY);
    fill(x + 4, by - 9, 1, 1, COL.white);
  }
}
// the signalling disc: red rim, white centre, 5 x 5, top-left corner at (x, y)
function paletta(x, y) {
  fill(x + 1, y, 3, 5, RED);
  fill(x, y + 1, 5, 3, RED);
  fill(x + 1, y + 2, 3, 1, COL.white);
  fill(x + 2, y + 1, 1, 3, COL.white);
}
