// The horn button on the game picture (the rules are in powerups/horn.js). It sits on the right, over the shop
// fronts just above the pavement: within reach of the right thumb but off the road where the fingers steer. It
// reacts on the touch itself (pointerdown), and stops it there, so pressing it never starts a steering drag and a
// thumb that is already steering keeps steering. A drag that starts elsewhere and slides over it never presses it
// (that finger belongs to the game picture). While recharging, a dark shutter covers it from the top and slides
// up as it fills.
import { $ } from "../core/dom.js";
import { W, cab } from "../core/screen.js";
import { dropHint, hintClosable } from "../game/hints.js";
import { game, hint, tutorial } from "../game/state.js";
import { hornCharge, honkHorn } from "../powerups/horn.js";
import { dareOn } from "../game/dares.js";
import { hornOwned } from "../data/save.js";

const btn = $("hornbtn");
let shownCharge = -1;

export function initHornButton() {
  btn.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    e.preventDefault();
    // the card that points at the button: pressing the button is the obvious answer, so it closes the card
    if (hint.id === "hornBtn") {
      if (hintClosable()) dropHint();
      return;
    }
    if (honkHorn()) {
      btn.classList.remove("honk");
      void btn.offsetWidth; // restart the press animation
      btn.classList.add("honk");
    }
  });
  // the press animation must end, or it would keep winning over the "ready again" flash (same CSS weight)
  btn.addEventListener("animationend", () => btn.classList.remove("honk"));
  // no click, context menu or long-press callout on a phone
  btn.addEventListener("click", (e) => e.preventDefault());
  btn.addEventListener("contextmenu", (e) => e.preventDefault());
}

/** Called every frame: shown during a run on the road once bought (and while its own hint card points at it). */
export function showHornButton() {
  const onRoad = game.screen === "play" && tutorial.step < 0 && !game.paused && hornOwned(); // (bought in the shop)
  const hide = !onRoad || (!!hint.id && hint.id !== "hornBtn");
  if (btn.hidden !== hide) btn.hidden = hide;
  if (hide) return;
  // the "broken horn" dare (game/dares.js): the button is there, taped up, and only wheezes
  const broke = dareOn("horn");
  if (btn.classList.contains("broke") !== broke) btn.classList.toggle("broke", broke);
  const c = Math.round(hornCharge() * 100) / 100;
  if (c !== shownCharge) {
    btn.style.setProperty("--cd", String(c));
    btn.classList.toggle("rdy", c === 0);
    shownCharge = c;
  }
}

/** Where the button is in frame pixels (the middle of its top edge), for the hint's arrow; null if not shown. */
export function hornButtonAt() {
  if (btn.hidden) return null;
  const r = btn.getBoundingClientRect(),
    c = cab.getBoundingClientRect(),
    u = c.width / W;
  return { x: (r.left + r.width / 2 - c.left) / u, y: (r.top - c.top) / u - 2 };
}
