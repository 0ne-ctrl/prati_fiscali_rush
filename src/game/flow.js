// The life of a run: reset, countdown and start, game over, and back to the home screen.
import { recordRun } from "../workshop/records.js";
import { KEYS, writeText } from "../core/storage.js";
import * as CONFETTI from "../../third_party/pixelfx/src/fx/ui/confetti.js";
import * as COUNT from "../../third_party/pixelfx/src/fx/ui/countdown.js";
import { openUmbrella } from "../powerups/car-powers.js";
import { resetHorn } from "../powerups/horn.js";
import { turboSound } from "../audio/ambience.js";
import { music } from "../audio/music.js";
import { sfx } from "../audio/sfx.js";
import { audio, initAudio } from "../audio/synth.js";
import { $, hide, focusOn } from "../core/dom.js";
import { W, view } from "../core/screen.js";
import { pick, rnd, randomSeed } from "../core/util.js";
import { PAL } from "../data/palettes.js";
import { save, storeSave } from "../data/save.js";
import { settings } from "../data/settings.js";
import { resetEncounters } from "../encounters/index.js";
import { spawnBird } from "../entities/birds.js";
import { difficulty } from "./difficulty.js";
import { coinsEarned, WIPE } from "./economy.js";
import { progress } from "./progress-setup.js";
import {
  addFx,
  game,
  player,
  run,
  shield,
  sky,
  spawn,
  story,
  taxi,
  turbo,
  tutorial,
  umbrella,
  world,
  zone,
} from "./state.js";
import { dropHint, resetRunHints } from "./hints.js";
import { showTutorialStep, startTutorial } from "./tutorial.js";
import { tr } from "../i18n/index.js";
import { resetNearMiss } from "./near-miss.js";
import { clearExtras, resetExtras, showExtrasOver } from "./extras.js";
import { dareCoinTerms } from "./dares.js";
import { settleBet } from "../progress/bet.js";
import { paxOver, paxReset } from "../passengers/passengers.js";
import { applyLang, showWallet } from "../ui/screens.js";
import { playerCar } from "../vehicles/vehicles.js";
import { rebuildScenery } from "../world/scenery.js";
import { refreshUnlocks } from "../progress/unlocks.js";
import { showCityNews } from "../ui/city-news.js";
import { refreshFestival } from "../world/festivals.js";
import { startZone, zoneIndexAt, zoneStart } from "../world/zones.js";
import { leaveStory, setUpStoryRun, storyRunOver } from "../story/story.js";

// when the game-over panel opened: its buttons ignore taps for a moment (a thumb still steering would hit one)
let overOpenedAt = -1e9;
export const overJustOpened = () => performance.now() - overOpenedAt < 400;

// game flow
// the road as it is before anything has happened on it, and the car back in the middle of the near lane
// (the obstacles go a little later in resetRun, as they always have: the order of a reset is part of its result)
function clearRoad() {
  world.birds = [];
  world.droppings = [];
  world.decals = [];
  world.items = [];
  world.popups = [];
  player.splats = [];
}
function centreCar() {
  player.x = player.tx = W / 2;
  player.ftx = null;
  player.lane = 0;
  player.lf = 0;
  player.hop = 0;
}
function goToStartZone() {
  // (a story chapter is driven in its own zone)
  zone.offset = zoneStart(story.chapter ? story.chapter.zone : startZone());
  zone.current = zoneIndexAt(0);
  rebuildScenery();
}

