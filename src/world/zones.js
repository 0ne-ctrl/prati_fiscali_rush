// The zones of Rome as the game is being played: where the current run started, which zone a distance of this
// run falls in and what the street sign says. The map itself (zones, lengths, rules) is in zone-map.js.
import { clamp } from "../core/util.js";
import { save } from "../data/save.js";
import { zone } from "../game/state.js";
import { ZONES, locateOnLap } from "./zone-map.js";

export * from "./zone-map.js";

// save.zone: the furthest zone reached (unlocked as a start); save.start: the zone chosen on the title screen
export const startZone = () => clamp(save.start | 0, 0, save.zone | 0);

/** The zone at `m` metres of this run, as [zone index, metres into it]; a run may start in a later zone. */
export const zoneAt = (m) => locateOnLap(m + zone.offset);
export const zoneIndexAt = (m) => zoneAt(m)[0];
export const zoneId = () => ZONES[zone.current].id;
export const streetOf = (m) => {
  const [i, r] = zoneAt(m);
  return i ? ZONES[i].name : r < 900 ? "VIA DEI PRATI FISCALI" : "VIALE JONIO";
};
