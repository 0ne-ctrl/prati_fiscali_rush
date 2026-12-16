// Dares ("sfizi"): handicaps the player can pick before a run for more coins at the end of it. Always night,
// endless rain, a broken horn, no wipers, no shadows under the droppings. Each adds its bonus to the end-of-run coin
// multiplier as one more additive term (game/economy.js coinMultiplier). The choice is kept between runs
// (KEYS.dares) and picked on the home screen (ui/dares-sheet.js); it is armed when a run starts, never in the
// guided first drive. The rest of the game asks dareOn(id).
import { audio, noise, tone } from "../audio/synth.js";
import { KEYS, readJson, writeJson } from "../core/storage.js";
import { W, painter } from "../core/screen.js";
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { COL } from "../data/palettes.js";
import { Y } from "./layout.js";
import { game, player, sky, story, tutorial, world } from "./state.js";
import { tr } from "../i18n/index.js";
import { DARES, DARE_BONUS, dareBonus, normaliseDares } from "../data/dares.js";
import { unlocked } from "../progress/unlocks.js";
import { save } from "../data/save.js";

export { DARES, dareBonus, darePercent, normaliseDares } from "../data/dares.js";

/** Whether dare `id` can be picked: the dares have joined the game on the city's ladder, and the upgrade it needs
 *  has been bought (the broken horn needs a horn). */
export function dareOpen(id) {
  const d = DARES.find((x) => x.id === id);
  return !!d && unlocked("dares") && (!d.owned || save.up[d.owned] > 0);
}

let chosen = normaliseDares(readJson(KEYS.dares));
/** The dares picked for the next runs (those that can be picked: dareOpen). */
export const daresChosen = () => chosen.filter(dareOpen);
export function toggleDare(id) {
  if (!(id in DARE_BONUS)) return;
  chosen = normaliseDares(chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id]);
  writeJson(KEYS.dares, chosen);
}

// the dares in force for the run going on (armed by armDares when it starts)
const armed = { night: false, rain: false, horn: false, wipers: false, shadows: false };
let armedList = [];
/** A run starts: the dares chosen are in force for it (none in the guided first drive). */
export function armDares() {
  armedList = tutorial.step < 0 && !story.chapter ? daresChosen() : []; // (none in a story chapter)
  for (const k in armed) armed[k] = armedList.includes(k);
}
/** The dares this run is played with. */
export const daresArmed = () => armedList;
/** Whether dare `id` is in force right now (never on the home screen, nor in the guided first drive). */
export const dareOn = (id) => armed[id] && game.screen !== "title" && tutorial.step < 0;
/** The extra term for coinMultiplier at the end of a run (none without dares). */
export const dareCoinTerms = () => (armedList.length ? [1 + dareBonus(armedList)] : []);

// ---- the effects the rest of the game asks for ----

/** Always night: where in the day the run is (0.7 is deep night), or the given phase without the dare. */
export const darePhase = (ph) => (dareOn("night") ? 0.7 : ph);
/** Endless rain: the weather it wants (null = leave it to the weather). */
export const dareWeather = () => (dareOn("rain") ? true : null);

let lastWheeze = -9;
/** Broken horn: pressing it gives a sad wheeze instead of a honk. */
export function brokenHorn() {
  if (audio.ctx) {
    noise(0.28, 0.12, 500, 0, "lowpass");
    tone(210, 120, 0.3, "sawtooth", 0.025);
    tone(160, 90, 0.18, "square", 0.015, 0.22);
  }
  if (game.time - lastWheeze > 1.4) {
    lastWheeze = game.time;
    world.popups.push({
      x: Math.max(40, Math.min(W - 40, player.x)),
      y: Y.carTop - 44,
      s: tr("dr_hornPop"),
      t: 1.1,
      c: COL.cream,
    });
  }
}

// ---- drawing ----

// tiny icons for the HUD (7 x 7). The three "without" dares are each their own picture with a small red cross in
// the corner: a horn (a speaker), a wiper arm and blade, a dropping over a shadow that is not there (dotted).
const ICONS = {
  night: ["..yyy..", ".yyy...", "yyy....", "yyy....", "yyy....", ".yyy...", "..yyy.."],
  rain: ["...b...", "..bbb..", "..bbb..", ".bbbbb.", ".bbwbb.", ".bbbbb.", "..bbb.."],
  horn: ["...gr.r", "..gg.r.", "ggggr.r", "gggg...", "gggg...", "..gg...", "...g..."],
  wipers: ["w...r.r", "kw...r.", ".kw.r.r", "..kw...", "...k...", "..kkk..", "..kkk.."],
  shadows: ["....r.r", ".w...r.", ".ww.r.r", "wwww...", ".......", ".k.k.k.", "k.k.k.k"],
};
const ICON_PAL = { y: "#ffe066", b: "#7ab8ff", w: "#ffffff", r: "#ff4a3a", g: "#f0b830", k: "#8a8a92" };
/** The dares in force as a row of icons in the HUD bar, between x0 and x1 (as many as fit). */
export function drawDareIcons(p, x0, x1) {
  if (!armedList.length || game.screen === "title" || tutorial.step >= 0) return;
  const n = Math.min(armedList.length, Math.floor((x1 - x0) / 8));
  for (let i = 0; i < n; i++) p.sprite(ICONS[armedList[i]], ICON_PAL, x0 + i * 8, 7);
}

const DROP = hex("#cfe6ff");
/** No wipers in the rain: raindrops stay on the glass and run slowly down it. */
export function drawDareOverlay() {
  if (!dareOn("wipers") || sky.rain < 0.25) return;
  const p = painter(),
    n = Math.round(10 + 22 * sky.rain),
    top = 24,
    span = Y.road - top;
  for (let i = 0; i < n; i++) {
    const x = (i * 97 + 13) % W,
      y = top + ((((i * 53) % span) + game.time * (4 + (i % 5) * 2)) % span);
    p.rect(x, y, 2, 2, DROP, 0.4 * sky.rain);
    p.rect(x, y - 3, 1, 3, DROP, 0.25 * sky.rain);
  }
}
