// The home screen's festival switch. Out of season the switch on the home screen is the Christmas one
// (ui/screens.js); while a festival is in season (world/festivals.js) it becomes that festival's: its own little
// icon and name, and the title in the festival's colours while it is on.
import { sfx } from "../audio/sfx.js";
import { audio, initAudio, tone } from "../audio/synth.js";
import { $ } from "../core/dom.js";
import { format, tr } from "../i18n/index.js";
import { FESTIVAL_IDS, romeAge } from "../world/festival-dates.js";
import { activeFestival, festival, setFestivalOn } from "../world/festivals.js";

/** Paints the switch for the festival in season; false out of season (the Christmas switch is shown instead). */
export function showFestivalSwitch() {
  const b = $("xmasbtn"),
    cab = $("cab"),
    id = festival.season,
    on = !!activeFestival();
  for (const f of FESTIVAL_IDS) {
    b.classList.toggle("f-" + f, id === f);
    cab.classList.toggle("fest-" + f, on && activeFestival() === f);
  }
  if (!id) return false;
  b.setAttribute("aria-checked", String(on));
  b.setAttribute("aria-label", tr("fsAria_" + id));
  b.querySelector("span").textContent = festivalName(id);
  cab.classList.remove("xmas");
  $("t-where").innerHTML = tr("where"); // the festival's greeting while it is on
  return true;
}
/** The festival's name on the switch (the Natale di Roma says how old Rome turns). */
const festivalName = (id) =>
  id === "nataleRoma" ? format("fs_nataleRoma", { n: romeAge(new Date().getFullYear()) }) : tr("fs_" + id);

/** The switch pressed in season: the festival on or off until it ends. False out of season. */
export function toggleFestivalSwitch() {
  if (!festival.season) return false;
  const on = !activeFestival();
  setFestivalOn(on);
  initAudio();
  if (on) festivalJingle(festival.season);
  else sfx.click();
  return true;
}

/** A few bars for each festival as it is switched on. */
export function festivalJingle(id) {
  if (!audio.ctx) return;
  const tunes = {
    // a tarantella run
    carnevale: [659, 784, 880, 784, 659, 784, 988, 1047],
    // lazy and bright, like a hot afternoon
    ferragosto: [523, 659, 784, 1047, 784],
    // trumpets for Rome's birthday
    nataleRoma: [392, 392, 523, 659, 784],
  };
  (tunes[id] || []).forEach((f, i) =>
    tone(
      f,
      f,
      id === "nataleRoma" ? 0.16 : 0.09,
      id === "nataleRoma" ? "square" : "triangle",
      0.045,
      i * (id === "carnevale" ? 0.08 : 0.13),
    ),
  );
}
