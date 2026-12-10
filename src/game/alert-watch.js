// What the event alerts (game/alerts.js) notice by themselves, every frame of a run, like the hints do: the boss or
// road event coming up (encounters/index.js says how far), the pickups coming on screen, the nasone while the glass is
// dirty, a red light that could be run. The rest is announced by its own module at the moment it knows: Er Vigile
// (encounters/vigile.js), the thieving gull (encounters/gull-thief.js), a passenger waiting (passengers/passengers.js),
// the car wash (entities/obstacles.js) and the rain (world/weather.js).
import { W } from "../core/screen.js";
import { encounterAhead } from "../encounters/index.js";
import { runnableRed } from "../encounters/red-run.js";
import { tr } from "../i18n/index.js";
import { nasone, nasoneX } from "../world/nasone.js";
import { announce, dismiss, updateAlerts } from "./alerts.js";
import { bossFight, game, player, roadEvent, tutorial, world } from "./state.js";

// seconds of warning before a boss or a road event (at least LEAD_MIN metres)
const LEAD_S = 3.2,
  LEAD_MIN = 40;
// the pickups announced as they come on screen (the sponge only when there is something to clean)
const ITEMS = new Set(["scudo", "turbo", "horn", "roof", "magnet", "cornetto", "sticker", "sponge"]);
const dirty = () => player.splats.length > 0;

/** Every step of the game (game/update.js): notices what is coming, then moves the pills along. */
export function updateEventAlerts(dt) {
  if (game.screen === "play" && tutorial.step < 0) watch();
  updateAlerts(dt);
}

function watch() {
  // the boss or road event ahead; gone as soon as it starts (its own big banner takes over)
  const ahead = encounterAhead(Math.max(LEAD_MIN, (LEAD_S * game.speed) / 10));
  if (ahead) {
    const more =
      ahead.id === "boss"
        ? tr("b_" + ahead.boss)
        : tr("al_in") + " " + Math.max(10, Math.round(ahead.m / 10) * 10) + " M";
    announce(ahead.id, { key: ahead.key, more });
  }
  if (bossFight.boss) dismiss("boss");
  if (roadEvent.current) dismiss(roadEvent.current.k);
  for (const it of world.items) {
    if (it.al || !ITEMS.has(it.k)) continue;
    const x = it.x - game.scroll;
    if (x > W - 4 || x < player.x + 24) continue;
    it.al = 1; // (looked at once, as it comes on screen)
    if (it.k !== "sponge" || dirty()) announce(it.k);
  }
  const nx = nasoneX();
  if (nx !== null && nx < W + 30 && nx > player.x + 30 && dirty() && !nasone.cur.used)
    announce("nasone", { key: Math.round(nasone.cur.wx) });
  const rl = runnableRed();
  if (rl && !rl.alerted) {
    rl.alerted = 1;
    announce("redRun");
  }
}