export function resetRun() {
  clearRoad();
  world.effects = [];
  // (at least one: a two-wheeler on romano vero starts with a single windscreen; a story chapter gives its own number)
  run.maxLives = story.chapter
    ? story.chapter.lives
    : Math.max(1, 3 + save.up.glass + playerCar().lives + difficulty().lives);
  sky.dayStart = pick([0, 0, 0.3, 0.52]);
  sky.raining = false;
  spawn.weatherAt = rnd(250, 650);
  run.rainWashT = 7;
  spawn.lightAt = rnd(300, 450);
  sky.phase = "";
  spawn.washAt = rnd(450, 700);
  run.shineT = 0;
  run.meters = 0;
  run.bonus = 0;
  run.lives = run.maxLives;
  run.invulnT = 0;
  run.dodged = 0;
  run.streak = 0;
  run.maritozzi = 0;
  run.splatFx = null;
  run.coins = 0;
  centreCar();
  resetNearMiss();
  world.obstacles = [];
  spawn.obstacleT = 5;
  spawn.birdT = 2.4;
  spawn.itemT = 9;
  spawn.flockAt = 400;
  run.street = "";
  spawn.coinT = 3.5;
  goToStartZone();
  run.wiperT = WIPE[save.up.wipers];
  umbrella.hits = 0;
  umbrella.fx = null;
  shield.t = 0;
  shield.fx = null;
  spawn.shieldAt = rnd(350, 600);
  resetHorn();
  turbo.t = 0;
  turbo.metres = 0;
  turbo.gain = 0;
  spawn.turboAt = rnd(550, 850);
  paxReset();
  resetEncounters();
  resetExtras();
  resetRunHints();
  umbrella.unpaid = false;
  progress.runStart();
  setUpStoryRun(); // (a story chapter's own morning, weather and music: story/story.js)
}
export function startRun() {
  if (!tutorial.seen && tutorial.step < 0) {
    startTutorial();
    return;
  }
  startCountdown();
}
/** The 3-2-1, then the run (a story chapter starts here too, without the guided first drive: story/story.js). */
export function startCountdown() {
  tutorial.step = -1;
  showTutorialStep();
  initAudio();
  // The 3-2-1 keeps time with the home loop when it is playing: it starts on the loop's next beat and lasts six
  // beats, a beep every two, and the run's tune comes in on the downbeat with "GO!" (audio/music.js, countIn).
  // Without the loop it starts at once, at the same tempo.
  const lead = music.countIn();
  // (a story chapter's theme fades out under the 3-2-1, which counts on its own: the theme has a tempo of its own)
  if (lead < 0) music.stop(story.chapter ? 0.6 : 0.05);
  const wait = Math.max(0, lead);
  resetRun();
  // an umbrella from the shop opens for this run. It is taken from the stock when the countdown ends (payForUmbrella),
  // so leaving during the 3-2-1 does not waste it; the guided first drive (tutorial.js) never opens one.
  if (save.umb > 0) {
    openUmbrella();
    umbrella.unpaid = true;
  }
  hide("title", "over", "shop");
  game.screen = "count";
  run.countdownT = wait + COUNT_BEATS * BEAT;
  countdown.next = 0;
  countdown.fx = false;
  countdown.alone = lead < 0;
}
// the countdown's 3-2-1 lasts six beats of the home loop's tempo, the same as the run's starting tempo
const COUNT_BEATS = 6,
  BEAT = 60 / 144;
// The countdown's cues: the numbers from beat 0, a beep on beats 0, 2 and 4, "GO!" (a high beep and the horn) on beat
// 6, when the run begins. They run on game time, as the countdown does (update.js calls countdownCues every step), so
// a pause during the 3-2-1 holds them back with it and they come after Resume. The sounds are set off a moment early
// (LOOK seconds, a slow frame or two) and scheduled on the audio clock: on the count-in's own beats when the music is
// leading in (music.downbeatAt), otherwise at the moment game time reaches them.
// next: the next sound (0-3, 4 = all done); fx: the numbers are on; alone: no home loop to keep time with (the run's
// tune starts on "GO!")
const countdown = { next: 4, fx: true, alone: false };
const CUE_BEATS = [0, 2, 4, COUNT_BEATS],
  LOOK = 0.1;
