// The life of a run: reset, countdown and start, game over, and back to the home screen.
import { recordRun } from "../workshop/records.js";
import { KEYS, writeText } from "../core/storage.js";
import * as CONFETTI from "../../third_party/pixelfx/src/fx/ui/confetti.js";
import * as COUNT from "../../third_party/pixelfx/src/fx/ui/countdown.js";
import { bubbleFx } from "../powerups/car-powers.js";
import { resetHorn } from "../powerups/horn.js";
import { turboSound } from "../audio/ambience.js";
import { music } from "../audio/music.js";
import { sfx } from "../audio/sfx.js";
import { initAudio } from "../audio/synth.js";
import { $ } from "../core/dom.js";
import { W, view } from "../core/screen.js";
import { pick, random, rnd } from "../core/util.js";
import { PAL } from "../data/palettes.js";
import { save, storeSave } from "../data/save.js";
import { settings } from "../data/settings.js";
import { resetEncounters } from "../encounters/index.js";
import { spawnBird } from "../entities/birds.js";
import { difficulty } from "./difficulty.js";
import { coinsEarned, WIPE } from "./economy.js";
import { progress } from "./progress-setup.js";
import { addFx, game, player, run, shield, sky, spawn, taxi, turbo, tutorial, umbrella, world, zone } from "./state.js";
import { dropHint } from "./hints.js";
import { showTutorialStep, startTutorial } from "./tutorial.js";
import { tr } from "../i18n/index.js";
import { resetNearMiss } from "./near-miss.js";
import { resetExtrasA, settleBet } from "./extras-a.js";
import { extrasCoinTermsB, resetExtrasB, showExtrasOverB } from "./extras-b.js";
import { paxOver, paxReset } from "../passengers/passengers.js";
import { applyLang, showWallet } from "../ui/screens.js";
import { playerCar } from "../vehicles/vehicles.js";
import { rebuildScenery } from "../world/scenery.js";
import { startZone, zoneIndexAt, zoneStart } from "../world/zones.js";

// when the game-over panel opened: its buttons ignore taps for a moment (a thumb still steering would hit one)
let overOpenedAt = -1e9;
export const overJustOpened = () => performance.now() - overOpenedAt < 400;

// game flow
export function resetRun() {
  world.birds = [];
  world.droppings = [];
  world.decals = [];
  world.items = [];
  world.effects = [];
  world.popups = [];
  // (at least one: a two-wheeler on romano vero starts with a single windscreen)
  run.maxLives = Math.max(1, 3 + save.up.glass + playerCar().lives + difficulty().lives);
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
  player.splats = [];
  player.x = player.tx = W / 2;
  player.ftx = null;
  player.lane = 0;
  player.lf = 0;
  player.hop = 0;
  resetNearMiss();
  world.obstacles = [];
  spawn.obstacleT = 5;
  spawn.birdT = 2.4;
  spawn.itemT = 9;
  spawn.flockAt = 400;
  run.street = "";
  spawn.coinT = 3.5;
  zone.offset = zoneStart(startZone());
  zone.current = zoneIndexAt(0);
  rebuildScenery();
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
  resetExtrasA();
  resetExtrasB();
  umbrella.unpaid = false;
  progress.runStart();
}
export function startRun() {
  if (!tutorial.seen && tutorial.step < 0) {
    startTutorial();
    return;
  }
  tutorial.step = -1;
  showTutorialStep();
  initAudio();
  music.stop(0.05);
  resetRun();
  // an umbrella from the shop opens for this run. It is taken from the stock when the countdown ends (payForUmbrella),
  // so leaving during the 3-2-1 does not waste it; the guided first drive (tutorial.js) never opens one.
  if (save.umb > 0) {
    umbrella.hits = 3;
    umbrella.fx = bubbleFx({ palette: PAL.bubble, seed: 4 });
    umbrella.unpaid = true;
  }
  $("title").hidden = true;
  $("over").hidden = true;
  $("shop").hidden = true;
  game.screen = "count";
  run.countdownT = 2.25;
  addFx(COUNT, { x: W / 2, y: Math.round(view.H * 0.4), palette: PAL.countBlue, word: tr("gogo"), seed: 5 });
  // the beeps and the horn follow the countdown's own clock (cueCountdown, called from the rules), so a pause stops them
  sfx.beep(false);
}
// seconds left on run.countdownT (2.25 at the start) when the 2nd and 3rd beeps and the "VAI" horn sound
const BEEP_AT = [1.52, 0.79],
  GO_AT = 0.05;
const crossed = (prev, now, at) => prev > at && now <= at;
/** Called with the countdown's value before and after a step of game time: the cues that fall in between sound. */
export function cueCountdown(prev, now) {
  for (const at of BEEP_AT) if (crossed(prev, now, at)) sfx.beep(false);
  if (crossed(prev, now, GO_AT)) {
    sfx.beep(true);
    sfx.horn();
    music.start();
  }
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
  tutorial.step = -1;
  showTutorialStep();
  world.birds = [];
  world.droppings = [];
  world.decals = [];
  world.items = [];
  world.obstacles = [];
  world.popups = [];
  player.splats = [];
  run.meters = 0;
  turbo.t = 0;
  shield.t = 0;
  shield.fx = null;
  // (an umbrella with charges left at game over would otherwise keep its bubble around the car on the home screen)
  umbrella.hits = 0;
  umbrella.fx = null;
  umbrella.unpaid = false;
  player.x = player.tx = W / 2;
  player.ftx = null;
  player.lane = 0;
  player.lf = 0;
  player.hop = 0;
  zone.offset = zoneStart(startZone());
  zone.current = zoneIndexAt(0);
  rebuildScenery();
  for (let i = 0; i < 3; i++) spawnBird(false);
  for (const id of ["over", "shop", "opts"]) $(id).hidden = true;
  $("title").hidden = false;
  applyLang();
  $("go").focus({ preventScroll: true });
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
export function gameOver({ quiet = false } = {}) {
  dropHint();
  overOpenedAt = performance.now();
  game.screen = "over";
  music.stop(0.2);
  shield.t = 0;
  shield.fx = null;
  turbo.t = 0;
  turboSound(false);
  paxOver();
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
  const earned = coinsEarned({
    coins: run.coins,
    meters: run.meters,
    piggyLevel: save.up.piggy,
    vehicleBonus: playerCar().coins,
    difficultyBonus: difficulty().coins,
    bonuses: extrasCoinTermsB(), // the dares (game/dares.js)
  });
  save.coins += earned;
  storeSave();
  settleBet(); // the cousin's bet (progress/bet.js): paid into the wallet before it is shown
  progress.runEnd({ score, earned });
  $("o-coins").textContent = "+" + earned;
  showExtrasOverB();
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
  $("again").focus({ preventScroll: true });
  if (quiet) return;
  if (isBest) sfx.fanfare();
  if (isBest) addFx(CONFETTI, { x: W / 2, y: Math.round(view.H * 0.62), palette: PAL.roma, seed: (random() * 99) | 0 });
}
