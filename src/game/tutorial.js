// The guided first drive, the first half of the guide (the second half is the first-time hints, game/hints.js; both
// speak through the same card, ui/guide-card.js). Seven lessons teach steering, lanes, dodging, pickups and
// obstacles: each card says what to do, its arrow points at the thing, and the card moves on by itself once it is
// done. Whatever the drive does not cover, the hints explain the first time it comes up. Shown before the very
// first run and when the guide is started again from the options; nothing can end the run while it lasts.
import { KEYS, writeText } from "../core/storage.js";
import * as BURST from "../../third_party/pixelfx/src/fx/pickups/collect-burst.js";
import { music } from "../audio/music.js";
import { sfx } from "../audio/sfx.js";
import { initAudio } from "../audio/synth.js";
import { $ } from "../core/dom.js";
import { W } from "../core/screen.js";
import { LESSONS, LESSON_END } from "../data/hints.js";
import { PAL } from "../data/palettes.js";
import { spawnBird } from "../entities/birds.js";
import { tr } from "../i18n/index.js";
import {
  flashGuideCard,
  hideGuideCard,
  liveFoot,
  pointGuideArrow,
  setGuideFoot,
  showGuideCard,
} from "../ui/guide-card.js";
import { resetRun, startRun } from "./flow.js";
import { itemOnScreen, lessonText, markTaught, nowhere, obstacleOnScreen, onCar } from "./hints.js";
import { landY } from "./layout.js";
import { addFx, game, hint, player, run, sky, tutorial, world } from "./state.js";

const LAST = LESSONS.length; // the step of the closing card
const DODGES = 3; // birds to dodge in the "birds" lesson

/** The id of the card for the current step: a lesson, or the closing card. */
const stepId = () => (tutorial.step >= LAST ? LESSON_END : LESSONS[tutorial.step].id);

/** Where the arrow points during each lesson (in frame pixels; x null for no arrow). */
const TARGET = {
  drag: () => onCar(),
  lane: () => ({ x: player.x + 44, y: landY(1) - 2 }),
  back: () => ({ x: player.x + 44, y: landY(0) - 2 }),
  // the shadow of the first dropping on its way down, else the bird about to drop it
  birds: () => {
    const q = world.droppings.find((d) => d.gy > d.y);
    if (q) return { x: q.x, y: q.gy - 2 };
    const b = world.birds.find((d) => d.aim && !d.flee && d.x > 16 && d.x < W - 16);
    return b ? { x: b.x, y: b.y - 6 } : onCar();
  },
  coins: () => itemOnScreen((k) => k === "coin") || itemOnScreen((k) => k === "sponge") || nowhere(),
  road: () => obstacleOnScreen("hole") || nowhere(),
  // the windscreens (or helmets) in the HUD, top right
  glass: () => ({ x: W - 10 - (run.maxLives - 1) * 7, y: 8 }),
  done: () => nowhere(),
};
/** What the card must not cover, for the lessons whose arrow wanders between the sky and the road: the road. */
const CLEAR = { birds: () => onCar() };
/** The progress shown in the footer, for the lessons that count something. */
const progressText = () => (stepId() === "birds" ? Math.min(DODGES, run.dodged - tutorial.mark) + "/" + DODGES : "");
/** The footer: "Your turn" (and the count) while there is something to do; nothing on the cards that are just read. */
const READ_ONLY = new Set(["glass", LESSON_END]);
const footer = () => (READ_ONLY.has(stepId()) ? "" : liveFoot(progressText()));

/** Puts up (or, after a change of language, writes again) the card of the current step; hides it outside the drive. */
export function showTutorialStep({ quiet = false, slowDown = false } = {}) {
  if (tutorial.step < 0) {
    if (hint.live) hideGuideCard();
    return;
  }
  const id = stepId(),
    end = id === LESSON_END;
  showGuideCard({
    title: tr("l_" + id + "T"),
    body: tr(lessonText(id)),
    tag: end ? "" : tutorial.step + 1 + "/" + LAST,
    foot: footer(),
    button: tr("skip"),
    at: TARGET[id](),
    keepClear: CLEAR[id] ? CLEAR[id]() : TARGET[id](),
    live: true,
    slowDown,
    quiet,
    onButton: endTutorial,
  });
}
function goToTutorialStep(n) {
  // the lesson just done: what it taught needs no first-time hint
  if (n > tutorial.step && tutorial.step >= 0 && tutorial.step < LAST) markTaught(LESSONS[tutorial.step].teaches);
  const next = n > 0;
  tutorial.step = n;
  tutorial.t = 0;
  tutorial.acc = 0;
  tutorial.lastX = player.x;
  tutorial.mark = 0;
  if (n === 3) tutorial.mark = run.dodged;
  if (n === 4) {
    const ln = player.lane,
      x0 = game.scroll + W + 20;
    for (let i = 0; i < 5; i++) world.items.push({ x: x0 + i * 16, k: "coin", ph: i, lane: ln });
    world.items.push({ x: x0 + 150, k: "sponge", ph: 0, lane: 1 - ln });
    tutorial.mark = run.coins;
  }
  if (n === 5) world.obstacles.push({ k: "hole", lane: player.lane, lf: player.lane, x: W + 40, hw: 9, hit: 0 });
  // a step done: a burst and a chime (a fanfare for the last), and the next card comes up with a flash
  showTutorialStep({ quiet: next, slowDown: true });
  if (next) {
    if (n === LAST) sfx.combo();
    else sfx.pick();
    addFx(BURST, { x: W / 2, y: 120, palette: PAL.gold, seed: n });
    flashGuideCard();
  }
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
  tutorial.step = -1;
  goToTutorialStep(0);
}
/** The drive is over, driven to the end or skipped: the real run starts. */
export function endTutorial() {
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
    if (player.lane === 0 && tutorial.t > 0.6) goToTutorialStep(3);
  } else if (tutorial.step === 3) {
    tutorial.acc -= dt;
    if (tutorial.acc <= 0 && world.birds.filter((b) => b.aim).length < 2) {
      spawnBird(false);
      const b = world.birds[world.birds.length - 1];
      b.aim = true;
      b.dropT = 0.8;
      tutorial.acc = 2.4;
    }
    if (run.dodged - tutorial.mark >= DODGES) goToTutorialStep(4);
  } else if (tutorial.step === 4) {
    if (!world.items.length) {
      if (run.coins > tutorial.mark || tutorial.t > 12) goToTutorialStep(5);
      else goToTutorialStep(4);
    }
  } else if (tutorial.step === 5) {
    if (!world.obstacles.length && tutorial.t > 1) goToTutorialStep(6);
  } else if (tutorial.step === 6) {
    if (tutorial.t > 6) goToTutorialStep(LAST);
  } else if (tutorial.step >= LAST && tutorial.t > 2) endTutorial();
  if (run.lives < 1) run.lives = 1;
  // the arrow follows its thing, the footer the count
  if (tutorial.step >= 0) {
    pointGuideArrow(TARGET[stepId()]());
    setGuideFoot(footer());
  }
}
