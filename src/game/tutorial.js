// The guided first drive: seven steps that teach steering, lanes, dodging, pickups, obstacles
// and traffic lights. Shown before the very first run and from the options; nothing can end the run while it lasts.
import { KEYS, writeText } from "../core/storage.js";
import * as BURST from "../../third_party/pixelfx/src/fx/pickups/collect-burst.js";
import { music } from "../audio/music.js";
import { sfx } from "../audio/sfx.js";
import { initAudio } from "../audio/synth.js";
import { $ } from "../core/dom.js";
import { W } from "../core/screen.js";
import { PAL } from "../data/palettes.js";
import { spawnBird } from "../entities/birds.js";
import { resetRun, startRun } from "./flow.js";
import { markTaughtByTutorial } from "./hints.js";
import { addFx, game, player, run, sky, tutorial, world } from "./state.js";
import { tr } from "../i18n/index.js";

const TUTORIAL_STEPS = 7;
export function showTutorialStep() {
  const box = $("tut");
  if (tutorial.step < 0) {
    box.hidden = true;
    return;
  }
  box.hidden = false;
  $("tut-n").textContent = Math.min(tutorial.step + 1, TUTORIAL_STEPS) + "/" + TUTORIAL_STEPS;
  $("tut-t").innerHTML = tutorial.step >= TUTORIAL_STEPS ? tr("tdone") : tr("t" + tutorial.step);
}
function goToTutorialStep(n) {
  tutorial.step = n;
  tutorial.t = 0;
  tutorial.acc = 0;
  tutorial.lastX = player.x;
  tutorial.mark = 0;
  showTutorialStep();
  if (n > 0) {
    sfx.pick();
    addFx(BURST, { x: W / 2, y: 120, palette: PAL.gold, seed: n });
  }
  if (n === 4) {
    const ln = player.lane,
      x0 = game.scroll + W + 20;
    for (let i = 0; i < 5; i++) world.items.push({ x: x0 + i * 16, k: "coin", ph: i, lane: ln });
    world.items.push({ x: x0 + 150, k: "sponge", ph: 0, lane: 1 - ln });
    tutorial.mark = run.coins;
  }
  if (n === 5) world.obstacles.push({ k: "hole", lane: player.lane, lf: player.lane, x: W + 40, hw: 9, hit: 0 });
}
export function startTutorial() {
  initAudio();
  music.stop(0.05);
  resetRun();
  sky.dayStart = 0;
  $("opts").hidden = true;
  $("title").hidden = true;
  $("over").hidden = true;
  $("shop").hidden = true;
  game.screen = "play";
  game.speed = 60;
  music.start();
  goToTutorialStep(0);
}
export function endTutorial() {
  // driven to the end (not skipped): coins, sponges, potholes and traffic need no first-time hint
  if (tutorial.step >= TUTORIAL_STEPS) markTaughtByTutorial();
  tutorial.step = -1;
  showTutorialStep();
  tutorial.seen = true;
  writeText(KEYS.tutorial, "1");
  startRun();
}
export function updateTutorial(dt) {
  tutorial.t += dt;
  if (tutorial.step === 0) {
    tutorial.acc += Math.abs(player.x - tutorial.lastX);
    tutorial.lastX = player.x;
    if (tutorial.acc > 70 && tutorial.t > 1) goToTutorialStep(1);
  } else if (tutorial.step === 1) {
    if (player.lane === 1 && tutorial.t > 0.6) goToTutorialStep(2);
  } else if (tutorial.step === 2) {
    if (player.lane === 0 && tutorial.t > 0.6) {
      goToTutorialStep(3);
      tutorial.mark = run.dodged;
    }
  } else if (tutorial.step === 3) {
    tutorial.acc -= dt;
    if (tutorial.acc <= 0 && world.birds.filter((b) => b.aim).length < 2) {
      spawnBird(false);
      const b = world.birds[world.birds.length - 1];
      b.aim = true;
      b.dropT = 0.8;
      tutorial.acc = 2.4;
    }
    if (run.dodged - tutorial.mark >= 3) goToTutorialStep(4);
  } else if (tutorial.step === 4) {
    if (!world.items.length) {
      if (run.coins > tutorial.mark || tutorial.t > 12) goToTutorialStep(5);
      else goToTutorialStep(4);
    }
  } else if (tutorial.step === 5) {
    if (!world.obstacles.length && tutorial.t > 1) goToTutorialStep(6);
  } else if (tutorial.step === 6) {
    if (tutorial.t > 6) {
      tutorial.step = TUTORIAL_STEPS;
      tutorial.t = 0;
      showTutorialStep();
      sfx.combo();
    }
  } else if (tutorial.step >= TUTORIAL_STEPS && tutorial.t > 2) endTutorial();
  if (run.lives < 1) run.lives = 1;
}
