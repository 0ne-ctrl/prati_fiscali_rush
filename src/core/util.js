// Small maths helpers used everywhere.

// One shared source of randomness, so a test can replace Math.random before the game loads and replay a run.
export const random = Math.random;

/** A random number from a (inclusive) to b (exclusive). */
export const rnd = (a, b) => a + random() * (b - a);

/** A random element of the array. */
export const pick = (a) => a[(random() * a.length) | 0];

/** A whole number from 0 to max - 1: the seed of a pixelfx effect, so no two of them look alike. */
export const randomSeed = (max = 99) => (random() * max) | 0;

/** One of the two lanes, 0 (near) or 1 (far), at random. */
export const randomLane = () => (random() < 0.5 ? 0 : 1);

export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

/** Linear interpolation: a at k = 0, b at k = 1. */
export const lerp = (a, b, k) => a + (b - a) * k;

/** Keeps the elements for which keep(v) is true, in place (no new array each step, unlike filter); returns a. */
export function keepIf(a, keep) {
  let n = 0;
  for (let i = 0; i < a.length; i++) if (keep(a[i])) a[n++] = a[i];
  a.length = n;
  return a;
}
