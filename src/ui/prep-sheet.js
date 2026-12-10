// "Before you start" ("Prima di partire"): one button among the home screen's run options, with a short summary of
// the next run's settings ("Normal · +20% · bet 20"), opening one sheet with everything chosen before a run:
//   the vehicle  which of the vehicles owned to drive (the same choice as the shop's garage: ui/shop.js chooseCar)
//   difficulty   relaxed, normal or "romano vero" (game/difficulty.js), remembered
//   dares        the handicaps that pay more coins (ui/dares-sheet.js, game/dares.js), remembered
//   the bet      the cousin's bet on this run (progress/bet.js)
// Everything takes effect as it is tapped, so the sheet's Back button (or the phone's, device/session.js) only
// closes it: a bet placed stays placed. The sticky "Play" button at its foot starts the run from here. The sheet opens
// from the home screen and from the game-over panel (a second button there), and Back goes to whichever opened it.
// "Buy more vehicles" opens the shop at its garage; the shop's Back (or the phone's) returns to this sheet.
// The order: vehicle, difficulty, the dares as one folded line, then the bet (five big dare cards used to push the
// bet out of sight, and the bet's own section is tall). Dares and the bet join the game on the city's ladder
// (progress/unlocks.js): until then their sections say when they come.
import { sfx } from "../audio/sfx.js";
import { initAudio } from "../audio/synth.js";
import { $, makeEl } from "../core/dom.js";
import { save } from "../data/save.js";
import { settings } from "../data/settings.js";
import { DIFFICULTY_IDS, setDifficulty } from "../game/difficulty.js";
import { darePercent, daresChosen } from "../game/dares.js";
import { startRun } from "../game/flow.js";
import { tutorial } from "../game/state.js";
import { format, tr } from "../i18n/index.js";
import { bet, betSection, newBetTease } from "../progress/bet.js";
import { stepsLeft, unlocked } from "../progress/unlocks.js";
import { CARS } from "../vehicles/vehicles.js";
import { lookOf, workshopData } from "../workshop/store.js";
import { lookPreview } from "../workshop/look.js";
import { daresSection } from "./dares-sheet.js";
import { showDifficulty } from "./screens.js";
import { chooseCar, openShop } from "./shop.js";

const sheet = () => $("prep");

let from = "title", // the screen the sheet was opened from, and where Back goes ("title" or "over")
  daresOpen = false; // the dares' section is folded until asked for

export function initPrepSheet() {
  $("prepbtn").addEventListener("click", () => openPrep("title"));
  $("prepbtn2").addEventListener("click", () => openPrep("over"));
  $("pr-back").addEventListener("click", closePrep);
  $("pr-play").addEventListener("click", () => {
    sheet().hidden = true; // (startRun hides the home screen and the game-over panel, not this sheet)
    startRun();
  });
  sheet().addEventListener("pointerdown", (e) => e.stopPropagation());
  showPrepButton();
}

function openPrep(opener) {
  from = opener;
  initAudio();
  sfx.click();
  newBetTease();
  $(from).hidden = true;
  sheet().hidden = false;
  render();
  $("pr-list").scrollTop = 0;
  $("pr-play").focus({ preventScroll: true });
}

/** Closes the sheet; everything chosen on it stays as it is (its Back button and the phone's). */
function closePrep() {
  if (sheet().hidden) return;
  sfx.click();
  sheet().hidden = true;
  $(from).hidden = false;
  showPrepButton();
  $(from === "over" ? "again" : "go").focus({ preventScroll: true });
}

