// "La scommessa col cugino" (the cousin's bet): before a run, from the home screen, the player can bet some coins
// with their cousin on a goal for that run: reach the zone after next, drive 1 km in a row without damage, or
// pull off BET_NEAR close calls. Won, the cousin pays double (the stake back and as much again); lost, he keeps
// the stake. He teases you when you bet and praises or mocks you at the end, in romanesco (a cheeky cousin in English).
//
// Fair play: the stake is taken when the countdown ends and the run really begins (leaving during the 3-2-1 costs
// nothing, like the umbrella); from then on leaving the run, closing the page or crashing loses it. The guided
// first drive never takes a bet (the sheet offers it only once it has been driven, and the bet waits for a real
// countdown). The stake is capped (BET_STAKES) and never more than the wallet. The bet is for one run only, and is
// settled on the game-over screen (game/flow.js calls settleBet). It is placed on the home screen's "Before you
// start" sheet (ui/prep-sheet.js), once it has joined the game on the city's ladder (progress/unlocks.js).
import { sfxA } from "../audio/sfx-a.js";
import { sfx } from "../audio/sfx.js";
import { initAudio } from "../audio/synth.js";
import { $, makeEl } from "../core/dom.js";
import { W } from "../core/screen.js";
import { pick } from "../core/util.js";
import { COL } from "../data/palettes.js";
import { save, storeSave } from "../data/save.js";
import { buzz } from "../device/device.js";
import { progress } from "../game/progress-setup.js";
import { game, nearMiss, run, tutorial, world } from "../game/state.js";
import { format, tr } from "../i18n/index.js";
import { showPrepButton } from "../ui/prep-sheet.js";
import { showWallet } from "../ui/screens.js";
import { ZONES, startZone } from "../world/zones.js";

/** The stakes on offer, in coins (the top one is the cap). */
export const BET_STAKES = [10, 20, 50];
export const BET_GOALS = ["zone", "clean", "near"];
/** Close calls for the "near" goal, metres without damage for the "clean" goal. */
export const BET_NEAR = 12,
  BET_CLEAN = 1000;

/**
 * goal, stake: the bet chosen for the next run (goal null = none).
 * live: a run is on with the stake taken (charged coins); won: its goal has been reached.
 * countSeen: a real run's countdown has been seen (the stake is taken when it ends).
 * goalM: metres to the target zone; cleanFrom: run.meters at the last damage; lives: run.lives last step.
 */
export const bet = {
  goal: null,
  stake: 0,
  live: false,
  charged: 0,
  won: false,
  countSeen: false,
  goalM: 0,
  cleanFrom: 0,
  lives: 0,
};

/** The zone two after the one the run starts in, and the metres to get there. */
const targetZone = () => (startZone() + 2) % ZONES.length;
const metresToTarget = () => ZONES[startZone()].len + ZONES[(startZone() + 1) % ZONES.length].len;

export const goalText = (g) =>
  g === "zone"
    ? format("bt_gZone", { z: tr("zn" + targetZone()) })
    : g === "clean"
      ? tr("bt_gClean")
      : format("bt_gNear", { n: BET_NEAR });

/** How far along the goal is, 0-1 (for the debug line and the guide). */
export function betProgress() {
  if (!bet.live) return 0;
  if (bet.goal === "zone") return Math.min(1, run.meters / bet.goalM);
  if (bet.goal === "clean") return Math.min(1, (run.meters - bet.cleanFrom) / BET_CLEAN);
  return Math.min(1, nearMiss.count / BET_NEAR);
}

/** Every step (game/extras-a.js): takes the stake when the run begins, and watches the goal. */
export function updateBet(playing) {
  if (game.screen === "title") bet.countSeen = false;
  if (game.screen === "count" && tutorial.step < 0) bet.countSeen = true;
  if (bet.countSeen && game.screen === "play") {
    bet.countSeen = false;
    if (bet.goal && tutorial.step < 0) takeStake();
  }
  if (!bet.live || bet.won || !playing) return;
  if (run.lives < bet.lives) bet.cleanFrom = run.meters;
  bet.lives = run.lives;
  if (betProgress() >= 1) winBet();
}

function takeStake() {
  const stake = Math.min(bet.stake, save.coins);
  if (stake < BET_STAKES[0]) {
    // (the wallet emptied since the bet was placed, in the shop or the workshop): no bet, and the cousin says so
    bet.goal = null;
    bet.stake = 0;
    showPrepButton();
    world.popups.push({ x: W / 2, y: 122, s: tr("bt_off"), t: 2.2, c: COL.cream, queue: "bet" });
    return;
  }
  save.coins -= stake;
  storeSave();
  showWallet();
  Object.assign(bet, {
    live: true,
    charged: stake,
    won: false,
    goalM: metresToTarget(),
    cleanFrom: 0,
    lives: run.lives,
  });
  // (queued with the dares' and the festival's lines of the run's start, game/update.js)
  world.popups.push({ x: W / 2, y: 122, s: tr("bt_live") + " " + stake, t: 2.2, c: COL.gold, queue: "bet" });
  world.popups.push({ x: W / 2, y: 132, s: goalText(bet.goal).toUpperCase(), t: 2.2, c: COL.cream, queue: "bet" });
}

