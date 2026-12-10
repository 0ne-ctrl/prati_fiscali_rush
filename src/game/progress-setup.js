// Connects the progress feature (daily missions, trophies, statistics: src/progress/) to
// this game. Progress knows nothing about the game's modules: it is handed the few things it needs here, and it
// hears about bosses, events and power-ups through the announcements in core/events.js.
import * as BURST from "../../third_party/pixelfx/src/fx/pickups/collect-burst.js";
import { buzz } from "../device/device.js";
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { makeProgress } from "../progress/progress.js";
import { sfx } from "../audio/sfx.js";
import { initAudio } from "../audio/synth.js";
import { $ } from "../core/dom.js";
import { W } from "../core/screen.js";
import { random } from "../core/util.js";
import { PAL } from "../data/palettes.js";
import { save, storeSave } from "../data/save.js";
import { settings } from "../data/settings.js";
import { renderDebugMenu } from "../debug/debug-menu.js";
import { UPGRADES } from "./economy.js";
import { addFx, game, nearMiss, run, sky, tutorial, world, zone } from "./state.js";
import { tr } from "../i18n/index.js";
import { showWallet } from "../ui/screens.js";
import { CARS } from "../vehicles/vehicles.js";
import { ZONES } from "../world/zones.js";
import { FEST_TXP } from "../i18n/fest-strings.js";
import { album, stickerCount } from "../progress/stickers.js";
import { cityGoal, cityGoalCheck, cityMissionDone, initUnlocks, stepsLeft, unlocked } from "../progress/unlocks.js";
import { refreshFestival } from "../world/festivals.js";
import { goalText } from "../ui/city-news.js";

// player progress (daily missions, trophies, statistics): see progress.js
export let progress = null;
export function initProgress() {
  progress = makeProgress({
    lang: () => settings.lang,
    xmas: () => settings.xmas,
    // feature group B: a festival's wording, and how many Rome stickers the album holds
    words: (k) => settings.fest && FEST_TXP[settings.fest][settings.lang][k],
    album: () => stickerCount(album),
    // the city's ladder (progress/unlocks.js): it counts the lifetime runs and metres; the first time this version
    // runs it looks at the save to tell a player who already knew the game (everything open at once)
    loaded: (P) => {
      initUnlocks({
        stats: () => P.s,
        history: () => ({
          runs: P.s.runs,
          m: P.s.m,
          best: Math.max(game.best, P.s.best),
          trophies: Object.values(P.tr).reduce((a, n) => a + (n | 0), 0),
          missions: P.s.missions,
          zone: save.zone | 0,
          upgrades: UPGRADES.reduce((a, u) => a + (save.up[u.id] | 0), 0),
          cars: save.cars.length,
        }),
      });
      refreshFestival(); // (the festivals are on the ladder too)
    },
    unlocked,
    stepsLeft,
    // the city's challenge, with its words (ui/city-news.js), for the Progress screen
    cityGoal: () => {
      const g = cityGoal();
      return g && { ...g, text: goalText(g).charAt(0).toUpperCase() + goalText(g).slice(1) };
    },
    cityGoalCheck,
    cityMissionDone,
    state: () => ({
      st: game.screen,
      tut: tutorial.step,
      meters: run.meters,
      dodged: run.dodged,
      runCoins: run.coins,
      cornetti: run.maritozzi,
      streak: run.streak,
      nearCombo: nearMiss.combo,
      lives: run.lives,
      maxLives: run.maxLives,
      score: Math.floor(run.meters) + run.bonus,
      zone: zone.current,
      car: save.car,
      night: sky.night,
      rain: sky.rain,
      diff: settings.difficulty,
    }),
    addCoins: (n) => {
      save.coins += n;
      storeSave();
      showWallet();
      if (game.screen === "over") $("o-wallet").textContent = save.coins;
    },
    toast: (s, c, big) => world.popups.push({ x: W / 2, y: big ? 118 : 124, s, t: 2.4, c: hex(c) }),
    celebrate: (big) => {
      addFx(BURST, { x: W / 2, y: 120, palette: PAL.gold, seed: (random() * 99) | 0 });
      if (big) sfx.fanfare();
      else sfx.combo();
      buzz(big ? "big" : "pick");
    },
    snd: (k) => {
      initAudio();
      sfx[k]();
    },
    zoneName: (i) => tr("zn" + i),
    zoneCount: ZONES.length,
    reached: () => save.zone | 0,
    allCars: () => Object.keys(CARS).every((id) => save.cars.includes(id)),
    allUpgrades: () => UPGRADES.every((u) => save.up[u.id] >= u.cost.length),
    carName: (id) => (CARS[id] ? tr("n_" + id) : id),
    best: () => game.best,
    refresh: () => showWallet(),
    dbgRefresh: () => renderDebugMenu(),
  });
}
// how the features talk to each other: bosses, events and power-ups feed the missions, trophies and
// statistics, and the phone buzzes on the big moments
export function initFeatureLinks() {
  document.addEventListener("pfr:boss", (e) => {
    const d = e.detail || {};
    if (d.ph === "win") {
      progress.ev("boss", 1, d);
      buzz("big");
    } else if (d.ph === "start") buzz("crash");
  });
  document.addEventListener("pfr:event", (e) => {
    const d = e.detail || {};
    if (d.ph === "end") progress.ev("events");
  });
  document.addEventListener("pfr:power", (e) => {
    const d = e.detail || {};
    progress.ev(d.k);
    buzz("pick");
  });
}
