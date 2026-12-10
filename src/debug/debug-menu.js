// The debug menu, for testing; players never see it. Turn it on with #debug or ?debug in the
// address (?debug=0 turns it off) or with 7 quick taps on the title; it then stays on in this browser. It can
// force every event, jump between zones, change the speed of time and edit the save.
import { workshopDebugGrid } from "../workshop/debug.js";
import { unlockWorkshop, wipeWorkshop } from "../workshop/store.js";
import { KEYS, forget, readJson, writeJson, writeText } from "../core/storage.js";
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { bubbleFx } from "../powerups/car-powers.js";
import { engine } from "../audio/engine-setup.js";
import { music } from "../audio/music.js";
import { sfx } from "../audio/sfx.js";
import { initAudio } from "../audio/synth.js";
import { $, makeEl } from "../core/dom.js";
import { W } from "../core/screen.js";
import { rnd } from "../core/util.js";
import { COL, PAL } from "../data/palettes.js";
import { freshSave, save, storeSave } from "../data/save.js";
import { settings } from "../data/settings.js";
import { debugEncounterGrid } from "../encounters/index.js";
import { extrasDebugGrid } from "../game/extras-a.js";
import { extrasDebugGridB } from "../game/extras-b.js";
import { spawnBird } from "../entities/birds.js";
import { WASH_HALF_LENGTH } from "../entities/carwash.js";
import { makeObstacle, makeTrafficLight } from "../entities/obstacles.js";
import { DIFFICULTY_IDS, setDifficulty } from "../game/difficulty.js";
import { UMB_MAX, UPGRADES } from "../game/economy.js";
import { resetRun } from "../game/flow.js";
import { setPause } from "../game/loop.js";
import { Y, landY } from "../game/layout.js";
import { progress } from "../game/progress-setup.js";
import {
  game,
  hint,
  player,
  run,
  shield,
  sky,
  spawn,
  taxi,
  turbo,
  tutorial,
  umbrella,
  world,
  zone,
} from "../game/state.js";
import { demoHints, forgetHints, hintCount } from "../game/hints.js";
import { showTutorialStep, startTutorial } from "../game/tutorial.js";
import { zoneBanner } from "../game/zone-progress.js";
import { tr } from "../i18n/index.js";
import { passengerDebugLine, paxSpawnStop } from "../passengers/passengers.js";
import { applyLang, showDifficulty } from "../ui/screens.js";
import { CARS, playerCar } from "../vehicles/vehicles.js";
import { DAY_LENGTH } from "../world/daylight.js";
import { rebuildScenery } from "../world/scenery.js";
import { OUTLINE_STYLES, outlineStyle } from "../render/outline.js";
import { ZONES, ZONE_CYCLE, streetOf, zoneAt, zoneStart } from "../world/zones.js";
import {
  allUnlocked,
  debugNextStep,
  debugResetUnlocks,
  debugUnlockAll,
  forgetUnlocks,
  unlockDebugLine,
} from "../progress/unlocks.js";
import { refreshFestival } from "../world/festivals.js";

// debug: force a passenger, jump to the destination, and switch the difficulty
function debugPassenger(type) {
  initAudio();
  closeDebugMenu();
  if (game.paused) setPause(false);
  debugEnsureRun();
  spawn.passengerAt = Math.max(spawn.passengerAt, run.meters + 200);
  if (type === "dest") {
    if (taxi.pax.st === "ride") {
      taxi.pax.left = 26;
      taxi.pax.box = null;
    } else paxSpawnStop();
    return;
  }
  world.obstacles = world.obstacles.filter((o) => !((o.home ?? o.lane) === 1 && o.x > player.x && o.x < W + 120));
  paxSpawnStop(type === "any" ? null : type);
}

// debug menu, for testing: hidden from players. Turn it on with ?debug in the address
// or #debug (?debug=0 turns it off) or with 7 quick taps on the title; it then stays on in this browser.
export const debug = { on: false, god: false, info: false, ts: 1 };
Object.assign(debug, readJson(KEYS.debug));
try {
  const q = new URLSearchParams(location.search).get("debug");
  if (q !== null) debug.on = q !== "0";
  if (location.hash === "#debug") debug.on = true;
} catch {}
if (!debug.on) Object.assign(debug, { god: false, info: false, ts: 1 });
const storeDebug = () => writeJson(KEYS.debug, debug);
export function initDebugState() {
  storeDebug();
}
let fpsAcc = 0,
  fpsN = 0,
  fps = 60;
