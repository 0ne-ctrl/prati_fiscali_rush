// The frame loop (update, then draw, every animation frame) and pausing.
import { rainSound } from "../audio/ambience.js";
import { engine } from "../audio/engine-setup.js";
import { music } from "../audio/music.js";
import { $ } from "../core/dom.js";
import { clamp } from "../core/util.js";
import { save } from "../data/save.js";
import { debug, trackFps } from "../debug/debug-menu.js";
import { redLight } from "../entities/obstacles.js";
import { game, hint, sky, turbo } from "./state.js";
import { update } from "./update.js";
import { draw } from "../render/frame.js";
import { playerCar } from "../vehicles/vehicles.js";

export function frame(now) {
  // never negative: a run started from a button resets "last" to a time later than this frame's
  const dt = clamp((now - game.lastFrameAt) / 1000, 0, 0.05);
  game.lastFrameAt = now;
  trackFps(dt);
  engine.tick(dt * (debug.ts || 1), {
    st: game.screen,
    speed: game.speed,
    paused: game.paused || !!hint.id,
    turbo: turbo.t > 0,
    car: save.car,
    bike: playerCar().bike,
    stopped: !!(redLight() && redLight().stopped),
  });
  // debug speed: several normal-sized steps per frame, so nothing passes through anything at 4x
  // a first-time hint card stands the run still until it is closed (game/hints.js)
  if (!game.paused && !hint.id) {
    if (debug.ts === 1) update(dt);
    else {
      let left = dt * debug.ts;
      while (left > 1e-6) {
        const s = Math.min(left, 0.025);
        update(s);
        left -= s;
      }
    }
  }
  draw();
  showPauseButton();
  requestAnimationFrame(frame);
}
// the on-screen pause button: there only while the car is on the road and the game is running
const pauseBtn = $("pausebtn");
function showPauseButton() {
  const hide = game.paused || !!hint.id || (game.screen !== "play" && game.screen !== "count");
  if (pauseBtn.hidden !== hide) pauseBtn.hidden = hide;
}
export function setPause(v) {
  setTimeout(() => rainSound(sky.rain), 0);
  music.setPaused(v);
  game.paused = v;
  $("pause").hidden = !v;
  if (v) $("resume").focus({ preventScroll: true });
  else game.lastFrameAt = performance.now();
}
