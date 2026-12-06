// The zones of Rome, driven one after the other and then round again: home (Montesacro: Via dei
// Prati Fiscali and Viale Jonio), the Lungotevere with its starlings, Piazza Venezia with its pigeons and the Fori
// Imperiali with their seagulls. Reaching a zone unlocks it as a starting point on the home screen.
import { clamp } from "../core/util.js";
import { save } from "../data/save.js";
import { zone } from "../game/state.js";

// SAVE.zone: the furthest zone reached (unlocked as a start); SAVE.start: the zone chosen on the title screen
export const startZone = () => clamp(save.start | 0, 0, save.zone | 0);
// zones of Rome, one after the other along a run, then round again. Each is famous for its birds:
// home (Montesacro: Prati Fiscali and Jonio), the starlings of the Lungotevere, the pigeons of Piazza Venezia
// and the seagulls of the Fori Imperiali. Reaching a zone unlocks it as a starting point on the title screen.
export const ZONES = [
  { id: "monte", len: 1300 },
  { id: "tevere", len: 1100, name: "LUNGOTEVERE DE' CENCI" },
  { id: "venezia", len: 1100, name: "PIAZZA VENEZIA" },
  { id: "fori", len: 1100, name: "VIA DEI FORI IMPERIALI" },
];
export const ZONE_CYCLE = ZONES.reduce((a, z) => a + z.len, 0);
export const zoneStart = (i) => ZONES.slice(0, i).reduce((a, z) => a + z.len, 0);
export function zoneAt(m) {
  let r = (((m + zone.offset) % ZONE_CYCLE) + ZONE_CYCLE) % ZONE_CYCLE;
  for (let i = 0; i < ZONES.length; i++) {
    if (r < ZONES[i].len) return [i, r];
    r -= ZONES[i].len;
  }
  return [0, 0];
}
export const zoneIndexAt = (m) => zoneAt(m)[0];
export const zoneId = () => ZONES[zone.current].id;
export const streetOf = (m) => {
  const [i, r] = zoneAt(m);
  return i ? ZONES[i].name : r < 900 ? "VIA DEI PRATI FISCALI" : "VIALE JONIO";
};
// how each zone plays: bird spawn interval (lower = more birds), flock size and how often flocks come
export const ZONE_RULES = {
  monte: { birds: 1, flock: 6, flockEvery: 500 },
  tevere: { birds: 0.85, flock: 8, flockEvery: 300 },
  venezia: { birds: 0.72, flock: 8, flockEvery: 380 },
  fori: { birds: 1.12, flock: 5, flockEvery: 520 },
};
