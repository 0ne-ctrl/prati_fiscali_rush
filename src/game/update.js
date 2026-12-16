// One step of the simulation. update(dt) advances everything by dt seconds, in a fixed order that
// the steps rely on (the car moves before obstacles are checked against it, birds drop before droppings fall...).
import { W } from "../core/screen.js";
import { clamp, keepIf } from "../core/util.js";

import { updateEncounters } from "../encounters/index.js";
import { eventSpeedFactor } from "../encounters/road-events.js";
import { redRunLaunch } from "../encounters/red-run.js";
import { spawnBirds, updateBirds } from "../entities/birds.js";
import { updateDroppings } from "../entities/droppings.js";
import { closingSpeed, redLight, updateObs } from "../entities/obstacles.js";
import { spawnRoadPickups, updatePickups } from "../entities/pickups.js";
import { cruiseSpeed, difficulty } from "./difficulty.js";
import { countdownCues, gameOver, payForUmbrella } from "./flow.js";
import { progress } from "./progress-setup.js";
import { game, player, run, sky, turbo, tutorial, world } from "./state.js";
import { checkHints } from "./hints.js";
import { updateEventAlerts } from "./alert-watch.js";
import { updateExtrasAfterPickups, updateExtrasBeforeBirds } from "./extras.js";
import { updateNearMiss } from "./near-miss.js";
import { updateTutorial } from "./tutorial.js";
import { updateStreetAndZone } from "./zone-progress.js";
import { paxUpdate } from "../passengers/passengers.js";
import { TURBO_SPEED, updateShieldAndTurbo } from "../powerups/car-powers.js";
import { updateHorn } from "../powerups/horn.js";
import { playerCar } from "../vehicles/vehicles.js";
import { growScenery } from "../world/scenery.js";
import { updateWeather } from "../world/weather.js";
import { zoneId } from "../world/zones.js";
import { updateStory } from "../story/story.js";

// how fast the steering target can move, in frame pixels per second, before the vehicle's own steer factor
export const STEER_SPEED = 170;

// update
export function update(dt) {
  game.time += dt;
  const playing = game.screen === "play";
  updateSpeed(dt, playing);

  updateWeather(dt, playing);
  updateSteering(dt, playing);
  updateNearMiss(dt, closingSpeed);
  updateObs(dt, playing);
  growScenery();

  updateStreetAndZone(playing);

  updateEncounters(dt);
  updateExtrasBeforeBirds(dt, playing); // the thieving gull, sticker packets, dares and festivals
  updateHorn(dt, playing);
  spawnBirds(dt, playing);

  updateBirds(dt);

  updateDroppings(dt, playing);

  spawnRoadPickups(dt, playing);
  updateShieldAndTurbo(dt, playing);
  paxUpdate(dt, playing);
  updatePickups(dt, playing);
  updateExtrasAfterPickups(dt, playing); // Coatto mode, Er Vigile, the nasone, the cousin's bet
  updateStory(dt); // a story chapter's scenes, maritozzi and beats (story/story.js)

  updateEffects(dt);
  progress.tick(dt);
  updateEventAlerts(dt); // the event alerts' pills (game/alert-watch.js, game/alerts.js)
  if (playing) checkHints();
}
function updateSpeed(dt, playing) {
  if (game.screen === "play" && tutorial.step >= 0) {
    game.speed = 60;
    updateTutorial(dt);
  } else if (game.screen === "play") {
    // traffic lights: brake to the stop line, wait for green
    let target = cruiseSpeed(run.meters) * (turbo.t > 0 ? TURBO_SPEED : 1) * difficulty().speed * eventSpeedFactor();
    const rl = redLight();
    if (rl) {
      // brake to the stop line; once stopped the car stays put until green (or until you run the red on purpose,
      // encounters/red-run.js), so you can drive back and dodge freely
      if (rl.stopped) target = 0;
      else {
        const d = rl.x - (player.x + playerCar().hw + 12);
        target = Math.min(target, Math.max(0, d) * 2.4);
        if (rl.ph === "red" && game.speed < 3) {
          rl.stopped = true;
          progress.ev("red");
        }
      }
    }
    // (harder off the line after running a red on purpose, encounters/red-run.js)
    game.speed += (target - game.speed) * Math.min(1, dt * (redRunLaunch() ? 5 : 3));
  } else if (game.screen === "dying") {
    game.speed = Math.max(0, game.speed - 110 * dt);
    run.dyingT -= dt;
    if (run.dyingT <= 0) gameOver();
  } else if (game.screen === "count") {
    game.speed = 50;
    run.countdownT -= dt;
    countdownCues(run.countdownT);
    if (run.countdownT <= 0) {
      game.screen = "play";
      payForUmbrella();
    }
  } else if (game.screen === "scene")
    game.speed = Math.max(0, game.speed - 70 * dt); // (a story scene: parked)
  else game.speed = game.screen === "over" ? 0 : 40;
  game.scroll += game.speed * dt;
  player.wheel += game.speed * dt * 0.25;
  if (playing && tutorial.step < 0) run.meters += (game.speed * dt) / 10;
}