/** The home screen's button and the game-over panel's: the summary of the next run's settings (and the sheet, if open). */
export function showPrepButton() {
  paintButton();
  if (!sheet().hidden) render();
}
function paintButton() {
  const b = $("prepbtn");
  if (!b) return;
  // (the whole vehicle name: the line wraps, so a name is never cut)
  const vn = tr("n_" + save.car),
    parts = [vn, tr("df_" + settings.difficulty)],
    pc = darePercent(daresChosen());
  if (pc) parts.push("+" + pc + "%");
  if (bet.goal) parts.push(format("pr_sumBet", { n: bet.stake }));
  for (const [id, btn] of [
    ["prep", b],
    ["prep2", $("prepbtn2")],
  ]) {
    $(id + "-l").textContent = tr("pr_btn");
    $(id + "-s").textContent = parts.join(" \u00B7 ");
    btn.setAttribute("aria-label", tr("pr_btn") + ": " + parts.join(", "));
    btn.classList.toggle("hard", settings.difficulty === "roman");
    btn.classList.toggle("on", !!pc || !!bet.goal);
  }
}

// The whole sheet is drawn again after every change (keeping the scroll), and in the other language.
function render() {
  const list = $("pr-list"),
    top = list.scrollTop;
  list.textContent = "";
  $("pr-coins").textContent = save.coins;
  vehicleSection(list);
  difficultySection(list);
  daresFold(list);
  list.append(makeEl("h3", "", tr("bt_title")));
  if (unlocked("bet") && tutorial.seen) betSection(list, rerender);
  else lockedLine(list, "bet");
  list.scrollTop = top;
}
function rerender() {
  render();
  paintButton();
}

// the dares: one line (name and the bonus chosen) that opens the cards, so the bet below is never far down the sheet
function daresFold(list) {
  const pc = darePercent(daresChosen()),
    title = tr("dr_title") + (pc ? " \u00B7 +" + pc + "%" : "");
  if (!unlocked("dares")) {
    list.append(makeEl("h3", "", title));
    lockedLine(list, "dares");
    return;
  }
  const b = makeEl("button", "zbtn prfold" + (daresOpen ? " open" : "") + (pc ? " on" : ""), title);
  b.setAttribute("aria-expanded", String(daresOpen));
  b.addEventListener("click", () => {
    daresOpen = !daresOpen;
    sfx.click();
    render();
    if (daresOpen) $("pr-list").querySelector(".prfold").scrollIntoView({ block: "start" });
  });
  list.append(b);
  if (daresOpen) daresSection(list, rerender);
}

/** What makes vehicle `id` different from the red car: [{ icon, good, text }] (lives, coins, steering, size, potholes). */
function traitList(id) {
  const c = CARS[id],
    pct = (x) => (x > 1 ? "+" : "") + Math.round((x - 1) * 100) + "%",
    out = [];
  if (c.coins !== 1) out.push({ icon: "coin", good: c.coins > 1, text: tr("pr_vCoins") + " " + pct(c.coins) });
  // (two-wheelers have helmets on the HUD, cars have windscreens)
  if (c.lives)
    out.push({
      icon: c.bike ? "helmet" : "glass",
      good: c.lives > 0,
      text: (c.lives > 0 ? "+" : "") + c.lives + " " + tr(c.bike ? "pr_vHelmet" : "pr_vGlass"),
    });
  if (c.steer !== 1) out.push({ icon: "steer", good: c.steer > 1, text: tr("pr_vSteer") + " " + pct(c.steer) });
  // (how narrow it is decides what a dropping can hit; the red car is 19)
  if (c.hw <= 14) out.push({ icon: "small", good: true, text: tr("pr_vSmall") });
  else if (c.hw >= 21) out.push({ icon: "big", good: false, text: tr("pr_vBig") });
  if (c.offroad) out.push({ icon: "jump", good: true, text: tr("pr_vJump") });
  return out;
}
/** The short line under the vehicles: what makes the one in use different. */
function traits(id) {
  const list = traitList(id);
  return list.length ? list.map((t) => t.text).join(" \u00B7 ") : tr("pr_vPlain");
}

