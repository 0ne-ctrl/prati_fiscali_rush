// "New in town" ("Novità in città"): what the city's ladder (progress/unlocks.js) has just opened is told twice, kept
// short: on the game-over screen, a small card in the guide's colours with what joins the game and when the next
// thing comes; and as the next run gets going, one line with the other run-start lines (the bet's, the dares'). The
// first-time hint (game/hints.js) then explains each one the first time it is on the road.
import { W } from "../core/screen.js";
import { $ } from "../core/dom.js";
import { COL } from "../data/palettes.js";
import { world } from "../game/state.js";
import { format, tr } from "../i18n/index.js";
import { FEATURE_IDS, comingNext, runsLeft, takeNews } from "../progress/unlocks.js";

/** The features' names, in the player's language ("the shield and the moka turbo", "the horn"...). */
export const newsNames = (ids) => ids.filter((id) => FEATURE_IDS.includes(id)).map((id) => tr("ul_" + id));

// (two at most after a run; more only through the debug menu, and then the card stays short)
const lines = (names) =>
  (names.length > 3 ? [...names.slice(0, 2), format("ul_more", { n: names.length - 2 })] : names)
    .map((s) => "+ <b>" + s + "</b>")
    .join("<br>");

/** The game-over card (game/flow.js), for the features that have just opened (hidden when there are none). */
export function showCityNews(ids) {
  const box = $("o-new");
  if (!box) return;
  box.hidden = !ids.length;
  if (!ids.length) return;
  const next = comingNext();
  let after = tr("ul_all");
  if (next) {
    const n = runsLeft(next.ids[0]);
    after = n === 1 ? tr("ul_next1") : format("ul_next", { n });
  }
  $("o-new-t").textContent = tr("ul_title");
  // (one name a line: they are short phrases, some with an "and" of their own)
  $("o-new-b").innerHTML = lines(newsNames(ids)) + "<br><i>" + after + "</i>";
}

/** As a run gets going (game/extras-b.js): what has joined the game since the last one, once. */
export function cityNewsBanner() {
  const ids = takeNews();
  if (!ids.length) return;
  world.popups.push({ x: W / 2, y: 122, s: tr("ul_title").toUpperCase(), t: 2.4, c: COL.gold, queue: "news" });
  const names = newsNames(ids).join(", ").toUpperCase(); // (the mini font has no middle dot)
  if (names.length <= 44) world.popups.push({ x: W / 2, y: 132, s: names, t: 2.4, c: COL.cream, queue: "news" });
}
