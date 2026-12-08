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
 *  live          a lesson card (the run goes on) rather than a hint (the run stands still)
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
  live = false,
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
  box.hidden = false;
  pointGuideArrow(at);
  showDebugButton();
  if (!quiet) sfx.ding();
}

/** Moves the arrow (a lesson's thing moves with the run); the card follows to the other half of the screen. */
export function pointGuideArrow(at) {
  hint.x = !at || at.x === null ? null : Math.round(Math.max(10, Math.min(W - 10, at.x)));
  hint.y = at ? Math.round(at.y) : 0;
  placeCard();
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
  hint.live = false;
  handlers.button = handlers.tap = null;
  box.hidden = true;
  box.classList.remove("live");
  showDebugButton();
}

/** The footer text of a hint card ("Tap to continue") or of a lesson ("Your turn" and the progress). */
export const stopFoot = () => tr("hintTap");
export const liveFoot = (progress = "") => tr("lessonGo") + (progress ? " · <b>" + progress + "</b>" : "");

// The card goes on the other half of the screen from the arrow, so it never hides what it explains: under the
// HUD (and the pause button's row) for things on the road, just above the road for things in the sky.
let lastTop = "";
function placeCard() {
  const u = cab.clientWidth / W;
  const upper = hint.x !== null && hint.y < view.H * 0.45;
  const top = upper ? Math.round(Math.max(hint.y + 26, view.H * 0.42) * u) + "px" : Math.round(50 * u) + "px";
  if (top !== lastTop || card.style.top !== top) card.style.top = lastTop = top;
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
