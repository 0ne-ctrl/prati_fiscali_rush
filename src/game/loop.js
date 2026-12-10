// The frame loop (update, then draw, every animation frame) and pausing.
import { rainSound } from "../audio/ambience.js";
import { engine } from "../audio/engine-setup.js";
import { music } from "../audio/music.js";
import { $ } from "../core/dom.js";
import { view } from "../core/screen.js";
import { clamp } from "../core/util.js";
import { save } from "../data/save.js";
import { debug, trackFps } from "../debug/debug-menu.js";
import { redLight } from "../entities/obstacles.js";
import { game, hint, player, turbo } from "./state.js";
import { STEER_SPEED, update } from "./update.js";
import { draw } from "../render/frame.js";
import { guideTimeScale } from "../ui/guide-card.js";
import { showHornButton } from "../ui/horn-button.js";
import { playerCar } from "../vehicles/vehicles.js";
import { rainLevel } from "../world/weather.js";

export function frame(now) {
  // never negative: a run started from a button resets "last" to a time later than this frame's
  // (up to a tenth of a second: below 10 frames a second the game slows down instead of jumping)
  const dt = clamp((now - game.lastFrameAt) / 1000, 0, 0.1);
  game.lastFrameAt = now;
  // Whatever goes wrong in a frame, the next one is still asked for: a fault somewhere in the rules, the sound or
  // the drawing costs that frame, never the whole game (it used to stand still for good, until the page was reloaded).
  try {
    trackFps(dt);
    engine.tick(dt * (debug.ts || 1), {
      st: game.screen,
      speed: game.speed,
      paused: game.paused || !!hint.id,
      turbo: turbo.t > 0,
      car: save.car,
      bike: playerCar().bike,
      stopped: !!(redLight() && redLight().stopped),
      x: player.x,
      lane: player.lf,
      steerMax: STEER_SPEED * playerCar().steer,
    });
    step(dt);
    drawUnlessStill();
  } catch (err) {
    reportFault(err);
  }
  showPauseButton();
  showHornButton();
  requestAnimationFrame(frame);
}
function step(dt) {
  // a first-time hint card stands the run still until it is closed (game/hints.js)
  if (game.paused || hint.id) return;
  // The rules advance in steps of at most 1/40 s: several per frame when the phone is slow or the debug speed is up,
  // so a fast dropping never passes through the car between two frames.
  // (just after a guide card the run goes slower for a moment, ui/guide-card.js)
  let left = dt * (debug.ts || 1) * guideTimeScale();
  while (left > 1e-6) {
    const s = Math.min(left, 0.025);
    update(s);
    left -= s;
  }
}
// While the game stands still (paused, or a guide card open) the picture does not change: it is drawn again only
// when it might have, after a resize, while the guide's arrow bobs, and a couple of times a second for anything else
// (a setting changed from the pause screen), instead of 60 times a second. That saves the battery.
let stillDrawn = null;
function drawUnlessStill() {
  if (!game.paused && !hint.id) {
    stillDrawn = null;
    draw();
    return;
  }
  const now = performance.now(),
    key = view.sizeNo + "|" + hint.id + "|" + Math.floor(now / (hint.id && hint.x !== null ? 140 : 500));
  if (key === stillDrawn) return;
  stillDrawn = key;
  draw();
}
// a fault is written to the console, the first few times only so a repeating one cannot flood it
let faults = 0;
function reportFault(err) {
  if (faults++ < 5) console.error("Prati Fiscali Rush: frame fault", err);
}
// the on-screen pause button: there only while the car is on the road and the game is running
const pauseBtn = $("pausebtn");
function showPauseButton() {
  const hide = game.paused || !!hint.id || (game.screen !== "play" && game.screen !== "count");
  if (pauseBtn.hidden !== hide) pauseBtn.hidden = hide;
}
export function setPause(v) {
  setTimeout(() => rainSound(rainLevel()), 0);
  music.setPaused(v);
  game.paused = v;
  $("pause").hidden = !v;
  // a guide card open when the game pauses (the app sent to the background) waits under the pause screen, unseen
  $("hint").style.visibility = v ? "hidden" : "";
  if (v) $("resume").focus({ preventScroll: true });
  else game.lastFrameAt = performance.now();
}
