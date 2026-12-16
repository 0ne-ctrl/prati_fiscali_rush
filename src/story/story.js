// The story mode, "Er Cielo de Roma": a chapter is an opening scene, a run with a goal, and a closing scene (the
// chapters are data, story/chapters.js). This module plays them; the screens around them are story/screen.js, the
// dialogue box story/dialogue.js, the pictures story/draw.js.
//
// A chapter's run is an ordinary run (game/flow.js) with a few things of its own, set up in setUpStoryRun: the
// chapter's zone, time of day, weather, windscreens and music; no dares and no bet. On the way it lays the goal's
// maritozzi and plays its beats (lines, the pigeons on the roofs, a billboard, a nasone that saves the game). When
// the goal is reached the car brakes and the closing scene plays; when the windscreens run out the game over is the
// chapter's (storyRunOver, called by flow.js gameOver). Coins picked up are paid as after any run, and the first win
// of a chapter pays its reward. Nothing counts for the records.
//
// Where it is wired in: flow.js (resetRun, gameOver, goToTitle), update.js (updateStory), render/frame.js and
// render/hud.js (the pictures), game/dares.js and game/extras.js (no dares, no bet), audio/menu-music.js (the
// chapter's theme around the run), the debug menu (storyDebugGrid).
import * as CONFETTI from "../../third_party/pixelfx/src/fx/ui/confetti.js";
import { syncMenuMusic } from "../audio/menu-music.js";
import { music } from "../audio/music.js";
import { sfx } from "../audio/sfx.js";
import { sfxExtras } from "../audio/sfx-extras.js";
import { initAudio } from "../audio/synth.js";
import { STORY_TUNES } from "../audio/tunes.js";
import { hide } from "../core/dom.js";
import { W, view } from "../core/screen.js";
import { randomLane, rnd } from "../core/util.js";
import { COL, PAL } from "../data/palettes.js";
import { save, storeSave } from "../data/save.js";
import { closeDebugMenu } from "../debug/debug-menu.js";
import { placeItem } from "../entities/pickups.js";
import { endPowers, goToTitle, payRun, resetRun, startCountdown } from "../game/flow.js";
import { dropHint } from "../game/hints.js";
import { setPause } from "../game/loop.js";
import { addFx, game, run, sky, spawn, story, world } from "../game/state.js";
import { format, tr } from "../i18n/index.js";
import { showWallet } from "../ui/screens.js";
import { nasone } from "../world/nasone.js";
import { CHAPTERS, chapterNumber } from "./chapters.js";
import { closeDialogue, playDialogue, updateDialogue } from "./dialogue.js";
import { storeStory, storySave } from "./save.js";
import { showStoryEnd } from "./screen.js";

const FOUNTAIN_RETRY = 250; // metres later the save point comes back if it was driven past without drinking

// ---- a chapter from start to end ----

/**
 * Plays chapter `ch`: its opening scene, then the 3-2-1 into its run. A try after a lost run goes straight to the
 * 3-2-1 (`scene` false) and keeps what the nasone saved (`retry`).
 */
export function startChapter(ch, { scene = true, retry = false } = {}) {
  initAudio();
  closeDialogue();
  if (!retry) story.saved = 0;
  story.chapter = ch;
  story.theme = ch.theme;
  hide("title", "over", "story", "stend", "shop", "opts");
  if (!scene) return startCountdown();
  resetRun(); // (the road as it will be: the chapter's zone and time of day, the car parked in the near lane)
  game.screen = "scene";
  game.speed = 0;
  story.phase = "intro";
  const n = chapterNumber(ch);
  world.popups.push(
    { x: W / 2, y: 74, s: format("st_ch", { n }).toUpperCase(), t: 2.2, c: COL.gold, big: 1 },
    { x: W / 2, y: 92, s: tr("st_" + ch.id + "_t").toUpperCase(), t: 2.2, c: COL.cream },
  );
  // (who has won it before is greeted as such)
  const lines = storySave.won[ch.id] && ch.again ? [...ch.again, ...ch.intro] : ch.intro;
  wait(1.6, () => playDialogue(lines, { onEnd: startCountdown, onAct: (act) => ACTS[act]() }));
}

/** What a choice can do (story/chapters.js `act`). */
const ACTS = {
  // pay Tarcisio his two euros: two coins, if there are any
  payTwo() {
    save.coins = Math.max(0, save.coins - 2);
    storeSave();
    showWallet();
    sfx.coin();
  },
};

/** Every new run (flow.js resetRun): a chapter's own road and music, or the usual ones. */
export function setUpStoryRun() {
  const ch = story.chapter;
  music.runTune = ch ? STORY_TUNES[ch.theme] : null;
  if (!ch) return;
  sky.dayStart = ch.dayStart;
  if (!ch.rain) spawn.weatherAt = Infinity;
  story.phase = "run";
  story.waitT = 0;
  story.got = story.base = story.saved;
  story.treatAt = 60; // the first maritozzo comes early, so the goal is clear at once
  story.beat = 0;
  story.fountain = story.fountainDue = null;
  story.sign = null;
}

