// Controls: drag left and right to steer, swipe up or down to change lane, a firm swipe forward while waiting at a
// red light runs it (right arrow twice on a keyboard, encounters/red-run.js); arrow keys or WASD on a
// keyboard, P or Escape to pause (on a phone: the pause button under the HUD, wired in ui/screens.js), the space bar
// or H for the horn once bought (on a phone: the horn button on the right, ui/horn-button.js).
import { sfx } from "../audio/sfx.js";
import { W, cab } from "../core/screen.js";
import { clamp } from "../core/util.js";
import { redRunDrag, redRunKey } from "../encounters/red-run.js";
import { honkHorn } from "../powerups/horn.js";
import { setPause } from "./loop.js";
import { game, hint, player } from "./state.js";

function setLane(l) {
  if (player.lane !== l && !game.paused && (game.screen === "play" || game.screen === "count")) {
    player.lane = l;
    sfx.lane();
  }
}
// Every finger on the screen is followed on its own (pointer id -> where it was last seen and where its swipe
// began), so one thumb can steer while the other swipes between the lanes: neither takes the controls from the other.
const fingers = new Map();
export function initInput() {
  cab.addEventListener("pointerdown", (e) => {
    if (game.screen !== "play" && game.screen !== "count") return;
    fingers.set(e.pointerId, { lx: e.clientX, ly: e.clientY, sx0: e.clientX, sy0: e.clientY });
    try {
      cab.setPointerCapture(e.pointerId);
    } catch {}
  });
  cab.addEventListener("pointermove", (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    // while a hint card is up or the game is paused the car stays where it is, whatever the fingers still on the
    // screen do (they are re-anchored, so a drag during the pause does not jump the car on Resume)
    if (hint.id || game.paused) {
      player.ftx = null;
      f.lx = f.sx0 = e.clientX;
      f.ly = f.sy0 = e.clientY;
      return;
    }
    // the finger moves a target; the car heads for it at keyboard speed (see updateSteering)
    const move = (((e.clientX - f.lx) * W) / cab.clientWidth) * 1.5;
    // a firm push forward at a red runs it (encounters/red-run.js); the up and down part tells it from a lane swipe
    redRunDrag(f, move, (((e.clientY - f.ly) * W) / cab.clientWidth) * 1.5, e.timeStamp);
    f.ly = e.clientY;
    if (player.ftx === null) player.ftx = player.tx;
    player.ftx = clamp(player.ftx + move, 24, W - 24);
    f.lx = e.clientX;
    const dy = e.clientY - f.sy0,
      dx = e.clientX - f.sx0;
    if (Math.abs(dy) > 26 && Math.abs(dy) > Math.abs(dx) * 1.2) {
      setLane(dy < 0 ? 1 : 0);
      f.sy0 = e.clientY;
      f.sx0 = e.clientX;
    }
  });
  const endDrag = (e) => fingers.delete(e.pointerId);
  cab.addEventListener("pointerup", endDrag);
  cab.addEventListener("pointercancel", endDrag);
  addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      game.steerKey = -1;
      e.preventDefault();
    }
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      if (!e.repeat) redRunKey(e.timeStamp); // twice quickly at a red runs it
      game.steerKey = 1;
      e.preventDefault();
    }
    if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
      setLane(1);
      e.preventDefault();
    }
    if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
      setLane(0);
      e.preventDefault();
    }
    if ((e.key === "h" || e.key === "H") && !e.repeat) honkHorn();
    // the space bar: the horn on the road. Never the browser's own use of it there (scrolling, or pressing whatever
    // button has the focus, such as the pause button just used). Space also closes a guide card (ui/guide-card.js):
    // that press never honks too, whichever listener hears it first (a card up means no horn, hornUsable; a card
    // closed first has marked the key as used).
    if (e.key === " " && (game.screen === "play" || game.screen === "count") && !game.paused) {
      const usedByCard = e.defaultPrevented;
      e.preventDefault();
      if (!e.repeat && !usedByCard) honkHorn();
    }
    // (P with Caps Lock on too, and during the 3-2-1 as well as on the road)
    if (
      (e.key === "p" || e.key === "P" || e.key === "Escape") &&
      (game.screen === "play" || game.screen === "count" || game.paused)
    )
      setPause(!game.paused);
  });
  // a key still held when the window loses the keyboard never sends its "key up": let go of the steering for it
  addEventListener("blur", () => {
    game.steerKey = 0;
  });
  addEventListener("keyup", (e) => {
    // (a button with the focus is pressed when Space comes up: not on the road, where Space is the horn)
    if (e.key === " " && (game.screen === "play" || game.screen === "count") && !game.paused) e.preventDefault();
    if ((e.key === "ArrowLeft" || e.key === "a" || e.key === "A") && game.steerKey < 0) game.steerKey = 0;
    if ((e.key === "ArrowRight" || e.key === "d" || e.key === "D") && game.steerKey > 0) game.steerKey = 0;
  });
}