export function trackFps(dt) {
  fpsAcc += dt;
  fpsN++;
  if (fpsAcc >= 0.5) {
    fps = Math.round(fpsN / fpsAcc);
    fpsAcc = 0;
    fpsN = 0;
  }
}
export function drawDebugInfo(p) {
  const m = (v) => Math.max(0, Math.round(v - run.meters)) + "M";
  const lines = [
    fps + " FPS  V " + Math.round(game.speed) + "  X" + debug.ts + (debug.god ? "  " + tr("i_god") : ""),
    tr("i_light") + " " + m(spawn.lightAt) + "  " + tr("i_wash") + " " + m(spawn.washAt),
    tr("i_wx") + " " + m(spawn.weatherAt) + "  " + tr("i_flock") + " " + m(spawn.flockAt),
    tr("i_scudo") +
      " " +
      (shield.t > 0 ? shield.t.toFixed(1) + "S" : m(spawn.shieldAt)) +
      "  " +
      tr("i_turbo") +
      " " +
      (turbo.t > 0 ? turbo.t.toFixed(1) + "S" : m(spawn.turboAt)),
    passengerDebugLine(m),
    tr("i_zone") +
      " " +
      tr("zn" + zone.current).toUpperCase() +
      " " +
      Math.round(zoneAt(run.meters)[1]) +
      "/" +
      ZONES[zone.current].len +
      "M",
  ];
  lines.forEach((s, i) => p.text(s, 4, 52 + i * 8, COL.cream, { font: "mini", outline: COL.ink }));
}
let resumeAfterDebug = false;
export function showDebugButton() {
  $("dbg-btn").hidden = !debug.on || !$("dbg").hidden || !!hint.id || hint.live; // (it would sit on the guide card)
}
function openDebugMenu() {
  resumeAfterDebug = (game.screen === "play" || game.screen === "count") && !game.paused;
  if (resumeAfterDebug) setPause(true);
  $("pause").hidden = true;
  $("dbg").hidden = false;
  showDebugButton();
  renderDebugMenu();
  $("dbg-close").focus({ preventScroll: true });
}
export function closeDebugMenu() {
  $("dbg").hidden = true;
  showDebugButton();
  if (game.paused) {
    if (resumeAfterDebug) setPause(false);
    else $("pause").hidden = false;
  }
}
// forced events need a run: start one straight away (no tutorial, no countdown) if none is going
export function debugEnsureRun() {
  if (game.screen === "count") {
    game.screen = "play";
    return;
  }
  if (game.screen === "play" || game.screen === "dying") {
    if (game.screen === "dying") {
      game.screen = "play";
      run.lives = 1;
      music.start();
    }
    return;
  }
  initAudio();
  tutorial.step = -1;
  showTutorialStep();
  resetRun();
  $("title").hidden = true;
  $("over").hidden = true;
  $("shop").hidden = true;
  game.screen = "play";
  game.speed = 90;
  music.start();
  game.lastFrameAt = performance.now();
}
// jump to the start of a zone: the run keeps its distance (and difficulty), the city around it changes
function debugGoToZone(i) {
  initAudio();
  closeDebugMenu();
  if (game.paused) setPause(false);
  debugEnsureRun();
  zone.offset = (((zoneStart(i) - run.meters) % ZONE_CYCLE) + ZONE_CYCLE) % ZONE_CYCLE;
  zone.current = zone.previous = i;
  rebuildScenery();
  run.street = streetOf(run.meters);
  world.obstacles = world.obstacles.filter((o) => o.k !== "light" && o.k !== "wash");
  spawn.flockAt = Math.max(spawn.flockAt, run.meters + 120);
  zoneBanner(i);
}
function debugSetDaytime(ph) {
  sky.dayStart = (((ph - run.meters / DAY_LENGTH) % 1) + 1) % 1;
}
function debugJumpAhead(d) {
  run.meters += d;
  sky.dayStart = (((sky.dayStart - d / DAY_LENGTH) % 1) + 1) % 1;
  spawn.flockAt = Math.max(spawn.flockAt, run.meters + 100);
  spawn.weatherAt = Math.max(spawn.weatherAt, run.meters + 60);
  spawn.lightAt = Math.max(spawn.lightAt, run.meters + 60);
  spawn.washAt = Math.max(spawn.washAt, run.meters + 60);
  spawn.shieldAt = Math.max(spawn.shieldAt, run.meters + 60);
  spawn.turboAt = Math.max(spawn.turboAt, run.meters + 60);
  spawn.passengerAt = Math.max(spawn.passengerAt, run.meters + 60);
  spawn.powerUpAt = Math.max(spawn.powerUpAt, run.meters + 60);
  spawn.eventAt = Math.max(spawn.eventAt, run.meters + 60);
}
const DEBUG_EVENTS = {
  wash: () => {
    world.obstacles = world.obstacles.filter((o) => o.k !== "light" && o.k !== "wash");
    world.obstacles.push({
      k: "wash",
      lane: player.lane,
      lf: player.lane,
      x: W + WASH_HALF_LENGTH + 30,
      hw: WASH_HALF_LENGTH,
      hit: 0,
    });
    spawn.washAt = run.meters + rnd(900, 1300);
    world.popups.push({ x: W / 2, y: 80, s: tr("washPop"), t: 1.8, c: hex("#a8dcf4"), big: 1 });
    sfx.ding();
  },
  light: () => {
    world.obstacles = world.obstacles.filter((o) => o.k !== "light" && o.k !== "wash");
    world.obstacles.push(makeTrafficLight());
    spawn.lightAt = run.meters + rnd(650, 1000);
  },
  rain: () => {
    sky.raining = !sky.raining;
    spawn.weatherAt = run.meters + 500;
    if (sky.raining) world.popups.push({ x: W / 2, y: 70, s: tr("rain"), t: 1.8, c: hex("#bcd8ff"), big: 1 });
  },
  day: () => debugSetDaytime(0.15),
  sunset: () => debugSetDaytime(0.43),
  night: () => debugSetDaytime(0.66),
  flock: () => {
    spawn.flockAt = run.meters;
  },
  gull: () => {
    spawnBird(false, true);
    const b = world.birds[world.birds.length - 1];
    b.aim = true;
    b.dropT = 0.7;
  },
  splat: () => {
    if (run.lives <= 1) return;
    run.lives--;
    const cc = playerCar();
    player.splats.push({ dx: rnd(-cc.hw * 0.6, cc.hw * 0.3) | 0, dy: -(rnd(cc.h * 0.5, cc.h * 0.85) | 0) });
    sfx.splat();
  },
  // a dropping that lands just beside the car: a close call (game/near-miss.js)
  near: () => {
    const lane = player.lane,
      x = Math.min(W - 8, player.x + playerCar().hw + 7);
    world.droppings.push({ x, y: Y.carTop - 70, vx: 0, vy: 40, big: false, star: false, lane, gy: landY(lane) });
  },
  sponge: () => world.items.push({ x: game.scroll + W + 20, k: "sponge", ph: 0, lane: player.lane }),
  cornetto: () => world.items.push({ x: game.scroll + W + 20, k: "cornetto", ph: 0, lane: player.lane }),
  coins: () => {
    for (let i = 0; i < 6; i++)
      world.items.push({ x: game.scroll + W + 20 + i * 16, k: "coin", ph: i, lane: player.lane });
  },
  scudo: () => world.items.push({ x: game.scroll + W + 20, k: "scudo", ph: 0, lane: player.lane }),
  turbo: () => world.items.push({ x: game.scroll + W + 20, k: "turbo", ph: 0, lane: player.lane }),
  umb: () => {
    umbrella.hits = 3;
    umbrella.fx = bubbleFx({ palette: PAL.bubble, seed: 4 });
    sfx.shield();
  },
};
for (const k of ["bus", "car", "moto", "kick", "dp", "hole"])
  DEBUG_EVENTS[k] = () => {
    const o = makeObstacle(k, k === "dp" ? 1 : player.lane);
    world.obstacles.push(o);
    if (k === "moto") sfx.moto();
    else if (k === "bus") sfx.busHonk();
    else if (k === "car") sfx.carHonk();
  };