/** One step of the game (update.js). */
export function updateStory(dt) {
  if (!story.chapter) return;
  updateDialogue(dt);
  if (story.waitT > 0 && (story.waitT -= dt) <= 0) runWaiting();
  if (story.phase !== "run" || game.screen !== "play") return;
  const ch = story.chapter;
  if (run.meters >= story.treatAt) {
    placeItem("cornetto", { lane: randomLane() }); // (the maritozzo's id, powerups/coffee-break.js)
    story.treatAt = run.meters + rnd(...ch.treatEvery);
  }
  const beat = ch.beats[story.beat];
  if (beat && run.meters >= beat.at) {
    story.beat++;
    playBeat(beat);
  }
  watchFountain();
  // (from what this run started with: what the fountain saves on the way is for the next try)
  const got = story.base + run.maritozzi;
  if (got !== story.got) {
    story.got = got;
    if (got >= ch.goal.treats) winChapter();
    else world.popups.push({ x: W / 2, y: 112, s: got + "/" + ch.goal.treats, t: 1.2, c: COL.gold });
  }
}

function playBeat(beat) {
  if (beat.coo) sfxExtras.coo();
  if (beat.say) playDialogue(beat.say, { live: true });
  if (beat.sign) story.sign = { wx: game.scroll + W + 80, keys: beat.sign };
  if (beat.fountain) story.fountainDue = { at: run.meters, lines: beat.fountain };
}
// The save point: drinking at its nasone (in the near lane, world/nasone.js) keeps the maritozzi delivered so far.
// It comes once the road has no other nasone on it, and comes back a little further on if it is driven past.
function watchFountain() {
  const due = story.fountainDue;
  if (due && run.meters >= due.at && !nasone.cur) {
    story.fountainDue = null;
    story.fountain = nasone.cur = { wx: game.scroll + W + 16, used: false, lines: due.lines };
  }
  const f = story.fountain;
  if (!f) return;
  if (f.used) {
    story.fountain = null;
    story.saved = story.got;
    world.popups.push({ x: W / 2, y: 84, s: tr("st_saved"), t: 2, c: COL.glassL, big: 1 });
    playDialogue(f.lines, { live: true });
  } else if (nasone.cur !== f) {
    story.fountain = null;
    story.fountainDue = { at: run.meters + FOUNTAIN_RETRY, lines: f.lines };
  }
}

function winChapter() {
  const ch = story.chapter,
    first = !storySave.won[ch.id];
  dropHint();
  endPowers();
  game.screen = "scene";
  story.phase = "won";
  closeDialogue();
  syncMenuMusic(); // (the run's tune goes on in its light version, under the closing scene)
  world.popups.push({ x: W / 2, y: 74, s: tr("st_delivered"), t: 2.4, c: COL.gold, big: 1 });
  addFx(CONFETTI, { x: W / 2, y: Math.round(view.H * 0.45), palette: PAL.roma, seed: 11 });
  sfx.fanfare();
  // paid now, so leaving during the closing scene loses nothing
  const earned = payRun(),
    reward = first ? ch.reward : 0;
  save.coins += reward;
  storeSave();
  storySave.won[ch.id] = 1;
  storeStory();
  story.result = { won: true, earned, reward };
  wait(2, () => {
    story.phase = "outro";
    playDialogue(ch.outro, {
      onEnd: () => {
        story.phase = "end";
        showStoryEnd(story.result);
      },
    });
  });
}

/** A chapter's run is over without its goal (flow.js gameOver; `quiet`: left from the pause menu). */
export function storyRunOver(quiet) {
  const earned = payRun(),
    id = story.chapter.id;
  closeDialogue();
  if (quiet) return;
  story.phase = "lost";
  storySave.lost[id] = (storySave.lost[id] || 0) + 1;
  storeStory();
  showStoryEnd({ won: false, earned, losses: storySave.lost[id] });
}

/** Out of the story mode, back to the home screen (flow.js goToTitle). */
export function leaveStory() {
  story.chapter = null;
  story.phase = "";
  story.theme = null;
  story.waitT = 0;
  story.sign = story.fountain = null;
  music.runTune = null;
  closeDialogue();
}

// something to do after a few seconds of game time (the scenes' pauses)
let after = null;
function wait(s, fn) {
  story.waitT = s;
  after = fn;
}
function runWaiting() {
  const fn = after;
  after = null;
  if (fn) fn();
}

// ---- debug menu (debug/debug-menu.js) ----

/** The debug menu's buttons for the story: chapter 1 with or without its scenes, win at once, forget it all. */
export function storyDebugGrid(grid) {
  const first = CHAPTERS[0];
  const go = (scene) => () => {
    closeDebugMenu();
    if (game.paused) setPause(false);
    music.stop(0.05);
    goToTitle(); // (whatever was going on ends, unpaid: it is the debug menu)
    startChapter(first, { scene });
  };
  grid(
    tr("st_dbgCh"),
    [
      [tr("st_dbgIntro"), go(true)],
      [tr("st_dbgRun"), go(false)],
      [
        tr("st_dbgWin"),
        () => {
          if (story.phase !== "run") return;
          closeDebugMenu();
          if (game.paused) setPause(false);
          story.base = story.chapter.goal.treats;
        },
      ],
      [
        tr("st_dbgReset"),
        () => {
          storySave.won = {};
          storySave.lost = {};
          storeStory();
          sfx.click();
        },
      ],
    ],
    tr("st_dbgHint"),
    2,
  );
}
