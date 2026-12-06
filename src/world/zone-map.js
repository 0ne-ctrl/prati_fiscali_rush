// The map of the game: the zones of Rome, driven one after the other and then round again. Each is famous for
// its birds: home (Montesacro: Via dei Prati Fiscali and Viale Jonio), the starlings of the Lungotevere, the
// pigeons of Piazza Venezia and the seagulls of the Fori Imperiali. Reaching a zone unlocks it as a starting
// point on the home screen. Nothing here depends on the run being played (see zones.js for that).
export const ZONES = [
  { id: "monte", len: 1300 },
  { id: "tevere", len: 1100, name: "LUNGOTEVERE DE' CENCI" },
  { id: "venezia", len: 1100, name: "PIAZZA VENEZIA" },
  { id: "fori", len: 1100, name: "VIA DEI FORI IMPERIALI" },
];

/** Metres for one full lap of the four zones. */
export const ZONE_CYCLE = ZONES.reduce((a, z) => a + z.len, 0);

/** Metres from the start of a lap to the start of zone `i`. */
export const zoneStart = (i) => ZONES.slice(0, i).reduce((a, z) => a + z.len, 0);

/** Where `m` metres from the start of the first lap falls: [zone index, metres into that zone]. */
export function locateOnLap(m) {
  let r = ((m % ZONE_CYCLE) + ZONE_CYCLE) % ZONE_CYCLE;
  for (let i = 0; i < ZONES.length; i++) {
    if (r < ZONES[i].len) return [i, r];
    r -= ZONES[i].len;
  }
  return [0, 0];
}

// how each zone plays: bird spawn interval (lower = more birds), flock size and how often flocks come
export const ZONE_RULES = {
  monte: { birds: 1, flock: 6, flockEvery: 500 },
  tevere: { birds: 0.85, flock: 8, flockEvery: 300 },
  venezia: { birds: 0.72, flock: 8, flockEvery: 380 },
  fori: { birds: 1.12, flock: 5, flockEvery: 520 },
};
