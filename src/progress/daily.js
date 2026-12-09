// The missions of the day: three (one easy, one medium, one hard), the same for everyone on the same date.
import { MISSIONS } from "./catalogue.js";

// a small seeded random, so a date always gives the same missions
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
}
export const hashStr = (str) => {
  let x = 2166136261;
  for (const ch of str) {
    x ^= ch.charCodeAt(0);
    x = Math.imul(x, 16777619);
  }
  return x >>> 0;
};

/**
 * The three missions for `date` ("2026-12-06"), one per tier, never two that measure the same thing.
 * @param zonesOpen  how many zones beyond home the player has reached: missions about a zone need at least one
 * @param avoid      mission ids to leave out (used when the player swaps a mission for another)
 * @param allowed    whether a feature of the city's ladder is open (progress/unlocks.js): a mission that needs one
 *                   still closed (`need`) is not offered
 */
export function pickDailyMissions(date, zonesOpen, avoid = [], allowed = () => true) {
  const r = rng(hashStr("pfr-" + date));
  const pool = MISSIONS.filter((m) => (!m.zone || zonesOpen > 0) && (!m.need || allowed(m.need))),
    list = [],
    measured = new Set(); // what the missions picked so far measure (dodge and dodgeR both count droppings dodged)
  for (let tier = 0; tier < 3; tier++) {
    const opts = pool.filter((m) => !measured.has(m.key) && !avoid.includes(m.id));
    const m = opts[(r() * opts.length) | 0];
    const it = { id: m.id, tier, done: false };
    if (m.zone) it.z = 1 + ((r() * zonesOpen) | 0);
    list.push(it);
    measured.add(m.key);
  }
  return list;
}
