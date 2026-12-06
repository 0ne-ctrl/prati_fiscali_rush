import { rainSound } from "../audio/ambience.js";
import { engine } from "../audio/engine-setup.js";
import { music } from "../audio/music.js";
import { audio } from "../audio/synth.js";
import { $ } from "../core/dom.js";
import { clamp } from "../core/util.js";
import { save } from "../data/save.js";
import { debug, trackFps } from "../debug/debug-menu.js";
import { redLight } from "../entities/obstacles.js";
import { game, sky, turbo } from "./state.js";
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
    paused: game.paused,
    turbo: turbo.t > 0,
    car: save.car,
    bike: playerCar().bike,
    stopped: !!(redLight() && redLight().stopped),
  });
  // debug speed: several normal-sized steps per frame, so nothing passes through anything at 4x
  if (!game.paused) {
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
  requestAnimationFrame(frame);
}
export function setPause(v) {
  setTimeout(() => rainSound(sky.rain), 0);
  if (audio.ctx && music.playing) audio.musicBus.gain.setTargetAtTime(v ? 0 : 0.5, audio.ctx.currentTime, 0.05);
  game.paused = v;
  $("pause").hidden = !v;
  if (v) $("resume").focus({ preventScroll: true });
  else game.lastFrameAt = performance.now();
}
