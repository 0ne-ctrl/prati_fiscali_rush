// Rain: it comes and goes along the run, makes the car slide (see update.js) and, when heavy,
// slowly washes splats off the windscreen.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { rainSound } from "../audio/ambience.js";
import { sfx } from "../audio/sfx.js";
import { W } from "../core/screen.js";
import { random, rnd } from "../core/util.js";
import { COL } from "../data/palettes.js";
import { Y } from "../game/layout.js";
import { game, player, run, sky, spawn, world } from "../game/state.js";
import { tr } from "../i18n/index.js";
import { announce } from "../game/alerts.js";
import { updateDaylight } from "./daylight.js";
import { isXmas } from "../render/xmas.js";
import { dareOn, dareWeather } from "../game/dares.js";
import { festivalWeather } from "./festivals.js";

/** How loud the rain loop should be: snow (the Christmas version) is quieter than rain. */
export const rainLevel = () => (isXmas() ? sky.rain * 0.3 : sky.rain);

export function updateWeather(dt, playing) {
  // weather and time of day; a dare (endless rain) or a festival (no rain on Ferragosto) can decide it instead
  const forced = dareWeather() ?? festivalWeather();
  if (forced !== null && game.screen !== "title") sky.raining = forced;
  else if (playing && run.meters >= spawn.weatherAt) {
    sky.raining = !sky.raining && random() < 0.6;
    spawn.weatherAt = run.meters + (sky.raining ? rnd(350, 600) : rnd(450, 800));
    // (an event alert, game/alerts.js; the old banner with alerts off)
    if (sky.raining && !announce("rain"))
      world.popups.push({ x: W / 2, y: 70, s: tr("rain"), t: 1.8, c: hex("#bcd8ff"), big: 1 });
  }
  if (game.screen === "title") sky.raining = false;
  sky.rain += ((sky.raining ? 1 : 0) - sky.rain) * Math.min(1, dt * 0.6);
  rainSound(rainLevel());
  if (playing && sky.rain > 0.7 && run.lives < run.maxLives && player.splats.length && !dareOn("wipers")) {
    run.rainWashT -= dt;
    if (run.rainWashT <= 0) {
      run.rainWashT = 7;
      run.lives++;
      player.splats.pop();
      world.popups.push({ x: player.x, y: Y.carTop - 34, s: tr("rainwash"), t: 1.4, c: COL.glassL });
      sfx.plop();
    }
  }
  updateDaylight();
  if (playing) {
    const nm = sky.night > 0.6 ? "night" : sky.sunset > 0.5 ? "sunset" : "day";
    if (sky.phase && nm !== sky.phase && nm !== "day")
      world.popups.push({ x: W / 2, y: 96, s: tr(nm), t: 1.6, c: COL.cream });
    sky.phase = nm;
  }
}
