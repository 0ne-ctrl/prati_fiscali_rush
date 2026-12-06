// A small seeded random generator, so that a date always gives the same daily missions to everyone.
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
