// Encounters: the zone bosses and the special road events (derby, strike, market). This module
// decides when one starts and runs whichever is on; boss.js and road-events.js hold their rules, the *-draw.js
// files their pictures. It also runs the side street's traffic at red lights (red-run.js).
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { initAudio } from "../audio/synth.js";
import { W, fill, painter } from "../core/screen.js";
import { rnd } from "../core/util.js";
import { COL } from "../data/palettes.js";
import { closeDebugMenu, debug, debugEnsureRun } from "../debug/debug-menu.js";
import { drawBoss, drawBossWarn } from "./boss-draw.js";
import { BOSS_LEAD_IN, bossComesInZone, startBoss, updateBoss } from "./boss.js";
import { pickEventKind } from "./city-events.js";
import { drawPickets } from "./road-events-draw.js";
import { resetRedRun, updateRedRun } from "./red-run.js";
import { EVENT_LENGTH, endEvent, startEvent, updateEvent } from "./road-events.js";
import { setPause } from "../game/loop.js";
import {
  bossFight,
  game,
  player,
  powerUps,
  roadEvent,
  run,
  spawn,
  taxi,
  tutorial,
  world,
  zone,
} from "../game/state.js";
import { tr } from "../i18n/index.js";
import { POWER_UPS, powerUpT, spawnRoadPowerUp, updateRoadPowerUps } from "../powerups/road-powerups.js";
import { refillHorn } from "../powerups/horn.js";
import { drawCaffe } from "../render/powerups.js";
import { ZONES, ZONE_CYCLE, zoneAt } from "../world/zones.js";
import { unlocked } from "../progress/unlocks.js";

export function resetEncounters() {
  bossFight.boss = null;
  bossFight.visit = "";
  roadEvent.current = null;
  spawn.eventAt = rnd(1250, 1650);
  nextEvent = null;
  spawn.powerUpAt = rnd(420, 680);
  for (const k in powerUpT) powerUpT[k] = 0;
  powerUps.hornRing = 0;
  powerUps.coffeeT = 0;
  resetRedRun();
}
export function updateEncounters(dt) {
  const playing = game.screen === "play";
  if (game.screen !== "play" && game.screen !== "dying") {
    if (bossFight.boss || roadEvent.current) {
      bossFight.boss = null;
      roadEvent.current = null;
    }
    for (const k in powerUpT) powerUpT[k] = 0;
    powerUps.coffeeT = 0;
    resetRedRun();
    return;
  }
  updateRedRun(dt, playing); // the side street's traffic at a red light, and running the red (red-run.js)
  if (playing && tutorial.step < 0) {
    scheduleEncounters();
    spawnRoadPowerUp();
  }
  if (bossFight.boss) updateBoss(dt, playing);
  if (roadEvent.current) updateEvent(dt, playing);
  updateRoadPowerUps(dt);
}
function scheduleEncounters() {
  // a boss near the end of each zone, once per pass (from the second lap on, every other zone: bossComesInZone)
  const [zi, r] = zoneAt(run.meters),
    len = ZONES[zi].len,
    key = zi + ":" + Math.floor((run.meters + zone.offset) / ZONE_CYCLE),
    bossHere = bossComesInZone(zi) && unlocked("boss"); // (once on the city's ladder, progress/unlocks.js)
  if (
    bossHere &&
    !bossFight.boss &&
    r >= len - BOSS_LEAD_IN &&
    r < len - 80 &&
    key !== bossFight.visit &&
    !world.obstacles.some((o) => o.k === "light" || o.k === "wash" || o.k === "stall")
  ) {
    bossFight.visit = key;
    startBoss(ZONES[zi].id);
  }
  // events now and then, never with a boss about
  if (!roadEvent.current && !bossFight.boss && run.meters >= spawn.eventAt && unlocked("events")) {
    const toBoss = bossHere ? len - BOSS_LEAD_IN - r : Infinity;
    if (toBoss > 0 && toBoss < EVENT_LENGTH + 60) spawn.eventAt = run.meters + toBoss + BOSS_LEAD_IN + 60;
    else if ((toBoss <= 0 && key !== bossFight.visit) || world.obstacles.some((o) => o.k === "light" || o.k === "wash"))
      spawn.eventAt = run.meters + 40;
    else {
      // (the kind its alert has already named, unless it was the roadworks and a passenger has turned up since)
      const k = nextEvent && (nextEvent.k !== "works" || taxi.pax.st === "none") ? nextEvent.k : pickEventKind();
      nextEvent = null;
      startEvent(k);
      spawn.eventAt = run.meters + EVENT_LENGTH + rnd(800, 1300);
    }
  }
}
// the road event coming next, picked a little early so its alert can name it: { k, key }
let nextEvent = null;
/**
 * The boss or road event coming up within `within` metres, for its alert (game/alert-watch.js), or null:
 * { id: "boss", boss, m, key } or { id: <event kind>, m, key }. Follows scheduleEncounters' rules closely enough for a
 * heads-up (a traffic light about can still put either off by a few metres).
 */
