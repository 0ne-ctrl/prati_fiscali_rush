// "Er nasone", Rome's cast-iron drinking fountain with its curved spout, now and then on the near pavement. Drive
// past it close on its side (in the near lane) and its water rinses one dropping off the windscreen (or the
// helmet), like a sponge: one windscreen back. Cracks from crashes stay; only the car wash fixes everything.
// One rinse per fountain; with a clean windscreen it just splashes.
import * as POOF from "../../third_party/pixelfx/src/fx/spawn/poof.js";
import * as SPLASH from "../../third_party/pixelfx/src/fx/water/splash.js";
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { sfxExtras } from "../audio/sfx-extras.js";
import { W, fill, painter, view } from "../core/screen.js";
import { clamp, rnd, randomSeed } from "../core/util.js";
import { COL, PAL } from "../data/palettes.js";
import { buzz } from "../device/device.js";
import { Y, laneBase, playerLane } from "../game/layout.js";
import { progress } from "../game/progress-setup.js";
import { addFx, game, player, run, tutorial, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { outlined } from "../render/outline.js";
import { playerCar } from "../vehicles/vehicles.js";
import { unlocked } from "../progress/unlocks.js";

/** cur: the fountain coming up, or null: { wx (world x), used }; at: the distance at which the next one comes. */
export const nasone = { cur: null, at: 0 };

export function resetNasone() {
  nasone.cur = null;
  nasone.at = rnd(450, 800);
}

/** Its screen x, or null when there is none. */
export const nasoneX = () => (nasone.cur ? nasone.cur.wx - game.scroll : null);

export function updateNasone(dt, playing) {
  if (!playing || tutorial.step >= 0) return;
  if (!nasone.cur && run.meters >= nasone.at && unlocked("nasone")) {
    nasone.cur = { wx: game.scroll + W + 16, used: false };
    nasone.at = run.meters + rnd(900, 1500);
  }
  const x = nasoneX();
  if (x === null) return;
  if (x < -20) {
    nasone.cur = null;
    return;
  }
  if (nasone.cur.used || playerLane() !== 0 || Math.abs(x - player.x) > playerCar().hw - 4) return;
  nasone.cur.used = true;
  rinse();
}

function rinse() {
  addFx(SPLASH, {
    x: Math.round(player.x),
    y: Math.round(laneBase(0)),
    palette: PAL.bubble,
    stone: false,
    seed: randomSeed(999),
  });
  sfxExtras.nasone();
  // the last dropping on the glass (a crack does not wash off)
  let i = player.splats.length - 1;
  while (i >= 0 && player.splats[i].crack) i--;
  if (i < 0) {
    world.popups.push({
      x: player.x,
      y: Y.carTop - 34,
      s: tr(player.splats.length ? "ns_crack" : "ns_clean"),
      t: 1.2,
      c: COL.cream,
    });
    return;
  }
  player.splats.splice(i, 1);
  run.lives = Math.min(run.maxLives, run.lives + 1);
  addFx(POOF, { x: Math.round(player.x), y: Y.carTop + 6, palette: PAL.soap, seed: randomSeed() });
  world.popups.push({ x: clamp(player.x, 40, W - 40), y: Y.carTop - 34, s: tr("ns_rinse"), t: 1.3, c: COL.glassL });
  buzz("pick");
  progress.ev("nasone");
}

// ---- drawing ----

const IRON = hex("#3e5048"),
  IRON_L = hex("#5c7268"),
  IRON_D = hex("#2a3832"),
  WATER = hex("#a8dcf4"),
  WATER_L = hex("#e0f6ff"),
  GRATE = hex("#26262c");

/** On the near pavement, in front of the near lane (drawn after the kerb, render/frame.js). */
export function drawNasone() {
  const x0 = nasoneX();
  if (x0 === null || x0 < -12 || x0 > W + 12) return;
  const x = Math.round(x0),
    by = view.H - 4,
    p = painter();
  // the grate the water runs into
  fill(x - 9, by - 1, 6, 2, GRATE);
  for (let i = 0; i < 3; i++) fill(x - 8 + i * 2, by - 1, 1, 2, COL.walkL);
  outlined(() => {
    // the base, the column with its rounded top, and the spout curving out to the left
    fill(x - 3, by - 2, 7, 2, IRON_D);
    fill(x - 2, by - 12, 5, 10, IRON);
    fill(x + 1, by - 12, 1, 10, IRON_L);
    fill(x - 1, by - 13, 3, 1, IRON);
    fill(x - 2, by - 9, 5, 1, IRON_D);
    fill(x - 4, by - 9, 2, 1, IRON);
    fill(x - 5, by - 8, 1, 2, IRON);
  });
  // the never-ending stream of water, flickering as it falls
  const k = Math.floor(game.time * 12);
  for (let y = by - 6; y < by - 1; y++) fill(x - 5, y, 1, 1, (y + k) % 3 ? WATER : WATER_L);
  p.rect(x - 8, by - 2, 5, 1, WATER, 0.5);
}
