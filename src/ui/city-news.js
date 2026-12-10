// "New in town" ("Novità in città"): what the city's ladder (progress/unlocks.js) has just opened is told twice, kept
// short: on the game-over screen, a small card in the guide's colours with what joins the game and the next city
// challenge; and as the next run gets going, one line with the other run-start lines (the bet's, the dares'). The
// first-time hint (game/hints.js) then explains each one the first time it is on the road. After a run that opened
// nothing the same card shows the city challenge still to win, and how close the best run has come.
import { W } from "../core/screen.js";
import { $ } from "../core/dom.js";
import { COL } from "../data/palettes.js";
import { world } from "../game/state.js";
import { format, tr } from "../i18n/index.js";
import { settings } from "../data/settings.js";
import { FEATURE_IDS, cityGoal, takeNews } from "../progress/unlocks.js";

/** The features' names, in the player's language ("the shield and the moka turbo", "the horn"...). */
export const newsNames = (ids) => ids.filter((id) => FEATURE_IDS.includes(id)).map((id) => tr("ul_" + id));

// (two at most after a run; more only through the debug menu, and then the card stays short)
const lines = (names) =>
  (names.length > 3 ? [...names.slice(0, 2), format("ul_more", { n: names.length - 2 })] : names)
    .map((s) => "+ <b>" + s + "</b>")
    .join("<br>");

// a number of the challenge, as the player reads it (metres as km from 1 km up)
const loc = () => (settings.lang === "it" ? "it-IT" : "en-GB");
function goalNum(v, fmt) {
  if (fmt !== "m") return Math.floor(v).toLocaleString(loc());
  return v >= 1000 ? (Math.floor(v / 100) / 10).toLocaleString(loc()) + " km" : Math.floor(v) + " m";
}
/** The challenge's words ("schiva 20 cacche in una corsa"), from cityGoal(). */
export const goalText = (g) => format("g_" + g.key, { n: goalNum(g.n, g.fmt) });
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The game-over card (game/flow.js): the features that have just opened and the next challenge, or, when nothing
 * opened, the challenge still to win. Hidden once the whole city is awake and nothing is new.
 */
export function showCityNews(ids) {
  const box = $("o-new");
  if (!box) return;
  const g = cityGoal();
  box.hidden = !ids.length && !g;
  if (box.hidden) return;
  const soon = g && (g.met || g.credit > 0);
  if (ids.length) {
    $("o-new-t").textContent = tr("ul_title");
    const after = !g ? tr("ul_all") : soon ? tr("ul_goalSoon") : format("ul_goalNext", { g: goalText(g) });
    // (one name a line: they are short phrases, some with an "and" of their own)
    $("o-new-b").innerHTML = lines(newsNames(ids)) + "<br><i>" + after + "</i>";
    return;
  }
  $("o-new-t").textContent = tr("ul_goalT");
  $("o-new-b").innerHTML = soon
    ? "<i>" + tr("ul_goalSoon") + "</i>"
    : "<b>" +
      capital(goalText(g)) +
      "</b><br><i>" +
      format("ul_goalBest", { b: goalNum(Math.min(g.best, g.n), g.fmt), n: goalNum(g.n, g.fmt) }) +
      "</i>";
}

/** As a run gets going (game/extras-b.js): what has joined the game since the last one, once. */
export function cityNewsBanner() {
  const ids = takeNews();
  if (!ids.length) return;
  world.popups.push({ x: W / 2, y: 122, s: tr("ul_title").toUpperCase(), t: 2.4, c: COL.gold, queue: "news" });
  const names = newsNames(ids).join(", ").toUpperCase(); // (the mini font has no middle dot)
  if (names.length <= 44) world.popups.push({ x: W / 2, y: 132, s: names, t: 2.4, c: COL.cream, queue: "news" });
}