export function encounterAhead(within) {
  if (bossFight.boss || roadEvent.current || tutorial.step >= 0) return null;
  const [zi, r] = zoneAt(run.meters),
    len = ZONES[zi].len,
    key = zi + ":" + Math.floor((run.meters + zone.offset) / ZONE_CYCLE),
    toBoss = bossComesInZone(zi) && unlocked("boss") && key !== bossFight.visit ? len - BOSS_LEAD_IN - r : Infinity,
    // (a traffic light or a car wash about, or a light due first, puts either off: not announced until it has gone)
    held = (m) => spawn.lightAt <= run.meters + m || world.obstacles.some((o) => o.k === "light" || o.k === "wash");
  if (toBoss >= 0 && toBoss <= within) return held(toBoss) ? null : { id: "boss", boss: ZONES[zi].id, m: toBoss, key };
  const toEvent = spawn.eventAt - run.meters;
  // (an event that would run into the boss is put off until after it)
  if (!unlocked("events") || toEvent < 0 || toEvent > within || toBoss - toEvent < EVENT_LENGTH + 60) return null;
  if (held(toEvent)) return null;
  // (put off by a few metres since: the same kind, announced again with the new distance)
  const key2 = Math.round(spawn.eventAt);
  if (!nextEvent || nextEvent.key !== key2) nextEvent = { k: nextEvent ? nextEvent.k : pickEventKind(), key: key2 };
  return { id: nextEvent.k, m: toEvent, key: key2 };
}
export function drawEncounterHud() {
  const p = painter();
  if (bossFight.boss && bossFight.boss.ph !== "out") {
    const n = bossFight.boss.plan.length,
      w = 112,
      x0 = W / 2 - w / 2;
    // (just under the street plaque; the streak and the combo go under it, render/hud.js)
    p.text(tr("b_" + bossFight.boss.id), W / 2, 40, COL.gold, { align: "center", outline: COL.ink });
    fill(x0 - 1, 47, w + 2, 6, COL.ink);
    for (let i = 0; i < n; i++) {
      const sw = Math.floor(w / n);
      fill(x0 + i * sw + 1, 48, sw - 2, 4, i < bossFight.boss.left ? hex("#e8302a") : hex("#4a2a2a"));
    }
  } else if (roadEvent.current) {
    const s = tr("et_" + roadEvent.current.k) + " " + Math.max(0, Math.ceil(roadEvent.current.end - run.meters)) + " M";
    p.text(
      s,
      W / 2,
      40,
      roadEvent.current.k === "derby"
        ? hex("#ffb020")
        : roadEvent.current.k === "strike"
          ? hex("#ff8a7a")
          : roadEvent.current.k === "works"
            ? hex("#ffc048")
            : hex("#a8ffb0"),
      { align: "center", outline: COL.ink },
    );
  }
  if (debug.on && debug.info) {
    const m = (v) => Math.max(0, Math.round(v - run.meters)) + "M",
      [zi, r] = zoneAt(run.meters);
    const bl = bossFight.boss
      ? bossFight.boss.id.toUpperCase()
      : bossComesInZone(zi)
        ? Math.max(0, Math.round(ZONES[zi].len - BOSS_LEAD_IN - r)) + "M"
        : "-";
    const pu =
      (Object.keys(powerUpT)
        .filter((k) => powerUpT[k] > 0)
        .map((k) => k.toUpperCase() + " " + powerUpT[k].toFixed(1))
        .join(" ") || m(spawn.powerUpAt)) +
      (powerUps.coffeeT > 0 ? "  " + tr("i_caffe") + " " + powerUps.coffeeT.toFixed(1) : "");
    p.text(
      tr("i_boss") +
        " " +
        bl +
        "  " +
        tr("i_ev") +
        " " +
        (roadEvent.current ? roadEvent.current.k.toUpperCase() : m(spawn.eventAt)),
      4,
      52 + 5 * 8,
      COL.cream,
      { font: "mini", outline: COL.ink },
    );
    p.text(tr("i_pu") + " " + pu, 4, 52 + 6 * 8, COL.cream, { font: "mini", outline: COL.ink });
  }
}
export function drawEncounterRoad() {
  drawPickets();
  drawBossWarn();
}
export function drawEncounterSky() {
  drawCaffe();
  if (bossFight.boss) drawBoss();
}
// the debug menu's buttons for all of the above
function debugEncounter(fn) {
  initAudio();
  closeDebugMenu();
  if (game.paused) setPause(false);
  debugEnsureRun();
  fn();
}
export function debugEncounterGrid(grid) {
  const btns = ZONES.map((z) => [
    tr("db_boss") + tr("zn" + ZONES.indexOf(z)),
    () =>
      debugEncounter(() => {
        bossFight.boss = null;
        world.droppings = world.droppings.filter((q) => !q.boss);
        startBoss(z.id);
      }),
  ]);
  for (const k of ["derby", "strike", "market"])
    btns.push([
      tr("db_" + k),
      () =>
        debugEncounter(() => {
          bossFight.boss = null;
          startEvent(k);
        }),
    ]);
  btns.push([tr("db_evEnd"), () => debugEncounter(() => endEvent(false))]);
  for (const k of Object.keys(POWER_UPS))
    btns.push([
      tr("db_" + k),
      () => debugEncounter(() => world.items.push({ x: game.scroll + W + 20, k, ph: 0, lane: player.lane })),
    ]);
  btns.push([tr("db_hornReady"), () => debugEncounter(refillHorn)]);
  grid(tr("dgAct"), btns, tr("dgActHint"), 2);
}