function updateSteering(dt, playing) {
  // in the rain the car slides: steering and lane changes respond more slowly
  // starling guano makes the Lungotevere slippery (in 2015 it was closed to traffic for it): a little less grip there
  // (0.85: at 0.72 the hardest zone came right at the end of the warm-up and most runs died there)
  const grip = playerCar().steer * (1 - 0.6 * sky.rain) * (zoneId() === "tevere" ? 0.85 : 1);
  if (playing || game.screen === "count") {
    // a held key and a dragging finger both move the steering target at most this fast (pixels per second)
    const maxStep = STEER_SPEED * playerCar().steer * dt;
    if (game.steerKey) {
      player.tx += game.steerKey * maxStep;
      player.ftx = null; // the keyboard takes over from any finger target still being chased
    } else if (player.ftx !== null) {
      player.tx += clamp(player.ftx - player.tx, -maxStep, maxStep);
      if (player.tx === player.ftx) player.ftx = null;
    }
    player.tx = clamp(player.tx, 24, W - 24);
    const rl = redLight();
    if (rl) player.tx = Math.min(player.tx, rl.x - playerCar().hw - 6);
    player.x += (player.tx - player.x) * Math.min(1, dt * 12 * grip);
  }
  player.lf += (player.lane - player.lf) * Math.min(1, dt * 14 * grip);
  if (player.hop > 0) player.hop = Math.max(0, player.hop - dt);
  if (Math.abs(player.lane - player.lf) < 0.01) player.lf = player.lane;
}

// Banners are the big words in the middle of the screen ("NEW ZONE", "FLOCK!", "TURBO!"...) with the smaller lines
// under them. They are all written in the same place, so two at once used to be unreadable: now one shows at a time.
// When another arrives, the one showing bows out within 0.6 s and the newcomer waits for it (held, not drawn).
// Small lines can queue too: popups pushed with the same `queue` name in the same moment (the start of a run's
// bet, dares and festival lines) make one group; such a group is shown for at least QUEUED_MIN s before giving way.
let bannerCount = 0;
const QUEUED_MIN = 1.6;
function queueBanners() {
  let lastNew = null;
  for (const p of world.popups) {
    if (p.banner !== undefined) continue;
    const centred = p.x === W / 2;
    if (centred && p.big) p.banner = ++bannerCount;
    else if (p.queue) p.banner = lastNew && lastNew.queue === p.queue ? lastNew.banner : ++bannerCount;
    // the lines under a banner are pushed with it, in the same moment
    else if (centred && lastNew && lastNew.banner && p.y <= 115) p.banner = lastNew.banner;
    else p.banner = 0;
    lastNew = p;
  }
  let showing = 0;
  for (const p of world.popups) if (p.banner && (!showing || p.banner < showing)) showing = p.banner;
  const othersWaiting = world.popups.some((p) => p.banner > showing);
  for (const p of world.popups) {
    if (!p.banner) continue;
    p.hold = p.banner !== showing;
    if (!p.hold && othersWaiting) p.t = Math.min(p.t, p.queue ? Math.max(0.6, QUEUED_MIN - (p.age || 0)) : 0.6);
  }
}

function updateEffects(dt) {
  for (const f of world.effects) {
    f.fx.update(dt);
    if (f.rx !== null) f.fx.options.x = Math.round(f.rx - game.scroll);
  }
  keepIf(world.effects, (f) => !f.fx.done() && (f.rx === null || f.rx - game.scroll > -100));
  queueBanners();
  for (const p of world.popups) {
    if (p.hold) continue;
    p.t -= dt;
    p.age = (p.age || 0) + dt; // (seconds shown)
    p.y -= 14 * dt;
  }
  keepIf(world.popups, (p) => p.t > 0);
  run.shineT = Math.max(0, run.shineT - dt);
  run.invulnT = Math.max(0, run.invulnT - dt);
  game.shake = Math.max(0, game.shake - dt * 18);
  if (run.splatFx) {
    run.splatFx.age += dt;
    run.splatFx.a -= dt * 0.9;
    if (run.splatFx.a <= 0) run.splatFx = null;
  }
}
