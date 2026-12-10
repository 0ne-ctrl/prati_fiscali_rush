// "Before you start" ("Prima di partire"): one button among the home screen's run options, with a short summary of
// the next run's settings ("Normal · +20% · bet 20"), opening one sheet with everything chosen before a run:
//   difficulty   relaxed, normal or "romano vero" (game/difficulty.js), remembered
//   dares        the handicaps that pay more coins (ui/dares-sheet.js, game/dares.js), remembered
//   the bet      the cousin's bet on this run (progress/bet.js)
// Everything takes effect as it is tapped, so the sheet's Back button (or the phone's, device/session.js) only
// closes it: a bet placed stays placed. Dares and the bet join the game on the city's ladder (progress/unlocks.js):
// until then their sections say when they come.
import { sfx } from "../audio/sfx.js";
import { initAudio } from "../audio/synth.js";
import { $, makeEl } from "../core/dom.js";
import { save } from "../data/save.js";
import { settings } from "../data/settings.js";
import { DIFFICULTY_IDS, setDifficulty } from "../game/difficulty.js";
import { darePercent, daresChosen } from "../game/dares.js";
import { tutorial } from "../game/state.js";
import { format, tr } from "../i18n/index.js";
import { bet, betSection, newBetTease } from "../progress/bet.js";
import { runsLeft, unlocked } from "../progress/unlocks.js";
import { daresSection } from "./dares-sheet.js";
import { showDifficulty } from "./screens.js";

const sheet = () => $("prep");

export function initPrepSheet() {
  $("prepbtn").addEventListener("click", openPrep);
  $("pr-back").addEventListener("click", closePrep);
  sheet().addEventListener("pointerdown", (e) => e.stopPropagation());
  showPrepButton();
}

function openPrep() {
  initAudio();
  sfx.click();
  newBetTease();
  $("title").hidden = true;
  sheet().hidden = false;
  render();
  $("pr-list").scrollTop = 0;
  $("pr-back").focus({ preventScroll: true });
}

/** Closes the sheet; everything chosen on it stays as it is (its Back button and the phone's). */
function closePrep() {
  if (sheet().hidden) return;
  sfx.click();
  sheet().hidden = true;
  $("title").hidden = false;
  showPrepButton();
  $("go").focus({ preventScroll: true });
}

/** The home screen's button: its name and the summary of the next run's settings (and the sheet, if open). */
export function showPrepButton() {
  paintButton();
  if (!sheet().hidden) render();
}
function paintButton() {
  const b = $("prepbtn");
  if (!b) return;
  const parts = [tr("df_" + settings.difficulty)],
    pc = darePercent(daresChosen());
  if (pc) parts.push("+" + pc + "%");
  if (bet.goal) parts.push(format("pr_sumBet", { n: bet.stake }));
  $("prep-l").textContent = tr("pr_btn");
  $("prep-s").textContent = parts.join(" · ");
  b.setAttribute("aria-label", tr("pr_btn") + ": " + parts.join(", "));
  b.classList.toggle("hard", settings.difficulty === "roman");
  b.classList.toggle("on", !!pc || !!bet.goal);
}

// The whole sheet is drawn again after every change (keeping the scroll), and in the other language.
function render() {
  const list = $("pr-list"),
    top = list.scrollTop;
  list.textContent = "";
  $("pr-coins").textContent = save.coins;
  difficultySection(list);
  const pc = darePercent(daresChosen());
  list.append(makeEl("h3", "", tr("dr_title") + (pc ? " · +" + pc + "%" : "")));
  if (unlocked("dares")) daresSection(list, rerender);
  else lockedLine(list, "dares");
  list.append(makeEl("h3", "", tr("bt_title")));
  if (unlocked("bet") && tutorial.seen) betSection(list, rerender);
  else lockedLine(list, "bet");
  list.scrollTop = top;
}
function rerender() {
  render();
  paintButton();
}

function difficultySection(list) {
  list.append(makeEl("h3", "", tr("pr_diff")));
  const row = makeEl("div", "prdiff");
  for (const id of DIFFICULTY_IDS) {
    const on = settings.difficulty === id,
      b = makeEl("button", "zbtn" + (on ? " sel" : "") + (id === "roman" ? " hard" : ""), tr("df_" + id));
    b.setAttribute("aria-pressed", String(on));
    b.addEventListener("click", () => {
      setDifficulty(id);
      initAudio();
      sfx.click();
      showDifficulty(); // (the game-over line, this button and the sheet)
    });
    row.append(b);
  }
  list.append(row, makeEl("p", "dhint", tr("pr_d_" + settings.difficulty)));
}

// a section whose feature has not joined the game yet: when it comes
function lockedLine(list, id) {
  const n = runsLeft(id),
    text = !n ? tr("pr_afterTut") : n === 1 ? tr("pr_soon1") : format("pr_soon", { n });
  const box = makeEl("div", "item prlock");
  box.append(makeEl("p", "", text));
  list.append(box);
}