// The traits as little icons on each card, so the vehicles can be compared at a glance without tapping each one:
// 7x7 pixel icons (drawn at twice the size), underlined in green when better than the red car, in red (and dimmed)
// when worse
// (the line under the grid says the chosen one's in words).
const ICON_INK = {
  o: "#c88a20",
  y: "#ffd860",
  w: "#fff6c4",
  b: "#7ec8e8",
  c: "#ffe6b0",
  r: "#ff6a4a",
  k: "#2a3a4a",
  g: "#b0a090",
};
const ICON_ROWS = {
  coin: ["..ooo..", ".oyyyo.", "oyywyyo", "oywyyyo", "oyyyyyo", ".oyyyo.", "..ooo.."],
  glass: [".ccccc.", "cbbbbbc", "cbwbbbc", "cbbwbbc", "cbbbbbc", "ccccccc", "......."],
  helmet: ["..www..", ".wwrww.", "wwwrwww", "wwkkkkk", "wwkkkkk", "wwwwww.", "......."],
  steer: ["..ccc..", ".c...c.", "c.....c", "ccccccc", "c..c..c", ".c.c.c.", "..ccc.."],
  small: [".......", ".......", "..rrr..", "..rwr..", "..rrr..", ".......", "......."],
  big: [".rrrrr.", "rwwwwwr", "rwrrrwr", "rwrwrwr", "rwrrrwr", "rwwwwwr", ".rrrrr."],
  jump: ["..yyy..", ".y...y.", "y.....y", "y.....y", ".......", "gg...gg", "gg...gg"],
};
const ICON_URLS = Object.fromEntries(
  Object.entries(ICON_ROWS).map(([k, rows]) => {
    let r = "";
    rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch !== ".") r += `<rect x='${x}' y='${y}' width='1' height='1' fill='${ICON_INK[ch]}'/>`;
      }),
    );
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 7 7' shape-rendering='crispEdges'>${r}</svg>`;
    return [k, `url("data:image/svg+xml,${encodeURIComponent(svg)}")`];
  }),
);
function traitBadges(id) {
  const strip = makeEl("span", "vbadges");
  for (const t of traitList(id)) {
    const i = makeEl("i", "vb " + (t.good ? "up" : "dn"));
    i.style.backgroundImage = ICON_URLS[t.icon];
    i.title = t.text;
    strip.append(i);
  }
  return strip;
}

// the vehicles owned, in a grid of four across (seven fit in two rows: nothing scrolls sideways)
function vehicleSection(list) {
  list.append(makeEl("h3", "", tr("pr_veh")));
  const row = makeEl("div", "prveh"),
    ids = Object.keys(CARS),
    owned = ids.filter((id) => save.cars.includes(id));
  for (const id of owned) {
    const on = save.car === id,
      b = makeEl("button", "vcard" + (on ? " sel" : ""));
    b.append(
      lookPreview(id, lookOf(id), workshopData.looks.helmet, 70, 46, false),
      makeEl("span", "", tr("n_" + id)),
      traitBadges(id),
    );
    b.setAttribute("aria-label", tr("n_" + id) + ": " + traits(id));
    b.setAttribute("aria-pressed", String(on));
    b.addEventListener("click", () => {
      if (save.car !== id) chooseCar(id);
      sfx.click();
      rerender();
    });
    row.append(b);
  }
  list.append(row);
  const t = makeEl("p", "dhint");
  t.append(makeEl("b", "", tr("n_" + save.car) + ": "), traits(save.car));
  list.append(t);
  if (owned.length < ids.length) {
    const more = makeEl("button", "zbtn prshop", tr("pr_vShop") + " \u203A");
    more.addEventListener("click", () => {
      sfx.click();
      sheet().hidden = true; // (not closePrep: the home screen stays hidden behind the shop, whose Back comes back here)
      openShop("prep", "garage");
    });
    list.append(more);
  }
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
  const n = stepsLeft(id),
    text = !n ? tr("pr_afterTut") : n === 1 ? tr("pr_soon1") : format("pr_soon", { n });
  const box = makeEl("div", "item prlock");
  box.append(makeEl("p", "", text));
  list.append(box);
}