function winBet() {
  bet.won = true;
  world.popups.push(
    { x: W / 2, y: 80, s: tr("bt_wonPop"), t: 2, c: COL.gold, big: 1 },
    { x: W / 2, y: 98, s: tr(pick(["bt_czWinS1", "bt_czWinS2"])), t: 2, c: COL.cream },
  );
  sfxA.betWon();
  buzz("big");
  progress.ev("betWin");
}

/** At game over (game/flow.js, after the run's coins are in the wallet): pays out and writes the result line. */
export function settleBet() {
  const line = $("o-bet");
  if (!bet.live) {
    if (line) line.hidden = true;
    return;
  }
  const won = bet.won,
    n = won ? bet.charged * 2 : bet.charged;
  bet.live = false;
  if (won) {
    save.coins += n;
    storeSave();
  }
  bet.goal = null;
  bet.stake = 0;
  showPrepButton();
  if (line) {
    line.className = "obet " + (won ? "won" : "lost");
    line.textContent = format(won ? "bt_oWon" : "bt_oLost", { n }) + " " + tr(pick(won ? CZ_WIN : CZ_LOSE));
    line.hidden = false;
  }
  setTimeout(won ? sfxA.betWon : sfxA.betLost, 500);
}

const CZ_TEASE = ["bt_czTease1", "bt_czTease2", "bt_czTease3"],
  CZ_WIN = ["bt_czWin1", "bt_czWin2", "bt_czWin3"],
  CZ_LOSE = ["bt_czLose1", "bt_czLose2", "bt_czLose3"];

// ---- the bet's section of the "Before you start" sheet (ui/prep-sheet.js) ----

// the goal picked before a stake places the bet, and the cousin's line for this visit to the sheet
let pickGoal = "zone",
  tease = CZ_TEASE[0];
/** The sheet has just been opened: the cousin says something new. */
export const newBetTease = () => (tease = pick(CZ_TEASE));

/**
 * Writes the bet's section into `list`. Everything takes effect at once (the sheet has no "confirm"): a stake places
 * the bet on the goal picked, a goal changes a bet already placed, "No bet" calls it off. Closing the sheet keeps it.
 * rerender(): draws the sheet again after a change.
 */
export function betSection(list, rerender) {
  list.append(makeEl("p", "betcz", tr(tease)));
  if (bet.goal) pickGoal = bet.goal;
  list.append(makeEl("p", "prsub", tr("bt_goal")));
  const goals = makeEl("div", "betgoals");
  for (const g of BET_GOALS) {
    const b = makeEl("button", "zbtn" + (g === pickGoal ? " sel" : ""), goalText(g));
    b.setAttribute("aria-pressed", String(g === pickGoal));
    b.addEventListener("click", () => {
      pickGoal = g;
      if (bet.goal) bet.goal = g;
      sfx.click();
      rerender();
    });
    goals.append(b);
  }
  list.append(goals);
  list.append(makeEl("p", "prsub", tr("bt_stake")));
  const poor = save.coins < BET_STAKES[0],
    stakes = makeEl("div", "betstakes");
  const none = makeEl("button", "zbtn" + (bet.goal ? "" : " sel"), tr("pr_betNone"));
  none.setAttribute("aria-pressed", String(!bet.goal));
  none.addEventListener("click", () => {
    bet.goal = null;
    bet.stake = 0;
    sfx.click();
    rerender();
  });
  stakes.append(none);
  for (const n of BET_STAKES) {
    const on = !!bet.goal && bet.stake === n,
      b = makeEl("button", "zbtn" + (on ? " sel" : ""), String(n));
    b.disabled = n > save.coins;
    b.setAttribute("aria-pressed", String(on));
    b.setAttribute("aria-label", n + " " + tr("bt_coins"));
    b.addEventListener("click", () => {
      if (save.coins < n) return;
      bet.goal = pickGoal;
      bet.stake = n;
      initAudio();
      sfxA.bet();
      rerender();
    });
    stakes.append(b);
  }
  list.append(stakes);
  list.append(
    makeEl(
      "p",
      "prstate" + (bet.goal ? " on" : ""),
      bet.goal ? format("pr_betOn", { n: bet.stake, g: goalText(bet.goal) }) : tr("pr_betOff"),
    ),
  );
  list.append(makeEl("p", "dhint", poor ? tr("bt_poor") : format("bt_rule", { n: BET_STAKES[BET_STAKES.length - 1] })));
}

/** Debug: the bet in one line. */
export const betDebugLine = () =>
  bet.live ? (bet.won ? "WON " : "") + bet.goal + " " + Math.round(betProgress() * 100) + "%" : bet.goal || "-";