/** One step of the 3-2-1 (update.js), with `left` the run.countdownT after the step. */
export function countdownCues(left) {
  if (!countdown.fx && left <= COUNT_BEATS * BEAT) {
    countdown.fx = true;
    countdownFx();
  }
  while (countdown.next < CUE_BEATS.length) {
    const beat = CUE_BEATS[countdown.next],
      at = (COUNT_BEATS - beat) * BEAT; // the countdownT at which the cue falls
    if (left - at >= LOOK) return;
    countdown.next++;
    let when = Math.max(0, left - at);
    const down = music.downbeatAt;
    if (audio.ctx && down >= 0)
      when = Math.min(0.35, Math.max(0, down - (COUNT_BEATS - beat) * BEAT - audio.ctx.currentTime));
    if (beat < COUNT_BEATS) sfx.beep(false, when);
    else {
      sfx.beep(true, when);
      sfx.horn(when);
      if (countdown.alone) music.start();
    }
  }
}
// pixelfx's countdown shows a number every 0.62 s and GO! after three; it is slowed to land on the beats
function countdownFx() {
  const fx = addFx(COUNT, { x: W / 2, y: Math.round(view.H * 0.4), palette: PAL.countBlue, word: tr("gogo"), seed: 5 });
  const go = 3 * 0.62,
    speed = go / (COUNT_BEATS * BEAT),
    update = fx.update.bind(fx);
  let t = 0;
  fx.update = (dt) => {
    // slowed down to GO!, then at its own pace (GO! bursts and clears as before)
    let step = t < go ? dt * speed : dt;
    if (t < go && t + step > go) step = go - t + (t + step - go) / speed;
    t += step;
    update(step);
  };
}
/** The countdown is over and the run is on: the umbrella opened for it leaves the stock. */
export function payForUmbrella() {
  if (!umbrella.unpaid) return;
  umbrella.unpaid = false;
  save.umb = Math.max(0, save.umb - 1);
  storeSave();
}
// back to the home screen from game over (to change the start zone or the difficulty, or open the options)
export function goToTitle() {
  game.screen = "title";
  leaveStory();
  tutorial.step = -1;
  showTutorialStep();
  clearRoad();
  world.obstacles = [];
  clearExtras();
  run.meters = 0;
  turbo.t = 0;
  shield.t = 0;
  shield.fx = null;
  // (an umbrella with charges left at game over would otherwise keep its bubble around the car on the home screen)
  umbrella.hits = 0;
  umbrella.fx = null;
  umbrella.unpaid = false;
  centreCar();
  goToStartZone();
  for (let i = 0; i < 3; i++) spawnBird(false);
  hide("over", "shop", "opts");
  $("title").hidden = false;
  applyLang();
  focusOn("go");
}
// "Menu" on the pause screen: the run ends where it is (coins, records, missions and stats count as at a
// normal game over, without the fanfare) and the home screen comes back
export function quitToMenu() {
  // (left during the 3-2-1, the run never began: nothing to count, record or pay)
  if (game.screen === "count") music.stop(0.05);
  else if (tutorial.step >= 0) {
    // (the guided first drive is not a run: no coins, no record, no stats)
    dropHint();
    music.stop(0.05);
    turboSound(false);
    run.coins = 0;
    run.bonus = 0;
  } else gameOver({ quiet: true });
  goToTitle();
}
/** The run stops (lost, left, or a story chapter's goal reached): the power-ups end and the passenger gets out. */
export function endPowers() {
  shield.t = 0;
  shield.fx = null;
  turbo.t = 0;
  turboSound(false);
  paxOver();
}
/** The coins a run has earned, paid into the wallet; `bonuses` are extra terms (the dares'). */
export function payRun(bonuses = []) {
  const earned = coinsEarned({
    coins: run.coins,
    meters: run.meters,
    piggyLevel: save.up.piggy,
    vehicleBonus: playerCar().coins,
    difficultyBonus: difficulty().coins,
    bonuses,
  });
  save.coins += earned;
  storeSave();
  return earned;
}
export function gameOver({ quiet = false } = {}) {
  dropHint();
  overOpenedAt = performance.now();
  game.screen = "over";
  if (!music.busy) music.stop(0.2); // (the knock-out phrase plays to its end)
  endPowers();
  if (story.chapter) return storyRunOver(quiet); // (a story chapter has its own end, story/story.js)
  const score = Math.floor(run.meters) + run.bonus,
    isBest = score > game.best;
  if (isBest) {
    game.best = score;
    writeText(KEYS.best, game.best);
  }
  $("o-score").textContent = score;
  $("o-m").textContent = Math.floor(run.meters) + " m";
  $("o-d").textContent = run.dodged;
  $("o-c").textContent = run.maritozzi;
  const earned = payRun(dareCoinTerms()); // (with the dares' bonus, game/dares.js)
  settleBet(); // the cousin's bet (progress/bet.js): paid into the wallet before it is shown
  progress.runEnd({ score, earned });
  // the city's ladder (progress/unlocks.js): what this run has opened, on the screen now and at the next start
  // (not on a run left from the pause menu: the ladder climbs at a real game over, where its card can be read)
  const fresh = quiet ? [] : refreshUnlocks();
  if (fresh.includes("festivals")) refreshFestival();
  showCityNews(fresh);
  $("o-coins").textContent = "+" + earned;
  showExtrasOver();
  $("o-wallet").textContent = save.coins;
  showWallet();
  game.newBest = isBest;
  $("o-best").textContent = isBest ? tr("newBest") : tr("best") + game.best;
  recordRun({
    s: score,
    m: Math.floor(run.meters),
    d: run.dodged,
    best: isBest,
    df: settings.difficulty,
    px: taxi.delivered,
  });
  $("over").hidden = false;
  focusOn("again");
  if (quiet) return;
  // a new best: the record fanfare, in time after the knock-out phrase (or the old sound effect, music off)
  if (isBest && !music.stinger("record")) sfx.fanfare();
  if (isBest) addFx(CONFETTI, { x: W / 2, y: Math.round(view.H * 0.62), palette: PAL.roma, seed: randomSeed() });
}
