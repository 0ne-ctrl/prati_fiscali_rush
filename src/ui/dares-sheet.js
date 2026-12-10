// The dares' section of the home screen's "Before you start" sheet (ui/prep-sheet.js; game/dares.js has the rules).
// Each dare is a switch with what it does and what it pays; the total bonus is shown under them and in the summary on
// the sheet's button, so the home screen says at a glance that the next run is a dared one.
import { sfx } from "../audio/sfx.js";
import { makeEl } from "../core/dom.js";
import { DARES, dareOpen, darePercent, daresChosen, toggleDare } from "../game/dares.js";
import { format, tr } from "../i18n/index.js";

/** Writes the dares (those that can be picked) into `list`; rerender() draws the sheet again after a change. */
export function daresSection(list, rerender) {
  const on = daresChosen();
  list.append(makeEl("p", "phint", tr("dr_hint")));
  for (const d of DARES) {
    if (!dareOpen(d.id)) continue;
    const active = on.includes(d.id),
      card = makeEl("div", "item dare" + (active ? " on" : "")),
      tx = makeEl("div", "tx"),
      name = makeEl("b", "", tr("dr_" + d.id) + " ");
    name.append(makeEl("span", "drpc", "+" + Math.round(d.bonus * 100) + "%"));
    tx.append(name, makeEl("p", "", tr("drd_" + d.id)));
    const b = makeEl("button", "buy", tr(active ? "dr_on" : "dr_off"));
    b.setAttribute("role", "switch");
    b.setAttribute("aria-checked", String(active));
    b.setAttribute("aria-label", tr("dr_" + d.id) + " +" + Math.round(d.bonus * 100) + "% " + tr("dr_coins"));
    b.addEventListener("click", () => {
      toggleDare(d.id);
      sfx[daresChosen().includes(d.id) ? "warn" : "click"]();
      rerender();
    });
    card.append(tx, b);
    list.append(card);
  }
  const n = darePercent(on);
  list.append(makeEl("p", "phint dr-total", n ? format("dr_total", { n }) : tr("dr_none")));
}
