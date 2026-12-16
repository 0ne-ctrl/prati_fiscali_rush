// What the event alerts (game/alerts.js) notice by themselves, every frame of a run, like the hints do: the boss or
// road event coming up (encounters/index.js says how far), the nasone while the glass is dirty, a red light that
// could be run. The rest is announced by its own module at the moment it knows: Er Vigile (encounters/vigile.js),
// the thieving gull (encounters/gull-thief.js), a passenger waiting (passengers/passengers.js), the car wash
// (entities/obstacles.js). Pickups on the road are not announced: they are already there to see.
import { encounterAhead } from "../encounters/index.js";
import { runnableRed } from "../encounters/red-run.js";
import { W } from "../core/screen.js";
import { tr } from "../i18n/index.js";
import { nasone, nasoneX } from "../world/nasone.js";
import { announce, dismiss, enough, updateAlerts } from "./alerts.js";
import { bossFight, game, player, roadEvent, story, tutorial } from "./state.js";

// seconds of warning before a boss or a road event (at least LEAD_MIN metres)
const LEAD_S = 3.2,
  LEAD_MIN = 40;
const dirty = () => player.splats.length > 0;
// the last red light asked about (once it has been run, the question is not asked again this run)
let askedRed = null;

/** Every step of the game (game/update.js): notices what is coming, then moves the sign along. */
export function updateEventAlerts(dt) {
  if (game.screen === "play" && tutorial.step < 0) watch();
  updateAlerts(dt);
}

function watch() {
  // the boss or road event ahead; gone as soon as it starts (its own big banner takes over)
  const ahead = encounterAhead(Math.max(LEAD_MIN, (LEAD_S * game.speed) / 10));
  if (ahead)
    announce(ahead.id, {
      key: ahead.key,
      more: tr("al_in") + " " + Math.max(10, Math.round(ahead.m / 10) * 10) + " M",
      live: () => !bossFight.boss && !roadEvent.current,
    });
  if (bossFight.boss) dismiss("boss");
  if (roadEvent.current) dismiss(roadEvent.current.k);
  const nx = nasoneX();
  // (a story chapter's save point is announced with clean glass too: drinking there saves the game, story/story.js)
  if (
    nx !== null &&
    nx < W + 30 &&
    nx > player.x + 30 &&
    (dirty() || nasone.cur === story.fountain) &&
    !nasone.cur.used
  )
    announce("nasone", { key: Math.round(nasone.cur.wx) });
  const rl = runnableRed();
  if (rl && !rl.alerted) {
    rl.alerted = 1;
    askedRed = rl;
    announce("redRun", { live: () => !!runnableRed() });
  }
  if (askedRed && askedRed.ran) {
    askedRed = null;
    enough("redRun"); // they know how
  }
}
