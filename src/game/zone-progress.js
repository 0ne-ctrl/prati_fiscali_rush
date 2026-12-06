// Moving through Rome: the street plaque changes, and when the run crosses into the next
// zone its banner shows and the zone is unlocked as a starting point.
import { hex } from "../../third_party/pixelfx/src/core/index.js";
import { sfx } from "../audio/sfx.js";
import { W } from "../core/screen.js";
import { COL } from "../data/palettes.js";
import { save, storeSave } from "../data/save.js";
import { progress } from "./progress-setup.js";
import { game, run, tutorial, world, zone } from "./state.js";
import { tr } from "../i18n/index.js";
import { showStartZone } from "../ui/screens.js";
import { ZONES, streetOf, zoneIndexAt } from "../world/zones.js";

export function updateStreetAndZone(playing) {
  const s = streetOf(run.meters);
  if (s !== run.street) {
    if (run.street && s === "VIALE JONIO") world.props.push({ x: game.scroll + W + 30, k: "metro" });
    run.street = s;
  }
  const zi = zoneIndexAt(run.meters);
  if (zi !== zone.current) {
    // a new zone comes into view on the right; its name, its birds, and it becomes a starting point
    zone.previous = zone.current;
    zone.current = zi;
    zone.edgeX = game.scroll + W + 10;
    if (playing && tutorial.step < 0) {
      zoneBanner(zi);
      progress.ev("zone");
    }
  }
}

export function zoneBanner(zi) {
  const id = ZONES[zi].id;
  world.popups.push(
    { x: W / 2, y: 74, s: tr("zb_" + id), t: 2.6, c: COL.gold, big: 1 },
    { x: W / 2, y: 96, s: tr("zh_" + id), t: 2.6, c: COL.cream },
  );
  if (zi > (save.zone | 0)) {
    save.zone = zi;
    storeSave();
    showStartZone();
    world.popups.push({ x: W / 2, y: 106, s: tr("zoneNew"), t: 2.6, c: hex("#a8ffb0") });
  }
  sfx.ding();
  if (id === "tevere") sfx.chirp();
  else if (id === "fori") sfx.gull();
  else sfx.coo();
}
