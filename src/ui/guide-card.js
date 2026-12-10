// The guide card: the one card through which the game explains itself. The guided first drive (game/tutorial.js)
// and the first-time hints (game/hints.js) both speak through it, so they look, sound and point the same way:
// a title, a short text, a gold arrow on the thing being explained (drawn in the frame, render/hud.js) and a
// footer with what to do next and a button.
//
// Two kinds of card:
//  - "stop": a first-time hint. The run stands still (state hint.id is set) until a tap anywhere closes it.
//  - "live": a lesson of the first drive. The run goes on (hint.live is set) and the card goes away by itself
//    once the player has done what it asks; the overlay lets every touch through to the steering.
import { sfx } from "../audio/sfx.js";
import { $ } from "../core/dom.js";
import { W, cab, view } from "../core/screen.js";
import { showDebugButton } from "../debug/debug-menu.js";
import { hint } from "../game/state.js";
import { tr } from "../i18n/index.js";

const box = $("hint"),
  card = $("h-card");

/**
 * Puts a card up.
 *  title, body   already translated (body may hold <b>)
 *  tag           the small text right of the title ("2/7", or "" for none)
 *  foot          the footer text; button: the footer button's label
 *  at            where the arrow points, in frame pixels ({x: null} for no arrow)
 *  keepClear     what the card must not cover, if not where the arrow first points (a lesson whose arrow
 *                wanders between the sky and the road gives its road point here, so the card stays put)
 *  live          a lesson card (the run goes on) rather than a hint (the run stands still)
 *  slowDown      a new lesson: the run slows down for a moment while it is read
 *  quiet         no chime (a lesson card replacing the previous one, which has its own sound)
 *  onButton      what the footer button does; onTap: what a tap anywhere else does (stop cards only)
 */
export function showGuideCard({
  title,
  body,
  tag = "",
  foot,
  button,
  at,
  keepClear = at,
  live = false,
  slowDown = false,
  quiet = false,
  onButton,
  onTap = null,
}) {
  hint.shownAt = performance.now();
  hint.live = live;
  handlers.button = onButton;
  handlers.tap = onTap;
  $("h-t").textContent = title;
  $("h-n").textContent = tag;
  $("h-b").innerHTML = body;
  $("h-f").innerHTML = foot;
  $("h-f").hidden = !foot;
  $("h-off").textContent = button;
  box.classList.toggle("live", live);
  pointGuideArrow(at);
  // the card's place is chosen once, before it shows, and kept while the arrow moves: it used to follow the arrow
  // every frame, so a lesson card jumped from the top to the middle of the screen and back (a pigeon in the sky,
  // then its dropping's shadow on the road)
  upper = !!keepClear && keepClear.x !== null && keepClear.y < view.H * 0.45;
  clearY = keepClear ? keepClear.y : 0;
  placeCard();
  box.hidden = false;
  // a lesson card slows the run down while it is read (a hint card stands it still and eases it back in, below)
  if (live && slowDown) slowFrom(SLOW_LESSON);
  showDebugButton();
  if (!quiet) sfx.ding();
}

/** Moves the arrow (a lesson's thing moves with the run); the card stays where it was put. */
export function pointGuideArrow(at) {
  hint.x = !at || at.x === null ? null : Math.round(Math.max(10, Math.min(W - 10, at.x)));
  hint.y = at ? Math.round(at.y) : 0;
}

/** Changes the footer (a lesson's progress, "3/3"). */
export function setGuideFoot(foot) {
  const f = $("h-f");
  if (f.innerHTML !== foot) f.innerHTML = foot;
  f.hidden = !foot;
}

/** A short gold flash of the card: the lesson's task has been done. */
export function flashGuideCard() {
  card.classList.remove("ok");
  void card.offsetWidth; // restart the animation
  card.classList.add("ok");
}

export function hideGuideCard() {
  // a hint card stood the run still: it starts again slowly, not at full speed under a finger just lifted
  if (!box.hidden && !hint.live) slowFrom(SLOW_RESUME);
  hint.live = false;
  handlers.button = handlers.tap = null;
  box.hidden = true;
  box.classList.remove("live");
  showDebugButton();
}

/** The footer text of a hint card ("Tap to continue") or of a lesson ("Your turn" and the progress). */
export const stopFoot = () => tr("hintTap");
export const liveFoot = (progress = "") => tr("lessonGo") + (progress ? " · <b>" + progress + "</b>" : "");

// The card goes on the other half of the screen from what it explains, so it never hides it: under the HUD (and
// the pause button's row) for things on the road, just above the road for things in the sky.
let upper = false,
  clearY = 0;
function placeCard() {
  const u = cab.clientWidth / W;
  const top = upper ? Math.round(Math.max(clearY + 26, view.H * 0.42) * u) + "px" : Math.round(50 * u) + "px";
  if (card.style.top !== top) card.style.top = top;
}

// Slow motion around the cards. A hint card stands the run still, so the slow part is the restart: after it
// closes, the run comes back from half speed to full in under a second. A lesson card does not stop the run (the
// lesson is done by driving), so for its first moments the run goes at half speed, time to read the card before
// the pigeon, coin or pothole it talks about arrives, and then back to full speed: the lesson itself is driven at
// the real pace, so what it teaches (when to move away from a shadow) holds in the real run.
const SLOW_LESSON = 1.6, // seconds from half to full speed after a lesson card comes up
  SLOW_RESUME = 0.8; // the same after a hint card is closed
const slow = { from: -1e9, len: 1 };
function slowFrom(len) {
  slow.from = performance.now();
  slow.len = len;
}
/** How fast the run goes now (1 = normal, down to 0.5 just after a card); the frame loop scales its time by it. */
export function guideTimeScale(now = performance.now()) {
  const t = (now - slow.from) / 1000 / slow.len;
  return t >= 1 ? 1 : 0.5 + 0.5 * Math.max(0, t);
}

// A tap anywhere on a stop card is handed on (the tap is not stopped, so the same touch goes on to steer); a live
// card lets touches through by itself (.live has no pointer events but its button). Enter or Space do the same
// as a tap, for keyboards.
const handlers = { button: null, tap: null };
export function initGuideCard() {
  box.addEventListener("pointerdown", () => !hint.live && handlers.tap && handlers.tap());
  $("h-off").addEventListener("pointerdown", (e) => e.stopPropagation());
  $("h-off").addEventListener("click", () => {
    sfx.click();
    if (handlers.button) handlers.button();
  });
  addEventListener("keydown", (e) => {
    if (box.hidden || hint.live || !handlers.tap || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    handlers.tap();
  });
  addEventListener("resize", () => !box.hidden && placeCard());
}
