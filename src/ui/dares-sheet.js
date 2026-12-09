// The dares sheet (game/dares.js has the rules): a "Sfizi" button among the run options on the home screen opens
// it. Each dare is a switch with what it does and what it pays; the total bonus is shown on the button too, so the
// home screen says at a glance that the next run is a dared one.
import { sfx } from "../audio/sfx.js";
import { initAudio } from "../audio/synth.js";
import { $, makeEl } from "../core/dom.js";
import { DARES, darePercent, daresChosen, toggleDare } from "../game/dares.js";
import { format, tr } from "../i18n/index.js";

export function initDaresSheet() {
  $("daresbtn").addEventListener("click", () => {
    initAudio();
    sfx.click();
    $("title").hidden = true;
    $("dares").hidden = false;
    renderDares();
    $("dr-back").focus({ preventScroll: true });
  });
  $("dr-back").addEventListener("click", () => {
    sfx.click();
    $("dares").hidden = true;
    $("title").hidden = false;
    showDaresButton();
  });
  $("dares").addEventListener("pointerdown", (e) => e.stopPropagation());
  showDaresButton();
}

function renderDares() {
  const list = $("dr-list"),
    on = daresChosen();
  list.textContent = "";
  list.append(makeEl("p", "phint", tr("dr_hint")));
  for (const d of DARES) {
    const active = on.includes(d.id),
      card = makeEl("div", "item dare" + (active ? " on" : "")),
      tx = makeEl("div", "tx");
    tx.append(makeEl("b", "", tr("dr_" + d.id)), makeEl("p", "", tr("drd_" + d.id)));
    tx.append(makeEl("p", "lv", "+" + Math.round(d.bonus * 100) + "% " + tr("dr_coins")));
    const b = makeEl("button", "buy", tr(active ? "dr_on" : "dr_off"));
    b.setAttribute("role", "switch");
    b.setAttribute("aria-checked", String(active));
    b.setAttribute("aria-label", tr("dr_" + d.id));
    b.addEventListener("click", () => {
      toggleDare(d.id);
      sfx[daresChosen().includes(d.id) ? "warn" : "click"]();
      renderDares();
    });
    card.append(tx, b);
    list.append(card);
  }
  const n = darePercent(on);
  list.append(makeEl("p", "phint dr-total", n ? format("dr_total", { n }) : tr("dr_none")));
}

/** The home screen's button: "Sfizi", with the bonus when some are on. */
export function showDaresButton() {
  const b = $("daresbtn");
  if (!b) return;
  const n = darePercent(daresChosen());
  b.textContent = tr("dr_btn") + (n ? " +" + n + "%" : "");
  b.classList.toggle("on", n > 0);
  if (!$("dares").hidden) renderDares();
}
