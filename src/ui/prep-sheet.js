// "Before you start" ("Prima di partire"): one button among the home screen's run options, with a short summary of
// the next run's settings ("Normal · +20% · bet 20"), opening one sheet with everything chosen before a run:
//   the vehicle  which of the vehicles owned to drive (the same choice as the shop's garage: ui/shop.js chooseCar)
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
import { CARS } from "../vehicles/vehicles.js";
import { lookOf, workshopData } from "../workshop/store.js";
import { lookPreview } from "../workshop/look.js";
import { daresSection } from "./dares-sheet.js";
import { showDifficulty } from "./screens.js";
import { chooseCar, openShop } from "./shop.js";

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
  const vn = tr("n_" + save.car),
    parts = [vn.length > 16 ? vn.slice(0, 15).trimEnd() + "\u2026" : vn, tr("df_" + settings.difficulty)],
    pc = darePercent(daresChosen());
  if (pc) parts.push("+" + pc + "%");
  if (bet.goal) parts.push(format("pr_sumBet", { n: bet.stake }));
  $("prep-l").textContent = tr("pr_btn");
  $("prep-s").textContent = parts.join(" · ");
  b.setAttribute("aria-label", tr("pr_btn") + ": " + [vn, ...parts.slice(1)].join(", "));
  b.classList.toggle("hard", settings.difficulty === "roman");
  b.classList.toggle("on", !!pc || !!bet.goal);
}

// The whole sheet is drawn again after every change (keeping the scroll), and in the other language.
function render() {
  const list = $("pr-list"),
    top = list.scrollTop;
  list.textContent = "";
  $("pr-coins").textContent = save.coins;
  vehicleSection(list);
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

/** The short line under the vehicles: what makes the one in use different (lives, coins, steering, potholes). */
function traits(id) {
  const c = CARS[id],
    pct = (x) => (x > 1 ? "+" : "") + Math.round((x - 1) * 100) + "%",
    out = [];
  if (c.coins !== 1) out.push(tr("pr_vCoins") + " " + pct(c.coins));
  if (c.lives) out.push((c.lives > 0 ? "+" : "") + c.lives + " " + tr("pr_vGlass"));
  if (c.steer !== 1) out.push(tr("pr_vSteer") + " " + pct(c.steer));
  if (c.offroad) out.push(tr("pr_vJump"));
  return out.length ? out.join(" \u00B7 ") : tr("pr_vPlain");
}

// the vehicles owned, side by side (the row scrolls sideways; the last card peeks out when there are more)
function vehicleSection(list) {
  list.append(makeEl("h3", "", tr("pr_veh")));
  const row = makeEl("div", "prveh"),
    ids = Object.keys(CARS),
    owned = ids.filter((id) => save.cars.includes(id));
  let cur = null;
  for (const id of owned) {
    const on = save.car === id,
      b = makeEl("button", "vcard" + (on ? " sel" : ""));
    b.append(lookPreview(id, lookOf(id), workshopData.looks.helmet, 70, 46, false), makeEl("span", "", tr("n_" + id)));
    b.setAttribute("aria-pressed", String(on));
    b.addEventListener("click", () => {
      if (save.car !== id) chooseCar(id);
      sfx.click();
      rerender();
    });
    if (on) cur = b;
    row.append(b);
  }
  list.append(row);
  const t = makeEl("p", "dhint");
  t.append(makeEl("b", "", tr("n_" + save.car) + ": "), traits(save.car));
  list.append(t);
  if (owned.length < ids.length) {
    const more = makeEl("button", "zbtn prshop", tr("pr_vShop") + " \u203A");
    more.addEventListener("click", () => {
      closePrep();
      openShop("title");
    });
    list.append(more);
  }
  // keep the one in use in view (scrolled sideways inside the row only)
  if (cur) row.scrollLeft = Math.max(0, cur.offsetLeft - (row.clientWidth - cur.offsetWidth) / 2);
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
