// Controls: drag left and right to steer, swipe up or down to change lane; arrow keys or WASD on a
// keyboard, P or Escape to pause (on a phone: the pause button under the HUD, wired in ui/screens.js).
import { sfx } from "../audio/sfx.js";
import { W, cab } from "../core/screen.js";
import { clamp } from "../core/util.js";
import { setPause } from "./loop.js";
import { game, hint, player } from "./state.js";

function setLane(l) {
  if (player.lane !== l && (game.screen === "play" || game.screen === "count")) {
    player.lane = l;
    sfx.lane();
  }
}
let drag = null,
  lx = 0,
  sx0 = 0,
  sy0 = 0;
export function initInput() {
  cab.addEventListener("pointerdown", (e) => {
    if (game.screen !== "play" && game.screen !== "count") return;
    drag = e.pointerId;
    lx = e.clientX;
    sx0 = e.clientX;
    sy0 = e.clientY;
    try {
      cab.setPointerCapture(e.pointerId);
    } catch {}
  });
  cab.addEventListener("pointermove", (e) => {
    if (drag !== e.pointerId) return;
    // while a hint card is up the car stays where it is, whatever the finger still on the screen does
    if (hint.id) {
      player.ftx = null;
      lx = sx0 = e.clientX;
      sy0 = e.clientY;
      return;
    }
    // the finger moves a target; the car heads for it at keyboard speed (see updateSteering)
    if (player.ftx === null) player.ftx = player.tx;
    player.ftx = clamp(player.ftx + (((e.clientX - lx) * W) / cab.clientWidth) * 1.5, 24, W - 24);
    lx = e.clientX;
    const dy = e.clientY - sy0,
      dx = e.clientX - sx0;
    if (Math.abs(dy) > 26 && Math.abs(dy) > Math.abs(dx) * 1.2) {
      setLane(dy < 0 ? 1 : 0);
      sy0 = e.clientY;
      sx0 = e.clientX;
    }
  });
  const endDrag = (e) => {
    if (drag === e.pointerId) drag = null;
  };
  cab.addEventListener("pointerup", endDrag);
  cab.addEventListener("pointercancel", endDrag);
  addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      game.steerKey = -1;
      e.preventDefault();
    }
    if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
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
    if ((e.key === "p" || e.key === "Escape") && (game.screen === "play" || game.paused)) setPause(!game.paused);
  });
  addEventListener("keyup", (e) => {
    if ((e.key === "ArrowLeft" || e.key === "a" || e.key === "A") && game.steerKey < 0) game.steerKey = 0;
    if ((e.key === "ArrowRight" || e.key === "d" || e.key === "D") && game.steerKey > 0) game.steerKey = 0;
  });
}