function debugForceEvent(k) {
  initAudio();
  closeDebugMenu();
  if (game.paused) setPause(false);
  if (k === "tut") {
    startTutorial();
    return;
  }
  debugEnsureRun();
  DEBUG_EVENTS[k]();
}
// a save as the live game wrote it before the big update (coins, upgrades, vehicles, zones and nothing newer),
// to check by hand that old saves still load
const OLD_SAVE = {
  coins: 640,
  up: { repel: 1, wipers: 2, glass: 1, magnet: 0, piggy: 1 },
  umb: 2,
  cars: ["red", "jeep", "micro", "scoot"],
  car: "micro",
  zone: 2,
  start: 1,
};
let allArm = 0;
function debugSaveAction(k) {
  if (k === "c100" || k === "c1000") save.coins += k === "c100" ? 100 : 1000;
  else if (k === "unlock") {
    for (const u of UPGRADES) save.up[u.id] = u.cost.length;
    save.umb = UMB_MAX;
    save.cars = Object.keys(CARS);
    save.zone = ZONES.length - 1;
    unlockWorkshop();
  } else if (k === "wipe") {
    const s = freshSave();
    save.up = s.up;
    save.umb = 0;
    save.cars = s.cars;
    save.car = "red";
    save.zone = 0;
    save.start = 0;
  } else if (k === "tut") {
    tutorial.seen = false;
    forget(KEYS.tutorial);
  } else if (k === "best") {
    game.best = 0;
    forget(KEYS.best);
  } else if (k === "old") {
    // a save as the live game wrote it before this update (coins, upgrades, cars, zones, no new keys): reload with it
    forget(KEYS.progress, KEYS.workshop, KEYS.records, KEYS.difficulty, KEYS.vibration, KEYS.hints);
    writeJson(KEYS.save, OLD_SAVE);
    writeText(KEYS.best, "2150");
    writeText(KEYS.tutorial, "1");
    location.reload();
    return;
  } else if (k === "all") {
    // no confirm() (blocked in some frames): the first tap arms the button, a second tap within 3 s wipes
    if (performance.now() - allArm > 3000) {
      allArm = performance.now();
      sfx.click();
      renderDebugMenu();
      return;
    }
    allArm = 0;
    Object.assign(save, freshSave());
    game.best = 0;
    tutorial.seen = false;
    progress.reset();
    forgetUnlocks();
    wipeWorkshop();
    forgetHints();
    forget(KEYS.save, KEYS.best, KEYS.tutorial);
  }
  storeSave();
  initAudio();
  sfx.buy();
  applyLang();
  renderDebugMenu();
}
export function renderDebugMenu() {
  const list = $("dbg-list"),
    top = list.scrollTop;
  list.textContent = "";
  const grid = (title, btns, hint, cols) => {
    list.append(makeEl("h3", "", title));
    if (hint) list.append(makeEl("p", "dhint", hint));
    const g = makeEl("div", "dgrid");
    if (cols) g.style.gridTemplateColumns = "repeat(" + cols + ",minmax(0,1fr))";
    for (const [text, fn, on] of btns) {
      const b = makeEl("button", "dbtn" + (on ? " on" : ""), text);
      b.addEventListener("click", fn);
      g.append(b);
    }
    list.append(g);
  };
  const tog = (key) => () => {
    debug[key] = !debug[key];
    storeDebug();
    sfx.click();
    renderDebugMenu();
  };
  // grouped: the run, what happens on the road, sound, saves and progress
  const sect = (k) => list.append(makeEl("h2", "dsect", tr(k)));
  sect("dsRun");
  grid(tr("dgCheat"), [
    [tr("dgGod"), tog("god"), debug.god],
    [tr("dgInfo"), tog("info"), debug.info],
  ]);
  grid(
    tr("dgSpeed"),
    [0.5, 1, 2, 4].map((v) => [
      String(v).replace(".", settings.lang === "it" ? "," : ".") + "x",
      () => {
        debug.ts = v;
        storeDebug();
        sfx.click();
        renderDebugMenu();
      },
      debug.ts === v,
    ]),
    "",
    4,
  );
  grid(
    tr("dgJump"),
    [250, 1000].map((d) => [
      "+" + d + " m",
      () => {
        closeDebugMenu();
        debugEnsureRun();
        debugJumpAhead(d);
        sfx.pick();
      },
    ]),
  );
  grid(
    tr("dgZone"),
    ZONES.map((z, i) => [
      tr("zn" + i),
      () => debugGoToZone(i),
      zone.current === i && (game.screen === "play" || game.screen === "dying"),
    ]),
    tr("dgZoneHint"),
    2,
  );
  grid(
    tr("dgDiff"),
    DIFFICULTY_IDS.map((d) => [
      tr("df_" + d),
      () => {
        setDifficulty(d);
        showDifficulty();
        sfx.click();
        renderDebugMenu();
      },
      settings.difficulty === d,
    ]),
    tr("dgDiffHint"),
    3,
  );
  grid(
    tr("dgOutline"),
    OUTLINE_STYLES.map((o, i) => [
      tr("dgOut_" + o.id),
      () => {
        outlineStyle.i = i;
        sfx.click();
        renderDebugMenu();
      },
      outlineStyle.i === i,
    ]),
    tr("dgOutlineHint"),
    3,
  );
  sect("dsRoad");
  grid(
    tr("dgEvents"),
    [
      "wash",
      "light",
      "rain",
      "day",
      "sunset",
      "night",
      "bus",
      "car",
      "moto",
      "kick",
      "dp",
      "hole",
      "flock",
      "gull",
      "splat",
      "near",
      "sponge",
      "cornetto",
      "coins",
      "scudo",
      "turbo",
      "umb",
      "tut",
    ].map((k) => [tr("ev_" + k), () => debugForceEvent(k)]),
    tr("dgEvHint"),
  );
  debugEncounterGrid(grid);
  extrasDebugGrid(grid);
  extrasDebugGridB(grid);
  const [hintsSeen, hintsAll] = hintCount();
  grid(
    tr("dgHints") + " · " + hintsSeen + "/" + hintsAll,
    [
      [
        tr("dh_all"),
        () => {
          closeDebugMenu();
          demoHints();
        },
      ],
      [
        tr("dh_reset"),
        () => {
          forgetHints();
          sfx.buy();
          renderDebugMenu();
        },
      ],
    ],
    tr("dgHintsHint"),
    2,
  );
  grid(
    tr("dgPax"),
    [
      ["any", "ev_pax"],
      ["nonna", "pxn_nonna"],
      ["turista", "pxn_turista"],
      ["tifoso", "pxn_tifoso"],
      ["influencer", "pxn_influencer"],
      ["politico", "pxn_politico"],
      ["pellegrino", "pxn_pellegrino"],
      ["dest", "ev_paxDest"],
    ].map(([k, l]) => [tr(l), () => debugPassenger(k)]),
    tr("dgPaxHint"),
  );
  sect("dsSound");
  grid(
    engine.L("dgEng"),
    engine.ids().map((id) => [
      tr("n_" + id) || engine.L(id),
      () => {
        initAudio();
        engine.demo(id);
      },
    ]),
    engine.L("dgEngHint"),
    2,
  );
  grid(
    tr("dgSplat"),
    [
      ["dgSplatCar", () => sfx.splat(false)],
      ["dgSplatBig", () => sfx.splat(true)],
      ["dgSplatNear", () => sfx.roadSplat(1, 0.3)],
      ["dgSplatFar", () => sfx.roadSplat(0.1, -0.8)],
    ].map(([k, f]) => [
      tr(k),
      () => {
        initAudio();
        f();
      },
    ]),
    tr("dgSplatHint"),
    2,
  );
  sect("dsSave");
  grid(tr("dgSave") + " · " + save.coins, [
    ["+100", () => debugSaveAction("c100")],
    ["+1000", () => debugSaveAction("c1000")],
    [tr("sv_unlock"), () => debugSaveAction("unlock")],
    [tr("sv_wipe"), () => debugSaveAction("wipe")],
    [tr("sv_tut"), () => debugSaveAction("tut")],
    [tr("sv_best"), () => debugSaveAction("best")],
    [tr("sv_old"), () => debugSaveAction("old")],
    [
      performance.now() - allArm < 3000 ? tr("sv_allQ") : tr("sv_all"),
      () => debugSaveAction("all"),
      performance.now() - allArm < 3000,
    ],
  ]);
  progress.dbg(grid);
  // the city's ladder (progress/unlocks.js): everything open, back to the start, or one step up
  const city = (fn) => () => {
    fn();
    refreshFestival();
    applyLang();
    sfx.click();
    renderDebugMenu();
  };
  grid(
    tr("dgCity") + " · " + unlockDebugLine(),
    [
      [tr("dbu_all"), city(() => debugUnlockAll(!allUnlocked())), allUnlocked()],
      [tr("dbu_reset"), city(debugResetUnlocks)],
      [tr("dbu_step"), city(debugNextStep)],
    ],
    tr("dgCityHint"),
    3,
  );
  workshopDebugGrid(grid);
  grid("", [
    [
      tr("dgOff"),
      () => {
        debug.on = false;
        debug.god = false;
        debug.info = false;
        debug.ts = 1;
        storeDebug();
        closeDebugMenu();
      },
    ],
  ]);
  list.scrollTop = top;
}
// 7 quick taps on the title turn the menu on and open it
let titleTaps = 0,
  titleTapT = 0;
export function initDebugMenu() {
  document.querySelector("#title h1").addEventListener("pointerdown", () => {
    const n = performance.now();
    titleTaps = n - titleTapT < 600 ? titleTaps + 1 : 1;
    titleTapT = n;
    if (titleTaps >= 7) {
      titleTaps = 0;
      debug.on = true;
      storeDebug();
      initAudio();
      sfx.combo();
      openDebugMenu();
    }
  });
  $("dbg-btn").addEventListener("pointerdown", (e) => e.stopPropagation());
  $("dbg-btn").addEventListener("click", (e) => {
    e.stopPropagation();
    openDebugMenu();
  });
  $("dbg-close").addEventListener("click", closeDebugMenu);
  // keep taps in the panel away from the steering (which captures the pointer during a run)
  $("dbg").addEventListener("pointerdown", (e) => e.stopPropagation());
  showDebugButton();
}
