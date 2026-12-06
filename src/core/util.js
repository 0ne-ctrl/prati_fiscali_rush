export const random = Math.random,
  rnd = (a, b) => a + random() * (b - a),
  pick = (a) => a[(random() * a.length) | 0];
export const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
export const lerp = (a, b, k) => a + (b - a) * k;
